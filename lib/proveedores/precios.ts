// Cuánto cuesta cada modelo, por millón de tokens.
//
// POR QUÉ EXISTE
// Roberto, al ver la factura de agosto: "no puede ser que salga carísimo".
// Tenía razón en el instinto y no en la causa — el pico fue volumen mío de
// laboratorio, no el modelo. Pero salió a la luz algo peor: NADIE sabía cuánto
// costaba nada. La factura de Anthropic llega por día y por modelo, así que
// "¿cuánto cuesta armar un look?" y "¿cuánto cuesta leer una prenda?" eran
// sospechas, no datos.
//
// De aquí sale el número que se guarda con cada llamada. Con eso, la pregunta
// "¿nos conviene un modelo más barato?" se contesta con aritmética en vez de
// con corazonadas.
//
// VERIFICADO el 2026-08-05 contra la documentación oficial:
//   platform.claude.com/docs/en/about-claude/pricing
//   ai.google.dev/gemini-api/docs/pricing
// Si un modelo no está aquí, su costo sale null — se guardan los tokens y la
// pantalla muestra "—". Un precio inventado es peor que ningún precio: se ve
// igual de creíble y decide mal.

export type Precio = {
  /** USD por millón de tokens de entrada. */
  entrada: number;
  /** USD por millón de tokens de salida. */
  salida: number;
  /**
   * Precio que entra en vigor en una fecha futura (ISO). Nació para el aumento
   * anunciado de Sonnet 5 en septiembre de 2026, que al final no ocurrió (ver
   * abajo). Hoy ningún modelo lo usa; queda para el próximo aumento anunciado.
   */
  sube?: { desde: string; entrada: number; salida: number };
};

export const PRECIOS: Record<string, Precio> = {
  // Anthropic
  "claude-opus-5": { entrada: 5, salida: 25 },
  "claude-opus-4-8": { entrada: 5, salida: 25 },
  // El aumento a $3/$15 anunciado para el 2026-09-01 NO ocurrió: Anthropic dejó
  // $2/$10 como precio estándar (verificado el 2026-10-05 en
  // platform.claude.com/docs/en/about-claude/pricing). Mientras el `sube`
  // siguió aquí, cada recibo de Sonnet desde septiembre salió 1.5× caro: el
  // panel y el correo decían ~$2.79 donde la consola de Anthropic decía ~$1.90.
  "claude-sonnet-5": { entrada: 2, salida: 10 },
  "claude-sonnet-4-6": { entrada: 3, salida: 15 },
  "claude-haiku-4-5-20251001": { entrada: 1, salida: 5 },
  // Precio para prompts de hasta 100K tokens (arriba de eso cuesta 5×; aquí
  // ninguna llamada se acerca). Verificado el 2026-10-21 en la tabla de
  // modelos de platform.claude.com.
  "claude-haiku-5-5": { entrada: 0.1, salida: 0.5 },

  // Google. Los precios de entrada de Gemini son por texto/imagen/video; el
  // audio cuesta más y aquí no lo usamos.
  // Precio INTRODUCTORIO: la mitad de 3.6 Flash hasta el 31 de diciembre de
  // 2026 (anuncio de Google del 2026-08-14). Después sube — si 3.7 gana la
  // comparación y se queda, hay que volver aquí en enero o el recibo del
  // panel de IA empezará a mentir hacia abajo.
  "gemini-3.7-flash": { entrada: 0.75, salida: 3.75 },
  "gemini-3.6-flash": { entrada: 1.5, salida: 7.5 },
  "gemini-3.5-flash": { entrada: 1.5, salida: 9 },
  "gemini-3.5-flash-lite": { entrada: 0.3, salida: 2.5 },
  "gemini-3.1-flash-lite": { entrada: 0.25, salida: 1.5 },
  "gemini-2.5-flash": { entrada: 0.3, salida: 2.5 },
  "gemini-2.5-flash-lite": { entrada: 0.1, salida: 0.4 },
  // Gemini Pro cobra el doble arriba de 200k tokens de entrada. Nuestras
  // llamadas más grandes rondan los 10k, así que el tramo caro no aplica.
  "gemini-3.1-pro-preview": { entrada: 2, salida: 12 },
  "gemini-2.5-pro": { entrada: 1.25, salida: 10 },

  // Vía OpenRouter. Estos precios son SÓLO para el estimado que se muestra
  // antes de lanzar: el costo que se guarda con cada lectura viene del propio
  // OpenRouter en la respuesta, así que si mueven una tarifa el número real
  // sigue siendo correcto aunque esta tabla envejezca. Tomados de su catálogo
  // el 2026-08-05.
  "moonshotai/kimi-k2.6": { entrada: 0.589, salida: 2.48 },
  "qwen/qwen3-vl-32b-instruct": { entrada: 0.1, salida: 0.42 },
  "meta-llama/llama-4-scout": { entrada: 0.1, salida: 0.3 },
  "mistralai/mistral-small-3.2-24b-instruct": { entrada: 0.09, salida: 0.25 },
};

/**
 * Lo que costó una llamada, en dólares. null si el modelo no tiene precio
 * conocido — para OpenRouter el costo real viene en la propia respuesta.
 *
 * `cuando` existe para que el estimado de una corrida futura pueda preguntarse
 * "¿y en septiembre?", y para que un costo guardado se pueda recalcular con el
 * precio que estaba vigente ese día.
 */
export function costoUsd(
  modeloId: string,
  tokens: { entrada: number; salida: number },
  cuando: Date = new Date()
): number | null {
  const p = PRECIOS[modeloId];
  if (!p) return null;
  const vigente =
    p.sube && cuando >= new Date(p.sube.desde)
      ? { entrada: p.sube.entrada, salida: p.sube.salida }
      : { entrada: p.entrada, salida: p.salida };
  return (
    (tokens.entrada * vigente.entrada) / 1_000_000 +
    (tokens.salida * vigente.salida) / 1_000_000
  );
}

// ─── LO QUE CUESTA UNA IMAGEN ────────────────────────────────────────────────
//
// POR QUÉ NO CABE EN LA TABLA DE ARRIBA: un modelo de imagen no cobra por token
// de texto. Cobra por imagen generada, y el precio depende del tamaño. Por eso
// `lib/gemini-imagen.ts` estuvo declarado exento de recibo desde que existe el
// candado de cobertura, con la razón escrita: "falta tarifa por imagen antes de
// poder medirla". Esta es esa tarifa.
//
// Y ERA EL HUECO GRANDE, no un detalle. Medido el 2026-09-02 contra producción:
// entre el 13 de agosto y hoy se generaron 157 imágenes (120 renders de prenda,
// 26 try-ons, 6 destinos, 5 avatares) = ~$21. En la misma ventana, TODOS los
// recibos de texto que sí se guardaban suman $2.58. O sea que el panel de IA
// veía el 11% del gasto y la conclusión "la app cuesta ~$18 al mes" estaba
// hecha sobre esa novena parte.
//
// VERIFICADO el 2026-09-02 en ai.google.dev/gemini-api/docs/pricing. Google lo
// publica como tokens de salida (1120 tokens por imagen de 1K/2K) y da el
// equivalente por imagen; se guarda el equivalente porque es lo que se puede
// comprobar contra la factura.
export const PRECIOS_IMAGEN: Record<string, number> = {
  // Nano Banana Pro. Desde el 2026-10-07 sólo avatar, destinos y los try-on de
  // wishlist: render de prenda y try-on pasaron a Nano Banana 2.1.
  "gemini-3-pro-image": 0.134,
  // Nano Banana 3 (GEMINI_MODEL_ROPA desde el 2026-12-19): render de prenda
  // desde foto y try-on. $0.0336 por imagen de 1K, igual que 2.1 hasta 4K
  // (salió el 2026-12-08; el precio, de fuentes que citan la página de Gemini).
  "gemini-nano-banana-3": 0.0336,
  // Nano Banana 2.1 (GEMINI_MODEL_DIBUJO_TEXTO): dibujo de prendas desde texto.
  // $0.0336 por imagen de 1K, según la página de precios de Gemini del 2026-10-07.
  "gemini-nano-banana-2.1": 0.0336,
  // Nano Banana 2. Sólo los arquetipos del catálogo (lib/archetype-image.ts).
  "gemini-3.1-flash-image": 0.067,
  // No se usan hoy; quedan para que un cambio de modelo no nazca sin precio.
  "gemini-3.1-flash-lite-image": 0.0336,
  "gemini-2.5-flash-image": 0.039,
};

/**
 * Lo que costó generar UNA imagen, en dólares. null si el modelo no tiene
 * tarifa conocida — misma regla que arriba: inventar un precio es peor que no
 * tenerlo, porque se ve igual de creíble y decide mal.
 *
 * OJO con el 4K: `gemini-3-pro-image` cobra $0.24 en 4K en vez de $0.134. La
 * app no pide 4K en ningún camino (los aspectos son 3:4, 16:9, 1:1 y 4:3 a
 * resolución por default), así que se cobra la tarifa de 1K/2K. Si algún día se
 * pide 4K, este número se queda corto y hay que partirlo por tamaño.
 */
export function costoImagenUsd(modeloId: string): number | null {
  return PRECIOS_IMAGEN[modeloId] ?? null;
}

/** Para la pantalla: "$0.0031" y no "$0.00" ni "$0.003100000000001". */
export function formatoUsd(v: number | null): string {
  if (v === null) return "—";
  if (v === 0) return "$0";
  if (v < 0.01) return `$${v.toFixed(4)}`;
  if (v < 1) return `$${v.toFixed(3)}`;
  return `$${v.toFixed(2)}`;
}
