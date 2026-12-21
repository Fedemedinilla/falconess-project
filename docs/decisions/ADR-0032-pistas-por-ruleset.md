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

## 5. Las pistas propias de la v5 (F-10 paso 3b.2, 2026-12-21)

Aceptado por el dueño en la card «Sí, pistas más ese ritmo» (2026-12-21): el PR lleva las pistas,
un toque del ritmo de la Punta y del Pelotón y las metas de Caracara. Se eligió la variante p16 de
19 medidas con borradores (`apps/cli/src/balance/drafts.ts`, notas en los archivos del proyecto
`f10-3b-pistas/notas.md`).

- **Pistas** (`calendars/v5.json`, `courses`, todas `version` 2): `ridge` (2.ª Bajada 200 m al
  0,1 y llano final 470), `steps` (sin Bajada, llano final 370), `sprint` (curvas 200 r60 y 150
  r40), `open-sky` (2600 m), `crossing` (3000 m, cañón 600 + 500 con agua al medio) y `canyon`
  (2600 m, subida 500 al 0,25). `breakaway`, `circuit` y `overlook` quedan compartidas.
- **Ritmo** (`rulesets/v5/constants.ts`, `positions.pacePm`): Punta 1000/987/976 (antes
  985/975) y Pelotón 985/996/991 (antes 995/990). Acecho y Remate quedan.
- **Metas de Caracara** (ADR-0014): las Normal ×1,025 (1076, 1023, 1023, 1023) y la final
  Exigente T48, que corre en el `canyon` propio, en 1300 (antes 1250).
- **Letras de pista** regeneradas (`pnpm content:track-demands -- --ruleset v5`): cambian
  `overlook` (Téc D → E), `ridge` (Téc C → D, sin Res), `breakaway` (Res D → E) y `circuit`
  (Téc D → E).

Barandas v5 (`pnpm balance:barandas -- --ruleset v5 --skip-b8`), 1600 carreras por celda:

| Baranda | Antes (5ad1f7c)             | Después                         |
| ------- | --------------------------- | ------------------------------- |
| B1      | FALLA 10,9-53,6 %           | FRÁGIL 14,2-39,8 % (ADR-0034)   |
| B2      | FRÁGIL, casas mín. 1        | PASA, casas mín. 2              |
| B3      | FALLA, Punta 600 v3a 21,0 % | FRÁGIL, Remate 750 v3a 22,2 %   |
| B4      | PASA 76,5 %, brecha 8,6     | FRÁGIL 74,2 %, brecha 9,2 / 8,9 |
| B5      | FALLA, margen −2,5 m        | PASA, margen 1,8 m              |
| B6      | PASA 0,92                   | PASA 0,92                       |
| B7      | PASA 1,68 × v2              | PASA 1,66 × v2                  |
| E1      | PASA 70,5-81,6 %            | FRÁGIL 75,6-82,8 %              |

Las siete celdas de B1 que quedan miden entre 14,2 y 14,8 %, con un intervalo de Wilson de
±1,7 puntos: Punta `ridge` 300 y `crossing` 600, Remate `breakaway` 300-600 y `canyon` 750.
Mover una pista para levantarlas tira otras (p17 a p19). Con ADR-0034 cuentan como frágiles: su
intervalo alcanza el 15 %.
