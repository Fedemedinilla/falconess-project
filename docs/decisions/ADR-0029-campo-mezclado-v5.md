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

## P2 · Contención y ahorro de físico (F-10.P2)

- **Estado:** aceptada por el dueño (2026-12-16). En la tarjeta del plan de F-10.P2 eligió «Como
  el prototipo: 91,5 % y 60 %».

### Decisión

1. **Perilla `Ruleset.positions.hold`** (`HoldKnobs`, `rulesets/v5/constants.ts`):
   `cruisePm` 915, `hpPm` 600, `windowLoPm` 0 / 142 / 428 / 714 (el borde delantero de la ventana
   de cada posición en un campo de 8). Ausente en la v1 a la v4.
2. **Quién se contiene** (`holdsBack`, `packages/sim/src/race/engine.ts`): antes de `finalStart`, la
   corredora cuyo `posFrac` está por debajo del borde de su ventana, o sea que va más adelante. La
   Punta nunca, porque su ventana empieza en el frente. Un tick cuyo orden tiene un empate no
   contiene a nadie: en la largada todas están en 0.
3. **Qué hace la contenida.** Corre su crucero al 91,5 %, en tierra (`tgt`) y en el aire (`ta`,
   después de la caché por celda). No quiere boost: `decide` le saca el `want`, el modo queda igual
   y el acumulador de un plan se llena y dispara al soltarla. Gasta el 60 % del desgaste y del goteo
   de físico, y el registro anota el goteo que paga.

### Medido

Antes 852cecc (P1), después 43c4639, la misma máquina.

`pnpm balance:barandas -- --ruleset v5`:

| Baranda | Antes                     | Después                    |
| ------- | ------------------------- | -------------------------- |
| B1      | FRÁGIL, 16,4-37,2 %       | FALLA, 3,4-63,3 %          |
| B2      | FRÁGIL, casas mín. 1      | FALLA, casas mín. 0        |
| B3      | FRÁGIL, Acecho 27,6 %     | FALLA, Punta 750 51,3 %    |
| B4      | FALLA, brecha 17,7 / 17,2 | PASA, brecha 6,8 / 7,6     |
| B5      | PASA, margen 3,2 m        | FALLA, margen −5,5 m       |
| B6      | PASA                      | PASA                       |
| B7      | PASA, 4,74 ms             | FALLA, 5,83 ms (ver abajo) |
| B8      | PASA, 0 bytes             | PASA, 0 bytes              |
| E1      | FALLA, Peregrina 100 %    | FALLA, Peregrina 100 %     |

B7 es tiempo de la máquina: corriendo los mismos 60 campos de `crossing` con y sin la perilla en el
mismo proceso, el p95 da 15,03 y 15,00 ms y los ticks 1,001 veces.

`pnpm sim:batch -- --runs 10000 --ruleset v5`: S1 pasa a fallar (dive 27,7 → 11,0 %, glide 24,1 →
48,3 %), y cambian de veredicto 16 celdas de S1, S2, S4, S5 y S8. S7: Caracara 48,3 → 63,3,
Cernícala 55,0 → 48,3 y Peregrina 58,3 → 55,0.

Posiciones (`medir.mts`, 100 temporadas por Falconess, campo de 8):

|                                                                             | Antes               | Después             |
| --------------------------------------------------------------------------- | ------------------- | ------------------- |
| Campo parejo, en su ventana en el medio (Punta / Pelotón / Acecho / Remate) | 44 / 53 / 60 / 45 % | 74 / 82 / 82 / 85 % |
| Campo parejo, gana (Punta / Pelotón / Acecho / Remate)                      | 12 / 11 / 13 / 15 % | 26 / 10 / 10 / 5 %  |
| Remate jugadora, 1.ª al cerrar el medio                                     | 69 %                | 32 %                |
| Caracara, 1.ª al cerrar el medio (referencia / dueño)                       | 28 / 75 %           | 18 / 43 %           |

### Consecuencias

- Las posiciones se respetan en el medio, pero la Punta, que nunca se contiene, gana de más. Eso
  hunde la S1 y las barandas de carrera de la v5 hasta P3 (ritmo por tramo y Agilidad en la
  final). Con el prototipo de P3, la Punta vuelve a 10 % en campo parejo.
- La contención no tiene evento propio en el registro. Si la página tiene que mostrarla, se amplía
  el registro con su ADR.
- `windowLoPm` está pensada para 8 corredoras. Con otro tamaño de campo, los bordes caen en otros
  puestos.

## P3 · Ritmo por tramo (F-10.P3)

- **Estado:** aceptada por el dueño. El 2026-12-16 eligió el plan «Ritmo + Agilidad 600 hasta la
  final». Con la Agilidad 600 entera B5 cayó fuerte, y el 2026-12-18 (vía el Manager) la descartó:
  entre «solo ritmo» y la mezcla 50/50 iba la que dejara B5 más cerca de pasar. Ganó «solo ritmo».

### Decisión

1. **Perilla `Ruleset.positions.pacePm`** (`rulesets/v5/constants.ts`): el ritmo de cada posición
   en la largada, el medio y la final, en ‰: Punta 1000 / 985 / 975, Pelotón 985 / 995 / 990,
   Acecho 965 / 1000 / 1000 y Remate 950 / 1000 / 1005. Multiplica el `stylePace` del ala en
   `buildTables` (`packages/sim/src/race/state.ts`), en tierra y en el aire.
2. La Agilidad propia vale en los tres tramos: no hay Agilidad de referencia.
3. Ausente en la v1 a la v4 (B8: 0 bytes).

El plan de energía del sprint presupuesta todo lo anterior a la final con el crucero del medio, así
que en la largada es una aproximación (sim-reviewer); cambiarlo movería la v3 y la v4.

### Medido: las tres variantes

Las tres salen de 68b4e92 (P2) y se midieron en la misma máquina. «600 entera» es el plan del
2026-12-16 (antes de la final el crucero sale de Agilidad 600). «Mezcla» pone la Agilidad antes de
la final a mitad de camino entre la propia y 600. «Solo ritmo» es la que entra.

`pnpm balance:barandas -- --ruleset v5`:

| Baranda | P2 (68b4e92)              | 600 entera                  | Mezcla 50/50                | Solo ritmo                 |
| ------- | ------------------------- | --------------------------- | --------------------------- | -------------------------- |
| B1      | FALLA, 3,4-63,3 %         | FALLA, 6,9-65,5 %           | FALLA, 8,8-57,8 %           | FALLA, 9,8-53,9 %          |
| B2      | FALLA, casas mín. 0       | FALLA                       | FALLA, casas mín. 0         | FALLA, casas mín. 0        |
| B3      | FALLA, Punta 750 51,3 %   | FALLA, Acecho 600 35,2 %    | FALLA, Acecho 600 35,2 %    | FALLA, Acecho 750 36,2 %   |
| B4      | PASA, brecha 6,8 / 7,6    | FRÁGIL, 11,9 / 11,2         | FRÁGIL, 10,5 / 7,8          | FRÁGIL, 9,9 / 9,3          |
| B5      | FALLA, 20-48 m, −5,5 m    | FALLA, 11,1-24,1 m, −31,0 m | FALLA, 16,4-33,2 m, −15,6 m | FALLA, 20,0-49,9 m, −4,3 m |
| B6      | PASA                      | PASA                        | PASA                        | PASA                       |
| B7      | FALLA (tiempo de máquina) | FALLA, 6,21 ms              | FALLA, 10,95 ms             | FALLA, 5,42 ms             |
| B8      | PASA, 0 bytes             | PASA, 0 bytes               | PASA, 0 bytes               | PASA, 0 bytes              |
| E1      | FALLA, Peregrina 100 %    | FALLA, Cernícala 80,6 %     | FALLA, Cernícala 83,5 %     | FALLA, Cernícala 85,9 %    |

B5 dice «Agilidad +100» en metros y el margen mínimo sobre la 2.ª stat. B7 mide el tiempo de la
máquina, no el motor (§P2); lo pasa a razón contra la v2 un ADR aparte.

`pnpm sim:batch -- --runs 10000 --ruleset v5` (contra 68b4e92):

| Métrica                             | P2                 | 600 entera         | Mezcla             | Solo ritmo         |
| ----------------------------------- | ------------------ | ------------------ | ------------------ | ------------------ |
| S1 glide / dive                     | 48,3 / 11,0 %      | 18,2 / 26,5 %      | 18,2 / 26,5 %      | 18,2 / 26,5 %      |
| S7 Caracara / Cernícala / Peregrina | 63,3 / 48,3 / 55,0 | 43,3 / 40,0 / 33,3 | 55,0 / 45,0 / 45,0 | 65,0 / 61,7 / 61,7 |

Posiciones (`medir.mts`, 100 temporadas por Falconess, campo parejo de 90 carreras por pista y
nivel):

|                                                        | 600 entera          | Mezcla             | Solo ritmo          |
| ------------------------------------------------------ | ------------------- | ------------------ | ------------------- |
| Campo parejo, gana (Punta / Pelotón / Acecho / Remate) | 10 / 10 / 17 / 13 % | 9 / 10 / 17 / 14 % | 10 / 10 / 18 / 13 % |
| Jugadora de referencia, Remate 1.ª al cerrar el medio  | 7 %                 | 22 %               | 41 %                |
| Dueño, Remate 1.ª al cerrar el medio / en su ventana   | 20 / 34 %           | 54 / 16 %          | 73 / 7 %            |
| Dueño, Caracara 1.ª al cerrar el medio                 | 19 %                | 33 %               | 50 %                |

### Consecuencias

- El ritmo solo arregla la Punta del campo parejo (de 26 a 10 %) y la S1, y deja B5 apenas mejor
  que con P2.
- Con la Agilidad propia antes de la final, una jugadora más fuerte que el campo se va adelante
  igual: la Remate del dueño va 1.ª al cerrar el medio en el 73 % (con P2, 68 %). Las posiciones
  se respetan entre pares, no cuando la jugadora es mucho más fuerte. Si eso hay que corregirlo,
  va con otra palanca (la contención o las metas), no con la Agilidad de referencia.
## P4 · Técnica en el remate (F-10.P4)

- **Estado:** aceptada por el dueño (2026-12-17, tarjeta del plan: «Técnica sobre su media»).
  Va sobre P3 «solo ritmo» (#161).

### Decisión

1. **Perilla `Ruleset.positions.techFinal`** (`TechFinalKnobs`, `rulesets/v5/constants.ts`): en la
   final, el ritmo de su posición (el `stylePace` del ala por `pacePm`, §P3) gana `fl(pm[posición] × clamp(T − media, −relMax,
   relMax), 1000)` ‰ (`buildTables`, `packages/sim/src/race/state.ts`). `media` es la media entera
   de sus cinco stats; `pm` Punta 0, Pelotón 0, Acecho 60 y Remate 100; `relMax` 400.
2. Contra su propia media y no contra un número fijo: un término absoluto que actúa en una parte
   de la carrera sesga las posiciones por nivel (design7). Un reparto parejo no gana nada a ningún
   nivel, y una Técnica por debajo de su media la frena.
3. Vale en tierra y en el aire (`vC`, `vCAir`). Ausente en la v1 a la v4 (B8: 0 bytes).

### Medido

Sobre P3: antes 07d223a, después la rama de este PR, la misma máquina.

`pnpm balance:barandas -- --ruleset v5`:

| Baranda | Antes (P3)                           | Después (P3 + P4)                    |
| ------- | ------------------------------------ | ------------------------------------ |
| B1      | FALLA, 9,8-53,9 %                    | FALLA, 9,8-53,9 %                    |
| B2      | FALLA, casas mín. 0                  | FALLA, casas mín. 0                  |
| B3      | FALLA, Acecho 750 36,2 %             | FALLA, Acecho 750 36,2 %             |
| B4      | FRÁGIL, brecha 9,9 / 9,3             | FRÁGIL, brecha 10,2 / 9,5            |
| B5      | FALLA, +100 Agi 20,0-49,9 m, −4,3 m  | FALLA, +100 Agi 19,6-49,3 m, −4,2 m  |
| B6      | PASA                                 | PASA                                 |
| B7      | PASA, razón 1,64 × v2                | PASA, razón 1,66 × v2 (tope 1,75)    |
| B8      | PASA, 0 bytes                        | PASA, 0 bytes                        |
| E1      | FALLA, Cernícala 85,9, Peregrina 100 | FALLA, Cernícala 84,8, Peregrina 100 |

`pnpm sim:batch -- --runs 10000 --ruleset v5`: ninguna celda cambia de veredicto. S7: Caracara 65,0 →
68,3, Cernícala 61,7 → 58,3, Peregrina 61,7 → 61,7.

Posiciones (`medir.mts`): iguales a P3, porque el término solo actúa en la final y un campo parejo
no gana nada. La Remate del dueño sigue 1.ª al cerrar el medio en el 73 %.

Valor de +100 de Técnica, en metros, en un campo parejo de ocho genéricas (dos por posición, 40
carreras pareadas por casilla, `.work/p4/tval.mts`), sobre P3, sin la perilla → con ella:

| Pista    | Nivel | Punta | Pelotón | Acecho      | Remate      |
| -------- | ----- | ----- | ------- | ----------- | ----------- |
| sprint   | 300   | 25,5  | 6,4     | 5,2 → 6,8   | 6,0 → 8,7   |
| sprint   | 450   | 20,7  | 2,9     | 6,3 → 7,9   | 7,9 → 10,7  |
| sprint   | 750   | 13,4  | 4,5     | 3,5 → 5,3   | 7,2 → 10,1  |
| crossing | 300   | 34,5  | 20,9    | 26,9 → 29,5 | 15,0 → 19,4 |
| crossing | 450   | 21,2  | 16,8    | 17,8 → 20,5 | 12,2 → 15,4 |
| crossing | 750   | 13,9  | 16,2    | 13,1 → 16,4 | 6,7 → 14,1  |
| ridge    | 300   | 24,9  | 21,4    | 26,7 → 28,7 | 28,2 → 31,4 |
| ridge    | 450   | 23,0  | 8,8     | 11,6 → 14,3 | 12,4 → 18,4 |
| ridge    | 750   | 12,9  | 2,3     | 0,6 → 3,7   | 2,4 → 7,1   |

Con `pm` Acecho 100 y Remate 180 (medido aparte) la Remate llega a 10,4-34,1 m.

Medido antes sobre P2 sola (68b4e92 → 4ff3fc9): B5 −5,5 → −5,4 m, B4 PASA → FRÁGIL (7,4 / 8,7), y
la Remate +1,3 a +6,8 m.

### Consecuencias

- La Técnica le rinde más a la Remate y al Acecho (+1,3 a +6,8 m), pero en el sprint la Punta
  sigue sacándole más (la salida limpia). Subir `pm` es la palanca si hace falta más.
- B5 no se mueve: la Técnica no pasa a ser la 2.ª stat. Las barandas que fallan ya fallaban con
  P3; B7 queda en 1,66 × v2, bajo el tope de 1,75.

## P5 · Contención según la ventaja (F-10.P5)

- **Estado:** aceptada por el dueño (2026-12-18, vía el Manager: opción 1 del plan para la Remate
  del dueño, «contención según la ventaja»).

### Contexto

Con P1-P4 y F-10.3, una jugadora mucho más fuerte que el campo se escapa igual: la Remate al nivel
del dueño (× 1,2) iba 1.ª al cerrar el medio en el 73 % de sus metas, y en su ventana solo el 7 %.
La contención pareja de P2 (91,5 %) no le alcanza, y una pareja más dura frena también a la
jugadora de referencia: a 850 la Remate del dueño baja a 27 %, pero B4 cae a 52,3 % (Peregrina), B5
a −11,0 m y E1 a 69,9 %. A 800, B4 da 27,6 %. Con más ahorro de físico (40 %) o más final (Acecho
1015, Remate 1030) Peregrina sigue en 54 %.

### Decisión

1. **`Ruleset.positions.hold.depthPm`** (`HoldKnobs`, `rulesets/v5/constants.ts`): la contenida
   corre a `cruisePm − fl(depthPm × (windowLo − posFrac), 1000)` ‰ de su crucero (`holdPm`,
   `packages/sim/src/race/engine.ts`), en tierra y en el aire. En la v5, `cruisePm` 935 y `depthPm`
   140: 93,5 % en el borde de su ventana y ≈ 83,6 % para una Remate que va primera.
2. Sin `depthPm` queda la contención pareja de P2. La v1 a la v4 no tienen `hold` (B8: 0 bytes).

### Medido

Antes c783578, después esta rama, la misma máquina.

`pnpm balance:barandas -- --ruleset v5`:

| Baranda | Antes                                 | Después                                 |
| ------- | ------------------------------------- | --------------------------------------- |
| B1      | FALLA, 9,8-53,9 %                     | FALLA, 9,8-48,9 %                       |
| B2      | FALLA, casas mín. 0                   | FALLA, casas mín. 0                     |
| B3      | FALLA, Acecho 750 36,2 %              | FALLA, Acecho 750 36,4 %                |
| B4      | FRÁGIL, cota 78,9 %, brecha 9,6 / 8,9 | FRÁGIL, cota 74,6 %, brecha 11,5 / 10,5 |
| B5      | FALLA, −4,2 m                         | FALLA, −4,7 m (Agi +100 18,9-48,0 m)    |
| B6      | PASA                                  | PASA                                    |
| B7      | PASA, 1,66 × v2                       | PASA, 1,72 × v2 (tope 1,75)             |
| B8      | PASA, 0 bytes                         | PASA, 0 bytes                           |
| E1      | FALLA, Cernícala 85,6, Peregrina 100  | FALLA, Cernícala 85,0, Peregrina 98,9   |

`pnpm sim:batch -- --runs 10000 --ruleset v5`: cambian seis celdas, ninguna de S7 (Caracara 68,3,
Cernícala 61,7, Peregrina 56,7 %). S1 hover pasa de no concluyente a falla (36,8 → 37,8 %) y
`gravity-friend/ridge` de no concluyente a falla (−0,37 → −1,36 m).

Posiciones (`medir.mts`, 100 temporadas por Falconess):

|                                              | Antes               | Después             |
| -------------------------------------------- | ------------------- | ------------------- |
| Remate del dueño, 1.ª al cerrar el medio     | 73 %                | 23 %                |
| Remate del dueño, en su ventana / gana       | 7 / 97 %            | 11 / 94 %           |
| Remate de referencia, 1.ª al cerrar el medio | 41 %                | 4 %                 |
| Acecho del dueño, 1.ª al cerrar el medio     | 39 %                | 20 %                |
| Campo parejo, gana (P / Pe / A / R)          | 10 / 10 / 18 / 13 % | 10 / 10 / 18 / 11 % |

### Consecuencias

- La que se escapa lejos se frena y la que va cerca de su ventana casi no cambia: B4, B5 y E1 se
  mueven menos de un punto o de un metro.
- La Remate del dueño sigue ganando el 94 % (llega por detrás y remata), pero pocas veces corre
  en su ventana (11 %): va entre el Pelotón y el Acecho. Si hay que meterla más atrás, la palanca
  es `depthPm`.
- El crucero contenido no tiene piso en `vMin` (tampoco en P2).

## P6 · El Acecho y el físico de la contención (F-10, paso 3a)

- **Estado:** aceptada por el dueño (2026-12-20, card «s3 como se midió»).

### Contexto

Con P1-P5 el Acecho ganaba de más en el campo parejo: 31,8-36,4 % en B3 (de 450 a 750), cuando el
umbral es 22-28 %, y era casa en casi todas las pistas (B2 sin casa para Pelotón y Remate a 600 y
750). B5 fallaba por −4,7 m en `canyon`. Se midieron nueve variantes como borradores
(`--draft`, perilla `positions` de `apps/cli/src/balance/drafts.ts`) con
`pnpm balance:barandas -- --ruleset v5 --skip-b8`. El ritmo del Acecho es muy sensible: con 995 / 990
en el medio y la final caía a 21-24 % en B3, y con 998 / 996 quedaba en 27-31 %. Lo único que acercó
B5 fue gastar menos físico en la contención.

### Decisión

1. **`pacePm` del Acecho** (`rulesets/v5/constants.ts`): 965 / 997 / 993 (antes 965 / 1000 / 1000).
2. **`hold.hpPm`**: 450 (antes 600). La contenida gasta el 45 % de su desgaste y su goteo.
3. La v1 a la v4 no tienen `positions` (`packages/sim/src/race/positions-v5.test.ts`, B8 0 bytes).

### Medido

`pnpm balance:barandas -- --ruleset v5`, en el mismo motor. «Antes» es el borrador `v5-antes-s3`,
que vuelve a poner las perillas viejas.

| Baranda | Antes                                  | Después                                |
| ------- | -------------------------------------- | -------------------------------------- |
| B1      | FALLA, 9,8-48,9 %, 33 celdas afuera    | FALLA, 10,9-53,6 %, 20 celdas afuera   |
| B2      | FALLA, casas mín. 0                    | FRÁGIL, casas mín. 1                   |
| B3      | FALLA, Acecho 750 36,4 %               | FALLA, Punta 600 v3a 21,0 % (v3b 22,4) |
| B4      | FRÁGIL, cota 73,7 %, brecha 11,5 / 9,7 | PASA, cota 76,5 %, brecha 8,6 / 6,2    |
| B5      | FALLA, −4,7 m                          | FALLA, −2,5 m                          |
| B6      | PASA, 0,91                             | PASA, 0,92                             |
| B7      | PASA, 1,63 × v2                        | PASA, 1,67 × v2                        |
| B8      | —                                      | PASA, 0 bytes                          |
| E1      | PASA, 69,7-81,4 %                      | PASA, 70,5-81,6 %                      |

La tabla de las nueve variantes está en project-files `f10-barandas-v5/variantes/` y en el plan de
los pasos 3 y 5 (https://claude.ai/artifact/PbVn86uVyTDJ7fuRAajwqM).

### Consecuencias

- Las 20 celdas de B1 que quedan son de pista, no de posición: la Remate en `ridge` 300 (53 %), el
  Pelotón en `sprint` 450-750 (13-15 %), la Remate en `steps` 300-450 (12-14 %) y la Punta en las
  largas (11-14 %). Lo mismo B3 (la Punta a 600) y B5 (`canyon`). El dueño eligió pistas propias
  de la v5 (card del 2026-12-20). Va con su propio plan, porque las pistas no tienen versión por
  ruleset.
