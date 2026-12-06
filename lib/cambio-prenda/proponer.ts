import Anthropic from "@anthropic-ai/sdk";
import { CLASSIFY_MODEL } from "@/lib/models";
import { medirAnthropic, type QuienMide } from "@/lib/recibos";
import type { EngineContext, EngineItem } from "@/lib/engine/prompt";
import { SEASONS, normSeason } from "@/lib/colorimetria";
import type { MotivoCambio } from "@/lib/cambio-prenda/candidatas";

// LA STYLIST ELIGE EL REEMPLAZO — entre lo que el código ya dejó pasar.
//
// Las candidatas llegan filtradas (candidatas.ts): misma zona del cuerpo,
// disponibles y sin romper una regla de la casa. Aquí se decide lo que el código
// no puede decidir: cuál de ellas hace mejor equipo con el RESTO del look, con
// su paleta, la ocasión y el clima.
//
// Y SE REESCRIBE EL PORQUÉ. El texto del look ("los tenis blancos le bajan el
// tono al saco") habla de la prenda que se fue. Dejarlo sería que la pantalla
// mienta. Por eso cada opción trae el texto del look NUEVO, no sólo el de la
// prenda.
//
// UNA SOLA CANDIDATA = la eligió la persona a mano. No se descarta (no es la IA
// quien decide qué se pone), pero si algo no cuadra se dice, con tacto: para
// eso existe la stylist.

/** Versión del prompt. Va en `outfits.prompt_version` del look cambiado. */
export const CAMBIO_VERSION = "cambio-v2";

/** Cuántas candidatas ve el modelo como máximo. Vienen ordenadas (la de antes y
 *  las del mismo tipo primero), así que el recorte se lleva lo menos parecido. */
export const MAX_CANDIDATAS_IA = 40;

export type OpcionCambio = {
  itemId: string;
  /** Media línea: por qué esta prenda resuelve el hueco. */
  porque: string;
  /** UNA línea: por qué el look NUEVO funciona. Reemplaza la del look. */
  explicacion: string;
  /** Cómo llevarlo, o "" si no hay un toque que de verdad lo eleve. */
  tip: string;
  /** Nombre corto del look nuevo. */
  nombre: string;
};

function describir(i: EngineItem): string {
  const a = i.attrs;
  const partes = [a.categoria, a.color, a.material, a.formalidad, a.corte, a.patron]
    .filter((x) => typeof x === "string" && x.trim())
    .join(", ");
  return `${a.nombre ?? "Prenda"}${partes ? ` (${partes})` : ""}`;
}

const MOTIVO_TXT: Record<MotivoCambio, string> = {
  no_disponible:
    'NO LA TIENE A LA MANO (sucia, prestada, en la tintorería). Le gusta la prenda: busca la que MÁS se le acerque en el papel que cumplía en el look —mismo nivel de formalidad, misma temperatura de color, mismo peso visual— para que el look siga siendo el mismo look.',
  no_me_late:
    "NO LE LATE en este look. Propón opciones con OTRO aire: no la misma prenda en otro tono casi igual. El resto del look se queda; lo nuevo tiene que hacer mejor equipo con él.",
};

export async function proponerCambio(p: {
  ctx: EngineContext;
  /** Las prendas que se quedan en el look. */
  resto: EngineItem[];
  quitar: EngineItem;
  motivo: MotivoCambio;
  /** Ya filtradas y ordenadas. Con UNA, es la que eligió la persona. */
  candidatas: EngineItem[];
  quien: QuienMide | null;
  /** El porqué con el que se armó el look. Es la intención: lo nuevo la cuida. */
  explicacionOriginal?: string | null;
}): Promise<OpcionCambio[]> {
  const candidatas = p.candidatas.slice(0, MAX_CANDIDATAS_IA);
  if (candidatas.length === 0 || !process.env.ANTHROPIC_API_KEY) return [];
  const elegidaAMano = candidatas.length === 1;
  const { ctx } = p;

  const genero =
    ctx.gender === "hombre" ? "La persona es hombre." : ctx.gender === "mujer" ? "La persona es mujer." : "";
  const temporada = normSeason(ctx.season);
  const paleta = temporada ? SEASONS[temporada] : null;
  const lineaPaleta = paleta
    ? `SU PALETA: ${paleta.colores.map((c) => c.nombre).join(", ")}. Le apagan: ${paleta.evita.map((c) => c.nombre).join(", ")}.`
    : "";
  const clima = ctx.weather ? `CLIMA: ${ctx.weather.temp_c}°C, ${ctx.weather.condition}.` : "";
  const ocasion = [
    ctx.objective ? `OCASIÓN: ${ctx.objective}.` : "",
    ctx.plan?.trim() ? `PLAN EN SUS PALABRAS: "${ctx.plan.trim()}".` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const client = new Anthropic({ maxRetries: 3 });
  const res = await medirAnthropic(
    p.quien && { ...p.quien, tarea: "cambio-prenda", version: CAMBIO_VERSION },
    CLASSIFY_MODEL,
    () =>
      client.messages.create({
        model: CLASSIFY_MODEL,
        max_tokens: 900,
        // Thinking OFF: viene ON por default en los modelos 5 y se come el
        // presupuesto de salida (mismo caso que trip-substitutes y capsule-match).
        thinking: { type: "disabled" },
        system: `Eres la stylist de stailist: la amiga cool que se viste increíble. ${genero} La persona ya tiene un look armado con su ropa y quiere cambiar UNA prenda. Te doy el resto del look, la prenda que se va, por qué se va, y las prendas de SU clóset que pueden ocupar ese lugar (ya verifiqué que son de la misma zona del cuerpo y que no rompen ninguna regla del look).

${
  elegidaAMano
    ? `La persona YA ELIGIÓ el reemplazo: es la única candidata. Devuélvela (indice 0). No la descartes ni la critiques de más; si algo no cuadra (color que se enloda con lo demás, formalidad que no va con la ocasión), dilo con tacto y en concreto en "porque", y propón en "tip" cómo resolverlo con lo que ya trae puesto.`
    : `Elige hasta 3 candidatas, la mejor primero. Que sean DISTINTAS entre sí (no tres camisas blancas casi iguales): opciones reales para decidir. Si sólo una o dos funcionan de verdad, devuelve sólo ésas. Mejor menos que una mala.`
}

CÓMO DECIDES:
- La prenda nueva tiene que hacer equipo con TODO lo que se queda: color (que no se enlode con los neutros de al lado ni pelee con el acento), formalidad, textura y estación del año.
- Respeta su paleta: lo que va cerca de la cara sale de sus colores; lo que le apaga, lejos de la cara.
- La ocasión y el clima mandan sobre el gusto.

TEXTOS (tuteo, cálido, directo, cero jerga técnica de moda — "los tonos tierra te encienden la cara", no "eres otoño profundo"):
- "porque": media línea de por qué ESTA prenda resuelve el hueco.${
  p.motivo === "no_disponible"
    ? ' Sé honesta con qué tan cerca queda: si cambia el color o el tono (gris por café, blanco por crema), dilo tal cual ("cambia el gris por un café, el look se calienta un poco"); nunca digas que no se nota si sí se nota.'
    : ""
}
- "explicacion": UNA línea de por qué el look COMPLETO, ya con el cambio, te favorece. Sólo habla de prendas que están en el look.
- "tip": EL TOQUE, OPCIONAL. UNO solo, o NINGUNO (cadena vacía). Mejor sin tip que uno forzado o genérico ("dobla el dobladillo", "fájate la camisa" por default no cuentan). SOLO sobre prendas que están en el look (las que se quedan + la nueva): cómo llevarlas, no qué agregar. NUNCA menciones una prenda que no está en el look, ni como sugerencia (nada de "súmale un cinturón", "agrega un saco", "unos calcetines").
- "nombre": nombre corto y con personalidad para el look nuevo. No le inventes un momento ni un lugar que no estén en la ocasión (nada de "nocturno" en un look de día).

NUNCA repitas las etiquetas técnicas de la lista (formal-casual, smart-casual, regular, slim, liso…): son datos para ti, no palabras para ella. Habla de cómo se ve.`,
        messages: [
          {
            role: "user",
            content: [
              ocasion,
              clima,
              lineaPaleta,
              p.explicacionOriginal?.trim()
                ? `ASÍ SE ARMÓ EL LOOK (la intención; el texto nuevo la cuida pero ya no habla de lo que se fue): "${p.explicacionOriginal.trim()}"`
                : "",
              `SE QUEDAN EN EL LOOK:\n${p.resto.map((i) => `- ${describir(i)}`).join("\n")}`,
              `SE VA: ${describir(p.quitar)}\nPOR QUÉ: ${MOTIVO_TXT[p.motivo]}`,
              `CANDIDATAS (de su clóset):\n${candidatas.map((c, i) => `${i}. ${describir(c)}`).join("\n")}`,
            ]
              .filter(Boolean)
              .join("\n\n"),
          },
        ],
        output_config: {
          format: {
            type: "json_schema",
            schema: {
              type: "object",
              properties: {
                opciones: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      indice: { type: "integer", description: "Número de la candidata en la lista." },
                      porque: { type: "string" },
                      explicacion: { type: "string" },
                      tip: { type: "string" },
                      nombre: { type: "string" },
                    },
                    required: ["indice", "porque", "explicacion", "tip", "nombre"],
                    additionalProperties: false,
                  },
                },
              },
              required: ["opciones"],
              additionalProperties: false,
            },
          },
        },
      })
  );

  const block = res.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") return [];
  return leerOpciones(block.text, candidatas, elegidaAMano ? 1 : 3);
}

/**
 * Lee la respuesta del modelo SIN confiar en ella: índices fuera de rango o
 * repetidos se tiran, y un texto vacío no se pinta como si fuera uno. Exportada
 * para probarla sin red.
 */
export function leerOpciones(
  texto: string,
  candidatas: EngineItem[],
  maximo: number
): OpcionCambio[] {
  let parsed: { opciones?: unknown };
  try {
    parsed = JSON.parse(texto) as { opciones?: unknown };
  } catch {
    return [];
  }
  if (!Array.isArray(parsed.opciones)) return [];
  const vistos = new Set<string>();
  // "Distintas entre sí" se pide en el prompt y el modelo a veces no cumple
  // (2026-12-05: dos playeras verde oliva en el mismo trío). La misma categoría
  // en el mismo color no es otra opción: se queda la primera.
  const parecidas = new Set<string>();
  const out: OpcionCambio[] = [];
  for (const o of parsed.opciones as Record<string, unknown>[]) {
    const i = typeof o?.indice === "number" ? o.indice : -1;
    const item = Number.isInteger(i) ? candidatas[i] : undefined;
    if (!item || vistos.has(item.id)) continue;
    const s = (k: string, max: number) =>
      typeof o[k] === "string" ? (o[k] as string).trim().slice(0, max) : "";
    const explicacion = s("explicacion", 400);
    if (!explicacion) continue;
    const clave = `${item.attrs.categoria ?? ""}|${(item.attrs.color ?? "").trim().toLowerCase()}`;
    if (item.attrs.color && parecidas.has(clave)) continue;
    parecidas.add(clave);
    vistos.add(item.id);
    out.push({
      itemId: item.id,
      porque: s("porque", 240),
      explicacion,
      tip: s("tip", 300),
      nombre: s("nombre", 80) || "Tu look",
    });
    if (out.length >= maximo) break;
  }
  return out;
}
