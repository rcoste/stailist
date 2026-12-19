// ¿NANO BANANA 3 DIBUJA MEJOR QUE 2.1? — prueba a ciegas de imagen
//
// Uso: npx tsx scripts/medir-nano-banana-3.ts --control=<modelo> --retador=<modelo> --salida=<carpeta>
//   (la corrida del 2026-12-19: control Nano Banana 2.1, retador Nano Banana 3;
//   los nombres van por opción porque un script nuevo no escribe modelos a mano)
//
// QUÉ HACE. Corre los prompts REALES de producción —el render de prenda desde
// su foto (extraerPrendaConMotivo) y el try-on (generarTryon)— dos veces cada
// caso: A con --control y B con --retador. El modelo se cambia en el ÚLTIMO
// momento, en la URL de
// la llamada a Google, así que el código de producción no se toca. NO ESCRIBE
// NADA: los recibos van apagados (ctx/tarea null) y la subida del try-on al
// storage se intercepta y no sale. Las imágenes quedan en --salida.
//
// LOS CASOS. Los mismos dos clósets de las pruebas de octubre (el de Roberto,
// ropa de hombre; el de Val, ropa de mujer: decisión de Roberto del 2026-10-07),
// eligiendo lo DIFÍCIL de dibujar: estampados, cuadros finos, punto, tul,
// logos, calzado, sastrería. Y 3 try-ons por persona con looks suyos recientes.
//
// LA REGLA, ESCRITA ANTES DE GENERAR (2026-12-19). Roberto elige a ciegas en
// cada caso: izquierda / derecha / se ven igual / ninguna sirve. Por separado
// para render y para try-on:
//   - Cambia a Nano Banana 3 si GANA MÁS casos que 2.1, NO tiene más casos
//     inservibles (fallo técnico, filtro o "ninguna sirve" en su lado), y su
//     tiempo mediano no pasa de 1.3× el de 2.1.
//   - Empate en victorias → se queda 2.1: cuestan lo mismo ($0.0336 por imagen
//     1K), así que cambiar sin ganar es riesgo sin premio.
//   - Un fallo técnico de un lado cuenta como victoria del otro.
// Predicción: muchos "se ven igual" (en octubre fueron 15 de 26 entre 2.1 y Pro);
// la diferencia, si la hay, en estampados y logos.
//
// RESULTADO (2026-12-19) → ✅ SALE en los dos (v0.2.424.0):
//   render: NB3 3 · 2.1 0 · iguales 9 (5 de su ropa, 4 de la de Val), 0 fallos;
//     mediana 8.6 s contra 10.5 s.
//   try-on: NB3 6 · 2.1 0 · igual 1. Primera vuelta 3-0 con NB3 siempre a la
//     derecha (sospecha de sesgo de lado); segunda vuelta (--persona=hombre
//     --saltar=3 --tryons=4) con NB3 dos veces a cada lado: 3-0-1, y lo eligió
//     también a la izquierda. Mediana parecida (15 s).
//   Los casos de Val salieron de la página: Roberto no puede juzgar el parecido
//   de otra persona, y usar su clóset había que preguntarlo otra vez.
//   El dibujo desde TEXTO (archetype-image) no se midió: queda en 2.1.
import { AsyncLocalStorage } from "node:async_hooks";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { extraerPrendaConMotivo } from "../lib/extraer-prenda";
import { garmentDescPlain } from "../lib/garment-desc";
import { generarTryon } from "../lib/tryon";
import { GEMINI_MODEL_ROPA } from "../lib/gemini-imagen";

for (const l of readFileSync(".env.local", "utf8").split("\n")) {
  const i = l.indexOf("=");
  if (i > 0 && !l.startsWith("#"))
    process.env[l.slice(0, i)] ??= l.slice(i + 1).trim().replace(/^"|"$/g, "");
}
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];
const SALIDA = arg("salida") ?? "/tmp/nb3";
mkdirSync(SALIDA, { recursive: true });

const CONTROL = arg("control") ?? GEMINI_MODEL_ROPA;
const RETADOR = arg("retador");
if (!RETADOR) {
  console.error("falta --retador=<modelo de imagen>");
  process.exit(1);
}
const LAB = "_lab-nb3/";

const ROBERTO = "ad98e8bc-6ad5-4ae5-a7e1-83b451f0f203";
const VAL = "1dd21553-c904-41d7-897f-3be5ff600ede";
const PRENDAS: Record<string, string[]> = {
  [ROBERTO]: [
    "66423ee0", // saco gris de microcuadros (moiré)
    "173ea149", // camisa de franela beige estampada
    "209f3e2f", // camisa de franela gris a rayas
    "698fa05e", // corbata amarilla estampada
    "216b7b94", // derby café
    "d2b3a495", // suéter beige de medio cierre (punto)
    "fca3e2aa", // polar Patagonia (logo)
    "9d7dab8c", // puffer con capucha Uniqlo
  ],
  [VAL]: [
    "da0d0ea5", // pantalones amplios estampados
    "2a776759", // suéter de punto con estampado
    "8b91fd7d", // vestido tipo polo a rayas
    "31e34c97", // camisa floral
    "309860bf", // falda midi de tul
    "aa4bf17f", // tenis Reebok clásicos
    "55afe640", // sudadera GAP (logo)
    "ee106f40", // bolso bandolera con bordado
  ],
};
const TRYONS_POR_PERSONA = Number(arg("tryons") ?? 3);
// Ronda 2 de try-on (2026-12-19): sólo looks de Roberto, saltando los ya usados.
// El try-on se juzga por PARECIDO, y eso sólo lo puede calificar quien conoce a
// la persona: Roberto no puede juzgar el de Val.
const SOLO_PERSONA = arg("persona"); // "hombre" | "mujer"
const SALTAR_LOOKS = Number(arg("saltar") ?? 0);
const SOLO = arg("solo"); // "render" | "tryon": correr sólo una clase de casos

// ── El cambio de modelo y la captura, en la puerta de salida ──
type Lado = { lado: "A" | "B"; caso: string };
const enCurso = new AsyncLocalStorage<Lado>();
const tiempos: Record<string, number> = {};
const fetchOriginal = globalThis.fetch;
globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  let url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const ctx = enCurso.getStore();
  if (url.includes("generativelanguage.googleapis.com") && url.includes(":generateContent") && ctx) {
    url = url.replace(`/models/${GEMINI_MODEL_ROPA}:`, `/models/${ctx.lado === "B" ? RETADOR : CONTROL}:`);
    const t0 = Date.now();
    const res = await fetchOriginal(url, init);
    tiempos[`${ctx.caso}|${ctx.lado}`] = Date.now() - t0;
    try {
      const j = await res.clone().json();
      const parte = j?.candidates?.[0]?.content?.parts?.find((p: { inlineData?: { data?: string } }) => p.inlineData?.data);
      if (parte) writeFileSync(`${SALIDA}/${ctx.caso}-${ctx.lado}.jpg`, Buffer.from(parte.inlineData.data, "base64"));
    } catch {
      /* la respuesta no era JSON: pedirImagen reporta el motivo */
    }
    return res;
  }
  return fetchOriginal(input, init);
};

// La subida y la firma del try-on de laboratorio NUNCA salen.
const fetchSupabase: typeof fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.includes(`/storage/v1/object/prendas/${LAB}`))
    return new Response(JSON.stringify({ Key: "lab", Id: "lab" }), { status: 200 });
  if (url.includes(`/storage/v1/object/sign/prendas/${LAB}`))
    return new Response(JSON.stringify({ signedURL: "/lab" }), { status: 200 });
  return fetchOriginal(input, init);
};

async function main() {
  const s: SupabaseClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { global: { fetch: fetchSupabase } }
  );
  const casos: { caso: string; tipo: "render" | "tryon"; persona: string; que: string; correr: () => Promise<unknown> }[] = [];

  for (const [userId, prefijos] of Object.entries(PRENDAS)) {
    const persona = userId === ROBERTO ? "hombre" : "mujer";
    if (SOLO_PERSONA && persona !== SOLO_PERSONA) continue;
    const { data: items } = await s
      .from("items")
      .select("id, photo_path, attrs")
      .eq("user_id", userId)
      .is("deleted_at", null);
    for (const pre of prefijos) {
      const it = (items ?? []).find((x) => (x.id as string).startsWith(pre));
      if (!it) throw new Error(`no encontré ${pre}`);
      const attrs = it.attrs as Record<string, string>;
      const fuente = (it.photo_path as string | null) ?? attrs.origen_foto;
      const { data: blob } = await s.storage.from("prendas").download(fuente);
      if (!blob) throw new Error(`sin foto ${pre}`);
      const foto = { base64: Buffer.from(await blob.arrayBuffer()).toString("base64"), mediaType: blob.type || "image/jpeg" };
      writeFileSync(`${SALIDA}/r-${pre}-foto.jpg`, Buffer.from(foto.base64, "base64"));
      const quePrenda = garmentDescPlain({
        nombre: attrs.nombre, color: attrs.color, categoria: attrs.categoria, formalidad: attrs.formalidad,
        temporada: attrs.temporada, largo: attrs.largo, corte: attrs.corte, manga: attrs.manga,
        patron: attrs.patron, material: attrs.material, visual: attrs.visual,
      } as never);
      casos.push({
        caso: `r-${pre}`,
        tipo: "render",
        persona,
        que: attrs.nombre,
        correr: () => extraerPrendaConMotivo(foto, { quePrenda, categoria: attrs.categoria, aspecto: "3:4" }, null),
      });
    }

    const { data: looks, error: errLooks } = await s
      .from("outfits")
      .select("id, item_ids, tip, title")
      .eq("user_id", userId)
      .eq("source", "daily")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(40);
    if (errLooks) throw errLooks;
    const elegidos = (looks ?? []).filter((o) => (o.item_ids as string[]).length >= 3).slice(0, TRYONS_POR_PERSONA * 3);
    // Uno de cada tres, para no tomar tres variantes del mismo trío.
    const unoDeTres = (looks ?? []).filter((o) => (o.item_ids as string[]).length >= 3).filter((_, i) => i % 3 === 0);
    for (const o of (SALTAR_LOOKS ? unoDeTres.slice(SALTAR_LOOKS) : elegidos.filter((_, i) => i % 3 === 0)).slice(0, TRYONS_POR_PERSONA)) {
      const pre = (o.id as string).slice(0, 8);
      casos.push({
        caso: `t-${pre}`,
        tipo: "tryon",
        persona,
        que: (o.title as string) ?? "look",
        correr: () =>
          generarTryon({
            supabase: s,
            userId,
            itemIds: o.item_ids as string[],
            tip: (o.tip as string | null) ?? null,
            cachePath: `${LAB}${pre}.jpg`,
            origin: "https://stailist.co",
            tarea: null,
          }),
      });
    }
  }

  if (SOLO) casos.splice(0, casos.length, ...casos.filter((c) => c.tipo === SOLO));
  console.log(`casos: ${casos.length} (${casos.filter((c) => c.tipo === "render").length} renders, ${casos.filter((c) => c.tipo === "tryon").length} try-ons)`);
  const resultado: Record<string, unknown>[] = [];
  const cola = [...casos];
  const trabajador = async () => {
    while (cola.length) {
      const c = cola.shift()!;
      const [a, b] = await Promise.all(
        (["A", "B"] as const).map((lado) =>
          enCurso.run({ lado, caso: c.caso }, () => c.correr().catch((e: Error) => ({ error: e.message })))
        )
      );
      const fallo = (r: unknown) => {
        const o = r as Record<string, unknown> | null;
        return !o || "motivo" in o || "error" in o ? JSON.stringify(o).slice(0, 160) : null;
      };
      const fila = {
        caso: c.caso, tipo: c.tipo, persona: c.persona, que: c.que,
        msA: tiempos[`${c.caso}|A`] ?? null, msB: tiempos[`${c.caso}|B`] ?? null,
        falloA: fallo(a), falloB: fallo(b),
      };
      resultado.push(fila);
      console.log(`· ${c.caso} ${c.que} · A ${fila.msA}ms${fila.falloA ? " FALLO" : ""} · B ${fila.msB}ms${fila.falloB ? " FALLO " + fila.falloB : ""}`);
    }
  };
  await Promise.all([trabajador(), trabajador(), trabajador()]);
  writeFileSync(`${SALIDA}/resultado.json`, JSON.stringify(resultado, null, 2));
  console.log(`listo: ${SALIDA}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
