import type { EngineItem } from "@/lib/engine/prompt";
import { tipoDePrenda } from "@/lib/engine/vocabulario";
import { revisarEjecucion, type ContextoReglas } from "@/lib/engine/reglas-ejecucion";

// CAMBIAR UNA PRENDA DEL LOOK: QUÉ PUEDE ENTRAR EN SU LUGAR.
//
// Todo lo de este archivo es código y no modelo, a propósito. "¿Una camisa puede
// ocupar el lugar de unos tenis?" no es un juicio de gusto: es vocabulario. Y
// "¿este cambio rompe una regla de la casa?" ya lo contesta revisarEjecucion,
// que es la misma vara con la que se revisa cada look del motor. La IA (ver
// proponer.ts) sólo elige entre lo que pasa aquí — lo que no pasa, ni lo ve.
//
// LAS TRES PUERTAS, en orden:
//   1. MISMA ZONA DEL CUERPO (lib/engine/vocabulario). Un suéter entra por una
//      camisa, un mocasín por unos tenis; un saco jamás por una playera. Los
//      accesorios además piden el mismo tipo: un cinturón por un cinturón, no
//      por un reloj. Las prendas de cuerpo entero (vestido, traje) sólo se
//      cambian entre ellas: quitar un vestido y poner una blusa deja el look
//      sin parte de abajo.
//   2. DISPONIBLE: ni ya está en el look, ni la marcó "no la tengo a la mano"
//      para ese día.
//   3. NO ROMPE UNA REGLA QUE EL LOOK CUMPLÍA. Se revisa el look COMPLETO ya
//      cambiado, no la prenda sola: "polo bajo traje", "capa invisible" o
//      "beige con gris medio" son defectos de la combinación. Las reglas que el
//      look original ya rompía no cuentan contra la candidata — no es ella la
//      que las trae.

export type MotivoCambio = "no_disponible" | "no_me_late";

export const MOTIVOS: readonly MotivoCambio[] = ["no_disponible", "no_me_late"];

export function esMotivo(x: unknown): x is MotivoCambio {
  return typeof x === "string" && (MOTIVOS as readonly string[]).includes(x);
}

export type Candidata = {
  item: EngineItem;
  /** Es la prenda que ocupaba este lugar ANTES de un cambio anterior. */
  antes: boolean;
  /** Mismo tipo fino que la que se quita (camisa por camisa): va primero. */
  mismoTipo: boolean;
};

export type ResultadoCandidatas =
  | { bloqueo: "traje" }
  | { bloqueo: null; candidatas: Candidata[] };

const nombreDe = (i: EngineItem) => i.attrs.nombre ?? "";

/**
 * ¿`b` puede ocupar el lugar de `a` en un look?
 *
 * Con tipo reconocido: mismas zonas (no la principal sola — un vestido cubre
 * torso Y pierna, y sólo otra prenda de cuerpo entero lo sustituye). Sin tipo
 * reconocido en cualquiera de las dos: misma categoría guardada. Ante la duda
 * de vocabulario no se inventa una equivalencia.
 */
export function ocupaElMismoLugar(a: EngineItem, b: EngineItem): boolean {
  const ta = tipoDePrenda(nombreDe(a));
  const tb = tipoDePrenda(nombreDe(b));
  if (tb?.zona === "no-calle") return false;
  if (ta && tb) {
    if (ta.zona === "no-calle") return false;
    const za = [...ta.zonas].sort().join("+");
    const zb = [...tb.zonas].sort().join("+");
    if (za !== zb) return false;
    // Un accesorio sólo se cambia por otro de su clase: el cinturón cumple una
    // función que un reloj no cumple.
    if (ta.zona === "accesorio") return ta.tipo === tb.tipo;
    return true;
  }
  const ca = a.attrs.categoria;
  const cb = b.attrs.categoria;
  return !!ca && !!cb && ca === cb;
}

/** Cuántas veces dispara cada regla: dos violaciones de la misma regla son dos defectos. */
function conteoDeReglas(items: EngineItem[], ctx: ContextoReglas): Map<string, number> {
  const m = new Map<string, number>();
  for (const v of revisarEjecucion(items, ctx)) m.set(v.regla, (m.get(v.regla) ?? 0) + 1);
  return m;
}

/**
 * ¿La prenda está atada a otra del look (las dos piezas de un traje)?
 *
 * Cambiar sólo el pantalón de un traje deja un "saco de traje suelto" — la
 * regla de la casa lo prohíbe y con razón. Ahí no hay cambio de una prenda que
 * valga: hay que rehacer el look. Se dice en vez de ofrecer una lista vacía sin
 * explicación.
 */
export function esPiezaDeTraje(quitar: EngineItem, look: EngineItem[]): boolean {
  const c = quitar.attrs.conjunto;
  return !!c && look.some((o) => o.id !== quitar.id && o.attrs.conjunto === c);
}

export function candidatasDelCambio(p: {
  /** Las prendas del look tal como está. */
  look: EngineItem[];
  /** La que se quita (debe estar en `look`). */
  quitar: EngineItem;
  /** El clóset que el motor puede usar (vetos ya aplicados). */
  closet: EngineItem[];
  /** El mismo contexto de reglas con el que se revisó el look. */
  reglas: ContextoReglas;
  /** Ids marcados "no la tengo a la mano" para la fecha del look. */
  noDisponibles?: ReadonlySet<string>;
  /** Ids que ocupaban este lugar antes de un cambio anterior ("la de antes"). */
  antes?: ReadonlySet<string>;
}): ResultadoCandidatas {
  const { look, quitar, closet, reglas } = p;
  if (esPiezaDeTraje(quitar, look)) return { bloqueo: "traje" };

  const enElLook = new Set(look.map((i) => i.id));
  const resto = look.filter((i) => i.id !== quitar.id);
  const base = conteoDeReglas(look, reglas);
  const tipoQuitar = tipoDePrenda(nombreDe(quitar))?.tipo ?? null;

  const candidatas: Candidata[] = [];
  for (const c of closet) {
    if (enElLook.has(c.id)) continue;
    if (p.noDisponibles?.has(c.id)) continue;
    if (!ocupaElMismoLugar(quitar, c)) continue;
    const despues = conteoDeReglas([...resto, c], reglas);
    let rompe = false;
    for (const [regla, n] of despues) {
      if (n > (base.get(regla) ?? 0)) {
        rompe = true;
        break;
      }
    }
    if (rompe) continue;
    candidatas.push({
      item: c,
      antes: !!p.antes?.has(c.id),
      mismoTipo: !!tipoQuitar && tipoDePrenda(nombreDe(c))?.tipo === tipoQuitar,
    });
  }

  // "La de antes" arriba de todo: el reporte del viaje (2026-11-11) fue
  // exactamente que, tras cambiar una prenda, no había forma de volver a la
  // que tenía. Luego lo del mismo tipo (camisa por camisa), luego el resto.
  candidatas.sort(
    (a, b) =>
      Number(b.antes) - Number(a.antes) ||
      Number(b.mismoTipo) - Number(a.mismoTipo) ||
      nombreDe(a.item).localeCompare(nombreDe(b.item), "es")
  );
  return { bloqueo: null, candidatas };
}
