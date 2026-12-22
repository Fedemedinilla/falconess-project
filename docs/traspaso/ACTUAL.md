# Traspaso: F-10.P3 a F-10.5, F-10.3 y la baranda B7 (2026-12-19)

Sigue a `docs/traspaso/2026-12-17-f9c-f10-p2.md`. Cubre de #157 a #172:

- el perfil de velocidad del motor y las dos ADR de B7 (0030 y 0031);
- las posiciones P3 a P5;
- F-10.3, las devoluciones;
- F-10.4, el precio en la CLI y los bots;
- F-10.5, el kit de las rivales;
- los PR del ROADMAP y del mapa.

Se escribió sobre `playtest-ui` en `862f647`. Solo cambia documentación.

## Objetivo

Calibrar la v5 hasta poder activarla (F-10): que cada habilidad valga lo que cuesta, que cada
posición corra como su nombre dice y que las metas den E1 y B4 en verde. La v4 queda intacta byte a
byte y sigue siendo la activa (`CURRENT_RULESET`, `packages/sim/src/rulesets/index.ts:122`).

## Estado

**Hecho y mergeado.** Los de balance llevan la etiqueta `balance`.

| PR                    | Qué                                                                   | Merge     |
| --------------------- | --------------------------------------------------------------------- | --------- |
| falconess-project#157 | ROADMAP: F-8 y F-9 en verde, F-10 con sus subpasos                    | `13e210b` |
| falconess-project#158 | Traspaso anterior (#150 a #156)                                       | `150ab1a` |
| falconess-project#159 | Perfil de velocidad del motor (B7, issue #14)                         | `67023c8` |
| falconess-project#160 | B7 mide la razón p50 contra la v2, tope 1,75 (ADR-0030)               | `6f472a5` |
| falconess-project#161 | F-10.P3: ritmo por posición y tramo («solo ritmo»)                    | `07d223a` |
| falconess-project#162 | F-10.P4: la Técnica sobre su media empuja al Acecho y al Remate       | `07f577b` |
| falconess-project#163 | F-10.3: devoluciones al final y Zancada más rápida                    | `718d3d6` |
| falconess-project#164 | ROADMAP: P3, P4 y F-10.3 hechos                                       | `d675cc3` |
| falconess-project#165 | F-10.3: Zancada carroñera a velocidad 1,2                             | `c783578` |
| falconess-project#166 | F-10.P5: la contención crece con la ventaja sobre la ventana          | `0e32fcd` |
| falconess-project#167 | ROADMAP: F-10.P5 hecho                                                | `d3f4a72` |
| falconess-project#168 | F-10.4: la CLI y el bot de los walks muestran el precio de la v5      | `56febb3` |
| falconess-project#169 | ROADMAP: F-10.4 hecho                                                 | `9b9f8e4` |
| falconess-project#170 | F-10.5: las rivales sortean un kit de lo que se dispara en su carrera | `20e35a7` |
| falconess-project#171 | ROADMAP: F-10.5 hecho                                                 | `8bcdbc0` |
| falconess-project#172 | B7 divide cada corrida por el factor de la CPU (ADR-0031)             | `862f647` |
| roadmap-2026#82       | Mapa: `reest-17` con P3, P4 y F-10.3                                  | `600774d` |
| roadmap-2026#83       | Mapa: F-10.P5                                                         | `cc86e8e` |
| roadmap-2026#84       | Mapa: F-10.4                                                          | `753cfa5` |
| roadmap-2026#87       | Mapa: F-10.5 (`reest-11`) en verde                                    | `0865021` |

La CI de `playtest-ui` en `862f647` está en verde, con las barandas completas incluidas: `ci`
(50433674830) y `balance` (50433674794), las dos `success`.

**Qué quedó en el código:**

- **F-10.P3 (#161):** `pacePm` en `packages/sim/src/rulesets/v5/constants.ts:216`. Es el ritmo
  de cada posición en el arranque, el medio y la final. La Punta sale y se cae, y la Remate ahorra
  al principio y va en la final. Es la variante «solo ritmo»: la Agilidad 600 entera hundía B5
  (−31 m).
- **F-10.P4 (#162):** `techFinal` en `rulesets/v5/constants.ts:223`. En la final, la Técnica sobre
  la media de la corredora suma ritmo: 60 ‰ para el Acecho y 100 ‰ para el Remate, con
  `relMax` 400.
- **F-10.3 (#163, #165):** `closer-breath`, `closer-breath-gold`, `wind-hover-v5` (con su heredada)
  y `scavenger-stride-v5` (con su heredada) en `packages/content/skills/`. Las devoluciones pasan
  al final, y la Zancada queda a velocidad 1,2.
- **F-10.P5 (#166):** `hold` en `rulesets/v5/constants.ts:213` (`cruisePm` 935 y `depthPm` 140).
  Una corredora que va por delante de su ventana corre al 93,5 % en el borde, y 140 ‰ menos por
  cada 1000 de `posFrac` de ventaja (≈ 83,5 % una Remate que va primera).
- **F-10.4 (#168):** `skillPriceList` (`apps/cli/src/render.ts:35`) y `cheapestSkill`
  (`apps/web/src/mobile/flow/testing/bots.ts:81`) leen `skillCost`, así que muestran y compran al
  precio de la v5. En la v4 no cambia nada.
- **F-10.5 (#170):** `FIELD.rivalKit` en `rulesets/v5/constants.ts:148`, `rivalKitPools` en
  `packages/sim/src/race/field.ts:159` y `firesIn` en `packages/sim/src/race/entry.ts:86`. Cada
  rival sortea entre las blancas que se disparan para su posición y la distancia, sin doradas, con
  su propio `Rng`.
- **B7 (#160, #172):** `b7Outcome` (`apps/cli/src/balance/barandas.ts:183`) juzga la mediana de 5
  razones p50 (ruleset medido ÷ v2), con tope 1,75. `cpuFactor` (`barandas.ts:166`) divide cada
  corrida por el factor de la CPU del corredor, según `cpuFactors` en
  `apps/cli/src/balance/barandas.json:129`: 9V45 1,13, Xeon 6975P y 6973P 0,96, y cualquier otra 1.

**No empezado:**

- F-10.6, las metas. Federico ya eligió el plan: «las tres, como en la tabla», ver la decisión 20.
- F-10.7 a F-10.9 del [plan de F-10](https://claude.ai/artifact/Gyk7HmDTvC59LvRvwnPVo4), con la
  activación de la v5.
- La optimización de `runnerTick` (`docs/ROADMAP.md:140`).

## Decisiones

Las del traspaso anterior (1 a 15) siguen valiendo. Nuevas desde el 17/12:

16. **B7 como razón contra la v2, con su ADR** (Federico, 2026-12-17). Hecho en ADR-0030 con tope
    1,75. La optimización de `runnerTick` queda pendiente, con meta ≈ 1,50.
17. **F-10.P3, «solo ritmo»** (Federico, 2026-12-18). La Agilidad 600 entera quedó descartada.
18. **F-10.P5, «contención según la ventaja»** (Federico, 2026-12-18, opción 1).
19. **F-10.4 como estaba** y **F-10.5 sin doradas, como la jugadora** (Federico, cards del
    2026-12-18).
20. **F-10.6, «las tres, como en la tabla»** (Federico, card del 2026-12-19). Se sube el `fieldPm` de
    la final Exigente T48 de Peregrina (900 → 1200), Cernícala (1155 → 1200) y Caracara
    (1155 → 1250) en `calendars/v5.json`. Toca solo la Exigente, así que B4 no se mueve. E1 medido
    en `20e35a7` con 1000 temporadas por base: 81,4 / 77,2, 80,0 / 80,6 y 74,6 / 69,7. Los crudos
    están en project-files `f10-6-metas/`.
21. **B7, «factor por CPU, medir primero»** (Federico, card del 2026-12-19). Hecho en ADR-0031.
22. **B1 frágil si la celda cruza el 15 %**, con su ADR (Federico, card del 2026-12-21). Hecho en
    ADR-0034.
23. **B7 contra la v4, con tope 1,10** (Federico, card del 2026-12-21). Hecho en ADR-0035 (#196).
24. **Colección:** las tres iniciales cuentan como propias hasta que haya gacha, y el fondo de
    pantalla es una fila de la ficha con vista completa (Federico, cards del 2026-12-21, #195).
25. **Etapa 3** (Federico, cards del 2026-12-21):
    - el orden de los PR es econ:sim, inicial, gacha e historia;
    - con gacha, solo se corren las temporadas de las Falconess que tenés; el GM y la carrera de
      prueba ven a las cinco;
    - el banner de lanzamiento es parejo, sin destacada;
    - un capítulo del modo historia, al lanzamiento, son las escenas de su temporada.
26. **Paso 2, Alcotana y Eleonora** (Federico, cards del 2026-12-21):
    - Eleonora crece Resistencia 0,2 + Agilidad 0,1;
    - las dos llevan pasiva, en fichas antes del código;
    - sus metas se vuelven a medir en la v5 y entran a B4 y E1 cuando pasen;
    - la historia la escribo en borrador para que él la corrija.
27. **P3 de Agilidad:** acotar la regla al cambio de remate, con tope de 0,5 %; el resto sigue en un
    tick y no cambia ninguna carrera (Federico, card del 2026-12-22, ADR-0036).

Decisiones que llegaron del Manager:

- En la pregunta del plan de P3 se decidió por: ritmo por tramo + Agilidad 600 hasta la final (Federico, vía el Manager, 17/12/2026).
- En la pregunta de si P2 va solo o con P3 se decidió por: P2 solo, P3 enseguida (Federico, vía el Manager, 17/12/2026).
- En la pregunta de B7 se decidió por: medirlo como razón contra la v2, con su ADR; la optimización queda para después (Federico, vía el Manager, 17/12/2026).
- En la pregunta de la Zancada se decidió por: 1,2 (Federico, vía el Manager, 19/12/2026).
- En la pregunta del Remate se decidió por: la opción 1, ya mergeada en #166 (Federico, vía el Manager, 19/12/2026).
- En la pregunta de F-10.4 se decidió por: hacerla como estaba, ya mergeada en #168 (Federico, vía el Manager, 19/12/2026).
- En la pregunta del kit de las rivales se decidió por: sin doradas, como la jugadora, ya mergeada en #170 (Federico, vía el Manager, 19/12/2026).
- En la pregunta del rojo de B7 se decidió por: relanzarlo una vez y hacer B7 más estable, sin tocar el tope (Federico, vía el Manager, 19/12/2026).
- En la pregunta de cómo estabilizar B7 se decidió por: factor por CPU, medir primero (Federico, 19/12/2026).
- En la pregunta del merge de #172 se decidió por: SI, con Squash (Federico, vía el Manager, 19/12/2026).
- En la pregunta de cómo se trabaja se decidió por: tareas en secuencia, PR acumulados y revisión conjunta (Federico, vía el Manager, 20/12/2026).
- En la pregunta de la tirada y la chispa se decidió por: tirada de 1800 plumas, chispa 25, banner parejo y sorteo con la semilla de la cuenta más un contador (Federico, card del 22/12/2026).
- En la pregunta del rojo de la Agilidad (P3) se decidió por: va en un hilo aparte, no en el de la etapa 3 (Federico, vía el Manager, 22/12/2026).
- En la pregunta de cómo encadenar los PR se decidió por: no encadenar; el próximo PR se abre recién cuando el anterior está mergeado y verificado, y solo se encadena uno muy importante que haya que revisar en partes, con el porqué en el parte (Federico, vía el Manager, 22/12/2026; regla 30 de roadmap-2026/docs/manager/REGLAS.md).
- En la pregunta de qué modelo usar se decidió por: Opus 5.6 para auditorías y ampliaciones de código (Federico, vía el Manager, 22/12/2026; regla 29).

La decisión de P3 que llegó del Manager («Agilidad 600 hasta la final») no es la que entró. Con
los números de la rama, Federico eligió «solo ritmo» (decisión 17).

## Archivos tocados

Por este PR, solo `docs/traspaso/2026-12-19-f10-p3-b7.md` y `docs/traspaso/ACTUAL.md`. Por la
serie, lo principal:

- **#159:** `docs/design/perfil-velocidad-motor.md`.
- **#160 y #172:** `apps/cli/src/balance/` (`barandas.ts`, `barandas.json`, `evaluate.ts`,
  `jobs.ts`, `barandas.test.ts`), `balance-barandas.ts`, `.github/workflows/balance.yml` (#160),
  ADR-0010, ADR-0030, ADR-0031, `barandas-balance.md` y `commands.md`.
- **#161, #162 y #166:** `race/engine.ts`, `rulesets/v5/constants.ts`, sus tests, ADR-0029 y
  `docs/formulas.md`.
- **#163 y #165:** las habilidades nombradas arriba, sus textos y sus tests.
- **#168:** `render.ts`, `bots.ts`, `render.test.ts` y `bots.test.ts`.
- **#170:** `race/field.ts`, `race/entry.ts`, `rulesets/v5/constants.ts` y ADR-0028 §10.
- **#157, #164, #167, #169 y #171:** `docs/ROADMAP.md`.

## Verificación

Los números de cada PR salen de su cuerpo.

| PR   | `pnpm test` | Barandas v5 (cambio que importa)                                 |
| ---- | ----------- | ---------------------------------------------------------------- |
| #161 | 2238 pasan  | B5 −5,5 → −4,3 m; B4 FRÁGIL 9,9 / 9,3; E1 Cernícala 85,9         |
| #162 | 2246 pasan  | B5 −4,2 m; E1 Cernícala 84,8                                     |
| #163 | 2247 pasan  | B4 FRÁGIL 9,6 / 8,9; E1 Cernícala 85,6                           |
| #165 | 2249 pasan  | sin cambios de veredicto; B7 1,66 × v2                           |
| #166 | 2251 pasan  | B4 cota 74,6 %; B5 −4,7 m; E1 Peregrina 98,9                     |
| #168 | 2255 pasan  | no toca el motor; Remate del dueño 23,1 %, igual byte a byte     |
| #170 | 2260 pasan  | B4 cota 73,7 %; E1 Cernícala 84,4, Peregrina 98,8; Remate 22,9 % |
| #172 | 2263 pasan  | B7 en local 1,65 con factor 1; 12 corredores medidos (ADR-0031)  |
- En todos, `pnpm typecheck` y `pnpm lint` dan 0 errores, con los 17 avisos de siempre, y B8 da
  0 bytes.
- `sim:batch` v5 no cambió ningún veredicto en #162 a #170.
- Node es 22.24.0, el de `.nvmrc`, verificado por SHA256.

Para este traspaso:

- los merges y los SHA salen de `gh api repos/…/pulls/<n>`, los 20 con `merged: true`;
- la CI de `862f647` sale de `gh api repos/…/actions/runs?head_sha=…`;
- cada `ruta:línea` sale de `grep -n` sobre `862f647`.

## Barandas de la v5 hoy (`20e35a7`, sin cambios hasta `862f647`)

| Baranda | Estado                  | Por qué                                                                |
| ------- | ----------------------- | ---------------------------------------------------------------------- |
| B1-B3   | FALLA                   | la Punta sigue ganando de más en campo parejo                          |
| B4      | FRÁGIL, cota 73,7 %     | brecha 11,5 / 9,7, con tope 12                                         |
| B5      | FALLA, margen −4,7 m    | lo mismo que B1-B3                                                     |
| B6, B8  | PASA                    |                                                                        |
| B7      | 1,73-1,74 × v2 en la CI | todavía no la mide la CI, que mide la v4 (ver Riesgos)                 |
| E1      | FALLA                   | Peregrina 98,8 y Caracara 89,0 / 88,7; Cernícala 84,4, frágil (F-10.6) |

La CI de `balance` mide la v4, así que sigue en verde.

## Mapa del roadmap

El [mapa de falconess-project](https://claude.ai/artifact/MNJKDabwvNj1RKqW2jGMWN) está en
`roadmap-2026/mapas/falconess-project/`. Desde roadmap-2026#87, `reest-11` (las rivales con kit)
está en verde y `reest-17` (F-10) en violeta, con #152 a #170. Este PR no mueve ningún paso.

## Próximos pasos

1. **Mergear este traspaso.** Listo cuando está en `playtest-ui`.
2. **F-10.6**, las tres finales Exigente de la decisión 20, en un PR con `balance`, las barandas
   completas, el diff de `sim:batch` y la Remate del dueño medida en local. Listo cuando está
   mergeado y E1 v5 pasa.
3. **ROADMAP y mapa de F-10.6.** Un PR en cada repo y el artefacto republicado.
4. **F-10.7 a F-10.9** según el plan, hasta la activación de la v5. Listo cuando la v5 es
   `CURRENT_RULESET` y las barandas de la CI la miden en verde.
5. **Optimizar `runnerTick`** (ROADMAP §7.1, meta ≈ 1,50). Tiene que estar antes de que la CI mida
   la v5.

## Riesgos y dudas

- **B7 en la v5:** en la CI la v5 da 1,73-1,74 × v2 en la 9V74 y la 8573C, que llevan factor 1
  (ADR-0031). Cuando la CI pase a medir la v5, B7 va a quedar frágil o fallar por lo que cuesta el
  motor. El factor por CPU no lo arregla: lo arregla la optimización de `runnerTick`.
- **El factor en una 9V45 que da bajo:** 2 de 8 corridas dieron 1,64-1,74 sin corregir. Ahí el
  factor esconde hasta un 13 % de costo.
- **B1-B3 y B5 siguen fallando en la v5.** No entran en F-10.6, que es solo de metas. Hay que
  resolverlas antes de activar la v5.
- **B4 FRÁGIL, cota 73,7 %:** la brecha está a 0,5 del tope. F-10.6 no toca la Normal.
- **Los puntos de habilidad sin gastar** (D3 del plan de F-10) siguen sin decidir.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Los números de barandas, `sim:batch` y Remate del dueño de cada PR: salen de sus
  cuerpos y no los volví a correr para este traspaso.
- [SIN VERIFICAR] Qué habilidad de F-10.3 es cuál nombre de juego («Ahorro de cola», «Cola de
  reserva»): solo listé los archivos que tocaron #163 y #165.
