# El improvement loop del motor

> **Qué evaluamos, con qué lo medimos, y qué tiene que pasar para que un cambio
> del motor salga a producción.**
>
> Documento canónico. Si algo de aquí y el código no coinciden, gana el código
> y este archivo está mal — arréglalo en el mismo commit.
> Escrito el 2026-08-19; la metodología pareada viene de
> `docs/como-decidir-un-cambio-del-motor.md` (2026-08-07), que sigue vigente y
> es la lectura técnica complementaria.

---

## 1. Por qué existe este documento

El 19 de agosto de 2026 salieron **nueve versiones del motor en 48 horas**.
Todas se midieron. Ninguna se midió contra la anterior.

Cada cambio se validó con su propio termómetro — "¿ya entrega 3 looks?", "¿la
regla dispara?", "¿desaparecieron los trajes en la cita?" — y todos dijeron que
sí. Mientras tanto la aprobación de Roberto sobre los mismos 6 briefs y el
mismo clóset se caía:

| ronda | prompt | 👍 | 👎 | aprobación |
|---|---|---|---|---|
| 2026-08-18 · 283d8d44 | v53 | 29 | 3 | **91%** |
| 2026-08-19 · 8f3647f3 | v55 | 23 | 9 | 72% |
| 2026-08-19 · 8559ec99 | v56 | 16 | 15 | **52%** |

Nadie lo vio hasta que Roberto votó la tercera ronda y dijo "es la peor que ha
salido, una basura". Se revirtió el texto del generador a v53 (prompt v57,
v0.2.266.0).

**La lección no es "medir más". Es medir LO CORRECTO:** el termómetro de un
arreglo dice si el arreglo funcionó, no si el motor mejoró. Sólo una cosa dice
eso, y es la sección 3.

---

## 2. Qué estamos evaluando exactamente (el universo)

Todo lo que sabemos de la calidad del motor sale de **rondas del comparador
votadas por Roberto**. Números reales al 2026-08-19:

| ronda | fecha | tipo | prompt | 👍 | 👎 | aprob. | comentarios | calif. al juez |
|---|---|---|---|---|---|---|---|---|
| 5d69fad7 | 08-06 | vistazo | v38 | 34 | 1 | 97% | 0 | — |
| ebaa9c40 | 08-06 | vistazo | v38 | 24 | 1 | 96% | 1 | — |
| 1a54eb73 | 08-06 | veredicto | v38 | 78 | 10 | 89% | 21 | — |
| 866ca13b | 08-07 | vistazo | v39 | 23 | 12 | 66% | 8 | — |
| 7d6bcd0d | 08-07 | veredicto | v43 | 102 | 24 | 81% | 36 | — |
| 1567b039 | 08-14 | veredicto | v52 | 101 | 15 | 87% | 34 | — |
| 283d8d44 | 08-18 | vistazo | v53 | 29 | 3 | 91% | 7 | 24 |
| 8f3647f3 | 08-19 | vistazo | v55 | 23 | 9 | 72% | 15 | 19 |
| 8559ec99 | 08-19 | vistazo | v56 | 16 | 15 | 52% | 16 | — |
| **total** | | | | **430** | **90** | **83%** | **138** | **43** |

Más: **105 pares votados** (qué lado ganó), **849 looks** guardados con sus
**252 críticas del juez**.

### El clóset de referencia (v1, 2026-08-22)

**Todas las corridas se generan sobre el clóset vivo de `roberto@kublau.com`.**
Roberto lo curó el 22 de agosto y decidió que ese sea la base de las pruebas:

| categoría | prendas | con foto suya |
|---|---|---|
| top | 48 | 12 |
| bottom | 27 | 1 |
| accesorio | 18 | 4 |
| calzado | 17 | 0 |
| abrigo | 12 | 3 |
| saco | 7 | 1 |
| **total** | **129** | **21** |

Perfil que lee el motor: hombre, 35-44, 183 cm, complexión promedio, corte
recto, **Invierno profundo** (base invierno con inclinación a otoño; prestados
vino y chocolate; evita camel, mostaza, beige amarillento), arquetipo "Pulido
con filo", dress code de trabajo *variable*, sin vetos declarados.

**LA REGLA QUE SALE DE AQUÍ: cambiar el clóset es abrir línea base nueva.** Ya
pasó dos veces — el reseteo del 18 de agosto dejó 393 votos huérfanos, y el
curado del 22 dejó al congelado de v57 sin 5 de sus prendas, o sea el retador
`prompt-anterior` rehusándose a correr. Cada vez que el clóset cambie hay que
**re-congelar** (`scripts/prompt-congelar.ts`) y anotar el corte en la bitácora;
las aprobaciones de antes y después no se comparan. Mientras se mida, conviene
dejarlo quieto.

### ⚠️ De esos 520 votos, sólo 95 son utilizables

**El clóset de Roberto se recreó el 2026-08-18** (sus 65 prendas tienen esa
fecha de alta; ver `corpus-de-prendas-y-cuentas`). Los looks del comparador
guardan **sólo `item_ids`**, no los nombres de las prendas — así que los 393
votos de las rondas del 6 al 14 de agosto apuntan a prendas que ya no existen:
**0 de sus ids resuelven**. El voto sobrevivió; el look que lo motivó, no.

| | votos | ¿se puede reconstruir el look? |
|---|---|---|
| rondas 08-06 a 08-14 (v38–v52) | 393 | ❌ ninguna prenda viva |
| rondas 08-18 y 08-19 (v53, v55, v56) | **95** | ✅ todas |

Consecuencias, y las tres importan:

1. **La base real para calibrar al juez son 95 looks (27 👎), no 520.** Cualquier
   porcentaje sobre esa base se mueve varios puntos con un solo caso.
2. **Deuda a pagar antes de la próxima ronda:** que `comparador_motor_lados.looks`
   guarde el **nombre** de cada prenda junto al id. Es aditivo y barato, y hace
   que el histórico sobreviva al siguiente reseteo de clóset. Sin eso, cada
   limpieza de cuentas borra la base de evaluación en silencio.
3. **Los 138 comentarios de Roberto NO se perdieron** — son texto, no ids. Siguen
   sirviendo como corpus de sus criterios ("no van los mocasines negros con
   chinos beige"), que es de donde salen las reglas. Lo que se perdió es la
   capacidad de reproducir el look.

### Cómo leer esa tabla sin engañarse

- **Los vistazos son comparables entre sí**: siempre los mismos 6 briefs (cita,
  oficina templado, boda, diario frío 8°, oficina calor, diario lluvia) sobre el
  mismo clóset. 91% → 52% es una caída real, no ruido de escenario.
- **Los veredictos ciclan el pool completo** (22 pares). Su aprobación NO es
  comparable con la de un vistazo.
- **El universo está desbalanceado: 83% son 👍.** Un juez que dijera "todo bien,
  siempre" acertaría 83% y sería inútil. **La cifra que importa son los 90 👎:
  ¿los caza?** Nunca reportar "acierto global" sin el recall de los 👎.
- **Los 138 comentarios valen más que los 520 pulgares.** El pulgar dice *qué*;
  el comentario dice *por qué* ("habíamos quedado que lino no para el trabajo").
  Son los que se convierten en reglas.

### Lo que NO tenemos, y hay que decirlo en voz alta

- **Roberto tiene 0 votos en producción.** Toda su señal es del comparador:
  looks generados para compararse entre sí, no looks que usó un martes.
- **Entre TODAS las usuarias hay 22 votos** en la app real (16 👍 / 6 👎) y
  11 "me lo puse". La señal de producto es casi inexistente — ver
  `experimento-quien-usa-de-verdad`.
- **De los 520 votos, 393 quedaron huérfanos** al recrearse el clóset (ver el
  recuadro arriba). Utilizables: 95.
- **Es un solo clóset y una sola persona.** Un juez calibrado aquí replica a
  Roberto (hombre, su colorimetría, sus 65 prendas). Para Tatiana o Andy no
  está probado, y hoy no hay con qué probarlo (3 y 4 votos).

---

## 3. Las cuatro varas, y quién sostiene cada una

| vara | qué contesta | quién | costo | ¿decide? |
|---|---|---|---|---|
| **Reglas de código** (`reglas-ejecucion.ts`) | ¿rompe algo comprobable? | nadie, corre solo | gratis | no, pero **repara** |
| **Eval** (`/admin/evales`) | ¿en qué nivel absoluto está? | automático | ~$ | no |
| **Juez** (`critic.ts`, `juez-stylist.ts`) | ¿qué falla y cómo se arregla? | modelo | ~$0.5/ronda | **hoy no** (ver abajo) |
| **Voto de Roberto** (pareado) | **¿este cambio mejora?** | Roberto, 10 min | ~$2/ronda | **SÍ** |

**Hoy el juez NO decide, y hay que saber por qué:**

- El juez de producción lleva **0 rechazos en 64 looks** — prefiere entregar
  roto antes que rechazar (por eso el punto 4b sigue gateado a una señal que
  nunca llega; ver `motor-4-reject-regen-gating`).
- En la ronda que Roberto calificó de basura, las rúbricas dieron "producción
  5-1" mientras su aprobación caía a 52%. **El juez no vio la regresión.**
- Su problema no es equivocarse al señalar: de sus 43 calificaciones, 30 fueron
  "acuerdo" y 13 "exageró". Nótese que **"exageró" ≠ "erróneo"** — es "eso está
  ahí, pero no me importa tanto". Contarlos como fallos fue un error de lectura
  (de ahí salió el "47% de acierto", que subestima al juez).
- **Su problema es lo que NO ve**: chaqueta ligera a 8° teniendo abrigo, lino en
  oficina, tenis rojos con traje. Ve bien y castiga poco.

**A dónde va esto:** que el juez pueda votar en lugar de Roberto — el loop
automático A vs B. La condición es calibrarlo primero contra los 520 votos y
que pase una vara (sección 6). Optimizar contra un juez no validado es
optimizar contra una moneda al aire.

---

## 4. El proceso, paso a paso

**Una cosa por vuelta.** Nueve cambios en 48h fue el error; el ritmo sano es
uno o dos por día. *Matiz (2026-08-22): un cambio de PROMPT por vuelta, sin
excepción. Varias reglas de CÓDIGO pueden ir juntas en una versión si cada una
ya pasó sola su ablación (dispara en 👎, cero en 👍) — la ablación es la medición
individual; la ronda mide que el conjunto no empeore.*

**Cómo leer la ablación, aprendido a golpes:** que una regla dispare en looks
👍 sólo es ruido si la regla es de nivel "rompe". `cueros-que-no-se-hablan`
dispara en 7 👍 y 0 👎 — y aun así es correcta: Roberto confirmó cinco veces
"no va" para cinturón negro con mocasín burdeos, y aprueba el look igual. Un
👍 es "sale a la calle", no "no tiene detalles". Lo que NO puede pasar es que
una regla que tira looks dispare en 👍.

1. **Elegir UN cambio.** Si toca dos cosas, el resultado no dice cuál causó qué.
2. **Clasificarlo** — y esto decide el resto del camino:
   - **Regla de código** (verificable: materiales, temperatura, colores, capas)
     → riesgo bajo. Se prueba contra los looks ya votados (ablación, gratis) y
     sólo pasa si dispara en los 👎 correctos y en **cero** de los 👍.
   - **Cambio de prompt** (gusto, criterio, tono) → riesgo alto. **Cambia todos
     los looks, incluidos los que iban bien.** Es lo que rompió v54 y v56.
3. **Un flag que lo apague**, en `OpcionesGeneracion`, y su variante en
   `VARIANTES_MOTOR` (`lib/comparador/motor.ts`) con su `ayuda`.
4. **La regla pre-registrada, ANTES de generar.** Qué cuenta como ganar y qué se
   hace si pierde. Explicar la derrota después de verla es lo que el
   pre-registro mata.

   **UN UMBRAL SIN NÚMERO NO ES UN UMBRAL** (lección de 65ded440 y repetida en
   870c625d, así que va aquí en letra grande): "que suba", "más que el
   control", "≥" a secas — todas se cumplen con un delta de 1 sobre 47, que es
   ruido de barajeo. Escribe el número o la proporción que hace falta para
   creerlo, y escríbelo antes de ver el resultado.

   **Y CUANDO EL CAMBIO TIENE UN MECANISMO CONTABLE, PONLE SU GATE ANTES DEL
   VOTO.** Si se puede contar sin juez y sin Roberto —cuántos looks traen la
   prenda, dónde cae el acento (`scripts/cruce-acentos.ts`), cuántas veces
   dispara la regla— ese conteo va PRIMERO: si el mecanismo no se movió, la
   ronda se cierra ahí. En 870c625d eso ahorró los jueces y, sobre todo, sus
   10 minutos de votar algo que no podía decidir nada.
5. **Congelar el prompt vigente ANTES de subir de versión — obligatorio:**
   `npx tsx scripts/prompt-congelar.ts roberto@kublau.com --nota "qué cambió"`.
   Es lo que alimenta al retador `prompt-anterior` (paso 6): sin congelado de la
   versión de ayer, ese lado falla claro y la ronda no se puede correr.
   Hacerlo el día que la versión está viva es trivial; reconstruirla después es
   arqueología.
6. **Generar y juzgar — CON EL RETADOR QUE MIDE ESE CAMBIO.** La lección de
   la ronda 6868a52b (cerrada sin votar): `prompt-anterior` congela sólo el
   TEXTO del generador, así que mide cambios de prompt; un cambio de REGLAS o
   REPARADOR corre en el pipeline de hoy para los dos lados y esa ronda sale
   idéntica-contra-idéntica (puro ruido). **Cambio de prompt → `prompt-
   anterior`. Cambio de reglas/reparador → variante de ablación que las
   apague** (como `sin-reglas-v61`):
   ```
   npx tsx scripts/correr-vistazo.ts prompt-anterior roberto@kublau.com
   npx tsx scripts/comparador-juzgar.ts <corridaId>
   ```
   Ojo al leer: en este retador **"Producción" es lo nuevo** y "Prompt
   anterior" es el control. Si el control gana, lo nuevo no sale.

   **Y ANTES DE GASTAR LOS $2, LA PREGUNTA QUE FALTABA** (lección de bc989511,
   2026-08-24): *¿alguno de los 6 briefs del vistazo puede PRODUCIR el caso que
   esta regla vigila?* La variante puede aislar perfectamente y la ronda salir
   igual de inútil, porque si el caso no aparece la regla está inactiva en los
   dos lados y lo que se vota es ruido del modelo. Pasó con `polo-con-traje-
   completo` (el motor lo saca ~1 de cada 6 citas, y el vistazo trae una) y con
   `funeral-camisa-blanca` (el funeral ni siquiera está en el vistazo).
   **Reglas de evento raro o de armado infrecuente se vigilan en el EVAL**
   (21 briefs, con funeral y tres citas), no en un vistazo de 6.
7. **Roberto vota** en `/admin/comparador/motor/<id>` (10 min). Sólo 👍/👎 por
   look. Calificar al juez es opcional y sólo cuando se esté calibrando al juez.
8. **Decidir contra la regla pre-registrada.** Cruce en `/<id>/cruce`.
9. **Si sale, se documenta**: CHANGELOG + fila en la bitácora (sección 7).

---

## 5. Las reglas duras

1. **Ningún cambio del motor sale sin una ronda "nuevo vs anterior" con
   aprobación de Roberto igual o mayor.** La que faltó esta semana.
   El retador `prompt-anterior` existe desde v0.2.268.0; exige congelar antes
   de subir de versión (paso 5 del proceso).
2. **El termómetro de un arreglo no es el termómetro del motor.** "La regla
   dispara" no es "el motor mejoró".
3. **Un vistazo de 6 pares tiene ±12 puntos de ruido** (medido: 76% y 88% con el
   mismo código). Sirve como **guardia contra regresiones** (91→52 se ve
   clarísimo), no para detectar mejoras chicas. Una ventaja de ~5 puntos no es
   una ventaja: confírmala con un veredicto de 20 pares antes de creerla.
4. **Lo comprobable va en código, no en el prompt.** De los 15 👎 del 19 de
   agosto, 13 eran comprobables. El reparador de cueros bajó los looks rotos de
   3 a 0 sin tocar el prompt; v54 y v56 tocaron el prompt y costaron 39 puntos.
5. **Decirle al motor qué NO hacer sin decirle qué SÍ, lo obliga a improvisar.**
   v56 quitó los trajes en la cita y trajo mezclilla + blazer. Toda prohibición
   nueva lleva su alternativa.
6. **Una regla de gusto necesita ≥2 confirmaciones de Roberto** en rondas
   distintas antes de entrar al prompt. Es su guardrail contra el whack-a-mole.
7. **Nunca optimizar contra el juez sin re-medir su acuerdo con Roberto.** Un
   juez contra el que se optimiza deja de medir.
8. **Los reportes de rondas viven en pantallas de la app, nunca en archivos
   HTML** — un archivo no captura su opinión (`rondas-en-la-app-no-html`).
9. **"Así votó él" se cita con ronda y par, o no se escribe.** La regla 25
   (v61, 24-08) exentó la camisa de mezclilla bajo overshirt "porque así votó
   él"; el único voto que existía (2bba08e0 par 6, 22-08, dos días ANTES) era
   un 👎 textual contra esa combinación exacta, y el 08-09 producción se la
   sirvió a Roberto en su primer wow. Y la razón de que nadie lo viera: **la
   ablación sólo cuenta MARCAS 👍/👎 por look** — un par votado con comentario
   pero sin marca, o un look con una prenda borrada después, no existen para
   ella. Antes de afirmar qué dicen sus votos sobre una combinación, consultar
   `comparador_motor_pares` directamente (marcas + `votos_look` +
   `comentarios_look`), no sólo la tabla de la ablación.

---

## 6. El plan del loop automático (a dónde va esto)

La meta de Roberto: A vs B corriendo solo, el juez decidiendo, retadores que se
suceden. Tres etapas, y la primera es la que habilita todo:

**Etapa 1 — calibrar el juez contra los votos utilizables (95, no 520).** El juez lee un look y
predice 👍/👎; se mide contra el voto real de Roberto en looks que no vio al
afinarlo. Vara para soltarlo: **≥85% de acuerdo, y recall alto sobre los 90 👎**
(la primera ronda calificada dio 88%, así que es alcanzable). Sin tocar el motor.

**Etapa 2 — loop con correa.** El juez decide A vs B, pero: las reglas de código
que proponga salen solas (con ablación); los cambios de prompt los **propone,
no los shippea**; y Roberto vota **1 de cada 3 rondas** como auditoría. Si su
voto y el del juez se separan, el loop se detiene.

**Etapa 3 — la escalera de retadores** tal cual la describió Roberto: el que
gana se vuelve el actual y aparece un retador nuevo. Sólo cuando la etapa 2
acumule varias vueltas sin que la auditoría la desmienta.

---

## 6-bis. El examen del juez (2026-08-22, sobre los 95 utilizables)

Para cada look se cruzó el voto de Roberto con la crítica que el juez stylist
ya tenía guardada. Base: 27 👎 y 68 👍. *(Un juez que dijera "todo bien" siempre
acertaría 72% — por eso la cifra que importa es la primera columna.)*

| umbral del juez | js3 (guardado) | **js5** (2026-08-22) |
|---|---|---|
| sólo "rompe" — caza 👎 / falsa alarma 👍 | 22% / 7% | **48% / 12%** |
| "rompe" o "resta" — caza 👎 / falsa alarma 👍 | 70% / 56% | **85% / 40%** |
| cualquier hallazgo — caza 👎 / falsa alarma 👍 | 85% / 69% | 89% / 66% |

Se mide con `npx tsx scripts/examen-juez.ts` (en seco, $0) o `--correr` (el
juez vigente sobre los mismos looks, ~$0.08). **js5 se afinó mirando estos 95
looks, así que su número es optimista: el que vale es el de la próxima ronda
votada.** Lo que cambió de js3 a js5: la vara de Roberto escrita con sus casos
(qué le hace decir "ni al caso" y qué aprueba sin comentario), "plano" fuera de
lo que pesa, y dos líneas de REGLAS_DE_LA_CASA que sus votos refutaron
(burdeos no es café; una pieza de lino en oficina ya resta).

**Diagnóstico: el juez ve, pero no pesa.** Ejemplos textuales: "camisa negra
para una boda es como de cholo… fatal, fatal, fatal" → el juez lo puso
`color/resta`. "Camisa de mezclilla con blazer, hazme el puto favor" →
`plano/resta`. Dos 👎 pasaron sin **ningún** hallazgo: el lino en la oficina y
la camisa de vestir bajo la overshirt.

Recalibrar un umbral es mucho más barato que enseñar a ver — pero la validación
tiene que ser sobre rondas NUEVAS, porque estos 95 looks son también los que se
usarían para afinar.

### El segundo examen (2026-09-16, js7, 460 looks) — y la cifra que faltaba medir

`npx tsx scripts/examen-juez.ts --correr --volcar=<ruta>` ($1.02 por corrida).
Dos corridas idénticas del mismo juez dieron "rompe" en 42% y 35% de los 👎:
**el juez tiene ±7 puntos de ruido entre corridas**, antes de cualquier cambio.

| | caza 👎 (rompe o resta) | falsa alarma 👍 |
|---|---|---|
| todo (88 👎 / 372 👍) | 79% | 32% |
| sólo rondas desde 08-25, que js7 no vio (24 👎 / 185 👍) | 75% | 27% |

**Lo que cambia el plan: el acuerdo POR PAR y POR RONDA.** La vara del 85%
de recall de la etapa 1 mide si el juez ve errores; la etapa 2 necesita otra
cosa — que prefiera el MISMO lado que Roberto. Y ahí:
- **Por par** (lado con menos rompe×2+resta vs. el voto del par): coincide en
  **24 de 50 (48%)**. Moneda al aire.
- **Por ronda** (aprobación del juez vs. la de Roberto por variante): en las 7
  rondas donde sus votos separan a los lados por >5 puntos, apunta al mismo
  lado en **4**. Y falla justo donde importa: la 8f3647f3 (Roberto 56% vs
  88%, la regresión grande) la leyó al revés.
- El juez aprueba 50-70% de lo que Roberto aprueba en 85-90%: es duro de
  fondo, y 12 de sus 19 "rompe" falsos del entreno son el mismo error —
  "insuficiente para 8°" con abrigo de lana o acolchado puesto, aunque su
  calibración dice lo contrario.

**Conclusión:** afinar el umbral de gravedad (js8) puede bajar falsas alarmas,
pero no hay con qué CERTIFICARLO para decidir A vs B: en las rondas que js7 no
vio sólo hay 1 con diferencia real entre lados. La etapa 2 no se puede encender
con los votos que existen; cada ronda nueva que Roberto vote es a la vez
decisión y calibración.

**Ablación del mismo día — `calzado-calido-en-look-negro`, NO entró.**
Candidata nacida de tres comentarios ("si ya es full black podría ser otro
color de mocasines", "no debería de ir con bota café", "ni al caso"): pierna
negra + otra pieza negra arriba + calzado café/burdeos, sin traje negro.
Disparó **5 👎 / 7 👍** sobre los 460. Los 👍 son casi todos gamuza café o
mocasín burdeos con negro — que Roberto aprueba. Estrecharla quitando gamuza y
burdeos deja 3 👎 / 2 👍: muestra chica y afinada sobre los mismos looks. No
se reintenta sin votos nuevos sobre calzado liso café con look negro.
### ¿La semana repite de más? (2026-09-16, `scripts/medir-semana.ts`)

Nació del blazer marino en 5 de 7 días de la semana de claude.dev, un clóset de
otoño con paleta de invierno y 5 planes arreglados: no era evidencia. Se armó
una semana realista (L-V trabajo o día a día, con cliente mar/jue si el código
es "depende del día", sáb cena con amigos, dom comida familiar, 20° fijos) en 6
clósets reales, sin escribir nada, por el mismo camino que producción.

**Regla escrita antes de correr:** capa o calzado en ≥4/7 días con ≥2
alternativas de su zona = repetición de más; problema del motor si ≥3 clósets.
**Resultado: 2 de 6 → no se toca el motor.**
- Roberto (149 prendas, 20 calzados): mocasines burdeos en 5/7.
- Ricardo (56, formal): mocasines negros en 4/7.
- Ninguna CAPA repitió de más: lo del blazer fue artefacto del clóset de prueba.

**Lo que la regla no miraba** (hipótesis para la próxima, NO veredicto): en
dos clósets de mujer la pieza que más se repite es la de arriba, la que más se
ve — "blusa manga larga negra" ×4 (Val) y "blusa de crepé esmeralda" ×4
(Andy). Si una usuaria real lo nota, se pre-registra con torso incluido.

### El tercer examen (2026-09-18/19, js7 → js9) y la AUDITORÍA DE OBEDIENCIA

**La lección que lo cambia todo: el juez puede pasar meses desobedeciendo una
instrucción que ya lleva escrita, y ningún número lo delata.** "plano" estaba
prohibido desde js5 y seguía siendo el 78% de sus hallazgos inútiles (3 en los
👎 de Roberto contra 36 en sus 👍). Nadie lo vio porque ningún instrumento leía
lo que el juez ESCRIBE contra lo que su prompt le PROHÍBE. Se encontró leyendo
los 536 hallazgos guardados con Jev (`lib/jev.ts`), un clasificador de texto
que cuesta centavos. De esa lectura salieron js8 ("plano" filtrado en código) y
js9 (el frío con abrigo puesto, y una contradicción del prompt con los tenis).

**Desde entonces, cuando se toca el juez —prompt, reglas o normalización— la
auditoría es un paso fijo, igual que el examen:**

```
npx tsx scripts/examen-juez.ts --correr --limite=150 --volcar=/tmp/jsN.json   # ~$0.33
npx tsx scripts/juez-desobediente.ts --volcado=/tmp/jsN.json                  # ~$0.01
```

1. **El examen** dice cuánto caza y cuánto ensucia. Con **±7 de ruido** entre
   corridas idénticas (medido de nuevo con js9: `capas` pasó de 6 a 13 en los
   👍 sin cambiar una línea), una sola corrida NO decide entre dos versiones:
   si hay que decidir, 3-5 corridas y promedio.
2. **La auditoría** dice si el juez nuevo obedece la lista "Y esto NO es
   hallazgo" de SU PROPIO prompt. La lista se lee del prompt vigente, no se
   copia. Sólo cuentan las marcas con confianza ≥ 0.70.
3. **Las marcas se leen a mano antes de creerlas.** Jev propone dónde mirar;
   no decide si hubo bug. En la primera corrida ~15 de 169 marcas eran del
   juez teniendo razón (botines cafés dentro de un look negro completo, que
   es justo la excepción de la regla).
4. **Si una prohibición se desobedece, NO se repite más fuerte en el prompt.**
   Lo que se puede ejecutar en código se ejecuta: filtro en
   `normalizarCritica`, o un hecho calculado por look que **sólo suprime,
   nunca invita** (el primer intento del frío invitaba a marcar [capas] en su
   lugar y las falsas alarmas subieron de 27% a 38%).

**Lo que la primera auditoría de js9 ya encontró (2026-09-19, sin actuar
todavía):** de 94 hallazgos, 9 contradicen la lista. Cinco son **"plano"
disfrazado con otra etiqueta** — "el conjunto pierde fuerza visual" como
`color/detalle`, "un monocromo muy plano" como `color/detalle`. El filtro de
js8 quita la ETIQUETA, no la IDEA: el juez la reubica. Dos son reloj de caucho
con mocasines de piel marcado como "resta" cuando la casa dice "detalle como
mucho". Candidatos para js10, con esta misma auditoría como medición.

Límite de la herramienta, dicho para que nadie lo estire: Jev sirve para LEER
Y CLASIFICAR TEXTO. Como juez de looks se midió en tres exámenes y perdió en
los tres (ver la cabecera de `lib/jev.ts`) — no tiene ojo.

## 7. Bitácora de rondas

Una fila por ronda. **Se llena el día que se corre**, no después.

| fecha | ronda | prompt | retador | aprob. | qué se decidió |
|---|---|---|---|---|---|
| 08-06 | 5d69fad7 | v38 | — | 97% | — |
| 08-06 | ebaa9c40 | v38 | — | 96% | — |
| 08-06 | 1a54eb73 | v38 | — | 89% | — |
| 08-07 | 866ca13b | v39 | — | 66% | — |
| 08-07 | 7d6bcd0d | v43 | — | 81% | — |
| 08-14 | 1567b039 | v52 | — | 87% | — |
| 08-18 | 283d8d44 | v53 | sin-coherencia-cromatica | **91%** | empate; la regla de color no se gana el lugar (1ª vez) |
| 08-19 | 8f3647f3 | v55 | sin-reparar-codigo | 72% | el reparador se queda (cueros rotos 3 → 0) |
| 08-19 | 8559ec99 | v56 | sin-coherencia-cromatica | **52%** | **regresión**: revertido a v53 (prompt v57). La regla de color pierde 3-1 (4ª ronda sin ganar) |
| 08-22 | 2bba08e0 | v58 | prompt-anterior (v57) | **100%** vs 82% | pre-registrado "≥": **v58 sale** (pares 3-1, 2 empates). Ruido ±12: dice "no empeoró". js6 fuera de muestra: sólo 2 👎 en la ronda, rompe 0/2, falsa alarma 1/17 — muestra chica, se sigue midiendo |
| — | — | — | — | — | **POOL v9 desde aquí: los planes dicen lo que diría una persona. Las aprobaciones de arriba (v8) y las de abajo (v9) NO se comparan.** |
| — | — | — | — | — | **CLÓSET DE REFERENCIA v1 desde aquí (129 prendas, 2026-08-22). v58 re-congelado sobre él. Corte de línea base otra vez.** |
| 08-22 | 075a3f12 | v58 | sin-coherencia-cromatica | 64% vs **79%** | **línea base con el clóset v1: 72%** (25 looks). La regla de color, 5ª ronda: 2-2, 2 empates, y el lado SIN ella aprobó más → **retirada en v59** (pre-registrado desde v53) |
| 08-24 | 6868a52b | v61 | prompt-anterior (v60) | — | **CERRADA SIN VOTAR: inválida.** v61 sólo cambió reglas; prompt-anterior no las aísla (corren en ambos lados). Nace la regla del paso 6 |
| 08-24 | 7abd9c9c | v61 | sin-reglas-v61 | **75%** vs 71% | pre-registrado "≥" cumplido: **v61 en main** (pares 2-2, 2 empates). js7 fuera de muestra: rompe 1/8, falsa alarma 2/22 — sigue viendo sin pesar. Los comentarios destaparon 2 reglas mudas, ARREGLADAS en v0.2.274.1 (lino por nombre; saco recupera su pantalón vía `conjunto`). Candidatas que quedan: chelsea en calor (1ª). lluvia-sin-impermeable ESTRECHADA en v64 (marcaba 5👎/6👍; ahora sólo capa que empapa). Boda sin corbata ENTRÓ por decreto (v63, v0.2.275.0): "no necesitas más cosas mías… eso debe de ser" — ablación 2/0, sin ronda propia por orden suya |
| 08-24 | eval 919c2f53 | v64 | — (absoluto) | **78%** | primera báscula con clóset v1: 35👍/10👎 de 45. Estilo/wow siguen bajos (3.13/2.84). Salieron: regla oxford (v65), diales cita/cena sembrados, y el clóset SIN corbata negra (el funeral la pide) |
| 08-24 | 8130c381 | v66 | prompt-anterior (v65) | **93%** vs 71% | pre-registrado "≥" cumplido con 22 pts (más que el ruido ±12): **v66 EN MAIN** (pares 2-1, 3 empates). v66 = "LA PIEZA primero" (el análisis elige la prenda con carácter ANTES que los neutros, exactamente una), del diagnóstico del eval 919c2f53 (14/45 looks sin prenda con carácter → estilo 3.29 vs 3.81 con una; calzado negro 62%; 59/130 prendas jamás usadas). **HONESTIDAD del cruce: el mecanismo NO quedó probado** — piezas con carácter casi iguales por lado (v66: 4 con cero / 8 con una, de 15; v65: 5 / 10, de 16) y los 👎 del control fueron clima/styling, no estilo. La báscula que decide si el estilo subió es el próximo eval absoluto. Candidatas de los comentarios: chelsea-en-calor (2ª mención), saco-cruzado-abierto (2ª — "lo que luce es que esté cruzado, no abierto"), crew-neck-bajo-blazer-abriga-de-más (se suma a "suéter+chaqueta a 17°"). v66 congelado |
| 08-24 | 2f307042 | v67 | sin-reglas-v67 | **92%** vs 92% | pre-registrado "≥" cumplido: **v67 EN MAIN** (looks empatados 12/13 por lado; pares 4-1, 1 empate — clara preferencia por el lado con reglas). Las reglas: chelsea-en-calor + tip del saco cruzado abotonado (2 menciones cada una; ablación: chelsea 1👎+1👍-confirmatorio, cruzado 2👎/0👍 validado contra los 4 tips reales). La ronda ejercitó chelsea (a 29° el lado sin reglas sacó Chelsea — su juez la metió reparando cueros — y Roberto la marcó OTRA vez: "error de las Chelsea para ese clima", 3ª confirmación); el tip del cruzado no se ejercitó (validación = ablación+tests, precedente reloj/corbata). Candidatas nuevas de sus comentarios: vino+verde ("revisa si se ve bien esa combinación", 1ª) y OTRA VEZ traje-en-cita ("un traje es too much para una date… es más pantalón/jeans/chinos con suéter, chamarra, blazer" — el dial cita=relajado no está bastando; revisar cómo lo lee el motor). v67 congelado |
| 08-24 | eval 84586364 | v67 | — (absoluto) | **90%** | báscula post-vuelta de estilo (40 looks, $3.09, 0 errores): **36👍/4👎 de Roberto = 90%, contra 78% de v64** — un solo eval, hay ruido, pero la dirección coincide con las 2 rondas pareadas ganadas. Sus 4 👎: capas/calor en cita, "tshirt negra no va" en aeropuerto, comida de trabajo sin comentario, y "mejor mocasines… ¡pero está bien logrado!" (nivel reparación, no estilo). Jueces casi planos vs v64 (estilo texto 3.13→3.25, wow 2.84→2.90); el MECANISMO de LA PIEZA sí se movió: exactamente-una 47%→58%, dos-o-más 22%→15%. Última corrida sobre pool v9; desde aquí POOL v10 (+4 briefs: boda día/playa, cita comida cool, cita drinks — observación de Roberto) + HILO DE HISTORIAL en el eval (el brief N ve los looks de 1..N-1 como combos recientes; la rotación por fin se ejercita). **Las básculas v9 y v10 no se comparan directo; el subconjunto de 17 briefs compartidos sí** |
| 08-24 | eval c0899d9d | v67 | — (absoluto, POOL v10, hilo DOSIS OK) | **82%** (42👍/9👎) · briefs nuevos 7/1 | la báscula que REEMPLAZA a ba8f4caa, con la dosis del hilo corregida (1 look/brief, tope 14 = la ventana de producción; v0.2.280.1). 51 looks, 0 errores, $3.94. Los síntomas de acorralamiento DESAPARECIERON: 0 looks sin calzado, 0 con dos camisas. Aprobación del juez de texto en los 17 compartidos: **93%** (40/43) — vs 87.5% sin hilo y 79.5% con sobredosis: la dosis correcta no solo no rompe, queda arriba. Y la ROTACIÓN mejoró más que con la sobredosis: **80/130 usadas (62%)** — la mejor de las 4 básculas (71→68→76→80) — con la más repetida bajando a 9× (Chelsea) en 51 looks; abrigos 7/12. Estilo 3.04 / wow 2.90 (planos). La alerta fue de Roberto ("forzando la rotación quitamos prendas que el look necesita"): el loop del instrumento también necesita su voto |
| 08-24 | eval ba8f4caa | v67 | — (absoluto, POOL v10 + hilo) | ❌ ANULADA (instrumento) | primera báscula del pool v10 (52 looks, 21 briefs, 0 errores). Los 4 briefs nuevos salieron BIEN según rúbricas: boda de día = traje con corbata (y camisa azul claro pasa de día — el comportamiento diurno por fin medido, correcto); boda playa = full lino + mocasín + lentes (y full-lino NO disparó: es de oficina, no de playa — correcto); citas nuevas = lino/polo relajado-cuidado. El 👎 de rúbrica: OTRA VEZ traje completo en cita relajada ("Vino con Filo", drinks) — 5ª señal de la candidata `traje-con-dial-relajado` (dial verificado LLEGANDO al mensaje; es el generador que lo ignora ~1/6) + explicación que menciona prendas que no están. ROTACIÓN con hilo: 76/130 usadas (58%, antes 52-55%), abrigos 8/12 (antes 6/12), calzado 13/17, prenda más repetida 10× en 52 looks (antes 12× en 45) — mejora modesta, no resuelto. Jueces: estilo 3.10 / wow 2.96 (subconjunto de 17: 3.14/3.00 ≈ plano vs v9). Hallazgo del juez de prod: razón "cambié el pantalón" con changed:false, y llamó "traje desarmado" a un conjunto real — no ve el lazo `conjunto` (investigar) |
| 08-24 | bc989511 | v68 | sin-reglas-v68 | ❌ CERRADA SIN VOTAR (inválida) | **la variante aislaba bien; el VISTAZO no dio el caso.** Ninguno de los 6 briefs produjo un look con polo+traje ni un funeral (que no está en el vistazo), así que las dos reglas de v68 estuvieron inactivas en LOS DOS lados y toda diferencia es ruido del modelo. Votarla habría metido un número sin significado a esta tabla. **LECCIÓN NUEVA, hermana de la de 6868a52b:** antes de correr una ronda para una regla hay que preguntarse *¿algún brief del vistazo puede PRODUCIR el caso que vigila?* — si la regla cubre un evento que el vistazo no tiene (funeral) o un armado que el motor saca ~1 de cada 6 veces (polo+traje en cita), la ronda no puede decidir y el dinero se tira. Para esas reglas la vigilancia correcta es el EVAL (21 briefs, con funeral y tres citas). $2 de generación gastados; el juez se detuvo antes de cobrar |
| 08-25 | eval 2ec16c63 | v68 | — (absoluto, verificación) | **verificada** (jueces 49/53 = 92%) | la báscula que la ronda no pudo ser. **Las dos reglas de v68 hicieron su trabajo, y se ve en los looks entregados:** polo+traje **0 casos** (en el histórico salía 6 veces) y el funeral entregó SUS DOS looks con el uniforme completo —traje negro + camisa blanca + corbata negra— variando sólo el calzado (zapato formal / mocasines), que es exactamente lo que Roberto pidió: "el núcleo se repite y lo que varía es el calzado". El texto del catálogo del luto funcionó a la primera. Estilo 3.15 / wow 2.85 (planos, consistente). 53 looks, 0 errores, $4.05. **NO se pidió el voto de Roberto: la verificación automática ya era concluyente y su tiempo estaba mejor puesto en las entrevistas** (ver abajo) |
| 08-25 | evales cead58b5 / 31ef11bb | v69 → v70 | — (cruce de acentos) | v69 SÍ, v70 plano | el experimento del apetito de acentos, pre-registrado y cruzado con `scripts/cruce-acentos.ts` (métrica SIN juez: dónde cae el color). **v69 funcionó**: acento en pieza grande 36%→16%, en chica 19%→25%. **v70 (afinar "discreto") salió PLANO**: 1-2 looks de movimiento, dentro del ruido — se queda porque no daña y aclara la intención, pero SIN efecto demostrado. Dos lecciones de instrumento: (1) mi primera explicación del tonal era falsa y comprobarla la tumbó (el motor SÍ tenía vehículos chicos y los usaba: mocasín 10×, corbata 3×, bufanda 2×) — una métrica que se mueve bien no valida la historia que uno se cuenta sobre ella; (2) el script imprimía un veredicto con la regla del PRIMER experimento fija y dio una lectura engañosa en el segundo: ahora entrega deltas y marca lo que cabe en el ruido, y el veredicto lo pone quien tiene el pre-registro |
| 08-25 | eval 7edc2588 | v70 | — (báscula FRÍA: 4 briefs a 8° × 3 vueltas, `--solo`) | **65%** (20👍/11👎 de 31) | **la báscula que MATÓ a la candidata 11-bis, y el motivo vale más que el número.** Se corrió porque la ablación decía que la forma (b) tenía 0👎/0👍 — el caso no existía en el corpus — y fabricarle 31 casos aislando los 4 briefs fríos costaba ~$2 contra $12 del pool completo tres veces. Resultado: (a) 3👎/1👍, (b) 4👎/3👍 — ninguna califica. **Y NINGUNO de sus 11 👎 habla de frío**: dress code de la fiesta 4, punto que SOBRA bajo el sastre 2, color 2, calzado 1, cuello alto + camisa 1, sin comentario 1. Los jueces reprobaron 7 looks fríos citando la capa que falta; él no la citó una vez. Los tres 👍 de (b) son traje + abrigo de lana + camisa, que es cómo se lleva un traje en invierno. **La regla habría sido DAÑINA, no inútil:** dos 👎 dicen que el punto bajo el sastre está de más, y el reparador habría metido justo eso. Corpus entero: punto bajo sastre aprueba 44% en frío (vs 84%) y 18% en templado (vs 81%). Candidata nueva y limpia: `cuello-alto-con-camisa` 2👎/0👍 en 862 looks (punto 11-ter). Hallazgo de instrumento: la pantalla dice "saco, sin corbata" y al motor se le dice "corbata opcional" — dos 👎 suyos citan esa contradicción, no el outfit |
| 08-25 | 259f284e | v71 | prompt-anterior (v70) | **93%** vs 75% | pre-registrado ≥ cumplido (pares 3-0-3; jueces 6-0 p=0.031): **v71 EN MAIN**. v71 = la formalidad deja de pelear con el dial (el empuje “sube medio nivel, NUNCA lo bajes” se invierte con dial relajado — la formalidad pasa de meta a TECHO) + semiformal alineado con su pantalla (corbata sólo si el plan la pide; traje completo = techo del código). Evidencia previa: 92 looks votados en cita/cena/fiesta — traje completo 46%, corbata 25%, sin sastre 85%, control boda/funeral 82%. El caso se ejercitó EN LOS ARMADOS: v70 sacó traje en cita y en diario·frío y corbata en diario·lluvia; v71 cero de esos; en boda los dos lados sacaron traje+corbata igual. Sus 👎 del control: “muy formal para la ocasión” en diario 2×, “yo no llevaría corbata en un día equis”, corbata negra de boda leída como etiqueta rigurosa. Nace de la investigación por ocasión (docs/registro-por-ocasion.md); las líneas v72 del catálogo quedan en borrador ahí — una cosa por vuelta |
| 08-25 | 65ded440 | v72 | prompt-anterior (v71, re-congelado con dial fiesta) | ❌ NO ENTRA (91% vs 87% global; **75% vs 87% en los briefs tocados**) | veredicto de 20 pares (+2 espejo, consistentes). La letra del pre-registro (≥ global) pasaba; el espíritu no: el pre-registro decía “la mirada va en los briefs tocados” y ahí v72 salió PEOR, con el único par decidido de un brief tocado ganado por v71. Los +4 globales vienen de briefs NO tocados, donde el texto es idéntico y toda diferencia es varianza (el congelado captura UN barajeo; el lado nuevo baraja distinto). **El modo de fallo es v56 en miniatura**: la carnita empujó a casual y el modelo sobre-rotó a claros de día en planes de NOCHE — sus 3 👎: “pantalones color claro para cena”, “gris demasiado claro para algo de noche”, “combinación de colores”. Rama motor-v72 viva sin mergear; v73 = mismas líneas + el eje día/noche (“un paso más casual NO significa más claro ni más de día”) apoyado en `momento`/`subeDeNoche` que el contexto YA trae. LECCIÓN DE INSTRUMENTO: pre-registrar la MÉTRICA PRIMARIA sin ambigüedad (aquí: aprobación en briefs tocados ≥, global como guardia) — la ambigüedad letra/espíritu de esta ronda no debe repetirse. Cosecha: corbata-negra-fuera-de-luto (“se siente look de funeral”, 1ª señal), claros-de-noche (2 señales, misma ronda), botas de senderismo en cena |
| 08-25 | 50794c69 | v73 | prompt-anterior (v71) | ❌ CERRADA SIN VOTAR (instrumento sobre mundo viejo) | generada y juzgada bajo pool v10, con la formalidad del catálogo ESTAMPADA en los briefs sociales — a mitad de votarla Roberto encontró la causa raíz del overdressing ("con esas reglas forzamos a que todas las cenas sean de saco"): `weather-picker.tsx` estampaba el default como código declarado. El diseño que lo arregla (docs/designs/norma-vs-codigo.md) cambia el MUNDO (pool v11: los sociales pierden la formalidad estampada), así que esta ronda compara mundos que ya no existen — precedente ba8f4caa/6868a52b. ~1 par votado, no se usa; $7.60 gastados. v73 se re-mide dentro del mundo nuevo |
| 08-26 | 09ed41a1 | v73 | prompt-anterior (v71, re-congelado bajo POOL v11) | **88% vs 88% en sociales** (global 89% vs 91%) → **v73 EN MAIN** | pre-registro "≥" cumplido en la métrica primaria; la guardia global pierde por 1 look (39👍/5👎 vs 40👍/4👎), dentro del ruido. Pares 4-4-13, looks 9-8-27, espejos 2/2 consistentes. **HONESTIDAD: es un EMPATE, no una victoria — el texto de v73 no demostró mejora de aprobación.** Entra porque (a) el pre-registro dice ≥ y re-interpretarlo tras ver los datos es justo lo que el pre-registro mata (precedente v67, 92/92), y (b) el gate del picker cierra una divergencia laboratorio-producción YA ABIERTA: el pool v11 quitó la formalidad estampada del laboratorio y sin el gate producción seguía estampándola. **EL MECANISMO SÍ SE VIO** aunque el agregado no se moviera: el único 👎 de claro-de-noche fue del CONTROL (v71, cita·noche, «Blazer Suelto, Filo Fino» con chinos beige — "el color de los pantalones es más de día"); v73 no sacó un solo claro de noche. Objeción registrada: la carnita es la primera sospechosa si aparece un fallo raro en un brief social. Verificado que NINGUNO de los 9 👎 lleva la prenda de dato malo (ver 8-bis). Cosecha: `chaqueta-impermeable-a-8°` (3ª señal, sigue sin calificar: 3👎/6👍), camisa negra en CITA (1ª fuera de lo solemne), tenis de correr con look de ciudad, full-black + mocasín burdeos en trabajo, polo bajo overshirt ("INVESTIGA"), y **`frio-sin-abrigo` no disparó en trabajo·frío con cliente** ("Falta abrigo" — blazer + cuello alto a 8°: la regla existe y no paró el look, investigar como el caso de la corbata de punto) |
| — | — | — | — | — | ⚠️ **8-bis. DATO MALO EN EL CLÓSET DE REFERENCIA, encontrado por Roberto votando esta ronda:** "Pantalón de vestir de lana gris carbón" (prenda de foto propia) tiene el nombre diciendo *carbón*, `color_hex` `#8A8A8A` (luminancia 54/100 = gris medio) y la imagen prestada de `/archetypes/pantalon-traje-gris-claro.png` — el MISMO archivo que el pantalón del traje gris claro, así que en pantalla la misma foto aparece con dos nombres. **Consecuencia hacia atrás: una de las 2 señales de "claros-de-noche" que motivaron el eje día/noche de v73 era este artefacto** (ronda 65ded440, fiesta·noche: "¿el pantalón de vestir este gris está demasiado claro para algo de noche?" — el motor leyó "carbón" y armó bien; la imagen mostró claro). La otra señal (chinos beige en cita) es limpia y se volvió a confirmar en 09ed41a1. **Hacia adelante: 4 prendas más usan imagen prestada; sólo una miente de verdad — "Short de lino azul marino" con `bermuda-sastre-carbon.png`.** Auditoría hecha sobre las 146: es la ÚNICA con contradicción nombre-vs-hex. Pendiente el dato que sólo Roberto tiene (¿su pantalón físico es carbón o gris medio?); corregirlo = re-congelar (cambio de clóset) | la ronda del mundo nuevo (norma vs código, docs/designs/norma-vs-codigo.md, los 6 pasos ejecutados). **POOL v11 desde aquí: los briefs sociales viajan SIN formalidad estampada** (boda ×3 y funeral la conservan) — línea base nueva, v10 y v11 no se comparan. v73 completo = carnita por ocasión + eje día/noche + gate del picker + fallback de norma. **PRE-REGISTRO (guardado en la corrida, escrito antes de generar): métrica primaria = aprobación en los 7 briefs sociales ≥ v71; global como guardia de no-regresión; si pierde en sociales NO entra aunque el global suba (lección 65ded440).** Veredicto de 21 pares (el pool completo — 20 dejaría fuera cita·drinks, que es brief social) + 2 espejos. Generación $6.50 + jueces $1.60, 0 fallos |
| 08-26 | 870c625d | v74 | prompt-anterior (v73) | ❌ CERRADA SIN VOTAR — **el gate de mecanismo la paró antes del voto** | v74 = la camiseta entra al piso de formalidad de evento/noche (no estaba listada entre las piezas que elevan, así que ahí sólo salía de base). **El gate, pre-registrado y corrido ANTES de pedir su voto y antes de pagar jueces: camiseta VISIBLE 4 looks en v74 contra 3 en v73 — delta +1 de 47, y en los briefs sociales 1 contra 0.** Eso es un look; es indistinguible de la varianza del barajeo. Pasa la LETRA de mi gate ("más que el control") y no su espíritu — **el mismo error de redacción que la bitácora ya registró en 65ded440, cometido otra vez: un umbral sin número no es un umbral.** Se cierra sin votar y **v74 NO entra**: meter texto de prompt sin efecto demostrable es acumular superficie, que es la lección de v56 (a diferencia de v73, aquí no hay divergencia laboratorio-producción que justifique el pase). Costo: $6.70 de generación; los jueces NO se pagaron (~$1.60 ahorrados) y su tiempo tampoco. **Lo que el resultado enseña, y vale más que la ronda:** una línea en el piso de formalidad NO es la palanca del repertorio — el arquetipo, el dial y la formalidad empujan más fuerte que una viñeta. Si se quiere de verdad la camiseta en registro alto hay que tocar algo con más peso, y eso es otra vuelta. **Evidencia que SÍ queda (98 looks votados con camiseta): visible bajo capa abierta 21 looks 86%, sola 4 looks 100%, invisible 73 looks 81% — el motor ya lo hace y él lo aprueba MEJOR que la media. Y la camiseta de base NO es defecto: es `sueter-sin-base`, que él pidió, y los votos la respaldan (cuello de tortuga sin nada debajo: 25%, 1👍/3👎).** |
| — | — | — | — | — | 🧵 **CLÓSET DE REFERENCIA v1.1 (2026-08-26) — corte de línea base, corrección de dato.** Roberto, votando: *"es más como charcoal, y es de franela no lana"*. La prenda quedó `Pantalón de vestir de franela carbón · gris carbón #3A3B3F · franela` (era "de lana gris carbón" con hex `#8A8A8A` —gris medio— e imagen prestada del pantalón gris CLARO, que es lo que lo hacía ver claro en pantalla). **Lo que estaba mal era el HEX y la IMAGEN; el nombre decía la verdad** — al revés de lo que parecía al descubrirlo. También se quitó la imagen prestada del "Short de lino azul marino" (mostraba `bermuda-sastre-carbon.png`): no hay arquetipo de short de lino marino de hombre y un swatch honesto es mejor que la foto de otra prenda — al votar, una imagen equivocada hace juzgar la prenda equivocada. **v73 RE-CONGELADO** bajo pool v11 con el clóset corregido. Distinción útil que salió de aquí: corregir `image_path` NO cambia lo que el motor lee (no viaja al prompt) y no obligaría a re-congelar; corregir nombre/color/hex/material SÍ. Dato de contexto: **ningún bottom del clóset tiene `material`** — "de lana" vivía sólo en el nombre; éste es el primero con material real |
| — | — | — | — | — | 🔧 **EL EMPATE DEJA DE SER GRATIS (2026-08-26, v0.2.295.0) — CORTE DE LÍNEA BASE EN LA MÉTRICA DE PARES.** Idea de Roberto ("ante dos thumbs up, forzar a que yo escoja... a menos que las prendas sean iguales, que pasa seguido"). Su diagnóstico correcto, su frecuencia no: de los **78 empates** de las 6 rondas votadas, sólo **5 (6%)** eran por prendas idénticas; **65 eran looks distintos**, con **28% de solape medio** y **27 empates entre looks SIN una sola prenda en común**. Se estaba tirando más de la mitad de la señal (62 decididos vs 78 empatados) → forzar lleva la muestra útil de 62 a ~135 sin gastar más en generación, y explica los empates técnicos seguidos (v67 92/92, v73 88/88, pares 4-4). Ahora: el empate sólo se ofrece si (a) los dos lados armaron las MISMAS prendas —empate automático, resuelto en código con `mismasPrendas`, no con su atención— o (b) los dos llevan 👎 ("cuál te pondrías" no aplica si no te pondrías ninguno). La pregunta pasó a **"¿cuál te pondrías?"**. Comentario sigue OPCIONAL a propósito: es lo que se vuelve regla y una justificación obligada sería racionalización inventada. **Riesgo aceptado y escrito:** forzar sin preferencia genuina produce volados — no sesga (50/50, el agregado sigue diciendo empate) pero suma varianza. **Los pares de antes y después NO se comparan; la aprobación 👍/👎 sí sigue comparable** (y es la primaria) |
| 08-22 | 08f46d3e | v58 | reparar-primero | 57% vs 50% | **no entra** (pre-registrado "≥"; pares 2-1, 3 empates). Dentro del ruido, pero la regla es la regla. Dato que importa: con código-primero, los looks que el juez NO tocó aprobaron 43% — el criterio propio del juez SÍ aporta. `juez-solo-repara` queda sin correr: su hipótesis ya perdió aquí |
| 12-19 | en seco (`scripts/medir-otro-look.ts`) | v74 | racha (`lib/engine/racha.ts`) | sin votos | ✅ **ENTRA, v0.2.423.0 — "otro look" que de verdad sea otro.** Roberto no votó, por decisión suya ("corre tú, haz tu rúbrica y tú mide"); se rompe la regla dura 1 con su autorización y la compensan conteo + rúbrica pareada + juez de producción, con 30 momentos reales NUEVOS por ronda y la vara escrita antes de cada una. R1-R3 ❌: la vara contaba repetición inevitable (el techo con la regla perfecta era ~−42%, se pedía −50%) y la protección era gruesa (3 de formalidad exacta contando las ya vistas). R4 ❌: vara corregida a repetición EVITABLE (2+ intercambiables sin ver) y descanso de TODO lo enseñado → evitable 60 → 0, pero calidad −0.16 ± 0.09, A ganó 20-9. A ojo era real: la puffer mostaza en los tres looks sobre un blazer, blazer bajo chaqueta de piel. **Dosis-respuesta: quitar más = peor; las más repetidas son las mejores del clóset.** R5 ✅ (dosis media: pantalla + vistas 2+ veces): evitable 58 → 26, rúbrica −0.06 ± 0.10, 14-13, juez A 6 · B 1 rechazados. Límite: cinco intentos y un intervalo ancho. Se vigilan las rachas en uso real. Si se pide más variedad, la palanca siguiente NO es quitar más prendas: es avisarle al motor qué ya vio. |

---
| 09-08 | eval 884fb900 | v74 | — (báscula temática `--solo "templado"`: 7 briefs × 3 vueltas, sin voto) | **gate contable cumplido**: 0/51 entregados con camisa + overshirt; los 4 looks con overshirt llevan camiseta | v74 = `camisa-bajo-overshirt` ampliada a CUALQUIER camisa (regla de código). La de v61 exentaba mezclilla/franela "porque así votó él" — contra el único voto que existía (2bba08e0 par 6: "no va esa camisa mezclilla con esa over shirt"). Detonante: el wow de la cuenta de prueba (08-09) sirvió mezclilla + overshirt oliva, ese mismo look. Ablación 3👎/0👍, igual que v61: los dos 👎 que motivaron esto están FUERA de su universo (uno votado como par sin marca, otro con prenda borrada) — ver regla 9. **Lo que el instrumento NO dice:** el eval guarda las violaciones del look ENTREGADO (`paso.ts:202`), no lo que el generador propuso, y los recibos no traen la respuesta cruda; así que no se sabe si la regla reparó algo aquí o si el generador ya no lo armó. Jueces 96%/94% (temática: no es un número). 51 looks, 0 errores, **$6.36 — no los ~$2 estimados: "templado" agarró 7 briefs, no 3**. Sin voto de Roberto (precedente 2ec16c63). Polo bajo overshirt (1 señal, "INVESTIGA") queda fuera |

## 7-bis. ⏸️ EL LOOP QUEDA EN PAUSA (2026-08-25) — y por qué

**El motor dejó de ser el cuello de botella, y los datos de producción lo
dicen mejor que los del laboratorio.** Medido el 2026-08-25 sobre las ocho
usuarias reales: todas catalogaron su clóset (31-81 prendas), todas generaron
looks, **el 75% de sus votos son 👍** — y todas se fueron entre el día 1 y el
día 6. En 30 días: 4 outfits en toda la app, 8 días seguidos sin que ningún
usuario real la abriera, con el correo semanal y el reenganche de 48h ya
corriendo. **Un solo "me lo puse" en toda la historia del producto.**

Tres versiones del motor salieron el 24 de agosto (v66, v67, v68) y su
aprobación pasó de 78% a 90% — sobre el clóset y el gusto de UNA persona que
tiene cero votos en producción. Seguir aquí es pulir lo que ya funciona
mientras el hueco real —de "me gustó el look" a "me lo puse el martes"— sigue
sin tocarse.

**Qué se retoma y cuándo:** cuando las entrevistas con Ricardo, Andy e Islam
digan que el problema ES el motor. Si dicen otra cosa (hábito, recordatorio,
que el look no se traduce a la vida real), el loop sigue en pausa. Lo que
queda vivo está en la sección 8 y en las candidatas 10-13; nada se pierde.

## 8. Estado al 2026-08-19 y qué sigue

**Vigente:** prompt v57 = el texto de v53 (el del 91%). Se quedan las reglas de
código de v55, el reparador de cueros, js3 (el juez conoce las reglas de la
casa) y los grados en el brief.

**La fila, en orden, uno a la vez y cada uno medido:**

1. ✅ **Retador "prompt anterior"** — HECHO v0.2.268.0. Variante
   `prompt-anterior`: corre la última versión congelada de este clóset dentro
   del pipeline de hoy; se rehúsa si no hay congelado, si el pool cambió o si
   el clóset cambió. v57 ya está congelado como primera línea base.
2. ✅ **Guardar el nombre de las prendas en los looks del comparador** — HECHO
   v0.2.267.0: `LookMotor.prendas` se congela al generar (`conNombres`), el
   script que juzga lo usa de respaldo, y los 102 lados vivos se rellenaron. Los
   203 huérfanos quedan como están: no hay de dónde sacar el nombre.
3. ✅ **Calibrar la GRAVEDAD del juez** — HECHO v0.2.269.0 (js5), ver 6-bis.
   Pendiente de VALIDAR en la próxima ronda votada: si "rompe" se sostiene
   cerca de 45-50% de caza con ≤15% de falsa alarma sobre looks que no vio,
   el juez puede empezar a votar con correa (etapa 2).
4. ✅ **v58 — EN MAIN (v0.2.270.0)**, ganó la ronda 2bba08e0: 100% vs 82%. Lo que la
   ablación dijo de verdad (`scripts/ablacion-votos.ts`, 2026-08-22): **24 de
   sus 27 👎 no disparaban ninguna regla**, y la regla del abrigo NO estaba
   validada (chaqueta ligera a 8°: 1 👎 y 1 👍 — moneda al aire; lo que te
   dije antes estaba mal contado). Lo que sí salió limpio, y entró:
   - `negro-con-beige` (zapato/cinturón negro con chinos beige/caqui): 3 👎 /
     0 👍, reparable cambiando el calzado a café/burdeos y el cinturón detrás.
   - `mezclilla-con-saco` (camisa de mezclilla con saco/blazer/traje): 3 👎 /
     0 👍, reparable cambiando a camisa lisa de manga larga.
   - El reparador aprende `blazer-no-es-abrigo` (1 👎 entregado roto porque
     la regla detectaba y nadie reparaba).
   Tras v58 los 7 👎 que disparan regla se reparan 7/7 (antes 1/7). El texto
   del generador no cambia. Ronda: v58 contra `prompt-anterior` (v57).
5. ⬜ **Lino en oficina con UNA sola pieza.** Dicho 4 veces el 08-19 — pero la
   ablación también enseñó 7 👍 con una camisa de lino en oficina. No es regla
   de código (sería 4 👎 / 7 👍); quedó como "resta" en el juez (js5+).
6. ⬜ **Manga corta bajo chamarra** (2 👎 / 1 👍). Y sin dato: `manga` viene
   vacío en sus prendas de lino; el juez lo ve en la foto, el código no.
7. ⬜ **Café en total black** (2 👎 / ~1 👍). Candidata, aún floja.
8. ✅ **`colores-que-no-se-leen` RETIRADA** (v59, v0.2.272.0): cinco rondas sin
   ganar; en la quinta el lado sin ella aprobó más (79% vs 64%).
9. ⬜ **Candidatas nuevas de la ronda 075a3f12** (sus comentarios, sin medir
   todavía): camisa azul en boda de noche (3×: "sería mejor blanco"); cuello
   de tortuga con camisa debajo ("no va… o al menos no así"); mocasín café con
   traje negro ("ya te lo había dicho" — 3ª vez de café-en-total-black);
   charol fuera de smoking/jaquet/frac ("investiga": tiene razón — el charol
   es de etiqueta, no de traje de calle); traje cruzado sin corbata ("se ve
   raro… investigar": el problema que él vio es que iba ABIERTO — un cruzado
   se lleva abotonado; sin corbata pasa si va cerrado); abrigo impermeable
   técnico a 17° "demasiado caluroso". Y uno de dial, no de regla: "está
   abusado el traje completo + algo; mejor blazers para smart casual".

10. 🔴 **`polo-con-traje-completo` — LA CANDIDATA MÁS SOSTENIDA QUE HAY, y
    llevaba seis rondas escondida.** Ablación sobre los 382 looks votados con
    prendas vivas (2026-08-24, tras completarse c0899d9d): **6 👎 / 0 👍**, con SIETE comentarios suyos
    diciendo lo mismo en cinco rondas distintas — "un traje completo con polo
    está raro", "está raro el polo + crew neck + traje", "más adhoc con un
    blazer que traje completo + algo".

    **La distinción que la hace correcta, medida:** es el TRAJE COMPLETO
    (saco + su pantalón), no el sastre. Polo con blazer y pantalón de otro
    juego da **2 👎 / 2 👍**, y los dos 👎 son por otra cosa (uno es de color,
    "esa polo azul cobalto"; el otro es blazer marino + pantalón marino, que
    él LEYÓ como traje completo — y eso ya lo cubre `traje-desparejado`).
    Escribir la regla contra "polo + sastre" mataría dos looks que aprobó.

    **POR QUÉ SE PERDIÓ SEIS VECES, que es la lección de método:** cada
    mención se archivó por su CONTEXTO —"traje en cita", "polo cobalto",
    "traje completo + algo", "polo bajo crewneck"— y ninguna por su PRENDA.
    El patrón común sólo apareció al cruzar los 221 comentarios por prenda en
    vez de por tema. La revisión de comentarios debe hacerse en los dos ejes.

    Reparación determinista disponible: cambiar el polo por la camisa de
    vestir mejor puntuada (el traje completo pide camisa, con o sin corbata).

11. ⬜ **Calzado formal en look casual — NO califica, y queda escrito para no
    volver a proponerla.** Tres menciones suyas seguidas y consistentes
    ("mejor unos loafers o mocasines"), pero la ablación da **4 👎 / 3 👍**:
    moneda al aire, como la chaqueta técnica a 8°. Es preferencia de gusto,
    no regla — territorio del dial, no de `reglas-ejecucion`.

11-bis. 🔴 **LA CAPA INTERMEDIA A 8° — la candidata más sostenida que queda,
    y ninguna regla la caza.** En las tres básculas del 25 de agosto los
    reprobados por frío son **4 de 4, 3 de 7 y 5 de 10** — el motivo dominante
    de reprobación del motor hoy — y **CERO de ellos disparó una regla**. El
    patrón no es "salió sin abrigo" (eso ya lo cubre `frio-sin-abrigo`): es que
    lleva abrigo y debajo sólo una camisa o un polo fino, sin capa de punto
    intermedia. Textual del juez: "el polo de manga larga bajo el abrigo no
    alcanza para 8°C — falta una capa de punto grueso o térmica intermedia";
    "a 8°C una overshirt de tela no es abrigo suficiente". Roberto lo dijo el
    19 de agosto ("abrigo de verdad a 8°") y se descartó por ablación floja
    (1 👎 / 1 👍); hoy hay 12 casos en 150 looks y el juez los caza solo.
    Es reparable en código (añadir la capa de punto que el clóset ya tiene) y
    es el primer candidato cuando el loop despierte.

    **Los 12 casos, para no re-descubrirlos** (báscula · brief · look):
    2ec16c63 — cena fría "Cobalto en Confianza" y "Frío Bajo Control";
    diario frío "Capas de Concreto"; fiesta fría "Vino y Filo".
    cead58b5 — fiesta fría "Negro con Filo" y "Sastre de Cumpleaños";
    trabajo frío con cliente "Saco y Punto".
    31ef11bb — diario frío "Capas de Creativo" y "Marino Bajo Cero";
    trabajo frío "Marino de Cliente"; cena fría "Blazer Sin Esfuerzo" y
    "Café con Filo".
    Se recuperan con: `select b.brief->>'etiqueta', b.looks, b.notas from
    eval_briefs b where b.corrida_id::text like '<prefijo>%'`.

    **Las dos formas del fallo, que la regla tiene que distinguir:**
    (a) la capa exterior no abriga (chamarra ultraligera, overshirt de tela)
    a 8° teniendo abrigo de verdad en el clóset; (b) hay abrigo bueno pero
    debajo sólo camisa/polo fino, sin punto intermedio. La (b) es la que
    NINGUNA regla mira hoy — `frio-sin-abrigo` sólo cuenta si hay capa
    exterior, y `blazer-no-es-abrigo` sólo mira el saco.

    ### 🔬 MEDIDO EL 2026-08-25: ninguna de las dos formas califica hoy

    **La premisa se sostiene**: de los 10 looks reprobados por los DOS jueces
    en las tres básculas, **7 son de briefs a 8°** — y los fríos son sólo 28 de
    154 (18%). El frío está 4× sobrerrepresentado. Y **cero de los 28 dispara
    una sola regla de frío**: `frio-sin-abrigo` nunca salta (siempre hay
    *alguna* pieza de zona "capa") y `blazer-no-es-abrigo` está inerte.

    **Lo que la ablación contra los votos dijo de cada forma:**

    | forma | en los 251 looks votados (27 son de ≤10°) | en las 3 básculas |
    |---|---|---|
    | (a) la capa exterior no abriga | **2 👎 / 6 👍** | 6 de los 7 reprobados fríos |
    | (b) abrigo bueno, sin punto debajo | **0 👎 / 0 👍** | 1 de 7, y 2 más *aprobados* 2/2 |

    - **(b) no tiene un solo caso en el corpus votado**, bajo ninguna
      definición de "abrigo" que se probó (con y sin contar el técnico). Los 27
      looks fríos votados llevan TODOS un punto de torso. No está refutada:
      está **sin medir** — el caso aparece con los 4 briefs fríos del pool v10,
      que nunca han pasado por el voto de Roberto. Donde sí hay dato (los
      jueces) no discrimina: 1 caso con clima 2 contra 2 aprobados 2/2 con
      clima 3 y 4.
    - **(a) sigue siendo la moneda al aire del 19 de agosto**, y el detalle
      mata la regla: **5 de esos 6 👍 llevan el "Abrigo impermeable técnico
      azul marino"** — la prenda que los jueces llaman insuficiente a 8° y que
      Roberto **aprobó 5 de 5 en frío** y por separado llamó *"demasiado
      caluroso"* para lluvia a 17°. Juez y Roberto se contradicen de frente
      sobre esa prenda; la vara que decide es el voto. Además 2 de los 4 👎 que
      la regla marcaría son por otra cosa (tenis rojos; saco cruzado abierto).
    - **Sombrero de stylist, dicho en voz alta:** el criterio del juez ("a 8°C
      falta punto grueso o térmica") es un heurístico de montaña aplicado a
      ropa de ciudad. 8°C es fresco, no frío: merino + shell ligera es ropa
      real, y los votos dicen lo mismo. **Y el error contrario está medido**:
      hay ≥5 👎 de "muy abrigado para el clima" a 18°. Una regla que añade
      capas por decreto empuja hacia ese lado.

    **Lo que SÍ salió del diagnóstico, y entró (v0.2.288.3):** buscando por qué
    `blazer-no-es-abrigo` nunca disparaba apareció la fuga — `conPunto` probaba
    `/punto/` contra cualquier prenda, así que **"Corbata de punto" contaba
    como capa térmica intermedia**. El look «Blazer Sin Esfuerzo» (camisa
    oxford + blazer + corbata de punto, cena a 8° de noche) sacó **clima 1/5,
    la peor nota de los 154**, reprobado por los dos jueces, y salió intacto.
    Ahora el punto tiene que ser de torso: ablación 1 👎 / 0 👍 (idéntica a hoy,
    cero colateral), 0 → 1 disparos en las básculas, reparado con el Abrigo
    charcoal por el reparador que ya existía. No abre línea base: es una regla
    de v55 que estaba leaking, no una regla de gusto nueva.

    **Estado de cada forma, para no re-proponerlas a ciegas:**
    - **(a) NO CALIFICA** — como el punto 11. Tercera propuesta, tercera
      moneda al aire. Se escribe aquí para no volver a gastarla.
    - **(b) SIN MEDIR** — el paso correcto NO es escribir la regla, es poner
      los 4 briefs fríos del pool v10 a voto de Roberto (una báscula del eval,
      ~$2) y decidir con sus 👍/👎, no con la nota `clima` de un juez que ya
      sabemos que se pasa en este eje (regla dura 7).

    **Y el instrumento, decidido de antemano:** esto NO se vigila con el
    vistazo de 6. Sí trae el brief frío, pero el caso salió 1 de 28 looks
    fríos; con ~6 looks fríos por ronda la regla queda inactiva en los dos
    lados y lo que se vota es ruido (lección de bc989511). Va al **eval**
    (21 briefs, 4 de ellos fríos).

    ### ⚰️ CERRADA — la báscula fría 7edc2588 (2026-08-25), votada

    Los 4 briefs a 8° × 3 vueltas: **31 looks, 20 👍 / 11 👎 = 65%.** (No es
    número absoluto comparable con las básculas completas: es la rebanada más
    difícil del pool, corrida a propósito con `--solo`.)

    | forma | ablación en la báscula |
    |---|---|
    | (a) la capa exterior no abriga | 3 👎 / 1 👍 |
    | (b) abrigo bueno, sin punto debajo | 4 👎 / 3 👍 |

    Ninguna califica. Pero **el número no es el hallazgo — el hallazgo es el
    motivo: NINGUNO de sus 11 👎 habla de frío.** Ni uno. Se repartieron así:
    dress code de la fiesta 4, punto que SOBRA bajo el sastre 2, color 2,
    calzado 1, cuello alto + camisa 1, sin comentario 1. Los jueces reprobaron
    7 looks fríos citando la capa que falta; Roberto reprobó 11 y no la citó
    una sola vez.

    Y los tres 👍 de la forma (b) son exactamente el patrón que el juez
    condenaba: **traje + abrigo de lana + camisa de vestir**, que es cómo se
    lleva un traje en invierno.

    **LA VUELTA COMPLETA, que es lo que hay que recordar:** dos de sus 👎
    dicen que el punto bajo el sastre **está de más** — *"el suéter con cierre
    no va, está de más"*, *"too much ahí meter el suéter, o sea, el suéter
    abajo del blazer"*. Es la dirección CONTRARIA a la regla que el juez pedía.
    De haberla escrito, el reparador habría metido un suéter bajo el saco en
    cada look de sastre a 8° y habríamos empeorado justo lo que él señala.
    **La candidata no sólo era inútil: era dañina.**

    Medido después sobre el corpus entero (862 looks votados), punto bajo
    sastre aprueba **44% en frío** (contra 84% del resto) y **18% en templado**
    (contra 81%). Es el patrón más castigado que hay en el corpus — en la
    dirección opuesta a la candidata. Ojo: correlación, no causa (esos looks
    son también los más cargados de capas y varios 👎 citan otra cosa);
    queda como señal a investigar, no como regla lista.

    **CORRECCIÓN DE LECTURA (la hizo Roberto: "todos los looks eran de
    invierno"), y tumba dos cosas que se habían escrito arriba:**

    1. **El 65% no es "el motor en frío".** Desglosado por brief: `diario ·
       frío` **1 👎 / 8 👍**, `trabajo · frío` 2/5, `cena con amigos` 3/4,
       y `fiesta · noche fría` **5 👎 / 3 👍**. Un solo brief se llevó 5 de los
       11 👎, y su tercera vuelta salió 0 de 3. Sin la fiesta, la báscula
       aprueba 74%.
    2. **El ranking de motivos era un artefacto de composición, no un
       diagnóstico.** "Dress code 4" se leyó como el problema dominante del
       motor; 3 de esos 4 salieron del MISMO brief y de la MISMA vuelta. Con
       `--solo` la fiesta pesa 25% de la muestra contra el 5% que pesa en el
       pool de 21.

    **Y el hallazgo de verdad, medido sobre el corpus entero (no sobre esta
    báscula): el frío no es el problema — la FIESTA sí.**

    | brief | aprobación histórica |
    |---|---|
    | `fiesta · noche fría` | **43%** (14 looks) — el peor del corpus |
    | `comida de trabajo · templado` | 44% (9) |
    | `funeral · templado` | 55% (11) |
    | `cita · noche templada` | 59% (56) |
    | … | |
    | `diario · frío` | **87%** (107 looks) — de los mejores |

    `diario · frío` lleva 107 looks votados al 87%, por encima del promedio del
    corpus. **Llevábamos dos días persiguiendo un defecto de clima en el brief
    que mejor funciona.** Lo que sus tres comentarios de la fiesta piden es otra
    cosa y es concreta: que el dress code de "semiformal de noche" sea claro
    (ver el bug de la etiqueta abajo).

    **La lección de instrumento, que ya está en el docblock de
    `scripts/eval-correr.ts`:** un filtro cambia DOS cosas a la vez — concentra
    la mezcla de briefs Y colapsa el clóset utilizable (55 de 146 prendas, 38%,
    contra 62% de una báscula completa; botines Chelsea negros en 13 de 31
    looks). **Una báscula temática contesta "¿existe el defecto?"; su
    PORCENTAJE no es un número.** El aviso estaba escrito de antemano y aun así
    se citó el 65% y se rankearon los motivos — escribir la advertencia no basta
    si al leer los resultados uno la ignora.

    **Cómo se decidió en una vuelta y no en tres:** la ablación previa ya decía
    que (b) tenía 0 👎 / 0 👍 — o sea que el caso no existía en el corpus.
    Correr los 4 briefs fríos aislados (`--solo`, ~$2 contra $12 del pool
    completo tres veces) puso 31 casos frente a él de golpe. **Cuando una
    candidata sale de la nota de un juez y no de un voto, lo barato es
    fabricarle los casos y preguntar, no razonar sobre ella.**

11-ter. 🔴 **`cuello-alto-con-camisa`: 2 👎 / 0 👍 sobre los 862 looks
    votados.** Cuello de tortuga y camisa de vestir en el mismo look. Sus dos
    comentarios, en rondas distintas: *"Cuello de tortuga y camisa no va… o al
    menos no así"* (075a3f12) y *"cuello de tortuga + camisa ni al caso"*
    (7edc2588). Cumple la regla 6 de la sección 5 (≥2 confirmaciones en rondas
    distintas) y la ablación sale limpia.
    **Ojo al escribirla:** la CAMISETA bajo el cuello alto sí va y está
    aprobada muchas veces — la regla es contra la CAMISA (cuello y puños que no
    tienen por dónde salir), no contra la base. Un `/camisa/` ingenuo casa con
    "camiseta" y `/oxford/` casa con el zapato: el predicado tiene que ser
    `/camisa(?!eta)/` y mirar la zona. Los dos falsos positivos aparecieron al
    medir esto y se corrigieron antes de contar.
    Reparación determinista: quitar la camisa (el cuello alto ya cubre el
    torso) o cambiarla por la camiseta mejor puntuada.

12. 🔴 **`camisa-negra-en-solemne` (funeral, boda, formal, gala): 2 👎 / 0 👍.**
    Sus dos comentarios son de los más fuertes del corpus: "camisa negra para
    una boda es como de cholo, mafioso italiano — terrible, terrible,
    terrible" (08-22) y "está horrible" (funeral, c0899d9d). Fuera de lo
    solemne la camisa negra es normal y la aprueba (7 👎 / 11 👍 en general),
    así que la regla va ACOTADA al contexto. Reparación: cambiar a la camisa
    blanca, que es la que él aprobó 5 de 5 veces en funeral.

    ⚠️ **Y LA CORRECCIÓN QUE SÓLO APARECE MIDIENDO:** dictó la regla como
    "traje negro, corbata negra y camisa blanca… ese es el dress code" — pero
    sus votos aprobaron **2 de 2 looks de funeral con traje GRIS CARBÓN** y
    camisa blanca. Escribir la regla como la dictó (traje obligatoriamente
    negro) tiraría dos looks que él mismo aprobó. Lo que sus votos sostienen
    es la CAMISA, no el traje. Precedente para la regla 6 de la sección 5:
    ni siquiera un decreto suyo se escribe sin pasar por la ablación.

13. 🔴 **LA VARIACIÓN FORZADA EN DRESS CODES DUROS — hallazgo de diseño, no
    de regla.** En el funeral de c0899d9d el look PRINCIPAL salió impecable
    (traje negro + camisa blanca + corbata negra + zapato formal): 👍. El 👎
    fue el ALTERNO, que para cumplir "2-3 outfits DISTINTOS entre sí" varió
    hacia traje carbón + camisa negra y rompió el código. Roberto lo dijo
    exacto: "**no importa que se repita lo del funeral; ese es el dress code.
    Sólo si no tienes eso, se ven variaciones**". El motor pide variedad
    siempre, y hay ocasiones donde la variedad ES el error. Es la misma
    familia que su advertencia sobre la rotación ("ni modo, hay de que se
    tengan que repetir"): **entregar UN look correcto es mejor que dos donde
    el segundo viola la etiqueta.** Pendiente de diseñar: qué ocasiones tienen
    código duro (funeral seguro; boda de etiqueta probable) y cómo se le dice
    al motor "aquí prefiero uno bien a dos distintos".

**Pool v9 — EN MAIN desde v0.2.270.1 (2026-08-22), tras votarse 2bba08e0.
v58 quedó congelado bajo v9 como línea base del retador `prompt-anterior`.** Los `plan` de los eventos pasan de
etiqueta de catálogo ("una cita en un restaurante") a lo que diría una persona
en el wizard ("una cita para cenar con alguien que me gusta — es la segunda
vez que salimos; restaurante de mantel, viernes a las 9"). Roberto: "¿qué tipo
de cita? hay muchísimos contextos que influyen" — y el motor recibía el mismo
texto que él. Consecuencias: (1) las aprobaciones de v8 y v9 no se comparan
entre sí — la bitácora arranca línea base nueva; (2) hay que **re-congelar v57
bajo pool v9** (`scripts/prompt-congelar.ts`) antes de la siguiente ronda con
`prompt-anterior`, porque el congelado de v8 ya no casa.

## 8-bis. Candidatas que salieron del uso real de Val (2026-09-07, sin medir)

Val es la única usuaria nueva que se ha puesto looks de la app (2 fit checks a
<24 h de un look) y la que más looks pide: 46 en 10 días, en ráfagas de 10 en
nueve minutos, votando casi ninguno. Sus 7 👎 dejan dos candidatas. **Las dos
son cambios del motor y NO salen sin ronda** (regla 1).

- ⬜ **El guiño presta demasiado.** Val es invierno con flow a otoño. Hoy
  `seasonPalette` mete en "le favorecen cerca de la cara" TODOS los colores de
  la estación del guiño (camel, cuero, mostaza, oliva, musgo, terracota…) y los
  quita de "evita". 4 de sus 5 👎 con motivo dicen "los colores", y son justo
  looks con oliva, crema, camel y verde+azul; sus 3 👍 son negro/blanco/gris.
  Hipótesis: el guiño debería prestar 2-3 colores, no la estación entera, o
  entrar sólo como "puedes" y no como "te favorece". Antes de tocar nada:
  preguntarle a Val si su paleta le suena (Perfil › "¿no te suena? ajústala").
- ⬜ **La muletilla del título.** 23 de los últimos 139 looks se llaman "… con
  actitud" (17%) y 8 "… bajo la lluvia". No viene del arquetipo (misma tasa
  con y sin la palabra en el perfil): es el modelo. Lo comprobable ya está en
  código (v0.2.305.0 limpia el alfabeto); quitar el tic es prompt y va con
  ronda.

## 8-ter. v74 — `camisa-bajo-overshirt`, del uso real de Roberto (2026-09-08)

Probando el flujo desde cero con la cuenta de prueba (roberto@playrobix.com),
el segundo look del wow fue "Sobrecamisa en Modo Ligero": camisa de mezclilla +
pantalón técnico + overshirt oliva + tenis blancos, con el tip "deja la
overshirt abierta para que se vea el cuello de la camisa de mezclilla". Roberto:
"friteó, propuso algo que ni al caso, y que ya habíamos detectado en las pruebas
que no debía ir".

**Lo que decían sus votos, contado en `comparador_motor_pares` (marcas + pares
perdidos con comentario), no en la ablación:**

| debajo de la overshirt | 👍 | 👎 / perdido con comentario | rondas |
|---|---|---|---|
| camisa (azul claro, oxford ×3, mezclilla, lino manga corta) | 0 | 6 | 8f3647f3, 2bba08e0, 08f46d3e, 7abd9c9c |
| polo de manga larga | 0 | 1 ("no sé si me gusta o si es correcto, INVESTIGA") | 09ed41a1 |
| camiseta | 8 | 1 | 65ded440, 8559ec99, 09ed41a1, 259f284e, 2f307042 |

La regla 25 de v61 sólo cazaba la camisa "de vestir" y exentaba mezclilla y
franela con el comentario "así votó él". No había votado eso: el único voto
sobre mezclilla + overshirt era el 👎 de 2bba08e0, dos días anterior. Lo que
nadie vio es que ese voto no tiene MARCA (Roberto votó el par y comentó, sin
marcar el look), y la ablación sólo cuenta marcas — de ahí la regla 9 de §5.

**Qué cambió (v74, una sola regla de código):** cualquier camisa bajo overshirt
dispara; el reparador mete una camiseta lisa (la alternativa medida: 8👍/1👎).
"Sobrecamisa" contiene "camisa" y ya no se acusa a sí misma. El polo queda
fuera hasta la segunda señal — lectura de stylist para cuando llegue: también
es cuello sobre cuello; Massimo Dutti lo estila, pero en el registro
minimalista estorba igual. Ablación `sin-reglas-v74` en el comparador.

**Cómo se midió:** eval 884fb900 (fila en §7). Y lo que NO se midió, en voz
alta: si el generador propuso el caso y la regla lo reparó, o si simplemente no
lo armó — el eval no guarda la propuesta cruda. La evidencia de que la regla
hace lo que dice son los tests con los dos looks reales (el del 👎 y el del
wow) y la ablación en 0 de 372 👍.

## 9. Conversación B — el rol del juez de producción (medido 2026-08-22)

**La pregunta de Roberto:** "se está volviendo el stylist cuando debería
corregir". ¿El juez de producción repara lo detectado, o recompone el look?

**Lo medido** (2 rondas sobre el clóset/pool actual, 59 looks):

| | |
|---|---|
| looks reescritos por el juez | **44 de 59 (75%)** — 2.3 prendas movidas por reescritura |
| reescritos que tenían una violación de regla de código antes | 33 (75% de las reescrituras) |
| reescritos **sin** ninguna violación previa — criterio propio | **11 (25%)** |
| violaciones de código antes → después | 55 → 15: **arregló 43, metió 3** |
| de qué habla al reescribir | frío/capas 9 · cueros 9 · formalidad 7 · lluvia 5 · mezclilla 5 · corbata 4 |

Dos correcciones al diagnóstico anterior: (1) el "mete 5 por cada 3 que
arregla" del 19 de agosto **ya no es cierto** — hoy arregla 43 y mete 3; (2)
el juez NO está recomponiendo a su gusto en la mayoría de los casos: 3 de cada
4 reescrituras responden a una violación que el código ya había detectado.

**El hallazgo de arquitectura que lo explica.** El orden del pipeline es
generador → **juez LLM** (recibe el bloque de violaciones y tiene libertad
sobre las cinco prendas) → reparador en código (sólo lo que el juez dejó) →
segundo intento LLM. O sea: el juez hace a mano, con 2.3 prendas movidas y una
llamada de ~$0.02, lo que el reparador en código haría tocando UNA prenda y
gratis. La lógica "primero el código" está escrita en `critic.ts`, pero se
aplica DESPUÉS de que el juez ya reescribió.

**Lo que sí es criterio propio (el 25%)**, leído uno por uno: casi todo es
*registro* — "pantalón de vestir con pinzas es demasiado sastre para un polo
casual", "tortuga bajo saco cruzado es choque de formalidades". Son llamadas
de stylist plausibles, no errores; pero son exactamente el territorio del
**dial por plan** (sección 3 capas), y hoy las decide el juez con su propio
gusto, sin leer el de la persona. Y al menos una vez la razón que da no
coincide con lo que hizo ("cambié por un chino en carbón" → metió el pantalón
técnico).

**Propuesta, medible, sin tocar el prompt del generador** — dos variantes del
comparador, UNA cosa cada una, con el voto de Roberto como árbitro:

1. `reparar-primero`: correr `repararEnCodigo` ANTES del juez y darle al juez
   el look ya reparado + sólo lo que el código no pudo. Hipótesis: las
   reescrituras bajan de 75% a ~30% sin perder aprobación, y el juez queda
   para lo que es criterio. Es un cambio de ORDEN, no de lógica.
2. `juez-solo-repara`: además, el juez sólo puede tocar las prendas que el
   bloque de violaciones nombra; sin violación pendiente, devuelve "ok" sin
   cambios. Mide si el 25% de criterio propio suma o resta — con el voto, no
   con opinión.

Si 1 gana o empata → entra. Si 2 gana → el juez deja de ser stylist y las
decisiones de registro pasan al dial por persona, que es donde Roberto las
quiere. Si 2 pierde → el criterio propio del juez vale, y lo que hay que
hacer es darle el dial de la persona en vez de quitárselo.

**Resultado (ronda 08f46d3e, 2026-08-22): la 1 NO entró** — 57% producción vs
50% código-primero, pares 2-1 con 3 empates. Y el dato que cierra la
conversación: con el código primero, los looks que el juez no tocó aprobaron
**43%**, contra 57% los que sí tocó. El juez reescribiendo con criterio
propio **suma**; "sólo reparar" perdería. Conclusión B: el juez se queda como
stylist; lo que falta es que lea el dial de la persona (tres capas), no
quitarle el criterio. Las dos variantes quedan en el catálogo por si se
re-mide con más pares.

**Conversaciones abiertas** (no son tareas): versionar el prompt del juez
(hoy no se versiona), y el contexto por persona (sección 9 y las tres capas).
