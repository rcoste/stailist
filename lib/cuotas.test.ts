import { describe, it, expect, afterEach } from "vitest";
import {
  CUOTAS,
  MENSAJE_CUOTA,
  TOPE_USD_DIA,
  desdeHace24h,
  exentaDeTopes,
  motorPausado,
  restanteDe,
  revisarCuota,
  revisarGasto,
  type Recurso,
} from "./cuotas";

// Un Supabase de mentira que sólo sabe responder lo que la cuota le pregunta.
// Se le dan las filas de ai_calls y devuelve las que caen en el filtro — así el
// test prueba la ARITMÉTICA de la cuota, que es lo único propio de este archivo.
type Fila = { tarea: string; costo_usd: number | null };
function fakeSupabase(filas: Fila[], revienta = false) {
  return {
    from() {
      const q = {
        _tareas: null as string[] | null,
        select() {
          return q;
        },
        eq() {
          return q;
        },
        in(_col: string, tareas: string[]) {
          q._tareas = tareas;
          return q;
        },
        gte() {
          if (revienta) return Promise.resolve({ data: null, error: new Error("boom") });
          const data = q._tareas
            ? filas.filter((f) => q._tareas!.includes(f.tarea))
            : filas;
          return Promise.resolve({ data, error: null });
        },
      };
      return q;
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any;
}

const repetir = (tarea: string, n: number, costo = 0): Fila[] =>
  Array.from({ length: n }, () => ({ tarea, costo_usd: costo }));

// Lo que cuesta una imagen de ropa (render de prenda o try-on) medido en
// ai_calls con Nano Banana 2.1 en octubre de 2026: $0.0333 el render, $0.034 el
// try-on. El avatar sigue en Pro ($0.134). Si el modelo de ropa cambia, este
// número cambia con él —y el test del freno de dinero dice si el tope de dinero aguanta.
const PRECIO_IMAGEN_ROPA = 0.034;
// El dibujo de una prenda ideal de la cápsula: Nano Banana 2.1 desde el
// 2026-10-13 (antes el "rápido", a $0.067), mismo precio que la ropa.
const PRECIO_DIBUJO_IDEAL = PRECIO_IMAGEN_ROPA;

afterEach(() => {
  delete process.env.MOTOR_PAUSADO;
});

describe("la ventana de la cuota", () => {
  it("mira exactamente 24 horas hacia atrás", () => {
    const ahora = new Date("2026-09-02T15:00:00.000Z");
    expect(desdeHace24h(ahora)).toBe("2026-09-01T15:00:00.000Z");
  });
});

describe("el interruptor manual", () => {
  it("apagado por default", () => {
    expect(motorPausado()).toBe(false);
  });

  it("con MOTOR_PAUSADO=1 nada llama al modelo, ni siquiera con cuota de sobra", async () => {
    process.env.MOTOR_PAUSADO = "1";
    const v = await revisarCuota(fakeSupabase([]), "u1", "looks");
    expect(v.permitido).toBe(false);
    if (!v.permitido) expect(v.motivo).toBe("pausa");
  });
});

describe("el tope por recurso", () => {
  it("deja pasar justo por debajo del tope y corta AL llegar", async () => {
    const casi = await revisarCuota(
      fakeSupabase(repetir("motor", CUOTAS.looks - 1)),
      "u1",
      "looks"
    );
    expect(casi.permitido).toBe(true);

    const tope = await revisarCuota(
      fakeSupabase(repetir("motor", CUOTAS.looks)),
      "u1",
      "looks"
    );
    expect(tope.permitido).toBe(false);
    if (!tope.permitido) {
      expect(tope.motivo).toBe("cuota");
      expect(tope.mensaje).toBe(MENSAJE_CUOTA.looks);
    }
  });

  it("el juez NO gasta cuota de looks: una generación es UN look", async () => {
    // 19 generaciones = 19 motor + 19 juez. Si el juez contara, 38 filas
    // pasarían el tope de 20 y la persona se quedaría a la mitad de lo suyo.
    const filas = [...repetir("motor", 19), ...repetir("juez", 19)];
    const v = await revisarCuota(fakeSupabase(filas), "u1", "looks");
    expect(v.permitido).toBe(true);
  });

  it("cada recurso cuenta lo suyo y no lo de al lado", async () => {
    const filas = repetir("tryon", CUOTAS.tryon);
    expect((await revisarCuota(fakeSupabase(filas), "u1", "tryon")).permitido).toBe(false);
    expect((await revisarCuota(fakeSupabase(filas), "u1", "looks")).permitido).toBe(true);
    expect((await revisarCuota(fakeSupabase(filas), "u1", "avatar")).permitido).toBe(true);
  });

  it("el try-on de wishlist gasta la misma cuota que el try-on normal", async () => {
    const filas = [
      ...repetir("tryon", 8),
      ...repetir("tryon-wishlist", CUOTAS.tryon - 8),
    ];
    expect((await revisarCuota(fakeSupabase(filas), "u1", "tryon")).permitido).toBe(false);
  });

  it("el portero de personas no gasta cuota de fotos", async () => {
    // vision-personas corre por foto igual que vision-prendas: si contara, el
    // tope de 120 fotos sería en realidad de 60 sin decirlo.
    const filas = [
      ...repetir("vision-prendas", 60),
      ...repetir("vision-personas", 90),
    ];
    expect((await revisarCuota(fakeSupabase(filas), "u1", "fotos")).permitido).toBe(true);
  });
});

describe("el freno de dinero", () => {
  it("corta cuando el gasto del día llega al tope, aunque queden cuotas", async () => {
    const filas = repetir("motor", 2, TOPE_USD_DIA / 2);
    const v = await revisarCuota(fakeSupabase(filas), "u1", "looks");
    expect(v.permitido).toBe(false);
    if (!v.permitido) expect(v.motivo).toBe("gasto");
  });

  it("va por encima de agotar las cinco cuotas: el mensaje útil gana", async () => {
    // Si el tope de dinero fuera menor que este total, saltaría ANTES que los
    // topes por recurso y la persona recibiría "necesita un respiro" en vez de
    // "ya te armé 40 looks hoy".
    const peorCaso =
      CUOTAS.looks * 0.049 +
      CUOTAS.avatar * 0.134 +
      CUOTAS.tryon * PRECIO_IMAGEN_ROPA +
      CUOTAS.fotos * 0.0012 +
      CUOTAS.renders * PRECIO_IMAGEN_ROPA +
      CUOTAS.ideal * PRECIO_DIBUJO_IDEAL;
    expect(TOPE_USD_DIA).toBeGreaterThan(peorCaso);
  });
});

describe("el tope de renders (la imagen limpia, que es lo que cuesta)", () => {
  it("cuenta render-prenda y no las lecturas de foto", async () => {
    const lecturas = repetir("vision-prendas", 100);
    expect((await revisarCuota(fakeSupabase(lecturas), "u1", "renders")).permitido).toBe(true);
    const renders = repetir("render-prenda", CUOTAS.renders, PRECIO_IMAGEN_ROPA);
    const v = await revisarCuota(fakeSupabase(renders), "u1", "renders");
    expect(v.permitido).toBe(false);
    if (!v.permitido) expect(v.motivo).toBe("cuota");
  });

  it("al tocarlo, leer más fotos sigue permitido: el clóset entra completo", async () => {
    const renders = repetir("render-prenda", CUOTAS.renders, PRECIO_IMAGEN_ROPA);
    expect((await revisarCuota(fakeSupabase(renders), "u1", "fotos")).permitido).toBe(true);
  });

  it("un día entero de renders cuesta menos que el tope de dinero", () => {
    expect(CUOTAS.renders * PRECIO_IMAGEN_ROPA).toBeLessThan(TOPE_USD_DIA);
  });

});

describe("lo que corre antes del correo (arquetipo, preguntas de estilo)", () => {
  it("deja pasar hasta el tope por número de veces y luego ya no", async () => {
    const { cabeAntesDelCorreo, TOPE_ANTES_DEL_CORREO } = await import("@/lib/cuotas");
    expect(await cabeAntesDelCorreo(fakeSupabase(repetir("arquetipo", TOPE_ANTES_DEL_CORREO - 1)), "u1", "arquetipo")).toBe(true);
    expect(await cabeAntesDelCorreo(fakeSupabase(repetir("arquetipo", TOPE_ANTES_DEL_CORREO)), "u1", "arquetipo")).toBe(false);
  });

  it("si la consulta truena, deja pasar: el onboarding no se rompe por la tabla", async () => {
    const { cabeAntesDelCorreo } = await import("@/lib/cuotas");
    expect(await cabeAntesDelCorreo(fakeSupabase([], true), "u1", "preguntas-estilo")).toBe(true);
  });
});

describe("cuando la consulta truena", () => {
  it("deja pasar: nadie se queda sin su look por un fallo de la tabla de cuotas", async () => {
    const v = await revisarCuota(fakeSupabase([], true), "u1", "looks");
    expect(v.permitido).toBe(true);
  });

  it("y el restante devuelve la cuota entera", async () => {
    expect(await restanteDe(fakeSupabase([], true), "u1", "fotos")).toBe(CUOTAS.fotos);
  });
});

describe("cuántas quedan (sólo lo usa el lote de fotos)", () => {
  it("descuenta lo ya gastado", async () => {
    expect(await restanteDe(fakeSupabase(repetir("vision-prendas", 20)), "u1", "fotos")).toBe(
      CUOTAS.fotos - 20
    );
  });

  it("nunca es negativo", async () => {
    expect(
      await restanteDe(fakeSupabase(repetir("vision-prendas", CUOTAS.fotos + 9)), "u1", "fotos")
    ).toBe(0);
  });
});

describe("los mensajes", () => {
  const recursos: Recurso[] = ["looks", "avatar", "tryon", "fotos", "renders", "ideal", "cambios"];

  it("existen para los siete recursos", () => {
    for (const r of recursos) expect(MENSAJE_CUOTA[r].length).toBeGreaterThan(10);
  });

  it("ninguno se lee como un error ni culpa a la persona", () => {
    for (const r of recursos) {
      const m = MENSAJE_CUOTA[r].toLowerCase();
      expect(m).not.toMatch(/error|límite excedido|no autorizado|denegado|bloquead/);
    }
  });

  it("todos dicen cuándo vuelve", () => {
    for (const r of recursos) expect(MENSAJE_CUOTA[r]).toMatch(/mañana/);
  });
});

describe("sin correo verificado no hay IA", () => {
  const conSesion = (anonima: boolean) => ({
    ...fakeSupabase([]),
    auth: { getUser: async () => ({ data: { user: { id: "u", is_anonymous: anonima } } }) },
  });

  it("una sesión anónima no pasa ni la cuota ni el freno de gasto", async () => {
    const a = await revisarCuota(conSesion(true), "u", "looks");
    const b = await revisarGasto(conSesion(true), "u");
    expect(a).toMatchObject({ permitido: false, motivo: "correo" });
    expect(b).toMatchObject({ permitido: false, motivo: "correo" });
  });

  it("una sesión con correo pasa, y si no se puede leer la sesión falla abierto", async () => {
    expect((await revisarCuota(conSesion(false), "u", "looks")).permitido).toBe(true);
    expect((await revisarGasto(fakeSupabase([]), "u")).permitido).toBe(true);
  });
});

// CUENTAS SIN TOPE (2026-10-18, migración 0180). Lo que se blinda: la exención
// quita la cuota y el tope de dinero POR PERSONA, no el interruptor; y si no se
// puede leer, la cuenta se trata como normal (falla cerrado).
function supabaseConExencion(filas: Fila[], exenta: boolean | "revienta") {
  const base = fakeSupabase(filas);
  return {
    from(tabla: string) {
      if (tabla !== "sin_topes") return base.from();
      const q = {
        select() {
          return q;
        },
        eq() {
          return q;
        },
        maybeSingle() {
          if (exenta === "revienta") return Promise.resolve({ data: null, error: new Error("boom") });
          return Promise.resolve({ data: exenta ? { user_id: "u" } : null, error: null });
        },
      };
      return q;
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any;
}

describe("cuentas sin tope", () => {
  const lleno = repetir("capsula-ideal", CUOTAS.ideal + 5, PRECIO_DIBUJO_IDEAL);

  it("una cuenta exenta pasa aunque ya topó la cuota", async () => {
    const r = await revisarCuota(supabaseConExencion(lleno, true), "u", "ideal");
    expect(r.permitido).toBe(true);
  });

  it("una cuenta exenta pasa aunque ya topó el dinero del día", async () => {
    const caro = repetir("tryon", 3, TOPE_USD_DIA);
    expect((await revisarGasto(supabaseConExencion(caro, true), "u")).permitido).toBe(true);
  });

  it("una cuenta normal sigue topando igual", async () => {
    const r = await revisarCuota(supabaseConExencion(lleno, false), "u", "ideal");
    expect(r.permitido).toBe(false);
  });

  it("si la exención no se puede leer, la cuenta se trata como normal (falla cerrado)", async () => {
    expect(await exentaDeTopes(supabaseConExencion([], "revienta"), "u")).toBe(false);
    const r = await revisarCuota(supabaseConExencion(lleno, "revienta"), "u", "ideal");
    expect(r.permitido).toBe(false);
  });

  it("el interruptor manda incluso sobre una cuenta exenta", async () => {
    process.env.MOTOR_PAUSADO = "1";
    const r = await revisarCuota(supabaseConExencion([], true), "u", "ideal");
    expect(r.permitido).toBe(false);
  });

  it("a una cuenta exenta le cabe un lote entero de fotos", async () => {
    const r = await restanteDe(supabaseConExencion(repetir("vision-prendas", CUOTAS.fotos), true), "u", "fotos");
    expect(r).toBe(CUOTAS.fotos);
  });
});
