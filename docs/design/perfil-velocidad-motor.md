# Perfil de velocidad del motor (B7, issue #14)

Medido el 2026-12-17 sobre `playtest-ui` en `68b4e92` (F-10.P2). Solo mide: no cambia el motor, los
rulesets ni ningún umbral. Sirve para decidir el issue #14 con números de hoy, porque la tabla del
issue es de la v3 en `06024fd` y desde entonces entraron la v4 y la v5.

## 1. Resumen

- **B7 sigue fallando en una máquina quieta.** La v5, que es lo que mide B7 con `--ruleset v5`, da
  un p95 de **5,44 ms** (mediana de 5 bloques de 600 carreras) contra el umbral de 5 ms. La v3 da
  5,16 y la v4 5,27.
- **El motor de vuelo cuesta ×1,6 la v2.** Por corredora y tick: v2 137 ns, v3 y v4 217 ns, v5
  225 ns. El plan de `docs/race-engine.md:2044` estimaba 80-150 ns.
- **El p95 mide la máquina más que la carrera.** Las 50 semillas de B7 tardan casi lo mismo (mediana
  por semilla de la v5 entre 4,40 y 4,80 ms). La cola de p95 (≈ ×1,28 sobre el p50) es ruido de
  ejecución, no carreras difíciles. Por eso el mismo motor dio 5,83 y 10,69 ms en dos corridas de CI.
- **F-10.P2 (#156) sumó ≈ 7 % a la v5** (p50 de 4,32-4,37 a 4,64-4,71 ms, en el mismo proceso). La v3
  quedó igual, así que el costo sale de cómo corre la v5 con la contención, no del código nuevo
  cuando está apagado.
- **Para pasar B7 en esta máquina, la v5 tiene que bajar ≈ 10-15 %** (un p50 de ≈ 3,9-4,1 ms con la
  cola de hoy). `runnerTick` se lleva el 41-44 % del tiempo propio. El GC pesa menos del 1 %.

## 2. Qué mide B7

- Umbral: p95 < 5 ms, detalle `results`, mediana de 5 corridas, en la pista más larga del catálogo
  (`apps/cli/src/balance/barandas.json:119-128`). Hoy es la Travesía (`crossing`, 3600 m).
- Cada corrida es un worker nuevo que corre 700 carreras de v2 y del ruleset medido, alternadas, y
  descarta las 50 primeras (`apps/cli/src/balance-barandas.ts:303-323`,
  `apps/cli/src/balance/jobs.ts:279-297`). El campo es `equalRoles(7)`: ocho corredoras neutras a 600,
  letra B, dos por posición.
- Con `--ruleset v5`, lo que el informe llama «v3» es la v5: la etiqueta quiere decir «el ruleset de
  vuelo medido» (`apps/cli/src/balance-barandas.ts:156`).
- En CI la puerta del bench es 10 ms (ADR-0023, `.github/workflows/ci.yml:111`). B7 sigue en 5.

## 3. Condiciones

- Contenedor de 4 núcleos, `Intel(R) Xeon(R) Processor @ 2.10GHz`, el mismo tipo de máquina que el
  issue #14. Node v22.24.0 (el de `.nvmrc`, SHA256 verificado contra `SHASUMS256.txt`).
- Carga antes y después de cada corrida entre 0,3 y 1,1 (`uptime`), sin otros trabajos.
- Todas las comparaciones van **en el mismo proceso**, alternando una carrera de cada lado y rotando
  el orden en cada vuelta, para que el ruido de la máquina caiga igual en los dos lados.
- El campo, las semillas (`bench/0` a `bench/49`), la arena reutilizada y la geometría en caché son
  los de B7 (`race` de `apps/cli/src/balance/field.ts:131`).
- Los scripts no están en el repo: van en los archivos del proyecto, `b7-perfil/` (`medir.mts`,
  `commits.mts`, `seeds.mts`, `prof.py`), con las salidas crudas (`run1.txt` a `run4.txt`). Se copian
  a `.work/b7/` (ignorada por git) y se corren desde la raíz del repo, por ejemplo
  `npx tsx .work/b7/medir.mts crossing results 600 5`.

## 4. Los cuatro rulesets de carrera, el mismo proceso

`medir.mts crossing <detalle> 600 5`: 5 bloques de 600 carreras por ruleset, 50 de calentamiento por
bloque. Mediana de los 5 p95 y de los 5 p50.

| Ruleset | p95 `results` (5 bloques, ms)    | p95 med. | p50 med. | ns por corredora-tick | p95 / v2 |
| ------- | -------------------------------- | -------- | -------- | --------------------- | -------- |
| v2      | 3,34 · 4,54 · 3,82 · 3,32 · 3,10 | 3,34     | 2,74     | 137                   | 1,00     |
| v3      | 5,03 · 6,70 · 5,73 · 5,07 · 5,16 | 5,16     | 4,34     | 217                   | 1,55     |
| v4      | 5,11 · 7,00 · 5,84 · 5,27 · 5,00 | 5,27     | 4,35     | 217                   | 1,58     |
| v5      | 5,13 · 6,98 · 6,25 · 5,44 · 5,29 | **5,44** | 4,51     | 225                   | 1,63     |

Con detalle `full` (frames y eventos), que B7 informa pero no juzga:

| Ruleset | p95 med. | p50 med. | p95 / v2 |
| ------- | -------- | -------- | -------- |
| v2      | 4,47     | 3,44     | 1,00     |
| v3      | 6,77     | 5,15     | 1,51     |
| v4      | 6,59     | 5,18     | 1,48     |
| v5      | 7,45     | 5,36     | 1,67     |

Las cuatro corren ≈ 2500 ticks por carrera en la Travesía (v2 2502, v5 2504), así que la diferencia
es costo por tick, no carreras más largas. El registro `full` suma ≈ 0,8 ms a cada una.

## 5. De commit en commit, el mismo proceso

`commits.mts <ruleset> 600 5 <etiqueta>=<worktree> …`: el mismo campo, cada commit desde su propio
worktree, cargados en un solo proceso. La columna «hash» resume los `finishMilli` de las 50 semillas:
igual quiere decir el mismo resultado.

**v5:**

| Corrida             | Commit              | p95 med. | p50 med. | hash       |
| ------------------- | ------------------- | -------- | -------- | ---------- |
| A                   | `272dd7a` (F-10.2)  | 5,06     | 4,35     | `b56f01ab` |
| A                   | `852cecc` (F-10.P1) | 4,96     | 4,32     | `b56f01ab` |
| A                   | `68b4e92` (F-10.P2) | 5,47     | 4,64     | `bcfe35e0` |
| B                   | `852cecc`           | 5,18     | 4,37     | `b56f01ab` |
| B                   | `68b4e92`           | 5,55     | 4,71     | `bcfe35e0` |
| C (orden invertido) | `68b4e92`           | 5,44     | 4,66     | `bcfe35e0` |
| C (orden invertido) | `852cecc`           | 5,12     | 4,34     | `b56f01ab` |

**v3** (motor congelado, ADR-0010):

| Commit                       | p95 med. | p50 med. | hash       |
| ---------------------------- | -------- | -------- | ---------- |
| `06024fd` (el del issue #14) | 4,77     | 4,23     | `c81993b8` |
| `272dd7a`                    | 4,86     | 4,33     | `c81993b8` |
| `68b4e92`                    | 4,89     | 4,34     | `c81993b8` |
- F-10.P2 sube la v5 ≈ 7 % en las tres corridas. La v3 no se mueve entre `272dd7a` y `68b4e92`: la
  consulta de `holdsBack` (`packages/sim/src/race/engine.ts:1093`) con `hold` apagado no cuesta.
- El perfil de CPU (§7) muestra más tiempo en `runnerTick` y en `passTick` con P2: la hipótesis es
  que la contención deja más corredoras juntas y hay más pasadas que resolver. [SIN VERIFICAR]: no se
  contaron las pasadas por carrera.
- F-10.P1 no cambia nada en este campo: da el mismo resultado byte a byte que F-10.2.
- La v3 subió ≈ 2 % desde `06024fd`, con el mismo resultado. Está al borde del ruido; no se buscó la
  causa.

## 6. Semilla contra ruido

`seeds.mts <ruleset>`: 100 carreras de calentamiento y después 30 vueltas de las 50 semillas.

| Ruleset | p50 total | p95 total | máx.  | mediana por semilla (mín.-máx.) | mejor tiempo por semilla (p50) |
| ------- | --------- | --------- | ----- | ------------------------------- | ------------------------------ |
| v2      | 2,53      | 3,53      | 8,93  | 2,46-2,64                       | 1,99                           |
| v3      | 4,34      | 5,57      | 14,27 | 4,22-4,52                       | 3,61                           |
| v5      | 4,55      | 5,81      | 11,45 | 4,40-4,80                       | 3,55                           |

Ninguna semilla es cara: la más lenta de la v5 tarda un 9 % más que la más rápida. El p95 sale de
corridas sueltas que tardan el doble o más (hasta 14 ms) por la máquina: el planificador, la
compilación del JIT o el temporizador. El p95 / p50 de la v5 es 1,28 acá; en CI llegó a ×2 con el
mismo motor (§8).

## 7. Dónde se va el tiempo

`node --cpu-prof --import tsx .work/b7/medir.mts crossing results 1500 1 v5`, tiempo propio por función.
El perfil con `tsx` no da líneas (el código transpilado queda en una sola), así que va por función.

| % `68b4e92` | % `852cecc` | Función                                                   |
| ----------- | ----------- | --------------------------------------------------------- |
| 44,1        | 40,6        | `runnerTick` (`packages/sim/src/race/engine.ts:467`)      |
| 7,1         | 7,5         | `decide` (`packages/sim/src/race/controller.ts:365`)      |
| 6,5         | 6,6         | `selectMode` (`packages/sim/src/race/controller.ts:227`)  |
| 6,2         | 6,5         | `holdTick` (`packages/sim/src/race/engine.ts:2057`)       |
| 5,9         | 6,5         | `airSnapshot` (`packages/sim/src/race/engine.ts:1247`)    |
| 4,2         | 4,4         | `airCruiseTick` (`packages/sim/src/race/engine.ts:1022`)  |
| 3,9         | 3,9         | `runRace` (`packages/sim/src/race/engine.ts:253`)         |
| 2,2         | 1,5         | `passTick` (`packages/sim/src/race/engine.ts:1367`)       |
| 2,2         | 2,6         | `rankSnapshot` (`packages/sim/src/race/controller.ts:62`) |
| 1,3         | 1,2         | `lineFight` (`packages/sim/src/race/engine.ts:1603`)      |
| 0,7         | < 1         | recolector de basura                                      |
- El reparto se mueve 3-4 puntos entre corridas según lo que V8 inline: en una corrida de 600
  carreras `airDrain` (`engine.ts:1106`) salió aparte con 4,5 % y `runnerTick` con 36,7 %; en las de
  1500, `airDrain` quedó dentro de `runnerTick`.
- `decide` más `selectMode` (el controlador) son ≈ 14 %; el aire (`airSnapshot`, `airCruiseTick`,
  `holdTick`, `airDrain`) ≈ 20 %.
- Es la misma forma que en el issue #14 (v3, `runnerTick` 38,5 %). La v5 no agregó un punto caliente
  nuevo; agrandó el que ya estaba.

## 8. Lo que dice CI (barandas con `--ruleset v5`)

La mediana de B7 en las corridas de los PR de F-10, sacadas de sus reportes de
barandas (archivos del proyecto). Son corredores compartidos de GitHub, de dos velocidades (ADR-0023).

| Commit    | Motor          | p95 `results` (5 corridas, ms)      | Mediana | v5 / v2 |
| --------- | -------------- | ----------------------------------- | ------- | ------- |
| `dd94069` | `83420b9858e9` | 4,10 · 4,25 · 4,23 · 3,93 · 4,39    | 4,23    | 1,54    |
| `16bd281` | `945882d3ca85` | 10,25 · 11,53 · 8,75 · 6,39 · 11,16 | 10,25   | 1,52    |
| `db12003` | `5738e1044d66` | 5,08 · 4,98 · 4,99 · 4,90 · 5,00    | 4,99    | 1,60    |
| `272dd7a` | `5738e1044d66` | 4,09 · 3,95 · 3,86 · 3,80 · 3,92    | 3,92    | 1,56    |
| `81abd59` | `a28ff8ab06b1` | 4,10 · 6,74 · 3,96 · 6,90 · 3,96    | 4,10    | 1,54    |
| `852cecc` | `38d6080cea34` | 4,66 · 4,61 · 4,77 · 4,74 · 4,95    | 4,74    | 1,53    |
| `43c4639` | `fea037962435` | 5,83 · 5,30 · 6,54 · 6,81 · 5,35    | 5,83    | 1,53    |
| `68b4e92` | `fea037962435` | 6,45 · 10,69 · 9,13 · 11,07 · 10,77 | 10,69   | 1,58    |
- El mismo motor (`fea037962435`) dio 5,83 y 10,69 ms: ×1,8, la diferencia entre los dos tipos de
  corredor. Con el mismo motor, `5738e1044d66` dio 4,99 y 3,92.
- La razón v5 / v2 queda entre 1,52 y 1,60 en todas, con cualquier máquina: es la medida estable del
  costo del motor. La de hoy en la máquina quieta es 1,63 (§4).
- En el corredor rápido la v5 pasa B7 (3,9-4,7 ms); en el lento falla siempre.

## 9. Para decidir (dueño)

Las tres opciones del issue #14 siguen abiertas. Lo que agrega esta medida:

1. **Optimizar sin cambiar resultados** (B7 «Si falla»). Hace falta ≈ 10-15 % en la v5 para la
   máquina quieta y ≈ 45 % para el corredor lento de CI. El lugar es `runnerTick` (41-44 %) y el
   controlador (≈ 14 %). La v3 y la v4 están congeladas byte a byte (B8), así que cualquier cambio en
   el camino compartido se prueba contra los golden de las tres.
2. **Fijar B7 a una máquina de referencia** o medirlo como razón contra la v2 (estable en 1,52-1,63
   en cualquier máquina). Hoy la razón se informa y no bloquea.
3. **Mover el umbral con un ADR.** El de 5 ms viene de la carrera de 3000 m del plan
   (`docs/race-engine.md:2025-2027`); la Travesía tiene 3600 m y ≈ 2500 ticks.

El p50 es más estable que el p95 en cualquiera de las tres: en la §5 la diferencia de F-10.P2 se ve
igual en las tres corridas con el p50 y se mezcla con el ruido en el p95.

## 10. Lo que se eligió: la razón de p50 (2026-12-18)

Federico eligió medir B7 como razón contra la v2 (ADR-0030); la optimización queda pendiente en el
ROADMAP. Antes de fijar el umbral se midió qué razón aguanta una máquina ruidosa: `ratio.mts`
(archivos del proyecto, `b7-perfil/`) repite una corrida de B7 tal cual la hace
`apps/cli/src/balance/jobs.ts` (700 carreras de v2 y del ruleset alternadas, sin las 50 primeras),
un proceso nuevo por corrida. Contenedor de 4 núcleos, `Intel(R) Xeon(R) Processor @ 2.30GHz`
(otra máquina que la de §3), Node 22.24.0. «Cargada» es la misma máquina con tres núcleos ocupados
por un bucle.

| Corridas (v5 en `67023c8`) | p50 v5 (ms) | Razón p50 | p95 v5 (ms) | Razón p95 |
| -------------------------- | ----------- | --------- | ----------- | --------- |
| 10, máquina quieta         | 3,77-3,91   | 1,62-1,66 | 3,99-4,19   | 1,62-1,67 |
| 10, máquina cargada        | 3,80-3,90   | 1,62-1,66 | 4,75-5,39   | 1,78-2,02 |
- **La razón de p50 no se mueve con la carga; la de p95 sube hasta 2,02.** La cola es de la
  máquina (§6), y la carga la agranda más en el ruleset más lento. Por eso B7 juzga la razón de
  p50 (ADR-0030 §1).
- Por ruleset, 5 corridas cada uno: v3 1,59-1,60, v4 1,59-1,61, la v5 de `67023c8` 1,62-1,66 y la
  v5 de la rama de F-10.P3 (`8647115`) 1,66-1,68.
- Esta máquina es más rápida que la de §3: la v5 da 4,0-4,2 ms de p95 y pasaría el umbral viejo de
  5 ms. Lo que en un contenedor pasa, en el otro falla, con el mismo código.
