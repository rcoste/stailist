-- 0191 · CAMBIAR UNA PRENDA DEL LOOK (2026-12-05).
--
-- Dos personas lo pidieron con palabras distintas:
--   · 2026-10-21, desde el look del día: "los tenis no me gustan, tengo más
--     opciones pero no las he dado de alta".
--   · 2026-12-05, desde el look del día: "que se pueda elegir otra prenda
--     cuando la prenda no está disponible, pedirle que cambie cierta prenda o
--     que reestructure el look completo".
-- Hasta hoy el look del día sólo tenía "otro look", que tira las cuatro prendas
-- para cambiar una. Cambiar una sola sólo existía en el viaje y la cápsula.
--
-- ── EL LOOK CAMBIADO ES UNA FILA NUEVA, NO UNA EDICIÓN ──
-- Los votos viven en `events` colgados del outfit_id, y la señal de gusto del
-- motor (lib/engine/taste-signal.ts) los lee JUNTO con las item_ids del outfit.
-- Si el cambio editara item_ids en su lugar, el 👎 que la persona le dio al
-- look original pasaría a "recordarse" sobre las prendas nuevas: el motor
-- aprendería que no le gusta justo lo que acaba de elegir. Por eso:
--   · derivado_de     → en la fila nueva: de qué look salió.
--   · reemplazado_por → en la original: qué look la sustituyó. Las pantallas que
--     listan looks (diario, último look, semana, alternos) la esconden; sus
--     votos y su composición se quedan intactos para la señal de gusto.
-- La fila nueva lleva su propia prompt_version ("cambio-vN", como el espejo
-- lleva la suya) para que las mediciones del motor no le acrediten un look que
-- la persona editó.
alter table public.outfits
  add column if not exists derivado_de uuid references public.outfits(id) on delete set null,
  add column if not exists reemplazado_por uuid references public.outfits(id) on delete set null;

create index if not exists outfits_derivado_de_idx
  on public.outfits (derivado_de) where derivado_de is not null;

-- ── "NO LA TENGO A LA MANO" ──
-- Sucia, prestada, en la tintorería. No es un rechazo: la prenda le gusta, sólo
-- no está. Ese día (fecha LOCAL del look) no entra a ningún look — ni al
-- cambio, ni a "otro look", ni a uno nuevo. Es UN día exacto y no "hasta":
-- marcarla en el look planeado del jueves no debe sacarla de los de hoy.
-- Null = disponible. Al día siguiente vuelve sola, sin que nadie la desmarque.
--
-- Es columna y no evento porque la leen las generaciones de ese día, y una
-- columna es una lectura que ya se hace (cargarBaseDelMotor lee items).
alter table public.items
  add column if not exists no_disponible_el date;

-- ── EL EVENTO ──
-- look_swap {outfit_original, outfit_nuevo, from, to, motivo, modo}. Es el
-- segundo rechazo granular del producto después de trip_item_swap, y con
-- `motivo` separa lo que el motor debe aprender ("no me late") de lo que no
-- ("no la tengo a la mano").
--
-- OJO (la trampa de siempre): un tipo que no esté en este CHECK falla EN
-- SILENCIO al insertarse. La lista de abajo es la VIGENTE en la base el
-- 2026-12-05 (pg_get_constraintdef), no la de la última migración que la tocó:
-- 0189 la redefinió y era la fuente de verdad, pero copiarla de la base es lo
-- que garantiza no perder ninguno.
alter table public.events drop constraint if exists events_type_check;
alter table public.events add constraint events_type_check check (type = any (array[
  'vote_up', 'vote_down', 'worn', 'onboarding_step', 'first_outfit_ttv',
  'generation_timing', 'pwa_prompt_shown', 'pwa_installed', 'colorimetria_edit',
  'critic_review', 'avatar_generated', 'style_vetoes_edit', 'trip_look_vote',
  'another_look', 'hint_seen', 'avatar_judge', 'trip_item_swap', 'item_deleted',
  'outfit_deleted', 'trip_deleted', 'perfil_estilo_view', 'intro_seen',
  'avatar_fallo', 'espejo_subido', 'generation_failed', 'onboarding_started',
  'item_added', 'trip_created', 'trip_outfits_generated', 'outfit_favorited',
  'tryon_generated', 'capsule_generated', 'wishlist_added', 'render_generated',
  'email_unsubscribed', 'wow_otro_look', 'cuenta_borrado_programado',
  'cuenta_recuperada', 'visita', 'trip_motivo', 'compartido', 'ig_interes_visto',
  'ig_interes_si', 'ig_interes_no', 'vitrina_vista', 'tienda_click',
  'tienda_compra', 'trip_item_added', 'trip_revision', 'push_prompt_shown',
  'push_suscrito', 'push_rechazado', 'push_enviado', 'push_abierto',
  'look_swap'
]::text[]));
