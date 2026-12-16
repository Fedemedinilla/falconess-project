# ADR-0029 · La v5: el campo de una meta corre todas las posiciones

- **Estado:** aceptada por el dueño (2026-12-15). En el informe «Posiciones en la v5: medición y
  opciones» eligió la opción C (tarjeta, 23:38), y para este primer paso eligió «Ala según el
  cupo» (tarjeta del plan de F-10.P1, 23:39).
- **Alcance:** F-10.P1, el primero de los cuatro pasos de la opción C. Solo el campo de rivales de
  la v5. La contención, el ahorro de físico, el ritmo por tramo y la Técnica en el remate son
  F-10.P2 a P4, con su plan y su ADR (o su sección acá).
- **Relacionadas:** ADR-0008 (alas y posición), ADR-0011 (alas neutras desde la v3), ADR-0012 y
  ADR-0015 (Némesis y rivales con nombre), ADR-0028 (la v5). Plan F-10.

## Contexto

`generateField` (`packages/sim/src/race/field.ts`, `docs/race-engine.md` 21.1) sortea el bastidor
de cada rival entre los genéricos de la clase de PW de la jugadora (`rivalPool`), y la rival corre
en la posición por defecto de su estilo. Desde la v3 todas las alas corren con el perfil neutro
(`packages/sim/src/race/entry.ts:156-172`), así que la clase de PW ya no iguala nada en la carrera:
solo decide la posición de las siete rivales. Medido en la v5 (272dd7a): Peregrina, Lanaria,
Azora, Cernícala y Primilla corren contra 7 rivales de su misma posición, y las de Pelotón contra
3,4. Una Remate entre siete Remates va adelante por descarte.

## Decisión

1. **Perilla nueva `Ruleset.positions.mixedField`** (`rulesets/v5/constants.ts`, `POSITIONS`).
   Ausente en la v1 a la v4, que quedan igual byte a byte.
2. **Cupo por posición.** Las posiciones del campo van en ronda (Punta, Pelotón, Acecho, Remate y
   otra vez) hasta `n`. Se sacan una vez la de la jugadora y la de cada rival fija, y el resto se
   mezcla con su propio `Rng(`${raceSeed}/positions`)`. En un campo de 8 hay dos de cada posición,
   la jugadora incluida.
3. **Ala según el cupo.** Cada rival sortea su bastidor, con el mismo único `nextInt` de hoy,
   entre los genéricos cuyo estilo corre esa posición por defecto (orden por id, sin banda de PW).
   Alas y posición coinciden, como hasta ahora, y la letra A sigue en la posición de su ala.
4. **Rivales fijas.** La Némesis corre en la posición de la jugadora y la rival con nombre en la
   suya (`fixedPositions`, armado en `goalRaceSetup`). Las dos cuentan en el cupo.
5. **Ningún sorteo de `/field` se mueve** (carril, ruido, jitters, habilidades): solo cambia de qué
   lista sale el bastidor.

## Medido

Antes 272dd7a, después 81abd59, la misma máquina.

`pnpm balance:barandas -- --ruleset v5` (bases v3a y v3b, 1000 temporadas por Falconess):

| Baranda         | Antes                  | Después                                      |
| --------------- | ---------------------- | -------------------------------------------- |
| B1 a B3, B5, B6 | FRÁGIL / PASA          | igual (no usan el campo de meta)             |
| B4              | PASA, brecha 4,1 / 3,5 | FALLA, brecha 17,7 / 17,2                    |
| B7              | PASA, 3,92 ms          | FRÁGIL, 4,10 ms (tiempo; no cambia el motor) |
| B8              | PASA, 0 bytes          | PASA, 0 bytes                                |
| E1              | FALLA, Peregrina 100 % | FALLA, Peregrina 100 %                       |

Métrica 7 de B4 (v3a): Peregrina 79,6 → 89,5, Caracara 75,9 → 83,2 y Cernícala 75,5 → 71,8. En
E1: Cernícala 70,0 → 68,1, Caracara 73,2 → 77,6 y Peregrina sigue en 100 (su final Exigente no
tiene Némesis, F-10.6).

`pnpm sim:batch -- --runs 10000 --ruleset v5`: solo cambia S7, la única que corre metas (Caracara
−3,3, Cernícala −13,3 y Peregrina +6,7 puntos, ninguna celda cambia de veredicto). S1 a S6 y S8
dan igual.

Posiciones (`medir.mts`, 100 temporadas por Falconess, al nivel de referencia, campo de 8): las
rivales quedan en 2 por posición. La jugadora gana sus metas así, antes → después: Remate 76 → 82
%, Punta 75 → 79, Pelotón 39 → 42 y Acecho 37 → 30. Las rivales ganan Remate 3 → 7, Punta 7 → 7,
Pelotón 6 → 5 y Acecho 9 → 4. En un campo parejo de posiciones la Remate y la Punta ganan más que
el Pelotón y el Acecho, y eso es lo que mueve a Peregrina para arriba y a Cernícala para abajo.
La opción C lo corrige con la contención y el ritmo por tramo (P2 y P3).

## Consecuencias

- La posición de la jugadora ya no gana por descarte en las metas. El resto de la opción C
  (contención y ahorro, ritmo por tramo, Técnica en el remate) es lo que hace que cada una se
  quede en su ventana. Este paso solo no la mueve: la Remate jugadora va 1.ª al cerrar el medio en
  el 69 % de sus metas (antes 66 %).
- B4 de la v5 falla mientras no entren P2 a P4. La v5 no está activa (`CURRENT_RULESET` es la v4),
  y las metas se recalibran después (F-10.5 y F-10.6), con las posiciones ya arregladas.
- F-10.1 y F-10.2 se vuelven a medir después de P4, y recién ahí sigue F-10.3.
