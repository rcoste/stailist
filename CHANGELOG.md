# Changelog

Cambios notables de stailist. Formato basado en [Keep a Changelog](https://keepachangelog.com/es/); versiones `MAJOR.MINOR.PATCH.MICRO`.

## [0.2.424.0] - 2026-12-19 — Nano Banana 3 dibuja tus prendas y te viste

Google sacó Nano Banana 3 el 2026-12-08 al mismo precio que 2.1 ($0.0336 por
imagen de 1K). Se probó a ciegas antes de cambiar, con la regla escrita antes de
generar (`scripts/medir-nano-banana-3.ts`: los prompts reales de la app, el
modelo cambiado en la llamada a Google, sin escribir nada en la base).

- **Dibujo de prenda desde su foto:** NB3 ganó 3, 2.1 ninguno y 9 se vieron
  igual. Ganó donde había textura fina: cuadros pequeños, franela estampada,
  punto. Más rápido: 8.6 s contra 10.5 s de mediana.
- **Try-on:** NB3 ganó 6, 2.1 ninguno, 1 empate. Hubo una segunda vuelta porque
  en la primera el modelo nuevo quedó siempre del mismo lado de la pantalla y
  podía ser costumbre de tocar ese lado; con los lados repartidos, ganó otra vez.
  Se calificó sólo con looks del propio evaluador, porque el parecido sólo lo
  juzga quien conoce a la persona.
- **Lo que NO cambia:** el dibujo de prendas desde texto (cápsula ideal,
  prendas descritas sin foto, arquetipos) se separó en su propia constante,
  `GEMINI_MODEL_DIBUJO_TEXTO`, y se queda en 2.1: es otra tarea y no se midió.
  El avatar sigue en Pro.
- `lib/proveedores/precios.ts` trae la tarifa de NB3 (el test la exige para todo
  modelo en uso).

## [0.2.423.0] - 2026-12-19 — "otro look" que de verdad sea otro

En las rachas de "otro look" (varias generaciones con menos de 20 min entre
sí), el 43% de las prendas de cada look nuevo ya se había enseñado minutos
antes, y más de la mitad de esa repetición tenía con qué evitarse: le pasó a 22
personas en 120 días. El caso que lo destapó: unos tenis en 10 de los 17 looks
de una racha de siete "otro look" en catorce minutos. Lo que había no miraba la
racha: `recentCombos` prohíbe repetir un look ENTERO, y la rotación mira 14 días
y sólo desempata.

- `lib/engine/racha.ts`: al pedir el look de hoy, descansan las prendas del look
  que estaba EN PANTALLA y las que ya salieron en 2+ looks de la racha (3 h).
  Va en código, no en el prompt: sólo actúa cuando hay racha.
- Una prenda sólo descansa si quedan 2+ **intercambiables sin enseñar**: misma
  categoría y formalidad igual o a un escalón (unos tenis ceden a unos
  mocasines, nunca a unos oxford). Con una sola alternativa se queda: forzar la
  única opción se nota al ponérselo. Nunca accesorios, nunca anclas, y nunca si
  rompe el código de vestimenta pedido (`alcanceDeFormalidad`).
- Sólo el look de HOY (`evitarRepetirRacha: !plannedFor`): el día planeado, la
  semana, el viaje y el comparador no cambian.
- **Medido en seco, cinco rondas** (`scripts/medir-otro-look.ts`: A/B con el
  pipeline de producción sobre momentos reales, 30 nuevos por ronda, vara
  escrita antes de cada una, sin escribir en ninguna cuenta). Sin votos de
  Roberto, por decisión suya; los compensan el conteo, la rúbrica pareada y el
  juez de producción. Las rondas 1-3 fallaron porque la vara contaba repetición
  inevitable y la protección era gruesa. La ronda 4 sacó todo lo enseñado: la
  evitable bajó de 60 a 0, pero la calidad cayó (−0.16, A ganó 20-9), porque
  las prendas que más se repiten son las mejores del clóset. **Ronda 5 (esta
  versión): repetición evitable 58 → 26, rúbrica −0.06 ± 0.10, 14-13, rechazos
  del juez 6 → 1.** Límite: el intervalo de calidad es ancho (hasta ~−0.25 en el
  peor caso), así que se vigila con uso real.

## [0.2.422.0] - 2026-12-19 — quitar varias prendas del clóset de un jalón

Una usuaria nueva subió dos fotos, la app la mandó a completar con la lista de
básicos, marcó 55 prendas de catálogo y, cuando ya tenía su ropa real
fotografiada, las quitó UNA POR UNA: cuatro toques cada una (ficha → quitar →
confirmar), 55 veces, en dos minutos. 23 de las 32 personas con 10 o más fotos
propias todavía cargan prendas de catálogo (27 en promedio).

- Una palomita junto a los filtros prende el modo "elegir varias": tocar una
  prenda la marca en vez de abrir su ficha, y arriba queda la barra con
  cancelar, cuántas van y "quitar".
- **"Las de catálogo"** las MARCA, no las quita: la persona revisa y desmarca la
  camiseta blanca que sí tiene antes de quitar. Puede haber básicos de catálogo
  que representan ropa real que nadie ha fotografiado.
- Sólo cuenta lo que se ve: con un filtro de categoría puesto, el atajo y el
  lote se quedan en esa categoría (lo cazó el QA: con "Calzado" a la vista el
  atajo marcaba el catálogo del clóset entero).
- Confirma con el número, y después el aviso trae **"deshacer"** durante 8 s.
  Equivocarse con fotos propias no se arregla "volviéndolas a agregar": habría
  que volver a tomarlas. Como el borrado es suave, deshacer es devolverles
  `deleted_at = null`, y sólo para lo quitado en los últimos 10 minutos (es el
  botón del aviso, no una papelera).
- `removeItems` / `restoreItems` en `app/closet/actions.ts`: cada prenda deja su
  `item_deleted` como siempre, ahora con `lote: true`. El deshacer no escribe
  evento (no hay tipo para eso): un `item_deleted` cuya prenda sigue viva es un
  borrado deshecho.
- `Toast` acepta una acción con `onClick` además de un enlace.
- Sin IA, sin migración.

## [0.2.421.0] - 2026-12-05 — cambiar una prenda del look

Cada prenda del look del día (y de los planeados) trae un botón ↻ en su esquina.
Hasta hoy la única salida era "otro look", que tira las cuatro prendas para
cambiar una. Dos de las personas que más usan la app lo pidieron con palabras
distintas: "los tenis no me gustan" y "que se pueda elegir otra prenda cuando no
está disponible, pedirle que cambie cierta prenda o que reestructure el look".

- Primero el porqué, porque cambia la respuesta. **"No la tengo a la mano"**
  (sucia, prestada, en la tintorería): busca la más parecida para que siga
  siendo el mismo look, conserva su nombre, y la prenda no vuelve a entrar en
  ningún look de ese día (`items.no_disponible_el`, un día exacto, vuelve sola
  al siguiente). **"No me late con este look"**: busca otro aire, no la misma
  prenda en otro tono.
- La hoja se llena al instante con lo que cabe en ese lugar: misma zona del
  cuerpo, disponible, y sin romper ninguna regla de la casa (las mismas que
  revisan los looks del motor; `lib/cambio-prenda/candidatas.ts`). Unos
  segundos después llegan arriba hasta tres sugerencias de la stylist, cada una
  con su porqué. Elegir una sugerencia no paga otra llamada; elegir a mano hace
  que la stylist reescriba el porqué del look (y lo diga con tacto si algo no
  cuadra). La que estaba antes sale primero con la marca "la de antes".
- "Rehacer el look completo sin ella" usa el camino de "otro look" con la
  prenda excluida. "¿La que quieres no está? Súbela a tu clóset" lleva al clóset.
- Una pieza de traje no se cambia sola: el traje va completo.
- El look cambiado es una fila NUEVA que apunta a la original (`derivado_de` /
  `reemplazado_por`, migración 0191, aplicada). Así el 👎 que se le dio al look
  original no se le atribuye a la prenda que se acaba de elegir. Las pantallas
  que listan looks (diario, último look, semana, el trío) esconden la original.
- Evento `look_swap` con el motivo. El motor TODAVÍA NO lo lee: "no me late" es
  señal de gusto y "no la tengo" no; enseñárselo al motor es un cambio aparte
  que se mide antes.
- Freno: 40 sugerencias al día (`CUOTAS.cambios`); si se acaba, el cambio se
  sigue pudiendo hacer a mano con un texto sin IA.
- Medido en seco sobre tres looks reales (`scripts/medir-cambio-prenda.ts`): las
  reglas tumban lo que deben (zapatos de gamuza con llovizna, suéter sin base) y
  la primera versión del texto inventaba prendas para "agregar" y decía que un
  cambio de gris a café "casi no se nota". Se corrigió antes de publicar
  (`cambio-v2`), y dos sugerencias de la misma categoría y color ya no cuentan
  como dos opciones.
- Una revisión adversarial antes de publicar encontró seis fallas, que se
  corrigieron: "no la tengo a la mano" se guardaba con sólo abrir la hoja (ahora
  al aplicar o rehacer); recargar `/hoy?look=` resucitaba el look viejo (ahora
  sigue la cadena); "rehacer" podía devolver la prenda si estaba fijada, o
  rehacer otro look pedido antes en la sesión; dos pestañas podían derivar dos
  looks del mismo (el reemplazo ahora es condicional); y el ❤️ se perdía.
- Límites conocidos, no arreglados: la marca de "no la tengo" guarda UN día, así
  que marcarla en un look planeado pisa la de hoy; y rehacer un look de noche
  abierto desde el diario (sin el pedido de la sesión) lo rehace como de día,
  porque el look no guarda si era de día o de noche.

## [0.2.420.0] - 2026-11-21 — avisos en el teléfono: "¿qué te pones hoy?"

Quien tiene la app en su pantalla de inicio puede recibir un aviso cada mañana
(7:00 de CDMX) para armar su look del día. Se pregunta una vez, después del
primer 👍 o del primer look ("¿Te aviso en las mañanas?"), y se prende o apaga en
Perfil → Cuenta. Entre visita y visita no le llegaba nada a nadie: los correos
los aceptaron 2 de 103 personas, y las siete que siguen usando la app pasado el
día 15 tienen todas la app instalada.

- A quién le toca cada mañana: no dos veces el mismo día, no si ya armó su look
  de hoy, no si está usando la app, y se deja de insistir tras siete avisos sin
  que vuelva (`lib/avisos-push.ts`, probado regla por regla).
- El texto no promete un look ya hecho: sin uno planeado dice "Dime a dónde vas
  y te lo armo con tu ropa"; con uno planeado para hoy lo anuncia con su título.
- Tabla `push_subscriptions` y `profiles.avisos_push` (migración 0189, aplicada).
  Cinco eventos nuevos para leer aceptación y apertura.
- Antes de prenderlos, una revisión independiente encontró y se corrigió: el
  aviso enviado contaba como "volvió" en los paneles (el experimento se habría
  dado la razón solo); el servidor podía ser puesto a llamar a cualquier
  dirección; los fallos de envío no se veían y unas llaves mal puestas habrían
  dado por rotas todas las suscripciones en tres días; el interruptor decía
  "activado" sin que el servidor tuviera nada; apagar o cerrar sesión no
  borraba todas las direcciones. Detalle en `docs/designs/avisos-push-y-clarity.md`.
- `/privacidad` describe los avisos (sólo aparece porque están prendidos).

## [0.2.419.1] - 2026-11-21 — el límite de looks al día sube de 20 a 40

Una de las dos personas que más usan la app topó el "ya te armé 20 looks hoy"
dos veces la misma noche. No había hecho 20 en un día: hizo 13 una noche y 8 la
siguiente, y como el límite cuenta las últimas 24 horas, las dos noches se
sumaron. El 20 se fijó en septiembre, cuando el día más pesado medido eran 3
generaciones; quien se queda hoy pide entre 13 y 19 looks en una sentada.

- `CUOTAS.looks` pasa a 40 y el mensaje dice 40. Una generación (motor + juez)
  cuesta ~$0.08 medidos, así que el tope nuevo son ~$3 por persona al día.
- El freno de dinero por persona ($15) y el global siguen igual, por encima.
- `docs/USER-JOURNEY.md` decía 5 avatares y freno de $5: corregido a lo vigente.

## [0.2.419.0] - 2026-11-13 — invitación a opinar para quienes más usan la app

Una tarjeta negra arriba de Inicio, sólo para las personas que Roberto invita
(las que más usan la app), con forma de invitación y no de encuesta: "el círculo
de stailist — te elegí para el círculo… quiero decidir con ustedes qué mejora en
la app. Lo leo yo, y te escribo de vuelta. — Roberto".

- "quiero opinar" abre el buzón de siempre en modo opinión (tres preguntas guía,
  "una idea" ya elegida); la respuesta llega por correo como cualquier reporte,
  marcada "invitación a opinar".
- "ahora no" la esconde para siempre: a quien más usa la app no se le insiste.
- Tabla `invitaciones_opinion` (migración 0190, ya aplicada): quién está
  invitado y cuándo la vio, contestó o la descartó. Sin política de insert:
  nadie se invita solo. Cascadea al borrar la cuenta.
- La hoja del buzón pasó a `BuzonEnHoja` (`components/boton-reportar.tsx`),
  compartida por el botón del header y la invitación.
## [0.2.418.5] - 2026-11-13 — las etiquetas de tu estilo ya no parecen botones

En Perfil → estilo, las etiquetas de tu estilo ("Pulido · Clásico…") y las que
salen de tus fotos de referencia iban en cajitas con borde, iguales a los chips
que sí se tocan. Las grabaciones de Clarity mostraron a un usuario tocándolas
una y otra vez para elegir sus estilos, sin respuesta. Ahora son texto corrido;
para cambiarlas está "¿cambió? rehazlo" o cambiar las fotos.

## [0.2.418.4] - 2026-11-13 — "cómo te queda" se ve en la ficha de cada prenda

Un usuario con 128 prendas de foto no encontró dónde decir el corte de sus
pantalones ("no me aparece lo de los cortes"). Las preguntas de "afinemos" sólo
salen para prendas de la lista de básicos, donde el corte es una suposición;
en las de foto, el corte se editaba dentro de "+ más". Ahora es un chip propio
en la ficha, junto a tipo, color y formalidad: dice el corte ("recto") o
"¿cómo te queda?" si falta, con borde de aviso si es suposición, y abre las
mismas siluetas. Sigue sin viajar a la base si no tocas una silueta.

## [0.2.418.3] - 2026-11-12 — "verme con este look" respeta el corte de tus pantalones

"Tengo unos rectos pero holgados y me los da todos skinny" (un usuario real).
El corte de la prenda estaba bien guardado, pero al vestir el avatar sólo
viajaban la foto y el nombre, y el modelo de imagen ajusta el pantalón al
cuerpo por default (el avatar de referencia, además, lleva jeans ajustados).
Ahora la instrucción nombra el corte de cada prenda recta u holgada y prohíbe
afilarla (`cortesParaPrompt`, `lib/tryon.ts`; el corte se hereda del arquetipo
si la prenda no lo trae).

Medido antes de publicar, mismo avatar y prendas, instrucción vieja contra
nueva: 4 de 4 pantalones rectos salían afilados al tobillo con la vieja y
rectos con la nueva; un wide-leg salía ancho con las dos (la nueva un poco más).
La cara, la expresión y el resto del look no cambiaron.

## [0.2.418.2] - 2026-11-12 — en el viaje, puedes volver a la prenda que tenías antes

"Cuando quiero elegir otra prenda y otros zapatos para el viaje y no me gusta,
ya no me deja elegir la misma prenda anterior" (un usuario real, armando un
viaje). Eran tres cosas:

- **La prenda que cambiabas quedaba "ocupada" para siempre.** Cada buscador de
  sustitutos armaba su propia lista de lo que ya va en la maleta, con la prenda
  que la app propuso aunque un sustituto ya la hubiera reemplazado. No volvía a
  salir ni en las sugerencias ni en "elige tú otra de tu clóset". Ahora todos
  leen la misma fuente que la maleta (`prendasOcupadas`, `lib/trip-maleta.ts`).
- **"La que tenías antes aquí", primero y sin IA.** Al cambiar una prenda, las
  que ya ocuparon ese lugar del viaje aparecen arriba en las dos listas (hasta
  3, sólo si siguen en tu clóset y no ocupan otro lugar). Volver atrás no se
  paga y sale aunque el freno de gasto apague las sugerencias.
- **Probar no es rechazar.** La memoria que hace que un viaje nuevo esquive lo
  que cambiaste contaba cada prenda que alguna vez salió de un lugar; una noche
  de probar zapatos volvía "rechazados" justo los favoritos. Ahora sólo cuenta
  lo que la app te propuso y quitaste, y deja de contar si después lo volviste
  a elegir (`rechazadasNetas`, `lib/trip-cambios.ts`).
- El evento `trip_item_swap` ahora guarda el lugar (`index`).

## [0.2.418.1] - 2026-11-06 — en computadora, el look de Inicio vuelve a enseñar sus prendas

En pantallas anchas, el look recién generado salía sin fotos: sólo unas rayitas
donde iban las prendas. El contenedor del look en Inicio tenía en escritorio un
alto mínimo y no un alto fijo, y la retícula de prendas reparte "el alto que
sobra" — con alto mínimo ese reparto da cero (medido: 2 px por prenda; con alto
fijo, 275 px). Ahora lleva alto fijo también en escritorio. En el celular no
cambia nada, y el primer look del onboarding ya tenía alto fijo.

## [0.2.418.0] - 2026-11-05 — Clarity prendido: ver qué hace la gente después del primer look

El 62% no hace nada después de su primer look y no sabemos qué intenta antes de
irse. Microsoft Clarity graba la sesión como una película de la pantalla para
verlo, sin una sola foto:

- **Las fotos se tapan desde el código**, no desde el panel: `conFotosTapadas`
  (`lib/clarity.ts`) agrega img/video/source a la máscara cuando Clarity
  arranca. El texto sí se ve; lo que se teclea, correos y números no.
- **Las pantallas del cuerpo van tapadas enteras** (silueta, avatar, espejo).
- **No carga** en la landing, el login, los pasos de género y edad, lo legal,
  el admin, los looks compartidos ni con menores, GPC o el interruptor de
  /privacidad apagado.
- Dos fugas de enlaces privados cerradas antes de prender: el mosaico del
  historial pintaba fotos como fondo CSS y `priority` de next/image dejaba el
  enlace en un preload; Clarity no limpia ninguno de los dos.
- /privacidad explica qué ve y qué no, y sólo aparece con Clarity prendido.
- El switch es `NEXT_PUBLIC_CLARITY_ID`. Los avisos push de la misma rama
  siguen apagados y sin publicar.

## [0.2.417.0] - 2026-10-21 — la maleta flexible: quita y pon lo que quieras, y una revisión de stylist antes de los looks

"Tener más flexibilidad: quitar y poner, o decirte 'esto es lo que empaqué',
dame un assessment, y arma los looks a partir de esto." Se decidió no cambiar
el inicio (la app propone y tú corriges: elegir 22 prendas una por una es la
fricción que mató al alfa) y sí volver libre la corrección:

- **Quitar cualquier prenda**: "no la llevo en este viaje" en la ficha de
  cualquier prenda que ya va (antes sólo en las piezas que faltaban). Pide el
  motivo como siempre.
- **Poner algo de tu clóset**: "agregar algo de mi clóset", bajo "Lo que
  llevas", abre tu clóset agrupado (sin lo que ya va) y la prenda entra como
  una pieza más del viaje, ya cubierta — así la cuentan el resumen, el
  empacado, el juez y los looks sin código aparte (`agregarAlViaje`, el mismo
  truco de las anclas al crear el viaje).
- **Revisión de tu maleta** (pestaña "empacar", antes de los looks): la
  stylist lee lo que de verdad llevas y dice qué va bien, qué te sobra (con el
  nombre exacto de la prenda), qué te falta y cuántos looks salen. Una llamada
  al juez (Sonnet) con el freno de gasto; se guarda con la firma de la maleta y
  avisa "cambiaste tu maleta desde esta revisión" cuando ya no aplica
  (`revisarMiMaleta`, `lib/trip-revision-maleta.ts`).
- Los looks ya se arman sólo con lo que llevas (más a lo mucho una pieza que
  falte por look): eso no cambia.
- Migración `0188_maleta_flexible.sql` (trips.revision y eventos
  `trip_item_added` / `trip_revision`), ya aplicada.

## [0.2.416.0] - 2026-10-21 — la maleta contada y agrupada: cuántas de cada cosa, contra lo que pide el viaje

"Ver un resumen de lo que estás empacando: cuántas camisas, cuántos
pantalones, abrigos… agrupado en vez de todo revuelto; es más fácil
identificar si hay mucho o poco de algo, o si falta." La cuadrícula mezclaba
playeras, botines y abrigos en el orden de la cápsula, y el piso del viaje
(cuántas pide) sólo se veía en el aviso cuando faltaba.

- **"Lo que llevas"** (arriba de las prendas, en "prendas" y en "empacar"):
  un chip por grupo —camisas, playeras y blusas · suéteres y capas ·
  pantalones y faldas · vestidos · abrigos y sacos · zapatos · accesorios— con
  "3 de 5" donde el viaje pide un mínimo (`capsuleFloor`). El grupo que no
  llega va en tinta.
- **Las prendas agrupadas** bajo esos títulos en "ya lo tienes" y en "empaca
  esto" (celular). La lista de escritorio de "empacar" sigue como estaba.
- `lib/trip-grupos.ts`: grupos, agrupado y resumen, puros y con pruebas.

## [0.2.415.3] - 2026-10-21 — el título de un look describe las prendas que de verdad trae

En una maleta real, el look "Camisa blanca y franela carbón" no traía camisa
blanca: traía un suéter marino. El generador lo armó con la camisa y le
escribió el texto; el juez lo "reparó" cambiando la camisa por el suéter, y el
código cambiaba las prendas pero dejaba el título, el porqué y el tip del look
viejo.

- **El juez reescribe el texto del look que repara** (`titulo`, `porque`,
  `tip` en su respuesta, sólo para "reparado"). Si no lo escribe y la reparación
  quitó una prenda, el porqué y el tip viejos se descartan para no nombrarla
  (`conTextoDelArreglo`). Si sólo sumó una capa, el texto se queda.
- Prompt de looks de viaje `viaje-v4`.

Medido en seco con IA, dos corridas sobre esa maleta (16 looks cada una): el
juez reparó 4 y 5; los 9 traen título y porqué que nombran sólo prendas del look.

## [0.2.415.2] - 2026-10-21 — una prenda que cubre dos piezas se ve también después de elegir

El aviso de 0.2.415.1 sólo salía en el duelo abierto, antes de elegir. En una
maleta real la misma "Camisa de franela gris" quedó cubriendo dos piezas (una
ganó su duelo, la otra se aceptó como parecida) y, ya resueltas, nada lo decía.

- **"Te quedas con la tuya"** agrega "también va por «…»" cuando esa prenda
  cubre otra pieza.
- **"Ya lo tienes"**: la miniatura marca "×2" (o las que sean) en la esquina.

## [0.2.415.1] - 2026-10-21 — elegir de tu clóset también en lo que ya llevas, y aviso si una prenda cubre dos piezas

- **"o elige tú otra de tu clóset"** en la ficha de una prenda que ya va en la
  maleta, debajo de "no me convence — cámbiala" (que le pregunta a la IA). Es
  la misma lista sin IA del duelo.
- **El duelo avisa si tu prenda ya cubre otra pieza:** "Tu camisa de franela
  gris ya va en tu maleta por «camisa de franela gris oscuro». Si la eliges
  aquí, cubre las dos piezas y te quedan menos combinaciones." No se prohíbe
  (puede ser lo que quieres); se dice antes de que lo elijas.

## [0.2.415.0] - 2026-10-21 — en el duelo puedes elegir otra prenda de tu clóset

"¿Te sirve la tuya?" enfrentaba la sugerida contra una prenda tuya, y la única
otra salida era "ninguna de las dos me va", que vuelve a preguntarle a la IA.
"Capaz digo: no, me gustaría ésta en particular."

- **"elegir otra de mi clóset"**, junto a "ninguna de las dos me va": abre la
  lista de tus prendas que sirven para esa pieza (la misma de "lo elijo de mi
  clóset" del menú ···, sin IA) y la que elijas se va a tu maleta. En agosto se
  quitó de aquí un "ver otras" porque pagaba una IA que devolvía la misma
  prenda; esta lista no tiene ese defecto.
- **Elegir a mano cierra el duelo** (`candidatasDeOverrides`): antes sólo
  contaba como resuelto si elegías justo la candidata, y una prenda elegida a
  mano te volvía a preguntar al recargar. "Te quedas con la tuya" nombra la que
  elegiste.

## [0.2.414.3] - 2026-10-21 — tu perfil dice qué colores tomas de la otra estación

Una persona "invierno con guiño de otoño" buscó en su perfil la parte de otoño
y no la encontró. El bloque de Colorimetría enseñaba el nombre ("Invierno
profundo") y los colores de invierno; nada decía que "profundo" quiere decir
"también te van colores de otoño". Los motores sí los usan (`seasonPalette` →
`prestados`, en el look de hoy, la maleta, los looks de viaje y la cápsula).

- Debajo de tus colores, cuando hay guiño: "Tu base es invierno, y también te
  van colores de otoño: vino, chocolate." con sus muestras. Son los mismos que
  reciben los motores (el oliva no aparece en invierno + otoño porque invierno
  lo evita: `seasonPalette` lo saca de las dos listas).

## [0.2.414.2] - 2026-10-21 — recalcular respeta lo que rechazaste, y la lluvia la cubre algo que la aguante

- **Lo que rechazaste para una pieza no vuelve** (`fusionarCruce`). "Ninguna
  de las dos me va" guarda la prenda en `candRech:i`, y recalcular no lo leía:
  a una persona le devolvió como "tienes" unos derby que acababa de rechazar
  para esa pieza. Si lo nuevo es una prenda rechazada ahí (o la del "no" de un
  parecido), se queda lo de antes, con su decisión. Y la búsqueda automática
  de "¿te sirve la tuya?" tampoco te la vuelve a ofrecer.
- **Regla 1g del cruce: la función manda.** Una pieza para la lluvia
  (gabardina, impermeable, trench) sólo la cubre algo que la aguante. El cruce
  propuso un abrigo de lana para una gabardina impermeable. La búsqueda de
  sustitutos ya lo exigía (`lib/funcion-prenda.ts`); el cruce no.

Medido en seco, reglas de producción contra las nuevas sobre los 33 cruces
guardados (894 piezas): cambian 2, las 2 a bien (ese abrigo de lana, y unos
tacones de vestir que cubrían un "botín impermeable negro").

## [0.2.414.1] - 2026-10-21 — una playera ya no es "parecido" de un suéter

En una maleta real, el duelo enfrentó "Suéter de cuello redondo gris oscuro"
contra su "Playera cuello redondo gris", con el rótulo "cambia: confirma si es
la misma". Venía del rescate del cruce (regla 3), que ofrece una prenda libre
con dos palabras de clase en común: compartían "cuello" y "redondo".

- **Las palabras del detalle no dicen qué prenda es** (`deClase`): cuello,
  redondo, manga, botón, cierre, capucha… ya no cuentan como clase. "Largo" sí,
  porque en "abrigo largo" lo dice.
- **El rescate empareja la misma capa** entre tops: base con base, capa media
  con capa media, lo de encima con lo de encima.
- **Regla 1f del cruce**: entre tops, una prenda base (playera, camisa) no
  cubre una capa media (suéter) ni al revés. Corre también sobre los cruces
  guardados al recalcular, donde el rescate de antes se conservaba.
- **"¿es la misma?" en vez de "cambia: confirma si es la misma"**
  (`textoDeDiferencia`, en la maleta y en la cápsula; también para los cruces
  guardados con el texto viejo).

Medido en seco, reglas de producción contra las nuevas sobre los 33 cruces
guardados (894 piezas): cambian 3, las 3 a bien (esa playera por el suéter,
una camiseta oliva que cubría un top de bikini, una playera crema que cubría un
suéter oversize).

## [0.2.414.0] - 2026-10-21 — un cárdigan ya no sale sin nada debajo, y con frío cada look trae abrigo

En los looks de una maleta real (mínimas de 8 °C, lluvia, con dos abrigos
empacados): "Cárdigan marino + pantalón deportivo + botines + gorro", sin nada
debajo y sin abrigo, y "Camisa de franela gris + pantalón + botines + gorro"
sin abrigo. La foto se inventaba una playera bajo el cárdigan.

- **Lo de encima lleva base** (`buildTripGrid`, `vaEncima` en
  `lib/engine/piezas-tipo.ts`). La rejilla enumeraba top + bottom + calzado y
  el cárdigan contaba como el top; la IA sólo puede sumar capas o accesorios,
  así que nada le ponía una playera debajo. Ahora cárdigan, sobrecamisa y
  chaleco entran a la rejilla sobre una prenda base; sin ninguna base no se
  arman. Aplica también a los looks de la cápsula del clóset (mismo motor).
- **Con frío, abrigo en código** (`conAbrigoParaElFrio`, después del juez).
  El prompt y el juez ya lo pedían y la IA dejó 1 a 3 looks sin abrigo por
  corrida. Si la mínima es ≤ 12 °C y el look no trae abrigo, se le pone el que
  va con ese look: por formalidad (no un abrigo de vestir sobre unos pants),
  con lluvia el que la aguanta, y a empate el que más usan los demás looks.
  Bajo 5 °C, sólo uno de invierno de verdad. Los looks que quedan iguales se
  quitan. Sólo en viajes: los looks de diario de la cápsula no se tocan.
- Prompt de looks de viaje `viaje-v3` (la rejilla describe la celda con capa).

Medido en seco con IA, dos corridas sobre esa maleta (16 looks cada una):
cárdigan o sobrecamisa sin base, hoy 1 → 0 y 0; looks sin abrigo con frío, hoy
2 → 0 y 0 (la IA dejó 3 y 1; los arregló la regla). La franela con pants salió
con la chaqueta impermeable, no con el abrigo de vestir.

## [0.2.413.2] - 2026-10-21 — el duelo dice qué cambia, y recalcular no te vuelve a preguntar lo que ya elegiste

- **"¿Te sirve la tuya? · cambia: sintético en vez de piel".** El duelo de un
  "parecido" enseñaba la sugerida y la tuya, con fotos casi idénticas, sin
  decir por qué preguntaba: "Sneakers de piel blancos" contra unos "Tenis
  blancos" sintéticos parecían la misma prenda. El match ya guardaba la
  diferencia (`difiere`) y la cápsula del clóset ya la enseñaba; la maleta no.
- **Recalcular respeta lo que elegiste a mano** (`fusionarCruce`). Si la prenda
  nueva de una pieza es justo la que ya habías elegido (`sub:`), no se limpia
  tu decisión ni la palomita de empacado: queda aceptada. Le había reabierto el
  duelo de esos tenis.

## [0.2.413.1] - 2026-10-21 — una camisa de lino ya no cubre una de franela

En una maleta real para mañanas de 8 °C, la pieza "Camisa blanca de franela
ligera" (frío) salió como "parecido" de una "Camisa de lino blanca" (calor),
con el duelo "¿te sirve la tuya?". El prompt del cruce dice que la temporada
sólo afina entre "tienes" y "parecido" y nunca crea un "falta". Con ojo de
stylist, una camisa de verano no es una versión de una de invierno: es otra
prenda para otro clima.

- **Regla 1e del cruce** (`temporadaCompatible`, `lib/engine/capsule-match-reglas.ts`):
  una pieza de frío no la cubre una prenda de calor ni una de lino (salvo que
  la pieza misma sea de lino), y una de calor no la cubre una de frío. Corre
  después de la IA, también al recalcular una maleta y en el rescate (regla 3).
  Sin temporada en alguno de los dos, no bloquea.
- **El mismo filtro en los sustitutos** (`candidatasPosibles`): la búsqueda de
  "¿te sirve la tuya?" y "ya lo tengo" tampoco ofrece lino para una pieza de frío.

Medido en seco, reglas de producción contra las nuevas sobre los 33 cruces
guardados (893 piezas): cambian 2, las dos en esa maleta y las dos a bien (la
franela y una "playera gris jaspeado de manga larga" de invierno que cubría una
playera de verano). En los 56 duelos de sustitutos guardados no había ningún
caso: ese filtro es preventivo.

## [0.2.413.0] - 2026-10-21 — la maleta cuenta las camisas aparte: una por día, con colchón si te cambias seguido

Salió de una maleta real de 8 días: 5 camisas y playeras y 3 suéteres. "Abrigos,
suéteres y pantalones se repiten; playeras y camisas no." El piso de la maleta
contaba todo como "tops" (~0.8 por día, tope 8), así que los suéteres lo
cumplían. Medido sobre las 14 maletas vivas: todas traían de 3 a 6 prendas
base, durara el viaje 2 días o 27; las 10 de 5 días o más quedaban debajo de una
por día.

- **Prendas base aparte** (`esPrendaBase`, `lib/engine/piezas-tipo.ts`):
  camisas, playeras, polos, blusas, tops y vestidos. Los suéteres, cárdigans,
  sudaderas y cuellos de tortuga de punto son capa media y no cuentan.
- **Una por día, con colchón** (`capsuleFloor`, `lib/trip.ts`). Quien "se
  cambia seguido" (al llegar del vuelo, antes de cenar) lleva ×1.25. Lo que no
  cabe se suelta en orden: primero el colchón, luego el tercer y cuarto
  pantalón, y sólo al final baja de una por día. Al decidir si cabe se guardan
  lugares para el abrigo y los suéteres (2 en equipaje chico, 4 en grande): sin
  esa reserva, 27 días con tres bolsas "cabían" con 27 camisas y ningún abrigo.
- **Dos preguntas, sólo cuando cambian algo** (paso de la maleta del
  formulario): "¿cómo eres con la ropa de viaje?" una sola vez por persona
  (`profiles.cambio_ropa`), y "¿vas a poder lavar?" sólo cuando ni a una por
  día le cabe el equipaje (`trips.lavado`). Si lava, la cuenta es de una
  semana. Debajo, una línea en vivo: "para 8 días van 10 camisas o playeras:
  una por día y un cambio extra".
- **El motor lo lee** (`textoDeBase` en el piso del prompt) y **el juez lo
  revisa** (regla `pocas-base` en `lib/engine/trip-revision.ts`): al armar,
  pide la segunda pasada si faltan; en la maleta ya armada avisa "Llevas 5
  prendas base … para 8 días y el viaje pide 10", también en las maletas de
  antes.
- Migración `0187_cambio_de_ropa.sql` (dos columnas vacías, ya aplicada).

Medido en seco con IA, cuatro maletas reales rearmadas sin guardar (antes →
ahora, prendas base): 8 días con carry-on y maleta, se cambia seguido, 5 → 10
(23 prendas de 27); 8 días con sólo carry-on y lava, 5 → 6 (ahora cabe en 11;
antes eran 14); 5 días con carry-on, 4 → 5 (11 de 11); 27 días con tres bolsas
y lava, 5 → 9 (el juez pidió la segunda pasada; 69 s, la ruta tiene 300).

## [0.2.412.0] - 2026-10-21 — la maleta ve lo que ya tienes: tu chamarra marino, tu blazer y la diferencia entre gorro y gorra

Salió de una maleta real para Mineápolis. Tres errores del cruce entre la
maleta y el clóset (`lib/engine/capsule-match-reglas.ts`):

- **El nombre de la pieza estrecha el color.** La cápsula escribe "marino" en
  el nombre y "azul" en la familia (6 de 24 piezas "azul" de los viajes vivos).
  La regla de color comparaba la familia: azul contra marino es "falta", así
  que una "Chamarra acolchada azul marino" no cubría la "Chamarra acolchada
  marino", y el duelo ofrecía la misma chamarra dos veces. Ahora
  `familiaDePieza` usa el nombre cuando estrecha la familia (azul → marino),
  nunca para cambiarla.
- **Un saco de traje no va suelto.** Para una pieza de saco suelto, la IA
  eligió en una de dos corridas el saco de un traje marino, teniendo un blazer
  marino. Si hay un saco suelto del mismo color, ahora va ése (si tiene
  estampado y la pieza no, como "parecido"); si no hay, el de traje queda como
  "parecido: es el saco de un traje" para que la persona decida.
  `ClosetItemLite` ahora carga `conjunto`, sin cambiar la firma del clóset.
- **Un gorro de punto no es una gorra.** La clase fina de accesorio juntaba
  gorro, gorra y sombrero; a 8 °C la gorra salía "tienes" del gorro. Ahora son
  clases distintas, y la regla corre también después de la IA: al recalcular
  una maleta, lo ya cubierto se conserva sin pasar por el guard de la IA.
  (`claseAccesorio` se mudó a las reglas; `capsule-match.ts` la reexporta.)
- **Dos prendas con el mismo nombre y distinto color:** la regla de color
  revisa la que empata en color, no la última que leyó.

Medido en seco, reglas de producción contra reglas nuevas, sobre los 33 cruces
guardados (890 piezas): cambian 4, y en las 4 la regla nueva acierta. En las
cápsulas del clóset no cambia nada salvo un saco. La versión del cruce (m9) no
sube: subirla recalcularía todas las maletas y marcaría como viejos los looks de
24 cápsulas para casi ningún cambio. Lo nuevo aplica al crear una maleta y al
recalcularla.

## [0.2.411.1] - 2026-10-21 — una pieza de calor ya no recibe ropa térmica

- **El filtro de temporada ahora funciona en los dos sentidos**
  (`temporadaCompatible`). Ya existía "pieza de frío no recibe lino ni
  AIRism"; faltaba el espejo. A "Camiseta esmeralda" (temporada calor) la
  vitrina le enseñaba una "HEATTECH Cashmere Blend T-Shirt | Extra Warm |
  Turtleneck". Ahora una pieza de calor no recibe HEATTECH, forro polar,
  borrego ni plumas, en inglés, japonés y coreano. Medido sobre la corrida más
  reciente: afecta a esa sola prenda (que el juez ya rechazaba) en 9 huecos de
  calor; no le quita nada bueno a ningún hueco.

## [0.2.411.0] - 2026-10-21 — la vitrina ordena por parecido con la pieza, no por estrellas

- **Las estrellas no dicen si la prenda cubre el hueco.** Medido sobre tres
  corridas guardadas: entre las prendas que pasan todos los filtros, el juez
  aprueba ~50% en cualquier rango de calificación (< 4.3: 53%; ≥ 4.6: 50%; sin
  reseñas: 56%). Y el orden de antes (adjetivos del término en inglés, luego
  estrellas) en Japón y Corea era puro estrellas.
- **Orden nuevo** (`puntosDeParecido` en `lib/vitrina-uniqlo.ts`): suma los
  rasgos que la pieza pide y la ficha dice, en inglés, japonés y coreano (lino,
  lana, merino, cachemira, punto, popelina, mezclilla, piel, largo, recto,
  cuello de tortuga, de vestir…) y resta lo que la contradice (forrado para
  una pieza ligera; sudadera o borrego para una de vestir o de punto; algodón
  cepillado para popelina; plumas para un abrigo de lana). Las estrellas sólo
  desempatan, y "sin reseñas" cuenta como la mediana (4.7), no como cero: el
  Double Face Long Coat, nuevo y sin reseñas, perdía contra un trench de
  algodón de 4.9 para un abrigo largo de lana.
- **Medido pareado** (misma corrida, mismos candidatos, mismo juez jv4):
  88 → 91 prendas buenas de 152 enseñadas; ningún hueco pierde la única buena
  que enseñaba. La vitrina recibe ahora la formalidad de la pieza.

## [0.2.410.1] - 2026-10-21 — la medición abre en lo que hay que votar

- **`/admin/vitrina-medicion` abre en la muestra más reciente**, no en la
  corrida completa del juez (`corridaPorDefecto`). Roberto, al entrar:
  "venían como 800 mil cosas que votar". La corrida completa (58 huecos,
  ~2,000 candidatos) es para el juez; la muestra (10 huecos, ~36 prendas) es
  la que se vota. Los botones de corrida dicen cuál es cuál ("para votar · 10",
  "completa · 58").
- **El contador cuenta sólo lo que la vitrina enseña** ("por votar: 0 de 36"),
  no todos los candidatos; el ✓ de cada hueco marca que ya votaste lo que
  enseña en los tres países.
## [0.2.410.0] - 2026-10-21 — lo que un filtro exige va en la búsqueda: el suéter de cuello alto deja de quedarse vacío

- **Los atributos que un filtro exige entran a la búsqueda** (`terminoDe`, que
  ahora lee también la descripción de la pieza). Lo cazó Roberto al votar:
  "Suéter de cuello alto negro" buscaba "sweater", entre los 20 primeros de
  EE. UU. no había ningún cuello de tortuga, y el filtro de cuello los tiraba
  todos, cuando "turtleneck sweater" trae un Cashmere Turtleneck Sweater de
  hombre en negro. Ahora cuello alto o en V, manga, piel e impermeable van en
  la búsqueda, vengan del tipo, del nombre o de la descripción ("cuello alto
  suelto"). De la descripción NO entra lo que sólo ordena (punto, lana).
- **Escalones con el atributo antes de soltarlo** (`consultasPara`): primero
  "atributo + prenda" en inglés y, en Japón y Corea, la frase local medida
  (タートルネックセーター, 터틀넥 스웨터, Vネックセーター, 半袖シャツ, 반팔셔츠,
  레더 재킷, ブロックテック, スラックス).
- **Se baja de escalón cuando nada SIRVE, no sólo cuando no hay nada**
  (`consultarVitrina` con `sirve`). "turtleneck knit sweater" devolvía un solo
  suéter gris en EE. UU. y se quedaba ahí; "v-neck knit sweater", uno rosa en
  Japón. Si ningún escalón deja algo que enseñar, se usa el más específico (de
  ahí sale "la más cercana", como antes).
- **El lino, si se pierde al bajar, se exige** (リネン, 麻, 린넨): un short de
  lino no se cubre con shorts de sudadera.
- **Juez jv4: el cuello se juzga con la misma regla que la vitrina.** jv3
  aprobó un "Cashmere Quarter-Zip Sweater" como cuello de tortuga; Roberto:
  "un quarter zip sweater no sustituye al cuello de tortuga". La muestra para
  votar se volvió a juzgar con jv4 (`--rejuzgar`, que no toca los votos).

## [0.2.409.0] - 2026-10-21 — Japón y Corea dejan de quedarse en blanco: la búsqueda baja de escalón sólo cuando no hay nada

- **Escalones de búsqueda** (`consultasPara`, `consultarVitrina` en
  `lib/vitrina-uniqlo.ts`). 56 de 135 consultas devolvían cero, casi todas en
  Japón y Corea, porque sus buscadores no entienden el modificador en inglés
  ("leather ankle boots", "wool blazer"). Ahora el término completo va primero
  (en EE. UU. afina) y SÓLO si devuelve cero se baja: la prenda sin
  modificadores, la palabra base y, en JP/KR, el nombre local donde se midió
  que recupera (ベルト, スウェット, スニーカー, 블레이저, 조거팬츠, 비니, 머플러).
  Si la API falla no se baja de escalón. Quedan en cero sólo las boinas.
- **Lo que se perdió al bajar, filtra** (`respetaModificadores`). Medido sobre
  las 61 prendas que entraron con los escalones solos: "abrigo largo" recibía
  abrigos cortos, "jeans rectos" skinny y barrel, "chamarra de mezclilla" una
  Harrington, "botines" botas altas. Ahora mezclilla, capucha, cierre, cargo,
  botín, bandolera y "de vestir" tienen que decirse en la ficha (en los tres
  idiomas); recto y largo sólo no pueden contradecirse ("EZY Jeans" es recta y
  no lo dice).
- **Tres arreglos que los escalones destaparon**: una sudadera ya no acepta
  pantalones de sudadera (スウェットパンツ, 스웨트팬츠); "rompevientos" no baja a
  "jacket" (es otra prenda); y la regla de manga ya aplica en japonés y
  coreano (半袖, 반팔), que antes estaban exentos.
- La medición guarda con qué palabra se buscó cada candidato (migración 0186)
  y explica el descarte nuevo ("le falta lo que pide").

## [0.2.408.0] - 2026-10-21 — "la más cercana": cuando no hay la pieza exacta, una que cede sólo el tono, y lo dice

- **La más cercana** (`elegirCercana`, `VECINOS`, `NOMBRE_TONO` en
  `lib/vitrina-uniqlo.ts`). Cuando con todos los filtros ningún país tiene la
  pieza exacta, la maleta puede enseñar UNA prenda que cede únicamente el
  tono hacia un vecino escrito a mano por familia (azul rey → azul medio o
  intenso; esmeralda → verde petróleo; rubí → rojo profundo; "azul" a secas →
  celeste sólo en camisas, blusas y playeras), etiquetada: "la más cercana en
  Uniqlo EE. UU.: azul intenso, no azul rey". Nació del polo azul rey de
  Roberto: Uniqlo no tenía un polo 67, pero sí un DRY-EX 64 que hace el
  papel. Reglas: una exacta en cualquier país le gana a cualquier cercana;
  una sola, nunca dos; pasa los MISMOS filtros que la exacta (sección, manga,
  cuello, patrón, función, temporada, material); una pieza que nombra dos
  colores no tiene cercana; vino, marino, negro y grises no ceden.
- **Se mide aparte**: vistas, clics y compras llevan `cercana` en el evento;
  la medición la marca y la cuenta en su propia cifra. Interruptor
  `CERCANAS_ACTIVAS` con la regla escrita: si al 7 de noviembre reciben menos
  de la mitad de clics por vista que las exactas, o Roberto aprueba menos de
  la mitad, se apagan.
- **Bug cazado al revisar casos límite**: el nombre de la pieza podía
  ENSANCHAR la familia de color en vez de afinarla ("Jogger azul marino" con
  `marino` ascendía a `azul`, códigos 64-69). Ahora el nombre sólo estrecha:
  la familia que nombra tiene que caber dentro de la de la cápsula.

## [0.2.407.0] - 2026-10-21 — la vitrina busca dentro de la categoría de Uniqlo y lee la descripción de la pieza

- **Filtra en origen con la categoría de Uniqlo** (`consultarUniqloEnCategoria`,
  `CATEGORIAS`). La búsqueda de texto de Uniqlo es generosa: "t-shirt" en
  Corea traía pantalones de sudadera. La respuesta dice en qué categorías
  caen los resultados y `categoryId` sí filtra (medido: 498 → 33 playeras en
  EE. UU.; género, clase y subcategoría no filtran). Dos pasos: la búsqueda de
  siempre, y si alguna categoría NOMBRA la prenda buscada (inglés, japonés o
  coreano), la misma búsqueda filtrada; si deja vacío, se queda la primera.
  Nunca menos que antes.
- **La descripción visual de la cápsula también manda** (`textoDePieza`).
  "Suéter de punto vino" guarda aparte "cuello alto suelto, manga globo";
  hasta hoy sólo se leía el nombre y el cuello alto se perdía. Ahora cuello,
  manga, patrón, función y material se juzgan con nombre + descripción. NO
  entra a la búsqueda: sumar modificadores a `q` vacía Japón y Corea.
- **Juez de la medición jv3**: UNISEX cuenta para ambos (la vitrina lo admite
  a propósito), no se castiga lo que la pieza no pide, y de la descripción
  visual sólo lo que cambia el carácter de la prenda. Si el acuerdo con
  Roberto sube, el juez queda calibrado.

## [0.2.406.0] - 2026-10-21 — la vitrina distingue el tono: un verde pálido ya no cubre "esmeralda"

- **El color de la vitrina ahora empata por tono, no sólo por nombre**
  (`lib/vitrina-uniqlo.ts`, `TONOS`, `familiaDePieza`, `colorQueEmpata`).
  Roberto, votando: "acepta las t-shirts que sean verdes independientemente
  del tono… no es verde esmeralda". El nombre de color de Uniqlo ("GREEN") es
  la familia; el código numérico es el tono y es el mismo en los tres países.
  Medido mirando hasta tres prendas por código de las corridas guardadas:
  51-53 verdes pálidos, 55 esmeralda/botella (el 54 es mixto y no entra),
  58-59 petróleo y oliva oscuro; 13-15 rojo vivo y coral, 17-19 rubí y vino; 60-63 celestes (aunque
  61-63 se llamen BLUE), 67 azul rey, 69 marino. Sólo esas familias llevan
  tono; las demás siguen por nombre.
- **El tono fino se lee del nombre de la pieza**, igual que el tipo lee ahí sus
  modificadores: la cápsula guarda `verde` y el nombre dice "Camiseta
  esmeralda"; lo que se busca es esmeralda. "Azul claro" ya alcanza los
  celestes que Uniqlo llama BLUE; "rubí" ya no acepta el coral.
- La medición (`/admin/vitrina-medicion`) explica el descarte nuevo como
  "el color sí, el tono no" (motivo `tono`), distinto de "fuera del color".

## [0.2.405.0] - 2026-10-21 — la medición de la vitrina cabe en una pantalla y el juez ve la foto

- **Corrida chica** (`scripts/vitrina-medicion.ts --huecos 4`): Roberto, al abrir
  la corrida completa: "no hay manera de que yo me ponga a revisar 40 o 50
  cosas; puede ser con 4 prendas y ya, e iteramos". La de 58 huecos es para el
  juez; la muestra elige cuatro huecos de tipos distintos alternando segmento
  (`muestraDeHuecos`, con test).
- **La pantalla enseña por defecto sólo lo que la vitrina enseña** (hasta 2
  por país), que es lo que se vota; "los 20" queda a un clic para el techo.
- **El juez ve la foto (jv2)**. Con sólo la palabra "GREEN" aceptaba
  cualquier verde: deslavado, fosforescente o bosque pasaban por "esmeralda".
  Ahora recibe la imagen en el color enseñado y juzga el tono, la manga y el
  largo. Sin foto, juzga el texto y lo dice.

## [0.2.404.0] - 2026-10-21 — la vitrina de Uniqlo se mide antes de creerle

- **Medición en seco de la vitrina** (`scripts/vitrina-medicion.ts`,
  `lib/evales/vitrina-medicion.ts`, migración 0184). Roberto preguntó cómo
  saber si las dos prendas que la maleta enseña bajo cada hueco son la pieza
  correcta, y ya había visto dos que no (pantalones de sudadera para
  "sweater" en Corea; un vestido de lino de verano para un vestido midi rubí
  de noviembre). El script toma los huecos reales de los viajes vivos, pide a
  la API de Uniqlo los 20 candidatos por hueco y mercado con **la misma
  consulta que usa la vitrina**, marca las dos que `elegirPrendas` elige y
  anota por qué descartó las demás (sección, precio, color, foto o
  calificación). La vitrina de producción no cambia. La medición usa la
  firma de v0.2.402.2 (término con modificadores del nombre, filtro de ropa
  interior y de nombre): los motivos `ropa-interior` y `nombre-no-coincide`
  salen de ahí, y la nota de cada corrida guarda con qué versión se eligió.
- **Un juez barato por candidato** (`lib/evales/juez-vitrina.ts`): Haiku 5.5,
  declarado en `lib/models.ts` como `MODELO_JUEZ_VITRINA` y con precio en la
  tabla, contesta "¿esta prenda es la pieza que pide el hueco?" sí/no con una
  línea. Pasa por la puerta común con recibo; el recibo se guarda en la fila
  del candidato, no en `ai_calls` (es laboratorio, no uso real).
- **`/admin/vitrina-medicion`** (Taller → Maleta): la pieza pedida a la
  izquierda, los candidatos del mercado a la derecha con foto, precio, color,
  las dos elegidas marcadas y el veredicto del juez; Roberto vota sí/no por
  candidato. Arriba, los tres números que deciden: cuántas elecciones de la
  vitrina aprobó, el acuerdo juez↔Roberto (si es alto, el juez vigila solo la
  próxima vez) y el **techo** — huecos con al menos un candidato correcto
  entre los 20, que separa "elige mal" de "busca mal". Ni cuentas ni ids en
  pantalla: sólo el índice del viaje y del hueco.
## [0.2.403.0] - 2026-10-21 — "la compré": la prenda de la vitrina entra a tu clóset con su foto

- **"La compré" en cada prenda de la vitrina** (`components/vitrina-franja.tsx`,
  `markTripFaltaOwned` con la compra). Un toque mete ESA prenda a tu clóset con
  su foto de Uniqlo (guardada en tu carpeta privada, sin render ni IA), con
  marca, producto, enlace y precio, y la pieza queda cubierta y empacada en la
  maleta. La compra era lo único que la prueba de la vitrina no podía ver sin
  preguntar por WhatsApp: ahora deja el evento `tienda_compra` (migración 0183).
- **Modo tienda:** bajo cada prenda, "en tienda: No. 488243 · color 14", el
  número de la etiqueta, para enseñárselo al personal en Japón o Corea, donde
  sí hay tienda.
- **Precio en pesos** (≈, redondeado a decenas) junto al de dólares, yenes o
  wones, con el tipo de cambio del día del Banco Central Europeo
  (Frankfurter, sin llave, una consulta al día). Si la consulta falla, no se
  enseñan pesos. Sólo para cuentas de México o sin país guardado.
- **Arreglo de paso (bug que ya existía):** si en un duelo elegías "la
  sugerida" y luego la cubrías ("ya lo tengo" o ahora "la compré"), la pieza
  se quedaba para siempre en "no lo tienes — cómprala" aunque el cruce ya
  dijera "tienes". Ahora se muda a lo que tienes
  (`components/trip-result.tsx`, con test).
- Verificado de punta a punta en local con un viaje de prueba a Los Ángeles:
  foto en Storage, prenda con marca y producto, pieza cubierta, eventos
  `vitrina_vista` / `item_added` / `tienda_compra`; los datos de prueba se
  borraron.

## [0.2.402.3] - 2026-10-21 — la vitrina deja de ofrecer playeras por camisas y suéteres de cuello redondo por cuello alto

- **Lo que se vio:** a "Camisa de manga corta negra" la vitrina le ofrecía
  "Waffle T-Shirt" y una playera de manga larga. Al correr la vitrina sobre
  los 50 huecos reales de los 13 viajes vivos salieron más del mismo tipo:
  boina → cinturón (Corea), botines → botas largas, suéter de cuello alto →
  cuello redondo, chamarra impermeable → chamarra de borrega, vestido para un
  cumpleaños en noviembre → vestido de lino, polo → suéter tejido, bolsa de
  piel → bolsa de algodón recubierto.
- **Reglas nuevas en `lib/vitrina-uniqlo.ts`, todas sin IA:** "T-Shirt" y
  "Sweatshirt" ya no cuentan como camisa; la manga pedida se respeta y se busca
  con ella (una camisa sin etiqueta en Uniqlo es de manga larga); liso pedido
  descarta estampados y patrón pedido exige patrón; cuello alto, en V o
  redondo se exige si la pieza lo dice; "impermeable" exige lluvia o
  repelente al agua en la ficha; en un viaje de frío (ninguna parada pasa de
  20 °C) o con pieza de frío no entra lino ni AIRism; piel pedida exige piel;
  un polo no es un suéter; un botín no es bota larga. Japón y Corea ahora
  también se juzgan por nombre con un diccionario de katakana y hangul (sin
  entrada, no se ofrece). Se tradujeron palabras que no llegaban a la
  búsqueda: camisero, hombro, pequeño, cruzada, recto, impermeable, chino.
- **Resultado sobre los 50 huecos reales:** 29 con franja (antes 39), y las
  franjas que se fueron eran justo las equivocadas. Donde no hay una prenda de
  Uniqlo que cumpla, no se enseña nada.
- Lo que queda a criterio fino (un cárdigan normal para un "cárdigan largo",
  un duffle para un "abrigo largo") lo decide la medición en seco contra el
  ojo de Roberto.

## [0.2.402.2] - 2026-10-21 — la vitrina ya no te ofrece un bóxer por un short

- **A un "short de lino negro" la vitrina le ofrecía un bóxer a rayas y un
  short de sudadera.** Tres causas, tres arreglos en `lib/vitrina-uniqlo.ts`:
  la búsqueda ignoraba el nombre de la pieza (ahora "lino" → "linen shorts",
  no "shorts" a secas); nadie sacaba la ropa interior (ahora bóxers, briefs,
  calcetines y pijama nunca entran, en inglés, japonés y coreano, salvo que
  eso sea lo que se busca); y nadie exigía que la ficha dijera la prenda
  (ahora "shorts" tiene que estar en el nombre: "Shirt | Short Sleeve" ya no
  cuela). Entre lo que queda, primero lo que dice el modificador ("linen"),
  luego la mejor calificada. En Japón y Corea los nombres vienen en su idioma:
  ahí aplica la exclusión, no la coincidencia por nombre.
- Lo que esto NO resuelve: elegir entre dos shorts legítimos el más parecido
  (lino contra sudadera cuando ninguno dice "linen"). Eso lo decide la
  medición en seco que corre aparte, con un juez de texto contra el ojo de
  Roberto, antes de meter ningún reordenador a producción.

## [0.2.402.1] - 2026-10-21 — la ficha de Uniqlo abre en el color que te enseñamos

- **El enlace de la vitrina abre la ficha en el color de la prenda que viste**
  (`lib/vitrina-uniqlo.ts`, `urlDeFicha` con `colorDisplayCode`). Abría en el
  color por defecto de Uniqlo: te enseñábamos el vestido en vino y aterrizabas
  en gris, justo en el eslabón que la prueba mide. Verificado en el navegador
  en EE. UU. ("Color: 19 WINE") y Japón ("カラー: 14 RED").

## [0.2.402.0] - 2026-10-20 — la maleta te enseña la prenda real de Uniqlo del país al que vas

- **Bajo cada pieza que te falta para un viaje a EE. UU., Japón o Corea, hasta
  dos prendas reales de Uniqlo del país de destino, en tu color, con precio y
  enlace a la ficha** (`lib/vitrina-uniqlo.ts`, `components/vitrina-hueco.tsx`,
  `components/vitrina-franja.tsx`). Es una prueba de seis semanas, no un
  catálogo: la pregunta que contesta es si con la prenda real enfrente alguien
  compra. Se lee el 7 y el 24 de noviembre (`docs/decisiones/vitrina-lectura.sql`)
  y se apaga sola el 30 (`VITRINA_HASTA`). Diseño, evidencia y revisión en
  `docs/designs/vitrina-de-tienda.md`.
- **Cómo lo hace, sin IA ni scraping:** el país sale del final del lugar de
  cada parada ("…, Japón"); el tipo de la pieza se traduce con un diccionario
  a mano (suéter → sweater), la API de productos de Uniqlo contesta en 250-550
  ms (medido desde Vercel), y se eligen sólo prendas de tu segmento (hombre o
  mujer, nunca niños) cuyo color de Uniqlo cae en tu familia (vino → WINE o
  DARK RED). Sin empate de color, nada: nunca una prenda fuera de paleta por
  llenar el hueco. Las respuestas se guardan 7 días en la caché de datos de
  Next; las fotos se enlazan, no se guardan.
- **La maleta no espera:** cada franja llega aparte (Suspense) con tope de 3 s
  por consulta; si Uniqlo falla o tarda, no se ve nada y queda una fila en
  /admin/errores (`vitrina-uniqlo:<mercado>`). Viajes a otros países y la
  maleta de todas las demás cuentas se ven exactamente como antes
  (`components/trip-result.test.tsx`, el primer test del componente).
- **Dos eventos para leer la prueba** (migración 0182): `vitrina_vista` al
  pintarse una franja y `tienda_click` al tocar el enlace; en el modo "ver
  como" del admin no se registra ninguno.
- **Lo que se midió y descartó:** Zara y Massimo Dutti responden con el reto
  de Akamai a cualquier petición que no sea un navegador; H&M da 403; Uniqlo
  no vende en línea en México. El scraping de catálogos sigue fuera del
  producto.

## [0.2.401.1] - 2026-10-20 — un suéter es un top, no un abrigo

- **Las fotos ya guardan suéteres, cárdigans, sudaderas y cuellos altos como
  "top"** (`lib/vision-prendas.ts`, `lib/vision-prenda.ts`). La regla decía que
  un cárdigan o un "suéter grueso" era abrigo, y el armado de esenciales y
  maletas los pide como top: así 40 prendas de punto no cubrían los suéteres de
  una maleta ni salían para elegirlas. "Abrigo" ahora es sólo la capa exterior
  (abrigo, chamarra, gabardina, parka, impermeable, chaleco acolchado).
- **Medido** leyendo de nuevo 24 fotos reales (12 suéteres, 12 abrigos y
  chamarras), regla vieja contra nueva: suéteres leídos como abrigo 6 de 11 →
  0 de 11; abrigos y chamarras reales como abrigo 12 de 12 → 12 de 12.
- **Datos alineados** (migración 0181): las 38 prendas de punto que estaban
  como abrigo y 4 cárdigans del catálogo de básicos pasan a top.

## [0.2.401.0] - 2026-10-20 — "ya lo tengo" te pregunta si es alguna que ya tienes

- **En la maleta, "ya lo tengo" pregunta antes de crear una prenda**
  (`lib/trip-ya-lo-tengo.ts`). Creaba una nueva cada vez: una persona lo marcó
  en un "Pantalón wide leg negro" y un "Pantalón de vestir gris recto", y le
  quedaron dos prendas sin foto al lado de sus "Pantalones de vestir negros"
  (corte ancho) y su "Pantalón de vestir gris carbón" — el mismo pantalón dos
  veces. Ahora le enseña sus prendas que podrían ser esa (misma clase, misma
  familia de color, que no estén ya en la maleta; las de corte y nombre más
  cercanos primero) en la misma hoja de "lo elijo de mi clóset": "¿Es alguna de
  estas?". Si elige una, queda como esa pieza; si no, "No, es otra — agrégala
  a mi clóset". Sin candidatas, se crea como siempre.
- Probado sobre su clóset real: para los dos pantalones, la suya sale primero.

## [0.2.400.0] - 2026-10-20 — subes prendas y tu maleta las ve, sin rehacerla

- **"Tu clóset cambió — recalcular qué tienes" llega a la maleta**
  (`lib/trip-recalcular.ts`, `recalcularMaletaViaje`). Los esenciales lo tenían
  y la maleta no: una persona subió tres suéteres para su viaje y la única
  forma de que la maleta los viera era rehacerla entera — la lista se volvió a
  sortear (el suéter rubí salió vino) y perdió todas sus decisiones, por cuarta
  vez. Ahora el mismo aviso de los esenciales aparece arriba de la maleta cuando
  tu clóset cambió, y recalcula sobre la MISMA lista.
- **Recalcular sólo mejora**: lo que ya estaba cubierto con una prenda tuya que
  sigue en tu clóset (y no desmentiste) se queda; lo que faltaba, lo que
  desmentiste o lo que cubría una prenda que borraste se vuelve a cruzar; y al
  final pasan las reglas del cruce. Donde una pieza cambió de prenda se limpian
  sus decisiones y su palomita; lo que elegiste a mano y lo que sacaste se
  respeta. Si algo cambió, tus looks quedan marcados como viejos.
- **Medido en seco** sobre 4 maletas reales: la primera versión dejaba que la
  IA re-cruzara también los "parecido" y un bolso pasó de "parecido" a "falta"
  sin que nada cambiara; con la regla de sólo mejorar, eso ya no pasa.
- La memoria de rechazos ("no me convence") la comparten crear y recalcular.

## [0.2.399.1] - 2026-10-20 — tus suéteres aparecen para elegirlos, aunque la foto los haya guardado como abrigo

- **"Lo elijo de mi clóset" ya enseña tus suéteres** (`lib/funcion-prenda.ts`).
  La lectura de fotos guarda un suéter grueso como "abrigo" y la maleta pide
  sus suéteres como "top"; como la lista sólo enseñaba prendas de la misma
  categoría, para un "Suéter de punto esmeralda" no salía el "Suéter de punto
  verde" que la persona acababa de subir. De 165 suéteres en la base, 40
  estaban como abrigo. Ahora entre top y abrigo se cruzan sólo prendas de
  punto (suéter, cárdigan, cuello alto): una blusa sigue sin poder cubrirse
  con un abrigo.

## [0.2.399.0] - 2026-10-19 — tus looks del viaje van con lo que tienes, y la maleta te avisa del hueco

- **Los looks del viaje (y los de esenciales) ponen primero lo que ya tienes**
  (`lib/engine/trip-outfits.ts`). Las piezas que te faltan siguen entrando
  para que veas qué te suma cada compra, pero a lo más UNA por look (regla en
  el prompt y tope en código, también al reparar). Y si el contexto del viaje
  nombra un momento clave —un cumpleaños—, ese look va con lo tuyo: en una
  maleta real el de su cumpleaños iba sobre un vestido que no tenía.
- **Medido en seco** sobre 5 armados de looks de 4 viajes reales, contra la
  versión anterior: looks con 2+ piezas que faltan, 15 → 0; con alguna
  faltante, 38 → 18; looks por viaje casi iguales (76 → 73) y las mismas
  ocasiones cubiertas. El cumpleaños salió las 2 veces sólo con prendas suyas.
- **"Ojo con tu maleta"** (`lib/trip-avisos.ts`): el juez de la maleta ahora
  revisa también lo que DE VERDAD llevas —lo tuyo, lo parecido y lo que
  elegiste—, no sólo la lista ideal. La lista traía un trench para la lluvia
  de Kioto, pero el trench le faltaba y nadie le avisó. Si una pieza que te
  falta lo resuelve, la nombra. En los viajes guardados: 5 de 13 llevan lluvia
  sin nada para ella. Un viaje de "trabajo" cuyo contexto dice "informal" no
  recibe el aviso de que no lleva nada formal.

## [0.2.398.0] - 2026-10-19 — la app ya no te manda a comprar lo que tienes

- **El cruce reconoce tu pantalón aunque se llame distinto**
  (`lib/engine/capsule-match-reglas.ts`). Una maleta pidió un "Pantalón wide
  leg negro" y la persona tenía unos "Pantalones de vestir negros" de corte
  holgado. Le dijo que le faltaba y ella lo mandó a la wishlist, para
  comprarlo. No compartían ni una palabra: "pantalones" no es "pantalón" y el
  "wide leg" vivía en el corte, no en el nombre. Ahora las palabras se
  comparan en singular y, en pantalones y faldas, el corte cuenta ("holgado"
  = ancho / wide leg, "recto", "entallado").
- **Una prenda ya no cubre dos piezas como "la tienes"**: sus botines salían
  también como sus "botas altas", en 2 de 2 corridas. La pieza que va primero
  se la queda y la otra queda como "te falta".
- **Unos jeans son jeans**: un pantalón de vestir o de lino ya no cuenta como
  jeans, ni al revés. La IA le había dado sus pantalones de vestir negros a
  unos "jeans negros", y así se los quitaba a la pieza que sí eran.
- **Medido sobre los 32 cruces guardados** (868 piezas), contra las reglas
  anteriores: 6 cambios, los 6 revisados a ojo como correctos. Versión del
  cruce m8 → m9: los cruces de esenciales se recalculan solos.

## [0.2.397.0] - 2026-10-19 — la maleta traduce tus referencias al clima del viaje

- **La maleta ya usa tus looks de referencia como la cápsula: traduce el
  estilo, no copia las piezas** (`lib/engine/trip-capsule.ts`). Las fotos son
  de una temporada; un viaje de calor con referencias de invierno podía
  llevarse unos botines militares a Tulum.
- **Medido en seco** (4 perfiles reales con referencias, viaje de 5 días en
  Tulum a 24-32°C y de 4 en Nueva York a -1-6°C, sin guardar nada): piezas de
  invierno en las maletas de calor, 1 de 6 → 0 de 6. En frío, el abrigo largo,
  el cuello alto y las botas siguen llegando a quien los tiene en sus fotos.
  El estilo se nota traducido: tops ceñidos y pantalón fluido de talle alto,
  sneakers en vez de botas militares.
- **Un ejemplo de la instrucción se copiaba**: "cuello alto → top de cuello
  alto sin mangas" salió en 4 de 4 maletas de calor, aun para quien no tiene
  un cuello alto en sus fotos. Se quitó y la segunda medición (4 maletas) ya
  no lo trae. Límite: una o dos muestras por perfil.
## [0.2.396.0] - 2026-10-19 — te pruebas el look aunque te falte una pieza

- **En los looks de tus esenciales, "verme con este look" ya funciona aunque
  el look lleve una pieza que te falta** (`lib/capsula-tryon.ts`). Verte con
  la pieza antes de comprarla es justo para lo que sirve el try-on, y el look
  ya la marca como "te falta". La pieza entra con la misma imagen de catálogo
  que enseña el look, resuelta en el servidor (el navegador nunca manda la
  imagen). El corazón sigue apagado en esos looks: tu historial es de lo que
  tienes.
- **Si después marcas "ya la tengo", el try-on usa tu prenda**: las prendas
  del look se resuelven al probarlo, y si cambió qué tienes, el try-on viejo
  se rehace (`app/api/tryon/route.ts`), igual que en el viaje.
- El viaje todavía no ofrece esto: sus piezas que faltan siguen sin try-on.

## [0.2.395.1] - 2026-10-19 — "ya la tengo" se dibuja de su color

- **Una pieza de esenciales que marcas "ya la tengo" ya se dibuja con su
  prenda y su color** (`app/closet/capsula/actions.ts`). La pieza trae una
  descripción corta sin prenda ni color (esos van en su nombre), y al pasar al
  clóset se copiaba tal cual: al generador le llegaba "tiro alto con pinzas,
  pierna recta…" y el color lo adivinaba. Un pantalón gris carbón salió taupe,
  un vestido rubí dorado, un arete de plata como top plateado: 9 de 10 dibujos
  desde el 16 de octubre. Ahora se guarda con `visualDePieza`, el mismo
  arreglo que ya usaban las piezas sugeridas.
- **El juez de esenciales ya no confunde una chaqueta con un chaqué**
  (`lib/engine/capsule-revision.ts`): "chaque" suelto atrapaba "chaqueta", y
  una chaqueta de piel salía como saco de etiqueta sin su pantalón de smoking.

## [0.2.395.0] - 2026-10-18 — los jueces de esenciales y de la maleta ya corrigen

- **El juez de esenciales tiene 4 reglas nuevas** (`lib/engine/capsule-revision.ts`):
  abrigo de invierno de más para su clima (templado o calor: 0, o 1 si viaja a
  frío), nada para lluvia si dijo que llueve, sin jeans azules con días
  casuales (salvo veto), y pieza de noche cuya descripción no dice qué la hace
  de noche.
- **La maleta estrena juez** (`lib/engine/trip-revision.ts`): abrigo de
  invierno para la mínima de la parada más fría (capa, si la mínima es de 6 a
  12°C), calzado cerrado si hace frío, piezas ligeras si también hay calor,
  algo para la lluvia si la trae alguna parada, algo formal si el viaje es de
  trabajo, y que quepa en mochila o equipaje de mano.
- **Y los dos corrigen, no sólo anotan** (`lib/engine/reparar-lista.ts`): si una
  regla se activa, una segunda pasada con las mismas instrucciones de stylist
  quita o agrega sólo esas piezas, una regla a la vez sobre la lista ya
  corregida, y se vuelve a revisar. Lo que no se pudo corregir queda anotado en
  `revision`; lo que se corrigió, en `reparacion`. Sólo cuesta cuando algo
  falla (~5 s y ~$0.03 por regla).
- **Cómo se le pide, y por qué así (medido):** en un solo mensaje ("ya armaste
  esta lista… un revisor encontró…") el modelo se negó en 17 de 17 llamadas;
  como conversación (su lista como su respuesta, el hallazgo como pedido) pasó.
  Con varios hallazgos juntos, una persona se rechazó siempre; uno a la vez,
  pasaron. Y si el schema completo se rechaza dos veces, un tercer intento pide
  sólo lo necesario para la prenda.
- **Medido en seco:**
  - Juez de esenciales sobre las cápsulas de prueba de hoy: 8 avisos con el
    prompt viejo, 1 con el nuevo (el abrigo de lana que se había visto a ojo).
    Sobre las 24 guardadas: abrigo de más en 12 (todas del prompt viejo), sin
    jeans azules en 2, pieza de noche mal descrita en 1.
  - Corrección sobre 5 cápsulas con hallazgos: 6 de 8 corregidos, 4 cápsulas
    quedan limpias (abrigos de lana → gabardina o chamarra ligera, zapato
    formal agregado). Los 2 sin corregir quedan anotados.
  - Maletas: 3 avisos en las 12 guardadas, los 3 correctos. Rearmadas 4 con el
    código nuevo: las 2 de equipaje de mano salían con 12 prendas para 11 y la
    corrección quitó una en cada una; las otras 2, limpias.

## [0.2.394.0] - 2026-10-18 — tus esenciales se visten para tu clima

De la cápsula real de una persona en clima templado: dos abrigos largos de
invierno, nada para lluvia, sin jeans azules y un vestido de gala dibujado como
de diario. Cuatro causas, cuatro arreglos (`lib/engine/capsule-target.ts`):

- **La inspiración se traduce, no se trasplanta.** Las fotos le pasaban sus
  piezas a la IA y las tomaba como lista de compras (el abrigo café de una foto
  de invierno salió como "abrigo largo de paño chocolate"). Ahora se extrae el
  estilo —silueta, largos, arreglo, ánimo— y se lleva a su clima: en su caso,
  un abrigo largo se tradujo en un blazer largo.
- **Templado no es frío.** El prompt permitía abrigos "si su clima es
  frío/templado", contra su propia respuesta ("con una chamarra ligera basta").
  Ahora: frío o dos estaciones, abrigo real; templado, capas ligeras, y el
  abrigo de invierno sólo entra por viajes a frío (uno); calor, nada.
- **Pregunta nueva: ¿llueve donde vives?** (casi nunca, en temporada, seguido;
  `lib/capsule.ts`). Con lluvia, al menos una pieza que la aguante; seguido,
  también calzado.
- **Jeans azules** cuando su vida tiene días casuales, salvo veto. Los negros no
  los sustituyen.
- **Las piezas de noche dicen qué las hace de noche** en su descripción para el
  dibujo: el dibujo obedece al pie de la letra, y "crepé mate, tirante ancho"
  salía como un jumper. Se probó primero arreglarlo en el dibujo y no cambió
  nada; la causa estaba en la descripción.

**Medido en seco**, versión actual contra nueva, sobre 8 perfiles reales (sin
guardar nada; la persona del caso, 4 templados más, y de control uno frío, uno de dos
estaciones y uno de calor):

| | Actual | Nueva |
|---|---|---|
| Abrigos de invierno en templado sin viaje a frío (3 perfiles) | 4 | 1 |
| Abrigo de invierno en clima de calor | 1 | 0 |
| Con jeans azules | 6 de 8 | 8 de 8 |
| Impermeable con lluvia "en temporada" (2) | 1 | 2 |
| Impermeable con lluvia "casi nunca" | 0 | 0 |
| Frío y dos estaciones conservan su abrigo | sí | sí |

Lo que no resolvió del todo: sigue conservando bastantes piezas de la
inspiración (las que sí le sirven a su clima), y un perfil templado conservó
un abrigo de lana. Una muestra por perfil: dirección clara, magnitud con ruido.
## [0.2.393.0] - 2026-10-18 — el cruce de esenciales respeta el color

- **Tres reglas después de la IA** (`lib/engine/capsule-match-reglas.ts`), de
  la cápsula real de una persona: su abrigo NEGRO salía "parecido" del abrigo
  CHOCOLATE, su camiseta NEGRA "parecido" de una BLANCA, y el "abrigo largo de
  lana negro" quedaba como que le faltaba, teniéndolo.
  1. **Color:** entre familias distintas sólo hay "parecido" si son neutros
     oscuros (negro, gris, marino) o vecinas (camel/café, rubí/vino,
     blanco/hueso, beige/camel); lo demás es "falta". Un "tienes" entre
     neutros oscuros distintos baja a "parecido".
  2. **Una prenda por pieza:** si ya es "tienes" en una, no es "parecido" en
     otra.
  3. **La libre se ofrece:** si una pieza quedó en "falta" y hay una prenda tuya
     sin usar, de la misma categoría y color y con dos palabras de clase en
     común (sin materiales), se ofrece como "parecido" para que confirmes. La IA
     dejaba como faltantes prendas que la persona tenía con el MISMO nombre
     (unas medias opacas negras, un smoking, un traje de baño).
- **Medido en seco sobre los 32 cruces guardados** (868 piezas): 87 cambios
  (67 de color, 2 de prenda repetida, 18 rescates), revisados uno por uno. La
  primera versión de las reglas daba 172 y tenía errores (índigo contado como
  marino, rescates por una sola palabra como "traje"); se corrigieron antes de
  conectarlas.
- **Versión del cruce m8:** los cruces guardados quedan viejos y esenciales
  ofrece recalcularlos.
## [0.2.392.1] - 2026-10-18 — el negro es negro

- **"Creo que ya la tienes" ya reconoce la ropa negra.** La base guarda el
  negro del catálogo (#1A1A1A) y el negro puro que lee la visión (#000000), y
  entre los dos la distancia era casi cuatro veces el umbral: subir tu suéter
  negro no avisaba que ya tenías uno. Ahora dos colores casi negros (muy oscuros
  y sin tinte) son el mismo (`casiNegro`, `lib/ya-la-tienes.ts`).
- **Medido sobre las 734 prendas negras de la base:** los pares negro-negro
  que se reconocen pasan de 69% a 97%; la confusión con marino (0.7%) y carbón
  (0.3%) no cambia.

## [0.2.392.0] - 2026-10-18 — QA de un día real: subir fotos, looks del viaje y de esenciales

Salió de acompañar a una persona armando su maleta de verdad.

- **Los looks del viaje ya no dejan grises las piezas que te faltan.** El
  viaje buscaba las imágenes de la biblioteca sólo con la llave nueva y no veía
  las guardadas con la vieja (unos jeans negros con imagen desde agosto); la
  cápsula ya buscaba con las dos. Y cuando el precalentado termina de dibujar,
  la página se refresca una vez para que los looks, que se arman en el
  servidor, también las vean.
- **Subir fotos: la pregunta "¿es la misma?" ya no se puede saltar.** Sin
  contestar, la prenda contaba como nueva y se dibujaba y sumaba repetida. El
  botón dice "contesta N preguntas" hasta que se contesten, y las dos
  respuestas se ven iguales (el "sí" iba en negro, como si ya estuviera
  elegido).
- **"Es la misma" hace lo que dice, y sólo cuando debe.** Nunca aplicaba la
  foto: buscaba la prenda en el último paso, donde una "es la misma" ya no
  está. Ahora guarda la foto al contestar, y sólo la pone si la foto era de esa
  prenda sola: con varias, la imagen sería el outfit entero (en el clóset y en
  el try-on).
- **Salir del último paso avisa que se pierde lo dibujado.** Una tanda de 7
  prendas se dibujó, se pagó y nunca se sumó. Ahora el primer "cancelar" avisa
  y el segundo ("salir sin sumar") sale.
- **Los looks de esenciales usan también tu wishlist**
  (`lib/capsula-looks-piezas.ts`): lo que te falta y ya guardaste entra marcado
  "te falta", sin corazón ni try-on, como en el viaje. Lo que sigue en
  comparación no entra. Con menos de 2 prendas tuyas no hay looks.
- **Textos:** el aviso de esenciales abre en la pestaña donde está "ponlos al
  día" (abría en "el porqué", donde no está), dice "ponlos" y no "ponla", y
  leer la inspiración dice "leyendo cada look y cómo llevarlo a ti…" en vez de
  "viendo si te va", que sonaba a calificar su gusto.
## [0.2.391.0] - 2026-10-18 — cuentas sin tope por persona

- **Tabla `sin_topes`** (migración 0180, ya aplicada): las cuentas que ahí
  aparecen no topan con la cuota por recurso ni con el tope de dinero por
  persona (`exentaDeTopes`, `lib/cuotas.ts`). Nació de una persona armando su
  maleta de verdad que topó con los 40 dibujos de esenciales a media sesión.
- **Sigue mandando** el interruptor `MOTOR_PAUSADO` y el freno global de dinero
  de toda la app: la exención es por persona, no un cheque en blanco.
- **No es columna de `profiles`** a propósito: cada quien puede editar su
  propio perfil. La tabla no tiene política de escritura (probado: ni una
  sesión normal ni una anónima pueden insertarse). Falla cerrado: si no se
  puede leer, la cuenta es normal.

## [0.2.390.1] - 2026-10-18 — descargar no es compartir

- **El admin separa descargar de compartir** (pedido de Roberto). El evento
  `compartido` con `como: "descarga"` sale ahora en Actividad como su propio
  tipo, "descargó su try-on", con nivel "usó el producto" en vez de "lo que
  buscamos", y se puede filtrar aparte. La primera persona real que
  "compartió" en realidad descargó su try-on: sabemos que guardó la imagen,
  no que se la enseñó a nadie.
- Copiar el link de un viaje dice "copió el link de su viaje" y ya no
  "invitó a alguien". Mandarlo desde el teléfono sigue siendo compartir.
- Las sesiones de la ficha de persona dicen "descargó 1 imagen".
- Nada cambia en la app ni en lo que se guarda: el dato ya distinguía las
  tres formas (`lib/compartir.ts`); sólo se leía todo como "compartió".

## [0.2.390.0] - 2026-10-17 — la vigilancia ya no confunde el filtro de Google con alguien atorado

- **Falsa alarma corregida.** La vigilancia avisó "alguien atorado: 8 intentos
  fallidos en una hora" por una persona que estaba perfecta (56 prendas
  propias, looks, instaló la app, compartió su try-on). Las 8 eran el filtro
  de contenido de Google negándose a dibujar prendas de Mickey y Minnie
  (IMAGE_RECITATION) y fotos con piel visible (PROHIBITED_CONTENT), contadas
  doble porque cada prenda se intenta por dos caminos.
- **`ai_calls.motivo`** (migración 0179, ya aplicada): por qué falló una
  llamada de imagen. Los rechazos del filtro van como `filtro:<RAZÓN>`. Antes
  sólo se guardaba `ok` y para saber el porqué había que ir a los logs de
  Vercel.
- **La vigilancia** no cuenta los rechazos del filtro como fallos (nada que
  hacer), y "alguien atorado" ya no cuenta los dibujos automáticos de prendas
  (nadie reintenta; si el servicio se cae, lo sigue cachando el aviso de fallos
  totales).
- **El respaldo texto→imagen se salta sólo por derechos de autor**
  (`debeIntentarRespaldo`, `lib/extraer-prenda.ts`): el texto lleva el mismo
  personaje y da el mismo no. Por contenido prohibido SÍ se intenta: el
  filtro mira la foto y el respaldo no la manda (medido: rescató 2 de 8). La
  prenda de Disney se queda con su foto, que es lo correcto: dibujarla sin el
  personaje sería otra prenda.
## [0.2.389.0] - 2026-10-17 — el feed de actividad enseña lo que tocó cada quien

- **Miniaturas en `/admin/actividad`** (boceto aprobado por Roberto: "se ve
  muy flat"). "añadió 23 prendas" trae seis cuadritos y un "+17", con el
  detalle "19 con foto, 4 del catálogo" sobre toda la tanda, que es la señal
  de activación del 10-16 (10 fotos propias el día 0). Un look generado,
  votado, guardado, puesto o probado enseña su try-on (o la foto, si es
  espejo) y sus piezas; una ráfaga de looks enseña el primero y cuenta los
  demás. Una generación que falló por pocas prendas enseña el clóset con el
  que llegó. Cada cuadrito se amplía con el visor de la ficha de persona.
  Lo que no toca nada (abrió la app, onboarding, alta) sigue igual. Medido en
  local: ~0.55 s más por página de 300 líneas.
- **Las tandas ya no tiran los ids** (`Momento.refIds`, `lib/admin/actividad.ts`):
  colapsar los junta en vez de dejar sólo el conteo. El espejo, que guarda su
  look en `data.outfit_id`, también apunta a él.
- Lo que decide qué enseñar es lógica pura con pruebas
  (`lib/admin/miniaturas.ts`); las imágenes se traen en tres idas por lotes
  de 200 y se firman de una vez (`lib/admin/miniaturas-datos.ts`).
- Sin miniaturas a propósito: el voto de un look de viaje, porque ese evento
  no guarda el look (vive dentro del viaje, no en `outfits`).
## [0.2.388.1] - 2026-10-17 — QA de lo de hoy: el rango del clima también en escritorio

- **El rail de escritorio del viaje seguía diciendo "~20°C"** mientras el
  header del celular ya decía "15 a 24°C". Una sola función para los tres
  lugares que lo escriben (`textoDeClima`, `lib/trip.ts`: header, rail y link
  de invitación), con su prueba. Hallado por el QA de v0.2.386–388.

## [0.2.388.0] - 2026-10-17 — "afina tu estilo" vuelve, con una referencia por foto

- **Cada foto de inspiración es un look aparte** (`referencias[]` en
  `profiles.style_reference`; `/api/estilo-referencia` devuelve una por foto,
  en orden: resumen, piezas, siluetas, nivel de arreglo, para qué ocasiones
  sirve y si le va a ELLA). La versión anterior fundía 1-3 fotos en un solo
  "vibe": dos estilos distintos se volvían un híbrido que no era ninguno de
  los dos (hipótesis de Roberto; el A/B de agosto perdió justo donde importa
  el nivel de arreglo). La pantalla muestra una tarjeta por foto, con su
  veredicto honesto.
- **El motor las recibe como ejemplos, no como promedio**
  (`lineaDeReferencias`, `lib/estilo-referencia.ts`): "N looks que le
  encantan, cada uno es un EJEMPLO APARTE (no los mezcles en un híbrido): 1)…
  2)… Para cada outfit acércate a UNA sola referencia, la más afín a la
  ocasión". Lo leen el look de hoy, la cápsula y el viaje (maleta y looks).
  Las referencias guardadas con el formato viejo y los presets siguen
  funcionando con su resumen.
- **Vuelve a estar encendida** (`REFERENCIA_DE_ESTILO_ACTIVA = true`), por
  decisión de Roberto. Objeción registrada: no está medida en el instrumento
  pareado. Lo que la acota: sólo cambia los looks de quien sube fotos, y el
  comparador de motores trae la variante **"Sin looks de referencia"**
  (`opciones.sinReferencia`) para medirla con votos ciegos.

## [0.2.387.0] - 2026-10-17 — la maleta se abriga para la mínima, parada por parada

- **El clima de cada parada se pide por SUS fechas**, no por el rango entero
  del viaje (`ventanasDeParadas`, `lib/trip-ruta.ts`). En un viaje de cuatro
  semanas, Tokio a mediados de noviembre salía con el clima de finales de
  octubre.
- **El clima lleva su rango**: promedio de las mínimas y de las máximas
  diarias (`temp_min`/`temp_max` en `lib/weather`, `TripWeather` y el resumen
  del viaje). Sólo con el promedio día/noche, Mineápolis en octubre era "6°C"
  y la maleta no llevaba abrigo: las mañanas típicas rondan 0°C. El header del
  viaje y el link de invitación dicen "1 a 11°C" en vez de "~6°C".
- **La regla de abrigo** (`reglaDeAbrigo`, `lib/engine/trip-capsule.ts`): el
  abrigo se dimensiona para la MÍNIMA de la parada más fría; bajo 5°C pide un
  abrigo de verdad (lana o pluma) y aclara que una impermeable, un bomber o un
  chaleco no lo sustituyen; con una parada calurosa además (≥24°C), dos
  bloques que comparten neutros, bottoms y calzado. Los looks del viaje usan la
  mínima real de la ciudad más fría, y con un solo destino el rango del día.
- Medido en la maleta real que lo motivó (Mineápolis → Seúl → Kioto → Tokio):
  la guardada traía parka impermeable + bomber + chaleco. Regenerada hoy, con
  el prompt viejo Y con el nuevo sale "abrigo largo de lana negro": la mala
  maleta fue en parte una mala tirada. La regla baja esa varianza; no hay
  todavía una guardia determinista después de generar.
- Los viajes de antes no traen rango: lo ganan al "editar ruta y fechas".

## [0.2.386.0] - 2026-10-17 — los looks del viaje también se arman con lo que te falta

- **Los looks del viaje usan toda la maleta, incluidas las piezas sugeridas
  que todavía no tienes** (`piezasParaLooks`, `lib/trip-maleta.ts`). Antes
  salían sólo de lo que ya tenías: con media maleta por comprar se repetían
  las mismas cuatro prendas en todos (maleta real, 2026-10-17). Ahora cada
  pieza que falta lleva la marca **"te falta"** en su tile, y el look dice "con
  lo que te falta · cuando lo tengas, te lo pruebas". Al marcar "ya lo tengo"
  la pieza pasa a ser tuya y la marca desaparece en el siguiente armado. Lo
  que sacaste del viaje no entra. El generador y el juez ven "(todavía no la
  tiene)" en esas prendas y mezclan, cuando pueden, con lo que sí tienes.
- **Sin guardar ni probarse un look con piezas que faltan**: el try-on y el
  historial sólo saben de prendas reales del clóset; un look guardado a medias
  engañaría. Se habilitan en cuanto la pieza es tuya.
- Un "parecido" rechazado cuenta como faltante en los looks (conservaba la
  prenda parecida y no se marcaba).

## [0.2.385.0] - 2026-10-16 — prueba de interés: "¿te armamos tu clóset desde Instagram?"

- **Una tarjeta honesta en el Clóset** ("lo estamos preparando") para quien
  tiene menos de 10 prendas propias (`components/interes-instagram.tsx`,
  `lib/interes-instagram.ts`). Enseña el proceso con la foto de ejemplo de la
  landing y sus prendas (`ig-h-*` / `ig-m-*`, según el género): de tus fotos
  donde sales sacamos cada prenda y tú eliges. "Avísame" abre una hoja con el
  usuario de Instagram opcional y una casilla de permiso que arranca SIN
  marcar; sin permiso el usuario no se guarda (y se le dice). La confirmación
  manda a subir el carrete, que es lo que hace volver. Se ve en 3 días
  distintos como máximo; "no, gracias" la quita para siempre. No construye el
  servicio ni toca el onboarding (la prueba A/B del 26 queda limpia).
- **Se mide** con `ig_interes_visto` / `_si` / `_no` (migración 0178).
  **Regla escrita antes de verla:** se lee con 30 personas que la vieron;
  1 de cada 5 o más toca "avísame" = hay interés; menos de 1 de cada 10 = se
  descarta.

## [0.2.384.2] - 2026-10-16 — quién instaló la app, en Personas

- **Personas › Lista dice cuántos instalaron la app** en su pantalla de inicio
  (en el subtítulo), con el filtro "Instaló la app" y la etiqueta "app" junto
  al correo de cada quien. La ficha de la persona suma "App: instalada · 12
  oct". "Instaló" = hay un `pwa_installed`: abrió la app desde su ícono o el
  navegador avisó la instalación; quien la instaló en iPhone y nunca la abrió
  desde ahí no aparece, por eso la ficha dice "—" y no "no".

## [0.2.384.1] - 2026-10-16 — una publicación ya no rompe la pantalla de quien tenía la app abierta

- **La pestaña de una versión anterior se recarga sola** en vez de enseñar
  "algo se me atoró" (`esVersionVieja`, `lib/avisar-error.ts`; `app/error.tsx`
  y `app/global-error.tsx`). Cada publicación cambia los ids de las acciones
  del servidor, y quien tenía la app abierta llamaba a una que ya no existe. El
  2026-10-16 le pasó a una persona de anuncios en pleno onboarding, 35 minutos
  después de abrirlo y justo después de publicar; se recuperó sola. Recarga
  una vez por minuto como máximo (si no se arregla recargando, sale la pantalla
  de siempre) y queda en /admin/errores como "versión vieja", técnico.
- **Irse de la página mientras algo carga ya no cuenta como falla de red**
  (`debeAvisarRed`): el navegador corta esas llamadas con un "Failed to fetch"
  que no es un AbortError y llenaba el módulo de falsas alarmas.

## [0.2.384.0] - 2026-10-16 — el correo "¿con quién vas?"

- **Un día después de armar un viaje que todavía no empieza, un correo
  recuerda que se puede invitar a quien viaja contigo** (cron
  `/api/cron/invitar-viaje`, diario a las 10 am de CDMX, lejos del reenganche
  de las 7 pm). Lleva a su viaje, donde está la tarjeta de invitar. Una vez
  por viaje (`trips.correo_invitar_enviado_at`, migración 0177); nunca a quien
  ya invitó, a quien llegó invitado, a cuentas de prueba ni a quien no aceptó
  correos. `?ensayo=1` calcula la lista sin mandar nada. El destino va
  escapado en el HTML.
- **Hoy no le llega a nadie, y está bien saberlo**: desde que los correos son
  opcionales (0153, 2026-09-06) sólo 2 de 103 personas aceptaron, y ninguna de
  las que tienen un viaje por delante. Lo mismo limita al semanal y al
  reenganche.
- `.env.example` suma `ELEVENLABS_API_KEY` (sólo para la voz de los videos).

## [0.2.383.1] - 2026-10-16 — QA de lo de hoy: la vista previa y las etiquetas

- **La vista previa del link de invitación en WhatsApp dice que es un viaje**
  ("te invitaron a un viaje a Tokio", con fechas). Heredaba la de la landing
  ("tu stylist personal con IA") y su `og:url` apuntaba a la raíz, así que
  quien recibía el link no veía de qué se trataba antes de abrirlo. Con su
  propia vista previa la imagen dejaba de heredarse: va declarada a mano.
- **El admin dice qué se compartió**: "compartió su try-on", "compartió su
  pasaporte" o "invitó a alguien a su viaje" en Actividad, y "mandó 1
  invitación" en el resumen del viaje. Antes todo decía "compartió una
  imagen", también la invitación, que es un link.

## [0.2.383.0] - 2026-10-16 — invitar a alguien a tu viaje

- **"¿Viajas con alguien?"** en el viaje (`components/invitar-viaje.tsx`), en
  "el plan" y al final de "empacar" (un viaje confirmado abre ahí). Manda un
  link `/v/<token>` con el menú de compartir del teléfono, o lo copia en
  escritorio. Debajo, "N personas ya armaron su maleta con tu viaje".
- **La página del link** (`app/v/[token]`), pública: ruta, noches, clima por
  parada y actividades, y un solo botón. Nunca la maleta, los looks, el texto
  libre del viaje ni quién invitó (quien manda el link ya lo dice en su
  mensaje; la app no guarda nombres). Un viaje que ya pasó o un link roto lo
  dicen en vez de abrir.
- **Quien llega**: con cuenta, directo al asistente de viaje pre-llenado
  (`?invitacion=`); sin cuenta, la misma puerta sin correo de la landing, su
  primer look como todos, y al llegar a Hoy pasa una sola vez al asistente
  (`/viaje/unirme`, cookie `st_viaje_inv`). Todo se puede cambiar; al crear,
  el viaje queda enlazado al de origen.
- **Base** (migración 0176): `trips.invitacion`, `trips.invitado_de` y tres
  funciones: la vista pública del link (anon), el id de origen (sólo con
  sesión) y el contador de unidos (sólo responde al dueño). El evento
  `compartido` suma `viaje` y `trip_created` lleva `invitacion: true`.
## [0.2.382.0] - 2026-10-16 — el try-on se revela y se manda

- **Cuando un try-on termina, se abre solo a pantalla completa**
  (`components/tryon-view.tsx`). Sólo en la transición "generando → listo":
  un try-on viejo que se carga al abrir el look no se abre solo. La foto entra
  desenfocándose, como al abrir un regalo.
- **Mandar es el botón principal**: "mandárselo a alguien" (el menú de
  compartir del teléfono, que ya incluye WhatsApp e Instagram) y "guardar",
  grandes y abajo de la foto, en vez del ícono chico arriba a la derecha. En
  escritorio, donde no se pueden compartir archivos, sólo "descargar imagen".
  La foto nítida reserva abajo el alto de los botones: nunca tapan los pies.
- **La copia que sale lleva la marca** "stailist · stailist.co" en una esquina
  (`lib/marca-de-agua.ts`), escalada al ancho de la imagen. La imagen guardada
  en la app no se toca.

## [0.2.381.0] - 2026-10-16 — saber cuándo alguien comparte

- **Compartir deja rastro** (evento `compartido`, migración 0175;
  `lib/compartir.ts`, `lib/compartir-actions.ts`). La app tenía dos botones de
  compartir —el try-on a pantalla completa y el pasaporte de estilo— y ninguno
  registraba nada: no había forma de saber si alguien mandó algo por WhatsApp.
  Ahora cada uno guarda qué se compartió (`tryon` | `pasaporte`) y cómo
  (`share` = el diálogo del teléfono terminó, `descarga`, `link`). Cancelar el
  diálogo no cuenta. En el admin sale en Actividad como acción importante
  ("compartió una imagen") y en la ficha de la persona con el detalle. Es
  medición: lo que ve la persona no cambia.

## [0.2.380.0] - 2026-10-16 — retención por semana en que empezaron

- **Tabla de maduración en /admin/retencion** (`maduracion`,
  `lib/admin/retencion.ts`; `app/admin/retencion/maduracion.tsx`). Una fila
  por semana en que empezaron y una columna por ventana (día 1–2, 3–7, 8–14 y
  la primera semana completa). Cada celda cuenta sólo a quien ya vivió esa
  ventana entera; quien todavía no llega queda fuera del denominador y se
  anota como "faltan". Nació de un error de lectura: decir "casi nadie vuelve
  después del día 3" con una cifra que dividía entre gente que aún no llegaba
  a su día 3. Juntar a todos en una curva acumulada tampoco sirve: con grupos
  que maduran distinto, el porcentaje sube y baja aunque nadie pueda
  "des-volver". La definición quedó en /admin/como-se-cuenta. Sólo medición:
  la app no cambia.

## [0.2.379.4] - 2026-10-15 — una prenda, un lugar en la maleta

- **La misma prenda ya no se propone para dos piezas de la maleta**
  (`repartirCandidatas`, `lib/trip-candidatas.ts`). Las candidatas del duelo
  se buscaban para todos los huecos a la vez y ninguna búsqueda sabía lo que
  eligieron las otras: con un clóset chico, el mismo "Suéter de cuello alto
  negro" salió y se aceptó para dos piezas, y la maleta lo contó dos veces.
  Ahora cada hueco se queda con su mejor opción que nadie haya tomado (ni
  aceptada ni propuesta para otro); si no queda ninguna, se queda sin
  candidata. En los looks repetir prenda sigue siendo la gracia de una
  cápsula; en la lista de lo que se empaca, una prenda física es un lugar.

## [0.2.379.3] - 2026-10-15 — el top negro ya no se dibuja beige

- **Las piezas sugeridas con descripción se dibujaban sin su nombre ni su
  color** (`visualDePieza`, `lib/garment-desc.ts`). Desde v0.2.377.0 las piezas
  de la maleta traen `visual` ("satén fluido, tirantes finos…"), y el dibujo
  usaba SÓLO esa descripción: al generador no le llegaba que era un top ni que
  era negro, y el "Top negro de satén de tirantes" de una maleta real salió
  beige. Ahora va el nombre (con el color si el nombre no lo trae) y la
  descripción lo afina. Las prendas del clóset no cambian: su descripción la
  escribe la visión y ya trae prenda y color. Afectó 16 imágenes, todas de un
  mismo viaje del 15-oct. Probado: el mismo top, con la descripción corregida,
  sale negro.

## [0.2.379.2] - 2026-10-15 — Actividad se lee en el celular

- **En el celular cada línea del feed se parte en dos**: arriba la hora, quién,
  su aparato y los chips; abajo lo que hizo, a todo lo ancho. En una sola
  línea el texto quedaba en una columnita ("llegó / a / su / primer / look") y
  "onboarding" se salía del panel, empujando la página a la derecha. En la
  compu se ve igual que antes.
- La línea y la leyenda viven ahora en `app/admin/actividad/fila.tsx`, aparte
  de la página, para poder pintarlas solas en local.

## [0.2.379.1] - 2026-10-14 — un vestido es un look, no "arriba y abajo" a la vez

Visto en el primer día de /admin/errores: 5 primeros looks fallaron por
"muy pocas prendas" (TOO_FEW_OUTFITS), las dos personas de la variante de
fotos de la prueba A/B, ninguna de la lista de básicos.

- **El mínimo para armar looks cuenta combinaciones reales**
  (`alcanzaParaLooks`, `lib/onboarding-variante.ts`): (arriba × abajo) +
  vestidos ≥ 3, más zapatos. Antes cada vestido contaba como prenda de arriba
  Y de abajo: blusa, shorts, vestido y tenis pasaban como "2 y 2" pero sólo
  dan dos looks, y el motor necesita dos que además pasen sus filtros. Una
  persona vio fallar su primer look 4 veces seguidas y se fue.
- **El checklist usa la misma regla que el servidor** (`queFalta`) y pide lo
  que más combinaciones suma ("algo de arriba" cuando hay más pantalones que
  blusas). La lista de básicos completa (2×2 = 4) pasa igual que antes.
- **Ojo con la lectura de la prueba A/B (~26-oct):** la regla cambia para las
  dos variantes desde hoy; separar antes y después del 2026-10-14.

## [0.2.379.0] - 2026-10-14 — /admin/errores: lo que le salió mal a alguien, en un solo lugar

Pedido de Roberto tras el viaje que Vercel cortó a los 60 s sin que nadie se
enterara: "cada vez que salga algún error, tengamos esos logs y veamos por
qué pasa". Boceto aprobado antes de construir.

- **Pantalla nueva `/admin/errores`** en el menú, con globo rojo de cuántos
  tipos de error están sin revisar. Agrupa por qué falló, dice quién, en qué
  pantalla, qué vio y la línea técnica; cada grupo se marca "ya lo vi",
  "arreglado" (con nota de qué se hizo) o se reabre, y si vuelve a pasar
  después de marcarlo sale como "volvió a pasar". Plegados aparte: frenos de
  cuota y avisos técnicos.
- **Junta tres fuentes**: la tabla nueva `errores` (migración 0174), los
  eventos de fallo que ya existían (`generation_failed`, `avatar_fallo`) y
  las llamadas a la IA con `ok = false`.
- **El navegador avisa** (`lib/avisar-error.ts`, `/api/errores`): un vigía
  mira todas las llamadas de la app a `/api/*` y a las acciones del servidor
  y anota las que regresan 500+ o pierden la conexión; además la pantalla de
  "algo se me atoró" y la maleta que no sale (incluido el corte a medias, que
  el servidor no alcanza a escribir). Una vez por minuto por tipo y 30 por
  hora por persona como máximo.
- **Los frenos de cuota y gasto quedan anotados** (`lib/cuotas.ts`): si
  alguien topa todos los días, el tope está bajo.
- Hoy ya se ven: 5 looks que no salieron por "muy pocas prendas" (2
  personas) y 3 dibujos de prenda que fallaron.

## [0.2.378.1] - 2026-10-14 — vetar una prenda ya la quita de verdad

- **El filtro de vetos de prenda no quitaba nada.** Comparaba contra
  `attrs.tipo` y ninguna prenda lo trae (0 de 3044 en producción). Tacones,
  shorts, faldas, vestidos, sandalias, crop tops y gorras sólo los cuidaban el
  prompt y el juez. Ahora compara contra el nombre, por palabra entera (con
  plural, acentos y minifalda/maxivestido), así que "cap" ya no se lleva la
  "sudadera con capucha". Crop tops sólo aplica a tops: el pantalón cropped es
  un largo. La cuña y el stiletto cuentan como tacón (la plataforma plana no), y
  las prendas mitad falda, mitad short caen en los dos vetos: de frente se leen
  como falda y dejan la pierna como un short. Medido sobre las 3044 prendas
  reales: ningún falso positivo; lo único que "cap" deja pasar son capuchas,
  capas y una capibara. Hoy ninguna cuenta tiene un veto de prenda activo, así que ningún
  look actual cambia. Primeros tests del filtro (`lib/vetoes.test.ts`).

## [0.2.378.0] - 2026-10-14 — Actividad resalta lo importante y dice desde qué aparato

Pedido de Roberto: "resaltar las acciones que son más importantes" y "ver
desde qué dispositivo estás". Boceto aprobado antes de construir.

- **Cuatro niveles en el feed** (`nivelDe`, `lib/admin/actividad.ts`): lo que
  buscamos (se puso un look, votó 👍 o 👎, guardó un look, instaló la app) con
  fondo suave y raya negra; usó el producto en negro; rutina en gris; algo
  falló con raya roja. Con leyenda arriba. Un tipo sin nivel sale en gris, y
  un test obliga a decidir el nivel de cada evento con nombre.
- **"solo lo importante"** esconde la rutina: en los últimos 7 días deja 294
  de 1324 líneas (1030 eran rutina).
- **El aparato en cada línea** (celular, compu, tablet). La visita diaria
  guarda ahora el aparato de la primera vuelta del día (`lib/visitas.ts`,
  desde `getProfile` y `/api/visita`); los días anteriores caen al aparato
  del onboarding, que existe desde el 2026-10-01.
- **El porqué del 👎** y el motivo de una generación fallida salen como
  detalle de la línea.
- **Arreglo:** el cargador del admin tiraba el `source` de los looks, así que
  cada espejo salía también como "generó un look".

## [0.2.377.0] - 2026-10-14 — las piezas sugeridas dicen cómo se ven, y se dibujan así

Bloque C de las notas de una maleta real: "la blusa de satén rubí está de
viejita"; "las piezas de viaje no hablan de corte"; "a veces sí se puede
reciclar la imagen compartida, pero otras no debería".

- **La maleta y la cápsula del clóset describen cada pieza** (`visual`: 8-12
  palabras de silueta, tela, largo y el detalle que la hace actual; vacío para
  los básicos). El campo existía y se había quitado el 2026-06-30 porque casi
  duplicaba la salida y la ruta se cortaba a los 60 s. Medido con datos
  reales, mismos insumos: maleta 51 → 62-67 s, cápsula 67-72 → 77-87 s; ~9
  palabras por pieza, 3-5 básicos por lista sin descripción. Ejemplo: "Blusa
  de satén rubí" → "satén fluido, cuello caído, manga recta, caída suelta".
- **Imagen propia cuando la pieza trae descripción** (`catalogKeyDePieza`,
  `lib/capsule-images.ts`): la llave lleva una huella de la descripción, así
  que ya no recibe la imagen genérica de su tipo y color. Los básicos siguen
  reusando la compartida. Costo: ~20 dibujos más por maleta o cápsula nueva.
  La página del viaje busca la imagen por pieza, no por tipo+color.
- **Tope de salida de la maleta 4608 → 6656 tokens.** Al medir, una de tres
  maletas SIN el cambio ya se truncaba ("TRUNCATED_RESPONSE": el viaje no se
  guarda); la más grande medida usaba 4028.
- **"Rearmar mi lista" de la cápsula: 60 → 300 s.** Armar la cápsula ya
  tardaba 65 s de promedio (71 de máximo): con 60 s Vercel la cortaba.
- Al partir un traje en saco y pantalón, la descripción del traje entero no
  se hereda (cada mitad se dibujaría como traje completo).

## [0.2.376.0] - 2026-10-14 — en la maleta puedes decir "tengo uno parecido", "no lo necesito" y "ninguna me va"

Bloque B de las notas de una maleta real (boceto aprobado por Roberto).

- **Etiqueta de función** en las piezas que existen para una tarea: "para
  lluvia", "para nadar", "para frío extremo" (`lib/funcion-prenda.ts`, sale del
  nombre, no de la IA).
- **"···" junto a "ya lo tengo" y "wishlist"** (`components/trip-pieza-opciones.tsx`):
  - *tengo uno parecido*: "¿cómo es el tuyo?" con el nombre ya escrito y
    atajos que lo reescriben respetando el género (hebilla dorada → plateada,
    camisa chocolate → negra; `lib/variante-pieza.ts`), material, o "mejor le
    tomo foto". Se guarda como SUYA y su imagen se dibuja de su descripción,
    no de la sugerida.
  - *lo elijo de mi clóset*: sus prendas que pueden ocupar el lugar, sin IA,
    las del mismo tipo primero.
  - *no lo necesito en este viaje*: la saca de la maleta con motivo
    (`fuera:i`, mismo `dismissed` que la cápsula; no se empaca ni se lista).
  - *no me gusta esta pieza*: motivo y otra pieza ideal en su lugar (el motor
    de cambio de la cápsula, con memoria de lo rechazado en `rech:i`).
- **"Ninguna de las dos me va" en el duelo** sugerida-contra-la-tuya: la hoja
  de motivo de la cápsula con dos motivos de viaje ("no es práctico para
  caminar", "no va con el clima") y texto libre; busca otra suya con ese
  motivo o deja la sugerida en compras. Sirve también para los "parecidos".
- **Todo motivo se guarda**: evento `trip_motivo` (migración 0173, ya
  aplicada: sin ella el insert fallaba por la regla de tipos) y se lee en la
  ficha del admin ("Mocasines · ninguna le va, buscar otra suya · no es
  práctico para caminar") y en el resumen por sesión.
- Arreglado al probarlo: tras "ya lo tengo" sobre una pieza que perdió un
  duelo en la misma sesión, seguía en compras hasta recargar.

## [0.2.375.0] - 2026-10-14 — la maleta respeta su metal, su color y su corte; los sustitutos cumplen la misma función

Notas reales de una usuaria armando una maleta de 27 días (Mineápolis, Seúl,
Kioto, Tokio).

- **El metal que eligió manda.** Contestó "plata" en su quiz (invierno con
  toques de otoño) y la maleta decía "Su metal es ORO, accesorios siempre oro":
  cinturón con hebilla dorada, bolsa con herrajes dorados, "el oro los une". La
  app tenía tres respuestas para ella (quiz plata, perfil "ambos", maleta oro).
  Ahora una sola, `metalDePersona` en `lib/colorimetria.ts`: la respuesta del
  quiz manda, la estación decide sólo si dijo "no sé", y "ambos" no fuerza
  ninguno. La usan la maleta, la cápsula del clóset, el cambio de prenda, el
  perfil, la cartera y el pasaporte. Se borró `seasonMetal` ("la calidez gana").
  Medido con su viaje, 4 maletas por versión con los mismos datos: antes 6-12
  menciones de oro y 0 de plata; ahora 0 de oro y 7-9 de plata. El tamaño de la
  maleta no cambió (28-31 contra 29-32 piezas, 5-6 accesorios en ambas).
- **La maleta recibe cuánto color quiere y cómo le gusta que le quede.** La
  cápsula del clóset ya usaba los acentos y el motor de Hoy el corte; la maleta
  no. Los acentos sólo cuentan si la persona los ELIGIÓ, como en la cápsula.
- **Los sustitutos cumplen la misma función.** Para un "Trench negro
  impermeable" se ofreció un "Blazer estructurado negro" aunque el prompt
  prohibía cruzar de tipo. Ahora la regla va en código antes de la IA
  (`lib/funcion-prenda.ts`, `candidatasPosibles`): misma categoría, misma
  función (lluvia, nadar, frío extremo) y las clases finas del match (largo de
  pierna, clase de accesorio, contexto de uso). Si nada pasa, no se llama a la
  IA. Con su clóset: para el trench ya no hay candidatas; para el cinturón ya no
  aparecen medias ni bufandas.
- **Esmeralda con vino, no en el mismo look.** En la maleta pueden ir las dos;
  en un look va un solo color joya protagonista. Los looks del viaje pasan a
  `viaje-v2` (constante `PROMPT_VIAJE`, antes escrita a mano en dos lugares).

## [0.2.374.2] - 2026-10-14 — crear un viaje ya no se corta a los 60 segundos

- Reporte real: al crear un viaje la app dijo "No pude armar tu maleta" y el
  viaje no se guardó. Vercel cortó `POST /api/trip` a los 60 s justo cuando la
  IA terminaba la cápsula (48 s), antes de compararla con el clóset y guardar.
  Medido: la ruta tarda ~54 s de mediana, o sea que vivía al filo del corte.
  Su `maxDuration` sube a 300 s. No cambia la IA ni el costo.

## [0.2.374.1] - 2026-10-14 — "1 sesión", con acento

- La ficha decía "1 sesion": el plural se armaba pegando "es" y el singular
  quedaba sin acento. Visto en producción al revisar v0.2.374.0.

## [0.2.374.0] - 2026-10-14 — "Qué hizo" se lee por sesión, no renglón por renglón

- La ficha de una persona pintaba un renglón por acción: un usuario real llegó a
  233 renglones (~8,600 px) y el clóset y los looks quedaban al fondo de la
  página. Ahora cada día abre con su resumen por módulo ("Viaje 26 looks · 28
  votos…", "Clóset añadió 51 · borró 29") y una línea por sesión con su
  horario, cuánto duró y qué hizo. Una sesión se corta tras 30 minutos sin
  actividad. El día más reciente va abierto y los demás plegados; el detalle
  de siempre queda detrás de "ver los N momentos". Mockup aprobado por Roberto.
  Lógica pura en `lib/admin/sesiones.ts`, con test.
- Dos etiquetas del feed que mentían, también en Actividad:
  - "pidió el dibujo de una prenda" salía para TODO dibujo. Sólo es suyo el
    que pide con "rehacer imagen" (`forzado`); el resto lo hace la app sola y
    ahora dice "la app dibujó N prendas", en gris. Un remate nuestro de 52
    dibujos parecía 52 decisiones de la persona.
  - Cada espejo salía además como "generó un look". Ya no; y los looks de un
    viaje dicen "generó N looks de viaje".

## [0.2.373.0] - 2026-10-14 — los espejos se ven en el admin, y dicen si eran el look

- El primer espejo de una persona de anuncios no se podía ver: la ficha
  enseñaba el look con "✓ puesto" pero sin la foto (la consulta nunca pedía
  `photo_path`). Ahora la ficha firma y enseña la foto del espejo (🪞), y Hoy
  tiene un panel "Espejos" con los de la semana: foto ampliable, quién, el
  consejo y un enlace a su ficha.
- Cada espejo dice si lo que trae puesto ES el look sugerido o su propia ropa
  (`parecidoConSugerido` en `lib/senal-oro.ts`, con test). Con sombrero de
  stylist: un look es la combinación, así que cuenta como "el look" sólo con
  2 o más prendas y 2/3 de las del look sugerido en las 24 h previas. El caso
  que lo destapó compartía 1 de 3 (una camiseta de tirantes) con un look de
  falda midi generado 8 minutos antes: era su ropa, no el look.
- La línea de Hoy deja de decir "N se pusieron un look" (contaba cada `worn`,
  que hoy sólo escribe el espejo, o sea el mismo número que los fit checks) y
  dice "N espejos, M con el look sugerido". La señal de oro por cercanía y el
  evento `worn` no se tocaron.

## [0.2.372.5] - 2026-10-13 — los looks del viaje usan tus sustitutos

- Reporte real: "al momento de hacer la maleta solo me da 8 looks con las
  mismas 4 prendas, no usa ninguna otra de las que me aparecen". Las prendas
  que eliges a mano para un hueco que faltaba ("me quedo con la mía", guardadas
  como `sub:<i>`) se veían en la maleta pero NUNCA llegaban al armador de
  looks: la ruta tenía su propia copia de la regla sin ellas. En ese viaje (20
  días, 23 prendas, 8 sustitutos) le llegaban 9 prendas con dos pantalones;
  con el arreglo le llegan 16.
- Fuente única `lib/trip-maleta.ts` (`empacablesDelViaje`, `sustitutoDe`),
  usada por la ruta de looks y por la página del viaje, con su test. La misma
  prenda cubriendo dos huecos se empaca una vez. El motor no se tocó.

## [0.2.372.4] - 2026-10-13 — el remate manual ya no le cobra el cupo a nadie

- `scripts/rematar-renders-pendientes.ts` deja sus recibos como
  `render-prenda-remate`: el gasto se ve en el panel, pero no cuenta para el
  cupo de imágenes del día de la persona. La corrida del 2026-10-12 le comió
  52 de sus 120 imágenes a quien acababa de reportar el problema.
  (`renderItemImage` y `extraerPrendaDeFoto` aceptan la etiqueta del recibo.)
- Corregido un razonamiento de v0.2.371.0: el tope de imágenes NO tiene por
  qué ser igual al de fotos. `fotos` cuenta fotos y una foto trae varias
  prendas (99 prendas salieron de 54 fotos); el tope que siente quien carga
  mucho es el de imágenes. Se quitó el test que imponía la igualdad.

## [0.2.372.3] - 2026-10-13 — el visor grande cabe en una laptop

- Visto en producción: en una pantalla de 720 de alto el visor grande se salía
  por arriba y por abajo (cerrar y nombre cortados). La imagen ahora topa
  también por la altura de la ventana, y el visor del admin cierra con Escape.

## [0.2.372.2] - 2026-10-13 — en la ficha, las miniaturas se ven en grande

- Roberto: "a los thumbnails no les puedo picar y verlos grandes, está raro".
  En la ficha de cada persona, el avatar, las prendas del clóset, el render
  de cada look y los cuadritos de sus prendas ahora se pican y abren en
  grande (`Ampliable` en `app/admin/_ui`).
- Reusa el visor de la app (`components/prenda-zoom.tsx`) con una variante
  `grande`: en escritorio la imagen sube de 280 a 480px. En la app no cambia
  nada.

## [0.2.372.1] - 2026-10-13 — la fuga, donde de verdad está

- **El paso por paso de Campañas, en el orden real del flujo.** Desde la
  entrada sin correo (v0.2.345.0) el código se pide dentro del onboarding,
  entre el clóset y el objetivo. La tabla seguía con el orden de antes y
  comparaba "pidieron código" contra los clics: "Entraron" salía en 277% y
  la fuga de las dos campañas activas caía en un paso que no estaba ahí.
  Ahora: landing, botón, entraron, registro, gustos, colores, clóset,
  pidieron código, correo ok, objetivo, primer look. Las cuentas no cambian.
  Con datos de hoy la fuga de Colombia es el botón de la landing (44%) y la
  de México la verificación del correo (47%).
- **"La fuga" sólo se marca cuando dice algo**: en campañas que corren (no en
  las pausadas) y cuando el paso anterior trae al menos 10 personas, el
  mismo umbral que usa el plan. El porcentaje se sigue viendo en todas.

## [0.2.372.0] - 2026-10-13 — el admin, rediseñado

- Roberto, tercera vez en cuatro días: "todo el admin es una mierda, súper
  poco claro, revuelto, el UI asqueroso". Los dos replanteos anteriores
  (10-09 y 10-11) reorganizaron qué iba dónde y conservaron la misma página
  tipo documento: pila de cajas iguales con rótulo gris, un párrafo arriba y
  otro abajo, acordeones cerrados, seis filas de chips, tablas de 14
  columnas. Esta vez se aprobó un mockup en imagen ANTES de escribir código.
- **Cascarón nuevo**: barra lateral fija en escritorio (Leer: Hoy, Campañas,
  Embudo, Retención, Personas · Construir: Taller · Cómo se cuenta), barra de
  arriba en celular, contenido ancho.
- **Kit único** (`app/admin/_ui`): Encabezado, Panel, Fila, Cifra, Quien
  (correo con el dominio apagado y bandera), Lista/Renglon/Chip,
  Tabla/Th/Td/Sub, Filtros (todos en una línea), Pestanas, Vacio. Ninguna
  pantalla declara piezas propias; `chips.tsx` y `pestanas.tsx` se fueron.
- **Cada pantalla contesta su pregunta en la primera vista**: cifras grandes
  arriba y una sola vista principal. Sin acordeones: lo secundario de
  Campañas (paso por paso, objetivos, primera semana, qué las trajo, gasto)
  son pestañas. Cero párrafos explicativos: las definiciones viven en
  **/admin/como-se-cuenta**, una sola vez.
- Hoy, Campañas, Embudo, Retención, Actividad, Lista y la ficha reescritas
  sobre los MISMOS loaders de `lib/admin/*` (ningún número cambia). La ficha
  abre con cuatro cifras (primer look, ropa propia, volvió, último uso),
  checkpoints en vertical y la línea de tiempo al lado. El Taller conserva
  sus herramientas con el diseño viejo a propósito.
- Las reglas del admin quedan en DESIGN.md (sección "Admin").

## [0.2.371.0] - 2026-10-13 — el tope de renders ya no deja el clóset a medias

- Reporte real desde /semana: "no cargan las fotos de mi clóset". Alguien metió
  99 prendas con foto en su primera noche, topó en 40 imágenes limpias, y las
  30 que salieron de fotos de cuerpo entero quedaron como cuadros de color
  mudos: en el clóset y en la semana se leían como fotos rotas.
  - **Tope de renders: 40 → 120** (`lib/cuotas.ts`). El 40 se fijó cuando una
    imagen costaba $0.134; desde Nano Banana 2.1 cuesta $0.033 medidos, así que
    120 cuestan ~$4, menos que los 40 de antes. Es el tope de fotos: nunca se
    pulen más prendas de las que se dejaron entrar (test nuevo lo vigila).
  - **Freno de dinero por persona: $10 → $15** (`TOPE_USD_DIA`, sigue siendo
    variable de entorno). Esa misma persona gastó $10.13 sin nada fuera del
    guion; lo que pesó fue lo que no tiene cuota (cápsula ideal $3.66, viaje).
  - La casilla de una prenda sin imagen en **/semana** enseña su color, no un
    hueco; y en el clóset la prenda que se quedó sin pulir por el tope lo dice:
    "su imagen, mañana".
  - `scripts/rematar-renders-pendientes.ts <correo>`: remata las pendientes de
    una persona sin esperar a que vuelva (con recibo en `ai_calls` a su
    nombre). Corrido para quien reportó.
- **Frenos que explican** (Roberto: "frenos sí, pero con mensajes con
  contexto, no que nada más deje de hacer algo la app"):
  - Cuota propia para los **dibujos de la cápsula ideal** (`ideal`, 40 al
    día = una cápsula entera). No la tenía: era el rubro más caro de ese día
    y topaba contra el freno de dinero con el mensaje genérico.
  - `lib/mensaje-del-freno.ts`: un solo lector del "por hoy ya no" del
    servidor, conectado en las pantallas que lo callaban o lo disfrazaban de
    error: tile de cápsula (lo dice en la franja), precalentado (toast y deja
    de pedir), auto-sanado del clóset (toast), try-on, probador, estilo de
    referencia, cartera, espejo (fit check y "sumar lo que traes"), viaje
    (maleta e itinerario). Antes decían "no pude, inténtalo de nuevo" cuando
    era "por hoy ya; mañana sigo".
  - El mensaje del freno de dinero dice qué pasó y cuándo vuelve, en vez de
    "necesita un respiro, vuelve en un rato" (eran 24 horas).
  - **Los dibujos de prendas desde texto pasan a Nano Banana 2.1** (cápsula
    ideal, prendas descritas sin foto, arquetipos): la mitad de precio
    ($0.033 contra $0.067). Decidido a ciegas con el prompt real
    (`scripts/ab-dibujo-capsula.ts`, 8 pares): 5 empates, 2-1, que con ocho
    pares es empate; el empate a mitad de precio decide.
  - QA de frenos (2026-10-13): tres caminos de IA no tenían NINGUNO —los
    looks de la cápsula (motor), los sustitutos del viaje (81 llamadas de una
    persona en una noche) y el swap al rechazar una prenda de la cápsula—. Ya
    pasan por la cuota de looks o el freno de dinero. Y tres pantallas más
    dicen el mensaje del freno en vez de "no pude": looks de cápsula, looks del
    viaje y try-on de la wishlist.

## [0.2.370.0] - 2026-10-12 — Personas: rápido, con botones y checkpoints

- Roberto: "le pico en Actividad y no funciona el clic". Sí funcionaba, pero
  tardaba 3-5 s sin ninguna señal en pantalla. Tres arreglos de fondo:
  - **Conexión reutilizada** (`lib/db.ts` pasa a un pool): abrir una conexión
    a la base costaba ~1 s, y cada pantalla del admin abría dos o tres. Ahora
    la segunda llamada cuesta lo que la consulta (72 ms contra 1.25 s).
  - **La lista de Personas se suma en la base** (`cargarResumenPersonas`),
    no en memoria con 6,000 filas; y la Actividad trae una ventana (7 días por
    defecto, con 14 / 30 / todo) y pinta de a 300 líneas con "ver más".
  - **Señal al hacer clic**: `app/admin/loading.tsx` enseña "cargando…" en el
    instante del clic mientras el servidor arma la página.
- Las pestañas son botones como los del menú (no un subrayado), y Personas
  abre en Actividad, que es la vista que más se usa; Lista queda al lado.
- La ficha de cada persona abre con **"Hasta dónde llegó"**: los 12
  checkpoints del embudo en una línea de puntos (llenos los que pasó, en rojo
  donde se quedó), y el perfil, el clóset y los looks vienen abiertos, no
  plegados.

## [0.2.369.0] - 2026-10-12 — la prueba A/B: tu primer look con tu ropa

- A la mitad de la gente nueva, en vez de la lista de básicos, el onboarding le
  pide **3 fotos de outfits que usa** (de su carrete) y arma el primer look con
  esa ropa. La otra mitad sigue viendo la lista de siempre. De qué lado cae
  cada quien lo decide su id, una sola vez, y queda en
  `profiles.onboarding_variante` (migración 0172) para comparar en el admin.
- Por qué: desde que hay campaña, quien sube su ropa vuelve (4 de 12) y quien
  no, no (1 de 24); la lista de básicos es un paso caro (2.4 min) y el primer
  look que sale de ella no lo vota casi nadie (7 de 36). La apuesta es que un
  look con SU ropa sí provoque algo. Predicción escrita antes: baja la tasa de
  primer look, suben los votos y los regresos. Se lee en dos semanas, en
  Embudo y Retención con el filtro "onboarding".
- Cómo funciona la variante: colores → correo (subir fotos pide correo) → 3
  fotos → objetivo → primer look. Se piden outfits, no prendas sueltas (una
  foto de outfit trae 3-5 prendas; con 3 fotos salen 9-14). Si con las fotos
  no alcanza para looks distintos, completa con la lista. "No tengo fotos a la
  mano" lleva a la lista. Quien ya subió fotos no vuelve a ver "ahora, con tu
  ropa" después del primer look.
- Apagador: `ONBOARDING_PRUEBA_FOTOS=0` en Vercel deja de asignar la variante
  a la gente nueva.
- Admin: Embudo y Retención filtran por onboarding (lista / 3 fotos); Hoy
  marca "3 fotos" en quién llegó; las 3 fotos cuentan como el escalón de las
  prendas en el embudo.

## [0.2.368.0] - 2026-10-11 — Hoy y Campañas, vistos en pantalla

- Primera vez que el admin replanteado se miró en el navegador (hasta aquí se
  había verificado sólo con números). De lo que se vio:
- **Hoy:** una caja de veredicto que dice en palabras si el experimento va
  ("Todavía no se sabe: faltan 3 primeros looks y 3 regresos…") con dos barras
  de avance (muestra 27 de 30, regresos 3 de 6); pesos y dólares rotulados
  (antes "$123" junto a "$0.75" sin decir cuál era cuál); una gráfica de los
  últimos 14 días (primeros looks y regresos por día); "Lo que dicen" (👍, 👎,
  se lo pusieron, reportes de la semana); y "Quién llegó" con nombre sólo a
  quien llegó a su primer look: las demás, resumidas por la pantalla donde se
  quedaron (eran 21 renglones de "(sin correo todavía)").
- **Campañas:** la columna "Volvieron" decía "0 de 1" para app-neutra aunque
  su persona ya había vuelto dos veces: sólo contaba semanas cerradas. Ahora
  cuenta como el criterio de paro (quien llegó a su primer look y ya volvió,
  aunque su semana siga abierta), así que la suma de la columna y Hoy dicen
  el mismo número. Las campañas sin gasto en 3 días van plegadas como
  pausadas; "Se lo pusieron" (siempre 0) sale de la tabla; MXN y US$
  rotulados; en el celular, una tarjeta por campaña en vez de la tabla.
- **Retención:** abre con quien llegó a su primer look (el universo del
  criterio de paro); antes abría con decenas de borradores que nunca llegaron
  a nada. Hay un chip para ver a todas. Los cuadros dicen "4 de 32" en grande
  y el porcentaje en chico: con muestras de 6 o de 2, un "0%" en grande engaña.
- Gráficas sin librería en `app/admin/_compartido/graficas.tsx`.

## [0.2.367.0] - 2026-10-10 — volver a una pestaña abierta cuenta como volver

- Arreglo de medición: la visita del día se anotaba sólo cuando el servidor
  pintaba una pantalla. En el celular, volver a una pestaña que se dejó
  abierta no recarga nada (el navegador enseña la página que ya tenía y sólo
  renueva la sesión), así que esos regresos no se contaban. En la primera
  semana de octubre se perdieron 3 de 8: su última visita se quedó en su
  primer día aunque la sesión se renovó 1 a 3 días después.
- Ahora la página avisa al servidor (`/api/visita`) cuando vuelve a estar a la
  vista en otro día de la Ciudad de México, o cuando el navegador la restaura
  con "atrás". El mismo día no manda nada; el candado de una visita al día
  sigue siendo el de `registrarVisita`. El modo "ver como" no cuenta.
- Arreglo del replanteo del admin (v0.2.363.0–0.2.366.0): el test que vigila
  que el menú no apunte a pantallas inexistentes (`lib/contrato-admin-nav.test.ts`)
  quedó roto un día porque se corrieron sólo los tests del admin. Ahora mira
  las tres puertas (menú, índice del Taller, pestañas) y declara las dos rutas
  viejas que redirigen.

## [0.2.366.0] - 2026-10-09 — el admin replanteado (4 de 4): Personas

- **Personas** une la lista y la actividad como dos pestañas. La lista
  (`/admin/usuarios`) trae dos columnas nuevas con las mismas definiciones que
  Campañas y Retención: "Llegó por" (la campaña o la fuente) y "Volvió" (sí /
  no / en su semana), con filtros "Volvieron" y "De anuncios". "Onb." pasa a
  "1er look".
- La ficha de cada persona abre con lo que se pregunta de alguien: bandera y
  correo, por dónde llegó, cuándo empezó, país y aparato, y cuatro chips
  (primer look y en cuánto, prendas con foto, cuántas veces volvió y qué días,
  último uso). Debajo, la **línea de tiempo** agrupada por día desde que
  empezó (día 0, 1, 2…) con la marca "volvió" en cada regreso. El perfil, el
  clóset y los looks quedan plegados con su resumen en el título.
- Con esto cierra el replanteo: Hoy · Campañas · Embudo y retención · Personas
  · Taller.

## [0.2.365.0] - 2026-10-09 — el admin replanteado (3 de 4): Embudo y retención

- Embudo y Retención son dos pestañas de una misma sección, con los mismos
  periodos (últimos 14, 30 o 60 días) y los mismos filtros de origen y país;
  cambiar de pestaña conserva los filtros.

## [0.2.364.0] - 2026-10-09 — el admin replanteado (2 de 4): Campañas

- **Campañas** (`/admin/campanas`) une Campaña y Adquisición, que contestaban
  la misma pregunta (¿sirven los anuncios?) en dos pantallas. Arriba, el
  criterio de paro en una frase y una tabla corta por campaña con lo que
  decide: gasto, entraron, primer look, costo por primer look, volvieron, se
  lo pusieron, IA. Las filas sin anuncio quedan al final como fondo.
- Lo demás va plegado debajo: objetivos del plan, uso en la primera semana
  (con avatar, aparato y app instalada), el embudo paso por paso, lo que dicen
  que las trajo, y la captura del gasto.
- El mazo de swipes pasa al Taller (`/admin/mazo`): es una pregunta de
  construir el onboarding, no de leer la campaña. "Últimas 30 cuentas" se va:
  Hoy enseña quién llegó y Personas la lista completa.
- Las rutas viejas (`/admin/campana`, `/admin/adquisicion`) redirigen.

## [0.2.363.0] - 2026-10-09 — el admin replanteado (1 de 4): Hoy, el menú y el Taller

- Roberto pidió repensar el admin desde cero ("lo veo complejo, todo all over
  the place"). Diagnóstico: 17 pantallas nacidas una por una, la misma pregunta
  en cuatro o cinco lugares con nombres distintos, y el Dashboard de junio. El
  menú pasa de 17 entradas en 3 grupos a 5, una por pregunta: Hoy (¿cómo va?),
  Campañas (¿sirven los anuncios?), Embudo y retención (¿dónde se pierden y
  quién vuelve?), Personas (¿quién es cada quien y qué hace?) y Taller.
- **Hoy** sustituye al Dashboard: los números del plan (primeros looks de
  anuncios, quién volvió, costo por primer look, gasto de IA de ayer), el
  criterio de paro en una frase, qué pasó hoy y ayer, quién volvió y quién
  llegó (con bandera, hasta dónde llegó y de dónde vino). Es el correo de las 8
  como página y comparte sus definiciones (`lib/admin/hoy.ts`). Las alarmas de
  "una señal dejó de llegar" sólo aparecen cuando alguna está mal.
- **Taller** agrupa las 10 herramientas de construir (IA, Comparador, Evales,
  Destilador, Recetas, Cápsulas, Catálogo, Básicos, Looks, Limpieza) y las
  Invitaciones, que ya no se usan. Nada se borra; se aparta.
- Las fases que siguen: Campañas (unir Campaña y Adquisición), Embudo y
  retención en una sección, y Personas (lista + actividad + ficha con la línea
  de tiempo primero).

## [0.2.362.0] - 2026-10-09 — la tabla de retención

- Pantalla nueva en el admin, **Retención** (`/admin/retencion`): una fila por
  persona y una columna por día desde que empezó (0 a 14), con el cuadro
  relleno los días que entró. Arriba, el porcentaje que vuelve el día 1, 2, 3,
  7 y 14, y el que vuelve en su primera semana.
- Mismo criterio de "volver" que el plan (otro día de la Ciudad de México y al
  menos 4 horas después de empezar). Los porcentajes sólo cuentan a quien ya
  vivió ese día completo, para que la gente recién llegada no hunda la curva.
- Filtros por periodo, origen y país, y "sólo las que volvieron". Los filtros
  de origen y país ahora son los mismos en el embudo y en la retención
  (`lib/admin/filtro-personas.ts`).

## [0.2.361.0] - 2026-10-09 — el admin y el freno de gasto leen todas las filas

- Arreglo: Supabase devuelve como mucho 1000 filas por consulta y no avisa.
  Con events (2129) e items (2319) por encima de eso, la actividad del admin
  dejaba de enseñar lo más reciente, la tabla de usuarias contaba clósets y
  última actividad de menos, y el "activos 7 días" del dashboard se topaba en
  1000 eventos. Lo destapó el filtro de borradores vacíos de v0.2.360.0:
  personas reales sin correo cuyos eventos quedaban fuera parecían vacías y
  se escondían (46 en vez de 13).
- Ahora esas consultas piden de mil en mil hasta traer todo
  (`lib/todas-las-filas.ts`), y si una página falla la pantalla truena en vez
  de contar de menos.
- Lo mismo en el freno global de gasto de IA (`gastoGlobal` en
  `lib/cuotas.ts`): un día de pico con más de 1000 llamadas habría sumado sólo
  las primeras mil y el freno no habría saltado.

## [0.2.360.0] - 2026-10-09 — el embudo por pasos, quién volvió y el botón que avisa

- El botón "Armar mi primer look" de la landing dice "Abriendo…" al primer
  toque y no acepta otro. Sin señal, una persona con conexión lenta lo tocó
  13 veces en 20 segundos y cada toque abrió un borrador nuevo.
- La actividad del admin:
  - marca "volvió · a los N días" en el primer momento de cada día de regreso
    (mismo criterio que el correo de las 8: otro día y 4 horas después; hasta
    4 semanas; sin cuentas de admin ni de prueba);
  - dice de dónde llegó cada alta (campaña y fuente, o lo que contestó);
  - esconde los borradores vacíos (tocaron el botón y nunca abrieron el
    onboarding) y dice cuántos escondió.
- Pantalla nueva en el admin, **Embudo** (`/admin/embudo`): los 12 pasos del
  onboarding hasta "volvió otro día", con cuántas personas llegan a cada uno,
  cuánto tardan desde el anterior (mediana), quién se quedó en cada pantalla
  (con enlace a su ficha) y la mayor fuga marcada. Filtros por periodo, origen
  (campaña, anuncios, sin anuncio) y país. Arriba: visitas a la landing y
  tiempo al primer look contra la promesa de 2 minutos.

## [0.2.359.0] - 2026-10-09 — la bandera de cada quien en el admin

- La actividad y la tabla de usuarios del admin enseñan la bandera del país
  de cada persona junto a su correo (al pasar el cursor, el nombre del país).
  Con Colombia y México corriendo a la vez, se ve de un vistazo de dónde es
  cada alta.
- Sale del país que ya se guardaba desde v0.2.352.0; las cuentas anteriores
  al 2026-10-06 y los borradores que nunca abrieron el onboarding no tienen
  dato y quedan sin bandera (en la actividad, con el hueco para que los
  correos sigan alineados).

## [0.2.358.0] - 2026-10-08 — tu primer look ya no te manda al avatar

- En la pantalla del primer look, sin avatar, el botón principal deja de ser
  "crea tu avatar para verte" y pasa a ser "entrar a la app" (que lleva a
  subir tu ropa). El avatar queda como enlace chico debajo, con lo que tarda
  (~3 min).
- Por qué: 14 de 25 personas entraban al avatar en su primera media hora, 6 lo
  abandonaban y 5 de esas 6 se iban de la app en ese momento. Era la mayor
  fuga después del primer look y tapaba la acción que más importa.
- El avatar se sigue ofreciendo en Inicio ("qué sigue") y como botón principal
  en el look de cada día. Con avatar, "verme con este look" no cambia.

## [0.2.357.0] - 2026-10-08 — el avatar dice por qué no salió

- El tope diario de avatares sube de 5 a 10. Un avatar completo sin ajustes ya
  gasta 3 dibujos (cara, cuerpo y la hoja de 3 vistas), y el redibujo
  automático de una cara que no se parece cuenta doble: con dos ajustes al
  retrato una usuaria se quedó sin avatar y sin poder reintentar. El tope de
  $10 por persona al día sigue por encima del peor caso.
- La pantalla de error del avatar deja de decir "No pude generar tu avatar"
  para todo (`lib/avatar-fallo.ts`). Ahora distingue el límite del día (sin
  botón de reintentar, que chocaría con el mismo tope), el filtro de Google
  por la foto (ofrece cambiarla), una falla pasajera del dibujo, un corte de
  conexión y una falla al guardar.
- Si falló un ajuste o un redibujo, se puede volver al retrato o al cuerpo que
  ya estaba dibujado; antes la única salida lo tiraba.
- Si falla el guardado, el botón guarda otra vez sin volver a dibujar (antes
  redibujaba y gastaba un intento del tope), y un corte de red al subir ya no
  deja la pantalla de "guardando" girando para siempre.
- Reintentar un ajuste al retrato repite ese ajuste en vez de redibujar la
  cara desde cero.

## [0.2.356.0] - 2026-10-07 — los correos internos llegan con formato

- La alarma de la IA y el aviso de un reporte de usuaria dejan de llegar como
  texto plano: usan el mismo sobre que el resumen de las 8
  (`lib/admin/correo-interno.ts`), con membrete, cada aviso en su bloque con su
  color (rojo si alguien está atorado o la IA falla, ocre si es gasto) y un
  botón al panel.
- Las alarmas de una persona traen el enlace directo a su ficha del admin, y
  el reporte también. El resumen de las 8 se movió al sobre compartido sin
  cambiar cómo se ve.

## [0.2.355.0] - 2026-10-07 — la ropa se dibuja con Nano Banana 2.1

- Dibujar una prenda desde tu foto y vestir tu avatar con un look pasan de
  Nano Banana Pro a Nano Banana 2.1 (`GEMINI_MODEL_ROPA` en
  `lib/gemini-imagen.ts`). Cuesta la cuarta parte ($0.0336 contra $0.134 por
  imagen) y tarda menos (13.5 s contra 20 s).
- Decidido a ciegas: tres rondas, 26 casos con los prompts reales, ropa de
  hombre y de mujer (tul, estampados, punto, lino, escudos). Pro no ganó
  ningún caso y falló dos veces por tiempo; 2.1 ganó los 4 donde hubo
  diferencia y en los otros 22 se veían igual.
- El avatar, la foto de destino y el probador de la wishlist siguen en Pro:
  no entraron en la prueba. Un test exige que todo modelo de imagen en uso
  tenga precio, para que el gasto del panel no se quede corto.

## [0.2.354.0] - 2026-10-07 — después del primer look, tu ropa

- Al tocar "entrar a la app" tras el primer look aparece una pantalla nueva,
  una sola vez: "ahora, con tu ropa". Pide UNA foto de cuerpo entero del
  carrete (el carrete ya separa las 3-4 prendas que traes puestas) y, al
  terminar, en vez de "ver mi clóset" ofrece "armar un look con esto": un look
  anclado en una de esas prendas (la de arriba; el vestido si hay; nunca el
  outfit entero, que devolvería tu propia foto). "Ahora no" lleva a la app.
- Nació de la primera semana de anuncios: de 15 personas con primer look, 3
  subieron ropa y las 2 únicas que volvieron fueron de esas 3. No se sabe si
  subir ropa causa volver; la regla escrita antes de prenderla: si de las ~15
  siguientes al menos la mitad sube su foto el primer día, se queda; si siguen
  siendo 2 o 3, se quita (`lib/tu-ropa.ts`).
- Se salta sola si ya tienes fotos propias o ya la viste. Vive fuera de la
  zona con etiquetas de publicidad: el wow sale hacia ella igual que salía a
  /hoy. El carrete gana un modo de una foto (`unaFoto`), apertura directa
  (`elegir`) y un cierre configurable (`alTerminar`).

## [0.2.353.1] - 2026-10-06 — el país y el aparato sobreviven al dejar el correo

- Quien empieza sin correo arranca en un borrador; al verificar su correo, el
  avance pasa a la cuenta (`lib/borrador-adoptar.ts`). País, estado y aparato
  se escriben al arrancar, o sea en el borrador, y no estaban en lo que se
  copia: se perdían justo en el camino por el que entra casi todo el mundo.
  Cazado con la primera cuenta que entró así tras v0.2.352.0.
- Un test lee la primera pantalla del onboarding y exige que cada columna que
  escribe en el perfil se copie al adoptar, para que la próxima no se pierda.

## [0.2.353.0] - 2026-10-06 — el correo de las 8 grita cuando alguien vuelve

- Arriba de todo, una sección "volvieron ayer": quién, de dónde llegó, a los
  cuántos días, si es la primera vez y si suma al criterio de paro (de
  anuncios, con primer look y dentro de su semana). Si alguien volvió, el
  asunto lo dice antes que el gasto. Nació de que el primer regreso de una
  persona de campaña, sin ningún correo de por medio, pasó un día entero
  escondido en una cifra "1/6".
- "Volvió" es exactamente lo que cuenta el criterio (`quienesVolvieron` en
  `lib/admin/campana.ts` usa los mismos días de actividad), así que la lista y
  el número no se pueden contradecir. Van también las orgánicas: volver
  siempre es noticia.

## [0.2.352.0] - 2026-10-06 — de qué país y con qué aparato entra cada cuenta

- Cada cuenta nueva guarda, una sola vez al arrancar, su país (y su estado si
  es México) y si entró por celular, tablet o computadora. El país sale de los
  encabezados que Vercel deduce de la conexión (`lib/lugar.ts`); la IP no se
  guarda. Columnas nuevas en `profiles` (migración 0171), que también reciben el
  aparato que desde el 2026-10-01 vivía escondido en un evento.
- La ficha de cada usuaria en el admin enseña de dónde llegó, el aparato y el
  país. El panel de campaña y el correo de las 8 suman una línea "por país" y
  el país en cada persona nueva. Nació de una cuenta con correo que parecía de
  fuera de México, sin forma de comprobarlo.
- Las cuentas viejas se quedan sin país (y sin aparato las de antes del
  2026-10-01). Se intentó rellenarlas desde las sesiones de Supabase y no
  sirve: el login lo hace nuestro servidor, así que esas sesiones guardan la
  IP de Vercel y "node" como navegador, no los de la persona.
- El aviso de privacidad dice ahora qué país y aparato guardamos.

## [0.2.351.0] - 2026-10-05 — la landing sigue al anuncio que tocaste

- Quien llega de un anuncio de Instagram ve arriba el título de ESE anuncio
  (maleta, salgo igual, la etiqueta, jeans) en vez del título genérico; lo
  demás de la página no cambia. Nació de la primera mañana de Instagram: 42
  personas llegaron y 1 tocó "Armar mi primer look" (2%), contra 5 de 8 en la
  campaña de Google que busca una app. Quien tocaba el video de la maleta caía
  en un título que hablaba de otra cosa.
- La llave es el utm_campaign sin el prefijo del canal (`lib/landing-anuncio.ts`),
  así que TikTok hereda los títulos. Google, orgánico y lo desconocido ven el de
  siempre. Se mide con las marcas del embudo por campaña, antes y después.

## [0.2.350.0] - 2026-10-05 — todo el gasto de IA deja recibo, y Sonnet cuesta lo que cuesta

- **Los trece caminos que llamaban a Claude directo ya dejan recibo**: armar,
  cambiar y cruzar los esenciales (incluida la llamada de Opus, la más cara),
  la maleta, los outfits y el juez del viaje, sustitutos, itinerario,
  arquetipo, preguntas de estilo, encaje del ancla, silueta, estilo de
  referencia y el juez del avatar. Antes no aparecían en el panel ni en el
  correo, y no contaban para los topes por persona. No se tocó cómo le hablan
  al modelo: `medirAnthropic()` (`lib/recibos.ts`) envuelve la misma llamada y
  lee los tokens de `usage` (los de caché, con su tarifa). La lista de caminos
  sin medir del panel quedó vacía.
- **Sonnet 5 cuesta $2/$10, no $3/$15.** El aumento anunciado para el 1 de
  septiembre no ocurrió y la tabla de precios lo seguía aplicando: cada recibo
  de Sonnet desde entonces salió 1.5× caro.
- **Tope antes del correo**: el arquetipo y las preguntas de estilo corren en
  el onboarding, antes de que la persona deje su correo, y ningún tope las
  frenaba. Ahora van hasta 5 veces al día por cuenta (`cabeAntesDelCorreo`); al
  toparlo caen a lo mismo que si la IA fallara (nombre neutro, preguntas fijas).

## [0.2.349.0] - 2026-10-05 — los topes de gasto ahora sí frenan, y subir ropa nunca se corta

- **Los topes por persona no aplicaban a nadie.** `lib/cuotas.ts` cuenta los
  recibos de IA de la persona con su sesión, y la base sólo dejaba leer esos
  recibos a admins: para cualquier cuenta normal la cuenta daba cero. Salió a la
  luz cuando una cuenta nueva gastó ~$19 en una tarde con el tope en $5.
  Migración 0169: cada quien lee sus propios recibos.
- **Tope de imágenes limpias: 40 al día por persona** (recurso `renders`). La
  imagen limpia de cada prenda es lo que cuesta del alta por foto ($0.134, contra
  $0.001 de leer la foto), y el tope de fotos contaba lecturas. Al tocarlo, subir
  ropa NO se corta: la prenda entra al clóset, sirve para armar looks, y su
  imagen se pule cuando la persona vuelve a su clóset
  (`lib/renders-pendientes.ts`). Si de la foto salió una sola prenda, mientras
  tanto se ve con su foto; si salieron varias, con su color.
- **Aviso del día siguiente**: cuando ya hay cupo, un correo de "ya puedo seguir
  con tu clóset" (uno por tanda, de 9 a 21 h; cron cada hora, migración 0170).
- **Freno global que bloquea**: al llegar la IA de toda la app a $40 en 24 horas
  se pausan las imágenes de todos (`lib/freno-imagenes.ts`); looks y lectura de
  fotos siguen. Antes el tope global ($25) sólo mandaba un correo.
- **Aviso por persona**: la vigilancia avisa en la hora en que una cuenta cruza
  $5 en 24 horas.
- **Huecos tapados**: `/api/render-item` (rehacer imagen, auto-sanado) y
  `/api/render-ideal` (imágenes de esenciales) no tenían ningún tope; armar,
  regenerar y cruzar los esenciales (Opus) tampoco. El tope de dinero por persona
  sube de $5 a $10 para quedar por encima de agotar las cinco cuotas.

## [0.2.348.0] - 2026-10-04 — el gasto de Instagram llega solo

- Cada mañana, antes del correo de las 8, stailist le pregunta a la API de
  Marketing de Meta cuánto gastó, cuántas veces se vio y cuántos clics al
  enlace tuvo cada anuncio en los últimos 7 días, y lo guarda en
  `campana_gasto` junto a lo de Google. El nombre de cada anuncio es su
  `utm_campaign` (`ig-etiqueta`, `ig-jeans`…), así que cae en su campaña del
  panel sin capturar nada a mano.
- Clics = los que abren el enlace (`inline_link_clicks`), no los likes ni los
  toques al perfil que Meta también llama "clics": así el CTR se puede poner
  junto al de Google. Registros van vacíos: Meta no los sabe (no hay píxel).
- Token de solo lectura (`ads_read`, usuario del sistema con "Ver
  rendimiento"). Va en un encabezado, nunca en la URL, y ningún mensaje de
  error lo incluye. Variables nuevas: `META_ADS_TOKEN` y `META_AD_ACCOUNT_ID`.
- Si Meta falla, el correo sale igual y lo dice arriba, en una sección nueva
  de avisos. `/api/cron/gasto-meta` jala el gasto a mano sin mandar el correo.
- El guardado del gasto automático vive en `lib/admin/gasto-guardar.ts`, compartido
  por el script de Google y la consulta a Meta.

## [0.2.347.0] - 2026-10-04 — el correo diario con formato, y el embudo antes de la cuenta

- El correo de las 8 am deja de ser texto en un `<pre>`. Ahora tiene cuatro
  cifras arriba (cuentas nuevas, primer look, gasto de IA y cuántos volvieron),
  el criterio de paro en una card negra con su barra, una ficha por persona
  nueva, una tarjeta por campaña con su embudo (clics, entraron, primer look,
  volvieron) y los objetivos del plan con su estado en color. Usa el membrete
  de los otros correos (`lib/email-marca.ts`). El texto sigue saliendo como
  alternativa del mismo correo.
- Nuevo `lib/admin/campana-correo.ts` (funciones puras, con tests). Todo lo que
  viene de la base se escapa.
- **El embudo antes de la cuenta** (migración 0168, `lib/embudo-marcas.ts`):
  cuántos navegadores abrieron la landing, cuántos tocaron "Armar mi primer
  look", cuántos llegaron a la pantalla del correo y cuántos verificaron ahí,
  por campaña y día. Nació de los 17 clics con 0 personas del 3 de octubre, que
  no se podían explicar. Sólo contadores sin datos personales: la landing manda
  un id aleatorio del navegador (respeta el botón de /privacidad y el GPC), y
  los demás pasos los marca el servidor con el id del borrador. Cada quien
  cuenta una vez por paso, y las marcas sobreviven al borrado de los borradores.
  Las campañas que empiezan con "prueba" no cuentan.
- **El avatar, paso por paso**: cuántas cuentas generaron la cara, el cuerpo y
  cuántas lo guardaron (de una usuaria nueva que lo intentó tres veces y se fue).
- Las dos cosas salen en `/admin/campana` y en el correo diario.
- **El gasto de Google Ads llega solo**: un script dentro de la cuenta de Ads
  (`docs/google-ads-script-gasto.js`) manda cada mañana impresiones, clics,
  costo y conversiones de los últimos 7 días a `/api/campana/gasto`, protegido
  con `GASTO_ADS_SECRET`. Escribe en la misma tabla que la captura a mano. Se
  descartó la API de Google Ads: pedía un token que Google aprueba a mano, un
  proyecto de Google Cloud y una llave que caduca.
- **Las horas del admin, en hora de la Ciudad de México.** El servidor corre
  en UTC: `/admin/actividad` mostraba las horas 6 adelantadas y partía los días
  a las 6 pm; IA, evales, acceso, comparador, cápsulas y el detalle de usuario
  formateaban sin zona. Ahora todo usa `America/Mexico_City` (nuevo
  `horaEnZona`).
- `campanasParaCorreo`: el correo ya no lista campañas sin clics, sin gasto y
  sin nadie adentro (salía `prueba-borrador`, una etiqueta de pruebas).

## [0.2.346.0] - 2026-10-03 — la landing de hombre enseña la app y el swipe cabe en Instagram

- En la versión de hombre, la tarjeta "un ejemplo real" del hero ahora es un
  video de 26 s grabado en la app: le dice el plan, revisa el clima, busca en el
  clóset, arma el look y se lo enseña puesto. Pesa 450 KB. Primero pinta el
  póster (22 KB) y el video se pide cuando la página terminó de cargar, así que
  la primera imagen sigue tardando lo mismo. Con "reducir movimiento" no
  arranca solo.
- Por qué: el 2026-10-03, las ~15 visitas de Google Ads se fueron en 0-14 s sin
  tocar nada, y la foto fija no decía qué hace la app.
- La versión de mujer no cambia (el demo está grabado con un clóset de hombre).
- `proxy.ts` deja pasar los `.mp4` sin sesión, igual que las imágenes: si no,
  el video llegaba redirigido a `/login` y se quedaba en blanco.
- Swipe del onboarding ("¿te gusta o no?"): dentro del navegador de Instagram
  (iPhone 17, ~402×637 útiles) los botones quedaban 70 pt debajo de la
  pantalla. Ahora la carta se encoge con el alto disponible (conserva el 3:4) y
  los botones, el contador y el link de salida caben sin scroll. Cada botón
  lleva su dirección debajo ("← no va" / "me gusta →") y el texto de arriba
  dice el gesto en dos líneas. Escritorio sin cambios.

## [0.2.345.0] - 2026-10-02 — empezar sin registrarse: el correo se pide antes del primer look

- Con `NEXT_PUBLIC_ENTRADA_SIN_CORREO=1`, "Armar mi primer look" ya no manda a
  `/login`: abre un **borrador** (sesión anónima de Supabase) y entra directo al
  onboarding. El correo y su código se piden en `/onboarding/correo`, justo antes
  de armar el primer look, cuando la persona ya eligió estilo, colores y básicos.
- Al verificar el código, lo que el borrador contestó pasa a la cuenta de ese
  correo (`lib/borrador-adoptar.ts`). Si el correo ya tenía cuenta, la persona
  entra a su cuenta y el borrador se descarta. Se verifica con el login de
  siempre, así que salen las plantillas de correo que ya existían.
- Sin correo no hay app: las rutas de IA rechazan al borrador, Storage no le
  deja subir nada (migración 0167) y no puede pasar del paso 3.
- La landing gana una puerta aparte para quien ya tiene cuenta.
- Paneles: "usuarias" y la lista de usuarios cuentan sólo cuentas con correo;
  el embudo de campaña y el correo diario sí muestran a los borradores, como
  "(sin correo todavía)" y con el paso donde se quedaron.
- La limpieza nocturna borra los borradores con más de 7 días.
- Con el interruptor apagado no cambia nada: la landing sigue yendo a `/login`.
- **El checklist pide dos de arriba, dos de abajo y zapatos** (antes, una de cada
  una). Con el mínimo anterior sólo existía una combinación y el motor, que
  entrega 2-3 looks, fallaba con "el stylist está ocupado" al final del
  onboarding. El servidor exige lo mismo.

## [0.2.344.2] - 2026-10-02 — sin correo verificado no hay IA

- Las rutas de IA rechazan a una sesión anónima (`lib/cuotas.ts`). Es el
  candado previo a permitir cuentas anónimas en Supabase: los topes de gasto
  son por cuenta, y sin esto quien creara cuentas anónimas en serie estrenaría
  cuota en cada una.

## [0.2.344.1] - 2026-10-02 — la alarma de señales ignora las cuentas de prueba

- El aviso "una señal dejó de llegar" del dashboard contaba también los
  eventos de las cuentas `@stailist.app`. Recorrer el onboarding con la cuenta
  de prueba lo ponía en rojo ("30% llega") con el vínculo real sano (3 de 3).

## [0.2.344.0] - 2026-10-01 — la biblioteca compartida de imágenes la escribe sólo el servidor

- Los depósitos públicos `catalog` y `destinos` y sus tablas (`catalog_renders`,
  `destino_imagenes`) guardan imágenes que ven todas las personas, y cualquier
  cuenta podía escribir en ellos por su cuenta: subir archivos, sobrescribir la
  foto de un destino o registrar una imagen falsa para una prenda aún no
  generada. Ahora esas escrituras las hace el servidor desde
  `lib/supabase/biblioteca-compartida.ts`.
- Es una excepción consciente a "la llave de servicio sólo en la limpieza
  nocturna": el módulo no deja salir el cliente, cada función escribe en un
  depósito y una tabla fijos, y el nombre del archivo se valida.
  `lib/contrato-llave-servicio.test.ts` fija quién puede importarlo.
- Migración 0166 (quita los seis permisos de escritura a las cuentas): se
  aplica DESPUÉS de este deploy.
- Migración 0165 (ya aplicada): sin acceso externo a `is_email_allowed` ni a
  `join_waitlist`.

## [0.2.343.0] - 2026-10-01 — las pestañas del clóset, en el orden en que avanzas

- En el checklist de básicos las pestañas van ahora Arriba · Abajo · Zapatos y
  después las opcionales (Vestidos · Sacos · Trajes · Abrigos), que es el orden
  en que el botón te lleva. Antes el botón brincaba de "Arriba" a "Abajo" por
  encima de Sacos y Trajes y parecía que se los saltaba.
- El correo de cuenta nueva cambia su asunto a "Tu código para entrar a
  Stailist": "Bienvenida a Stailist" le hablaba en femenino a quien llega de la
  campaña de hombres. (La plantilla se aplica en Supabase, no con el deploy.)

## [0.2.342.0] - 2026-10-01 — el correo diario dice quién llegó y desde qué aparato

- El correo de las 8 am trae **Quién llegó ayer**: un renglón por cuenta nueva
  con su campaña de origen (y lo que contestó en "¿cómo nos conociste?"), el
  aparato, dónde se quedó en palabras ("se quedó en el clóset", "llegó a su
  primer look") y cuántas prendas tiene, con cuántas de foto propia.
- **Por aparato**: cuentas de anuncios que arrancaron en computadora, celular o
  tablet y cuántas llegaron a su primer look. En el correo y en
  `/admin/campana`. Es la pregunta por la que las campañas incluyen
  computadoras.
- El aparato se guarda como una palabra en el evento `onboarding_started`
  (`lib/dispositivo.ts`); no se guarda el user-agent ni hizo falta migración.
  Sólo cuenta del 2026-10-01 en adelante: lo anterior sale como "sin dato".

## [0.2.341.0] - 2026-10-01 — el onboarding, también para computadora

- De 1024 px de ancho para arriba el onboarding deja de ser la columna del
  teléfono. Las pantallas que enseñan fotos usan el ancho: swipes (texto a la
  izquierda, carta más grande a la derecha), pares de corte (fotos grandes),
  acentos (tres opciones lado a lado, sin scroll), checklist de básicos (6 por
  fila: de 2,828 px de scroll a 1,048) y los tres primeros looks en fila, con
  sus prendas en 2×2 para que se vean grandes.
- Las pantallas de pregunta quedan en una columna centrada, con el botón junto
  al contenido en vez de pegado al piso del monitor.
- **Flechas del teclado**: ← no va / → me gusta en los swipes, y ← → para
  elegir en los pares de corte. El aviso sólo se pinta en pantalla ancha.
- En teléfono no cambia nada. `SwipeDeck` y `AcentosGrid`, que también usa el
  Perfil, reciben el ancho por un prop opt-in (`ancho`).
- DESIGN.md y `docs/designs/desktop-full.md` actualizados: este patrón
  sustituye a "onboarding = columna enmarcada".

## [0.2.340.0] - 2026-09-29 — los objetivos del plan P-03, al lado de lo que pasa

- `/admin/campana` tiene arriba del embudo la tabla **Objetivos del plan P-03**:
  cada objetivo que el plan escribió antes de gastar, junto a su número real y
  un estado en palabras (va bien, vigilar, alarma, faltan datos). El color sólo
  acompaña. Objetivos: el criterio de paro (6 de las primeras 30 vuelven),
  registro → primer look, costo por registro, CTR y costo por primer look por
  canal (con la regla de apagar un canal) y el gasto contra el tope de 13,500
  MXN con proyección al ritmo del día. Lógica pura y umbrales en un solo lugar:
  `lib/admin/objetivos.ts`, con test.
- Bloque **Uso en su primera semana** para la gente de anuncios con primer
  look: cuántos subieron ropa propia (prendas de foto, no los básicos), looks
  por persona y qué módulos usaron (viaje, cápsula, prueba puesta, fit check,
  look por adelantado). Sin meta a propósito: la primera semana fija la
  referencia.
- El correo de las 8 am trae los mismos objetivos y el uso.
- La captura diaria acepta **impresiones** (migración 0164, columna opcional,
  ya aplicada) para calcular el CTR, y ya no dice sólo "Google Ads": sirve para
  Meta y TikTok. Un gasto sin nadie adentro toma el canal del nombre de la
  campaña: `ig-…` Instagram, `tt-…` TikTok, lo demás Google.
- Verificado contra la base real con consultas de sólo lectura: la carga, la
  consulta de uso sobre ocho cuentas recientes y el texto del correo.

## [0.2.339.2] - 2026-09-24 — la firma "Hecho con raicode.ai"

- La pastilla de raicode (`components/firma-raicode.tsx`), tal cual la entrega
  raicode, con `utm_campaign=stailist`. Va en el pie de la landing, en el login,
  en el pie de privacidad y términos, y al final de Perfil › Cuenta. En las
  pantallas de la app con barra de abajo no va; "Más" es una hoja, no una
  pantalla. Toma el gris secundario de cada lugar por `currentColor`.
- Rompe DESIGN.md a propósito (forma de pastilla, px fuera de la escala): es
  la marca de raicode, no un componente de stailist. Lo dice el comentario del
  componente para que un review no la "corrija".
- La imagen se carga desde raicode.ai, así que su servidor ve la IP de quien
  visita esas páginas (nada de la cuenta viaja). El aviso de privacidad no lo
  menciona todavía; queda a decisión de Roberto servirla desde stailist.co.
- Verificado en local, a 390 y 1440 px de ancho, en las cinco pantallas:
  color #6F6F6F, imagen cargada, link correcto en pestaña nueva; en Inicio no
  aparece. El interceptor de links de la landing no la toca (otra pestaña,
  otro dominio).

## [0.2.339.1] - 2026-09-23 — el favicon.ico enseña el gancho

El `favicon.ico` estaba roto en producción desde el rebrand v3 y nadie lo había
visto: el de 16 px era un cuadro negro y los de 32 y 48 sólo enseñaban el
destello, sin el gancho. Los navegadores que usan `icon.svg` se veían bien, y
por eso a ojo pasaba; pero Google usa el `.ico` junto a los resultados de
búsqueda, justo antes de prender Google Ads. Lo cazó el material del
portafolio. Probable causa: se había rasterizado desde `icon.svg`, cuyo
`transform-origin:center` el rasterizador ignoró.

- Los tamaños de 32 y 48 px salen de `public/icon-512.png`, que siempre estuvo
  bien. El de 16 px sale de una versión con trazo de 4.4 hecha sólo para ese
  tamaño: reducido del de 512, el trazo quedaba gris y de medio pixel. El
  destello no sobrevive a 16 px con ningún grosor; el gancho sí.
- `app/favicon.test.ts` lo vigila sin dependencias (Node trae zlib para leer
  los PNG de dentro del `.ico`): cada tamaño tiene que traer al menos 3% de
  píxeles claros. El roto tenía 0% / 0.4% / 0.5%; el nuevo, 10.5% / 5.2% /
  5.9%. Se comprobó que el test sale rojo con el archivo viejo.
- `icon.svg` y los PNG no se tocaron.

## [0.2.339.0] - 2026-09-23 — la campaña en una pantalla y en un correo

Roberto: "que la parte de estadísticas, métricas, uso, gastos lo tengamos
súper bien". La respuesta no fue medir más cosas sino juntar las ocho que
deciden la campaña en un solo lugar y mandarlas cada mañana, porque un panel
con cuarenta cifras se deja de abrir y el TTV ya falló 4× durante meses con el
número a la vista de nadie.

- **`/admin/campana`**, primera pestaña de Pulso. Una fila por campaña, del
  clic a "volvió": clics y costo de Google Ads, personas nuevas que pidieron su
  código, entraron, registro (edad, mayor: lo mismo que cuenta Google), cada
  paso del onboarding con el % del anterior, primer look, TTV mediano, volvió
  en 7 días, se lo puso, IA de sus primeros 7 días y costo por primer look y
  por quien volvió. Arriba, el **criterio de paro** acordado el 2026-09-10 con
  su veredicto: se decide en cuanto la respuesta ya no puede cambiar (6 que
  volvieron pasan; más de 24 que cerraron su semana sin volver, no). Una
  campaña con gasto y nadie adentro también sale, porque ése es el caso malo.
  No redefine nada: "volvió", "ventana cerrada", fuente y campaña salen de
  `lib/admin/adquisicion.ts`.
- **Lo de Google se captura a mano** desde la misma pantalla: clics, costo y
  registros de Google, uno por día y campaña, y corregir es volver a capturar.
  Los registros de Google están para reconciliar: si Google ve muchos menos
  que el panel, la atribución se pierde entre navegadores y se decide con el
  panel.
- **Quién pidió su código.** Era la punta invisible del embudo. `login_intentos`
  se borra cada noche y guarda el correo, así que no servía: ahora la acción
  del login suma un contador por día y campaña (`campana_codigos`), sin correo
  ni IP, una vez por persona al día, separando a quien no tenía cuenta. Probado
  contra la base dentro de una transacción deshecha: nuevo, recurrente y
  segundo pedido del día se cuentan como deben.
- **El correo diario** a `ADMIN_EMAIL` a las 8 am de la CDMX
  (`/api/cron/campana`): gasto de IA de ayer y quién gastó más, cuentas nuevas
  y de anuncios, el criterio de paro y el acumulado por campaña. Se manda
  aunque no haya campaña: es el pulso, no una alarma (la alarma sigue siendo
  `/api/cron/vigilancia`, callada salvo incendio). La pantalla y el correo
  llaman el mismo cargador (`lib/admin/campana-datos.ts`) para que nunca
  digan cosas distintas.
- El costo suma la IA (en dólares) al anuncio (en pesos) a 18 MXN por dólar.
  Es un supuesto, la pantalla lo dice y se cambia con `MXN_POR_USD`.

Migración 0163 (dos tablas nuevas con RLS y sin políticas: sólo se leen por
Postgres directo desde código que exige admin, el secreto del cron o la
acción del login). Ya aplicada.

## [0.2.338.0] - 2026-09-23 — la landing, lista para tráfico pagado

Antes de prender Google Ads se recorrió la landing como la ve quien llega de
un anuncio: desde un navegador sin sesión, en móvil, con `?g=hombre`. Tres
cosas salieron de ahí; ninguna toca el motor ni la base.

- **Pesaba 10.6 MB y lo principal se veía a los 16 segundos.** Lighthouse
  móvil con 4G simulada: LCP 16.3 s, 49 imágenes = 10.1 MB. Las 36 `<img>` de
  la landing iban en PNG sin comprimir (el hero, 684 KiB a 600×804), todas
  ansiosas, sin `next/image`. Ahora las 104 imágenes de `public/landing` están
  también en WebP calidad 85 (22 MB → 3.6 MB en disco), la landing, la demo
  del try-on y la intro del clóset las piden en ese formato, todo lo que está
  bajo el pliegue carga diferido y el hero lleva prioridad alta. Medido en
  local: al abrir en móvil se piden 9 imágenes en vez de 49. Los PNG
  originales se quedan porque varios scripts de generación los usan de
  referencia (`scripts/gen-landing-fix.mjs`, `scripts/landing-ig-tiles.ts`,
  `scripts/personas-en-foto.ts`).
- **Se quitó el campo de correo de la landing.** Nació con la lista de espera y
  desde la apertura del registro sólo pre-llenaba el login, pero era el único
  campo de correo dentro de la zona con etiquetas de anuncios: por él existía
  la tubería de `sessionStorage` hacia `/login`, la prohibición de `?email=`
  y la preocupación de que Google o TikTok lo leyeran. La puerta es ahora un
  link limpio a `/login` (`components/landing/entrar-boton.tsx`), a lo ancho
  en móvil; el header también va directo a `/login` en vez de bajar al hero.
  Murieron `entrar-form.tsx`, `lib/email-landing.ts` y el test del login que
  cubría esa tubería; el contrato de `lib/publicidad.test.ts` ahora exige que
  la puerta no tenga `<input>` ni arme `?email=`.
- **El cierre ya no le dice "¿Lista…?" a un hombre.** Con `?g=hombre` la
  sección 11 decía "¿Lista para abrir el clóset…?" justo antes del segundo
  botón. Ahora concuerda con el toggle.

También entra `docs/designs/campana-ads-2026-09.md`: la decisión de segmento
(los evales y el comparador no tienen ni una corrida con clóset de mujer, así
que la hipótesis "el motor arma peor para mujer" no se puede contestar con lo
que hay), las tres campañas de búsqueda con su copy, el presupuesto estimado,
los tres niveles de lectura y cuándo se apaga, y por qué Meta y TikTok pagados
esperan.

## [0.2.337.0] - 2026-09-19 — el juez deja de marcar lo que a Roberto no le importa

Roberto vio Jev (TypeSafe) en Twitter y pidió evaluarlo: un modelo que no
escribe, sólo contesta preguntas de respuesta acotada. Se midió contra datos
reales en cuatro pruebas por **$0.19 en total**. Perdió como juez de looks, ganó
leyendo texto — y leyendo nuestros propios hallazgos encontró tres bugs del juez
que llevaban meses ahí.

**El juez de rondas, js7 → js9.** Las tres salieron del examen de los 536
hallazgos guardados:

- **"plano" deja de ser hallazgo, y ahora EN CÓDIGO.** El prompt se lo prohibía
  desde js5 y el juez lo ignoraba: 3 veces en los 👎 de Roberto contra 36 en sus
  👍, en rondas posteriores al arreglo. Era el 78% de todo el ruido. La lección
  es más grande que la etiqueta: cuando el examen muestra que el modelo
  desobedece una instrucción que ya lleva escrita, repetírsela más fuerte es la
  respuesta equivocada.
- **Ya no inventa frío con abrigo puesto.** Marcaba "con 8°C esto no abriga"
  sobre looks que traían abrigo, contra su propia regla. Ahora recibe el hecho
  comprobado en código junto al look. Medido: los hallazgos de clima en los 👍
  bajaron de 14 a 8-10, y los graves de 4-6 a 2-3. Y el hecho **sólo suprime,
  nunca invita**: el primer intento sugería marcar [capas] en su lugar y las
  falsas alarmas subieron de 27% a 38%.
- **Se resolvió una contradicción del prompt.** Mandaba marcar "tenis
  deportivos con piezas de traje" y a la vez prohibía marcar "tenis con abrigo
  de lana a 8°". Un look con las dos cosas caía en las dos. Roberto decidió el
  fondo ("no va") y se separaron los ejes: con abrigo el frío está resuelto, el
  registro no queda absuelto.

**El arnés de exámenes, compartido.** El universo de looks votados y la
aritmética de la tabla salieron de dentro de `scripts/examen-juez.ts` a
`lib/evales/`: dos exámenes que carguen o cuenten distinto producen la peor
clase de resultado, uno que se lee como comparación y no lo es. Y `--guardar`
ya no se puede combinar con `--limite` — habría dejado la línea base mezclada
entre dos versiones del juez, sin forma de saber cuál escribió cuál fila.

**El veredicto de Jev**, escrito en la cabecera de `lib/jev.ts` para no volver a
evaluarlo de oído: juzgar looks **perdió** (de siete preguntas, sólo "ocasión"
separó algo); entender texto libre **ganó** (82% contra 45% de piso, y 16 de 16
cuando dijo estar seguro); leer 536 hallazgos en masa **sirvió**; describir
looks para aprender gusto **perdió contra el código** (AUC 0.700 del código
contra 0.623 suyo). No entra al producto: queda como herramienta de medición.

**Y lo que más vale del día, que no es de Jev:** la curva de aprendizaje. Con
rasgos calculados por código, predecir el voto de Roberto necesita **80-150
votos** para despegar del azar (20 → 0.531, 80 → 0.636, 300 → 0.696), y una
usuaria normal da ocho. El mazo de 27 looks del onboarding deja el modelo en
~0.55. La promesa "mientras más la usas, más le atina" tiene pendiente medida y
es plana. Además: de 21 looks que Roberto votó dos veces, votó distinto en 3
(14%) — ningún juez puede pasar de ~93% de acierto contra él.

## [0.2.336.1] - 2026-09-16 — los días de la semana se abren

Roberto, con su semana armada: "no puedo ver el detalle de los días que creé
ni el try on". Los días listos eran una fila de miniaturas sin salida.

- **Tocar un día listo abre su look** en el detalle de siempre: las prendas,
  "así te queda", el voto y el corazón. No es una pantalla nueva: `/hoy?look=`
  abre ese look concreto, resuelto en el servidor (sin parpadeo de la home).
- **El "‹" dice "tu semana"** y regresa a la semana; el 👍 que continúa también.

## [0.2.336.0] - 2026-09-16 — cada día de la semana con su plan

Roberto vio "arma tu semana" corta: "no especifica qué tipo de outfit, si con
cliente o no, e igual no me queda claro qué pasa los fines de semana". Una
stylist no pregunta "¿trabajas?": pregunta "¿qué te toca ese día?".

- **Cada día tiene un plan a un toque.** Entre semana: trabajo, con cliente,
  comida de trabajo, día a día, cena con amigos, una cita. Fin de semana: día a
  día, comida familiar, cena con amigos, una cita, una fiesta.
- **El fin de semana pregunta "¿tienes plan?"** y al elegir uno el día se
  marca solo. Entre semana arranca en "trabajo" si ya dijiste cómo te vistes
  para trabajar; si no, en "día a día".
- **Sólo lo que el motor ya sabe, sin tocarlo.** "Con cliente" usa el texto ya
  medido del código "depende del día", así que sólo aparece con ese código
  (en los otros tres el motor no tiene instrucción de "hoy ve cliente":
  escribirla va con medición). Las comidas, cenas, cita y fiesta son el
  catálogo de eventos del wizard, sin formalidad declarada. Boda, graduación y
  funeral siguen en "crear un look", que pregunta el código.
- **Fuera por ahora:** home office y día de pendientes (necesitan texto nuevo
  del motor → fase 2, medida).
- **Base:** `outfits.plan_semana` (migración 0162, aditiva, ya aplicada). Las
  filas de la v1 siguen funcionando: su ocasión es también un plan válido.
- **De paso:** "en fila" dice para qué plan, y el último párrafo ya no queda
  tapado por el botón.

## [0.2.335.1] - 2026-09-16 — el look 2 ya no pierde su render ni su pie

Roberto generó el render del segundo look "varias veces" y cada vez que volvía
tenía que picarle otra vez.

- **Los alternos del trío llegan con su render y su corazón.** Salían de
  `shape`, que sólo daba prendas y textos; la carga inicial de /hoy firma el
  render, pero sólo del look principal. Ahora `shape` lo firma y lo devuelve
  para cualquier look (y las consultas de `/api/look-of-day` lo piden).
- **Cambiar entre "1" y "2" ya no borra el render recién hecho.** La vista del
  look se desmontaba y el render vivía sólo en ella; ahora se anota en el trío.
- No se pagaba de más: `/api/tryon` ya devolvía el render existente cacheado.
- **Mismo pie en todos los looks con render.** "No es para mí / me encanta"
  salían sólo si el look llegaba sin votar; si ya tenía voto volvía la fila
  chica, y el trío quedaba con el look 1 y el 2 con pies distintos (se leía
  como falla). Ahora siempre son los botones grandes con el voto marcado, y
  tocar "te encanta" ya marcado también regresa a Inicio.

## [0.2.335.0] - 2026-09-16 — el voto es el continuar

Con el render listo, el look se quedaba sin siguiente paso: la primaria negra
desaparecía y los pulgares chicos no llevaban a ningún lado.

- **Con render y sin voto, el voto ocupa la primaria:** "no es para mí" y "me
  encanta", grandes. El 👍 confirma ("¡anotado!") y regresa a Inicio; el 👎 abre
  la hoja de razones de siempre.
- **No hay "continuar" que se salte el voto.** Roberto lo propuso; se descartó
  por el dato del wow, que sí tiene esa salida grande ("entrar a la app") y
  donde sólo 5 de 24 votan su primer look. Salir sin calificar sigue siendo
  posible con "‹ inicio" arriba.
- Sin render nada cambia: la primaria sigue siendo "verme con este look". Si
  el look ya venía votado, vuelve la fila chica.
- **Qué vigilar:** la tasa de voto en Hoy de looks con render. Si no sube, la
  hipótesis estaba mal.

## [0.2.334.0] - 2026-09-16 — el look ya tiene salida

Roberto, viendo un look en su teléfono: si me quisiera salir, "no sabría qué
picarle para irme al inicio".

- **"‹ inicio" arriba a la izquierda dentro del look.** La pestaña "inicio" de
  la barra ya regresaba, pero dentro del look no se leía como salida.
- **Sin título.** "Saco y Mocasín de Domingo" ocupaba dos renglones y no
  ayudaba a decidir nada; ese alto regresa a la foto. El nombre sigue en el
  diario y para lectores de pantalla.
- **Se fue "te digo cómo te queda" de la fila del voto.** Se leía desconectado
  (recién generado todavía no te lo has puesto), rimaba con la pestaña "así te
  queda", y de verdad estaba desconectado: el fit check arma un look nuevo con
  la foto, no marca ESTE como puesto. El fit check sigue en Inicio.
- **El buzón pasa a la derecha, junto al perfil, con globo de diálogo.** A la
  izquierda se leía como "atrás", y el sobre como "correo". La izquierda queda
  sólo para volver.

## [0.2.333.0] - 2026-09-16 — ¿las cartas atrevidas espantan a alguien?

En Aesty, los primeros looks de hombre se sentían "para alguien muy fashion" y
daban ganas de irse. El mazo de stailist arranca parecido (Streetwear es la 2,
Hipster la 5, Glam de noche la 9), así que antes de moverlo se midió.

- **Resultado, hombres:** 7 de 7 terminaron el swipe y 1 de 9 usó el escape.
  Las atrevidas se rechazan (Hipster 0 de 9, Streetwear 1 de 9) pero nadie se
  va. Las que más gustan: Tonos tierra 10 de 10, Casual sin esfuerzo 9 de 9,
  Sastre 8 de 9. **No se cambia el orden:** rechazar una carta también mide, y
  son 9 hombres de antes de la campaña.
- **Nueva sección "El mazo de swipes" en `/admin/adquisicion`:** por género,
  quién llegó y terminó, el escape, el % de likes y los likes de cada carta en
  el orden actual del mazo. Es para repetir la medición cuando la campaña traiga
  ~20 hombres. Si ahí aparece abandono, se cambia sólo la primera vuelta.

## [0.2.332.0] - 2026-09-16 — saber quién tiene la app instalada

Antes de construir notificaciones hay que saber a quién le llegarían: en
iPhone sólo a quien instaló la app. Y ese número no existía. El registro de
instalación sólo se escribía con el evento `appinstalled`, que Safari de
iPhone nunca manda y que sólo sale si la instalación pasó por nuestro aviso:
cero filas en toda la vida del producto.

- **Abrir stailist desde su ícono cuenta como instalada.** Si la app corre sin
  barra de navegador, está instalada, en cualquier teléfono. Se registra una vez
  por teléfono y el servidor deduplica por persona, así `appinstalled` y esto
  no cuentan dos veces.
- **En `/admin/adquisicion`:** "App instalada", en % de las cuentas activas en
  30 días y de todas. Hoy: 24 cuentas, 5 activas, 0 registradas. Cuenta sólo a
  quien la abra instalada desde hoy, así que los primeros días sube sin que
  nadie instale nada.

## [0.2.331.0] - 2026-09-16 — arma tu semana

Ricardo ya le pedía a un chatbot "estas son mis prendas, ármame la semana". La
gente planea por semana, y la app la obligaba a volver cada día a pedir un
look. Ahora se pide una vez: marcas los días y cada uno queda listo, y cuando
llega amanece como tu look de hoy (eso ya funcionaba para looks planeados).

- **`/semana`**: los 7 días desde mañana, lunes a viernes marcados y el fin de
  semana a un toque. Cada día en "día a día" o "trabajo"; si eliges trabajo y
  no tienes código de vestimenta, se pregunta ahí mismo. Sin "evento": un
  evento sin tipo ni formalidad arma un look genérico, y para eso está "crear
  un look".
- **Mínimo 10 prendas.** Con menos, cinco looks seguidos salen repetidos.
- **Un día tras otro, no en paralelo**, con el mismo núcleo que el look
  planeado (`lib/look-del-dia/nucleo.ts`, separado de la ruta para no copiar
  el motor). Cada día ve los anteriores y el pronóstico de su fecha. Medido:
  ~10 s por día.
- **No repite un look reciente, en código.** La regla vivía sólo en el prompt y
  la primera prueba sacó el mismo look viernes y martes. Ahora se toma el
  primer candidato que no repita el conjunto (la prenda sí puede repetirse), y
  nunca uno rechazado por el juez en vez de uno aprobado. Aplica también al look
  planeado del wizard.
- **Resistente a cortes:** si el proceso de fondo se corta, la siguiente
  lectura de la semana retoma los días en fila. Cada día se reclama de forma
  atómica y un duplicado por fecha se borra sin gastar IA. Probado forzando un
  día colgado.
- **Tile "arma tu semana"** en Inicio, y el correo del lunes ahora lleva a
  armar la semana (el asunto ya lo prometía y el botón sólo armaba el de hoy).
- **De paso:** el diario y la tarjeta de último look ya no enseñan looks de
  días que no han llegado, ni tarjetas en blanco de looks sin terminar. Y la
  semana no pisa la última ocasión que elegiste en el wizard.

## [0.2.330.0] - 2026-09-16 — ¿cómo nos conociste?

La campaña corre desde el 14 y el panel ya sabía qué cuentas llegaron por un
anuncio, porque el link trae etiqueta. Lo que no veía era la otra mitad: la
amiga que pasó el nombre, el video que alguien vio y escribió a mano. Todo eso
entraba como "directo". Idea sacada del onboarding de Aesty.

- **Una pantalla de un toque** justo después de la edad (`/onboarding/conocio`):
  me lo recomendó alguien · instagram · tiktok · facebook · google · otro lado,
  y "prefiero no decir". Tocar una opción la guarda y sigue; no hay "seguir".
- **Sólo cuentas nuevas:** la ve quien guarda su edad por primera vez. Quien ya
  iba a media alta no la ve nunca, y quien la salta no vuelve a verla.
- **En `/admin/adquisicion`:** la columna "Dijo" junto a fuente y campaña, y el
  conteo por respuesta. Cuando el link dice Google y la persona dice "me lo
  recomendó alguien", las dos son ciertas.
- Migración `0161` (columna `profiles.como_nos_conocio` con CHECK de valores).
  Aditiva, ya aplicada. Una prueba falla si la lista del código y la del CHECK
  se separan.

## [0.2.329.1] - 2026-09-16 — el checklist ya no pide un render de más

El lint marcaba `set-state-in-effect` en el checklist del clóset: la categoría
se marcaba como "vista" dentro de un efecto, lo que forzaba un render extra en
cascada cada vez que cambiabas de pestaña. Ahora se marca en el mismo toque que
cambia la categoría (chip o botón); el efecto sólo sube la página al inicio.

- Sin cambio visible: el botón sigue llevándote por las opcionales antes de
  dejarte enviar.
- Prueba nueva que lo blinda por el camino del botón ("¿tienes trajes?"). Se
  comprobó que falla si se quita el marcado.

## [0.2.329.0] - 2026-09-16 — verte con el look ya no es posar contra una pared

Roberto, viéndose con un look: "el fondo es muy sencillo, la pose muy estándar,
se siente maniquí". El try-on seguía usando la pared gris lisa que el mazo de
swipes abandonó el 3 de agosto porque "se lee como catálogo". Nació del
assessment de Aesty, igual que la pantalla nueva del clóset.

- **El lugar sale de lo que vas a hacer** (`lib/tryon-escena.ts`): primero el
  plan escrito ("comida con la familia", "cine", "cita médica"), luego la
  ocasión, y si no hay nada, una de 6 escenas cotidianas que rota por look.
  El plan manda porque 149 looks de producción dicen `occasion = diario`
  aunque su plan diga a dónde iban.
- **En movimiento, no parado existiendo:** tres de cuatro poses caminan. Fue
  lo que más le gustó a Roberto de la primera prueba.
- **Las reglas son de fidelidad, no de estética:** luz de día o interior bien
  iluminado (nunca atardecer ni noche, que cambian el color de la ropa), fondo
  desenfocado, sin letreros, la bolsa agarrada al cuerpo.
- **Ciudad de México con sus barrios:** Polanco, la Roma, Condesa, Coyoacán,
  San Ángel, el Centro y Santa Fe, cada uno con las escenas que le quedan
  (nadie va a la oficina en San Ángel). Se detecta con las coordenadas del
  clima y se guarda sólo "Ciudad de México" en el look, nunca la colonia. Al
  motor no le llega. Fuera de CDMX, escenas genéricas; un viaje con un solo
  destino se ubica en esa ciudad. Regla anti-cliché: sin folclor ni filtro
  amarillo.
- **Medido antes de salir:** 4 looks de Roberto, 7 barrios y 3 looks de mujer
  (cuenta playrobix de Tatiana), antes contra después. Misma ropa en todos,
  sin prendas inventadas. Los try-ons que ya existían no cambian.

### La pantalla antes del checklist del clóset

"tu clóset, *sin pasar horas*": una foto real y las prendas que salieron de
ella, y tres líneas (marca tus básicos → te armo tu primer look → después, de
cada foto salen varias prendas). La explicación ya existía como texto gris
bajo el título y nadie la leía; tampoco nombraba que una foto trae varias
prendas. No es un paso numerado: vive dentro de `/onboarding/closet`.

## [0.2.328.0] - 2026-09-12 — entrar y no hacer nada ya deja huella

Faltaba la mitad de la respuesta: "abrió la app" sólo se veía si la vuelta
dejaba algún rastro de rebote (un tip cerrado, los timings de una generación).
Quien entraba, miraba y se iba seguía siendo invisible — y ése es justo el
patrón que el experimento vino a medir antes de los anuncios del lunes.

- **Evento propio de visita** (`lib/visitas.ts`): se escribe al cargar
  cualquier pantalla de la app, **una vez al día por persona**, en día natural
  de CDMX ("volvió el jueves" tiene que ser su jueves, no el de UTC).
- **No cuenta el admin:** ni `/admin` ni el modo "ver como" registran visita —
  mirar a alguien no puede ensuciar el dato que se está mirando.
- **Sin filas de más:** el candado (`profiles.ultima_visita`) va dentro del
  propio update, así que dos pestañas a la vez siguen siendo una visita.
  Probado: tres cargas seguidas, un solo evento.
- Migración `0160` (columna + tipo de evento). Aditiva, ya aplicada.

### De paso, dos cosas que el feed venía enseñando mal

- **Las altas salían dos veces:** 16 líneas crudas de `item_added` además de
  las prendas que ya cuenta la tabla. Mismo error que ya estaba documentado
  para los borrados; ahora la regla cubre altas, cartera y viajes.
- **Nombres crudos con etiqueta:** cápsula, try-on, dibujo de prenda, baja de
  correos, avatar fallido y cinco más. El feed pasó de 622 a 596 momentos, y
  ya no queda ningún nombre técnico a la vista.

## [0.2.327.3] - 2026-09-12 — "abrió la app" ya es una línea del feed

Roberto: *"no entiendo si sí había abierto la app o no… eso puede contar como
una acción, y es importante ver eso"*. Comprobado en la base: `ricardomc888`
**sí entró** — su sesión se renovó el 10 de septiembre y ese día cerró un tip
(el evento se escribe al CERRAR la burbuja, no al mostrarla). Y tenía razón en
lo otro: si entrar es lo que se quiere ver, tiene que salir en el feed.

- La instrumentación ya no se tira: se resume en **"abrió la app"**, una línea
  por vuelta (ventana de una hora, para no pintar cinco por una sola sesión).
- Su historial ahora se lee entero: abrió hace 2 días, abrió hace 14, y sus
  acciones se paran hace 26. Eso es lo que había que ver.
- "Última acción" salta las visitas — si no, los dos campos de la ficha
  volverían a decir lo mismo.
- Etiquetas para los dos eventos nuevos del borrado programado ("pidió borrar
  su cuenta", "recuperó su cuenta"), que salían con su nombre crudo.

**Lo que todavía NO se ve:** una vuelta que no deja ningún evento (entrar,
mirar y salir) es invisible para el feed, porque la sesión de auth no escribe
en `events`. La prueba: ese día hubo otra visita a las 19:56 que sólo consta
en `auth.sessions`. Se arregla escribiendo un evento de visita al cargar la
app, una vez al día; no entra en este cambio.

## [0.2.327.2] - 2026-09-12 — "último uso" y "última acción" no son lo mismo

Roberto: *"no me cuadra… la lista dice hace 2 días y el detalle sale de hace
mucho más tiempo"*. Las dos eran ciertas, y ahí estaba el problema: llevaban
la misma etiqueta. `ricardomc888` abrió la app el 10 de septiembre (dejó un
`hint_seen`, que sólo se escribe con la app abierta) y su última acción fue
borrar un viaje el 17 de agosto. Volvió y no hizo nada — que es justo la señal
que este experimento vino a medir, y estaba escondida detrás de "hace 2 días".

- La ficha ahora dice **las dos cosas por separado**: "último uso" (estuvo
  aquí) y "última acción" (hizo algo). Cuando la distancia entre las dos es
  grande, eso ES el hallazgo.
- El feed lleva una línea que lo aclara: abrir la app o ver un tip no cuenta
  como acción.
- El cálculo de "último uso" pasa a `lib/admin/actividad.ts` y lo usan LAS DOS
  pantallas. Discrepaban porque cada una lo hacía por su cuenta; ahora no
  pueden. De paso, la lista cuenta también los borrados, que antes se le
  escapaban: borrar es uso.
- Tests con el caso real que lo destapó.

## [0.2.327.1] - 2026-09-12 — la actividad de cada persona, donde sí se ve

Roberto, al abrir a alguien en el admin: *"además de ver el resumen de ellos,
también pueda ver sus últimas actividades"*. Ya estaban — el detalle cruza las
mismas seis fuentes que el feed general, con las ráfagas colapsadas. El
problema era el lugar: iban al final, después de un clóset de 57 prendas y de
20 outfits, así que nadie llegaba hasta ahí.

- La sección sube a justo debajo de la ficha, antes del clóset.
- **"ver todo →"** abre el feed completo de esa persona
  (`/admin/actividad?u=…`), sin el corte de 25 momentos.
- La fecha y hora exactas salen al pasar el cursor sobre el "hace 26 días".

## [0.2.327.0] - 2026-09-10 — borrar la cuenta tiene 30 días de arrepentimiento

Roberto: *"el borrado programado que sea de 30 días o 90 días, algo así, algo
más amplio"* y, para borrar las fotos cuando la persona ya no tiene sesión,
*"vamos con la opción A"* (la llave de servicio, encerrada en un solo archivo).

- **El botón de Perfil › cuenta ya no borra en el acto: programa el borrado a
  30 días.** La cuenta se desactiva ese día, llega un correo con la fecha y
  cómo recuperarla, y se cierra la sesión.
- **Si la persona entra antes, decide ella:** cualquier pantalla la lleva a
  `/cuenta/programada`, con "recuperar mi cuenta" (vuelve todo tal cual) o
  "seguir con el borrado". Entrar no recupera la cuenta sola.
- **Mientras tanto no le escribimos:** el correo semanal y el de reenganche se
  saltan las cuentas programadas, y la limpieza de cuentas que nunca entraron
  tampoco las toca.
- **La limpieza diaria borra lo vencido** (hasta 25 cuentas por corrida, al
  azar para que ninguna tape a las demás): primero los archivos; luego
  verifica con una lista estricta que no quedó ninguno (un error de Storage
  cuenta como "no sé", nunca como "vacío"), y sólo entonces borra las filas y
  el usuario, si la cuenta sigue vencida en ese instante. Si algo falla, se
  reintenta al día siguiente.
- **Pasado el plazo ya no se recupera:** la pantalla lo dice y el servidor lo
  impide, porque la limpieza puede ir a media tarea (fotos borradas, filas
  todavía no).
- **La llave de servicio vive en un solo archivo** (`lib/supabase/servicio.ts`)
  y sólo la importa la limpieza; un test lo impide en cualquier otro lado. Sin
  la llave, el paso no corre (falla cerrado). Además, antes de borrar, cada
  ruta tiene que estar dentro de la carpeta de la dueña y el id tiene que ser
  un uuid: la llave se salta los permisos, así que el candado vive en el código.
- **Aviso de privacidad y términos** dicen el plazo con la misma constante que
  usa el código (`DIAS_PARA_BORRAR`), con un test que lo exige.
- Migración `0159`: columna `profiles.borrado_programado_para` y dos eventos
  nuevos (`cuenta_borrado_programado`, `cuenta_recuperada`). Aditiva, ya
  aplicada en producción.

## [0.2.326.1] - 2026-09-10 — que ChatGPT y Claude sepan qué es stailist

Roberto: *"¿hay manera de que optimicemos cosas en la página para hacerla agent
friendly, por si alguien está buscando algo en ChatGPT o Claude sobre el tema?"*

- **La landing le dice a las máquinas qué es stailist, sin ambigüedad:** datos
  estructurados (schema.org) con lo que hace, idioma español y precio: gratis y
  sin tarjeta (cierto hoy; cambia el día que se cobre algo).
- **`/llms.txt`:** un resumen en texto plano para asistentes de IA. Antes esa
  dirección mandaba al login.
- Los dos salen de una sola ficha (`lib/ficha-publica.ts`), con un test que
  impide prometer lo que la app no hace (por ejemplo, leer prendas de una foto
  del clóset abierto).

- **Preguntas frecuentes en la landing** (sección 10): cuánto cuesta, si hay
  que subir el clóset prenda por prenda, si sirve para hombre, qué pasa con las
  fotos, desde qué edad… Aprobadas por Roberto. Las mismas respuestas viajan a
  los datos estructurados y a `/llms.txt`.

### El aviso de privacidad y los términos, exactos

Roberto: *"corrígelo (...) suficientemente robusto para estar cubierto"*.
Robusto quiso decir exacto: una revisión cruzó cada frase del aviso, los
términos y las preguntas con el código, y encontró frases falsas que ya
estaban en producción:

- Decía que al servicio del clima sólo le llegan coordenadas aproximadas: le
  llegan las exactas, y BigDataCloud (el nombre de tu ciudad) no aparecía.
- Decía que al borrar no queda copia: borrar una prenda, un look o un viaje
  sólo los oculta, y los reportes quedan en el correo del equipo.
- Decía que un reporte guarda tu navegador y una foto: no guarda ninguna.
- El correo al tutor y la página de permiso decían "no se comparte con nadie":
  ahora dicen que sólo lo procesan los servicios que la app necesita.
- La pregunta del quiz decía "5 o 6 preguntas": son 6.

Y tres arreglos de código que no eran de texto:

- **Menores:** el botón de "agregar tu foto" del clóset cápsula dejaba subir
  una foto sin el permiso del tutor. Ahora pasa por el mismo candado que las
  demás.
- **Etiquetas de anuncios:** ya no cargan en los swipes, el quiz de color ni el
  checklist del clóset — ahí se contestan gustos y rasgos, y la captura
  automática de clics de TikTok no se puede apagar desde el código. Quedan en la
  landing, el objetivo y el wow; el registro se manda al llegar al objetivo.

Y tres decisiones de Roberto:

- **Entrenamiento:** el aviso y los términos reservan usar los datos y dibujos
  de prendas, looks y votos, sin nada que identifique, para entrenar y mejorar
  la IA de stailist — con derecho a oponerse y nunca con fotos ni datos de
  menores. Sobre los proveedores ya no se afirma que no entrenan: se rige por
  sus términos.
- **Correo semanal:** las 10 cuentas de antes del 6 de septiembre que quedaron
  suscritas sin pedirlo se apagaron (dato en producción, no código). Desde ya
  sólo lo recibe quien lo activa.
- **Borrado suave:** se queda. Borrar una prenda, un look o un viaje la oculta,
  se guarda y se puede seguir usando como dice el aviso (nunca sus fotos).
  Borrar la cuenta sigue borrando todo.

El resto:

- El aviso decía que nadie puede abrir tus fotos sin tu sesión; el equipo de
  stailist sí puede (para soporte). Ahora lo dice.
- Ahora también declara lo que la app ya hacía y callaba: el correo y la IP de
  quien pide el código (se borran al día), lo que llega en un reporte de
  problema, los registros de uso de la IA, las propuestas de prendas para el
  catálogo, que algunos servicios procesan datos fuera de México, las cookies
  propias, cómo se cuidan los datos, derechos ARCO y consentimiento.
- Los términos agregan precio (gratis, sin tarjeta, aviso antes de cobrar),
  que la IA recomienda y no garantiza ajuste ni talla, de quién es qué, y cómo
  cambian; y ya no dicen que lo que subes sólo sirve para darte el servicio.

Lo que ya estaba bien, probado: los rastreadores de OpenAI, Anthropic,
Perplexity y Google entran a la landing y leen el texto sin ejecutar JavaScript.
Lo que más pesa para que un asistente recomiende stailist no es código: las
menciones fuera de la página (directorios de apps de IA, listas, foros).

## [0.2.326.0] - 2026-09-10 — listo para prender los anuncios

Roberto: *"el lunes voy a arrancar una campaña de Adwords y probablemente después
creo campañas en TikTok (...) quiero que tengamos todo preparado para que
funcione"*. No había ni una etiqueta, nada guardaba de qué anuncio llegaba
alguien, y el aviso de privacidad decía literal *"No los compartimos con
anunciantes. No hay publicidad."*

### Lo que ya se puede hacer

- **Prender Google Ads, Google Analytics y TikTok sin tocar código.** Cada
  etiqueta carga sólo si su ID existe en Vercel (`NEXT_PUBLIC_*`, ver
  `.env.example`). Sin IDs, la app se comporta exactamente igual que antes.
- **Saber de qué anuncio llegó cada cuenta y si VOLVIÓ.** Admin → Pulso →
  Adquisición agrupa por fuente y campaña: cuentas (hombres/mujeres), primer look
  y "volvió en 7 días", que es la columna que decide si una campaña sirve. El
  origen se guarda en el perfil desde la primera visita del anuncio.
- **Mandar cada anuncio a su landing.** `stailist.co/?g=hombre` abre la versión
  de hombre desde el servidor; antes un hombre que llegaba de un anuncio para
  hombres veía a una modelo mujer.
- **Darle a Google y TikTok con qué optimizar:** dos momentos, `registro`
  (después de la edad) y `primer_look`.
- Título, descripción y canonical de la landing para Google; verificación de
  Search Console por variable.

### Privacidad

- El aviso explica qué ven las etiquetas, qué no, qué pasa con menores, y trae un
  botón para apagarlas. Global Privacy Control se respeta.
- Las etiquetas viven sólo en la landing y en el onboarding después de la edad:
  nunca en el login, en las pantallas de género y edad (correo del tutor), ni
  dentro de la app. Toda salida de esa zona es una navegación completa.
- Una cuenta de 13-17 no carga etiquetas en ningún navegador donde siga su
  onboarding, ni al cerrar sesión o borrar su cuenta, y no manda ningún momento.
- El correo que se teclea en la landing ya no viaja en la URL (`/login?email=`
  ya no se acepta).
- A TikTok no se le carga nada si la dirección trae algo más que etiquetas de
  campaña (su píxel lee la URL cruda). Un admin en "ver como" no se mide.

### Base

- Migración 0158 (ya aplicada en producción): `profiles.origen` jsonb con tope
  de 4 KB.

### Cómo se revisó

Ship completo: revisión adversarial, siete especialistas y red team. Salieron
más de veinte hallazgos y se arreglaron antes del PR — incluido uno que metió un
arreglo anterior: con etiquetas vivas, el correo de la landing llegaba en blanco
al login. Probado en el navegador con IDs falsos.

### Lo que falta y no es código

Crear las cuentas y pasar los IDs; apagar en cada plataforma la recolección
automática de datos (la landing sí tiene campo de correo). El DMARC del dominio
ya se agregó (fuera del código, en Vercel DNS). Todo en
`docs/designs/adwords-readiness.md`.

## [0.2.325.0] - 2026-09-09 — limpieza: 12 ramas fantasma y una trampa de 66 líneas

Roberto, sobre las ramas viejas: *"evalúa tú si hace sentido o no, o si podemos
romper algo que ya funciona o perder algo que es importante"*.

### Las ramas

`git branch --no-merged` mostraba **15 ramas pendientes**. Doce de ellas ya
estaban en main: los PR se mergean con squash, que reescribe el commit, así que
git no puede saber que el contenido llegó. No era una lista de trabajo
pendiente — era ruido que **cuesta tiempo real**: hoy `motor-v74` hizo dudar de
si había trabajo del motor sin shipear.

Se comprobó una por una antes de borrar: su versión está en el CHANGELOG, y
**ninguna guarda un archivo que main haya perdido**. La única candidata
(`app/historial/look-detail.tsx`) resultó ser un renombre del mismo commit.

Cada SHA quedó anotado en `docs/ramas-archivadas.md`, así que nada es
irrecuperable: `git fetch origin <sha>` los trae de vuelta.

### El código muerto

`lib/color/extract.ts` exportaba `dominantColor`, y **su único importador era su
propio test**. 66 líneas que existían para probarse a sí mismas.

Pero no era sólo ruido, era una **trampa**: el archivo se llama `color/extract` y
parece la forma sancionada de sacar el color de una foto. No lo es, y se
abandonó por una razón concreta que sigue documentada en
`components/cartera/chequear-client.tsx`: descarta lo casi-blanco por encima de
244, y los fondos de foto de producto andan en 242 — así que en la foto de una
prenda de tienda el "color de la prenda" era el fondo del estudio. Alberto lo
reportó como *"me abrió una pantalla blanca que dice blanco puro"*.

Borrarla evita que alguien la importe pensando que es la buena.

### Lo que NO se hizo

El glifo de camisa redibujado de `claude/laughing-mayer-d9999e` sigue sin
mergear. El actual se pinta a 18 px en "un día normal" —la primera pantalla de
armar un look— y el comentario del arreglo dice que a ese tamaño se lee como un
vaso. Es una decisión visual, el veto de diseño es de Roberto, y la rama espera
a que la vea.

## [0.2.324.0] - 2026-09-09 — el tenis que te moja los calcetines

Roberto, sobre por qué unos tenis sí y otros no bajo la lluvia: *"el tema es el
de los sintéticos, que se te mete el agua y se mojan los calcetines. Horrible"*.

**No faltaba criterio: faltaba dato.** Sus "Tenis grises" —los que condenó tres
veces ("Terrible calzado para lluvia sin paraguas", "Error fuerte", "Falla
calzado")— **no tenían material registrado**, y la regla de lluvia dice
explícitamente que sin material no juzga, para no reprobar por datos
incompletos. Se leyeron con visión y salieron `sintético`.

**Y la premisa que archivó esto durante semanas era falsa.** El comentario de
`scripts/leer-suela.ts` afirmaba que Roberto había marcado sus "Tenis de piel
negros" como no aptos tres veces, lo que fabricaba una contradicción
irresoluble (mismo material, mismo grosor de suela, veredictos opuestos). Sus
tres comentarios reales sobre ese zapato son **"Podría mejorar el calzado, pero
no está mal"**. Una preferencia tibia leída como un rechazo. Corregido.

### El dato

124 de los 175 pares de calzado de la base no tenían material — 105 de ellos
heredados de arquetipos de la biblioteca, que nadie había mirado nunca (la
visión de alta SÍ pide material; las prendas del checklist no pasan por ella).
Se leyeron con `backfill-atributos-ricos --vision`: **quedan 174 de 175**.

De paso, dos arreglos en ese script:
- `--solo <regex>` sobre el nombre, para atacar un hueco concreto sin pagar el
  clóset entero.
- **Los bytes mandan, no la extensión.** Cuatro zapatos se saltaban con "the
  image appears to be a image/jpeg image": hay JPEGs guardados como `.png` en
  `public/archetypes`. Es el mismo bug que ya se pagó una vez en el juez del
  avatar.

### La regla

`sintético` **no** entró en `MATERIAL_SE_ARRUINA`, y esa es la decisión: una
bota sintética o un impermeable de goma aguantan la lluvia perfecto. Lo que
falla es la combinación **tenis + empeine que no sea piel**. Son dos preguntas
distintas: la lista vieja contesta "¿se echa a perder el zapato?" y ésta
contesta "¿se te mojan los pies?".

`piel sintética` pasa a propósito: lo que empapa es el tejido, no el sintético.

**De paso, el criterio dejó de estar duplicado.** `lluvia-calzado` decidía a
quién marcar y `bota-de-montana-en-la-calle` decidía qué recambio ofrecer bajo
lluvia, cada una con su copia. Al añadir el tenis se habrían separado en
silencio: la segunda habría ofrecido un tenis de malla como recambio "seguro"
para una bota impermeable. Ahora las dos llaman a `aguantaElAgua`, con un test
que lo blinda.

### Medido contra sus votos

| | |
|---|---|
| condenas suyas que la regla caza | **3 de 3** (antes 0) |
| condenas que se le escapan | 0 |
| marcas sobre looks que él no condenó | **0** de 14 |

Los siete looks donde dijo "podría mejorar, pero no está mal" siguen pasando
—todos con calzado de piel—, que es exactamente lo que pidió: eso es
preferencia, no falla.

## [0.2.323.0] - 2026-09-09 — el prompt y el razonamiento, para poder depurar

Roberto: *"me gustaría en el admin tener de alguna manera el prompt que se manda
para generar el clóset cápsula, y el reasoning de por qué eligió lo que eligió,
esto eventualmente nos puede servir para debug"*.

**El razonamiento ya se generaba y se tiraba a la basura.** El schema de la
cápsula tiene un campo `plan` —el borrador donde el modelo decide los neutros,
los acentos y cuántas piezas por categoría ANTES de listar prendas— y está
primero a propósito, para que razone antes de comprometerse. El código lo
pedía, lo pagaba, y el comentario decía literalmente *"el caller lo ignora"*.
Ahora se guarda. No cuesta un peso más: ya estaba en la respuesta.

**Dónde vive, y por qué no en los dos sitios obvios:**

- **No en `ai_calls`.** Esa tabla dice explícitamente que no guarda contenido, y
  la razón sigue siendo buena: es un recibo por llamada de todo el mundo, y
  meterle el texto la convertiría en una copia de los datos de la gente para
  contestar preguntas de ingeniería.
- **No en `profiles.capsule_target`.** Ese jsonb lo lee la persona para pintar
  su pantalla de esenciales. El prompt de sistema es el criterio de stylist del
  producto entero — ahí sería legible desde el cliente de cualquier cuenta.

Va en `ai_trazas` (migración 0157), con RLS asimétrica: **la persona escribe una
fila que no puede leer**. Es el único caso así en el proyecto y es a propósito.

**Y ahí estuvo la trampa, cazada probando contra la base antes de shipear.** El
primer diseño tenía `unique (user_id, tarea)` y hacía upsert, para quedarse sólo
con la traza de la cápsula viva. La base lo rechazó, y la razón vale la pena
dejarla escrita: **`ON CONFLICT DO UPDATE` necesita LEER la fila en conflicto,
así que exige política de SELECT además de la de UPDATE.** O sea que el upsert
era incompatible con el punto entero de la tabla: la primera generación habría
pasado y **las regeneraciones habrían fallado en silencio** — el modo de fallo
favorito de este proyecto. Sin llave única, sólo se inserta y la más nueva manda;
el histórico queda de pilón y deja ver cómo derivó el prompt entre una
regeneración y otra.

Las cuatro conductas quedaron verificadas contra la base de producción: inserta
la suya, regenera sin conflicto, no ve ninguna fila, y el insert de la traza
ajena se rechaza. El admin sí lee.

**Se guarda el string exacto que se mandó, no los ingredientes.** El prompt es
un template que cambia; reconstruirlo con el código de hoy mentiría sobre lo que
recibió la cápsula de ayer.

**De paso, el prompt salió de la función.** Vivía embebido como un template
literal de ~60 líneas dentro de la llamada, y eso tenía dos costos: ningún test
podía leerlo sin exportar a mano cada regla suelta (de ahí que `REGLA_SASTRERIA`
y `lineaAcentosCapsula` estén exportadas), y para guardarlo había que
reconstruirlo fuera. Ahora `construirPromptCapsula` es una función pura con
cinco tests que blindan las señales que no se pueden perder: la regla de
sastrería completa, el género como regla innegociable, los vetos, y qué viaja en
el mensaje de sistema contra el de usuario.

Un detalle que quedó escrito porque invita a la conclusión equivocada: **los
vetos son lo único suyo que se cuela al mensaje de sistema.** Todo lo demás de
ella viaja en el de usuario. O sea que el system NO es genérico y no se puede
guardar una sola vez para todos.

**En `/admin/capsulas`**, cada tarjeta abre tres bloques plegados: razonamiento
primero (al abrir una cápsula rara la pregunta es "¿qué estaba pensando?"),
luego el prompt de sistema, luego lo que se le mandó de ella. El juez dice QUÉ
falta; la traza dice POR QUÉ.

**Las cápsulas de hoy no tienen traza** — el `plan` de todas ellas ya se tiró.
Se llenan solas cuando alguien regenere sus esenciales.

## [0.2.322.1] - 2026-09-09 — una preposición estaba pagando imágenes dobles

El último punto de la limpieza, y otra vez el hallazgo no era el que yo había
apuntado.

**Los "7 duplicados" de la biblioteca eran falsos.** Todos eran pares
`X__hombre` / `X__mujer` del mismo tipo, y eso es correcto por diseño: la clave
incluye género a propósito porque un blazer de hombre no es uno de mujer. Mi
consulta agrupaba mal.

**Los duplicados REALES eran otros tres, y los tres por la partícula "de":**

| | |
|---|---|
| `traje-bano__negro__hombre` | `traje-**de**-bano__negro__hombre` |
| `traje-bano__negro__mujer` | `traje-**de**-bano__negro__mujer` |
| `pantalon-vestir__negro__hombre` | `pantalon-**de**-vestir__negro__hombre` |

Y eso importa más que los 20 centavos que costaron: **la canonización del tipo
que entró hoy (v0.2.316.0) no cubría el caso.** Sólo normaliza el plural de la
primera palabra y conserva los modificadores tal cual, así que "pantalón de
vestir" y "pantalón vestir" seguían siendo dos claves — la misma imagen
generada y pagada dos veces, y la biblioteca compartida dejando de compartir.

Ahora `tipoCanonico` quita las partículas de enlace (de, del, la, el, con, y).
Ninguna prenda se distingue de otra por una preposición, así que esto no puede
fundir dos cosas distintas — el riesgo que sí tendría hacerlo con un adjetivo, y
por eso los adjetivos no se tocan (`saco-cruzado` ≠ `saco-desestructurado`).

**Las tres filas huérfanas NO se borran.** Nadie las usa (verificado: 0 prendas
apuntan a ellas), pero son tres archivos sin impacto en nada, y borrarlas sería
una operación destructiva en producción a cambio de cero beneficio. Lo que
importaba era cerrar el hueco que las produce.

### Y un solo verbo en las cuatro puertas de "añadir"

Había dos verbos para la misma acción —"añadir" en los botones, "agregar" en
los títulos de las hojas— y dos subtítulos distintos para lo mismo: el tile del
home decía *"una o varias — con foto o sin ella"* y el drawer *"tus fotos o los
básicos"*, que además enumeraba las puertas en vez de decir qué acepta. Todo
queda como el tile del home, que es el que se decidió con Roberto esta mañana.

## [0.2.322.0] - 2026-09-09 — el juez de la cápsula ya tiene quién lo lea

`/admin/capsulas`. El juez existe desde v0.2.319.0 y escribía sus hallazgos en
`capsule_target.revision`, donde nadie los veía sin consultar la base a mano. Un
juez sin lector es medio juez.

**Corre EN VIVO, no lee la revisión guardada**, y ésa es la decisión que hace
útil la pantalla: el juez sólo se ejecuta al GENERAR, así que las 15 cápsulas
que ya existen no tienen revisión ninguna. Ejecutarlo aquí sobre lo que hay
enseña los huecos de hoy sin esperar a que nadie regenere.

Lo que muestra al abrirla, verificado en el navegador:

> **2 de 15 con huecos**
> · `mleomarti94` — hay sastrería o vestido formal y ningún calzado formal
> · `tatiana` — "Blazer estructurado gris perla" no tiene un pantalón ni falda
>   formal con qué armarse

Las que tienen huecos van primero (es a lo que se entra), con el conteo por
regla arriba para ver de un vistazo si algo se repite entre personas.

**Es de lectura pura:** no escribe, no repara, no regenera. Llenar un hueco pide
criterio de stylist y su paleta — esa decisión es de Roberto, no de una pantalla
de admin.

## [0.2.321.1] - 2026-09-09 — las imágenes de cápsula y clóset no dejaban recibo

El hueco salió de la auditoría del patrón "construido y olvidado": hoy no se
pudo saber si el modelo de imagen ya fallaba antes de las 12:19 porque los 9
renders de catálogo de las 11:18 no aparecían en `ai_calls`.

**El mecanismo existía y nadie lo enhebró.** `pedirImagen` escribe recibo desde
siempre — pero sólo si recibe `ctx`, y `generateArchetypeImage` **ni lo aceptaba
ni lo pasaba**. El `ctx: null` está pensado para los scripts de terminal que
rellenan el catálogo, que no son de nadie; el problema es que por esa misma
función pasan las piezas ideales de la cápsula y los renders del clóset, y esas
sí son de una persona real.

**Lo que costaba:** el panel de IA no las veía, el gasto por usuaria mentía, y
—desde v0.2.320.1— la vigilancia que avisa cuando alguien se atora tenía un
punto ciego justo en el camino que más imágenes genera.

Ahora dejan recibo, con la tarea que las distingue:
- `capsula-ideal` — la pieza que te falta
- `render-prenda` — la prenda de tu clóset
- `render-prenda-fallback` — **el detalle fino**: en `/api/render-prenda` el
  camino con foto YA dejaba recibo y el fallback de texto→imagen no. O sea que
  la llamada que ocurre justo cuando algo ya salió mal era la única invisible, y
  ése es precisamente el caso raro que se quiere medir.

El del admin (`/admin/catalogo`) se queda SIN contexto a propósito: ahí se
puebla la biblioteca, no es uso de nadie, y medirlo como tal ensuciaría el gasto
por usuaria.

**Verificado generando una imagen de verdad**: dejó su fila con `capsula-ideal`,
modelo, 25 s y **$0.067**. Ese número es el que faltaba — con 316 renders en la
biblioteca compartida, son ~$21 que el gasto por usuaria nunca vio.

## [0.2.321.0] - 2026-09-09 — un buzón que sí se encuentra, y el sello de beta donde no estorba

Roberto: *"sería bueno poner algún botón para que los usuarios puedan reportar
algún problema o sugerencia… es más fácil que durante el mismo uso se vayan
reportando las cosas, que de memoria me lo expliquen"*. Y un disclaimer de beta.

**Hasta hoy el único canal era `hola@stailist.co`, escondido en la página de
términos.** En la práctica el feedback llegaba por WhatsApp, o no llegaba: Val
intentó verse un look CUATRO veces este mismo día, falló las cuatro por una
caída del proveedor de imágenes, y no reportó nada — se rindió.

### El buzón

Tres decisiones que no son cosméticas:

**El contexto viaja solo.** No se le pregunta en qué pantalla estaba ni con qué
versión: van la ruta, la versión, sus últimos 10 eventos y sus fallos de IA de
las últimas 2 horas. Pedírselo es pedirle que haga de soporte técnico, y quien
está molesto porque algo falló no escribe informes. Con esto, un "no me sale el
look" de Val habría llegado con sus cuatro fallos de `tryon` adjuntos.

**Nada frena el impulso.** El tipo (algo falló / una idea) tiene default, así
que se puede mandar sin clasificar. La única condición para enviar es que haya
texto.

**El reporte no se pierde si falla el correo.** Se guarda en `reportes` ANTES de
avisar, y el correo al admin va en `void` con catch: un Postmark caído no puede
costar un reporte.

**Dónde se reporta.** Tres lugares, y el principal cambió a media construcción.
Primero vivía sólo al pie del menú "más" — y Roberto, que sabía que existía
porque lo acabábamos de hacer, **no lo encontró**: *"no vi justo dónde pusiste
lo de reportar"*. Si el autor no da con él, nadie va a dar.

Subió al **header**, con un sobre a la izquierda, simétrico con el perfil. Del
lado IZQUIERDO y no junto al perfil (que fue lo que él propuso) porque la
esquina derecha ya está ocupada: el perfil, o el menú de la pantalla cuando lo
hay. Un segundo icono ahí chocaría en la mitad de las pantallas. Cede su sitio
cuando hay "atrás" — dentro de un detalle, volver importa más.

Y sigue estando **al pie del menú** y **en la pantalla de error del try-on**,
que es donde duele: el momento en que alguien tiene el problema enfrente y ganas
de contarlo es ése, no tres taps después.

**Sobre la captura de pantalla automática** (que Roberto pidió): se descartó a
propósito. `html2canvas` pesa ~200 KB y falla con imágenes de otro dominio y con
las fuentes; y el contexto de arriba reconstruye mejor que una imagen — hoy el
caso de Val se reconstruyó con datos, no con un screenshot. La foto queda como
campo opcional que la persona sube si quiere mostrar algo.

### El sello de beta, y dónde NO va

Va junto al buzón, al pie del menú. Juntos a propósito: el sello explica por qué
el buzón importa, y el buzón hace que el sello no sea sólo una excusa.

**NO va en la landing ni en el onboarding**, y hay un test que lo impide. Ahí se
está pidiendo que invierta siete minutos y catalogue su clóset; anunciar
fragilidad justo en ese momento es darle permiso para no volver. Las ocho
usuarias que se fueron ya habían cargado entre 31 y 81 prendas — un "beta" les
habría dado la excusa antes de llegar ahí.

(Ojo con el precedente: la auditoría del 09-01 marcó el copy de beta como
bloqueante, pero era **"beta CERRADA"** — *"solo por invitación"*, *"pídele tu
lugar a Roberto"*. Eso es una puerta cerrada, no una expectativa. Son cosas
distintas.)

Migración `0156_reportes` (aplicada): tabla con RLS por persona; el admin lee
por service role como el resto del panel.

## [0.2.320.1] - 2026-09-09 — la vigilancia no avisó por UN fallo de margen

Iba a construir una alerta diaria de fallos de IA. **Ya existía**: el cron
`vigilancia` corre cada hora desde hace tiempo y manda correo cuando la IA
falla. No avisó del caso de Val por un fallo de diferencia:

```
/** Fallos en una hora a partir de los cuales ya no es mala suerte. */
export const FALLOS_PARA_AVISAR = 5;
```

Val tuvo **cuatro**. Cuatro intentos de verse un look puesto entre 12:19 y
12:50, los cuatro fallidos porque el modelo de imagen de Google estaba caído esa
media hora. Se rindió y no volvió a intentarlo. Se supo tres horas después, por
casualidad, auditando otra cosa.

**El umbral no está mal pensado, está pensado para otro volumen.** Cinco fallos
sueltos entre cientos de llamadas sí son señal y dos no son nada — eso sigue
siendo cierto. Pero ese día hubo **ocho llamadas en total**: los cuatro fallos
eran el 50%, y todos de la misma persona.

**Segundo disparador, que no mira el total sino a la PERSONA:** tres fallos de
la misma en una hora. Tres y no dos porque dos pueden ser un reintento con mala
suerte; a la tercera la persona ya está viendo que "no funciona" y decidiendo si
vuelve. El aviso va PRIMERO entre las alarmas — es el único que tiene a alguien
real esperando del otro lado — y nombra la tarea cuando todos los fallos son de
la misma ("todos en tryon"), que es lo que dice si el problema es una función o
la app entera.

El correo cierra con lo que de verdad hay que hacer: si el fallo fue del
proveedor, **escribirle** — desde su lado la app falló sin explicación.

## [0.2.320.0] - 2026-09-09 — la PWA se ofrecía a 9 personas de 24, y nadie lo sabía

Salió de la auditoría del patrón "construido y olvidado". El hueco parecía de
medición —`pwa_prompt_shown` y `pwa_installed` llevan desde siempre en el CHECK
de `events`, el admin tiene la etiqueta "instaló la app" esperándolos, y hay
CERO filas en toda la vida del producto— pero al mirar el código el problema
resultó ser de producto.

**El prompt de instalar vive detrás del primer 👍.** Como teoría está bien: el
pico emocional. El problema es que el 👍 casi no ocurre — **9 personas** han
dado al menos uno, de 24 que llegaron a generar un look. A las otras **15 nunca
se les ofreció instalar la app**, y como no había instrumentación, nadie podía
verlo.

**Se AÑADE un segundo momento, no se quita el primero:** cuando el look queda
listo en `/hoy`, o sea ya fuera del onboarding. No se dispara en el wow a
propósito — ahí la persona acaba de llegar y todavía no sabe si la app le sirve;
pedirle instalar antes del valor es pedirle un compromiso que no tiene por qué
dar. El prompt sigue apareciendo UNA sola vez (flag en localStorage), así que
quien vota 👍 primero lo ve en su pico y no lo ve dos veces.

**Y ahora deja huella.** `pwa_prompt_shown` al mostrarse y `pwa_installed`
cuando el navegador confirma la instalación (evento `appinstalled`, que lo
dispara él, no nosotros). Los dos llevan `motivo` — "like" o "look" — porque sin
eso no se puede saber cuál de los dos momentos convierte, que es justo lo que
este cambio existe para medir.

Detalle que importa: si el navegador no permite instalar (ni capturó
`beforeinstallprompt` ni es iOS), no se registra un "se mostró" que no se
mostró. Un evento que miente es peor que ninguno.

## [0.2.319.1] - 2026-09-09 — "inténtalo de nuevo" sobre un fallo que no se arregla repitiendo

Salió de una auditoría de otra cosa. **Val intentó verse un look puesto CUATRO
veces hoy** —12:19, 12:47, 12:49 y 12:50— y las cuatro fallaron con timeout a
los **52 segundos exactos**. Casi tres minutos y medio esperando, cuatro
pantallas de error, la única persona que usa la app a diario.

**De quién fue.** El modelo de imagen de Google se cayó en esa ventana:
comprobado con una llamada directa media hora después, respondió en 18s con la
imagen correcta. No es nuestro código, y el sistema hizo lo suyo bien — 2
intentos de 30s, presupuesto total de 52s, se rinde antes de que Vercel corte a
los 60.

**Lo que SÍ era nuestro:** el mensaje. Decía *"No pude crear tu look. Inténtalo
de nuevo."* con un botón de reintentar. Sobre un fallo del proveedor que dura
minutos, eso es pedirle que repita algo que todavía no puede funcionar — y ella
obedeció tres veces más, 52 segundos cada una.

El código `generacion` ya venía distinguido desde `lib/tryon.ts` (502, con el
motivo real que costó trabajo capturar). Lo único que faltaba era decirlo:

> Ahorita no puedo con tu imagen, y es de mi lado — no tuyo. Dame un par de
> minutos y vuelve a intentar.

Dice las dos cosas que importan: que espere, y que **no es culpa suya** — sin
eso, la persona asume que algo hizo mal con sus fotos. El botón de reintentar se
queda: si quiere insistir es su decisión, pero informada.

`mensajeDeErrorTryon` sale como función pura y con test. Lo que blinda no es el
texto sino la decisión: un fallo de ellos no se anuncia como uno que se arregla
repitiendo. Y un test de que ningún mensaje diga "proveedor", "API", "timeout"
ni "502" — la voz del producto no habla así.

## [0.2.319.0] - 2026-09-09 — la cápsula ya tiene juez, y el equivalente femenino del traje NO es atarlo

Dos pedidos de Roberto: el juez que faltaba, y *"con lo de las mujeres, en vez
de poner un traje sólo porque sí, mejor haz un análisis de cuál sería el
equivalente, ya que habrá casos donde aplique un traje sastre, pero no siempre"*.

### El análisis de mujer: la respuesta es NO atarlo, y está medida

Mi premisa anterior ("las 7 cápsulas de mujer tienen cero trajes") **era falsa**:
la consulta buscaba la palabra *traje*, y en mujer eso se llama blazer +
pantalón sastre. **5 de las 7 ya lo traen**, del mismo color:

| Quien | Blazer | Su mitad de abajo |
|---|---|---|
| islamhusein | Blazer negro entallado | Pantalón de vestir **negro** |
| marianacoste24 | Blazer estructurado negro | Pantalón sastre de pinzas **negro** |
| mleomarti94 | Blazer estructurado negro | Pantalón de sastre **negro** |
| healthofficeteam | Blazer negro entallado | Pantalón de vestir **negro** |
| andy.alcala05 | Blazer negro entallado | Pantalón sastre **negro** |

Y el dato que decide: **en sus clósets reales hay 14 piezas de sastrería y CERO
conjuntos marcados**. Ninguna mujer ató su blazer negro con su pantalón sastre,
porque no son un traje: el blazer va con jeans y el pantalón va con blusa.

En hombre el traje es una unidad porque saco y pantalón salen del mismo rollo
de tela y mezclarlos se nota. En mujer la sastrería se diseña para combinarse.
**Atarla le quitaría justo la versatilidad que la hace útil**, así que
`enlazarTrajes` sigue sin tocar blazers, en hombre y en mujer.

Lo que sí cambia con el género es **cuántos caminos** hacen falta: en hombre un
traje cubre junta, boda y funeral; en mujer son dos huecos que no se sustituyen
—el de TRABAJO formal (blazer + bottom formal) y el de NOCHE (vestido formal)—
y por eso el juez los mira por separado.

### El juez: cinco reglas, elegidas corriéndolas contra las 15 cápsulas reales

`revisarCapsula` (lib/engine/capsule-revision.ts). No es un juez con IA: son
reglas de código sobre la lista, como `revisarEjecucion` para los looks. Una
regla que no caza nada no gana su sitio, y una que caza todo tampoco.

**Cazó 2 huecos que nadie había visto:**
- **Tatiana**, techo "formal": blazer estructurado gris perla, vestido de gala…
  y **cero bottoms formales**. Su blazer no tiene con qué abajo para un look de
  trabajo formal.
- **mleomarti94**: pantalón sastre y blazer formales, **cero calzado formal**.
  Sastrería que se cae en los zapatos.

**Y cazó una alarma FALSA en sí mismo, antes de llegar a producción.** La
primera versión decía que el "Smoking negro de solapa de satín" de Roberto no
tenía pantalón — y su cápsula trae "Pantalón de smoking negro". El patrón
buscaba *traje|vestir|sastre* y ese nombre no dice ninguna de las tres. Ahora
empareja por CLASE (etiqueta con etiqueta, calle con calle), la misma distinción
que el match aprendió en m7. Correr el juez contra datos reales lo encontró; los
tests no lo habrían hecho. A la tercera alarma falsa nadie le cree al juez.

Las cinco: `categoria-vacia`, `traje-sin-pantalon`, `sin-camino-formal`,
`sin-calzado-formal`, `sin-abrigo-en-frio`. Y `smart` NO exige traje — es
business casual, y pedirlo sería inventarle la vida a quien no la declaró.

**Qué hace con lo que encuentra:** lo deja por escrito en `capsule_target.revision`,
junto a la lista que lo produjo. NO bloquea ni reintenta: llenar un hueco pide
criterio de stylist y su paleta, no es determinista como partir un traje.
Registrarlo es lo que convierte "se me hace que falta algo" en un dato mirable.

## [0.2.318.0] - 2026-09-09 — el traje de la cápsula es UNA cosa, no dos piezas que coinciden

Roberto, después del arreglo del smoking: *"no se trata nada más de parchear el
traje, sino de la lógica general para evitar omitir cosas así… una regla que
teníamos era que, para los trajes, venían las dos cosas. Los blazers son los que
pueden venir separados. Aunque sean dos cards, no sea como que este saco
separado y este pantalón separado"*.

**Su modelo mental del flujo era correcto**, y está escrito en el prompt: *"Partes
de cero (no miras lo que ya tiene); después la app le dirá qué ya tiene y qué le
falta"*. La lista SIEMPRE trae lo que tienes y lo que no; el cruce es al final.

**Lo que se midió antes de tocar nada.** El primer número que saqué era falso
—"4 de 7 cápsulas sin pantalón de traje"— porque la consulta buscaba
`pantalon-de-traje` y el modelo escribe `pantalon-traje` o `pantalon-vestir`
según le toca. Los pares SÍ estaban en las 5 cápsulas con traje. El problema
real es peor y más callado:

| Cápsula | Saco | Su pantalón |
|---|---|---|
| hugomora | "Saco de traje azul marino" | "Pantalón **de vestir** azul marino" |
| r_ortega | "Saco de traje marino de lana" | "Pantalón **de vestir** marino" |
| alberto | "Saco de traje negro de lana" | "Pantalón **de traje** negro de lana" |
| playrobix | "Saco de traje negro" | "Pantalón **de vestir** negro" |

Un traje era **dos piezas sueltas que coincidían en color por suerte**. El
`hueco` decía "pantalón del traje" en una, "pantalón formal base" en otra y
`null` en otra. Nada legible por máquina: nadie garantizaba que el pantalón
existiera, la UI no podía agruparlos, y marcar "ya la tengo" en el saco dejaba
el pantalón en "te falta" con la cobertura mintiendo.

**Y estaban dispersas.** En la cápsula de r_ortega el saco marino salía en la
posición 5 y su pantalón en la 11; el saco gris carbón en la 13 y su pantalón en
la 3. Ver "pantalón de vestir marino" seis tarjetas después del saco, sin nada
que los una, ES el "saco separado y pantalón separado".

**Lo que entra:**
- `CapsuleItem.conjunto` — el mismo lazo que el clóset tiene desde siempre
  (`ClosetItem.conjunto`). La asimetría era el hueco de fondo.
- `enlazarTrajes` — enlaza el saco de traje con su pantalón sastre del mismo
  color, uno a uno (dos sacos marinos no se llevan el mismo pantalón), y **crea
  el que falte**. `partirTrajes` sólo cubría el caso de que el modelo mandara el
  traje como UNA pieza; el caso normal —saco y pantalón por separado— no tenía
  nada.
- **Juntas en la lista**: el pantalón toma la prioridad del saco + 0.5, así el
  re-ranking los deja contiguos sin alterar el orden del resto.
- **Las acciones van por par**: "ya la tengo" y "la quiero" tocan las dos
  piezas. Secuencial y no en paralelo — las dos escriben el mismo
  `capsule_overrides` y en paralelo la segunda pisaría a la primera.
- El eyebrow de la tarjeta dice **"traje marino · 1 de 2"** en vez de "te falta
  este básico".

**Lo que NO se ata, a propósito:** los blazers y los pantalones de vestir sueltos.
Un blazer marino con jeans es la pieza más rentable de un clóset masculino;
atarlo a un pantalón sería quitarle justo lo que lo hace útil. El límite es el
mismo del clóset: `conjunto` significa "se lleva como una pieza".

**El hallazgo que sigue abierto, y es más grande que el traje:** el motor de
outfits tiene juez, reglas de ejecución y reparador. La cápsula tiene un prompt
y ahora tres guardias en código, las tres nacidas de bugs que Roberto vio a ojo.
Nada verifica que la lista pueda vestir las ocasiones que la persona declaró.
Y las 7 cápsulas de mujer tienen 1-2 sacos y **cero trajes** — la
`REGLA_SASTRERIA` de v0.2.317.0 es sólo de hombre, acotada a propósito para no
inventar. Las dos cosas quedan como trabajo con nombre, no como sorpresa.

## [0.2.317.0] - 2026-09-09 — la cápsula sí ponía un traje; el problema era cuál, y con qué lo daba por cubierto

Roberto, sobre la cápsula de su cuenta de prueba: *"me llamó la atención que
no me puso al menos un traje, o sea yo ya tengo uno marcado en el clóset… me
deja pensando que no está tan bien cómo se saca el clóset cápsula"*.

**Sí puso un traje. Negro.** "Saco de traje negro de lana fría" + "Pantalón de
vestir negro" (hueco: saco de traje / pantalón de traje), con el porqué *"el
traje que te pide un evento muy formal o de gala"*. Y el match lo dio por
**cubierto** — el saco con su **"Saco de smoking negro"**, el pantalón con
"Pantalón negro". Así que el traje no salía en "te falta", y sus dos trajes
reales de ese clóset (marino y gris carbón) no cubrían nada. Dos defectos, uno
por lado:

**1. El match: un smoking no es un traje.** El guard de contexto de uso ya
existía (baño, dormir, interior, gym) y la etiqueta no estaba. Un saco de
smoking —solapa de satín, un botón, de noche y con moño— en una boda de día o
en una oficina es un disfraz. Entra `etiqueta` como contexto propio (smoking,
esmoquin, tuxedo, frac, jaquet, chaqué), en código y en la regla 4 del prompt:
si el ideal es traje de calle y el clóset tiene uno marino o gris, ESE es el
"parecido", nunca el smoking. Versión del match **m6 → m7**: los matches
cacheados se recalculan en la próxima visita (una llamada por persona) — sin
eso, el suyo seguiría diciendo "tienes".

**2. El generador: el negro no es "el" traje.** El modelo razonó *formal → gala
→ negro*, que es al revés de como se arma un guardarropa masculino. Práctica
profesional, no gusto: el primer traje es **marino** (oficina, boda de día,
cena — todo), el segundo **gris carbón**; el **negro es de etiqueta y luto**, de
día se ve fúnebre y no sustituye al marino; y la gala la hace mejor el smoking,
que es pieza aparte. Regla nueva `REGLA_SASTRERIA` en el prompt de la cápsula,
acotada a HOMBRE a propósito — para mujer no se inventa una regla que no se
midió (el sesgo masculino en mis reglas ya se pagó tres veces). No hay caché
que invalidar: sólo cambia lo que se genere de aquí en adelante.

**Lo que este release NO hace:** regenerar su cápsula ni su match. Lo primero es
una llamada a Opus (~40 s) que reemplaza la lista y sus decisiones; lo segundo
pasa solo al abrir esenciales. La verificación real es que él regenere y vea el
traje marino en "ya lo tienes" y el negro fuera de la lista.

## [0.2.316.0] - 2026-09-09 — los tres del módulo de esenciales, y la raíz común de dos

Roberto, revisando esenciales, reportó tres cosas. Dos resultaron ser el mismo
problema de fondo: **el `tipo` de una pieza lo escribe un LLM en texto libre, y
ese texto es a la vez la clave de la biblioteca de imágenes y el detalle que el
prompt nunca recibió.**

### 1. La explicación salía dos veces, y la segunda tapaba el resultado

*"Una vez que ya se genera me aparece esa página… creo que sería mejor si te
manda a la del por qué".*

Son dos hints distintos —`intro:esenciales-previa` antes del cuestionario e
`intro:esenciales` al ver la lista— y ninguno sabía del otro: explicación →
preguntas → esperar a que se arme → **la misma explicación otra vez**. Ahora la
previa cuenta como vista y se aterriza en la lista, con "por qué es tuya" arriba
(esa pantalla ya existía). Quien llega sin haber pasado por el cuestionario
sigue viendo la intro una vez.

### 2. "No se auto generan las imágenes": sí se generan, pero no se encontraban

El prewarm corre —de hecho corrió mientras él tomaba las capturas: 9 renders
entre las 11:18:37 y las 11:21:36— y **37 de sus 40 piezas ya tenían imagen**.
Lo que falló es la búsqueda: su calcetín esmeralda tenía render **desde el 26 de
agosto** bajo `calcetines__esmeralda__hombre`, y esa corrida de la cápsula
escribió el tipo `calcetin`. Clave distinta, imagen invisible, y la pantalla
ofreciendo generar de nuevo algo ya pagado.

Medido en las 316 imágenes de la biblioteca: **7 combos están duplicados** —
`short`/`shorts`, `chino`/`chinos`, `botin`/`botines` (×2), `sandalia`/`sandalias`,
`bailarina`/`balerina`, `aretes`/`arracadas`. Siete imágenes pagadas dos veces
por una `s`.

El tipo se canoniza antes de hacer la clave (`tipoCanonico`), y se BUSCA con la
canónica **y** con la cruda: las 316 existentes se guardaron con el tipo tal
cual, y canonizar a secas las habría dejado huérfanas para volverse a pagar.

**Lo que NO se toca:** los modificadores que sí cambian la prenda —
`sueter-grueso`, `camisa-lino`, `chamarra-piel`. Ahí la clave específica es una
virtud, y es justo lo que pide el punto 3.

### 3. El suéter con trenza: el modelo no se la inventó, nadie le dijo nada

*"No estoy seguro si el AI se inventó cosas… si era originalmente un crew neck
esmeralda o si estaba pensado con textura."*

La imagen está guardada bajo `sueter-grueso__esmeralda__hombre`: esa corrida
puso el detalle en el TIPO, y **el tipo llegaba a la API y ahí moría** — al
prompt sólo iba el nombre ("Suéter de lana esmeralda profundo", que no dice
grueso). Un suéter grueso se dibuja canónicamente con trenza.

Roberto eligió la opción A: *"si viene en el nombre o en un campo adicional el
detalle, va a ser más preciso el render y no va a inventar o tomar una imagen
que no es por ahorrarse"*. Dos cambios:

- **El tipo entra al prompt** cuando dice algo que el nombre calla.
- **Sin patrón declarado se pide tejido liso explícito.** Es el mismo argumento
  que el código ya tenía escrito para los estampados y que aquí faltaba: *"el
  silencio no se lee como 'sin patrón', se lee como 'tú decides'"*. Una cápsula
  quiere la versión más combinable de cada pieza, y ésa es la lisa. Si algún día
  la pieza declara su tejido, el default se calla solo.

## [0.2.315.1] - 2026-09-08 — el correo de bienvenida llevaba 47 días con el diseño muerto

Roberto, registrándose desde cero y viendo los dos correos juntos: *"está
chistoso y mal que el OTP de bienvenida trae el diseño viejo"*. El de acceso
llegaba en v3 (monocromo, caja negra); el de bienvenida en v2 — burdeos, Bodoni,
caja rosa.

**El repo estaba bien.** Los commits `8596e38` y `1695a05` (2026-07-23) pasaron
las **dos** plantillas al branding v3. Lo que falló fue el paso manual de
aplicarlas a Supabase: se aplicó una, el Magic Link. La de bienvenida se quedó
47 días correcta en el archivo y vieja en producción, y sólo se ve si te
registras de cero — cosa que nadie hacía.

**El arreglo va a la causa, no al síntoma:** `scripts/aplicar-email-templates.mjs`
manda las dos en una sola llamada, así "aplicar" vuelve a ser una acción
atómica. Antes de enviar se planta si a alguna plantilla le falta `{{ .Token }}`
(el correo quedaría inservible para entrar) o si trae rastros del branding v2.
Tiene `--dry-run`.

**De paso, la misma desincronía en el README** del directorio: su primer párrafo
describía la paleta v2 —"burdeos #722F37, Bodoni Moda + Hanken Grotesk"— seis
semanas después de que las plantillas dejaran de usarla. Corregido, con la nota
de por qué.

**Pendiente de Roberto** (necesita un token que sólo él puede crear): correr el
script con un PAT de Supabase y revocarlo. Hasta entonces el correo de
bienvenida sigue saliendo en v2 — el código de este release no lo cambia solo.

## [0.2.315.0] - 2026-09-08 — "afina tu estilo" se apaga para el release

Roberto: *"es algo que he probado muy poco, o sea, casi nada. Eventualmente sí
nos va a funcionar, pero ahorita no sé ni cómo afecta la parte de los estilos —
nos puede afectar más de lo que ayudar"*.

**Lo que hacía:** metía una línea al prompt del generador — *"empuja los looks
hacia ese aire"* — con el resumen de las fotos que subiste y, si el veredicto
era "ajustes" u "ojo", la nota honesta. Un empujón al vibe de TODOS tus looks.

**Lo que se sabe de si ayuda: nada.** Nunca pasó por un A/B ni por una ronda.

**Y una confusión que vale la pena dejar dicha, porque casi la cometo:** existe
un A/B ciego de 2026-08-04 donde "fotos de inspiración" perdió (2-5-5) — pero
ése era de `elegirInspiracion`, la biblioteca curada que el motor usa como
referencia, NO de esta feature. Citarlo aquí habría sido exactamente el error
que hoy quedó como regla 9 del improvement loop: evidencia que suena aplicable y
no lo es.

**Los números al apagarla:** 3 perfiles de 26 tenían referencia guardada
(alberto, ricardomc888, tatiana) y **ninguno está activo** — el más reciente
llevaba 10 días sin abrir la app, Tatiana 39. Apagar el efecto no le cambia los
looks a nadie que la esté usando.

**Qué se apaga, exactamente:**
- El motor deja de recibirla (`styleReferenceForEngine` → null). El juez del
  eval también, por el mismo camino: si el juez la viera y el generador no,
  estaría calificando contra un criterio que nunca recibió.
- Las tres puertas se cierran: el paso "afina tu estilo" del checklist del home,
  la tarjeta en Perfil, y `/perfil/referencia` redirige a Perfil.
- **El dato NO se borra.** Ni una foto, ni un resumen. Volver a encenderlo es
  cambiar `REFERENCIA_DE_ESTILO_ACTIVA` a `true` en `lib/estilo-referencia.ts`.

**El camino de vuelta queda probado.** `buildHomeChecklist` y
`styleReferenceForEngine` reciben el interruptor como parámetro (default: la
constante real), así los tests cubren encendido Y apagado. Sin eso habría que
borrar las pruebas del paso y reescribirlas el día que vuelva.

## [0.2.314.0] - 2026-09-08 — el clóset se ordena por dentro, en todas las categorías

Roberto, viendo su clóset: *"está muy cabrón que tengo una chamarra de mezclilla
junto a un abrigo de lana. Entiendo que todos caen en abrigo, pero podría haber
sus categorías"*. Y al rato: *"esto duele en todos — en los pantalones tengo
juntos pantalones, shorts, trajes de baño y pantalones de ejercicio"*.

Tenía razón dos veces, y la segunda era la grande.

**Existía, pero casi nadie lo veía.** La subdivisión estaba sólo para Abrigos
(Chamarras · Sobrecamisas · Chalecos) y **únicamente al filtrar la categoría**.
Quien abre el clóset —el caso normal— veía el grid plano. Ahora los subgrupos
salen siempre; al filtrar siguen igual.

**Y donde existía, no alcanzaba.** Su cajón "Chamarras" acababa con siete
prendas donde conviven la de piel y la impermeable técnica. Se parte el grupo
que importa: **Parkas y plumas** aparte de **Chamarras**. La ultraligera y la
de piel no se ponen el mismo día ni con el mismo look — ése es el corte que
pidió, dicho con sombrero de stylist: en abrigos la línea que decide es cuánto
abriga.

**La taxonomía completa, medida contra sus 147 prendas reales:**

| Categoría | Subgrupos |
|---|---|
| Arriba (49) | Camisas 9 · Polos 9 · Playeras y camisetas 19 · Suéteres y punto 11 · Sudaderas 1 |
| Abajo (31) | **Trajes de baño 4** · De vestir 11 · Shorts y bermudas 3 · Chinos y casuales 8 · Jeans 3 · Deportivos 1 |
| Calzado (20) | De vestir 5 · Mocasines 3 · Botines y botas 4 · Tenis 7 · Sandalias 1 |
| Abrigos (14) | Parkas y plumas 3 · Abrigos y gabardinas 3 · Chamarras 7 · Sobrecamisas 1 |
| Accesorios (24) | Corbatas y moños 10 · Cinturones 3 · Bufandas 3 · Lentes 6 · Gorras 1 · Relojes 1 |
| Sacos (9) | sin partir — nueve prendas caben en una pantalla |

**Una sola prenda de 147 no encaja** ("Pantalón negro", ambiguo de por sí) y cae
al cajón "Otros", al final.

**El traje de baño va primero en Abajo**, a propósito: es lo único que nunca
entra en un look de diario, y si cae al cajón general la categoría entera se lee
como revuelta.

**Por nombre y no por `subtipo`, midiendo.** El dato bueno sería `subtipo`, pero
está lleno en 4 de sus 14 abrigos, mientras que los nombres son descriptivos al
100%. Hoy el nombre acierta más; el día que la visión llene el campo, el único
archivo que cambia es `lib/closet-subgrupos.ts`.

**Lo que cazó el test** (con sus nombres reales, no inventados): "caqui" y
"lino" se robaban las bermudas y el short para el cajón de chinos, y "Abrigo
impermeable técnico" caía en abrigos en vez de parkas. Los dos eran errores de
orden en mi taxonomía, encontrados antes de llegar a la pantalla.

Y el catch-all se llama **"Otros"** cuando el encabezado de la categoría ya está
a la vista: sin eso quedaba "PANTALONES › Pantalones".

## [0.2.313.3] - 2026-09-08 — el tile de añadir prendas dice a dónde van y qué acepta

Roberto, precisando: su nota sobre "sube una o varias prendas de golpe" era
para el TILE del home, no para el tip. **El tip vuelve a su copy original** (él:
"estaba bien como lo teníamos"), y el tile cambia — con dos problemas propios
que salieron al mirarlo:

- **"Sube varias de golpe" era la frase que la hoja de adentro ya había
  desechado.** En `ADD_OPTIONS` (components/add-options.tsx) está escrito el
  porqué: *"pedir un ritual de mudanza para subir unos tenis espantaba"*. La
  puerta dejó de pedir el ritual; el tile de afuera se quedó pidiéndolo.
- **Y hablaba sólo de subir fotos, cuando detrás hay DOS caminos** y uno no usa
  la cámara: marcar básicos de la biblioteca — justo el atajo que esquiva la
  tarde de catalogar. El subtítulo decía la mitad de lo que hay.

Queda: **añadir prendas a tu clóset** · *una o varias — con foto o sin ella*.
El título dice el destino (que antes se adivinaba), el subtítulo dice qué
acepta sin exigir un lote. Medidos con la fuente real a 375 px: 180 px y 185 px
de 273 disponibles — una línea cada uno, sin partirse.

## [0.2.313.2] - 2026-09-08 — el tip de "añadir prendas", en una línea

Verificado en prod por Roberto que la nota ya se ve (v0.2.313.1). Su nota
sobre el texto: "aquí pondría 'sube una o varias prendas de golpe'". Tres
líneas de serif eran demasiado para un coach-mark. Queda su frase con el
remate de qué gana: *sube una o varias prendas de golpe — yo las reconozco y
las guardo*.

## [0.2.313.1] - 2026-09-08 — el hint marcaba el tile pero no decía nada

Roberto, con el home recién desplegado: "nada más se marcó lo de añadir
prendas, pero no sale ahí un textito explicando". Reproducido en local: la nota
SÍ estaba en el DOM —texto correcto, 163 px de alto, colocada bajo el tile—
pero `visibility: hidden`. El coach-mark esconde la nota hasta medir su alto
(`noteH`) para colocarla sin salto, y esa medida se quedó en 0.

**Lo honesto:** la causa exacta no quedó demostrada. La hipótesis de una
carrera entre `ready` y `mounted` no se reproduce en jsdom con ni sin `act()`
(React aplana los efectos), así que el arreglo no apuesta a una sola causa:

- La nota se mide **en cuanto existe el nodo** (callback ref), sin depender de
  en qué render apareció. Cubre cualquier orden de efectos.
- Se mide con **`offsetHeight`** (alto de layout, ignora transforms). Cubre una
  animación de entrada que arranque en escala 0, donde
  `getBoundingClientRect()` mide 0 y el ResizeObserver —que sólo ve cambios de
  layout— nunca avisaría.
- El efecto de seguimiento depende también de `mounted`.

Test de componente sin `act()` que monta el target antes que el hint y exige
hoyo + nota visible + texto; y "entendido" marca visto y quita el tip.

No verificado en pantalla: el dev server local sirvió `/hoy` en 2-3 s pero la
pestaña del panel (oculta) nunca terminó de hidratar la página. Se verifica en
producción: Perfil → "volver a ver los tips" → home.

## [0.2.313.0] - 2026-09-08 — lo que Roberto vio al llegar al home desde cero

Cuatro comentarios tras el wow con la cuenta de prueba; tres cambios y un
"no, y aquí está el porqué".

**"El último look creado" no era el que creé.** Cierto: eligió "Sutileza en
Burdeos" y el home le enseñó "Negro con Actitud". `loadUltimoLook` ordenaba por
`created_at` y el wow genera tres en 17 segundos: ganaba el último del trío,
no el elegido. Dos arreglos que se necesitan mutuamente:
- El wow **persiste la elección** ("empezar con «X»" y cambiar de look bajo el
  👎) con `look_date` = el día que lo hiciste tuyo. Sólo `look_date`, NO
  `is_look_of_day`, a propósito: con esa bandera el home deja de abrir en el
  hub y abre directo en el look — lo contrario de "entrar a la app". Ninguna
  lectura de `look_date` va sin `is_look_of_day`, así que no choca con nada.
- **El último look es el que hiciste tuyo**, no el último que se generó:
  look del día, marcado por el wow, planeado, favorito o ya probado puesto. Lo
  que no tiene ninguna marca es una alternativa que nunca elegiste. Sin marcas
  (looks viejos), el más reciente, como siempre. Regla pura con test — incluido
  el caso de Roberto, que se arregla solo porque su elegido tiene try-on.

**Los hints "descuadrados".** No era el rediseño: el banner "hay una versión
nueva" monta DESPUÉS de que el spotlight midió su elemento y corre todo ~90 px
hacia abajo — el hoyo iluminaba el pie de la card de arriba y la nota tapaba
el tile. El coach-mark ahora re-mide con un `ResizeObserver` sobre `<body>`;
el resize de ventana no veía ese salto.

**El orden de los hints.** Roberto: "lo primero debería incentivar a que carguen
fotos de su multi upload, no el fit check; en ese momento no lo van a hacer".
Los datos le dan la razón a medias, y bastan: de 6 usuarias reales que vieron el
tip del fit check en su primera visita, **3 subieron ropa propia en las 24 h
siguientes sin que nada las llevara ahí** (7, 3 y 9 prendas) y 2 hicieron fit
check. Subir ropa es lo que ya quieren hacer; el tip les ahorra buscar dónde.
Hint nuevo `hoy-prendas` (spotlight al tile "añadir prendas"), primero. El fit
check pasa a la segunda visita — un tip por visita — no desaparece: 4 de 7 lo
hicieron alguna vez.

**Cuáles hay y en qué orden, para que quede claro:** en el home, `hoy-prendas`
→ `hoy-fitcheck` → (con look de hoy) `fab-generar` → `hoy-tryon` → (a los 3
días) `viaje`. Uno por visita; el primero que encuentre su elemento.

## [0.2.312.0] - 2026-09-08 — en el primer look, pedir otro vive bajo el 👎

Roberto, revisando el wow: "siento que mucha gente le va a empezar a picar lo
de 'otro look' y los va a mandar a las tres opciones; en vez de avanzar, van a
regresar". Dos cosas que el código y la base dijeron al revisarlo:

- **El miedo no estaba medido, ni se podía medir.** El "otro look" del wow no
  emitía ningún evento — los 5 `another_look` de la base son de Hoy, con razón.
  Nadie sabía si lo tocaba el 5 % o el 50 %.
- **"Mandarlo directo a la app" ya se probó y se quitó.** El 👍/👎 navegaba
  ("me gusta / no me gustó → siguiente") y se revirtió porque *"un voto lo
  sacaba de la pantalla, lo cual sorprendía"*. Auto-avanzar tras el render es
  la misma clase de cosa. El botón negro es la puerta; se queda.

**Lo que cambia:** el botón "otro look" se va del wow. Al tocar 👎 se registra
el voto y aparece, ahí mismo, *"¿probamos otro de los tres?"* con los otros dos
looks del trío (ya generados, no cuesta) — un tap y cambia el look sin volver al
picker. Con 👍 no aparece nada más: el único camino que queda es entrar a la
app. Es lo mismo que Hoy hizo el 2026-08-12 al quitar su "otro look": el atajo
de pedir otro sin decir por qué es sospechoso número uno de que el feedback
esté seco — hoy sólo **5 de 24** personas votan su primer look. El que quiere
otro, primero dice que no le gustó.

**Y la medición que faltaba:** evento nuevo `wow_otro_look` (`{de, a}`) cada
vez que alguien elige uno de los otros dos. Migración 0155 (añade el tipo al
CHECK de `events`, ya aplicada). Con la cohorte de 10 la hipótesis tendrá
número.

`LookDetail`: `onOtroLook` pasa a opcional (el historial lo conserva) y gana el
slot `bajoVotoNegativo`. Test de componente con la decisión: sin botón suelto
en el wow, alternativas sólo tras 👎, nada tras 👍, el 👎 sigue votando.

## [0.2.311.1] - 2026-09-08 — la landing prometía "~90 s" para un paso que mide 4 minutos

En "Cómo funciona", el paso 1 (likes de estilo + quiz de color) llevaba la
píldora `Una sola vez · ~90 s`. Lo medido en la auditoría del 09-01 para ese
tramo es **~4 min de mediana** (143 s + 105 s, n = 18); Roberto hoy, 2 min 38 s.
Estaba mal por 2.5× — la misma clase de promesa que la auditoría mató en el
hero ("en menos de 2 minutos"), sobreviviendo en letra chica.

Queda `Una sola vez`. Sin número: el h2 de arriba ya dice "en minutos" y
repetirlo sobra; lo que esa píldora vende es que no se vuelve a preguntar. Un
número que no se cumple no vende nada.

## [0.2.311.0] - 2026-09-08 — motor v74: ninguna camisa bajo la overshirt

Roberto, probando el flujo desde cero con la cuenta de prueba: el segundo look
del wow fue camisa de mezclilla + overshirt oliva + pantalón técnico + tenis
blancos, con el tip "deja la overshirt abierta para que se vea el cuello de la
camisa de mezclilla". "Friteó, propuso algo que ni al caso, y que ya habíamos
detectado en las pruebas que no debía ir."

Cierto, y peor de lo que sonaba. La regla 25 del motor (v61, 24 de agosto)
cazaba la camisa "de vestir" bajo la overshirt y exentaba la de mezclilla y
franela con el comentario "así votó él". **No había votado eso.** El único voto
que existe sobre mezclilla + overshirt es del 22 de agosto —dos días ANTES de
escribir la excepción— y es un 👎 textual: "para mí no va esa camisa mezclilla
con esa over shirt". Contados en el comparador, sus votos sobre algo con cuello
bajo la overshirt son 0 👍 / 6 👎 en cinco rondas; con camiseta debajo, 8 👍 / 1
👎. La excepción se escribió contra la única evidencia que había.

Y la razón de que nadie lo viera es de instrumento: ese 👎 no tiene marca
(votó el par y comentó, sin marcar el look), y la ablación sólo cuenta marcas.
Queda como regla 9 del loop: "así votó él" se cita con ronda y par, o no se
escribe.

**v74, una sola regla de código:** `camisa-bajo-overshirt` dispara con
cualquier camisa — de vestir, oxford, mezclilla, franela, lino de manga corta —
y el reparador mete una camiseta lisa, que es la alternativa que sus votos
aprueban, no una adivinada. "Sobrecamisa" contiene "camisa" y ya no se acusa a
sí misma. El polo (1 señal, "INVESTIGA") queda fuera hasta la segunda. Los
jueces reciben el texto nuevo; el del generador no cambia. Ablación
`sin-reglas-v74` en el comparador, por si un día hay que medirla al revés.

**Medido con la báscula temática del eval (884fb900, `--solo "templado"`, 51
looks, sin voto de Roberto, precedente de v68):** 0 looks entregados con camisa
+ overshirt; los 4 que llevan overshirt llevan camiseta. Ablación: dispara en 0
de sus 372 👍. Honestidad: el eval guarda las violaciones del look ENTREGADO,
no lo que el generador propuso, así que no dice si la regla reparó algo o si el
generador ya no lo armó; y costó $6.36, no los ~$2 estimados — "templado"
agarró 7 briefs, no 3. Los tests reproducen los dos looks reales: el del 👎 y el
del wow.

## [0.2.310.3] - 2026-09-08 — el header tenía dos botones para la misma puerta

Roberto, viendo el header de la landing: "¿cuál es la diferencia entre estos dos
botones? Debería de haber solo uno". Tenía razón, y el código lo confirma:
"Entrar" iba a `/login` y "Armar mi look" bajaba al formulario del hero, que
hace `router.push("/login?email=…")`. Los dos terminaban en el mismo lugar.

**El patrón de dos botones existe para separar dos audiencias** —quien ya tiene
cuenta y quien no— y con código al correo esa separación no existe: es el mismo
formulario y el sistema decide solo si eres nueva o vuelves. Dos puertas
idénticas le pedían al visitante una decisión que no cambia nada, en la primera
pantalla, que es justo donde el TTV ya va perdiendo.

Es residuo de la waitlist: hasta el 2026-09-06 "armar mi look" sí llevaba a otro
lado (te anotaba en una tabla). Se abrió el registro (bloque B5), el formulario
cambió de destino y el header se quedó con la forma de cuando eran dos cosas.

Queda un botón, el CTA. La única duda que deja —"¿y si ya tengo cuenta?"— la
tapa una línea fina bajo el campo del hero: *¿ya tienes cuenta? es el mismo
correo*. Seis palabras en vez de un segundo botón.

Se fue también `.hlogin` del CSS, que ya no tenía dueño.

## [0.2.310.2] - 2026-09-08 — el loader decía "el clima de hoy" en looks para mañana

Val reportó que si pedía un look para mañana, la app le tomaba el clima de hoy.
Revisando sus datos el dato estaba BIEN: sus tres looks planeados llevaban 19°
con tormenta, que es el pronóstico de mañana en Querétaro, no los 22° de hoy.
Ella misma encontró de dónde venía la confusión: "me confundí con los mensajes
que salen cuando te está preparando el look... dice clima de hoy".

Y tenía razón. La frase del "generando" estaba escrita a mano en
`lib/gen-frases.ts`: `checando el clima de hoy: 19°, con lluvia…`. El número
salía del pronóstico correcto y la etiqueta de al lado lo desmentía. La app le
enseñó el dato bueno y le dijo que era el malo.

Ahora la frase toma el día del look: "de hoy", "de mañana", "del sábado 12" —
con la contracción resuelta, porque `fechaLegible()` ya devuelve el artículo.
La etiqueta viaja desde `hoy-client` con `plannedFor`, que existía desde que se
construyeron los looks por adelantado y esta línea nunca leyó. El default de la
frase de ocasión ("armando algo a tu medida para hoy…") va con la misma
etiqueta.

**El blindaje importa más que el fix.** El parámetro nuevo lleva default `null`,
así que un llamador futuro puede olvidarlo — que es exactamente cómo nació este
bug. Por eso, si el look ES para otro día pero nadie pasó la etiqueta, la frase
dice "de ese día" en vez de "de hoy": vago, pero nunca falso. Hay un test que lo
fija, junto con los de "mañana" y la contracción.

El wow del onboarding no cambia: ese look es de hoy por definición.

## [0.2.310.1] - 2026-09-08 — la prenda propuesta que no salía en el render

Roberto, sobre el paso 4 de hombre: la tarjeta "te propongo" listaba una
camiseta BLANCA y el try-on de al lado enseña al hombre con una camiseta GRIS
bajo el saco. La landing promete "los ves puestos en ti" y ahí mismo se
contradecía. `public/landing/h/prop-tee.png` pasa a ser la playera gris, que
ya existía en el hero (`hero-p2.png`, la misma prenda del mismo look). Las
otras tres (jeans oscuros, saco marino, loafers café) ya coincidían, y la
versión de mujer estaba bien y no se toca.

El desajuste es viejo, no lo trajo el rediseño: sólo se volvió visible al poner
el "antes" en camiseta blanca (v0.2.308.2), porque el ojo ya no tenía la
sobrecamisa gris distrayendo.

## [0.2.310.0] - 2026-09-08 — tres secciones en negro: la landing agarra ritmo

Roberto, mirando la página entera: "todo es del mismo tono, te pierdes cuando
empieza una sección u otra". Cierto, y con causa doble. Las once secciones eran
idénticas — mismo papel, mismo relleno de 64 px y una hairline de 1 px como
única separación — y el 2026-09-07 se borró el bloque de objeción al meter la
sección del carrete: era el ÚNICO respiro oscuro que le quedaba a la landing.

**Las tres, elegidas por significado y no por alternancia** (alternar una sí y
una no es lo que hace que una página se lea como plantilla):

- **01 · el reframe** ("decidir, cada mañana, agota"): es la sección más corta,
  un titular y un párrafo. En negro se lee como manifiesto. Entró después de
  ver la página completa en tira: con sólo dos negros el primer tercio seguía
  plano — cinco secciones claras seguidas, tres columnas de scroll en móvil.
- **05 · try-on**: la que casi se justifica sola. En la app, ver el look puesto
  ES el único momento oscuro del sistema; la landing enseña ese momento tal
  como se ve.
- **10 · el cierre**: cerrar en negro marca el final y el botón blanco pega.

Descartadas las de texto largo con listas ("para quién es"), que en negro pesan
y cuestan legibilidad.

**Cómo está hecho — tema por ámbito, no repintado a mano.** `.tema-oscuro` en
`globals.css` redefine los tokens `--c-*` para todo lo que cuelga de él: los
hijos siguen pidiendo `var(--c-ink)` o `bg-surface` y no se enteran de que
están sobre negro (el botón del cierre se volvió blanco solo). Detalles que
importan:

- El negro es el MISMO `#0a0a0a` del try-on. No es un negro nuevo: es el que el
  sistema ya tenía escrito a mano en un solo sitio.
- Los tokens de uso ahora apuntan a tokens fuente (`--claro-*` / `--oscuro-*`).
  La indirección existe para que `.tema-claro` devuelva el tema claro sin
  repetir un solo hex — que es exactamente como esta paleta ya se rompió una vez.
- `.tema-claro` no es adorno: las dos tarjetas del try-on lo llevan porque las
  fotos de prenda traen su fondo crema quemado y se integran con
  `mix-blend-mode: multiply`; sobre negro, multiply las apaga por completo.
- Las clases de tema declaran SÓLO tokens, nunca `background` ni `color`:
  pintar desde ahí le ganaría en silencio a las utilidades de Tailwind. Pinta
  quien usa el tema (`.oscura`, en el módulo de la landing).

NO es dark mode: sigue diferido y no responde a la preferencia del sistema.
DESIGN.md actualizado (la frase "el try-on es la única superficie oscura" ya no
era cierta). El pie de página se queda claro por ahora.

## [0.2.309.0] - 2026-09-08 — el toggle mujer/hombre, pegado a lo que cambia

Estaba ENCIMA del header: una barra suelta, lo primerísimo de la página, antes
de la marca. Dos problemas: aparecía antes de que hubiera algo que cambiar, y
empujaba el header y el hero hacia abajo en el primer pantallazo, que es donde
se decide si alguien se queda.

Ahora va debajo del header y pegado al hero, que es lo que modifica. El header
sigue sticky y el toggle se va con el scroll. Espaciado: 20 px arriba y el hero
que le sigue baja su padding a 22 px (`.genderToggle + .hero`), porque los dos
aires se sumaban y el control quedaba flotando lejos de lo que controla.

## [0.2.308.3] - 2026-09-08 — el hero de hombre también arranca en camiseta blanca

Cierra el paralelo con la versión de mujer, cuyo "antes" del hero es camiseta
blanca lisa + jeans. El de hombre arrancaba en camiseta gris, que además es
casi la misma playera gris que el look propuesto pone debajo del saco: el
antes y el después compartían prenda. Ahora el antes es camiseta blanca y el
salto se lee — blanca sola → saco marino sobre playera gris, jeans oscuros y
mocasines café, que es exactamente lo que listan las cuatro prendas de al lado.

Editada con el modelo de imagen del producto: sólo cambia el color de la
playera; misma persona, corte, pliegues, pose, jeans, tenis, muro y luz.

## [0.2.308.2] - 2026-09-08 — el "antes" del try-on de hombre, sin la capa

En la demo "pruébatelo" del paso 4, el antes de hombre traía una sobrecamisa
gris abierta sobre la camiseta. Dos problemas: rompía el paralelo con la
versión de mujer, que arranca en ropa base (camiseta lisa + jeans), y la capa
gris abierta compite visualmente con el blazer marino del después — el
crossfade casi no se leía. Ahora el antes es camiseta blanca + jeans + tenis,
misma persona, misma pose, mismo muro.

La imagen se editó con el mismo modelo de imagen del producto
(`lib/gemini-imagen.ts`), pidiéndole quitar SOLO la sobrecamisa y conservar
cara, cuerpo, pose, encuadre, fondo y luz. El hero de hombre ya estaba bien
(camiseta gris lisa) y no se tocó.

## [0.2.308.1] - 2026-09-08 — las tarjetas del paso 1 salen del mazo real

Las tres tarjetas "sí / sí / no" de "Me dices quién eres" eran fotos viejas
(calle cálida, otro casting). Roberto pidió usar las del mazo nuevo del
onboarding (`public/looks/`, pipeline `gen-looks-genz.mjs`), que son las que
la persona va a ver de verdad al entrar. Mujer: minimalista y casual sin
esfuerzo como "sí", Y2K como "no". Hombre: smart casual (pedido explícito) y
minimalista como "sí", Y2K como "no". Misma proporción 3:4, mismos nombres de
archivo, sin tocar código.

## [0.2.308.0] - 2026-09-08 — "de esa foto salen estas 5": fotos reales y renders del pipeline

Roberto no quiso una foto de stock en "03 · Tu ropa de verdad": pasó dos fotos
de Instagram reales (una de hombre, una de mujer) y pidió que se extrajeran
TODAS las prendas, "para que se sienta la funcionalidad".

- `scripts/landing-ig-tiles.ts`: lee la foto con `leerPrendas` (la misma
  visión que el carrete) y dibuja cada prenda con `extraerPrendaDeFoto` (el
  mismo extractor imagen→imagen). Cero retoque a mano; lo que se ve en la
  landing es lo que la app hace. Costó ~$1.35 (10 renders + 2 lecturas).
- Mujer: body blanco de escote cuadrado, pantalón de vestir negro, cinturón de
  piel café, tenis blancos con estoperoles, bolsa hobo de piel. Hombre: abrigo
  de lana gris oscuro, suéter de cuello alto negro, pantalón de vestir negro,
  botas Chelsea negras, gafas de sol. La visión leyó las 10 bien a la primera.
- La sección pasa de 3 a 5 tiles por género (fila de 5 en móvil, columna en
  desktop; la foto se estira a la altura de la columna). El pie dice "salen
  estas 5". Los assets van en JPG (~65 KB por tile, ~450 KB por foto) en vez
  de los PNG de 500 KB que salen del extractor; a la foto de mujer se le cortó
  la franja superior con el ícono de recorte del screenshot de iOS.
- Ajuste de UI pendiente por decisión de Roberto ("luego vemos"): en móvil los
  cinco tiles quedan de ~60 px.

## [0.2.307.1] - 2026-09-08 — la landing deja de prometer el clóset abierto

Roberto, al revisar v0.2.307.0: "si tomas una foto así del clóset a la mala,
no se van a cargar las cosas". El lector de prendas se midió sobre fotos de
gente vestida, nunca sobre ropa colgada. Se quitan las dos frases que lo
prometían (paso 2 y punto 03 de "Tu ropa de verdad") y en su lugar se cuenta
lo que sí pasa: la ropa entra con fotos donde ya sales vestida y cada prenda
queda con su foto limpia. Leer un clóset abierto queda en TODOS.md como
función por construir y medir.

## [0.2.307.0] - 2026-09-07 — la landing cuenta lo que la app ya hace

Salió de cruzar stailist.co contra producción: tres funciones que existen
desde hace semanas no aparecían, y una estaba contada al revés. Diseño en
`claude-design-handoffs-stailist/design_handoff_landing_bloques` (Claude
Design, a partir de `docs/designs/landing-prompt-cd-2026-09.md`).

- **Nueva sección "03 · Tu ropa de verdad"**: el carrete. La landing decía "le
  tomas una foto a esa prenda especial" y "¿tengo que subir foto de cada
  prenda?", que suena a una foto por prenda. La puerta real es al revés: fotos
  donde ya sales vestida (carrete, Instagram, espejo) y la IA separa cada
  prenda. Un tercio de las prendas de la base entró así. Visual "de esa foto
  salen estas 3" con el MISMO outfit en foto y tiles, por género (mujer:
  `look-casual`; hombre: `b1-normal`). El bloque de objeción que vivía después
  del try-on se elimina: esta sección lo responde. Las secciones siguientes
  renumeran 04-10.
- **Paso 3 de "02 Cómo funciona" → "Me dices qué necesitas. Hoy o el sábado."**
  Vendía sólo el día; el wizard planea cualquier día con el clima de la hora
  en que te vistes. Visual: chips de ocasión (+ "una boda"), fila de días con
  el sábado en tinta y la línea "te vistes a las 7 pm · 22° · despejado".
- **Bloque C de "08 Y se queda contigo" → fit check** ("Te digo cómo se ve").
  No aparecía ni una vez y es la única fuente de la señal de oro. La tarjeta
  enseña sólo el ajuste, como responde de verdad `lib/espejo.ts`: nunca una
  nota, nunca un check. La fila pasa de 2 a 3 columnas.
- Paso 2: "una foto de tu clóset abierto: yo saco las prendas por ti, no una
  por una".

CSS nuevo sólo con tokens existentes (`.reel`, `.days`, `.reply`); el gris del
día activo sale de `color-mix` sobre `--c-on-accent`, no de un hex nuevo. Se
borran las 6 reglas huérfanas de la objeción.

## [0.2.306.0] - 2026-09-07 — B6 replanteado y los docs dejan de mentir

Primer paso de B6 (la deuda que no bloqueaba abrir). Antes de tocar código se
revisó el bloque punto por punto con Roberto, contra el código y la base:

- **El toggle de "cortes cruzados" muere**. Oversize y slim no son cortes "de
  hombre" ni "de mujer": son una dimensión dentro de cada segmento. La oxford
  holgada que pidió Val es una "camisa oxford oversize" del catálogo de mujer.
  Medido: mujer 62/43/27 (entallado/recto/holgado) y 121 sin corte; hombre
  10/81/4 y 104 sin corte. Ese es el B6.2 nuevo.
- **El hallazgo de accesibilidad no se sostiene**: 6 de los 9 botones que la
  auditoría citaba tienen texto visible y un conteo sobre toda la app da 0
  botones de sólo ícono sin etiqueta. El bloqueo del zoom es a propósito (#14).
  Fuera del bloque.
- **Las dos escalas de formalidad NO se fusionan** (prenda: 3 niveles; evento:
  5). Se renombran y se protege el puente. Sigue en el bloque.
- Trajes en onboarding: cerrado sin código (Trajes = las dos piezas).

Lo que sí cambió en este commit:

- `docs/USER-JOURNEY.md` reescrito de cero contra el código: 9 pantallas, OTP,
  27 cartas, 57/53 básicos, motor v73 en Gemini 3.5 Flash con juez Sonnet 5,
  PWA hecha, 25 perfiles reales, promesa de 2 minutos retirada. Llevaba desde
  junio describiendo un producto que no existía.
- La spec `docs/designs/mvp-onboarding-90s.md` pasa a `status: HISTORICO`.
- CLAUDE.md: salvedad de los modelos de imagen (`lib/gemini-imagen.ts`).
- Comentario de `onboarding-progress.tsx` que hablaba de burdeos.
- Base: el pantalón de traje de Ricardo (`638824a8`) nació del render del saco
  y decía `source='archetype'` sin arquetipo; ahora `photo`, como los otros dos
  pares generados igual. Los 2 pantalones de franela de Roberto sin imagen
  siguen ahí: falta su decisión (foto o render).

## [0.2.305.0] - 2026-09-07 — el nombre del look, en nuestro alfabeto

Salió de mirar el uso de Val: el 3 de septiembre un look de producción se
tituló "商务 Fluida y moderna". El modelo se fue a otro idioma en la primera
palabra y nada lo detuvo — el juez mira las prendas, no el título, y el schema
sólo exige un string. Es un fallo visible en la pantalla más importante y
ningún test lo iba a ver.

`lib/engine/titulo.ts` limpia el nombre antes de guardarlo, en las cuatro
rutas que lo escriben: conserva letras latinas con acentos, dígitos y la
puntuación de un título en español; quita ideogramas, emojis y símbolos; si no
queda nada legible, "tu look". No es un cambio del motor (regla 4 del
improvement loop: lo comprobable va en código): no cambia qué look sale.

Lo que NO se toca todavía, y por qué: 23 de los últimos 139 títulos dicen "con
actitud" (17%) y 8 "bajo la lluvia". Es un tic del modelo, no del arquetipo ni
del prompt (medido: la tasa es igual con y sin la palabra en el perfil). Quitarlo
es tocar el prompt, y eso exige una ronda medida contra la versión anterior —
el loop está en pausa desde el 2026-08-25 por decisión documentada. Queda
anotado como candidata.

## [0.2.304.0] - 2026-09-06 — B5: la puerta abierta

Último bloque del plan post-auditoría antes de la deuda. Decisión de Roberto:
apertura TOTAL, sin lotes. Desde esta versión cualquiera entra a stailist con
su correo y un código.

### Lo que cae

El candado de la beta cerrada era el trigger `enforce_allowlist_on_signup`
sobre `auth.users` (migración 0003) más el RPC `is_email_allowed` que el login
consultaba antes de mandar el código. Los dos salen (migración 0154 y
`app/login/actions.ts`). La tabla `allowlist` y `/admin/acceso` se quedan: una
invitación sigue siendo un link que pre-llena el correo, y no hace daño.

La lista de espera de la landing deja de existir. "Armar mi primer look" ahora
lleva al login con el correo puesto, en vez de anotarte en una tabla y decirte
"por ahora es beta privada" — prometía un look y entregaba una waitlist. La
tabla `waitlist` queda como histórico (44 correos a los que ahora sí se les
puede avisar); `join_waitlist` deja de ser llamable por `anon`.

### Lo que entra en su lugar

- **Ritmo del login** (`lib/ritmo-login.ts`, tabla `login_intentos`): 3
  códigos por correo y hora, 10 por IP y hora. El cooldown de 60 s que había
  vivía en el botón, o sea que no contaba; con registro abierto el formulario
  era una máquina de mandar correos a quien sea desde stailist.co. Al topar,
  el mensaje dice dónde buscar el código que ya se mandó, no "bloqueado".
- **Cron diario de limpieza** (`/api/cron/limpieza`): pedir un código crea el
  usuario antes de que la persona teclee nada; quien se equivocó de correo o
  se arrepintió deja una cuenta vacía para siempre (los "perfiles sin género
  que nunca entraron" del brief eran esto). Siete días en paso 0 sin nada
  dentro y se borra. También tira los intentos de login con más de un día:
  guardar correos ajenos más de lo necesario es lo que el aviso de privacidad
  dice que no hacemos.
- **Compartir el link** por fin muestra algo: `metadataBase`, Open Graph, una
  imagen generada (`app/opengraph-image.tsx`) con el wordmark y la línea de la
  landing, `robots.txt` que sólo deja indexar lo público, y `sitemap.xml`.
- `README.md`: el repo es público y no tenía.

### Copy

La landing ya no dice "beta privada · solo por invitación": dice "sin
contraseña · sin tarjeta · español". El login pierde el estado "pídele tu lugar
a Roberto". El correo de invitación deja de hablar de "la beta". CLAUDE.md y el
USER-JOURNEY dejan de describir un candado que ya no existe.

## [0.2.303.0] - 2026-09-06 — B2: dueña de sus datos

Bloque legal y de cuenta del plan post-auditoría. Es lo que faltaba para que
un desconocido pudiera entrar sin que la app le prometiera algo que no cumple.

### El aviso de privacidad existía como un link a "#"

Ahora hay `/privacidad` y `/terminos`, públicos (se leen sin cuenta y antes de
crearla), escritos en la voz de la casa y con lo que la app HACE: qué guarda,
para qué, quién lo ve (Supabase, Gemini, Claude, Postmark, Vercel, Open-Meteo y
qué le llega a cada uno), cuánto dura, el flujo de menores, y cómo borrarlo.
Enlazados desde la landing, el login ("al entrar aceptas…"), la pantalla de
edad y la página del tutor. Si algo de ahí deja de ser cierto, se cambia en el
mismo commit — es una página de producto, no un formulario.

### "Borrar mi cuenta" es un botón, no un correo

Hasta hoy la única vía era `scripts/reset-usuario.ts` desde la terminal de
Roberto, y además CONSERVABA la cuenta por diseño. Ahora vive en Perfil ›
cuenta, al final y en gris, con doble confirmación (abrir y escribir "borrar").
Borra en orden: los archivos de Storage con la sesión viva (avatar, cara,
sheet, fotos de prendas, renders, try-ons, fit checks, referencias), después
las filas y el usuario de auth en una transacción (`lib/borrar-cuenta.ts`).
Un test obliga a que esa lista de tablas y la del script de reset no deriven.

### Correos: opt-in

Decisión de Roberto (2026-09-06). El default de `email_semanal` vuelve a 'off'
(migración 0153; los perfiles existentes no se tocan). La pregunta se hace UNA
vez, como card del home tras el primer 👍 —no como modal encima del look, que
es donde ya vive el prompt de instalar la app— y cualquiera de las dos
respuestas la retira. En Perfil › cuenta hay un interruptor para cambiar de
idea en los dos sentidos. Decir que no deja evento (`email_unsubscribed`).

### La edad ya no es una trampa

Era inmutable: quien se equivocaba de rango quedaba atrapado hasta que Roberto
lo corrigiera a mano. Ahora se corrige en Perfil, con el MISMO SQL que el
onboarding (`lib/edad-guardar.ts`, para que no deriven): pasar a 13-17 invalida
cualquier permiso previo y pide correo de tutor.

## [0.2.302.0] - 2026-09-06 — B4: el instrumento honesto

Cuarto bloque del plan post-auditoría (el tercero, recortar el onboarding,
quedó cancelado por decisión de Roberto: lo recorrió varias veces y lo ve
bien). Éste no cambia lo que la usuaria ve; cambia lo que se puede SABER.

### El criterio #1 del experimento se medía mal

"Primer look en menos de 2 minutos" se calculaba desde `profiles.created_at`,
que es el momento en que la persona TECLEA su correo — antes de ir al buzón,
antes del código, a veces un día antes de abrir la app. Cinco de los
veintitrés valores guardados eran de horas o de meses, y el KPI del admin los
promediaba sin mirar.

Ahora el reloj arranca cuando pisa la primera pantalla del onboarding
(`profiles.onboarding_started_at`, escrito una sola vez), el admin descarta
lo que pase de dos horas, y además de un total hay una tabla por tramo: cuánto
tarda cada paso, en mediana. Corrida contra producción al escribir esto (n=25):
gustos → colorimetría 1m 21s · colorimetría → básicos 1m 41s · básicos →
objetivo 9s · objetivo → primer look 47s. Los tramos anteriores a los swipes
(abrir la app, género, edad) empiezan a llenarse desde este deploy: hasta hoy
eran un bloque opaco.

### Los eventos que se perdían en silencio

Había 23 `from("events").insert(...)` sueltos y la mayoría no leía el `error`.
Si el CHECK rechazaba el tipo, o la RLS decía que no, silencio — y ya había
pasado con `trip_item_swap` durante semanas. Ahora hay UNA puerta,
`registrarEvento()` (`lib/telemetria.ts`): inserta, y si falla lo dice en los
logs. Nunca lanza en producción (un renglón de telemetría perdido no puede
costarle su look a nadie); con `TELEMETRIA_ESTRICTA=1` sí lanza, y la suite
corre así para que un tipo nuevo que falte en el CHECK truene en la primera
prueba y no en producción.

### La acción más común del producto no dejaba huella

1026 prendas en `items` y cero eventos de "añadió una prenda". Igual los
viajes (9), los favoritos (28), los try-ons (74), las cápsulas (14), la
wishlist (30) y los renders (384). El feed de `/admin/actividad` lo esquivaba
cruzando seis tablas, pero cruzar tablas no reconstruye el orden.

Diez tipos nuevos en el CHECK (migración 0152): `onboarding_started`,
`item_added` (con `source`: onboarding, foto, carrete, biblioteca, manual,
cápsula, viaje, wishlist), `trip_created`, `trip_outfits_generated`,
`outfit_favorited`, `tryon_generated`, `capsule_generated`, `wishlist_added`,
`render_generated`, `email_unsubscribed`. Género y edad emiten `onboarding_step`
con `step: 0` y su `paso`, y el evento de los swipes dice si usó el escape.

Lo que NO entró, a propósito: `session_open`. Un evento por cada apertura es
exactamente el ruido que el brief señaló (el 76% de `events` ya era
instrumentación); la actividad se lee mejor por lo que la persona HACE.

### Y la base sabe qué migraciones lleva

`scripts/db.mjs` ejecutaba el archivo y no anotaba nada; la única forma de
saber qué había en producción era comparar objetos uno a uno. Ahora hay
`schema_migrations`: las 152 anteriores se dan por aplicadas (la auditoría
verificó una por una que sus objetos existen) y cada archivo nuevo deja su
renglón. De paso, tres columnas de `referencias` que existían en la base sin
migración quedan declaradas — un entorno recreado desde el repo rompía el
destilador sin decir por qué.

## [0.2.301.0] - 2026-09-02 — B1: cuotas, recibos de imagen y freno de mano

Segundo bloque del plan post-auditoría. Sin esto, abrir el registro al público
es firmar una factura abierta: hasta hoy **ninguna** de las 18 rutas de IA tenía
tope, y una sola cuenta con un bucle podía gastar sin límite.

### El panel de IA veía el 11% del gasto

`lib/gemini-imagen.ts` estaba declarado exento de recibo desde que existe el
candado de cobertura, con la razón escrita: *"falta tarifa por imagen antes de
poder medirla"*. Una imagen no se cobra por token y la tabla de precios sólo
sabía de tokens.

Medido antes de cerrarlo: entre el 13 de agosto y hoy se generaron **157
imágenes** (120 renders de prenda, 26 try-ons, 6 destinos, 5 avatares) ≈ **$21**.
En la misma ventana, todos los recibos de texto que sí se guardaban suman
**$2.58**. O sea que la conclusión "la app cuesta ~$18 al mes" estaba hecha
sobre una novena parte del gasto.

Ahora hay tarifa por imagen (verificada el 2026-09-02 contra la documentación de
Google: $0.134 la de Nano Banana Pro, que es la que usan try-on, avatar, render
de prenda, destinos y wishlist) y cada imagen —salga o no— deja su fila. El
comparador y las evales pasan `tarea: null` a propósito: son laboratorio, y
medirlas como uso real inflaría el gasto y movería la cuota de alguien que no
hizo nada.

### Las cuotas salen de lo medido, no de una corazonada

El día más pesado de la usuaria más activa fueron 3 generaciones, 28 fotos y 7
llamadas al juez. Los topes quedan entre 4 y 7 veces eso: **20 looks, 5
avatares, 15 try-ons y 120 fotos** por persona y día.

**El tope de fotos estuvo a punto de ser un error.** La primera propuesta fue 40
contando PRENDAS. Contra producción: cuatro usuarias reales metieron más de 40
prendas en su primer día (Tatiana 67, Mariana 61, Val 43), así que ese tope
habría cortado el alta del clóset justo en el peor momento. Contando FOTOS —que
es lo que cuesta— el máximo real es 28, porque una foto trae varias prendas.

El freno de dinero ($5 por persona y día) va **por encima** de agotar las cuatro
cuotas (~$3.80) a propósito: si fuera menor saltaría antes que los topes por
recurso, y la persona recibiría el mensaje genérico en vez del que explica qué
se acabó.

### Un tope no es un error, y no debe leerse como uno

Los mensajes viven junto al número que los provoca (`lib/cuotas.ts`) y el
servidor los manda en el 429; el cliente los pinta tal cual. Ninguno culpa a la
persona y todos dicen cuándo vuelve: *"ya te armé 20 looks hoy. mañana seguimos
— el stylist también duerme."*

Lo que NO se hace: enseñar el contador en la app. "Te quedan 14 looks" convierte
un límite generoso en uno que se siente escaso e invita a gastarlo.

En la importación de fotos el 429 tiene su propia clase de error: sin eso caía
en el "no detecté prendas en esas fotos" y le echaba la culpa a las fotos de la
persona por un límite nuestro.

### Freno de mano y vigilancia

- `MOTOR_PAUSADO=1` en Vercel deja toda la IA respondiendo "el stylist está de
  descanso" sin llamar a nadie. Antes, parar el gasto exigía revertir un deploy.
- Cron horario nuevo (`/api/cron/vigilancia`): avisa por correo si 5+ llamadas
  fallan en una hora o si el gasto de todos llega al 80% del tope global. Sólo
  manda correo cuando hay algo que hacer — un "todo bien" cada hora se aprende a
  ignorar. Cierra el hueco que `lib/senales-vivas.ts` admitía de sí mismo: *"NO
  es monitoreo de verdad (no avisa solo)"*.

### Las fotos que entran: mandan los bytes, no la etiqueta

Ocho rutas aceptaban cualquier cosa que dijera `image/\w+`, sin mirar los bytes
ni el tamaño. En `estilo-referencia` ese tipo declarado por el cliente se
guardaba tal cual en el bucket. Ahora hay una sola puerta
(`lib/imagen-entrante.ts`): JPG, PNG o WebP comprobados por sus primeros bytes,
3 MB de tope, y el mismo límite puesto en los cinco buckets (migración 0151),
que no tenían ninguno.

### Y de paso

- Índice `(user_id, created_at)` en `ai_calls`: la cuota pregunta eso en cada
  llamada y el único índice que había era por tarea.
- `anon` podía ejecutar las ocho funciones de `public`, incluidas cinco que son
  maquinaria interna (`is_admin`, los disparadores). Quedan las tres que de
  verdad se llaman sin sesión.

## [0.2.300.0] - 2026-09-01 — B0 de la auditoría: lo que no requería decidir nada

Primer bloque del plan de ataque post-auditoría (`docs/auditorias/`). Son los
once arreglos que el informe marcó como correctos sin que nadie tenga que
elegir entre alternativas. Los bloques con decisiones de producto (cuotas de IA,
aviso de privacidad, recorte del onboarding) van aparte.

### El stream de `/api/generate` nunca se cerraba

`cerrar()` se llamaba **a sí misma** en vez de llamar a `controller.close()`.
Entró el 2026-08-09 tapando un "Controller is already closed" y sobrevivió tres
semanas porque desde el navegador no se nota: el cliente corta al leer `{done}`
y la persona ve sus looks. Del lado del servidor, en cambio, cada generación se
quedaba viva hasta que el navegador desconectaba o vencía el `maxDuration` — 60
segundos de función pagados por cada look, sin que nadie los usara.

Es el ejemplo exacto de lo que el brief de la auditoría advertía: 1592 tests en
verde y ninguno mira si un stream se cierra.

### Las pantallas rotas salían en inglés

No existía `error.tsx`, `global-error.tsx` ni `not-found.tsx`. Una ruta que no
existe mostraba *"404 · This page could not be found"* y cualquier excepción en
render, *"Application error: a client-side exception has occurred"*. En una app
en español, de invitación, donde `next.config.ts` ya documenta que `<Image>`
lanza en render y tumba la pantalla completa.

Ahora las tres están en la voz de la casa y con salida ("vuelve a intentar" usa
`reset()`, que re-renderiza el segmento sin perder la navegación).
`global-error` lleva sus colores en estilos inline: sustituye al layout raíz, y
si lo que falló fue justamente la hoja de estilos, `var(--c-bg)` pintaría
transparente. Es la única excepción a "cero hex en componentes" fuera de los
correos.

### La promesa de "menos de 2 minutos", fuera hasta que sea cierta

Estaba impresa en seis lugares. Medida contra producción: **mediana de 7 min
47 s** (n=18) y **nadie por debajo de 4 minutos**. El 77% de ese tiempo es el
onboarding declarativo, no la IA (el motor tarda entre 13 y 30 segundos).

No se baja la promesa por pesimismo: se baja porque un número que se falla por
4× en el 100% de los casos gasta la confianza en el primer minuto, y la app la
necesita para lo que viene después. Vuelve —con el número que sea cierto— cuando
el recorte del onboarding lo sostenga medido.

### Lo demás

- **`next` 16.2.9 → 16.3.4**: cierra el DoS de Server Actions
  (GHSA-m99w-x7hq-7vfj), que sí aplicaba: hay siete archivos `"use server"` con
  IA detrás. `npm audit` pasa de 4 vulnerabilidades altas a 0.
- **El lint estaba en rojo y nadie podía verlo**: 46 427 problemas, de los que
  99.9% eran copias de trabajo y handoffs de diseño que `eslint.config.mjs` no
  ignoraba (vitest sí). Ahora reporta **89**, y los 40 errores reales del
  proyecto se leen. Arreglarlos es otro bloque.
- **Cabeceras de seguridad**: sólo estaba HSTS, que lo pone Vercel. La que
  importaba es `frame-ancestors`: `/api/permiso` —el consentimiento del tutor de
  una menor— es un `<form>` clásico sin token CSRF, y dentro de un iframe
  invisible alguien podría hacer que el tutor "dé permiso" creyendo que pulsa
  otra cosa. Sin CSP completa todavía: a medias son pantallas rotas sin mensaje.
- **La cuenta de prueba `roberto.dev@stailist.app` era admin en producción** y
  entra con contraseña, un segundo factor que el producto no diseñó (el gate de
  `NODE_ENV` sólo tapa el botón; la API de Supabase Auth es pública). Ya no es
  admin.
- **Prendas borradas que reaparecían**: la card del último look en el home y el
  correo de reenganche nombraban prendas que la persona ya había sacado de su
  clóset. El KPI de viajes del admin contaba los borrados.
- **Copy**: el error del wow decía "falta la API key de Anthropic" —jerga, y
  falso desde que el motor corre en Gemini—; "terminé y no salió ningún look" se
  reportaba como "se cortó la conexión", mandando a revisar el wifi por un fallo
  del motor; el diario prometía "lo que te has puesto" y lista los looks
  generados (el botón "me lo puse" murió en v0.2.223.0); "Clasico" y "Nautico"
  se pintaban sin acento porque la UI capitalizaba la llave interna;
  "Cena Con Amigos" era Title Case inglés por un `capitalize` de CSS, que
  capitaliza cada palabra; la marca aparecía como "Stailist" en el flujo de
  menores; "+1 looks" en plural.
- **Código muerto**: `EmailOptIn` se montaba en cada página del layout escuchando
  un evento que nadie emite desde que murió el botón "me lo puse". El opt-in de
  correos se rehace bien en su propio bloque.
- `package.json` decía 0.2.265 con `VERSION` en 0.2.299.0; ahora se sincronizan.

## [0.2.299.0] - 2026-09-01 — /admin/actividad: el feed de lo que hace la gente

Pedido de Roberto: *"me gustaría tener un feed de todas las acciones que hacen
los usuarios… que eventualmente nos ayude a cruzar la información"*. Ataca el
tapón que el proyecto ya tenía documentado: el problema no es que no haya
usuarias, es que **nadie las está observando**.

### Por qué NO sale de la tabla `events`, que es lo que uno esperaría

Medido contra producción antes de escribir nada, con 610 eventos:

- **El 76% es instrumentación, no acciones.** `onboarding_step` (144),
  `generation_timing` (88), `critic_review` (86), `hint_seen` (78) y
  `avatar_judge` (65) suman 461. Un feed de eso enseña jueces y timings.
- **La acción más importante del producto no escribe evento.** Añadir prendas
  son **1012 filas en `items` y cero en `events`**. Los looks, 172 outfits
  contra 88 `generation_timing`. Los viajes, 9 sin evento.

O sea que `select * from events order by created_at` habría enseñado telemetría
y escondido lo único que la gente hace de verdad. El feed cruza **6 fuentes**
(profiles, items, outfits, trips, wishlist, events) — el mismo cruce que
`admin/usuarios` ya hacía para calcular el "hace 21 horas", ordenado por tiempo
en vez de agrupado por persona.

### Las ráfagas se colapsan, y por eso el feed se lee

También medido: **el 87% de las prendas (879 de 1012) entra en tandas de 6+ en
un solo minuto** — importar un carrete son 20-40 filas de un tirón, y 13 tandas
de 20+ suman 384 prendas ellas solas. Crudo, el feed serían mil líneas de
"añadió una prenda" tapando todo; colapsado son 126 momentos. La regla —mismo
usuario, mismo tipo, menos de 10 min— vale igual para los pasos del onboarding,
que si no se comen otras 144 líneas.

### El borrado salía dos veces (cazado al mirarlo con datos reales)

El primer render enseñaba "borró una prenda" duplicado. Causa: el borrado
llegaba por `items.deleted_at` **y** por el evento `item_deleted`, que son
`tipo` distinto y por eso el colapso no los juntaba. Al medirlo: **21 prendas
con `deleted_at` contra 10 eventos** — o sea que el evento además es
incompleto, 11 borrados no lo escribieron. Regla que quedó: **el ciclo de vida
lo cuenta la tabla** (`created_at` / `deleted_at`), y `events` sólo cuenta lo
que no deja fila. De paso entraron los borrados de looks y viajes, que no se
veían.

### La lista de eventos es de EXCLUSIÓN, no de inclusión

Un evento nuevo entra solo al feed con su nombre crudo (que es la señal de que
le falta etiqueta) en vez de quedarse invisible hasta que alguien se acuerde de
darlo de alta en un diccionario. Es justo el modo de fallo que ya había: la
"Actividad reciente" del detalle de usuario filtraba `.in("type",
Object.keys(EVENTO_LABEL))`.

### Y se arregló la "Actividad reciente" que ya existía

Leía sólo `events`, así que **mentía por omisión**: el clóset entero de alguien
podía no aparecer ahí. Ahora usa la misma función que el feed global. Su
diccionario de etiquetas duplicado se borró; vive en un solo lugar.

## [0.2.298.0] - 2026-09-01 — el CTA del duelo estaba pintado de "disabled"

Roberto, sobre la card del duelo ("¿te sirve la tuya?"): *"el CTA apenas y se
nota, como que no se siente que es un botón y por el color se camuflagea"*.

**La causa, en dos eslabones:**

1. El botón usaba `bg-accent-soft` = `#f1f0ee`, que en este sistema **es el
   relleno de `disabled`** (`disabled:bg-accent-soft` en
   `historial-look-detail`). O sea que el CTA estaba pintado con el color que
   en toda la app significa "no puedes picarle", y sobre el fondo de página
   `#f4f3f1` la diferencia es de 1.5%. La card cerraba con dos filas grises
   —"elegir la tuya" y "ninguna de las dos me va"— con el mismo peso, así que
   ninguna se leía como la acción.
2. Por qué llegó a eso: un comentario del código decía "no es negro relleno:
   ese está reservado a 'generar' en toda la app". **Era falso** — hay 152
   botones `bg-accent` + `text-on-accent` fuera de admin, y dicen "ir a mi
   perfil", "usar este estilo", "armar mi maleta", "recortar". El negro es el
   primario de la app, no el de generar. Una regla inventada empujó el CTA al
   gris de disabled.

**El arreglo** son dos clases (`bg-accent-soft text-ink` → `bg-accent
text-on-accent`), aplicadas a los DOS gemelos: el duelo del viaje
(`trip-result`) y el de la cápsula (`capsule-list`). Son la misma interacción
y las copias que divergen ya han costado caro aquí.

Comparado en pantalla contra un contorno de tinta antes de decidir: el
contorno pierde porque mete un segundo trazo y compite con el anillo de la
prenda elegida. El negro además cumple lo que el comentario original ya
quería y el gris nunca logró — el anillo de la prenda elegida y la barra se
leen como un solo bloque.

## [0.2.297.0] - 2026-08-31 — el feedback de Val: el clima de la hora en que te vistes

Val usó la app y reportó tres cosas. Las tres eran ciertas, pero sólo una
cambia la ropa que sale.

### El clima ya no es el de cuando preguntas

**Lo que reportó:** "aunque yo especifique que el outfit es para más tarde, la
app toma en cuenta el clima actual y no el pronóstico de la hora objetivo".

Tenía razón por los dos caminos: para HOY se pedía `current` (la temperatura
de este segundo) y para otro día el promedio `(máxima + mínima) / 2` del día
entero, que arrastra el mínimo de las 5am. Lo irónico es que el wizard SIEMPRE
supo que el look era de noche — `momento` viaja hasta el prompt, donde afina
la formalidad. El termómetro era el único que no se enteraba.

**La decisión de fondo, que es de stylist y no de código:** lo que se lee es
**la ventana de horas en que vas a traer la ropa puesta** (día 9-19, noche
19-23), no un instante. La tentación era pedir "la hora del momento" (14:00,
21:00) y está mal para el día: te vistes una vez y andas fuera de la mañana a
la tarde, así que vestirte para el pico de las 14:00 te deja con frío a las
9am. Y si el look es para hoy, la ventana empieza AHORA — pedir algo "de día"
a las 5pm promedia 17:00-19:00, no la mañana que ya pasaste vestido de otra
cosa.

Medido en la app corriendo, Querétaro, 5:30pm: **noche 28°, día 31°** — dos
bandas distintas (Cálido contra Caluroso), o sea otra capa. En CDMX el mismo
día, 20.6° a las 17:00 contra 15.1° a las 21:00: Templado contra Frío.

También cambia la condición: **basta UNA hora de agua en la ventana** para que
el look salga con capa. Aquí no aplica la regla de mayoría que usa el modo
Viaje (esa resume varios días, donde una llovizna suelta no define el
equipaje). La UI conserva la salida de siempre ("¿la lluvia te toca?").

Dos arreglos que salieron de ahí:
- **Cambiar de día a noche RE-LEE el pronóstico.** Sin eso quedaba pegada la
  lectura de la otra franja — la misma mentira que ya se había arreglado para
  la fecha.
- **El banner dejó de decir "así está ahorita"**, que desde este cambio es
  falso. Ahora nombra la franja: "así se ve hoy en la noche", "así se ve el
  resto del día". Un banner que miente sobre el CUÁNDO es peor que no tenerlo:
  la persona ve 17° en un día de 28° y lo corrige creyendo que la app se
  equivocó — justo la señal que no queremos ensuciar.

**Dónde vive el arreglo:** entero en el cliente (`components/weather-picker`),
que es por donde pasa toda generación — `LookInput` es
`{...} & ({lat,lon} | {weather})` y el wizard siempre manda `weather`. La
ruta `look-of-day` se puso al día por consistencia, pero su rama de clima no
se ejercita hoy; se toca igual para que las dos puertas decidan lo mismo el
día que alguien mande coords sin clima. El modo Viaje NO se tocó: ahí el
resumen por rango de días es lo correcto.

### Los ojos negros no existen

"Café oscuro o negro" → **"Café oscuro o casi negro"**. Lo que se percibe como
negro es un café muy oscuro. La palabra no se borra: en México "tengo ojos
negros" es como la gente se describe a sí misma, y sin ella hay quien no se
reconoce en ninguna opción. El puntaje del quiz no cambia.

### La pantalla de género se describía peor de lo que es

**Lo que reportó:** que las prendas quedan encasilladas por género — falda y
vestido para mujer, pantalón y traje para hombre — y que se lee sexista.

**El catálogo dice lo contrario:** el segmento mujer tiene **35 pantalones**
(más que los 33 de hombre), 13 sacos y dos trajes sastre completos en el
subset de onboarding, que trae 49 prendas contra 45. El sesgo estaba entero en
once palabras del picker, que prometía "vestidos, faldas, blusas y más" contra
"camisas, pantalones, sastre y más". Val juzgó al producto por su promesa, y
la promesa estaba mal escrita.

Ahora las dos listas **arrancan igual** —"sastre, pantalón, …"— porque eso es
el catálogo real; la única diferencia honesta es la cola (mujer tiene
categoría `vestido`, hombre no). Y el ícono es el mismo en las dos: mirándolo
en pantalla, los glifos de prenda no se leen a 24px (el vestido parece peón de
ajedrez y la camisa, un vaso), así que no comunicaban prenda — sólo cargaban
el estereotipo. `persona` sí se lee y dice lo que de verdad se elige: la
silueta.

**Lo que NO se hizo, y por qué:** ella propone desligar las prendas del género
u ofrecer el catálogo completo a todos. Los segmentos no son "esta ropa es de
hombre": son cortes distintos con renders distintos, y fusionarlos deja a la
persona eligiendo entre dos tarjetas casi idénticas sin saber cuál es cuál. Su
caso real —una mujer que quiere una oxford de corte masculino— se atiende con
un toggle explícito en la biblioteca, no con una fusión por default. Queda en
el backlog.

## [0.2.296.0] - 2026-08-26 — v74 medida y DESCARTADA; el gate de mecanismo funcionó

La rama `motor-v74` (la camiseta entra al piso de formalidad) se midió y **no
entra**. El gate pre-registrado —correr el conteo del mecanismo ANTES de pagar
jueces y antes de pedirle el voto— dio **4 looks con camiseta visible en v74
contra 3 en v73**: un look de diferencia sobre 47, indistinguible del barajeo.
En los briefs sociales, 1 contra 0.

**Por qué se descarta aunque "pase" mi propio gate:** escribí el umbral como
"más que el control", sin número, y un delta de 1 lo cumple por accidente. Es
la misma ambigüedad que la bitácora ya había registrado en 65ded440 y que
volví a cometer. Meter texto de prompt sin efecto demostrable es acumular
superficie (lección de v56); a diferencia de v73, aquí no hay ninguna
divergencia laboratorio-producción que justifique el pase.

**Lo que enseña, y vale más que la ronda:** una viñeta en el piso de
formalidad **no es la palanca del repertorio** — el arquetipo, el dial y la
formalidad empujan mucho más fuerte. Si se quiere la camiseta en registro alto
hay que mover algo con más peso, y eso es otra vuelta con su propia medición.

**La evidencia que sí queda** (98 looks votados con camiseta): visible bajo
capa abierta 21 looks al **86%**, sola 4 looks al **100%**, invisible 73 al
81%. El motor ya lo hace y Roberto lo aprueba mejor que la media. Y la
camiseta de base **no es un defecto**: es `sueter-sin-base`, que él pidió, y
los votos la respaldan (cuello de tortuga sin nada debajo: **25%**, 1👍/3👎).

Costo: $6.70 de generación. Los jueces no se pagaron y su tiempo tampoco.

### Changed — el proceso, §4 del doc del loop

Dos reglas nuevas, las dos aprendidas hoy: **un umbral sin número no es un
umbral**, y **cuando el cambio tiene un mecanismo contable, su gate va antes
del voto** (si el mecanismo no se movió, la ronda se cierra ahí).

## [0.2.295.0] - 2026-08-26 — el empate deja de ser gratis (instrumento, no motor)

Idea de Roberto: *"sería interesante que ante dos thumbs up, forzar a que yo
escoja una posición y no poder poner empate, a menos que las prendas que ambos
lados tienen sean iguales, que pasa seguido"*.

**El diagnóstico era correcto; la frecuencia que suponía, no.** Medido sobre
las 6 rondas votadas — 78 empates:

| | |
|---|---|
| por prendas **idénticas** (su excepción) | **5** (6%) |
| con 1 prenda de diferencia | 8 |
| con looks **genuinamente distintos** | **65** |
| solape medio de prendas entre los dos lados | **28%** |
| empates entre looks **sin una sola prenda en común** | **27** |

O sea: el empate se estaba usando para outfits completamente diferentes, y con
eso se tiraba más de la mitad de la señal de cada ronda (62 observaciones
decididas contra 78 empatadas). **Forzar la elección lleva la muestra útil de
62 a ~135 sin gastar un dólar más en generación.** Explica de paso por qué las
últimas rondas terminan todas en empate técnico (v67 92/92, v73 88/88, 4-4).

### Changed — la pantalla de votar

- El empate **desaparece** cuando los dos looks son distintos, con el porqué a
  la vista ("son looks distintos — elige cuál te pondrías").
- La pregunta pasa de *"¿cuál quedó mejor?"* a **"¿cuál te pondrías?"**, y los
  botones a "Me pondría A / B": es la que siempre tiene respuesta.
- **Dos excepciones, y las dos en código:** mismas prendas en los dos lados
  (empate automático, ni se pregunta — `mismasPrendas` compara conjuntos de
  ids, no listas) y los dos con 👎 ("cuál te pondrías" no aplica si no te
  pondrías ninguno).
- El comentario sigue **opcional a propósito**: es lo que se convierte en
  regla, y una justificación obligada sería una racionalización inventada
  contaminando la cosecha.

**El riesgo que se acepta, escrito:** forzar donde no hay preferencia genuina
produce volados. No sesga (se reparten 50/50 y el agregado sigue diciendo
"empate") pero suma varianza. Se acepta porque con 28% de solape los looks no
son variaciones del mismo outfit.

⚠️ **Corte de línea base en la métrica de PARES**: los pares ganados de antes y
después no se comparan (los de antes traían 56% de empates artificiales). **La
aprobación 👍/👎 no cambia** y sigue comparable con todo el histórico — que es
la métrica primaria de todas formas.

Verificado en la pantalla real con la ronda 50794c69: looks distintos sin
marcar → sólo A/B; look con las mismas prendas → empate automático con aviso;
dos 👎 → el empate reaparece. Sin errores de consola.

## [0.2.294.0] - 2026-08-26 — v73 EN MAIN (ronda 09ed41a1: 88% vs 88% en sociales)

**Pre-registro cumplido en la métrica primaria** (aprobación en los 7 briefs
sociales ≥ v71): 88% contra 88%, 14👍/2👎 por lado. La guardia global pierde
por un solo look (89% vs 91% = 39👍/5👎 contra 40👍/4👎), dentro del ruido.
Pares 4-4 con 13 empates; espejos 2/2 consistentes.

**Es un empate, no una victoria, y se escribe así.** El texto de v73 no
demostró mejora de aprobación. Entra por dos razones: el pre-registro dice
"≥" y re-interpretarlo después de ver los datos es exactamente lo que el
pre-registro existe para impedir (precedente v67, 92/92); y el gate del
picker cierra una divergencia que ya estaba abierta — el pool v11 quitó la
formalidad estampada del laboratorio, y sin el gate producción seguía
estampándola.

**El mecanismo sí se vio, aunque el agregado no se moviera:** el único 👎 de
claro-de-noche fue del CONTROL (v71 sacó chinos beige para la cita de noche —
*"el color de los pantalones es más de día"*). v73 no entregó un solo claro
de noche en 21 briefs.

Con esto v73 queda completo en main: carnita por ocasión + eje día/noche +
gate del picker + fallback de norma. Congelado bajo pool v11.

### Docs — un dato malo del clóset de referencia, encontrado votando

"Pantalón de vestir de lana gris carbón" dice *carbón* en el nombre, `#8A8A8A`
en el hex (gris medio) y muestra la imagen del pantalón gris **claro**. Una de
las dos señales que motivaron el eje día/noche era ese artefacto, no un error
del motor. Verificado que ninguno de los 9 👎 de esta ronda lo lleva, así que
el resultado está limpio. Detalle en `docs/improvement-loop-del-motor.md` §8-bis.

## [0.2.293.0] - 2026-08-25 — rama motor-v73: norma vs código, la mitad de motor [EN RONDA]

Los pasos 1 y 2 del diseño `docs/designs/norma-vs-codigo.md`. Con esto v73
queda completo: carnita por ocasión (v72) + eje día/noche + gate del picker +
fallback de norma — y se mide DENTRO del mundo nuevo (pool v11).

### Changed — el gate del picker: la formalidad sólo viaja si fue declarada

`weather-picker.tsx` estampaba el default del catálogo como código declarado:
si nadie tocaba los chips, el motor recibía *"Formalidad del evento:
semiformal — RESPÉTALA"* para una cena cualquiera — indistinguible de una
invitación real. Ahora el catálogo distingue ocasiones **con código**
(`conCodigo` en `lib/eventos.ts`: boda, graduación, funeral — el default
viaja como siempre) de ocasiones con **norma** (cita, cena, fiesta, comidas —
la formalidad sale SOLO si la persona la eligió a mano). En el paso de
detalle, las sociales abren en "sin dress code — te visto como se viste la
gente para esto", con lo típico del catálogo como pista informativa; declarar
un nivel sigue a un toque.

### Changed — prompt v73 (2ª pieza): el fallback deja de escalar

La rama de evento SIN formalidad decía *"en México tienden a ser más
formales… arréglalo más"* — la segunda escalada escondida, que con el gate se
volvía el caso de TODAS las ocasiones sociales. Ahora: *"sin código
declarado… viste según cómo se viste la gente para este plan y su registro;
pasarse de arreglado sin que nadie lo pidiera es tan error como quedarse
corto"*. La red contra la facha sigue puesta: el piso de evento y las líneas
de norma del catálogo (que ya cargan piso y techo) no se tocan.

### Tests

`weather-picker.test.tsx` blinda la decisión que viaja: cena sin tocar chips
→ `formality: null`; declarar un nivel → viaja; boda sin tocar nada → sigue
heredando "formal"; el detalle social abre en "sin dress code". Y
`motor.test.ts` blinda el pool v11: brief social con formality = rojo.

**Pre-registro (ronda de v73, escrito antes de generar):** veredicto de 21
pares (pool completo — los 7 briefs sociales dentro; 20 dejaría fuera
cita·drinks) v73 vs `prompt-anterior` (v71 re-congelado bajo pool v11).
**Métrica primaria: aprobación en los briefs sociales ≥ v71. Global como
guardia de no-regresión.** Honestidad: v73 lleva carnita + eje noche +
fallback — tres piezas de UN diseño; si gana no se sabrá qué sub-pieza aportó
cuánto (precedente: v71 llevó dos).

## [0.2.292.0] - 2026-08-25 — norma vs código: el mundo nuevo (pool v11 + etiquetas)

La mitad de INSTRUMENTO del diseño `docs/designs/norma-vs-codigo.md` (pasos
3, 4 y 6). La mitad de motor (gate del picker + fallback del prompt) viaja en
la rama `motor-v73` y entra sólo si su ronda sale ≥.

### Changed — pool v11: la formalidad sólo viaja si fue declarada

Los 7 briefs sociales (cita ×3, cena-amigos, fiesta, comida-trabajo,
comida-familiar) pierden su `formality` estampada. Nadie que pide "cena con
amigos" declara un código de vestimenta; estampar el default del catálogo le
decía al motor *"Formalidad del evento: semiformal — RESPÉTALA"*, la misma
línea que produciría una invitación real. Era la fuente de fondo del
overdressing que v71/v72 trataban por síntomas (Roberto, votando v73: "con
esas reglas estamos forzando a que todas las cenas sean de saco").
Boda ×3 y funeral la CONSERVAN: ahí sí hay invitación o institución — un
código (un punto), no una norma (un rango con centro).

Como todo cambio de pool: **línea base nueva** — las aprobaciones bajo v10 y
v11 no se comparan, y v71 quedó **re-congelado bajo v11** para el retador
`prompt-anterior`.

### Changed — "sin código declarado" en las tres pantallas de calificar

Votar (comparador), cruce y marcador del eval: un evento sin formalidad ya no
esconde el chip (ni traduce un código fantasma) — dice "sin código
declarado". Quien califica juzga contra exactamente lo que el motor supo.

### Docs — ronda 50794c69 CERRADA SIN VOTAR

Instrumento sobre mundo viejo (generada bajo pool v10, ~1 par votado,
precedente ba8f4caa/6868a52b). v73 se re-mide dentro del mundo nuevo.

## [0.2.291.0] - 2026-08-25 — rama motor-v73, EN RONDA

### Changed — prompt v73: el eje día/noche en las líneas sociales

v72 no entró (ronda 65ded440: 75% vs 87% en los briefs tocados): la carnita
empujó a casual y el modelo sobre-rotó a claros de día en planes de NOCHE.
v73 = las mismas líneas + la cláusula que faltaba, quirúrgica y medida:

- **beige/caqui/crema de noche: 2👎/0👍 en el corpus → se veta** ("los claros
  de día se apagan de noche; casual de noche = tonos profundos").
- **gris medio de noche: mixto, 3👍 → NO se veta.** Vetarlo habría matado
  looks aprobados — la lección del gris carbón del funeral.
- fiesta además: "chino" → "chino oscuro", y "bajar el registro NO significa
  aclarar la ropa".

**Pre-registro SIN la ambigüedad de la ronda anterior:** métrica primaria =
aprobación en los briefs tocados (fiesta/cena-amigos/citas/comida-trabajo)
≥ v71; el global sólo como guardia de no-regresión. Veredicto de 20 pares
vs prompt-anterior (v71 re-congelado). Roberto vota cuando tenga tiempo.

## [0.2.290.0] - 2026-08-25 — rama motor-v72, EN RONDA

### Changed — prompt v72: la carnita por ocasión llega al catálogo de eventos

La segunda mitad del frente "overdressed" (la primera fue v71). Las líneas
`paraElMotor` de los cuatro planes sociales dejan de ser genéricas y cargan la
práctica real investigada en `docs/registro-por-ocasion.md`:

- **fiesta** (peor brief del corpus, 43%): el LUGAR manda — en casa o lugar
  casual el registro es mezclilla oscura/chino + camisa, polo o punto con
  carácter; el blazer es el techo y el traje se lee como venir de otro evento.
- **cena-amigos**: sus palabras casi literales — "nadie se viste de traje para
  cenar con amigos, salvo que la cena SEA un evento con código formal".
- **cita**: el punto dulce por tipo — mantel = blazer + cuello abierto;
  drinks de noche = ahí sí el traje oscuro, sin corbata; día = sin saco.
  "La corbata en una cita se lee como entrevista."
- **comida-trabajo** (44%, segundo peor): el centro es el sastre PARTIDO —
  saco con pantalón de otro juego; el traje sólo si la mesa lo pide.

Cada línea respeta la lección de v56 (decir qué SÍ, nunca sólo qué no) y
lleva la escotilla del código explícito. El precedente del método es el
funeral: la única línea investigada del catálogo era la única 5/5.

Antes, en main directo: dial `fiesta: relajado` sembrado en el perfil de
referencia (pedido por Roberto) y v71 RE-congelado bajo el perfil nuevo —
cambio de perfil = línea base nueva.

**Pre-registro:** ronda veredicto (~20 pares del pool completo — el vistazo no
trae fiesta ni cena) v72 vs `prompt-anterior` (v71 re-congelado). Entra a main
sólo si aprobación ≥.

## [0.2.289.0] - 2026-08-25 — v71 EN MAIN (ronda 259f284e: 93% vs 75%, pares 3-0-3)

### Changed — prompt v71: la formalidad deja de pelear con el dial

Roberto: *"me estás poniendo trajes demasiado formales para eventos…
overdressed. Jamás me pondría algo así a menos que explícitamente ese fuera
el código."* Sexta+ mención en rondas distintas del mismo tema.

**El mecanismo, encontrado con el código en la mano:** para una cena con dial
`relajado`, el prompt decía dos cosas a la vez — el dial ("un paso MÁS
RELAJADO, blazer sobre traje completo") y la línea de formalidad ("ante la
duda, sube medio nivel, NUNCA lo bajes", escrita para bodas mexicanas y
aplicada a TODO evento). La categórica ganaba. Y fiesta ni siquiera tiene dial
sembrado, así que ahí sólo operaba la escalada: por eso es el peor brief del
corpus (43% histórico) y por eso salió un traje negro con moño para un
cumpleaños en casa.

**La evidencia (92 looks votados en cita/cena/fiesta):** traje completo 46%,
con corbata 25%, sin sastre 85%. Control: traje en boda/funeral 82% — el traje
no es el problema, el lugar sí. NO es regla de código a propósito: tiene 16 👍
(casi todos en la cita de mantel) que una regla dura mataría.

Dos ediciones, un solo cambio:
1. **El empuje respeta el dial** (`prompt.ts`): con dial relajado, la
   formalidad pasa de meta a TECHO — "piezas sueltas o blazer con pantalón de
   otro juego antes que traje completo, cuello abierto antes que corbata".
   Sin dial o con dial arreglado, todo igual que hoy (las bodas no se tocan).
2. **Semiformal se alinea con su propia pantalla** (`formalidad.ts`): decía
   "corbata opcional" al motor mientras la pantalla promete "saco, sin
   corbata" — dos 👎 de la báscula fría citan la contradicción, no el outfit.
   Ahora: corbata sólo si el plan la pide; el traje completo es el techo del
   código, no su punto medio. Viaja a las rúbricas por la misma tabla.

### Added — docs/registro-por-ocasion.md

La calibración research que pidió Roberto: qué se pone la gente de verdad en
una fiesta en casa, una cena con amigos, una cita (por tipo) y una comida de
trabajo — con fuentes, cruzada contra sus 92 votos, y con el borrador de las
líneas v72 para el catálogo de eventos (NO escritas: una cosa por vuelta).
El precedente del método es el funeral: la única línea investigada del
catálogo, y la única que salió 5/5.

**La ronda (259f284e, votada por Roberto el mismo día):** v71 **93%**
(13👍/1👎) vs v70 75% (12👍/4👎); pares 3-0 con 3 empates; jueces pareados 6-0
(p=0.031, +0.20 pts). Pre-registro "≥" cumplido con margen sobre el ruido del
vistazo (±12). Sus 4 👎 del control son exactamente la enfermedad tratada:
"muy formal para la ocasión" en diario (2×), corbata en día de lluvia ("yo no
llevaría corbata en un día equis") y la corbata negra de boda leída como
etiqueta rigurosa. El caso se ejercitó en los armados: v70 sacó traje en cita
y en diario·frío y corbata en diario·lluvia; v71 cero de esos, y en boda
(código formal) los dos lados sacaron traje+corbata igual — la escalada quedó
intacta donde pertenece.

## [0.2.288.7] - 2026-08-25

### Fixed — los radios vuelven a la escala del design system (163 sitios)

`rounded-xl` son 12px de Tailwind por defecto y la escala v2 de `globals.css`
termina en `lg`=6px ("crispado y editorial, NO pill"). Estaba usado en **163
sitios**, de los cuales **145 en `app/admin/`** — la señal de que el admin
nunca pasó por el rebrand v3 que sí barrió la app.

Se saldó de una pasada, no de a una: la vez anterior corregir una sola tarjeta
la habría dejado en 6px rodeada de nueve de 12, peor que el error.

**El reparto salió del rol del elemento, no del tag** (DESIGN.md: `sm`=3px para
inputs, chips, botones y badges; `lg`=6px para cards y superficies grandes):

| destino | n | qué |
|---|---|---|
| `rounded-sm` | 52 | `<button>`, `<input>`, `<textarea>`, `<label>` de campo, y los `<Link>` que son botón (`text-center` + `py-3`, sin `bg-surface`) |
| `rounded-lg` | 111 | cards, secciones, banners, listas, y los `<Link>` que son tarjeta tocable |

La frontera de `<Link>` importaba porque el archivo mezcla las dos cosas: en
`comparador/page.tsx` es una tarjeta de corrida (`bg-surface p-4`), en
`marcador-motor.tsx` es un botón de navegación.

**Contra qué se validó el reparto:** no contra el gusto, sino contra lo que la
app rebrandeada ya hace. Las "option cards" de `components/add-options.tsx`
—mismo patrón que los selectores del comparador: botón ancho, título y línea de
ayuda— usan `rounded-sm`; el mazo de swipe y las tarjetas del quiz usan
`rounded-lg`. El admin ahora dice lo mismo.

Diff limpio: 162 líneas, todas de clase. Verificado en `/admin`,
`/admin/evales`, el calibrador y `/admin/comparador/motor/nueva`.

### Lo que NO se tocó, y por qué

- **`rounded-full`: 186 sitios (49 en admin).** DESIGN.md lo reserva "solo para
  puntos/indicadores circulares", pero se usa de facto para píldoras de nav,
  chips y barras de progreso en TODA la app, no sólo en admin. Con esa
  proporción la pregunta no es limpiar el admin, es si el contrato está
  desactualizado — y eso lo decide Roberto, no una pasada mecánica.
- **`rounded-t-[18px]`: el radio de las hojas/drawers**, usado consistente en 7
  componentes de usuario. Es un token sin declarar, no un descuido; declararlo
  en `globals.css` es otra conversación.
- **`rounded-2xl`: 3 sitios**, todos en pantallas de usuario (login, quiz,
  modal del clóset). Mismo error de clase, pero cambiarlos altera la app real
  que Roberto ve a diario — fuera del encargo, que era el admin.

## [0.2.288.6] - 2026-08-25

### Fixed — el brief del calibrador estaba escrito como pie de foto

Roberto, calibrando la báscula fría: *"me es muy difícil visualmente ver dónde
está este texto, debería de ser más readable"*.

**El problema no era el tamaño: era la jerarquía invertida.** Lo que hay que
leer para juzgar —qué plan, qué hora, cuántos grados— iba en `text-xs
text-muted`, el texto más chico y más gris de la tarjeta. El nombre del look
—que se lo inventa el modelo y no se juzga— iba en 16px semibold. El ojo
aterrizaba en el adorno y luego tenía que ir a buscar el dato, 30 veces
seguidas.

**Lo que cambió:**
- Los HECHOS que el look tiene que satisfacer van como chips en un bloque fijo
  sobre `bg-tile`: misma posición en los 30 looks, así que el ojo aprende dónde
  caen en vez de rastrear una línea de prosa distinta cada vez.
- El plan, en prosa legible (`text-sm text-ink2`) debajo de los chips. Sólo
  existe en los briefs de evento; "diario" y "trabajo" se describen enteros con
  los chips.
- El nombre del look pasa a pie de foto, entre comillas.
- Dos datos que el motor recibe y la pantalla se callaba ahora se ven:
  **`momento`** (día/noche cambia qué es apropiado, y sólo se adivinaba cuando
  la etiqueta lo mencionaba) y **`veCliente`**. Calibrar con menos información
  de la que tiene el juez mide dos cosas distintas — el mismo argumento por el
  que el material ya iba bajo cada prenda.
- Dos etiquetas que salían crudas: el evento mostraba su clave (`cena-amigos`)
  en vez de su label del catálogo ("cena con amigos"), y la formalidad
  arrastraba los sinónimos completos ("saco, sin corbata (semiformal · coctel ·
  cocktail)"). En un chip que se lee de un vistazo los sinónimos son ruido.

**Los chips pesan igual a propósito.** Destacar el del clima habría sido cómodo
esta semana —la báscula fría se trata justo de eso— y habría sesgado el voto.
Lo que se mide dejaría de ser el motor y pasaría a ser la pantalla.

### Deuda anotada, no saldada

`rounded-xl` son 12px y la escala del DS termina en `lg`=6px, así que está
fuera de contrato — pero lo está en las 10 tarjetas de esta pantalla. Corregir
sólo la del look la dejaba en 6px entre nueve de 12, o sea peor. Se salda en
una pasada por todo `app/admin/`.

## [0.2.288.5] - 2026-08-25

### Fixed — el traje se dibuja como un traje también en el eval

Roberto, calibrando la báscula fría sobre «Sastre en Modo Invierno»: *"recuerda
de mostrar de una mejor manera cuando el saco y el traje que se muestren
pertenecen al mismo conjunto"*. Tenía razón — y lo revelador es que **el
mecanismo ya existía y estaba probado**: `agruparConjuntos` (lib/traje.ts, 16
tests) dibuja el par en UNA celda con su nombre común, y el comparador lo usa
desde hace semanas. La pantalla del eval era la única que no lo recibía.

Dos pantallas donde él juzga el mismo motor le enseñaban el mismo look de dos
formas distintas: en el comparador «Traje gris carbón» era una prenda, en el
eval eran "Saco de traje gris carbón" y "Pantalón de traje gris carbón" como
dos fotos sueltas sin nada que las ligara.

**Lo que cambió:** `PrendaEvalUI` ahora carga `attrs.conjunto`, y la retícula
del calibrador pasa por `agruparConjuntos` con el conjunto primero (ocupa dos
columnas; dejarlo en su lugar de origen parte la fila y deja un hueco a media
retícula — arriba, el hueco cae al final). Las fotos se extrajeron a `<Foto>` y
las prendas borradas del clóset entran como huérfanas sin lazo, así que nunca
se agrupan por accidente.

Sigue valiendo la regla del componente: **afirma, nunca niega.** Sin lazo las
prendas se dibujan sueltas — la ausencia de agrupación significa "no sabemos",
no "no son del mismo traje". Verificado en el navegador sobre un look real
(«Gris Carbono con Filo»: el traje en una celda, camisa/corbata/mocasines
sueltos).

## [0.2.288.4] - 2026-08-25

### Added — básculas temáticas del eval (`--solo`)

`npx tsx scripts/eval-correr.ts 3 --solo "frí"` se queda sólo con los briefs
del pool cuya etiqueta contenga ese texto, y aplica el filtro DESPUÉS de las
vueltas (3 vueltas × 4 briefs fríos = 12, no los primeros 4 del pool).

**Para qué nació:** de los 251 looks que Roberto ha votado, sólo **27 son de
briefs a ≤10°** — el pool v9 tenía UN brief frío y los cuatro de v10 nunca han
ido a voto. Por eso la forma (b) de la capa intermedia a 8° (abrigo bueno,
sin punto debajo) tiene **0 👎 / 0 👍**: no está refutada, está sin medir.
Llegar a ~30 looks fríos con el pool completo cuesta $12 (3 × $4); con el
filtro cuesta ~$2 y da los mismos 30.

**Dos advertencias, en el docblock del script:** una corrida con `--solo` NO
da un número absoluto comparable con las básculas completas (mide el tema, no
el motor), y el hilo de historial queda más corto, así que la presión de
rotación es menor.

## [0.2.288.3] - 2026-08-25

### Fixed — una corbata de punto no es una capa térmica

`blazer-no-es-abrigo` (regla de v55: a 8°C un saco solo no abriga, hace falta
un abrigo encima o una capa de punto debajo) tenía una fuga silenciosa: el
predicado `conPunto` probaba `/punto/` contra CUALQUIER prenda del look, así
que **"Corbata de punto marino" contaba como capa térmica intermedia** y
desactivaba la regla. Una corbata no abriga nada.

**Cómo se cazó, y qué costaba.** Diagnosticando la candidata de la capa
intermedia a 8° (§8 punto 11-bis del improvement loop) salió que **ninguno de
los 28 looks fríos de las tres básculas del 25 disparaba una sola regla de
frío**. El caso extremo era «Blazer Sin Esfuerzo» — camisa oxford + pantalón de
vestir + blazer marino + corbata de punto, cena a 8° de noche —: **clima 1/5,
la peor nota de los 154 looks**, reprobado por los dos jueces, entregado
intacto.

Ahora el punto tiene que ser de **torso**. Ablación sobre los 251 looks
votados: 1 👎 / 0 👍, idéntica a hoy (cero colateral). En las básculas del 25
pasa de 0 disparos a 1, y es exactamente el look de clima 1. El reparador es
el que ya existía: le añade el Abrigo charcoal.

No es una regla nueva de gusto — es una regla suya de v55 que estaba leaking,
así que no abre línea base. El prompt no cambia (sigue v70).

## [0.2.288.1] - 2026-08-25

### Fixed — el calcetín no es el vehículo del color, y una pieza no son dos pares

Roberto, viendo su cápsula: "me salió lo de los calcetines y me salieron dos
pares, en una misma imagen un par vino y un par esmeralda… no sé si sea un
acento medio forzado; es como si me dijeras «y el calzón que sea esmeralda»".
Tenía razón por dos motivos distintos.

**El bug:** el item era `"Calcetines de algodón esmeralda y vino (par de
pares)"` — UNA pieza empaquetando DOS prendas de colores distintos, que el
render dibujó tal cual. Rompe la cuenta de piezas, el match y su propia foto.
El prompt ya pedía una prenda por item; ahora lo dice explícito y además hay
guardia en código (`limpiarEmpaquetados`), por lo mismo que `partirTrajes`:
una regla de prompt se puede ignorar y ésta se ignoró.

**La incoherencia, que era mía:** para las fotos del grid de acentos descarté
el calcetín *porque casi no se ve* ("en una miniatura no se ve"), y al mismo
tiempo la regla de la cápsula lo listaba como vehículo válido de acento. El
calcetín de color es sastrería legítima, pero se ve sólo al cruzar la pierna
y con jeans o tenis no comunica nada: puede ir de extra, nunca como el
vehículo principal del color de alguien. Ahora los dos acentos chicos
obligatorios tienen que ser piezas que SE VEAN (bufanda, calzado, bolso,
corbata, gorro) — y el cinturón tampoco cuenta solo: casi siempre va tapado y
su color lo manda el calzado.

**El dry run volvió a ganarse el sueldo:** la primera versión del guardia
cortaba cualquier "… y <palabra>" final y masacraba "Top de punto esmeralda
de manga larga **y cuello alto**", donde la "y" une dos características de
una misma prenda. Ahora sólo actúa con marcador explícito de paquete.

## [0.2.288.0] - 2026-08-25

### Fixed — un traje son DOS piezas, y la cápsula mandaba una

Roberto, viendo su lista: "me salió un traje azul marino, pero venía una
imagen que traía los pantalones y el saco, ¿es correcto?". No lo era. El
prompt de la cápsula lo dice desde siempre —"un traje va como 'saco' + su
pantalón 'bottom' aparte"— y el modelo lo ignoró: mandó "Traje de lana azul
marino" como un solo item de categoría `saco`. El render hizo lo correcto
para ese item (por eso la foto traía las dos prendas); el error estaba
arriba.

**Y no es cosmético:** la lista decía 39 piezas cuando eran 40; el pantalón
del traje no existía como hueco, así que el motor nunca lo iba a tener para
armar un look formal; y el match comparaba UN item contra las DOS prendas
reales del clóset (el saco y el pantalón se dan de alta por separado).

`partirTrajes` lo arregla en código en vez de insistirle al prompt, porque
la partición es determinista: el pantalón de un traje marino es un pantalón
de traje marino, no hay criterio que elegir. **Dos casos los cazó el dry run
del backfill, no los tests:** si la lista ya traía el pantalón por separado,
la partición lo duplicaba; y el "(saco)" que a veces arrastra el nombre
sobra en cuanto la pieza ya se llama saco. Backfill aplicado a las 3
cápsulas afectadas (sólo una ganó pieza: 39 → 40), con el match limpiado
para que se recalcule.

## [0.2.287.1] - 2026-08-25

### Fixed — la cápsula: el zoom que faltaba y el tile que mentía

Dos bugs que Roberto encontró armando su cápsula.

**"Si le pico a una imagen no me deja verla en grande".** El zoom existía
(`PrendaZoom`) y estaba enchufado sólo en `DecideRow` — la sección de duelos.
`SumaCard` ya aceptaba la prop `onZoom` y el llamador nunca se la pasaba, y
`BigCard` (la lista completa, lo primero que ve alguien que acaba de generar
su cápsula) ni siquiera la aceptaba. O sea: la mayoría de la pantalla no
abría. Ahora los 39 tiles son tappables — verificado en el navegador: 0
zoomables antes, 39 después, y el zoom abre con imagen, nombre y qué cubre.

**"No se renderean automáticamente las imágenes que faltan".** Aquí lo
interesante: **sí se renderean** —38 de sus 39 piezas acabaron con imagen en
la biblioteca— pero mientras el prewarm trabaja (39 piezas a concurrencia 2
son minutos), el tile muestra el botón "ver prenda", que dice justo lo
contrario: que hay que tocarlo para que pase algo. La UI contradecía lo que
la pantalla estaba haciendo sola. Ahora el tile que ya está en la cola
muestra spinner y "dibujando…"; sigue siendo tocable por si alguien quiere
adelantar la suya. Va por contexto (`EnColaContext`) y no por props: el tile
vive cuatro niveles abajo y en seis tarjetas distintas.

## [0.2.287.0] - 2026-08-25

### Changed — v70: "discreto" deja de significar "sin color" + el aviso de cobertura de acentos

**Lo que el experimento enseñó de más.** El cruce (control 2ec16c63 vs
tratamiento cead58b5) confirmó el pre-registro —acento en pieza grande
36%→16%, en pieza chica 19%→25%— pero los looks tonales subieron 14 puntos.
La primera explicación que dimos ("el clóset no tiene vehículos chicos") era
FALSA y comprobarla lo destapó: en esos mismos 51 looks el mocasín burdeos
salió 10 veces, la corbata burdeos 3 y la bufanda vino 2. Tenía con qué y
elegía no usarlo — porque la línea daba permiso de ir tonal sin condicionarlo
a que faltara el vehículo. La foto que la persona elige en la pantalla LLEVA
su guiño: ahora el guiño SÍ aparece cuando el clóset tiene una pieza chica
que cuadre con ocasión y clima, y el tonal queda como fallback explícito.

**Y el aviso de cobertura de acentos** (`coberturaDeAcentos` en lib/looks.ts),
con el patrón del pastel de manzana de `cobertura.ts`: quien pidió el color
en dosis chicas y NO tiene piezas chicas de color recibe el aviso en el
prompt — arma tonal y dilo, en vez de compensar en silencio con el suéter de
color que justamente pidió evitar. Umbral de 2 y no 1: con una sola pieza el
motor la repetiría en todos los looks, que es la queja de rotación con otro
nombre. (A Roberto no le aplica: tiene 6.)

## [0.2.286.0] - 2026-08-25

### Added — la cápsula aprende DÓNDE vive el color, no sólo cuánto

La cápsula ya repartía 70% neutros / 30% acentos, pero no distinguía en qué
CLASE de prenda caían: podía darte tres suéteres de color y ninguna bufanda.
Ésa es la causa raíz medida en el clóset de Roberto — **12 acentos en piezas
grandes contra 6 en chicas** (y de esas 6, tres corbatas que casi no salen y
unos tenis rojos que nunca) — o sea que el motor no puede cumplir el
60-30-10 porque no tiene con qué: si quiere darle color a un look, la única
vía es un suéter entero.

Dos cambios en el prompt de la cápsula: (1) una restricción dura para todos —
al menos DOS acentos tienen que ir en piezas chicas (bufanda, calzado,
cinturón, bolso, corbata); (2) una línea por apetito, que decide dónde caen
los demás — discreto los manda casi todos a piezas chicas y acota a UNA la
pieza grande de color; protagonista pide 2-3 grandes; medio reparte.

Como en el motor, la línea **sólo entra si la persona ELIGIÓ** su nivel: sin
eso, la cápsula sale idéntica. El type-check cazó de paso un bug silencioso —
las dos queries del perfil no pedían las columnas nuevas.

## [0.2.285.0] - 2026-08-25

### Added — el paso de acentos en el ONBOARDING, justo después del reveal de colores

Ahí es donde encaja: la persona acaba de ver qué colores le van y esta
pregunta es la otra mitad — cuánto de ese color quiere llevar encima. El
reveal de colorimetría ahora lleva a `/onboarding/acentos` en vez de al
clóset.

**NO es un "step" numerado, y es a propósito:** insertar un paso en
`ONBOARDING_ROUTES` correría la numeración de todos los siguientes, y quien
estuviera a media alta —con su `onboarding_step` ya guardado— aterrizaría en
otra pantalla al volver. La ruta se alcanza desde el reveal, su gate es "ya
pasó colorimetría" (step ≥ 2, no un step exacto, así recargar no te expulsa)
y es SKIPPABLE con "mejor luego".

Sin auto-avance al tocar, a diferencia del deck: aquí las tres opciones se
comparan entre sí y avanzar al primer tap impediría cambiar de opinión. Y la
semilla NO se pre-selecciona — marcar una opción de entrada sesga hacia ella,
y esta pantalla existe justamente porque esa derivación no es de fiar.

El grid se extrajo a `components/acentos-grid.tsx`, compartido con la card
del perfil: si divergiera, la respuesta del onboarding y la del perfil
dejarían de ser el mismo dato (el error del vocabulario duplicado de las
fichas de prenda, ya pagado una vez).

Verificado end-to-end en el navegador con una cuenta a media onboarding:
elegir → guarda con fuente 'elegido' → avanza al clóset. Y dos ajustes que
salieron de medir la pantalla real a 375×812: el copy a una línea y las fotos
a 5:4, porque el botón de seguir caía fuera del viewport.

## [0.2.284.0] - 2026-08-25

### Added — v69: el apetito de acentos por fin LLEGA al motor (y a los jueces)

Cierra el círculo que las tres versiones anteriores dejaron abierto: el dato
se capturaba y no hacía nada. Ahora la línea viaja al generador y a las
rúbricas — la MISMA, porque si el juez calificara sin ella castigaría por
soso un look que la persona pidió discreto.

**Sólo viaja si la persona lo ELIGIÓ** (`fuente = 'elegido'`). La semilla
derivada de los swipes no entra: Roberto la degradó a suposición y actuar
sobre ella cambiaría los looks de 24 personas por un dato que nadie
confirmó. Con eso, hoy —24 perfiles en semilla, cero elegidos— el prompt
sale byte a byte idéntico a v68: **cero regresión posible**. Verificado
contra el perfil real de Roberto, no sólo con tests: con su semilla el
mensaje no menciona el apetito; simulando que lo elige, entra la línea.

La línea dice qué SÍ, nunca sólo qué no (lección de v56), e incluye el caso
de carencia: sin pieza chica de color en el clóset, un look TONAL es la
respuesta correcta y la decisión visible pasa a textura o proporción — nada
de forzar el suéter de color porque no había bufanda.

Misma estructura que el dial de registro (v60): sin dato, texto igual; con
dato, la línea manda.

## [0.2.283.0] - 2026-08-25

### Added — la card de acentos en Perfil → estilo: la semilla pasa a medición

El grid de 3 niveles × 2 climas, montado junto al dial de registro (mismo
patrón: se guarda al tocar, sin botón). **La fila es la unidad, no la
celda** — las dos fotos son el mismo nivel en frío y en calor, y si se
pudiera tocar una celda la respuesta sería ambigua ("¿eligió por el acento
o porque le gustó el look de invierno?"). Sin etiquetas de nivel bajo las
fotos, por lo mismo que en `pares-corte`: poner "discreto/medio/
protagonista" convertiría "¿cuál te pondrías?" en "¿cuál es la respuesta
correcta?". El copy cambia según la fuente: con semilla pide confirmar
("esto lo deduje de tus swipes"), ya elegido explica qué hace.

Elegir escribe `fuente: 'elegido'` y el backfill jamás vuelve a pisarlo —
verificado end-to-end en el navegador: tocar la fila movió la selección,
la base quedó en 'protagonista'/'elegido', y el backfill en seco pasó a 0
perfiles.

Dos detalles de layout que salieron de verlo corriendo: las fotos van en
CUADRADO con `object-contain` (a lo ancho, cada fila medía media pantalla;
y el contain deja ver los zapatos, que en calor SON el acento), y `sizes`
explícito — sin él el optimizador servía la de 3840px para pintarla a 140.

## [0.2.282.4] - 2026-08-25

### Fixed — el "protagonista" de calor ya no parece uvas

Roberto, sobre polo esmeralda + pantalón burdeos: "parecen uvas con esa
combinación". Verde y vino son complementarios y en tonos profundos se van
directo a fruta — el riesgo estaba señalado al mandarla, y él lo confirmó.
Lo reemplaza el MISMO criterio que ya usa el frío: la pieza de mayor
superficie del look en color y el resto neutro (allá el abrigo, aquí el
pantalón) → pantalón cobalto + polo blanco. Además `--nivel=` en el
generador, para rehacer UNA celda reusando el discreto que ya está en disco
(regenerar la columna entera cambiaría la base y rompería la comparación).

## [0.2.282.3] - 2026-08-25

### Changed — v2 del grid de acentos: la escala, la base de calor, el modelo y el fondo

Cuatro correcciones de Roberto viendo la v1, y la primera es de fondo:

**La escala estaba mal armada.** La v1 puso "discreto = todo neutro, cero
acento"; él lo cazó — "lo mínimo sería como una bufanda; medio sería el crew
neck y el otro algo más radical". Tiene razón por diseño de medición: con
"nada" en el primer escalón, el primer salto pregunta "¿quieres color, sí o
no?" y el segundo "¿cuánto?" — dos preguntas distintas. La escala ahora es
acumulativa y ningún nivel es cero: acento chico (bufanda / mocasín+cinturón)
→ pieza mediana de color cerca de la cara (crew cobalto / polo esmeralda) →
el color manda (abrigo verde botella / polo + pantalón de color).

**Beige + gris medio no combinaba** ("creo que ni siquiera va esa
combinación, está raro") — y es cierto: cálido contra frío se enlodan, justo
lo que el prompt del motor advierte. La base de calor pasa a blanco + marino.

**Fondo** crudo de estudio en vez del concreto gris de los pares de corte:
sobre gris medio los colores pierden fuerza, y esta pantalla mide color.

**Modelo** m2 en vez de m1 (descartado por Roberto).

## [0.2.282.2] - 2026-08-25

### Added — las 12 fotos del grid de acentos (3 niveles × frío/calor × 2 géneros)

`scripts/gen-acentos.mjs`, con la técnica de `gen-pares-corte.mjs`: los tres
niveles NO se generan por separado — se ENCADENAN desde el discreto, así el
look base queda idéntico y lo único que cambia es el acento. (Medio y
protagonista salen los dos DESDE el discreto, no en cascada: encadenar
medio→protagonista acumularía el error y el tercero acabaría siendo otra
foto.) Frío: abrigo carbón + crew marino / + bufanda burdeos / crew cobalto
— el ejemplo literal de Roberto. Calor: polo beige / + mocasín y cinturón
burdeos / polo esmeralda. Los vehículos se eligen por VISIBILIDAD: el
calcetín es el acento clásico de nivel medio y en miniatura no se ve.

## [0.2.282.1] - 2026-08-25

### Changed — el apetito derivado se degrada a SEMILLA; la medición será su pantalla

Corrección de Roberto a la v0.2.282.0, y es de diseño de medición: derivar
el apetito de las cartas del swipe confunde afinidad estética con volumen
de color ("estás asumiendo algo muy importante a partir de las imágenes").
Entra `acento_apetito_fuente` ('swipes' = semilla, 'elegido' = medición):
los 24 backfilleados quedan marcados como semilla, el onboarding marca su
derivación igual, y nada con fuente 'elegido' se pisa jamás. La medición
real queda especificada en docs/designs/pantalla-apetito-acentos.md: mismo
look, tres niveles de acento (burdeos fijo — el color es seguro entre
colorimetrías y no pisa el veto), pregunta "¿cuál te pondrías TÚ?" (no
"¿cuál se ve mejor?" — la lección del cobalto), skippable, con card en
Perfil → estilo para los existentes.

## [0.2.282.0] - 2026-08-25

### Added — el apetito de acentos, derivado de los swipes que ya existían

La dimensión que faltaba del intake de stylist: cuánto volumen de color
quiere la persona (discreto / medio / protagonista) — independiente de la
colorimetría y del arquetipo. Idea de Roberto tras "Cobalto Bajo Cero"
("probablemente no me lo hubiera puesto; hubiera usado marino"). El
descubrimiento que la volvió barata: el mazo de swipes YA varía en audacia
de color, así que se deriva retroactiva de los swipes existentes — cero
pantallas nuevas en el onboarding. Verificado sobre las 24 cuentas: 7
discretos, 2 protagonistas, 15 medios — y los swipes de Roberto ya decían
"discreto" (2 audaces / 5 discretas) semanas antes de que él lo articulara.

`apetitoDeAcentos` vive pegado al mazo (lib/looks.ts, listas POR CARTA — los
tags mezclan audacia de color con audacia de actitud), el onboarding lo
deriva al guardar los swipes, y el backfill pobló los 24 perfiles (solo
donde NULL: el manual gana). **El motor NO lo consume todavía** — el loop
está en pausa y su activación es un cambio del motor con su vuelta medida.
Marco completo: docs/designs/acentos-y-colorimetria-por-zona.md. Siguiente
incremento: la UI en Perfil → estilo para verlo y corregirlo.

## [0.2.281.0] - 2026-08-24

### Added — v68: el polo bajo traje y el uniforme del luto (y la ablación corrigiendo un decreto)

**`polo-con-traje-completo` (6 👎 / 0 👍 sobre 382 looks votados).** La
candidata mejor sostenida del corpus, escondida seis rondas: siete comentarios
suyos en cinco rondas distintas ("un traje completo con polo está raro",
"está raro el polo + crew neck + traje"). Se perdió seis veces porque cada
mención se archivó por su CONTEXTO —"traje en cita", "polo cobalto"— y ninguna
por su PRENDA; sólo apareció al cruzar los 221 comentarios por prenda. Acotada
al traje completo: con blazer y pantalón de otro juego da 3/1 y él lo
confirmó — "si acaso con blazer podría funcionar; con traje no hay manera".
Repara cambiando el polo por camisa de vestir.

**`funeral-camisa-blanca` (2 👎 / 0 👍 en lo solemne)** más el uniforme del
luto en el catálogo de eventos: traje negro, camisa blanca, corbata negra,
zapatos negros — **con permiso explícito de repetirlo**. El motor entregó un
funeral impecable como principal y un alterno que rompía el código sólo para
ser distinto; Roberto: "no importa que se repita lo del funeral; que alguien
lleve el mismo outfit a dos funerales no pasa nada". Fuera de lo solemne la
camisa negra le parece normal (11 👍), así que la regla va acotada.

**Y lo que NO entró, que es el punto de método:** dictó que el traje fuera
obligatoriamente negro, pero sus propios votos aprobaron 2 de 2 looks de
funeral con traje gris carbón. Escribirlo como lo dictó habría tirado dos
looks que él aprobó. El ideal vive en el catálogo como preferencia; la regla
dura es sólo lo que sus votos condenan. Ni un decreto suyo entra sin ablación.

Variante `sin-reglas-v68`. El texto del funeral es local a ese evento (ningún
brief del vistazo lo toca): su vigilancia es el próximo eval.

## [0.2.280.1] - 2026-08-24

### Fixed — la dosis del hilo de historial: un look por día, tope 14, como producción

Roberto lo predijo calificando ("forzando la rotación quitamos prendas que el
look necesita — ni modo, hay que repetir") y los datos le dieron la razón: la
primera versión del hilo pasaba TODOS los looks anteriores (~45 combos al
final de la corrida, el triple de lo que un usuario real genera), y el motor
acorralado empezó a romper armados por no repetir — dos camisas juntas,
camiseta con traje en comida de trabajo. En los mismos 17 briefs: 87.5% de
aprobación del juez sin hilo → 79.5% con el hilo sobredosificado. Ahora pasa
UN look por brief anterior (el principal) con tope de 14 — exactamente la
ventana de producción. La báscula ba8f4caa queda marcada como instrumento
mal dosificado; la reemplaza una corrida nueva.

## [0.2.280.0] - 2026-08-24

### Changed — pool v10 (+4 briefs) e hilo de historial en el eval; y el 90% de v67

Cierre del eval 84586364: **Roberto calificó v67 al 90%** (36👍/4👎 de 40),
contra el 78% de v64 — un solo eval, pero en la dirección de las dos rondas
pareadas ganadas hoy. Con eso cerrado, dos arreglos del INSTRUMENTO (no del
motor), un solo corte de línea base:

**Pool v10** — cuatro briefs que Roberto notó que nunca se medían: boda de
día (las reglas de boda disparan solo de noche y el comportamiento diurno
jamás se ejercitó), boda de playa (el código "de playa" existe desde v51 y
nunca apareció en un brief), y los dos registros de cita que faltaban —
comida en lugar cool y drinks en bar ("la cita siempre es restaurante de
mantel… ¿si voy al Contramar a comer, cómo voy?"; llevaba 3 rondas marcando
"el traje es too much para una date" contra la única cita, la más formal).

**Hilo de historial en el eval** — cada brief veía el mismo "primer día" (las
generaciones de laboratorio no se guardan como outfits) y la rotación corría
en vacío: 5 de 12 abrigos y 27 de 48 tops en cero looks, dos evales seguidos.
Ahora el brief N recibe los looks de los briefs 1..N-1 de su corrida como
combos recientes: el eval simula días seguidos de uso real.

Las básculas v9 y v10 no se comparan directo (el subconjunto de 17 briefs
compartidos sí); v67 re-congelado bajo v10.

## [0.2.279.1] - 2026-08-24

### Fixed — calificar el eval ya no es un acto de fe: atrás visible, marca corregible, y la muestra dice su total

Tres fricciones reales de Roberto calificando el eval de v67. (1) "No hay
botón de back": el atajo ⌫ existía pero vivía escondido en la leyenda — ahora
hay botón ← junto a 👎/👍. (2) Al regresar no se veía qué habías marcado: ahora
lo dice ("ya lo marcaste 👍 — vuelve a marcar para corregirlo"; la marca nueva
sobreescribe). (3) "Salen 30, no salen 40": la muestra de 30 es a propósito
(que la sesión no se sienta infinita) pero nunca decía el total — ahora el
contador dice "muestra de N" y, al terminar, un botón ofrece "seguir con los
que faltan (N)" recargando con los pendientes primero.

## [0.2.279.0] - 2026-08-24

### Added — v67: chelsea-en-calor y el tip del saco cruzado, las dos con ≥2 menciones de Roberto

Dos reglas de código, cada una confirmada en dos rondas distintas (el
guardrail de ≥2). **chelsea-en-calor**: el botín con 26°+ da calor y pesa en
el look ("la Chelsea no va tan bien para algo tan caluroso"); con reparador
que baja a calzado fresco de formalidad parecida, y calla con lluvia — ahí la
bota es lo correcto. Ablación: 1 👎 cazado, y el único 👍 donde dispara lleva
su comentario confirmando el principio ("la chelsea boot no es tan adhoc para
clima de calor") — el patrón cueros: se repara, no tira el look. **El tip del
saco cruzado**: dos tips reales mandaron abrirlo y los dos salieron marcados
("investiga cómo se usa un traje cruzado", "lo que luce es que esté cruzado");
el cruzado va abotonado también de pie. El tip lo escribe el juez, así que el
arreglo vive en critic.ts (funciones puras validadas contra los 4 tips reales:
caza los 2 malos, calla en los 2 buenos — incluido el que abre "otra cosa").
Ablación 2 👎 / 0 👍. REGLAS_DE_LA_CASA aprende las dos (prompt v67); texto del
generador sin cambios. Variante `sin-reglas-v67`; pre-registrado: main solo si
la aprobación ≥ en la ronda contra esa ablación.

## [0.2.278.0] - 2026-08-24

### Changed — prompt v66: "LA PIEZA primero", el ataque a estilo (3.13) con diagnóstico en números

Del eval 919c2f53 salió el porqué del estilo bajo: el motor viste un uniforme
seguro. 14 de 45 looks sin una sola prenda con carácter (estilo 3.29 vs 3.81
con exactamente una, y 3.45 con dos — una es el punto dulce), calzado negro en
62%, 59 de 130 prendas jamás usadas, y el juez repitiendo "correcto pero
previsible/sin filo". La instrucción de "decisión visible" (v45) no bastó
porque pedía nombrar el gesto DESPUÉS de armar; la lección documentada era que
el cuello de botella es la elección de prendas. v66 invierte el orden: el
análisis elige LA PIEZA con carácter de cada look antes que los neutros
(qué SÍ — la lección de v56), exactamente una, con la sobriedad del funeral
como excepción nombrada. Pre-registrado: entra solo si la aprobación de
Roberto ≥ control en la ronda `prompt-anterior` (v65 congelado antes de subir).

## [0.2.277.1] - 2026-08-24

### Added — la corbata negra delgada (migración 0148), y el funeral por fin puede vestirse

El catálogo de eventos exige corbata NEGRA para el funeral y no existía ni en
el catálogo ni en el clóset de referencia — el motor mandaba el luto sin
corbata y el juez lo marcaba, con razón. Roberto: "sí tengo una corbata negra
delgadita". Render del pipeline (tipo accesorio), alta en su clóset con
certeza "genérica" (la prenda es real y confirmada; la imagen es de catálogo),
y v65 re-congelado: cambio de clóset = re-congelar, la regla que ya nos
mordió dos veces.

## [0.2.277.0] - 2026-08-24

### Added — el eval absoluto de v64 (78%), y lo que dejaron los 10 👎 de Roberto

**Eval 919c2f53**: 45 looks de producción tal cual, 17 escenarios, calificados
todos por Roberto: **35 👍 / 10 👎 = 78% absoluto** con el clóset de referencia.
Lo mecánico quedó arriba (ocasión 4.51, clima 4.42 según jueces); lo bajo sigue
siendo estilo (3.13) y wow (2.84) — correcto pero previsible.

Sus 10 👎, repartidos en las tres capas:

- **Regla nueva → `oxford-en-registro-formal` (v65)**: "camisa tipo oxford no
  va [con cliente], es más casual" + "está mal la oxford ahí [comida de
  trabajo], debería ser camisa de vestir normal". El cuello abotonado nació
  casual; con cliente, en comida de trabajo o en formal va camisa de vestir
  lisa — y en la oficina sin cliente la oxford sigue siendo correcta. Con
  reparador (entra la lisa, blanca o azul claro primero). Cero contradicciones
  en su historial; el próximo vistazo la vigila.
- **Dial (capa personal)**: "no me pondría eso para una date, muy formal" (5ª
  mención) y "nunca me he vestido de traje para una cena con amigos". Sus
  diales de **cita** y **cena-amigos** quedaron en "más relajado" — sembrados
  con sus palabras, reversibles de un toque en Perfil → estilo.
- **Anotadas, aún sin regla**: chaqueta técnica como única capa a 8° (3ª
  mención pero con 2 👍 contradictorios), suéter+chaqueta "demasiado abrigado"
  a 17° (1 👍 contradictorio), polo bajo crewneck con traje (1ª), corbata de
  punto en comida de trabajo (chocaría con sus 2 👍 de punto en boda — huele a
  veto personal, no a regla).

v64 congelado antes de subir. `ContextoReglas.veCliente` entra para que la
regla distinga el día con cliente.

## [0.2.276.1] - 2026-08-24

### Fixed — `full-lino-en-oficina` por fin repara (y cambia el pantalón, no la camisa)

Cazado en vivo verificando la pregunta de Roberto ("¿la sigue regando con el
lino?"): la regla detectaba desde julio pero nunca tuvo reparador — el mismo
patrón "detecta sin reparar" ya pagado con blazer-no-es-abrigo y el saco de
traje. La dirección de la reparación la dieron sus votos: "camisa de lino +
chinos marino" tiene 👍, así que la camisa de lino se queda y lo que sale es
el pantalón de lino (por chinos o algodón, fresco primero). Verificado sobre
el look real: "Camisa de lino azul claro + Pantalón de lino marino" → ahora
sale con chinos. Sin subir versión del prompt: es reparador puro (precedente
v0.2.261.0), y además hay un eval de v64 corriendo que la exige quieta.

## [0.2.276.0] - 2026-08-24

### Added — los primeros polos de mujer del catálogo (migración 0147)

Seis básicos: blanco, negro, marino y rojo de manga corta, y blanco y marino
de manga larga. El catálogo tenía 27 polos de hombre y CERO de mujer — el
mismo sesgo del audit de género de julio, con el agravante de que las usuarias
reales de la app son mujeres.

El corte femenino va DESCRITO en el prompt, en positivo y en negativo
("entallado al talle, hombro estrecho, cuello suave… NOT a men's boxy polo"):
el default del generador para "polo shirt" es masculino, igual que pasó con
los trajes sastre. Verificado a ojo: los seis salieron con silueta claramente
femenina. Claros con flat-sombra; sólo se optimizaron las 6 nuevas.

## [0.2.275.1] - 2026-08-24

### Changed — `lluvia-sin-impermeable` se estrecha: sólo la capa que empapa (v64)

La única regla activa que marcaba casi igual los 👍 (6) que los 👎 (5) de
Roberto — y en los CINCO 👎 su queja era otra cosa (calzado, cinturón,
layering); ni una vez "le falta impermeable". Aprobó bomber, chaqueta con
cierre y acolchada bajo lluvia templada repetidamente.

Ahora dispara sólo cuando la capa exterior EMPAPA (lana, punto, ante, pana) —
el caso que la fundó ("Charcoal en la llovizna", abrigo de lana, sigue
disparando y su test lo blinda). La chamarra casual con cierre aguanta lluvia
de ciudad aunque su nombre no diga "impermeable", y salir sin capa a 17° con
llovizna es elección, no error. Ablación tras el cambio: 0 👎 / 0 👍 sobre el
histórico — la regla queda de guardia para el caso real sin meter ruido.
v63 congelado antes.

## [0.2.275.0] - 2026-08-24

### Added — boda de noche sin corbata: la regla del decreto (v63)

Roberto, a la tercera mención y con todas sus letras: "las bodas de noche
deben de ser de corbata… no necesitas más cosas mías para que la vuelva a
cagar para hacerlo regla. Eso debe de ser". Entra por decreto, con sus dos
excepciones de fábrica: un dress code de coctel explícito (semiformal) la
relaja, y en etiqueta rigurosa manda el moño — que aquí cuenta como corbata;
el código completo del smoking lo vigila su propia regla.

El reparador añade LA corbata correcta, no una cualquiera: lisa y sobria
antes que estampada o de punto (la de punto en ceremonia tiene su propia
regla — repararía rompiendo), y con esmoquin en el look gana el moño. Probado:
con corbata amarilla estampada y seda marino disponibles, entra la marino.

Ablación: 2 👎 / 0 👍. Sale sin ronda propia por orden explícita de Roberto —
anotado como decreto en la bitácora; el siguiente vistazo la vigila como a
todas. v62 congelado antes de subir, como manda el proceso.

## [0.2.274.1] - 2026-08-24

### Fixed — dos reglas ya medidas estaban mudas a medias; los votos de la ronda las destaparon

Los comentarios de la ronda 7abd9c9c señalaron dos looks que una regla
existente debió parar y no paró. Diagnóstico y arreglo, con ablación:

- **`full-lino-en-oficina` no reconocía "Pantalón de lino marino"**: el
  fallback de material por nombre clasificaba cualquier "pantalón" como
  "liso" ANTES de buscar el lino. Roberto: "full lino no debe usarse para
  trabajo!! Lo he dicho muchas veces" — tercera ronda con el mismo reclamo, y
  la regla existía desde julio. Ahora el lino se busca primero. Ablación:
  3 👎 / 0 👍.
- **El saco de traje recupera su pantalón.** `saco-de-traje-suelto` y
  `traje-desparejado` detectaban pero se dejaban enteras al juez ("elegir cuál
  pantalón es criterio") — pero cuando el saco trae su lazo `conjunto`, no hay
  criterio: su pantalón es UNO y está en el clóset. El motor usó el saco de
  traje marino como blazer (2 👎: "habíamos puesto una regla…"), la regla
  disparó y nadie reparó. Ahora el reparador lo cambia por el pantalón del
  conjunto; sin lazo, sigue siendo del juez. Prompt v62 (texto sin cambios).

De paso, una lección de herramienta: el primer intento del arreglo del lino
escribió `\b` sin escapar en un heredoc de Python — el regex quedó con
backspaces invisibles y se veía `/lino/` sin matchear nada. Se cazó porque el
test nuevo falló: el test que parece redundante es el que ve lo invisible.

## [0.2.274.0] - 2026-08-24

### Added — v61: las cuatro reglas que dictaron los comentarios de Roberto

Todas nacidas de comentarios con ≥3 menciones en las rondas 075a3f12 y
08f46d3e, todas con reparador, todas medidas por ablación contra los looks
votados ANTES de salir (cero falsos en 👍):

- **`boda-de-noche-camisa-blanca`** (7 👎 / 0 👍): "boda de noche no va con
  camisa azul, sería mejor blanco" — cinco veces. De noche el registro sube;
  la camisa de color es de día. Repara cambiando a la blanca del clóset.
- **`camisa-de-vestir-bajo-overshirt`** (3 👎 / 0 👍): "camisa oxford con
  sobrecamisa? ni al caso". Cuello sobre cuello; debajo va camiseta. La de
  mezclilla o franela sí pasa — así votó él. Repara cambiando a playera lisa.
- **`calzado-cafe-con-traje-negro`** (2 👎 / 0 👍): "fallan los mocasines
  cafés, ya te lo había dicho". El traje NEGRO es el único que no admite
  calzado café/burdeos; con marino o gris el café es correcto y no se toca.
- **`charol-solo-etiqueta`** (1 👎 / 0 👍): el charol es de etiqueta (smoking,
  jaquet, frac) — la investigación que pidió le dio la razón. Con traje de
  calle se cambia por el formal negro liso.

**Resultado de la ronda 7abd9c9c (v61 con reglas vs sin ellas): 75% contra
71%, pares 2-2 con 2 empates — cumple el "≥" pre-registrado y SALE.** En el
camino se cerró sin votar una ronda inválida (6868a52b): prompt-anterior no
aísla cambios de reglas; nació la variante de ablación `sin-reglas-v61` y la
regla de proceso "cambio de prompt → prompt-anterior; cambio de reglas →
ablación".

`ContextoReglas.momento` entra para distinguir boda de día y de noche. Prompt
v61 (el texto del generador no cambia); v60 congelado antes como línea base.

El instrumento también mejoró: la ablación DESCARTA los looks con prendas
borradas del clóset (35 de 202) — medían "zona sin cubrir" sobre huecos que el
look nunca tuvo. Anotado de paso: `lluvia-sin-impermeable` marca 5 👎 / 6 👍 —
candidata a revisión.
## [0.2.273.2] - 2026-08-24

### Added — dos atajos de clima al votar

Pedidos por Roberto viendo la matriz de cómo votar: "el look está bien, pero
muy abrigado para el clima" y su espejo "…desabrigado". Cubren la fila de la
matriz donde la ropa no es el problema y la temperatura sí. Son señal de
REGLA (física, aplica a todos), a diferencia de los de "muy formal/casual",
que son señal de DIAL (de la persona) y por eso alimentan el registro por
plan; los de clima alimentan la fila de candidatas a regla de código.

## [0.2.273.1] - 2026-08-24

### Added — los atajos del votar alimentan tu dial (chips → registro)

"bien, pero muy formal para la ocasión" es señal direccional — a diferencia
del 👎, dice hacia dónde. Con ≥2 señales netas en un mismo plan dentro de una
ronda, el cruce lo muestra arriba y ofrece fijar el dial del perfil de un
toque ("en cita marcaste 'muy formal' 2 veces — ¿vas un paso más relajado?").
Nunca lo mueve solo: mover el perfil en silencio desde un comentario sería
decidir por la persona, y el manual siempre gana. Cierra la capa 2.

## [0.2.273.0] - 2026-08-24

### Added — el dial de registro por plan (v60 + js7): tu "muy formal" ya no es el de todos

Roberto: "para mí algo puede ser muy formal y para alguien más no… no podemos
generalizar para todos los usuarios sobre lo que yo diga". Las tres capas
quedaron así: lo verificable en reglas de código, el REGISTRO en un dial por
persona y por plan, y el gusto puro en la señal de taste.

- **`lib/registro-plan.ts` + migración 0146** (`profiles.registro_por_plan`):
  para cada plan social (cita, boda, cena, fiesta, comidas) la persona mueve
  UN paso — "más relajado" o "más arreglado" — y el default es el consenso del
  catálogo de eventos. La línea viaja DENTRO de `lineaTipoEvento`, así que la
  leen el generador, las tres rúbricas, el juez de producción y el juez
  stylist con una sola edición (la lección de v56: el punto de palanca). Y a
  diferencia de v56, dice hacia dónde Y qué sí (blazer/separates, o traje
  bienvenido), no sólo qué no. Prompt v60: sin dial movido, idéntico a v59
  (v59 congelado antes, como manda el proceso).
- **Perfil → estilo → "Cómo vas a cada plan"**: seis planes, tres posiciones,
  guarda al tocar. Verificado de punta a punta: tap en la UI → jsonb en la
  base → la línea aparece en el mensaje del motor.
- **js7 — la vara de Roberto SALE del prompt del juez stylist.** La deuda
  dicha el día que se creó: "traje completo en una cita: le gusta" era su vara
  personal hardcodeada, correcta sólo mientras el comparador juzgara su
  clóset. Ahora lo personal llega por el brief (`BriefRubrica.registro`, el
  MISMO dato que recibió el motor) con la instrucción de juzgar contra el dial
  de la persona; en el system quedan sólo las calibraciones de la casa,
  medidas con votos a ciegas. "Demasiado formal/casual" sin dial declarado
  baja a "detalle" salvo desfase de dos escalones.

Pendiente de la capa (anotado): los chips "muy formal / muy casual" del
comparador alimentando el dial de quien vota.

## [0.2.272.1] - 2026-08-22

### Changed — conversación B cerrada con voto: el juez se queda como stylist; y el cuello tortuga ya cuenta

**Ronda 08f46d3e (producción vs `reparar-primero`): 57% contra 50%, pares 2-1
con 3 empates.** Pre-registrado "entra si ≥": no entra. Está dentro del ruido
de 6 pares, pero la regla es la regla. Y el dato que decide la conversación:
con el código primero, los looks que el juez NO tocó aprobaron 43% contra 57%
los que sí tocó — el criterio propio del juez **suma**. `juez-solo-repara`
queda sin correr: su hipótesis ya perdió aquí. Conclusión: el juez se queda
como stylist, y lo que falta es que lea el dial de la persona (tres capas),
no quitarle el criterio. Las variantes siguen en el catálogo.

**`cuello-alto-sin-base` no reconocía "Cuello tortuga negro".** La regla
exigía "suéter/lana/merino" en el nombre o material declarado; un cuello
tortuga sin apellido pasaba sin base, y Roberto por cuarta vez: "falta algo
abajo del cuello de tortuga, inclusive una playera como ropa interior…
batallamos con esto seguido". El comentario del código decía que el nombre ya
mapeaba a punto; no mapeaba. Ahora un cuello alto o tortuga es de punto salvo
que declare algodón/fino. Con test.

## [0.2.272.0] - 2026-08-22

### Removed — `colores-que-no-se-leen`: la regla de color se retira tras cinco rondas (v59)

Nació en v53 con su ablación pre-registrada: "si apagarla gana, se revierte".
Cinco rondas con la variante `sin-coherencia-cromatica`: empate, empate,
empate, 3-1 en contra, y en la quinta —la primera con el clóset de referencia
de 129 prendas— **el lado sin la regla aprobó más: 79% contra 64%**. Nunca se
ganó el lugar. Además vetaba reparaciones correctas (rechazaba la camisa
blanca y el abrigo marino como arreglos del reparador) y no tenía reparación
propia.

Se retira del bloque de reglas verificadas y de REGLAS_DE_LA_CASA; la variante
sale del catálogo (las corridas viejas conservan su copia). La medición
(`lib/engine/coherencia-cromatica.ts`) se queda como biblioteca. El texto del
generador sigue siendo el de v53; la versión sube a v59 porque lo que lee el
juez cambió. v58 ya está congelado sobre el clóset v1 como "prompt anterior".

**Línea base con el clóset de referencia v1: 72%** (ronda 075a3f12, 25 looks
marcados), contra el 91-100% del clóset de 60. Más prendas, más formas de
equivocarse: ésta es la vara de aquí en adelante. Las candidatas nuevas que
dejaron sus comentarios están en el doc (§8, punto 9).

## [0.2.271.0] - 2026-08-22

### Added — conversación B, medible: dos variantes del juez de producción

Lo medido primero (docs/improvement-loop-del-motor.md §9, 59 looks de las
dos rondas con el clóset actual): el juez de producción **reescribe el 75% de
los looks**, moviendo 2.3 prendas por reescritura — pero 3 de cada 4 de esas
reescrituras responden a una violación que el código ya había detectado. Y la
causa es de orden: el juez LLM corre **antes** que el reparador en código y
hace a mano lo que el código haría tocando una prenda. El "mete 5 por cada 3
que arregla" de hace tres días ya no es cierto: arregla 43, mete 3. Lo que sí
es criterio propio (25%) es casi todo registro — territorio del dial por
persona, hoy decidido con el gusto del juez.

Dos variantes nuevas del comparador, un flag cada una, sin tocar el generador:

- **`reparar-primero`** (`repararPrimero`): el reparador en código corre
  ANTES del juez; el juez recibe el look ya reparado y sólo lo que el código
  no pudo. Cambio de orden, no de lógica.
- **`juez-solo-repara`** (`juezSoloRepara`, implica el anterior): el juez sólo
  puede cambiar prendas para resolver violaciones verificadas; sin ninguna
  pendiente, el look se devuelve TAL CUAL — impuesto en código, no sólo en el
  prompt (su razón se conserva como dato).

Cómo está hecho: `prepararParaElJuez` (pura, con test) decide el orden y
calcula lo que queda; `RevisionDeLook.entradaJuez` registra lo que el juez
recibió, para separar en el cruce qué cambió el código y qué el juez. Si el
código reparó antes, el veredicto dice "reparado" aunque el juez no toque
nada — una reparación fuera del registro es lo que el flywheel no perdona.

Pre-registrado: se corre `reparar-primero` contra producción; si gana o
empata, entra. `juez-solo-repara` después: si gana, el criterio de registro
pasa al dial por persona; si pierde, el criterio del juez vale y lo que hay
que darle es el dial, no quitárselo.

## [0.2.270.5] - 2026-08-22

### Fixed — el clóset de referencia v1, y el retador que se había quedado sin poder correr

Roberto curó su clóset (de 60 a **129 prendas**, 21 con foto propia) y pidió
que ése sea la base de las pruebas. Al verificarlo salió un fallo silencioso:
**borró 5 prendas que el congelado de v57 todavía pedía**, así que el retador
`prompt-anterior` se estaba rehusando a correr — la siguiente ronda habría
fallado sin explicación obvia. Se re-congeló v58 sobre el clóset nuevo (149
prendas ofrecidas, 0 muertas, verificado).

`docs/improvement-loop-del-motor.md` documenta el clóset de referencia v1 con
su composición y el perfil que lee el motor, y fija la regla que faltaba:
**cambiar el clóset es abrir línea base nueva** — re-congelar y anotar el corte;
las aprobaciones de antes y después no se comparan. Ya había pasado dos veces
sin que nadie lo anotara (el reseteo del 18 dejó 393 votos huérfanos).

## [0.2.270.4] - 2026-08-22

### Added — la rueda completa de polos (migración 0145): 27 en total

Trece polos más: **vino, gris carbón, azul rey, chocolate, óxido, turquesa,
rosa palo, crudo y lavanda** de manga corta, y **blanco, gris, verde botella y
vino** de manga larga. El catálogo pasa de 8 a 27 polos.

**Por qué se amplió después de haber dicho que no.** 0144 se limitó a cuatro
básicos con el argumento de que cinco de los ocho polos viejos tenían cero
usos. Roberto no lo compró ("te faltaron varios colores") y al verificarlo el
argumento se cayó: los dos únicos polos con uso son exactamente los dos que
están en el onboarding (marino y oliva). El cero de los demás mide **falta de
exposición**, no falta de interés — nadie los ha visto nunca. Un catálogo no se
poda con datos de un catálogo que nadie recorre.

Detalles del render: los claros (rosa palo, crudo, lavanda, y blanco y gris de
manga larga) usan el prompt `flat-sombra`. El azul rey salió **doblado** como
en anaquel de tienda en el primer intento y se regeneró con la orientación
dicha explícitamente — un polo plegado entre veintiséis extendidos se lee como
error de la app, no como prenda. Se revirtieron las 114 imágenes ajenas que el
optimizador tocó de paso.

Sigue pendiente: **cero polos de mujer** en un catálogo con 247 arquetipos
femeninos.

## [0.2.270.3] - 2026-08-22

### Added — los polos básicos que faltaban en la biblioteca (migración 0144)

Seis polos de hombre, con su render del pipeline de la casa. Cuatro de manga
corta —**negro**, azul claro, verde botella y arena— y dos de **manga larga**,
marino y negro, que Roberto pidió por nombre.

Qué decidió la lista, y es un dato incómodo del catálogo: había ocho polos y
**no había negro**, que es de los tres colores con los que un guardarropa
empieza. Y de esos ocho, **cinco no los ha marcado nadie** en toda la base
(gris, rojo, coral, salvia, amarillo); los que sí se usan son marino, blanco y
oliva. Al catálogo no le faltaban colores: le faltaban básicos. Por eso entran
los cuatro que un clóset real tiene y no estaban, y no se amplía la gama
exótica que ya demostró no usarse.

La manga larga va como prenda APARTE, no como variante: es otra temporada
(`templado` contra `calor`) y otro registro, y el motor tiene que poder elegir
una y no la otra.

Los dos claros (azul claro y arena) se generaron con el tipo `flat-sombra` —el
prompt validado con sombra de contacto— para que no se laven contra el fondo
papel en el tile. El optimizador se corrió y se revirtieron las 101 imágenes
ajenas que tocó de paso: sólo entran las 6 nuevas.

Pendiente anotado, sin tocar: **el catálogo no tiene NI UN polo de mujer** (247
arquetipos de mujer, cero polos), y el polo femenino es otro corte, no el mismo
con otra etiqueta. Es el mismo sesgo del audit de género de julio.

## [0.2.270.2] - 2026-08-22

### Fixed — la cartera de colores decía otra cosa que el perfil, y ensuciaba los blancos

Roberto, con las dos pantallas en la mano: "está raro que en una parte tengo
los dos metales y en otra solo uno". Dos defectos:

- **Dos sistemas para la misma persona.** El perfil nombraba por inclinación
  ("Invierno profundo · oro y plata", `metalForSeason`); la cartera por
  profundidad ("Invierno oscuro · tu metal: oro", `seasonMetal`, que daba oro
  si cualquiera de los dos lados era cálido). Ahora la cartera usa el mismo
  nombre y el mismo metal que el perfil; la profundidad sigue mandando sólo en
  qué tan hondos son los colores de la paleta. La persona de frontera ve sus
  dos metales, con los dos puntos.
- **El "oscuro" oscurecía todo.** El shift de profundidad se aplicaba también a
  blancos y grises —el "Blanco puro" #FAFAF7 salía #E2E2CC, un verdoso sucio—
  y hundía en negro lo que ya era profundo ("Pino" #030907, "Berenjena"
  #110812). Un invierno profundo no tiene blancos sucios: tiene contraste. Los
  neutros ya no se mueven y la luminosidad tiene piso. Con test.

## [0.2.270.1] - 2026-08-22

### Changed — pool v9: los planes de los eventos dicen lo que diría una persona

Roberto, votando: "pone 'cita' — ¿qué tipo de cita? ¿para cenar o de trabajo?
Hay muchísimos contextos que influyen en si el outfit es correcto". Tenía
razón dos veces: él no podía decidir, y el motor recibía exactamente el mismo
texto. El wizard de producción pregunta el detalle; el pool mandaba una
etiqueta de catálogo. Cada `plan` de evento es ahora la respuesta que daría
una persona ("una cita para cenar con alguien que me gusta — es la segunda vez
que salimos; restaurante de mantel, viernes a las 9"). Etiquetas, clima y
formalidad no cambian.

Consecuencias: las aprobaciones de rondas v8 y v9 no se comparan entre sí (la
bitácora arranca línea base nueva), y v58 queda congelado bajo v9 para el
retador `prompt-anterior`. Mergeado después de votarse la ronda 2bba08e0, como
se acordó.

## [0.2.270.0] - 2026-08-22

### Changed — v58: dos reglas nuevas y un reparador, nacidos de la ablación contra los votos

Primera versión del motor que sale por el proceso completo de
`docs/improvement-loop-del-motor.md`: ablación contra los looks votados →
ronda contra `prompt-anterior` (v57 congelado) → voto de Roberto → main sólo
si no empeora. **Resultado de la ronda 2bba08e0: v58 100% de aprobación
(8 👍 / 0 👎) contra 82% de v57 (9 / 2); pares 3-1, 2 empates.** Pasa la regla
pre-registrada (≥) y sale. Con la honestidad de siempre: 6 pares tienen ±12
puntos de ruido — esto dice "no empeoró", no "mejoró 18 puntos".

`scripts/ablacion-votos.ts` (nuevo, permanente): corre las reglas de código y
el reparador —por el mismo camino que producción— sobre los 95 looks que
Roberto votó. Lo que dijo:

- **24 de sus 27 👎 no disparaban ninguna regla.** Y la que iba a entrar
  ("abrigo de verdad para el frío") no estaba validada: chaqueta ligera a 8°
  tiene 1 👎 y 1 👍. Se descartó antes de escribirla.
- El único 👎 de frío con regla (`blazer-no-es-abrigo`) llegó entregado roto:
  la regla detectaba y **el reparador no tenía arreglo**.

Lo que entró, cada uno con su medición:

- **`negro-con-beige`**: zapato o cinturón negro con chinos beige/caqui/camel.
  3 👎 / 0 👍 ("los zapatos negros con chinos beige… estoy casi seguro de que
  no va" — y el consenso de sastrería le da la razón). Reparación: el calzado
  pasa a café/burdeos/marrón de formalidad parecida y el cinturón lo sigue
  (o sale), en un solo paso.
- **`mezclilla-con-saco`**: camisa de mezclilla con saco, blazer o traje.
  3 👎 / 0 👍 ("es como camisa de mezclilla con blazer, hazme el favor").
  Bajo suéter o chaqueta sigue siendo correcta. Reparación: camisa lisa de
  manga larga, probando candidatas hasta que una deje el look limpio.
- **Reparador de `blazer-no-es-abrigo`**: abrigo encima (el de lana primero)
  o punto debajo — las dos salidas que Roberto nombró — recorriendo candidatos.

Resultado sobre los datos reales: los 7 👎 que disparan regla se reparan
**7/7** (antes 1/7). El texto del generador no cambia (sigue siendo el de
v53); la versión sube porque el bloque de reglas que lee el juez cambió.

También: js6 corrige a js5 — cinturón negro con mocasín burdeos NO es ruido
(Roberto lo confirmó cinco veces), es "detalle"; REGLAS_DE_LA_CASA dice lo
mismo y lleva las dos reglas nuevas. `contextoDeReglas` se exporta para que
los scripts corran el mismo contexto que producción.

Descubierto de paso y anotado, sin tocar: `colores-que-no-se-leen` (2 👎 /
4 👍, sin reparador) **vetaba** arreglos buenos — rechazaba la camisa blanca y
el abrigo marino. Es la primera candidata a salir.
## [0.2.269.3] - 2026-08-22

### Added — atajos de comentario al votar

Tres chips de un toque bajo cada look, con el texto de Roberto: "bien, pero
muy formal para la ocasión", "bien, pero muy casual para la ocasión" y
"depende del tipo de plan — así no puedo decidir". Un toque lo pone en el
comentario (y se puede seguir escribiendo); otro lo quita. El tercero es su
duda convertida en dato: si se repite en un brief, el problema es el brief,
no el motor.

Anotado, sin tocar: "cita · semiformal" le resulta ambiguo al votar ("¿cena o
trabajo?") — y es exactamente lo que recibe el motor. Reescribir el pool con
el contexto que daría una persona real es pool v9 y rompe la comparabilidad
con las rondas de v8; va después de que se vote la ronda en curso, si Roberto
lo pide.

## [0.2.269.2] - 2026-08-22

### Changed — votar en desktop: los tres looks en filas, el voto en medio

Roberto: "donde yo normalmente lleno esto es en desktop… pongo los thumbs y
luego tengo que dar scroll para escoger A, empate o B. Está de hueva". En
desktop la pantalla era la de celular estirada: dos columnas con fotos de
póster, pestañas por look y el voto lejos de los pulgares.

A partir de 1024px la pantalla es otra: **una fila por look**, con la tarjeta
A a la izquierda, la B a la derecha y los botones Gana A / Empate / Gana B en
medio, **a la altura de los pulgares** — sin pestañas y sin scroll entre una
decisión y la otra. Las fotos pasan a cuatro por fila (tamaño de ficha). La
barra fija de abajo sólo dice qué falta y guarda. En celular no cambia nada:
look por pestaña, auto-avance y barra fija.

## [0.2.269.1] - 2026-08-22

### Changed — votar y cruzar, con menos trabajo por look

Roberto: "¿puedes mejorar el UX del votar y cruce para que sea más fácil?".
Se midió primero qué se usa de verdad en 105 pares votados: el 👍/👎 en el
97%, el comentario por look en el 57%, los chips de defecto en el 21%, la
nota del par en el 13%. Lo que más pantalla ocupaba era lo que menos se
tocaba, y el control que decide el experimento (Gana A / Empate / Gana B)
estaba al fondo de un scroll largo, tres veces por par, seis pares.

**Votar** (`votar-client.tsx`):
- Barra fija abajo con el voto del look visible; al votar avanza solo al
  siguiente look sin voto, y cuando el par está completo la misma barra
  ofrece "Guardar el par N → siguiente". Las pestañas muestran el voto dado
  (Look 1 · A).
- Pulgares al tamaño de un dedo, en su propia fila bajo el nombre del look.
- Chips de defecto plegados tras "marcar un pero"; el comentario se abre solo
  al dar 👎 (o con "comentar"). La nota del par, plegada.
- El pie explicativo de seis líneas, a una.

**Cruce** (`cruce-client.tsx`):
- El nombre de cada prenda va debajo de la foto, siempre visible: iba en un
  overlay al pasar el mouse y en el celular no hay mouse.
- Barra fija arriba con "X de N calificados" que se mueve sin recargar, y
  "siguiente sin calificar →" que salta a la tarjeta pendiente. Pendientes
  primero dentro de cada caja, con borde marcado.
- "tiene razón / se pasó" como dos botones a todo lo ancho; "tú" y "el juez"
  apilados en celular en vez de dos columnas estrechas.

Verificado en móvil (375px) contra la ronda 2bba08e0 sin guardar ningún voto.

## [0.2.269.0] - 2026-08-22

### Changed — el juez stylist aprende la vara de Roberto (js5) + el examen del juez

`scripts/examen-juez.ts`: cruza cada look del comparador que Roberto marcó
👍/👎 con la crítica del juez, y reporta por umbral de gravedad cuántos 👎 caza
y cuántos 👍 marca. En seco usa las críticas guardadas ($0); con `--correr`
corre el juez vigente sobre los mismos looks (~$0.08 por 95). Es la medición
que el doc del loop dice que se repite cada vez que el juez cambia.

Primer examen (js3, 95 looks: 27 👎 / 68 👍): **ve pero no pesa** — con
cualquier hallazgo cazaba el 85% de los 👎, con "rompe" el 22%. "Camisa negra
para una boda es como de cholo… fatal" era `color/resta`. Y "plano" —el
defecto que a propósito no es defecto— era su hallazgo más frecuente, 18 de 21
veces en looks que a él le gustaron.

js4 → js5, dos vueltas el mismo día:

- El system lleva ahora LA VARA DE LA PERSONA con sus casos reales: qué le hace
  decir "ni al caso" (mezclilla con blazer, negro con chinos beige, camisa
  negra en boda, blazer como única capa a 8°…) y con qué defecto y nivel va
  cada uno; qué es "resta" (lino en oficina, demasiadas capas); y qué aprueba
  sin comentario (negro con burdeos, traje entero en cita, reloj de caucho en
  diario, "plano").
- Dos líneas de REGLAS_DE_LA_CASA que sus votos refutaron: burdeos no es café
  (cinturón negro con mocasín burdeos pasa, y café con jeans negros en casual
  también — lo que rompe es café en un look negro completo), y una sola pieza
  de lino en oficina ya resta. js4 falló justo ahí porque la casa le decía lo
  contrario.

| umbral | js3 | js5 |
|---|---|---|
| "rompe": caza 👎 / falsa alarma 👍 | 22% / 7% | 48% / 12% |
| "rompe o resta" | 70% / 56% | 85% / 40% |

Se paró en dos vueltas a propósito: una tercera sobre los mismos 95 sería
ajustar al examen. El número que vale es el de la próxima ronda votada.

## [0.2.268.0] - 2026-08-22

### Added — el retador "prompt anterior": lo nuevo tiene que ganarle a lo de ayer

Nueva variante del comparador, `prompt-anterior`: corre la **última versión
congelada del prompt de este clóset** (`prompts_congelados`) dentro del
pipeline completo de hoy — mismo juez, misma reparación en código para los dos
lados, así que lo único que difiere es el prompt. Es el freno que faltó la
semana del 19 de agosto, cuando nueve versiones salieron medidas cada una por
su propio termómetro y la aprobación de Roberto cayó de 91% a 52% sin que
ningún instrumento lo viera.

Cómo está hecho, y por qué así:

- `OpcionesGeneracion.congelado` (`{version, system, texto}`): el generador usa
  ese system y ese mensaje ya renderizado en vez de construir el de hoy, y
  anota en el recibo la versión que corrió de verdad. Solo lo resuelve
  `generar-lado.ts`; producción no lo toca.
- `elegirPromptAnterior` (pura, con test): el congelado más reciente cuya
  versión no sea la vigente, del mismo pool, y con todas sus prendas todavía
  en el clóset. Si falta cualquiera de las tres, el lado **falla claro** con
  el script a correr — un lado que midiera otra cosa es peor que uno vacío.
  Verificado contra la base: hoy se rehúsa (no hay anterior a v57) y, simulando
  el código en v58, los 6 briefs del vistazo resuelven v57 intactos.
- Congelar antes de subir de versión pasa de "buena práctica" a **paso
  obligatorio** del proceso (`docs/improvement-loop-del-motor.md`, paso 5).
  v57 queda congelado como primera línea base (17 briefs, 298 KB).

Al leer una ronda con este retador: **"Producción" es lo nuevo** y "Prompt
anterior" es el control. Si el control gana, lo nuevo no sale.

## [0.2.267.0] - 2026-08-22

### Added — los looks del comparador congelan el nombre de sus prendas

`LookMotor.prendas` (`{id, nombre}[]`, mismo orden que `item_ids`) se escribe al
generar cada lado (`conNombres` en `lib/comparador/generar-lado.ts`). El script
que juzga usa el nombre vivo y, si la prenda ya no existe, el congelado — nunca
"Prenda" a secas si hay forma de saber qué era.

Por qué: el 08-18 se recreó el clóset de Roberto y 393 de sus 520 votos del
comparador quedaron apuntando a ids muertos. Un look que sólo guarda ids muere
con la siguiente limpieza de cuentas; uno que guarda nombres sigue siendo
legible para un juez o una persona. `scripts/backfill-nombres-comparador.ts`
rellenó los 102 lados cuyas prendas siguen vivas; los 203 huérfanos no se
tocan (no hay de dónde sacar el nombre).

Las pantallas del comparador siguen resolviendo por id contra el clóset vivo —
pasarlas al nombre congelado es el siguiente paso si se vuelve a necesitar leer
una ronda vieja.

## [0.2.266.2] - 2026-08-22

### Fixed — el doc del loop decía 520 votos; utilizables son 95

Al ir a correr el examen del juez sobre el histórico salió que **el clóset de
Roberto se recreó el 2026-08-18** (sus 65 prendas tienen esa fecha de alta) y
que los looks del comparador guardan **sólo `item_ids`, no nombres**. Resultado:
los 393 votos de las rondas del 6 al 14 de agosto apuntan a prendas que ya no
existen — 0 de sus ids resuelven. El voto sobrevivió; el look que lo motivó, no.
Se evitó gastar $4.88 juzgando looks que habrían llegado al juez como "Prenda,
Prenda, Prenda".

Corregido en `docs/improvement-loop-del-motor.md` antes de que el documento se
volviera la próxima fuente de verdad equivocada. Añadido también el resultado
del examen sobre los 95 looks que sí se reconstruyen (sección 6-bis): el juez
**ve pero no pesa** — caza 85% de los 👎 con "cualquier hallazgo", pero sólo 22%
con su "rompe".

**Deuda que sale de aquí, antes de la próxima ronda:** que los looks del
comparador guarden el nombre de cada prenda junto al id. Es aditivo y barato, y
sin eso la próxima limpieza de cuentas vuelve a borrar la base de evaluación en
silencio. Los 138 comentarios de Roberto sí sobrevivieron (son texto).

## [0.2.266.1] - 2026-08-22

### Added — el improvement loop del motor, escrito

`docs/improvement-loop-del-motor.md`: qué evaluamos, con qué, y qué tiene que
pasar para que un cambio del motor salga. Pedido de Roberto tras la regresión
de v56: "que tengamos esto como un proceso bien documentado… que no sea 'si
probamos algo, ya no entiendo cómo nos va a funcionar'".

Lo que el documento fija y antes sólo existía en la cabeza de quien corría la
ronda:

- **El universo de evaluación, con números**: 520 looks marcados por Roberto
  (430 👍 / 90 👎) en 9 rondas, 105 pares votados, 138 comentarios, 43
  calificaciones al juez. Y lo que NO hay: 0 votos suyos en producción, 22 en
  toda la app. Con las trampas de leerlo — el universo es 83% positivo, así que
  la cifra que importa es el recall sobre los 90 👎, nunca el acierto global.
- **Las cuatro varas y quién sostiene cada una** (reglas de código / eval /
  juez / voto de Roberto), y por qué hoy sólo la última decide: el juez lleva
  0 rechazos en 64 looks y no vio la regresión. Corregido de paso el "47% de
  acierto": "exageró" no es "erróneo" — 30 de sus 43 calificaciones fueron
  acuerdo.
- **Las 8 reglas duras**, incluida la que faltó (nada sale sin ronda
  nuevo-vs-anterior con aprobación ≥) y su bloqueador: no existe un retador
  "prompt anterior" en `VARIANTES_MOTOR`.
- **La bitácora de rondas** con la aprobación de cada una, que es donde se ve
  una regresión de un vistazo.
- **El plan del loop automático** en 3 etapas, con la vara para soltar al juez.

`docs/como-decidir-un-cambio-del-motor.md` (la parte técnica del instrumento
pareado) sigue vigente y ahora apunta al canónico. CLAUDE.md manda a leerlo
antes de tocar el motor.

## [0.2.266.0] - 2026-08-19

### Changed — reversión: el generador vuelve al prompt de v53 (v57)

Roberto votó las tres rondas del día con el mismo clóset, los mismos 6 briefs
y el mismo retador. Aprobación de looks: v53 **91%** → v55 72% → v56 **52%**.
"La peor que ha salido". Nueve versiones en 48 horas, cada una medida por su
termómetro local (reparto de 3, disparos de regla, trajes en la cita) y
ninguna contra la aprobación de la versión anterior — que es la única métrica
que importa. El loop destapó la regresión en un día; lo que faltó fue el
freno.

Se retiran los dos cambios que tocaban el texto del generador:

- **v54 ("EXACTAMENTE 3 outfits")**: forzar el tercero cuando el clóset no da
  mete relleno. Vuelve "2 o 3"; el piso de 2 del pipeline sigue de red y las
  pestañas del trío muestran los que haya.
- **v56 (la línea de cita)**: los trajes enteros desaparecieron (0/3), pero lo
  que los sustituyó fue peor — mezclilla + blazer ("culerísimo"), lino
  esmeralda + blazer ("Terrible!!"), camisa negra + blazer azul ("ni al caso").
  Decirle al motor qué NO sin decirle qué SÍ va con un blazer lo obligó a
  improvisar. La nota queda en `lib/eventos.ts` para cuando vuelva, con lo que
  tiene que traer.

Se quedan: las reglas de código de v55 (reloj deportivo / corbata de punto) y
el reparador de cueros — viven fuera del prompt, sólo reparan lo detectado y
se validaron sin falsos en casual. También js3 y los grados en el brief (son
del comparador, no del motor).

Regla nueva del loop, a partir de aquí: ningún cambio del motor sale sin una
ronda "nuevo vs anterior" del comparador con aprobación igual o mayor.

Lo que los 15 👎 de hoy dejan validado para la siguiente vuelta, UNO a la vez:
abrigo de verdad a 8° (los 3 looks con el abrigo de lana: 👍👍👍; los de
chaqueta ligera: "ninguno está bien para ese frío"); lino en oficina con UNA
sola pieza ya molesta (4 veces "habíamos quedado que lino no para el
trabajo" — la regla `full-lino-en-oficina` se acotó a lino arriba Y abajo y
eso quedó refutado); manga corta bajo chamarra ("ni al caso", 2 veces);
calzado que choca con la base (tenis rojos con traje, bota café con pantalón
negro, derby chocolate en total black).

## [0.2.265.0] - 2026-08-19

### Changed — la cita tiene registro: coctel relajado, no traje entero (v56)

El motor entregó tres trajes completos para "una cita en un restaurante" y
Roberto marcó el mismo desajuste tres veces calificando la ronda: "para una
cita no suele ser así: si acaso un blazer, pero no el traje sin corbata — ese
es el look más cóctel para un evento más formal". El brief "cita" era demasiado
ambiguo para que nadie —motor, jueces o él— pudiera decidir si un traje era
correcto.

La línea quedó escrita en el catálogo de eventos (lib/eventos.ts), que es el
punto de palanca: `paraElMotor` de "cita" lo comparten el generador, las tres
rúbricas y producción. Una sola edición y la misma vara guía al que arma y al
que califica. Con la excepción de Roberto de fábrica: "depende de cómo se vista
la persona — si en el diario se viste de traje, pues está bien" (si su marca de
estilo es de sastre o su plan pide algo muy formal, el traje sí va).

A propósito NO es una regla de código: "traje en cita" no es verificable como
un choque de cueros — depende del estilo y del plan. Es guía compartida, y el
cruce de la próxima ronda mide si alcanzó.

## [0.2.264.1] - 2026-08-19

### Fixed — el brief dice los grados, no sólo "frío"

Roberto, calificando un hallazgo de clima: "cuando dices 'frío' es ambiguo —
pon grados, porque no sé si me estás diciendo este look para los 8°". Lo
notable: los jueces SIEMPRE recibieron la temperatura exacta (por eso sus
hallazgos citan "para 8°C") — el que veía la banda a secas era él. O sea que
calificaba al juez con menos contexto del que el juez tuvo para juzgar.

Ahora el brief muestra los grados y la lluvia en las tres pantallas donde él
evalúa: el cruce ("cita · noche templada · 18°C"), la votación y las marcas.

## [0.2.264.0] - 2026-08-19

### Fixed — el juez stylist ya conoce las reglas de la casa (js3)

El acierto del juez cayó de 88% a 47% en la segunda ronda calificada, y al leer
los desacuerdos uno por uno casi todos eran EL MISMO: recomendaba quitar la
camiseta de abajo del suéter — en contra de `sueter-sin-base`, una regla que
nació de Roberto votando a ciegas. No era terquedad: el juez sólo veía las
violaciones del look que miraba, así que un look que CUMPLÍA una regla le
parecía mejorable rompiéndola.

Ahora recibe la lista completa (`REGLAS_DE_LA_CASA`) con la orden de no
proponer arreglos que las rompan. La lista vive junto al código que ejecuta las
reglas — si una cambia, su línea se actualiza en el mismo commit — y cada línea
lleva su mecanismo y su excepción ("en diario el smart watch pasa"), porque la
mitad de las calificaciones de Roberto fueron precisamente excepciones.

## [0.2.263.2] - 2026-08-19

### Fixed — el juez sí dice cómo arreglarlo, y ahora se ve

Roberto, calificando hallazgos: "yo le preguntaría al juez: ¿cómo lo mejor
harías tú? No nada más criticar". Ya lo hacía — cada hallazgo trae su campo
`arreglo` ("cinturón burdeos que iguale el tono exacto de los mocasines") — pero
la pantalla del cruce sólo pintaba el problema. El juez parecía un crítico y era
un stylist con propuesta.

## [0.2.263.1] - 2026-08-19

### Fixed — después de votar una ronda, calificar al juez ya no está escondido

Roberto votó la ronda entera y no encontró dónde opinar sobre los hallazgos.
No era un problema de datos —los 6 pares votados y las 12 críticas estaban
ahí— sino de camino: el marcador ofrecía **dos botones idénticos**, "Lo que
vieron los jueces" y "Tu voto contra el juez", con exactamente el mismo estilo.
El primero se llama justo como lo que él quería hacer, es LECTURA, y no tenía
ni dónde comentar ni salida: callejón sin salida.

Ahora el cruce va primero, en negro, y dice qué falta ("te faltan 27 hallazgos
por calificar" / "ya los calificaste todos"); la pantalla de lectura queda
debajo en gris. Y desde esa pantalla de lectura hay salida al cruce: "¿Estás de
acuerdo? Califícalos uno por uno".

## [0.2.263.0] - 2026-08-19

### Added — el look de hoy te enseña sus tres opciones, no una

Al generar un look, la pantalla ahora dice "te armé 3 looks" con pestañas 1·2·3:
tres outfits completos, cada uno con su voto, su try-on y su fit check. Antes
veías uno — y los otros dos ya estaban pagados y se tiraban.

El desperdicio era literal. Desde v54 el generador produce EXACTAMENTE 3
outfits en una sola llamada, y la ruta del look de hoy revisaba el primero y
descartaba el resto. Roberto: "si estamos generando dos o tres, no perdemos
nada… sino es desperdiciar lo que ya se hizo".

Cómo quedó por dentro:

- **El look de hoy corre por fin el pipeline compartido** (`armarLooks`) — el
  mismo camino de /api/generate y el comparador, con juez y reparador en código
  incluidos. Era la única ruta que no pasaba por él.
- **La primera pantalla no espera al trío**: el primer look aprobado se
  entrega ya (mismo tiempo-a-look de siempre) y los otros dos llegan en
  background; las pestañas aparecen cuando están.
- Los alternos viven ligados a su principal por `grupo_generacion` (migración
  0143) y aparecen también en el diario.
- Los looks PLANEADOS para otro día siguen generando uno: sus alternos
  confundirían la promoción del amanecer.
- Costo: el juez corre por look, ~2× por generación. Decidido con ese dato a la
  vista — el gasto real de la app está en leer prendas, no en armar looks.

Verificado en el navegador con una generación real: trío en la base (principal
+ 2 alternos), pestañas al recargar, y cada pestaña con su look completo.

## [0.2.262.0] - 2026-08-19

### Added — dos reglas nacidas de calificar al juez, y nacen con reparación (v55)

Las primeras reglas que salen del cruce voto-contra-juez completo: el juez
stylist las encontró, Roberto las confirmó calificando los hallazgos, y entran
al motor ya con su arreglo en código — el orden que faltó en todas las
anteriores, que se escribieron sin reparación y el motor entregaba roto lo que
sabía roto.

- **El reloj deportivo no va con sastre.** Confirmado con la nota más
  contundente de la ronda: "Tiene toda la razón el reloj. Este 100% rompe con
  el look". Dispara con piezas de sastre en el look o formalidad formal/gala, y
  lleva la excepción de Roberto de fábrica: "podría hacer una excepción para
  smart watch en un día normal" — en diario, oficina y casual no dispara. Se
  repara cambiando a un reloj de vestir o quitándolo: la muñeca desnuda es más
  elegante que la muñeca equivocada.
- **La corbata de punto no va a ceremonia.** Confirmado dos veces ("Sí, no va
  la corbata de punto"): textura tejida y punta cuadrada son registro
  casual-elegante, no de boda en salón. Se repara cambiando a una corbata lisa;
  si el clóset no tiene otra, NO se quita — la ceremonia pide corbata, y
  quitarla arreglaría esta regla rompiendo el pedido.

Validadas contra los 32 looks reales de la ronda calificada: disparan
exactamente en los 4 que el juez marcó y Roberto confirmó (incluida la cita,
que entra por las piezas de sastre y no por formalidad), los 4 se reparan en
código, y los looks casuales con smart watch pasan limpios — que era la
excepción pedida.

## [0.2.261.0] - 2026-08-19

### Fixed — el motor ya no entrega looks que él mismo sabe que están rotos

El hallazgo que lo motivó, medido en la primera ronda calificada por Roberto:
la regla del cinturón (`cueros-que-no-se-hablan`) disparó en 7 looks, el juez
de producción reparó 3, y **4 se entregaron rotos** — los mismos 4 que el juez
stylist cazó después y Roberto confirmó cinco veces ("Agree, no va café con
negro"). El motor detectaba el fallo, lo anotaba, y lo entregaba igual.

Tres arreglos, del más chico al más profundo:

- **El reparador en código aprendió la regla de cueros.** El calzado es el
  ancla (los pies no se quedan descalzos); el cinturón o el reloj se cambia por
  uno del color del calzado y, si el clóset no lo tiene, se retira. Un look sin
  cinturón está bien; uno con el cinturón que choca, no. Validado contra los 4
  looks reales entregados rotos: ahora se arreglan los 4.
- **El reparador reconoce el calzado por nombre, no sólo por categoría.** Las
  prendas nacidas del catálogo no traen `categoria` en attrs, y la primera
  versión de este arreglo trató unos mocasines como "accesorio movible" y los
  quitó del look. Lo cazó la validación contra datos reales — los tests con
  fixtures no lo veían. El mismo hueco afectaba a la reparación de calzado de
  lluvia, que llevaba semanas sin poder encontrar el calzado que debía cambiar.
- **El reparador ya ve el look que él mismo va cambiando.** `enLook()` cerraba
  sobre los ids originales: en la segunda vuelta buscaba prendas que ya habían
  salido y se rendía sin terminar el arreglo que su primera vuelta dejó a
  medias. Bug pre-existente, afectaba a todas las reglas con reparación.

Además, `mismoColorAOjo` ya no declara que un neutro y un color son el mismo
color (un cinturón gris carbón y unos mocasines burdeos medían "iguales" y la
regla se los saltaba). Con seis tests de los hexes reales del catálogo.

### Changed — el prompt pide EXACTAMENTE 3 outfits (v54)

Decía "2 o 3", y Roberto: "si dejamos las cosas tan abiertas, inducimos a que
el modelo tirite". Medido, tenía razón: en la última ronda el reparto fue
3,3,3,2,3,3,2,3,3,2,2,3. El piso de 2 del pipeline se queda como red, pero
pedirlo ambiguo era invitar al modelo a entregar menos.

## [0.2.260.2] - 2026-08-18

### Fixed — el cruce enseña para qué se pidió cada look

Cada tarjeta lleva ahora su brief: la ocasión, el clima, la formalidad traducida
y el evento en las palabras de quien pidió ("una cita en un restaurante"). Sin
eso no se puede calificar un hallazgo — "rompe el clima" es justo con 8°C y
lluvia e injusto con 24°C despejado. Va por tarjeta y no en el encabezado porque
el cruce agrupa por caja y no por par: dos tarjetas vecinas pueden venir de
briefs opuestos. Roberto: "no quitaste esa información, entonces me es
complicado el evaluar sin ese contexto completo".

## [0.2.260.1] - 2026-08-18

### Fixed — las prendas del cruce se ven, y dicen cómo se llaman

En la pantalla de calificar al juez los thumbnails medían 56px: a ese tamaño no
se distingue un mocasín de un botín, que es exactamente lo que hay que ver para
calificar un hallazgo sobre el calzado. Ahora miden 96px. Y el nombre de la
prenda vivía en el `title` del navegador —tarda ~1s en salir y la mitad de las
veces no aparece—; ahora es una etiqueta propia que aparece sobre la foto al
pasar el mouse. Roberto: "están demasiado chicos… sería lo ideal que si le hago
el hover pudiera ver que diga 'zapatos cafés'".

## [0.2.260.0] - 2026-08-18

### Added — calificar al juez, no al look

Pantalla nueva `/admin/comparador/motor/<id>/cruce`: "Tu voto contra el juez".
Reparte los looks de una corrida votada en cuatro cajas —coincidieron, sólo tú
lo viste, sólo el juez lo vio, los dos limpios— y en cada uno deja marcar si el
juez **tiene razón** o **se pasó**, con una nota.

Es la única medición que el juez no puede hacer solo. El primer cruce (hecho a
mano sobre la ronda 283d8d44) dio: 5 coincidencias, **0** looks donde Roberto
marcara algo que el juez no viera, y **20** donde el juez marcó y él no. Ese 20
es ambiguo por definición —o ve lo que Roberto pasa por alto, o inventa
problemas— y sin una opinión humana encima no se desempata.

Vivía en un script suelto y llegaba como un archivo por chat. Roberto: "no nada
más el HTML, sino poder poner yo ahí comentarios para que sea más fácil que lo
proceses". Una medición que sólo existe cuando alguien la pide a mano es una
medición que no se hace.

Se abre DESPUÉS del voto y nunca antes: el cálculo se salta los pares sin votar
y la acción los rechaza. Guarda en `veredictos_juez` (migración 0142), aparte de
`voto` y de `prefs_look` — mide al juez, no al look, y no toca la regla
pre-registrada.

## [0.2.259.0] - 2026-08-18

### Changed — el traje se ve como un traje, no como dos prendas que combinan

Cuando un look lleva saco y pantalón del mismo traje, las dos piezas ahora
comparten una sola celda con un pie común ("Traje gris carbón"). El look deja de
enseñarte cinco cosas sueltas: te enseña cuatro, y una de ellas es un traje.

Sale de Roberto mirando un look y sin poder contestarse la pregunta obvia:
"ahí dice que son de traje los dos, pero… me gustaría ver si sí son del par que
corresponden". La etiqueta "traje completo" ya lo decía y era correcta, pero es
texto flotante encima de una cuadrícula: el ojo no la conecta con QUÉ dos fotos.
De tres tratamientos prototipados —recuadro alrededor del par, marca compartida
en cada pieza, y el par en una celda— se eligió el tercero: es el único que no
agrega adorno. Un traje ES una prenda.

Con eso, la etiqueta "traje completo" se retiró: repetía en texto lo que la
retícula ya enseña. Los avisos de "traje parchado" y "X sin su par" siguen donde
estaban — esos no se ven solos y son el error que engaña, dos grises plausibles.

Sale en las cuatro pantallas de una vez (detalle del look, cápsula, viaje y el
comparador) porque las cuatro comparten la misma retícula.

Dos decisiones que se ven poco y sostienen el resto:

- **El nombre del par sale de lo que las dos piezas comparten**, sin plantilla
  ni lista: "Saco de traje gris carbón" + "Pantalón de traje gris carbón" dan
  "Traje gris carbón", y el smoking y el traje sastre de mujer funcionan igual
  sin nombrarlos. Con menos de dos palabras en común se rinde y dice "Traje
  completo" — las prendas de foto llevan el nombre que la persona quiso, y
  titular una celda "Azul" es peor que no titularla.
- **Afirma, nunca niega.** Sólo 12 de 870 prendas de la base traen el lazo del
  traje (lo tienen las de catálogo; las de foto lo ponen a mano al darlas de
  alta). Sin lazo todo se dibuja igual que siempre, así que la AUSENCIA de
  agrupación significa "no sabemos" y no "no son del mismo traje". Un traje a
  medias tampoco se agrupa: sin su pantalón, el saco es una prenda suelta.

## [0.2.258.0] - 2026-08-18

### Fixed — los trajes del catálogo no eran del mismo tejido

Cuando el motor te arma un traje, ahora el saco y el pantalón se ven de la misma
tela. Antes no: seis de los nueve trajes de la biblioteca tenían las dos piezas
en tonos distintos, y dos de ellos por tanto que se leía como un traje mal
apareado — que es justo lo que la app promete evitar.

Lo cazó Roberto a ojo mirando un look ("algo me dice que no van así"), y la
medición le dio la razón, aunque no por donde él creía: **el emparejamiento
estaba bien; las fotos eran las que no empataban.** Medido como la luminancia
media del tejido descartando el fondo, contra los trajes sanos que miden Δ2:

| Traje | Antes | Ahora |
|---|---|---|
| gris carbón | Δ26 | Δ4 |
| azul marino | Δ26 | Δ8 |
| smoking negro | Δ24 | Δ16 (la solapa de satín sube el promedio; validado a la vista) |
| arena | Δ18 | Δ12 |
| sastre negro de mujer | Δ15 | Δ2 |
| azul claro | Δ13 | Δ10 |

La causa no era el prompt: cada pieza se generaba en una llamada independiente a
partir de una descripción de texto, y "charcoal grey wool" no es una instrucción
reproducible — dos llamadas dan dos grises. Que era deriva y no física de la
prenda lo prueba que el traje negro y el gris claro salieron con Δ2 del mismo
pipeline.

### Changed — el catálogo genera los conjuntos como par, no como dos prendas

`scripts/gen-archetypes.mjs --conjuntos`. El saco se genera con texto y el
pantalón **pasándole la imagen del saco como referencia**, para que el modelo
copie un tejido que ya existe en vez de interpretar un adjetivo. Como la
generación no es determinista, intenta hasta tres veces y conserva el intento
cuyo tejido quede más cerca del saco: la elección es por medición, no por gusto.
Los dos archivos se escriben juntos al final, porque guardar el saco antes de
tener su pantalón dejaba el catálogo con la pieza nueva y la vieja — el mismo
descuadre que este código existe para evitar.

Sin esto, el próximo traje que se agregue nace descuadrado otra vez.

## [0.2.257.3] - 2026-08-18

### Added — medir si el juez repara lo que las reglas encuentran, en producción

`scripts/reglas-en-produccion.ts`. La regla de coherencia cromática (v53) se
shipeó **sin poder validarla**: el comparador arma looks con generación no
determinista, así que la diferencia entre "con regla" y "sin regla" queda
ahogada por el ruido de dos corridas distintas.

Roberto lo advirtió antes de que yo lo viera: *"al usar o meter arneses,
terminaban fallando otras cosas al no dejar que replique de una manera más
realista la generación"*. Fijar los looks para aislar la reparación habría sido
exactamente eso, y era mi propuesta. Se retiró.

**La salida es medir donde la realidad ya pasa**, y no hacía falta instrumentar
nada: el evento `critic_review` ya guarda, por look, los ids de las prendas
`before` y `after` de la reparación del juez. Correr `revisarEjecucion` sobre los
dos contesta las tres preguntas de cualquier regla:

1. ¿dispara en looks reales, y cuánto? (antes)
2. ¿el juez la repara? (desapareció en el después)
3. **¿la reparación rompe otra cosa?** (violaciones nuevas en el después)

### Lo que midió en la primera corrida

```
regla                          disparó   sobrevivió   la metió el juez
colores-que-no-se-leen              6            2            5
mocasin-en-frio                     5            1            0
saco-de-traje-suelto                5            4            2
blazer-no-es-abrigo                 4            1            2
frio-sin-abrigo                     4            1            0
zona-sin-cubrir                     3            3            2
traje-desparejado                   2            0            0
zona-duplicada                      2            0            0
```

**El juez estaba CREANDO el problema de color en 5 looks** mientras arreglaba
otra cosa: no existían antes de su reparación y aparecieron después. Sumado, la
incoherencia cromática era más frecuente *después* de reparar (2 supervivientes
+ 5 nuevas) que antes (6). Y en 2 looks dejó el cuerpo sin cubrir, quitando
prendas.

**Ese es el mejor argumento que existe para la regla de v53, y es evidencia que
el comparador no podía dar.** Ahora que el juez recibe el hallazgo, debería
dejar de introducirlas.

`saco-de-traje-suelto` es la que peor sale de las viejas: dispara 5 veces y
sobreviven 4 (20% reparadas). O es carencia o el juez no sabe atenderla; queda
apuntado, sin investigar.

### Dos límites, dichos

- **Para las reglas nuevas, "sobrevivió" no mide el efecto de la regla**: el juez
  nunca fue informado de ellas en esos looks. Lo que sí vale de esa aplicación
  retroactiva es cuánto ocurre el problema y cuántas veces el juez lo crea.
- **El clóset del contexto es el de hoy**, no el del día que se generó el look.
  Sólo afecta a las reglas que distinguen fallo de carencia, y con clósets que
  casi sólo crecen el sesgo es hacia marcar de más.

### Y sobre v53 en concreto

Cero looks generados con `v53` todavía: la regla dispara en ~9% de los looks, así
que hacen falta ~100 looks para decir algo. El script lo dice al correrlo con el
disparador escrito, en vez de dejar el pendiente en la cabeza de alguien.

## [0.2.257.2] - 2026-08-18

### Added — medir si el juez que MIRA falla por el modelo o por la tarea

`scripts/rubrica-vision-modelo.ts`. La rúbrica de visión corre en
`VISION_MODEL` (Gemini 3.1 Flash-Lite), un modelo que ganó a ciegas la prueba de
**leer** prendas. Criticar estilo es otra tarea y más difícil, y nunca se midió
— y coincide con Roberto el 84% cuando **aprobar todo daría 87%**.

**No hizo falta un concurso nuevo.** El comparador de visión ya existe pero mide
leer, que es la tarea equivocada para esta pregunta. El instrumento ya estaba en
la base: los 62 looks que Roberto marcó 👍/👎 a mano en los evales. Se vuelven a
juzgar LOS MISMOS con otro modelo y se compara el acuerdo.

### El resultado, que va contra la sospecha que originó el script

| modelo | acuerdo | caza 👎 | rechaza buenos | acierta al rechazar |
|---|---|---|---|---|
| aprobar todo *(vara)* | 87% | 0/8 | 0/54 | — |
| **Gemini 3.1 Flash-Lite** *(hoy)* | 84% | 2/8 | 4/54 | **33%** |
| Gemini 3.5 Flash | 79% | 2/8 | 7/54 | 22% |
| Gemini 3.7 Flash | 85% | 1/8 | 2/54 | 33% |
| Sonnet 5 | 79% | 4/8 | 9/54 | 31% |

**No era el modelo.** Subir de tier (3.5 Flash) no cazó ni un rechazo más y
encima empeoró la precisión.

Y lo que de verdad cierra la pregunta está en la última columna: Flash-Lite,
3.7 y Sonnet **aciertan casi lo mismo cuando rechazan —1 de cada 3—** y lo único
que cambia entre ellos es cuántas veces se atreven. Eso es la firma de modelos
que saben lo mismo de la tarea con el umbral en distinto lugar: cambiar de
modelo te mueve por la misma curva, no te da un juez mejor.

3.7 parece el mejor en acuerdo global sólo porque es el **más complaciente** —se
acerca a aprobar todo, que es justo lo que la vara desenmascara. Roberto lo pidió
probar porque había perdido armando outfits (9-4 en pares ciegos) y valía ver si
juzgando se comportaba distinto; se comporta distinto, pero no mejor.

**Se queda Flash-Lite**, que era la decisión de Roberto antes de medir. La
palanca para que los jueces cacen más no es el modelo: es darles más de lo que ve
el humano — hoy juzgan una cuadrícula de prendas sueltas y él vota con el
contexto entero.

**Peso de la evidencia, dicho:** son OCHO rechazos humanos. Alcanza para
descartar el tier (ahí la mejora fue cero, no pequeña) y no para coronar a nadie.

### Changed — el juez visual acepta con qué modelo mirar

`evaluarLookConVision` toma un `modelo` opcional que por defecto es
`VISION_MODEL`. Existe sólo para retarlo: cambiarlo NO cambia producción, igual
que en el motor.

Los ids de los retadores viven en `RETADORES_VISION` dentro del catálogo, no en
el script. El candado de `lib/models.test.ts` me cazó al escribirlos a mano —
funcionando exactamente como debe.

## [0.2.257.1] - 2026-08-18

### Fixed — los thumbnails del look ya abren la ficha de la prenda

Roberto: *"no puedo ver el detalle de la prenda al picarle a alguno de los
thumbnails"*.

**No estaba roto: nunca se construyó.** La retícula pintaba `<div>` puros —sin
`Link`, sin `onClick`— y el tipo `TryonPrenda` ni siquiera cargaba el id de la
prenda. El dato sí existía aguas arriba (`app/hoy/page.tsx` ya lo tenía) y se
perdía en el camino.

**Son DOS superficies, y las dos enlazan ahora**: la retícula de "las prendas" y
la columna de miniaturas de "así te queda". Arreglar una sola habría sido peor
que ninguna — la persona no sabría cuál responde.

**Lleva al clóset y no abre una hoja nueva.** La ficha de una prenda ya existe,
con sus chips de edición, su conjunto y su borrado, dentro de `closet-grid`.
Duplicarla en el detalle del look habría sido la tercera copia de un vocabulario
que este repo ya tuvo que unificar una vez. El clóset la abre al recibir
`?prenda=<id>`, y el id se limpia de la URL al abrir para que el "atrás" del
teléfono regrese al look en vez de reabrir la misma ficha.

**Sin id no enlaza**, que es el caso del comparador y los evales: arman looks
sobre clósets ajenos o sintéticos y ahí no hay ficha que abrir. Ahí el tile
sigue siendo un `<div>`, exactamente como era.

Verificado a mano en el navegador, el viaje entero: tocar el blazer en el
detalle del look abre su ficha en el clóset, con nombre, chips y acciones, y la
URL queda limpia.

## [0.2.257.0] - 2026-08-18

### Fixed — el motor entregaba looks que no visten a nadie

El motor validaba que un look trajera **≥2 prendas reales y nada más**. Así que
*"Suéter gris + Camisa blanca"* —sin pantalón— pasaba entero y llegaba a una
persona que había preguntado qué ponerse. Y *"Chaqueta de piel + Botas negras"*
también: una chamarra y unas botas, sin torso ni piernas.

Medido sobre los 153 looks reales de la base: **14 (9.2%)** no cubrían el
cuerpo.

Había regla para que SOBRE una prenda en una zona (`zona-duplicada`) y ninguna
para que FALTE. Ahora existe `zona-sin-cubrir`, su espejo.

**Falso positivo: cero** sobre los 153 looks, incluidos los 31 con voto humano.

### Cómo se calibró, que es donde estuvo el trabajo

**El calzado NO entra, y eso se midió.** La primera versión pedía también
zapatos, y fue la única zona que produjo un falso positivo:

| Zona | Marca | De ésos, con 👍 o "me lo puse" |
|---|---|---|
| torso | 7 | **0** |
| pierna | 13 | **0** |
| ~~pie~~ | 7 | **1** ← |

Ese uno es *"Lino y campo"* (camisa de lino + camisa de mezclilla + chinos
oliva), que no lleva calzado en la fila y tiene un evento **`worn`**: una
persona real **se lo puso**. Obviamente con zapatos; la app no los nombró y a
ella no le estorbó.

La lectura de producto es que **el calzado es la zona que la gente rellena
sola** y el pantalón no. Marcarlo mandaría al juez a reparar looks que alguien
ya se puso — el peor falso positivo que puede tener este archivo. Como
consecuencia asumida, 6 looks sin calzado se quedan sin marcar.

**Otras dos decisiones, con su porqué:**

- **Fallo contra carencia**, la distinción que este archivo ya usa: sólo marca
  si el clóset TIENE con qué cubrir la zona. Quien no tiene un solo pantalón
  dado de alta no está ante un error reparable.
- **El traje de baño cuenta como abajo.** Un look de alberca es sandalias +
  traje de baño + camisa, y ahí la prenda de abajo ES el traje de baño aunque su
  zona sea `no-calle`. Sin la excepción, los dos looks de viaje de la base
  salían marcados estando bien.
- **Si una prenda no se reconoce, no se juzga**: podría estar cubriendo la zona.

### Fixed — "Pantalón técnico" se leía como abrigo

Caía en la regla de prendas técnicas (`parka|softshell|rompevientos|técnic`) y
se clasificaba como **capa**, así que su look aparecía sin nada que cubriera las
piernas. "Técnico" es un adjetivo: parka y softshell nombran la prenda, técnico
sólo describe la tela. Ahora el sustantivo manda, con el mismo tipo de guard que
ya protegía a "traje" de "saco de traje".

## [0.2.256.0] - 2026-08-18

### Fixed — el motor era ciego a una de cada cinco prendas de mujer

Salió tirando del hilo de un hallazgo del juez stylist. Medido sobre las **842
prendas reales** de la base:

| Clóset | Prendas que el vocabulario reconoce |
|---|---|
| hombre | **306/306 = 100%** |
| mujer | **437/536 = 81.5%** |

`lib/engine/vocabulario.ts` nació masculino —camisa, polo, chino, mocasín— y
nunca se le agregó el guardarropa femenino. Faltaban categorías **enteras**:
blusa, top, crop top, body, corsé, tacón, flats, bailarinas, Mary Janes, mules,
arracadas, brazalete, gargantilla, clutch.

**Por qué no es cosmético.** `zona-duplicada` y otras reglas preguntan por
ZONA (`tipoDePrenda(...)?.zona`). Cuando devuelve `null`, la prenda **no existe**
para esas reglas. Demostrado con el mismo error de estilismo en dos clósets:

```
dos calzados · hombre  →  ✅ la caza      dos de torso · hombre  →  ✅ la caza
dos calzados · mujer   →  ❌ NO la caza   dos de torso · mujer   →  ❌ NO la caza
```

Dos pares de tacones en un look pasaban sin marcarse. Dos blusas también.

**Después del arreglo: mujer 535/536 = 99.8%.** Lo único que queda sin
reconocer es "Funda amarilla de teléfono", que no es ropa — es una funda de
celular dada de alta como prenda.

### Added — el candado, con nombres reales de la base

`lib/engine/vocabulario-genero.test.ts` prueba 24 nombres tal cual los escribió
la visión al leer las fotos, verifica que cada uno caiga en su zona correcta, y
—lo que de verdad importa— que **el mismo error dispare la misma regla en los
dos guardarropas**.

También blinda las trampas de orden que el archivo ya resolvía: que "Zapatilla
deportiva" no la reclame el tacón, que "Camisa oxford" no la reclame el zapato
oxford, que "Vestido camisero" no la reclame la camisa, y que "Topsider" no se
lea como un top.

Y una decisión de clasificación: el **top deportivo** entra como `no-calle`,
igual que el short de baño. Contarlo como torso haría creer que hay con qué
armar un look de calle.

### Nota sobre el sesgo

Es la **quinta vez** que este proyecto tropieza con un default masculino en las
reglas de vestir. Las cuatro anteriores se cazaron leyendo código; ésta se cazó
**midiendo contra clósets reales**, que es la única forma que ha funcionado —
y por eso el candado prueba nombres de la base y no ejemplos inventados.

## [0.2.255.0] - 2026-08-18

### Fixed — el mismo color te favorecía y te apagaba al mismo tiempo

Lo encontró el loop de jueces haciendo exactamente lo que se le pidió. El juez
stylist marcó *"el tono oliva está listado explícitamente como uno que apaga la
cara según su colorimetría"*, y al ir a verificarlo apareció que la paleta se
contradecía sola:

```
PRESTADOS: Oliva #6B7A4C, Vino, Chocolate
EVITA:     Camel, Mostaza, Oliva apagado #6B7A4C, Beige amarillento
```

**El mismo hex en los dos lados.** El motor leía "te funciona" y el juez
castigaba "te apaga la cara"; ninguno de los dos se equivocaba — el dato se
contradecía. `seasonPalette` devolvía la evita de la estación base **sin restar
lo que el guiño ya había regalado**.

Pasa en tres combinaciones y le tocaba a **6 de 24 perfiles reales**: el oliva
en invierno+otoño (4 personas) y el **negro** en primavera+invierno y
verano+invierno (2). El negro pesa más: es el color más usado de cualquier
clóset y el eje de la identidad de la app.

### Cómo se resolvió, y por qué así

**Sale de las dos listas y queda sin marcar.** Ni "gana el guiño" ni "gana la
base".

El porqué lo dio Roberto al recordar que la colorimetría de este producto tiene
**tres** grupos, no dos: los que favorecen, los que juegan en contra, y **los
que ni una cosa ni la otra, que no están vetados**. Evidencia contradictoria es
la definición exacta del tercero. Elegir un ganador exigiría saber teoría que
este archivo no documenta y adivinar la intención de quien capturó el dato;
dejarlo sin marcar no le afirma al motor nada que no se pueda sostener.

**Por qué NO se arregló con `transfiere: false`**, que es el mecanismo que ya
existe y que alguien ya usó bien para Camel y Mostaza: ese flag es **global** y
el conflicto no lo es. El negro está en los colores de invierno y en la evita de
primavera y verano, pero **no en la de otoño** — marcarlo sin cruce se lo
quitaría a los cuatro perfiles de otoño+invierno que lo reciben con razón. El
conflicto depende del par {base, guiño}, así que la resolución depende de él
también. `transfiere: false` sigue siendo lo correcto para un color que de
verdad no cruza hacia nadie.

### Added — el candado, sobre TODAS las combinaciones

`lib/colorimetria-coherencia.test.ts` recorre las 16 combinaciones de base y
guiño, no sólo las que hoy tienen usuarias: la que no existe hoy es la que se
descubre en producción. Y separa los dos tipos de fallo — una estación que se
contradice **a sí misma** no es una frontera, es un error de captura, y ahí el
arreglo va en el dato.

Nadie lo había cazado porque no había nada que lo cazara: las dos listas se
escriben en bloques distintos del archivo, a cientos de líneas de distancia, y
agregar un color a una estación sin revisar la evita de sus vecinas no rompe
nada. Verificado por mutación: al quitar la resolución, 7 tests truenan
nombrando los colores.

### Changed — la cita entra al vistazo (pool v8)

El vistazo corría seis briefs y uno —"diario · templado"— no ejercitaba nada:
sin plan, sin formalidad, sin regla de clima que morder. Los otros cinco sí
ganan su lugar (oficina, boda, frío, calor, lluvia). Ese slot lo toma ahora
**una cita**, la más valiosa de las ocasiones que nunca se medían: arreglarse ES
el punto y no hay código de vestimenta duro que proteja al motor.

**Por qué se puede tocar el vistazo y no el veredicto:** la comparabilidad
histórica que `POOL_VERSION` protege es la de la tabla "qué modelo usamos", y
esa la alimenta el veredicto. El vistazo nunca declara ganador — existe para
encontrar defectos, y uno de hace dos semanas no se compara con uno de hoy.
Dejarle un slot muerto por conservadurismo era proteger algo que no existe.

## [0.2.254.0] - 2026-08-18

### Fixed — el juez stylist encontraba algo en el 100% de los looks

La primera corrida real (vistazo de 6 pares, $1.25) midió dos fallos del juez
que nació ayer. Ninguno era supuesto:

**1. Marcaba todo.** 14 de 14 looks en un lado y 15 de 15 en el otro. El prompt
ya le decía que devolviera lista vacía si el look estaba bien resuelto, y no lo
hizo ni una vez. Un revisor que siempre encuentra algo no prioriza nada.

El arreglo no fue repetirle la instrucción más fuerte, sino **darle la tasa
base**: sobre los 62 looks que Roberto calificó a mano en los evales, aprobó 54
— el 87%. Un juez que marca el 100% no está viendo lo que ve la persona para la
que trabaja. Ahora la vara dice eso con el número, reserva "rompe" para lo que
haría detener a alguien en la puerta, y declara que devolver la lista vacía es
la respuesta correcta y frecuente.

**2. Repetía un mito que esta casa ya desmintió.** Marcó en rojo *"blazer marino
con pantalón negro es un error de paleta"*. Esa regla se metió al prompt del
motor en `v5` y se **revirtió en `v6`** tras investigarla. Un juez que trae
sabiduría convencional sin medir vale menos que no tener juez: manda a arreglar
lo que está bien. Ahora lleva la lista de lo que aquí ya se midió y resultó
falso — marino con negro, café con gris, un neutro cerca de la cara, y el
vestir tonal.

**El resultado, sobre los MISMOS looks** (se volvió a juzgar la misma corrida,
así que la comparación es limpia):

| | js1 | js2 |
|---|---|---|
| Producción, looks con hallazgos | 14/14 (100%) | **9/14** |
| Producción, fallos que rompen | 4 | **0** |
| Ablación, looks con hallazgos | 15/15 (100%) | **11/15** |
| Ablación, fallos que rompen | 4 | **3** |

Y el mito quedó corregido con precisión: la única mención que sobrevive es
naranja, no roja, y critica la combinación de tres piezas (blazer marino +
pantalón negro + zapato café) en un evento formal de noche — que es un error
real y ya tiene regla propia.

### Fixed — el laboratorio medía la mitad del producto (pool v7)

La pantalla de "¿qué plan tienes?" ofrece **seis planes sociales de un toque** y
el pool del comparador sólo medía **tres**. Una cita, una fiesta y una comida de
trabajo **nunca se habían medido**, aunque el motor lleva días sabiéndolas
resolver. Y al revés: el pool sí medía `funeral`, que ni siquiera está en esa
pantalla — sólo se alcanza escribiéndolo en el texto libre.

Los tres que faltaban son además la franja con más margen de error: no hay
código de vestimenta duro que proteja al motor, así que un fallo ahí no rompe
una regla, entrega algo aburrido — la nota que ya sale más baja (`wow`). El
vistazo que se corrió salió sesgado a lo formal (boda, funeral), y de ahí que
los hallazgos más graves fueran corbatas y zapatos de vestir.

Van al **final** del pool a propósito: el vistazo toma los primeros 6 y ésos
están curados como prueba de humo de los caminos diarios. Los nuevos se miden
en el veredicto, que es donde se decide.

`POOL_VERSION` sube a `v7`, con el costo dicho: las corridas nuevas dejan de
compararse con las viejas. Es el precio correcto — seguir midiendo con un pool
que ignora la mitad de la pantalla es peor que perder comparabilidad con
corridas de un motor que ya cambió.

### Added — el candado para que el pool no vuelva a quedarse atrás

`lib/comparador/pool-cobertura.test.ts` compara los planes que la app ofrece
(`PLANES_VISIBLES`) contra los que el pool mide. Nadie cazó este hueco porque
no había nada que lo cazara: agregar un plan a la app y no agregarlo al pool no
rompe ningún test, no truena el build y no se ve en ninguna pantalla — sólo hace
que las corridas midan un motor que no es el que corre.

Verificado por mutación: al apuntar un brief a un tipo inexistente, el test se
pone rojo nombrando el plan que falta y diciendo que hay que subir
`POOL_VERSION`.

## [0.2.253.0] - 2026-08-18

### Added — los jueces hacen la revisión que se hacía a mano

Roberto: *"los jueces van a hacer el trabajo que yo hacía manual, y ya después
de la ronda ven qué motor fue mejor y hacen ajustes que puedan ayudar a
resolver los issues que los jueces detectaron… es importante que alguno de los
jueces se ponga el gorro de stylist también"*.

**Un tercer juez, el stylist** (`lib/engine/juez-stylist.ts`). No califica:
por cada look dice qué pieza falla, por qué, y **qué cambiarías**. Esa última
parte es la que ninguna rúbrica daba — las dos que ya existían están escritas
con gorro de stylist, pero su salida son seis números y una línea que justifica
el aprobado. Lo que se hace a mano es otra cosa: *"la camisa negra es la pieza
que rompe todo; cámbiala por blanca"*.

Tres decisiones que sostienen el diseño:

- **No lleva puntaje, a propósito.** En cuanto tenga una nota que subir,
  alguien optimiza contra ella y el motor aprende a complacer al juez en vez de
  a la persona. La casa ya lo tiene escrito: *"un juez Claude prefiere looks
  escritos por Claude"*. Entrega hallazgos; el puntaje lo dan las otras dos.
- **La voz sale del espejo, no se inventó.** `lib/espejo.ts` ya contesta "¿me
  veo bien?" con un ajuste concreto, y ya pasó por la corrección de la v3
  (*"siento está muy barbero el feedback"*) contra el elogio hueco.
- **Usa el vocabulario de `DEFECTOS_MOTOR`** — las mismas etiquetas que se usan
  al votar a mano. Así los hallazgos del juez y las marcas humanas se cuentan en
  el mismo idioma, que es la única forma de saber si el juez ve lo que vería una
  persona.

### Added — el resumen de ronda: de 240 notas a "estos son los temas"

`lib/engine/resumen-ronda.ts` agrupa los hallazgos de una corrida en temas
recurrentes. Es la parte que de verdad ahorra el trabajo manual: una corrida de
40 pares son ~240 looks juzgados, y hasta hoy las notas se veían de una en una.
Una pila que nadie lee es lo mismo que no tenerla — es exactamente lo que pasó
con `ai_calls`, que existía, nadie leía, y por eso el precalentado roto vivió
dos semanas.

**El orden es la parte útil**, y no es alfabético ni por frecuencia a secas:
primero lo que **ROMPE** looks (aunque salga poco: un fallo que tira el look es
más caro que uno que lo desluce), y dentro de eso, por en cuántos looks
apareció. Un tema en 14 de 40 looks es una regla que falta; en 1 es una
anécdota. Va partido **por variante**, porque la pregunta no es sólo cuál ganó
sino EN QUÉ difieren — que es lo que se convierte en el ajuste.

### Added — pantalla para auditar a los jueces

`/admin/comparador/motor/[id]/jueces`. El orden de la página es la tesis:
primero **los temas** (lo que se repite), después **el detalle look por look**
(la auditoría). Al revés obligaría a leer 240 notas para descubrir lo que el
conteo dice de una.

Las tres capas se enseñan juntas **y sin promediar**: si la que lee aprueba y
la que mira reprueba, esa discrepancia es el dato — casi siempre significa que
el fallo está en la imagen y no en el nombre, que es justo lo que un promedio
escondería.

### Added — la rúbrica que MIRA entra al instrumento pareado

`scripts/comparador-juzgar.ts` llamaba sólo a la rúbrica de texto, que ve
nombres de prenda y no tonos. Para una iteración de regla de COLOR eso es
preguntarle por matices a alguien que lee etiquetas. Ahora corre las tres capas
y saca **dos marcadores separados** (el que lee y el que mira), sin promediar.

Las fotos se descargan **una vez por look** y las comparten el juez visual y el
stylist: bajarlas dos veces sería pagar el ancho de banda doble para mandar
exactamente las mismas imágenes.

Migraciones `0140` y `0141`: columnas aditivas `notas_vision` y `criticas`.
Aditivas a propósito — cambiar la forma de lo ya guardado rompería la
comparabilidad del histórico, que es lo único que un instrumento de medición no
puede permitirse perder.

### Lo que todavía no está probado

El juez stylist **no ha visto una sola foto**. Los tests cubren la agregación y
el candado del vocabulario (un defecto fuera de la lista se descarta, o el
conteo de temas se rompería en silencio), pero si sus hallazgos son buenos —o si
es barbero pese al prompt— lo dice la primera corrida y no antes.

Y una hipótesis anotada, no resuelta: corre en `VISION_MODEL`
(**Gemini 3.1 Flash-Lite**), un modelo elegido a ciegas para LEER prendas, que
es tarea más fácil que criticar estilo. La rúbrica de visión corre en el mismo
modelo y coincide con el humano el 84%, por debajo del 87% de aprobar-todo.
Puede que no sea que "la visión no aporta" sino que es un modelo lite en una
tarea que le queda grande. Se mide, no se cambia de oído.

## [0.2.252.0] - 2026-08-17

### Added — la primera regla de armonía de color del motor

Roberto, sobre un look real ("Carbón bajo cero": traje gris carbón + camisa
negra + suéter marino + botines café): *"al usar tantos colores es cuando ya se
rompe y se ve no combinando"*.

Tenía razón, y la causa estaba en el prompt. El motor tenía **22 reglas de
ejecución y ninguna de armonía de color** — las dos que tocaban color eran
puntuales (que los cueros dialoguen entre sí; la corbata de un funeral). Todo
lo demás quedaba a criterio del modelo, y el prompt sólo sabía contar
SATURACIÓN (*"máximo 1-2 colores protagonistas; el resto neutros"*), nunca
contraste. Encima declara que gris, negro y marino *"son el FONDO del
guardarropa, funcionan siempre"*.

Léelo junto: **un look de cinco neutros oscuros sacaba nota perfecta.** Cero
colores compitiendo. El modelo no desobedeció — obedeció una regla incompleta.

La regla popular de "máximo 3 colores" tiene el MISMO agujero y casi con las
mismas palabras: exime a los neutros. Esa exención está escrita para outfits
donde los neutros son el telón de fondo de uno o dos colores de verdad, no como
licencia para construir el look entero de neutros.

**La regla mide tres señales y exige DOS de tres:**

1. **≥4 familias de color, contando neutros** — el arreglo a la exención.
2. **Una sola banda de valor** (todo profundo, todo medio o todo claro).
3. **Una pieza cálida solitaria** entre piezas frías.

Exigir dos es lo que evita que sea otro mito como el de "marino con negro
nunca" (que este repo metió en v5 y revirtió en v6 tras investigarlo). Cada
señal por separado rechaza looks buenos: la banda única la incumple el vestir
tonal, y la cálida solitaria, el clásico traje marino con zapato café. Las tres
juntas no tienen uso legítimo.

Reusa `banda()` y `oklch()`, que ya existían y estaban probadas: no se
inventaron matemáticas de color.

### Medida ANTES de cablearla, contra 148 looks reales

- Marca **10 looks (6.8%)**.
- De los **25 con 👍 o "me lo puse"**: marca **0**.
- "Carbón bajo cero" es el único look de toda la historia con las tres señales.

Honestidad sobre ese cero: sólo 30 de los 148 looks tienen algún voto, así que
"0 falsos positivos sobre 25 aprobados" significa *sin evidencia de falsos
positivos*, no *probado seguro*.

### Fixed — dos cosas que salieron al medir

- **El sesgo de género, cuarta vez.** La regla se diseñó sobre un look de
  hombre y sus dos únicos falsos positivos aparecieron en clósets de mujer, los
  dos por un **tacón nude** (marino + blusa esmeralda + tacón nude + arracadas
  doradas: un look de noche perfectamente bueno). Un tacón nude no es una
  decisión de color — es una pieza hecha para DESAPARECER contra la piel, igual
  que los metales, que la regla popular ya exime. Nudes y metales quedan
  exentos, con test que verifica que un **camel del mismo hex sí cuenta**.
- **`mismoColorAOjo` no sirve para contar familias**, aunque lo parezca: trata
  a los acromáticos con benevolencia (`distanciaMatiz` devuelve 0 en cuanto uno
  tiene croma bajo, porque el ángulo de un gris es ruido) y hacía que "gris
  carbón + burdeos" contara como UNA familia.

### Added — la variante de ablación

`sin-coherencia-cromatica` entra a la banca del comparador. **Producción ya
lleva la regla, así que el retador es apagarla**: si apagarla gana, la regla
estorba y se revierte. Hay un test que verifica que el flag de verdad apaga la
regla y no sólo existe — una variante que declare un flag sin cablearlo mediría
dos veces lo mismo y empataría por accidente.

Aviso sobre el poder del instrumento: la regla dispara entre 0% y 18% por
usuario, así que en una corrida de 40 pares sólo 4-7 saldrán distintos. El
formato "veredicto" está hecho para cambios que tocan todos los looks; aquí la
señal vive sólo en los pares donde difieren, y así está escrita la regla
pre-registrada.

## [0.2.251.1] - 2026-08-17

### Fixed — el panel gritaba por historia, no por un bug

El dashboard llevaba días con "fit check → me lo puse · 13% llega" en rojo. No
había ningún bug: el fit check escribe `worn` perfecto (2 de 2 desde el arreglo
del 13 de agosto). Lo roto era el medidor.

**La causa:** `evaluarSenales` no sabía DESDE CUÁNDO existe el vínculo que
vigila. Comparaba conteos crudos en una ventana fija de 30 días, y esa ventana
llegaba hasta el 19 de julio. El fit check se volvió el escritor de `worn` el
2026-08-11 (ahí murió la card "¿te lo pusiste ayer?", su único escritor previo),
así que los 19 fit checks del 9 y 10 de agosto —que por diseño nunca escribieron
`worn`— entraban como fallos.

Los datos de producción, día por día: 9 ago 3/0 · 10 ago 16/0 · 13 ago 2/0 (el
bug real, arreglado ese mismo día) · 17 ago 2/2 ✅.

Se muerde la cola: el panel nació en el MISMO commit que aquel arreglo
(`3e3fada`), o sea que llevaba en rojo desde que nació, y habría seguido hasta
el 10 de septiembre.

**Por qué importa arreglarlo aunque no hubiera bug:** el panel existe para que
un fallo silencioso no viva semanas. Un rojo permanente entrena a ignorarlo, y
entonces el día que grite de verdad ya nadie lo mira. El docblock del propio
panel advertía del riesgo inverso ("un bloque permanente en verde entrena a
saltárselo") sin ver que el rojo es la misma trampa, peor.

**El arreglo:** cada par declara `desde`, la fecha en que su vínculo empezó a
existir; los disparos anteriores no cuentan. Y el veredicto ahora dice sobre qué
tramo se calculó ("desde el 11 ago"), porque un número que no dice qué periodo
midió es el que hace pensar que mide otra cosa.

La señal queda en 50% (2 de 4 desde el 11 ago), no en 100%: los dos fallos del
13 de agosto fueron fallos reales del vínculo y merecen contarse. Salen solos de
la ventana alrededor del 12 de septiembre.

### Fixed — la segunda señal comparaba peras con manzanas

"terminar onboarding → primer look · 46%" era la misma enfermedad con otra cara:
contaba **perfiles de toda la historia** (24) contra **eventos de 30 días** (11).
Medido con los dos lados en la misma ventana da **79%**.

Con eso se cae el hack de `minimo: 999` que existía para taparlo — y que además
no funcionaba: sólo silenciaba el veredicto "seca", así que el bloque seguía
saliendo en rojo como "floja".

Lo que la comparación honesta deja a la vista, y antes se escondía bajo el ruido:
3 personas terminaron onboarding sin que se les midiera el primer look.

## [0.2.251.0] - 2026-08-17

### Changed — el admin deja de ser una fiesta de 17 pestañas

Roberto: "el admin es un desmadre, hay unas que no sé qué hacen o cuál es la
diferencia entre unas y otras". Tenía razón y el problema no era solo el orden:
sobraban pantallas. El menú era una fila de 17 chips iguales sin agrupar, y
había tres pantallas muertas, dos pares casi idénticos y dos nombres que no
decían su ámbito.

**El menú queda en 12 entradas, en tres grupos por PARA QUÉ entras:**

- **Pulso** — Dashboard · IA · Usuarias · Acceso. Cómo va el experimento y
  quién lo usa; lo que se mira seguido.
- **Motor** — Comparador · Evales · Destilador · Recetas. El laboratorio de
  IA: decidir un cambio, vigilar el nivel, y curar lo que alimenta al motor.
- **Contenido** — Catálogo · Onboarding · Looks · Limpieza. Las prendas y
  looks que la app enseña.

### Removed — tres pantallas que ya habían contestado su pregunta

Barrido, A/B e Inspo nacieron la misma semana (4-5 de agosto) para responder
una pregunta puntual cada una, y las tres ya la contestaron — está escrito en
sus propios docblocks: el revisor automático marcaba el 94% y no discriminaba;
el recetario v28 quedó comparado; el selector no filtra por ocasión. Leían
JSONs congelados que nadie regeneró desde entonces (167 KB que además entraban
al bundle por import estático).

Se van con ellas los cinco scripts que solo existían para alimentarlas
(`ab-pares`, `ab-tryon`, `barrido-a-revision`, `barrido-tryon`,
`inspo-revision`). El arnés de medición en sí (`barrido-correr`,
`barrido-motor`, `barrido-comparar`) se queda: escribe a `docs_para_claude/` e
imprime su resumen, así que sigue en pie solo.

**Por qué borrar y no esconder:** una pantalla que lee datos congelados de hace
dos semanas parece información viva y no lo es. Ese es justo el tipo de mentira
silenciosa que costó dos bugs de semanas en agosto. El historial de git las
guarda, y la versión buena de A/B ya existe (el comparador, con datos en base y
proceso repetible).

### Changed — dos fusiones y un nombre honesto

- **Acceso** (`/admin/acceso`) se come Allowlist y Waitlist. Eran dos momentos
  del mismo embudo (pidieron entrar → invitadas → activas) y ya compartían la
  acción que las une: "Invitar" mete el correo a la allowlist y dispara el
  correo. Ahora es una pantalla con las dos listas.
- **Limpieza** (`/admin/limpieza`) se come Revisar y Repetidas, que quedan como
  pestañas "¿Existe?" y "¿Repetida?". Nacieron el mismo día, sobre la misma
  tabla, con la misma mecánica de una-decisión-a-la-vez y hasta el mismo
  párrafo de justificación. Solo cambiaba la pregunta.
- **Básicos se llama Onboarding** en el menú: dice lo que de verdad controla
  (qué prendas ve alguien nuevo) y deja de confundirse con Catálogo, que edita
  las mismas prendas pero para otra cosa.

### Added — el candado contra "el menú apunta a donde ya no está"

`lib/contrato-admin-nav.test.ts`, con el mismo patrón que
`contrato-wizard-rutas`: cada href del nav tiene que existir en disco con su
`page.tsx`, y cada sección en disco tiene que estar en el menú o declarar por
qué no (`ver-como` es una acción, no una pantalla). Un link muerto no truena
nada — se ve bien y da 404 al hacer clic — y esta reorganización movió seis
secciones de lugar, o sea seis oportunidades de dejar uno. Verificado por
mutación: al apuntar un link a una carpeta inexistente, el test se pone rojo.

## [0.2.250.1] - 2026-08-17

### Added — los tres trajes que faltaban

Los dos huecos que dejó abierta la pestaña "Trajes" el día que se shippeó,
cerrados el mismo día.

- **Traje negro de hombre.** Roberto lo pidió por nombre y no existía: el
  catálogo tenía marino, carbón, gris claro, arena, azul claro y esmoquin —
  y el esmoquin no lo sustituye (para un velorio, la app exige negro y
  prohíbe el esmoquin explícitamente). Con él, el onboarding de hombre queda
  con los tres que pidió: marino, gris y negro.
- **Dos trajes sastre de mujer** (negro y marino), y con esto la pestaña
  Trajes por fin le aparece a las usuarias: había once blazers de mujer y
  cero pares saco+pantalón. **Con corte de mujer, no un traje de hombre en
  otra talla** — solapa angosta, cintura entrada con pinzas, hombro estrecho,
  largo a la cadera, pantalón de tiro alto y caída fluida. El corte va
  descrito pieza por pieza en el prompt (en positivo y en negativo, porque el
  default del generador para "suit" es masculino) y los seis renders se
  revisaron uno por uno antes de sembrarlos.

## [0.2.250.0] - 2026-08-17

Tanda del recorrido de Roberto por el flujo desde cero: una feature (los
trajes se añaden como trajes) y seis fricciones que solo se ven probando.

### Added — el traje es UNA tarjeta, no dos piezas que hay que cazar

- Pestaña **Trajes** en el checklist del onboarding y en la biblioteca: un tap
  marca saco y pantalón juntos (siguen siendo dos prendas en el clóset — el
  saco se puede usar suelto). En el onboarding entran dos trajes completos
  (marino y gris carbón); antes solo estaba el saco carbón, sin su pantalón.
- El lazo `conjunto` ahora viene del catálogo y viaja hasta el motor: marcar
  tu traje ya no hacía que la regla de "traje desparejado" te lo prohibiera.
  Con backfill para las prendas que ya existían (4 en la base) — sin él, a
  esos clósets el motor les seguiría vetando su propio traje.
- La wishlist del traje guarda las dos piezas, revierte si el server falla, y
  un índice único blinda contra el doble tap que duplicaba filas.

### Changed

- **"Cómo te queda"** (pares de corte): la foto se acerca a la zona que cambia
  (pantalón / parte de arriba) y una pista dice dónde mirar — antes la
  diferencia eran unos píxeles en una foto de cuerpo entero.
- **"Tu primer look"** (onboarding): fuera la rejilla de ocasiones bloqueadas
  que referenciaba un layout que ya no existe; la pantalla dice lo que va a
  pasar en vez de fingir que se elige.
- **"¿Dónde?"** del wizard: la opción preseleccionada arranca sola (ya no hay
  que volver a picarle para que pida la ubicación) y la app dice QUÉ ciudad
  detectó — en la card ("listo — estás en Querétaro") y en el clima. Las
  coordenadas viajan redondeadas a ~1 km: para nombrar la ciudad no hace
  falta el punto exacto.
- **"¿Cuánto mides?"**: ahora es una card visible ANTES de la retícula de
  siluetas — con el CTA sticky se podía avanzar sin haberla visto nunca.
- **Home**: el checklist de "qué sigue" fluye tras las cards en vez de vivir
  encajonado contra la tab bar; el hint del fit check dice en concreto qué
  ganas (opinión + tus prendas se cargan solas).
- **Camisa de lino** del onboarding: la beige lavada se retiró del catálogo
  (borrado suave — las 5 prendas de usuarios que la referencian siguen
  intactas) y entra la blanca en su lugar.

### Fixed

- **El crop del avatar por fin se VE aplicado**: el recorte siempre funcionó,
  pero el preview pintaba el recuadro decorativo y la viñeta encima de
  cualquier foto — recortada o no — y re-cortaba el recorte para llenar la
  caja. Ahora el recorte se muestra entero, sin marco, con "recortada — así
  la uso".
- **Thumbnails del último look**: con 3 prendas la celda era el doble de ancha
  que alta y decapitaba la prenda (~40% de recorte); la tira crece con pocas
  prendas y el recorte baja a ~15%. El diseño original se validó con 5.
- Una llegada tardía de la ubicación ya no borra el pronóstico recién
  resuelto en el wizard.

## [0.2.249.10] - 2026-08-17

### Fixed — el "pantalón de vestir gris" ya no enseña el traje completo

Alberto: *"la prenda de 'pantalón de vestir gris' debería ser solo pantalón
pero la imagen muestra todo el conjunto con saco, eso saca de onda"*. Tenía
razón, y el culpable no era su prenda: era la **imagen del catálogo** que su
prenda tomó prestada.

El arquetipo "Pantalón de traje gris claro" (categoría `bottom`) se generó en
julio con el saco puesto encima. Sus cinco hermanos —carbón, marino, arena,
azul claro, smoking— están bien: es un defecto aislado, de antes de que el
prompt de arquetipos prohibiera explícitamente las prendas extra (agosto).
Regenerada con ese prompt, ahora es lo que su nombre promete.

Lo que hizo falta para encontrarlo fue el screenshot: la prenda de Alberto no
tenía render propio, así que buscar por su nombre no llevaba a ninguna imagen
defectuosa — la pista estaba en `attrs.image_path`, la imagen prestada.

## [0.2.249.9] - 2026-08-17

### Added — 25 prendas reales entran a la biblioteca

Primera cosecha del principio nuevo (spec: `docs/designs/corpus-de-prendas.md`):
las prendas renderizadas son un activo que sobrevive a las cuentas. Antes de
borrar las cuentas de prueba de Roberto se rescataron sus renders únicos —
flat-lays ya dibujados por el pipeline de la casa — y entran a la biblioteca
con el visto bueno dado.

- 22 de hombre (blazer marrón, botas de senderismo, gafas, bufanda vino,
  camisa de lino esmeralda, el jersey de México…) y 3 de mujer (vestido de
  gala negro, guantes largos, tacones).
- Curadas contra duplicados DOS veces: 8 fuera por nombre exacto contra los
  408 arquetipos, 2 más por concepto (ya había 6 pantalones marinos y una
  camiseta blanca), y las copias internas (la sandalia ×5) a una.
- Nombres genéricos sin marca (regla Carla): "Botas de senderismo negras",
  sin el Columbia.

## [0.2.249.8] - 2026-08-17

### Fixed — segunda tanda de botones que se escondían bajo el scroll

La primera tanda (v0.2.249.4) cubrió espejo, viaje y cápsula. Esta cierra lo
que la auditoría dejó radareado:

- **Wizard de avatar** (los 4 pasos): "empezar", "sí, soy yo — sigamos",
  "siguiente / generar mi avatar" y "quedó, usar este" van sticky al fondo —
  la retícula de siluetas y el retrato a ancho completo los empujaban fuera.
- **Onboarding**: "seguir" de edad (se perdía con el bloque de permiso
  parental abierto), "encontrar mis colores" de colorimetría, y el CTA del
  reveal de tu estilo en los gustos.
- **Silueta**: "Cambiar / Listo" sticky sobre la tab bar, como el resto.

Con esto, todos los flujos móviles de la app tienen su botón de avance
siempre a la vista.

## [0.2.249.7] - 2026-08-17

### Changed — el probador agrupa tus prendas por categoría

Alberto: *"en la vista de 'pruébate un look' las prendas deberían estar
agrupadas por top, bottom, shoes — ahorita están mezcladas"*. Con 40+ prendas,
armar "top + pantalón + zapatos" era pescar en una sopa.

El picker del probador ahora agrupa el clóset por categoría en el orden del
vocabulario de la casa (top, saco, pantalón, abrigo, vestido, calzado,
accesorio); lo que la visión no reconoció va al final como "lo demás" — nunca
desaparece una prenda por un dato faltante. Aplica en el probador del clóset
y en el de la wishlist.

## [0.2.249.6] - 2026-08-17

### Added — puerta de salida del tinder de estilos a las 12 cartas

Alberto: *"25 opciones para el tinder inicial de estilo lo sentí repetitivo…
permitir skippear después de 10 selecciones"*. Tenía el número casi exacto: el
mazo creció de los ~15 del spec a 27 estilos y nadie ajustó la experiencia —
mientras el TTV ya falla la promesa de los 2 minutos por 4-5×.

Tras 12 decisiones aparece un link discreto ("con estas ya te leo — seguir")
que corta al reveal del estilo con lo swipeado hasta ahí. Doce no es al azar:
el orden del mazo reparte por familias en round-robin, así que a esa altura ya
pasaron todas las familias al menos dos veces — la señal se adelgaza, no se
sesga. Quien está a gusto barajando puede seguir hasta el final, como siempre.

## [0.2.249.5] - 2026-08-17

### Fixed — la app ya no se queda muda cuando trabaja

Dos silencios reportados por Alberto, mismo diagnóstico: la app tiene un
lenguaje rico para "estoy generando" y no lo usaba en dos esperas reales.

- **Guardar el avatar ("¿Quedó?")**: al tocar "quedó, usar este" podían pasar
  15-45 segundos mudos — el guardado espera el sheet de 3 vistas en vuelo, sube
  3 imágenes y toca la base dos veces, y lo único que cambiaba era la etiqueta
  del botón. Ahora tapa la pantalla el GeneratingScreen de la casa, con su
  aviso de "quédate en la app" a los 8s.
- **La foto del look en el diario**: la imagen tardaba ~7s en bajar y el tile
  quedaba en blanco sin señal. Ahora: fondo + spinner mientras baja, y el
  blur-up de la casa al llegar — disparado por la carga real, no por reloj
  (la animación vieja corría y se gastaba antes de que hubiera imagen).

## [0.2.249.4] - 2026-08-17

### Fixed — los botones de avanzar ya no se entierran bajo el scroll

Alberto reportó la clase entera: *"en general hay que cuidar que los botones
para guardar o avanzar no se oculten debajo del scroll de la pantalla"* — y la
señaló en el espejo ("Terminar aquí" de las fichas) y en toda la maleta.

Una auditoría de los flujos móviles encontró 23 pantallas con el CTA como
último elemento del scroll. Esta tanda arregla las reportadas y sus gemelas:

- **Espejo (te veo)**: "terminar aquí" / "gracias" / "vi N prendas que no
  tienes" y los botones de "sale alguien más" viven ahora en el pie fijo de la
  pantalla, fuera del scroll. La ranura `pie` existía desde el rediseño del
  espejo — nadie la había conectado.
- **Viaje**: "revisar prendas →", "listo — a empacar" y "generar mis looks"
  van sticky sobre la tab bar (mismo patrón que el detalle del historial).
- **Cápsula** (gemela declarada del viaje): "revisar esenciales →" igual.

Quedan radareadas para una segunda tanda: los pasos del wizard de avatar y
tres pantallas de onboarding (edad, colorimetría, reveal de gustos).

## [0.2.249.3] - 2026-08-17

### Fixed — "ajustar" la foto del avatar ya no acumula zoom

Alberto: *"si doy click a ajustar y posiciono la cuadrícula, al guardar y
volver al paso anterior, el preview de la imagen que ajusté se acerca una y
otra vez aunque el ajuste haya sido hacia afuera"*.

El diagnóstico exacto: cada "ajustar" abría el recortador sobre la imagen **ya
recortada** de la vez anterior — recortar el recorte solo puede acercar, nunca
abrir, porque los pixeles de afuera ya se habían tirado. Ahora el wizard
guarda la foto original aparte y "ajustar" siempre recorta sobre ella: puedes
abrir y cerrar el encuadre las veces que quieras sin perder nada.

## [0.2.249.2] - 2026-08-17

### Fixed — el sheet de "¿a dónde vas?" ya no te deja atorado con el teclado

Alberto: *"el teclado sube la pantalla para seleccionar en el calendario pero
se pierde el primer campo que es la ciudad y no permite avanzar si no se ha
llenado ese campo"*.

Dos arreglos en el mismo sheet:

- **Tocar el calendario cierra el teclado.** Antes el campo de ciudad (con
  autofocus) dejaba el teclado abierto, el sheet quedaba a media altura y
  elegías fechas a ciegas mientras la ciudad se perdía en el scroll.
- **El botón muerto ahora explica y lleva.** Con fechas puestas pero sin
  ciudad, "añadir a mi ruta" se quedaba deshabilitado sin decir por qué.
  Ahora avisa "solo falta la ciudad" y al tocarlo te regresa al campo y lo
  enfoca.

## [0.2.249.1] - 2026-08-17

### Fixed — "así te queda" ya enseña el look completo, pies incluidos

Alberto (feedback de UX, probando el flujo completo): *"al entrar a la pantalla
de 'así te queda' se está cortando los pies de la imagen y no hay forma de
hacer zoom"*.

Tenía razón dos veces:

- **Las dos pantallas de ampliar** (la lupa del detalle y el "ampliar" del
  try-on inmersivo) usaban `object-cover` anclado a la cara — los zapatos
  morían fuera del marco. Para una app cuya promesa es "así te queda el look",
  cortar los zapatos es cortar el look. Ahora la foto va **completa**
  (`object-contain`) sobre la misma foto blurreada de fondo — el patrón que el
  try-on de desktop ya tenía validado.
- **El hint "pellizca para acercar" mentía**: el zoom de la PWA está apagado
  a propósito desde el fix del zoom accidental (#14), así que ese pellizco
  nunca funcionó. El hint ya no promete lo que la app no hace.

## [0.2.249.0] - 2026-08-17

### Fixed — la ciudad del wizard ya se autocompleta, como en el viaje

Roberto: *"en la parte de otra ciudad no tenemos el autocomplete, igual que lo
tenemos en el de viaje, lo cual hace que esté raro"*.

Eran **dos experiencias distintas para la misma pregunta, contra la misma API**:
el viaje sugería solo mientras escribías; el wizard pedía el nombre completo, un
botón "buscar", y si no acertabas devolvía *"no encontré esa ciudad — inténtalo
con el nombre completo"*.

El hook del viaje sale a `lib/place-suggestions.ts` y ahora lo usan los dos. El
viaje no cambia de comportamiento. Mismo patrón que ya costó caro con el
vocabulario de prendas duplicado: la copia peor es la que la gente ve.

**Y se cazaron dos defectos MIDIENDO en el navegador, no mirando el código:**

- **La lista nacía fuera de la vista.** Con el paso "cuándo" completo, las cinco
  sugerencias caían entre y=616 y y=841 dentro de un contenedor que termina en
  650 — aparecían y no las veía nadie. La que Roberto buscaba (Tequisquiapan)
  era la tercera. Se arregla trayéndolas a la vista al aparecer.
- **`behavior: "smooth"` hacía que el scroll NO ocurriera.** Medido: con smooth,
  `scrollTop` se quedaba en 0 indefinidamente; sin él saltaba a 205 al instante.
  El salto seco además es mejor aquí — la lista queda usable de inmediato en vez
  de pedirte esperar una animación para tocarla.

Verificado en el navegador con el clóset real: las 5 sugerencias visibles y
tocables por encima del CTA.

## [0.2.248.1] - 2026-08-17

### Fixed — "de día / de noche" ya no viene mal marcado la mitad de las veces

El default estaba fijo: `useState<"dia" | "noche">("dia")`, sin mirar el reloj.
Medido sobre los 231 looks de la base: **117 (51%) se generaron entre las 7pm y
las 5am**, con la opción equivocada pre-seleccionada en todos.

Es el peor tipo de error de default — **nadie revisa lo que ya viene
palomeado**, así que se pedía un look de noche y salía uno de día sin que nada
tronara.

- **El umbral no es nuevo**: 19h/6h es el que el espejo ya usaba desde siempre,
  escrito en línea. Ahora vive en un solo lugar (`momentoSugerido`) y las dos
  puertas contestan igual.
- **NO se reusó el 6h-18h de `lib/registro.ts`**: aquél contesta otra pregunta
  —si es horario de oficina— y unificarlos haría que las 6pm se leyeran como
  noche, que en México es de día.
- **Eligiendo otro día arranca en "día"**: a las 9pm planeando mañana, el reloj
  de hoy no dice nada útil. Y si la persona ya tocó la opción a mano, deja de
  re-sugerirse — cambiarle la elección bajo los pies sería peor que el default
  equivocado.

## [0.2.248.0] - 2026-08-17

### Added — "traje completo" también en la app, no sólo en el comparador

Roberto lo aclaró: el indicador no era para evaluar el motor, era para el
usuario. *"Es para identificar visualmente que si el AI propone un traje
completo, tipo para un abogado, sí está haciendo el match correcto y no lo está
haciendo parchado."*

Ahora, cuando el look trae un traje de verdad —dos o más piezas del MISMO
traje—, sobre las prendas aparece **traje completo**.

- **Sólo se pinta la confirmación, nunca el aviso de parchado.** En la app no
  estás evaluando el motor, estás por vestirte: un cartel que diga "esto está
  mal" sin nada que puedas hacer con él sólo quita confianza. El caso malo lo
  ataja antes la regla `saco-de-traje-suelto` (v0.2.242.0), y el comparador —que
  sí es para evaluar— sigue enseñando las tres respuestas.
- **El dato viaja por los cuatro caminos que pintan un look**: `/hoy`, el look
  del día, la generación en vivo y el historial. Hacer sólo uno habría dejado el
  mismo look con aviso en una pantalla y sin él en otra.
- **`veredictoDeTraje` se mudó a `lib/traje.ts`.** Vivía en el comparador, e
  importarlo desde un componente de usuario arrastraba al bundle las variantes,
  el catálogo de modelos y la tabla de precios. Es vocabulario del dominio (qué
  es un traje), no del banco de pruebas.

## [0.2.247.2] - 2026-08-17

### Changed — el indicador de traje ahora contesta la pregunta del look, no de la prenda

Roberto aclaró para qué era: *"esto es para identificar visualmente que si el AI
propone un traje completo, tipo para un abogado, sí está haciendo el match
correcto y no lo está haciendo parchado"*. Esa pregunta es **del look**, y la
versión anterior ponía una etiqueta en cada prenda — obligaba a leer dos y
deducir.

Ahora, una sola línea sobre las prendas: **traje completo**, **traje parchado**
(saco y pantalón de trajes distintos) o **"X sin su par"**.

**Y corrige una afirmación falsa.** La v1 etiquetaba "de otro traje" a un saco
que iba con chinos — pero los chinos pueden ser perfectamente correctos; lo que
pasa es que a ESE saco le falta el suyo. Decirlo mal no era un matiz: afirmaba
algo que no era cierto.

No necesita saber qué es saco y qué es pantalón: le basta con cuántas piezas del
look vienen de un traje y si vienen del mismo.

## [0.2.247.1] - 2026-08-17

### Added — al votar se ve qué prenda machea con cuál

Lo pidió Roberto votando el veredicto de Gemini 3.7, y era el último pendiente de
esa corrida: *"debería haber algún tipo de indicador visual para saber qué machea
el pantalón con el saco, porque si no está cabrón, no puedo saber si sí o no
va"*. Tenía razón — en ese par había un saco de un traje con el pantalón de OTRO,
y en pantalla los dos grises se veían plausibles.

Cada prenda que viene de un traje ahora dice **"mismo traje"** (su pareja está en
el look) o **"de otro traje"** (no está). La pregunta que contesta no es "¿esta
prenda viene de un traje?" sino "¿su pareja está aquí?", así que se resuelve
mirando el look entero — la decisión vive en `lazoDeTraje`, con tests.

## [0.2.247.0] - 2026-08-17

### Fixed — lino de arriba abajo no es ropa de oficina

Roberto lo marcó en dos pares del veredicto de Gemini 3.7, los dos con signos de
admiración: *"Full lino para trabajo no está bien! Full lino es más para eventos,
playa, etc."* y *"full lino en trabajo está mal!"*.

**El alcance lo fija su otra frase**: *"el look está cool, pero te fuiste FULL
lino"*. El problema no es el lino, es el lino en todo — así que la regla cuenta
prendas estructurales (torso, pierna, capa) y pide DOS. Una camisa de lino sola
es correcta en una oficina de calor, y marcarla sería prohibir el lino, que no es
lo que dijo.

- **No es formalidad, es contexto.** El look puede estar impecable de nivel y
  seguir leyéndose como vacaciones; por eso hizo falta pasarle el objetivo a las
  reglas de ejecución y no bastaba con `formality`.
- Fuera de la oficina no se toca: él mismo dijo que el lino completo es para
  eventos y playa.
- Accesorios y calzado no cuentan para el conteo.

Verificada contra los 107 looks de la corrida: dispara en 6, **todos dentro de
los dos briefs de "trabajo · calor"**. Los cuatro que Roberto no alcanzó a
comentar se revisaron uno por uno — camisa de lino con pantalón de lino en todos.

### Nota — un pendiente que no existía

Se había anotado como suelto el *"se ve parchado, distintos tipos de gris entre
el saco y el pantalón"*. No lo era: el saco es de un traje y el pantalón de
OTRO, así que `saco-de-traje-suelto` (v0.2.242.0) ya lo caza, y
`funeral-corbata-color` (v0.2.245.0) caza la otra mitad de ese mismo comentario.

## [0.2.246.0] - 2026-08-14

### Added — con lluvia, el calzado escotado pierde contra el que cubre el tobillo

Última regla salida del veredicto de Gemini 3.7, y la que más costó acertar: dos
propuestas anteriores se descartaron por medirlas antes de escribirlas.

**Es preferencia, no prohibición**, y eso lo decidió releer los comentarios
completos. En el MISMO par Roberto escribió las dos cosas: *"Gana por el
calzado"* (sobre unos botines Chelsea) y *"calzado no ideal para lluvia"* (sobre
unos tenis). Eso es un ORDEN, no un veto — ninguna prohibición encajaba con sus
dos frases a la vez.

- **El eje es el tobillo, no la suela.** Se leyeron 161 zapatos para conseguir el
  dato de la suela y no servía: sus tenis de piel (que marcó mal) y sus tenis
  blancos (que aprobó *"por la suela gruesa"*) salieron los dos `gruesa`, con
  ~12% de ruido. El tobillo sí es observable y sí es el mecanismo que él
  describió: el agua entra por arriba.
- **El guardia de formalidad no es un parche, es la regla**: no se baja el nivel
  del look para resolver el clima. Sin él —simulado contra su clóset ANTES de
  escribir nada— la regla hacía reprobar todos los zapatos de vestir bajo
  lluvia, y en un evento formal habría bloqueado el único calzado correcto.
- **La alternativa también tiene que aguantar el agua**: cambiar unos tenis por
  unos botines de gamuza sería reparar hacia atrás.
- Generaliza con un principio la lista fija de tres formas (`mocasín, náutico,
  sandalia`) que estaba escrita a mano.

**Lo que se acepta a sabiendas**: marca también unos tenis que Roberto aprobó. No
existe dato que separe esos dos pares, y el costo es cero — la reparación pone
justo las botas que él llamó ganadoras.

Verificada contra los 107 looks de la corrida: dispara en 4 (3.7%), todos dentro
de los pares de lluvia.

## [0.2.245.0] - 2026-08-14

### Fixed — nada de etiqueta en un funeral, y la corbata negra

El motor sacó un **esmoquin** para un funeral en el veredicto de Gemini 3.7.
Roberto lo calificó con una palabra: *"terrible"*. Más una corbata de color en el
mismo look — *"tendría que ser negra"* — y una gris en el siguiente.

**La ironía es la parte que importa**: el catálogo YA gritaba *"EL COLOR ES
NEGRO — el AZUL MARINO NO"*, y la prenda más negra y más formal de ese clóset
era justamente el esmoquin. **La regla del color empujó hacia el error.** Que
algo sea negro no lo vuelve luto: la etiqueta es ropa de celebración.

- Va como **regla comprobable en código**, no como otra línea de prompt: las dos
  condiciones son verificables (¿hay una prenda de etiqueta?, ¿el hex de la
  corbata es negro?) y una línea de prompt se puede ignorar — ésta la repara el
  juez.
- **La corbata se juzga en OKLCH** (oscura Y sin color). En RGB un vino y un
  carbón oscuros se parecen, y aquí esa es exactamente la diferencia que
  importa. Sin hex declarado no se marca nada.
- El tipo de evento ahora llega a las reglas de ejecución: la formalidad sola no
  distinguía un funeral de una boda, y el esmoquin es correcto en una y una
  falta de respeto en la otra. En una boda de gala nada de esto aplica.

Verificado contra el par real de la corrida: marca los 3 looks que Roberto
señaló y deja limpio el cuarto — que es justo el que votó ganador.

## [0.2.244.0] - 2026-08-14

### Fixed — el generador de imágenes nunca supo si una prenda era lisa o estampada

Cuatro comentarios del veredicto de Gemini 3.7 no eran sobre el look sino sobre
**la imagen mintiendo**: *"los pantalones se renderían como con cuadros y no son
así"*, *"se renderió también como el pocket square"*, *"está engañoso"*.

Al abrir las imágenes se vio que el try-on no inventaba nada: **copiaba
fielmente un render del clóset que ya estaba mal**. El pantalón gris —`patron:
liso` en la base— estaba dibujado con príncipe de Gales, y el saco de traje con
un pañuelo de bolsillo que nadie pidió.

La causa: el tipo que arma la descripción para el generador de imágenes llevaba
nombre, color, categoría, formalidad, temporada, largo, corte y manga — **pero
no el patrón ni el material**. Al pedir "pantalón de vestir gris, formal" sin
más, el modelo rellenaba con lo más fotogénico para esa frase.

- **El patrón viaja, y en los dos sentidos.** Decir "liso" no es redundante: es
  la única forma de que el modelo NO invente un estampado. El silencio no se lee
  como "sin patrón", se lee como "tú decides". Sin patrón declarado no se
  afirma nada — las 447 prendas sin ese dato no empiezan a decir "liso" por
  nuestra cuenta.
- **El material también** ("lana fría" y "lino" no se dibujan igual).
- **Fuera el `slightly styled` del prompt**, que era la puerta abierta al
  estilismo que nadie pidió, y las prohibiciones ahora nombran lo que de verdad
  se colaba: pañuelos de bolsillo, accesorios y patrones inventados. El
  "no props, no labels" que había no cubría ninguno de los dos.

**Escala del bug**: 609 prendas están marcadas `liso` y 326 de ellas tienen
render generado — todas dibujadas sin que nadie dijera "sin estampado". Las 41
con patrón real tampoco se lo dijeron.

Verificado regenerando las dos prendas del caso: el pantalón sale liso y el saco
sin pañuelo. **Los renders viejos NO se regeneraron** — eso es una decisión
aparte, con su costo.

## [0.2.243.0] - 2026-08-14

### Fixed — el cuello alto de punto también pide algo debajo

Segunda regla salida de los comentarios del veredicto de Gemini 3.7. Roberto lo
anotó **tres veces, en pares distintos y votando a ciegas**, que es la evidencia
más limpia que este proyecto puede producir sobre un gusto.

**Corrige una decisión anterior escrita a propósito.** La regla del suéter
excluía el cuello alto con este argumento: *"es cerrado y se lleva a piel por
diseño"*. El argumento vale para un cuello alto delgado y no para uno de punto,
y lo fija la tercera frase de Roberto: *"falta algo abajo del cuello de tortuga,
**sobre todo porque es un suéter**"*.

- **Sólo los de punto.** Un cuello alto fino de algodón sí está diseñado para ir
  a piel y se queda fuera. Era la opción que Roberto eligió entre las tres que
  se le plantearon.
- **La base no puede ser otro cuello alto**, a diferencia de la regla del
  suéter: lo que se pide es lo que va DEBAJO del cuello alto mismo. El cuello
  alto sigue valiendo como base bajo un suéter de pico — esa regla no cambió, y
  hay un test que lo fija.
- Como la regla del suéter, **sólo aplica al guardarropa masculino**: llevar el
  punto a piel es una elección normal en el femenino.

Verificada contra los 107 looks reales de la corrida: dispara en 8 (7.5%),
incluidos los tres que Roberto marcó a mano, y los cinco restantes se revisaron
uno por uno — todos son cuello tortuga de lana merino sin base.

## [0.2.242.0] - 2026-08-14

### Added — el saco de traje va con su pantalón, o no va

La primera regla que sale de los COMENTARIOS del veredicto de Gemini 3.7, no de
sus votos. Roberto lo anotó en cuatro pares distintos y pidió que fuera regla
con esas palabras: *"no podemos poner los sacos de traje así como por sí solos,
o tienen que ir con su par. Eso es una regla."* Y el diagnóstico de por qué se
ve mal: *"se ve parchado"*.

La regla `traje-desparejado` que ya existía **no lo cubría**: aquella sólo
dispara cuando saco y pantalón son del mismo color (dos piezas fingiendo ser un
traje). Ésta es al revés y más fuerte — un saco de traje con *cualquier*
pantalón que no sea el suyo.

- **La asimetría es deliberada**: el pantalón de traje suelto **sí** se puede
  usar. Sólo el saco queda atado a su par. Un test lo fija.
- **Dos señales para distinguir saco de traje de blazer**: el lazo `conjunto`
  que la persona pone al dar de alta un traje (señal dura, cero falsos
  positivos) y el nombre/subtipo. La segunda hace falta porque la primera casi
  no existe todavía: 6 prendas con `conjunto` en toda la base contra 46 sacos
  sin él. Sin ella la regla nacería correcta e inerte para 17 de 18 personas.
- **Lo que NO se marca**: blazer, saco desestructurado, saco sport y los de
  patrón (cuadros, pata de gallo, príncipe de Gales) se llevan sueltos por
  diseño. Prohibir una combinación correcta es el error caro.

**Verificada contra los 107 looks reales de la corrida**, no sólo con tests
inventados: dispara en 6 (5.6%), y los 6 son exactamente los que Roberto marcó
a mano. Esa verificación cazó dos bugs que los tests no habían visto — el
pantalón del traje entraba como saco (rompiendo la asimetría) y **"chaqueta"
hacía match dentro del patrón de "chaqué"**, marcando chamarras normales.

## [0.2.241.2] - 2026-08-14

### Changed — Gemini 3.7 Flash retó al motor y perdió: se queda 3.5

Veredicto de 20 pares ciegos, con la regla escrita antes del primer voto, mismo
prompt (v52), mismo clóset y mismo juez:

| | |
|---|---|
| preferencia | Producción **9** · 3.7 **4** · 7 empates (p = 0.267) |
| costo | $0.1954 → $0.1900 por generación (**−2.7%**) |
| latencia | 27.2s → 27.1s (empate) |

**El argumento entero del cambio era el precio, y se desinfló al medirlo.** La
lista decía −58% de salida; lo medido fue **−2.7%**. La causa está en la forma
del pipeline, no en el modelo: **la mitad del costo de cada generación son las
tres llamadas del juez**, que no cambian al cambiar el generador. Es la lección
que se lleva a la próxima: abaratar el generador abarata poco.

Con p = 0.267 la lectura honesta es que los dos modelos cuestan trabajo de
distinguir — lo confirman el 35% de empates y que uno de los dos espejos salió
inconsistente. Pero 3.7 nunca estuvo adelante y la regla pedía empatar o
mejorar. Queda escrito en `lib/models.ts` con sus números, para que el próximo
lanzamiento no se decida de oído.

No se probó contra la visión ni contra la cápsula/viaje: extrapolar de aquí
sería justo el error que ese archivo advierte.

## [0.2.241.1] - 2026-08-14

### Added — Gemini 3.7 Flash entra al comparador como retador

Google lo lanzó hoy. **No cambia nada de producción**: el motor sigue armando
outfits con 3.5 Flash. Lo único nuevo es una opción más en la pantalla de
admin, para poder decidir midiendo en vez de de oído — que es la regla escrita
en `lib/models.ts`.

Lo que el anuncio promete (ingeniería de software, flujos agénticos, fidelidad
a mockups) **no es lo que este motor hace**, así que no cuenta como evidencia.
Lo que sí es verificable es el precio: **$0.75/$3.75 por millón contra
$1.50/$9 de 3.5** — la mitad de entrada y 2.4× menos de salida.

- Precio **introductorio hasta el 31 de diciembre de 2026**, anotado en
  `lib/proveedores/precios.ts`. Si 3.7 gana por costo, esa fecha es parte de la
  decisión: en enero hay que volver a la tabla o el panel de IA reportará de
  menos.
- **Pasó el smoke antes de entrar** (3 looks, 21s, $0.19): no rechaza el schema
  del motor. No era trámite — Haiku 4.5 está fuera del comparador justamente
  porque su compilador no traga el enum de UUIDs del clóset, y se cazó así.
- Se verificó contra la API de Google qué modelos existen de verdad, en vez de
  confiar en el nombre del anuncio: están `gemini-3.6-flash` (ya estaba en el
  catálogo, nunca probado) y `gemini-3.7-flash`.

Decidir cuesta $9.50 (20 pares, veredicto). La comparación se vota a ciegas y
con la regla escrita ANTES del primer par.

## [0.2.241.0] - 2026-08-14

### Fixed — lo que escribes en "¿algo en mente?" ya cuenta como una ocasión

Roberto pidió un look para un fin de semana en un viñedo y salió con **polo,
lino y mocasines de suela lisa**: country club, no viñedo mexicano. La causa no
era el modelo — el motor entendió la palabra, escribió *"una tarde de viñedo"* y
eligió lino. Lo que le faltaba era todo lo demás.

**El campo libre mandaba `objective: "diario"`.** Un fin de semana en el campo
llegaba al motor como *un día normal en el que además se mencionó un viñedo*,
con una sola línea de andamiaje. Mientras tanto, elegir un chip ("una boda")
traía piso de formalidad, el perfil de la ocasión —dónde te sientas, cuánto
caminas, si hay fotos— y hasta el contexto cultural mexicano que el prompt ya
tenía escrito. El texto libre era ciudadano de segunda.

Y ahí es justo donde aparecen las necesidades no cubiertas: **el campo libre se
ha usado tres veces en toda la historia del producto, y las tres son casos que
la rejilla de chips no tiene** — dos viñedos y un día de gym. Los 8 chips son
todos urbanos y sociales.

- **`lib/ocasiones.ts`**: cuatro perfiles que se infieren de lo que escribiste —
  campo (viñedo, rancho, hacienda), naturaleza, playa/alberca y ejercicio. **La
  rejilla no crece**: no es un chip nuevo, no hay nada más que elegir.
- **Los perfiles describen la SITUACIÓN, nunca el atuendo**, y hay un test que
  falla si alguien escribe una prenda dentro de uno. "Se camina sobre grava y
  refresca al atardecer" es un hecho del lugar; "ponte guayabera y sombrero"
  sería el estereotipo de quien lo escribe — y en este proyecto ya se colaron
  tres veces reglas de vestimenta con un default equivocado. Funciona mejor
  además: de "suela lisa sobre grava" el motor deduce el calzado **con el clóset
  y el gusto de esa persona delante**, que es información que el catálogo no
  tiene.
- **El chip elegido a mano siempre le gana** al perfil inferido.
- Lo que no se reconoce sigue viajando tal cual: nada se bloquea, nada se
  reescribe.

Medido con el motor real sobre el clóset de 160 prendas y el mismo plan: dos de
los tres looks pasaron a **botines que pisan tierra**, citando el frío del
atardecer y las fotos. El tercero todavía saca mocasines — es una corrida, no
una medición, y el instrumento para dictaminar sigue siendo el comparador con
corrida pareada.

Prompt a v52.

## [0.2.240.0] - 2026-08-14

### Removed — una sola puerta para subir fotos de ropa

Había dos que hacían lo mismo: "una prenda" (una foto → una prenda) y "varias de
golpe". La primera era la misma función peor hecha — **no generaba el render
limpio**, así que dejaba en el clóset la foto cruda del usuario mientras que la
otra devuelve el flat-lay de catálogo.

Producía **7 prendas de 1066** en toda la vida del producto. Y el propio código
ya delataba cuál sobraba: cuando la visión detectaba más de una prenda en la
foto, esa pantalla ofrecía un botón para pasarle la misma foto a la puerta de al
lado. Una escotilla de escape que existía porque la puerta estaba mal.

Dos puertas que hacen lo mismo son fricción por sí solas: obligan a elegir, y la
fricción de catalogar es el enemigo declarado del proyecto. El menú pasa de tres
opciones a dos.

- **La puerta que queda ya no pide un ritual.** Decía "varias de golpe — vacía el
  clóset en la cama"; siendo la única, tiene que recibir igual de bien a quien
  trae unos tenis sueltos. Ahora: *"tus fotos — tómale foto a tu ropa, una o
  muchas, saco cada prenda que vea"*.
- **Se fue la tercera copia del vocabulario de prendas.** Vivía en el archivo
  borrado; `TODOS.md` la tenía anotada como deuda. Hoy solo existe en
  `components/prenda-campos.tsx`.
- **Las 7 prendas que habían entrado por ahí ya tienen su render limpio**,
  generado desde su foto original (imagen→imagen, el mismo motor del carrete).
  Cuatro eran de usuarias reales — entre ellas el corsé de encaje de Andy.

## [0.2.239.0] - 2026-08-14

### Added — el correo que rescata a las 48 horas, no a los siete días

Las tres usuarias reales duran entre 1 y 3 días. Andy hizo **todo** bien —78
prendas, 22 con foto propia, avatar, esenciales, 8 looks y 3 con 👍, primer look
en 9 minutos— y no volvió. Eso descarta que el problema sea el onboarding o la
calidad del primer look: no había nada que la llamara de vuelta al día
siguiente.

El correo semanal existía y ella tenía opt-in, pero **nunca lo recibió**: se dio
de alta el lunes 10 después del envío, se fue el 12, y su primer correo habría
llegado el 17. La gente se apaga a los 2-3 días y el rescate llegaba a los 7.

- **Cron diario a las 01:00 UTC** (7pm de CDMX), que es cuando uno piensa "¿qué
  me pongo mañana?". Una ventana de 48h no se pilla corriendo una vez por
  semana — ése es exactamente el bug.
- **Ventana, no umbral: de 48h a 7 días.** Sin techo, la primera corrida le
  escribe "hace poco estuviste aquí" a quien se fue hace dos meses, y ese correo
  miente. Quien lleva más de una semana fuera necesita un win-back, que es otro
  correo con otro texto.
- **Una sola vez por persona, para siempre** (columna propia
  `email_reenganche_sent_at`, que no toca la idempotencia del semanal). Es un
  empujón, no una campaña: si un correo no la trajo de vuelta, el segundo
  tampoco.
- **Va personalizado con su propio look.** «Corsé Rebelde de Noche, el que te
  gustó hace 3 días» es imposible de confundir con publicidad, porque nadie más
  pudo haberlo escrito. Con escalera de respaldos, porque solo 5 de las 13
  personas con opt-in tienen algún 👍: look con 👍 → último look → clóset.
- **Nunca usa un look que la persona rechazó con 👎.** Islam se fue justo
  después de dar uno; recordarle precisamente ese look sería decirle "vuelve por
  lo que no te gustó".
- **Modo ensayo** (`?ensayo=1`): calcula a quién le tocaría, con qué gancho y
  qué asunto, sin mandar ni escribir nada. Mandar correos es irreversible; la
  lista se revisa antes, no después.

El fit check va como nota al pie y no como botón: pedirlo de frente es el mismo
favor que ya mató a la card "¿te lo pusiste ayer?".

### Changed — un solo membrete para todos los correos

El wordmark, los font stacks, la paleta y el pie de baja vivían dibujados a mano
dentro del correo semanal. Al nacer el segundo correo tocaba copiarlos, y una
copia de marca es una copia que se despega. Ahora viven en `lib/email-marca.ts`
(el pendiente que `TODOS.md` tenía anotado con este disparador exacto).
Verificado generando el semanal antes y después del cambio: **no cambió ni un
carácter**.

### Fixed — el pie de los correos ya no dice que pediste algo que nunca pediste

`email_semanal` viene encendido por defecto desde la migración 0076, así que
casi nadie "activó" nada. El reenganche dice "recibes esto porque tienes una
cuenta en stailist". Decirle a alguien que pidió algo que no pidió es la clase
de frase que se contesta con el botón de spam, y con 13 personas una queja pesa.
La página de baja también dejó de prometer que solo apagaba el semanal: una sola
preferencia apaga los dos.

## [0.2.238.2] - 2026-08-14

### Fixed — el fit check volvió a registrar "me lo puse"

La señal de oro del experimento —alguien se pone de verdad un outfit— dejó de
escribirse cuando el fit check se volvió su único escritor (rediseño del home,
11 de agosto). Los dos fit checks posteriores crearon su fila de look y
**ninguno** dejó el evento.

Esa señal no es sólo un contador: alimenta la línea más fuerte del prompt del
motor ("se lo puso de verdad"), el orden del clóset por prendas usadas y el KPI
del admin.

- **Los dos eventos se escriben por separado.** Iban en un solo insert de dos
  filas, y lo medido fue que se guardaba el primero y no el segundo. La causa
  no se pudo reconstruir —las dos filas juntas se insertan bien al probarlas a
  mano contra la misma base— y eso es justo el argumento para separarlas: la
  métrica del experimento no puede depender de que su compañera de viaje tenga
  un buen día.
- **La ruta ya no se traga sus errores.** Guardaba el look y los eventos con un
  `catch` vacío y sin leer nunca el `error` de Supabase, así que el fallo no
  dejaba rastro en ningún sitio. Ahora cada paso dice qué pasó. Sigue sin
  romperle el consejo a nadie: si el registro falla, la lectura sale igual.

### Added — el dashboard avisa cuando una señal deja de llegar

Un bloque rojo arriba del admin cuando dos eventos que tienen que moverse
juntos dejan de hacerlo (fit check → "me lo puse"). Hoy diría: *2 de 36
produjeron worn, 6% llega*.

Existe porque los dos bugs de esta semana —el precalentado que se cancelaba
solo y este— son el mismo tipo: código que no lanza, no pinta error y deja de
hacer su trabajo. Los dos se encontraron por casualidad y con semanas de
retraso. Un KPI en cero se lee como "la gente no lo usa" cuando puede
significar "dejó de registrarse", y distinguir esas dos cosas es lo que costó
las semanas.

Sólo se pinta si hay algo roto: un bloque permanente en verde entrena a
saltárselo.

## [0.2.238.1] - 2026-08-14

### Changed — la vuelta sube a la altura del wordmark (handoff de diseño)

En tus esenciales y en la biblioteca, el "‹ clóset" y el menú "···" dejaron su
fila propia y se mudaron al header: el back flota a la izquierda del wordmark y
el menú ocupa el sitio del perfil. Son **~50px recuperados** que antes no
llevaban nada, justo debajo de otros 52px de header. Las dos esquinas estaban
libres porque el wordmark va centrado, y el patrón ya vivía en la app (el
detalle del diario sustituye el wordmark por "‹ historial").

El perfil cede su sitio a propósito: dentro de una sección no hace falta, y
vuelve con dar atrás. Donde la pantalla no trae menú —la biblioteca— el perfil
se queda donde siempre.

- **El colchón bajo las pestañas** de esenciales pasa de 24px a **12px**. Con
  24 la pestaña activa se leía desconectada de lo que estaba mostrando.
- El menú "···" ahora **cuelga del botón** en vez de a una distancia fija del
  borde de la pantalla: con el aviso de "hay una versión nueva" puesto, el
  desplegable tapaba el botón que lo abría.

**El detalle de viaje NO adopta el patrón**, aunque el handoff lo pedía: tiene
un header de dos capas construido alrededor de su portada, resuelve otro caso y
funciona. Queda anotado en `TODOS.md` para evaluarlo cuando se toque.

## [0.2.238.0] - 2026-08-14

### Added — ya se puede ver qué hace la IA (`/admin/ia`)

Cuánto tarda cada tarea, qué cuesta y cada cuánto truena. Antes eso se
contestaba de oído.

Lo que lo detonó fue concreto: el día anterior se descubrió que el
precalentado de imágenes de esenciales llevaba **dos semanas roto en
producción**, pagando renders que se cancelaban solos. No lo cazó ninguna
alerta — lo cazó una revisión de código, de casualidad. La tabla `ai_calls`
existía desde hacía días y **nadie la leía**.

- **`medir()`** reemplaza a "llamar y luego acordarse de registrar". Registra
  el éxito **y el fallo** en el mismo sitio; el fallo era justo lo que se
  perdía (de los dos únicos caminos instrumentados, sólo uno anotaba errores).
- **Diez tareas instrumentadas** donde antes había dos: motor, juez, espejo,
  las tres de visión, rúbrica, rúbrica visual, motivo de destino y el motor
  congelado. Los caminos de laboratorio (comparador, evales) pasan `null`
  explícito: medir una corrida de prueba como si fuera uso real ensuciaría
  los promedios.
- **El panel confiesa sus huecos** en la parte de arriba. Una pantalla de
  observabilidad que calla lo que no mira se lee como "todo bien" cuando en
  realidad dice "no estoy mirando", y ése es justo el malentendido que costó
  las dos semanas.
- **Un candado** (`lib/cobertura-recibos.test.ts`) barre el disco y exige que
  todo camino que hable con un modelo mida o esté declarado exento con su
  razón escrita. Ya sirvió de algo el primer día: la lista de caminos sin
  medir se había escrito a mano con nueve y el barrido encontró **catorce** —
  el modo Viaje entero faltaba, y también la puerta de las imágenes.

### Notas

- **Lo más caro sigue sin medirse, y ahora se sabe**: `lib/gemini-imagen.ts`
  (try-on, avatar, arquetipos, renders, destinos — siete consumidores) no deja
  recibo, porque una imagen no se cobra por token y la tabla de precios sólo
  sabe de tokens. Hace falta una tarifa por imagen antes que su
  instrumentación. Está declarado en el panel y anotado en `TODOS.md`.
- Los tiempos se calculan **sólo sobre las llamadas que salieron bien**, y los
  fallos se reportan aparte: mezclarlos miente en las dos direcciones a la vez
  (un timeout de 60s infla una tarea sana; un fallo instantáneo la hace ver
  rápida).

## [0.2.237.0] - 2026-08-13

### Fixed — cuando le picas, responde

Cinco lugares donde tocar algo no producía ninguna señal y la app se sentía
muerta (reporte de Roberto: "le pico y como que no reacciona, hace que la gente
le quiera picar varias veces"):

- **La card del último look**, en Inicio: traer el look tarda, y mientras tanto
  la card quedaba idéntica. Ahora dice **"abriendo…"** con barrido, se bloquea
  contra el segundo tap y, si falla, te avisa — antes un tap fallido no
  producía absolutamente nada.
- **Borrar un look del diario**: sale de la lista al instante en vez de
  esperar al servidor. Si el borrado truena, regresa a su sitio.
- **El listado de usuarios del admin**: sólo el correo era clickeable, así que
  picarle a cualquier otra columna no hacía nada. Ahora navega la fila entera,
  se atenúa como acuse de recibo y el detalle abre con su propia pantalla de
  carga (tarda: firma las imágenes de todo el clóset de esa persona).
- **Los chips de "¿qué no te lató?" y el corazón de favorito**: un doble tap
  escribía dos veces.
- **El fit check**: "rehacer" y "no es mía" no se bloqueaban, así que taps
  repetidos apilaban renders de la misma prenda — y "rehacer" dejaba puesta la
  imagen vieja, con lo que parecía que no había pasado nada.

### Fixed — el precalentado de imágenes moría en la primera

Las imágenes de tus esenciales se precalientan al abrir la pantalla, pero la
fila se **cancelaba a sí misma**: la lista de pendientes se recalculaba con las
imágenes ya listas, así que al aterrizar la primera, React cancelaba el resto.
Se precalentaba **una** imagen por visita, las que iban en vuelo se pagaban y
se tiraban, y el resto de la pantalla seguía en gris — justo lo que el
precalentado existía para evitar. Vivía ahí desde que nació (2026-07-30) y
quedó escondido tras la subida del tope de 8 a 40.

### Added — tus prendas sin foto también se dibujan

En tus esenciales, las prendas **tuyas** que no tienen foto ya no se quedan en
un cuadro de color: se dibujan solas al abrir la pantalla, con el mismo motor
que usa la maleta. Con tope de 12 y de dos en dos, porque a diferencia de las
prendas ideales —que se guardan en la biblioteca compartida y las hereda quien
venga después— el dibujo de tu prenda es tuyo y no se amortiza con nadie.

### Changed — se entiende qué son "tus esenciales" antes de contestar el quiz

- **Una pantalla previa** explica qué se va a crear y por qué antes de la
  primera pregunta. Sin ella se caía directo a un cuestionario de diez pasos
  sin saber para qué. Lleva su propia salida ("ahora no") y su propio crédito:
  quien abandona el quiz sigue teniendo derecho a la explicación que acompaña
  a la lista terminada.
- **La espera de ~40s ahora cuenta la idea** en vez de sólo anunciar el
  proceso: pocas piezas que combinan entre sí, tu clima y tus planes, menos
  "no sé qué ponerme".
- **"Fuera del trabajo, ¿qué pide ropa especial?" → "¿qué haces seguido?"**.
  Dos personas reportaron no entender la anterior: preguntaba por la ropa
  cuando lo que se necesita saber son tus planes; deducir las piezas es
  trabajo del motor. El motor sigue recibiendo la frase vieja (`promptLabel`),
  que ahí sí rendía: le dice que esas actividades suman piezas.

## [0.2.236.0] - 2026-08-13

### Changed — tus esenciales se leen como los viajes

- **Tres pestañas: el porqué · esenciales · looks.** "El porqué" te recibe con
  el razonamiento del estilista —tu sello en una frase y las razones detrás de
  la lista— y cierra con **"revisar esenciales →"**. Antes ese razonamiento
  vivía apretado junto a la lista en móvil; ahora tiene su lugar.
- **El encabezado dice de un vistazo dónde estás**: "tus *esenciales*" con
  cuántas piezas son, cuántas ya tienes en tu clóset y tu estilo. Y arriba, el
  regreso a tu clóset con las acciones raras (editar) juntas en el "···".
- Si llegas con la lista recién armada te recibe el porqué; si ya la conocías,
  aterrizas directo en tus piezas.

### Fixed

- El estilista ya no usa la palabra "cápsula" al explicarte tu lista — en la
  app se llaman **tus esenciales**, y ahora su texto también. (Las
  explicaciones ya escritas conservan la palabra hasta que rearmes tu lista.)

## [0.2.235.0] - 2026-08-13

### Changed — tu viaje se organiza en 4 pestañas, con su portada

- **El detalle de la maleta ahora va por pasos claros**: el plan · prendas ·
  empacar · looks. "El plan" te recibe con el razonamiento del estilista y lo
  que vas a hacer; "prendas" es donde decides; "empacar" es puro checklist; y
  los looks se generan al final, cuando la maleta ya es la buena. Si vuelves
  con la maleta confirmada, aterrizas directo en empacar.
- **La portada con la foto de tu viaje** vive en "el plan" — título y fechas
  sobre la imagen. Al pasar a las pestañas de trabajo se recoge sola con una
  transición suave, para dejarte el espacio donde lo necesitas.
- **"✓ listo — a empacar" cierra la revisión sin gastar en looks**: antes
  confirmar era generar; ahora generas cuando tú digas, desde empacar o desde
  la pestaña de looks.
- **La lista de "tus viajes" se ve como viajes**: foto grande del destino, el
  nombre en serif y cuándo sales. Un viaje multi-ciudad dice su ruta
  ("Tokio → Kioto") y se nombra por el país ("Japón").

### Added — editar ruta y fechas, sin perder tu maleta

- En el menú "···" del viaje ahora está **"editar ruta y fechas"**: cambia
  paradas, noches o la salida, y tú decides si la maleta se rehace con la ruta
  nueva o se queda como está (los looks se marcan para regenerar si cambiaron
  las fechas). Borrar el viaje también vive ahí.
- Las rutas redondas ya valen: **"Tokio → Kioto → Tokio"** conserva sus tres
  paradas con sus noches (antes la vuelta se perdía en silencio).

### Fixed — pulido del pase de revisión

- Rehacer la maleta ya no deja corazones ni try-ons de looks viejos pegados a
  los looks nuevos.
- Editar la ruta ya no vuelve a buscar las ciudades que no cambiaste — y un
  parpadeo del servicio de clima ya no te borra el clima que sí tenías.
- Los viajes de antes del multi-equipaje conservan su maleta documentada al
  rehacerse (ya no se degradaban a carry-on).
- Si tu viaje pasa de 30 días, el aviso ahora te lo dice claro en vez de
  pedirte reintentar.
- Botones más fáciles de atinar en el header del viaje, y las fotos de listas
  largas cargan solo cuando te acercas a ellas.

## [0.2.234.0] - 2026-08-13

### Changed — tus esenciales heredan lo que arreglamos en viaje

- **"Decide si te sirve" ya no arranca escondida** detrás de un toque, y la
  primera comparación abre sola. Se cerró cuando cada duelo ocupaba media
  pantalla; hoy son filitas, así que esconderla ya no compraba nada.
- Arriba de las dos fotos aparece de qué se trata: **"elige una · la que cubre
  este hueco"**.
- **Las imágenes se dibujan al cargar la página**, incluidas las de las
  comparaciones (que se habían quedado fuera). Antes tenías que ir tocando una
  por una: el tope estaba en 8 piezas y una cápsula pide entre 17 y 35.

## [0.2.233.1] - 2026-08-13

### Fixed — el duelo ya no tiene ese escalón raro entre las dos fotos

Las dos prendas del duelo vienen con proporciones distintas (la sugerida es más
alargada, la tuya suele ser cuadrada), así que a una siempre le sobra fondo. Ese
sobrante estaba en un gris que no era el del papel de las fotos y dibujaba un
rectángulo: lo que parecía la línea divisoria era en realidad el borde de la
segunda foto. Ahora el fondo empata con el papel y la divisoria se ve de arriba
abajo, en el viaje y en tus esenciales.

## [0.2.233.0] - 2026-08-13

### Added — el duelo del viaje se puede deshacer

Elegiste tu prenda sobre la sugerida (o al revés) y te arrepentiste: ahora la
decisión se queda a la vista, con su **deshacer**, y al tocarlo el duelo vuelve
tal cual — sin volver a buscar en tu clóset. Antes la elección desaparecía sin
vuelta atrás.

Y arriba de las dos fotos aparece de qué se trata: **"elige una · la que se va
a tu maleta"**.

## [0.2.232.3] - 2026-08-13

### Changed — el duelo del viaje es de dos, no de tres

Se quitó "ver otras de mi clóset" del duelo: si la app ya te propuso la mejor
de tu clóset, una tercera puerta a seguir buscando decía —en la misma tarjeta—
que no confiaba en su propia propuesta. Y de paso arreglaba un defecto: esa
búsqueda te devolvía una lista encabezada por la misma prenda que ya tenías
enfrente. Cambiar de prenda sigue donde tiene sentido: tocando una prenda ya
elegida ("no me convence — cámbiala").

## [0.2.232.2] - 2026-08-13

### Fixed — el duelo del viaje se entiende solo

Tocas la prenda que te quedas, se marca con un recuadro, y aparece un botón que
dice exactamente qué va a pasar: **"elegir la tuya"**. Antes había abajo una
línea de instrucción con el mismo aspecto que el botón de al lado — ninguna de
las dos se leía como lo que era. Es el mismo duelo de tus esenciales, ahora
también aquí.

## [0.2.232.1] - 2026-08-13

### Changed — los duelos del viaje, uno a la vez

"Decide si te sirve" ya no te avienta todos los duelos de golpe: uno abierto
y los demás en filitas compactas (las dos fotos en miniatura, "¿o tu camisa
blanca?"). Decides tocando la foto que te quedas — y el siguiente duelo se
abre solo. Igual que en tus esenciales.

Y "No lo tienes" perdió el botón de "buscar en mi clóset": esa sección ya es,
por definición, lo que la búsqueda no pudo cubrir con tu ropa — ofrecerte
buscar ahí era contradecirla.

## [0.2.232.0] - 2026-08-13

### Changed — el plan del viaje se parte por lo que significa, no por de dónde viene

"No lo tienes" ahora es solo eso: lo que de verdad no hay con qué cubrir —
cómpralo, mándalo a wishlist o di que ya lo tienes. Y **toda** comparación
entre lo sugerido y algo tuyo vive junta en **"Decide si te sirve"**, con el
mismo duelo de fotos: venga de una prenda parecida que te encontré o de una
falta que tu clóset puede cubrir. Antes el duelo aparecía dentro de "no lo
tienes" y los parecidos ni siquiera comparaban.

## [0.2.231.1] - 2026-08-13

### Fixed — las prendas sugeridas del viaje ya llegan con foto

Las sugerencias del plan sin imagen se quedaban como recuadros grises hasta
que picabas una por una. Ahora se dibujan solas al abrir el plan — lo mismo
que tus esenciales hacen desde julio. Y el duelo nunca compara una foto
contra un recuadro gris.

## [0.2.231.0] - 2026-08-13

### Changed — la cápsula y el viaje hablan el mismo idioma

Los dos módulos hacían lo mismo con palabras distintas, y una palabra
("cambiar") significaba lo contrario en cada uno. Ahora:

- En esenciales, la sección de lo que te falta dice lo que es: **"No la
  tienes — cómprala o cúbrela"** (antes "Lo que más te suma").
- El botón que revierte tu decisión ahora se llama **"deshacer"** — "cambiar"
  queda solo en el viaje, donde de verdad cambia una prenda por otra.

### Added — el viaje ya te propone el reemplazo, no te manda a buscarlo

Si al plan del viaje le falta algo que puedes cubrir con tu ropa, ya no hay
que descubrir la lupa: la app busca sola y te pone el duelo — **la sugerida
contra la tuya, con fotos**. Un tap y decidiste. Es la misma interacción de
tus esenciales, ahora en los dos lugares.

## [0.2.230.2] - 2026-08-13

### Fixed — "viajes" en el menú ya lleva a tus viajes

Si tenías un viaje cerca, tocar **viajes** en el menú "más" te metía directo
dentro de esa maleta en vez de abrir la lista — y desde ahí el resto de tus
viajes quedaba inalcanzable. Ahora siempre abre modo viaje. El acceso directo a
la maleta del viaje que se acerca sigue donde debe: la card del inicio.

## [0.2.230.1] - 2026-08-13

### Changed — las fotos de destino, ahora claras

Las fotos de viaje seguían en blanco y negro, pero la receta pedía "negros
profundos" y los edificios de piedra oscura salían como una mancha (la catedral
de Guatemala fue la prueba). La receta nueva es luminosa y aireada — elegida
comparando seis acabados del mismo edificio al tamaño real de la card. Se
regeneraron las 19 fotos del catálogo y las 3 ya generadas por viajes reales.

## [0.2.230.0] - 2026-08-13

### Changed — el viaje ahora sí fluye como el handoff: plan → maleta → looks

Al crear un viaje ya no aterrizas en los cheques de empacado. Primero ves **el
plan**: qué no tienes y deberías comprar, qué te sugiero de tu clóset y puedes
cambiar (con el porqué a la vista), y qué ya tienes. Cuando te late, confirmas
— y ahí se arman tus looks y la pestaña se convierte en **la maleta**, con sus
cheques y su "empacar todo", para cuando de verdad estés empacando.

## [0.2.229.0] - 2026-08-12

### Added — cada viaje con la foto de su destino

Los viajes ahora se ven: la foto del destino aparece en la lista, en el
detalle y en la card del home. Los destinos frecuentes ya tenían foto curada;
los demás (Osaka, Kioto, el pueblo que sea) **se generan solos la primera vez
que alguien viaja ahí** — en blanco y negro editorial, mientras contestas las
preguntas del wizard, sin que esperes nada. Si el viaje tiene varias paradas,
manda la primera: nada de híbridos raros.

### Changed — los looks del viaje esperan tu visto bueno

Antes podías brincarte directo a "tus looks" y generarlos sin haber revisado
qué te sugerí empacar. Ahora la primera generación vive donde debía: al final
de tu maleta, después de que aceptaste o cambiaste las sugerencias. No es un
paso más — es el mismo botón, en el momento correcto.

### Added — empacar todo

Un tap y toda la maleta queda palomeada. Palomear quince prendas de una en
una era un castigo.

## [0.2.228.0] - 2026-08-12

### Added — el fit check ya sabe a dónde vas

Antes le mandabas la foto y opinaba de tus colores, del clima y de cómo te
queda. Todo cierto… pero sin saber si ibas a una comida, a la oficina o al gym.
Y *"¿me veo bien?"* siempre quiere decir **"¿me veo bien para esto"**.

Ahora, mientras la foto se sube, te pregunta una sola cosa: **¿a dónde vas?**
Cuatro opciones, un tap. Si ya te armó un look hoy, llega marcada la que
supone — pero no decide por ti.

Con eso puede decirte lo que antes no podía: *"para algo especial este combo se
queda corto"* o *"con esto entras bien a la oficina"*. La misma foto, dos varas
distintas, dos respuestas distintas.

Y si vas al gym o a un mandado, no te va a sugerir que te arregles.

### Added — la app ya se acuerda de cuánto tarda

Cada llamada al stylist deja su recibo: cuánto tardó, cuánto costó. No se
guarda ni tu foto ni lo que dijo — sólo el número. Sirve para que las
decisiones sobre esperas y costos dejen de tomarse a ojo.

## [0.2.227.0] - 2026-08-12

### Added — puedes fijar varias prendas, no sólo una

Antes podías decirle *"hoy quiero usar este blazer"* y te armaba el look
alrededor. Ahora puedes decirle *"este blazer **y** estos jeans"* — hasta tres —
y arma el resto alrededor de todas. Ninguna se cambia ni se cae, aunque no vayan
con el clima.

Las prendas que no pueden convivir salen apagadas y te dice por qué: dos
pantalones no caben, un vestido no lleva pantalón. **Camisa y suéter sí**, que
eso es un look en capas.

Y si quieres decidir el outfit entero sin que la app opine, ésa es la otra
pantalla: *"pruébate un look"*.

## [0.2.226.0] - 2026-08-12

### Added — el probador, ahora desde tu clóset

Puedes elegir varias prendas y verte con ellas puestas. Ya se podía… pero sólo
desde la wishlist: **Clóset → wishlist → bajar → botón.** Y la wishlist es donde
guardas lo que *no* tienes, así que combinar tu propia ropa era lo último que se
te ocurriría buscar ahí.

Ahora está donde está tu ropa, arriba de todo: *"pruébate un look — combina
prendas y mírate con ellas"*. Mezcla lo tuyo con lo que quieres comprar, igual
que antes.

### Changed — dos botones dejaron de llamarse igual

*"Armar un look (wishlist + clóset)"* se llama ahora **"pruébate un look"**,
porque *"arma un look con esta prenda"* —lo de ayer— hace lo contrario: ahí la
app decide qué ponerte; aquí decides tú y la app sólo te lo dibuja.

## [0.2.225.1] - 2026-08-12

### Fixed — probarte la misma combinación ya no cuesta la espera de siempre

En "armar un look (wishlist + clóset)" cada intento se dibujaba desde cero,
aunque fuera exactamente la misma combinación de hace un minuto. Probar los
mismos zapatos con el mismo pantalón dos veces —que es justo como se decide una
compra— costaba veinticuatro segundos las dos veces, y la imagen se perdía al
cerrar.

Ahora la primera vez tarda lo mismo y **las siguientes son instantáneas**: 24
segundos → menos de uno. Da igual el orden en que elijas las prendas.

Y si te regeneras el avatar, tus combinaciones se vuelven a dibujar solas con tu
cara nueva, en vez de quedarse con la vieja.

## [0.2.225.0] - 2026-08-12

### Added — "arma un look con esta prenda"

Abres una prenda de tu clóset y ahora puedes pedir un look alrededor de ella.
El outfit se arma con esa prenda dentro, sin excepción: aunque no case con el
clima, aunque la tengas vetada. Si la app cree que no va con la ocasión te lo
dice antes, y tú decides.

De ahí en adelante es el camino de siempre — te pregunta el plan, el clima y la
hora, porque eso es lo que necesita para elegir el *resto*.

Es la misma prenda que ya podías fijar dentro del asistente, en un renglón
opcional que casi nadie iba a encontrar. Ahora se pide desde donde de verdad se
te ocurre: mirando la prenda.

## [0.2.224.1] - 2026-08-12

### Changed — el "historial" ahora se llama diario

Era la única pestaña con nombre de sistema. Y el nombre viejo ya no era cierto:
desde que el fit check registra lo que traes puesto con foto, esa pantalla dejó
de ser un archivo de sugerencias para volverse el registro de **lo que de verdad
te pusiste, día por día**.

### Changed — el menú "más" adelgazó

Tenía seis atajos y tres de ellos no ahorraban un solo toque: *tus esenciales* y
*wishlist* son pestañas del clóset, y *favoritos* es un filtro del diario — con
o sin atajo, llegar cuesta dos toques.

Ese menú existe para un momento: estás en una tienda y quieres saber si algo va
con tu paleta. Con seis opciones hay que leer seis; con tres, no. Quedan **añadir
prendas** y los tres lugares que no viven en ninguna pestaña: viajes, modo tienda
y tus colores.

## [0.2.224.0] - 2026-08-12

### Changed — la ficha de una prenda cabe en una pantalla

Abrir una prenda del clóset te enseñaba doce campos desplegados a la vez y pedía
scroll y medio, cuando casi siempre entras por una sola cosa: verla en grande,
cambiarle el nombre, corregir el color o rehacer su imagen.

Ahora arriba hay una fila que **dice** lo que la app cree de esa prenda —*saco ·
● gris carbón · formal*— y tocas sólo lo que esté mal. El resto (temporada,
cómo te queda, material, patrón, segundo color, marca y talla) vive detrás de
*"+ más"*. La ficha entera cabe sin scroll.

Es el mismo lenguaje que ya usas al dar de alta ropa por foto: los mismos chips,
en el mismo orden. Antes eran dos formas distintas de tocar los mismos datos.

Tres cosas siguen a la vista a propósito: el nombre, el lazo del conjunto —es el
único lugar donde se ata un traje— y rehacer la imagen. Y las siluetas dibujadas
del corte se quedan, porque enseñan mejor que las tres palabras sueltas; ahí el
que cambió fue el otro lado.

### Fixed — correcciones que se perdían sin avisar

- Cambiabas el nombre, guardabas, y al corregir de paso otra cosa ya no había
  botón para guardarla: se iba con un mensaje de éxito en pantalla.
- Tocar fuera de la ficha tiraba lo que llevabas escrito, sin preguntar. Ahora
  te avisa y no cierra.
- Si el guardado fallaba, la ficha se quedaba idéntica y parecía guardado.
- Tocar el color que ya estaba puesto sustituía el nombre fino de tu prenda
  ("gris carbón") por el genérico de la paleta, y ofrecía rehacer la imagen por
  un color que no había cambiado. Pasaba en 127 prendas.
- El corte seguía guardándose —y quedando marcado como confirmado por ti— en
  prendas donde ya no aplica, si le cambiabas el tipo después de tocarlo.
- El material escrito a mano se guarda igual desde las tres puertas de alta;
  antes "Algodón " y "algodón" eran dos materiales distintos para el motor.

## [0.2.223.4] - 2026-08-12

### Fixed — "rehacer la imagen" ya hace algo

Tocar *"la imagen no es de esta prenda — rehacerla"* en una prenda del catálogo
generaba la imagen nueva, la guardaba… y seguía enseñando el dibujo de siempre.
La generación se cobraba igual, y se podía repetir sin límite sin ver un solo
cambio. Reportado por Roberto sobre una chamarra que la app pintó gris siendo
negra — y en esa prenda había, de hecho, una imagen pagada que nadie mostró
nunca.

La causa: el dibujo del catálogo iba antes que tu imagen en el orden de
prioridad. Ahora, cuando **tú** pides rehacerla, tu imagen manda. No se borra
nada: la prenda conserva su ficha de catálogo y quitar la preferencia la
restaura, igual que con "es la misma" de las fotos propias.

└ **Rehacer guarda primero.** El render se hace con lo que hay en la base, no
  con lo que tienes en pantalla, así que cambiar el color y tocar "rehacer"
  regeneraba con el color viejo — otra vez la misma imagen. Ahora el botón lo
  dice: *"guardar y rehacer la imagen con estos datos"*.
└ **Si algo falla, te enteras.** El error se tragaba en silencio: una ruta caída
  se veía idéntica a un render perfecto.

**Lo que esto NO cambia:** los outfits que ya usaban la prenda con el color
equivocado. Su miniatura se corrige sola —guardan la referencia, no una copia—
pero el texto ya escrito ("el gris carbón funciona con…") se queda, porque se
redactó cuando el dato era otro.

## [0.2.223.3] - 2026-08-12

### Added — la app ya recuerda lo que le pides con tus palabras

El campo libre del wizard mandaba tu texto al stylist y ahí se perdía: no
quedaba guardado en ningún lado. Ahora sí, con el mismo recorte que ve el motor.

No cambia nada de lo que ves. Cambia lo que se puede saber: hasta hoy nadie
podía responder qué le pide la gente al stylist cuando lo escribe con sus
propias palabras — ni cuántas veces, ni para qué planes. Era la pregunta que
decidía si construir la interpretación automática de ese campo (issue #232), y
resultó que ni siquiera se podía formular: ese trabajo pide "20 planes reales"
como requisito, y no había ninguno guardado.

## [0.2.223.2] - 2026-08-12

### Fixed — el primer look ya escucha que es una boda

En el onboarding, el wizard pregunta **qué evento es** y **qué tan formal**… y la
ruta que arma ese primer look tiraba las dos respuestas a la basura. Viajaban por
la red y ahí se quedaban: `/api/generate` no las declaraba, y lo que una ruta no
nombra no existe. Nada fallaba — solo llegaba un look de martes cualquiera.

Lo que se perdía no era un matiz: con "una boda", el motor recibe ahora
*"hay fotos, hay ceremonia, se está de pie y sentado por turnos, **nunca de
blanco entero** — es de quien se casa"*. Esa instrucción no llegaba, así que el
primer look de alguien podía ser blanco entero para una boda.

Es el hermano del bug que arregló 0.2.223.0 (el botón de crear reutilizaba el
look en caché ignorando la ocasión recién elegida): el wizard pregunta y la ruta
no escucha. Por eso el arreglo viene con un **candado**: un test que compara el
contrato que manda el wizard contra lo que cada ruta de verdad lee, y truena
nombrando el campo sordo. Las excepciones legítimas se declaran con su razón.

## [0.2.223.1] - 2026-08-12

### Changed — el nombre del look recupera su pantalla

Dos ajustes al detalle del look, viéndolo en producción (Roberto).

└ **La fecha deja de ser un titular.** "el jueves 13" ocupaba el mismo tamaño y
  peso que el nombre del look, a su lado, y encima le robaba el ancho — así que
  "Esmeralda a prueba de lluvia" se partía en dos líneas por culpa de un dato
  al margen. Ahora la fecha es un eyebrow pequeño y **solo aparece cuando el
  look no es de hoy**: decir "hoy" sobre el look de hoy no le dice nada a
  nadie. El nombre pasa a titular único, a todo el ancho.
└ **"Otro look" cede su lugar al fit check.** El pie tenía tres acciones en dos
  filas y la invitación a enseñar el outfit vivía abajo, leyéndose como letra
  chica. Ahora comparte una sola fila con el voto. Regenerar sigue a un tap por
  dos caminos —el 👎 abre la hoja de razones, que remata con "ver otro look", y
  el botón ✦ genera desde cualquier pantalla— y lo que se pierde es justo lo
  que convenía perder: el atajo de pedir otro **sin decir por qué**, principal
  sospechoso de que el feedback esté tan seco.

Entre las dos, el look gana casi una pantalla de alto para las prendas.

## [0.2.223.0] - 2026-08-11

### Changed — el home deja de preguntar por hoy y te pregunta qué quieres

Rediseño de "Inicio" del handoff validado con Roberto. El home anterior asumía
que lo que querías era el look **de hoy**: el titular decía "tu look de hoy,
aún no" y el botón cambiaba de verbo según existiera o no. Dos problemas: el
producto ya planea para cualquier día (desde 0.2.215), así que el titular
mentía; y el botón hacía dos trabajos —crear y ver— sin decir cuál.

└ **El titular ya no asume el día**: "¿qué look armamos?" con el CTA fijo
  **"crear un look"**, que nunca desaparece. Cuándo lo preguntas en el wizard.
└ **El último look bajó a una card con imagen**: el retrato de tu avatar
  vistiéndolo si lo generaste, y si no, la tira de sus prendas. Tocarla lo
  ABRE — ver lo que ya existe no vuelve a costar una generación.
└ **Fuera los chips de looks planeados** (el historial ya los cubre) y fuera
  el tile "planear otro día", que duplicaba el botón de arriba.
└ **El fit check es el protagonista de las recurrentes**, con su ícono en
  tinta invertida, y "añadir prendas" queda como tile delgado debajo.
└ **"Qué sigue" perdió la caja**: hairline y pegado al fondo, solo pendientes
  numerados por su posición real, y se colapsa a una línea cuando ya tienes un
  look. Lo hecho vive tras "ver lo hecho", como antes.
└ **Los tips ya no son una burbuja negra**: la pantalla se apaga al 38% y la
  nota es una tarjeta blanca con serif itálica. En negro se confundía con los
  botones —el CTA, el botón central y el fit check son exactamente ese negro—,
  así que el tip parecía algo que tocar. Nuevo token `--shadow-float`,
  documentado en DESIGN.md: la excepción para lo que flota sobre un velo.

### Changed — la pregunta "¿te lo pusiste?" se volvió una oferta

La card que preguntaba si te habías puesto el look de ayer era un favor: no
daba nada a cambio y llegaba cuando la respuesta todavía no existía. Muere. En
su lugar, el look lleva fija la invitación **"cuando te lo pongas, enséñamelo
— te digo cómo se ve"**, que abre el fit check. Y el registro de que sí te lo
pusiste ahora lo escribe el propio fit check, que trae la foto como prueba en
vez de pedirte que contestes.

En el panel, la señal de oro pasa a medirse por **cercanía**: un fit check a
menos de 24 horas de un look generado cuenta como "se puso lo que le sugerí".

### Added — cada viaje llega con la foto de su destino

La card de viaje (solo a 7 días o menos) ahora abre con una foto del lugar:
19 destinos en blanco y negro, elegidos por el nombre del viaje y, si no lo
reconoce, por las ocasiones que marcaste. Son B&N a propósito — en esta app el
color es de tu ropa, y una playa a color sería el atardecer naranja de siempre.

### Removed — "sin estrenar" se va hasta que el registro de uso funcione

Avisaba de prendas que "no habías estrenado", pero eso significa "nunca
registrada como usada" y ese registro está seco: casi cualquier prenda
calificaba. Era una alarma conectada a un cable cortado.

### Fixed

└ **Pedir una boda ya no te devuelve el look de la oficina.** Con un look de
  hoy ya generado, el botón de crear reutilizaba el que estaba en caché e
  ignoraba la ocasión que acababas de elegir — sin error ni aviso.
└ **El home ya no puede quedar inalcanzable** al abrir un look planeado desde
  su card (el parámetro de la URL se limpiaba solo en uno de los dos caminos).
└ **Los faltantes de la maleta cuentan igual en la card y en el detalle**: al
  desmarcar algo empacado, los dos números se separaban.
└ **Un viaje con datos viejos ya no tumba el home entero.** Las dos cards
  nuevas fallan hacia null en vez de reventar la pantalla.
└ **La fecha del último look ya no parpadea de noche**: se calculaba con el
  reloj del servidor (UTC), así que después de las 6pm decía "ayer" sobre algo
  de hoy.
└ **La cuenta regresiva del viaje usa tu reloj**: anunciaba "en curso" un
  viaje de mañana y pedía comprar "hoy" a las 8 de la noche del día anterior.
└ **Un viaje a "Roma Norte" ya no enseña el Coliseo** — es una colonia de la
  CDMX, no Italia.
└ El try-on de un viaje o de la cápsula ya no se cuela como "tu último look":
  esas filas existen solo para guardar el render y no deben aparecer.

## [0.2.222.0] - 2026-08-11

### Changed — si estás bajo techo, la lluvia deja de mandar en tu look

Segunda pasada del wizard "crear un look", del handoff de diseño validado con
Roberto. El hueco que lo motivó, en sus palabras: *"puede estar lloviendo y si
yo voy a estar siempre entechado, me la pela la lluvia"*. La app trataba
cualquier día de lluvia como un día a la intemperie, así que una comida en un
salón perdía los mocasines y ganaba una gabardina que nadie iba a usar.

└ **"¿la lluvia te toca?" — afuera / techado**, solo cuando el pronóstico trae
  agua. Con *techado* desaparece la pregunta del paraguas y **al motor no le
  llega que llueve**: recibe la temperatura y nada más. La mitigación pasa
  ANTES del modelo, no como una regla más del prompt — mandarle los dos hechos
  ("va a llover" + "estará adentro") es pedirle que resuelva una contradicción,
  y ahí es donde se rompe. Se apagan solas las tres reglas de lluvia (capa
  impermeable, veto de calzado, paraguas). La temperatura NUNCA se toca: bajo
  techo sigues eligiendo entre manga corta y abrigo. Lo que se GUARDA con el
  look sigue diciendo que llovió — el historial no miente sobre el día.

└ **La lluvia escrita a mano pasa por el mismo filtro**: si contestas "sí
  llueve" en el cuestionario manual, también te pregunta si te toca. Sin eso se
  colaba al motor por la puerta de atrás.

└ **Bodas de playa**: la boda gana una quinta opción, *"guayabera o lino · de
  playa"* (mujer: *"vestido fresco, fluido"*). Es frecuente de verdad en México
  y no tenía dónde caer: se pedía como "formal" y llegaba traje oscuro con
  suela de cuero para la arena. Trae su propia regla —fuera el saco oscuro y el
  tacón de aguja, que se entierra— y **es el único código que invierte el
  empuje del motor**: aquí pasarse de arreglado es el error, no quedarse corto.
  Lo cazó una corrida real: la primera boda de playa devolvió blazer marino y
  zapato de piel, empujada por el "ante la duda, sube medio nivel" que sirve
  para los otros cuatro niveles. Prompt v51.

└ **Dictado con micrófono propio** en el campo "cuéntamelo con tus palabras":
  hoja "te escucho…" con la transcripción en vivo, y nada se usa hasta que lo
  confirmas. Si tu navegador no sabe transcribir (pasa en la app instalada de
  iPhone) el botón simplemente no aparece y queda el micrófono del teclado. Se
  dice quién escucha: lo transcribe el navegador en su nube, nosotros solo
  recibimos el texto.

└ **La ubicación ya no se pide de sorpresa**: tocar "en esta ciudad" explica
  primero para qué se usa ("te lo pide el navegador solo una vez — no importa
  el punto exacto") y un botón la pide. Quien ya dio permiso no ve nada de eso:
  se lee en silencio. El prompt del navegador sale una vez en la vida de la
  instalación y un "no permitir" no se puede volver a preguntar.

└ **Los planes sociales, en rejilla de dos columnas con ícono** y sin el chip
  "otro…": graduación y funeral —esporádicos de verdad— entran por el campo
  libre, con tus palabras.

### Added — los primeros tests de pantalla del proyecto

19 tests de componente del wizard (jsdom + testing-library), que blindan lo que
ningún test de función pura alcanza: **qué decisión viaja al motor** según lo
que tocaste. Cazaron un bug real antes de salir — al tocar "seguir dictando" se
borraba lo que ya habías dictado, porque cada sesión de reconocimiento empieza
en blanco. El cómo escribirlos está en CLAUDE.md (§ Tests): docblock de jsdom
por archivo y `cleanup` a mano, las dos cosas fáciles de olvidar.

### Fixed — una sola definición de "está lloviendo"

La pregunta vivía escrita cinco veces (wizard, prompt, juez, rúbrica, evales) y
la copia del wizard ya había derivado: sin el flag de mayúsculas y con otra
lista de palabras. Ahora todas llaman a `hayLluvia`. Era justo la divergencia
por la que el techado se rompe en silencio: la UI no pregunta por una lluvia
que el motor sí ve.

## [0.2.221.0] - 2026-08-11

### Changed — el home se vuelve la central de acciones (y "Hoy" pasa a "Inicio")

Rediseño del home a partir del "critical roadmap" de Roberto (clasificar cada
acción: one-time / recurrente / contextual) + los datos de 25 usuarios reales:
el fit check tenía 3 usos ajenos en 2 meses viviendo en jerarquía fantasma, el
40% del clóset entró por el carrete A PESAR de estar enterrado en drawers, y el
avatar (one-time) gastaba la posición #1 del checklist. La pirámide estaba
invertida. Design doc con 2 rondas adversariales (15 issues):
`~/.gstack/projects/stailist/robertocoste-main-design-20260811-home.md`.

└ **Cuatro zonas que calcan la taxonomía**: (1) *tu día* — el look de hoy + la
  fila de looks PLANEADOS por estrenar ("mañana · Elegancia Nocturna", tap y lo
  ves) — cero migraciones, lee `planned_for`; (2) *las recurrentes*, siempre a
  un tap — **el fit check protagonista** ("¿me veo *bien* hoy?" — sube del
  último renglón fantasma a tile dominante), añadir prendas, planear otro día;
  (3) *lo contextual* — la card única de siempre, que ya NO se apaga cuando hay
  look listo ("¿te lo pusiste ayer?" es justo más valiosa al volver con look);
  (4) *qué sigue* — checklist v2: estilo → silueta → cápsula. **Salen avatar**
  (su empujón vive donde tiene contexto: el CTA del try-on) **y prendas** (el
  tile permanente la reemplaza).

└ **La tab "Hoy" ahora es "Inicio"** (móvil y desktop): desde que se planean
  looks para otros días, el nombre mentía. Las rutas no cambian. Los hints
  se reescribieron (el "dime qué traes hoy y te armo el look" describía el
  trabajo viejo de la pantalla).

└ **Gate pre-registrado**: si con jerarquía protagonista el fit check no llega
  a ≥3 usuarias distintas de Roberto en 2 semanas, el problema no era
  visibilidad — se reevalúa la acción, no se empuja más.

## [0.2.220.0] - 2026-08-11

### Fixed — el PRIMER look de quien trabaja salía con el motor adivinando

└ Hueco viejo (no de ayer): el wow —el primer look, el del onboarding— se
  saltaba el paso del detalle junto con el del plan. Quien elegía "trabajo"
  como objetivo recibía su primer look **sin que nadie le preguntara su código
  de vestimenta**, o sea con el motor adivinando si su oficina es de traje o de
  tenis. Y ese look es justo el que decide si la persona se queda. El backend
  siempre estuvo listo (`/api/generate` ya persistía `work_dress_code`); lo que
  faltaba era la pregunta. Roberto, al verlo: *"me extraña que no esté"*.

└ **La máquina de pasos sale del componente** a `lib/wizard-pasos.ts`, como
  función pura con 9 casos probados. El hueco había vivido meses escondido en
  una condición booleana inline — ahí no se ve y no se prueba. Uno de los casos
  blinda una trampa sutil que casi entra en este mismo fix: si el cálculo usara
  el código de vestimenta *efectivo* en vez del *guardado*, tocar una opción
  borraría el paso donde estás parado y el wizard saltaría solo.

## [0.2.219.0] - 2026-08-10

### Fixed — el permiso de ubicación tiene TRES finales, y el tercero era mudo

└ Lo que vivió Roberto: tocar "aquí, donde estoy" y recibir "no pude leer tu
  ubicación" sin que nadie preguntara nada. La causa: cuando el navegador ya
  tiene la ubicación BLOQUEADA para el sitio (un "no permitir" viejo — muy
  probablemente del bug de los 5 segundos), el prompt no vuelve a salir jamás;
  ningún sitio web puede re-abrirlo. Ahora se distingue y se dice:
  · permiso sin decidir → el prompt sale en el tap + "leyendo tu ubicación…"
  · bloqueado → "tu navegador tiene la ubicación bloqueada para stailist —
    actívala en sus ajustes, o dime tú el clima" (en el tap Y en el paso del
    clima, que abre el listado manual con esa explicación)
  · fallo real (sin señal) → "no pude leerla — dime tú".
  Verificado contra un navegador con el permiso realmente en "denied".

## [0.2.218.0] - 2026-08-10

### Fixed — la ubicación perdía la carrera contra el prompt de permisos

└ **El bug que vivió Roberto**: "aquí, donde estoy" pedía la ubicación con un
  timeout de 5 segundos — y el prompt de permisos del teléfono tarda lo que
  tarde la persona en leerlo. Aunque dijeras que sí, la app ya se había
  rendido y te volvía a preguntar el clima a mano. Ahora el timeout es
  generoso (30s) y el botón confirma en el momento: "listo — ya sé dónde".

### Changed — cuarta pasada del wizard, del feedback en vivo

└ **La fuente del clima, a la vista**: "20°" a secas se leía como adivinanza.
  Pronóstico real → "pronóstico de Open-Meteo"; fuera del horizonte → "no hay
  pronóstico tan lejos — es el clima típico de estas fechas". Explicar, no
  disfrazar.

└ **El paraguas dice su porqué real**: "decide si tu capa de arriba tiene que
  aguantar agua" — el "te suelto la mano" no lo entendía nadie.

└ **"Otro día" abre un calendario de verdad**: rejilla mensual con encabezados
  (D L M M J V S), hoy marcado, el horizonte tocable y el resto del mes
  apagado — la sábana de chips "se veía horrible" (cierto).

└ **Empujar a compartir ubicación**: sin coords, el paso del clima ofrece UN
  camino principal ("compartir mi ubicación" — resuelve y muestra ahí mismo)
  y la salida explícita ("prefiero decirte yo") que abre el listado manual.
  Dos opciones del mismo peso invitaban a la flojera de contestar a mano.

## [0.2.217.0] - 2026-08-10

### Changed — el wizard deja de sonar a máquina

Tercera pasada del día sobre el wizard, del feedback de Roberto: *"se siente
copy-paste... debería sentirse más personalizado por opción"* + *"yo pondría
hoy / mañana / otro día"* + *"me das la conclusión ya"*.

└ **El detalle es de CADA plan, no una plantilla.** Cada evento del catálogo
  trae su propio copy ("la cena es donde más se nota si te arreglaste...",
  "aquí manda la invitación...") y SOLO las formalidades que le aplican —
  ofrecer esmoquin para una cena con amigos delataba a la máquina. Con test
  del invariante (el default y su subida de noche siempre están entre las
  opciones ofrecidas).

└ **"¿Qué día?" en tres opciones**: hoy · mañana · otro día… — y solo "otro
  día" despliega la rejilla completa (wrap, sin scroll horizontal).

└ **"¿Dónde?" explícito**: "aquí, donde estoy — leo tu clima yo" (el tap pide
  el permiso de ubicación, no un prompt sorpresa) / "en otra ciudad — dime
  cuál y saco el clima". Y el paso del clima se volvió LA CONCLUSIÓN: "20° ·
  lluvia — así se ve el jueves 13 en Cuernavaca", paraguas si llueve, y el
  cuestionario de bandas escondido tras "¿no va? corrígeme". Preguntar lo que
  la app ya sabe era la fricción; sin coords, el flujo manual sigue intacto.

## [0.2.216.0] - 2026-08-10

### Changed — el wizard se splitea: una pregunta por pantalla

Feedback de Roberto sobre la 0.2.215.0, a minutos de shippeada: *"son
bastantes acciones las que estás pidiendo en la misma pantalla… deberíamos
splitear"*. Tenía razón — el paso 1 apilaba plan + fecha + formalidad +
cuestionario de trabajo + campo abierto en un long scroll.

└ **Pasos dinámicos: plan → detalle → cuándo → clima.** El "detalle" (la
  formalidad del evento con su default pre-marcado, o la calibración de
  trabajo) es su propio paso y **solo existe si hay algo que acotar** — la
  barra de progreso se adapta (día normal = 3 pasos, boda = 4). La calibración
  de trabajo sigue siendo one-time y ya era editable en /perfil/trabajo.

└ **"¿Cuándo es?" — fecha y día/noche son la misma pregunta.** Un solo paso:
  qué día (hoy default) + de día/de noche + **"en tu ciudad ▾"** para el caso
  Irapuato (la comida del viernes es en OTRA ciudad): se teclea la ciudad, se
  geocodifica con la pieza del modo Viaje, y el pronóstico sale de ahí — sin
  pedir permiso de ubicación.

└ **El clima deja de preguntar lo que la app ya sabe.** Con ciudad dicha (o
  permiso de ubicación ya dado), el último paso llega CONTESTADO: "así estará
  el clima — 21° · lluvia, así se ve el viernes 14 en Irapuato — ajusta abajo
  si no va". Bandas y lluvia pre-marcadas, editables; si no tocas nada viaja el
  clima leído exacto (21°), no la banda redondeada. Sin coords: el flujo manual
  de siempre. Verificado e2e: boda→vie 14→Irapuato generó con 21°·lluvia reales.

## [0.2.215.0] - 2026-08-10

### Added — el wizard habla en planes, y ya puedes pedir un look por adelantado

└ **El paso 1 dejó de clasificar.** "¿Qué plan tienes?" con los planes a la
  vista: 2 cards cotidianas (un día normal, trabajo) + los planes sociales del
  catálogo como chips (cena, cita, comida familiar, comida de trabajo, fiesta,
  boda; graduación y funeral tras "otro…" — "¿qué tantas veces vas a un
  funeral?"). Antes una cena obligaba a decidir si "contaba como un evento"
  para llegar, dos niveles adentro, al catálogo que sí la entendía. Elegir un
  chip resuelve todo de un tap (formalidad default + "cambiar", como siempre).
  "Refrescar" salió del wizard (tarea #14: nadie entendía qué prometía); los
  perfiles que lo traían guardado caen a "un día normal".

└ **"Para hoy ▾" — la fecha como suposición editable.** Tocarla abre una lista
  de días (hasta ~16, el horizonte del pronóstico). "El sábado tengo una cena"
  por fin se puede pedir el miércoles: el look se genera con el PRONÓSTICO de
  ese día (getWeatherForDates, la pieza del modo Viaje), se guarda colgado a su
  fecha (`planned_for`, migración 0131) y **ese día amanece siendo tu look del
  día** — sin generar ni pagar nada nuevo. La vista lo dice honesto: "el
  miércoles 12", no "hoy". Verificado e2e: cena→mañana y boda→mié 12 generados,
  y la promoción del día D probada contra la base.

└ **El campo abierto invita al dictado** ("escríbelo o díctalo…"): el micrófono
  del teclado ya dictaba ahí gratis — solo faltaba decirlo. Sin botón de mic
  propio (un mic que no graba es una mentira visual). Gates pre-registrados en
  events: `plan_libre` (¿se usa el campo? → parser) y `planned_for` (¿la gente
  planea? → agenda visible).

### Fixed — dos quirks que el rediseño destapó

└ **El look del día rotaba a las 6pm de CDMX**: `look_date` se calculaba con el
  reloj UTC del servidor. Ahora la fecha local del dispositivo viaja en el
  request y manda; la primera pintura del server lee por rango (utc ± 1 día).
  Residuo aceptado: cerca de medianoche la primera pintura puede traer el look
  de ayer un momento. "Ponérmelo" del historial también manda su fecha local.

└ **"Tu clóset no alcanza" moría en silencio**: el veredicto de alcance corría
  en background (after()) y su respuesta se perdía en el vacío — el placeholder
  quedaba "generando" hasta el timeout de 150s. Ahora el veredicto se escribe
  al placeholder y el polling lo traduce a su pantalla con la lista de lo que
  falta. (Verificado por código y tipos; el clóset del QA sí alcanzó para
  ejercitarlo e2e.)

## [0.2.214.0] - 2026-08-10

### Fixed — confirmar las prendas te devolvía al veredicto

Roberto: *"después de que le doy click al CTA… me regresa a la imagen de mi look con los consejos, y le tengo que picar nuevamente"*.

**Faltaba un estado en el mapeo del wizard.** El flujo interno es `elegir → guardando → hecho → dibujando`, y `hecho` —el momento justo después de guardar— no estaba en la lista: caía al `: 1` por defecto y devolvía al paso 1. Peor todavía, el botón de "dibujarlas ahora" seguía existiendo pero enterrado al fondo de una pantalla que ya no era la suya, así que el flujo parecía haberse tragado la acción.

**Y el segundo clic desaparece.** Guardar y dibujar eran dos decisiones separadas —diseño mío— y Roberto lo leyó como falta de respuesta (*"o que se procese la acción"*). Tiene razón: al confirmar "sí, son mías" ya diste el permiso. El dibujo arranca solo al terminar de guardar, con guarda por ids contra el doble arranque, y el CTA del paso 2 pasa a declarar el trabajo entero: **"sumar y dibujar 3 · ~54s"** en vez de sólo "sumar al clóset". El botón manual se queda como red por si el arranque no prende.

Verificado en el navegador con foto real: paso 1 → 2 → 3 sin rebotes, y las fichas dibujadas a los ~16s sin tocar nada más.

## [0.2.213.0] - 2026-08-10

### Fixed — el espejo era barbero: elogio hueco y consejo vacío

Roberto, viendo su veredicto: *"siento está muy barbero el feedback"*. Medido sobre las **17 lecturas reales** de la base, no sobre esa captura:

| | |
|---|---|
| lecturas | 17 |
| **"así como estás, sales" como consejo COMPLETO** | **7 (41%)** — y las últimas 5, seguidas |
| con superlativo genérico ("de lujo", "perfecto"…) | 5 |

O sea que la fila de "mi consejo" no entregaba nada casi la mitad de las veces, y la de colores decía cosas que valdrían para cualquier outfit.

**La causa era mi propio prompt**, que lo pedía sin querer: *"Siempre hay algo bien en un outfit"* + *"si el look está bien, dilo y ya"*. El razonamiento de esa regla sigue en pie —inventar un defecto para parecer útil es peor, y una nota diaria a alguien inseguro es otro producto— así que la corrección **no es volverlo crítico**, es otra:

- **La prueba del elogio**: si la misma frase serviría para otro outfit, no sirve para éste. Lista explícita de frases prohibidas por vacías ("de lujo", "impecable", "te queda muy bien"…) y la obligación de nombrar la decisión concreta que funciona y por qué. *"El blanco junto a tu cara te levanta la piel"* es comprobable; *"te queda de lujo"* no.
- **El consejo nunca se queda en blanco con buenos modales**: si de verdad no hay nada que tocar, el hueco se usa para algo utilizable — hasta dónde sirve el look, qué NO tocarle y por qué, o cómo llevarlo mejor. Información, no un piropo más.

`ESPEJO_VERSION` a v3.

**Medido pareado sobre las MISMAS 5 fotos** (las guardadas en `outfits.photo_path`, mismo contexto, v2 contra v3):

| | v2 | v3 |
|---|---|---|
| consejos vacíos ("así como estás, sales") | 4 de 5 | **0** |
| superlativos huecos | 2 de 5 | **0** |

Y el cambio es de contenido, no de tono. Sobre la misma foto del traje: v2 decía *"te quedan de lujo… limpio y con carácter"* + *"así como estás, sales"*; v3 dice *"el blanco de la camisa pegado al cuello te limpia la cara, y el rojo de la corbata…"* + *"el nudo está un poco flojo, ajústalo hacia arriba… si vas a estar afuera, lleva algo para la llovizna"*. La misma amiga, mirando de verdad.

## [0.2.212.0] - 2026-08-09

### Fixed — el QA del espejo: el veredicto se saltaba solo, y dos botones negros

Roberto pidió que hiciera yo el QA del flujo nuevo en vez de entregarlo sin ver. Salieron **tres cosas**, y una era grave.

**1. El veredicto duraba lo que una petición.** `pasoWizard` salía del estado de la búsqueda de prendas, así que en cuanto ésta terminaba —unos segundos— la pantalla saltaba sola a "¿son tuyas?" y se llevaba por delante justo lo que la persona vino a leer. **Así es como lo descubrí: la captura del paso 1 no se podía tomar porque el paso 1 no duraba.** Ahora avanza sólo cuando ella lo pide, con el CTA que el handoff pedía: *"vi N prendas que no tienes →"*.

**2. Dos botones negros apilados** en el veredicto: el CTA nuevo y el "gracias" de siempre, los dos sólidos. "gracias" es sólido sólo cuando es la única acción —el veredicto sin prendas que ofrecer, donde cerrar es a lo que viniste—; con el CTA presente baja a *"terminar aquí"* discreto.

**3. Y el hallazgo de método**: los errores de parseo del dev server no se ven en `npm run build`. El espejo estuvo un rato sin renderizar —`</Capa>` huérfano de una edición a medias— mientras `tsc`, `build` y los 818 tests pasaban en verde, porque el build corría sobre el archivo ya arreglado y el dev server servía el roto. Pasé varias corridas culpando al arnés de Playwright. La consola del navegador lo dijo en una línea.

Verificado con la pantalla delante: hero a sangre con la foto, *"TE VEO / Básico bien hecho"* en serif itálica sobre el gradiente, filas hairline de colores y consejo, *"ya quedó en tu diario"*, y un solo botón fuerte.

## [0.2.211.0] - 2026-08-09

### Changed — el veredicto del espejo, como lo pedía el handoff

Corrección de rumbo. En 0.2.210.0 partí el espejo en tres pasos y describí lo que faltaba como "motion" — pero lo que faltaba era **la pantalla 2 entera**, que no construí: el handoff propone un hero a sangre con el veredicto encima y tres filas hairline, y yo dejé la disposición vieja (foto en tarjeta + párrafos sueltos) sólo repartida en pasos. Roberto lo señaló: *"no me quedó claro tu rechazo"*. No hubo rechazo, hubo omisión mal etiquetada.

Ahora sí: **hero de 46dvh a sangre** con la foto (`object-position 50% 18%`), gradiente inferior, rótulo del paso y cierre sobre la imagen, y el nombre del look en serif itálica sobre el gradiente. Debajo, **tres filas hairline** con icono — tus colores · el clima de hoy · mi consejo — en vez de cuatro bloques con cuatro tratamientos distintos. El `resumen` sale de esta pantalla ("nunca un párrafo que describa la prenda: ya es su foto"); el campo sigue vivo porque nombra la entrada del diario.

**Lo que el handoff pide y no existe**: la línea del hero se ejemplifica como un juicio (*"elegante sin que el color haga el trabajo"*) y ese dato no está en la lectura — los tres campos de opinión son justamente las tres filas. Se usa `titulo`, que ya se genera para el diario. Pedirle un campo más al modelo es lo que aquí no se hace a la ligera: añadir un campo al schema de un lector movió otras lecturas con z = 3.05 (medido sobre 425 prendas). Si el juicio de una línea vale la pena, se mide antes.

**SIN VERIFICACIÓN VISUAL.** Compila, tipa y pasa los 818 tests, pero el arnés de Playwright dejó de poder abrir el espejo tras varias corridas y no llegué a ver esta pantalla renderizada. Queda a revisión de Roberto antes de darla por buena — por eso no se deploya con este commit.

## [0.2.210.0] - 2026-08-09

### Changed — el espejo deja de ser un scroll largo y pasa a wizard de 3 pasos

Handoff `te_veo`. Roberto: la pantalla *"se sentía muy saturada y largas"*. Y lo era: el veredicto, la foto grande, las tres filas, las tarjetas de prenda **y** la rejilla de dibujos vivían en el mismo scroll — al llegar a confirmar prendas seguías arrastrando todo lo de arriba.

No cambia la máquina de estados, sólo **qué se pinta a la vez**: rótulo persistente *"paso N de 3 · nombre"*, y el veredicto (con su foto) se retira en cuanto empieza el trabajo de prendas. Mismo movimiento y misma cabecera que el carrete.

**El paso 3 se queda EXACTAMENTE como está**, por decisión de Roberto revisando el handoff — y por una razón que salió al comparar: el espejo ya tiene *"rehacer · no es mía"* por prenda, que es justo lo que el handoff pedía para "salió mal" (*"no descarta la prenda: reintenta el dibujo"*). Ni la propuesta de CD ni el carrete lo tienen — allá "salió mal" tira el render. En ese punto el espejo va por delante de los dos; copiarlos sería retroceder.

**Un defecto que sólo se vio al partir la pantalla**: abajo, *"gracias"* era el botón negro y *"sumar N al clóset"* el de contorno. En el veredicto está bien —cerrar **es** la acción principal, ya tienes lo que veniste a buscar—, pero en los pasos 2 y 3 la pantalla entera es sumar prendas y el botón más fuerte invitaba a abandonar el paso en curso. Fuera del paso 1, "sumar" pasa a sólido y la salida a *"terminar aquí"* discreto.

**Pendiente de decisión**: la línea de escaneo del loading (animación nueva, necesita token de motion) queda fuera hasta ver cómo se siente el resto. El explainer de primera vez y los motion del veredicto que retienen el CTA ~1.9s también quedan fuera — el flujo existe para gente con prisa.

## [0.2.209.0] - 2026-08-09

### Fixed — el terracota vetado sale del onboarding, y dos hex huérfanos van al token

Roberto, sobre cómo trabajo: *"cuando sea que te pongo un color que no va con el DS, tú dime y proponme algo en su lugar"*. Justo: en la versión anterior señalé el terracota y le devolví la decisión sin traer el reemplazo — eso es dejarle a él un trabajo que es mío.

**El cálido de la demo de colorimetría pasa a vino `#7d2b3d`.** Era terracota `#b6532f`, de la familia vetada, heredado del diseño anterior (`#c9563f`, comentado literalmente *"// terracota"*) y mantenido por el handoff: llevaba semanas de contrabando dentro de una pantalla del onboarding. Vino y no otro cálido por tres razones, escritas en el código: es inequívocamente ropa; rima con lo que el test **entrega** (`#8e1f3a` ya sale en las muestras de "tu paleta", tres bloques más abajo); y los otros candidatos fallaban — el café `#6f4a35` es seguro pero tan apagado que la demo deja de demostrar, y el oliva dorado `#8d6a2f` roza justo la familia vetada.

**Barrido de hex sueltos** en `app/` y `components/`: casi todos los que aparecían resultaron ser comentarios explicando decisiones, no color real. Los dos genuinos eran el mismo: `#E5E1DD` como relleno de una prenda sin imagen ni color, repetido en Hoy e Historial — un hex a un punto de `--c-line` (#e4e3e0) que nadie iba a mantener sincronizado. Va al token: es un hueco de la UI, no el color de una prenda.

## [0.2.208.0] - 2026-08-09

### Fixed — la portada de colorimetría parecía una pregunta, y dejaba contestarla

Handoff de diseño `colorimetria_intro` v2. Su premisa —que el par ilumina/apaga se leía como una pregunta más del onboarding— **está verificada por accidente**: mi propio recorrido automatizado del onboarding se atoró justo ahí, clicando "TE ILUMINA" y "TE APAGA" como si fueran las opciones a responder, y se quedó dando vueltas en la portada sin llegar al test.

Y era peor que parecerlo: los dos campos tenían `onClick` y tocarlos **invertía cuál favorece**. Se podía "contestar" que el frío te enciende — enseñando lo contrario de la verdad, porque cuál te favorece es un hecho sobre ti, no una elección.

Ahora el veredicto viene dado (✓ TE ENCIENDE / ✗ TE APAGA), la leyenda declara que es un ejemplo (*"es la misma persona — solo cambia el color de al lado"*) y **la única acción de la pantalla es el CTA**. Medido: dos tocables en total, el CTA y "ahora no".

**Dos correcciones que el handoff trae y verifiqué antes de aceptar:**

- **"cinco preguntas" era mentira.** Son seis (venas, sol, cabello, ojos, metal, cumplidos) — lo mismo que midió el recorrido de QA. El copy ya dice seis.
- **"tu metal" sí se entrega.** `metalForSeason` se pinta en el reveal, así que la promesa de las tres filas es comprobable y no marketing.

Las tiras de "familias de color" se van: explicaban un concepto en vez de vender el resultado. Y sobraba un lead: la pantalla arrastraba el párrafo serif del diseño anterior *y* el nuevo, dos leads apilados.

**Pendiente de tu decisión**: el tono cálido de la demo es terracota (`#b6532f`), y ámbar/terracota/naranja está vetado en la identidad. Viene heredado del diseño anterior (`#c9563f`, comentado *"// terracota"*), no lo introdujo el handoff. Queda señalado en el código; cambiarlo por un cálido fuera de esa familia es una línea.

**Lo que no se hizo**: el cross-fade lento entre las dos luces (marcado "opcional" en el handoff) — es una animación nueva y el DS obliga a preguntar antes de inventarla. Y cabe exacto en 390×844, pero **se desborda 126px en un iPhone SE (375×667)**: ahí hay que bajar para llegar al CTA. El handoff sólo contempla el tamaño grande.

## [0.2.207.0] - 2026-08-09

### Changed — el espejo pasa a pantalla completa

Decisión de Roberto, **contra mi recomendación** — queda escrito en el código porque el encuadre del módulo empuja al revés y conviene saber que se eligió a sabiendas. Mi objeción: el espejo es *"estoy vestida y salgo con prisa"*, y una hoja que se desliza y se va encaja con eso. Su argumento, que es bueno: el carrete ya es pantalla completa, y dos flujos que confirman prendas con **la misma tarjeta** no deberían vivir en dos registros distintos.

Lo que gana de verdad, y esto sí es objetivo: el paso de confirmar prendas es largo —una tarjeta por prenda, con chips y editores— y en una hoja con `max-h: 92dvh` eso era scroll dentro de scroll, exactamente lo que se arregló en el carrete hace dos versiones. Ahora las dos pantallas con trabajo dentro (recortar por acompañada, y mirar/confirmar) usan el mismo contenedor: pantalla completa, scroll propio, pie fuera del scroll.

**El error se queda como hoja**, y no por descuido: es un aviso de una línea con un botón. Pantalla completa para decir *"no pude leer la foto"* convierte un tropiezo en un acontecimiento.

Verificado en el navegador con foto real: la capa cuelga de `BODY`, ocupa 0→844, sin `items-end`, y el veredicto se lee entero con las prendas debajo.

## [0.2.206.0] - 2026-08-09

### Changed — las capas del espejo también nacen portadas

Preventivo, no reparador — y la distinción importa: **medido, el espejo NO estaba confinado**. Se monta desde el home de Hoy y no tiene ni un ancestro con transform, así que sus tres capas a pantalla completa se dibujaban bien.

Van portadas igual porque el mismo patrón explotó **dos veces en dos días** por la misma causa: el recortador dentro de la hoja del carrete, y el wizard de carga dentro del drawer de la tab bar. Un `fixed inset-0` se resuelve contra el ancestro transformado más cercano, y basta con mover el botón de "¿me veo bien?" al drawer —el sitio natural para una acción diaria— para reproducir el bug exacto. Verificado tras el cambio: la capa cuelga de `BODY` y ocupa el viewport entero.

La regla del proyecto queda escrita en el código: **toda capa a pantalla completa nace portada al `body`**.

## [0.2.205.0] - 2026-08-09

### Fixed — el wizard de carga salía "metido abajo" al abrirlo desde la tab bar

Roberto lo fotografió en su teléfono: el paso 1 del wizard asomando en una franja bajo su look, en vez de cubrir la pantalla.

Es la **misma lección del recortador, un día después**. El flujo de carga se monta desde cuatro lugares, y uno —el drawer de "más"— es hijo de la tab bar, que lleva un `translate`. Un ancestro con transform se vuelve el bloque contenedor de los `fixed` de sus hijos, así que el `fixed inset-0` del wizard se resolvía contra la caja de la barra. Ya estaba escrito en la memoria del proyecto (*"el translate de la tab bar confina los fixed de sus hijos"* — el bug del drawer que no cerraba); el Overlay nuevo de ayer no se protegió.

**Portado al `body` con `createPortal`**, igual que el recortador: da igual quién lo monte. El error del modo headless va por el mismo portal — mismo hueco en miniatura. Verificado midiendo: el overlay cuelga de `BODY` y ocupa 0,0 → 390×844, el viewport exacto.

## [0.2.204.0] - 2026-08-09

### Added — el cierre de la carga y el conjunto que contesta (tanda 3)

**La pantalla de "listo".** Antes el flujo se esfumaba a idle y el clóset aparecía cambiado sin que nadie dijera qué pasó. Ahora: anillo ✓, "+N a tu clóset", las miniaturas de lo que entró —las piezas de un conjunto con su subrayado— y, si ataste un traje, la frase que lo dice. CTA único: "ver mi clóset".

**El badge de conjunto contesta.** Ya existía como etiqueta muerta; ahora tocarlo resalta a sus compañeras (anillo, ~1.6s) y un toast nombra al par: *"saco azul marino + pantalón azul marino"*. El tap en el resto del tile sigue abriendo la ficha.

### Fixed — dos bugs que la propia prueba destapó

**El guardado mataba su propia pantalla de cierre.** El flujo de carga vive dentro del bloque de clóset-vacío, que el servidor QUITA en cuanto tienes fotos propias — y `addPhotoItems` revalida `/closet` desde el servidor. Resultado: el primer guardado real de un usuario nuevo desmontaba el bloque con el wizard adentro, y el "listo" moría en el mismo frame en que nacía (verificado: la base pasó de 15 a 17 prendas y la pantalla nunca existió). El bloque ahora queda **montado pero oculto**: no pinta nada, pero sus flujos viven hasta terminar. El mismo desmonte silencioso mataba el aviso del tope de 60 prendas.

**Los hints ya no disparan sobre un target tapado.** Al sobrevivir el "listo", el tip de *"desde aquí le sumas más ropa"* salió ENCIMA del cierre — atenuando un flujo vivo para señalar un botón que ni se veía ni se podía tocar. Ahora el coach-mark comprueba con `elementFromPoint` quién está de verdad arriba: si su target está bajo una capa, cede el turno sin marcarse visto, y vuelve en la próxima visita con la pantalla despejada. Vale para cualquier hint frente a cualquier overlay, no sólo este caso.

Verificado de punta a punta en el navegador: subir la foto del traje → chips → atar → generar renders → validar → guardar → pantalla de listo con el conjunto nombrado → clóset → tap al badge → anillo + toast → se apaga solo.

## [0.2.203.0] - 2026-08-09

### Changed — el "leyendo tus fotos" enseña su trabajo

Tanda 2 del handoff de la carga. Antes era un spinner con "2/3 fotos"; ahora cada foto lleva su **palomita** al terminar y un spinner encima mientras se lee, la **barra** avanza, y los nombres leídos van cayendo en vivo bajo *"encontré hasta ahora"* — la espera se vuelve el avance de la pantalla siguiente. Verificado en el navegador a media carga: "1 de 3 fotos · Saco azul marino · Pantalón azul marino" con la primera foto palomeada y las otras dos girando.

**La "línea de escaneo" del handoff no está, a propósito**: sería una animación nueva y el DS obliga a preguntar antes de inventar una. El spinner sobre la foto pendiente —patrón que ya existe en todo el proyecto— comunica lo mismo.

El paso de "generando" no se tocó: ya cumplía (grid que se llena prenda por prenda, contador).

## [0.2.202.0] - 2026-08-09

### Changed — confirmar prendas: chips tocables y el traje que se ve atado

Segunda y tercera pieza del handoff de la carga (la primera fue el duplicado lado a lado, 0.2.201.0).

**Chips tocables.** La tarjeta de confirmar ya no se abre entera. Antes el carrete pintaba el formulario completo por prenda —siete secciones siempre visibles— y el espejo lo escondía todo tras un "afinar" que también lo abría entero; las dos formas fallaban igual: para corregir UN campo había que atravesar seis sanos. Ahora cada prenda es una fila con chips que **dicen el valor actual** (tipo · color con su punto · formalidad · "+ más" punteado) y tocar uno abre SOLO su editor. En tipo, color y formalidad **elegir cierra** — la corrección típica es un tap. En "+ más" (cómo le queda, largo, material, patrón, marca y talla) cierra el botón "listo", porque son varios campos opcionales y cerrarse al primero obligaría a reabrir por cada uno.

Los campos que el modelo marcó inseguros llevan **borde warning en su chip**, y el primero arranca con su editor abierto — sustituye al viejo "se abre entera cuando hay algo dudoso", que enterraba lo dudoso entre lo sano. Apagada la prenda: nombre tachado y chips fuera.

**El traje se ve atado.** El modelo de conjunto ya existía (`attrs.conjunto`, 12 prendas en prod); lo que no existía era VERLO — atabas el traje con la casilla y las dos tarjetas seguían pintadas como prendas sin relación. Ahora las piezas del mismo conjunto viven en un contenedor con cabecera ("mismo traje · N piezas") y **"separar"**. Separar solo quita la relación y es reversible: la pregunta de "¿son un traje?" vuelve a aparecer, que es el "volver a unir".

**Divergencia del handoff, deliberada**: el handoff detecta el conjunto solo ("misma tela en la misma foto, las dejo juntas"); aquí se sigue PREGUNTANDO. `lib/par-de-traje.ts` tiene escrito el porqué — la visión no distingue "misma tela" con fiabilidad, y solo el dueño sabe si son traje. La pregunta cuesta un tap; un auto-atado equivocado cuesta un conjunto falso que el motor respeta.

Verificado en el navegador con una foto compuesta (blazer + chinos del propio handoff): la visión los leyó como saco + pantalón casual-formal y la pregunta NO salió (correcto: chinos no son traje); corrigiendo la formalidad a "Formal" **vía el propio chip**, la pregunta apareció, atar pintó el contenedor, y separar la trajo de vuelta.

## [0.2.201.0] - 2026-08-09

### Changed — el duplicado se decide viendo las dos fotos, no adivinando

Primera pieza del handoff de diseño de la carga. Antes el aviso de "creo que ya la tienes" era una tira con una miniatura de 40×32 **recortada** y un solo botón, "no sumarla". Dos problemas: comparar una foto recortada induce error —el recorte esconde justo el detalle que distingue una camisa de otra— y "no sumarla" es media decisión, dice qué NO hacer y no qué sí.

Ahora las dos imágenes van **completas y del mismo alto** (`object-contain`, nunca crop), rotuladas *EN TU FOTO* / *YA EN TU CLÓSET*, con la pregunta y **dos botones en el mismo bloque**. Resuelto, colapsa a una línea con ✓.

**La regla de datos se implementó sin destruir nada.** El handoff pedía que "es la misma" reemplazara la imagen de catálogo por la foto real. Al ir a hacerlo apareció que en `pickItemImage` **la imagen del arquetipo gana sobre todo**, así que para que mande la foto habría que romper el vínculo al catálogo — irreversible, y un "es la misma" mal picado dejaría la prenda sin ficha para siempre. En vez de eso, una bandera (`attrs.preferir_foto`) invierte la prioridad: `archetype_id` sigue intacto y deshacer es quitar la bandera.

La decisión se **apunta y se aplica al guardar**, no al picar: en el paso de confirmar la foto todavía no está subida, así que antes no hay a qué apuntar — y nada debe escribirse en el clóset hasta que se confirme la pantalla entera.

**Sobre el token `arena` (#efeae0) del handoff**: no se agregó. El bloque usa `accent-soft`, que ya existe, y la señal de atención la da un filete `warning` — el mismo recurso del veredicto del juez del avatar. No se inventa un token para un aviso.

## [0.2.200.0] - 2026-08-09

### Changed — el carrete deja de ser un drawer y pasa a ser una pantalla

Lo propuso Roberto viendo la hoja de *"¿Cuáles son tuyas?"* montada encima de su look: *"igual sería mejor que no se viera como drawer sino como su propia pantalla"*. Tenía razón, y el argumento de fondo es que **lo que vivía dentro de esa hoja no era una hoja: era un wizard de cinco estados** (explainer → revisar → analizando → confirmar → guardando), con N prendas × 3 decisiones y scroll. Una hoja promete "corto y desechable", que es justo lo contrario del momento en que se construye tu clóset.

Y el proyecto ya tenía el patrón correcto: el **wizard de avatar** es pantalla completa con "paso 1 de 3". Dos tareas del mismo tipo estaban en dos registros, y la que vivía en la hoja era la más larga de las dos. Ahora comparten lenguaje: barra de progreso, "paso N de 3" y botón atrás.

Lo que se arregla de paso, todo visible en su captura:

- **la franja de la pantalla de atrás asomando arriba** —un *"hoy Traje marino de gala"* cortado a la mitad— que no daba contexto sino ruido;
- **el scroll dentro de scroll**;
- **el pie pegajoso rebanando las tarjetas**: era `sticky bottom-0` DENTRO del área con scroll, con 4px de separación y fondo opaco. Ahora vive fuera del scroll, con su hairline. Medido: el área que hace scroll termina en 767px y el pie empieza en 767px — se tocan, no se pisan.

**Lo que no cambió, a propósito**: el menú de entrada (*varias de golpe · la biblioteca · una prenda*) sigue siendo una hoja, porque un menú sí es del tamaño de una hoja. Lo que se volvió pantalla es el wizard. Y se puede seguir saliendo en cualquier momento sin perder lo hecho, que era lo bueno del drawer.

**El costo, dicho**: en los pasos cortos —"revisa tus fotos" con dos fotos— ahora sobra pantalla, porque la hoja se encogía al contenido y una pantalla mide lo que mide. El loader se centra (`my-auto`) para no quedar pegado arriba; los pasos con pocas tarjetas quedan pendientes de pulir.

## [0.2.199.0] - 2026-08-09

### Fixed — el recortador salía DEBAJO de la hoja que lo abría

Roberto lo fotografió probando el multiupload: la hoja de *"revisa tus fotos"* y, asomando por abajo, la barra del recortador (*"cancelar · recorta a tu prenda · usar"*) con su tira de fotos. Dos capas a pantalla completa visibles a la vez, y el recortador inservible.

**La causa, doble.** `ImageCrop` se renderizaba DENTRO de la hoja, y ambos pedían `z-50`: un descendiente no puede pintarse por encima del contexto de apilamiento de su ancestro por mucho que empate el z-index. Y encima la hoja lleva una animación con `transform`, que mientras corre se convierte en el bloque contenedor de los `fixed` de sus hijos y encierra al recortador dentro de la caja de la hoja. Es la misma lección que ya costó el drawer que no cerraba.

**El arreglo va en el componente, no en los tres sitios que lo usan**: `ImageCrop` se porta a sí mismo al `<body>`, así deja de depender de dónde lo monten y quien añada un cuarto uso no tiene que enterarse. Sube a `z-[75]`, que es la grada correcta — el proyecto apila 50 para hojas normales, 60/70 para las de pantalla completa (viaje, try-on, cartera) y 80 para los hints; el recortador siempre se abre desde una hoja que sigue viva detrás, así que tiene que ganarles a todas.

Verificado reproduciendo el flujo: el recortador cuelga de `BODY`, ocupa los 390×844 completos, y el hit-test en cuatro puntos de la pantalla —arriba, centro, abajo y esquina— devuelve el recortador en los cuatro.

## [0.2.198.0] - 2026-08-09

### Fixed — el mazo del swipe arrancaba con seis cartas del mismo palo

Roberto insistió en algo que yo había descartado: que las primeras cartas se sienten todas iguales. Tenía razón, y medido es peor de lo que él lo planteó.

Las **seis primeras** —minimalista, casual sin esfuerzo, clásico elegante, preppy, sastre, smart casual— son todas del cluster pulido/clásico. Y **el mazo no se baraja**: ese arranque monótono era idéntico para todo el mundo, siempre. Las polarizantes vivían al fondo (y2k 23, gorpcore 24, coquette 24) y **`de-salir` era la 27 de 27** — la última. Esa carta se añadió el 2026-07-31 justamente porque Tatiana señaló que faltaba el eje "marca la silueta": el parche al hueco estaba puesto donde menos se ve, y quien abandonaba a media tanda no lo veía nunca.

**Ahora el mazo rota entre familias** (limpio → calle → suave → brillo → retro → limpio…). Dentro de cada familia se respeta el orden curado del archivo, así que una carta nueva sólo se une a la rotación de la suya.

| | antes | ahora |
|---|---|---|
| tags distintos en las 10 primeras | 18 | **21** |
| cartas del cluster pulido en las 10 | 6 | **3** |
| streetwear | 7ª | **2ª** |
| color protagonista | 15ª | **4ª** |
| glam de noche | 20ª | **9ª** |
| de salir | **27ª** | **14ª** |

**Un intento fallido queda documentado en el código** para que nadie lo repita: un greedy de "la carta que menos tags comparta con lo ya visto" no sirvió (19 tags contra 18, y `de-salir` seguía en la 27) porque a media lista todo solapa con todo y el criterio se apaga.

**Lo que NO se hizo, y es deliberado.** Roberto también propuso podar el mazo con los primeros 10 swipes: si la dirección se ve clara, dejar de mostrar los estilos descartados. Un mazo que se poda con su propia hipótesis deja de medir — las cartas que quedan sólo pueden confirmarla, y después no se puede distinguir *"no le gusta"* de *"nunca le apareció"*. Es el mismo error que el comparador pareado existe para evitar. Reordenar da la calibración rápida que busca sin cobrar ese precio.

Con guarda en tests: si alguien vuelve a dejar 5+ cartas del mismo palo entre las 10 primeras, o entierra `de-salir` pasada la posición 18, falla.

## [0.2.196.0] - 2026-08-09

### Fixed — con tu look del día hecho, la home quedaba inalcanzable

Roberto: *"después de que generó un outfit no tengo una forma de ir a la homescreen"*. Cierto, y el agujero era estructural: `/hoy` tiene dos pantallas —la home (`idle`: saludo, card contextual, **checklist de activación**, espejo, añadir) y el look (`ready`)— y al abrirla con look del día entraba directo en el look. El único `setState({kind:"idle"})` de todo el archivo es al salir del wizard **y sólo si no hay look**. O sea: en cuanto generabas, la home desaparecía el resto del día.

Lo caro no es la navegación: es que **con ella desaparecía el checklist de "qué sigue"** (avatar → prendas → estilo → silueta → cápsula), la superficie diseñada para activar a alguien nuevo — justo después del momento que más lo engancha.

**Dos puertas, ninguna inventada.** El título **"hoy"** del look ahora es un botón (es el nombre de la sección; tocarlo lleva a su home, la convención del logo de siempre, sobre pixeles que ya estaban ahí sin hacer nada). Y **tocar la pestaña "Hoy" estando en Hoy** hace lo que todo el mundo intenta por instinto. Mismo trato en el header de escritorio.

**Sobre usar el botón negro** (lo preguntó Roberto): no. El ✨ significa *"hazme un look"* — es el único botón que produce valor, y volverlo ambiguo con "y también te lleva a inicio" lo empeora.

**Y la home no puede mentir cuando ya hay look**: el titular pasa de *"tu look de hoy, aún no"* a *"listo"* con su nombre, y el CTA de *"armar mi look de hoy"* a **"ver mi look"** — volver a la home no puede disparar una generación pagada.

**Dos trampas que sólo aparecieron midiendo en el navegador**, no leyendo el código:
1. Next **no remonta** el componente cuando sólo cambia el query, así que `?inicio=1` cambiaba la URL y no la pantalla. Hace falta reaccionar al cambio, no leerlo al montar.
2. Limpiar el query con `history.replaceState` desincroniza el router de Next del address bar: la prop no cambia, el efecto no vuelve a dispararse y **la segunda pulsación dejaba de funcionar**. Va por `router.replace`.

Verificado con tres idas y vueltas seguidas por la pestaña y una por el título, sobre un look sembrado y borrado al terminar.

## [0.2.195.0] - 2026-08-09

### Fixed — el wow regeneraba encima de looks que ya existían

Roberto, probando el flujo: generó sus outfits, se fue a hacerse el avatar y el try-on, y al volver le salió otra vez la misma pantalla generando de cero. La base le da la razón — 15:17 dos outfits, 15:22-15:28 el avatar, y a las 16:36 otros tres.

**La guarda existía pero preguntaba lo que no debe.** Condicionaba a `onboarding_step >= 5`, que se escribe al FINAL de todo en `/api/generate` — después de generar, juzgar y registrar. Los outfits, en cambio, se guardan MIENTRAS se transmiten. Entre una cosa y otra hay una ventana en la que la persona ya tiene sus looks y la base sigue diciendo "paso 4". Su primera corrida murió justo ahí: guardó 2 outfits y no llegó a la cola. Él los vio —el cliente los muestra igual— pero la página los ignoró al volver. Ahora la condición es *¿ya tiene looks?*, que aguanta cualquier forma de morir a medias: el juez que truena, el timeout, la pestaña que se cierra.

**Y se cierra el paso al reanudar**, que era la mitad que faltaba. Sin eso el arreglo empeoraba las cosas: el onboarding se da por completo en el paso 5, así que con el paso en 4 pulsas "entrar a la app", `/hoy` te rebota al wow, y otra vez — para siempre. Lo que rompía ese bucle era precisamente la regeneración que se acaba de quitar.

**Cuántas veces ha pasado: una.** Medido comparando el primer outfit contra el cierre del paso 5 en todos los perfiles; el único hueco mayor a tres minutos es ése, de 78. No es una fuga sistemática. Y nadie está atrapado ahora mismo.

**Por qué murió aquella corrida sigue sin saberse** — sólo iba a la consola. Se reconstruyó por lo que FALTABA, y eso dice que algo se rompió, nunca qué. Ahora el error queda escrito en la base (`generation_failed`, migración 0130).

### Changed — el retrato del avatar se dibuja mientras contestas, no después

Idea de Roberto. El orden era fotos → 20s de spinner → retrato → complexión y estatura → otros 20s → avatar. Ahora las preguntas se contestan encima de la primera espera.

**No es sólo tapar el hueco.** El cuerpo va anclado al retrato aprobado, así que no puede empezar antes: esos segundos son serie inevitable y las preguntas son la única pieza movible del flujo. Contestadas antes, el cuerpo arranca en el instante del *"sí, soy yo"* en vez de dos pantallas después.

**Cuánto es:** 20.5s medidos (16.6 de Gemini + 3.7 del juez). **n = 1** — de 53 generaciones sólo una trae reloj porque la instrumentación es nueva, así que es orden de magnitud, no número fino. A quién le sirve: de 26 perfiles, 20 no tienen estatura.

**Lo que no arregla:** si pides ajustes al retrato, esas regeneraciones siguen siendo espera pelada. El ahorro se cobra una vez.

**Que un fallo no se coma lo que llenaste:** la generación en fondo no toca la pantalla ni al empezar ni al fallar. Verificado en el navegador — la generación devolvió 502 a los 4s y la persona no se movió del formulario; el error salió al pulsar continuar.

### Changed — el onboarding dice qué va a pasar, y suelta las preguntas que lo alargaban

Roberto, entrando desde cero. Cinco cosas.

**Nadie le decía qué hacer antes de los swipes.** La primera carta aparecía sin decir que se desliza ni para qué sirve. Va una línea en la pantalla misma, no una pantalla de preámbulo: un prólogo cobra tiempo y no da nada, y anunciar *"son 5 pasos"* hace que se sienta más largo. La barra ya dice cuánto falta; faltaba **qué ganas**.

**La calibración sale del onboarding.** Eran tres pantallas más justo antes del paso que paga. No se pierden: son LAS MISMAS preguntas de `/closet/capsula/editar`, que ya es un paso del checklist de activación del home — o sea que ya vivían fuera, sólo que además se preguntaban dentro.

**Y no vuelven a preguntar por color.** Medido sobre 4 perfiles reales: **9 de 12** preguntas generadas eran de color, dos citando la estación (*"dentro de tus neutros de otoño profundo"*) que el quiz determina DESPUÉS. La causa estaba en el prompt: prohibía "colorimetría base" —que el modelo leyó como "preferencias de color sí"— y encima ponía *"un color fuerte vs neutros"* como EJEMPLO de buena pregunta.

**El paso de básicos dice qué son**, en vez de leerse como un catálogo que hay que llenar entero.

### Added — /admin/basicos

Curar qué prendas ve alguien nuevo en *"¿qué ya tienes?"*. Manda sobre `onboarding_subset`, la misma columna que filtra el onboarding: nada de lista paralela. Enseña los dos números que importan (unisex+hombre, unisex+mujer) y no el total, que sería el dato bonito y equivocado — prender diez prendas de mujer no le cambia nada a él.

A la primera carga: **48 para un hombre, 53 para una mujer**. La spec dice ~15.

## [0.2.194.0] - 2026-08-09

### Fixed — el paso de los cortes: el CTA mentía, el título salía dos veces y nadie decía para qué

Roberto, rehaciendo el onboarding desde cero. Tres cosas, y las tres ciertas.

**El CTA prometía otra cosa.** Decía *"Sigamos con tus colores"* y lo que seguía eran los pares de corte — y después las preguntas de calibración. Los colores estaban **tres pasos más allá**. La etiqueta se escribió cuando el siguiente paso sí eran los colores y al meter los pares nadie la cambió. Ahora dice *"Ahora, cómo te queda"*.

**Dos títulos apilados.** La página pintaba *"paso 1 de 5 · ¿te gusta o no?"* siempre, y los pares traían el suyo debajo. La cabecera ahora vive dentro del deck y desaparece en cuanto cede el turno — también en el reveal, donde igualmente sobraba.

**Y no decía para qué sirve.** *"Es la misma ropa — cambia cómo queda"* describe la pantalla, no el motivo. Ahora: *"Con esto sé si buscarte cortes ajustados o sueltos en cada look que te arme"*.

**Sobre si debería ser su propia sección**, como pidió Roberto: tiene razón en el fondo — `fit_pref` entra **directo al contexto del motor**, igual que la colorimetría, así que es una entrada de primera clase escondida como cola del paso de gustos. Se le da cabecera propia (*"cómo te queda · 1 de 2"*) y su porqué. Lo que no se hace es partirlo a otra pantalla: son dos taps, y una navegación entera para cuatro segundos cobraría más de lo que cuesta.

### Fixed — la app le hablaba de vos a alguien en México

Cazado de paso en la misma corrida: el arquetipo salió *"**tenés** ese don de moverte entre lo clásico y lo atrevido"*. Voseo rioplatense en un producto mexicano.

El prompt ya decía *"Tuteo"* y no bastaba: el modelo lo lee como *"informal"* y se va al voseo. Ahora es explícito — *"tienes", jamás "tenés"; "tú", jamás "vos"*. Medido sobre 4 generaciones: **0 con voseo** (antes salía en la primera), y la misma frase ahora dice *"tienes ese don"*.

## [0.2.193.0] - 2026-08-08

### Fixed — la entrada del diario sabía menos de lo que la app había visto

Roberto, mirando una entrada: *"no aparecen todos los thumbnails, solo de dos prendas y no de todas"*.

Tenía razón, y **no era el emparejador** — probado contra su clóset real, empareja las cuatro. Las miniaturas sólo pueden enseñar prendas que **existen como fila**: las emparejadas con su clóset y las que sumó. Lo que la foto leyó pero no cayó en ninguna de las dos —su playera y su pantalón caqui— no tiene a qué apuntar, así que desaparecía.

Y lo peor: **la app sí lo sabía**. El consejo empieza describiendo el outfit entero —*"chamarra de campo azul marino, playera oscura, pantalón caqui y tenis blancos"*— y esa lista se tiraba sin guardarse en ningún lado. La entrada terminaba sabiendo menos de lo que la app había leído un segundo antes.

Ahora el resumen se guarda (migración 0129, idempotente) y la entrada dice **"Traías: …"** con el outfit completo, aunque sólo la mitad tenga miniatura. Nada de lo que la app vio se pierde.

## [0.2.192.0] - 2026-08-08

### Fixed — QA del espejo: dos bugs que se veían como "no cargó"

Manejando el flujo completo en el navegador con una foto real inyectada en el selector de archivos. Los dos salieron en la **primera** corrida.

**El 503 intermitente de la visión no se reintentaba.** Gemini devolvió `503 Unable to process input image` sobre una foto perfectamente sana, la lectura de prendas murió y apareció *"se me atravesó algo"*. El reintento manual funcionó **a la primera** — o sea que la persona vio un error que no existía.

El generador de imágenes ya reintentaba 429/5xx desde hace tiempo; los **tres** caminos que LEEN fotos, no. Y en el carrete el mensaje era peor: *"no detecté prendas en esas fotos, prueba con fotos donde la ropa se vea bien"* le echa la culpa a la foto de la persona por un tropiezo del servidor.

El reintento va en la puerta común para que lo hereden los tres. Una sola vez y con pausa corta —dos fallos seguidos ya no son un tropiezo— y nunca sobre un 400, donde lo que está mal es la petición.

**La foto se aplastaba a 2 píxeles.** A ojo parecía que no había cargado; midiendo el recuadro apareció la causa: la hoja es un flex en columna, y en cuanto abajo salen las prendas que sumar el contenido pasa de 747 a 985 px. Flex aprieta lo único que puede —la foto— y la dejaba en una raya.

Lo peor es cuándo: **desaparecía justo en el caso normal**, cuando SÍ hay prendas nuevas que enseñar. Verificado tras el arreglo con el mismo flujo: 359 px de alto con 1367 px de contenido.

## [0.2.191.0] - 2026-08-08

### Added — "no es mía" al final del espejo

Roberto, mirando el último paso: *"aquí ni sé si faltan opciones al igual que al final del flujo del multiupload"*. Sí faltaba una:

| al final del multiupload | al final del espejo |
|---|---|
| es mía | implícito (ya la confirmó) |
| **no es mía** | ❌ **faltaba** |
| salió mal | ✅ |

Y no sobra por haberla confirmado antes: **confirmar un nombre en una lista y reconocer una prenda dibujada son dos juicios distintos** — por eso el carrete separa los dos momentos. Hasta ahora, darse cuenta aquí obligaba a ir al clóset a buscarla y borrarla.

Borra la prenda (borrado suave, como en el clóset) y vuelve a colgar el look sin ella: si no, la entrada del diario quedaría apuntando a una prenda que ya no existe.

Y dos detalles de la misma pantalla: los dos botones dicen **rehacer** y **no es mía** —viven pegados y tienen que distinguirse por lo que HACEN, no por lo que describen— y con una sola prenda la rejilla deja de partirse en dos columnas, que dejaba medio hueco vacío leyéndose como si faltara algo.

## [0.2.190.0] - 2026-08-08

### Added — el espejo también avisa si sale alguien más

Cierra el último hueco de la comparación con el multiupload: **los dos flujos ya tienen los mismos pasos.**

Sin esto, una foto de espejo de un cuarto de hotel con alguien al fondo se leía entera y su ropa entraba como tuya. Lo único que lo cazaba era que lo notaras en la lista.

Se cuenta a la gente **antes de leer nada**, igual que el carrete, y si hay más de una la pantalla se para y ofrece recortar. Con salida para seguir sin recortar, a propósito: el conteo se equivoca a veces (un reflejo, un póster) y bloquear a alguien porque el modelo vio dos personas donde hay una sería peor que el problema. Lo que no puede pasar es que se lea la ropa de otro **en silencio**.

**Medido sobre sus tres fotos de espejo reales, dos corridas cada una:**

| | |
|---|---|
| interrupciones falsas | **0 de 6** |
| retraso que añade | **1.6 s** de promedio |

O sea: no molesta cuando sale solo, que es el 99% de las veces, y el segundo que cuesta se lo come la subida de la foto.

### Los dos flujos, ahora

| | multiupload | espejo |
|---|---|---|
| recortar si sale alguien más | ✅ | ✅ |
| leer las prendas | mismo lector | mismo lector |
| ¿ya la tienes? | avisa | filtra, y se puede desmentir |
| confirmar cada prenda | misma tarjeta | misma tarjeta (cerrada) |
| dibujar | obligatorio | opcional |
| "salió mal" | ✅ | ✅ |

Las dos diferencias que quedan son las únicas que estaban justificadas desde el principio: en el espejo estás saliendo de tu casa, no sentado catalogando.

## [0.2.189.0] - 2026-08-08

### Added — "salió mal", el paso del carrete que al espejo le faltaba

Roberto: *"no entiendo por qué no lo hacemos igual que con el multiupload… yo veo el flujo casi igual"*.

Tiene razón, y comparados paso por paso contra el código se parecen mucho más de lo que parecía. Al espejo le faltan **dos** pasos del carrete:

| | multiupload | espejo |
|---|---|---|
| recortar si sale alguien más | ✅ y dice cuánta gente ve | ❌ |
| leer las prendas | mismo lector | **el mismo** |
| ¿ya la tienes? | avisa | filtra, y se puede desmentir |
| confirmar cada prenda | misma tarjeta, abierta | **la misma**, cerrada |
| dibujar | obligatorio | opcional |
| **"es mía / no es mía / salió mal"** | ✅ | ❌ |

Y **lo que estaba justificado era poco**: que la tarjeta arranque cerrada y que dibujar sea opcional, porque ahí estás saliendo de tu casa y no sentado catalogando. Los otros dos no tenían razón de ser — simplemente no los había construido.

El del veredicto es el que costó caro: **es el paso que habría cazado el suéter deforme**. En el carrete lo ves dibujado y le das *"salió mal"*; en el espejo se quedaba tal cual. Ahora cada dibujo lleva su **"salió mal — rehacer"** y redibuja sólo ése.

Queda pendiente el recorte + el aviso de personas, que es el otro hueco real: en una foto de espejo de un hotel puede salir alguien más, y ahí no hay nada que lo cace.

## [0.2.188.0] - 2026-08-08

### Fixed — la pose no es parte de la prenda

Roberto: *"¿cómo se genera la imagen a partir de la foto que cargo, vs cómo lo hacemos con el multiupload? Ahí según yo sí lo hace bien"*.

**El camino es idéntico** — las dos puertas llaman al mismo `/api/render-prenda` con la foto y la descripción. Lo que cambiaba era **la descripción**, y se ve en lo que quedó guardado de su suéter:

> *"Suéter de punto fino de color azul marino, **llevado sobre los hombros**, con mangas largas dobladas de forma natural…"*

El lector describe lo que **ve**, y ahí veía una pose. El render la copió fielmente: un tejido a medio caer, fiel a la foto e inútil como imagen de catálogo. En el carrete casi nunca pasa porque la ropa va extendida o puesta normal — pose y prenda coinciden. En una foto de espejo, con la chamarra al hombro, dejan de coincidir.

Ahora el prompt del render dice explícitamente que **cómo esté puesta la prenda en la foto no es parte de la prenda**: colgada del hombro, atada a la cintura, doblada en el brazo, medio quitada, fajada o arremangada — se ignora y se presenta como producto, extendida y simétrica, como si se acabara de quitar.

**Va en el prompt del render y no en el del lector, a propósito.** Tocar el lector mueve otras lecturas —medido: z = 3.05 al añadirle un solo campo, sin cambiar una palabra del texto— y esa deriva se paga en el motor. Este prompt no alimenta ninguna lectura: sólo dibuja.

Verificado con **su misma foto y su misma descripción** (la que dice *"llevado sobre los hombros"*): sale un suéter de cuello redondo extendido y simétrico.

## [0.2.187.0] - 2026-08-08

### Added — poder desmentir el empate, y verlo en grande

Roberto, probando: *"debería poder ver en grande los thumbnails y confirmar o no si es correcto lo que leyó"*.

Tiene razón y era el hueco más serio de los tres: los emparejamientos se le presentaban **como hechos**. Si me equivoco al decir *"esto ya lo tienes"*, no sólo cuelgo una prenda ajena de lo que se puso hoy — **deja fuera la de verdad, y no había forma de sumarla**.

Ahora cada fila lleva **"no es ésa"**. Lo descuelga del look y pasa lo que la foto leyó a la lista de nuevas, para que pueda sumar la correcta. Sin esa segunda mitad el desmentido sería sólo una queja.

Y se toca para **verla en grande** (el visor de siempre): con un recuadro de 9×11 px no se puede decidir si ésa es la prenda que traes puesta, que es justo lo que se le está preguntando.

### Fixed — el recuadro en blanco

*"No apareció uno de los thumbnails."* Era una prenda recién sumada que todavía no se había dibujado. Ahora sale **su color** en vez de un hueco: un recuadro vacío se lee como un error de la app, no como *"aún no tiene foto"*.

### Nota — por qué el suéter salió raro

*"La imagen del suéter de punto quedó de renderaje raro."* Cierto, y la causa no se arregla con un modelo mejor: en esa foto el suéter iba **colgado del hombro**, no puesto. Imagen→imagen copia lo que ve, así que produjo fielmente un tejido a medio caer — fiel a la foto e inútil como imagen de catálogo.

Es el límite real de dibujar desde la foto, y rehacerla no ayudaría: partiría de la misma imagen. La salida sería un *"dibújala desde cero, sin mi foto"* que caiga a texto→imagen —genérica pero limpia—. No se construye todavía: primero hay que ver si pasa seguido o fue el caso de una noche.

## [0.2.186.0] - 2026-08-08

### Fixed — la misma prenda salía fiel o genérica según cuándo la dibujaras

Roberto, sobre acelerar el render: *"vamos con la segura mejor, manteniendo la calidad y consistencia del multi upload"*.

**El modelo no se toca** — sigue el mismo del carrete. Pero buscando esa consistencia apareció una grieta de verdad:

| quién dibuja | cómo | modelo |
|---|---|---|
| el carrete, y el espejo si le das *"dibujarlas ahora"* | imagen→imagen, desde tu foto | pro |
| el clóset, cuando le toca dibujarlas después | **texto→imagen, desde el nombre** | flash |

O sea: la misma prenda salía **fiel si la dibujabas en el momento y genérica si lo dejabas para luego**. Y el camino lento era el que se elige teniendo prisa, que es cuando menos se va a volver a mirar.

La causa: esas prendas entran **sin foto** a propósito, así que al clóset no le quedaba de dónde copiar.

**Ahora la foto de origen viaja con la prenda**, guardada aparte de `photo_path`. Aparte y no en la columna natural, por dos motivos concretos: esa columna decide la MINIATURA (sin render, el clóset enseñaría tu cuerpo entero como si fuera la prenda), y además cuenta como *"ya tiene imagen"* en la guarda del auto-sanado, que entonces no la dibujaría nunca.

Verificado con una prenda real: el dibujo diferido tardó **18.5s** — el tiempo de imagen→imagen, no los ~7s del texto. Mismo camino, mismo modelo, dibujes cuando dibujes.

## [0.2.185.0] - 2026-08-08

### Fixed — el dibujo del espejo disparaba sin tope

Roberto preguntó cómo ganar tiempo en el render *"no sé, sin paralelo, sin sacrificar calidad"*. **Ya iba en paralelo** —dos prendas son ~18s, no 36— pero con un `Promise.all` suelto, sin límite.

Es la lección que el carrete ya pagó y que aquí no heredé: disparar N renders a la vez pega el rate-limit de Gemini, y cada 429 deja una prenda sin foto. Con dos prendas da igual; con ocho no. Ahora usa el mismo pool de 4, para que las dos puertas se comporten igual bajo carga.

### Nota — la decisión de velocidad que sigue siendo suya

El archivo del render lleva anotado desde el 2026-08-06 que hay un modelo de imagen 2.5× más rápido, y que *"el cambio NO se hace de oído: lo decide Roberto viendo los renders"*. Su pregunta es exactamente ese momento, así que se midió otra vez con una prenda que **sí tiene detalle que preservar** (su chamarra militar, misma foto y mismo prompt):

| | |
|---|---|
| `gemini-3-pro-image` (el de hoy) | 16.6 s |
| `gemini-3.1-flash-image` (el rápido) | **6.5 s** |

Los dos salieron buenos. El pro se ve más de catálogo; el flash muestra algo más de construcción (botonadura, puños) y más caída natural en las mangas. **No puedo decir que el pro sea mejor** — pero es una sola prenda, y hoy ya me equivoqué una vez concluyendo de una muestra chica. El modelo NO se cambia hasta que Roberto elija.

## [0.2.184.0] - 2026-08-08

### Added — dibujarlas ahí mismo, y desde tu foto

Roberto: *"debería darme la opción de generar ahí las imágenes, no forzar a después, igual así evalúo si quedan fieles o no, como en el flujo del multi upload"*.

Las dos mitades importan, y **la segunda más**: no es sólo adelantar el dibujo, es poder **juzgar si se parece**. Dejándolo para el clóset, un render infiel se descubre días después y hay que ir a buscarlo. Es justo lo que el carrete hace —te enseña lo que dibujó y decides— y aquí faltaba.

Tras sumar aparece **dibujarlas ahora** con su tiempo estimado, y la rejilla se llena conforme llegan. Sigue siendo opcional: si tienes prisa, el clóset las dibuja después como hasta ahora.

**Y salen de tu foto, no de su nombre** (imagen→imagen, el mismo `/api/render-prenda` del carrete). Con la prenda delante el modelo copia el corte y el color reales en vez de inventar un *"suéter azul marino"* genérico.

**Medido con honestidad**, sobre su playera azul marino recién sumada:

| | |
|---|---|
| desde su foto (imagen→imagen) | 18.3 s |
| desde el nombre (texto→imagen) | 7.2 s |

Y en una prenda **lisa los dos resultados son indistinguibles**. El beneficio no es universal: aparece cuando la prenda tiene algo que preservar —el caso de sus botas Columbia, donde imagen→imagen conservó el logo, el zigzag y la suela gris, y el nombre habría dado una bota negra cualquiera—. Se elige imagen→imagen igual, por consistencia con el carrete y porque nunca es peor; pero los 11 segundos extra en un básico son reales y aquí quedan dichos.

Falla hacia adelante y con reintento: la que no salga se queda para el clóset, que es exactamente donde estábamos antes.

## [0.2.183.0] - 2026-08-08

### Added — la foto de la prenda que creo que ya tienes

Roberto: *"sería bueno que también ponga el thumbnail de las prendas que asume que ya tengo"*.

Es el mismo argumento que ya valía en el carrete y que aquí había perdido: *"creo que ya tienes unos mocasines café"* no le dice a nadie si son **esos** mocasines. Con la imagen delante, un empate equivocado se ve; sin ella, esa prenda no entra a su clóset nunca y él no se entera de por qué.

Se firman **después** de emparejar y sólo las emparejadas —dos o tres— en vez de las 138 del clóset entero, que era el motivo por el que no venían.

### Fixed — "les dibujo su foto en un momento" no decía cuándo ni dónde

Roberto: *"aquí no entendí en qué momento va a renderizar las nuevas"*. Con razón.

La prenda entra sin imagen a propósito —dibujar dos son ~35s y ahí está saliendo de su casa— y el **clóset** la dibuja solo, pero únicamente cuando se abre esa pantalla. Prometer un dibujo que ocurre en otro sitio, sin decir cuál, es una promesa que no se puede ver cumplir.

Ahora dice *"les dibujo su foto cuando lo abras"* y ofrece **ir**. Verificado contra sus dos prendas recién sumadas: las dos están en el estado exacto que dispara el dibujado (sin imagen de ningún tipo, `render_status` en `none`, `source` photo), así que la promesa era cierta — sólo faltaba decirla.

## [0.2.182.0] - 2026-08-08

### Fixed — "No sumé nada": el alta reventaba entera

Roberto: *"cuando le piqué añadir, me puso algo así como que no se pudo añadir. O sea, falló"*.

**`items.render_status` es NOT NULL con default `'none'`**, y yo mandaba `null`. El insert moría y el flujo decía *"No sumé nada"* sin más.

Lo peor es dónde estaba el error: en el comentario que escribí yo hace dos horas, *"el auto-sanado sólo recoge las que están en `none` (render_status nulo)"*. `'none'` es un **string**, no NULL — son dos cosas distintas y la base sólo acepta una. Escribí la explicación correcta y el código equivocado. El tipo ya no admite `null`, así que no puede repetirse.

Verificado contra la base en las dos direcciones: con `'none'` entra y guarda; con `null` truena con exactamente ese error.

### Added — marca y talla también al dar de alta

Roberto: *"todavía no aparece el campo para añadir la marca y la talla"*.

Estaban sólo en la ficha del clóset. La objeción que las dejó fuera sigue en pie —quince prendas por dos campos de texto es la fricción de catalogar que este producto existe para no tener— pero viven **dentro de "afinar"**, que arranca cerrado: quien lo abrió ya decidió corregir esa prenda, y negárselas ahí es mandarlo a la ficha a repetir un viaje que ya venía haciendo.

### Fixed — la tarjeta del espejo enseñaba su cuerpo entero, cuatro veces

En el carrete cada prenda viene de una foto distinta y la miniatura dice de cuál. En el espejo **todas salen de la misma foto**: repetir su cuerpo entero en cada fila no identifica nada, sólo llena la pantalla. Ahora ahí manda el color leído, que es lo único que distingue una fila de la siguiente.

Y *"afinar"* deja de ser un enlace subrayado suelto —que es lo que hacía ver el paso a medio terminar— y pasa a ser un botón con su borde, como el resto.

## [0.2.181.0] - 2026-08-08

### Changed — una acción, dos llamadas

Roberto: *"¿por qué no hacemos dos llamadas distintas, una que haga lo de la evaluación y otra lo del reconocimiento de imágenes, que es lo que ya tenemos, para no entorpecer el prompt inicial?"*.

**Eso ya era así.** `/api/espejo` evalúa con el modelo bueno y su propio prompt; `/api/espejo/prendas` reconoce con **exactamente el mismo `leerPrendas` del multiprenda**. Separadas desde el primer día, justo por lo que él dice: mezclarlas costaría lo que ya se midió — añadir un campo al schema de un lector mueve otras lecturas con **z = 3.05**, y seguía moviéndolas sin tocar una palabra del prompt.

Lo que faltaba es la otra mitad de su frase, *"para acción, dos cosas"*: el reconocimiento vivía detrás de un enlace (*"¿hay algo aquí que no esté en tu clóset?"*) y si no lo tocabas, la entrada del diario se quedaba sin prendas para siempre.

Ahora **las dos arrancan con la misma acción**, en paralelo. Medido con su foto real:

| | |
|---|---|
| evaluación (sonnet) | 4.7 s |
| reconocimiento (gemini) | **2.7 s** |
| en paralelo | 4.7 s |
| si fueran en serie | 7.4 s |

El reconocimiento termina **2 segundos antes** que el consejo: cuando la respuesta aparece, la lista de prendas ya está. En tiempo de espera sale gratis.

Y siguen siendo independientes: si el reconocimiento falla, el consejo sale igual y aparece un reintentar. Las prendas que ya son suyas se cuelgan solas del look —no hay nada que confirmar en algo que ya está en su clóset— y las nuevas siguen pidiendo confirmación antes de entrar.

## [0.2.180.0] - 2026-08-08

### Fixed — los thumbnails del espejo NO PODÍAN salir nunca

Roberto, con la pantalla delante: *"le piqué lo de las prendas, esa chamarra de hecho no la tengo, no vi que hiciera el proceso… está muy sloppy, y tampoco aparecen los thumbnails"*. Tenía razón en todo, y el bug de fondo era mío y certero.

**`ITEM_IMAGE_SELECT` no incluye `id`.** Ocho llamadas del repo lo saben y escriben `` .select(`id, ${ITEM_IMAGE_SELECT}`) ``; las dos que escribí ayer y hoy lo omitían. Sin el id, supabase devuelve las filas sin él y el `fila.id ?? String(i)` de al lado rellenaba con el **índice del arreglo**: las prendas reconocidas se colgaban del look con ids `"66"` y `"7"`, y la acción que las guarda los descartaba por no existir.

O sea que los thumbnails no podían aparecer **nunca**, y sin un solo error en ningún lado — sólo una entrada del diario vacía. Hay un test nuevo que caza a cualquiera que vuelva a pedir ese select sin id.

**Y el mensaje mentía.** *"No pude distinguir las prendas en esta foto"* salió sobre una foto donde el propio consejo acababa de nombrar cuatro (chamarra militar, playera, pantalón khaki, tenis). Verificado releyendo su foto real: la visión lee las cuatro en 3.2s. El fallo era otro —un tropiezo del servicio— y el `catch` lo tragaba entero, convirtiendo "falló ahora, reinténtalo" en "esta foto no se deja leer", que es lo único que no se puede reintentar. Ahora se registra la causa y aparece un **reintentar**.

### Fixed — el título del diario era un párrafo

La entrada se llamaba *"Chamarra tipo militar en azul muy oscuro, playera del mismo tono debajo, pantalón khaki y tenis blancos."* — el resumen entero, en la serif grande, al lado de looks que se llaman *"Blazer con oficio"*.

El resumen sirve para demostrar que miró la foto; para nombrarla hacía falta otra cosa. Ahora pide un título de dos o tres palabras. Con su misma foto: **"Casual de ciudad"**.

Y la pestaña *"las prendas"* deja de aparecer cuando no hay ninguna colgada: llevaba a una retícula vacía.

## [0.2.179.0] - 2026-08-08

### Added — la entrada del espejo se ve como un look

Idea de Roberto: *"cuando se extraigan las prendas, independientemente de que las tenga o no las tenga, que repliquemos el UI del generador de outfit — la foto de la persona con el outfit y junto los thumbnails"*. Y el porqué que da después es el bueno: *"si yo quiero ver mi historial, pues hay cosas que yo me puse y hay cosas que hice y no me puse"*. Las dos clases de entrada tienen que poder mirarse igual, o el diario son dos diarios.

**Las piezas ya existían sin parecerlo**: el empate contra el clóset ya se calculaba —para no proponerle sumar lo que ya tiene— y se tiraba el `id`, quedándose sólo con el nombre. Con ese id, la entrada se cuelga de sus prendas y el detalle la pinta con el mismo `TryonView` de siempre: su foto grande y los thumbnails al lado.

Se cuelgan **dos cosas**: las prendas suyas que la foto reconoció (en cuanto se saben, sin esperar a que sume nada) y las que dé de alta desde esa misma foto.

**Y lo que de verdad compra va más allá de lo visual.** Hoy *"me lo puse"* es por outfit y se usó **12 veces** en toda la historia del proyecto. Con esto, cada foto dice qué **prendas** se puso de verdad — la señal de oro, por prenda, sin pedirle que vote nada.

Un empate equivocado aquí cuesta una miniatura mal puesta en el diario; auto-crear una prenda equivocada cuesta ropa fantasma en el clóset para siempre. Por eso esto sí se hace solo y aquello sigue pidiendo confirmación.

### Fixed — dos botones que le habrían borrado su foto

Los cazó una entrada de prueba sembrada para mirar la pantalla. En una entrada del espejo había **dos** caminos para generar un try-on: el de `TryonView` y el CTA del pie (*"verme con este look"*).

Los dos escriben `tryon_path`, y al resolver la imagen **el try-on gana sobre la foto**. O sea que cualquiera de los dos le habría cambiado su foto real por un avatar dibujado, sin avisar y sin vuelta atrás. En una entrada del espejo no hay nada que imaginar: ya se lo puso.

Y dos textos que mentían: la pestaña decía *"así te queda"* (es cómo **saliste**, no cómo te quedaría) y el subtítulo enseñaba la clave interna — *"8 ago · espejo"*, ahora *"8 ago · me lo puse"*.

## [0.2.178.0] - 2026-08-08

### Added — la marca y la talla, donde de verdad sirven

Roberto explicando para qué las quiere: *"tengo dos playeras similares, pero una es de Express y otra es de Uniqlo, y me ayuda a llevar referencia de que son diferentes"*. Y acotando el alcance él mismo: *"ni la marca ni la talla van a afectar la generación, pero a la persona le van a ayudar de 'ah, ok, ya sé qué playera era ésa'"*. Exacto — y eso decide dónde tienen que aparecer.

**En el clóset, debajo del nombre.** Ese momento de *"¿cuál era cuál?"* pasa mirando la rejilla, entre dos miniaturas casi idénticas — no dentro de una ficha que ya abriste. Guardar el dato y esconderlo ahí sería pedirle que lo escriba para nada. Sólo aparece si lo escribió.

**En el aviso de "creo que ya la tienes".** *"Ya tienes Camiseta blanca"* no dice **cuál**, así que no se puede saber si la nueva es repetida o es la otra. Con *"Camiseta blanca · Express"*, sí. El aviso no decide: le da lo que necesita para decidir él.

**El formato de la talla cambia con la prenda**, también suyo: *"para sacos o trajes es 42, 44, 50; para calzado tiene un formato, para playera tiene otro"*. El campo sugiere el que toca y sigue a la categoría que elijas. Es un **ejemplo, no una validación** — también su criterio: *"la persona lo puede poner como sea, al final de cuentas es una referencia"*. Las tallas reales son un desastre (US, EU, MX, letras, 32x34, talla única), y un campo que rechace lo que dice la etiqueta de SU prenda estaría equivocado él, no ella.

**Y la marca separa dos prendas que se llaman igual**, igual que ya lo hacía el material. Con marcas distintas, el detector deja de avisar: son dos prendas de verdad.

Con una honestidad sobre su alcance: esa regla **casi nunca puede dispararse hoy**, porque la visión no lee marcas (2 de 336 prendas) y la nueva llega sin ella. Es correcta y estará ahí cuando el dato exista, pero lo que resuelve el caso de Roberto **hoy** es verla en el clóset y en el aviso. La ausencia de marca nunca cuenta como "marca distinta" — si contara, el detector se apagaría en silencio casi siempre.

## [0.2.177.0] - 2026-08-08

### Fixed — ahora se dice qué NO te propuse y por qué

Roberto: *"no sé si las cosas que no detectó es porque ya las tengo o porque no las detectó"*.

El espejo filtraba en silencio. Si leía cinco prendas y descartaba tres, aparecían dos sin ninguna explicación — y **tres cosas muy distintas** (ya la tienes / no la vi / la vi mal) se veían exactamente igual desde su lado.

Ahora lo descartado se dice, **con el nombre de la prenda tuya con la que lo emparejé**: *"Pantalón de lino beige → Pantalón de lino"*. No es un adorno: es la única forma de que un empate equivocado se pueda ver. Si son dos pantalones de lino distintos y no lo nombro, esa prenda no entra a su clóset jamás y él nunca se entera de por qué.

### Added — marca y talla, opcionales, en la ficha

Idea de Roberto. **Sí, pero no en la carga**, y eso es toda la decisión.

Son los dos únicos atributos que ningún modelo puede leer: medido, la visión capturó marca en **2 de 336** prendas de foto (las Columbia, por el logo), y la talla vive en una etiqueta por dentro — no está en ninguna foto, nunca. O sea, tecleo manual siempre.

Pedirlas al dar de alta —quince prendas por dos campos de texto en un teléfono— es exactamente la fricción de catalogar que mató al alfa de Replit y que este producto existe para no tener. En la ficha, en cambio, tienes el zapato en la mano y no hay prisa.

**No las lee el motor, a propósito.** Nada entra al prompt sin medirse: la marca es señal de estilo de verdad (un Meermin no es un zapato café cualquiera), pero eso se prueba con el instrumento pareado, no de oído. Hoy su consumidor es la persona mirando su propia prenda — un consumidor legítimo, a diferencia de los campos que se escriben y no lee nadie.

Y un desbordamiento que se cazó midiendo, no a ojo: sin `min-w-0`, un input no baja de lo que mide su texto de ejemplo, y *"Uniqlo, Massimo Dutti…"* empujaba la talla **32px fuera** de la ficha.

## [0.2.176.0] - 2026-08-08

### Fixed — el espejo confirmaba CERO campos y el carrete siete

Roberto, mirando lo que acababa de shippear: *"pero a ver, justo se reusa mucha de la lógica que hicimos hace rato a la hora de cargar multiprenda y además detectar si hay duplicado"*.

Tenía razón, y el hueco era peor de lo que suena. Medido: **el carrete confirma 7 campos editables; el espejo confirmaba 0.**

Las *libs* sí se reusaban —leer la foto, el aviso de duplicado, el alta—, pero la **pantalla donde la persona corrige** no: al espejo le escribí una lista propia de nombre, color y una casilla. Y al revés de como debería ser: la foto de espejo es el **peor** insumo que recibe el producto (oclusión, luz de ambiente, prendas a medio ver), o sea justo la que más necesita poder corregirse, y era la única sin nada que corregir.

Es el bug de siempre con otro disfraz —dato leído, guardado, usado por el motor, invisible e incorregible— sólo que esta vez lo construí el mismo día que lo estaba arreglando en otra pantalla.

**Ahora las dos puertas usan la misma tarjeta** (`components/prenda-draft-card.tsx`), con sus siete campos, su paleta de vecinos y su aviso de duplicado. Y lo que corriges en el espejo viaja como confirmado, igual que en el carrete: es el mismo contrato porque es el mismo componente.

**En modo compacto**, que es lo que la hace caber ahí: arranca cerrada con un *"afinar color, tipo y material"*. Saliendo de tu casa, exigirte siete campos por prenda convertiría un favor en un trámite — pero la puerta existe. **Y se abre sola** cuando el modelo declara baja confianza o marca campos inseguros: esconder justo lo que hay que revisar sería quedarse con lo peor de las dos formas.

**El carrete no cambia.** El cuerpo de la tarjeta se movió byte a byte: 228 líneas idénticas y 17 nuevas, todas del modo compacto. Sin `compacta`, arranca abierta — exactamente como estaba.

## [0.2.175.0] - 2026-08-08

### Added — el espejo también te llena el clóset

Idea de Roberto: aprovechar la misma foto para sumar las prendas que todavía no estén.

**Por qué vale la pena aunque la foto sea mal insumo para catalogar**: el enemigo declarado del proyecto no es combinar ropa, es la fricción de catalogar el clóset. Si vestirte lo va llenando, ese problema se resuelve **viviendo**.

Tras el consejo aparece una línea discreta: *"¿hay algo aquí que no esté en tu clóset?"*. Lee la foto, descarta lo que ya tienes y te propone sólo lo nuevo, marcado por defecto.

**Tres cosas que NO hace, y cada una por su motivo:**

- **No va en el mismo schema del espejo.** Medido esta mañana: añadir un campo al schema de un lector mueve otras lecturas con **z = 3.05**, y seguía moviéndolas sin tocar una palabra del prompt. Pedirle al espejo que además liste prendas degradaría el consejo, que es su trabajo. Va como llamada aparte, igual que el contador de prendas y el de personas.
- **No corre sola.** Sería una llamada de visión diaria por persona para algo que la mayoría de los días no aporta nada — te pones lo que ya tienes.
- **No suma nada sin que lo marques.** Una foto de espejo tiene oclusión, luz de ambiente y prendas fuera de cuadro; y con la misma camisa tres veces por semana, el alta automática llenaría el clóset de duplicados en un mes.

**El filtro es el de "creo que ya la tienes"**, calibrado contra la base real, usado al revés: en el carrete avisa, aquí descarta. El caso es otro — ahí estás catalogando y quieres verlo todo; aquí ya te vestiste, tienes prisa, y proponerte sumar la camisa blanca que llevas puesta desde junio es ruido que enseña a ignorar la función entera.

**Verificado contra el clóset real de Roberto** (138 prendas): de cuatro prendas leídas en una foto, emparejó y descartó su pantalón de lino y sus tenis blancos, y propuso sólo las dos que de verdad no tenía.

### Fixed — "sin dibujar todavía" dejó de ser lo mismo que "falló"

`addPhotoItems` sólo aceptaba `done` o `failed`. El espejo suma prendas sin pararse a dibujarlas (cinco renders son ~85s y ahí la persona está saliendo de su casa), y marcarlas `failed` las habría dejado **sin imagen para siempre**: el auto-sanado del clóset sólo recoge las que están en `none`. Ahora acepta `null`, y esas prendas se dibujan solas después.

## [0.2.174.0] - 2026-08-08

### Added — "¿me veo bien?": le enseñas cómo saliste vestida y te contesta

Idea de Roberto, y la primera entrada del producto que **no viene de la app**: los 177 outfits de la base los generó ella misma (`daily`/`viaje`/`capsula`). Nada había entrado nunca desde la vida real.

**No es una evaluación, y esa es la decisión de fondo.** Una app que te califica sin que se lo pidas te está juzgando, y la usuaria de esto es gente con crisis frente al clóset: si el tono se va un grado, se construye algo que le dice a alguien inseguro, cada mañana, qué hizo mal. Aquí ella **pregunta** y la amiga **contesta**. Misma foto y mismo consejo, contrato emocional opuesto — y el momento también: ya estás vestida y a punto de salir. Ése es el instante en que alguien saca el teléfono; *"documentar mi outfit del día"* es una tarea, y las tareas no se sostienen.

**Contesta tres cosas, y las tres se pagan HOY, sin un día de historial:**

- **Tu colorimetría sobre ESE outfit** — qué te hace a la cara lo que traes cerca de ella. Se expresa igual que en el motor (favorecen / apagan, y los neutros fuera de la balanza) para que las dos voces del producto no se contradigan: si el motor te pone un gris y aquí se te critica, la app discute consigo misma delante de ti.
- **El clima de tu día** — *"va a llover y sales sin nada encima"*. Sin dato de clima, el campo se omite entero en vez de inventarse el día.
- **UN ajuste** que puedas hacer ahora sin cambiarte. Si no hace falta tocar nada, lo dice: *"así como estás, sales"*.

**Lo que deliberadamente NO hace**: empatar la foto contra tu clóset. Es lo que más magia da y lo que más se equivoca, y un error visible a diario quema la confianza rápido. Y *"oye, siempre andas de azul"* necesita un mes de datos: prometerlo el día 1 sería vender lo que no se tiene.

**Queda en tu diario, marcado como puesto.** Nace con `favorited_at` porque no es una propuesta: es lo que de verdad te pusiste — la señal de oro que el resto del producto persigue a duras penas. En el historial reusa el hueco de la imagen grande (es lo mismo que el try-on, pero real) y lleva su sello: *"Me lo puse"*.

**Medido con cuatro fotos reales antes de shippear.** Lo correcto en los cuatro: el negro sobre invierno *"te queda increíble"*, el gris sobre primavera *"te apaga un poco"* con alternativa, las rayas azules declaradas fondo (*"no te apagan ni te levantan"* — la regla de los neutros funcionando), lluvia sin abrigo → aviso, 31°C con playera → *"vas fresca"*, y sin clima → campo omitido. 4-7s por respuesta.

Corre en el modelo rápido y no en el motor: es la única llamada del producto pensada para repetirse **a diario y para siempre**, y con Opus un hábito que funcione es justo lo que rompería la factura.

## [0.2.173.0] - 2026-08-08

### Added — "hay una versión nueva, recarga"

Sale de una investigación que no debió existir. Roberto reportó que al subir un chaqué y un traje gris claro **tampoco** le preguntó si eran conjunto — el mismo síntoma que se había arreglado 13 minutos antes.

**El arreglo sí servía.** Reconstruida su tanda real de las 12:01 —ahora se puede, porque la foto de origen ya se guarda— y pasada por el código nuevo, salen las dos preguntas: *"Saco de traje gris y pantalón de traje gris son un traje"* y *"Saco de chaqué gris oscuro y pantalón de traje gris oscuro son un traje"*. Lo que corría en su teléfono era el JavaScript de antes del arreglo.

**Y no había forma de saberlo sin excavar en la base de datos.** La app nunca decía qué versión traía. Es un caso normal, no raro: quien prueba una app tiene la pestaña abierta desde hace rato, y una pantalla ya cargada se queda con los trozos de JavaScript que bajó al abrirse.

Ahora la versión va **horneada en el bundle del navegador**, y se compara con la que el servidor tiene en ese momento. Si difieren, aparece una barra arriba de todo. Eso es un hecho comprobable —"el código que estás viendo correr es viejo"— no una corazonada.

**Avisa, no recarga sola**: recargar en medio de una carga de doce fotos tiraría varios minutos de trabajo, que es arreglar un problema creando uno peor. Se puede cerrar.

**Pregunta al abrir y cada vez que la app vuelve al frente.** Ese segundo momento es el que cuenta en una PWA instalada: se vuelve a ella horas después, justo cuando el bundle lleva más tiempo rezagado.

**Y es conservador a propósito** (`hayVersionNueva`, con casos): sólo avisa con dos versiones de verdad y distintas. Un fallo de red o un despliegue raro no pueden convertirse en *"tu app está vieja"* — a la tercera barra falsa nadie le vuelve a creer, y ahí el aviso queda inservible para cuando importe.

`/api/version` es público, como el resto de la información que ya va horneada en el JavaScript: pedirle sesión lo volvería inútil justo en la pantalla de entrar.

## [0.2.172.0] - 2026-08-08

### Fixed — subir dos trajes de una vez hacía que no preguntara por ninguno

Reportado por Roberto en vivo, **y diagnosticado por él**: *"cargué una foto donde salgo con jaquet y otra donde salgo con un traje gris, y en ninguna me preguntó lo de si eran conjunto… no sé si el bug fue que se cargaron dos cosas con conjunto en la misma tanda"*. Era exactamente eso.

Confirmado contra su tanda real de esta mañana (10 prendas, una sola carga): una chaqueta de cuero, el esmoquin completo y un traje gris cruzado. **Dos sacos.**

**La causa es una frase que escribí yo.** La pregunta *"¿el saco y el pantalón son un traje?"* se calculaba sobre la tanda **completa**, y la guarda decía: con dos sacos la pregunta tiene cuatro respuestas posibles, mejor no preguntar. El efecto perverso: **entre más trajes subes de una vez, menos te pregunta** — justo al revés de lo que debería.

**Y la ambigüedad que temía nunca existió.** Cada prenda sabe de qué foto salió, y **un traje se lleva puesto en UNA foto**. Dentro de su foto, el saco del esmoquin y el pantalón del esmoquin son el único par posible. Agrupar por foto no relaja la guarda: la aplica donde de verdad significa algo. Dos sacos en la **misma** foto siguen sin preguntarse, que es el caso genuinamente ambiguo.

**Las casillas ahora dicen cuál traje es.** Antes sólo podía haber una y *"el saco y el pantalón"* bastaba; ahora pueden salir dos o tres en la misma pantalla, y sin nombres marcar la correcta sería adivinar.

Los datos de Roberto ya estaban bien: ató los dos trajes a mano desde la ficha. Esto es para que no haya que hacerlo a mano otra vez.

## [0.2.171.0] - 2026-08-08

### Added — te aviso si en esa foto sale alguien más

Retoma la idea de Roberto del 2026-08-07 (*"que detecte quién es la persona y saque las prendas de esa persona"*), que quedó sin decidir porque la conversación pivoteó al traje y ahí se quedó.

**El hueco, verificado**: el lector de varias prendas mira la foto y lista TODA la ropa que ve. Si subes una foto donde sales con alguien más, lista la ropa de los dos y te ofrece la camisa de tu amigo como tuya. Lo único que lo tapaba era que lo notaras — o que hubieras recortado antes, y el recorte era una pregunta genérica idéntica en todas las fotos (*"¿sale alguien más en alguna?"*), que es la clase de aviso que se aprende a ignorar porque siempre está. El *"no es mía"* del final sí lo caza, pero para entonces ya se generó y se pagó el render de ropa ajena.

**Ahora el aviso va sobre LA foto que lo necesita** y antes de leer nada: la miniatura se marca con cuánta gente sale y el botón de recortar se enciende. Con doce fotos, *"en alguna sale alguien más"* obliga a buscarla, y buscar es justo lo que nadie hace.

**Y reacciona**: al recortar se vuelve a contar, así que el aviso desaparece si el recorte bastó — y se queda si no. Un aviso que no responde a lo que hiciste no se distingue de un aviso roto.

**No es reconocimiento facial, y esa es la decisión de fondo.** Contar no es identificar: no se compara ninguna cara con ninguna otra, no se guarda nada de la foto, y las caras de la gente que sale contigo —que nunca dio permiso para nada— no se analizan. Quién eres de las dos lo dices tú al recortar, que además acierta el 100% de las veces. La idea original pedía biometría; esto entrega el resultado sin ella.

**Es una llamada aparte**, como el contador de prendas: medido esta mañana, añadir un campo al schema del lector mueve otras lecturas con z = 3.05, y seguía moviéndolas sin tocar una palabra del prompt. Preguntando aparte, la deriva es cero por construcción.

**Medido antes de confiar en él** (`scripts/personas-en-foto.ts`, 3 corridas por caso): **15/15** en la decisión de avisar y 15/15 en el conteo exacto, sobre prendas extendidas, una persona, dos y tres.

Un caso se ganó su lugar por un error mío: el primer banco pegaba dos fotos de la **misma** modelo con outfits distintos, el modelo contestó "1" tres de tres veces y lo conté como fallo. No lo era — es una persona, fotografiada dos veces. Quedó como caso fijo porque es exactamente el selfie de espejo, donde avisar sería avisar de más y el aviso se gastaría solo.

## [0.2.170.0] - 2026-08-08

### Fixed — segundo pase: la trampa que se armó sola esta mañana

Roberto pidió otro doble check. El hallazgo principal lo causó el cambio de hace un rato, y es el tipo de bug que sólo aparece cuando dos piezas correctas se juntan.

**Renombrar una prenda y aceptar rehacer su imagen te devolvía la misma prenda equivocada.**

Tres piezas, cada una razonable por su cuenta:

1. Esta mañana `visual` —la descripción que escribe la visión al leer la foto— empezó a guardarse.
2. El generador de imagen le hace **más** caso a esa descripción que al nombre: es su Capa 2, si hay descripción, manda.
3. Al cambiar el nombre, la ficha ofrece rehacer la imagen.

Júntalas y sale el caso literal de Roberto: tenía un abrigo guardado como *"Blazer marrón de lana"*, lo corrigió a *"Abrigo de lana marrón"*, aceptaría la oferta… y la descripción vieja, que dice **blazer**, volvería a dibujar un blazer. Corriges, aceptas, y no cambia nada.

Ahora corregir el nombre o el color **tira la descripción vieja**: describía la prenda como el modelo la entendió, y si corriges lo que la prenda **es**, esa descripción dejó de valer. Se cae a la Capa 1 (nombre + atributos), que es como se renderizaba hasta ayer — se pierde detalle, no se gana un error. Y con la foto original delante, el detalle lo pone la imagen.

La regla vive en `descripcionObsoleta` (`lib/garment-desc.ts`) con sus casos: es del dominio, no pegamento de una pantalla.

### Fixed — se firmaba el doble de URLs de las que se muestran

`itemPrivatePaths` devolvía las dos candidatas (render y foto) y `pickItemImage` sólo usa una. Mientras 5 prendas en toda la base tenían foto original eso no costaba nada; desde hoy **toda** prenda del carrete guarda las dos, así que abrir el clóset iba a pedirle a Storage el doble de URLs firmadas, y la mitad de imágenes que nadie muestra (el render siempre gana). Ahora se deriva de `pickItemImage`, así que no se puede desincronizar.

### Added — cuánto tarda dibujar, antes de comprometerse

El paso de generación hace una imagen por prenda (~17s, de cuatro en cuatro) y **no se puede cancelar**. Con 12 fotos se puede llegar a 96 prendas: siete minutos mirando una barra sin salida. El número ya estaba en el botón; faltaba lo único que lo hace decidible. Se avisa a partir de 15 prendas.

## [0.2.169.0] - 2026-08-08

### Fixed — el doble check del alta de prendas: cuatro huecos, medidos

Roberto: *"hemos hecho bastantes fixes a esa parte del proceso, dale un double check para ver si no hay otras mejoras que nos falten o huecos"*. Se auditó contra la base real, no a ojo. Salieron siete; cuatro se arreglan aquí y tres quedan en su mesa (abajo).

**1. "Rehacerla" no usaba la foto original — el dato de ayer no tenía un solo consumidor.**

Ayer se empezó a guardar la foto de origen, y el commit prometía tres puertas: comprobar de qué foto salió un render raro, volver a leer la prenda con un modelo mejor, y **regresar a la fuente cuando el dibujo sale mal**. Esa tercera no existía: el botón que arregla un dibujo equivocado seguía yendo por texto→imagen.

No es un matiz. Describir la prenda en palabras **pierde** la prenda — hay mil cortes de saco negro y *"saco negro"* no distingue ninguno. Con la foto delante, el modelo copia el corte, el color y los detalles reales.

Verificado con una foto real (las Columbia): del piso de madera, con unas botas blancas y una puerta en el encuadre, salió el flat-lay de catálogo con el logo, el zigzag, la suela gris y las agujetas moteadas intactos. 16.8s.

El prompt de extracción vivía dentro de `app/api/render-prenda`; se sacó a `lib/extraer-prenda.ts` en vez de copiarlo — habría sido la cuarta copia del mismo prompt en el repo.

**2. La descripción visual se tiraba: 0 de 325 prendas la conservan.**

Al leer una foto, la visión escribe una descripción detallada (*"bomber de nylon negro mate, cierre metálico frontal, puños acanalados"*). Es lo que hace fiel al **primer** render — y no se guardaba. Cualquier render posterior partía sólo del nombre, así que la imagen del clóset sólo podía **empeorar** con el tiempo. Ahora se guarda como `visual`, que es el campo que el generador ya sabía leer.

**3. Lo que corriges en el alta ya cuenta como confirmado.**

La pantalla de confirmación del carrete es la revisión más fuerte de toda la app —prenda por prenda, campo por campo— y **no se registraba nada**: al motor le llegaba igual una prenda repasada a mano que una que nadie miró. Ahora los campos que **tocas** se marcan como tuyos. Sólo los tocados: todo viene preseleccionado, así que dejarlo como está no es confirmar, es no haber mirado.

**4. El tope por lote era silencioso.**

`addPhotoItems` cortaba en 30 y devolvía éxito. Con 12 fotos × 8 prendas el botón podía decir *"sumar 72 al clóset"*, entrar 30 y perderse 42 **sin una palabra**. El tope sube a 60 y ahora se dice cuántas quedaron fuera. Un tope está bien; un tope callado es ropa que desaparece.

### Added — ver el render en grande antes de juzgarlo

En *"¿cuáles son tuyas?"* se decide **es mía / no es mía / salió mal** mirando un recuadro de dos columnas, que es justo donde no se distingue si el dibujo salió bien. El visor ya existía —lo usan los looks, la maleta y desde ayer la ficha— y faltaba en el único momento del flujo que es un juicio puramente visual.

## [0.2.168.0] - 2026-08-08

### Added — ver el clóset por recién añadidas

Idea de Roberto. El clóset ordenaba de una sola forma: **tus queridas primero** (las de outfits favoritos y usados), que es lo correcto para el día a día. Pero hay un momento en que eso estorba — acabas de subir doce prendas y quieres ver **ésas**, no tus favoritas de siempre.

**El orden vive con los filtros, no en la fila de chips**: ahí competiría con las categorías, que es lo que de verdad se usa a diario. Y *"queridas primero"* sigue siendo el default: recién añadidas resuelve un momento concreto, no el uso normal.

## [0.2.167.0] - 2026-08-08

### Added — material y patrón en el alta múltiple

Idea de Roberto: *"ver también texturas o patrones como parte de la info cuando se está dando de alta una prenda con el flujo multiprenda"*.

Verificado antes de construir: el editor del carrete tenía **cero** menciones de material y patrón. La visión **sí los leía y los guardaba** — sólo que nunca los veías. El mismo caso que el corte de esta mañana: dato leído, usado e incorregible.

Y no son adorno: el **material** decide *"lana en calor"* y el **patrón** decide *"dos estampados que pelean"*.

**Son chips y no un campo de texto**, a propósito: esto es la carga masiva, y escribir *algodón* a mano en doce prendas es exactamente la fricción que este flujo existe para no tener. Vienen preseleccionados con lo que leyó el modelo, así que el camino normal es pasar de largo.

**Lo que el modelo lea fuera de la lista se conserva** y aparece como una opción más — sin eso, un material como *cashmere* o *gabardina* se vería como si no hubiera nada elegido (el bug del saco y el del color otra vez) y tocar cualquier chip destruiría un dato más específico.

## [0.2.166.0] - 2026-08-08

### Added — la foto original ya no se tira

Idea de Roberto: *"guardar también la imagen de referencia para consulta"*. Medido antes de construir:

| | |
|---|---|
| prendas dadas de alta por foto | **325** |
| que conservaban el original | **5** |
| que sólo tenían el render | **297** |

La foto vivía en el navegador durante el alta y **nunca subía**. Lo que quedaba era el dibujo generado a partir de ella, y eso cerraba tres puertas a la vez:

- **No se podía comprobar nada.** Cuando el render del esmoquin salió con el pantalón, no había forma de ver de qué foto salió.
- **No se podía volver a leer la prenda.** Midiendo la deriva de visión esta misma mañana **hubo que usar renders como sustituto** porque los originales no existen.
- **Si el render sale mal, no hay a dónde regresar.** Rehacerlo parte del texto, no de la prenda.

**Una subida por foto, no por prenda:** si de una imagen salieron seis prendas, las seis apuntan al mismo original. Y **falla hacia adelante** — si la subida no sale, la prenda se guarda igual sin referencia: la prenda es el trabajo, la foto es el respaldo.

**No cambia lo que ves:** el orden de imágenes prefiere el render sobre la foto, así que la miniatura sigue siendo el dibujo limpio.

*La otra mitad de la idea —"renderizar las imágenes para que se vean bonitas"— ya funcionaba: el flujo multiprenda genera el render de cada prenda desde que existe.*

## [0.2.165.0] - 2026-08-08

### Added — el color principal, editable en la ficha

Roberto: *"tampoco me deja cambiarle el color"*. Cierto, y era el hueco más caro de los que quedaban: la ficha dejaba corregir el **segundo** color y no el primero — que es el que alimenta las reglas de cuero, las de monocromo y la colorimetría entera.

Mismo criterio que en la carga: primero **el color que la prenda tiene**, luego los que de verdad se confunden con él, y la paleta completa a un tap.

### Added — al cambiar nombre o color, se ofrece rehacer la imagen

Idea de Roberto, y es correcta: *"si le cambio el color o nombre me debería preguntar si quiero generar nuevamente la imagen"*. El render **sale de esos dos datos**, así que cambiarlos lo deja obsoleto — una chamarra que renombras a gris sigue mostrándose azul.

**Se pregunta, no se rehace sola:** cuesta una llamada y a veces el cambio fue una tilde. La pregunta lleva el motivo delante, que es lo que la hace contestable: *"Su imagen se generó con el nombre y el color anteriores — ¿la rehago?"*.

### Fixed — el "blazer" era un abrigo, y yo me equivoqué

Le dije a Roberto que *"Blazer marrón de lana"* estaba mal categorizado y debía ser `saco`. Me pidió mirarlo bien y tenía razón: la imagen es un **abrigo corto de lana** —largo de abrigo, tweed grueso, bolsillos de parche—. La categoría `abrigo` estaba **bien**; lo que mentía era el nombre. Renombrado a *"Abrigo de lana marrón"*.

## [0.2.164.0] - 2026-08-07

### Added — ver la prenda en grande desde su ficha

Roberto: *"¿cómo le hago para ver en grande la imagen?"*. No se podía — y lo raro es que **el visor ya existía**: lo usan los looks, la maleta y "lleva puesto". Faltaba justo en el clóset, que es donde uno va **a mirar** su ropa. Ahora la miniatura de la ficha se toca.

### Fixed — "Chaqueta" no entraba en el subgrupo Chamarras

El clóset ya separa los Abrigos en **Chamarras · Sobrecamisas · Chalecos**, pero el patrón cubría *chamarra, cazadora, bomber, mezclilla, biker, moto* y **no "chaqueta"** — así que una chaqueta caía al cajón genérico junto a un abrigo largo.

**La categoría `abrigo` está bien** y no se toca: en este modelo `abrigo` significa *capa por clima* (frente a `saco`, que es capa por formalidad), y una chaqueta con cierre lo es. Lo que fallaba era el subgrupo visual, no la clasificación.

## [0.2.163.0] - 2026-08-07

### Fixed — "Esmoquin negro" también era un saco (migración 0127)

La misma clase de bug que arregló la 0126, que no lo cazó porque filtraba por nombres que empiezan con *"Traje"*: una prenda guardada —bien— como `saco`, pero **nombrada como el conjunto entero**.

No es sólo estética. El nombre llega al motor, y un ítem llamado *"Esmoquin negro"* en categoría saco es exactamente el patrón que hizo que un *"Traje marino de lana"* se leyera como traje completo y saliera un look **sin pantalón**. La categoría ya va al prompt; ahora el nombre deja de contradecirla.

2 filas · el pantalón no se toca (*"Pantalón de esmoquin negro"* ya dice lo que es) · idempotente, verificado corriéndola dos veces.

## [0.2.162.0] - 2026-08-07

### Fixed — "Pantalón de traje Esmoquin negro"

Roberto, tras crear el pantalón del esmoquin: *"creo también se tiene que editar el nombre"*. Tenía razón: mi derivación pegaba el prefijo `Pantalón de traje ` delante del nombre del saco, y con un esmoquin salían **dos prendas distintas pegadas** y con mayúscula a media frase.

El pantalón de un esmoquin se llama **pantalón de esmoquin**, y su prefijo es otro. De paso, lo que sigue al prefijo va en minúscula: *"Pantalón de traje Marino de lana"* también se leía a descuido. La fila que ya estaba mal quedó corregida.

### Added — rehacer una imagen que no es de esa prenda

El otro hallazgo del mismo caso: la miniatura del *"Esmoquin negro"* enseña **saco y pantalón juntos**, porque entró por una foto del traje entero y su render salió de ahí. Como prenda es un saco: **la imagen miente**.

Y no había forma de corregirla. El render es idempotente a propósito —para no gastar regenerando lo que ya está— y esa protección, que es la correcta el 99% de las veces, aquí bloqueaba justo lo que hacía falta. Ahora la ficha tiene **"la imagen no es de esta prenda — rehacerla"**, y sólo desde ahí se salta la guarda.

## [0.2.161.0] - 2026-08-07

### Fixed — los candidatos a pareja decían todos "Pantalón de…"

Roberto: *"del saco del traje azul no es claro cuál es el pantalón que va con ese"*. Y no podía serlo: las tarjetas medían 80 px con el nombre en **una línea y truncado**, así que sus cuatro pantalones de vestir se leían idénticos — *"Pantalón de…"*. Lo que los distingue (*marino*, *gris oscuro*) está **al final** del nombre, justo donde cortaba.

**Una lista para elegir cuyas etiquetas son todas iguales no es una lista.** Tarjetas más anchas y el nombre completo, en dos líneas si hace falta.

Y se marca el candidato que **ya es de otro conjunto**: atarlo ahí soltaría el traje al que pertenece, y eso pasaba en silencio.

### Fixed — "créalo" no parecía tocable

La salida para el pantalón que falta —el caso del esmoquin— era texto de color, sin borde ni fondo: se leía como una frase, no como un botón. Roberto: *"al smoking no sé cómo hacer que aparezcan sus pantalones"*. La respuesta estaba en pantalla y no se veía. Ahora es un botón con borde y dice qué hace: **"su pantalón no está en mi clóset — créalo"**.

### Nota — el traje gris que subió SÍ quedó atado

Comprobado en la base: el saco y el pantalón que subió a las 05:09 comparten lazo. La casilla del flujo funciona. El marino es de **antes** de que la función existiera, y por eso hay que atarlo a mano — no es que se hubiera perdido.

## [0.2.160.0] - 2026-08-07

### Fixed — "mala" no decía qué estaba mal

Roberto, en la pantalla de curación visual: *"¿qué significa mala?"*. Buena pregunta: la etiqueta no dice si lo malo es la prenda o el dibujo. Es el **dibujo** — y eso sólo se sabía leyendo el código.

Peor, el subtítulo lo escondía: *"Las que no coincidan no se pierden: nos ayudan a crecer la biblioteca"* explicaba una de las tres salidas y dejaba sin avisar la única que **sí** tira algo.

Las tres salidas, ahora dichas:

| botón | la prenda | la imagen |
|---|---|---|
| **es mía** | entra a tu clóset | se queda como su foto |
| **no es mía** *(antes "no es")* | no entra | se guarda para la biblioteca |
| **salió mal** *(antes "mala")* | no entra | se tira |

Y el subtítulo distingue los dos casos: *"Si no es tuya, la imagen nos sirve para la biblioteca. Si el dibujo salió mal, lo tiro."*. El título deja de ser *"¿Cuáles son tu prenda?"*.

## [0.2.159.0] - 2026-08-07

### Fixed — el cabo suelto de la visión: medido, y peor de lo que dije

Ayer marqué como riesgo la instrucción `varias` añadida al prompt que lee UNA prenda. Medirlo dio lo que no quería oír.

`scripts/vision-deriva.ts` lee la misma foto **tres veces**: dos con el prompt nuevo —eso es el **ruido**, cuánto cambia el modelo consigo mismo— y una con el viejo, que es la **señal**. Sin ese control ningún número significa nada.

| versión | n | z |
|---|---|---|
| 70 palabras a mitad del prompt | 67 | 2.4 · `material` 5 → 14 |
| una cláusula corta | 71 | 1.8 |
| la cláusula, muestra grande | 196 | 2.2 · `temporada` 3 → 16 |
| **nada en el prompt, sólo el schema** | **425** (2 corridas) | **3.05** |

Ni sacándolo del prompt por completo: **era el schema en sí**. `subtipo` z = 3.35, `temporada` z = 2.23. Replicado en dos muestras independientes.

**La solución no era elegir.** La disyuntiva —"o detecto varias prendas, o no toco las lecturas"— era falsa: preguntándolo en una **llamada aparte**, el lector queda byte a byte como estaba (prompt y schema idénticos, deriva cero por construcción) y la detección se conserva entera. Cuesta una llamada de visión más por foto, que en flash-lite es ruido en la factura.

**Y lo que se midió es CAMBIO, no DAÑO:** que una lectura cambie no prueba que empeore. Pero cambiar sin saber si mejora es justo lo que no se hace aquí.

### Fixed — mi propio veredicto estaba mal calibrado

El script cantaba "✅" si señal ≤ ruido × 1.5. Con 402 contra 323 —razón 1.24— dio verde cuando **z era 3.05**. Un cociente no sabe cuántas observaciones tiene detrás. Ahora el veredicto va por z.

## [0.2.158.0] - 2026-08-07

### Verificado — un día entero de cambios NO tocó ningún veredicto del motor

Roberto: *"me preocupa que rompamos algo que ya funcionaba bien… los trajes para bodas y así, yo lo hacía bien"*. La preocupación es correcta y no se contesta con palabras.

`scripts/regresion-reglas.ts` pasa las reglas de ejecución sobre **los 177 looks reales** que el motor ya generó, con el código de hoy y simulando el de ayer:

| regla | antes | hoy | Δ |
|---|---|---|---|
| capa-invisible | 1 | 1 | 0 |
| codigo-de-smoking | 1 | 1 | 0 |
| cueros-que-no-se-hablan | 1 | 1 | 0 |
| traje-desparejado | 2 | 2 | 0 |

**Idéntico.** El único cambio de hoy que llega al motor era la excepción del traje, y como ninguna prenda tiene lazo todavía, es un no-op sobre los datos reales. La métrica perceptual nueva (`kL = 2`) **no la usa ninguna regla** — sólo el clóset.

Lo que esto **no** cubre, y conviene tenerlo presente: el prompt de visión ganó una instrucción (`varias`), y eso sí puede mover otras lecturas. Se mide con el comparador de visión cuando haga falta.

### Added — el motor por fin VE el lazo (v50)

La excepción de la regla evitaba que el motor fuera *castigado* por juntar un saco con su pantalón, pero seguía sin **saber** que son un traje: su propio prompt le dice *"úsalos juntos sólo si de verdad son un traje (misma tela)"* y nada le decía cuáles lo eran. Ahora las dos piezas se marcan.

`PROMPT_VERSION` sube a **v50** aunque hoy salga byte a byte igual que v49 (cero prendas con lazo): sin subirla, el primer look con un traje atado quedaría registrado como v49 siendo otro prompt.

### Changed — de "traje" a "conjunto", y fuera lo imposible

Roberto: *"se ve horrible ahí… cómo va a ser un short parte de un traje"*.

Tenía razón, y **no era cuestión de orden**: ordenar por formalidad bajó la bermuda al tercer puesto, pero seguía ahí. Ahora hay una exclusión dura — short, bermuda, jogger, legging, deportivo, denim, jean, cargo — que **sólo aplica cuando el ancla es un saco**: un conjunto de dos piezas con short existe y es normal.

Y el mecanismo se generaliza: el dato siempre fue genérico (un id compartido), lo específico era la UI. Ahora ata saco ↔ pantalón, top ↔ pantalón, y el chip dice **conjunto** (un traje es un conjunto, no al revés).

**El límite no se mueve:** `conjunto` significa *"se vende como una pieza"*, NO *"me gusta con"*. Si se usa para gustos, la regla de traje desparejado deja de cazar el error para el que existe — y qué combina con qué es el trabajo del motor, no un dato a capturar a mano.

## [0.2.157.0] - 2026-08-07

### Added — crear el pantalón que le falta al saco, con su imagen

Roberto, sobre los trajes que quedaron a medias: *"si tengo el traje, tengo el pantalón y tengo el saco… está raro si no hay imagen del pantalón"*.

En la migración de hace un rato **no** lo creé, y con razón: no sabía si esa persona lo tenía, y crear ropa que nadie tiene es el problema de fondo de estos días. **Que él lo declare cambia las cosas** — deja de ser invención y pasa a ser un dato suyo.

En la ficha de un saco, junto a las candidatas a pareja, sale **"no está en mi clóset — créalo"**: crea el pantalón, lo ata al saco y le genera la imagen.

**Se deriva, no se rellena.** Color, material y temporada salen del saco que sí está fotografiado; lo único que se afirma de más es que un pantalón de traje es formal, que es la definición de la prenda. Lo que el saco no tiene, el pantalón tampoco: un material inventado alimenta las reglas de clima, y el motor sabe tratar un hueco pero no una mentira.

La certeza queda en **`generica`**: la prenda es suya a propósito, pero nadie la ha fotografiado.

El render va **aparte** de la creación: si tarda o falla, la prenda ya existe y el clóset la muestra con su color.

## [0.2.156.0] - 2026-08-07

### Fixed — los 4 "Traje …" que en realidad eran un saco (migración 0126)

Los residuos de la puerta que se arregló en la versión anterior: una foto del traje puesto entrando por "una prenda" dejaba el saco leído como prenda principal y un nombre que dice *"traje"* para algo que es sólo el saco.

No es cosmético: el motor recibe el nombre, y ya leyó una vez un *"Traje marino de lana"* como traje completo y armó el look **sin pantalón**.

**Sólo renombra**, y es a propósito: no crea el pantalón que falta. No sabemos si esa persona lo tiene ni cómo es, y no hay foto suya — inventarle una prenda al clóset es exactamente el problema que llevamos días persiguiendo. El pantalón se da de alta desde la biblioteca (hay *"Pantalón de traje azul marino"* y 4 colores más) y se ata al saco desde la ficha.

Idempotente: el filtro exige que el nombre empiece por "Traje", así que en cuanto se renombra deja de coincidir. Verificado corriéndola dos veces — la segunda toca 0 filas. *"Traje de baño"* queda excluido explícitamente.

## [0.2.155.0] - 2026-08-07

### Fixed — "una prenda" se tragaba el resto de la foto sin decirlo

Roberto: *"en la foto viene tanto el pantalón como el saco… no sé si en las pruebas se tomaba solo como una cosa, 'traje'"*. Tenía razón, y el origen no era el que yo pensaba.

**El catálogo está bien**: tiene *"Saco de traje X"* y *"Pantalón de traje X"* por separado, en 5 colores. Ningún arquetipo se llama sólo "Traje".

**El lector de VARIAS también está bien**: de la foto de un look saca las 7 prendas por separado.

El problema es la tercera puerta. El lector de **una prenda** devuelve UNA por diseño —*"si hay varias, elige la principal"*— y las demás **se perdían en silencio**. Así nacieron los *"Traje marino de lana"* de la base: una foto del traje puesto entrando por ahí, el saco leído como prenda principal, el pantalón desaparecido, y un nombre que dice "traje" para algo que es sólo el saco.

Ahora el lector puede **decir que hay varias**, y cuando lo dice no se limita a avisar: ofrece **"sepáralas todas"**, que pasa **la misma foto** al lector que sí sabe hacerlo — sin volver a elegirla ni empezar de nuevo.

### Fixed — el aviso salía en una puerta de tres

El flujo de una prenda se monta en **tres** sitios (la hoja "Agregar", el bloque "llénalo" del clóset y la hoja "Más"), y sólo cableé el primero. Las tres van iguales; si no, la misma foto avisa o no según por dónde entres.

## [0.2.154.0] - 2026-08-07

### Added — el traje se ve como traje, sin dejar de ser dos prendas

Roberto, viendo su traje partido en dos thumbnails: *"¿debería existir tanto individual como junto? Capaz cuando se guarda como traje se guarda doble"*.

**Guardarlo doble se descartó**, y con motivos concretos: el motor contaría el saco dos veces y podría meter los dos en un mismo look; los conteos del clóset mentirían (114 prendas pasarían a 116 con la misma ropa); y las dos copias se separarían en cuanto alguien editara una — la misma clase de bug que se arregló dos veces hoy.

**Lo que faltaba no era otra fila: era que el lazo se viera.**

- Las dos piezas de un traje llevan la marca **traje** en el mosaico.
- La ficha dice con qué va, con su foto, y deja **desatar**.
- Y deja **atar**: antes el lazo sólo se podía poner al subir la foto, así que quien pasara de la casilla —o quien tuviera el traje de antes— no podía atarlo nunca. Los 4 *"Traje …"* que hay en la base guardados como una sola pieza son justo ese caso.

### Fixed — a un saco de traje le ofrecía jeans

Las candidatas a pareja salían ordenadas sólo por cercanía de color, y a un saco gris carbón le proponía primero unos **jeans** y una **bermuda**. El color por sí solo no sabe que un traje no lleva jeans: en OKLCH el denim oscuro cae cerquísima del carbón — la misma vecindad que hace confundir carbón con azul medianoche. Ahora ordena por **formalidad primero** y color después.

## [0.2.153.0] - 2026-08-07

### Added — "creo que ya la tienes" al subir, no en la limpieza de después

Roberto: *"¿hay algún paso o algo para evitar que carguemos prendas que ya estaban en el clóset? ¿O un aviso?"*. No lo había. Medido:

| | |
|---|---|
| grupos con nombre repetido | 25 |
| de esos, **idénticas** | **10** |
| distintas de verdad (los tres pantalones negros) | 8 |
| **cuántos vinieron por foto** | **31 de 31** |

El flujo de biblioteca sí se protege (no reinserta un arquetipo que ya tienes); el de foto no tenía **ninguna** guarda, y el detector que existe vive en `/admin` — limpieza después del desastre, no aviso antes.

**Avisa, no borra.** 8 de los 25 grupos son prendas distintas de verdad. Apagarla sola quitaría ropa real sin que nadie se entere; un aviso que se ignora cuesta una mirada. Va con la foto de la prenda del clóset, porque sin ver las dos no se puede decidir.

### La regla salió de medir, y tres veces me corrigió

`scripts/calibrar-ya-la-tienes.mjs` contrasta cada variante contra la base real:

| regla | caza | falsas alarmas |
|---|---|---|
| categoría + nombre + color | 10/10 | 12 |
| + material distinto descarta | 10/10 | 2 |
| + material y corte descartan | 10/10 | **0** |
| + corte sólo si es de fiar | 10/10 | 2 ← **ésta** |

**1. El color no era lo que separaba.** El umbral daba exactamente igual de 0.04 a 0.20. Lo que distingue dos prendas que se llaman igual es **de qué están hechas**. La primera versión habría fallado más veces de las que acierta.

**2. Se eligió la variante con 2 falsas alarmas y no la de 0** — a propósito. El corte del catálogo lo traen **491 de 670 prendas asumidas** sin que nadie lo confirme, y se vio en vivo callando un aviso legítimo: una camisa blanca de vestir no avisó porque la "Camisa blanca" del clóset traía corte `recto` inventado. La medición **no puede ver los avisos que se callan** — su referencia son duplicados que ya existen. Una falsa alarma cuesta una mirada; un aviso callado, una prenda repetida.

**3. El umbral de color estaba flojo y lo cazó el navegador, no la calibración.** Unos *"Pantalón chino azul marino"* avisaban contra un *"Pantalón negro"*. Medido: dos lecturas de la misma prenda distan **0.006–0.010**; dos colores distintos, **0.054–0.208**. El umbral estaba en 0.08 — por encima de la diferencia entre marino y negro. Ahora **0.03**, en medio del hueco.

Y un cuarto, de un test escrito mal a propósito de otra cosa: **el color en el nombre no cuenta como parecido**. "Camisa negra" y "Camiseta negra" comparten la palabra *negra*, son las dos `top` y las dos negras. El color ya se compara aparte con matemática; dejar que además cuente como identidad es medirlo dos veces y encima mal.

## [0.2.152.0] - 2026-08-07

### Changed — sólo los colores que de verdad se confunden

Idea de Roberto: *"no tiene caso en cada prenda mostrar las mismas opciones de color; algo que cae entre negro o gris pudiera confundirse, pero nunca con rosa o amarillo"*.

Ahora se ofrecen los **4 más cercanos** al color leído, más un **"otro color"** que abre la paleta completa.

**La puerta abierta no es un detalle de UX, es la condición para que esto sea seguro.** Filtrar por cercanía da por hecho que la lectura es aproximadamente correcta — que es justo lo que falla cuando más falta hace corregir. Un saco marino con luz cálida se puede leer "café", y ahí el color bueno **no está entre los vecinos del café**. Con el filtro cerrado, el único error que importa sería el único imposible de arreglar.

### Fixed — la métrica de cercanía ponía al vino junto al gris carbón

Con las tres componentes de OKLab pesando igual, el vecino más cercano del carbón `#3A3A3C` salía **"Vino" `#5E2A33`**: comparten luminosidad casi exacta, y esa coincidencia pesaba más que la diferencia de croma (uno es neutro, el otro tiene color). A ojo nadie confunde un carbón con un burdeos, pero sí con un negro.

La luminosidad ahora pesa la mitad (`kL = 2`) — que **no es un ajuste a ojo**: es el factor que la CIE fija para textiles en ΔE94, contra `kL = 1` de artes gráficas. En ropa, cambiar de **familia** de color salta más que cambiar de claridad.

Y una corrección de un test mío, no del código: escribí que el segundo vecino del carbón debía ser el negro, y sale **azul marino**. El test estaba mal — *"¿es carbón o azul medianoche?"* es de las confusiones más comunes en sastrería, y en una foto todavía más.

## [0.2.151.0] - 2026-08-07

### Fixed — la paleta de colores invitaba a empeorar el dato

Roberto, sobre su traje: *"es gris muy oscuro, pero no es negro, y el gris que aparece se ve medio claro"*.

Tres cosas encadenadas, y la del medio es la mala.

**1. No se marcaba ningún swatch.** La comparación era por NOMBRE: la visión lee *"gris oscuro"* y la paleta tiene *"Gris"* → no empatan → nada encendido. Es el mismo patrón que el saco que faltaba: el dato existe, la UI no sabe enseñarlo. **123 de 312 prendas con foto (39%)** salían así — *plateado, dorado, marrón oscuro, azul claro, crema, marino, esmeralda…*

**2. Y "corregirlo" destruía el dato bueno.** El color real se guarda como hex exacto leído de la tela. Tocar el gris de la paleta lo reemplazaba: `#3A3A3C` (carbón) → `#8A8A8A` (gris de en medio). O sea que **la prenda se aclaraba**, sin vuelta atrás, y ese hex alimenta las reglas de cuero, las de monocromo y la colorimetría. Dejarlo sin tocar era lo correcto — y la pantalla invitaba a lo contrario.

**3. Faltaba el gris carbón.** No es un capricho: es media sastrería masculina (trajes, abrigos, pantalones de vestir) y el único gris disponible estaba a media escala.

Ahora: el color leído se dibuja como **su propio swatch, primero y encendido** ("el que leí"), la marca se decide por hex y no por nombre, el nombre que se muestra es el que leyó la visión —*gris oscuro*, no *Gris*—, y la paleta suma **Gris oscuro**. El swatch de lo leído no desaparece al corregir: volver es un tap.

## [0.2.150.0] - 2026-08-07

Los tres salen de una foto que subió Roberto —él con un traje puesto— y de lo que vio en la pantalla de confirmación.

### Fixed — faltaba "Saco" en los dos editores de foto

Roberto: *"no entendí… suponiendo que fuera un blazer, ¿en dónde entraría, en top, en abrigo? No sé ahí por qué no lo detectó"*.

**Sí lo detectó.** El schema de visión tiene las 7 categorías y la prenda salió con `categoria: "saco"` — pero la lista de botones sólo tenía 6, sin saco. Sin botón que le corresponda, la prenda aparece con **nada marcado**, y se lee como que el modelo falló.

Peor que cosmético: tocar cualquiera de las otras seis para "arreglarlo" rompía un dato correcto, casi siempre hacia `abrigo` — que es justo el error que el prompt de visión se esfuerza en evitar (saco = por formalidad; abrigo = SOLO capa por clima). **18 prendas de foto son categoría saco y todas pasaron por ahí.**

### Fixed — un traje de verdad disparaba la regla de "traje desparejado"

Roberto pidió que el traje se guardara como conjunto y no partido en dos. Partirlo es correcto y está medido: guardarlo como una sola prenda hacía que el motor armara looks **sin pantalón**. Pero su observación destapó algo peor.

Nada decía que esas dos piezas van juntas — y la regla `traje-desparejado` marca como error exactamente eso: saco y pantalón de vestir del mismo color. **O sea que subir un traje de verdad creaba el par que el motor tiene prohibido juntar.** Tener un buen traje impedía usarlo.

Ahora las dos piezas se pueden atar con un `conjunto`, y la regla deja pasar el par atado (pero sigue marcando el saco de un traje con el pantalón de otro).

**El lazo lo pone la persona, no el código**, y es deliberado: un blazer con un pantalón del mismo tono que NO son traje es justo el error que la regla existe para cazar. Atarlos por parecido apagaría la regla en el único caso donde sirve. Y la pregunta sólo sale cuando hay **exactamente** un saco y un pantalón formal: con dos sacos, "¿son traje?" tiene cuatro respuestas y se contestaría al azar.

### Added — corte y largo en la confirmación, con "no aplica"

Mi número de ayer —*"sólo 36 prendas se quedan sin corte"*— contestaba la pregunta equivocada: medía los **huecos**, no los **errores**. La visión llena el corte en 199 prendas y se guarda tal cual, sin que nadie lo vea nunca; una lectura mala es hoy invisible e incorregible. Es el mismo dato inventado de siempre con otro disfraz.

Ambos aparecen sólo donde cambian el look, y con **"no aplica"** explícito, como pidió Roberto: sin esa salida, la única forma de no contestar es dejar lo que el modelo puso — o sea, aceptarlo en silencio.

## [0.2.149.0] - 2026-08-07

### Fixed — las prendas con el dato inventado eran las únicas que no se podían corregir

Roberto pidió dos cosas: confirmar más atributos al leer fotos, y un icono en el mosaico que mostrara el corte. Medir mandó a otro lado.

**Lo de multiprenda ya estaba.** Nombre, tipo, color y formalidad ya son editables al revisar lo leído, y el modelo marca *"No la vi bien — confírmala"* donde dudó.

**El corte NO debe ir en ese flujo.** De 312 prendas con foto, 199 traen corte; de las 113 sin él, **77 son calzado y accesorios** — donde el corte no significa nada. El hueco real son 36 filas en toda la base. Cobrar un quinto campo por prenda, en el flujo cuyo propósito es la velocidad, para arreglar 36 filas, es mal negocio. La visión ya lo lee bien: el corte es propiedad de la prenda, no del cuerpo, y por eso se ve en una foto de la prenda extendida.

**El hueco real era otro.** La ficha de detalle sólo dejaba editar prendas fotografiadas (`item.source === "photo"`). Efecto: las **670 prendas del catálogo —513 en categorías donde el corte importa—** eran justamente las que traían el dato inventado, y las únicas que no se dejaban tocar.

Ahora la ficha es editable para cualquier prenda, con las siluetas del corte dentro y una línea que dice de dónde salió: *"La marcaste en la lista de básicos — lo de abajo es lo que supongo. Corrígeme."*

**El corte preselecciona pero no confirma.** Sólo un tap en una silueta lo marca como confirmado; guardar tras cambiar el material deja el corte como estaba. Si preseleccionar contara como confirmar, un guardado distraído marcaría como revisado un dato que nadie miró — la mentira exacta que la certeza vino a impedir.

**Sin badge en el mosaico**, y es deliberado: imprimir "recto" en 513 mosaicos donde nos lo inventamos publica una certeza que no tenemos, y frente al clóset propio no responde ninguna pregunta.

### Fixed — la precedencia dejaba invisible tu propia edición

El clóset mostraba el nombre y la categoría **del arquetipo** por encima de los de la prenda; el motor, al revés (`categoriaDeItem`). Con la ficha abierta a todas las prendas eso dejaba de ser un detalle: renombrabas un básico, se guardaba, y en pantalla seguía el nombre viejo. Ahora manda lo que la prenda declara, igual que en el motor. Hoy no cambia nada visible —los 670 nombres propios son idénticos al del arquetipo—; en cuanto alguien edite, sí.

## [0.2.148.0] - 2026-08-07

### Fixed — la pregunta del corte no se podía contestar: faltaba ver la prenda

Roberto, con la card enfrente: *"si me enseñaras una foto de los jeans sería más fácil, pero no sé si es una foto de los jeans que yo subí o porque estaban en la biblioteca y dije que yo los tenía"*.

Son **dos** problemas distintos en una frase, y el segundo es el grave.

**Sin imagen, la pregunta no se puede contestar.** Su clóset tiene varios pantalones oscuros; el nombre "Jeans azul oscuro" no identifica ninguno. Y una pregunta que no se puede contestar bien se contesta al azar — que es **peor que no preguntar**: el dato falso queda marcado como confirmado y el motor deja de desconfiar de él. Justo lo contrario de para lo que existe la certeza.

**Con imagen y sin letrero, la imagen miente.** Estas prendas son, por definición, las que entraron marcando el checklist: la imagen es del catálogo. Si parece suya, la persona contestaría mirando el dibujo en vez de acordarse de su prenda — o sea describiendo la nuestra.

Ahora la card lleva la miniatura, y lleva letrero: **"Imagen del catálogo, no es tu prenda — piensa en la tuya"**. El encabezado dice también de dónde salieron: *"Las marcaste en la lista de básicos: sé que las tienes, pero no cómo te quedan"*.

## [0.2.147.0] - 2026-08-07

### Added — siluetas para que la pregunta del corte se pueda contestar

Roberto, al ver la primera versión: *"poner referencias visuales para que sea un poquito más claro para las personas saber dónde cae"*.

Es la observación correcta, y redefine el problema: **no era cuántas opciones hay — era que "entallado / recto / holgado" no significa nada sin ver a qué se refiere.** Alguien que no piensa en ropa técnicamente no sabe si sus jeans son "rectos".

Tres siluetas monocromas por familia (pantalón y prenda de arriba), en fila para que se comparen **de un vistazo**. Apiladas y sin dibujo, "recto" y "holgado" son dos palabras que hay que imaginar por separado.

**Son dibujos y no fotos, a propósito:** una foto de unos jeans concretos sugeriría que la respuesta es *"los que se parecen a ésos"*, cuando lo que se pregunta es la silueta.

En cada familia solo cambia **una** cosa (cuánto se abre el bajo). Los hombros, la cintura y la cadera quedan fijos: moverlos dibujaría otro cuerpo en vez de otra prenda.

### Fixed — la primera versión de las siluetas no servía

Trazaba cada pieza por separado y salían **diagonales cruzándose por dentro**; las tres opciones se veían casi iguales — exactamente el problema que venían a resolver. Ahora cada silueta es **un contorno cerrado**, que no puede cruzarse consigo mismo. Se vio en el navegador, no en el código.

### Fixed — `certeza` decía dos cosas a la vez

Roberto: *"esta certeza genérica, no entiendo eso"*. **Tenía razón en no entenderla, porque estaba mal.** El campo se usaba para dos cosas:

1. **De dónde vino la prenda** (foto / catálogo / checklist) — un dato de origen, que no cambia nunca.
2. **Si ya confirmó algún detalle** — que sí cambia, atributo por atributo.

Mezclarlas hacía imposible lo que de verdad importa: si confirma el **corte** de unos jeans del checklist, el motor debe saber que el corte es suyo y que el **largo** sigue siendo del catálogo. Con un nivel global, o toda la prenda es confiable o ninguna.

Ahora los atributos confirmados viven en `attrs.confirmados` (`["corte"]`) y `certeza` vuelve a significar solo el origen. El motor deja de marcar APROXIMADO **el atributo confirmado**, no la prenda entera.

### Notes — la basura que salió al mirar los datos

**17 calzados y 7 accesorios tienen `corte`** en el catálogo. Un zapato "recto" no significa nada: el campo se rellenó por rellenar. No los toca nadie porque la pregunta ya excluye esas categorías, pero queda anotado.

## [0.2.146.0] - 2026-08-07

### Added — "afinemos 3 prendas": preguntar solo donde el dato cambia el look

La otra mitad de la certeza (v49). Guardar que un dato es asumido hace al motor **prudente**; confirmarlo lo hace **exacto**.

Pero preguntar todo sería deshacer justo lo que el checklist de básicos vino a resolver: **catalogar el clóset no debe tomar horas**. Así que se pregunta donde el dato **cambia el look** y donde la prenda **se usa**:

| filtro | por qué |
|---|---|
| solo prendas **asumidas** | las de foto ya tienen su dato |
| solo donde el corte **importa** | el corte de unos lentes no cambia ningún look |
| solo si hay un corte **inventado** | sin él, el motor no afirma nada falso |
| solo si **se ha usado** | preguntar una que nunca entró a un look es cobrar sin dar |
| **de a 3** | es un goteo, no un formulario |

Ordenadas por **usos**, que es donde el dato falso más pesa. En el clóset de Roberto: de 78 asumidas, **29 califican** — y las encabezan sus *"Jeans negros"* con **14 usos** y un `corte: recto` que nadie confirmó.

### Los detalles que hacen que no se sienta un formulario

- **Cada pregunta dice cuánto se usa la prenda** (*"la he usado en 14 looks"*). No es decoración: es la respuesta a *"¿y por qué me preguntas esto?"*.
- **"Ahora no" siempre visible** y **"saltar esta"** por pregunta — quizá ya no la tiene, o no se acuerda. Obligar a contestar convertiría el goteo en un muro.
- **Plural o singular según la prenda**: *"¿cómo te quedan?"* para unos jeans, *"¿cómo te queda?"* y *"entallada"* para una camisa.
- Las opciones están **en palabras de persona** ("ajustados al cuerpo"), no de catálogo ("entallado") — aunque se guarde el valor del catálogo.

### Al confirmar, la prenda pasa a `generica` — no a `exacta`

`exacta` está reservado a lo que la visión leyó de su foto. El resto de los detalles (largo, manga) siguen viniendo del arquetipo, y **prometer más certeza de la que hay es justo el problema que esto arregla**.

### Verificado en el navegador, contra el clóset real
Aparece con 3 preguntas, responder guarda (`corte: holgado`, `certeza: generica`) y avanza a la siguiente cambiando a singular femenino. La prueba se revirtió al terminar.

## [0.2.145.0] - 2026-08-07

### Added — la certeza de cada prenda (v49)

Roberto: *"el motor trata igual 'subí la foto de mis jeans' y 'marqué que tengo jeans'"*.

Al medirlo salió **algo peor que un dato faltante: uno inventado que parece real.** Al marcar el checklist de básicos, el alta **copia los atributos del arquetipo del catálogo**. Unos *"Jeans negros"* que la persona solo marcó llegaban al motor con **`corte: recto`** — un dato que nadie confirmó y que el motor no podía distinguir de uno leído en su foto. Con eso se alimentan reglas de proporción y tips de styling.

**En el clóset de Roberto son 79 de 114 prendas (69%).**

Tres niveles en `items.certeza`: **exacta** (su foto, leída por la visión) · **genérica** (eligió esa prenda del catálogo a propósito) · **asumida** (marcó el checklist). El backfill es conservador: todo lo que no venga de foto queda como asumida — equivocarse hacia menos certeza hace al motor prudente; hacia más, lo hace mentir con seguridad.

En el prompt van marcadas como **APROXIMADOS**, con la instrucción de qué hacer: *usar la pieza con confianza, no construir el look sobre esos detalles*. El corte **sigue yendo** — esconderlo dejaría al motor sin nada donde hoy tiene algo.

### Added — `scripts/prompt-comparar.ts`: el ciclo completo, estrenado

Congelar → correr → juzgar → comparar. **v48 contra v49**, los 14 briefs del pool, mismo clóset y mismo barajeo, **$1.64**:

| | |
|---|---|
| v49 gana | 9 |
| v48 gana | 5 |
| diferencia | +0.020 |
| **t** | **0.18 → dentro del ruido** |
| harían falta | ~35 briefs |

**v49 no muestra mejora medible, y hay una razón de fondo:** la rúbrica juzga por **nombre, color y material** — no ve el corte. El efecto de este cambio vive en proporción y fit, que ninguna dimensión mide directamente. **El instrumento no puede ver este cambio**, y decirlo es más honesto que buscarle un número.

Se queda igual porque **es corrección de información, no optimización de calidad**: el motor dejó de recibir un dato inventado como si fuera real. Eso es correcto tenga o no efecto medible.

### Notes — la limitación del método que la primera corrida destapó

`correrCongelado` ejecuta **solo el generador**, no el pipeline completo: no pasa por el critic ni por la reparación en código. Se vio en el `wow`, que salió **2.30 y 2.40** contra los ~3.0 del eval — porque **el tip lo produce el juez**, y aquí no hay juez.

Como el recorte afecta **igual a las dos versiones**, la comparación pareada sigue siendo válida. Pero los niveles **absolutos** de aquí no se pueden leer junto a los del eval. Quedó escrito en el archivo.

## [0.2.144.0] - 2026-08-07

### Added — congelar una versión del prompt para poder correrla después

Roberto: *"eventualmente sí tenemos que guardar los códigos para cuando saquemos la versión 49 y así hacer comparaciones… como los frontier labs, ver si sale mejor el 48 contra el 49"*.

**No podía esperar a "eventualmente", y por una razón de tiempo:** el prompt vive en el código y **dos versiones no se pueden cargar a la vez** en el mismo proceso. Cuando el repo vaya en v49, v48 seguirá en un commit de git pero ya no habrá forma de *ejecutarla* junto a la nueva. Congelarla mientras está viva es trivial; reconstruirla después es arqueología.

`scripts/prompt-congelar.ts` guarda el `system` y el mensaje de usuario **ya renderizado** para los 14 briefs del pool; `lib/engine/prompt-congelado.ts` lo ejecuta. El schema se reconstruye del clóset, así que la llamada es reproducible exactamente.

**v48 ya está congelado** (14 briefs, 374 KB) y **verificado ejecutándose**: 5s, $0.027, tres looks válidos.

### Notes — lo que el congelado no reproduce, y hay que saberlo

- **Si el clóset cambia**, el congelado pide prendas que ya no existen. `correrCongelado` lo detecta y **falla claro** en vez de generar looks fantasma con un enum recortado — eso mediría el clóset, no el prompt.
- **Las reglas y el juez son los de HOY**, no los de entonces. A propósito: lo que se compara es el prompt, y dejar el resto igual es lo que hace la comparación limpia.
- **El barajeo del clóset queda fijo** en el snapshot. Es lo correcto: las dos versiones verán el mismo orden y la diferencia no podrá venir de ahí.

### Added — el paso queda escrito en `docs/como-decidir-un-cambio-del-motor.md`

Congelar es **parte de subir de versión**, no un extra que se recuerda.

## [0.2.143.0] - 2026-08-07

### Added — el instrumento estrenado, y `docs/como-decidir-un-cambio-del-motor.md`

Primera decisión tomada con el comparador pareado: **¿la reparación en código (v47) ayuda o estorba?** Era el único cambio del día que **toca los looks por su cuenta** —añade una camiseta, cambia un zapato— y el único sin medir.

Flag `sinRepararEnCodigo` + variante en el catálogo, **regla pre-registrada antes de generar**, 12 pares, **$0.74**.

### Notes — el veredicto: indistinguible, y se queda

| | |
|---|---|
| Producción gana | 7 |
| Sin reparación gana | 5 |
| diferencia media | +0.019 pts |
| **t** | **0.13 → dentro del ruido** |
| para resolverlo harían falta | ~50 pares (~$12) |

**La regla pre-registrada decía:** *"si |t| < 2 se declara indistinguible y se QUEDA como está (ya está en prod y no hay evidencia de daño)"*. Se cumple lo escrito.

**Y hay un argumento que el marcador no mide y sí sostiene el cambio:** a igual calidad, la reparación en código resuelve el **47% de las violaciones sin una sola llamada** y deja limpios al **37% de los looks** que traían algo roto. Misma calidad, menos latencia y menos costo — eso basta.

**Una hipótesis que queda anotada, no concluida:** por dimensión, la reparación sale **peor en clima** (4.22 contra 4.54) y **mejor en color** (4.38 contra 4.04). Con 12 pares eso es ruido perfectamente posible, pero si se repite tendría sentido: añadir una prenda por regla puede desajustar la banda térmica.

### Lo que de verdad cambió

Antes: ocho versiones shippeadas en un día sin poder demostrar que ninguna mejorara, y ~$26 por corrida sin conclusión.

Ahora: **$0.74 y doce minutos para saber que no sé** — que es infinitamente mejor que creer que sé.

## [0.2.142.0] - 2026-08-07

### Added — el instrumento pareado: la rúbrica juzga A contra B sobre los MISMOS briefs

**El problema, medido:** dos corridas del eval **con el mismo código** dieron 76% y 88% de aprobación. Doce puntos. Con esa varianza, comparar dos versiones con una corrida cada una no distingue una mejora del ruido — y así se decidieron cuatro versiones del motor hoy, todas con la honestidad de decir *"esto no es concluyente"*.

**La varianza que domina es la del DÍA, no la del motor.** Un brief de lluvia con clóset corto produce peores looks que uno de diario templado, y qué briefs toquen a cada corrida mueve el promedio más que el cambio que se quiere medir. Comparar A y B sobre el **mismo** brief cancela esa varianza por construcción: es la diferencia entre medir dos personas con la misma báscula y medirlas en dos básculas distintas.

El comparador **ya** corría los dos lados sobre el mismo brief; solo esperaba el voto humano para decidir. `scripts/comparador-juzgar.ts` deja que la rúbrica juzgue, y el marcador sale en la pantalla de la corrida.

### Notes — validado contra el veredicto que Roberto ya había votado

Sobre las 20 parejas del veredicto Opus-contra-Gemini, **$1.40**:

| | |
|---|---|
| Gemini gana | **14** |
| Producción gana | 6 |
| diferencia media | **−0.196 pts** |
| **t** | **−2.65 → señal** |
| para detectar +0.2 pts | **~22 pares** |

Y dice **dónde**: la diferencia se concentra en **estilo (3.20 → 3.65)**, la dimensión que más ha costado todo el día.

**Ese "~22 pares" es el punto de todo esto.** Sin parear hacían falta ~169 looks por lado (~$26) y aun así el ruido del día se comía el resultado.

### Notes — y el aviso que impide que este número se use mal

Esa corrida **cambia de modelo**, y ahí la rúbrica **no decide**: un juez Claude tiende a preferir looks escritos por Claude. Está en `rubrica.ts` desde que nació, y sin el aviso el número saldría igual de convincente en pantalla. Se muestra en el script **y** en la UI.

Lo curioso, y lo que hace la señal más creíble no menos: el juez es Sonnet (Claude) y **prefirió Gemini** — o sea, contra su propio sesgo esperado.

**Lo que esto decide:** iteraciones de prompt y de reglas, donde los dos lados corren el mismo juez y su sesgo se cancela. **Lo que no:** coronar un modelo. Eso sigue siendo el voto ciego humano.

## [0.2.141.0] - 2026-08-07

### Added — la bota de montaña no es calzado de calle

Roberto, sobre unas Columbia de senderismo a 8°C despejado: *"no deberían ir a menos que esté nevando — se ve ruidosa, le rompe la madre al look"*. Es calzado **funcional, no estilístico**: suela dentada y refuerzos técnicos gritan montaña en una banqueta. Y en México no nieva.

**La excepción, que fue mi pushback y él aceptó:** con lluvia y sin otro calzado que aguante, la bota se queda. **Funcional feo gana a bonito empapado.**

### Changed — el color se juzga en OKLCH, no en RGB

`lib/engine/color-perceptual.ts`. La distancia euclidiana en RGB **no separa el matiz de la luminosidad**, así que dos colores oscuros y desaturados siempre "se parecen": café chocolate `#5C4433` y burdeos `#5C2A2E` medían **26.5** —por debajo del umbral de 60— y la regla de cueros los daba por el mismo café.

En OKLCH sus matices están a **40°**, que es lo que el ojo ve.

**Dos fuentes independientes apuntaban aquí**, que es cuando este proyecto actúa: el juez visual lo cazó antes que ninguna regla (*"el cinturón marrón chocolate desentona con los mocasines burdeos"*), y el research que trajo Roberto llega a lo mismo desde la literatura — *"conviene trabajar con CIELAB/CIELCH u OKLCH, donde están separadas perceptualmente la luminosidad, el croma y el matiz"*.

Se eligió **OKLab sobre CIELAB** por dos razones prácticas: se calcula desde sRGB con aritmética directa, y corrige el defecto conocido de CIELAB con los azules — que en este catálogo son media paleta (marino, denim, azul rey).

Un detalle que importaba: un color casi acromático **no tiene matiz**. El ángulo de un gris es ruido numérico, y compararlo haría que dos grises idénticos parecieran colores opuestos.

### Notes — verificado sobre los 295 looks de las siete corridas

`cueros-que-no-se-hablan` marca **16 (5%)** y **caza uno de los 👎 de Roberto**.

Marca **uno que él aprobó**, y vale la pena decir cuál: *"Mocasines burdeos + Cinturón café"* — **exactamente el caso que el juez visual había señalado**. Ahí Roberto y el juez visual discrepan, y con un solo caso no se puede decidir quién tiene razón. Queda para la siguiente calibración.

## [0.2.140.0] - 2026-08-07

### Added — dos reglas de clima que faltaban (v48)

De la calibración de v47 por Roberto: **30 looks, 26 👍, 4 👎 (87%)**, con el acuerdo más alto hasta ahora — **90% con el juez de texto y 90% con el visual**.

Pero **de sus 4 rechazos el código cazó CERO**, y tres eran de clima, que es justo lo comprobable. Dos se volvieron regla:

**`blazer-no-es-abrigo`.** La regla del frío se conformaba con cualquier pieza de zona "capa", y el blazer lo es — así que un saco de lana a 8°C pasaba como si abrigara. Roberto: *"para hacer frío ahí falta una capa; que tuviera un abrigo encima del blazer, o un crew neck entre la camisa y el blazer"*. Las dos salidas que él nombró son las que la regla acepta.

**`lana-en-calor`.** El prompt lo pide desde v4 (*"nada de lana ni tejidos pesados en calor"*) y aun así salió un pantalón de lana a 29°C soleado. Roberto: *"la lana es muy calurosa para soleado"*. Lo que el prompt pide y no se cumple, se comprueba. La **lana fría** queda excluida: existe justo para el verano.

### Fixed — la categoría manda sobre el nombre

La primera versión de `blazer-no-es-abrigo` marcó un look que Roberto **había aprobado**: un *"Blazer marrón de lana"* que en el catálogo tiene **categoría `abrigo`** — es una pieza pesada que sí hace de capa exterior, y la regla lo juzgó por su nombre.

El nombre es una heurística; la categoría es un dato.

### Notes — verificado sobre los 295 looks de las siete corridas

| | |
|---|---|
| looks marcados | **4 (1%)** |
| **de sus 4 👎, cazan** | **2** |
| looks aprobados marcados | **0** |

Precisas, no un colador: recogen los dos rechazos de clima sin tocar nada de lo que aprobó.

## [0.2.139.0] - 2026-08-07

### Changed — primero el código, después el juez (v47)

La pregunta de Roberto: *"¿cuando hay un intento, se rehace el outfit o se corrige? Muchas de las cosas que fallaban era nada más 'ay, te faltó esto'. Es como decir 'te faltó ponerte calzones' — no es que tengas que cambiarte toda la ropa porque no traes calzones."*

**Rehacía.** El reintento de v46 le devolvía el look entero al mismo juez, con libertad sobre las cinco prendas, para arreglar que faltara una camiseta. Podía volver con otro look completo — perdiendo lo que ya estaba bien y cobrando una llamada por ello.

`lib/engine/reparar.ts` lo hace **quirúrgico**: toca UNA prenda, la que causa la violación, y comprueba que no aparezcan violaciones nuevas. Y va **antes** del juez, así que en los casos que resuelve del todo **no hay segunda llamada** — ni latencia ni costo.

| se arregla en código | cómo |
|---|---|
| `sueter-sin-base` | **añade** la base más neutra del clóset |
| `frio-sin-abrigo` | **añade** el abrigo |
| `lluvia-sin-impermeable` | **añade** la capa que repele |
| `mocasin-en-frio`, `lluvia-calzado` | **sustituye** el calzado |

Lo que **no** toca, a propósito: `traje-desparejado`, `cueros-que-no-se-hablan`, `capa-invisible`, `codigo-de-smoking`. Elegir "otro pantalón cualquiera" no arregla un traje desparejado — hay que ver **cuál**, y eso es criterio.

### Notes — medido sobre las 135 violaciones reales del eval

**El código solo resuelve el 47%**, y deja **limpios sin ninguna llamada al 37%** de los looks que traían algo roto. Las dos violaciones más frecuentes las arregla **al 100%**:

| regla | resueltas |
|---|---|
| `mocasin-en-frio` | **31/31** |
| `sueter-sin-base` | **29/29** |
| `lluvia-calzado` | 1/1 |
| `cueros-que-no-se-hablan` | 2/17 |

La corrida de v47: **0% de violaciones** y `armado` en **4.37 / 4.69** — el más alto de las siete corridas del eval.

**Lo que sigue sin poder afirmarse:** que suba la calidad general. El aprobado dio 80%/86%, dentro del rango de 76-94% que las siete corridas han mostrado **con distintos códigos y también con el mismo**. Esa varianza es el problema de fondo, y el arreglo sigue siendo el diseño pareado.

## [0.2.138.0] - 2026-08-07

### Added — se comprueba la reparación del juez (v46)

Nadie miraba el resultado del reparador. Ahora, tras reparar, se vuelven a correr las reglas sobre el look que el juez devolvió; si queda algo roto se le devuelve **la lista exacta** y se le da **un** intento más — y el segundo resultado **solo se acepta si dejó menos roto que el primero**.

### Fixed — mi diagnóstico anterior era falso, con el número que lo prueba

Le dije a Roberto que *"el juez ignora hallazgos verificados"*. **Es falso.** Medido sobre las cuatro corridas del eval:

| | |
|---|---|
| violaciones antes del juez | **91** |
| reparadas por el juez | **87 (96%)** |
| quedaron rotas | 9 |
| **introducidas POR el juez** | **5** |

Vi el residuo sin su denominador. El juez repara casi todo; lo que nadie veía es que **introduce violaciones nuevas al arreglar otra cosa**. Ese es el hueco que esta comprobación cierra, y es más chico y más específico de lo que anuncié.

### Notes — el hallazgo que vale más que el cambio: la varianza entre corridas es ENORME

Las dos corridas de v46, **con el mismo código**, dieron **76% y 88%** de aprobación. Doce puntos.

Eso obliga a retirar varias lecturas de hoy: comparar dos versiones con una corrida cada una **no puede distinguir** una mejora de 5-10 puntos del ruido. La primera corrida de v46 dio 76% y llegué a escribir que el cambio había empeorado los looks (z = 2.19); la segunda mostró que era varianza.

Lo que sí sostiene la evidencia: **las violaciones de reglas bajaron de 8% a 0% y 3%** en las dos corridas — eso es consistente y es lo que el cambio garantiza por construcción, no por estadística.

Lo que NO se puede afirmar: que mejore (ni que empeore) la calidad general. **El instrumento sigue sin poder para eso**, y el arreglo es el mismo que ya está anotado: diseño pareado — las dos versiones sobre los MISMOS briefs.

## [0.2.137.0] - 2026-08-07

### Fixed — la regla del suéter aplicaba una convención masculina a todos

Roberto, calibrando: *"si hay un suéter, debe haber una playera abajo… al menos para hombre, no sé si para mujer, porque las mujeres son otro boleto"*. **Tenía razón, y el research lo confirma** (`docs/decisiones/base-bajo-el-sueter-2026-08-07.md`).

La base bajo el punto es **convención masculina**: la lana pica, absorbe el sudor, y el suéter se lava menos. En el guardarropa femenino **no es regla** — llevar el punto a piel es una elección normal y el camisol es opcional.

`sueter-sin-base` no distinguía género, así que marcaba como error algo correcto en la mitad de los clósets. Ahora solo dispara con `gender === "hombre"`, y **sin género declarado tampoco**: en la duda, no inventar el error.

Es el mismo sesgo que ya costó dos correcciones en `alcance.ts` — aquí al revés.

**Y una base que faltaba:** el cuello tortuga bajo un suéter de pico. Estaba excluido *como suéter* pero no contaba *como base*, aunque es el clásico de invierno.

### Fixed — el tenis de malla en lluvia

Roberto: *"sí vetaría lo de la lluvia, como unos Ultraboost, que son los tenis de tela; pero [el de piel] sí puede ser de preferencia"*.

`MATERIAL_SE_ARRUINA` solo tenía "lona" y "tela", así que la malla técnica pasaba limpia. Entran **malla, mesh, knit, primeknit, flyknit**. El tenis de piel **sigue pasando**: vetarlo daría falsos rechazos — mucha gente sale con tenis bajo lluvia.

### Notes — la calibración de Roberto sobre v45

**32 looks: 28 👍, 4 👎 (88%).** Acuerdo con el juez de texto **88%**, con el visual **78%**.

De sus 4 rechazos: el juez visual cazó **0** y el de texto **1**. Y el del suéter **el código SÍ lo cazó** — la regla disparó, el juez la recibió y el look llegó igual.

**Eso apunta a un fallo distinto y más grave: el juez ignora hallazgos verificados.** Medido en las cuatro corridas, **9 violaciones sobrevivieron al juez**, 5 de ellas `traje-desparejado`. No falta criterio — falta que lo que ya se detecta se aplique. Es el siguiente arreglo.

## [0.2.136.0] - 2026-08-07

### Added — el nombre (y el material) bajo cada prenda del calibrador

Roberto: *"si hay un pantalón o camisa, no sé si es de lino o qué, y eso influye"*.

Hay una razón más fuerte que la comodidad: **el juez de texto SÍ recibe el material** (`lookParaRubrica` se lo manda). Si quien calibra juzga sin él, el acuerdo compara dos criterios sobre **dos informaciones distintas** — y ese número es justo el que decide si la rúbrica sigue siendo confiable.

El material solo aparece **cuando el nombre no lo dice ya**: "Chamarra de piel negra" no repite "piel", pero "Pantalón de vestir gris" gana su "· lana". En una pantalla donde cada línea compite con la foto, repetir es ruido.

## [0.2.135.0] - 2026-08-07

### Added — el "por qué no" al marcar 👎

Roberto, calibrando: *"si pongo 'no', que me puedas dar un input box de por qué no"*. Ahora el 👎 **se detiene y pregunta**; el 👍 avanza solo.

Es el dato más valioso de toda la calibración: un 👎 sin motivo dice que algo falló, **con motivo dice QUÉ** — y eso es lo que se convierte en regla. La caja lo dice explícitamente: *"para funeral debe ser traje negro, no marino" sirve; "no me gusta" no*.

`⌘↵` guarda y sigue. Hay salida sin motivo, para no convertir la fatiga en abandono. Y en el revelado los motivos salen agrupados como **"candidatos a regla"**, separados de los desacuerdos con los jueces.

### Added — el render dentro del calibrador

Roberto: *"sin el render no estoy seguro"*. Botón **"ver cómo queda puesto"** (tecla `R`), bajo demanda y cacheado en `eval_briefs.tryons`.

**Nunca automático**: cuesta ~$0.13 y ~15s por look, así que renderear los 40 de una corrida costaría más que la corrida entera. Y va **después** de la cuadrícula a propósito — la cuadrícula mide la composición, que es lo que el motor decide; el render lo interpreta un modelo de imagen que alucina.

Usa `lib/tryon.ts`, el mismo núcleo que producción. La guarda del avatar quedó verificada en vivo: pedirlo desde la sesión de otro admin devuelve `closet_ajeno` en vez de renderear con la cara equivocada.

### Changed — el funeral pide NEGRO, y el marino queda descartado

Roberto, sobre un look real de la corrida: *"era un traje azul marino. Para funeral debe ser traje negro; sería menos peor una camisa blanca, pantalón negro y un suéter gris oscuro — se ve mejor, pero no azul."*

En México el luto es negro y **el marino se lee como oficina**. La regla entra completa, incluida su salida: si el clóset no da un traje negro, es mejor armar **piezas sueltas oscuras** que sacar un traje marino entero — *el conjunto correcto en el color equivocado se nota más que el conjunto suelto en el color correcto*.

## [0.2.134.0] - 2026-08-07

### Changed — el calibrador, rediseñado para que calificar sea rápido y ciego

Roberto: *"métele cabeza"*. Cuatro cambios, cada uno con su razón:

**Un look a la vez, grande.** Era una lista de 30 con miniaturas de 80px. Las prendas ahora van a **314px** en cuadrícula: calificar ropa mirando estampillas no es calificar.

**Con el teclado**: `←` 👎 · `→` 👍 · `↑` saltar · `⌫` atrás. Son 30 juicios seguidos y cada tap ahorrado se multiplica por 30.

**Los jueces NO se ven hasta el final.** Antes se revelaban look por look, y eso contamina exactamente lo que se mide: el acuerdo vale como evidencia sólo si la marca se emitió a ciegas. Mismo principio que el voto ciego del comparador.

**Sin `router.refresh()` por marca.** Se guarda en segundo plano y la pantalla avanza sola. Recargar entre look y look hacía la tarea lenta justo donde la fatiga decide si se termina o no.

Y la muestra **se congela al montar**: si se reordenara con cada marca, el look recién calificado saltaría de posición.

### Added — el revelado es la cosecha, no la calificación

Al terminar (o cuando se pida), aparece el acuerdo con cada juez **y la lista de desacuerdos** con lo que dijo cada uno. Ahí es donde salen las reglas nuevas: o el juez ve algo que el humano no, o el humano ve algo que a la rúbrica le falta decir. El porcentaje solo dice si la rúbrica sigue siendo confiable; los desacuerdos dicen qué hacer.

## [0.2.133.0] - 2026-08-07

### Added — el motor por fin puede decir "no puedo"

Roberto: *"boda de etiqueta y el usuario no tiene traje. Debería decir NO y no permitir; no es que 'ok, pues puede con unos jeans más un suéter'. Va a haber casos en los que no haya prendas y no se pueda."*

Tenía razón, y el motor estaba **construido** para no poder decirlo. El juez sí rechaza un look irreparable, pero el piso de 2 del pipeline lo rescataba igual, con este comentario al lado: *"mejor un look mediocre que menos de 2"*. Esa premisa es cierta para el día a día y **falsa para una boda de etiqueta**: ahí no hay nada que ponerse, y decirlo vale más que inventarlo. Un stylist que te manda de jeans a una boda no pierde medio punto de rúbrica — pierde toda su credibilidad.

`lib/engine/alcance.ts` lo comprueba **en código y antes de gastar un token**: "¿tiene saco?" es una pregunta verificable, no una opinión, y un modelo al que se le pide honestidad puede igual armar algo y llamarlo formal — es lo que ya hacía.

Solo se pronuncia en **formal y gala**; en casual y semiformal un "no puedo" sería falso. Y en gala el esmoquin **avisa pero no bloquea**: un traje oscuro impecable es una respuesta legítima, y el prompt ya lo decía.

En Hoy es una **pantalla propia, no un error**: dice qué falta, ofrece agregar esa prenda y deja la salida de pedir otra cosa (quizá el evento no era tan formal).

### Fixed — dos sesgos de género en mi propia regla, cazados midiendo

Al probar contra los **24 clósets reales** de la base, bloqueaba 8 — incluido el de una usuaria con **82 prendas**. Dos causas, las dos mías:

1. **"Sandalia" como excluyente duro.** Sus *"Tacones nude de tira"* vienen del catálogo con `subtipo: "sandalia"`, que es correcto — y mi regla los tiraba. Una sandalia de tacón es calzado de boda; el excluyente sólo valía para calzado masculino.
2. **El saco como indispensable para todas.** Para una mujer, blusa de vestir + pantalón de vestir + tacón es un look formal completo. Exigir blazer le negaba el código a media población.

Tras arreglar los dos: **6 de 24**, todos clósets de 11 a 24 prendas a los que de verdad les falta la pieza.

La lección quedó escrita en el archivo: un excluyente sólo entra si es categórico para **cualquier** persona; en la duda, dejar pasar. **Un falso "no puedo" es peor que un look mediocre**, porque le niega a alguien algo que sí tenía.

## [0.2.132.0] - 2026-08-07

### Changed — la mano de stylist deja de ser opcional (v45)

El prompt del generador decía *"cuando el clóset lo permita, el look lleva UNA decisión visible"* y remataba con *"si el clóset solo da para lo simple, lo simple BIEN HECHO es la decisión"*. **Dos puertas de salida en la misma frase**: no decidir nada siempre era defendible. Y el motor las usaba — el juez escribió *"la camiseta blanca, bomber negra y jeans negros son el básico más genérico posible; se siente más piloto automático que styling"*.

Ahora cada look debe llevar una decisión **nombrable**, y el campo `analisis` la escribe antes de comprometer el outfit. Más **la prueba del piloto automático**: *¿alguien que NO sabe de moda habría armado exactamente esto abriendo su clóset sin pensar?* Si sí, no hay decisión.

La guarda de siempre se queda y se refuerza: jamás forzar una pieza con tal de tener algo que nombrar. **Una decisión mala es peor que una decisión sobria.**

Va en el generador y no en el critic porque el paso anterior ya descartó al critic: la variedad de gestos subió 37% y el wow no se movió.

### Notes — el efecto es real en dirección, pequeño en tamaño, y NO significativo

| dimensión (texto) | v44+gestos | v45 |
|---|---|---|
| ocasión | 4.62 | 4.67 |
| clima | 4.51 | 4.53 |
| armado | 4.23 | **4.42** |
| estilo | 3.26 | **3.50** |
| color | 3.92 | **4.28** |
| **wow** | 2.90 | **3.08** |
| aprobado | 92% | 94% |

**Suben las 6 de 6.** Test de signos: p = 0.031 — pero **ese p está inflado**: las dimensiones no son independientes (un look bueno las sube todas a la vez), así que cuenta como evidencia direccional, no como prueba.

Por dimensión, nada alcanza señal. El Welch del wow contra su antecesor da **t = 1.18**; y dos corridas del MISMO prompt difieren en 0.08 (t = −0.51), que es la escala del ruido.

### Notes — el hallazgo metodológico: el diseño no tiene poder

Con sd = 0.65 y ~37 looks por corrida, detectar un efecto de +0.2 con 80% de poder pediría **169 looks por lado — 5 vueltas al pool cada uno, ~$26**. Estamos midiendo diferencias de 0.2 con una regla cuya resolución es ~0.3.

La salida barata no es más muestra sino **diseño pareado**: correr los dos prompts sobre los MISMOS briefs y comparar par a par elimina la varianza entre días, que es la que domina. Es exactamente lo que el comparador ya hace — con la rúbrica de juez en vez del voto humano, que es el uso para el que la rúbrica sí sirve (iterar prompt, no coronar modelo).

## [0.2.131.0] - 2026-08-07

### Added — el repertorio de gestos del critic, y la métrica que lo vigila

Atacando el wow (2.98, la nota más baja del eval). El diagnóstico no era falta de tips —eran 40 de 40— sino que **casi todos decían lo mismo**: "deja X abierto" en 24 de 40, seis veces más que el siguiente gesto.

**Y el prompt lo pedía, literalmente.** `critic.ts` decía *"NO ves la prenda (solo tipo/color/formalidad), así que prioriza movimientos SEGUROS: dejar una capa abierta"*, y marcaba fajar y cuffear como *"de RIESGO"*. La premisa **ya era falsa**: desde v38 `describeItem` manda corte, largo, manga y subtipo, y este juez los recibe. Llevaba versiones creyéndose más ciego de lo que estaba.

Ahora tiene un **repertorio explícito con la condición de activación de cada gesto** (fajar pide largo regular; cuffear pide que el calzado se vea; arremangar pide manga larga) y la orden de no caer en el gesto fácil por default.

También se quitó *"NO pongas tip en todos los looks"*: este juez revisa **un outfit a la vez y no ve los otros**, así que esa cuota era imposible de cumplir por construcción.

### Added — `lib/engine/gestos.ts`: variedad de gestos, la métrica anti-Goodhart

El wow lo califica un juez, y en cuanto se optimiza el prompt contra ese juez la nota deja de medir. La variedad de gestos es un **conteo sobre el texto que el motor produjo**: da igual lo que el juez opine. Es la métrica primaria del wow; la rúbrica queda de termómetro secundario.

**El principio, aprendido a golpes: el gesto es el VERBO, no el sustantivo.** Un tip nombra varias prendas y solo una es sobre la que se actúa; las demás son el efecto ("deja la chamarra abierta para que se vea la camiseta contra **los botines**"). La primera versión contaba cada mención y por eso reportaba variedad inexistente.

### Notes — qué pasó: la variedad subió, el wow NO

| | antes | después |
|---|---|---|
| **dominancia** (1.00 = un solo truco) | **0.60** | **0.38** |
| equilibrio | 0.69 | 0.80 |
| gestos distintos | 7 | 6 |
| abrir-capa | 24 | 15 |
| cuello | 4 | 12 |
| accesorio (el nudo de la corbata, nuevo) | 1 | 6 |
| **wow (juez de texto)** | **2.98** | **2.90** |

**La concentración bajó de verdad (−37%) y el wow no se movió** (0.08 sobre ~40 looks está dentro del ruido). Y el repertorio **se redistribuyó más que ampliarse**: bajó abrir-capa, subieron cuello y accesorio, pero desaparecieron proporción y abotonar y fajar casi. Cambió un monocultivo por un duocultivo (abrir-capa + cuello = 27 de 39).

**Conclusión: el gesto no es el cuello de botella del wow.** Eso descarta la hipótesis principal y apunta a la otra mitad — la decisión del look, que es del generador, no del critic.

### Notes — verificado antes: el 5 del wow SÍ es alcanzable

Cero cincos en 40 looks admitía dos lecturas, y la equivocada habría invalidado todo el trabajo siguiente. `scripts/wow-alcanzable.ts` le da al juez looks escritos a mano para sacar 5: **el caso extremo sacó wow 5** (y 5 en ocasión, armado, estilo y color); el control deliberadamente plano sacó **2**. La escala discrimina; el margen es del motor.

Dato de paso: el gesto del look que sacó 5 fue *"arremanga el blazer dos vueltas por encima del puño de la camisa"* — arremangar aparecía **3 veces en 40** looks reales.

## [0.2.130.0] - 2026-08-07

### Added — el juez con ojos de colorimetría (r8 / rv3), con los DOS extremos

Roberto: *"casi todo lo que me sugiere es verde esmeralda o vino — son los que me favorecen, pero hay colores que están bien; no un pastel ni un mostaza, pero sí un azul marino. No seamos estrictos forzando únicamente los que favorecen, permitiendo también los neutrales"*.

El juez ahora recibe su paleta (mejores / prestados / evita, **con hex** — dos "vino" distintos no son el mismo vino) y la califica con una vara de **dos lados**, que es lo que la hace útil:

- Un color de su EVITA cerca de la cara → **2**.
- Un **NEUTRAL** cerca de la cara (marino, gris, camel, blanco) → **4, y está bien**. Explícitamente: *"NO lo castigues por no ser uno de sus colores estrella"*.
- Uno de sus colores → **5**.
- **Y el otro lado:** repetir el mismo color estrella sin ninguna otra decisión de color → **baja a 3 aunque le favorezca**. *"Favorecer es el piso, no el objetivo."*

**Por qué el segundo lado no es opcional:** un juez que solo premiara "está en su paleta" volvería al motor MÁS monótono — que es exactamente el síntoma que Roberto describe. Y ya estaba pasando: en la primera línea base el **wow salió 3.16, la nota más baja de las cinco**.

Funcionó a la primera. De la corrida nueva, el juez escribió: *"todo el look se resuelve en el mismo negro/charcoal de siempre sin ningún guiño de color que hable de su arquetipo"*. Eso es la monotonía cazada, no el color que apaga.

### Added — catálogo de tipos de evento (v44)

*"Podríamos tener ya opciones: una comida, cena, cita, boda — y sobre eso vamos afinando más"* (Roberto). `lib/eventos.ts`: boda, cena con amigos, comida familiar, cita, comida de trabajo, fiesta, graduación, funeral.

**Sustituye la pregunta de formalidad; no se suma a ella.** Cada tipo trae su formalidad por defecto —que es justo lo que la gente no sabe traducir (*"si lee formal, coctel, gala o etiqueta no sabe cuál es el dress code"*)— editable detrás de un disclosure para el caso raro. Nadie tiene ese problema con "una boda". Si se sumara, "evento" pasaría de una pregunta a dos.

Y cada tipo aporta lo que la formalidad **no** captura: en la boda hay fotos y protagonistas a quienes no hacer sombra; el funeral pone el no-destacar **por encima del estilo y de la colorimetría**; la cita se ve de cerca, así que lo que toca la cara pesa más.

### Fixed — la boda de noche NO es black tie (lo cazó el propio eval)

La primera versión subía boda y fiesta un escalón de noche. El eval lo cazó en una corrida: el juez exigía **esmoquin con moño y charol** en los dos looks de boda. En México una boda de noche en salón es traje oscuro y corbata — el black tie se especifica en la invitación. El pool medía un estándar que no es el de aquí y el motor "fallaba" contra una vara equivocada. Ahora **solo la cena con amigos sube** (la diferencia entre comer y cenar con los mismos amigos sí es real).

### Notes — línea base v44 · r8/rv3 · pool v6 (40 looks, $2.70, cero errores)

| dimensión | texto | visión | vs v43 (texto) |
|---|---|---|---|
| ocasión | 4.58 | 4.95 | = |
| clima | **4.65** | 4.68 | **+0.27** |
| armado | 4.28 | 4.47 | −0.10 |
| estilo | 3.38 | 3.98 | −0.19 |
| color | 4.10 | 4.20 | *nueva* |
| wow | **2.98** | 3.33 | −0.18 |
| aprobado | **93%** | **95%** | +1 |

**Violaciones de reglas: 0%** (era 3%). El juez de producción reparó 50%.

**Estilo y wow siguen siendo las dos más bajas, y no bajaron por casualidad: la vara subió.** El motor cumple ocasión y clima casi perfecto y se queda en "correcto pero plano" — la etiqueta que Roberto inventó para el 3 del wow.

### Added — `N_POOL` exportado
El pool creció de 13 a 14 briefs (entró el funeral) y el 13 estaba escrito a mano en tres archivos. La clase de número que se queda atrás en silencio y deja un brief sin medir.

## [0.2.129.0] - 2026-08-07

### Added — el módulo de evales: la curva del motor contra sí mismo

Idea de Roberto: *"como los frontier labs, que tienen sus criterios de evaluación y van viendo cuando sacan un modelo nuevo cómo mejora comparado con los pasados — así vemos cómo nuestro motor va mejorando contra el motor pasado, aprovechando el learning loop y las reglas"*.

**`/admin/evales`** corre el pool congelado de días con el motor VIGENTE y lo califican los tres jueces automáticos (reglas de código + rúbrica de texto + rúbrica visual), **sin voto humano**. Todo queda clavado a `{prompt_version, modelo, pool, versiones de las rúbricas}` y la lista de corridas es la curva.

**Por qué es otra pantalla y no el comparador:** el comparador es la **balanza** (A contra B, ciego, voto humano, decide un cambio); el eval es la **banda de medir** (una variante, jueces automáticos, dice el nivel). Uno decide, el otro vigila.

**Y sobre quitar los jueces de producción** (Roberto: *"habría un punto en el que ya ni siquiera tendría que tener jueces"*): la pantalla mide la **tasa de reparación** por versión justamente para eso. Las rueditas se quitan cuando los datos muestran que ya no las tocas, no por fe — hoy repara 57%, así que todavía no.

### Added — la dimensión ESTILO en las dos rúbricas (r7 / rv2)

*"Un juez con sombrero de stailist: ¿el outfit es OK considerando los gustos de la persona y el estilo que buscaba?"*. Hueco real: el motor recibía la marca de estilo y **el juez no**, así que ignorar los gustos salía con 5. Ahora el juez lee las MISMAS líneas que el motor (referencia + sus palabras + arquetipo destilado).

**La excepción de Roberto, codificada:** *"si una persona tiene su estilo boho y va a una boda de gala, no tiene mucha holgura"*. **La formalidad ACOTA al estilo, no al revés** — en casual el estilo manda; en formal/etiqueta solo cabe en detalles y no se castiga por "no verse de su estilo". Y sin estilo declarado la dimensión queda neutra y **no se promedia**: un 3 constante con cara de medición ensuciaría la comparación entre corridas.

### Added — calibración humana, la defensa anti-Goodhart

Un juez contra el que se optimiza deja de medir. La pantalla sirve una muestra de **20-30 looks** (prioriza los no marcados y **los que texto y visión vieron distinto**, que es donde una marca humana informa más) y reporta el acuerdo de cada capa contra el humano. Los jueces solo se revelan **después** de marcar.

### Notes — la primera línea base (v43 · Gemini 3.5 Flash · r7/rv2)

37 looks, 13 días del pool v4, **$2.39**, cero errores.

| dimensión | texto | visión |
|---|---|---|
| ocasión | 4.59 | 4.92 |
| clima | 4.38 | 4.49 |
| armado | 4.38 | 4.49 |
| **estilo** | **3.57** | **4.19** |
| **wow** | **3.16** | **3.51** |
| promedio | 4.02 | 4.32 |
| aprobado | 92% | 92% |

**Las dos más bajas son las dos que no son "no romper nada": estilo y wow.** El motor cumple ocasión y clima casi perfecto y se queda en "correcto pero plano" — que es literalmente la etiqueta que Roberto usó para el 3 del wow.

Reglas de código: **3% de looks con violación** (1 de 37). El juez de producción **reparó 57%** y rechazó 0.

### Fixed
- `RUBRICA_TRUNCADA` real en la primera corrida: la dimensión nueva alargó el análisis y 700/900 tokens quedaron cortos. Truncar sale más caro que el margen — se paga la llamada entera y no queda nota. Ahora 900 (texto) y 1100 (visión).

### Added — `scripts/eval-correr.ts`
Correr un eval completo desde la terminal (media hora sin nadie mirando) y llegar al marcador ya hecho. Llama `lib/evales/paso.ts`, el MISMO archivo que la pantalla: no hay arnés que pueda derivar del producto.


## [0.2.128.0] - 2026-08-07

### Added — la rúbrica que MIRA

Idea de Roberto: *"hemos visto que yo veo cosas que tú no ves. Igual el modelo de visión ve cosas que yo hubiera visto, y nos podemos ahorrar; lo metemos como última capa del loop"*. El diagnóstico es exacto: **cuando él vota ve una cuadrícula de FOTOS; el juez de texto solo ve nombres**. Todo lo que vive en la imagen y no en el nombre —el tono real, la textura, si dos piezas se pelean a la vista— le es invisible.

`lib/engine/rubrica-vision.ts` le pasa al modelo de visión **las mismas fotos que ve el humano al votar**, con el mismo brief y el mismo schema que la rúbrica de texto (si cambiara la vara, la comparación no diría cuál ve más sino que miden cosas distintas).

**Lo que NO juzga, a propósito: el try-on renderizado.** Ese lo inventa un modelo de imagen que alucina, así que juzgarlo sería juzgar al renderizador y no la decisión del motor — un buen outfit con mal render saldría castigado. Y cuesta ~$0.13 y 16s por look, contra las fotos que ya existen.

### Notes — medido sobre los 116 looks marcados del veredicto

| | acuerdo | de sus 21 👎 |
|---|---|---|
| rúbrica de texto | 80% | caza 7 |
| **rúbrica visual** | **83%** | caza 7 |

**De los 11 👎 que hoy no caza nadie, la visión caza 2.** Modesto — pero el costo es **$0.19 por 116 looks** ($0.0016 cada uno, **5× más barato que el juez de texto**), y uno de los dos hallazgos es notable:

> *"La mezcla de café y gris carbón junto con el vino resulta discordante"*

Es **exactamente el patrón que los datos de Roberto habían mostrado** (café+negro+gris, 46% de 👎, p = 0.009) y que se decidió NO convertir en regla por muestra chica. El juez visual lo levantó solo, sin conocer ese análisis. Dos fuentes independientes apuntando al mismo sitio.

El otro: *"la camisa de lino de cuello cubano es demasiado informal para un blazer sastre"* — un desajuste de registro que el nombre de la prenda no delata.

**Cobertura combinada de los 21 👎: de 10 (48%) a 12 (57%).** Se gana el lugar como **buscador de reglas**, no como compuerta — por lo mismo que el juez de texto: lo que gatea la generación deja de poder evaluarla.

### Fixed

- **La puerta común solo admitía UNA imagen.** Juzgar un look es ver todas sus prendas juntas; ahora `Peticion.imagenes` acepta la lista y los tres adaptadores (Anthropic, Gemini, OpenRouter) la mandan en orden.
- **El schema de la escala, en el mínimo común denominador.** Anthropic rechaza `minimum`/`maximum` en enteros y Gemini rechaza `enum` de enteros — las dos se descubrieron corriendo, con 136 y 116 llamadas fallidas. Queda el entero pelón, con el rango en el prompt y la validación al leer (`normalizarNota`), que es donde una validación puede hacer algo.

## [0.2.127.0] - 2026-08-07

### Changed

- **El motor de outfits pasa de Opus 5 a Gemini 3.5 Flash.** Es lo que dice la regla que Roberto escribió **antes** de votar, sobre 20 pares ciegos del pool v4: pares **6-5** (con el voto huérfano excluido), defectos **5 contra 3** (dentro del doble permitido) y **clima 0 contra 1**. Las tres condiciones se cumplen.

  **Lo que esto NO dice es que arme mejores looks**: con **p = 1.000** son indistinguibles, y la regla obliga a declarar el motivo real — **costo −42%** ($0.152 contra $0.260 por generación) y **latencia −44%** (27s contra 48s), que es tiempo que la persona siente esperando.

  **Solo el motor de outfits.** La cápsula ideal y el viaje siguen en Opus: el veredicto midió outfits y nada más, y extrapolar a lo que no se midió es exactamente lo que este comparador existe para no hacer. Revertir es una línea.

  *(Corrección honesta: había recomendado esperar porque los espejos salieron 0/2. Investigándolo, **uno de esos dos flips fue el bug del voto huérfano**, no inconsistencia de Roberto. La razón para dudar era mía.)*

### Fixed

- **La guarda de "sin API key" seguía clavada a Anthropic** mientras el motor ya corría en Gemini: sin la llave de Google el motor habría tronado con un error opaco en vez del `sin_api_key` limpio que la ruta traduce. **Lo cazó su propio test en el mismo momento del cambio.** Ahora la llave se elige por proveedor.

### Notes — verificación de las 5 reglas nuevas, sin votar a nadie

6 briefs donde cayeron las violaciones, los dos motores, medido con el chequeo determinista:

| | veredicto (antes) | verificación (ahora) |
|---|---|---|
| violaciones totales | 41 de 117 looks (**35%**) | 3 de 35 (**8.6%**) |
| las 5 reglas nuevas | 26 | **0** |

Y el crítico cita las reglas al reparar: *"cambié los mocasines burdeos por botines para que no se congele con este frío"*, *"le meto la camiseta blanca"*, *"el blazer suelto con pantalón negro distinto lee como separates; lo cambié por el traje marino"*. **24 de 35 looks reparados antes de que nadie los viera** — que es exactamente el principio que pidió Roberto.

## [0.2.126.1] - 2026-08-07

### Added

- **`separates-en-evento-formal`**, y es la regla mejor respaldada de toda la tanda: salió de **dos fuentes independientes que no se hablan**. Roberto la escribió cuatro veces votando (*"No mantuvo el traje completo"*, *"a menos que el pantalón y saco sean del mismo traje, esto está mal"*) y **el juez automático la levantó solo**, en looks distintos: *"el blazer marino con pantalón gris es un combo de separates, no el traje oscuro que pide una boda formal de noche en salón"*. Blazer con pantalón de otro juego es correcto en la oficina y corto en una boda; la regla solo dispara con formalidad formal o de gala, y solo si el clóset tiene traje.

### Notes — medido: ¿debe el juez ser una compuerta del pipeline?

Roberto: *"si el juez está detectando cosas, podemos meterlas en una iteración antes… que se corrijan los errores que detecta"*. El principio es correcto — **si una máquina detecta un error, que no llegue al humano** — y ya está construido así: las reglas de código viajan al crítico como hallazgos verificados y él repara (`verdict: reparado` en los reviews).

Lo que los datos dicen sobre añadir el **juez** como segunda compuerta, medido sobre los 117 looks del veredicto:

| de los 21 looks que Roberto marcó 👎 | los caza |
|---|---|
| el código solo | 3 |
| **el juez solo** | **2** |
| los dos | 5 |
| **nadie** | **11 (52%)** |

El juez aporta **2 catches únicos de 21**. Como compuerta es débil, cuesta 3 llamadas más por generación, y —lo grave— el momento en que gatea la generación **deja de poder evaluarla**: todo look habría sido filtrado para pasarle.

Pero como **buscador de reglas** vale oro: sus 7 rechazos únicos son casi todos de registro (*"demasiado urbano/motero para una oficina"*, *"separates, no el traje que pide una boda formal"*), y de ahí salió la regla de arriba. El camino que sí compone: **el juez encuentra el patrón → se escribe la regla en código → el código hace la pasada previa**. Determinista, gratis, y no se puede adular.

## [0.2.126.0] - 2026-08-07

De la cosecha del veredicto: 4 reglas nuevas, un bug mío de la pantalla de votar, y **dos preguntas contestadas con datos en vez de con opinión**.

### Fixed

- **Se podía votar un look que solo un lado armó**, y ese voto contaba para la mayoría del par. Es lo que hizo que el par 6 saliera "empate" y su espejo "gana Gemini": la **única** diferencia entre los dos era un voto emitido contra un lado vacío. Se leyó como que Roberto fue inconsistente cuando el inconsistente era yo. Ahora ese look dice que no se vota y por qué.

### Added — las reglas, todas salidas de sus comentarios

- **`sueter-sin-base`**: la observación más repetida del veredicto — **7 comentarios** de "falta t-shirt abajo", en los dos motores. Textual: *"en un suéter tiene que haber casi siempre algo más abajo, tipo polo, playera o camisa, deberíamos añadir eso a la rúbrica"*. El cuello tortuga queda fuera: es cerrado y va a piel por diseño.
- **`zona-duplicada`**: *"metió dos pares de zapatos"* (mocasines burdeos + zapato formal negro) y *"metió suéteres repetidos"*. Dos criterios porque el cuerpo no es simétrico — pies y piernas admiten **una sola** prenda aunque sean de tipos distintos; el torso solo prohíbe repetir el **mismo tipo**, porque camiseta bajo camisa es exactamente lo que pide la regla de arriba.
- **`manga-corta-con-saco`**: *"Manga corta con saco jamás!!"* — dos veces en el mismo veredicto y con signos de admiración.
- **`mocasin-en-frio`**: ver abajo.

### Notes — las dos preguntas, contestadas con sus 309 looks marcados

Roberto pidió investigar el mocasín en frío y las combinaciones de color, reconociendo que era *"opinión personal"*. Sus propias marcas dan la respuesta:

| | 👎 | vs línea base 16% | p |
|---|---|---|---|
| mocasín **en frío** | **44%** (n=9) | frío sin mocasín: **6%** | **0.038** |
| mocasín fuera del frío | 16% (n=85) | igual que la base | — |
| **café + negro + gris** | **46%** (n=13) | — | **0.009** |
| café + gris (sin negro) | **4%** (n=23) | el mejor de todos | — |
| café + negro (sin gris) | 13% (n=24) | normal | — |

**El mocasín se volvió regla**: el problema no es el mocasín, es el mocasín *en frío* — el mismo escote y suela fina que ya lo descalifican en lluvia. Repartido en 4 briefs y los dos motores.

**El color NO se volvió regla, a propósito.** La señal es fuerte y limpia (p = 0.009, 11 briefs distintos), pero una regla de "café+negro+gris = mal" marcaría **7 looks que Roberto aprobó** — entre ellos *"Tortuga y lana en clave chocolate"* y *"Charcoal bien capeado"*. El patrón que se alcanza a ver es que el café falla cuando aparece **huérfano** entre neutros fríos, y funciona cuando se repite o cuando no compite con negro. Con n=13 eso es una hipótesis, no una regla: escribirla ahora sería castigar looks buenos por una correlación que no está aislada.

## [0.2.125.2] - 2026-08-07

### Fixed

- **La pantalla donde se califica el comparador mostraba la clave cruda.** Roberto, votando el veredicto: *"aquí no está tan claro al decir formal cuál era el dress code del evento"*. Decía `Pidió: "una boda de noche, en salón" · formal` — la misma jerga que la app ya le traduce al usuario, sin traducir para **quien juzga**. Un dato que no se puede leer no se puede calificar. Ahora dice **"traje y corbata (formal · etiqueta)"**, con el ancla del género del dueño del clóset.
- **Y la causa: esa tabla vivía escrita CUATRO veces** — wizard, prompt del motor, rúbrica y la pantalla de votación. Cuando el criterio cambió ayer ("formal es traje y corbata, no esmoquin") se actualizaron tres y **la cuarta se quedó atrás**. Ahora vive en `lib/formalidad.ts` y las cuatro la leen de ahí. Es la misma consolidación que ya se hizo con el código de trabajo (`lib/dress-code.ts`), por la misma razón.

## [0.2.125.1] - 2026-08-07

### Changed

- **Pool de briefs v4: el trabajo se parte igual que la lluvia.** Roberto: *"pero podríamos tener un día que sí veo cliente y otro que no"*. Y no es solo cobertura — **sin el flag explícito, un clóset con código "depende del día" haría que TODOS los briefs de trabajo corrieran en modo cubrirse-en-medio**, así que el veredicto habría medido el hedge en vez del criterio. Su perfil es justamente ese caso.

  Los tres briefs de trabajo declaran ahora si ve cliente, y entra **un par espejo a mismo clima** (templado con cliente / día normal, 18°C los dos): lo único que cambia es el flag, así que mide directo si el motor distingue. Un motor que arme lo mismo en los dos falló — y ese fallo no se veía en ningún lado.

  Verificado con el prompt real: el mismo brief a 18°C produce *"HOY NO VE CLIENTE: no lo sobrevistas de junta… sin saco obligatorio"* contra *"HOY SÍ VE CLIENTE: sube el registro — saco o blazer… hoy NO es día de jeans"*.

- Las etiquetas de esos briefs pasan de "oficina" a "trabajo", igual que la app.

## [0.2.125.0] - 2026-08-07

### Added

- **"¿Hoy ves cliente?" — la pregunta del día para quien dijo "depende del día".** Roberto preguntó qué pasaba si elegía esa opción, y la respuesta honesta era: **era la peor atendida de las cuatro**. El motor se cubría en business casual y le pasaba la pelota al tip, así que salía mal por los dos lados — corto el día de cliente, tieso el día que no. Y es precisamente la persona para quien la respuesta sí cambia (*"trabajo en home office pero cuando veo cliente me visto más formal"*).

  Elegir "depende del día" **es la persona diciendo que ese dato es del día, no de ella** — así que ahora desbloquea un toggle en el wizard, igual que el paraguas: solo lo ve quien lo eligió, default "no", y **no se persiste** (es del día). Con la respuesta el motor deja de hedgear: día de cliente pide saco y descarta jeans; día normal dice explícitamente que **no lo sobrevista**.

  Verificado end-to-end: con "sí veo cliente" el motor armó *blazer marino + camisa blanca + zapato formal*, y el tip fue *"deja el blazer desabotonado al caminar y abotónalo justo al sentarte con el cliente"*. Prompt **v43**, rúbrica **r6**.

## [0.2.124.1] - 2026-08-07

### Added

- **El código de vestimenta del trabajo, editable en Perfil** (`/perfil/trabajo`). Lo cachó Roberto antes de lanzar el veredicto: *"¿no debería yo antes en mi perfil contestar la info de trabajo para probar la calibración y así poder correr las pruebas bien?"*. Tenía razón por partida doble — **el comparador corre sobre el perfil de quien califica**, así que sin el dato los briefs de trabajo se generan sin calibrar y no prueban nada; y la pregunta del wizard se hace **una sola vez**, así que contestar mal era permanente y quien nunca eligiera "trabajo" no tenía forma de darlo.

### Fixed

- **La pregunta se sentía repetida, y con razón.** El quiz de estilo de vida ya pregunta *"¿cómo son tus días entre semana?"* con "Oficina formal / Oficina creativa o casual". Son cosas distintas —aquella describe la **forma** de la semana (multi: oficina, remoto, estudio) y alimenta la cápsula; esta el **registro** de la ropa y alimenta el piso de formalidad— pero si no se dice, nadie lo nota. Ahora las dos pantallas tienden el puente: *"Me dijiste que tu día es oficina creativa o casual — esto es lo que me falta: qué significa eso en ropa"*.

  Es justo la distinción que le faltaba a Roberto para poder calificar: *"oficina creativa o casual"* no dice si eso es camisa sin saco o jeans y camiseta.

## [0.2.124.0] - 2026-08-06

Última pieza de calibración antes del veredicto nuevo. Idea de Roberto: *"para desbloquear el modo de oficina el usuario debería de responder algunas preguntas de calibración"*.

### Added

- **"¿Cómo te vistes para trabajar?", una sola vez.** "Oficina" no es un registro: son cuatro, y sin saber cuál el motor adivinaba. Roberto no pudo calificar un look de trabajo en la corrida de verificación — *"depende del tipo de oficina… el look está padre pero depende"* — porque ni el motor ni él tenían el dato. Mismo patrón que "evento" a secas y que el clima sin traducir: **una pregunta que el producto nunca hizo, y sin la cual ni el motor acierta ni el humano califica**.
- **Se pregunta la primera vez que eliges "trabajo", no en el onboarding**: quien nunca use la ocasión no paga fricción. Se guarda en el perfil (`work_dress_code`, migración 0118) y no se vuelve a preguntar — es un dato de persona, no de día (a diferencia del paraguas).
- Cuatro opciones, con **la ropa de titular y la jerga de pista**, y **por género** (mismo criterio que la formalidad): *traje o al menos saco* · *camisa o polo, sin saco* · *jeans y estoy bien* · **depende del día**. Esa última no es relleno: Roberto la pidió sin nombrarla (*"igual hay una cena de trabajo importante donde sí importe ir de traje"*), y al motor le da una salida accionable — arma en business casual y explica en el tip cómo subir o bajar el registro.

### Changed

- **"Oficina" → "Trabajo"** en toda la app. La palabra dejaba fuera a quien no trabaja en una. La clave guardada no cambia (vive en `outfits` y en `last_objective`); solo la etiqueta.
- El motor (**v42**) y la rúbrica (**r5**) reciben el código. Sin él, la rúbrica lo dice explícitamente y **no castiga** por no acertarle a un registro que nadie declaró.

## [0.2.123.1] - 2026-08-06

### Fixed

- **La formalidad se preguntaba en jerga que la gente no entiende.** Roberto: *"la mayoría de la gente tiene el problema de que si lee formal, coctel, gala o etiqueta, no sepa cuál es el dress code que implica"*. Tiene razón — preguntar con una palabra que la persona no entiende no es preguntar. **Se invirtió la jerarquía**: la ROPA es el titular y la palabra de la invitación es la pista. Funciona en los dos sentidos: quien no conoce las palabras elige por lo que se pondría; quien trae la invitación busca su palabra ahí.
- **Y va por género**, porque el ancla concreta lo es: *"traje y corbata"* no le dice nada a una mujer — y la usuaria objetivo de este producto es mujer. Hombre ve "saco, sin corbata / traje y corbata / esmoquin"; mujer ve "de coctel / vestido largo o midi / vestido largo de gala". El wizard no recibía el género; ahora sí (Hoy y onboarding).
- **"Un evento" ya no se salta la pregunta de formalidad en el onboarding.** Quien elegía "un evento" en el onboarding recibía su **primer** look sin que nadie le preguntara si era una boda de etiqueta o una cena — justo el hueco que vuelve incalificable el resultado. Un tap de más para ellos; el resto no lo nota.

## [0.2.123.0] - 2026-08-06

De la corrida de verificación: los **dos** motores fallaron idénticamente en el brief nuevo de boda, y los comentarios de Roberto fueron quirúrgicos.

### Fixed

- **"Formal" mandaba al motor al esmoquin.** Los dos motores sacaron esmoquin para "boda formal de noche"; Roberto: *"en una boda mexicana formal jamás iría alguien así vestido… la gente va de traje y corbata"*. Es **el mismo hueco que el clima**: una suposición cultural que nunca se escribió. Ahora las etiquetas usan **el vocabulario de la invitación** — `formal` = traje y corbata (y prohíbe explícitamente el esmoquin), `etiqueta rigurosa` = esmoquin con su código completo. La clave guardada no cambia; sí la etiqueta, la ayuda en pantalla y lo que recibe el motor (**v41**) y la rúbrica (**r4**).
- **La regla del smoking tenía dos huecos, y son exactamente los dos comentarios de Roberto.** No miraba el **cinturón** (*"Smoking no lleva cinturón"* — era la única diferencia entre el esmoquin que aprobó y el que rechazó) y solo cazaba "corbata que no es moño", nunca "sin nada al cuello" (*"falta moño de Smoking"*, que marcó **incluso en el look que aprobó**). Las dos ahora se comprueban.

### Notes

Los votos de Roberto dan el estándar completo, y no es "esmoquin vs traje": traje marino + corbata → 👍 los dos motores · esmoquin sin cinturón → 👍 (*"falta moño"*) · esmoquin **con** cinturón → 👎 · blazer con cuello tortuga o camisa negra → 👎 los dos.

## [0.2.122.2] - 2026-08-06

De Roberto votando la corrida de verificación: abrió la pestaña "Look 3" y un lado estaba vacío, sin explicación.

### Fixed

- **"Este lado no armó un 3º look" se leía como un fallo, y no lo es.** Investigado: ese lado **generó 2 looks**, el juez no rechazó nada (2 looks, 2 reviews). El prompt pide *"2 o 3 outfits"* — entregar 2 es una respuesta legal. Ahora el mensaje lo dice, y la pestaña se marca con "–" para que no prometa una comparación que no existe.

### Added

- **"looks por par" en el marcador.** Entregar 2 es legal, pero **es menos**, y hasta hoy no se veía en ninguna parte — Roberto lo descubrió por accidente al abrir una pestaña vacía. Medido sobre los 93 lados de la base: **producción entregó 3 el 100% de las veces (47/47); Gemini, el 94% (30/32)**. Diferencia chica, pero es entrega real y ahora se mide en vez de aparecerse.
- El promedio se calcula **solo sobre lados que entregaron algo**: un lado que tronó ya se cuenta como error y bajarle además el promedio lo castigaría dos veces por lo mismo (con su test).

## [0.2.122.1] - 2026-08-06

### Fixed

- **El mocasín se colaba a la lluvia.** Roberto lo vio votando la corrida de verificación: un look con chamarra impermeable ✓ y **mocasines negros**. La regla nueva miraba solo el material, y el mocasín es de **piel** — pasaba limpio. Medido en la corrida: **5 de los 17 looks de lluvia** traían mocasín.

  Las dos cosas que dijo Roberto son ciertas a la vez: *"Mocasín en lluvia no aplica"* (su voto del veredicto) y *"tenis de piel o con suela grande, botines Chelsea… seamos un poquito más tolerantes"* (su criterio). No se contradicen porque **la diferencia no es de qué está hecho el zapato sino de cómo**: el Chelsea cubre el tobillo, el tenis de suela gruesa te levanta del charco, y el mocasín es escotado y de suela fina — el agua entra por arriba.

  Ahora **la forma manda sobre el material**: mocasín, náutico y sandalia caen siempre; bota, botín, tenis y zapato formal los sigue juzgando el material, como pidió. El orden importa — al revés, la piel absolvía al mocasín.

- El estándar se actualizó en los **tres** lugares que tienen que decir lo mismo: el código (`reglas-ejecucion`), el prompt del motor (**v40**) y la rúbrica (**r3**). Si el juez calificara con una vara distinta a la que el motor recibe, mediría otra cosa.

## [0.2.122.0] - 2026-08-06

### Added

- **La rúbrica automática (r2) + su medición de acuerdo.** Idea de Roberto: "la rúbrica va a tardar demasiado viéndolo yo — automatizarlo, un learning loop". `lib/engine/rubrica.ts` califica un look contra su brief con 4 dimensiones derivadas de sus 32 comentarios reales (ocasión, clima, armado, y **wow como escala** — su etiqueta "correcto pero plano" es el 3), más un `aprobado` global. El juez recibe **el mismo brief que el motor** (plan, formalidad, paraguas): calificar "evento" a secas era justo lo que a Roberto le impedía votar.
- **El gate que la mantiene honesta**: `scripts/rubrica-acuerdo.ts` la corre contra las 148 marcas 👍/👎 ya emitidas (a ciegas, ya pagadas) y mide el acuerdo. r1: 61%. r2 (un ancla precisada): **70%** — todavía nivel "filtro grueso", no autopiloto. Las discrepancias restantes están dominadas por el juez aplicando **el estándar de hoy** (calzado en lluvia, capas en templado) a looks v38 que Roberto marcó antes de fijar ese estándar — sus propios comentarios contradicen varios de sus 👍 ("mocasín en lluvia no aplica" en un look con 👍). La calibración real viene de marcas frescas sobre looks v39.
- Escrito en el código lo que la rúbrica **no** puede decidir: modelos. Un juez Claude prefiere looks de Claude; esa decisión se queda con el voto ciego humano.

## [0.2.121.0] - 2026-08-06

El clima, que resultó ser el hueco más grande del motor. Sale del veredicto de Gemini: 4 de los 6 defectos de clima de toda la corrida cayeron en el brief de lluvia — **y los dos motores fallaron ahí**, producción incluida.

### Fixed

- **El prompt decía la temperatura y nunca qué significa vestirse a esa temperatura.** Literalmente `Clima de hoy: 18°C, nublado.` y nada más. Que Opus acertara era suerte: adivinaba el registro mexicano. Gemini adivinó distinto y apiló lana sobre lana sobre lana a 18°, dos veces. La app **ya tenía** esa traducción —el selector de clima dice "Templado · manga larga ligera"— pero nunca llegaba al motor. Ahora sí, y con las **mismas cinco bandas** que ve la usuaria: si la pantalla promete una cosa y el motor entiende otra, pidió una cosa y recibió otra (`queSePoneA`, prompt **v39**).
- **La lluvia viajaba como una palabra suelta.** Ahora dice qué exige — y además **se comprueba en código**, porque una instrucción que se puede ignorar no es una garantía: producción, con el prompt afinado 38 veces contra Claude, igual mandó mocasines a la lluvia.

### Added

- **Regla `lluvia-calzado`**: el criterio es el **material**, no el tipo de zapato — palabras de Roberto: *"unos tenis de piel o con suela grande… seamos un poquito más tolerantes"*. Piel y sintético pasan; ante, gamuza y tela no; las sandalias caen aunque sean de piel. **Es el fallo que de verdad importa**: en 2 de los 3 casos de Gemini la chamarra impermeable SÍ estaba y el look se caía por unos tenis. Una regla sobre la capa exterior —lo que yo iba a escribir— habría pasado por encima de los dos.
- **Regla `lluvia-sin-impermeable`**, condicionada al paraguas.
- **"¿Llevas paraguas?"** en el selector de clima, y solo cuando dice que llueve (cero fricción para quien no le llueve). Idea de Roberto, y es más que un refinamiento: **el paraguas tapa el torso pero no los pies**, así que abre la capa de arriba y deja el calzado firme. Sin esa distinción, la temporada de lluvias entera colapsaría a la misma chamarra impermeable. Default en "no" — no contestar cae del lado seguro.
- **Pool de briefs v3**: la lluvia se parte en dos, con paraguas y sin él. El de "con paraguas" mide algo que hasta hoy no se medía: la **sobre-aplicación** de la regla (un motor que igual te encaja la impermeable aunque ya no haga falta).

### Fixed (de paso)

- **El mapeo brief → motor estaba copiado en dos lados y ya había derivado**: `scripts/ver-prompt.ts` no pasaba `paraguas`, así que imprimía "NO lleva paraguas" para el brief que sí lo lleva. Una caja negra que miente es peor que no tenerla. Ahora hay un solo traductor (`peticionDeBrief`).

## [0.2.120.1] - 2026-08-06

### Fixed

- **"No pude armar otros looks" ya dice por qué.** Era el TERCER `catch` mudo del día en un camino de IA: la acción devolvía `{ok: false}` sin registrar nada, así que al buscarlo en los logs de producción no había absolutamente nada — la única pista era el texto rojo en pantalla. Ahora el motivo se registra en el servidor **y viaja a la pantalla**, debajo del mensaje.
- Mismo tratamiento a los otros cuatro `catch` mudos de la cápsula y el viaje: armar la cápsula ideal, los swaps, regenerarla, y el juez de looks (que falla hacia adelante a propósito — pero "falla en silencio" no es lo mismo que "falla sin dejar rastro").

### Notes

Reproducido con los datos reales de Roberto (31 prendas empacables): **generar 18.9s + juez 7.8s, 10 looks, sin error**. El camino que falló es `generateTripOutfits`, que era **uno de los once** que heredaron el thinking encendido y se arregló en la 0.2.119.0 — desplegada a las 18:44, once minutos antes de su clic.

Que ya funcione con el código nuevo y le fallara a las 18:55 apunta a una **pestaña abierta desde antes del deploy**: las server actions de una página vieja siguen pegándole al deployment viejo. Es una hipótesis, no una conclusión — y no se puede confirmar porque el `catch` era mudo. **Recargar la página y reintentar** es la prueba.

## [0.2.120.0] - 2026-08-06

De Pablo: leer las prendas de una foto salió bien, pero **generar sus imágenes tardó**.

### Notes — medido

Un render de prenda tarda **17.3s de promedio** (3 corridas). Como el pool corre hasta 4 en paralelo, 3 prendas ≈ 17s, no 3×17. El culpable no es el pool: es el modelo.

El mismo prompt y la misma foto con el modelo **rápido** (`gemini-3.1-flash-image`, el que la app ya usa para los arquetipos del catálogo y para el fallback texto→imagen): **7.7s** — **2.2× más rápido**. Probado en las tres categorías difíciles (top, calzado, pantalón); las salidas no se distinguen a ojo. **El cambio NO se hace de oído**: queda para que Roberto decida viendo los renders.

### Fixed

- **Eran SEIS copias del mismo fetch a Gemini**, no dos. Al consolidar el try-on y el avatar aparecieron cuatro más: render de prenda, arquetipos, y los dos try-on de wishlist. Todas se habían quedado sin el reintento, el timeout y el motivo real de fallo — cada 500 pasajero dejaba una prenda marcada "failed" sin decir por qué. Todas pasan ahora por `lib/gemini-imagen.ts`, que ahora acepta modelo y proporción.

### Added

- **El guard se extiende a las imágenes**: `lib/thinking.test.ts` truena si algún archivo genera imágenes con su propio fetch en vez de la puerta común. **Encontró dos copias que yo no había visto** (los try-on de wishlist) en su primera corrida.

## [0.2.119.0] - 2026-08-06

### Fixed

- **La pantalla de esenciales estaba muerta para quien no tuviera su match ya calculado.** A Pablo le decía "No pude calcular — reintentar" para siempre. Roberto lo intuyó: **fue el cambio de modelo**, aunque no como parecía.

  La llamada que compara tu cápsula ideal contra tu clóset apuntaba a un Opus de la **familia 4**, donde el thinking viene apagado. El 2026-08-04 se centralizaron los modelos y pasó a uno de la **familia 5, donde el thinking adaptativo viene ENCENDIDO por default**. El thinking se comió los 4.096 tokens de salida, la respuesta llegó **sin bloque de texto**, y el `catch` mudo del caller lo convirtió en un botón de reintentar que nunca iba a funcionar. Medido en el caso que explotó: thinking ON = 2.963 tokens y 21.8s; OFF = 1.284 y 10.4s — ni siquiera compraba calidad, porque las reglas ya están escritas en el prompt. Verificado contra los datos reales de Pablo (34 prendas ideales × 17 reales): **7.5s, 34 entradas**.

- **Y había ONCE llamadas más con exactamente el mismo hueco**: viaje (outfits, cápsula, sustitutos), arquetipo, cápsula ideal, swaps, preguntas de estilo, ancla, análisis de cuerpo, itinerarios y estilo de referencia. Ninguna tronaba todavía — cada una era una bomba esperando una entrada lo bastante grande. Todas apagadas.

- **El error ya no se traga.** `recalcularMatch` devolvía `{ok: false}` sin registrar nada, que es por qué esto no se pudo diagnosticar leyendo un log: hubo que reproducirlo a mano contra la base.

### Added

- **Un guard que impide que vuelva a pasar** (`lib/thinking.test.ts`): recorre `app/` y `lib/` y truena si un `messages.create` no apaga el thinking. Probado por mutación — al quitarle el apagado a un archivo, falla nombrándolo. Es el tipo de deuda que un test caza y una revisión no.

## [0.2.118.0] - 2026-08-06

Tres fricciones de UX que reportaron Roberto y Pablo probando el flujo.

### Fixed

- **"rehacer el cuerpo" no dejaba rehacer el cuerpo.** Se leía como "déjame elegir otra vez mi cuerpo" y hacía otra cosa: regeneraba con exactamente los mismos datos. Quien quería cambiar su complexión o sus fotos tenía que irse por "ajustar la cara", avanzar, y recién ahí llegar al cuerpo — un camino que nadie adivina. Ahora son **tres botones que dicen lo que hacen**: `otra toma` (lo mismo, otra vez), `cambiar cuerpo` (vuelve al paso que lo define) y `la cara`. Medidos a 375px: 114px por columna, una línea, sin desbordar.
- **El clima ya no viene contestado.** Venía en "Templado" preseleccionado, con su borde de tinta y su bolita llena, y eso hacía **dos** daños: la lista se leía como "ya está resuelto" —así que la píldora de ubicación, que es el camino práctico y el **único que lee la lluvia**, se volvía invisible— y quien pasaba de largo le mandaba 19° al motor sin haberlo elegido. Lo segundo no es cosmético: **"rompe el clima" fue la etiqueta de defecto más marcada del veredicto (5 de 6)**. Ahora nada viene marcado y "armar mi look" espera a que elijas.
- **La salida del onboarding tenía peso de nota al pie.** "entrar a la app" era texto gris de 14px al fondo de la pantalla — el elemento más débil de la vista, siendo la única puerta a la app. Ahora es un botón: toma el lugar primario cuando ya hay render (ahí no compite con nada, porque el de "verme" desaparece) y queda como secundaria con borde mientras el render sigue siendo la invitación principal.

### Notes

- **El avatar no cambió de modelo, y aquí está la prueba**: la imagen la hace `gemini-3-pro-image` y el juez de parecido Haiku 4.5. Cero menciones de Opus en todo el camino del avatar. El último cambio a ese archivo antes de hoy fue el 2026-08-04, y lo único que hizo fue sustituir el string `"claude-haiku-4-5"` por la constante `GUARD_MODEL` — **el mismo modelo**, solo centralizado.

## [0.2.117.1] - 2026-08-06

Persiguiendo "el avatar tarda muchísimo, como tres minutos".

### Fixed

- **El juez del avatar podía bloquear minutos por una función opcional.** Se creaba con `new Anthropic()` a secas, y el default del SDK es **2 reintentos y 10 minutos de timeout** — en una función que Vercel corta a los 60s eso no protege de nada: convierte un mal momento de la API en una persona esperando hasta que la función muera, sin avatar y sin explicación. Y el juez es best-effort por diseño (si no contesta, el avatar pasa igual). Ahora: 15s y un reintento. Medido: 3.0 / 3.2 / 2.9s con las dos imágenes reales, así que 15s es holgado.
- **La segunda generación (la que pide el juez cuando el parecido sale bajo) ya no arranca si no cabe.** Si al llegar ahí ya pasaron 30s, insistir no mejoraba el avatar: mataba la petición contra el límite de 60s y la persona se quedaba sin nada después de esperar. Queda anotado cuando no cupo (`segunda_no_cupo`), porque eso también es un dato.

### Added

- **El evento del avatar ahora separa el tiempo en tres**: `ms_generacion` (Gemini), `ms_juez` y `ms_total`. Con un solo número no se puede decir si la espera fue Gemini, el juez, o todo lo demás — y son arreglos distintos.

### Notes

Cuatro hipótesis medidas y **descartadas** antes de tocar nada:

| Hipótesis | Medición | Veredicto |
|---|---|---|
| Cambió el modelo del avatar | `gemini-3-pro-image` + Haiku de juez desde 0.2.89.0, sin tocar | No |
| El timeout de 30s que puse hoy cortaba generaciones buenas | 4 corridas con el prompt e imagen reales: 15.6 / 16.0 / 16.4 / 17.0s | No |
| El payload pesa demasiado | Gemini devuelve 0.75 MB en base64; el POST del cuerpo ≈ 1.95 MB → 2-8s de subida | No |
| El juez es lento | 3.0 / 3.2 / 2.9s (2.806 tokens de entrada) | No en el caso normal |

Con eso, el camino normal da ~20s para la cara y ~20s para el cuerpo, no tres minutos. **La causa sigue sin identificarse**: la instrumentación que la contestaría se desplegó a las 18:12 y los intentos lentos fueron antes. El siguiente intento ya deja los tres tiempos.

## [0.2.117.0] - 2026-08-06

Del primer flujo completo de Pablo en Android.

### Fixed

- **En Android, el botón de foto abría el carrete directo en vez de ofrecer la cámara.** El `accept` llevaba las extensiones pegadas (`image/*,.heic,.heif`) y eso hace que Chrome resuelva el selector a documentos en vez de mostrar el chooser con la cámara. Ahora va limpio (`image/*`) en el avatar y en añadir prenda — fotografiar la prenda ahí mismo es medio punto de ese flujo. **No se pierde HEIC**: `toUsableImage` lo detecta por `file.type` **o** por la extensión del nombre, así que la conversión sigue igual; lo único que cambia es qué archivos ofrece el selector. (El de "importar carrete" se queda como está: ahí la cámara no aplica.)
- **El avatar no heredaba el reintento del try-on.** Tenía **su propia copia** del fetch a Gemini, así que se quedó fuera del retry y del timeout que `lib/tryon.ts` sí recibió — y el servicio devuelve 500 intermitentes (2 de 8 medidas). Un solo 500 mataba la generación de la cara. Ahora las dos pasan por `lib/gemini-imagen.ts`, la puerta común.

### Added

- **El avatar ahora deja rastro de cuánto tardó** (`ms_generacion` en el evento `avatar_judge`). El motor lo registraba desde siempre (`generation_timing`); el avatar no, y por eso "tardó muchísimo" no se podía contestar con datos: no había forma de separar "Gemini iba lento" de "la subida iba lenta" de "el juez pidió otra generación".
- **Y los fallos dejan rastro**, que antes eran invisibles: la fila de instrumentación se escribe al final del camino feliz, así que una generación que moría antes no dejaba ninguna — en la tabla solo se veían los éxitos. Evento nuevo `avatar_fallo` con el motivo real y el tiempo (migración 0117; el CHECK de `events` es lista blanca y un tipo sin agregar truena el insert en silencio — ya pasó con `trip_item_swap`).

### Notes

- La lentitud de Pablo **no vino de un cambio de modelo**: el avatar usa `gemini-3-pro-image` + Haiku 4.5 de juez desde la 0.2.89.0, y nada de lo de esta semana tocó ese camino. Sus dos generaciones salieron con score 8 y **sin reintento** del juez (el 12% global sí reintenta, que son dos generaciones seguidas).

## [0.2.116.3] - 2026-08-06

### Added

- **Al completar las marcas ya se puede decir cuál te late más de cada par**, look por look. Faltaba y se sentía: juzgando dos looks lado a lado, la opinión natural es comparativa, y la pantalla solo dejaba decir "este sirve / este no" en aislado.
- **Pero NO reescribe el veredicto.** Se guarda en una columna aparte (`prefs_look`, migración 0116) y la distinción es todo el punto: `voto` se emitió **a ciegas y antes** de que el marcador fuera alcanzable —es lo que lee la regla pre-registrada— y esto se anota **después**, con el resultado global ya visible. Sigue siendo ciego por par (las columnas nunca dicen qué variante son), así que es dato bueno; solo es dato **más débil**, y por eso se lee aparte en vez de mezclarse.
- **El marcador lo muestra en su propia sección**, etiquetada "no cuenta para el veredicto". Contesta algo que el voto no contestó: los primeros 16 pares del veredicto de Gemini se votaron mirando **solo el primer look**, así que la preferencia sobre los looks 2 y 3 no estaba registrada en ningún lado.

### Changed

- **La puerta de guardado al marcar ahora pide las dos cosas** por look: el 👍/👎 de cada lado y la preferencia entre ellos. Son preguntas distintas ("¿este sirve?" y "¿cuál de los dos?") y las dos se perdían si el botón dejaba pasar.

## [0.2.116.2] - 2026-08-06

### Fixed

- **El try-on fallaba y no había forma de saber por qué.** Roberto: "está fallando los renders de gemini". Medido contra la API real: de 8 llamadas idénticas a `gemini-3-pro-image`, con la llave y el prompt sanos, **2 volvieron `500 INTERNAL` en ~200ms** y otra corrida murió con `ETIMEDOUT` de red (las buenas tardan 13-18s). O sea: el servicio se cae solo, de forma intermitente, y del lado de Google.
- **Ahora se reintenta lo reintentable.** Antes no había retry: un 500 pasajero se comía el render y la persona veía "sin render (generacion)". Se reintenta una vez ante 5xx, 429 y cortes de red; un 400 (llave mala) o un 200-sin-imagen (filtro de seguridad) NO se reintentan, porque repetirlos da lo mismo.
- **Y se dice el motivo real.** El código nunca leía el cuerpo de la respuesta: 500 de Google, timeout de red, llave inválida y prompt bloqueado salían todos como el mismo `"generacion"`. Ahora el motivo se registra en el servidor y —en el comparador— se muestra en pantalla junto a un botón de **reintentar**.
- **Ninguna espera puede comerse la función.** No había timeout: una conexión colgada se llevaba los 60s de Vercel y la persona no veía ni el error. Ahora hay 30s por intento y 52s de presupuesto total, y el reintento no arranca si ya no cabe.

Todo esto vive en `lib/tryon.ts`, así que lo hereda **producción** ("verme con este" en el detalle del look), no solo el comparador. La lógica de reintento se extrajo a `pedirImagen()` para poder probarla: 6 tests con `fetch` inyectado cubren las cuatro decisiones (qué se reintenta, qué no, qué motivo se reporta, y que el presupuesto se respeta).

## [0.2.116.1] - 2026-08-06

### Fixed

- **"Completar las marcas" usaba otro layout, y era un error mío.** Tenía su propio componente: prendas a 56px, sin try-on, sin etiquetas de defecto y con los tres looks apilados en dos columnas — mientras que votar mostraba un look por pestaña con las prendas al doble y "verme con este". Juzgar un look es el mismo trabajo se entre por donde se entre; verlo peor aquí sólo hacía la marca peor que el voto. Ahora las dos pantallas son **el mismo componente** (`VotarClient`, modo `marcar`), así que marcar hereda try-on, prendas grandes, defectos y comentario por look. Se borró `marcas-client.tsx`.
- **Los defectos marcados en esa pantalla se perdían en silencio.** Las etiquetas ("rompe el clima", "color que choca") se pintaban pero `completarMarcas` no las guardaba. Ahora sí: lo sellado por el pre-registro es el VOTO, no el diagnóstico, y cada tag confirmado es candidato a regla comprobable en código.
- **La puerta de guardado también aplica al marcar**: pide 👍/👎 en los looks de los dos lados antes de dejar avanzar, por la misma razón que en el voto — una marca a medias deja el marcador diciendo "0 👎" cuando lo que pasó es que nadie los miró.

### Notes

- En modo `marcar` **no** hay botones de A/B, y no es un olvido: esos pares ya tienen voto y su corrida ya se puede leer con el reveal encendido. Re-votar con el marcador a la vista no completa una medición, la edita.

## [0.2.116.0] - 2026-08-06

### Added

- **Los eventos del comparador ya son eventos concretos** (pool de briefs **v2**). "Evento · noche templada" era incalificable: una boda y una cena con amigos comparten esa etiqueta y no comparten piso de formalidad, ni calzado, ni registro — marcar "no va para la ocasión" era emitir un juicio sin saber cuál ocasión. Ahora cada evento lleva su `plan` ("una boda de noche, en salón") y su `formality`, **los mismos dos campos que producción le pasa al motor** cuando el wizard los pregunta, no inventos del arnés; la pantalla de voto los muestra arriba. Entró además un evento **de día** (comida familiar) porque no existía ninguno: hasta v1 todo evento era de noche y `pisoDeFormalidad` tiene una rama para evento-de-día que nunca se había medido.
- **La versión del pool se congela en cada corrida** (`pool_version`, migración 0115) y la tabla "Qué modelo usamos" avisa cuando los retadores se midieron en pools distintos. El pool está congelado justamente para que corridas de meses distintos sean comparables; al cambiarlo, esa promesa deja de valer **entre** retadores. Cada corrida sigue siendo justa consigo misma (control y retador resuelven el mismo día); lo que ya no se puede es leer a Gemini contra Sonnet si corrieron pools distintos, y ahora la pantalla lo dice en vez de sumar peras con manzanas en silencio.

### Changed

- **El par no se guarda hasta votar todos sus looks.** Antes bastaba con uno: Roberto votaba el primero, el par se guardaba, y los looks 2 y 3 se quedaban sin ver — **99 de 119 looks del primer veredicto nunca se miraron**. Un botón que deja avanzar a medias termina midiendo lo que nadie miró. El botón ahora nombra lo que falta ("Faltan los looks 2 y 3") en vez de solo estar apagado, y solo exige los looks que **los dos** lados armaron: si un lado trajo dos, el tercero no tiene contra qué medirse. El 👍/👎 sigue siendo opcional — es diagnóstico, no voto.

## [0.2.115.1] - 2026-08-06

### Fixed

- **Las marcas por look ahora se leen con su denominador**, y sin él mentían. El marcador decía "9 👍 · 0 👎" sin aclarar de cuántos: ese "0 👎" se lee como "nada salió mal" cuando en realidad puede querer decir "nadie los miró". En el primer veredicto hubo **20 marcas sobre 119 looks generados**. Ahora dice "N de M revisados", en rojo cuando falta más de la mitad, con un aviso explícito de que lo no marcado NO es lo mismo que lo malo. El voto de cada par sigue siendo completo; lo parcial es el diagnóstico look por look.

## [0.2.115.0] - 2026-08-06

### Changed

- **Se vota look contra look, no conjunto contra conjunto.** Idea de Roberto a media votación del primer veredicto: comparar dos looks es mucho más fácil que sostener seis en la cabeza, y el resultado del par SE DERIVA de los individuales. Ahora los botones "Gana A / Empate / Gana B" viven **dentro de la pestaña del look** que estás viendo, y el par se resuelve por mayoría. La unidad estadística no cambia —sigue siendo el par— porque los 2-3 looks de un lado salen de UNA sola llamada al motor y no son votos independientes; contarlos por separado inflaría la significancia.

### Fixed

- **Los botones de voto estaban al final de la página y engañaban.** Se leían como si aplicaran al look en pantalla cuando en realidad cubrían los tres, y el texto que lo aclaraba estaba *debajo* de los botones. Roberto votó 16 pares de su primer veredicto guiándose solo por el primer look sin saberlo; esa corrida quedó anotada con el caveat para que no se lea de más.

## [0.2.114.0] - 2026-08-06

### Changed

- **La pantalla de votar, rehecha: una pestaña por look.** Antes apilaba los 3 looks de cada lado en dos columnas, y en un celular eso deja ~170px por lado: las prendas salían a 56px (imposibles de juzgar), el try-on era lo único legible porque ocupaba el ancho completo, y las etiquetas de defecto caían al fondo de la columna leyéndose como si aplicaran a los tres looks a la vez. Ahora cada lado muestra UN look, **las prendas se ven al doble de grandes**, y cada control —👍/👎, defectos, comentario, "verme con este"— vive dentro del look al que pertenece. Los dos lados siguen lado a lado: comparar A contra B es la tarea, y apilarlos obligaría a recordar uno mientras se mira el otro.
- **Los defectos ahora son POR LOOK**, no por lado. Era la pieza que había quedado fuera de sitio desde que el 👍/👎 y el comentario pasaron a ser por look. Las corridas viejas conservan sus defectos por lado y el marcador suma las dos formas, para no perder la cosecha de la primera corrida solo porque el formato mejoró.
- Los nombres de look se recortan a dos renglones para que las prendas de los dos lados arranquen a la misma altura: en una pantalla de comparar, que una columna empiece más abajo que la otra rompe justamente lo que se viene a hacer.

## [0.2.113.0] - 2026-08-06

### Added

- **"Qué modelo usamos": el resumen de todos los retadores en una sola tabla.** La decisión no vive en ninguna corrida sola — para contestarla había que abrir tres marcadores y sostenerlos en la cabeza. Ahora cada retador aparece contra producción con sus victorias, empates, costo por look, tiempo y fallos, sumando todas sus corridas. Son comparables entre sí porque los briefs están congelados: los tres resolvieron los mismos días.
- **Marca a quién no le alcanza la latencia**, aunque gane la votación: si el generador pasa de 60 segundos no cabe en producción (el juez todavía corre detrás). Kimi K2.6 corre a 129s de promedio y ahí queda descalificado por física, no por gusto.

## [0.2.112.0] - 2026-08-06

### Added

- **Try-on de CADA look, no solo del primero.** La primera versión rendereaba únicamente el look 1 de cada lado para no multiplicar costo y espera; se quedó corta en cuanto llegó el 👍/👎 por look, porque ahora se juzgan los tres y solo se podía ver puesto uno. Ahora cada carta trae su botón "verme con este". Sigue pidiéndose **de a dos**: al pedir el look 2 se renderean el 2 de los dos lados, para que el ruido del render quede simétrico entre variantes — un lado con foto contra otro con cuadrícula mediría el formato, no el look. Los renders ya hechos se conservan (no se re-pagan).

## [0.2.111.2] - 2026-08-06

### Fixed

- **Lo que falta por hacer estaba escondido abajo del marcador.** Roberto entró a completar las marcas de sus primeros pares, vio el resultado, concluyó "ya terminó" y nunca llegó a la tarjeta: vivía octava en la página, debajo de los costos y las notas. Ahora las tarjetas accionables (marcas pendientes, pares sin generar) van pegadas al título: el marcador es lectura, eso es trabajo.
- **La lista de corridas dice qué te falta en cada una** ("te falta: votar 5 · marcar looks de 3") sin tener que entrar a revisarlas una por una.
- **La lista solo muestra corridas sobre TU clóset.** El permiso de admin deja ver todas y eso sirve para depurar, pero en la lista de trabajo una corrida ajena es ruido: dice "te falta votar" de un experimento de otra persona sobre prendas que no son tuyas.

## [0.2.111.1] - 2026-08-06

### Changed

- **Generar un lado del comparador salió a `lib/comparador/generar-lado.ts`**, compartido por la ruta admin y por `scripts/correr-vistazo.ts`. Ahora se puede dejar un vistazo entero generado sin nadie mirando —para llegar solo a votar— sin escribir por segunda vez el mismo camino. La ruta pone HTTP y sesión; el script, el cliente de servicio; el trabajo real vive en un archivo.

## [0.2.111.0] - 2026-08-06

### Added

- **Un comentario por look, no solo por par.** El 👍/👎 dice CUÁL look arrastró el voto; el comentario dice POR QUÉ, que es lo único que se convierte en regla. Antes el porqué vivía a nivel del par: servía para explicar la comparación, pero no para señalar el defecto de un look concreto entre seis. Va en las dos pantallas —al votar y al completar marcas de pares viejos— y el marcador los muestra juntos, ya revelados a su variante, bajo "qué le viste a cada look".

## [0.2.110.1] - 2026-08-06

### Added

- **Completar las marcas 👍/👎 de pares que ya votaste.** El 👍/👎 por look llegó a mitad de una corrida y los primeros pares quedaron sin él, o sea con la mitad del diagnóstico. Ahora el marcador ofrece completarlos: **el voto no se toca** (eso es lo que sella el resultado) y **sigue ciego** — no se revela cuál columna es cuál en cada par, aunque ya se conozca el marcador global.

## [0.2.110.0] - 2026-08-06

### Added

- **👍/👎 por look, además del voto del par.** Un lado con un look excelente y dos flojos se votaba igual que uno con tres decentes, y esa diferencia se perdía entera. Idea de Roberto tras el primer vistazo real. Va como DIAGNÓSTICO, no como voto: los tres looks de un lado salen de UNA sola llamada al motor, así que contarlos como tres observaciones independientes inflaría la significancia. El voto del par sigue siendo la unidad del veredicto — que además es lo que la usuaria ve: el set completo.
- **"¿Por qué elegiste ese?"** ahora es un campo grande con su propio título, no una línea opcional al final. Es el dato más valioso de una corrida: "ganó A" no se convierte en nada, "ganó A porque el otro puso gamuza con lluvia" es una regla. El marcador lo muestra bajo ese título en vez de "notas por par".
- **Retomar un vistazo para generar los pares que faltaron.** Solo vistazos, y la restricción es el punto: un vistazo por diseño no declara ganador, así que ver su marcador antes de terminar no corrompe nada. En un veredicto sigue prohibido — ahí seguir después de ver quién va ganando contaminaría los votos restantes.

### Fixed

- **La pantalla de generación invitaba a cortar la corrida a la mitad.** Decía "6 de 12 lados" (la unidad que se vota son PARES) y ponía el botón de parar abierto justo debajo del de continuar. Roberto cortó su primer vistazo real creyendo que ya había terminado, y tres briefs —frío, calor y lluvia, justo los que más mueven el clóset— nunca se midieron. Ahora la pausa dice cuántos PARES faltan, y parar quedó detrás de un disclosure porque es la excepción, no el siguiente paso.

## [0.2.109.0] - 2026-08-06

### Added

- **"Ver los dos en mi avatar" al votar.** Un botón por par que viste tu avatar con el look de CADA lado, los dos a la vez y con el mismo render. Bajo demanda a propósito: el default sigue siendo la cuadrícula de prendas porque mide la composición (que es lo que el motor decide), y un render pobre puede hundir un look correcto. Pídelo cuando las prendas no te alcancen para decidir. Se cachea por lado: volver a pedirlo no cuesta.

### Changed

- **El try-on se extrajo a `lib/tryon.ts` y ahora lo comparten producción y el comparador.** El prompt, las referencias de identidad de tu avatar y el guard de prendas sin imagen son los de verdad, no una copia — el comparador no tiene filas en `outfits` (no ensucia tu historial) y antes eso obligaba a duplicar todo el pipeline. Misma regla que el motor: un solo archivo, dos caminos.

### Fixed

- **Las prendas con foto propia no acababan de cargar al votar** (se veían cuadros vacíos donde el catálogo sí aparecía). Tus renders son JPGs a tamaño completo y se estaban pintando crudos dentro de cuadros de 56 px, cada uno con URL firmada distinta que el navegador no puede cachear. Ahora pasan por el optimizador y pesan ~3 KB, y se piden de inmediato en vez de al hacer scroll: comparar imágenes ES la tarea de esa pantalla.

## [0.2.108.1] - 2026-08-06

### Added

- **Dos retadores más en el comparador de motores: Gemini 3.5 Flash y Kimi K2.6.** Antes solo se podía retar a producción con Sonnet. Ojo con cómo se leen: son de OTRO proveedor, y el prompt lleva 38 versiones afinadas contra Claude — si pierden, eso condena al combo modelo+prompt, no al modelo. La pantalla lo dice en cada variante para que dentro de tres meses nadie lea de más.
- **Haiku 4.5 NO entra, y eso también es un resultado**: su compilador rechaza el schema del motor porque el enum que impide inventar prendas lleva los ~113 ids de tu clóset ("Schema is too complex"). Correrlo sin ese enum sería medirlo con otro arnés, así que queda fuera en vez de degradado. Lo cazó el smoke antes de quemar una corrida entera.

### Fixed

- **Kimi devolvía JSON con saltos de línea sin escapar y la generación tronaba.** El JSON era correcto salvo por eso; ahora se rescata (el parse estricto sigue primero, así que Claude y Gemini ni se enteran). Tirarlo entero habría castigado a un modelo por un bug de serialización en vez de por su criterio de styling — y habría reventado a media corrida, con el voto ya empezado.

## [0.2.108.0] - 2026-08-05

### Added

- **El comparador de MOTORES** — la segunda mitad de `/admin/comparador`. Dos variantes del motor ({modelo + prompt + reglas encendidas}) arman looks sobre los mismos días y el mismo clóset; se vota a ciegas cuál quedó mejor ("Look A / Look B", orden sorteado por par y resuelto en el servidor), y al final se revela qué era cada una con un veredicto contra una regla escrita ANTES de votar. Dos tamaños con papeles distintos: **vistazo** (6 pares) para cazar defectos y sacar reglas — nunca declara ganador — y **veredicto** (20-40 pares) para decidir, con ~10% de pares espejo (mismos looks, orden volteado, gratis) que miden la consistencia del juez humano. Generación por bloques de 3 pares, abortable con nota, y el costo estimado ANTES del botón (calibrado con recibos reales: ~$0.52/par Opus vs Sonnet). Cada defecto se etiqueta por lado (clima, ocasión, color, proporción…) — la cosecha que se convierte en reglas comprobables del motor.
- **La banca de variantes**: producción (control), Sonnet 5 con el mismo prompt (la única comparación de modelo justa hoy: misma familia, 2.5× más barato), y apagar de a UNA las reglas del motor (marca de estilo, estructura de referencia, rotación, neutros-como-fondo). Un test exige que cada variante cambie una sola cosa — una que cambiara dos no diría cuál causó la diferencia.
- **Un voto no se cambia.** Una vez votado un par, queda; re-votar después de ver el reveal es exactamente lo que el pre-registro existe para impedir, y ahora lo impide la base, no la pantalla. Los lados que fallan por el proveedor (sobrecarga, límite de ritmo) sí se pueden reintentar sin re-pagar lo ya generado.
- Smoke barato del pipeline completo para verificar refactors del motor sin abrir la pantalla: `npx tsx scripts/smoke-motor.ts [variante]` (~$0.25).

### Changed

- **El contexto del motor vive en UN solo lugar** (`lib/engine/contexto.ts`) y el pipeline de generar→juez→piso-de-2 en otro (`lib/engine/pipeline.ts`): `/api/generate`, "Tu look de hoy" y el comparador corren EL MISMO código, no copias. La extracción destapó dos derivas silenciosas que ya existían entre las dos copias — "Tu look de hoy" nunca recibía tu preferencia de corte (recto/holgado), y `/api/generate` no filtraba placeholders del historial — y las dos quedaron unificadas hacia el lado correcto, así que los looks pueden variar ligeramente respecto a antes: es el arreglo, no una regresión.
- **El motor y sus jueces llaman por la puerta común** (`lib/proveedores`): cada generación sale con su recibo de tokens, costo y tiempo, y una respuesta cortada por tope de tokens ahora es un error distinguible en vez de un JSON roto opaco. El modelo resuelto de cada llamada queda congelado en cada resultado del comparador — un cambio de modelos a media corrida ya no puede mezclar dos motores sin dejar rastro.

## [0.2.107.0] - 2026-08-05

### Added

- **Tu clóset ya sabe distinguir un derby de un oxford.** Se releyeron las 953 prendas de la base para llenar el tipo fino que se agregó hace un rato y que hasta ahora venía vacío en todas. 529 quedaron con dato (las demás de verdad no tienen: una playera lisa no es de ningún tipo fino). En tu clóset, 69 de 113. Costó $0.54 — con el modelo anterior habrían sido $19.

### Changed

- **Etiquetar fotos de referencia (clima, paleta, silueta) también pasó a Gemini**, por la misma razón que leer prendas: percibir con las reglas ya escritas nunca fue trabajo para el modelo caro. Sin ahorro hoy —no hay nada pendiente de etiquetar— pero queda decidido en un solo lugar.

### Fixed

- **El tipo fino de las prendas del catálogo no llegaba al motor.** Se guardaba en el arquetipo pero no se resolvía al leer, así que el motor lo veía en 24 de tus 113 prendas en vez de 69. Nada truena cuando pasa eso: sólo empeora en silencio.

## [0.2.106.0] - 2026-08-05

### Changed

- **Leer tus prendas de una foto ahora corre en Gemini 3.1 Flash-Lite, no en Opus 5.** Lo ganó midiendo: cinco fotos reales, once modelos leyendo la misma foto con el mismo prompt, y Roberto calificando a ciegas sin saber qué columna era cuál. Empata con Opus en aciertos, cuesta **27 veces menos** y es **6 veces más rápido** — subir una prenda pasa de ~17 segundos a menos de 3. Y lo que decidió no fue el precio: Opus fue el único que inventó una prenda que no estaba en la foto, que es el error que nadie puede detectar hasta que aparece en un look semanas después. Todo el razonamiento y cómo retarlo cuando salga un modelo nuevo: `docs/decisiones/vision-2026-08-05.md`.

## [0.2.105.1] - 2026-08-05

### Added

- **Un campo de comentarios por modelo al calificar.** Para lo que no cabe en marcar una casilla: "la luz estaba imposible, le doy el beneficio de la duda", "esa prenda es de mi esposa", "dijo chelsea y son chukka". Aparece con el nombre del modelo enfrente en los resultados, y no cuenta como error.

## [0.2.105.0] - 2026-08-05

### Added

- **La app ahora distingue un derby de un oxford, un saco cruzado de uno sencillo, un pantalón con pinzas de uno sin ellas.** Ese detalle ya lo leían los modelos, pero vivía suelto dentro del nombre y de la descripción — y la descripción nunca llegaba al motor. O sea que llevábamos meses armando looks sin poder saber que unos zapatos cafés piden traje y otros van con jeans. Ahora es un dato propio: se guarda, se puede corregir, y el motor lo usa (prompt v38). Las prendas que ya tenías no lo traen; se les puede rellenar después.

## [0.2.104.3] - 2026-08-05

### Fixed

- **Al calificar, la ropa de otra persona ya no cuenta como "faltante".** En una foto donde sale alguien más, listar su reloj no es acertar: es meter una prenda ajena a tu clóset, que es el mismo daño que inventarla. El botón ahora dice "no es mía" y cubre los dos casos.

## [0.2.104.2] - 2026-08-05

### Fixed

- **Al calificar ya se ven todos los datos, no seis.** Faltaban corte, largo y manga —que sí llegan al motor y salen en los consejos de cómo llevar la prenda— y sobre todo la descripción, que es donde vive el detalle fino: zapato Derby contra Oxford, saco cruzado contra sencillo. Sin eso, se estaba calificando menos de lo que la app realmente usa.

## [0.2.104.1] - 2026-08-05

### Fixed

- **Un modelo que responde mal ya no pasa por uno que "no vio nada".** Si la respuesta no traía la lista de prendas, se registraba como "leyó 0 prendas" — y en el comparador eso lo premiaba por no inventar nada. Ahora se registra como el fallo que es.
- **Kimi K2.6 devolvía JSON cortado**, mismo síntoma que los Gemini grandes: los tokens de razonamiento se comían el presupuesto de salida. Se apaga el razonamiento donde el modelo lo permita —igual que en Claude y en Gemini, para que la comparación no mida dos cosas a la vez— y se le da holgura al presupuesto.

## [0.2.104.0] - 2026-08-05

### Added

- **Cuatro modelos más entran al comparador**, vía OpenRouter: Kimi K2.6, Qwen3-VL 32B, Llama 4 Scout y Mistral Small 3.2. El más barato cobra $0.09 por millón de tokens de entrada contra los $5 de Opus 5 — cincuenta y cinco veces menos. Se eligieron verificando contra el catálogo real que cada uno vea imágenes y acepte un formato de salida fijo: de los 340 modelos que ofrece OpenRouter, sólo 91 aceptan imágenes.

### Fixed

- **Los fallos de OpenRouter se leen en español.** Es el único proveedor de prepago del proyecto: sin saldo devuelve un bloque de JSON que hacía parecer que algo estaba roto, cuando sólo faltaba comprar créditos.

## [0.2.103.1] - 2026-08-05

### Fixed

- **Subir una foto al comparador ya no truena.** Salía "error de servidor" sin más pista. Faltaban dos cosas que el import del clóset sí hacía desde hace meses y que no reusé: convertir el HEIC de las fotos de iPhone, y comprimirlas antes de mandarlas. Una foto de celular pesa varios megas y las acciones de servidor cortan a 1 MB, así que la petición ni siquiera llegaba. Ahora se comprimen a 1280px (una de 10 MB queda en 0.5 MB) y se suben de una en una, con el avance a la vista.

## [0.2.103.0] - 2026-08-05

### Added

- **Comparador de modelos, adentro del admin.** Subes fotos —tú vestido, o el clóset sobre la cama—, varios modelos las leen, y tú marcas qué prenda no está, cuál se les fue y qué dato leyeron mal. Las columnas van sin nombre hasta que terminas de calificar, y el orden se sortea por foto: nadie califica igual sabiendo cuál es el modelo barato. Al final se revela quién es quién, con aciertos, costo real y tiempo. Compite Claude (Opus 5, Sonnet 5, Haiku 4.5) contra Gemini (3.6 / 3.5 Flash y Flash-Lite), y Kimi K2 y DeepSeek quedan listos para cuando haya llave de OpenRouter.

- **Cada llamada a un modelo ahora guarda su recibo**: tokens, costo en dólares y cuánto tardó. El proyecto llevaba dos meses sin poder contestar "¿cuánto cuesta leer una prenda contra armar un look?", porque la factura sólo llega por día y por modelo. Primer dato: leer una foto con varias prendas cuesta $0.034 con Opus 5 y $0.0014 con Gemini 3.1 Flash-Lite — 26 veces menos y 4 veces más rápido.

### Changed

- **Los prompts de visión salieron de sus rutas a un archivo compartido.** Leer una prenda y leer varias vivían dentro de sus rutas de API; ahora producción y el comparador llaman exactamente el mismo texto y el mismo schema. Es la única forma de que una comparación signifique algo: si el banco de pruebas tiene su propia copia del prompt, mide una app que no existe.

## [0.2.98.0] - 2026-08-05

### Added

- **Tu look del día se arma sobre un look real que funciona.** Antes la app partía de cero cada vez y salían combinaciones correctas pero sosas. Ahora, para el día a día, toma un look de calle de verdad —de los que tú mismo curaste—, lo descompone en su estructura (qué va con qué, en qué proporción, qué detalle lo hace funcionar) y lo rehace con TU ropa. No copia colores: la estructura dice "algo oscuro arriba sobre base clara" y tu colorimetría decide cuáles tonos. Y si tu clóset no da para esa estructura, no se fuerza nada: se arma como siempre.

## [0.2.97.0] - 2026-08-05

### Fixed

- **La sobrecamisa vuelve a contar como abrigo.** Una prenda llamada "camisa overshirt" se estaba leyendo como camisa de vestir, no como la capa que es. Efecto real: en un día frío la app no la veía como algo con que abrigarte, y podía proponerte salir sin capa teniéndola en el clóset.

## [0.2.96.0] - 2026-08-05

### Fixed

- **Un traje ya trae su pantalón.** El motor podía proponerte un traje azul marino y, encima, un pantalón de vestir distinto — dos piezas de juegos diferentes que se leen como error. Pasaba porque la app entendía el traje solo como "saco", así que creía que te faltaba algo de abajo. Ahora sabe que hay prendas que resuelven dos partes del cuerpo a la vez, y eso vale también para vestidos y jumpsuits: si llevas un vestido, ya no cree que estés a medio vestir. De paso empezó a reconocer 27 prendas más del guardarropa femenino.

## [0.2.95.0] - 2026-08-04

### Changed

- **El motor vuelve a armar sin el recetario en prosa.** La prueba a ciegas (12 pares, Roberto de juez, sin saber qué lado era cuál) dio 5-4-2: indistinguible de una moneda, y la regla escrita antes de correr decía "si no gana, se revierte". Se van las fórmulas de estilo, la paleta de familia y los vetos en prosa. Se quedan las dos piezas que son datos y no prosa: la marca de qué prendas del clóset pertenecen a tu estilo (esa sí ganó su propia prueba) y el aviso honesto cuando tu clóset no da para tu estilo.

## [0.2.94.1] - 2026-08-04

### Fixed

- **La prenda que no tenía foto salía sin foto — y salía mal puesta.** Una prenda del clóset puede sacar su imagen de cuatro lados: tu foto, su arquetipo, su render limpio, o una imagen prestada de una prenda muy parecida. Prestar se volvió estricto hace poco (antes te enseñaba un suéter donde el look decía camisa), y eso dejó a unas pocas prendas sin ninguna de las cuatro: aparecían como "sin foto" en el look. Peor: al verte con el look puesto, el avatar no recibía esa prenda y se quedaba con la playera blanca de base, así que la imagen contradecía al outfit. Ahora esas prendas generan su propio render, y si aun así faltara la imagen, al avatar se le dice qué prenda es y que no la sustituya por su ropa de base.

## [0.2.94.0] - 2026-08-04

### Changed

- **Cuando te gustan varios estilos, la app deja de promediarlos.** Si te gustan tres estilos distintos, la respuesta no es un look que intente ser los tres a la vez —eso no es de ninguno—: son tres looks, uno de cada estilo, y tú eliges cuál te queda hoy. Cada look se arma con su propia foto de referencia, y las referencias se reparten entre tus estilos en vez de salir todas del mismo. En pruebas, los tres looks pasaron de ser tres variaciones del mismo registro a ser tres registros distintos: uno más arreglado, uno intermedio y uno relajado.

## [0.2.93.0] - 2026-08-04

### Fixed

- **Ya no te toca un estilo por tener sus etiquetas más comunes.** Al leer tus swipes, cada etiqueta pesaba igual: la que define un estilo ("preppy", "gorpcore") y la que tiene medio catálogo ("pulido", "clásico"). Por eso a alguien cuyo estilo es minimalista y sobrio le salía "preppy" — la carta preppy comparte dos etiquetas genéricas con casi todo, y con eso le ganaba a la familia que de verdad le correspondía. Ahora cada etiqueta pesa por lo distintiva que es, así que un estilo solo te toca si de verdad se parece a lo que te gustó. A quien sí es preppy le sigue tocando preppy.

## [0.2.92.0] - 2026-08-04

### Added

- **Prueba interna: enseñarle al motor fotos de looks reales antes de armar.** De la biblioteca de 616 fotos de calle ya curadas se eligen tres que caigan en tu estilo, tu clima, tus colores y cómo te gusta que te quede la ropa, y se le muestran al motor mientras arma. La idea es que una foto no se comprime: se ve la proporción, cómo cae la tela y cuántos colores conviven — todo lo que se pierde al describir un estilo con palabras. Está a prueba a ciegas antes de decidir si entra al producto.

## [0.2.91.0] - 2026-08-04

### Fixed

- **Una prenda ya no puede mostrar la foto de otra.** Cuando describes una prenda sin subirle foto, la app le presta la imagen de una parecida del catálogo para que no salga como un cuadro de color. Esa comparación se hacía por palabras del nombre, ignorando una lista de colores… que no incluía "esmeralda". Así que una "camisa de lino esmeralda" acabó mostrando la foto de un suéter esmeralda — y no era solo la foto: el probador virtual te ponía el suéter, y la app creía que tenías una camisa fresca para 30°C cuando en pantalla había lana. Ahora la comparación es por tipo de prenda de verdad: un suéter nunca presta su foto a una camisa, ni un pantalón a un short. Si no hay una del mismo tipo, no se presta nada y se genera la imagen de tu prenda real.

## [0.2.90.0] - 2026-08-04

### Fixed

- **La app ya sabe qué es cada prenda de tu clóset, y dejó de armarte trajes sin pantalón.** Al armar tus looks nunca le llegaba la categoría de tus prendas —si algo es un pantalón, un saco o unos zapatos— así que la adivinaba por el nombre. Con una prenda llamada "Traje marino de lana", que en realidad es solo el saco, entendía que ya venía completo y armaba el look sin nada abajo; en el render aparecía un pantalón inventado. Dos de cada tres prendas de la app estaban así: el dato existía en el catálogo y no llegaba. Aplica a los looks del día y a "tu look de hoy".

## [0.2.89.0] - 2026-08-04

### Changed

- **Cada tarea de IA corre ahora en el modelo que le toca, no todas en el más caro.** Hasta hoy casi todo usaba el modelo grande, y eso no era una decisión: era lo que había quedado. Armarte un outfit, proponerte tu cápsula y leer tus prendas en una foto siguen en el mejor modelo — ahí un error se ve, o peor, se propaga a todos los looks que vengan después. Emparejar prendas contra reglas ya escritas, ponerle nombre a tu estilo o sacar las ciudades de un screenshot de vuelo pasan a modelos más rápidos, porque ahí el resultado lo confirmas tú en la misma pantalla. Un test impide que el nombre de un modelo vuelva a escribirse suelto en un archivo.

## [0.2.88.0] - 2026-08-04

### Changed

- **La app corre en Claude Opus 5.** Estaba en la generación anterior del modelo para armar tus outfits, leer tus prendas en una foto, proponerte tu cápsula y planear tu maleta. El nombre del modelo estaba escrito a mano en catorce archivos distintos, así que ahora vive en un solo lugar: actualizar de generación deja de ser una cacería en la que siempre se queda alguno atrás corriendo en silencio con lo viejo. La velocidad no cambia — se midió y quedó igual que antes.

## [0.2.87.0] - 2026-08-04

### Changed

- **El A/B a ciegas ahora corre sobre un perfil hecho con el onboarding actual.** El deck de swipes se rehizo entero y los pares de corte se añadieron después de que la gente ya estaba dentro, así que medir con un perfil de julio era medir el motor alimentado con datos viejos. Sale un dato de paso: con el deck nuevo, el mismo usuario pasa de leerse como "preppy y sastre" a "casual limpio" — el deck viejo le atribuía un estilo que no era suyo. Y son 12 pares en vez de 8, cargados hacia el día a día: la tanda anterior resultó ser 100% eventos de noche, el caso más difícil y el menos frecuente.

## [0.2.86.0] - 2026-08-04

### Fixed

- **"Rehaz tus gustos" ahora sí te pregunta cómo te gusta que te quede la ropa.** Los pares de fotos de corte —recta u holgada— se añadieron al onboarding cuando ya había gente dentro, y la pantalla de rehacer gustos nunca los mostró: quien ya se había registrado no tenía ninguna forma de contestarlos, así que el motor armaba tus looks sin saber ese dato. Y lo necesita: casi todas las recetas de estilo dicen que entre recto y amplio manda tu preferencia. Si ya estabas usando la app, vuelve a swipear desde tu perfil y al final te salen los pares.

## [0.2.85.0] - 2026-08-04

### Added

- **Pantalla interna de A/B a ciegas** (`/admin/ab`): el mismo día, el mismo clóset y la misma persona, resueltos por dos versiones del motor —con y sin las recetas de estilo destiladas—, lado a lado y sin decir cuál es cuál. El lado se sortea en cada par y la clave vive fuera del código que llega al navegador, para que el juicio sea sobre los looks y no sobre la etiqueta. Sirve para contestar la única pregunta que importaba: la reconstrucción del motor de esta semana, ¿suma o resta? Ningún usuario real la había visto — los 155 outfits con votos son todos de la versión anterior.

## [0.2.84.0] - 2026-08-04

### Added

- **La app ya sabe cuáles de tus prendas son de tu estilo, y te arma el look con ésas.** Antes le pasaba tu clóset entero como una lista suelta —hasta 45 prendas— junto con la descripción de tu estilo en prosa, y tenía que cruzarlas de memoria mientras cuadraba el clima, tus colores y la ocasión. Ahí se caía: probándolo, a alguien que le gusta el preppy le armó camiseta marino con pantalón negro y tenis de skate **teniendo polo, chinos y mocasines en el clóset**. No le faltaban prendas: no las reconocía como suyas. Ahora ese cruce se hace por código antes de pedirle nada, y el director de estilo ve las mismas marcas para no "arreglar" el look quitando justo la prenda que lo hacía tuyo.
- **Y si tu clóset de plano no da para ese estilo, te lo dice.** Con lo que tengas se arma el mejor look posible, pero sin bautizarlo con el nombre de un estilo que no es, y diciéndote qué prenda te abriría esa puerta.
- **Ya no te arma un smoking a medias.** Un smoking es un conjunto con código cerrado —su pantalón, camisa blanca, moño—, no un saco negro elegante. Salía saco de smoking con camisa azul, corbata burdeos y pantalón de vestir gris. Ahora, o se completa con lo que hay, o el smoking se queda fuera y el look formal se arma normal.
- **Ya no te manda a 8°C sin abrigo.** Si hace frío y el look no lleva capa **teniendo tú una en el clóset**, se corrige. Si no tienes ninguna, no se inventa: eso se dice, no se repara.

### Changed

- Los estilos ya no se leen como reglamento. La descripción de tu estilo dice qué **tipo** de prenda es de esa familia, no aprueba una prenda concreta: si la receta veta el calzado voluminoso, la receta manda sobre la marca.

## [0.2.83.0] - 2026-08-04

### Added

- **En la pantalla de barrido ahora se puede dejar veredicto y comentario en cada look.** Botones de "acertó" / "exageró" para calificar a la IA revisora, y un campo libre para escribir qué le ves de malo o de bueno. Guarda solo, sin botón: son cincuenta juicios escritos de corrido y no tiene caso arriesgarlos a que se cierre la pestaña. También se renderizaron los looks que la revisora dejó pasar, no solo los que marcó — para saber si se pasa de estricta hay que poder comparar contra los que aprobó.

## [0.2.82.0] - 2026-08-04

### Added

- **Cada ocasión ahora tiene un piso concreto de qué tan arreglado va el look.** Antes el motor solo leía cosas como "de noche, un punto más arreglado" — más arreglado que qué, nunca se decía. Ahora, para un evento o de noche, el look tiene que traer al menos una pieza que lo eleve (saco, camisa de vestir, punto fino sobre camisa o calzado de piel) y quedan fuera los tenis deportivos, la sudadera, el jogger y la bermuda; para oficina quedan fuera el short y lo deportivo. Y si tu clóset no da para eso, arma con lo más arreglado que tengas y te lo dice, en vez de pedirte ropa que no tienes.
- **Pantalla interna de barrido** (`/admin/barrido`): los looks que genera el motor en pruebas automáticas, con las fotos de cada prenda, para poder juzgar a ojo cuáles fallos son reales y cuáles son el revisor automático siendo demasiado estricto.

## [0.2.81.0] - 2026-08-04

### Changed

- **Cuando dos cosas se contradicen, la app ya sabe cuál manda.** Antes cada regla decía a quién le ganaba ella —tu colorimetría le gana a la paleta del estilo, tus palabras le ganan a tus gustos del swipe— pero nunca estaba escrito el orden completo, así que cuando chocaban dos que no se mencionaban entre sí (el estilo contra la ocasión, por ejemplo) el resultado salía distinto cada vez. Ahora el orden es uno solo y explícito: primero lo que nunca se rompe (tus vetos, tu género, la prenda que fijaste), luego el clima y la ocasión, luego los colores que te favorecen, luego lo que tú escribiste de tu estilo, y de ahí para abajo. Lo usan igual la stylist que arma el look y el director de estilo que lo revisa — antes tenían criterios distintos y el segundo podía deshacer una buena decisión del primero.

## [0.2.80.0] - 2026-08-04

### Added

- **La app ya no te arma looks donde una prenda desaparece encima de otra.** Salió probando: de los primeros cinco looks generados, dos caían en el mismo error —camisa negra abierta sobre camiseta negra (la capa no se ve, parece una sola prenda) y saco marino con pantalón marino sin ser un traje—, más un botín negro con reloj café. Ahora esos tres fallos se comprueban con los colores y materiales reales de tus prendas antes de enseñarte el look, y el director de estilo los repara con lo que hay en tu clóset. La regla no es "nunca repitas color": es que si repites color, cambie el material — por eso una chamarra de piel negra sobre un suéter negro sigue siendo válida, que es justo como se lleva el estilo edgy.

## [0.2.71.1] - 2026-08-01

### Fixed

- **Las prendas con foto propia salían sin imagen al generar outfits.** En las cartas de looks aparecía el nombre de la prenda y un cuadro vacío donde iba la foto. La imagen se leía de un solo lugar, y ese lugar solo lo llenan las prendas del catálogo: una foto tuya guarda su imagen en otro lado. Eran 252 de las 272 fotos propias de toda la base — el 93%, y le pegaba a todas las personas que han subido fotos. No fallaba ni avisaba: simplemente dejaba el hueco.

## [0.2.78.0] - 2026-08-03

### Added

- **Ahora la app sabe cómo te gusta que te quede la ropa, y no te lo pregunta con palabras.** Al terminar los swipes salen dos pares de fotos: la misma persona, la misma pared, la misma luz, la misma ropa del mismo color — lo único que cambia es el corte. Eliges una de cada par y listo, son unos diez segundos. Existía un hueco silencioso: ocho de las diez recetas destiladas dicen "manda la preferencia de la persona" entre recto y holgado, y esa preferencia no se guardaba en ningún lado, así que el motor elegía al azar entre el pantalón recto y el amplio del mismo clóset. Preguntarlo con palabras no servía —"¿corte standard o relajado?" da por hecho un vocabulario que justo no tiene quien no sabe vestirse—, pero ver dos fotos y señalar lo hace cualquiera. Si eliges distinto en cada par no pasa nada malo: significa que no tienes una preferencia fuerte, se guarda así, y el motor deja que mande la silueta del estilo en vez de inventarte una.

## [0.2.77.0] - 2026-08-03

### Changed

- **El deck de estilos de hombre, rehecho (25 cartas).** El de mujer se rehizo hace un mes y el de hombre se quedó atrás: las 25 cartas estaban contra la misma pared gris, con la misma pose, y sus outfits se escribieron antes de que existiera la destilación. Ahora cada carta tiene su locación —muelle con veleros para náutico, campus con hiedra para preppy, calle mojada con neón para glam de noche, tianguis de ropa para vintage— y su ejecución la manda la receta destilada de su familia. Ocho cartas además estrenan outfit porque el que tenían no leía el estilo: glam de noche parecía uniforme de mesero, Y2K no tenía nada de los 2000 y era gemela de streetwear, hipster leía a papá, y athleisure traía mallas bajo el short. Los outfits nuevos salen de fotos de calle —primero de las 616 ya curadas, y solo lo que ahí no existía se buscó aparte—; a la carta llega la ropa, nunca la foto. Los cuatro modelos quedaron repartidos con registros mezclados a propósito: si uno cargara los estilos arreglados y otro los de calle, el swipe mediría con quién te identificas en vez de qué ropa te gusta, y ese dato es el que alimenta al motor.

## [0.2.76.0] - 2026-08-03

### Changed

- **El motor de outfits ahora usa las 10 recetas destiladas, con clima (prompt v29).** Antes tenía 3 recetas de la taxonomía vieja —dos de esos estilos ya ni existen— y ninguna sabía de clima: la receta empujaba el mismo cuello de tortuga a 8 que a 28 grados. Ahora cada ❤️ del swipe apunta a una de las 10 familias (streetwear y Y2K → street urbano; hipster y vintage → thrift, etc.), el prompt recibe solo las fórmulas de la banda de temperatura del día, en frío añade cómo abriga ese estilo sin dejar de serlo, y lleva la paleta de la familia con la colorimetría personal por encima. Un test de guardia amarra el mapa cartas→familias contra el de los scripts: si divergen truena el CI, no el motor en silencio.

## [0.2.75.3] - 2026-08-03

### Fixed

- **Las cápsulas de las recetas nombraban prendas que no existen.** Renglones como "Suéter de ochos azul marino y crema" querían decir "hay dos suéteres, uno de cada color", pero se leen igual de bien como un suéter bicolor — y así salió en la reconstrucción de preppy en frío: medio marino, medio beige. La cápsula es lo que el motor le va a decir a la IA que busque en tu clóset, así que la misma frase podía hacerle pedir una prenda imposible en vez de aceptar la que sí tienes colgada. 17 renglones corregidos en 6 familias: los colores alternativos ahora van con "o", y las prendas distintas en renglones separados.

## [0.2.75.2] - 2026-08-03

### Fixed

- **La pantalla de recetas tardaba muchísimo en abrir.** Servía 30 imágenes de tamaño completo (19 MB en total) y las cargaba todas de golpe, aunque solo se ven tres a la vez. Ahora pesan 2 MB entre todas y bajan conforme se hace scroll; además el hueco de cada foto se reserva antes, para que la página no salte mientras se lee.

## [0.2.75.1] - 2026-08-03

### Fixed

- **La pantalla de recetas reventaba en producción.** Cargaba los JSON con un import dinámico armado desde un arreglo de nombres: en desarrollo funciona, pero el bundler de producción no puede resolver una ruta que solo existe en tiempo de ejecución. Ahora son imports estáticos, uno por familia.

## [0.2.75.0] - 2026-08-03

### Added

- **Las 10 recetas destiladas y su prueba de reconstrucción, en el admin** (`/admin/recetas`). Cada familia se destiló mirando sus fotos aprobadas —616 en total— y de ahí salieron sus fórmulas (etiquetadas por clima), su paleta, su silueta, cómo abriga y qué la arruina. Los tres looks de cada familia se generaron usando ÚNICAMENTE el texto de la receta, sin que el generador viera ninguna foto de referencia: si el look se ve como el estilo, la destilación capturó el estilo. La receta va junto a sus imágenes porque juzgar "¿esto es sastre?" sin ver qué dice la receta obliga a adivinar de dónde viene el error.

## [0.2.74.6] - 2026-08-03

### Fixed

- **El conteo del panel ahora lo hace la base, no la pantalla.** El primer intento de arreglo (pedir hasta 50,000 filas) no sirvió: el corte de 1,000 es un límite del servidor de Supabase que un range explícito tampoco pasa. La vista `referencias_resumen` devuelve una fila por familia y el volumen deja de importar.

## [0.2.74.5] - 2026-08-03

### Fixed

- **Dos familias desaparecieron del panel del destilador al pasar la tabla de mil filas.** Supabase corta en 1,000 filas sin avisar, y el panel trae todas las filas para contarlas: thrift-vintage se esfumó con 20 fotos pendientes y utilitario completo, mientras el panel decía "no queda nada por curar". Con 1,070 filas de hombre, las familias cuyas filas caían después del corte simplemente no existían para la pantalla.

## [0.2.74.4] - 2026-08-03

### Added

- **Botón "ya vi este outfit" en el destilador** (tecla ↓). Una sesión de fotos produce varias tomas del mismo look y el dedup por píxeles no las caza: basta con que el modelo gire para que el hash cambie. Un look repetido cuenta como patrón repetido, así que la receta acabaría describiendo la sesión de fotos de alguien en vez del estilo. Va aparte de "no va" porque la foto puede ser un ejemplo perfecto del estilo — solo que ya lo contamos.

### Removed

- El dedup por visión que comparaba pares de fotos. Era sobre-ingeniería: quien cura ya está mirando las fotos una por una y reconocer un outfit repetido le toma medio segundo, contra doce minutos de máquina y una llamada de IA por par.

## [0.2.74.3] - 2026-08-03

### Fixed

- **La estrella del destilador no hacía nada al tocarla.** El contenedor de la carta llama a setPointerCapture para poder seguir el arrastre, y un puntero capturado por el padre nunca completa el click en el botón de adentro — así que "así me vestiría yo" era inalcanzable salvo con el teclado. También se hizo más grande: era un blanco chico para el pulgar.
- **Al agrandar la foto a 82vh, el nombre de la familia se salía de la pantalla** y había que subir a ver cuál se estaba juzgando. Ahora va sobre la foto, abajo a la izquierda: la pregunta es "¿es buen ejemplo de esta familia?" y no se puede contestar sin ver de cuál se habla.

## [0.2.74.2] - 2026-08-03

### Added

- **Tercera dimensión de las referencias: la silueta** (ceñida / recta / holgada), etiquetada por visión en las 675 fotos. El fit era el hueco más grande del perfil — no había ninguna pregunta ni columna sobre cómo le gusta a alguien que le quede la ropa; lo que existía (body_type, body_build) describe el cuerpo, que es otra cosa. El motor llevaba meses aplicando una regla universal ("evita todo holgado o todo pegado") igual para todas las personas. El desglose por familia separa dos grupos: las que tienen silueta propia (street urbano es holgado en 69 de 77) y las que admiten las tres (clásico arreglado: 77/82/65, sastre: 8/7/8) — en esas el fit es preferencia personal y la receta no debe imponerlo.

## [0.2.74.1] - 2026-08-03

### Added

- **Flechas del teclado en el destilador y foto más grande en escritorio.** La curaduría se diseñó para el celular con una mano, pero las tandas grandes (300+ fotos) se hacen sentado, y ahí arrastrar con el mouse es más lento y más cansado que una flecha: ← no va, → sirve, ↑ marca tu gusto. Y como en escritorio se decide con el teclado y no con los botones, la foto pasa de 68vh a 82vh — lo que se juzga es el corte de la prenda, y para eso hay que verla.

## [0.2.74.0] - 2026-08-03

### Changed

- **Taxonomía v2 de referencias: 10 familias generables + el color como dimensión.** La lista v1 mezclaba familias reales (sastre), paletas (tonos tierra) y cualidades (casual effortless) como si fueran alternativas — medido: de 362 fotos de invierno, tonos-tierra se llevó 52 y sastre 1, porque el color le ganaba la casilla a la construcción. Y peor: el conjunto salía de lo que se cosechó primero, no del espacio real de estilos — 15 de las 25 cartas del deck (streetwear, gorpcore, utility, hipster...) no tenían ni una referencia. Las familias v2 se derivan del deck agrupando por vocabulario de prendas: sastre, clásico arreglado (fusión de clásico elegante + smart casual, indistinguibles en los datos), casual limpio (minimalista + effortless, ídem), preppy, edgy, y cinco nuevas — street urbano, deportivo, utilitario, thrift/vintage y resort/boho. La paleta (tierra/neutra/oscura/color) ahora es columna, como el clima, y conecta con la colorimetría.
- Al re-clasificar contra el catálogo completo, 126 de 206 fotos huérfanas encontraron familia — 48 en street urbano, el registro que el catálogo viejo ni siquiera podía nombrar.

## [0.2.73.2] - 2026-08-03

### Fixed

- **La segunda vuelta del destilador pedía revisar descartes que hizo un script, no una persona.** Después de barrer las imágenes generadas por IA, las 4 fotos en cola de revisión eran justo esas 4 —una con la marca de agua de KlingAI a la vista— presentadas como "esta sí es del estilo, la rechazaste, ¿por qué?". Revisarlas las habría devuelto a la destilación. La cola ahora solo trae rechazos humanos: preguntarle a alguien por qué descartó algo que no descartó no tiene respuesta posible.

## [0.2.73.1] - 2026-08-03

### Fixed

- **En la segunda vuelta del destilador no se podía decir "me equivoqué".** Las tres salidas asumían que el descarte había sido correcto en algún sentido; la más cercana —"es del estilo, pero no es lo mío"— rescata la foto pero de paso registra que no gusta. Quien descartó una foto por error del dedo tenía que declarar un "no me gusta" falso para poder recuperarla, justo en el campo que separa el estilo del guardarropa de quien cura. Ahora hay una cuarta salida que rescata sin mentir sobre el gusto.

## [0.2.73.0] - 2026-08-03

### Added

- **El destilador ya sabe de clima.** Cada referencia se etiqueta como calor, templado o frío mirando la ropa que trae puesta — no la palabra de la búsqueda. El primer intento fue cosechar con "winter" en el término de Pinterest y falló medible: de 22 fotos "de invierno", solo 7 eran de frío. La ropa visible no miente; la etiqueta de la búsqueda sí.
- **Reparto automático de estilo** (`scripts/clasificar-estilo.mjs`). La cosecha de clima se busca genérica —por técnica ("layering", "cold weather street style") y con una canasta ancha de prendas de abrigo— y es un pase de visión el que decide a qué estilo pertenece cada foto. Así la búsqueda deja de decidir con qué prenda abriga cada estilo, que era el mismo sesgo de "old money" en otra dimensión.

### Changed

- **El filtro de cosecha ahora juzga cómo está puesto el look, no solo si es una foto de outfit.** Antes pasaba cualquier cosa que técnicamente fuera una foto de una persona vestida, incluidos looks amateur y de disfraz — Pinterest rankea por engagement, no por calidad. Ahora califica ejecución de 0 a 10 y descarta de 4 para abajo, y tira lo que es de otro registro (gala, pasarela, cosplay). Calibrado contra los juicios humanos ya existentes: mata el esmoquin y no se lleva ninguna foto buena.

### Fixed

- **23 imágenes generadas por IA estaban coladas entre las referencias aprobadas** (~9% del total, una con marca de agua de KlingAI). Destilar de ahí es aprender moda de una copia de copia, con fits idealizados que no existen — y con más razón cuando el producto mismo genera imágenes. Se marcan con motivo `render-ia` y quedan fuera de la destilación, recuperables si alguna resulta ser foto real.

## [0.2.72.3] - 2026-08-02

### Fixed

- En el destilador no se veía en qué estilo estabas parado: el panel decía cuántas faltan en cada uno y el contador de abajo decía "1 de 34" sin decir de qué. Ahora la fila activa se resalta y el contador lleva el nombre del estilo.

## [0.2.72.2] - 2026-08-02

### Changed

- **Las referencias se re-cosecharon con búsquedas genéricas.** Las búsquedas eran demasiado específicas ("smart casual men outfit **wide trousers**", "**old money** men outfit") y eso no busca el estilo: busca las prendas que ya se habían decidido que son el estilo, así que las fotos no pueden contradecir la hipótesis. Medido: de lo que devuelve una búsqueda genérica, solo coincidía el 10% en smart casual y el ~26% en los otros dos. El hueco es real y concreto — el recetario de clásico elegante llegó a declarar que "el negro no pertenece al estilo", y las búsquedas genéricas lo traen repetido.
- Se retira el sello de "aprobado" de clásico elegante y minimalista. Sí pasaron la prueba visual, pero contra las mismas fotos sesgadas de las que salieron: el test medía fidelidad al material, no cobertura del estilo, y por construcción no podía detectar lo que faltaba.

## [0.2.72.1] - 2026-08-02

### Fixed

- Las fotos del destilador se recortaban para llenar la carta, y lo primero que se perdía eran los zapatos y el largo del pantalón — justo lo que hay que ver para decidir si un outfit sirve. Ahora se muestran completas, aunque queden bandas a los lados.

## [0.2.72.0] - 2026-08-02

### Fixed

- **El destilador no terminaba nunca.** La lista traía TODAS las fotos con las pendientes al principio, así que al acabar lo pendiente seguía mostrando lo ya juzgado sin nada que lo indicara: se sentía como si el trabajo no se guardara. Ahora solo trae pendientes y avisa cuando el estilo está completo.
- **No había forma de saber en qué punto va cada estilo** sin acordarse. Se agregó un panel de estado que dice, por estilo, cuántas faltan y cuáles ya pasaron la validación visual del recetario. Los chips de navegación se quitaron: duplicaban el panel y tener dos formas de llegar a lo mismo era parte de la confusión.

### Changed

- **Recetario afinado contra la prueba visual.** Se generaron outfits usando solo el texto destilado, sin pasarle ninguna foto al generador, y se compararon contra las referencias de origen. Salieron tres fallas que ninguna prueba automática caza: (a) faltaba la regla de que la pieza abierta de encima nunca va del mismo tono que el pantalón — se confirmó contra las 12 referencias antes de escribirla; (b) una fórmula pedía justo lo que la regla prohíbe, y **una fórmula que viola una regla la deja muerta** porque el generador obedece lo concreto; (c) un detalle redactado como estadística ("la camisa abierta es la tercera pieza más repetida") se leía como orden y metía camisas donde la fórmula no las pedía. Clásico elegante y minimalista quedaron aprobados.
- Smart casual pasa de 12 a 67 fotos de referencia. Con 12, una foto suelta pesaba como patrón — de ahí salía una fórmula que no representaba al estilo.

## [0.2.71.0] - 2026-08-01

### Added

- **Segunda vuelta del destilador.** La primera curaduría pedía dos juicios distintos con un solo botón: si la foto es del estilo (taxonomía) y si se ve bien (ojo). Son preguntas distintas, y quien cura contesta la que puede contestar — si se lo pondría. Medido contra un juez que solo sabe taxonomía: 35% de acuerdo en smart casual, con 17 de 26 fotos rechazadas que sí eran del estilo, y ese estilo quedó con 3 aprobadas de 26. Ahora las 31 discrepancias se revisan con la pregunta separada: "es del estilo pero no es lo mío" (vuelve a destilar), "está mal puesto" o "de verdad no es de ese estilo". Con el sesgo metido en la taxonomía, el recetario deja de describir el estilo y describe el guardarropa de una persona.
- **Juez de estilo independiente** (`scripts/juez-estilo.mjs`): clasifica cada referencia por taxonomía sin ver el veredicto humano, y marca dónde discrepan.

### Fixed

- `referencias_juez` se había creado desde un script y quedó en producción con RLS activo y **cero políticas** — ilegible desde la app y sin versionar en migraciones. Ahora está en `0096` con su política de admin.

## [0.2.70.0] - 2026-07-31

### Added

- **Destilador (herramienta interna, solo admin).** Una pantalla para curar, foto por foto, las referencias con las que se le enseña al motor cómo se lleva cada estilo. Funciona por swipe desde el celular, porque la curaduría son ~90 fotos por tanda y se hace en ratos muertos, no sentado frente a la computadora. Dos señales separadas a propósito: "sirve" define el estilo y el ★ ("así me vestiría yo") guarda el gusto personal aparte — si se mezclaran, el motor acabaría copiando el clóset de una persona en vez del estilo.
- **Filtro de visión sobre las referencias cosechadas.** De 178 fotos traídas de Pinterest, 85 no servían: portadas de blog con el título encima, collages, anuncios de tienda con precios, flat-lays sin persona y looks de mujer colados en una búsqueda de hombre. Antes eso se lo iba a comer el humano a mano; ahora lo tira un pase de visión y las descartadas se guardan aparte por si se equivoca.
- **Recetario de estilos, todavía DESCONECTADO del motor.** El motor recibía los gustos como tres palabras sueltas ("pulido, clasico, elegante") y ninguna de sus 432 líneas de prompt decía qué significan, así que improvisaba. El recetario las cambia por fórmulas concretas a nivel prenda. Está escrito y probado pero sin conectar: la primera destilación salió de las fotos SIN curar, y no se le cambian los outfits a gente real con material que sabemos malo. Se conecta cuando la curaduría termine y gane un A/B contra el motor actual.

### Fixed

- La barra del admin ya no se parte en dos filas en el celular; ahora hace scroll horizontal. En el destilador, esa segunda fila empujaba los botones de decisión abajo del fold.

## [0.2.69.0] - 2026-07-31

### Changed

- **Las cartas del swipe de estilos, rehechas de cero (mujer).** Tatiana lo dijo revisando la app: "muchos de los outfits no están tan padres" y "se ven muy señoriales". Tenía razón, y al revisarlas de cerca el problema no era uno solo. Las 27 cartas se rehicieron con fotos reales de referencia que ella y Roberto curaron, en vez de describirle la ropa a la IA con palabras — que era lo que hacía que saliera lo más promedio posible. Ahora cada estilo tiene su propia calle, su propia pose y su propio peinado, en vez de las 25 contra la misma pared gris.
- **Las cartas ya no dicen cómo se llama el estilo.** Un rótulo como "Minimalista" o "Coreano" hace que contestes con tu autoimagen —"¿yo soy minimalista?"— en vez de con tu gusto —"¿me quiero poner esto?"—. Y si no conoces el término, quedas descalificado de opinar sobre una foto que sí entiendes. Ahora solo ves el look.

### Added

- **Una carta nueva: "de salir".** De los 26 estilos, ninguno mostraba ropa que marcara la silueta — todo era holgado y cubierto. A quien le gusta lo ceñido no le aparecía ninguna carta suya, así que nunca nos enterábamos de ese gusto. Es el hueco que detectó Tatiana.

## [0.2.68.1] - 2026-07-30

### Changed

- Interno: el detalle de look del Historial pasa a llamarse `HistorialLookDetail`. Había dos componentes llamados `LookDetail` —el único nombre repetido del repo— y al arreglar el corazón se editó uno y se probó el otro. No lo ves en la app.

## [0.2.68.0] - 2026-07-30

### Fixed

- **Guardar un look ahora te dice dónde quedó.** Le dabas al corazón, el corazón se llenaba y ahí terminaba todo: nada te decía que el look se había guardado en algún lado ni cómo volver a él. El sitio siempre existió —el filtro "favoritos" del Historial, también en el menú "más"—, pero si nada te lo dice, guardar se siente como que no pasó nada. Ahora el corazón confirma y te ofrece ir.

## [0.2.67.0] - 2026-07-30

### Changed

- **"Tu cápsula" ahora se llama "tus esenciales".** "Cápsula" es jerga de moda: viene del oficio, no del idioma de nadie. La voz del producto prohíbe la jerga técnica de moda desde el día uno, y ésta se nos había colado en la navegación, en la franja del clóset, en el cuestionario, en el correo semanal y en la landing. "Esenciales" ya era la palabra que la app usaba sola cuando tenía que explicarse ("te faltan 3 esenciales").

### Added

- **La primera vez que entras a tus esenciales, te explico la idea.** Una lista de 20 prendas que no compraste se lee como una lista de compras que la app se sacó de la manga. Ahora antes de la lista va la lógica, en una imagen: 3 prendas de arriba × 3 de abajo = 9 looks. Y de dónde viene — los estilistas llevan desde los setenta armando los clósets así. Se muestra una vez; "volver a ver los tips" en tu Perfil la trae de vuelta.

### Fixed

- **Las corridas de pruebas ya no cuentan código de otra rama.** Las tareas en segundo plano crean copias del proyecto dentro de la carpeta, y el corredor de pruebas las estaba incluyendo: el conteo se inflaba (264 reales se reportaban como 541) y una rama ajena podía pintar de rojo un árbol sano. Interno, no lo ves en la app.

## [0.2.66.0] - 2026-07-30

Los primeros arreglos del feedback de Alberto, el segundo tester real.

### Fixed

- **La pantalla ya no se queda negra y sin salida.** Si un tip te iba a señalar un botón que estaba más abajo de lo que se veía, se pintaba el velo oscuro con el foco y el texto fuera de la pantalla — y con el scroll bloqueado. Quedaba todo negro, y recargar no lo arreglaba. Ahora el tip primero trae el botón a la vista, y si aun así no cabe, se salta y le cede el turno al siguiente. La nota nunca puede quedar fuera de la pantalla.
- **"¿Me va este color?" ya lee la prenda y no el fondo de la foto.** En una foto de producto de tienda, el fondo blanco del estudio ocupa más espacio que la prenda: el veredicto salía sobre un blanco que nadie iba a comprar. Ahora lo lee la misma IA que ya usa tu wishlist. En la foto de prueba, antes leía un gris `#e0e0e0` (el fondo) y ahora lee `#26314d` (el azul marino real). Además te dice qué prenda vio, no solo un código de color.
- **Terminar un paso del "qué sigue" ya no te deja tirado.** Al crear tu avatar desde la lista de Home acababas en tu Perfil, sin rastro de los otros pasos que ibas siguiendo. Ahora vuelves a Home, con el paso tachado y el siguiente esperándote. Igual para "afina tu estilo" y "cuéntame de tu cuerpo".

### Changed

- **Tu cápsula ya no se ve como una pared de recuadros grises.** Las imágenes de las prendas sugeridas se generaban solo cuando las tocabas, así que la primera vez que veías tu cápsula estaba casi toda vacía. Ahora las de arriba se van generando solas de fondo y aparecen mientras la ves.
- **Te avisamos antes de que se rompa.** Crear tu avatar o armar tu cápsula tarda cerca de un minuto, y si te sales de la app el navegador corta el proceso a media. Ahora se avisa desde el principio en el avatar, y en las demás esperas el aviso aparece solo si se está tardando.
- **"Chequea un color" ahora se llama "¿me va este color?"** — el título nombraba el mecanismo en vez de la pregunta que traes en la cabeza cuando estás parada en la tienda. Alberto entró al módulo y salió sin saber para qué servía.

## [0.2.65.0] - 2026-07-30

### Changed

- **"Decide si te sirve" ahora es un duelo parejo.** La prenda sugerida salía 55% más ancha que la tuya: el diseño ya había votado antes de que tú compararas. Ahora las dos columnas miden exactamente igual, con la foto completa (no recortada) y sin nada preseleccionado. Cuando picas una, aparece un solo botón de ancho completo que dice qué estás eligiendo — "elegir la sugerida" o "elegir la tuya" — en vez de dos botones al 50% que se leían como el pie de la columna de al lado.
- **Cada card resuelve una sola cosa.** El card mezclaba elegir prenda, calificarla, mandarla a wishlist y descartarla. Ahora eliges primero, y las salidas aparecen después, cuando ya hay algo sobre qué opinar.
- **Al decidir, el card se convierte en la misma tarjeta de sugerencia del resto de la app** — con su foto, su razón en la voz del coach y "cambiar" para deshacer. Antes, quedarte con tu prenda te dejaba una palomita y una línea de texto; ahora ves cuál prenda te quedaste.
- **"Ninguna de las dos me va" ahora te pregunta por qué.** Antes cambiaba la sugerencia a ciegas: la IA proponía otra sin saber qué había fallado. Ahora abre la misma hoja de motivo que ya usa "no me va", y con el motivo en mano decides si quieres un reemplazo o quitarla — y ese motivo es justo lo que el motor necesita para no repetir el error.
- **El rótulo del card nombra el hueco, no la prenda.** El nombre salía dos veces (de título y otra vez bajo su foto). Ahora arriba dice de qué hueco se trata ("te falta · pantalón no denim") y la prenda se nombra una sola vez, en su columna. Las cápsulas nuevas traen ese nombre; las de antes muestran solo "te falta".

### Fixed

- **Las prendas sugeridas ya no salen recortadas.** Se mostraban con recorte de relleno, y a las camisas les comía el cuello y a los zapatos la punta. Ahora se ven completas sobre su fondo.

## [0.2.64.0] - 2026-07-30

### Changed

- **Las tres cosas que puedes hacer con una prenda guardada están juntas, abajo.** Ver cómo te queda · ya la compré · quitar. Antes "quitar" vivía arriba, separada de las otras dos, y no había razón: las tres son decisiones sobre esa misma prenda.

## [0.2.63.0] - 2026-07-30

### Changed

- **Las prendas de tu wishlist ahora se ven como las sugerencias de tu cápsula.** Estaban en una reja de dos columnas, con tarjetas tan angostas que las acciones se apilaban una encima de otra en botones diminutos. Ahora cada prenda ocupa el ancho: su foto a la izquierda, el nombre y el veredicto de color a la derecha, y las acciones abajo, a lo ancho. Es la misma tarjeta que ya usan la cápsula y el viaje — una prenda guardada es lo mismo que una sugerida: algo que estás considerando, con su veredicto y sus salidas.

## [0.2.62.0] - 2026-07-30

### Added

- **"Ya la compré": la prenda de tu wishlist pasa a tu clóset de un toque.** Antes, comprar algo que habías guardado te obligaba a volver a fotografiarlo y volver a esperar el análisis. Ahora se muda con su foto y todo lo que ya sabíamos de ella, y el motor puede armarte looks con ella de inmediato.
- **Las prendas que ya te probaste se distinguen.** El botón deja de decir "pruébatela" y dice **"así te queda"**: ya está generado, así que verlo otra vez es instantáneo — y de un vistazo sabes cuáles ya viste puestas y cuáles no.

### Fixed

- **La nota del probador ya se lee.** "Así te verías con esta prenda" era texto blanco flotando sobre la foto, y sobre una prenda clara desaparecía. Ahora se apoya en un degradado —el mismo recurso que usa el probador de Hoy— y la advertencia de que es una aproximación se lee de verdad.

## [0.2.61.0] - 2026-07-30

### Changed

- **Al agregar una prenda a la wishlist, tu foto entra al instante.** El análisis se tarda unos segundos, y hasta ahora eso era un botón congelado que decía "agregando…" sin más. Ahora tu prenda aparece en la reja de inmediato —la foto ya la tienes— y adentro te va contando qué está pasando: leyendo la prenda, sacando su color real, viendo si va con tu paleta. La tarjeta se queda del mismo tamaño, así que nada salta cuando termina.

## [0.2.60.0] - 2026-07-30

### Fixed

- **El veredicto de color de la wishlist ya juzga la prenda, no el fondo de la foto.** Un pantalón de lino oliva de Zara se guardó como `#f2f2f2` —el blanco del estudio— y con eso te dijo "va contigo": una respuesta sobre el fondo, no sobre el pantalón. El cálculo que hacía el navegador ignoraba lo "casi blanco" a partir de 244, y el fondo de esas fotos es 242; y aunque el umbral fuera otro, en una foto de producto hay más píxeles de fondo que de tela. Ahora el color lo lee el mismo analizador que usa tu clóset, que sí distingue la tela de la luz.
- **Y la prenda que subes por foto ya tiene nombre.** La app siempre lo supo, pero la tarjeta nunca lo mostraba: veías una imagen, un color y nada más. Ahora dice qué es — "Playera blanca oversize", "Chinos azul marino".

## [0.2.59.0] - 2026-07-30

### Fixed

- **"Armar maleta" ya no te manda a un asistente en blanco teniendo viajes guardados.** El atajo solo te llevaba a tu maleta si el viaje salía en los próximos 7 días; con uno guardado más lejos te abría el asistente de cero, como si no existiera. Ahora, si no hay viaje inminente, entras a tu lista de viajes — donde está el tuyo y también el botón para armar otro.

### Changed

- **Los atajos de "más" ya no repiten viaje dos veces.** Había "armar maleta" y "viajes", y la lista de viajes ya abre con "armar una maleta nueva" como acción principal: uno contenía al otro. Quedó un solo atajo, **viajes**, y en su lugar entró **tu cápsula**, que estaba a dos toques y no tenía atajo en ningún lado.
- **Los atajos de "más" ahora funcionan también en una pestaña que estaba en segundo plano.** Navegaban dentro del reloj de animación del navegador, que se congela cuando la pestaña no está al frente.

## [0.2.58.0] - 2026-07-29

### Fixed

- **"Cambiar" vuelve a significar lo que siempre significó: deshacer tu decisión.** En el card nuevo de ayer lo usé también como "búscame otra sugerencia", revolviendo dos cosas distintas (lo cachó Roberto). "Cambiar" solo aparece cuando ya elegiste entre tu prenda y la sugerida, y te deja volver a elegir. Punto.
- **Pedir un reemplazo ahora vive dentro de "no me va" — con el motivo por delante.** Tocas "no me va", dices por qué, y con eso en mano decides: "búscame un reemplazo" (el motor usa tu motivo para no repetir el error) o "solo quítala". Antes el reemplazo salía sin motivo, así que el motor buscaba a ciegas. Si ya agotaste los reemplazos de ese hueco, el motivo va directo al retiro sin preguntarte de más.

## [0.2.57.0] - 2026-07-29

### Changed

- **El card de prenda sugerida, rehecho — y ahora es el mismo en cápsula y en viaje.** Arrancaba con meta-texto ("preferiste la sugerida — sigue en lo que falta") partido en dos renglones, y el nombre de la prenda, que es el tema, entraba en tercer lugar. Ahora abre con el nombre, la razón va en la serif itálica del coach (la misma voz del detalle del look), y la foto se ve completa: caja 4:5 sin recortar, porque recortar una prenda ya recortada la decapita.
- **De cuatro acciones a tres, y sin dos que signifiquen lo mismo.** "cambiar" y "esta no me convence — cámbiala" eran la misma cosa dicha dos veces. El pie tiene ahora las tres respuestas posibles a una sugerencia —**ya la tengo · wishlist · no me va**— y "cambiar" vive arriba, con la categoría: no es un veredicto sobre la prenda, es "enséñame la otra opción".
- **En viaje, "buscar en mi clóset" pasó a ese mismo lugar de arriba** (como "en mi clóset"): es la misma idea de "enséñame otra cosa", no un veredicto.

### Added

- **"No me va" ahora pregunta por qué, y sí lo guarda.** Antes el motivo era opcional y se perdía. Ahora la hoja es obligatoria con seis motivos —no es mi estilo · muy formal · muy casual · no me gusta el color · ya tengo algo así · fuera de presupuesto— y el card se queda en su acuse: "vale — ya tengo algo así. no te la vuelvo a sugerir." Los dos motivos nuevos también le dicen al motor qué buscar distinto la próxima vez.

## [0.2.56.0] - 2026-07-29

### Changed

- **"Así funciona" ya cuenta las tres cosas que faltaban.** La pantalla que explica la carga en bulto decía "una foto con tu outfit" — el singular, justo lo contrario del argumento de la función. Ahora dice **varias fotos de una vez (hasta 12)**, que **puedes recortar cada una** (útil si sales acompañada en la foto) y, la más importante, que **nada entra a tu clóset sin que lo apruebes**: repasas prenda por prenda y lo que no sea tuyo se va. Son cuatro pasos en vez de tres, y cada uno es una pantalla real del flujo — así el explainer es un avance de lo que viene y nada sorprende a medio camino.

## [0.2.55.0] - 2026-07-29

### Changed

- **En el clóset ya solo hay una forma de añadir ropa a la vista, no dos.** Mientras el bloque de las tres opciones esté arriba, el botón "agregar" no se muestra: abría una hoja con exactamente lo que ya estaba desplegado abajo, y siendo el elemento más fuerte de la pantalla dejaba la jerarquía al revés. Cuando subes tu primera foto el bloque se retira y el botón vuelve, ya como la puerta de siempre. Siempre hay uno de los dos — y "más → añadir prendas" sigue estando en los dos estados.

### Added

- **Un aviso cuando los dos cambian de lugar.** Al subir tu primera foto, el bloque que venías usando desaparece y aparece un botón donde antes no había nada. Ahora un tip señala el botón nuevo y explica el relevo: "ya subiste lo tuyo, así que quité el bloque de arriba — desde aquí le sumas más ropa cuando quieras". Sale una sola vez, y pasa antes que cualquier otro tip del clóset porque explica algo que acaba de cambiar en la pantalla.

## [0.2.54.0] - 2026-07-29

### Added

- **Las tres formas de sumar ropa ahora están a la vista en el clóset, no escondidas tras "agregar".** Mientras tu clóset sea puro catálogo, arriba de la reja aparece "este clóset todavía no es tuyo" con las tres salidas desplegadas: subir varias fotos de golpe, marcar prendas de la biblioteca (sin tomar una sola foto) o subir una prenda suelta. Se va solo en cuanto subes tu primera foto. El dolor número uno de estas apps es catalogar el clóset, y las dos salidas que lo esquivan vivían detrás de una palabra —"agregar"— que suena precisamente al trabajo de una prenda a la vez.

### Changed

- **Las tres formas de añadir dicen lo mismo en todas partes.** La hoja de "agregar" y el drawer de "más" tenían dos versiones distintas de los mismos textos, así que mejorar uno dejaba el otro atrás. Ahora hay una sola copia — y la de la biblioteca por fin dice lo único que importa: que llenas tu clóset **sin tomar una sola foto**. También cambia el orden: primero las dos formas rápidas, la foto suelta al final.

### Removed

- **Fuera el tip de "súmale tu ropa real".** Señalaba el botón "agregar" para anunciar las tres formas; ahora esas tres formas están en la pantalla. Un tip que explica lo que ya se ve es una puerta que dice EMPUJE. Quedan 7 tips.

## [0.2.53.0] - 2026-07-29

### Fixed

- **El primer tip de la app ya no promete algo que no hace.** Decía "cada día te espera un look nuevo aquí", pero el look no se genera solo: lo armas cuando se lo pides. La propia pantalla debajo del tip decía "tu look de hoy, aún no". Ahora dice lo que de verdad pasa: dime qué traes hoy y te armo el look, con tu clima y lo que hay en tu clóset.
- **El tip de sumar ropa ya nombra el camino rápido.** Decía "con una foto" y anunciaba el más lento; ahora dice que subas varias de golpe y que yo saco cada prenda, que es lo que de verdad te ahorra la tarde.

### Removed

- **Fuera el tip de "márcale me lo puse".** Vivía en Historial, pero esa acción se mudó a Hoy —la card "¿te lo pusiste?" del día siguiente— así que mandaba a buscar un botón que ya no está ahí. La card pregunta sola, con sí o no de un tap. Quedan 8 tips.

## [0.2.52.0] - 2026-07-28

### Changed

- **Los tips ahora son una tarjeta, no un texto suelto sobre la pantalla apagada.** El texto blanco flotando funcionaba cuando estas pantallas estaban vacías; con el rediseño se llenaron de fotos y prendas, y el tip caía encima de una camiseta blanca y se volvía ilegible. Ahora tiene fondo propio: el contraste ya no depende de qué haya debajo.
- **El tip apunta a lo que te está señalando.** Una punta lo conecta con el elemento iluminado, y la tarjeta va centrada en él — antes se alineaba a un lado y se leía como dos cosas sueltas.
- **Se coloca donde quepa.** Debajo del elemento si hay lugar, arriba si no, midiendo su alto real. Antes caía siempre debajo asumiendo un alto fijo, y por eso aterrizaba encima de la fila de filtros o de la primera prenda.
- **La pantalla se apaga más (de 72% a 84%).** Es el mismo nivel que ya usaban los tips centrados, los únicos que se veían bien.

## [0.2.51.0] - 2026-07-28

### Fixed

- **Revive el tip del try-on, muerto desde hace cuatro días.** El rediseño del detalle del look se llevó por delante la marca que le decía al tip a qué botón apuntar, así que "aquí te lo pruebo puesto en ti" dejó de salir. Y no fallaba solo: como no se dibujaba, tampoco se marcaba como visto, así que se quedaba con el turno en cada visita y **enterraba al tip de viaje** en cualquier día con look ya generado.
- **Un tip que no encuentra a quién señalar ahora cede el turno.** Los tips de una pantalla van en orden de prioridad y se muestra el primero que se pueda dibujar, no el primero a secas.
- **Los tips ya funcionan en pestañas de fondo.** Buscaban su elemento con el reloj de animación del navegador, que en una pestaña oculta se congela por completo (medido: cero avances en tres segundos). Una PWA restaurada o una pestaña abierta y vista después podía quedarse sin tip para siempre. Ahora la búsqueda corre con un temporizador normal y se rinde a los 500 ms.

## [0.2.50.0] - 2026-07-28

### Fixed

- **El "qué sigue" del inicio ya muestra TODOS los pendientes.** Decía "2 pendientes" y enseñaba uno: anunciaba un dato y lo escondía. Ahora se listan todos, con jerarquía en vez de cinco filas iguales — el siguiente en grande y con su gancho, los demás en renglones compactos y tocables (si te late más el tercero, entras directo a ese). El bloque sigue cabiendo arriba del botón de armar tu look.
- **El estilo de una stylist ya no se le ofrece a quien no le sirve.** El guardarropa de Carla es de mujer y le estaba apareciendo a hombres: faldas al bies y mules como propuesta de estilo. Ahora un estilo se ofrece solo si es de tu segmento; a los hombres la sección desaparece hasta que sembremos un guardarropa de hombre.
- **"Afina tu estilo" con su página completa.** Entrando desde el inicio, el renglón de "¿algo más que deba saber?" salía vacío aunque tuvieras texto guardado, y sumar una foto ahí se llevaba por delante las que ya tenías. La página tenía media card; ahora es la misma que en Perfil.

## [0.2.49.0] - 2026-07-28

### Fixed

- **El recorte de tu foto ya no se pierde.** Ajustabas el encuadre, dabas "usar" y volvía tu foto sin recortar, como si nada. La causa: el recuadro se creaba al terminar de cargar la imagen, pero si en ese instante todavía no tenía tamaño en pantalla, no se creaba **nunca** — y sin recuadro el botón salía sin hacer nada. Ahora se crea en cuanto la imagen tiene medidas, y si la pantalla cambia (giras el teléfono, aparece el teclado) el recuadro se re-escala en vez de desencuadrarse.

### Changed

- **En la foto del avatar, el recuadro es el botón.** Se veía tocable pero no hacía nada, y la acción estaba en dos botones debajo. Ahora tocas el recuadro: vacío abre el selector de fotos, con foto abre el recorte. Los dos botones se fueron — iOS ya ofrece "Cámara / Fototeca" en su propia hoja.

## [0.2.48.0] - 2026-07-28

### Changed

- **Vuelve "usa el estilo de una de nuestras stylists", ahora con sus prendas a la vista.** Se había apagado esta mañana porque eran dos nombres y un párrafo: te pedía adoptar un estilo que no podías ver. Ahora la tarjeta abre con cuatro piezas reales del guardarropa de Carla —una falda de satén mostaza, un pantalón ancho de lino, unos jeans de leopardo y unas mules negras— y su estilo se entiende de un vistazo. La regla nueva es que un estilo **solo se ofrece si trae fotos de su guardarropa**: por eso María todavía no aparece, y aparecerá cuando el suyo esté sembrado.

## [0.2.47.0] - 2026-07-28

### Fixed

- **Si eres mujer, el checklist del registro ya te deja marcar ropa formal.** Te ofrecía 33 prendas y solo 9 servían para una ocasión formal: **ni un solo par de tacones**, ningún abrigo formal, y un único pantalón. Terminabas el registro con un clóset que no podía vestir una boda ni una junta — y después la cápsula te reportaba esos huecos como si no tuvieras la ropa, cuando en realidad nunca te la ofrecimos. Ahora se suman 12 básicos que ya existían en la biblioteca: tacón negro y nude, pantalón de vestir, falda lápiz y midi, abrigo de lana, gabardina, blazer negro, camisa oxford, blusa de seda y vestido de trabajo.

## [0.2.46.0] - 2026-07-28

### Changed

- **Que una prenda no sea de calle ahora es un dato suyo, no una corazonada por su nombre.** Antes se deducía del texto ("si se llama traje de baño, no es de calle"), así que renombrar tu bikini bastaba para que el motor volviera a tratarlo como ropa normal. Ahora la biblioteca marca sus prendas de baño, tus fotos nuevas se marcan solas al analizarlas, y el nombre queda solo de respaldo para las prendas viejas.
- **A propósito NO se marcó la ropa deportiva.** En la biblioteca hay 24 prendas que suenan a "no es de calle", pero casi todas son athleisure —leggings, joggers, sudaderas, tenis— y esa ropa hoy se usa en la calle todos los días; se sembraron justo para eso. Marcarlas las sacaría de tus looks normales. Solo se marcó lo inequívoco: las 5 de baño.

## [0.2.45.0] - 2026-07-28

### Fixed

- **Un pantalón largo ya no cuenta como "parecido" a un short.** El motor trataba el largo de pierna como trata la manga —un matiz menor— y no lo es: a la playa no vas en pantalón, ni a una junta en bermudas. Son prendas distintas, no versiones de la misma. Ahora un pantalón nunca cubre un short o una bermuda (ni al revés), y una falda no cubre un pantalón. Cuida la trampa del español: "pantalón corto" ES un short y se clasifica como tal. Tu emparejamiento se recalcula solo en la próxima visita.
- **Las imágenes de prendas del catálogo dejaron de verse recortadas.** Se generaban cuadradas y se muestran en un hueco vertical, así que el navegador las ampliaba un tercio y les cortaba los lados: la prenda salía grande y chaparra. El generador ya crea en la proporción correcta desde hace días, pero **98 de las 102 imágenes existentes** eran anteriores al arreglo. Se corrigieron todas, extendiendo el papel del fondo en vez de regenerarlas — así la prenda queda idéntica, solo deja de recortarse.

## [0.2.44.0] - 2026-07-28

### Changed

- **El checklist de setup en Hoy ahora enseña una sola tarea.** Listaba los cinco pasos con los hechos tachados: ~450 px para contarte algo que ya sabías, y el CTA quedaba empujado hacia abajo. Un paso completado no es información — solo el pendiente lo es. Ahora hay un encabezado que resume ("4 de 5 listos · ver lo hecho") y debajo únicamente lo que falta. Los completados siguen ahí, en un plegable que abres si quieres revisarlos: con check y en gris, sin tachado (el tachado sobre gris no se lee y era lo que ensuciaba la pantalla). Si te faltan dos o más, se muestra solo el primero y el encabezado te dice cuántos quedan.
- **Copy más humano en Hoy.** "sube un look que ames" → "sube un look que te encante". Y la card de prenda pasó de "PRENDA NUEVA · aún no estrenas camiseta vinotinto" a "SIN ESTRENAR · camiseta vinotinto": el eyebrow ya lo dice, repetirlo gastaba dos renglones.

## [0.2.43.0] - 2026-07-28

### Added

- **Ahora te avisamos que cambiar tu estilo deja tu cápsula desactualizada.** Ya pasaba —cambiabas tu referencia o tus palabras y la próxima vez que abrías la cápsula te salía "se quedó atrás de ti"—, pero te enterabas después y sin relacionarlo con lo que acababas de hacer. Ahora el aviso sale ahí mismo, con un enlace directo, y solo si de verdad ya tienes cápsula.
- **Medimos si alguien abre perfil → estilo.** Sus dos campos llevan semanas vacíos y no podíamos distinguir dos cosas muy distintas: que la petición no convenza, o que nadie llegue a esa pantalla. Sin este dato, cualquier rediseño se estrenaría con las mismas cero personas. Se registra una vez por visita y aparece en el admin como cuántas personas entran, de cuántos perfiles.

## [0.2.42.0] - 2026-07-28

### Changed

- **Tus fotos de referencia ahora se SUMAN, ya no se reemplazan.** El botón decía "cambiar", y subir una foto nueva borraba las que ya tenías — del perfil y del storage. Nadie lee "cambiar" como "vas a perder las anteriores". Ahora dice **"sumar foto"** y agrega hasta 3; cuando llegas al tope te dice "3 de 3 fotos" en vez de ofrecerte un botón que no haría nada. El análisis se recalcula sobre el conjunto completo, así que el resumen describe tu estilo entero y no la última foto.
- **Las fotos de referencia ahora se ven.** Vivían en una columna de 64 px al lado del texto: en un teléfono de 375 px eso dejaba el texto en 163 px, con el resumen partido en 8 renglones y las etiquetas cayendo una por fila. Ahora van arriba, a lo ancho de la card — que es lo mínimo en una sección cuyo argumento es que tu referencia es visual. De paso: antes solo se mostraban 2 fotos aunque hubieras subido 3.

### Fixed

- Si el análisis de un estilo fallaba al sumar fotos, se borraban también las que ya tenías guardadas y tu perfil quedaba apuntando a archivos inexistentes. Ahora solo se limpian las nuevas.

## [0.2.41.0] - 2026-07-28

### Changed

- **"Cuál es tu estilo" ahora se pregunta una sola vez.** Eran dos bloques pegados haciendo la misma pregunta con el mismo peso: uno pedía fotos de un estilo que te gusta y el otro, justo debajo, pedía que lo describieras por escrito. Ni Roberto sabía cuál era cuál. Ahora es una sola card: las fotos son la petición (señalar es fácil; describir tu propio estilo con palabras casi nadie puede), y el texto libre bajó a un renglón opcional adentro — "¿algo más que deba saber?", cerrado hasta que lo abras, para lo que las fotos no dicen: un corte que odias, algo que nunca te pondrías. Lo que ya hayas escrito sigue igual y sigue llegando a todos tus looks, tu cápsula y tu maleta.

## [0.2.40.2] - 2026-07-27

### Changed

- **Escondido el atajo "usa el estilo de una de nuestras stylists" (Carla / María).** En pantalla eran dos nombres y un párrafo: sin una sola imagen no le dicen nada a nadie, y estábamos pidiéndote adoptar un estilo que no puedes ver. Sigue estando el camino que sí tiene sentido — subir 1-3 fotos del estilo que te gusta. Apagado, no borrado: cuando cada stylist tenga fotos de su guardarropa se vuelve a prender. Nadie lo había usado, así que no le quita nada a ningún perfil.

## [0.2.40.1] - 2026-07-27

### Fixed

- **En el try-on ya no sales abotonado hasta el cuello.** Las camisas salían cerradas al cuello y los polos con todos los botones puestos — nerd, y como nadie se viste de verdad (lo cachó Roberto). El prompt cuidaba la pose ("nada de pose de catálogo") pero no cómo se lleva la ropa. Ahora la camisa va con el primer botón abierto (dos si el look es casual) y el polo con la tira abierta. Se respeta la excepción real: con corbata o traje formal, la camisa sí va cerrada. Y si el consejo de styling del look dice otra cosa, ese manda.

## [0.2.40.0] - 2026-07-27

### Changed

- **En los looks de cápsula y viaje, tu foto es ahora la protagonista de la card.** Antes el render quedaba en una miniatura de 42 px con un "toca para verlo en grande": un toque de más para ver algo que tarda ~20 s y cuesta en cada generación. Ahora, en cuanto existe, ocupa el sitio de la tira de prendas y ellas se van a una columna al lado, con la lupa a pantalla completa arriba a la derecha — la misma anatomía que ya tenía el detalle del look, no un tercer diseño distinto.
- **Una sola fila de acción por look.** Sin foto: "verme con este look" en negro (es la acción que casi nadie sabe que existe) con el 👍/👎 al lado. Con foto ya no hay nada que generar, así que la fila es solo "¿te gusta?" y sus botones, sin nada que les compita — el feedback es la señal más escasa que tenemos.
- **La card ya no brinca al terminar el try-on.** El sitio de la columna de prendas se reserva desde que arranca la generación; antes el marco se angostaba de golpe al aparecer la foto y todo lo de abajo saltaba.

## [0.2.39.3] - 2026-07-27

### Fixed

- **La app ya no te propone prendas que no existen.** Al rearmar su cápsula, a Roberto le salió una "playera de lino": el lino es fibra rígida, no se teje en punto, así que esa prenda no se vende en ninguna tienda — y una cápsula es una lista de compras, así que pedir algo inexistente la vuelve inservible. Ahora los dos motores que inventan prendas (la cápsula del clóset y la maleta del viaje) tienen que proponer cosas que se puedan comprar tal cual: en lino hay camisa, pantalón, short y saco, no playeras ni suéteres; y a unos jeans no se les pone otra tela porque ya son de mezclilla. La regla vive en un solo lugar para los dos motores.

## [0.2.39.2] - 2026-07-27

### Fixed

- **La foto de una prenda ahora dice de qué prenda es.** Al abrir una miniatura de "ya lo tienes" se veía TU prenda pero con el nombre de la pieza de la cápsula encima: la foto de un traje de baño titulada "Short de lino marino" (lo cachó Roberto, y se lee como que la app confunde una prenda con otra). Ahora el título es tu prenda y debajo dice qué pieza de la cápsula cubre. Si se llaman igual, solo dice "en tu clóset".

## [0.2.39.1] - 2026-07-27

### Changed

- **Los trajes de baño de hombre ya se llaman "traje de baño", no "short de baño".** El nombre viejo empezaba con la palabra de otra prenda, y eso fue justo lo que hizo que el motor tomara el traje de baño de Roberto por el short de lino de su cápsula (mismo primer sustantivo, mismo color, misma categoría). El arreglo de fondo ya estaba en 0.2.38.0; esto quita la trampa de raíz, y de paso es como se dice en español de México. Si tenías uno guardado, se renombró solo — la prenda, su foto y los looks donde aparece siguen igual.

## [0.2.39.0] - 2026-07-27

### Added

- **Ahora te puedes probar un look sin dar vueltas.** Para verte con un look de tu cápsula (o de un viaje) había que marcarlo favorito, irse al Historial y probárselo allá. Ya no: cada look tiene su "verme con este look" ahí mismo, y la foto queda guardada — no se vuelve a generar cada vez que entras.
- **Los looks de tu cápsula ya tienen corazón y 👍/👎.** Guardar uno lo manda a tu Historial con su etiqueta "Cápsula". Y el voto de la cápsula por fin cuenta: alimenta lo que la app aprende de tus gustos, cosa que el voto de los looks de viaje nunca hizo.
- **"Generar más" en los looks de la cápsula**, y si alguna ocasión de tu vida no se pudo armar (trabajo, salir de noche), ahora se dice en vez de omitirla en silencio.
- **Toca la foto de una prenda dentro de un look para verla en grande**, y si aún no tiene foto, para generarla. Antes eso solo existía en los looks de viaje.

### Changed

- **Los looks del viaje y los de la cápsula ahora son la MISMA pieza.** Eran dos, y la de la cápsula se había quedado atrás sin que nadie lo notara: sin corazón, sin voto, sin zoom. Ahora lo que se le agregue a una llega a las dos.
- **Los looks de la cápsula y del viaje ya no le quitan ideas al look de Hoy.** El motor diario evita repetir lo que te propuso las últimas dos semanas; ahora que estos looks viven en la misma tabla, 15 de cápsula lo habrían dejado casi sin combinaciones. Solo los diarios cuentan para eso.

## [0.2.38.0] - 2026-07-27

### Fixed

- **El aviso "actualizar mis looks" ya se va cuando los actualizas.** Al generar los looks de tu cápsula se guardaba una marca del clóset distinta a la que la pantalla comparaba, así que nunca coincidían: el cartel amarillo quedaba pegado para siempre y volvía a salir aunque acabaras de regenerar. Ahora hay una sola marca.
- **Un traje de baño ya no cuenta como que tienes un short.** A Roberto su "short de baño marino" le tapaba el "short de lino marino" de la cápsula — y su lectura fue "de shorts solo me puso un traje de baño". Lo que no es ropa de calle (baño, pijama, ropa interior, gym) ya no cubre ropa de calle ni al revés, y va blindado en código, no solo pidiéndoselo a la IA. Los emparejamientos ya calculados se recalculan en tu próxima visita.

### Changed

- **Si viajas a un clima caluroso, la cápsula ahora sí te viste allá.** Antes sumaba "1 o 2 piezas" para el clima de viaje y trataba igual al frío que al calor. No es lo mismo: el frío se resuelve con capas encima de lo que ya tienes, pero un viaje de calor te cambia el outfit completo. Ahora el calor pide un set de 3 o 4 (traje de baño, un short de calle, tops frescos) y esas piezas quedan exentas de la regla de que todo debe combinar con al menos otras tres — que era, en silencio, lo que dejaba fuera al traje de baño.

## [0.2.37.0] - 2026-07-26

### Added

- **Toca la foto de una prenda en la cápsula y la ves en grande.** Las miniaturas de "ya lo tienes" miden 38 px y no se distinguía qué prenda era; ahora un toque la abre completa, con su nombre y qué prenda tuya la cubre. También funciona en la tira compacta y en las piezas que te faltan (ahí, si la foto aún no existe, el primer toque la sigue generando).

## [0.2.36.2] - 2026-07-26

### Fixed

- **Las prendas generadas ya no salen achatadas.** Se creaban cuadradas pero se muestran en un hueco vertical, así que la app las ampliaba un tercio y les recortaba los lados: la prenda se veía grande, apretada y corta (lo cachó Roberto con un polo negro que salía más chaparro que el suyo). Ahora se generan en la misma proporción en la que se ven. Aplica a las piezas sugeridas de la cápsula y a las fotos que la app genera para tu clóset.

## [0.2.36.1] - 2026-07-26

### Fixed

- **Marcar "ya la tengo" en una pieza que antes comparaste ya no la deja como hueco.** Si primero elegiste "quiero la sugerida" en una comparación y después marcaste esa pieza como tuya, seguía apareciendo en "lo que más te suma" con un cartel sin sentido: "dijiste que tu Traje marino de lana no la cubre". La decisión vieja se quedaba pegada y cambiaba de significado. Ahora decir "ya la tengo" borra cualquier decisión previa sobre esa pieza, y lo mismo al recalcular el match. Se corrigieron también los perfiles que ya tenían el resto pegado.

## [0.2.36.0] - 2026-07-26

### Fixed

- **Un reloj ya no se compara contra unos lentes.** El motor tenía una red que impide cruzar categorías (un pantalón no lo cubre un zapato), pero reloj, lentes, cinturón y bolsa son todos "accesorio", así que los daba por intercambiables. Ahora distingue la clase fina dentro de accesorios, en código y no solo pidiéndoselo a la IA. Los emparejamientos ya calculados se recalculan solos en tu próxima visita.

### Changed

- **Al decidir una comparación, se abre sola la siguiente.** Antes volvías al estado neutro y tenías que tocar una por una; con cuatro pendientes eran cuatro toques de más.

## [0.2.35.1] - 2026-07-26

### Fixed

- **Armar la cápsula ya no se corta a la mitad.** Terminar el cuestionario devolvía un "esta página no se pudo cargar": armar la cápsula tarda ~40 segundos y el límite estaba en 60, así que un perfil rico se pasaba y el servidor cortaba la llamada. El techo sube a 300 segundos, que es el máximo de la plataforma.
- **Y si algo falla, ya no pierdes el cuestionario.** Tus respuestas ahora se guardan **antes** de armar la cápsula. Antes se guardaban solo si la generación fallaba "por las buenas" — un corte por tiempo mataba el proceso entero y las 10 respuestas se iban con él. Ahora un fallo cuesta la cápsula, no volver a contestar todo.
- **Quien no viaja podía quedarse atorado**: la pregunta nueva del clima de viaje se validaba aunque nunca se hubiera mostrado, así que el cuestionario se rechazaba con un "te faltó responder una" imposible de resolver. Ahora solo se exigen las preguntas que de verdad viste.

## [0.2.35.0] - 2026-07-26

### Added

- **La cápsula ya considera a qué clima viajas, no solo el de tu ciudad.** Si vives en un clima templado pero viajas al frío, tu clóset ideal salía correcto para tu ciudad y genérico para tu vida: nunca te iba a proponer un abrigo de verdad — y no puedes empacar lo que no tienes. Ahora, **solo si dijiste que viajas seguido**, aparece una pregunta más: "¿a qué clima viajas?", con casillas para marcar frío, playa o nada distinto. Quien no viaja no ve ese paso.
- El motor suma **1 o 2 piezas** para ese clima —un abrigo de lana de verdad, un traje de baño— no un guardarropa paralelo, y en tu paleta para que sirvan también en tu ciudad.

## [0.2.34.0] - 2026-07-26

### Changed

- **La cápsula deja de pedirte tres cosas a la vez.** La pantalla abría sus tres secciones con el mismo peso —comprar, decidir, revisar— y la más grande era la que menos importa. Ahora "lo que más te suma" manda y las otras dos arrancan cerradas, a un toque. Con cinco piezas, la pantalla que antes pedía scroll ahora cabe de un vistazo.
- **La comparación "decide si te sirve" empieza en una fila.** Las dos miniaturas, el nombre y en qué difieren; un toque la abre a la comparación grande de siempre, con sus fotos y sus acciones. Antes cada una era la card más alta de la pantalla.
- **Las prendas sin foto ya no son un bloque de color.** Un rectángulo saturado se leía como imagen rota y era lo más llamativo de una app en blanco y negro. Ahora es el papel de la app con una percha y el color en una banda delgada al pie — el dato de color sigue ahí, sin gritar.
- **Se fue el "no me late".** Sonaba a relleno, no a la voz de la app. Ahora es **"esta no me convence — cámbiala"**, y lo mismo en Viaje, que arrastraba la misma frase.

## [0.2.33.1] - 2026-07-26

### Fixed

- **Los enlaces de la cápsula ya se pueden tocar bien.** Nueve de quince controles estaban por debajo del mínimo táctil (el "no me late" medía 17 px de alto) y encima quedaba pegado al botón "ya la tengo": un dedo que fallaba por 4 px disparaba un cambio de pieza con IA en vez de marcarla como tuya. Ahora todos miden 44 px y esas dos acciones opuestas están separadas.
- **Un solo vocabulario para "no me gusta"**, que antes eran tres frases distintas para dos cosas distintas: **"esta no me late — cámbiala"** y **"ninguna me late — cámbiala"** cambian la pieza sugerida; **"esta no la cubre"** corrige el emparejamiento del match. Rechazar una prenda y corregir un error ya no se dicen igual.

## [0.2.33.0] - 2026-07-26

### Added

- **"Ya lo tienes" ahora se puede abrir y corregir.** Era la única sección sin acciones: miniaturas mudas que no decían de qué prenda tuya te estaba acreditando, y si el match se equivocaba dándote cobertura de más, no había forma de arreglarlo — el "N de M" solo se podía corregir hacia abajo. Ahora:
  - Un **"ver cuáles"** despliega la lista: cada pieza ideal con **"la cubre tu «X»"**. Va **cerrada por defecto** — si no la abres, la pantalla se ve igual que siempre; no es una tarea que la app te pida.
  - **"no la cubre"** desmiente el emparejamiento: la pieza pasa a "lo que más te suma" con todas sus opciones y el conteo baja. Se puede deshacer con "cambiar".

## [0.2.32.0] - 2026-07-26

### Added

- **La comparación te dice EN QUÉ difiere tu prenda de la sugerida** ("cambia: manga corta vs larga"). Antes tenías que adivinarlo de las fotos — con dos camisas azul rey casi idénticas era imposible. Los matches viejos se recalculan solos en la siguiente visita.

### Fixed

- **Si rechazas la comparación, esa pieza pasa a "lo que más te suma" con todas sus opciones.** Antes se quedaba en "decide si te sirve" (aunque ya habías decidido) y perdía el "no me late", el "quitar" y el conteo de looks que desbloquea. Sigue teniendo "cambiar" por si te arrepientes.
- **El aviso de la cápsula ya no promete algo que no hace**: decía que te cambiaba la pieza "por otra opción tuya" cuando en realidad sugiere otra prenda ideal.

## [0.2.31.0] - 2026-07-26

### Added

- **La comparación de la cápsula tiene tercer camino: "¿ninguna te late? te sugiero otra".** Antes solo podías elegir entre la sugerida y la tuya — si no te gustaba ninguna, no había salida (pregunta de Roberto). El enlace pide otra alternativa a la IA para el mismo hueco (el swap que ya existía en "lo que te falta", ahora conectado aquí): hasta 2 intentos, y al segundo rechazo el hueco se retira solo de la cápsula.

## [0.2.30.0] - 2026-07-26

### Fixed

- **La cápsula ya no empareja prendas que no son comparables.** El match sugería un henley gris y decía que "ya lo tenías" con una camiseta térmica negra (feedback de Roberto). Dos arreglos:
  - **El juez del match aprieta el "tipo fino"**: si el rasgo que define a la prenda ideal (la botonadura de un henley/polo, el cuello alto, los botones de una camisa) no existe en la tuya, es hueco — una camiseta lisa no cubre un henley. Las capas térmicas/base tampoco cubren camisetas de diario (uso distinto), y la manga corta vs larga ya cuenta.
  - **El rótulo de la comparación dice la verdad**: "lo más parecido" en vez de "ya la tienes" — esa card solo aparece cuando el match fue apenas parecido, no un match exacto.
  - Los matches ya calculados se recalculan solos en la siguiente visita a la cápsula (la versión del juez ahora es parte del caché; los looks de la cápsula NO se regeneran).

## [0.2.29.3] - 2026-07-26

### Fixed

- **La biblioteca (y cualquier página) ya no puede quedarse sin scroll.** Había 8 hojas/overlays que bloqueaban el scroll del fondo cada uno por su cuenta ("guardo el estado anterior y lo restauro al cerrar"); si dos se traslapaban en el tiempo — p. ej. la hoja "más" → "añadir prendas" → navegar a la biblioteca — la segunda guardaba "bloqueado" como estado anterior y al cerrarse dejaba la página trabada hasta recargar. Ahora todos comparten un solo candado con conteo: el scroll vuelve exactamente cuando la última hoja se cierra. Verificado reproduciendo la secuencia exacta del bug.

## [0.2.29.2] - 2026-07-26

### Fixed

- **Los looks de 5+ prendas recuperan su acomodo: 2 protagonistas arriba + fila de apoyo abajo.** La regla existía desde el primer detalle del look, pero el refactor de "cabe sin scroll" la tiró sin querer y la 5ª prenda quedaba sola con un hueco muerto al lado. De paso, la retícula se extrajo a un componente compartido (`PrendasGrid`) — Hoy e Historial usaban copias duplicadas y por eso divergieron.

## [0.2.29.1] - 2026-07-26

### Changed

- **El botón de compartir de la pantalla completa se movió arriba a la derecha** (espejo de la X de cerrar, sobre la foto), en vez de al final de la tira de prendas. Pedido de Roberto.

## [0.2.29.0] - 2026-07-26

### Added

- **Compartir el look desde la pantalla completa del try-on.** Botón al final de la tira de prendas (como en el diseño): comparte la foto del render con la hoja nativa del teléfono; en desktop la descarga. Decisión de Roberto — "compartir" sale formalmente de la lista fuera-del-MVP.

## [0.2.28.2] - 2026-07-26

### Fixed

- **La pantalla completa del try-on (lupa) ya no tiene la mancha gris arriba.** Era un velo de contraste que el diseño pedía para cuando la foto sangra hasta la barra de estado — en el teléfono real la foto no llega ahí, así que el velo solo ensuciaba. Fuera.
- **Los thumbnails de la tira de la pantalla completa crecieron (38→56px)**: abajo sobraba aire muerto y ahora lo ocupa la prenda. Además, el botón de la lupa se oculta mientras la pantalla completa está abierta.

## [0.2.28.1] - 2026-07-26

### Fixed

- **Las miniaturas junto al render ya no se ven recortadas.** Se estiraban para igualar el alto del render (como pedía el mock) y el recorte se comía la prenda. Ahora van en proporción fija 4/5 — la misma de todos los tiles de la app — un poco más pequeñas pero con la prenda completa. Con muchas prendas la columna se desliza.

## [0.2.28.0] - 2026-07-26

### Changed

- **Detalle del look v2** (handoff `design_handoff_look_detalle_v2`), en Hoy, el onboarding y el Historial:
  - **El "por qué / cómo llevarlo" es ahora la voz del coach al pie**, montada en el filete que separa el cuerpo de la botonera, con crossfade entre los dos textos. Ya no compite con las pestañas: las pestañas son vistas del look, el porqué es el coach.
  - **El corazón (y el ⋯ en Historial) viven en la fila de pestañas**, a la derecha — el nombre del look recupera el ancho completo.
  - **Las miniaturas del try-on van en columna al lado del render**, no en tira debajo: el render gana ~80px de alto.
  - **Historial:** la tab bar queda visible en el detalle (antes el overlay la tapaba) y "borrar este look" se movió al menú ⋯. El detalle ahora también muestra el "cómo llevarlo" del look (antes solo el porqué).
  - Se conserva la decisión de ayer: las fotos se ajustan para que todo quepa sin scroll en cualquier pantalla (decisión de Roberto sobre el mock, que fijaba el tamaño). "Compartir" del handoff se omite: fuera del MVP.

## [0.2.27.0] - 2026-07-26

### Fixed

- **La ropa de baño ya no puede aparecer en un look de calle** (prompt del motor v27). Nada lo impedía: el catálogo no marca contexto en ninguna prenda y todas son "casual", así que un traje de baño podía salir en un look de oficina. Peor: bikini y traje de baño están guardados como categoría "vestido", o sea que el motor los podía servir como **look completo**, y el short de baño como pantalón. Ahora es regla dura en el generador y el juez lo caza y lo repara si se resbala.
- **El top deportivo (tipo bra) ya no sale como único top de un look.** No se prohíbe —sería desperdiciar el athleisure en color— sino que pide una capa encima (sudadera, camisa o chamarra abierta) que lo convierta en look de calle.
- Los looks de **viaje no se tocan**: tienen su propio motor, donde la playa sí es una ocasión legítima y el traje de baño debe salir.

## [0.2.26.0] - 2026-07-26

### Added

- **Athleisure de mujer en color: leggings y tops deportivos en olivo, lavanda y crema.** El set athleisure de la biblioteca existía sólo en negro y gris. Ahora las dos piezas héroe (legging de cintura alta + top deportivo) están en tres colores, así que se pueden armar conjuntos del mismo tono. Los tres colores ya existían en el vocabulario del catálogo, y el color del swatch se muestreó de la foto real para que coincida.

### Changed

- **"Leggings negros" ya no está duplicado** en la biblioteca de mujer (había dos arquetipos de la misma prenda). Se conservó el de mejor foto, con los atributos de corte y largo del otro. Ninguna usuaria tenía la prenda duplicada en su clóset, así que nadie perdió nada.
- **El generador de imágenes del catálogo admite el prompt afinado con "sombra de contacto"** (tipo `flat-sombra`), que evita que las prendas claras se vean lavadas contra el fondo papel. Es opt-in por prenda: las 265 imágenes ya curadas NO se regeneran.

## [0.2.25.2] - 2026-07-26

### Changed

- **Se ocultó el "Pasaporte de estilo" de Perfil.** El banner negro que abría el pasaporte (en Perfil → Estilo) ya no se muestra: mucho de su contenido ya vive en las otras secciones de Estilo. Es un ocultamiento reversible (bandera `MOSTRAR_PASAPORTE`), no un borrado; la pantalla `/perfil/pasaporte` sigue existiendo pero ya no es alcanzable desde la app.

## [0.2.25.1] - 2026-07-26

### Changed

- **El checklist "qué sigue" ya no aparece encima del look del día.** Se sentía fuera de lugar apilado sobre el outfit ya generado (y rompía el que el look llenara la pantalla). Ahora vive sólo en la home de "antes del look" — cuando entras y todavía no hay outfit del día. En la vista con el look, la pantalla es sólo el look.

## [0.2.25.0] - 2026-07-26

### Changed

- **La colorimetría se presenta con "familias de color", no con una sola paleta.** La intro del test mostraba una única paleta que se podía leer como "estos son TUS colores" (falso, antes de hacer el test). Ahora muestra varios ejemplos de familias (las estaciones, sin etiquetarlas) para enseñar el concepto — el color viene en familias y el test encuentra la tuya — y se quitó la placa dorada.
- **El botón "más" del nav es una paleta de atajos (mosaicos), con un segundo nivel para "añadir prendas".** En vez de una lista, "más" abre una cuadrícula de atajos (armar maleta, modo tienda, tus colores, viajes, favoritos, wishlist) con "añadir prendas" arriba; al tocarlo, morfa a un segundo nivel con las tres formas de añadir (una prenda · varias de golpe · la biblioteca), cada una con una frase corta que explica qué es.

## [0.2.23.1] - 2026-07-26

### Fixed

- **El detalle del look ahora CABE en la pantalla sin scroll — la fila de acciones ya no queda escondida detrás de la barra de abajo.** Antes el detalle crecía con el contenido (4 fotos verticales grandes + texto + botones) y, con la tab bar fija encima, el "otro look / ¿te gusta? / votos" caía debajo del borde en teléfonos menos altos. Ahora el detalle se acota al alto visible (entre el header y la barra), la fila de acciones queda fija abajo (siempre visible) y la retícula de prendas / el render se ajustan a lo que quede: más chicos en pantallas cortas, grandes en las altas. Aplica a Hoy, al primer look del onboarding y al detalle de Historial.

## [0.2.23.0] - 2026-07-25

### Changed

- **El detalle de un look en Historial adopta el mismo "así te queda".** Completa `design_handoff_try_on` en su tercera superficie: al abrir un look pasado ya no salta el modal oscuro; usa las mismas dos vistas (`las prendas` | `así te queda`) con el render dentro del marco 3:4, la animación de generación en papel y la lupa a pantalla completa. Se conserva lo propio del Historial: el back "‹ historial", "me lo vuelvo a poner" (re-usar un look pasado) y borrar. Si el look ya trae render, abre directo en "así te queda".
- **El render del try-on vive ahora en un solo componente compartido (`TryonView`).** El marco 3:4 + la animación de generación + la lupa dejaron de estar duplicados: Hoy, el onboarding y el Historial usan exactamente la misma pieza.

## [0.2.22.0] - 2026-07-25

### Changed

- **El try-on ("verte con el look") ahora vive DENTRO del detalle del look, ya no en un modal negro aparte.** Implementa el handoff `design_handoff_try_on`. Deja de anunciarse como otra app y pasa a ser una segunda vista del mismo look, en papel:
  - **Dos pestañas** — `las prendas` (el collage de siempre) y `así te queda` (tu avatar vestido) — que morfan según exista el render: sin render solo se ve "las prendas" + el botón "verme con este look"; con render "así te queda" queda por defecto y ya no se vuelve a ofrecer generar.
  - **La animación de generación ocurre dentro del marco 3:4** (silueta + tus prendas pasando una a una + barrido de luz), en papel y sin overlay oscuro, con una voz de estilista que cambia mientras te viste.
  - **Lupa a pantalla completa** con la foto a sangre + la paleta de colores del look + la tira de prendas.
  - **Se entierra el "me lo pongo" del mismo día** (generaba "me lo puse" falsos porque se tocaba solo para avanzar): con el render a la vista, la acción del día es el voto 👍/👎; el "¿te lo pusiste?" se sigue preguntando al día siguiente.
  - Aplica al primer look del onboarding y al look de Hoy. El detalle del Historial se migra al mismo lenguaje en un paso aparte.

## [0.2.21.2] - 2026-07-25

### Fixed

- **"¿Quedó?" del avatar: se acabó la caja blanca vacía bajo tu avatar.** La imagen vivía en un recuadro blanco fijo (`flex-1` + `bg-surface`) y, como el avatar no llenaba todo el alto, quedaba un bloque blanco enorme debajo que se veía roto. Ahora la imagen se centra en el aire libre, acotada al espacio, con el borde pegado a ella — el aire alrededor es papel, no una caja blanca.

## [0.2.21.1] - 2026-07-25

### Changed

- **Limpieza interna (sin cambio visible):** se borró el código muerto de los nudges de uno-en-uno, que el checklist de activación de Home reemplazó. Fuera: `nextBestAction`/`isOpen` de `lib/journey.ts` y los componentes `tryon-nudge`, `link-nudge`, `nudge-shell`. Se conservan los tipos de `journey_state` y `markNudge` (`lib/journey-actions.ts`) porque el avatar-wizard todavía marca "tryon" como done.

## [0.2.21.0] - 2026-07-24

### Changed

- **Flujo del avatar rediseñado: de 5 pantallas a 4, sin hueco muerto.** Implementa el handoff `design_handoff_avatar`.
  - **Header único** en las cuatro (back de 36px + barra de 3 segmentos + "paso N de 3"), CTA siempre visible, y el deshabilitado ahora se ve inactivo de verdad (`accent-soft`/`faint`, ya no el gris que parecía "activo apagado").
  - **Pantalla 1 "Una foto tuya":** se pide UNA sola foto (un hueco, no varios espacios vacíos que se leen como tarea pendiente); el segundo ángulo aparece después y como link. Foto grupal → retículo de encuadre + "ajustar" (recorte in-app, nunca sales de la app).
  - **Pantalla del cuerpo, fusionada con la silueta:** muere la pantalla de bifurcación "Ahora, tu cuerpo" (~700px de vacío). La retícula de siluetas es el default; subir foto de cuerpo pasa a ser un link, no un paso. Estatura en una fila.
  - **Labels de complexión neutros** (hombre): Musculoso→**Fuerte**, Robusto→**Amplio**, Corpulento→**Grande** — dejan de juzgar. Los `id` en DB no cambian (el `body_build` guardado sigue válido) ni las imágenes.
  - **"¿Quedó?" muestra una sola vista** (el cuerpo completo de frente, con el que se prueba cada look). Se fue la tira de 3 miniaturas que nadie auditaba; el sheet multi-ángulo se sigue generando en silencio para el try-on.
  - **Correcciones de la cara colapsadas** tras "algo no cuadra ›" — el camino feliz ("sí, soy yo") manda. (El juez de parecido se mantiene visible: genera valor.)
- **Fix (retorno del avatar):** crear el avatar desde el onboarding ya no te deja en Perfil. El allowlist de retorno de `/perfil/avatar` comparaba el string completo contra `/onboarding/wow`, pero el wow manda `?look=<id>` (con query) → nunca hacía match y caía a `/perfil`. Ahora valida el pathname y conserva la query, con guard anti open-redirect.

## [0.2.20.0] - 2026-07-24

### Changed

- **Intro de colorimetría rediseñada ("Hablemos de tus colores").** La pantalla que invita al test ahora ENSEÑA qué es la colorimetría en vez de explicarla: un par de campos (un tono que te ilumina la cara vs. uno que te apaga, tocables para invertir cuál favorece) + la paleta que el test produce + la placa metálica. Costo declarado ("cinco preguntas · cuarenta segundos · sin foto"), lead en primera persona del coach, y se fue el hueco muerto de ~380px que la hacía leer como aviso legal. Los tonos y la paleta son contenido (muestras de ropa), no tokens de marca. Se eliminó el párrafo de "es opcional" (el "ahora no" ya lo comunica).

## [0.2.19.0] - 2026-07-24

### Added

- **Checklist de activación en Home ("qué sigue").** La superficie única que te dice qué hacer para sacarle más a la app: créate tu avatar → añade tus prendas → afina tu estilo → (cuéntame de tu cuerpo, solo hombre/mujer) → arma tu cápsula. Con estado visible (paso hecho = palomeado), se autodestruye cuando completas todo. Reemplazó los nudges de uno-en-uno: aparece como card única tanto en el home vacío como acompañando tu look del día.
- **"Afina tu estilo" tiene ruta propia** (`/perfil/referencia`). Subir 1-3 fotos de un estilo que te encanta es ahora un destino de primera clase (linkeado desde el checklist), no una card enterrada en un tab de Perfil.

### Changed

- **Fin del onboarding, sin sorpresas.** El 👍/👎 del primer look ya no te saca de la pantalla — registra en el lugar y tú decides cuándo entrar, con un botón explícito "entrar a la app". Se eliminó el paso "afina tu estilo aún más" (con las stylists Carla/María) que interrumpía justo después del primer look; ese contenido vive ahora en el checklist y en `/perfil/referencia`.

## [0.2.18.1] - 2026-07-24

### Fixed

- **Clóset ("¿qué ya tienes?"): al pasar de una categoría a la siguiente, la página se quedaba scrolleada abajo** en vez de arrancar desde arriba — tenías que subir a mano para ver las prendas de la nueva sección. El scroll al inicio ahora corre en el momento correcto (tras renderizar la categoría nueva) y es instantáneo, así no se queda a medias cuando la sección nueva es más corta.

## [0.2.18.0] - 2026-07-24

### Added

- **La pantalla del look, rediseñada (wow y Hoy, unificadas).** Un solo botón negro (el CTA de "verme"), los votos en círculos discretos, "otro look" como enlace — se acabó el tablero de acciones que competían. Las prendas en un grid que se adapta al número (con 5+ resaltas las 2 protagonistas), el nombre sobre cada foto, y un solo texto que intercambia el "por qué" con el "cómo llevarlo". Componente compartido `LookDetail`, así el primer look y el diario se ven idénticos.
- **La colorimetría ahora es opcional, con una pantalla que explica su valor.** Antes te tiraba directo a las preguntas de color sin contexto. Ahora un intro te dice por qué importan tus colores ("elijo los que te iluminan la cara") y te deja saltarla ("ahora no, lo hago después") — se llena luego desde Perfil. No es un peaje.
- **Cámara-primero en la foto de cara del avatar** + recorte para aislarte si sales con alguien más (reusa el recortador del carrete de prendas) + aviso de "que salgas solo tú".

### Changed

- **El metal de colorimetría, resuelto para las fronteras.** Si tu estación cruza cálido/frío (p. ej. invierno con guiños de otoño), ahora se marca que **los dos metales te van** en vez de imponerte uno. La pregunta del metal volvió con opción "no sé", y ya no te contradice.
- **Preguntas de estilo más people-friendly.** Las que genera la IA para afinar tu estilo (y la de fit de la cápsula) dejaron la jerga de moda: nada de "textura satinada", "cortes", "silueta" — ahora se dicen en palabras de todos los días, con prendas concretas.
- **El primer look: decisión simple.** En el onboarding, 👍/👎 registra y avanza; las acciones pesadas viven en Hoy.
- **Clóset**: el flujo guiado ya no salta sacos ni abrigos (pregunta por ellos, con opción de saltar), y hay más sacos de hombre entre los básicos.
- **Objetivo del onboarding**: "día a día" preseleccionado, las demás ocasiones visibles pero "después".
- **Preguntas de calibración post-swipe**: opcionales, con un intro que pregunta si quieres afinar o seguir.

### Fixed

- **Imágenes del swipe (hombre)**: regeneradas romántico (sin la prenda alucinada), glam de noche (con brillo y botines, ahora sí lee "de noche") y tonos tierra (sin la bolsa cruzada). Origen: una pose que pedía ajustar una chamarra inexistente — arreglado en el generador con override de pose.

## [0.2.17.0] - 2026-07-24

### Fixed

- **Construir tu avatar ya no te regresa a re-elegir el look.** En el primer uso, si elegías un outfit y luego "verme con este look" para armar tu avatar, al volver la pantalla se reiniciaba y te mandaba otra vez al selector de los 3 — perdías tu elección y el flujo se sentía en círculos. Ahora el look que elegiste viaja contigo: al volver del avatar caes directo en ESE look, y si acabas de crear tu avatar, el try-on se abre solo ("ya te lo ve puesto") sin pedirte otro toque.

### Changed

- **El primer look ahora es una decisión simple, no un tablero de opciones.** Antes la pantalla del primer look tenía demasiadas acciones peleando ("verme", "otro look", "seguir", "me lo pongo"). En el primer uso ahora es directo: ves el look, opcionalmente te ves con él puesto, y decides **me gusta / no me gusta** — cualquiera de los dos te avanza. "Otro look" queda chico y discreto. Las acciones pesadas ("me lo pongo", cambiar avatar en el modal) se difieren a Hoy, donde ya entendiste el producto y quieres más control.

## [0.2.16.0] - 2026-07-24

### Fixed

- **Tu primer look ya no te obliga a decir "me lo pongo" para entrar.** En el primer uso, después de elegir uno de los tres looks, la única puerta para seguir era el botón "me lo pongo" — un compromiso fuerte (implica que de verdad te vas a poner esa ropa hoy) que no es intuitivo y que, encima, ensuciaba la métrica más valiosa: cada persona que lo tocaba solo para avanzar generaba un "me lo puse" falso. Ahora hay una fila **"¿te late?" 👍/👎** de un toque para decir qué te pareció (sin sacarte de la pantalla), un **"seguir →"** claro que te mete a la app sin fingir nada, y "ya me lo puse hoy" queda como señal honesta y opcional, no como peaje. El 👍 también dispara el aviso de instalar la app, como debía.

### Changed

- **El motor de outfits, recalibrado con la investigación de prior art (v26).** Dos ajustes de criterio: (1) los colores que tu colorimetría marca como "evita" cerca de la cara pasan de veto absoluto a preferencia fuerte — el principio cálido/frío tiene base real, pero la etiqueta de "estación" es folclore, así que si tu clóset no da una mejor opción, el look no se rompe por eso (tus vetos personales siguen siendo absolutos); (2) se acotó la regla de capas: una sobrecamisa gruesa abierta sobre un suéter ligero sí es una capa válida y ya no se marca como error — solo la camisa de vestir fina va debajo del punto.

## [0.2.15.2] - 2026-07-23

### Fixed

- **Dos flechas "atrás" apiladas en el wizard de avatar.** En los pasos de retrato, cuerpo y resultado convivían "← Volver" (salir a Perfil) y el "atrás" del paso, idénticas y una encima de otra, pero yendo a lugares distintos. Ahora solo aparece una: la del paso cuando existe, y la de salida solo donde es la única.

## [0.2.15.1] - 2026-07-23

### Fixed

- **Las fotos opcionales del avatar ya no se sienten obligatorias.** La segunda foto de cara (y las dos extra de cuerpo) se veían como tarjetas idénticas a la principal: parecían pasos obligatorios por más que dijeran "Opcional". Ahora la principal es la única tarjeta y los extras son filas discretas tipo "sumar otro ángulo" — la jerarquía visual dice lo que el texto quería decir, y ya ni hace falta la palabra "Opcional".

## [0.2.15.0] - 2026-07-23

### Added

- **Si te representas con tu foto, ya deduzco tu complexión de ahí.** Al subir tu foto de cuerpo, la leo en segundo plano y te lo digo en una línea: *"por tu foto diría que tu complexión es Atlética. Así afino los consejos de estilo — cambiar"*. Antes, elegir el camino de la foto te dejaba sin esa señal y el motor perdía una pista para el styling; ahora la recupera sin pedirte un paso extra. Nunca se guarda a ciegas: siempre puedes corregirla de un toque, y si la foto no se ve bien lo dice en vez de inventar. Si ya elegiste tu silueta a mano, tu elección manda — no la pisa.

## [0.2.14.0] - 2026-07-23

### Changed

- **El paso del cuerpo ahora te pregunta CÓMO, en vez de darte todo junto.** Antes veías la galería de siluetas y los espacios para subir fotos en la misma pantalla, sin saber qué se esperaba de ti. Ahora eliges primero: *"elegir un cuerpo parecido"* (rápido, sin fotos) **o** *"usar una foto mía"* (más fiel a tus proporciones) — y solo ves lo de esa opción, con un "cambiar forma" para volver.
- Si eliges la foto, tus fotos **son** la referencia: ya no hace falta encasillarte en una complexión, y tu avatar se genera directo de ellas (antes era obligatorio elegir categoría aunque subieras fotos, y podía contradecir lo que se veía).

### Added

- **+2 complexiones por género** para cubrir más cuerpos reales. Mujer pasa de 3 a 5 (suma **Atlética** y **Talla grande**); hombre de 4 a 6 (suma **Musculoso** y **Corpulento**). Las siluetas nuevas se generaron con el mismo estilo de las existentes.

### Fixed

- El tipo de `body_build` en el código solo listaba las complexiones de mujer, aunque las de hombre ya se guardaban — quedó atado a la fuente real para que no se vuelva a desfasar.

## [0.2.13.0] - 2026-07-23

### Added

- **"Sube varias de golpe" ahora también lee tu ropa extendida — sin ponértela.** Vacía el clóset sobre la cama, tómale unas fotos, y la IA saca cada prenda (hasta 8 por foto, antes 6): igual funciona con ropa colgada o apilada, y sigue funcionando con fotos de outfits puestos. Antes el import solo entendía fotos de una persona vestida — aunque la app ya prometía "fotos de tu ropa". Es el matador de fricción de setup que validó el análisis competitivo (aesty, wardrobe).

## [0.2.12.1] - 2026-07-23

### Fixed

- **La serif del v2 (look Bodoni) reapareciendo en redonda.** La utility `font-display` de Tailwind solo aplica la familia, no la itálica; 12 subtítulos/labels con `font-display` sin `italic` salían en serif recta (el resultado del swipe "te va limpio y elegante…", el picker de clima, y varias pantallas de onboarding). Ahora heredan la sans (Arimo). La serif se queda solo como acento itálico, como manda el design system.
- **El correo de código (OTP) traía branding viejo.** Usaba Bodoni Moda + Hanken Grotesk con el "ai" en burdeos (v2). Reescrito al v3: wordmark negro con "ai" en serif itálica, papel hueso, caja negra con el código — igual que los correos de invitación y semanal. (Aplica a los dos templates de auth; se activan al pegarlos en Supabase.)

## [0.2.12.0] - 2026-07-22

### Changed

- **El clóset precargado de mujer dejó de ser señorial.** El checklist de arranque estaba curado hacia lo clásico-oficina (falda midi, blusa de lino, cuello alto, tacón nude, mocasines, gabardina) — se sentía "monja siglo 19", sobre todo para usuarias adolescentes. Ahora es una mezcla juvenil + clásica de 33 prendas: tenis (blancos y retro), hoodie oversize, sudadera, jeans mom/wide/baggy, falda mini, cargo, shorts, crop top, top corset, mary janes, botas militares, vestido babydoll y t-shirt dress — junto a las versátiles de siempre (blusa blanca, blazer, jeans, botines, vestido negro). Las juveniles ya existían en la biblioteca pero estaban fuera del clóset de arranque; ahora cada usuaria ve variedad y marca lo suyo.

### Added

- **5 prendas juveniles de mujer** que no existían ni en la biblioteca (huecos del look Gen-Z): crop top / baby tee, jeans baggy, mary janes, botas militares y vestido babydoll.

### Fixed

- Generación de calzado: el prompt nombraba marcas ("COS/Arket") y el modelo las estampaba en la plantilla del zapato. Ahora la plantilla se pide explícitamente en blanco, sin marca ni texto.

## [0.2.11.1] - 2026-07-22

### Changed

- **Admin allowlist distingue "Ya activo".** Cada correo se cruza con los perfiles reales: quien ya entró a la app se marca "Ya activo" (verde) y pierde el botón de invitar/reenviar — así no se le manda por error un "¡Estás dentro!" a alguien que lleva semanas dentro. El encabezado suma el conteo ("29 correos invitados · 21 ya activos").

## [0.2.11.0] - 2026-07-22

### Added

- **Invitación por correo automática.** Al agregar a alguien a la allowlist desde admin, ahora le llega solo un correo con la voz de la marca y un botón que lo deja en el login con su correo **ya puesto** — un clic, pide su código de 6 dígitos y entra al onboarding. Antes agregar era mudo: nadie recibía nada y había que explicarle por WhatsApp "entra a stailist.co y haz X". El link solo pre-llena el correo (no autentica ni caduca); el código se genera fresco cuando la persona lo pide, así nada se vence antes de usarse. Cada correo en admin muestra si ya fue invitado ("Invitado el …") y trae botón para **reenviar** si se perdió o cayó en spam.

## [0.2.10.0] - 2026-07-22

### Changed

- **El motor de outfits aprendió lo que nos enseñó el deck** (motor v25, aplica a Hoy, look del día, viaje y looks de cápsula): ahora arma capas con lógica de vida real — camisa debajo, suéter encima, saco al final, y jamás combos que nadie usa (chaleco sobre suéter, saco bajo sudadera). Y cada look busca una decisión de estilista visible (una capa con intención, un contraste de texturas, un color que remata) en lugar de "top + pantalón + zapato" en automático — sin forzar piezas: lo simple bien hecho también cuenta. El juez ahora caza y repara estos combos antes de que llegues a verlos.

## [0.2.9.3] - 2026-07-22

### Changed

- **Monocromático** (hombre y mujer) pasa de gris a **negro total**. El gris-sobre-gris se veía apagado y el chaleco de lana sobre el suéter era un combo forzado; el negro tono-sobre-tono (cuello alto + pantalón + botín de piel, jugando texturas) sí entrega el "un solo tono, todo el impacto" que la carta promete.

## [0.2.9.2] - 2026-07-22

### Fixed

- Los tenis grises con suela gris de **Monocromático** (hombre y mujer) se veían irreales (nadie tiene un tenis gris hasta la suela). Ahora llevan tenis blancos limpios, y los grises del look varían de tono (carbón, gris medio, gris claro) para que se lea como estilismo tonal intencional, no un uniforme de un solo gris plano.

## [0.2.9.1] - 2026-07-22

### Fixed

- **Monocromático, Color protagonista y Tonos tierra** (hombre; + Monocromático mujer) del swipe eran el mismo molde recoloreado — crew neck + pantalón recto, cero styling. Ahora cada uno tiene decisiones reales de estilista: Monocromático juega textura con un chaleco de lana sobre knit acanalado (columna de un tono, no plano), Color protagonista pone el color como bomber statement en capa, y Tonos tierra suma un overshirt de pana con mezcla de texturas y capas.

## [0.2.9.0] - 2026-07-22

### Added

- **Nueva carta en el swipe: Coreano (K-fashion).** El fit oversized y fluido de los K-dramas — abrigo o blazer largo sobre knit, pantalón wide-leg muy holgado con caída, monocromo y tenis limpios. Está muy de moda y le faltaba al deck; entra para mujer y hombre (26 y 25 cartas). Se distingue de Monocromático por la silueta drapeada, no el tono.

## [0.2.8.2] - 2026-07-22

### Fixed

- En el deck de hombre, **Romántico, Boho y Coastal se veían casi iguales** (los tres eran camisa clara abierta + pantalón de lino). Ahora cada uno cuenta lo suyo: Romántico es knit rosa suave y pulcro, Boho es camisa estampada con collares y sandalias, y Coastal conserva su lino crudo total.

## [0.2.8.1] - 2026-07-22

### Fixed

- La carta **Color protagonista** (mujer) del swipe ya muestra lo que promete: UNA pieza de color vivo brillando sobre base neutra — antes era un conjunto azul completo que se confundía con Monocromático, y posaba de perfil escondiendo el outfit.

## [0.2.8.0] - 2026-07-22

### Added

- **Estilos de stylists con un tap:** en tu estilo de referencia ahora puedes elegir el estilo de una de nuestras stylists en lugar de subir fotos — **Carla** (statement y color: base limpia que remata con una pieza que habla) o **María** (effortless y neutros: relajado, básicos bien puestos). Un tap y tus outfits empiezan a jalar hacia ese aire; tus colores no cambian.

## [0.2.7.0] - 2026-07-22

### Changed

- **Refresh de stylist del deck de hombre (11 de 24 cartas):** los estilos clásicos se veían "de catálogo 2015" — todo slim, chinos entallados y poses de vendedor. Se re-ejecutaron con cortes actuales (relaxed, straight, wide) y calzado de hoy: académica ya no parece profesor de LinkedIn, el náutico dejó los top-siders, el romántico ya no va vestido de boda en la playa, y utility/gorpcore tienen proporciones de moda, no de expedición.

## [0.2.6.0] - 2026-07-22

### Changed

- **Refresh completo del deck de mujer (25 cartas):** pasada de stylist experto sobre cada look. Los estilos que se veían "de señora" (romántico, academia, tonos tierra, gorpcore, utility, náutico, boho, clásico elegante) se re-ejecutaron en su versión actual — mismas estéticas, otra década. Y ahora **cada carta tiene su propio peinado** pensado para el estilo: chongo pulido para minimalista, coleta slicked para utility, claw clip para coastal, trenzas finas para boho… porque el peinado también es styling.

## [0.2.5.0] - 2026-07-22

### Added

- **Tu edad, un tap:** después de elegir tu clóset (mujer/hombre) te preguntamos tu rango de edad. Con eso los looks, tu cápsula y hasta el nombre de tu estilo hablan tu momento de vida — a una adolescente no le sugerimos looks "de oficina", y a los 55+ priorizamos elegancia cómoda. Si ya usabas la app, la verás una sola vez al volver.
- **Permiso de papás para menores:** si tienes 13-17, pedimos el correo de tu papá, mamá o tutor y le mandamos un link donde ve exactamente qué guarda la app y da su permiso en un clic. Mientras confirma puedes explorar todo; subir fotos (tuyas o de tu ropa) se desbloquea con su OK. Desde tu Perfil puedes reenviarle el correo o mandarle el link por WhatsApp.

### Changed

- **La espera del look ahora te cuenta qué está pasando:** en lugar de una frase repetida, verás pasos reales — "revisando tus 18 prendas…", "checando el clima de hoy: 24°…", "descartando lo que no combina contigo…". La misma espera, mucho menos eterna.

### Security

- El permiso parental quedó blindado de verdad: las columnas del consentimiento solo se escriben desde el servidor, un menor sin permiso no puede subir fotos ni por la puerta trasera, el link del tutor tiene validación estricta y límite de intentos, y los reenvíos de correo tienen cooldown de 10 minutos.

## [0.2.4.0] - 2026-07-22

### Changed

- El swipe de estilos ahora cubre mejor la variedad: entran **Academia** (tweed, aire intelectual) y **Coastal** (lino, clean-girl) en lugar de "Startup" y "Finance bro", que eran muy parecidos a otros y muy masculinos. Sigues viendo el mismo número de cartas, pero con más balance para todos los estilos.

## [0.2.3.0] - 2026-07-22

### Added

- Justo después de ponerte tu primer look, te ofrezco (opcional) **afinar aún más tu estilo con una foto**: ¿te encanta cómo se viste alguien? Súbela y jalo tus outfits hacia ese estilo, con un veredicto honesto de si te va (tus colores no cambian). Antes esto vivía escondido en Perfil y casi nadie lo encontraba; ahora aparece en el momento justo. Puedes saltarlo con «entrar a la app».

## [0.2.2.0] - 2026-07-22

### Added

- Ahora puedes decirle a cada look **si te late o no** con un 👍 / 👎 de un tap, en el momento en que lo ves. Un tap, sin bloquear nada. Si le das 👎, te pregunto rápido qué no te lató (opcional) para afinar tu estilo de verdad — sin obligarte a generar otro.
- Al día siguiente, tu pantalla de inicio te pregunta por el look de ayer: **«¿te lo pusiste?»** con un sí / no. El «sí» es la señal más valiosa que me puedes dar (que algo salió a la calle de verdad), y el «no» simplemente cierra la pregunta, sin dramas.
- Justo después de descubrir tu estilo en el swipe, te hago **2-3 preguntas cortas hechas a tu medida** para afinarlo (ej. si eres minimalista, hacia qué cortes o tejidos te jala). Se preparan solas mientras ves tu resultado, así que casi nunca esperas; si no están listas, sigues directo a tus colores. Puedes saltarlas con «luego».

### Changed

- El 👍 a un look vuelve a ofrecerte instalar la app (estaba pensado para ese momento y se había quedado sin disparador).

### Changed

- El "qué ya tienes" de tu cápsula ahora **distingue prendas que antes veía iguales**: al cruzar tu clóset con la cápsula ideal, mira el material, el estampado, el corte y la temporada de cada prenda, no solo su nombre y color. Un suéter fino de verano ya no cuenta como "ya lo tienes" cuando tu ideal pedía uno de lana para el frío (o al revés): sale como "parecido", que es lo honesto. Los básicos que sí calzan siguen contando como tuyos.

### Fixed

- Si corriges el color (o el material, el estampado…) de una prenda, tu cápsula **vuelve a calcular qué tienes**. Antes ese cálculo se quedaba con el dato viejo en silencio, justo el que decide si una prenda cuenta como tuya o solo parecida. La primera vez que abras tu cápsula tras esta actualización, te va a ofrecer recalcular una vez para tomar la señal nueva.

## [0.2.0.0] - 2026-07-21

### Added

- **"Tu estilo en tus palabras"** (Perfil → estilo): un espacio para contarme cómo te gusta vestir, con tus palabras. Es la señal más directa que me puedes dar — la uso en cada look, en tu cápsula y al armar tu maleta. Si la editas, la app te ofrece regenerar tu cápsula para que la tome en cuenta.
- La maleta de un viaje ahora **empaca lo que tus días piden, no el mínimo**: un piso de suficiencia calculado por días y planes (más tops si hay noches, mínimo de bottoms y calzado) que el motor debe cumplir. Con maleta documentada ya no recorta "por espacio". Antes: 4 tops para 5 días con salidas de noche; ahora sale completo.
- Cada ocasión de tu viaje (día, noche, traslado…) recibe **al menos un look** — ya no puede quedarse un día del viaje sin propuesta. Excepción respetada: un look con algo que vetaste jamás se muestra, ni para llenar el hueco.
- Ya puedes **borrar looks** (desde el detalle de un look, en Historial) y **borrar viajes** (desde el detalle del viaje). Los looks que hayas guardado de un viaje se quedan en tu historial aunque borres el viaje.
- Borrar una prenda ahora **te pregunta antes**. Ya se podía quitar prendas, pero lo hacía al instante: un toque de más y desaparecía sin avisar.

### Changed

- El motor de looks ahora **sabe si eres mujer u hombre desde la primera pasada**: escribe en tu género y juzga con criterio de moda del guardarropa correcto (antes solo el juez lo sabía). Se sumaron reglas de estilismo para vestido y falda (largo contra calzado, cintura) que no existían.
- El quiz de la cápsula habla tu género: "No estoy segura" y ejemplos con blusa/blazer para mujer (antes decía "No estoy seguro" y "una camisa o un saco" para todas).
- Tus **vetos, tu estilo de referencia, tus palabras y tu feedback real** (👍/👎, "me lo puse") ahora llegan a TODOS los motores — viaje incluido, que antes generaba sin saber ni tus vetos.
- Los gustos del swipe se calibraron: un ❤️ suelto a un estilo raro ya no le gana a una preferencia consistente, y los motores reciben tus tags en orden de fuerza. Las claves de estilo de tus fotos de referencia también entran al motor (se guardaban y no se usaban).
- Al leer una foto de prenda, la IA ahora **conoce ropa de mujer** (blusa, falda, vestido, tacones, bolsa) y calibra mejor la formalidad: una camisa o blusa del diario ya no sale marcada "formal" por default.
- Nada de lo que borras se borra de verdad: lo que quitas se oculta de la app pero se conserva por dentro, así que es recuperable y no se pierde para medir el experimento.

### Fixed

- Las camisas y blusas detectadas como "formal" sin serlo: la formalidad ahora se reserva para sastrería y prendas de evento; ante la duda queda "formal-casual".
- El juez de looks sin género definido caía a la rúbrica masculina; ahora usa una neutra.

## [0.1.4.1] - 2026-07-21

### Fixed

- La hoja de "Más" (y la de agregar al clóset) no se podía cerrar tocando fuera: había que elegir una opción sí o sí. El fondo tampoco se oscurecía. Ahora se cierran tocando fuera, con la tecla Escape o con el asa de arriba, y el fondo se atenúa como debe.

## [0.1.4.0] - 2026-07-21

### Added

- El home de "Hoy" ya no se siente vacío antes de armar tu look: te recibe con **una** nota de contexto, la que aplique. Si andas de viaje (o sales en menos de una semana) te apunta a tu maleta; si subiste ropa que no te has puesto, te propone estrenarla — y al tocarla abre el armado del look con esa prenda ya elegida; si no, te recuerda qué armaste ayer. Si no hay nada que contar, la pantalla se queda como estaba.
- **"Añadir prendas"** aparece como acción secundaria bajo el botón de armar tu look: era la segunda cosa que más se hace y vivía a dos o tres taps dentro del Clóset.
- Nueva pestaña **"Más"** en la barra de abajo: reúne añadir prendas, armar maleta y **modo tienda** (chequear si un color te va, que estaba a cuatro taps escondido dentro de Perfil), más tus viajes y tu cartera de colores. Cuando tienes un viaje cerca, la maleta encabeza la lista y el botón se marca con un punto.

### Changed

- La barra de abajo pasó a ser Hoy · Clóset · ✦ · Historial · Más. Viaje soltó su pestaña y se mudó adentro de "Más", donde muestra a dónde vas y cuánto falta.

## [0.1.3.2] - 2026-07-02

### Changed

- El botón para generar la imagen de una prenda sugerida ahora dice "ver la prenda" en todas partes (antes era "ver cómo queda" en unos lados y "ver" en otros): consistente, y describe lo que hace de verdad — generar la imagen del producto, no un try-on.

## [0.1.3.1] - 2026-07-02

### Fixed

- En el Clóset Cápsula, si generabas la imagen de una prenda sugerida y luego elegías "la sugerida" (o marcabas "ya la tengo"), el recuadro volvía a salir vacío con "ver cómo queda" en vez de mostrar la imagen que acababas de generar. Ahora la imagen se conserva mientras estés en la pantalla.

## [0.1.3.0] - 2026-07-02

### Added

- Nueva pantalla de admin **Waitlist**: quién pidió entrar a la beta desde la landing, de dónde llegó y cuándo, con un botón para invitarlo (agregarlo a la allowlist) con un clic. Marca "ya invitado" a quienes ya tienen acceso.

## [0.1.2.1] - 2026-07-01

### Fixed

- En el Clóset Cápsula, al elegir "la sugerida" sobre la que ya tienes, la tarjeta mostraba la imagen de tu prenda en vez de la sugerida.
- La tarjeta de una prenda que decidiste cubrir con algo tuyo ahora lidera con TU prenda ("Tu Blazer marino · cubre el hueco de…"), no con el nombre de la ideal — antes la palomita se leía como si hubieras elegido la ideal.

## [0.1.2.0] - 2026-07-01

### Added

- Las prendas que ya estaban en los clósets ahora también tienen material y patrón (re-análisis en lote de las 415 prendas existentes) — el motor v21 juzga todos los clósets con señal completa, no solo las prendas nuevas.
- El material, el patrón y el segundo color de una prenda fotografiada se pueden corregir desde su hoja de detalle — una mala lectura de la IA ya no es permanente.
- La evaluación honesta de tu estilo de referencia ("es muy cálido para ti — llévalo a tus tonos") ahora sí guía al motor al generar looks y cápsulas; antes solo se mostraba una vez y se perdía (motor v22).
- Tu complexión se define UNA sola vez: si ya elegiste tu silueta, el avatar la usa sin volver a preguntarte; y si creas el avatar primero, tu respuesta llena la silueta.
- Avatares más fieles: el wizard acepta hasta 5 fotos (2 de cara + 3 de cuerpo, con guía de qué foto ayuda), y un juez automático compara el avatar con tu selfie — si no se parece, se regenera solo antes de mostrártelo.

## [0.1.1.0] - 2026-07-01

### Added

- El análisis de foto ahora detecta el material de la tela, el estampado y el segundo color de las prendas bicolor — el motor los usa para no combinar dos estampados que pelean ni sugerir lana en calor (motor v21).
- El motor de outfits, la cápsula ideal y la cápsula de viaje "piensan antes de responder": planean neutros, acentos y descartes en un borrador interno antes de comprometer las prendas — mejores combinaciones sin cambio visible en la app.
- Los looks de viaje ahora respetan tu colorimetría (nada de tus colores EVITA cerca de la cara), igual que los de Hoy.

### Changed

- Los jueces de styling (Hoy y Viaje) corren en Claude Sonnet 5, con presupuestos de salida re-calibrados para su tokenizer.
- Los looks de viaje se arman con los datos de TU prenda real (color, hex, material, temporada), no con los de la prenda ideal de la cápsula.

### Fixed

- En maletas grandes, ya ninguna prenda empacada se queda sin aparecer en al menos una combinación sugerida ("la app ignoró mi vestido").
- Si dos prendas del clóset comparten nombre, el motor de viaje ya no toma los datos de la equivocada — prefiere no adivinar.
- Perfiles con colorimetría legacy (estación con mayúscula) ya no rompen la generación de looks de viaje.
- El análisis de varias prendas en una foto ya no arriesga cortarse a la mitad (presupuesto de salida ampliado), y todas las generaciones distinguen un corte por límite de tokens de un error real.
- Los atributos que llegan del análisis de visión se validan y acotan antes de guardarse y antes de entrar a los prompts del motor.
