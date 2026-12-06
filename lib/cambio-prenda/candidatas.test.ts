import { describe, it, expect } from "vitest";
import type { EngineItem } from "@/lib/engine/prompt";
import { candidatasDelCambio, ocupaElMismoLugar } from "./candidatas";

// Lo que se fija aquí es la decisión de STYLIST que ejecuta el código: qué
// prenda puede ocupar el lugar de cuál, y que un cambio nunca traiga un defecto
// que el look no tenía. Los nombres son del estilo de los del catálogo real.

const p = (id: string, nombre: string, extra: Partial<EngineItem["attrs"]> = {}): EngineItem => ({
  id,
  attrs: { nombre, ...extra },
});

const camisa = p("camisa", "Camisa oxford blanca", { categoria: "top", color_hex: "#F5F5F2" });
const chino = p("chino", "Chino beige", { categoria: "bottom", color_hex: "#C8B79A" });
const saco = p("saco", "Saco gris medio", { categoria: "saco", color_hex: "#808080", material: "lana" });
const tenis = p("tenis", "Tenis blancos de piel", { categoria: "calzado", color_hex: "#FFFFFF" });

describe("ocupaElMismoLugar", () => {
  it("calzado por calzado, aunque sea otro tipo (tenis → mocasín)", () => {
    expect(ocupaElMismoLugar(tenis, p("m", "Mocasín café", { categoria: "calzado" }))).toBe(true);
  });

  it("nunca cruza zonas: una camisa no entra por unos tenis", () => {
    expect(ocupaElMismoLugar(tenis, camisa)).toBe(false);
  });

  it("un accesorio sólo por otro de su clase: cinturón por cinturón, no por reloj", () => {
    const cinturon = p("c1", "Cinturón de piel café", { categoria: "accesorio" });
    expect(ocupaElMismoLugar(cinturon, p("c2", "Cinturón negro", { categoria: "accesorio" }))).toBe(true);
    expect(ocupaElMismoLugar(cinturon, p("r", "Reloj plateado", { categoria: "accesorio" }))).toBe(false);
  });

  it("un vestido sólo por otra prenda de cuerpo entero: una blusa deja el look sin parte de abajo", () => {
    const vestido = p("v", "Vestido midi negro", { categoria: "vestido" });
    expect(ocupaElMismoLugar(vestido, p("v2", "Vestido camisero azul", { categoria: "vestido" }))).toBe(true);
    expect(ocupaElMismoLugar(vestido, p("b", "Blusa de seda marfil", { categoria: "top" }))).toBe(false);
  });

  it("lo que no es de calle no entra nunca (un short de baño no es un short)", () => {
    const short = p("s", "Short de mezclilla", { categoria: "bottom" });
    expect(ocupaElMismoLugar(short, p("sb", "Short de baño azul", { categoria: "bottom" }))).toBe(false);
  });
});

describe("candidatasDelCambio", () => {
  const look = [camisa, chino, saco, tenis];
  const closet = [
    ...look,
    p("mocasin", "Mocasín café", { categoria: "calzado" }),
    p("derby", "Derby café", { categoria: "calzado" }),
    p("derbyNegro", "Derby negro", { categoria: "calzado" }),
    p("jeans", "Jeans azul oscuro", { categoria: "bottom", color_hex: "#1F2A44" }),
    p("pvestir", "Pantalón de vestir gris", { categoria: "bottom", color_hex: "#808080" }),
  ];

  it("ofrece lo de su zona que no está ya en el look", () => {
    const r = candidatasDelCambio({ look, quitar: tenis, closet, reglas: {} });
    if (r.bloqueo) throw new Error("no debía bloquear");
    expect(r.candidatas.map((c) => c.item.id).sort()).toEqual(["derby", "mocasin"]);
  });

  it("lo marcado 'no la tengo a la mano' ese día no se ofrece", () => {
    const r = candidatasDelCambio({ look, quitar: tenis, closet, reglas: {}, noDisponibles: new Set(["mocasin"]) });
    if (r.bloqueo) throw new Error("no debía bloquear");
    expect(r.candidatas.map((c) => c.item.id)).toEqual(["derby"]);
  });

  it("no trae un defecto que el look no tenía: zapato negro con chino beige (regla negro-con-beige)", () => {
    const r = candidatasDelCambio({ look, quitar: tenis, closet, reglas: {} });
    if (r.bloqueo) throw new Error("no debía bloquear");
    expect(r.candidatas.map((c) => c.item.id)).not.toContain("derbyNegro");
  });

  it("no trae un defecto que el look no tenía: pantalón de vestir del tono del saco = traje desparejado", () => {
    const r = candidatasDelCambio({ look, quitar: chino, closet, reglas: {} });
    if (r.bloqueo) throw new Error("no debía bloquear");
    const ids = r.candidatas.map((c) => c.item.id);
    expect(ids).toContain("jeans");
    expect(ids).not.toContain("pvestir");
  });

  it("'la de antes' va primero — tras cambiar, siempre se puede volver", () => {
    const r = candidatasDelCambio({ look, quitar: tenis, closet, reglas: {}, antes: new Set(["mocasin"]) });
    if (r.bloqueo) throw new Error("no debía bloquear");
    expect(r.candidatas[0]).toMatchObject({ antes: true, item: { id: "mocasin" } });
  });

  it("una pieza de traje no se cambia sola: lo dice en vez de dejar la otra huérfana", () => {
    const sacoT = p("st", "Saco de traje marino", { categoria: "saco", conjunto: "t1" });
    const pantT = p("pt", "Pantalón de traje marino", { categoria: "bottom", conjunto: "t1" });
    const r = candidatasDelCambio({ look: [camisa, sacoT, pantT, tenis], quitar: pantT, closet, reglas: {} });
    expect(r.bloqueo).toBe("traje");
  });
});
