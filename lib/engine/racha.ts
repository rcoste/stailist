import type { EngineItem } from "./prompt";

// "OTRO LOOK" QUE DE VERDAD SEA OTRO — la regla en código.
//
// EL PROBLEMA, medido el 2026-12-19 sobre 120 días de looks reales (sin
// accesorios, sin "arma tu semana", sin looks con ancla):
//   - En las rachas de "otro look" (3+ generaciones con menos de 20 min entre
//     sí), el 43% de las prendas de cada look nuevo ya se había enseñado en esa
//     misma racha, y en el 44% de los looks se repetía la mitad o más.
//   - El 57% de esas repeticiones era EVITABLE: la persona tenía 3 o más prendas
//     de esa categoría sin enseñar todavía. Le pasó a 22 personas. Lo peor, el
//     calzado: 33 de 97.
//   - El caso que lo destapó: unos tenis en 10 de los 17 looks de una racha de
//     siete "otro look" en catorce minutos.
//
// POR QUÉ NO LO EVITABA LO QUE YA HABÍA
// El motor tiene dos defensas y ninguna mira la racha: `recentCombos` prohíbe
// repetir un look ENTERO (no una prenda), y la rotación (rotacion.ts) mira 14
// días y es sólo desempate. Nadie le decía "esto lo vio hace un minuto y pidió
// otro".
//
// POR QUÉ EN CÓDIGO Y NO EN EL PROMPT
// Es contable (regla dura 4 del improvement loop): una prenda salió o no salió.
// Y un cambio de prompt mueve TODOS los looks, incluidos los que iban bien; esto
// sólo actúa cuando hay racha.
//
// QUÉ DESCANSA: lo que de verdad se nota (ronda 5)
//   1. Las prendas del look que tenía EN PANTALLA al tocar "otro look". Es lo
//      que más se nota: camiseta + jeans + tenis, "otro look", y volvían la
//      camiseta y los tenis.
//   2. Las que ya salieron en 2+ looks de la racha (las pestañas se ven).
// NO descansa lo visto una sola vez en una pestaña. La ronda 4 lo probó: sacar
// TODO lo enseñado bajó la repetición evitable de 60 a 0, pero la calidad cayó
// (−0.16, A ganó 20 de 30). Las prendas que más se repiten se repiten porque
// son las mejores del clóset; quitarlas todas manda al motor a la segunda fila
// (la puffer mostaza en los tres looks, un blazer debajo de una chaqueta de
// piel). Variedad contra calidad es un balance, no un gratis.
//
// CUÁNDO DESCANSA (la protección, ronda 4)
// Una prenda vista sólo sale si quedan al menos MIN_ALTERNATIVAS prendas
// INTERCAMBIABLES que todavía no le enseñé: misma categoría y formalidad igual
// o a un escalón (casual ↔ formal-casual ↔ formal). Así:
//   - unos tenis casuales pueden ceder su lugar a unos mocasines, nunca a unos
//     oxford: eso no es "otro look", es un look peor;
//   - el motor siempre tiene de dónde ELEGIR: con una sola alternativa la
//     prenda se queda, porque forzar la única opción se nota al ponérselo y
//     repetir el zapato bueno no (rotacion.ts).
// La protección anterior (3 de la misma categoría Y formalidad exacta, contando
// también las ya vistas) frenó 23 de 86 repeticiones que tenían con qué
// cambiarse (diagnóstico de la ronda 3).
//
// LO QUE ESTO NO ES
// No es una cuota de variedad. Nunca saca un accesorio (el reloj de diario se
// repite y está bien) ni un ancla (la decide quien llama). Lo que queda sigue
// pasando por el juez y las reglas, y construirContexto no la aplica si
// rompería el código de vestimenta pedido.

/** Cuánto dura una racha: looks pedidos en esta ventana cuentan como "ya vistos". */
export const VENTANA_RACHA_MS = 3 * 60 * 60 * 1000;

/** En cuántos looks de la racha tiene que salir una prenda (fuera de la pantalla) para descansar. */
export const VECES_PARA_DESCANSAR = 2;

/** Las intercambiables sin enseñar que tienen que quedar para que una vista descanse. */
export const MIN_ALTERNATIVAS = 2;

const NUNCA_DESCANSA = new Set(["accesorio"]);

const NIVEL: Record<string, number> = { casual: 0, "formal-casual": 1, formal: 2 };
const nivel = (f: string | undefined) => NIVEL[f ?? "casual"] ?? 0;

/**
 * Cuántas prendas de `items` podrían tomar el lugar de `prenda` sin que el look
 * cambie de registro y sin repetir algo ya enseñado. Es la misma definición que
 * usa la medición para decidir si una repetición era EVITABLE.
 */
export function alternativasIntercambiables(
  prenda: Pick<EngineItem, "id" | "attrs">,
  items: Pick<EngineItem, "id" | "attrs">[],
  vistos: Set<string>
): number {
  return items.filter(
    (x) =>
      x.id !== prenda.id &&
      !vistos.has(x.id) &&
      (x.attrs.categoria ?? "?") === (prenda.attrs.categoria ?? "?") &&
      Math.abs(nivel(x.attrs.formalidad) - nivel(prenda.attrs.formalidad)) <= 1
  ).length;
}

/**
 * Las prendas ya enseñadas en la racha que conviene dejar fuera de esta
 * generación. `items` es el clóset ya filtrado (vetos, "no la tengo") sobre el
 * que se cuentan las alternativas.
 */
export function prendasCansadasDeLaRacha(
  racha: Racha,
  items: Pick<EngineItem, "id" | "attrs">[],
  anclas: string[] = []
): Set<string> {
  const vistos = new Set(racha.looks.flat());
  const enPantalla = new Set(racha.ultimo);
  const veces = new Map<string, number>();
  for (const look of racha.looks) for (const id of new Set(look)) veces.set(id, (veces.get(id) ?? 0) + 1);
  const fuera = new Set<string>();
  // Las alternativas son SIEMPRE no vistas, y una no vista nunca sale: sacar
  // una vista no le quita alternativas a otra, así que el orden no importa.
  for (const i of items) {
    if (!enPantalla.has(i.id) && (veces.get(i.id) ?? 0) < VECES_PARA_DESCANSAR) continue;
    if (NUNCA_DESCANSA.has(i.attrs.categoria ?? "?")) continue;
    if (anclas.includes(i.id)) continue;
    if (alternativasIntercambiables(i, items, vistos) < MIN_ALTERNATIVAS) continue;
    fuera.add(i.id);
  }
  return fuera;
}

/** Lo que la persona vio en la racha: todos los looks, y el que tenía en pantalla. */
export type Racha = { looks: string[][]; ultimo: string[] };

/**
 * La racha, de una lista de looks recientes con su hora. "En pantalla" es el
 * principal más reciente (sin `grupo_generacion`): los alternos se guardan
 * DESPUÉS que él, así que el último por hora sería una pestaña, no lo que veía.
 */
export function looksDeLaRacha(
  recientes: {
    item_ids: string[];
    created_at: string;
    planned_for?: string | null;
    plan_semana?: unknown;
    grupo_generacion?: string | null;
  }[],
  ahora: number
): Racha {
  const enVentana = recientes
    .filter((o) => !o.planned_for && !o.plan_semana)
    .filter((o) => ahora - new Date(o.created_at).getTime() < VENTANA_RACHA_MS)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const principales = enVentana.filter((o) => !o.grupo_generacion);
  return {
    looks: enVentana.map((o) => o.item_ids),
    ultimo: principales.at(-1)?.item_ids ?? [],
  };
}
