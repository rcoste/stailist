"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Sheet } from "@/components/sheet";
import { Icon } from "@/components/icon";
import { fmtFechaLocal } from "@/components/weather-picker";
import { mensajeDelFreno } from "@/lib/mensaje-del-freno";
import type { MotivoCambio } from "@/lib/cambio-prenda/candidatas";
import type { OpcionCambio } from "@/lib/cambio-prenda/proponer";
import type { TryonPrenda } from "@/components/tryon-view";

// CAMBIAR UNA PRENDA DEL LOOK (2026-12-05).
//
// Lo pidieron dos personas que usan la app de verdad, con palabras distintas:
// "los tenis no me gustan, tengo más opciones" y "elegir otra prenda cuando no
// está disponible, pedirle que cambie cierta prenda o que rehaga el look
// completo". Las tres salidas de esa frase son las tres de esta hoja: la
// stylist sugiere, eliges tú de tu clóset, o se rehace el look sin ella.
//
// PRIMERO EL PORQUÉ, y no es burocracia. "No la tengo a la mano" (sucia,
// prestada) y "no me late" piden cosas OPUESTAS: la primera quiere la prenda
// más parecida —el look le gustaba—; la segunda, otro aire. Y sólo la segunda
// es un rechazo que el motor debería aprender. Son dos taps grandes, sin texto
// libre: la pregunta cuesta un segundo y cambia la respuesta entera.

export type LookCambiado = {
  id: string;
  nombre: string;
  explicacion: string;
  tip?: string | null;
  tryon?: string | null;
  favorited?: boolean;
  prendas: { id?: string | null; nombre: string; swatch: string; imagen?: string | null }[];
};

/** Lo necesario para rehacer el look por el camino de siempre (/api/look-of-day). */
export type PedidoRehacer = {
  objective: string;
  plan?: string;
  weather: { temp_c: number; condition: string };
  techado?: boolean;
  plannedFor?: string | null;
};

type Candidata = { id: string; nombre: string; swatch: string; imagen: string | null; antes: boolean };

type Opciones = {
  bloqueo: "traje" | null;
  candidatas: Candidata[];
  rehacer: PedidoRehacer | null;
  /** null = todavía pensando; [] = no encontró nada que de verdad sirva. */
  sugerencias: OpcionCambio[] | null;
  freno: string | null;
};

const MOTIVOS: { id: MotivoCambio; titulo: string; sub: string }[] = [
  {
    id: "no_disponible",
    titulo: "no la tengo a la mano",
    sub: "sucia, prestada o en la tintorería. hoy no te la vuelvo a proponer.",
  },
  {
    id: "no_me_late",
    titulo: "no me late con este look",
    sub: "te propongo otra que haga mejor equipo con lo demás.",
  },
];

function Miniatura({ imagen, swatch, nombre, className }: { imagen: string | null; swatch: string; nombre: string; className: string }) {
  return (
    <span className={`relative block overflow-hidden rounded-sm border border-line bg-tile ${className}`}>
      {/* El color va SIEMPRE debajo: mientras la foto firmada carga (lazy, y en
          una hoja con 40+ prendas tarda), se ve la prenda y no un hueco. */}
      <span aria-hidden className="absolute inset-0" style={{ backgroundColor: swatch }} />
      {imagen && <Image src={imagen} alt={nombre} fill sizes="96px" className="object-cover" />}
    </span>
  );
}

type PropsHoja = {
  outfitId: string;
  onClose: () => void;
  /** El look nuevo ya guardado, y la frase del acuse. */
  onCambiado: (look: LookCambiado, acuse: string) => void;
  /** Rehacer el look completo sin la prenda (por el camino de "otro look"). */
  onRehacer: (pedido: PedidoRehacer | null, excluir: string[]) => void;
};

export function CambiarPrenda({
  prenda,
  ...props
}: PropsHoja & {
  /** La prenda a cambiar. null = hoja cerrada. */
  prenda: TryonPrenda | null;
}) {
  if (!prenda?.id) return null;
  // La `key` hace que cada prenda abra una hoja nueva, sin el estado de la
  // anterior (motivo, opciones, error).
  return <HojaCambio key={prenda.id} prenda={prenda as TryonPrenda & { id: string }} {...props} />;
}

function HojaCambio({
  outfitId,
  prenda,
  onClose,
  onCambiado,
  onRehacer,
}: PropsHoja & { prenda: TryonPrenda & { id: string } }) {
  const [motivo, setMotivo] = useState<MotivoCambio | null>(null);
  const [ops, setOps] = useState<Opciones | null>(null);
  const [aplicando, setAplicando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  // Cerrar corta la petición en vuelo (y el servidor deja de pagar la
  // sugerencia si nadie la va a ver).
  useEffect(() => () => abort.current?.abort(), []);

  const itemId = prenda.id;

  async function elegirMotivo(m: MotivoCambio) {
    setMotivo(m);
    setError(null);
    abort.current?.abort();
    const ac = new AbortController();
    abort.current = ac;
    try {
      const res = await fetch("/api/look-of-day/cambio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "opciones",
          outfitId,
          itemId,
          motivo: m,
          fechaLocal: fmtFechaLocal(new Date()),
        }),
        signal: ac.signal,
      });
      if (!res.ok || !res.body) {
        const cuerpo = await res.json().catch(() => null);
        setError(
          cuerpo?.error === "ya_cambiado"
            ? "este look ya lo cambiaste — recarga para ver el nuevo."
            : "no pude revisar tu clóset — inténtalo otra vez."
        );
        return;
      }
      // NDJSON: primero las candidatas (al instante), luego las sugerencias.
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const linea = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!linea) continue;
          const msg = JSON.parse(linea);
          if ("candidatas" in msg) {
            setOps({
              bloqueo: msg.bloqueo ?? null,
              candidatas: msg.candidatas ?? [],
              rehacer: msg.rehacer ?? null,
              sugerencias: null,
              freno: null,
            });
          } else if ("sugerencias" in msg) {
            setOps((o) => (o ? { ...o, sugerencias: msg.sugerencias ?? [] } : o));
          } else if ("freno" in msg) {
            setOps((o) => (o ? { ...o, sugerencias: [], freno: msg.freno } : o));
          }
        }
      }
      // Si el stream se cortó antes de las sugerencias, no dejar el "pensando"
      // colgado para siempre.
      setOps((o) => (o && o.sugerencias === null ? { ...o, sugerencias: [] } : o));
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      setError("se cortó la conexión — inténtalo otra vez.");
    }
  }

  // Rehacer saca la prenda de ESTA generación con los dos motivos (si estaba
  // fijada, la fijación no gana). "No la tengo" además la marca para el resto
  // del día — ahora, que es cuando se decide, no al abrir la hoja.
  async function rehacer() {
    if (motivo === "no_disponible") {
      setAplicando("rehacer");
      await fetch("/api/look-of-day/cambio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion: "marcar", outfitId, itemId, motivo, fechaLocal: fmtFechaLocal(new Date()) }),
      }).catch(() => null); // sin la marca, la exclusión de esta generación igual la saca
    }
    onRehacer(ops?.rehacer ?? null, [itemId]);
  }

  async function aplicar(nuevaId: string, texto: OpcionCambio | null) {
    if (!motivo || aplicando) return;
    setAplicando(nuevaId);
    setError(null);
    try {
      const res = await fetch("/api/look-of-day/cambio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "aplicar",
          outfitId,
          itemId,
          motivo,
          nuevaId,
          texto,
          fechaLocal: fmtFechaLocal(new Date()),
        }),
      });
      const cuerpo = await res.json().catch(() => null);
      if (!res.ok || !cuerpo?.outfit) {
        setError(
          cuerpo?.error === "ya_cambiado"
            ? "este look ya lo cambiaste — recarga para ver el nuevo."
            : (mensajeDelFreno(res.status, cuerpo) ?? "no pude guardar el cambio — inténtalo otra vez.")
        );
        setAplicando(null);
        return;
      }
      const nombre = ops?.candidatas.find((c) => c.id === nuevaId)?.nombre ?? "la nueva";
      onCambiado(cuerpo.outfit as LookCambiado, `listo — ahora va con ${nombre.toLowerCase()}`);
    } catch {
      setError("se cortó la conexión — inténtalo otra vez.");
      setAplicando(null);
    }
  }

  const porId = new Map((ops?.candidatas ?? []).map((c) => [c.id, c]));
  const ocupado = !!aplicando;

  return (
    <Sheet open onClose={ocupado ? () => {} : onClose}>
      <div className="mb-4 flex items-center gap-3 px-1">
        <Miniatura imagen={prenda.imagen ?? null} swatch={prenda.swatch} nombre={prenda.nombre} className="h-14 w-14 shrink-0" />
        <div className="min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider text-faint">cambiar</span>
          <h3 className="truncate text-h3 font-semibold text-ink">{prenda.nombre}</h3>
        </div>
      </div>

      {!motivo ? (
        <>
          <p className="mx-1 mb-3 text-sm text-muted">¿por qué la cambiamos? así te propongo lo correcto.</p>
          <div className="flex flex-col gap-2">
            {MOTIVOS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => elegirMotivo(m.id)}
                className="flex items-center gap-3 rounded-md border border-line bg-surface p-3.5 text-left transition-colors hover:border-ink"
              >
                <span className="flex min-w-0 flex-col">
                  <b className="text-base font-semibold text-ink">{m.titulo}</b>
                  <span className="text-sm leading-snug text-muted">{m.sub}</span>
                </span>
                <Icon name="chevron" size={16} className="ml-auto shrink-0 text-muted" />
              </button>
            ))}
          </div>
        </>
      ) : !ops ? (
        <p className="mx-1 py-8 text-center text-sm text-muted">{error ?? "revisando tu clóset…"}</p>
      ) : (
        <div className="flex flex-col gap-5">
          {ops.bloqueo === "traje" ? (
            <p className="mx-1 text-sm leading-snug text-muted">
              es parte de un traje: si cambio sólo una pieza, la otra se queda huérfana. mejor rehago el look
              completo.
            </p>
          ) : ops.candidatas.length === 0 ? (
            <div className="mx-1 flex flex-col gap-1.5">
              <p className="text-sm leading-snug text-ink">
                en tu clóset no hay otra prenda que funcione en ese lugar con el resto del look.
              </p>
              {/* El caso de los tenis: "tengo más opciones pero no las he dado
                  de alta". La salida es subirlas, y decirlo aquí es donde sirve. */}
              <Link href="/closet" className="text-sm font-semibold text-ink underline underline-offset-4">
                ¿la que quieres no está? súbela a tu clóset
              </Link>
            </div>
          ) : (
            <>
              {/* ── LA STYLIST SUGIERE ── */}
              <section>
                <h4 className="mx-1 mb-2 text-xs font-bold uppercase tracking-wider text-faint">
                  te sugiero
                </h4>
                {ops.sugerencias === null ? (
                  <p className="mx-1 text-sm text-muted">eligiendo la que mejor va con lo demás…</p>
                ) : ops.freno ? (
                  <p className="mx-1 text-sm text-muted">{ops.freno}</p>
                ) : ops.sugerencias.length === 0 ? (
                  <p className="mx-1 text-sm text-muted">
                    ninguna me convence del todo para este look — elige tú abajo o rehazlo completo.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {ops.sugerencias.map((s) => {
                      const c = porId.get(s.itemId);
                      if (!c) return null;
                      return (
                        <button
                          key={s.itemId}
                          type="button"
                          disabled={ocupado}
                          onClick={() => aplicar(s.itemId, s)}
                          className="flex items-center gap-3 rounded-md border border-line bg-surface p-2.5 text-left transition-colors hover:border-ink disabled:opacity-50"
                        >
                          <Miniatura imagen={c.imagen} swatch={c.swatch} nombre={c.nombre} className="h-16 w-16 shrink-0" />
                          <span className="flex min-w-0 flex-col gap-0.5">
                            <b className="text-sm font-semibold text-ink">{c.nombre}</b>
                            {s.porque ? (
                              <span className="text-sm leading-snug text-muted">{s.porque}</span>
                            ) : null}
                            {aplicando === s.itemId ? (
                              <span className="text-xs font-semibold text-ink">armando tu look…</span>
                            ) : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* ── O ELIGES TÚ ── todo lo que pasa el filtro, "la de antes" primero. */}
              <section>
                <h4 className="mx-1 mb-2 text-xs font-bold uppercase tracking-wider text-faint">
                  o elige tú
                </h4>
                <div className="grid grid-cols-4 gap-2">
                  {ops.candidatas.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      disabled={ocupado}
                      onClick={() => aplicar(c.id, null)}
                      aria-label={`cambiar por ${c.nombre}`}
                      className="flex flex-col gap-1 text-left disabled:opacity-50"
                    >
                      <span className="relative block">
                        <Miniatura imagen={c.imagen} swatch={c.swatch} nombre={c.nombre} className="aspect-square w-full" />
                        {c.antes ? (
                          <span className="absolute inset-x-1 bottom-1 rounded-sm bg-ink px-1 py-0.5 text-center text-xs font-bold leading-tight text-on-accent">
                            la de antes
                          </span>
                        ) : null}
                      </span>
                      <span className="line-clamp-2 text-xs leading-tight text-muted">
                        {aplicando === c.id ? "armando…" : c.nombre}
                      </span>
                    </button>
                  ))}
                </div>
                <Link
                  href="/closet"
                  className="mx-1 mt-2.5 block text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink"
                >
                  ¿la que quieres no está? súbela a tu clóset
                </Link>
              </section>
            </>
          )}

          {error ? <p className="mx-1 text-sm text-error">{error}</p> : null}

          {/* ── REHACER ── la tercera salida de la frase de quien lo pidió. */}
          <button
            type="button"
            disabled={ocupado}
            onClick={rehacer}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-sm border border-line bg-surface text-sm font-semibold text-ink transition-colors hover:border-ink disabled:opacity-50"
          >
            <Icon name="repetir" size={15} /> rehacer el look completo sin ella
          </button>
        </div>
      )}
    </Sheet>
  );
}
