// "CAMBIAR UNA PRENDA" SOBRE LOOKS REALES — la medición en seco.
//
// Uso: npx tsx scripts/medir-cambio-prenda.ts <outfitId>:<itemId|*>:<motivo> [...]
//      motivo = no_disponible | no_me_late. Con `*` prueba cada prenda del look.
//
// POR QUÉ EXISTE. Los tests fijan las reglas con clósets de juguete; lo que
// importa es si, sobre el clóset de alguien de verdad, lo que la hoja ofrece es
// ropa que esa persona se pondría (verificar-contra-lo-real). Imprime, por cada
// prenda: cuántas del clóset son de su misma zona, cuántas tumban las reglas de
// la casa (y cuáles), cuántas quedan, y las 3 que sugiere la stylist con su
// porqué y el texto nuevo del look.
//
// NO ESCRIBE NADA: no marca "no la tengo", no crea looks, y las llamadas no
// dejan recibo (quien = null). Usa el MISMO camino que la ruta
// (candidatasDelCambio + proponerCambio), no una copia.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { cargarBaseDelMotor, construirContexto } from "../lib/engine/contexto";
import { contextoDeReglas } from "../lib/engine/critic";
import { revisarEjecucion } from "../lib/engine/reglas-ejecucion";
import { climaParaElMotor } from "../lib/weather";
import { candidatasDelCambio, esMotivo, ocupaElMismoLugar } from "../lib/cambio-prenda/candidatas";
import { proponerCambio } from "../lib/cambio-prenda/proponer";
import type { EngineItem } from "../lib/engine/prompt";

for (const l of readFileSync(".env.local", "utf8").split("\n")) {
  const i = l.indexOf("=");
  if (i > 0 && !l.startsWith("#"))
    process.env[l.slice(0, i)] ??= l.slice(i + 1).trim().replace(/^"|"$/g, "");
}

const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});
const nombre = (i: EngineItem) => i.attrs.nombre ?? i.id;

async function medir(outfitId: string, itemSel: string, motivo: "no_disponible" | "no_me_late") {
  const { data: o } = await s
    .from("outfits")
    .select("id, user_id, item_ids, occasion, plan, weather, look_date, planned_for, explanation")
    .eq("id", outfitId)
    .single();
  if (!o) return console.log(`\n✗ ${outfitId}: no existe`);
  const carga = await cargarBaseDelMotor(s as never, o.user_id as string);
  if ("error" in carga) return console.log(`\n✗ ${outfitId}: ${carga.error}`);
  const { base } = carga;
  const porId = new Map(base.allItems.map((i) => [i.id, i]));
  const look = (o.item_ids as string[]).map((id) => porId.get(id)).filter((i): i is EngineItem => !!i);
  const clima = o.weather as { temp_c: number; condition: string; techado?: boolean } | null;
  const ctx = construirContexto(base, {
    objective: o.occasion as string | null,
    plan: o.plan as string | null,
    weather: climaParaElMotor(clima, clima?.techado === true),
  });
  const reglas = contextoDeReglas(ctx);
  console.log(
    `\n══ look ${outfitId.slice(0, 8)} · ${o.occasion} · ${clima ? `${clima.temp_c}°C ${clima.condition}` : "sin clima"} · clóset ${ctx.items.length}`
  );
  console.log(`   ${look.map(nombre).join(" + ")}`);
  console.log(`   porqué original: ${o.explanation}`);

  const quitar = itemSel === "*" ? look : look.filter((i) => i.id === itemSel);
  for (const q of quitar) {
    const resto = look.filter((i) => i.id !== q.id);
    const enElLook = new Set(look.map((i) => i.id));
    const mismaZona = ctx.items.filter((c) => !enElLook.has(c.id) && ocupaElMismoLugar(q, c));
    const r = candidatasDelCambio({ look, quitar: q, closet: ctx.items, reglas });
    console.log(`\n── cambiar "${nombre(q)}" (${motivo})`);
    if (r.bloqueo) {
      console.log(`   bloqueo: ${r.bloqueo}`);
      continue;
    }
    const pasan = new Set(r.candidatas.map((c) => c.item.id));
    const tumbadas = mismaZona.filter((c) => !pasan.has(c.id));
    console.log(`   misma zona: ${mismaZona.length} · pasan reglas: ${r.candidatas.length} · tumbadas: ${tumbadas.length}`);
    for (const t of tumbadas.slice(0, 6)) {
      const v = revisarEjecucion([...resto, t], reglas).map((x) => x.regla);
      console.log(`     ✗ ${nombre(t)} — ${[...new Set(v)].join(", ")}`);
    }
    const t0 = Date.now();
    const ops = await proponerCambio({
      ctx,
      resto,
      quitar: q,
      motivo,
      candidatas: r.candidatas.map((c) => c.item),
      quien: null,
      explicacionOriginal: o.explanation as string | null,
    });
    console.log(`   sugerencias (${((Date.now() - t0) / 1000).toFixed(1)} s):`);
    for (const op of ops) {
      const it = porId.get(op.itemId);
      console.log(`     → ${it ? nombre(it) : op.itemId}\n       porque: ${op.porque}\n       look: ${op.explicacion}${op.tip ? `\n       tip: ${op.tip}` : ""}`);
    }
    if (!ops.length) console.log("     (ninguna)");
  }
}

const args = process.argv.slice(2);
if (!args.length) {
  console.error("Uso: npx tsx scripts/medir-cambio-prenda.ts <outfitId>:<itemId|*>:<motivo> [...]");
  process.exit(1);
}
(async () => {
  for (const a of args) {
    const [outfitId, item = "*", motivo = "no_me_late"] = a.split(":");
    if (!esMotivo(motivo)) {
      console.error(`motivo inválido: ${motivo}`);
      continue;
    }
    await medir(outfitId, item, motivo);
  }
})();
