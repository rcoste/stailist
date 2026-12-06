import { describe, it, expect } from "vitest";
import type { EngineItem } from "@/lib/engine/prompt";
import { leerOpciones } from "./proponer";

// La respuesta del modelo no se cree: índices fuera de rango o repetidos se
// tiran, y una opción sin el porqué del look no se pinta (el look quedaría con
// el texto de la prenda que se fue).
const c = (id: string): EngineItem => ({ id, attrs: { nombre: id } });
const cands = [c("a"), c("b"), c("c")];
const op = (indice: number, explicacion = "va increíble") => ({
  indice,
  porque: "porque sí",
  explicacion,
  tip: "",
  nombre: "Look",
});

describe("leerOpciones", () => {
  it("traduce índices a prendas, en orden", () => {
    const r = leerOpciones(JSON.stringify({ opciones: [op(2), op(0)] }), cands, 3);
    expect(r.map((o) => o.itemId)).toEqual(["c", "a"]);
  });

  it("tira índices inventados, repetidos y opciones sin explicación", () => {
    const r = leerOpciones(JSON.stringify({ opciones: [op(9), op(1), op(1), op(0, "  ")] }), cands, 3);
    expect(r.map((o) => o.itemId)).toEqual(["b"]);
  });

  it("respeta el máximo (una sola cuando la eligió la persona)", () => {
    const r = leerOpciones(JSON.stringify({ opciones: [op(0), op(1), op(2)] }), cands, 1);
    expect(r).toHaveLength(1);
  });

  it("misma categoría en el mismo color no cuenta como otra opción", () => {
    const pl = (id: string, color: string): EngineItem => ({ id, attrs: { nombre: id, categoria: "playera", color } });
    const tres = [pl("oliva1", "verde oliva"), pl("oliva2", "Verde oliva "), pl("arena", "café arena")];
    const r = leerOpciones(JSON.stringify({ opciones: [op(0), op(1), op(2)] }), tres, 3);
    expect(r.map((o) => o.itemId)).toEqual(["oliva1", "arena"]);
  });

  it("JSON roto = sin opciones, no una excepción", () => {
    expect(leerOpciones("{no es json", cands, 3)).toEqual([]);
  });
});
