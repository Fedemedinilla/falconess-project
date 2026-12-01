# ADR-0019 · Metas de farmeo y la Nemesis en las tres temporadas

- **Estado:** aceptada por el dueño (decisiones del 2026-11-30 en
  `docs/design/temporada-de-farmeo.md` §1; «Empieza» el mismo día).
- **Alcance:** las metas de la temporada v3 de las tres principales (`packages/content/calendars/v3.json`)
  y la rival espejo por meta (`SeasonGoal.mirrorRival`). v1 y v2 no cambian (B8).
- **Reemplaza:** de ADR-0014, las metas de Peregrina armadas sobre su historia; de ADR-0015, Milana y
  el campo de fondistas en la temporada (el mecanismo `namedRival` y `field` queda, sin uso en las
  temporadas); de ADR-0012, la final de Exigente de Cernícala en milla.
- **Relacionadas:** `docs/design/flujo-de-juego.md` (la temporada de una principal es la fábrica de
  cajas negras), ADR-0010 (barandas), ADR-0012 (la rival espejo).

## Contexto

El dueño cambió el rumbo del juego (2026-11-30): la temporada de una principal se juega muchas
veces para farmear cajas negras, y esas cajas crían a las Falconess del jugador para el PvP. Una meta
fuera de la especialidad de la principal rompe el farmeo: la final Larga de Peregrina obligaba a
subirle Resistencia a quien farmeaba una sprinter. La historia (Milana, la Larga) pasa al modo
historia de Peregrina.

## Decisión

1. **Ninguna meta en una distancia donde la principal tiene C.** Puede haber metas fuera de su
   especialidad, nunca en la contraria. Lo prueba `packages/content/src/calendar.test.ts`.
2. **Cada temporada termina en su especialidad:** Peregrina en Sprint, Cernícala en Media, Caracara en
   Larga, en las dos dificultades.
   - Peregrina: una milla (Mirador, semana 40) y la final en el Sprint (semana 48). La Travesía sale.
   - Cernícala, Exigente: la final pasa de la Escalera (milla) a la Pista de saltos (media), con
     `fieldPm` 1050 (Medida).
3. **La Nemesis en las tres temporadas.** «Nemesis» es el nombre interno de la rival que se arma sobre
   la jugadora (ADR-0012, decisión 3); en pantalla sigue siendo «Gerifalte», por la patente del
   «Nemesis System» (ADR-0012; `docs/design/temporada-v3.md`, T20). Corre en la última meta de cada
   temporada:
   - en Exigente, con los números del ruleset (`mirrorRival: true`: el piso × 0,95 y el 80 % del
     excedente), como hasta ahora en la Copa;
   - en Normal, más suave: la meta trae sus propios números (`mirrorRival: { floorPm: 950, excessPm: 500 }`);
   - la final de Exigente de Peregrina la trae más fuerte (`excessPm: 900`), porque es la única que
     corre la final en su mejor distancia contra una rival con sus mismas letras (Medida).
4. **`SeasonGoal.mirrorRival` acepta `true` o `{ floorPm, excessPm }`** (`packages/schema/src/falconess.ts`).
   Es aditivo: ningún campo se renombra y `true` se lee como antes. `mirrorOf` lo resuelve
   (`packages/sim/src/race/field.ts`).
5. **Las escenas de la final de Peregrina** (`peregrina-long`, `peregrina-long-won`,
   `peregrina-long-lost`) y la de la semana 44 (`peregrina-tiresome`) hablan de Milana y la Larga:
   **quedan para su modo historia** (dueño, 2026-12-01). Una escena puede decir `inSeason: false`
   (`packages/schema/src/story.ts`) y la temporada no la juega (`dueScenes`,
   `apps/web/src/mobile/flow/scenes.ts`). Los archivos no se borran.

## Medida

`pnpm balance:barandas`, bases v3a y v3b, 1000 temporadas por Falconess y base.

**Primera propuesta** (Peregrina: final Sprint con la Nemesis del ruleset; Cernícala: final en la
Pista de saltos; Nemesis suave en Normal): B4 pasa (78,2-84,0 %), pero E1 falla. Peregrina queda en
87,8 / 90,7 % (banda 55-85) y Cernícala en 85,0 / 84,1 %, en el borde: con la final en su
especialidad, Exigente se volvió fácil para las dos.

**La palanca, medida sola** (E1 de cada Falconess con la misma política, semillas y cajas que el
arnés, cambiando un número de su última meta):

| Peregrina                                               | v3a                      | v3b                      |
| ------------------------------------------------------- | ------------------------ | ------------------------ |
| `fieldPm` de la final 1000 / 1050 / 1100                | 87,8 / 87,4 / 87,5 %     | 90,6 / 90,5 / 89,6 %     |
| `fieldPm` de las cuatro G2 previas 900 / 950 / 1000     | 87,4 / 86,1 / 83,6 %     | 89,8 / 88,3 / 85,3 %     |
| excedente de la Nemesis en la final 900 / 1000 / 1100 ‰ | **80,9** / 65,9 / 56,7 % | **80,2** / 66,2 / 58,5 % |

| Cernícala, `fieldPm` de la final | v3a                      | v3b                      |
| -------------------------------- | ------------------------ | ------------------------ |
| 950 / 1000 / 1050                | 86,7 / 85,0 / **80,3** % | 86,6 / 84,1 / **79,2** % |

A su nivel, el campo no frena a Peregrina en un Sprint: lo que la desafía es la Nemesis. Con 900 ‰
queda pareja con las otras dos.

**Final** (`--label metas2`):

| Baranda        | Resultado                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| B1, B5, B6, B8 | pasan, sin cambios                                                                                                        |
| B2, B3         | frágiles, como antes                                                                                                      |
| B4             | pasa: Peregrina 81,3 / 79,5 %, Cernícala 84,0 / 82,2 %, Caracara 79,9 / 78,2 %; brecha 4,1 / 4,0 puntos (antes 3,4 / 6,2) |
| B7             | falla como antes (issue #14): p95 6,77 ms                                                                                 |
| E1             | **pasa:** Peregrina 80,9 / 80,2 %, Cernícala 80,3 / 79,2 %, Caracara 80,1 / 78,6 % (antes Peregrina 64,9 / 64,2 %)        |

## Consecuencias

- Las partidas sembradas de los e2e (`apps/web/e2e/saves/`) que llegan a la semana 48 de Peregrina se
  regeneran con `WRITE_SAVES=1 pnpm vitest run --project web-flow scripts/e2e-saves.test.ts`.
- Una temporada v3 grabada antes de este cambio se reproduce con las metas nuevas: puede terminar
  distinto en sus metas finales (las temporadas v3 ya cambiaron de metas antes, en ADR-0014 y
  ADR-0015).
