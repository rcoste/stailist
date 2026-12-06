import { describe, it, expect } from "vitest";
import { construirContexto, type BaseDelMotor } from "./contexto";
import { EMPTY_TASTE_SIGNAL } from "./taste-signal";
import type { EngineItem } from "./prompt";

// construirContexto es LA función que mantiene idénticos a /api/generate, el
// look de hoy y el comparador. Estos tests fijan los contratos que ya
// derivaron una vez entre las dos copias (fitPref, momento) y la lógica del
// ancla que antes vivía suelta en look-of-day.

const item = (id: string, extra: Partial<EngineItem["attrs"]> = {}): EngineItem => ({
  id,
  attrs: { nombre: `Prenda ${id}`, categoria: "top", ...extra },
});

function base(over: Partial<BaseDelMotor> = {}): BaseDelMotor {
  return {
    profile: {
      gender: "hombre",
      taste_tags: ["pulido"],
      fit_pref: "recta",
      style_words: "limpio y sin estampados",
    },
    items: [item("a"), item("b"), item("c")],
    allItems: [item("a"), item("b"), item("c"), item("vetada")],
    recentCombos: [["a", "b"]],
    tasteSignal: EMPTY_TASTE_SIGNAL,
    ...over,
  };
}

const peticion = { objective: "diario", weather: null };

describe("construirContexto", () => {
  it("pasa fitPref del perfil — la deriva que look-of-day tuvo meses", () => {
    const ctx = construirContexto(base(), peticion);
    expect(ctx.fitPref).toBe("recta");
  });

  it("normaliza momento: cualquier cosa que no sea dia/noche cae a null", () => {
    expect(construirContexto(base(), { ...peticion, momento: "noche" }).timeOfDay).toBe("noche");
    expect(construirContexto(base(), { ...peticion, momento: "dia" }).timeOfDay).toBe("dia");
    expect(construirContexto(base(), { ...peticion, momento: "tarde" }).timeOfDay).toBeNull();
    expect(construirContexto(base(), peticion).timeOfDay).toBeNull();
  });

  it("recorta el plan a 200 caracteres — el tope vive aquí, no en la DB", () => {
    const ctx = construirContexto(base(), { ...peticion, plan: "x".repeat(500) });
    expect(ctx.plan).toHaveLength(200);
  });

  it("re-inyecta el ancla desde allItems si el veto la había sacado", () => {
    const ctx = construirContexto(base(), { ...peticion, seedItemIds: ["vetada"] });
    expect(ctx.seedItemIds).toEqual(["vetada"]);
    expect(ctx.items.some((i) => i.id === "vetada")).toBe(true);
  });

  it("un ancla que ya no existe cae a sin-ancla, no truena", () => {
    const ctx = construirContexto(base(), { ...peticion, seedItemIds: ["borrada"] });
    expect(ctx.seedItemIds).toEqual([]);
    expect(ctx.items).toHaveLength(3);
  });

  it("EL SINGULAR VIEJO SIGUE FUNCIONANDO", () => {
    // Un cliente que no recargó manda `seedItemId` a secas. Perder el ancla por
    // eso no truena nada: sólo devuelve un look que ignora lo que se pidió, que
    // es la peor forma de fallar en este producto.
    const ctx = construirContexto(base(), { ...peticion, seedItemId: "vetada" });
    expect(ctx.seedItemIds).toEqual(["vetada"]);
  });

  it("varias anclas se conservan EN ORDEN y sin repetir", () => {
    // El orden importa porque el prompt las lista: una lista que se reordena
    // sola entre llamadas es ruido para el modelo sin ninguna ganancia.
    const ctx = construirContexto(base(), {
      ...peticion,
      seedItemIds: ["vetada", "a", "vetada"],
    });
    expect(ctx.seedItemIds).toEqual(["vetada", "a"]);
  });

  it("de varias anclas, la borrada se cae y las demás siguen", () => {
    // Antes era todo o nada porque sólo había una. Con varias, perder el look
    // entero porque una prenda ya no existe sería castigar de más.
    const ctx = construirContexto(base(), {
      ...peticion,
      seedItemIds: ["a", "borrada", "vetada"],
    });
    expect(ctx.seedItemIds).toEqual(["a", "vetada"]);
  });

  it("no muta la base: re-inyectar el ancla no ensucia items para la siguiente llamada", () => {
    const b = base();
    construirContexto(b, { ...peticion, seedItemIds: ["vetada"] });
    expect(b.items).toHaveLength(3);
  });

  it("baraja el clóset en cada llamada pero con las MISMAS prendas", () => {
    const ctx = construirContexto(base(), peticion);
    expect(ctx.items.map((i) => i.id).sort()).toEqual(["a", "b", "c"]);
  });

  it("sus palabras y el historial llegan tal cual", () => {
    const ctx = construirContexto(base(), peticion);
    expect(ctx.styleWords).toBe("limpio y sin estampados");
    expect(ctx.recentCombos).toEqual([["a", "b"]]);
  });
});

// CAMBIAR UNA PRENDA (2026-12-05): "no la tengo a la mano" vale UN día exacto y
// "rehacer sin ella" sólo esa petición. Lo que se fija aquí es que la marca no
// se escape a otro día y que un ancla elegida a propósito le gane a la marca.
describe("prendas fuera del look", () => {
  const marcas = new Map([["b", "2026-12-05"]]);

  it("la marcada 'no la tengo' sale sólo de los looks de ESE día", () => {
    const hoy = construirContexto(base({ noDisponibleEl: marcas }), { ...peticion, fecha: "2026-12-05" });
    expect(hoy.items.map((i) => i.id)).toEqual(expect.not.arrayContaining(["b"]));
    const jueves = construirContexto(base({ noDisponibleEl: marcas }), { ...peticion, fecha: "2026-12-10" });
    expect(jueves.items.map((i) => i.id)).toContain("b");
  });

  it("sin fecha (comparador, evales) no se saca nada", () => {
    const ctx = construirContexto(base({ noDisponibleEl: marcas }), peticion);
    expect(ctx.items.map((i) => i.id)).toContain("b");
  });

  it("'rehacer sin ella' saca la prenda de esa generación", () => {
    const ctx = construirContexto(base(), { ...peticion, excluirItemIds: ["c"] });
    expect(ctx.items.map((i) => i.id)).not.toContain("c");
  });

  it("si la fija como ancla, el ancla gana a la marca", () => {
    const ctx = construirContexto(base({ noDisponibleEl: marcas }), {
      ...peticion,
      fecha: "2026-12-05",
      seedItemIds: ["b"],
    });
    expect(ctx.items.map((i) => i.id)).toContain("b");
    expect(ctx.seedItemIds).toEqual(["b"]);
  });
});
