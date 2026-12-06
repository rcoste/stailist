import { todasLasFilas } from "@/lib/todas-las-filas";
import type { SupabaseClient } from "@supabase/supabase-js";
import { registrarError } from "@/lib/errores";

// ─────────────────────────────────────────────────────────────────────────────
// CUÁNTA IA PUEDE GASTAR UNA PERSONA EN UN DÍA.
//
// POR QUÉ EXISTE
// Hasta hoy no había ningún tope en ninguna de las rutas de IA. Con la beta
// cerrada eso daba igual: 27 cuentas conocidas. Al abrir el registro, una sola
// cuenta con un `for` puede gastar la tarjeta de Roberto en una tarde, y no
// hace falta mala fe — basta un bucle mal escrito en el cliente.
//
// LOS NÚMEROS SALEN DE LO MEDIDO, NO DE UNA CORAZONADA (2026-09-02, contra
// producción). El día más pesado de la usuaria más activa fue: 3 generaciones
// de look, 28 fotos leídas, 7 llamadas al juez. Los topes de abajo son entre 4
// y 7 veces eso. Nadie que use la app con ganas los va a ver; quien los vea
// está haciendo otra cosa.
//
// EL TOPE DE FOTOS ESTUVO A PUNTO DE SER UN ERROR. La primera propuesta fue 40
// y contando PRENDAS: cuatro usuarias reales metieron más de 40 prendas en su
// primer día (Tatiana 67, Mariana 61, Val 43), o sea que el tope habría cortado
// el alta del clóset justo en el peor momento. Contando FOTOS —que es lo que
// cuesta— el máximo real es 28, porque una foto trae varias prendas.
//
// LO QUE NO SE HACE: enseñar el contador en la app. "Te quedan 14 looks"
// convierte un límite generoso en uno que se siente escaso e invita a gastarlo.
// El tope sólo aparece cuando se toca.
// ─────────────────────────────────────────────────────────────────────────────

export type Recurso = "looks" | "avatar" | "tryon" | "fotos" | "renders" | "ideal" | "cambios";

/** Cuántas veces al día. Aprobados por Roberto el 2026-09-02. */
export const CUOTAS: Record<Recurso, number> = {
  // SUBIÓ DE 20 A 40 EL 2026-11-21, pedido por Roberto con el dato enfrente: una
  // de las dos personas que más usan la app lo topó dos veces la noche del 19 de
  // noviembre. No hizo 20 en un día: hizo 13 una noche y 8 la siguiente, y como
  // la ventana es de 24 horas móviles las dos noches se sumaron. El 20 se fijó
  // el 2026-09-02 contra un máximo medido de 3 generaciones al día; hoy quien
  // se queda pide 13-19 en una sentada. Una generación (motor + juez) cuesta
  // ~$0.08 medidos, así que 40 son ~$3 y el freno de dinero sigue encima.
  looks: 40,
  // Subió de 5 a 10 el 2026-10-08, aprobado por Roberto. Un avatar completo SIN
  // un solo ajuste ya gasta 3 (cara, cuerpo y la hoja de 3 vistas), y el
  // redibujo automático de una cara que no se parece cuenta doble: una usuaria
  // con dos ajustes a su retrato se quedó sin avatar y sin poder reintentar.
  avatar: 10,
  tryon: 15,
  fotos: 120,
  // Agregado el 2026-10-05 en 40, aprobado por Roberto. Ver RENDERS abajo.
  //
  // SUBIÓ A 120 EL 2026-10-13, por un reporte real: alguien metió 99 prendas con
  // foto en su primera noche (la clase de persona que más vuelve), topó en 40, y
  // las 30 que salieron de fotos de cuerpo entero quedaron como cuadros de color
  // sin ninguna imagen. Reportó "no cargan las fotos de mi clóset" desde
  // /semana. El 40 se fijó cuando una imagen costaba $0.134 (Pro); desde que la
  // ropa va en Nano Banana 2.1 cuesta $0.033 medidos, así que 120 renders son
  // ~$4, menos de lo que costaban 40. Se escribió que iba "igual al tope de
  // fotos, nunca más de lo que se dejó entrar", y eso estaba mal
  // (corregido el 2026-10-13). `fotos` cuenta FOTOS y una foto de cuerpo entero trae varias
  // prendas: la misma persona metió 99 prendas con 54 fotos. 120 fotos dan
  // para ~200 prendas al día, así que el tope que de verdad siente quien
  // carga mucho es éste, el de imágenes, no el de fotos. Si alguna vez hay
  // que dar más aire, se sube ESTE.
  renders: 120,
  // IDEAL: los dibujos de las prendas SUGERIDAS de la cápsula y del viaje
  // (2026-10-13). Van a una biblioteca compartida (lib/catalog-render.ts): cada
  // combo se dibuja una vez y lo ven todos, así que el gasto se autolimita
  // conforme la biblioteca crece. Aun así no tenía cuota propia y era el rubro
  // más caro del día de quien reportó el clóset a medias ($3.66, 53 dibujos):
  // cuando topaba, lo hacía contra el freno de dinero con el mensaje genérico.
  // 40 = una cápsula entera (la más grande medida pide 35), igual que el tope
  // del precalentado por visita (lib/prewarm-renders.ts). A $0.033 cada uno
  // (Nano Banana 2.1 desde el 2026-10-13), un día entero son ~$1.30.
  ideal: 40,
  // CAMBIAR UNA PRENDA DEL LOOK (2026-12-05). Una llamada de texto corta
  // (~$0.01) por cada vez que se piden sugerencias o se elige a mano. 40 es el
  // mismo número que los looks: quien cambia una prenda es quien no quiso
  // gastar un look entero en ello, y nadie debería toparse antes con esto que
  // con aquello.
  cambios: 40,
};

/**
 * Qué filas de `ai_calls` cuentan para cada recurso.
 *
 * `looks` cuenta SÓLO el motor y no el juez: una generación es una llamada al
 * motor y una al juez, así que sumar los dos haría que 40 looks se sintieran
 * como 20. El juez igual entra en el tope de gasto.
 *
 * `fotos` cuenta SÓLO `vision-prendas` (la lectura de la foto) y no
 * `vision-personas` (el portero que cuenta cuántas personas salen). Las dos se
 * disparan por foto, pero contar ambas partiría el tope a la mitad sin decirlo:
 * 120 dejaría de querer decir 120 fotos.
 */
const TAREAS: Record<Recurso, string[]> = {
  looks: ["motor"],
  avatar: ["avatar"],
  tryon: ["tryon", "tryon-wishlist"],
  fotos: ["vision-prendas"],
  // RENDERS: la imagen limpia de cada prenda, que es LO QUE CUESTA del alta por
  // foto ($0.033 cada una desde Nano Banana 2.1 —era $0.134 en Pro—, contra
  // $0.001 de leer la foto). El tope de fotos
  // contaba lecturas, así que 120 fotos "permitidas" eran ~$16 de imágenes: una
  // cuenta nueva gastó $19 en su primer día (2026-10-04). Subir y leer fotos
  // sigue casi libre —es la acción que más se quiere—; al tocar este tope las
  // prendas entran igual al clóset con su foto original y su imagen limpia se
  // genera cuando la persona vuelve (ver lib/renders-pendientes.ts). El clóset
  // típico tiene 27 prendas de foto y el 90% menos de 72.
  renders: ["render-prenda"],
  // `capsula-ideal` también etiqueta la llamada de TEXTO que arma la cápsula
  // (lib/engine/capsule-target.ts): una por cápsula, así que el conteo lleva
  // un +1 por cápsula armada. Se acepta a sabiendas: separar la etiqueta
  // partiría la historia del panel de IA por un dibujo de diferencia.
  ideal: ["capsula-ideal"],
  cambios: ["cambio-prenda"],
};

/**
 * Lo que ve la persona al topar. NO es un error y no debe leerse como uno.
 *
 * Las tres reglas del mensaje: no culpar, decir cuándo vuelve, y no explicar la
 * mecánica (a nadie le importa que exista una tabla `ai_calls`). "Mañana" es
 * literal: la ventana es de 24 horas móviles, así que en la práctica se
 * recupera de a poco, y decir "mañana" nunca queda corto.
 */
export const MENSAJE_CUOTA: Record<Recurso, string> = {
  looks: "ya te armé 40 looks hoy. mañana seguimos — el stylist también duerme.",
  avatar: "por hoy ya no puedo rehacer tu avatar — mañana lo afinamos.",
  tryon: "ya te probé 15 looks hoy. mañana van más.",
  fotos: "por hoy ya guardé 120 prendas. mañana seguimos con el resto de tu clóset.",
  // Casi nunca se lee tal cual: el flujo de fotos no lo trata como un alto, deja
  // la prenda con su foto original y lo cuenta al final.
  renders: "por hoy ya pulí 120 prendas. mañana sigo con las demás.",
  ideal: "por hoy ya dibujé 40 prendas de tu cápsula. las demás las puedes pedir mañana.",
  cambios: "por hoy ya te cambié 40 prendas. mañana seguimos — mientras, \"rehacer el look\" sigue a la mano.",
};

/**
 * El freno de mano. Es un BACKSTOP, no el límite principal.
 *
 * Va POR ENCIMA de la suma de los topes de arriba a propósito. Con los precios
 * verificados (un look ~$0.049, una imagen $0.134, una foto ~$0.0012), alguien
 * que agote las cinco cuotas gasta ~$9.16 en el día (40 renders son $5.36). Si el tope de dinero
 * fuera menor que eso saltaría ANTES que los topes por recurso, y entonces la
 * persona recibiría el mensaje genérico ("necesita un respiro") en vez del que
 * explica qué se acabó — que es peor información por el mismo precio.
 *
 * Subió de $5 a $10 el 2026-10-05, junto con el tope de renders: agotar las
 * cinco cuotas son ~$9.83 (con el avatar en 10 desde el 2026-10-08, y a
 * precios de Pro, el peor caso), y con el tope debajo de eso (se pensó en $8) saltaría
 * a media alta del clóset con el mensaje genérico. cuotas.test.ts lo vigila.
 *
 * Así que el tope sólo salta si algo se salió del guion: un camino de IA que no
 * cuenta cuota, un bucle, un modelo que se encareció. Cuando salte, hay que ir
 * a ver, no subirlo.
 *
 * SALTÓ EL 2026-10-12 Y SE FUE A VER: una persona real gastó $10.13 en su
 * primera noche sin nada fuera del guion —99 prendas con foto, avatar, cápsula,
 * un viaje, la semana, 15 try-ons—. Lo que pesó no fueron las cinco cuotas
 * (~$7 en el peor caso a precios de hoy) sino lo que NO tiene cuota: las
 * imágenes de la cápsula ideal ($3.66, 53 dibujos de lo que le falta) y el
 * viaje. Con el tope de renders en 120, un día así llega a ~$13, y cortarlo a
 * $10 deja el clóset a medias justo a quien más usa la app. Sube a $15: sigue
 * por encima de las cuotas sumadas y del día real más caro que se ha visto.
 */
export const TOPE_USD_DIA = Number(process.env.TOPE_USD_DIA ?? 15);

/**
 * El freno global, de toda la app. Hoy el gasto real ronda $1.2 al día entre
 * todo el mundo (medido incluyendo por fin las imágenes). Con anuncios
 * corriendo un día bueno ya llegó a $22 (2026-10-04), así que subió de $25 a
 * $40. Desde ese día además BLOQUEA: al llegar al tope se pausan las imágenes
 * de todos (lib/freno-imagenes.ts); los looks y la lectura de fotos siguen.
 * Antes sólo mandaba un correo.
 */
export const TOPE_USD_DIA_GLOBAL = Number(process.env.TOPE_USD_DIA_GLOBAL ?? 40);

/**
 * El mensaje del freno de dinero — nunca insinúa que la persona hizo algo mal.
 *
 * Decía "necesita un respiro. vuelve en un rato", y las dos mitades mentían:
 * no es un respiro, es el gasto del día; y "un rato" era 24 horas. Ahora dice
 * qué pasó (hoy ya trabajó mucho para ti) y cuándo vuelve (mañana), sin
 * mecánica ni números.
 */
export const MENSAJE_TOPE_USD =
  "hoy el stylist ya trabajó muchísimo para ti: looks, fotos e imágenes. mañana seguimos con lo que falte.";
/** El del freno global y el del interruptor manual: tampoco es culpa suya. */
export const MENSAJE_PAUSA = "el stylist está de descanso un momento. vuelve en un rato.";

/**
 * EL INTERRUPTOR MANUAL. Con `MOTOR_PAUSADO=1` en Vercel, toda la IA responde
 * "de descanso" sin llamar a nadie.
 *
 * Existe porque hoy no hay ninguna forma de parar el gasto sin desplegar: si un
 * martes a las 3am algo se desboca, la única salida era revertir. Es una
 * variable de entorno y no una fila en la base para que funcione incluso si lo
 * que está mal es la base.
 */
export function motorPausado(): boolean {
  return process.env.MOTOR_PAUSADO === "1";
}

export type Veredicto =
  | { permitido: true }
  | { permitido: false; motivo: "pausa" | "cuota" | "gasto" | "correo"; mensaje: string };

/** Lo que oye una sesión sin correo que llega a una ruta de IA. */
export const MENSAJE_SIN_CORREO = "antes de armarte algo necesito tu correo — así te lo guardo.";

/**
 * SIN CORREO VERIFICADO NO HAY IA (2026-10-02).
 *
 * Desde que Supabase admite sesiones anónimas (el correo se pide al final del
 * onboarding, no al principio), una cuenta anónima entra con el rol
 * `authenticated`, igual que cualquiera. Y todos los frenos de este archivo son
 * POR CUENTA: quien cree cuentas anónimas en serie estrena cuota en cada una.
 * El correo verificado era, sin que nadie lo hubiera escrito, el costo de
 * entrada que hacía que "por cuenta" significara "por persona".
 *
 * Falla ABIERTO como el resto: si no se puede leer la sesión, no se castiga a
 * quien sí tiene correo. (Los tests y los crons no traen `auth`.)
 */
async function sesionSinCorreo(supabase: SupabaseClient): Promise<boolean> {
  try {
    const { data } = await supabase.auth.getUser();
    return data?.user?.is_anonymous === true;
  } catch {
    return false;
  }
}

/**
 * ¿ESTA CUENTA ESTÁ EXENTA DE LOS TOPES POR PERSONA? (2026-10-18, migración 0180)
 *
 * Para las cuentas que acompañamos a mano: topar a media sesión estorba más de
 * lo que protege. Sólo se agregan desde la base (la tabla no tiene política de
 * escritura). Quita la cuota por recurso y el tope de dinero POR PERSONA; NO
 * quita el interruptor ni el freno global de toda la app.
 *
 * Falla CERRADO, al revés que la cuota: si la consulta truena, la cuenta se
 * trata como normal. Una exención que se prende por error sería gasto sin tope.
 */
export async function exentaDeTopes(supabase: SupabaseClient, userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.from("sin_topes").select("user_id").eq("user_id", userId).maybeSingle();
    return !error && !!data;
  } catch {
    return false;
  }
}

/** La ventana: 24 horas móviles hacia atrás. */
export function desdeHace24h(ahora: Date = new Date()): string {
  return new Date(ahora.getTime() - 24 * 60 * 60 * 1000).toISOString();
}

/**
 * ¿Puede gastar? Una sola consulta, y falla ABIERTO.
 *
 * Fallar abierto es una decisión, no un descuido: si la consulta de cuota
 * truena, la alternativa es dejar sin su look a alguien que no hizo nada malo
 * para ahorrar cinco centavos. El tope existe contra el abuso sostenido, y el
 * abuso sostenido no sobrevive a que la tabla vuelva.
 */
export async function revisarCuota(
  supabase: SupabaseClient,
  userId: string,
  recurso: Recurso,
  ahora: Date = new Date()
): Promise<Veredicto> {
  if (motorPausado()) {
    return frenar(supabase, userId, "pausa", { permitido: false, motivo: "pausa", mensaje: MENSAJE_PAUSA });
  }
  if (await sesionSinCorreo(supabase)) {
    return { permitido: false, motivo: "correo", mensaje: MENSAJE_SIN_CORREO };
  }
  if (await exentaDeTopes(supabase, userId)) return { permitido: true };
  const desde = desdeHace24h(ahora);
  try {
    const { data, error } = await supabase
      .from("ai_calls")
      .select("tarea, costo_usd")
      .eq("user_id", userId)
      .gte("created_at", desde);
    if (error || !data) return { permitido: true };

    const usadas = data.filter((r) =>
      TAREAS[recurso].includes(r.tarea as string)
    ).length;
    if (usadas >= CUOTAS[recurso]) {
      return frenar(supabase, userId, recurso, { permitido: false, motivo: "cuota", mensaje: MENSAJE_CUOTA[recurso] });
    }

    const gastado = data.reduce(
      (t, r) => t + Number((r.costo_usd as number | null) ?? 0),
      0
    );
    if (gastado >= TOPE_USD_DIA) {
      return frenar(supabase, userId, "gasto", { permitido: false, motivo: "gasto", mensaje: MENSAJE_TOPE_USD });
    }
    return { permitido: true };
  } catch {
    return { permitido: true };
  }
}

/**
 * Sólo el freno de mano y el tope de dinero, sin cuota por recurso.
 *
 * Para las rutas de IA que no encajan en ninguno de los cuatro recursos: el fit
 * check, la lectura de silueta, el estilo de referencia, el viaje y la foto de
 * destino. Ninguna es repetible en volumen ni cuesta lo que un try-on, así que
 * darles cuota propia sería inventar un número sin nada medido detrás; lo que
 * sí necesitan es quedar cubiertas por el interruptor y por el backstop.
 *
 * EL FIT CHECK SE QUEDA FUERA DE LA CUOTA DE FOTOS a propósito: es la señal de
 * oro del experimento (alguien se puso un look de verdad y lo fotografió) y
 * cuesta menos de un centavo. Cortarlo por un tope pensado para el alta masiva
 * del clóset sería apagar justo lo que se quiere medir.
 */
export async function revisarGasto(
  supabase: SupabaseClient,
  userId: string,
  ahora: Date = new Date()
): Promise<Veredicto> {
  if (motorPausado()) {
    return frenar(supabase, userId, "pausa", { permitido: false, motivo: "pausa", mensaje: MENSAJE_PAUSA });
  }
  if (await sesionSinCorreo(supabase)) {
    return { permitido: false, motivo: "correo", mensaje: MENSAJE_SIN_CORREO };
  }
  if (await exentaDeTopes(supabase, userId)) return { permitido: true };
  try {
    const { data, error } = await supabase
      .from("ai_calls")
      .select("costo_usd")
      .eq("user_id", userId)
      .gte("created_at", desdeHace24h(ahora));
    if (error || !data) return { permitido: true };
    const gastado = data.reduce(
      (t, r) => t + Number((r.costo_usd as number | null) ?? 0),
      0
    );
    if (gastado >= TOPE_USD_DIA) {
      return frenar(supabase, userId, "gasto", { permitido: false, motivo: "gasto", mensaje: MENSAJE_TOPE_USD });
    }
    return { permitido: true };
  } catch {
    return { permitido: true };
  }
}

/**
 * Cuántas quedan hoy. Sólo la usa el flujo de FOTOS, y por una razón concreta:
 * es el único donde la persona manda un lote. Cortar a media importación y
 * tirar en silencio lo que no cupo es la peor versión posible, así que ahí se
 * pregunta ANTES y se le dice cuántas caben.
 */
export async function restanteDe(
  supabase: SupabaseClient,
  userId: string,
  recurso: Recurso,
  ahora: Date = new Date()
): Promise<number> {
  // Exenta: cabe un lote entero. Se dice el máximo del flujo de fotos y no
  // Infinity porque el número llega a la pantalla ("caben N").
  if (await exentaDeTopes(supabase, userId)) return CUOTAS[recurso];
  try {
    const { data } = await supabase
      .from("ai_calls")
      .select("tarea")
      .eq("user_id", userId)
      .in("tarea", TAREAS[recurso])
      .gte("created_at", desdeHace24h(ahora));
    return Math.max(0, CUOTAS[recurso] - (data?.length ?? 0));
  } catch {
    // Misma regla que arriba: ante la duda, deja pasar.
    return CUOTAS[recurso];
  }
}

/**
 * El gasto de TODA la app en la ventana. Se consulta con el cliente de servicio
 * (no hay RLS que deje a una persona ver el gasto de las demás), así que sólo
 * lo llaman rutas de servidor.
 */
export async function gastoGlobal(
  supabase: SupabaseClient,
  ahora: Date = new Date()
): Promise<number> {
  try {
    // De mil en mil (lib/todas-las-filas.ts): PostgREST corta en 1000 filas sin
    // avisar, y este freno existe justo para el día del pico. El día más
    // cargado hasta el 2026-10-09 fueron 548 llamadas; una cuenta que sube 120
    // fotos son ~250. Topado en mil, el gasto se quedaría corto y el freno no
    // saltaría cuando más se necesita.
    const data = await todasLasFilas((d, h) =>
      supabase
        .from("ai_calls")
        .select("costo_usd")
        .gte("created_at", desdeHace24h(ahora))
        .order("id")
        .range(d, h)
    );
    return data.reduce(
      (t, r) => t + Number((r.costo_usd as number | null) ?? 0),
      0
    );
  } catch {
    return 0;
  }
}

/**
 * LO QUE CORRE ANTES DEL CORREO: el arquetipo (al terminar los swipes) y las
 * preguntas de estilo. Los frenos de arriba bloquean a toda sesión sin correo
 * (ver sesionSinCorreo), y aplicarlos aquí rompería el onboarding. Pero sin
 * ningún freno, quien abra sesiones anónimas en serie podría llamarlas sin
 * límite. Cada una cuesta menos de un centavo y un onboarding normal las corre
 * una o dos veces; el tope es por número de veces, por cuenta, en 24 horas.
 *
 * Al toparlo NO hay mensaje: el arquetipo cae a su nombre neutro ("Tu estilo")
 * y las preguntas a las fijas, que es lo mismo que pasa si la IA falla. Falla
 * ABIERTO, como el resto de este archivo. Aprobado por Roberto el 2026-10-05.
 */
export const TOPE_ANTES_DEL_CORREO = 5;

export async function cabeAntesDelCorreo(
  supabase: SupabaseClient,
  userId: string,
  tarea: "arquetipo" | "preguntas-estilo",
  ahora: Date = new Date()
): Promise<boolean> {
  if (motorPausado()) return false;
  try {
    const { data, error } = await supabase
      .from("ai_calls")
      .select("tarea")
      .eq("user_id", userId)
      .eq("tarea", tarea)
      .gte("created_at", desdeHace24h(ahora));
    if (error || !data) return true;
    return data.length < TOPE_ANTES_DEL_CORREO;
  } catch {
    return true;
  }
}

/**
 * Un freno deja rastro en /admin/errores (2026-10-14): si alguien topa una
 * cuota todos los días, el tope está bajo, y antes sólo se sabía si ella lo
 * reportaba. El de "falta tu correo" no se anota: es un paso del registro, no
 * un freno.
 */
async function frenar(
  supabase: SupabaseClient,
  userId: string,
  cual: string,
  v: Veredicto
): Promise<Veredicto> {
  await registrarError(supabase, {
    userId,
    origen: "servidor",
    clave: `freno:${cual}`,
    mensaje: v.permitido ? null : v.mensaje,
  });
  return v;
}
