// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ClosetGrid, type ClosetItem } from "@/components/closet-grid";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

// QUITAR VARIAS PRENDAS DE UN JALÓN — lo que se blinda es QUÉ ids viajan.
//
// Nació de una usuaria que, con su ropa real ya fotografiada, quitó 55 prendas
// de catálogo una por una. Un error aquí no truena nada visible: borra en
// silencio la prenda equivocada, y si es una fotografiada, recuperarla es
// volver a tomarle la foto. Por eso los tests miran el `removeItems` que sale,
// no el markup.

// Firmas completas: sin ellas `mock.calls` queda tipado `[][]` y `next build`
// truena con TS2493 aunque vitest pase (ver CLAUDE.md, tests de componente).
const { removeItems, restoreItems } = vi.hoisted(() => ({
  removeItems: vi.fn(async (ids: string[]) => ({ ok: true, quitadas: ids })),
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- el parámetro tipa mock.calls
  restoreItems: vi.fn(async (_ids: string[]) => ({ ok: true, devueltas: 1 })),
}));

vi.mock("@/app/closet/actions", () => ({
  removeItems,
  restoreItems,
  removeItem: vi.fn(async () => ({ ok: true })),
  updateItemAttrs: vi.fn(async () => ({ ok: true })),
  atarConjunto: vi.fn(async () => ({ ok: true })),
  crearPantalonDelTraje: vi.fn(async () => ({ ok: true, id: "nuevo" })),
}));

vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span data-img={alt} />,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/closet",
  useSearchParams: () => new URLSearchParams(),
}));

const prenda = (id: string, nombre: string, over: Partial<ClosetItem> = {}): ClosetItem => ({
  id,
  nombre,
  // Con imagen y render "done": si no, el grid pediría su render al montar.
  imagen: "/x.png",
  renderStatus: "done",
  swatch: "#1F2A44",
  category: "bottom",
  formalidad: "casual",
  temporada: "todo-el-año",
  material: "",
  patron: "",
  colorSecundario: "",
  source: "photo",
  ...over,
});

const CLOSET: ClosetItem[] = [
  prenda("f1", "Jeans rectos azules"),
  prenda("f2", "Blusa de terciopelo marrón", { category: "top" }),
  prenda("c1", "Jeans baggy", { source: "archetype" }),
  prenda("c2", "Camiseta de tirantes", { source: "archetype", category: "top" }),
];

function entrarAElegir() {
  render(<ClosetGrid items={CLOSET} />);
  fireEvent.click(screen.getByRole("button", { name: "Elegir varias para quitar" }));
}

function tile(nombre: string) {
  return screen.getByRole("button", { name: new RegExp(nombre) });
}

async function quitarYConfirmar() {
  fireEvent.click(screen.getByRole("button", { name: "Quitar" }));
  fireEvent.click(await screen.findByRole("button", { name: /sí, quíta/ }));
}

describe("ClosetGrid — quitar varias", () => {
  it('"las de catálogo" elige SÓLO las de catálogo, nunca una fotografiada', async () => {
    entrarAElegir();
    fireEvent.click(screen.getByRole("button", { name: /Las de catálogo/ }));
    await quitarYConfirmar();
    await waitFor(() => expect(removeItems).toHaveBeenCalledTimes(1));
    expect([...removeItems.mock.calls[0][0]].sort()).toEqual(["c1", "c2"]);
  });

  it("con una categoría a la vista, el atajo y el lote se quedan en ESA categoría", async () => {
    render(<ClosetGrid items={CLOSET} />);
    fireEvent.click(screen.getByRole("button", { name: /^Tops/ }));
    fireEvent.click(screen.getByRole("button", { name: "Elegir varias para quitar" }));
    fireEvent.click(screen.getByRole("button", { name: /Las de catálogo/ }));
    await quitarYConfirmar();
    await waitFor(() => expect(removeItems).toHaveBeenCalledTimes(1));
    // c1 (jeans de catálogo) NO está a la vista con "Tops": no se toca.
    expect(removeItems.mock.calls[0][0]).toEqual(["c2"]);
  });

  it("desmarcar una después del atajo la deja fuera del lote", async () => {
    entrarAElegir();
    fireEvent.click(screen.getByRole("button", { name: /Las de catálogo/ }));
    fireEvent.click(tile("Camiseta de tirantes"));
    await quitarYConfirmar();
    await waitFor(() => expect(removeItems).toHaveBeenCalledTimes(1));
    expect(removeItems.mock.calls[0][0]).toEqual(["c1"]);
  });

  it("eligiendo, tocar una prenda la marca en vez de abrir su ficha", () => {
    entrarAElegir();
    fireEvent.click(tile("Jeans rectos azules"));
    expect(tile("Jeans rectos azules").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("1 elegida")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /arma un look/i })).toBeNull();
  });

  it("sin nada elegido no se puede quitar", () => {
    entrarAElegir();
    expect((screen.getByRole("button", { name: "Quitar" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("cancelar en la confirmación no manda nada", async () => {
    entrarAElegir();
    fireEvent.click(tile("Jeans baggy"));
    fireEvent.click(screen.getByRole("button", { name: "Quitar" }));
    fireEvent.click(await screen.findByRole("button", { name: "mejor no" }));
    expect(removeItems).not.toHaveBeenCalled();
  });

  it('"deshacer" devuelve exactamente las que se quitaron', async () => {
    entrarAElegir();
    fireEvent.click(tile("Jeans baggy"));
    fireEvent.click(tile("Jeans rectos azules"));
    await quitarYConfirmar();
    fireEvent.click(await screen.findByRole("button", { name: "deshacer" }));
    await waitFor(() => expect(restoreItems).toHaveBeenCalledTimes(1));
    expect([...restoreItems.mock.calls[0][0]].sort()).toEqual(["c1", "f1"]);
  });
});
