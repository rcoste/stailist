import { describe, expect, it } from "vitest";
import { alternativasIntercambiables, looksDeLaRacha, prendasCansadasDeLaRacha, VENTANA_RACHA_MS } from "./racha";
import { construirContexto, type BaseDelMotor } from "./contexto";

const prenda = (id: string, categoria: string) => ({ id, attrs: { nombre: id, categoria } });

// Un clóset con 5 calzados, 4 de abajo, 4 de arriba y un reloj.
const CLOSET = [
  ...["tenis", "botas", "mocasin", "derby", "chelsea"].map((id) => prenda(id, "calzado")),
  ...["jeans", "chino", "pana", "lino"].map((id) => prenda(id, "bottom")),
  ...["playera", "camisa", "sueter", "polo"].map((id) => prenda(id, "top")),
  prenda("reloj", "accesorio"),
];

describe("prendasCansadasDeLaRacha", () => {
  const racha = (looks: string[][]) => ({ looks, ultimo: looks.at(-1) ?? [] });

  it("lo enseñado en la racha descansa si hay con qué cambiarlo", () => {
    // El caso de la piloto: camiseta + jeans + tenis, "otro look", y volvían
    // la camiseta y los tenis.
    const fuera = prendasCansadasDeLaRacha(racha([["playera", "jeans", "tenis"]]), CLOSET);
    expect([...fuera].sort()).toEqual(["jeans", "playera", "tenis"]);
  });

  it("vista UNA vez en una pestaña se queda: son las mejores del clóset (ronda 4)", () => {
    const fuera = prendasCansadasDeLaRacha(
      { looks: [["tenis", "jeans"], ["botas", "chino"]], ultimo: ["botas", "chino"] },
      CLOSET
    );
    expect(fuera.has("tenis")).toBe(false);
    expect(fuera.has("botas")).toBe(true);
  });

  it("vista en 2 looks descansa aunque ya no esté en pantalla", () => {
    const fuera = prendasCansadasDeLaRacha(
      { looks: [["tenis", "jeans"], ["tenis", "chino"], ["botas", "pana"]], ultimo: ["botas", "pana"] },
      CLOSET
    );
    expect(fuera.has("tenis")).toBe(true);
  });

  it("nunca saca un accesorio: el reloj de diario se repite y está bien", () => {
    expect(prendasCansadasDeLaRacha(racha([["reloj", "jeans"]]), CLOSET).has("reloj")).toBe(false);
  });

  it("nunca saca un ancla", () => {
    expect(prendasCansadasDeLaRacha(racha([["tenis"]]), CLOSET, ["tenis"]).size).toBe(0);
  });

  it("con una sola alternativa sin ver, la prenda se queda: forzar la única opción es peor", () => {
    // 4 de abajo, 3 ya vistos: al jeans (en pantalla) sólo le queda el lino.
    const fuera = prendasCansadasDeLaRacha(
      { looks: [["chino"], ["pana"], ["jeans"]], ultimo: ["jeans"] },
      CLOSET
    );
    expect(fuera.has("jeans")).toBe(false);
  });

  it("los tenis pueden ceder a unos mocasines, nunca a unos oxford", () => {
    const calzado = (id: string, formalidad: string) => ({ id, attrs: { nombre: id, categoria: "calzado", formalidad } });
    const conMocasines = [calzado("tenis", "casual"), calzado("mocasin", "formal-casual"), calzado("loafer", "formal-casual")];
    const soloOxford = [calzado("tenis", "casual"), calzado("oxford", "formal"), calzado("derby", "formal")];
    expect(prendasCansadasDeLaRacha(racha([["tenis"]]), conMocasines).has("tenis")).toBe(true);
    expect(prendasCansadasDeLaRacha(racha([["tenis"]]), soloOxford).has("tenis")).toBe(false);
  });

  it("sin racha no hace nada", () => {
    expect(prendasCansadasDeLaRacha({ looks: [], ultimo: [] }, CLOSET).size).toBe(0);
  });
});

describe("alternativasIntercambiables", () => {
  it("cuenta sólo las no vistas de su categoría y a un escalón de formalidad", () => {
    const vistos = new Set(["tenis", "botas"]);
    // calzado sin formalidad = casual: mocasin, derby, chelsea siguen sin ver.
    expect(alternativasIntercambiables(CLOSET[0], CLOSET, vistos)).toBe(3);
  });
});

describe("looksDeLaRacha", () => {
  const ahora = Date.parse("2026-12-19T20:00:00Z");
  const hace = (ms: number) => new Date(ahora - ms).toISOString();

  it("cuenta sólo lo de la ventana, y nunca lo planeado ni la semana", () => {
    const racha = looksDeLaRacha(
      [
        { item_ids: ["a"], created_at: hace(5 * 60 * 1000) },
        { item_ids: ["b"], created_at: hace(VENTANA_RACHA_MS + 1000) },
        { item_ids: ["c"], created_at: hace(60 * 1000), planned_for: "2026-12-20" },
        { item_ids: ["d"], created_at: hace(60 * 1000), plan_semana: "x" },
      ],
      ahora
    );
    expect(racha.looks).toEqual([["a"]]);
  });

  it("en pantalla es el último PRINCIPAL, no la última pestaña del trío", () => {
    const racha = looksDeLaRacha(
      [
        { item_ids: ["p1"], created_at: hace(10 * 60 * 1000) },
        { item_ids: ["p2"], created_at: hace(3 * 60 * 1000) },
        { item_ids: ["alt"], created_at: hace(2 * 60 * 1000), grupo_generacion: "p2" },
      ],
      ahora
    );
    expect(racha.ultimo).toEqual(["p2"]);
  });
});

// LO QUE VIAJA AL MOTOR: el contexto es la única puerta, así que se blinda ahí.
describe("construirContexto — evitarRepetirRacha", () => {
  const base = {
    profile: { gender: "hombre" },
    items: CLOSET,
    allItems: CLOSET,
    recentCombos: [],
    racha: { looks: [["tenis", "jeans"], ["tenis", "chino"]], ultimo: ["tenis", "chino"] },
    tasteSignal: { liked: [], disliked: [], worn: [], skipped: [] },
  } as unknown as BaseDelMotor;
  const ids = (ctx: ReturnType<typeof construirContexto>) => ctx.items.map((i) => i.id);

  it("con la bandera, las cansadas no llegan al motor", () => {
    const ctx = construirContexto(base, { objective: "diario", weather: null, evitarRepetirRacha: true });
    expect(ids(ctx)).not.toContain("tenis");
    // Lo que no se ha enseñado sigue disponible; y jeans (una vez, fuera de
    // la pantalla) también.
    expect(ids(ctx)).toContain("botas");
    expect(ids(ctx)).toContain("jeans");
    expect(ids(ctx)).toContain("pana");
  });

  it("sin la bandera (planeado, semana, comparador) no cambia nada", () => {
    const ctx = construirContexto(base, { objective: "diario", weather: null });
    expect(ids(ctx)).toContain("tenis");
  });

  it("si la pidió como ancla, el ancla gana", () => {
    const ctx = construirContexto(base, {
      objective: "diario",
      weather: null,
      evitarRepetirRacha: true,
      seedItemIds: ["tenis"],
    });
    expect(ids(ctx)).toContain("tenis");
  });
});
