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

## P3 · Ritmo por tramo y Agilidad de referencia (F-10.P3)

- **Estado:** propuesta, sin PR. El dueño eligió el plan «Ritmo + Agilidad 600 hasta la final»
  (2026-12-16), y su plan de la noche dice que, si B5 cae fuerte, el PR no se abre. B5 cayó fuerte
  (abajo), así que la rama espera su decisión.

### Decisión propuesta

1. **Perilla `Ruleset.positions.pacePm`** (`rulesets/v5/constants.ts`): el ritmo de cada posición
   en la largada, el medio y la final, en ‰: Punta 1000 / 985 / 975, Pelotón 985 / 995 / 990,
   Acecho 965 / 1000 / 1000 y Remate 950 / 1000 / 1005. Multiplica el `stylePace` del ala en
   `buildTables` (`packages/sim/src/race/state.ts`).
2. **Perilla `Ruleset.positions.refAgilityBeforeFinal`** 600: antes de la final, el crucero de
   todas sale de Agilidad 600 (`vAPh` de los tramos 0 y 1). La Agilidad propia vale en la final.
3. Ausentes en la v1 a la v4 (B8: 0 bytes).

Lo que todavía lee la Agilidad propia antes de la final, según el sim-reviewer: las curvas
(`techCurveSkill`) y la línea de afuera (`lnOutPm`). Y el plan de energía del sprint presupuesta
todo lo anterior a la final con el crucero del medio, así que en la largada es una aproximación;
cambiarlo movería la v3 y la v4.

### Medido

Antes 68b4e92 (P2), después 2c98870, la misma máquina.

`pnpm balance:barandas -- --ruleset v5`:

| Baranda | Antes                           | Después                               |
| ------- | ------------------------------- | ------------------------------------- |
| B1      | FALLA, 3,4-63,3 %               | FALLA, 6,9-65,5 %                     |
| B2      | FALLA                           | FALLA                                 |
| B3      | FALLA, Punta 750 51,3 %         | FALLA, Acecho 600 35,2 %              |
| B4      | PASA, brecha 6,8 / 7,6          | FRÁGIL, brecha 11,9 / 11,2            |
| B5      | FALLA, +100 Agi 20-48 m, −5,5 m | FALLA, +100 Agi 11,1-24,1 m, −31,0 m  |
| B6      | PASA                            | PASA                                  |
| B7      | FALLA (tiempo de la máquina)    | FALLA, 6,21 ms                        |
| B8      | PASA, 0 bytes                   | PASA, 0 bytes                         |
| E1      | FALLA, Peregrina 100 %          | FALLA, Cernícala 80,6, Peregrina 98,3 |

`pnpm sim:batch -- --runs 10000 --ruleset v5`: S1 pasa (glide 48,3 → 18,2 %, dive 11,0 → 26,5 %).
S7 falla en las tres: Caracara 63,3 → 43,3, Cernícala 48,3 → 40,0, Peregrina 55,0 → 33,3.

Posiciones (`medir.mts`, 100 temporadas por Falconess):

|                                                        | Con P2             | Con P3              |
| ------------------------------------------------------ | ------------------ | ------------------- |
| Campo parejo, gana (Punta / Pelotón / Acecho / Remate) | 26 / 10 / 10 / 5 % | 10 / 10 / 17 / 13 % |
| Dueño, Remate 1.ª al cerrar el medio                   | 68 %               | 20 %                |
| Dueño, Caracara 1.ª al cerrar el medio                 | 43 %               | 19 %                |

Variante medida, sin rama de PR: la Agilidad antes de la final a mitad de camino entre la propia y
600 (`refAgilityMixPm` 500). B5 +100 Agi 16,4-33,2 m (margen −15,6 m), B4 FRÁGIL (10,5 / 7,8),
E1 Cernícala 83,5. Al nivel del dueño, Remate 54 % y Caracara 33 %.

### Consecuencias

- El ritmo arregla la Punta en campo parejo y la S1, pero la Agilidad 600 entera le saca a la
  Agilidad la mitad de su valor (B5). Las opciones para el dueño: 600 entera con el umbral de B5
  revisado en un ADR, la mezcla, o solo el ritmo.
