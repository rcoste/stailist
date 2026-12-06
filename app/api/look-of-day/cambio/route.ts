import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { revisarCuota } from "@/lib/cuotas";
import { fechaLocalDe } from "@/lib/look-del-dia/nucleo";
import { esMotivo, type MotivoCambio } from "@/lib/cambio-prenda/candidatas";
import { proponerCambio, type OpcionCambio } from "@/lib/cambio-prenda/proponer";
import {
  aplicarCambio,
  candidatasParaElCliente,
  esError,
  marcarNoDisponible,
  pedidoParaRehacer,
  prepararCambio,
  textoDeRespaldo,
} from "@/lib/cambio-prenda/servidor";

// CAMBIAR UNA PRENDA DEL LOOK (2026-12-05). Dos acciones:
//
//   "opciones" → NDJSON. Primera línea: lo que puede entrar en ese lugar (sin
//     IA, al instante) y lo necesario para "rehacer el look sin ella". Segunda:
//     las sugerencias de la stylist (IA, unos segundos) o el freno del día.
//     Así la hoja se llena de inmediato y las sugerencias aparecen arriba
//     cuando llegan, en vez de una pantalla en blanco esperando al modelo.
//
//   "aplicar" → JSON. Escribe el look nuevo. Si viene de una sugerencia, trae
//     su texto y no se paga otra llamada; si la eligió a mano, la stylist
//     escribe el porqué del look nuevo (y lo dice si algo no cuadra).
//
// "Rehacer el look completo sin ella" NO vive aquí: es /api/look-of-day con
// `excluirItemIds`, el mismo camino (y el mismo freno) que "otro look".
export const maxDuration = 60;

type Cuerpo = {
  accion?: unknown;
  outfitId?: unknown;
  itemId?: unknown;
  motivo?: unknown;
  fechaLocal?: unknown;
  nuevaId?: unknown;
  texto?: unknown;
};

const str = (x: unknown) => (typeof x === "string" && x ? x : null);

/** El texto de una sugerencia, tal como volvió del cliente: recortado y sólo
 *  si es de la prenda que se está aplicando. */
function textoDelCliente(x: unknown, nuevaId: string): OpcionCambio | null {
  if (!x || typeof x !== "object") return null;
  const t = x as Record<string, unknown>;
  if (t.itemId !== nuevaId) return null;
  const s = (k: string, max: number) => (typeof t[k] === "string" ? (t[k] as string).trim().slice(0, max) : "");
  const explicacion = s("explicacion", 400);
  if (!explicacion) return null;
  return {
    itemId: nuevaId,
    porque: s("porque", 240),
    explicacion,
    tip: s("tip", 300),
    nombre: s("nombre", 80) || "Tu look",
  };
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  let body: Cuerpo = {};
  try {
    body = (await request.json()) as Cuerpo;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const outfitId = str(body.outfitId);
  const itemId = str(body.itemId);
  const motivo: MotivoCambio | null = esMotivo(body.motivo) ? body.motivo : null;
  if (!outfitId || !itemId || !motivo) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const fechaLocal = str(body.fechaLocal) ?? undefined;
  const quien = { supabase, userId: user.id };

  // "Rehacer el look sin ella" por "no la tengo a la mano": la marca del día se
  // guarda aquí, justo antes de que el cliente pida el look nuevo.
  if (body.accion === "marcar") {
    if (motivo !== "no_disponible") return NextResponse.json({ error: "bad_request" }, { status: 400 });
    const { data: o } = await supabase
      .from("outfits")
      .select("item_ids, planned_for, look_date")
      .eq("id", outfitId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!o || !(o.item_ids as string[]).includes(itemId)) {
      return NextResponse.json({ error: "no_en_el_look" }, { status: 400 });
    }
    const fecha =
      (o.planned_for as string | null) ?? (o.look_date as string | null) ?? fechaLocalDe({ fechaLocal });
    await marcarNoDisponible(supabase, user.id, itemId, fecha);
    return NextResponse.json({ ok: true });
  }

  if (body.accion === "aplicar") {
    const nuevaId = str(body.nuevaId);
    if (!nuevaId) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    const prep = await prepararCambio(supabase, user.id, { outfitId, itemId, motivo, fechaLocal });
    if (esError(prep)) return NextResponse.json({ error: prep.error }, { status: prep.status });
    if (prep.resultado.bloqueo) return NextResponse.json({ error: "traje" }, { status: 400 });
    // La prenda tiene que seguir siendo válida AHORA (se recalcula, no se le
    // cree al cliente): pudo haberse borrado o marcado entre abrir y elegir.
    const nueva = prep.resultado.candidatas.find((c) => c.item.id === nuevaId)?.item;
    if (!nueva) return NextResponse.json({ error: "no_valida" }, { status: 400 });

    let texto = textoDelCliente(body.texto, nuevaId);
    const modo = texto ? "sugerida" : "manual";
    if (!texto) {
      // Elegida a mano: la stylist escribe el porqué del look nuevo. Si hoy ya
      // no hay cupo o el modelo falla, el cambio se hace igual con un texto
      // honesto — negarle el cambio por no poder redactar sería absurdo.
      const cuota = await revisarCuota(supabase, user.id, "cambios");
      if (cuota.permitido) {
        try {
          const [op] = await proponerCambio({
            ctx: prep.ctx,
            resto: prep.look.filter((i) => i.id !== prep.quitar.id),
            quitar: prep.quitar,
            motivo,
            candidatas: [nueva],
            quien,
            explicacionOriginal: prep.outfit.explanation,
          });
          texto = op ?? null;
        } catch (err) {
          console.error("[cambio] redactar falló:", err);
        }
      }
      texto ??= textoDeRespaldo(prep.quitar, nueva, prep.outfit);
    }
    const res = await aplicarCambio(supabase, user.id, prep, nueva, motivo, texto, modo);
    if (esError(res)) return NextResponse.json({ error: res.error }, { status: res.status });
    return NextResponse.json({ outfit: res.outfit, porque: texto.porque || null });
  }

  // ── "opciones" ──
  const prep = await prepararCambio(supabase, user.id, { outfitId, itemId, motivo, fechaLocal });
  if (esError(prep)) return NextResponse.json({ error: prep.error }, { status: prep.status });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // Escribir es best-effort: si la persona cerró la hoja, se sigue sin ruido
      // (mismo patrón que /api/generate).
      let cerrado = false;
      const send = (obj: unknown) => {
        if (cerrado) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
        } catch {
          cerrado = true;
        }
      };
      request.signal?.addEventListener("abort", () => {
        cerrado = true;
      });
      try {
        const candidatas = await candidatasParaElCliente(supabase, prep);
        send({
          bloqueo: prep.resultado.bloqueo,
          candidatas,
          rehacer: pedidoParaRehacer(prep),
          fecha: prep.fecha,
        });
        if (prep.resultado.bloqueo || candidatas.length === 0) {
          send({ sugerencias: [] });
          return;
        }
        const cuota = await revisarCuota(supabase, user.id, "cambios");
        if (!cuota.permitido) {
          send({ freno: cuota.mensaje });
          return;
        }
        if (cerrado) return; // nadie la va a ver: no se paga
        const sugerencias = await proponerCambio({
          ctx: prep.ctx,
          resto: prep.look.filter((i) => i.id !== prep.quitar.id),
          quitar: prep.quitar,
          motivo,
          candidatas: prep.resultado.bloqueo ? [] : prep.resultado.candidatas.map((c) => c.item),
          quien,
          explicacionOriginal: prep.outfit.explanation,
        }).catch((err) => {
          console.error("[cambio] sugerir falló:", err);
          return [];
        });
        send({ sugerencias });
      } finally {
        send({ done: true });
        if (!cerrado) {
          cerrado = true;
          try {
            controller.close();
          } catch {
            /* ya estaba cerrado por el cliente */
          }
        }
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
