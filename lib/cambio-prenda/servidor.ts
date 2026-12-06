import type { SupabaseClient } from "@supabase/supabase-js";
import type { EngineContext, EngineItem } from "@/lib/engine/prompt";
import { cargarBaseDelMotor, construirContexto } from "@/lib/engine/contexto";
import { contextoDeReglas } from "@/lib/engine/critic";
import { climaParaElMotor, type Weather } from "@/lib/weather";
import { fechaLocalDe, shape } from "@/lib/look-del-dia/nucleo";
import { itemImageUrlSync, itemPrivatePaths, type ItemImageRow } from "@/lib/item-image";
import { registrarEvento } from "@/lib/telemetria";
import { tituloLimpio } from "@/lib/engine/titulo";
import {
  candidatasDelCambio,
  type MotivoCambio,
  type ResultadoCandidatas,
} from "@/lib/cambio-prenda/candidatas";
import { CAMBIO_VERSION, type OpcionCambio } from "@/lib/cambio-prenda/proponer";

// EL LADO DEL SERVIDOR DE "CAMBIAR UNA PRENDA". La ruta
// (app/api/look-of-day/cambio) sólo pone el streaming y los frenos; lo que se
// lee y se escribe vive aquí para que un script pueda medirlo sin copiarlo.

const CAMPOS_OUTFIT =
  "id, item_ids, occasion, plan, weather, title, explanation, tip, favorited_at, is_look_of_day, look_date, planned_for, grupo_generacion, derivado_de, reemplazado_por, source, gen_status, deleted_at, plan_semana, nota_stylist";

export type FilaOutfit = {
  id: string;
  item_ids: string[];
  occasion: string | null;
  plan: string | null;
  weather: (Weather & { techado?: boolean }) | null;
  title: string | null;
  explanation: string;
  tip: string | null;
  favorited_at: string | null;
  is_look_of_day: boolean;
  look_date: string | null;
  planned_for: string | null;
  grupo_generacion: string | null;
  derivado_de: string | null;
  reemplazado_por: string | null;
  source: string;
  gen_status: string | null;
  deleted_at: string | null;
  plan_semana: string | null;
  nota_stylist: string | null;
};

export type Preparado = {
  outfit: FilaOutfit;
  ctx: EngineContext;
  look: EngineItem[];
  quitar: EngineItem;
  resultado: ResultadoCandidatas;
  /** La fecha LOCAL del look: la planeada, la del look del día, o hoy. */
  fecha: string;
};

export type ErrorCambio = { error: string; status: number };

/**
 * Lee el look, marca "no la tengo a la mano" si ése es el motivo, y calcula qué
 * puede entrar en el lugar de la prenda. No llama a ningún modelo.
 */
export async function prepararCambio(
  supabase: SupabaseClient,
  userId: string,
  p: { outfitId: string; itemId: string; motivo: MotivoCambio; fechaLocal?: string }
): Promise<Preparado | ErrorCambio> {
  const { data: fila } = await supabase
    .from("outfits")
    .select(CAMPOS_OUTFIT)
    .eq("id", p.outfitId)
    .eq("user_id", userId)
    .maybeSingle();
  const outfit = fila as FilaOutfit | null;
  if (!outfit || outfit.deleted_at) return { error: "no_outfit", status: 404 };
  // Sólo los looks del día y los planeados. El viaje y la cápsula tienen su
  // propio cambio de prenda (con su propia lógica de maleta); el espejo es una
  // foto de lo que ya se puso — no hay nada que cambiar.
  if (outfit.source !== "daily" || (outfit.gen_status ?? "ready") !== "ready") {
    return { error: "no_se_cambia", status: 400 };
  }
  // Ya lo cambió (otra pestaña, doble tap): que la pantalla se refresque en vez
  // de derivar dos looks del mismo.
  if (outfit.reemplazado_por) return { error: "ya_cambiado", status: 409 };
  if (!outfit.item_ids.includes(p.itemId)) return { error: "no_en_el_look", status: 400 };

  const fecha = outfit.planned_for ?? outfit.look_date ?? fechaLocalDe({ fechaLocal: p.fechaLocal });

  // "No la tengo a la mano" NO se guarda aquí: abrir la hoja es mirar, y un tap
  // por error sacaría la prenda de todos los looks del día sin forma de
  // deshacerlo. Se guarda al aplicar el cambio o al rehacer (marcarNoDisponible).

  const carga = await cargarBaseDelMotor(supabase, userId);
  if ("error" in carga) return { error: "closet_vacio", status: 400 };
  const { base } = carga;

  // El look desde allItems (sin vetos): una prenda vetada después de armar el
  // look sigue siendo parte de él y las reglas tienen que verla.
  const porId = new Map(base.allItems.map((i) => [i.id, i]));
  const look = outfit.item_ids.map((id) => porId.get(id)).filter((i): i is EngineItem => !!i);
  const quitar = porId.get(p.itemId);
  if (!quitar) return { error: "no_en_el_look", status: 400 };

  const clima = outfit.weather ?? null;
  const ctx = construirContexto(base, {
    objective: outfit.occasion,
    plan: outfit.plan,
    weather: climaParaElMotor(clima, clima?.techado === true),
    fecha,
  });

  // "La de antes": lo que ocupaba este lugar en el look del que éste salió.
  let antes = new Set<string>();
  if (outfit.derivado_de) {
    const { data: padre } = await supabase
      .from("outfits")
      .select("item_ids")
      .eq("id", outfit.derivado_de)
      .eq("user_id", userId)
      .maybeSingle();
    const actuales = new Set(outfit.item_ids);
    antes = new Set(((padre?.item_ids as string[] | null) ?? []).filter((id) => !actuales.has(id)));
  }

  const noDisponibles = new Set(
    [...(base.noDisponibleEl ?? new Map<string, string>())]
      .filter(([, el]) => el === fecha)
      .map(([id]) => id)
  );

  const resultado = candidatasDelCambio({
    look,
    quitar,
    closet: ctx.items,
    reglas: contextoDeReglas(ctx),
    noDisponibles,
    antes,
  });
  return { outfit, ctx, look, quitar, resultado, fecha };
}

/**
 * "No la tengo a la mano" vale el día entero: el siguiente "otro look" o
 * "rehacer" de ese día tampoco la usa. Se llama al decidir (aplicar o rehacer),
 * nunca al abrir la hoja.
 */
export async function marcarNoDisponible(
  supabase: SupabaseClient,
  userId: string,
  itemId: string,
  fecha: string
) {
  await supabase.from("items").update({ no_disponible_el: fecha }).eq("id", itemId).eq("user_id", userId);
}

export function esError<T extends object>(x: T | ErrorCambio): x is ErrorCambio {
  return "error" in x;
}

/** Las candidatas como las pinta el cliente: con su imagen ya firmada. */
export async function candidatasParaElCliente(
  supabase: SupabaseClient,
  prep: Preparado
): Promise<{ id: string; nombre: string; swatch: string; imagen: string | null; antes: boolean }[]> {
  if (prep.resultado.bloqueo) return [];
  const items = prep.resultado.candidatas.map((c) => c.item);
  const privadas = Array.from(new Set(items.flatMap((i) => itemPrivatePaths(i as ItemImageRow))));
  const firmadas = new Map<string, string>();
  if (privadas.length) {
    const { data } = await supabase.storage.from("prendas").createSignedUrls(privadas, 3600);
    data?.forEach((u) => {
      if (u.path && u.signedUrl) firmadas.set(u.path, u.signedUrl);
    });
  }
  return prep.resultado.candidatas.map((c) => ({
    id: c.item.id,
    nombre: c.item.attrs.nombre ?? "Prenda",
    swatch: c.item.attrs.color_hex ?? "#E5E1DD",
    imagen: itemImageUrlSync(c.item as ItemImageRow, (p) => firmadas.get(p)),
    antes: c.antes,
  }));
}

/**
 * Lo que hace falta para "rehaz el look sin ella" por el camino de siempre
 * (/api/look-of-day): la ocasión, el plan y el clima con los que se armó. Sin
 * clima guardado no hay pedido — el cliente abre el wizard.
 */
export function pedidoParaRehacer(prep: Preparado) {
  const w = prep.outfit.weather;
  if (!w || typeof w.temp_c !== "number") return null;
  return {
    objective: prep.outfit.occasion ?? "diario",
    plan: prep.outfit.plan ?? undefined,
    weather: { temp_c: w.temp_c, condition: w.condition ?? "despejado" },
    techado: w.techado === true ? true : undefined,
    plannedFor: prep.outfit.planned_for ?? null,
  };
}

/** El texto cuando no hay IA que lo escriba (freno del día o falla del modelo). */
export function textoDeRespaldo(quitar: EngineItem, nueva: EngineItem, outfit: FilaOutfit): OpcionCambio {
  return {
    itemId: nueva.id,
    porque: "",
    explicacion: `${nueva.attrs.nombre ?? "la nueva"} en lugar de ${(quitar.attrs.nombre ?? "la anterior").toLowerCase()} — el resto del look se queda igual.`,
    tip: "",
    nombre: outfit.title ?? "Tu look",
  };
}

/**
 * Escribe el cambio. El look cambiado es una FILA NUEVA (por qué: migración
 * 0191). El orden de las escrituras está pensado para que una falla a medias
 * deje algo usable, nunca un día sin look del día.
 */
export async function aplicarCambio(
  supabase: SupabaseClient,
  userId: string,
  prep: Preparado,
  nueva: EngineItem,
  motivo: MotivoCambio,
  texto: OpcionCambio,
  modo: "sugerida" | "manual"
): Promise<{ outfit: Awaited<ReturnType<typeof shape>> } | ErrorCambio> {
  const o = prep.outfit;
  const itemIds = o.item_ids.map((id) => (id === prep.quitar.id ? nueva.id : id));

  // 1. La fila nueva, todavía sin ser el look del día (el índice único no deja
  //    dos a la vez).
  const { data: nuevaFila, error: insErr } = await supabase
    .from("outfits")
    .insert({
      user_id: userId,
      item_ids: itemIds,
      occasion: o.occasion,
      plan: o.plan,
      weather: o.weather,
      // "No la tengo a la mano" busca que siga siendo el mismo look: se queda
      // su nombre. "No me late" cambia el aire, y el nombre nuevo lo dice.
      title: motivo === "no_disponible" && o.title ? o.title : tituloLimpio(texto.nombre),
      explanation: texto.explicacion,
      tip: texto.tip || null,
      prompt_version: CAMBIO_VERSION,
      source: "daily",
      gen_status: "ready",
      is_look_of_day: false,
      look_date: o.look_date,
      planned_for: o.planned_for,
      // Si era un alterno del trío, el nuevo ocupa su lugar en el trío.
      grupo_generacion: o.grupo_generacion,
      plan_semana: o.plan_semana,
      nota_stylist: o.nota_stylist,
      // El ❤️ es del look, no de una prenda: si no viaja, el favorito se
      // esfuma del diario (el original queda escondido).
      favorited_at: o.favorited_at,
      derivado_de: o.id,
    })
    .select("id, item_ids, title, explanation, tip, tryon_path, favorited_at")
    .single();
  if (insErr || !nuevaFila) return { error: "no_pude_guardar", status: 500 };
  const nuevoId = nuevaFila.id as string;

  // 2. Si el original era el look del día, el nuevo toma su lugar. Primero se
  //    le quita al original (índice único) y, si el nuevo no lo puede tomar, se
  //    le devuelve: peor que un look viejo es un día sin look.
  if (o.is_look_of_day) {
    await supabase.from("outfits").update({ is_look_of_day: false }).eq("id", o.id).eq("user_id", userId);
    const { error } = await supabase
      .from("outfits")
      .update({ is_look_of_day: true })
      .eq("id", nuevoId)
      .eq("user_id", userId);
    if (error) {
      await supabase.from("outfits").update({ is_look_of_day: true }).eq("id", o.id).eq("user_id", userId);
      await supabase.from("outfits").delete().eq("id", nuevoId).eq("user_id", userId);
      return { error: "no_pude_guardar", status: 500 };
    }
    // Los alternos del trío colgaban del original: ahora cuelgan del nuevo,
    // o desaparecerían de las pestañas.
    await supabase
      .from("outfits")
      .update({ grupo_generacion: nuevoId })
      .eq("grupo_generacion", o.id)
      .eq("user_id", userId);
  }

  // 3. El original sale de las listas; sus votos y prendas se quedan. Es
  //    CONDICIONAL: si otra pestaña lo cambió primero (en un alterno o un
  //    planeado no hay índice único que ordene las dos), éste no reclama nada y
  //    su fila se deshace — si no, quedarían dos looks derivados del mismo.
  const { data: reclamado } = await supabase
    .from("outfits")
    .update({ reemplazado_por: nuevoId })
    .eq("id", o.id)
    .eq("user_id", userId)
    .is("reemplazado_por", null)
    .select("id");
  if (!reclamado?.length) {
    if (o.is_look_of_day) {
      // Imposible en la práctica (el índice único ya ordenó la carrera), pero
      // si pasa: el original vuelve a ser el del día antes de borrar el nuevo.
      await supabase.from("outfits").update({ is_look_of_day: true }).eq("id", o.id).eq("user_id", userId);
    }
    await supabase.from("outfits").delete().eq("id", nuevoId).eq("user_id", userId);
    return { error: "ya_cambiado", status: 409 };
  }

  if (motivo === "no_disponible") await marcarNoDisponible(supabase, userId, prep.quitar.id, prep.fecha);

  // 4. El rastro. `motivo` separa lo que el motor debería aprender ("no me
  //    late") de lo que no ("no la tengo a la mano").
  await registrarEvento(supabase, {
    user_id: userId,
    outfit_id: nuevoId,
    type: "look_swap",
    data: {
      outfit_original: o.id,
      from: prep.quitar.id,
      to: nueva.id,
      motivo,
      modo,
      fecha: prep.fecha,
    },
  });

  return { outfit: await shape(supabase, nuevaFila as Parameters<typeof shape>[1]) };
}
