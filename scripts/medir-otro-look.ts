// ¿"OTRO LOOK" REPITE MENOS SIN EMPEORAR? — medición en seco de lib/engine/racha.ts
//
// Uso: npx tsx scripts/medir-otro-look.ts [--n=24] [--salida=<ruta.json>]
//
// QUÉ HACE. Toma momentos REALES en que alguien pidió "otro look" (la 2ª, 3ª…
// generación de una racha, sin ancla, ni semana ni planeados) y los repite dos
// veces con el mismo pipeline de producción (armarLooks): A sin la regla, B con
// ella. Los dos lados ven lo mismo: el clóset de hoy, los looks de los 14 días
// anteriores a ese momento (recentCombos) y los de la racha. NO ESCRIBE NADA en
// ninguna cuenta y no deja recibos (quien = null): es laboratorio.
//
// POR QUÉ ASÍ Y NO CON VOTOS. Roberto (2026-12-19): "corre tú, haz tu rúbrica
// y tú mide, evalúa y optimiza". La regla dura 1 del improvement loop pide su
// voto; se rompe con su autorización y la compensan tres varas que no dependen
// de él: el conteo (el mecanismo), la rúbrica PAREADA sobre el mismo momento
// (válida para reglas: los dos lados corren el mismo juez y su sesgo se
// cancela) y el juez de producción. Más la revisión a ojo de los peores pares.
//
// LA REGLA, ESCRITA ANTES DE CORRER (2026-12-19):
//   GATE (contable, va primero): las prendas de los looks de B que ya salieron
//   en la racha bajan AL MENOS A LA MITAD respecto a A (B ≤ 0.5 × A, sobre
//   todos los looks del trío). Si no, la regla no hace lo que dice y se cierra
//   aquí sin mirar calidad.
//   CALIDAD (no-inferioridad), las tres:
//     1. Rúbrica pareada: diferencia media B − A ≥ −0.15 (escala 1-5).
//     2. A no gana claramente: en los momentos decididos, A no gana con
//        p < 0.10 (sign test).
//     3. Juez de producción: los looks rechazados de B no superan a los de A
//        en más de 2.
//   Si pasa el gate y las tres, sale. Si falla una, no sale, y se escribe cuál.
//
// RONDA 1 (2026-12-19, 24 momentos, 20 personas): NO SALIÓ. Gate 32% → 25%
// (pedía ≤ 16%). Calidad sin daño: rúbrica +0.06 ± 0.11, gana B 16-8, juez A 2
// rechazados · B 0. Donde la regla actuó (14) la repetición bajó 25% → 13%;
// los otros 10 eran clósets de 6-10 prendas con 1-2 calzados, donde repetir es
// inevitable y la regla no actúa a propósito. Ver eso DESPUÉS no la salva.
//
// RONDA 2 — REGLA NUEVA, ESCRITA ANTES DE CORRER, SOBRE MOMENTOS NUEVOS
// (--excluir=<json de la ronda 1>, --ronda=2):
//   GATE: sólo en momentos con clóset de ≥ 15 prendas (definido por el clóset,
//   NO por si la regla actuó, para no elegir por el resultado), B ≤ 0.5 × A.
//   Necesita al menos 12 momentos evaluables; si no los hay, no decide.
//   CALIDAD: las mismas tres de arriba, sobre TODOS los momentos.
//
// RONDA 2 (2026-12-19, 30 momentos nuevos, 28 personas): NO SALIÓ. Gate en
// clóset ≥ 15 (n=23): 43 → 39. Calidad otra vez sin daño (B−A −0.05 ± 0.07;
// juez A 4 rechazados · B 0). Diagnóstico: lo que sigue repitiendo son prendas
// vistas UNA vez fuera de la pantalla (las pestañas del trío), que la regla
// deja pasar a propósito.
//
// RONDA 3 — ÚLTIMA. Versión fuerte: descansa TODO lo enseñado en la racha
// (VECES_PARA_DESCANSAR = 1), con las mismas protecciones. Momentos nuevos
// (excluye rondas 1 y 2). Regla idéntica a la ronda 2. Si no pasa, la
// conclusión es que esto no se resuelve sacando prendas del clóset y no sale.
//
// RONDA 3 (2026-12-19, 30 momentos nuevos, 26 personas): NO SALIÓ. 109/262
// (42%) → 86/258 (33%); en clóset ≥ 15, 81 → 52. Calidad sin daño (B−A −0.05 ±
// 0.06; juez A 4 · B 1). DIAGNÓSTICO de las 86 que B siguió repitiendo: 32 sin
// ninguna intercambiable sin ver, 31 con una sola, 23 con 2+ que la protección
// vieja frenaba. Dos errores: (1) la VARA contaba repetición que nadie puede
// evitar —el techo con la regla perfecta era ~−42%, nunca −50%—; (2) la
// PROTECCIÓN era gruesa (formalidad exacta, y contaba como alternativas las ya
// vistas).
//
// RONDA 4 — ESCRITA ANTES DE CORRER. Protección nueva en racha.ts (2+
// intercambiables sin ver: misma categoría, formalidad a un escalón). Momentos
// nuevos (excluye rondas 1-3).
//   GATE: repetición EVITABLE —una prenda ya enseñada que se repite teniendo
//   2+ intercambiables sin ver, la misma definición que la regla
//   (alternativasIntercambiables)— B ≤ 0.5 × A. Decide sólo si A tiene ≥ 20.
//   CALIDAD: las mismas tres, sobre todos los momentos.
//   Predicción: la evitable baja ≥ 70%; la calidad, como en las rondas 1-3.
//
// RONDA 4 (2026-12-19, 30 momentos, 25 personas): NO SALIÓ. Evitable 60 → 0
// (pasa), pero calidad NO: B−A −0.16 ± 0.09, gana A 20-9 (p 0.06); juez A 0 ·
// B 2. A ojo, real: le quitó a una persona sus dos puffer y le puso la mostaza
// en los tres looks encima de un blazer; a otra, blazer bajo chaqueta de piel.
// Dosis-respuesta: quitar más → peor (R2/R3 −0.05, R4 −0.16).
//
// RONDA 5 — ESCRITA ANTES DE CORRER. Dosis media: descansa sólo lo de la
// pantalla y lo visto 2+ veces, con la protección fina. Momentos nuevos
// (excluye 1-4). Misma vara que la ronda 4 (evitable B ≤ 0.5 × A, A ≥ 20; y
// las tres de calidad). Predicción: evitable −50% a −65% (puede quedar justo en
// la raya); calidad entre −0.05 y −0.10.
//
// RONDA 5 (2026-12-19, 28 momentos, 23 personas): ✅ SALIÓ (v0.2.423.0).
// Evitable 58 → 26 (−55%); rúbrica B−A −0.06 ± 0.10; gana B 14 · A 13; juez
// A 6 · B 1 rechazados. A ojo, los cuatro peores pares de B son looks que alguien
// se pone (gabardina con flats en vez de los botines de siempre).
import { readFileSync, writeFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cargarBaseDelMotor, construirContexto, type BaseDelMotor } from "../lib/engine/contexto";
import { armarLooks } from "../lib/engine/pipeline";
import { evaluarLook, type BriefRubrica } from "../lib/engine/rubrica";
import { puntajeDeNota } from "../lib/comparador/juez-pareado";
import { pBinomial } from "../lib/comparador/motor";
import { registroDelPerfil, estiloDelPerfil, colorDelPerfil } from "../lib/evales/evales";
import { alternativasIntercambiables, looksDeLaRacha, prendasCansadasDeLaRacha, MIN_ALTERNATIVAS } from "../lib/engine/racha";
import type { Weather } from "../lib/weather";

for (const l of readFileSync(".env.local", "utf8").split("\n")) {
  const i = l.indexOf("=");
  if (i > 0 && !l.startsWith("#"))
    process.env[l.slice(0, i)] ??= l.slice(i + 1).trim().replace(/^"|"$/g, "");
}

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];
const N = Number(arg("n") ?? 24);
const SALIDA = arg("salida") ?? "/tmp/medir-otro-look.json";
const POR_PERSONA = 3;
const RONDA = Number(arg("ronda") ?? 1);
const CLOSET_EVALUABLE = 15;
const EXCLUIR = new Set<string>(
  arg("excluir")
    ? (JSON.parse(readFileSync(arg("excluir")!, "utf8")) as { t?: string }[]).map((r) => r.t ?? "")
    : []
);
const GAP_RACHA_MS = 20 * 60 * 1000;

type Fila = {
  id: string;
  user_id: string;
  item_ids: string[];
  created_at: string;
  grupo_generacion: string | null;
  occasion: string | null;
  plan: string | null;
  weather: Weather | null;
  planned_for: string | null;
  plan_semana: unknown;
};

type Momento = { userId: string; t: number; principal: Fila };

// Generador determinista para que la muestra se pueda repetir.
function barajar<T>(xs: T[], semilla = 19122026): T[] {
  let s = semilla;
  const r = () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  return xs.map((x) => [r(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
}

async function momentosDeRacha(s: SupabaseClient): Promise<{ momentos: Momento[]; todas: Fila[] }> {
  const desde = new Date(Date.now() - 120 * 24 * 3600 * 1000).toISOString();
  const todas: Fila[] = [];
  for (let off = 0; ; off += 1000) {
    const { data, error } = await s
      .from("outfits")
      .select("id, user_id, item_ids, created_at, grupo_generacion, occasion, plan, weather, planned_for, plan_semana")
      .eq("source", "daily")
      .is("deleted_at", null)
      .or("gen_status.is.null,gen_status.eq.ready")
      .gte("created_at", desde)
      .order("created_at")
      .range(off, off + 999);
    if (error) throw error;
    todas.push(...((data ?? []) as Fila[]));
    if (!data || data.length < 1000) break;
  }
  // Paginado: PostgREST corta en 1000 filas SIN avisar (trampa conocida).
  const tiempos: { user_id: string; created_at: string; data: { anclas?: number } }[] = [];
  for (let off = 0; ; off += 1000) {
    const { data, error } = await s
      .from("events")
      .select("user_id, created_at, data")
      .eq("type", "generation_timing")
      .gte("created_at", desde)
      .order("created_at")
      .range(off, off + 999);
    if (error) throw error;
    tiempos.push(...((data ?? []) as typeof tiempos));
    if (!data || data.length < 1000) break;
  }
  const anclada = (f: Fila) => {
    const t = Date.parse(f.created_at);
    return tiempos.some(
      (e) =>
        e.user_id === f.user_id &&
        Math.abs(Date.parse(e.created_at) - t) < 120_000 &&
        Number(e.data?.anclas ?? 0) > 0
    );
  };

  // Generaciones = principales (sin grupo); los alternos cuelgan de ellas.
  const principales = todas.filter((f) => !f.grupo_generacion && !f.planned_for && !f.plan_semana);
  const porPersona = new Map<string, Fila[]>();
  for (const f of principales) porPersona.set(f.user_id, [...(porPersona.get(f.user_id) ?? []), f]);

  const momentos: Momento[] = [];
  for (const [userId, gens] of porPersona) {
    const candidatos: Momento[] = [];
    for (let i = 1; i < gens.length; i++) {
      const t = Date.parse(gens[i].created_at);
      if (t - Date.parse(gens[i - 1].created_at) > GAP_RACHA_MS) continue;
      if (anclada(gens[i])) continue;
      if (EXCLUIR.has(new Date(t).toISOString())) continue;
      candidatos.push({ userId, t, principal: gens[i] });
    }
    momentos.push(...barajar(candidatos, 19122026 + RONDA).slice(0, POR_PERSONA));
  }
  return { momentos: barajar(momentos, 19122026 + RONDA).slice(0, N), todas };
}

const sinAccesorio = (base: BaseDelMotor, ids: string[]) => {
  const cat = new Map(base.allItems.map((i) => [i.id, i.attrs.categoria ?? "?"]));
  return ids.filter((id) => cat.has(id) && cat.get(id) !== "accesorio");
};

async function medirMomento(s: SupabaseClient, m: Momento, todas: Fila[]) {
  const carga = await cargarBaseDelMotor(s as never, m.userId);
  if ("error" in carga) return { userId: m.userId, error: carga.error };
  const mias = todas.filter((f) => f.user_id === m.userId && Date.parse(f.created_at) < m.t);
  const recentCombos = mias
    .filter((f) => m.t - Date.parse(f.created_at) < 14 * 24 * 3600 * 1000)
    .map((f) => f.item_ids);
  // El MISMO armado que producción (looksDeLaRacha), con "ahora" = ese momento.
  const racha = looksDeLaRacha(mias, m.t);
  const base: BaseDelMotor = { ...carga.base, recentCombos, racha };
  const peticion = {
    objective: m.principal.occasion,
    plan: m.principal.plan,
    weather: m.principal.weather
      ? { temp_c: m.principal.weather.temp_c, condition: m.principal.weather.condition }
      : null,
  };
  const vistos = new Set(racha.looks.flat());
  const cansadas = prendasCansadasDeLaRacha(racha, base.items);
  const p = base.profile as Record<string, unknown>;
  const brief: BriefRubrica = {
    objective: peticion.objective ?? "diario",
    workDressCode: (p.work_dress_code as string | null) ?? null,
    plan: peticion.plan,
    weather: peticion.weather,
    estilo: estiloDelPerfil(p as never),
    registro: registroDelPerfil(p as never),
    color: colorDelPerfil(p as never),
  };
  const porId = new Map(base.allItems.map((i) => [i.id, i]));

  const lado = async (evitar: boolean) => {
    const ctx = construirContexto(base, { ...peticion, evitarRepetirRacha: evitar });
    const r = await armarLooks(ctx, {}, {}, null);
    const looks = r.finalized.map((o) => ({
      nombre: o.nombre,
      prendas: o.item_ids.map((id) => porId.get(id)?.attrs.nombre ?? id),
      item_ids: o.item_ids,
      repetidas: sinAccesorio(base, o.item_ids).filter((id) => vistos.has(id)).length,
      evitables: sinAccesorio(base, o.item_ids).filter(
        (id) =>
          vistos.has(id) &&
          !!porId.get(id) &&
          alternativasIntercambiables(porId.get(id)!, base.items, vistos) >= MIN_ALTERNATIVAS
      ).length,
      prendasSinAcc: sinAccesorio(base, o.item_ids).length,
    }));
    const notas = await Promise.all(
      r.finalized.map(async (o) => {
        try {
          const { nota } = await evaluarLook(brief, {
            nombre: o.nombre,
            explicacion: o.explicacion,
            tip: o.tip ?? null,
            prendas: o.item_ids.map((id) => {
              const it = porId.get(id);
              return {
                nombre: it?.attrs.nombre ?? "Prenda",
                color: it?.attrs.color ?? null,
                material: (it?.attrs as { material?: string } | undefined)?.material ?? null,
              };
            }),
          });
          return nota;
        } catch {
          return null;
        }
      })
    );
    const validas = notas.filter((n): n is NonNullable<typeof n> => !!n);
    return {
      looks,
      rechazados: r.reviews.filter((x) => x.verdict === "rechazado").length,
      noAlcanza: !!r.noAlcanza,
      puntaje: validas.length ? validas.reduce((a, n) => a + puntajeDeNota(n), 0) / validas.length : null,
      notas: validas,
    };
  };

  const [A, B] = await Promise.all([lado(false), lado(true)]);
  return {
    userId: m.userId,
    t: new Date(m.t).toISOString(),
    lookEnRacha: racha.looks.length,
    closet: base.items.length,
    cansadas: [...cansadas].map((id) => porId.get(id)?.attrs.nombre ?? id),
    A,
    B,
  };
}

async function main() {
  const s: SupabaseClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const { momentos, todas } = await momentosDeRacha(s);
  console.log(`momentos: ${momentos.length} de ${new Set(momentos.map((m) => m.userId)).size} personas`);
  const res: Awaited<ReturnType<typeof medirMomento>>[] = [];
  const cola = [...momentos];
  const trabajador = async () => {
    while (cola.length) {
      const m = cola.shift()!;
      try {
        const r = await medirMomento(s, m, todas);
        res.push(r);
        if ("A" in r && r.A && r.B && r.cansadas) console.log(`· ${res.length}/${momentos.length} cansadas=${r.cansadas.length} repA=${r.A.looks.reduce((a, l) => a + l.repetidas, 0)} repB=${r.B.looks.reduce((a, l) => a + l.repetidas, 0)} A=${r.A.puntaje?.toFixed(2)} B=${r.B.puntaje?.toFixed(2)}`);
      } catch (e) {
        console.log("· falló un momento:", (e as Error).message);
      }
    }
  };
  await Promise.all([trabajador(), trabajador(), trabajador()]);
  writeFileSync(SALIDA, JSON.stringify(res, null, 2));

  // ── El veredicto contra la regla escrita arriba ──
  const ok = res.filter((r): r is Extract<typeof r, { A: unknown }> => "A" in r);
  const sum = (f: (r: (typeof ok)[number]) => number) => ok.reduce((a, r) => a + f(r), 0);
  const repA = sum((r) => r.A.looks.reduce((a, l) => a + l.repetidas, 0));
  const repB = sum((r) => r.B.looks.reduce((a, l) => a + l.repetidas, 0));
  const slotsA = sum((r) => r.A.looks.reduce((a, l) => a + l.prendasSinAcc, 0));
  const slotsB = sum((r) => r.B.looks.reduce((a, l) => a + l.prendasSinAcc, 0));
  const pares = ok.filter((r) => r.A.puntaje != null && r.B.puntaje != null);
  const difs = pares.map((r) => r.B.puntaje! - r.A.puntaje!);
  const media = difs.reduce((a, d) => a + d, 0) / (difs.length || 1);
  const sd = Math.sqrt(difs.reduce((a, d) => a + (d - media) ** 2, 0) / Math.max(1, difs.length - 1));
  const ganaB = difs.filter((d) => d > 0.05).length;
  const ganaA = difs.filter((d) => d < -0.05).length;
  const pA = ganaA > ganaB ? pBinomial(ganaA, ganaB) : 1;
  const rechA = sum((r) => r.A.rechazados);
  const rechB = sum((r) => r.B.rechazados);

  const evaluables = ok.filter((r) => r.closet >= CLOSET_EVALUABLE);
  const repAe = evaluables.reduce((a, r) => a + r.A.looks.reduce((x, l) => x + l.repetidas, 0), 0);
  const repBe = evaluables.reduce((a, r) => a + r.B.looks.reduce((x, l) => x + l.repetidas, 0), 0);
  const evA = sum((r) => r.A.looks.reduce((a, l) => a + l.evitables, 0));
  const evB = sum((r) => r.B.looks.reduce((a, l) => a + l.evitables, 0));
  const gate =
    RONDA === 1
      ? repB <= 0.5 * repA
      : RONDA >= 4
        ? evA >= 20 && evB <= 0.5 * evA
        : evaluables.length >= 12 && repBe <= 0.5 * repAe;
  if (RONDA >= 4)
    console.log(`GATE ronda ${RONDA} (repetición EVITABLE): A ${evA} → B ${evB} · ${gate ? "PASA" : evA < 20 ? "NO DECIDE (A < 20)" : "NO PASA"}`);
  if (RONDA > 1)
    console.log(`GATE ronda ${RONDA} (clóset ≥ ${CLOSET_EVALUABLE}, n=${evaluables.length}): A ${repAe} → B ${repBe} · ${gate ? "PASA" : "NO PASA"}`);
  const c1 = media >= -0.15;
  const c2 = !(pA !== null && pA < 0.1);
  const c3 = rechB <= rechA + 2;
  console.log("\n══ VEREDICTO ══");
  console.log(`momentos medidos: ${ok.length}; con regla activa (sacó algo): ${ok.filter((r) => r.cansadas.length).length}`);
  console.log(`GATE repetición: A ${repA}/${slotsA} (${((100 * repA) / slotsA).toFixed(0)}%) → B ${repB}/${slotsB} (${((100 * repB) / slotsB).toFixed(0)}%) · ${gate ? "PASA" : "NO PASA"}`);
  console.log(`1. rúbrica B−A: ${media.toFixed(3)} ± ${(sd / Math.sqrt(difs.length || 1)).toFixed(3)} (n=${difs.length}) · ${c1 ? "PASA" : "NO PASA"}`);
  console.log(`2. gana B ${ganaB} · gana A ${ganaA} · empate ${difs.length - ganaA - ganaB} · p(A)=${pA?.toFixed(3)} · ${c2 ? "PASA" : "NO PASA"}`);
  console.log(`3. rechazados del juez: A ${rechA} · B ${rechB} · ${c3 ? "PASA" : "NO PASA"}`);
  console.log(`SALE: ${gate && c1 && c2 && c3 ? "SÍ" : "NO"}`);
  console.log(`detalle: ${SALIDA}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
