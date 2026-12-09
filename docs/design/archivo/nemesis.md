# La Némesis, archivada (dueño, 2026-12-09)

El dueño puso la Némesis en pausa: «Poner la Nemesis en PAUSA. Sacarla de las temporadas, y archivar
la idea» (F-5, ADR-0028). Este archivo guarda qué era, cómo funcionaba, qué se midió y cómo volver a
meterla. No es una decisión de borrarla: el mecanismo queda en el motor y la v3 y la v4 la siguen
corriendo igual.

## Qué era

La rival que se arma sobre la jugadora. En el código es la rival espejo (`SeasonGoal.mirrorRival`,
`mirrorOf` en `packages/sim/src/race/field.ts`, corredora `MIRROR_RUNNER_ID = "mirror"`); en
pantalla se llama Gerifalte, nunca «Némesis», por la patente del Nemesis System
(`docs/design/temporada-v3.md`, T20).

- Nació en la Copa de Exigente (ADR-0012, decisión 3): una rival que sigue el nivel del jugador
  para que la Exigente no se gane solo con stats.
- ADR-0019 la llevó a la última meta de cada temporada, en Normal (suave) y en Exigente.
- `docs/design/sr-temporadas.md` la puso en las temporadas de las ex SR (Lanaria a Mixta).

## Cómo se arma

Su total de stats es un piso (el total medio del campo rival en esa semana × `floorPm`) más una parte
(`excessPm`) de lo que la jugadora tiene por encima de ese piso (`field.ts:349-353`),
con las letras de la jugadora. `mirrorRival` acepta `true` (los números del ruleset: piso 950 ‰,
excedente 800 ‰, `rulesets/v3/constants.ts:807`) o `{ floorPm, excessPm }` por meta.

Valores en la v4 (`packages/content/calendars/v4.json`), 27 metas:

| Modo     | Dónde                                                                 | Piso / excedente (‰)      |
| -------- | --------------------------------------------------------------------- | ------------------------- |
| Normal   | última meta de las diez                                               | 950 / 500 (Caracara 300)  |
| Exigente | final de Peregrina                                                    | 1000 / 1000 (clon exacto) |
| Exigente | Lanaria y Alcotana (final); Primilla, Chimanga, Azora y Mixta (final) | 950 / 1000                |
| Exigente | resto de las penúltimas y finales (Cernícala, Caracara, Eleonora…)    | `true` (950 / 800)        |

## Por qué se pausó

Medido en playtests de la v4 (2026-12-09, política atenta, 150 temporadas por Falconess):

- En Exigente la escalera S10-S40 pasa ~100 % en las diez; toda la dificultad está en la final, que
  se gana entre 59 % (Azora) y 95 % (Caracara).
- Con piso y excedente 1000 (clon de la jugadora) la final es una moneda: entrenar más no cambia nada (×1,0 y ×1,2 dan lo
  mismo en la temporada de Peregrina del dueño, semilla 395824), porque la rival crece igual.
- Una Némesis que copia el 100 % del excedente decide sola la Exigente: bajar el campo de las otras
  metas hasta × 0,75 no movía a Eleonora de 68 % (lección del 2026-12-09 en `CLAUDE.md`).
- La reestructuración (ADR-0028) pone el peso en las habilidades: una rival que copia stats no
  premia el build, y copiar habilidades compradas lo empeoraría.

## Qué cambió en la v5 (F-5)

- `calendars/v5.json` no tiene ningún `mirrorRival`: ninguna meta de ningún modo la trae. Lo vigila
  `packages/sim/src/season/v5.test.ts` («has no Némesis», «runs an Exigente final without the
  mirror rival»).
- No se tocó el motor ni el esquema: `mirrorRival`, `mirrorOf` y los números del ruleset siguen,
  y la v3 y la v4 dan lo mismo byte a byte (B8).
- No se recalibró: sin la Némesis la final de Exigente de la v5 es más fácil. La v5 se calibra una
  sola vez, con las habilidades nuevas (ADR-0028, Consecuencias).

## Cómo volver a meterla

1. Agregar `mirrorRival` a las metas que la quieran en el calendario del ruleset nuevo (no en uno
   existente): la tabla de arriba es el punto de partida.
2. Decidir antes qué copia: stats con piso y excedente, ¿y las habilidades? Si copia el build, el
   pilar de habilidades pierde peso; si no copia, el build le gana.
3. Evitar el clon exacto (piso y excedente 1000): con eso la final no se entrena.
4. Medir E1 y B4 con `pnpm balance:barandas` en las dos bases, y la final sola con la misma
   política, semillas y cajas que el arnés.
