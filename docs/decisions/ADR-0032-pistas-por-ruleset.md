# ADR-0032 · Una pista puede tener su versión en un solo ruleset

- **Estado:** aceptada por el dueño (2026-12-20, en el hilo: «Pistas propias de la v5», «Campo
  courses en el calendario» y «Sí, 3b.1 mecanismo y 3b.2 pistas»).
- **Alcance:** el esquema del calendario (`packages/schema/src/calendar.ts`), las barandas y sus
  borradores (`apps/cli/src/balance/`) y dos lecturas de la web. No cambia ninguna pista ni ningún
  ruleset: este paso deja v1 a v5 iguales byte a byte.
- **Relacionadas:** ADR-0010 (la pista es una palanca de contenido), ADR-0011 §6 (el calendario y
  el catálogo), ADR-0014 (las metas de cada Falconess), ADR-0029 §P6.

## Contexto

Después de ADR-0029 §P6, a la v5 le quedan tres barandas que dependen de una pista: 20 celdas de B1
(la Remate en `ridge` a 300 al 53 %, el Pelotón en `sprint`, la Remate en `steps`, la Punta en las
largas), B3 a un punto por la Punta a 600 y B5 en −2,5 m por `canyon`. La palanca que pide
CLAUDE.md es la pista, pero una pista no tiene versión por ruleset: `Course`
(`packages/schema/src/course.ts:26`) no lleva `rulesets`, y `courses/` y `courses-v3/` las leen la
v3, la v4 y la v5. Cambiar `ridge.json` movería la v3 (B8) y la v4.

## Decisión

1. El calendario de un ruleset (`calendars/<v>.json`) puede traer `courses`: pistas enteras del
   catálogo, con el mismo `id` y otra `version`. `withCalendar` corre esa versión en lugar de la
   compartida. Se valida en el esquema (cada id en el catálogo, sin repetir) y en `withCalendar`
   (la pista existe, la versión es otra, el texto existe).
2. El registro de la carrera ya guarda `courseId` y `courseVersion`
   (`packages/schema/src/race.ts:729-730`): una repetición sabe qué versión se corrió. Con el
   mismo id, las semillas del lote y de las barandas no cambian y el antes y el después quedan
   pareados.
3. Barandas: `courseOf(id, ruleset)` devuelve la pista de temporada del ruleset, y los trabajos de
   carrera usan `courseFor(rs, id)`, que antes mira la perilla `courses` del borrador. El banco de
   B7 sigue en la pista compartida, así la razón contra la v2 compara la misma pista.
4. Web: la carrera libre no pisa la pista propia con la del catálogo (`freeCourses`), y la tira de
   la pista recibe la pista que corre la temporada en vez de buscarla por id.

## Consecuencias

- Hoy ningún calendario trae `courses`, así que nada cambia: los golden v1-v4, B8 y el digest de
  la v5 (`v5-digest.test.ts`) quedan iguales.
- El PR siguiente (F-10, paso 3b.2) cambia pistas de la v5 en `calendars/v5.json`, con sus
  variantes medidas por borrador, el antes y el después de las barandas y las letras de pista
  regeneradas (`pnpm content:track-demands -- --ruleset v5`).
- `pnpm sim:race` corre el `CURRENT_RULESET` con el contenido base y el catálogo: cuando la v5 sea
  la actual (F-10.9), tiene que leer el contenido de temporada para correr sus pistas propias.
