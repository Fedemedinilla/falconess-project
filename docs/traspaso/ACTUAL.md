# Traspaso: F-9c, F-10.0 a F-10.2 y las posiciones P1-P2 (2026-12-17)

Sigue a `docs/traspaso/2026-12-13-f8c-f9.md`. Cubre de #150 a #156: F-9c (pistas, vínculo y nota),
el arranque de F-10 (barandas por ruleset, Salida limpia, las ventanas de las patadas) y los dos
primeros pasos de la revisión de posiciones (campo mezclado y contención). Se escribió sobre
`playtest-ui` en `68b4e92`, en la tanda nocturna del 2026-12-17. Solo cambia documentación.

## Objetivo

Calibrar la v5 hasta poder activarla (F-10): que cada habilidad valga lo que cuesta y que cada
posición corra como su nombre dice. La v4 queda intacta byte a byte y sigue siendo la activa.

## Estado

**Hecho y mergeado** (los siete con la etiqueta `balance`, salvo #152, que no mueve números):

| PR                    | Qué                                                                | Merge     |
| --------------------- | ------------------------------------------------------------------ | --------- |
| falconess-project#147 | F-9b.2: las ocho doradas de la v5 pasan a SR                       | `e015747` |
| falconess-project#148 | El e2e del sello mide con el marco de la tablet quieto             | `93b2e53` |
| falconess-project#149 | El traspaso anterior y `docs/design/informe-v5-kits.md`            | `5ff59dd` |
| falconess-project#150 | F-9c.1: pista de cuadrilla a 75 ‰ y dorada del vínculo a 300 ‰     | `3a15f38` |
| falconess-project#151 | F-9c.2: en la v5 la dorada vale 40 en la nota                      | `0cabde3` |
| falconess-project#152 | F-10.0: `balance:barandas -- --ruleset v5`                         | `054e8f2` |
| falconess-project#153 | F-10.1: Salida limpia ≈1 m y Largada de rayo ≈2,3 m en la v5       | `fd0a84b` |
| falconess-project#154 | F-10.2: Escapada final en la mitad de adelante, Salida del pelotón | `272dd7a` |
| falconess-project#155 | F-10.P1: el campo de una meta v5 corre todas las posiciones        | `852cecc` |
| falconess-project#156 | F-10.P2: contención antes de la ventana y ahorro de físico         | `68b4e92` |
| roadmap-2026#57       | Mapa: F-9 (`reest-16`) en verde y F-10 (`reest-17`) en curso       | `bbc530f` |

Con #151, F-9 quedó completo. La CI de `playtest-ui` en `68b4e92` está en verde: `demo`, `ci` y
`balance` (corridas 49868939079, 49868939049 y 49868939083, las tres `success`).

**Qué quedó en el código:**

- **F-9c.1 (#150):** `crewHint.chancePm` 75 y `bondGoldPm` 300 en
  `packages/sim/src/rulesets/v5/constants.ts:84-85`. Una dorada de 160 cuesta 112 al llegar el
  vínculo. Las pistas de cuadrilla bajan de 6,2-7,0 a 3,2-3,8 por temporada.
- **F-9c.2 (#151):** `scorePerGold: 40` en `rulesets/v5/constants.ts:129`, y `skillScore` en
  `packages/sim/src/season/grade.ts:25`. La v1 a la v4 siguen contando 20 cada habilidad. A o
  mejor sube entre 2 y 6 puntos, y el ≥ B no se mueve.
- **F-10.0 (#152):** `measuredRuleset` y `rulesetLabelSuffix` en
  `apps/cli/src/balance/barandas.ts:204` y `:217`. La v1, la v2 y uno desconocido salen con código
  2. Sin la bandera se mide la v4, y la CI sigue midiendo la v4.
- **F-10.1 (#153):** la v5 retira `clean-start` (`rulesets/v5/constants.ts:76`) y corre
  `clean-start-v5` (accel 0,05 por 30 ticks, precio 100). La dorada `clean-start-gold` (0,1 por
  35 ticks) va sobre ella. Valor medido: +1,02 m la blanca y +2,28 m la dorada; antes eran +5,4 y
  +11,7 m. La brecha de B4 en la v5 bajó de 8,2 a 3,6.
- **F-10.2 (#154):** `lead-kick` y su dorada van a `positionRange` 0-0,5
  (`packages/content/skills/lead-kick.json:12`), los puestos 1-4 de 8. `stalk-break` y su dorada
  pasan de aceleración a velocidad 0,6 / 1,2 en 0,6-1,0 (`stalk-break.json:12`), los puestos 6-8,
  sin pisarse con Salto de acecho (0,3-0,7).
- **F-10.P1 (#155):** `positions.mixedField` en `rulesets/v5/constants.ts:175`, leído en
  `packages/sim/src/race/field.ts:178`. En 8 quedan dos de cada posición. Las rivales sortean el
  cupo con su propio `Rng(${raceSeed}/positions)` (`field.ts:124`), así que ningún sorteo de
  `/field` se mueve.
- **F-10.P2 (#156):** `positions.hold` en `rulesets/v5/constants.ts:178`: `cruisePm` 915, `hpPm`
  600 y `windowLoPm` 0 / 142 / 428 / 714. La regla está en `holdsBack`
  (`packages/sim/src/race/engine.ts:1093`): antes de `finalStart`, la que va por delante de su
  ventana corre al 91,5 %, no quiere boost y gasta el 60 % del físico. La Punta nunca se contiene,
  y en un empate (la largada) nadie.
- La v5 sigue sin activarse: `CURRENT_RULESET` es la v4 (`packages/sim/src/rulesets/index.ts:121`).

**En curso esta noche (otros hilos, no en este PR):**

- F-10.P3, ritmo por tramo y Agilidad 600 antes de la final, test primero y PR desde `68b4e92`.
- F-10.P4, Técnica en el remate, en una rama local sin PR hasta que se mergee P3.
- Las tildes de `docs/ROADMAP.md` y el perfil de velocidad del motor (issue #14, B7).

**En pausa:**

- F-10.3, las devoluciones. La rama `claude/f10-3-devoluciones-1797306683` está pusheada en
  `bedf729`, con solo el test rojo de Suspensión. Federico la pausó el 2026-12-15 para revisar las
  posiciones, y se retoma cuando él lo diga, con las tres decisiones de abajo.

**No empezado:** F-10.4 a F-10.9 del [plan de F-10](https://claude.ai/artifact/Gyk7HmDTvC59LvRvwnPVo4),
entre ellos las metas de la v5 (F-10.5 y F-10.6) y la activación.

## Decisiones

Del traspaso anterior, que siguen valiendo:

1. **El plan de F-9** (dueño, 2026-12-12; doc https://claude.ai/artifact/8FBDtNfa6VLo4bS31osh9y)
   salió con las seis opciones recomendadas: precios por escalones; medir los puntos antes de
   tocarlos; la pista de cuadrilla más rara y el vínculo más caro; las doradas en SR; en la nota,
   20 la blanca y 40 la dorada; el corte F-9a → F-9b → F-9b.2 → F-9c.
2. **Los precios de la v5 viven en su propia tabla** (dueño, 2026-12-12): `WORKSHOP.skillPrices`,
   que `skillCost` lee antes que el `cost` (`packages/sim/src/season/workshop.ts:81`). ADR-0028 §9.
3. **El informe de F-8c va en el cuerpo del PR** (dueño, 2026-12-12) y entró con #149.
4. **El e2e frágil no se saltea ni se desactiva** (dueño, 2026-12-12): primero se mide la causa.
5. Siguen las reglas: la etiqueta `balance` en todo PR que toque sim, schema o rulesets, un máximo
   de 20 archivos por PR y un parte por PR.

Nuevas desde el 13/12:

6. **El plan de F-9c** (Federico, 2026-12-13; doc https://claude.ai/artifact/F9eE9oeB9beXgzhorAK5jP):
   las opciones recomendadas, en dos PR (#150 y #151), y «Nota», opción A.
7. **El plan de F-10** (Federico, 2026-12-14; doc https://claude.ai/artifact/Gyk7HmDTvC59LvRvwnPVo4):
   diez PR de a uno contra `playtest-ui`, el siguiente recién con el anterior mergeado. Cada PR de
   balance lleva una card corta antes, la etiqueta `balance` y el diff de `sim:batch` en el
   cuerpo. «Largada de rayo» y «Salida limpia» primero.
8. **F-10.1, opción A** (Federico, 2026-12-14): Salida limpia al valor de una blanca y su dorada al
   de una dorada, con `clean-start-v5` propia, porque la v4 también vende `clean-start`.
9. **F-10.2, dos cards** (Federico, 2026-12-15): «Como las otras patadas», y después la ventana
   0,6-1,0 para Salida del pelotón, para no compartir el 5.º puesto con Salto de acecho.
10. **F-10.3, las tres recomendadas** (Federico, 2026-12-15): Ahorro de cola y Cola de reserva al
    final con 13 y 30; Zancada a velocidad 1,0 y su heredada a 0,6; Suspensión al final con 20 y su
    heredada con 12. Quedan en pausa con F-10.3.
11. **Posiciones, opción C** (Federico, 2026-12-15; informe
    https://claude.ai/artifact/1Qki7zxy258GxoniA3boTq): cuatro PR, P1 a P4, antes de retomar
    F-10.3. Después se vuelven a medir F-10.1 y F-10.2.
12. **F-10.P1, «Ala según el cupo»** (Federico, 2026-12-15). ADR-0029.
13. **Que B4 v5 falle después de P1 es lo esperado** hasta P2-P4 (Federico, vía el Manager,
    2026-12-16).
14. **F-10.P2, «Como el prototipo: 91,5 % y 60 %»** (Federico, 2026-12-16). ADR-0029 §P2.
15. Peregrina sale en 100 % en E1 de la v5 porque su final Exigente (T48) no tiene `mirrorRival`:
    F-5 sacó la Némesis de `calendars/v5.json`, y en `calendars/v4.json:69` está. Se arregla en
    F-10.6, con sus metas. No es una decisión nueva: es el diagnóstico que se repite en cada parte.

Decisiones que llegaron del Manager:

- En la pregunta del plan de P3 se decidió por: ritmo por tramo + Agilidad 600 hasta la final (Federico, vía el Manager, 17/12/2026).
- En la pregunta de si P2 va solo o con P3 se decidió por: P2 solo, P3 enseguida (Federico, vía el Manager, 17/12/2026).
- En la pregunta de B7 se decidió por: medirlo como razón contra la v2, con su ADR; la optimización queda para después (Federico, vía el Manager, 17/12/2026). Hecho en ADR-0030 (umbral 1,75).
- En la pregunta de la Zancada se decidió por: 1,2 (Federico, vía el Manager, 19/12/2026).
- En la pregunta del Remate se decidió por: la opción 1, ya mergeada en #166 (Federico, vía el Manager, 19/12/2026).
- En la pregunta de F-10.4 se decidió por: hacerla como estaba, ya mergeada en #168 (Federico, vía el Manager, 19/12/2026).
- En la pregunta del kit de las rivales se decidió por: sin doradas, como la jugadora, ya mergeada en #170 (Federico, vía el Manager, 19/12/2026).
- En la pregunta del rojo de B7 se decidió por: relanzarlo una vez y hacer B7 más estable, sin tocar el tope (Federico, vía el Manager, 19/12/2026). Hecho en ADR-0031 (factor por CPU, elegido por Federico en el hilo el 19/12/2026).

## Archivos tocados

Por este PR, solo `docs/traspaso/2026-12-17-f9c-f10-p2.md` y `docs/traspaso/ACTUAL.md`. Por la
serie que cubre:

- **#150:** `rulesets/v5/constants.ts`, `kit.test.ts`, `docs/formulas.md`.
- **#151:** `rulesets/v5/constants.ts`, `season/grade.ts`, `apps/cli/src/season-batch.ts`,
  `apps/cli/src/batch/execute.ts`, `prices.test.ts`, ADR-0028 §9, `docs/formulas.md`.
- **#152:** `apps/cli/src/balance/barandas.ts`, `measured-ruleset.test.ts`, `docs/commands.md`.
- **#153:** `clean-start-v5.json` y `clean-start-gold.json`, los kits de Peregrina, Alcotana y
  Chimanga, las pistas de Koryu, Steinhaus y Boneyard, `rulesets/v5/constants.ts`, los textos es y
  en, `salida-limpia.test.ts`, ADR-0028 §9 y `docs/formulas.md`.
- **#154:** `lead-kick`, `lead-kick-gold`, `stalk-break` y `stalk-break-gold`, sus briefs,
  `patadas-v5.test.ts` y ADR-0028 §9.
- **#155:** `race/field.ts`, `goalRaceSetup`, `rulesets/v5/constants.ts`, `mixed-field.test.ts`,
  ADR-0029 y `docs/formulas.md`.
- **#156:** `race/engine.ts`, `rulesets/v5/constants.ts`, `hold.test.ts`, ADR-0029 §P2 y
  `docs/formulas.md`.

## Verificación

Lo de cada PR sale de su cuerpo y se corrió en la misma máquina antes y después. Los crudos están
en project-files: `f9c1-pistas/`, `f9c2-nota/`, `f10-1-salida-limpia/`, `f10-2-ventanas/`,
`f10-p1-campo/` y `f10-p2-contencion/`.

| PR   | Comando                                  | Resultado                                                   |
| ---- | ---------------------------------------- | ----------------------------------------------------------- |
| #150 | `pnpm test`; `season-batch` v1-v4        | 2213 pasan; v1-v4 iguales byte a byte                       |
| #151 | `pnpm test`; `season-batch` v1-v4        | 2215 pasan; v1-v4 iguales; en la v5 cambia solo la nota     |
| #152 | `pnpm test`; `barandas -- --ruleset v2`  | 2219 pasan; sale con rc=2                                   |
| #153 | `pnpm test`; barandas v5                 | 2224 pasan; B4 PASA, brecha 8,2 → 3,6                       |
| #154 | `pnpm test`; barandas v5                 | 2227 pasan; B4 PASA, brecha 4,1                             |
| #155 | `pnpm test`; barandas v5; `sim:batch` v5 | 2233 pasan; B4 FALLA (17,7); solo S7 se mueve               |
| #156 | `pnpm test`; barandas v5; `sim:batch` v5 | 2235 pasan; B4 PASA (6,8); fallan B1, B2, B3 y B5; S1 falla |

En todos, `pnpm typecheck` y `pnpm lint` dan 0 errores, con los 17 avisos y 4 infos de siempre, y
B8 da 0 bytes. Desde #155 las sesiones usan Node 22.24.0, el de `.nvmrc`, verificado por SHA256.

Para este traspaso: los merges y los SHA se leyeron con `gh api repos/…/pulls/<n>` (los diez con
`merged: true`), la CI de `68b4e92` con `gh api repos/…/actions/runs?branch=playtest-ui`, y cada
`ruta:línea` con `grep -n` sobre `68b4e92`.

## Barandas de la v5 hoy (`68b4e92`)

Es la foto que P3 tiene que mover. Sale de #156:

| Baranda | Estado                 | Por qué                                                   |
| ------- | ---------------------- | --------------------------------------------------------- |
| B1-B3   | FALLA                  | la Punta nunca se contiene y gana el 26 % en campo parejo |
| B4      | PASA, brecha 6,8 / 7,6 | la contención ordenó las posiciones                       |
| B5      | FALLA, margen −5,5 m   | lo mismo que B1-B3                                        |
| B6, B8  | PASA                   |                                                           |
| B7      | FALLA 5,83 ms          | ruido de la máquina: en el mismo proceso el p95 es igual  |
| E1      | FALLA, Peregrina 100 % | su final Exigente de la v5 no tiene Némesis (F-10.6)      |

La CI de `balance` mide la v4, que no cambia, así que sigue en verde.

## Mapa del roadmap

[Mapa de falconess-project](https://claude.ai/artifact/MNJKDabwvNj1RKqW2jGMWN), en
`roadmap-2026/mapas/falconess-project/`. Desde roadmap-2026#57, `reest-16` (F-9) está en verde y
`reest-17` (F-10) en curso. Este PR no mueve ningún paso: `reest-17` queda en violeta hasta que
F-10 termine.

## Próximos pasos

1. **Mergear este traspaso.** Listo cuando está en `playtest-ui`.
2. **F-10.P3**, ritmo por tramo y Agilidad 600 antes de la final. Listo cuando está mergeado, con
   barandas v5 y B5 en el parte. Si B5 cae fuerte, el PR no se abre y los números van al parte.
3. **F-10.P4**, Técnica en el remate. Se abre recién con P3 mergeado. Listo cuando está mergeado.
4. **Volver a medir F-10.1 y F-10.2** sobre P1-P4. Listo cuando el valor en metros de cada
   habilidad sigue en la mitad o el doble de su referencia.
5. **Retomar F-10.3** cuando Federico lo diga, con la decisión 10. Listo cuando está mergeado.
6. **F-10.4 a F-10.9** según el plan, con F-10.6 arreglando la final de Peregrina. Listo cuando E1
   pasa en la v5 y la v5 se activa.

## Riesgos y dudas

- En el prototipo de P3, B5 cae fuerte (Agilidad +100 = 11-24 m, margen −31). La mezcla 50/50
  medida en la rama local `wip-p3-mix` da −16. Federico eligió Agilidad 600, y la regla de la
  noche es no abrir el PR si B5 cae fuerte.
- Con P2 sola, la Punta gana el 26 % en campo parejo y la Remate el 5 %. Si P3 se demora, la v5
  queda así; no se juega porque no está activa.
- B7 local se mueve entre 3,9 y 10,3 ms según la carga del contenedor, sin cambios en el motor. La
  medida que vale es la de la CI, y ahí es solo informativa (ADR-0023).
- Siguen los dos nits del sim-reviewer en #146: `bots.ts:82` y `play.ts:74` leen el `cost` crudo.
- La free race (v4) puede mostrar habilidades solo de la v5 (`race-view/src/field.ts:74`). Viene de
  antes de F-10 y no cambió.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Los números de barandas, `sim:batch` y `season-batch` de cada PR: salen de sus
  cuerpos, no los volví a correr para este traspaso.
- [SIN VERIFICAR] `bots.ts:82`, `play.ts:74` y `race-view/src/field.ts:74`: las líneas vienen del
  traspaso anterior y de #154, no las volví a mirar.
- [SIN VERIFICAR] El estado de P3, P4 y las otras tareas de esta noche: los llevan otros hilos.
