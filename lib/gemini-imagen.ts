import { guardarReciboImagen, type QuienMide } from "@/lib/recibos";
import { costoImagenUsd } from "@/lib/proveedores/precios";

// LA PUERTA COMÚN DE LA GENERACIÓN DE IMÁGENES.
//
// La usan el try-on ("verme con este") y el avatar. Vivían con una copia cada
// uno del mismo fetch a Gemini, y la copia del avatar se quedó sin el
// reintento y sin el timeout que el try-on sí tenía — la misma clase de deriva
// silenciosa que lib/engine/contexto.ts existe para matar: dos caminos que
// hacen lo mismo hasta que uno mejora y el otro no.
//
// El modelo NO está en lib/models.ts a propósito: ahí viven las decisiones
// por tarea (qué modelo LEE, qué modelo decide) y aquí no hay tal decisión,
// hay un modelo de imagen y ya. El guard de modelos lo exceptúa explícitamente.
export const GEMINI_MODEL = "gemini-3-pro-image";

/**
 * El rápido. Se usó para los arquetipos del catálogo y el fallback
 * texto→imagen del render de prenda hasta el 2026-10-13 (hoy esas puertas van
 * en GEMINI_MODEL_ROPA, ver lib/archetype-image.ts). Medido el 2026-08-06
 * sobre la MISMA foto y el MISMO prompt de extracción: pro 17.3s de promedio,
 * flash 7.7s.
 */
export const GEMINI_MODEL_RAPIDO = "gemini-3.1-flash-image";

/**
 * EL DE LA ROPA: dibujar una prenda desde tu foto (lib/extraer-prenda.ts) y
 * vestir tu avatar con un look (lib/tryon.ts).
 *
 * NANO BANANA 3 DESDE EL 2026-12-19 (v0.2.424.0). Salió el 2026-12-08 al mismo
 * precio que 2.1. Ganado a ciegas con scripts/medir-nano-banana-3.ts (prompts
 * reales, modelo cambiado en la URL, sin escribir nada), regla escrita antes:
 *   - render desde foto: NB3 3 · 2.1 0 · iguales 9 (ganó en el saco de
 *     microcuadros, la franela estampada y el suéter de punto: textura fina);
 *   - try-on: NB3 6 · 2.1 0 · igual 1, en dos vueltas. La segunda existió
 *     porque en la primera el NB3 siempre quedó a la derecha y Roberto siempre
 *     eligió derecha: con NB3 a la izquierda lo volvió a elegir.
 * Más rápido en render (8.6 s contra 10.5 s de mediana), parejo en try-on. El
 * try-on lo calificó sólo con looks SUYOS: el parecido sólo lo juzga quien
 * conoce a la persona.
 *
 * Lo que sigue es la historia de 2.1 (2026-10-07), que entró ganándole a Pro:
 *
 * Ganado a ciegas: tres rondas, 26 casos con los prompts reales de stailist
 * (ropa de hombre lisa, prendas difíciles —corbata estampada, punto beige,
 * saco cruzado, lino— y ropa de mujer —tul, flores, parches, escudos—). Pro
 * no ganó ni un caso y falló dos veces por tiempo; 2.1 ganó las 4 filas donde
 * hubo diferencia y en las otras 22 se veían igual. Cuesta la cuarta parte
 * ($0.0336 contra $0.134 por imagen) y tarda menos (13.5 s contra 20 s).
 *
 * Sólo las tareas que se probaron: esas dos, y desde el 2026-10-13 también
 * el dibujo de prendas desde texto (lib/archetype-image.ts: la cápsula ideal,
 * las prendas descritas sin foto, los arquetipos del catálogo), medido aparte
 * con scripts/ab-dibujo-capsula.ts porque texto→imagen es otra tarea. El
 * avatar (crear tu cara y cuerpo), la foto de destino y el probador de la
 * wishlist siguen en GEMINI_MODEL: no entraron en la prueba, y en el avatar
 * el parecido es lo que más importa. Lo que nadie dibuja bien con ningún modelo: un logo
 * repetido (bolso con monograma); ahí la foto original rinde más.
 */
export const GEMINI_MODEL_ROPA = "gemini-nano-banana-3";

/**
 * EL DIBUJO DE PRENDAS DESDE TEXTO (lib/archetype-image.ts: la cápsula ideal,
 * las prendas descritas sin foto, los arquetipos del catálogo). Se separó de
 * GEMINI_MODEL_ROPA el 2026-12-19 porque la prueba de Nano Banana 3 midió foto
 * → imagen y try-on, no texto → imagen, que es otra tarea (en octubre se midió
 * aparte con scripts/ab-dibujo-capsula.ts). Sigue en 2.1 hasta medirlo.
 */
export const GEMINI_MODEL_DIBUJO_TEXTO = "gemini-nano-banana-2.1";

// EL SERVICIO DE IMÁGENES FALLA SOLO, Y HAY QUE CONTARLO CON ESO.
//
// Medido el 2026-08-06 contra gemini-3-pro-image con una llave y un prompt
// sanos: de 8 llamadas idénticas, 2 volvieron `500 INTERNAL` en ~200ms (tan
// rápido que ni lo intentó) y otra corrida murió con ETIMEDOUT de red. Las
// buenas tardan 13-18s. O sea: el fallo es intermitente y del lado de Google,
// no del prompt ni de las prendas.
//
// Antes, CUALQUIERA de esos tres finales —500, timeout de red, o excepción—
// salía como el mismo "generacion" sin leer siquiera el cuerpo de la
// respuesta. Por eso "está fallando el render" no se podía diagnosticar sin
// salir a interrogar la API a mano: el motivo se tiraba a la basura en la
// línea del `if (!gemRes.ok)`.
//
// Tres cosas, entonces: se lee el motivo, se reintenta lo que es reintentable,
// y ninguna espera puede comerse el presupuesto de la función.
const INTENTOS = 2;
/** Por intento. Las buenas tardan 13-18s; a los 30 ya no viene. */
const TIMEOUT_MS = 30_000;
/** Presupuesto total. Vercel corta la función a los 60s. */
const PRESUPUESTO_MS = 52_000;

/** 5xx y 429 son de ellos y suelen pasarse solos; un 400 es nuestro y no. */
function vaLaPena(status: number): boolean {
  return status === 429 || status >= 500;
}

type Parte = { text: string } | { inlineData: { mimeType: string; data: string } };

/**
 * LAS RAZONES CON QUE EL FILTRO DE GOOGLE SE NIEGA A DIBUJAR (2026-10-17).
 * Vienen en `finishReason` o en `promptFeedback.blockReason` de un 200 sin
 * imagen. No son una caída ni una llave mala: la misma entrada da lo mismo
 * siempre. La vigilancia no las cuenta como fallos (ver migración 0179).
 *
 * Fuera de la lista a propósito: OTHER y el 200 sin razón, que no se sabe qué
 * son y es mejor que sí despierten a alguien.
 */
const RAZONES_DEL_FILTRO = new Set([
  "SAFETY",
  "IMAGE_SAFETY",
  "PROHIBITED_CONTENT",
  "IMAGE_PROHIBITED_CONTENT",
  "RECITATION",
  "IMAGE_RECITATION",
  "BLOCKLIST",
  "SPII",
]);

export function esRazonDelFiltro(razon: string | null | undefined): boolean {
  return !!razon && RAZONES_DEL_FILTRO.has(razon);
}

/** Lo que se guarda en `ai_calls.motivo`: corto, y el filtro con su prefijo. */
export function motivoDelRecibo(motivo: string, filtro: string | null): string {
  return filtro ? `filtro:${filtro}` : motivo.slice(0, 200);
}

/**
 * Le pide UNA imagen a Gemini, reintentando lo que es reintentable y sin
 * pasarse del presupuesto de la función.
 *
 * Está aparte de generarTryon —que necesita Supabase, avatar y prendas— para
 * que esta lógica sí se pueda probar: `fetchImpl` y `ahora` se inyectan en los
 * tests. Antes no había nada que probar porque no había lógica: un `if (!ok)`
 * devolvía "generacion" y se acabó.
 */
export async function pedirImagen(
  parts: Parte[],
  opciones: {
    /** 3:4 retrato y cuerpo · 16:9 el sheet de 3 vistas · 1:1 la prenda ·
     *  4:3 la foto de destino (el recorte que menos pierde en la card). */
    aspecto?: "3:4" | "16:9" | "1:1" | "4:3";
    /** Por default el bueno. El render de prenda y el catálogo pueden pedir otro. */
    modelo?: string;
    /**
     * A quién se le apunta la imagen. `null` (o ausente) para los caminos que
     * NO son de una persona: los scripts de terminal que rellenan el catálogo
     * no tienen sesión, y medirlos como uso real ensuciaría el gasto por
     * usuaria. Es explícito a propósito, igual que el `ctx: null` de `medir`.
     *
     * Con contexto, cada imagen —salga o no— deja su fila en `ai_calls`. Esto
     * es lo que llenaba el hueco más caro del panel de IA: 157 imágenes en
     * veinte días que ningún recibo veía.
     */
    ctx?: (QuienMide & { tarea: string }) | null;
    fetchImpl?: typeof fetch;
    ahora?: () => number;
  } = {}
): Promise<{ data: string } | { motivo: string; filtro: string | null }> {
  const hacerFetch = opciones.fetchImpl ?? fetch;
  const modelo = opciones.modelo ?? GEMINI_MODEL;
  const ahora = opciones.ahora ?? (() => Date.now());
  const t0 = ahora();
  const ctx = opciones.ctx ?? null;
  // El recibo se escribe en UN solo lugar —aquí— y no en cada `return`: esta
  // función tiene cinco salidas distintas (imagen, 4xx, 5xx sin reintentos,
  // filtro de seguridad, timeout) y repartir el registro entre ellas es cómo
  // se pierde justo el caso raro que se quería medir.
  const registrar = async (ok: boolean, motivo: string | null = null) => {
    if (!ctx) return;
    await guardarReciboImagen(ctx.supabase, {
      userId: ctx.userId,
      tarea: ctx.tarea,
      modeloId: modelo,
      ms: ahora() - t0,
      ok,
      costoUsd: costoImagenUsd(modelo),
      motivo,
    });
  };
  const cuerpo = JSON.stringify({
    contents: [{ parts }],
    generationConfig: {
      responseModalities: ["IMAGE"],
      imageConfig: { aspectRatio: opciones.aspecto ?? "3:4" },
    },
  });

  let motivo = "sin intentos";
  // La razón del filtro, si fue el filtro. Viaja aparte del texto para que
  // quien llama decida sin parsear (app/api/render-prenda: no pagar el
  // respaldo cuando el problema son los derechos de autor).
  let filtro: string | null = null;
  for (let intento = 1; intento <= INTENTOS; intento++) {
    // Nunca se arranca un intento que no cabe: uno colgado se comería los 60s
    // de Vercel y la persona no vería ni el error.
    const restante = PRESUPUESTO_MS - (ahora() - t0);
    if (intento > 1 && restante < 8_000) {
      motivo = `${motivo} (sin tiempo para reintentar)`;
      break;
    }
    try {
      const res = await hacerFetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${process.env.GOOGLE_GENERATIVE_AI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: cuerpo,
          signal: AbortSignal.timeout(Math.min(TIMEOUT_MS, Math.max(restante, 1))),
        }
      );
      if (!res.ok) {
        // El cuerpo SÍ se lee: es la única forma de distinguir "se cayó su
        // servicio" de "la llave no sirve" o "el prompt no pasó el filtro".
        const txt = await res.text().catch(() => "");
        let mensaje = txt.slice(0, 300);
        try {
          mensaje = (JSON.parse(txt)?.error?.message as string) ?? mensaje;
        } catch {}
        motivo = `HTTP ${res.status}: ${mensaje}`;
        console.error(`[imagen] ${modelo} ${intento}/${INTENTOS} — ${motivo}`);
        if (!vaLaPena(res.status)) break;
        continue;
      }
      const data = await res.json();
      const img = data?.candidates?.[0]?.content?.parts?.find(
        (p: { inlineData?: { data?: string } }) => p.inlineData?.data
      );
      if (img) {
        await registrar(true);
        return { data: img.inlineData.data as string };
      }
      // 200 sin imagen: casi siempre el filtro de seguridad. No se reintenta
      // —la misma entrada da lo mismo— pero sí se deja dicho por qué.
      const razon =
        data?.candidates?.[0]?.finishReason ?? data?.promptFeedback?.blockReason;
      motivo = `respondió sin imagen${razon ? ` (${razon})` : ""}`;
      if (esRazonDelFiltro(razon)) filtro = razon as string;
      console.error(`[imagen] ${modelo} — ${motivo}`);
      break;
    } catch (e) {
      // Timeout de red o corte de conexión: los dos son reintentables y los dos
      // salían antes como "generacion" a secas.
      motivo =
        e instanceof Error && e.name === "TimeoutError"
          ? `sin respuesta en ${Math.round(TIMEOUT_MS / 1000)}s`
          : `red: ${e instanceof Error ? e.message : "falló"}`;
      console.error(`[imagen] ${modelo} ${intento}/${INTENTOS} — ${motivo}`);
    }
  }
  await registrar(false, motivoDelRecibo(motivo, filtro));
  return { motivo, filtro };
}

