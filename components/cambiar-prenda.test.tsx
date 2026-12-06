// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CambiarPrenda } from "@/components/cambiar-prenda";
import { PrendasGrid } from "@/components/prendas-grid";

afterEach(cleanup);

// CAMBIAR UNA PRENDA — lo que se blinda es QUÉ VIAJA, no el markup.
//
// La decisión de producto de esta hoja es que el porqué cambia la respuesta:
//   · rehacer EXCLUYE la prenda con los dos motivos (si no, el motor la puede
//     volver a poner — y una prenda fijada ganaría).
//   · "no la tengo a la mano" además la MARCA para el día, pero sólo al decidir
//     (rehacer o aplicar): abrir la hoja por error no debe sacarla de nada.
// Y que elegir una SUGERENCIA manda su texto (no se paga otra llamada al
// modelo), mientras que elegir a mano manda null (el servidor lo redacta).

vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span data-img={alt} />,
}));

const prenda = { id: "tenis", nombre: "Tenis blancos de piel", swatch: "#FFFFFF", imagen: null };
const sugerencia = {
  itemId: "mocasin",
  porque: "le sube un punto al look sin ponerlo serio",
  explicacion: "el café cálido amarra con el beige",
  tip: "",
  nombre: "Domingo pulido",
};

/** Una respuesta NDJSON como la de la ruta: candidatas primero, luego sugerencias. */
function ndjson(lineas: unknown[]) {
  const enc = new TextEncoder();
  return {
    ok: true,
    status: 200,
    body: new ReadableStream({
      start(c) {
        for (const l of lineas) c.enqueue(enc.encode(JSON.stringify(l) + "\n"));
        c.close();
      },
    }),
    json: async () => ({}),
  };
}

const OPCIONES = [
  {
    bloqueo: null,
    candidatas: [
      { id: "mocasin", nombre: "Mocasín café", swatch: "#6B4423", imagen: null, antes: false },
      { id: "derby", nombre: "Derby café", swatch: "#5A3A22", imagen: null, antes: false },
    ],
    rehacer: { objective: "diario", weather: { temp_c: 18, condition: "despejado" } },
  },
  { sugerencias: [sugerencia] },
  { done: true },
];

// La firma va COMPLETA para que `mock.calls` quede tipado (ver CLAUDE.md, Tests).
const fetchMock = vi.fn(async (_url: string, _init: { body: string }) => ndjson(OPCIONES) as unknown as Response);

beforeEach(() => {
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});

const cuerpo = (i: number) => JSON.parse(fetchMock.mock.calls[i][1].body) as Record<string, unknown>;

function abrir() {
  const onRehacer = vi.fn((_pedido: unknown, _excluir: string[]) => {});
  const onCambiado = vi.fn((_look: unknown, _acuse: string) => {});
  render(
    <CambiarPrenda outfitId="o1" prenda={prenda} onClose={() => {}} onCambiado={onCambiado} onRehacer={onRehacer} />
  );
  return { onRehacer, onCambiado };
}

describe("el porqué viaja y cambia la respuesta", () => {
  it("'no me late' + rehacer: la prenda sale de la generación nueva", async () => {
    const { onRehacer } = abrir();
    fireEvent.click(screen.getByRole("button", { name: /no me late/ }));
    await screen.findByText("le sube un punto al look sin ponerlo serio");
    expect(cuerpo(0)).toMatchObject({ accion: "opciones", outfitId: "o1", itemId: "tenis", motivo: "no_me_late" });
    fireEvent.click(screen.getByRole("button", { name: /rehacer el look completo/ }));
    expect(onRehacer.mock.calls[0][1]).toEqual(["tenis"]);
  });

  it("'no la tengo a la mano' + rehacer: primero la marca del día, luego la excluye", async () => {
    const { onRehacer } = abrir();
    fireEvent.click(screen.getByRole("button", { name: /no la tengo a la mano/ }));
    await screen.findByRole("button", { name: "cambiar por Mocasín café" });
    expect(cuerpo(0)).toMatchObject({ accion: "opciones", motivo: "no_disponible" });
    fetchMock.mockImplementationOnce(
      async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) }) as unknown as Response
    );
    fireEvent.click(screen.getByRole("button", { name: /rehacer el look completo/ }));
    await waitFor(() => expect(onRehacer).toHaveBeenCalledTimes(1));
    expect(cuerpo(1)).toMatchObject({ accion: "marcar", itemId: "tenis", motivo: "no_disponible" });
    expect(onRehacer.mock.calls[0][1]).toEqual(["tenis"]);
  });

  it("'no me late' no marca nada: abrir y rehacer no tocan la disponibilidad", async () => {
    abrir();
    fireEvent.click(screen.getByRole("button", { name: /no me late/ }));
    await screen.findByText("le sube un punto al look sin ponerlo serio");
    fireEvent.click(screen.getByRole("button", { name: /rehacer el look completo/ }));
    expect(fetchMock.mock.calls.map((c) => JSON.parse(c[1].body).accion)).toEqual(["opciones"]);
  });
});

describe("aplicar", () => {
  it("una sugerencia viaja CON su texto: no se paga otra llamada al modelo", async () => {
    abrir();
    fireEvent.click(screen.getByRole("button", { name: /no me late/ }));
    const boton = await screen.findByText("le sube un punto al look sin ponerlo serio");
    fetchMock.mockImplementationOnce(
      async () => ({ ok: true, status: 200, json: async () => ({ outfit: { id: "nuevo", prendas: [] } }) }) as unknown as Response
    );
    fireEvent.click(boton);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(cuerpo(1)).toMatchObject({ accion: "aplicar", nuevaId: "mocasin", motivo: "no_me_late", texto: sugerencia });
  });

  it("elegida a mano viaja SIN texto: el servidor lo redacta", async () => {
    abrir();
    fireEvent.click(screen.getByRole("button", { name: /no me late/ }));
    await screen.findByText("le sube un punto al look sin ponerlo serio");
    fetchMock.mockImplementationOnce(
      async () => ({ ok: true, status: 200, json: async () => ({ outfit: { id: "nuevo", prendas: [] } }) }) as unknown as Response
    );
    fireEvent.click(screen.getByRole("button", { name: "cambiar por Derby café" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(cuerpo(1)).toMatchObject({ accion: "aplicar", nuevaId: "derby", texto: null });
  });
});

describe("la retícula", () => {
  it("sólo enseña el botón de cambiar donde se sabe cambiar (el diario no)", () => {
    const prendas = [{ id: "a", nombre: "Camisa blanca", swatch: "#FFF", imagen: null }];
    const { rerender } = render(<PrendasGrid prendas={prendas} />);
    expect(screen.queryByRole("button", { name: /cambiar/ })).toBeNull();
    const onCambiar = vi.fn((_p: unknown) => {});
    rerender(<PrendasGrid prendas={prendas} onCambiar={onCambiar} />);
    fireEvent.click(screen.getByRole("button", { name: "cambiar Camisa blanca" }));
    expect(onCambiar).toHaveBeenCalledTimes(1);
  });
});
