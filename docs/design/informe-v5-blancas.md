# Informe de balance de la v5: las 15 blancas (F-7c.1) y #130/#131

Dos informes, completos y sin filtrar. La parte 1 es el antes y el después de las 15 blancas. La parte 2 es el antes y el después de #130 y #131, que cambiaron números de la v5 sin corrida de balance (pedido de Federico, 2026-12-09).

## Parte 1 · Las 15 blancas

### Resumen

- Las 15 blancas entran solo en la v5 (`rulesets: ["v5"]`). La v4 no se mueve: los golden y `pnpm test` pasan sin cambios.
- Cada blanca vale entre +0,1 y +1,9 m en su condición (su posición o su distancia). Una genérica R de 90-100 puntos vale cerca de +1 m. Doce quedan entre la mitad y el doble de eso por punto. Dos miden menos de la mitad (Salida del pelotón y Ahorro de cola) y una dispara poco (Escapada final). Se anotan abajo con su número y una propuesta para F-10. No se ajustan en este PR.
- La política de referencia compra más habilidades: entre +0,1 y +1,4 por temporada, y más las Falconess que menos compraban (Lanaria pasa de 4,25 a 5,68; Azora, Chimanga, Mixta y Primilla suman cerca de una). Los puntos de habilidad de la nota suben de 2 a 29.
- Las temporadas se mueven dentro del ruido (±3,5 puntos con 500 temporadas). La que más baja es Peregrina, de 83 a 79 % de ≥ B.
- Barandas: el mismo veredicto antes y después. B1-B3, B5 y B6 dan los mismos números, porque su campo de carrera no lleva habilidades. B4 pasa (cota mínima 76,1 → 75,5 %). E1 falla igual que antes, por la Némesis que sacó F-5 (va a F-10).
- B7 falla antes y después, y no lo causan las blancas: ver «B7» abajo.

### Cómo se midió

- Antes: `f81832b` (playtest-ui con #130 y #131). #132 (herramienta) y #133 (tests) no cambian números, así que es la misma v5 que hoy. Las salidas son las mismas del «después» de la parte 2.
- Después: `b666760`, el mismo árbol más las 15 blancas.
- Comandos, en una máquina de 4 núcleos compartida:
  - `pnpm sim:season-batch -- --ruleset v5 --runs 500`
  - `pnpm sim:batch -- --ruleset v5 --runs 10000`
  - `pnpm balance:barandas -- --skip-b8 --report-only B7`, con `measurement.ruleset` en `v5` solo para la corrida (no va en el PR).
  - `pnpm exec tsx apps/cli/src/unique-report.ts --ruleset v5` (F-7c.0): metros pareados en el campo parejo de las barandas, 2 bases × 9 pistas × 4 niveles × 360 carreras, 855 360 carreras, `stray 0`.
- Las 17 habilidades que ya estaban miden igual antes y después (la mayor diferencia relativa es 9 × 10⁻¹⁶, el orden de las sumas). Las blancas no mueven a las otras.

### Lo que vale cada blanca

Metros en su condición: la media de las carreras de su posición (las de posición) o de las pistas de su distancia (las de distancia). «Dispara» es la parte de esas carreras en que se activó, y «al disparar» los metros cuando se activa. Referencia: Trazadora de curvas (R 100) +1,00 m, Segundo aliento (R 90) +0,93 m, Rasante (R 80) +0,51 m.

| Blanca                             | Precio | Condición      |                     Metros en su condición | Dispara | Al disparar | Metros por 100 puntos |
| ---------------------------------- | -----: | -------------- | -----------------------------------------: | ------: | ----------: | --------------------: |
| Aire limpio (`lead-breath`)        |     70 | Punta, medio   |                                      +0,94 |    56 % |       +1,69 |                  1,34 |
| Rueda tranquila (`pack-breath`)    |     70 | Pelotón, medio |                                      +0,98 |    56 % |       +1,74 |                  1,40 |
| Paciencia (`stalk-breath`)         |     70 | Acecho, medio  |                                      +0,57 |    73 % |       +0,78 |                  0,81 |
| Ahorro de cola (`closer-breath`)   |     70 | Remate, medio  |                                      +0,29 |    63 % |       +0,46 |                  0,41 |
| Curva respirada (`curve-breath`)   |    100 | curvas         |         +0,62 (+0,24 a +0,92 por posición) |    63 % |       +0,98 |                  0,62 |
| Reserva de fondo (`long-reserve`)  |     70 | Larga, medio   |         +0,86 (open-sky, canyon, crossing) |   ~81 % |       +1,05 |                  1,23 |
| Escapada final (`lead-kick`)       |     80 | Punta, final   |                                      +0,43 |    31 % |       +1,39 |                  0,54 |
| Hueco en la rueda (`pack-kick`)    |     80 | Pelotón, final |                                      +0,73 |    48 % |       +1,50 |                  0,91 |
| Salto de acecho (`stalk-kick`)     |     80 | Acecho, final  |                                      +0,59 |    42 % |       +1,41 |                  0,74 |
| Remate largo (`closer-kick`)       |     80 | Remate, final  |                                      +0,71 |    43 % |       +1,66 |                  0,89 |
| Pique corto (`sprint-kick`)        |     70 | Sprint, final  |                             +0,58 (sprint) |   ~81 % |       +0,72 |                  0,83 |
| Milla firme (`mile-kick`)          |     70 | Milla, final   |            +0,77 a +0,84 (steps, overlook) |   ~81 % |        +1,0 |                  1,15 |
| Ritmo de media (`medium-kick`)     |     70 | Media, final   |  +0,98 a +1,16 (ridge, circuit, breakaway) |   ~81 % |        +1,3 |                  1,50 |
| Fondo largo (`long-kick`)          |     70 | Larga, final   | +1,19 a +1,51 (open-sky, canyon, crossing) |   ~81 % |        +1,6 |                  1,90 |
| Salida del pelotón (`stalk-break`) |     80 | Acecho, final  |                                      +0,14 |    42 % |       +0,33 |                  0,18 |

Las de distancia valen más metros cuanto más larga es la pista (dura × largo / 2000 m), y en proporción al largo quedan parejas: Pique corto vale +0,58 m en 1200 m y Fondo largo +1,3 m en unos 3000 m.

### Desvíos para F-10 (no se ajustan acá)

| Blanca                       | Número                                   | Por qué                                                                                                                                                                                                    | Propuesta para F-10                                                                                                                                                          |
| ---------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Escapada final               | +0,43 m en Punta, 0,54 m por 100 puntos  | Dispara en el 31 % de las carreras de Punta: la ventana `positionRange` 0-0,15 pide ir primera, y en el campo parejo la Punta no va primera tan seguido. Al disparar vale +1,39 m, como las otras patadas. | Abrir la ventana a 0-0,3.                                                                                                                                                    |
| Salida del pelotón           | +0,14 m en Acecho, 0,18 m por 100 puntos | Es una aceleración: no da nada a quien ya va a su velocidad objetivo, y en el final casi todas la alcanzaron (lección del 2026-12-06). Al disparar vale +0,33 m.                                           | Pasarla a velocidad (+0,5 m/s, 40 ticks) o subir la aceleración a 0,8. Con eso se pisa con Salto de acecho, así que también se puede sacar y dejar la ficha para una dorada. |
| Ahorro de cola               | +0,29 m en Remate, 0,41 m por 100 puntos | La Remate gasta poco en el medio y la energía devuelta le sirve menos que a la Punta o al Pelotón (+0,94 y +0,98 m con la misma devolución).                                                               | Subir la devolución de 10 a 16, o moverla a la fase final.                                                                                                                   |
| Paciencia y Curva respirada  | 0,81 y 0,62 m por 100 puntos             | Bajo la referencia, pero dentro de la mitad. Curva respirada vale +0,24 m para la Remate y +0,92 para el Pelotón.                                                                                          | Mirarlas en F-10 con las doradas puestas.                                                                                                                                    |
| Fondo largo y Ritmo de media | 1,90 y 1,50 m por 100 puntos             | Las más caras por metro, porque disparan casi siempre en su distancia.                                                                                                                                     | Mirarlas en F-10 con los kits (F-8): una Falconess de Larga las va a comprar siempre.                                                                                        |
| Salida limpia (vieja, R 60)  | +5,40 m, 9 m por 100 puntos              | No es de F-7c, pero el informe la muestra: vale cinco veces cualquier otra genérica.                                                                                                                       | Revisarla en F-10.                                                                                                                                                           |

### Temporadas (500 por Falconess, Normal)

| Falconess | Completa    | ≥ B         | Gana metas  | Habilidades | Puntos de habilidad en la nota | Puntos sin gastar |
| --------- | ----------- | ----------- | ----------- | ----------- | ------------------------------ | ----------------- |
| Alcotana  | 80 % → 77 % | 80 % → 77 % | 93 %        | 5,75 → 5,85 | 115 → 117                      | 207 → 287         |
| Azora     | 78 % → 77 % | 78 % → 77 % | 34 %        | 3,78 → 4,62 | 76 → 92                        | 123 → 110         |
| Caracara  | 78 % → 80 % | 78 % → 80 % | 48 % → 50 % | 5,10 → 5,45 | 102 → 109                      | 127 → 159         |
| Cernícala | 80 %        | 80 %        | 38 % → 37 % | 5,02 → 5,49 | 100 → 110                      | 125 → 136         |
| Chimanga  | 64 % → 66 % | 64 % → 66 % | 33 % → 35 % | 3,71 → 4,47 | 74 → 89                        | 110 → 107         |
| Eleonora  | 83 % → 86 % | 83 % → 86 % | 56 % → 57 % | 5,16 → 5,53 | 103 → 111                      | 135 → 167         |
| Lanaria   | 61 % → 58 % | 61 % → 58 % | 91 % → 90 % | 4,25 → 5,68 | 85 → 114                       | 226 → 196         |
| Mixta     | 85 % → 84 % | 85 % → 84 % | 41 %        | 4,06 → 4,98 | 81 → 100                       | 129 → 114         |
| Peregrina | 83 % → 79 % | 83 % → 79 % | 95 %        | 5,34 → 5,92 | 107 → 118                      | 263 → 293         |
| Primilla  | 79 % → 80 % | 79 % → 80 % | 39 % → 38 % | 3,81 → 4,77 | 76 → 95                        | 124 → 106         |

Alcotana, Caracara, Eleonora y Peregrina compran más y igual les sobran más puntos: llegan al tope de 6 con blancas más baratas que las genéricas que compraban antes.

### B7

B7 falla antes (p95 10,96 ms) y después (11,28 ms), con el mismo veredicto «solo informe». No lo causan las blancas:

- B7 cronometra carreras de `entriesOf` en el campo parejo (`apps/cli/src/balance/jobs.ts:280`), armadas con `neutralFixtureEntry`, sin habilidades del contenido. Las blancas no entran a esas carreras.
- Las otras barandas que corren ese mismo campo dan los mismos números antes y después (B1, B2, B3, B5 y B6).
- Las cinco corridas de B7 van de 9,8 a 13,4 ms antes y de 10,7 a 13,4 ms después: la diferencia de medianas (0,3 ms) está dentro de la dispersión de una misma corrida. La razón v3/v2, que no depende de la máquina, baja de 1,54 a 1,51.
- B7 falló también en el CI de #133, que no tocó el motor (dato de Federico).

#### B7 en el CI y el bench en la misma máquina

El B7 del CI cambia con el procesador que le toca a cada corrida, no con el código. Las dos corridas del mismo #134 dieron 6,23 y 3,83 ms; entre una y otra solo cambió el formato de este informe.

| Corrida del CI                                    | Procesador                | B7 (p95 crossing, mediana de 5) |
| ------------------------------------------------- | ------------------------- | ------------------------------: |
| #131                                              | AMD EPYC 9V45             |                   3,35 ms, pasa |
| #133 (solo tests)                                 | Intel Xeon Platinum 8573C |                  5,17 ms, falla |
| #134, primer push (`5833df2`)                     | Intel Xeon Platinum 8370C |                  6,23 ms, falla |
| #134, segundo push (`bdf4074`, solo este informe) | Intel Xeon 6975P-C        |                   3,83 ms, pasa |

`pnpm bench` en esta máquina (Intel Xeon @ 2,30 GHz, 4 núcleos), alternando una corrida de `playtest-ui` (`f19518f`) y una de esta rama, cinco de cada una. El bench corre un campo fijo de habilidades viejas, así que las blancas no entran: lo que mide es el mismo motor. p95 en ms:

| Pista         | Detalle | playtest-ui (5 corridas)          | Mediana | Esta rama (5 corridas)            | Mediana |
| ------------- | ------- | --------------------------------- | ------: | --------------------------------- | ------: |
| canyon        | results | 5,94 · 5,54 · 5,38 · 5,20 · 6,17  |    5,54 | 5,97 · 5,70 · 5,79 · 6,11 · 5,76  |    5,79 |
| canyon        | full    | 7,16 · 6,14 · 6,76 · 5,49 · 6,12  |    6,14 | 6,72 · 6,77 · 5,62 · 5,75 · 9,20  |    6,72 |
| sprint        | results | 2,83 · 2,67 · 2,85 · 2,70 · 2,63  |    2,70 | 2,87 · 2,41 · 2,46 · 2,48 · 3,21  |    2,48 |
| crossing (v3) | results | 9,21 · 7,66 · 9,48 · 8,73 · 8,17  |    8,73 | 8,04 · 8,38 · 7,26 · 10,10 · 7,31 |    8,04 |
| crossing (v3) | full    | 9,70 · 8,51 · 5,84 · 10,19 · 9,40 |    9,40 | 9,19 · 8,43 · 7,16 · 9,77 · 6,80  |    8,43 |
| sprint (v3)   | results | 3,47 · 3,44 · 3,13 · 5,08 · 2,85  |    3,44 | 3,43 · 3,39 · 2,58 · 2,94 · 3,38  |    3,38 |

Las dos ramas quedan dentro de la dispersión de una misma rama: canyon sube 0,25 ms de mediana y crossing (la pista de B7) baja 0,7 ms. Esta máquina es compartida y falla la puerta de 5 ms del canyon en las dos ramas, en las diez corridas.

### Lote de carrera

S1-S6 y S8 dan el mismo veredicto (el lote corre el motor v1 y las blancas no tienen `v1`; solo S7 juega temporadas v5, y sus carreras de meta explican la carrera de menos: 9934 → 9933). S7 se mueve dentro de su intervalo con 60 temporadas: Caracara 71,7 → 56,7 % [44,1-68,4], Cernícala 68,3 → 75,0 % (pasa de inconclusive a pass), Peregrina 60,0 → 65,0 %.

### Apéndice: todos los números, línea por línea

Cada línea de las salidas, en bloques de texto, con «antes → después» donde cambia un número; «-» y «+» marcan una línea que cambió de forma. Las salidas crudas están en el proyecto (`f7c/after` y `f7c/after1`).

#### Temporadas (sim:season-batch --ruleset v5 --runs 500), línea por línea

```text
ruleset v5
policy referencia  seeds batch-<i>
alcotana  runs 500  completed 80 → 77%  avg turns 45.4 → 45.1  win rate 93%
grades: SS 0%  S 1%  A 64 → 62%  B 15 → 13%  C 11 → 15%  D 7 → 6%  E 1%  F 1%  G 0 → 1%  (≥ B 80 → 77%; D12 gate 60%)
mean seasonScore 3172 → 3152 = stats 2832 → 2812 + skills 115 → 117 + races 225 → 223
mean final stats: agility 853 → 848  stamina 463 → 461  technique 488 → 484  courage 343 → 340  intelligence 685 → 678
goal races: 4.7 per season  won 93%  podium 100 → 99%  places 1st…8th 93.3 → 93.0 / 4.9 → 5.0 / 1.3 → 1.4 / 0.3 → 0.6 / 0.1 → 0.0 / 0.0 / 0.0 / 0.0 %  seasons that won every goal race 68 → 67%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T10 steps ≤ 1: passed 100 → 99%  reached 100%  passed/reached 100 → 99%  won/reached 100 → 99%
T20 overlook ≤ 1: passed 99 → 98%  reached 100 → 99%  passed/reached 99 → 98%  won/reached 99 → 98%
T30 steps ≤ 1: passed 90 → 91%  reached 99 → 98%  passed/reached 91 → 93%  won/reached 91 → 93%
T40 overlook ≤ 1: passed 81 → 78%  reached 90 → 91%  passed/reached 90 → 86%  won/reached 90 → 86%
T48 overlook ≤ 3: passed 80 → 77%  reached 81 → 78%  passed/reached 99 → 98%  won/reached 84 → 86%
skills learned 5.75 → 5.85 per season (unique included)  skill points left 207 → 287  simulator weeks 11.0 → 10.9
specialization (completed seasons, report only): stats ≥ 800 1.19  ≥ 1000 0.00  2nd − 3rd stat 195 → 193
stats at T12 (100 → 99% reached): agility 322  stamina 162  technique 171  courage 115  intelligence 189
stats at T24 (99 → 98% reached): agility 530  stamina 252 → 253  technique 273 → 274  courage 191 → 192  intelligence 339
stats at T36 (90 → 91% reached): agility 740  stamina 362 → 363  technique 390 → 389  courage 267  intelligence 531
stats at T46 (81 → 78% reached): agility 880  stamina 463 → 466  technique 492 → 491  courage 345 → 346  intelligence 680 → 682
goal failures by turn: T10:1 → 4  T20:5 → 8  T30:43 → 33  T40:44 → 63  T48:5 → 8
azora  runs 500  completed 78 → 77%  avg turns 44.3 → 44.6  win rate 34%
grades: SS 0%  S 0 → 1%  A 27 → 30%  B 51 → 47%  C 11 → 13%  D 0 → 1%  E 1%  F 1%  G 8 → 7%  (≥ B 78 → 77%; D12 gate 60%)
mean seasonScore 2916 → 2949 = stats 2749 → 2764 + skills 76 → 92 + races 92 → 93
mean final stats: agility 804 → 807  stamina 528 → 531  technique 428 → 432  courage 302 → 304  intelligence 687 → 689
goal races: 3.7 per season  won 34%  podium 73%  places 1st…8th 33.7 → 34.0 / 21.2 → 20.6 / 18.1 → 18.5 / 11.6 → 11.2 / 7.7 → 8.4 / 4.3 → 4.2 / 2.8 → 2.4 / 0.6 → 0.7 %  seasons that won every goal race 4 → 3%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 overlook ≤ 6: passed 92 → 93%  reached 100%  passed/reached 92 → 93%  won/reached 20 → 23%
T24 breakaway ≤ 6: passed 90 → 91%  reached 92 → 93%  passed/reached 98%  won/reached 43 → 42%
T36 circuit ≤ 6: passed 89 → 90%  reached 90 → 91%  passed/reached 99%  won/reached 36%
T46 ridge ≤ 4: passed 78 → 77%  reached 89 → 90%  passed/reached 88 → 86%  won/reached 37 → 35%
skills learned 3.78 → 4.62 per season (unique included)  skill points left 123 → 110  simulator weeks 11.0
specialization (completed seasons, report only): stats ≥ 800 1.18 → 1.16  ≥ 1000 0.00  2nd − 3rd stat 167 → 164
stats at T12 (100% reached): agility 287  stamina 192  technique 154  courage 109  intelligence 194
stats at T24 (92 → 93% reached): agility 479 → 478  stamina 293 → 294  technique 243  courage 187  intelligence 347 → 346
stats at T36 (90 → 91% reached): agility 676 → 673  stamina 421  technique 341  courage 252  intelligence 546 → 543
stats at T46 (89 → 90% reached): agility 832 → 827  stamina 534  technique 431 → 433  courage 302 → 304  intelligence 698 → 697
goal failures by turn: T12:40 → 34  T24:11  T36:5 → 6  T46:52 → 63
caracara  runs 500  completed 78 → 80%  avg turns 43.6 → 44.3  win rate 48 → 50%
grades: SS 0%  S 5 → 6%  A 48%  B 26%  C 10%  D 0 → 1%  E 1 → 0%  F 0%  G 11 → 9%  (≥ B 78 → 80%; D12 gate 60%)
mean seasonScore 3035 → 3081 = stats 2819 → 2855 + skills 102 → 109 + races 114 → 118
mean final stats: agility 766 → 777  stamina 625 → 632  technique 407 → 413  courage 316 → 320  intelligence 705 → 713
goal races: 3.6 → 3.7 per season  won 48 → 50%  podium 84%  places 1st…8th 48.3 → 49.8 / 21.8 / 14.1 → 12.6 / 7.3 → 8.2 / 4.2 / 2.7 → 2.1 / 1.4 → 0.9 / 0.3 → 0.6 %  seasons that won every goal race 9 → 13%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 breakaway ≤ 5: passed 89 → 91%  reached 100%  passed/reached 89 → 91%  won/reached 33 → 36%
T24 open-sky ≤ 6: passed 89 → 91%  reached 89 → 91%  passed/reached 99%  won/reached 50 → 51%
T36 canyon ≤ 5: passed 87 → 89%  reached 89 → 91%  passed/reached 98%  won/reached 56 → 59%
T46 open-sky ≤ 3: passed 78 → 80%  reached 87 → 89%  passed/reached 90%  won/reached 56 → 54%
skills learned 5.10 → 5.45 per season (unique included)  skill points left 127 → 159  simulator weeks 11.2 → 11.3
specialization (completed seasons, report only): stats ≥ 800 1.20 → 1.22  ≥ 1000 0.00  2nd − 3rd stat 93 → 94
stats at T12 (100% reached): agility 273  stamina 232  technique 162  courage 126  intelligence 204
stats at T24 (89 → 91% reached): agility 458 → 459  stamina 354  technique 243 → 242  courage 187  intelligence 388
stats at T36 (89 → 91% reached): agility 651 → 650  stamina 525  technique 335  courage 249 → 248  intelligence 571 → 572
stats at T46 (87 → 89% reached): agility 796 → 795  stamina 636  technique 419 → 418  courage 322 → 323  intelligence 734
goal failures by turn: T12:53 → 44  T24:4 → 3  T36:8 → 10  T46:43 → 44
cernicala  runs 500  completed 80%  avg turns 45.6 → 45.4  win rate 38 → 37%
grades: SS 0%  S 3%  A 48 → 52%  B 29 → 25%  C 13 → 12%  D 0%  E 1 → 2%  F 0%  G 5%  (≥ B 80%; D12 gate 60%)
mean seasonScore 3139 → 3137 = stats 2936 → 2926 + skills 100 → 110 + races 103 → 101
mean final stats: agility 832 → 830  stamina 537 → 535  technique 447 → 446  courage 315 → 314  intelligence 805 → 801
goal races: 3.8 per season  won 38 → 37%  podium 77%  places 1st…8th 38.1 → 37.4 / 23.8 / 15.3 → 15.4 / 9.5 → 11.2 / 7.8 → 6.7 / 3.1 → 2.9 / 1.8 → 2.1 / 0.5 %  seasons that won every goal race 5%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 overlook ≤ 6: passed 95%  reached 100%  passed/reached 95%  won/reached 27 → 28%
T24 breakaway ≤ 6: passed 94 → 93%  reached 95%  passed/reached 98%  won/reached 46 → 50%
T36 circuit ≤ 6: passed 93 → 92%  reached 94 → 93%  passed/reached 99%  won/reached 44%
T46 ridge ≤ 4: passed 80%  reached 93 → 92%  passed/reached 86 → 87%  won/reached 35 → 27%
skills learned 5.02 → 5.49 per season (unique included)  skill points left 125 → 136  simulator weeks 11.1 → 11.0
specialization (completed seasons, report only): stats ≥ 800 1.70 → 1.71  ≥ 1000 0.00  2nd − 3rd stat 255 → 257
stats at T12 (100% reached): agility 286  stamina 183  technique 174  courage 117  intelligence 254
stats at T24 (95% reached): agility 492  stamina 293  technique 258  courage 174  intelligence 435
stats at T36 (94 → 93% reached): agility 695 → 693  stamina 415 → 416  technique 353  courage 245 → 246  intelligence 653 → 655
stats at T46 (93 → 92% reached): agility 844 → 843  stamina 524 → 525  technique 443 → 444  courage 304 → 306  intelligence 811
goal failures by turn: T12:23 → 24  T24:8 → 10  T36:3 → 6  T46:65 → 58
chimanga  runs 500  completed 64 → 66%  avg turns 41.8 → 42.4  win rate 33 → 35%
grades: SS 0%  S 0 → 1%  A 26 → 29%  B 38 → 36%  C 18 → 17%  D 2 → 3%  E 2 → 1%  F 1%  G 13 → 11%  (≥ B 64 → 66%; D12 gate 60%)
mean seasonScore 2785 → 2839 = stats 2625 → 2660 + skills 74 → 89 + races 85 → 89
mean final stats: agility 737 → 749  stamina 563 → 568  technique 376 → 381  courage 277 → 280  intelligence 672 → 681
goal races: 3.5 → 3.6 per season  won 33 → 35%  podium 72 → 74%  places 1st…8th 33.3 → 34.6 / 21.6 → 21.2 / 16.8 → 17.8 / 11.6 → 12.1 / 8.7 → 6.3 / 4.3 → 4.4 / 2.9 → 2.3 / 0.8 → 1.2 %  seasons that won every goal race 3 → 5%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 breakaway ≤ 5: passed 87 → 89%  reached 100%  passed/reached 87 → 89%  won/reached 29 → 32%
T24 open-sky ≤ 6: passed 84 → 87%  reached 87 → 89%  passed/reached 97%  won/reached 33%
T36 canyon ≤ 5: passed 79 → 80%  reached 84 → 87%  passed/reached 94 → 92%  won/reached 35 → 37%
T46 open-sky ≤ 3: passed 64 → 66%  reached 79 → 80%  passed/reached 81 → 83%  won/reached 38%
skills learned 3.71 → 4.47 per season (unique included)  skill points left 110 → 107  simulator weeks 10.7 → 10.9
specialization (completed seasons, report only): stats ≥ 800 1.10 → 1.13  ≥ 1000 0.00  2nd − 3rd stat 118 → 124
stats at T12 (100% reached): agility 277  stamina 207  technique 148  courage 111  intelligence 196
stats at T24 (87 → 89% reached): agility 458 → 459  stamina 319 → 320  technique 229  courage 176  intelligence 373
stats at T36 (84 → 87% reached): agility 655 → 656  stamina 476  technique 321  courage 228 → 227  intelligence 566
stats at T46 (79 → 80% reached): agility 799 → 802  stamina 600 → 598  technique 399 → 400  courage 296 → 297  intelligence 725 → 728
goal failures by turn: T12:64 → 53  T24:14  T36:25 → 34  T46:75 → 68
eleonora  runs 500  completed 83 → 86%  avg turns 44.1 → 45.0  win rate 56 → 57%
grades: SS 0%  S 1%  A 37 → 40%  B 45%  C 6 → 5%  D 1%  E 0 → 1%  F 0%  G 9 → 7%  (≥ B 83 → 86%; D12 gate 60%)
mean seasonScore 2984 → 3040 = stats 2755 → 2799 + skills 103 → 111 + races 126 → 130
mean final stats: agility 770 → 782  stamina 597 → 608  technique 399 → 404  courage 287 → 292  intelligence 702 → 713
goal races: 3.7 → 3.8 per season  won 56 → 57%  podium 87 → 88%  places 1st…8th 55.7 → 56.5 / 21.5 → 20.8 / 10.2 → 10.6 / 5.7 / 3.0 → 3.5 / 2.0 → 1.9 / 1.5 → 0.7 / 0.4 → 0.3 %  seasons that won every goal race 15 → 17%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 breakaway ≤ 5: passed 91 → 93%  reached 100%  passed/reached 91 → 93%  won/reached 44 → 46%
T24 open-sky ≤ 6: passed 90 → 92%  reached 91 → 93%  passed/reached 99%  won/reached 58%
T36 canyon ≤ 5: passed 88 → 91%  reached 90 → 92%  passed/reached 98%  won/reached 55 → 60%
T46 open-sky ≤ 3: passed 83 → 86%  reached 88 → 91%  passed/reached 94 → 95%  won/reached 67 → 63%
skills learned 5.16 → 5.53 per season (unique included)  skill points left 135 → 167  simulator weeks 10.9 → 11.1
specialization (completed seasons, report only): stats ≥ 800 1.05 → 1.03  ≥ 1000 0.00  2nd − 3rd stat 111 → 112
stats at T12 (100% reached): agility 264  stamina 201  technique 153  courage 120  intelligence 204
stats at T24 (91 → 93% reached): agility 461 → 459  stamina 334  technique 231  courage 168  intelligence 362
stats at T36 (90 → 92% reached): agility 647 → 645  stamina 478  technique 320  courage 242  intelligence 563
stats at T46 (88 → 91% reached): agility 798 → 797  stamina 607 → 608  technique 403  courage 290  intelligence 716
goal failures by turn: T12:47 → 36  T24:4  T36:7  T46:28 → 22
lanaria  runs 500  completed 61 → 58%  avg turns 43.8 → 43.4  win rate 91 → 90%
grades: SS 0%  S 0%  A 41 → 47%  B 20 → 11%  C 31 → 32%  D 3 → 5%  E 2%  F 2%  G 1%  (≥ B 61 → 58%; D12 gate 60%)
mean seasonScore 2997 = stats 2701 → 2675 + skills 85 → 114 + races 212 → 208
mean final stats: agility 832 → 824  stamina 406 → 403  technique 466 → 463  courage 328 → 325  intelligence 669 → 659
goal races: 4.5 per season  won 91 → 90%  podium 98 → 99%  places 1st…8th 90.9 → 90.1 / 5.9 → 6.3 / 1.7 → 2.1 / 0.7 → 0.9 / 0.4 → 0.3 / 0.1 / 0.0 / 0.2 %  seasons that won every goal race 59 → 56%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T10 sprint ≤ 1: passed 99%  reached 100%  passed/reached 99%  won/reached 99%
T20 overlook ≤ 1: passed 97%  reached 99%  passed/reached 97 → 98%  won/reached 97 → 98%
T30 sprint ≤ 1: passed 92 → 90%  reached 97%  passed/reached 95 → 93%  won/reached 95 → 93%
T40 overlook ≤ 1: passed 63 → 59%  reached 92 → 90%  passed/reached 68 → 66%  won/reached 68 → 66%  < 80%
T48 sprint ≤ 3: passed 61 → 58%  reached 63 → 59%  passed/reached 97 → 98%  won/reached 94%
skills learned 4.25 → 5.68 per season (unique included)  skill points left 226 → 196  simulator weeks 10.6 → 10.4
specialization (completed seasons, report only): stats ≥ 800 1.24  ≥ 1000 0.00  2nd − 3rd stat 206 → 205
stats at T12 (99% reached): agility 307  stamina 162  technique 167 → 168  courage 119  intelligence 196
stats at T24 (97% reached): agility 521  stamina 253  technique 264  courage 182  intelligence 345 → 344
stats at T36 (92 → 90% reached): agility 731 → 733  stamina 359  technique 370  courage 256  intelligence 537 → 535
stats at T46 (63 → 59% reached): agility 882  stamina 427 → 431  technique 491 → 493  courage 342 → 343  intelligence 692 → 693
goal failures by turn: T10:3 → 4  T20:13 → 12  T30:25 → 33  T40:146 → 155  T48:9 → 5
mixta  runs 500  completed 85 → 84%  avg turns 45.9 → 46.3  win rate 41%
grades: SS 0%  S 1%  A 27 → 30%  B 57 → 53%  C 9 → 12%  D 0%  E 2 → 1%  F 1 → 0%  G 4 → 3%  (≥ B 85 → 84%; D12 gate 60%)
mean seasonScore 3013 → 3054 = stats 2822 → 2845 + skills 81 → 100 + races 109
mean final stats: agility 828 → 836  stamina 531 → 534  technique 443 → 447  courage 313 → 315  intelligence 707 → 713
goal races: 3.8 → 3.9 per season  won 41%  podium 80 → 79%  places 1st…8th 41.4 → 40.6 / 23.9 → 23.5 / 14.6 → 15.2 / 9.1 → 9.7 / 5.4 → 5.9 / 3.8 → 3.6 / 1.4 → 0.9 / 0.6 %  seasons that won every goal race 6 → 8%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 overlook ≤ 6: passed 96 → 97%  reached 100%  passed/reached 96 → 97%  won/reached 35 → 37%
T24 breakaway ≤ 6: passed 94 → 96%  reached 96 → 97%  passed/reached 98 → 99%  won/reached 39 → 40%
T36 circuit ≤ 6: passed 94 → 95%  reached 94 → 96%  passed/reached 100 → 99%  won/reached 49 → 48%
T46 ridge ≤ 4: passed 85 → 84%  reached 94 → 95%  passed/reached 91 → 88%  won/reached 44 → 37%
skills learned 4.06 → 4.98 per season (unique included)  skill points left 129 → 114  simulator weeks 11.0 → 11.1
specialization (completed seasons, report only): stats ≥ 800 1.17 → 1.14  ≥ 1000 0.00  2nd − 3rd stat 177 → 172
stats at T12 (100% reached): agility 275  stamina 171  technique 171  courage 127  intelligence 193
stats at T24 (96 → 97% reached): agility 478 → 479  stamina 290 → 289  technique 254 → 255  courage 169  intelligence 353 → 354
stats at T36 (94 → 96% reached): agility 678  stamina 412 → 411  technique 350 → 351  courage 242  intelligence 537 → 539
stats at T46 (94 → 95% reached): agility 829 → 830  stamina 518 → 516  technique 437 → 435  courage 303 → 304  intelligence 695
goal failures by turn: T12:18 → 16  T24:12 → 5  T36:2 → 3  T46:43 → 57
peregrina  runs 500  completed 83 → 79%  avg turns 46.3 → 45.8  win rate 95%
grades: SS 0%  S 1 → 2%  A 69%  B 12 → 9%  C 13 → 16%  D 4%  E 0%  F 0%  G 0%  (≥ B 83 → 79%; D12 gate 60%)
mean seasonScore 3251 → 3229 = stats 2912 → 2882 + skills 107 → 118 + races 232 → 229
mean final stats: agility 875 → 867  stamina 439 → 436  technique 520 → 514  courage 365 → 360  intelligence 713 → 704
goal races: 4.8 → 4.7 per season  won 95%  podium 99%  places 1st…8th 95.4 → 94.6 / 2.9 → 3.5 / 0.6 → 1.1 / 0.3 → 0.4 / 0.2 / 0.2 → 0.1 / 0.1 / 0.3 → 0.1 %  seasons that won every goal race 78 → 75%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T10 sprint ≤ 1: passed 100%  reached 100%  passed/reached 100%  won/reached 100%
T20 overlook ≤ 1: passed 100 → 99%  reached 100%  passed/reached 100%  won/reached 100%
T30 sprint ≤ 1: passed 95 → 94%  reached 100 → 99%  passed/reached 95 → 94%  won/reached 95 → 94%
T40 overlook ≤ 1: passed 85 → 81%  reached 95 → 94%  passed/reached 89 → 87%  won/reached 89 → 87%
T48 sprint ≤ 3: passed 83 → 79%  reached 85 → 81%  passed/reached 97%  won/reached 92%
skills learned 5.34 → 5.92 per season (unique included)  skill points left 263 → 293  simulator weeks 11.2 → 11.0
specialization (completed seasons, report only): stats ≥ 800 1.26 → 1.24  ≥ 1000 0.00  2nd − 3rd stat 194 → 190
stats at T12 (100% reached): agility 336  stamina 172  technique 179  courage 129  intelligence 207
stats at T24 (100 → 99% reached): agility 558 → 559  stamina 265  technique 277  courage 200  intelligence 355
stats at T36 (95 → 94% reached): agility 765 → 766  stamina 379 → 380  technique 383  courage 279  intelligence 548 → 547
stats at T46 (85 → 81% reached): agility 891  stamina 448  technique 509  courage 368 → 370  intelligence 695 → 692
- goal failures by turn: T30:23  T40:52  T48:11
+ goal failures by turn: T10:2  T20:1  T30:28  T40:63  T48:11
primilla  runs 500  completed 79 → 80%  avg turns 44.2 → 44.7  win rate 39 → 38%
grades: SS 0%  S 0 → 1%  A 27 → 30%  B 52 → 50%  C 10%  D 0%  E 1%  F 1%  G 9 → 7%  (≥ B 79 → 80%; D12 gate 60%)
mean seasonScore 2923 → 2976 = stats 2747 → 2780 + skills 76 → 95 + races 99 → 100
mean final stats: agility 793 → 805  stamina 511 → 516  technique 412 → 417  courage 297 → 300  intelligence 734 → 743
goal races: 3.7 per season  won 39 → 38%  podium 76%  places 1st…8th 39.3 → 38.4 / 21.1 → 20.7 / 15.1 → 16.8 / 10.4 → 11.1 / 7.0 → 6.3 / 3.7 / 2.8 → 1.8 / 0.6 → 1.2 %  seasons that won every goal race 5%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 overlook ≤ 6: passed 91 → 93%  reached 100%  passed/reached 91 → 93%  won/reached 23%
T24 breakaway ≤ 6: passed 89 → 91%  reached 91 → 93%  passed/reached 98 → 97%  won/reached 48 → 50%
T36 circuit ≤ 6: passed 89 → 90%  reached 89 → 91%  passed/reached 100 → 99%  won/reached 49 → 50%
T46 ridge ≤ 4: passed 79 → 80%  reached 89 → 90%  passed/reached 89%  won/reached 38 → 32%
skills learned 3.81 → 4.77 per season (unique included)  skill points left 124 → 106  simulator weeks 10.7 → 10.8
specialization (completed seasons, report only): stats ≥ 800 1.33 → 1.36  ≥ 1000 0.00  2nd − 3rd stat 222 → 225
stats at T12 (100% reached): agility 279  stamina 173  technique 157  courage 113  intelligence 225
stats at T24 (91 → 93% reached): agility 480  stamina 281 → 280  technique 243  courage 166  intelligence 395 → 393
stats at T36 (89 → 91% reached): agility 682 → 683  stamina 406  technique 331  courage 239  intelligence 597 → 598
stats at T46 (89 → 90% reached): agility 824 → 827  stamina 516 → 515  technique 415 → 416  courage 298  intelligence 755
goal failures by turn: T12:43 → 34  T24:10 → 12  T36:2 → 3  T46:49
```


#### Lote de carrera (sim:batch --ruleset v5 --runs 10000), línea por línea

```text
balance: FAIL (pr, 9934 → 9933 races, engine v1)
1. Style win rate over all courses, equal stats: pass (4 / 0 / 0)
2. Manufacturer win rate in home and weak cells: fail (2 / 4 / 4)
3. Generic vs signature, same Falconess (ratio of wins): inconclusive (0 / 0 / 9)
4. Skill leave-one-out: mean gain: inconclusive (27 / 0 / 4)
5. Part ablation: carrier win-rate gain: pass (24 / 0 / 0)
6. Same-build finish-time dispersion σ/mean: pass (3 / 0 / 0)
7. Season grade ≥ B with the fixed policy: inconclusive (0 → 1 / 0 / 3 → 2)
8. Intelligence never lowers the win rate: inconclusive (3 / 0 / 1)
timing: 9280 engine races, 35.1 → 36.5 s engine, 3.78 → 3.93 ms/race, wall 16.8 → 17.9 s, 3 worker(s)
- report: /tmp/bal/after/balance.json
+ report: /tmp/bal/after1/balance.json
- markdown: /tmp/bal/after/balance.md
+ markdown: /tmp/bal/after1/balance.md
```


#### Lote de carrera: tabla de métricas (balance.md), línea por línea

En bloque de texto porque la salida ya trae tablas. «a → b» donde cambia un número; «-» y «+» marcan una línea que cambió de forma.

```text
<!-- falconess-balance-report -->
## Balance report: **FAIL**
`pr` profile · 9 934 → 933 races (10 000 planned) · ruleset `v5` · engine `v1` · season goal races `v1` · seeds `<profile>/<scenario>/<course>/<cell>/<k>` · DNF 0
Timing: 9 280 engine races in 35.1 → 36.5 s (3.78 → 3.93 ms per race), 180 seasons in 9.4 → 9.5 s, wall 16.8 → 17.9 s on 3 worker(s).
| # | Metric | Target | Cells pass / fail / inconclusive | Verdict |
| --- | --- | --- | --- | --- |
| 1 | Style win rate over all courses, equal stats (S1) | each style 15-35 % (mean of the course rates) | 4 / 0 / 0 | pass |
| 2 | Manufacturer win rate in home and weak cells (S2) | home 30-45 %, weak ≤ 15 % (one designated entry each: fair share 12.5 %) | 2 / 4 / 4 | **FAIL** |
| 3 | Generic vs signature, same Falconess (ratio of wins) (S3) | 0.85-0.90 in every (pair, course) cell (the signature wins 52.6-54.1 %) | 0 / 0 / 9 | inconclusive |
| 4 | Skill leave-one-out: mean gain (S4) | 0.5-8 m in every (skill, course) cell where the trigger can occur | 27 / 0 / 4 | inconclusive |
| 5 | Part ablation: carrier win-rate gain (S5) | ≤ 3 points on every course (pr: paired time gain converted at S6's σ) | 24 / 0 / 0 | pass |
| 6 | Same-build finish-time dispersion σ/mean (S6) | 0.8-2 % of the mean time on every course | 3 / 0 / 0 | pass |
| 7 | Season grade ≥ B with the fixed policy (S7) | ≥ 60 % of seasons per Falconess | 0 → 1 / 0 / 3 → 2 | inconclusive |
| 8 | Intelligence never lowers the win rate (S8) | adjacent-I win-rate difference, pooled over styles and courses, not significantly negative | 3 / 0 / 1 | inconclusive |
_Verdicts (§25.2.1): pass = the 95 % interval lies inside the target; fail = entirely outside; inconclusive = straddles an edge (the next `full` run decides)._
### 1. Style win rate over all courses, equal stats (S1): pass
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| all/dive | 27.7 % | [25.2, 30.3] % | 15.0-35.0 % | 1200 | pass | mean of 3 course(s) |
| all/hover | 25.3 % | [23.0, 27.9] % | 15.0-35.0 % | 1200 | pass | mean of 3 course(s) |
| all/glide | 24.1 % | [21.7, 26.6] % | 15.0-35.0 % | 1200 | pass | mean of 3 course(s) |
| all/ground | 22.9 % | [20.6, 25.4] % | 15.0-35.0 % | 1200 | pass | mean of 3 course(s) |
- S1: 8 neutral fixtures (rule none, PW 1.0), 2 per style, stats 600, no skills, lanes shuffled per seed; dead heats for first split the win.
- Interval: Wilson at the mean of the courses with n = their races.
### 2. Manufacturer win rate in home and weak cells (S2): **FAIL**
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| altair/sprint | 13.5 % | [9.4, 18.9] % | ≤ 15.0 % | 200 | inconclusive | weak |
| altair/canyon | 10.5 % | [7.0, 15.5] % | 30.0-45.0 % | 200 | **FAIL** | home |
| boneyard/sprint | 6.5 % | [3.8, 10.8] % | ≤ 15.0 % | 200 | pass | weak |
| boneyard/ridge | 9.0 % | [5.8, 13.8] % | 30.0-45.0 % | 200 | **FAIL** | home |
| koryu/sprint | 20.0 % | [15.0, 26.1] % | 30.0-45.0 % | 200 | **FAIL** | home |
| koryu/ridge | 14.0 % | [9.9, 19.5] % | 30.0-45.0 % | 200 | **FAIL** | home |
| lumiere/ridge | 14.5 % | [10.3, 20.0] % | ≤ 15.0 % | 200 | inconclusive | weak |
| steinhaus/sprint | 11.5 % | [7.8, 16.7] % | ≤ 15.0 % | 200 | inconclusive | weak |
| steinhaus/ridge | 9.0 % | [5.8, 13.8] % | ≤ 15.0 % | 200 | pass | weak |
| steinhaus/canyon | 12.0 % | [8.2, 17.2] % | ≤ 15.0 % | 200 | inconclusive | weak |
- S2 real frames: one designated entry per manufacturer (uniform non-signature frame, base 600, letters B, no skills, parts or quirks) + 3 neutral hover fillers; win share of the designated entry, dead heats split.
- A course matching both home and weak is neutral and only reported. The equal-PW variant is a sanity table (diagnostics), not gated.
### 3. Generic vs signature, same Falconess (ratio of wins) (S3): inconclusive
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| caracara/sprint | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| caracara/ridge | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| caracara/canyon | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| cernicala/sprint | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| cernicala/ridge | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| cernicala/canyon | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| peregrina/sprint | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| peregrina/ridge | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| peregrina/canyon | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
- S3: 1v1, both lane orders of one seed form a paired sample; both entries are the same Falconess (base 600, her letters, her unique skill as the only active, no parts or quirks).
- Ratio = generic wins / signature wins (a dead heat counts half each). A sample is a signature sweep, a split or a generic sweep; interval: paired score interval (Tango) of the difference of the two sweep rates, mapped to the signature's share 0.5 + Δ / 2 and through (1 − p) / p (ADR-0005 Pasada 2).
- pr: a metric 3 cell fails only when its z = 5 score interval lies outside the band as well (ADR-0005 Pasada 2: false fail ≤ 5e-7 per cell at a band edge; at 150 samples, 40 or more signature sweeps, share ≥ 63.3 %, or 16 or more generic sweeps, share ≤ 44.7 %). The band is 1.4 points of share and a 150-sample 95 % interval 2.5-5.5, so a 95 % fail alone cannot be told from a cell near a band edge and the fixed pr seeds would repeat it on every PR: it reads inconclusive and says so in its note, and the full profile (4000-8000 samples per cell) decides. No pr cell can pass at 150 samples: only the full profile can pass one.
### 4. Skill leave-one-out: mean gain (S4): inconclusive
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| canyon-sense/canyon | 0.66 m | [0.57, 0.76] m | 0.50-8.00 m | 20 | pass |  |
| clean-start/sprint | 4.56 m | [4.13, 4.98] m | 0.50-8.00 m | 20 | pass |  |
| clean-start/ridge | 5.24 m | [4.70, 5.77] m | 0.50-8.00 m | 20 | pass |  |
| clean-start/canyon | 4.09 m | [3.70, 4.48] m | 0.50-8.00 m | 20 | pass |  |
| cool-head/sprint | 1.46 m | [1.37, 1.54] m | 0.50-8.00 m | 20 | pass |  |
| cool-head/ridge | 1.30 m | [1.07, 1.54] m | 0.50-8.00 m | 20 | pass |  |
| cool-head/canyon | 1.36 m | [1.23, 1.49] m | 0.50-8.00 m | 20 | pass |  |
| corner-carver/sprint | 0.64 m | [-0.05, 1.33] m | 0.50-8.00 m | 20 | inconclusive |  |
| gravity-friend/ridge | 0.88 m | [0.33, 1.44] m | 0.50-8.00 m | 20 | inconclusive |  |
| hill-lungs/canyon | 0.92 m | [0.69, 1.16] m | 0.50-8.00 m | 20 | pass |  |
| iron-wings/sprint | 0.78 m | [0.52, 1.04] m | 0.50-8.00 m | 20 | pass |  |
| iron-wings/ridge | 1.10 m | [0.52, 1.68] m | 0.50-8.00 m | 20 | pass |  |
| iron-wings/canyon | 1.08 m | [0.84, 1.32] m | 0.50-8.00 m | 20 | pass |  |
| last-gasp/sprint | 1.49 m | [1.27, 1.71] m | 0.50-8.00 m | 20 | pass |  |
| last-gasp/ridge | 1.39 m | [1.17, 1.62] m | 0.50-8.00 m | 20 | pass |  |
| last-gasp/canyon | 0.80 m | [0.72, 0.88] m | 0.50-8.00 m | 20 | pass |  |
| lead-guard/sprint | 1.00 m | [0.90, 1.09] m | 0.50-8.00 m | 20 | pass |  |
| lead-guard/ridge | 1.09 m | [0.75, 1.43] m | 0.50-8.00 m | 20 | pass |  |
| lead-guard/canyon | 0.65 m | [0.50, 0.79] m | 0.50-8.00 m | 20 | pass |  |
| pack-shadow/sprint | 1.18 m | [0.94, 1.43] m | 0.50-8.00 m | 20 | pass |  |
| pack-shadow/ridge | 0.66 m | [0.33, 0.98] m | 0.50-8.00 m | 20 | inconclusive |  |
| pack-shadow/canyon | 0.79 m | [0.63, 0.95] m | 0.50-8.00 m | 20 | pass |  |
| scavenger-stride/ridge | 2.23 m | [1.98, 2.49] m | 0.50-8.00 m | 20 | pass |  |
| second-wind/sprint | 1.56 m | [1.48, 1.65] m | 0.50-8.00 m | 20 | pass |  |
| second-wind/ridge | 1.63 m | [1.53, 1.73] m | 0.50-8.00 m | 20 | pass |  |
| second-wind/canyon | 0.46 m | [0.39, 0.53] m | 0.50-8.00 m | 20 | inconclusive |  |
| stoop-strike/ridge | 3.74 m | [3.47, 4.00] m | 0.50-8.00 m | 20 | pass |  |
| water-skimmer/canyon | 0.98 m | [0.94, 1.02] m | 0.50-8.00 m | 20 | pass |  |
| wind-hover/sprint | 0.64 m | [0.54, 0.75] m | 0.50-8.00 m | 20 | pass |  |
| wind-hover/ridge | 1.05 m | [0.69, 1.41] m | 0.50-8.00 m | 20 | pass |  |
| wind-hover/canyon | 0.81 m | [0.67, 0.94] m | 0.50-8.00 m | 20 | pass |  |
- S4: the S1 field where every runner carries the skill; paired runs per seed, 'off' disables it on all 8 (draws aligned, D49). Gain per runner = (timeOff − timeOn) × L / timeOff, mean over 8 runners, then over seeds.
- Position triggers fire for whoever is in range in the 'on' run: the gain is the skill's value in a field where everyone has it.
### 5. Part ablation: carrier win-rate gain (S5): pass
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| altair-battery/sprint | 1.3 pts | [1.2, 1.5] pts | ≤ 3.0 pts | 30 | pass | time gain 0.088 % at σ 1.23 % |
| altair-battery/ridge | 0.5 pts | [-0.2, 1.2] pts | ≤ 3.0 pts | 30 | pass | time gain 0.038 % at σ 1.34 % |
| altair-battery/canyon | 0.1 pts | [-0.2, 0.5] pts | ≤ 3.0 pts | 30 | pass | time gain 0.007 % at σ 0.95 % |
| altair-firmware/sprint | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 1.23 % |
| altair-firmware/ridge | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 1.34 % |
| altair-firmware/canyon | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 0.95 % |
| boneyard-battery/sprint | 1.9 pts | [1.7, 2.1] pts | ≤ 3.0 pts | 30 | pass | time gain 0.124 % at σ 1.23 % |
| boneyard-battery/ridge | 1.5 pts | [1.0, 2.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0.108 % at σ 1.34 % |
| boneyard-battery/canyon | 1.1 pts | [0.6, 1.6] pts | ≤ 3.0 pts | 30 | pass | time gain 0.057 % at σ 0.95 % |
| koryu-firmware/sprint | 0.6 pts | [0.4, 0.8] pts | ≤ 3.0 pts | 30 | pass | time gain 0.04 % at σ 1.23 % |
| koryu-firmware/ridge | 0.8 pts | [0.5, 1.1] pts | ≤ 3.0 pts | 30 | pass | time gain 0.062 % at σ 1.34 % |
| koryu-firmware/canyon | 0.8 pts | [0.5, 1.2] pts | ≤ 3.0 pts | 30 | pass | time gain 0.043 % at σ 0.95 % |
| lumiere-stabilizer/sprint | 2.1 pts | [1.5, 2.7] pts | ≤ 3.0 pts | 30 | pass | time gain 0.136 % at σ 1.23 % |
| lumiere-stabilizer/ridge | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 1.34 % |
| lumiere-stabilizer/canyon | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 0.95 % |
| lumiere-turbine/sprint | -0.1 pts | [-0.5, 0.4] pts | ≤ 3.0 pts | 30 | pass | time gain -0.005 % at σ 1.23 % |
| lumiere-turbine/ridge | 0.0 pts | [-0.2, 0.2] pts | ≤ 3.0 pts | 30 | pass | time gain 0.001 % at σ 1.34 % |
| lumiere-turbine/canyon | -0.0 pts | [-0.1, 0.1] pts | ≤ 3.0 pts | 30 | pass | time gain -0.001 % at σ 0.95 % |
| steinhaus-stabilizer/sprint | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 1.23 % |
| steinhaus-stabilizer/ridge | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 1.34 % |
| steinhaus-stabilizer/canyon | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 0.95 % |
| steinhaus-turbine/sprint | -1.8 pts | [-3.3, -0.2] pts | ≤ 3.0 pts | 30 | pass | time gain -0.134 % at σ 1.23 % |
| steinhaus-turbine/ridge | 0.2 pts | [0.1, 0.2] pts | ≤ 3.0 pts | 30 | pass | time gain 0.012 % at σ 1.34 % |
| steinhaus-turbine/canyon | 0.2 pts | [0.0, 0.3] pts | ≤ 3.0 pts | 30 | pass | time gain 0.009 % at σ 0.95 % |
- S5: the S1 field; the carrier is the runner in lane k mod 8 with fixtureBuild(content, [part], []), paired against the plain fixture.
- pr: the paired time gain (draws coincide) is converted to points with the equal-field model (one runner δ faster than 7 others, normal times of relative σ = this run's S6 value).
### 6. Same-build finish-time dispersion σ/mean (S6): pass
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| sprint | 1.23 % | [1.15, 1.32] % | 0.80-2.00 % | 400 | pass |  |
| ridge | 1.34 % | [1.24, 1.43] % | 0.80-2.00 % | 400 | pass |  |
| canyon | 0.95 % | [0.88, 1.01] % | 0.80-2.00 % | 400 | pass |  |
- S6: no extra races; each of the 8 S1 runners is a fixed build over the S1 seeds; value = mean over the 8 runners. Field interactions add a little variance (R10).
- Interval: σ × (1 ± 1.96 / √(2(N − 1))) with N = races per course.
### 7. Season grade ≥ B with the fixed policy (S7): inconclusive
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| caracara | 71.7 → 56.7 % | [59.2 → 44.1, 81.5 → 68.4] % | ≥ 60.0 % | 60 | inconclusive |  |
- | cernicala | 68.3 % | [55.8, 78.7] % | ≥ 60.0 % | 60 | inconclusive |  |
+ | cernicala | 75.0 % | [62.8, 84.2] % | ≥ 60.0 % | 60 | pass |  |
| peregrina | 60.0 → 65.0 % | [47.4 → 52.4, 71.4 → 75.8] % | ≥ 60.0 % | 60 | inconclusive |  |
- S7: seasons through the season engine with the reference policy 'attentive' (Agility as the pillar plus the Stamina her goals ask for; rest when vigor adds 10 % to the failure chance, simulator on a tired week, race in her best letter) (repairing a frame below 50 % durability, learning the useful generic actives its skill points pay for) and the reference hangar (shiden, mule, nimbus, falke); metric = share of seasons with gradeFor ≥ B (score ≥ 2550 and no failed goal).
- S7 DNF check: the season keeps only the player's result, so the batch's DNF count covers her goal races (a DNF is recorded with the course's maxTicks) but not the rivals in them.
### 8. Intelligence never lowers the win rate (S8): inconclusive
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| 300-510 | 6.7 pts | [3.3, 10.0] pts | ≥ 0.0 pts | 240 | pass |  |
| 510-600 | 2.1 pts | [0.3, 3.9] pts | ≥ 0.0 pts | 240 | pass |  |
| 600-630 | 0.4 pts | [-0.4, 1.2] pts | ≥ 0.0 pts | 240 | inconclusive |  |
| 630-1000 | 20.4 pts | [15.3, 25.5] pts | ≥ 0.0 pts | 240 | pass |  |
- S8: 8 neutral fixtures of one style, stats 600; the measured runner (lane k mod 8) at I 300 / 510 / 600 / 630 / 1000 with shared seeds, so adjacent-I differences are paired.
- A step fails only when its 95 % interval lies entirely below 0; an interval straddling 0 is inconclusive.
<details><summary>Diagnostics (13 tables)</summary>
#### S1 style win rate per course (%)
| course | races | dive | hover | glide | ground |
| --- | --- | --- | --- | --- | --- |
| sprint | 400 | 28.2 | 24.8 | 22.8 | 24.3 |
| ridge | 400 | 29.8 | 28.7 | 21 | 20.5 |
| canyon | 400 | 25 | 22.5 | 28.5 | 24 |
#### S1 mean phase splits (s)
| course | style | start | middle | final |
| --- | --- | --- | --- | --- |
| sprint | dive | 10.8 | 27.03 | 17.06 |
| sprint | hover | 10.8 | 27.05 | 17.1 |
| sprint | glide | 10.53 | 26.91 | 17.5 |
| sprint | ground | 10.6 | 26.81 | 17.53 |
| ridge | dive | 16.6 | 42.16 | 27.78 |
| ridge | hover | 16.77 | 41.86 | 27.83 |
| ridge | glide | 16.8 | 41.9 | 27.94 |
| ridge | ground | 16.67 | 41.9 | 28.1 |
| canyon | dive | 24.05 | 64.58 | 47.01 |
| canyon | hover | 23.98 | 64.42 | 47.16 |
| canyon | glide | 23.83 | 64.2 | 47.47 |
| canyon | ground | 23.91 | 64.26 | 47.25 |
_From ledger.phaseTicks / 15, mean over the style's two runners._
#### S2 real frames: every cell
| manufacturer | course | cell | win % | 95 % lo | 95 % hi | verdict |
| --- | --- | --- | --- | --- | --- | --- |
| altair | sprint | weak | 13.5 | 9.4 | 18.9 | gated above |
| boneyard | sprint | weak | 6.5 | 3.8 | 10.8 | gated above |
| koryu | sprint | home | 20 | 15 | 26.1 | gated above |
| lumiere | sprint | none | 13 | 9 | 18.4 | reported only |
| steinhaus | sprint | weak | 11.5 | 7.8 | 16.7 | gated above |
| none (3 runners) | sprint | fillers | 35.5 | 29.2 | 42.3 | reported only |
| altair | ridge | none | 12.5 | 8.6 | 17.8 | reported only |
| boneyard | ridge | home | 9 | 5.8 | 13.8 | gated above |
| koryu | ridge | home | 14 | 9.9 | 19.5 | gated above |
| lumiere | ridge | weak | 14.5 | 10.3 | 20 | gated above |
| steinhaus | ridge | weak | 9 | 5.8 | 13.8 | gated above |
| none (3 runners) | ridge | fillers | 41 | 34.4 | 47.9 | reported only |
| altair | canyon | home | 10.5 | 7 | 15.5 | gated above |
| boneyard | canyon | none | 15.5 | 11.1 | 21.2 | reported only |
| koryu | canyon | neutral | 13 | 9 | 18.4 | reported only |
| lumiere | canyon | none | 7.5 | 4.6 | 12 | reported only |
| steinhaus | canyon | weak | 12 | 8.2 | 17.2 | gated above |
| none (3 runners) | canyon | fillers | 41.5 | 34.9 | 48.4 | reported only |
#### S2 equal-PW variant (sanity): designated entries on the neutral fixture with their rule, style hover
| manufacturer | course | cell | win % | 95 % lo | 95 % hi | verdict |
| --- | --- | --- | --- | --- | --- | --- |
| altair | sprint | weak | 2 | 0.9 | 4.3 | pass |
| boneyard | sprint | weak | 0 | 0 | 1.3 | pass |
| koryu | sprint | home | 15 | 11.4 | 19.5 | fail |
| lumiere | sprint | none | 37.3 | 32.1 | 42.9 | reported only |
| steinhaus | sprint | weak | 17 | 13.2 | 21.7 | inconclusive |
| none (3 runners) | sprint | fillers | 28.7 | 23.8 | 34 | reported only |
| altair | ridge | none | 2.7 | 1.4 | 5.2 | reported only |
| boneyard | ridge | home | 16.3 | 12.6 | 20.9 | fail |
| koryu | ridge | home | 11.3 | 8.2 | 15.4 | fail |
| lumiere | ridge | weak | 19 | 15 | 23.8 | inconclusive |
| steinhaus | ridge | weak | 13.3 | 9.9 | 17.6 | inconclusive |
| none (3 runners) | ridge | fillers | 37.3 | 32.1 | 42.9 | reported only |
| altair | canyon | home | 30.3 | 25.4 | 35.8 | inconclusive |
| boneyard | canyon | none | 7 | 4.6 | 10.5 | reported only |
| koryu | canyon | neutral | 7.3 | 4.9 | 10.9 | reported only |
| lumiere | canyon | none | 24 | 19.5 | 29.1 | reported only |
| steinhaus | canyon | weak | 7 | 4.6 | 10.5 | pass |
| none (3 runners) | canyon | fillers | 24.3 | 19.8 | 29.5 | reported only |
#### S1 real-frame variant (diagnostic): style win rate in the S2 real-frame field (%)
| course | races | dive | hover | glide | ground |
| --- | --- | --- | --- | --- | --- |
| sprint | 200 | 19.5 | 47.5 | 13.5 | 19.5 |
| ridge | 200 | 20 | 53.5 | 14.5 | 12 |
| canyon | 200 | 8 | 51 | 20 | 21 |
_Read from the S2 real-frame races (5 designated real frames + 3 neutral hover fillers): measures frame power more than style (every dive frame is PW 1.4), so it is never gated._
#### S6 real-frame dispersion (diagnostic): σ/mean per designated frame in the S2 real-frame field (%)
| frame | course | races | σ/mean % | 95 % lo | 95 % hi |
| --- | --- | --- | --- | --- | --- |
| erzherzog | canyon | 93 | 0.97 | 0.83 | 1.11 |
| erzherzog | ridge | 106 | 1.32 | 1.15 | 1.5 |
| erzherzog | sprint | 114 | 1.28 | 1.12 | 1.45 |
| etoile | canyon | 100 | 0.99 | 0.85 | 1.13 |
| etoile | ridge | 99 | 1.42 | 1.22 | 1.62 |
| etoile | sprint | 109 | 1.21 | 1.05 | 1.38 |
| falke | canyon | 107 | 0.96 | 0.83 | 1.09 |
| falke | ridge | 94 | 1.22 | 1.05 | 1.4 |
| falke | sprint | 86 | 1.23 | 1.05 | 1.42 |
| hayate | canyon | 109 | 0.96 | 0.83 | 1.09 |
| hayate | ridge | 96 | 1.3 | 1.11 | 1.48 |
| hayate | sprint | 100 | 1.15 | 0.99 | 1.31 |
| horizon | canyon | 100 | 1 | 0.86 | 1.14 |
| horizon | ridge | 95 | 1.39 | 1.19 | 1.59 |
| horizon | sprint | 91 | 1.19 | 1.02 | 1.36 |
| kite | canyon | 113 | 1 | 0.87 | 1.13 |
| kite | ridge | 89 | 1.43 | 1.22 | 1.64 |
| kite | sprint | 93 | 1.19 | 1.02 | 1.36 |
| mule | canyon | 87 | 0.95 | 0.81 | 1.09 |
| mule | ridge | 111 | 1.32 | 1.14 | 1.49 |
| mule | sprint | 107 | 1.17 | 1.02 | 1.33 |
| nimbus | canyon | 100 | 0.97 | 0.83 | 1.1 |
| nimbus | ridge | 105 | 1.29 | 1.12 | 1.47 |
| nimbus | sprint | 109 | 2.01 | 1.74 | 2.28 |
| shiden | canyon | 91 | 1.05 | 0.89 | 1.2 |
| shiden | ridge | 104 | 1.37 | 1.18 | 1.55 |
| shiden | sprint | 100 | 1.21 | 1.05 | 1.38 |
| sylphe | canyon | 100 | 0.91 | 0.79 | 1.04 |
| sylphe | ridge | 101 | 1.36 | 1.17 | 1.55 |
| sylphe | sprint | 91 | 1.4 | 1.19 | 1.6 |
_shiden is the hp-tight reference of R6 (≈ 0.61 % on the sprint at revision 2)._
#### S5 part ablation detail
| part | course | seeds | Δwin pts | 95 % lo | 95 % hi | without % | time gain % | 95 % lo | 95 % hi | metres | S6 σ % | converted pts |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| altair-battery | sprint | 30 | 0 | 0 | 0 | 16.7 | 0.088 | 0.079 | 0.097 | 1.05 | 1.23 | 1.3 |
| altair-battery | ridge | 30 | 0 | 0 | 0 | 13.3 | 0.038 | -0.012 | 0.088 | 0.76 | 1.34 | 0.5 |
| altair-battery | canyon | 30 | 0 | 0 | 0 | 6.7 | 0.007 | -0.012 | 0.025 | 0.21 | 0.95 | 0.1 |
| altair-firmware | sprint | 30 | 0 | 0 | 0 | 6.7 | 0 | 0 | 0 | 0 | 1.23 | 0 |
| altair-firmware | ridge | 30 | 0 | 0 | 0 | 13.3 | 0 | 0 | 0 | 0 | 1.34 | 0 |
| altair-firmware | canyon | 30 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0.95 | 0 |
| boneyard-battery | sprint | 30 | 3.3 | -3.2 | 9.9 | 10 | 0.124 | 0.11 | 0.138 | 1.48 | 1.23 | 1.9 |
| boneyard-battery | ridge | 30 | 0 | 0 | 0 | 0 | 0.108 | 0.071 | 0.144 | 2.15 | 1.34 | 1.5 |
| boneyard-battery | canyon | 30 | 0 | 0 | 0 | 20 | 0.057 | 0.03 | 0.084 | 1.7 | 0.95 | 1.1 |
| koryu-firmware | sprint | 30 | 0 | 0 | 0 | 13.3 | 0.04 | 0.026 | 0.054 | 0.48 | 1.23 | 0.6 |
| koryu-firmware | ridge | 30 | 0 | 0 | 0 | 13.3 | 0.062 | 0.04 | 0.084 | 1.24 | 1.34 | 0.8 |
| koryu-firmware | canyon | 30 | 0 | 0 | 0 | 3.3 | 0.043 | 0.025 | 0.06 | 1.28 | 0.95 | 0.8 |
| lumiere-stabilizer | sprint | 30 | 6.7 | -2.4 | 15.7 | 3.3 | 0.136 | 0.099 | 0.173 | 1.63 | 1.23 | 2.1 |
| lumiere-stabilizer | ridge | 30 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 1.34 | 0 |
| lumiere-stabilizer | canyon | 30 | 0 | 0 | 0 | 20 | 0 | 0 | 0 | 0 | 0.95 | 0 |
| lumiere-turbine | sprint | 30 | 0 | 0 | 0 | 10 | -0.005 | -0.036 | 0.026 | -0.06 | 1.23 | -0.1 |
| lumiere-turbine | ridge | 30 | 0 | 0 | 0 | 20 | 0.001 | -0.014 | 0.016 | 0.02 | 1.34 | 0 |
| lumiere-turbine | canyon | 30 | 0 | 0 | 0 | 3.3 | -0.001 | -0.005 | 0.003 | -0.03 | 0.95 | 0 |
| steinhaus-stabilizer | sprint | 30 | 0 | 0 | 0 | 20 | 0 | 0 | 0 | 0 | 1.23 | 0 |
| steinhaus-stabilizer | ridge | 30 | 0 | 0 | 0 | 20 | 0 | 0 | 0 | 0 | 1.34 | 0 |
| steinhaus-stabilizer | canyon | 30 | 0 | 0 | 0 | 13.3 | 0 | 0 | 0 | 0 | 0.95 | 0 |
| steinhaus-turbine | sprint | 30 | -3.3 | -9.9 | 3.2 | 10 | -0.134 | -0.253 | -0.014 | -1.61 | 1.23 | -1.8 |
| steinhaus-turbine | ridge | 30 | 0 | 0 | 0 | 13.3 | 0.012 | 0.011 | 0.013 | 0.24 | 1.34 | 0.2 |
| steinhaus-turbine | canyon | 30 | 0 | 0 | 0 | 6.7 | 0.009 | 0.003 | 0.015 | 0.27 | 0.95 | 0.2 |
_Δwin pts is measured directly; converted pts uses the time gain and this run's S6 σ (the pr verdict)._
#### S7 grade distribution (%)
| falconess | seasons | SS | S | A | B | C | D | E | F | G |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| caracara | 60 | 0 | 3.3 | 31.7 → 30 | 36.7 → 23.3 | 8.3 → 15 | 0 | 20 → 28.3 | 0 | 0 |
| cernicala | 60 | 0 | 1.7 | 51.7 | 15 → 21.7 | 16.7 → 13.3 | 0 | 0 → 1.7 | 1.7 | 13.3 → 8.3 |
| peregrina | 60 | 0 | 5 → 6.7 | 43.3 → 40 | 11.7 → 18.3 | 33.3 → 26.7 | 1.7 → 5 | 5 → 1.7 | 0 → 1.7 | 0 |
#### S7 mean seasonScore split
| falconess | stat total | skills | race bonuses | total | goal races |
| --- | --- | --- | --- | --- | --- |
| caracara | 2760.8 → 2630.4 | 92 → 97.7 | 79.5 → 70 | 2932.3 → 2798.1 | 3.6 → 3.4 |
| cernicala | 2783.5 → 2855.4 | 92.7 → 105.7 | 92.2 → 84.5 | 2968.4 → 3045.6 | 3.5 → 3.7 |
| peregrina | 2893.2 → 2898.2 | 104 → 111 | 90.5 → 95.2 | 3087.7 → 3104.3 | 3.8 |
#### S7 goal pass rates (reached % and passed %: of all seasons; passed / reached % and won / reached %: of the seasons that ran the race, flagged under 80 % passed, not gated)
| falconess | turn | course | min place | reached % | passed % | passed / reached % | won / reached % | flag |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| caracara | 12 | ridge | 7 | 100 | 100 | 100 | 25 → 20 |  |
- | caracara | 24 | sprint | 6 | 100 | 80 | 80 | 3.3 |  |
+ | caracara | 24 | sprint | 6 | 100 | 71.7 | 71.7 | 5 | under 80 % |
| caracara | 36 | canyon | 5 | 80 → 71.7 | 80 → 71.7 | 100 | 47.9 → 53.5 |  |
- | caracara | 46 | ridge | 3 | 80 | 71.7 | 89.6 | 47.9 |  |
+ | caracara | 46 | ridge | 3 | 71.7 | 56.7 | 79.1 | 37.2 | under 80 % |
| cernicala | 12 | sprint | 7 | 100 | 86.7 → 91.7 | 86.7 → 91.7 | 10 → 11.7 |  |
| cernicala | 24 | canyon | 6 | 86.7 → 91.7 | 85 → 88.3 | 98.1 → 96.4 | 46.2 → 27.3 |  |
| cernicala | 36 | ridge | 5 | 85 → 88.3 | 81.7 → 88.3 | 96.1 → 100 | 49 → 45.3 |  |
| cernicala | 46 | canyon | 3 | 81.7 → 88.3 | 68.3 → 75 | 83.7 → 84.9 | 57.1 → 35.8 |  |
| peregrina | 12 | sprint | 7 | 100 | 100 | 100 | 51.7 → 53.3 |  |
| peregrina | 24 | ridge | 6 | 100 | 96.7 | 96.7 | 25 → 38.3 |  |
| peregrina | 36 | canyon | 5 | 96.7 | 80 | 82.8 | 22.4 → 24.1 |  |
- | peregrina | 46 | ridge | 3 | 80 | 60 | 75 | 25 | under 80 % |
+ | peregrina | 46 | ridge | 3 | 80 | 65 | 81.3 | 25 |  |
#### S7 goal races by the player's place (% of the goal races run; a DNF is last; all won: seasons that won every goal race, % of seasons)
| falconess | goal races | won % | podium % | 1. % | 2. % | 3. % | 4. % | 5. % | 6. % | 7. % | 8. % | all won % |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| caracara | 216 → 206 | 29.2 → 26.2 | 66.7 → 62.6 | 29.2 → 26.2 | 22.7 → 19.9 | 14.8 → 16.5 | 11.1 → 14.1 | 8.8 → 8.3 | 7.4 → 5.8 | 5.6 → 5.8 | 0.5 → 3.4 | 1.7 → 0 |
| cernicala | 212 → 221 | 39.2 → 29.4 | 71.7 → 70.6 | 39.2 → 29.4 | 18.9 → 29.9 | 13.7 → 11.3 | 13.2 → 10.4 | 6.6 → 8.6 | 2.8 → 5 | 1.4 → 2.7 | 4.2 → 2.7 | 0 |
| peregrina | 226 | 31.4 → 35.8 | 73 → 72.6 | 31.4 → 35.8 | 21.7 → 18.1 | 19.9 → 18.6 | 12.4 | 7.1 | 3.1 → 5.8 | 3.5 → 1.3 | 0.9 | 0 → 5 |
#### S8 measured runner, pooled over styles and courses (%)
| I | races per I | win % | top-3 % |
| --- | --- | --- | --- |
| 300 | 240 | 5.4 | 22.9 |
| 510 | 240 | 12.1 | 33.8 |
| 600 | 240 | 14.2 | 40 |
| 630 | 240 | 14.6 | 42.1 |
| 1000 | 240 | 35 | 64.2 |
#### S8 measured runner win % per (style, course) and I
| style | course | races per I | I 300 | I 510 | I 600 | I 630 | I 1000 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| dive | sprint | 20 | 10 | 15 | 15 | 20 | 30 |
| dive | ridge | 20 | 0 | 5 | 5 | 5 | 20 |
| dive | canyon | 20 | 5 | 5 | 5 | 5 | 40 |
| hover | sprint | 20 | 0 | 5 | 10 | 10 | 20 |
| hover | ridge | 20 | 20 | 15 | 20 | 20 | 45 |
| hover | canyon | 20 | 20 | 25 | 25 | 25 | 40 |
| glide | sprint | 20 | 0 | 10 | 15 | 15 | 60 |
| glide | ridge | 20 | 0 | 20 | 25 | 25 | 40 |
| glide | canyon | 20 | 5 | 10 | 10 | 10 | 30 |
| ground | sprint | 20 | 0 | 10 | 10 | 10 | 20 |
| ground | ridge | 20 | 5 | 15 | 20 | 20 | 40 |
| ground | canyon | 20 | 0 | 10 | 10 | 10 | 35 |
</details>
<details><summary>Run budget (§25.2.1)</summary>
| Line | Unit | Cells | Units per cell | Planned races | Races |
| --- | --- | --- | --- | --- | --- |
| S1 | 8-runner race | 3 | 400 | 1200 | 1200 |
| S2-real | 8-runner race | 3 | 200 | 600 | 600 |
| S2-equal-pw | 8-runner race | 3 | 300 | 900 | 900 |
| S3 | paired sample (2 two-runner races) | 9 | 150 | 2700 | 2700 |
| S4 | paired seed (2 8-runner races) | 31 | 20 | 1240 | 1240 |
| S5 | paired seed (2 8-runner races) | 24 | 30 | 1440 | 1440 |
| S7 | season (4 goal races) | 3 | 60 | 720 | 654 → 653 |
| S8 | I sweep (5 8-runner races, one per I) | 12 | 20 | 1200 | 1200 |
</details>
```

#### Barandas (balance:barandas sobre la v5), línea por línea

(líneas distintas: antes 23, después 11)

```text
- barandas v5-after (motor 7993c4d0294c): 240 trabajos, 240 sin caché
+ barandas v5-after1 (motor 4afa208ebb7f): 240 trabajos, 240 sin caché
25/240 trabajos, 47 → 51 s
50/240 trabajos, 111 → 117 s
75/240 trabajos, 154 → 161 s
100/240 trabajos, 263 → 269 s
125/240 trabajos, 620 → 637 s
150/240 trabajos, 822 → 834 s
175/240 trabajos, 969 → 975 s
200/240 trabajos, 1067 → 1073 s
225/240 trabajos, 1204 → 1218 s
240/240 trabajos, 1269 → 1275 s
- Barandas ADR-0010 y E1 (ADR-0012) · v5-after · motor 7993c4d0294c · bases v3a, v3b
- B1  Piso y techo por pista            FRÁGIL    mín 16,4 % · máx 37,2 %
- B2  Cada posición tiene casa          FRÁGIL    casas mín. 1 · dudosas: 4
- B3  Reparto a lo largo del calendario FRÁGIL    más lejos de 25: Acecho 750 v3a 27,6 %
- B4  Las Falconess, parejas            PASA      cota mín. 76,1 % (caracara v3b) · brecha 2,3 / 5,0
- B5  La Agilidad es el pilar           PASA      Agilidad +100 = 26,4-57,4 m · margen mín. 3,2 m
- B6  El azar da variedad, no decide    PASA      razón máx. 0,99 (sprint v3a)
- B7  El motor rinde en un teléfono     FALLA     p95 10,96 ms (crossing, 5 corridas)
- B8  Lo viejo no se mueve              SIN DATOS no se corrió (--skip-b8)
- E1  Exigente al nivel del dueño       FALLA     mín 72,1 % (caracara v3a) · máx 100,0 % (peregrina v3b)
- Veredicto: FALLA (B8, E1) · frágiles: B1, B2, B3 · fallan sin bloquear (solo informe): B7
- → ../../../tmp/bal/after/barandas/barandas-v5-after.md
```


#### Barandas: informe completo (barandas-v5-*.md), línea por línea

```text
- # Barandas de balance · v5-after
+ # Barandas de balance · v5-after1
- Commit `f81832b` (con cambios sin commit), motor `7993c4d0294c`. Medida según `apps/cli/src/balance/barandas.json` (ADR-0010): bases v3a y v3b, campo equal y default, niveles 300, 450, 600, 750, 9 pistas, 1600 carreras por celda, 1000 temporadas por Falconess y base, Wilson 95 %. Frágil = pasa pero el intervalo cruza el umbral (no bloquea). Solo informe en esta corrida (una FALLA no bloquea): B7.
+ Commit `b666760` (con cambios sin commit), motor `4afa208ebb7f`. Medida según `apps/cli/src/balance/barandas.json` (ADR-0010): bases v3a y v3b, campo equal y default, niveles 300, 450, 600, 750, 9 pistas, 1600 carreras por celda, 1000 temporadas por Falconess y base, Wilson 95 %. Frágil = pasa pero el intervalo cruza el umbral (no bloquea). Solo informe en esta corrida (una FALLA no bloquea): B7.
| # | Baranda | Estado | Número clave |
|---|---|---|---|
| B1 | Piso y techo por pista | FRÁGIL | mín 16,4 % · máx 37,2 % |
| B2 | Cada posición tiene casa | FRÁGIL | casas mín. 1 · dudosas: 4 |
| B3 | Reparto a lo largo del calendario | FRÁGIL | más lejos de 25: Acecho 750 v3a 27,6 % |
- | B4 | Las Falconess, parejas | PASA | cota mín. 76,1 % (caracara v3b) · brecha 2,3 / 5,0 |
+ | B4 | Las Falconess, parejas | PASA | cota mín. 75,5 % (cernicala v3b) · brecha 1,8 / 3,7 |
| B5 | La Agilidad es el pilar | PASA | Agilidad +100 = 26,4-57,4 m · margen mín. 3,2 m |
| B6 | El azar da variedad, no decide | PASA | razón máx. 0,99 (sprint v3a) |
| B7 | El motor rinde en un teléfono | FALLA | p95 10,96 → 11,28 ms (crossing, 5 corridas) |
| B8 | Lo viejo no se mueve | SIN DATOS | no se corrió (--skip-b8) |
- | E1 | Exigente al nivel del dueño | FALLA | mín 72,1 % (caracara v3a) · máx 100,0 % (peregrina v3b) |
+ | E1 | Exigente al nivel del dueño | FALLA | mín 72,9 % (cernicala v3a) · máx 100,0 % (peregrina v3b) |
Veredicto: FALLA (B8, E1) · frágiles: B1, B2, B3 · fallan sin bloquear (solo informe): B7.
## B1 · Piso y techo por pista · FRÁGIL
- Mínimo: Remate steps 300 v3b (16,4 %). Máximo: Acecho steps 300 v3a (37,2 %).
- Celdas frágiles: Remate steps 300 v3b 16,4 [14,6-18,3].
## B2 · Cada posición tiene casa · FRÁGIL
- Casas (v3a / v3b): Punta 300: breakaway / crossing+breakaway · Pelotón 300: sprint+overlook+ridge+circuit+open-sky+canyon / sprint+overlook+open-sky+canyon · Acecho 300: steps+ridge+crossing+breakaway / steps+ridge+crossing · Remate 300: sprint+circuit / sprint+circuit · Punta 450: overlook+canyon+breakaway / overlook+canyon+crossing+breakaway · Pelotón 450: circuit+open-sky / overlook+circuit+open-sky+canyon · Acecho 450: sprint+steps+ridge+crossing / steps+overlook+ridge+crossing · Remate 450: sprint+overlook+ridge+circuit / sprint+overlook+ridge+circuit · Punta 600: canyon+breakaway / overlook+canyon+breakaway · Pelotón 600: open-sky+canyon / open-sky+canyon · Acecho 600: steps+overlook+ridge+open-sky+canyon+crossing / steps+overlook+ridge+open-sky+crossing+breakaway · Remate 600: sprint+ridge+circuit+open-sky+canyon / sprint+overlook+ridge+circuit · Punta 750: canyon / breakaway · Pelotón 750: open-sky+canyon / overlook+open-sky+canyon · Acecho 750: steps+overlook+circuit+open-sky+canyon+crossing+breakaway / steps+overlook+ridge+open-sky+canyon+crossing · Remate 750: sprint+overlook+ridge+circuit+breakaway / sprint+overlook+ridge+circuit+open-sky.
- Sin casa firme (todas a ≤ 2 dentro del ruido): Remate 300 v3a; Punta 750 v3a; Pelotón 750 v3a; Pelotón 750 v3b.
## B3 · Reparto a lo largo del calendario · FRÁGIL
- Pesos (carreras por temporada): sprint 1,81 · steps 0,81 · overlook 1,81 · ridge 1,14 · circuit 1,38 · open-sky 1,72 · canyon 1,38 · crossing 0,81 · breakaway 1,47.
- Reparto (v3a / v3b): Punta 450 24,2 / 24,1 · Pelotón 450 24,2 / 24,3 · Acecho 450 26,0 / 26,0 · Remate 450 25,6 / 25,6 · Punta 600 23,6 / 24,2 · Pelotón 600 23,6 / 23,1 · Acecho 600 26,6 / 26,5 · Remate 600 26,3 / 26,1 · Punta 750 23,1 / 23,8 · Pelotón 750 22,8 / 22,8 · Acecho 750 27,6 / 26,4 · Remate 750 26,6 / 27,0.
- Frágil: Acecho 750 v3a 27,57 [26,8-28,3].
## B4 · Las Falconess, parejas · PASA
- Métrica 7: peregrina v3a 80,4 → 80,7 [77,8 → 78,1-82,7 → 83,0] (1000) · cernicala v3a 81,5 → 80,2 [79,0 → 77,6-83,8 → 82,6] (1000) · caracara v3a 79,2 → 82,0 [76,6 → 79,5-81,6 → 84,3] (1000) · peregrina v3b 83,7 → 80,5 [81,3 → 77,9-85,9 → 82,8] (1000) · cernicala v3b 82,4 → 78,2 [79,9 → 75,5-84,6 → 80,6] (1000) · caracara v3b 78,7 → 81,9 [76,1 → 79,4-81,1 → 84,2] (1000).
- - Mejor − peor: v3a 2,3 (cernicala − caracara, hasta 5,8) · v3b 5,0 (peregrina − caracara, hasta 8,4) puntos.
+ - Mejor − peor: v3a 1,8 (caracara − cernicala, hasta 5,2) · v3b 3,7 (caracara − cernicala, hasta 7,2) puntos.
## B5 · La Agilidad es el pilar · PASA
- Metros de +100 (default 450): sprint v3a: Agi 29,1 Res 0,3 Téc 22,7 Cor 0,5 Int 2,1 · sprint v3b: Agi 29,2 Res 0,1 Téc 22,8 Cor 0,5 Int 2,3 · steps v3a: Agi 35,1 Res -0,3 Téc 22,9 Cor 0,4 Int 3,4 · steps v3b: Agi 35,4 Res -0,3 Téc 23,0 Cor 0,3 Int 3,4 · overlook v3a: Agi 37,9 Res -0,3 Téc 20,8 Cor 0,3 Int 3,8 · overlook v3b: Agi 38,0 Res -0,3 Téc 20,9 Cor 0,3 Int 3,8 · ridge v3a: Agi 26,6 Res 11,7 Téc 19,8 Cor 4,4 Int 3,2 · ridge v3b: Agi 26,4 Res 11,7 Téc 19,6 Cor 4,4 Int 3,1 · circuit v3a: Agi 57,0 Res -0,1 Téc 28,8 Cor 0,3 Int 4,9 · circuit v3b: Agi 57,4 Res -0,1 Téc 28,9 Cor 0,4 Int 4,9 · open-sky v3a: Agi 45,2 Res 41,8 Téc 20,8 Cor 5,1 Int 5,1 · open-sky v3b: Agi 45,2 Res 41,9 Téc 21,0 Cor 5,1 Int 5,1 · canyon v3a: Agi 45,1 Res 38,9 Téc 18,2 Cor 3,6 Int 6,3 · canyon v3b: Agi 44,9 Res 38,7 Téc 18,1 Cor 3,5 Int 6,3 · crossing v3a: Agi 54,5 Res 49,4 Téc 22,7 Cor 5,4 Int 7,0 · crossing v3b: Agi 54,4 Res 49,4 Téc 22,5 Cor 5,3 Int 7,0 · breakaway v3a: Agi 42,3 Res 35,9 Téc 9,6 Cor 5,1 Int 5,0 · breakaway v3b: Agi 42,1 Res 35,9 Téc 9,6 Cor 5,2 Int 4,9.
- La Agilidad gana con el intervalo lejos de 0 en todas.
- Objetivo (no puerta), Resistencia 2.ª en Media y Larga: no en ridge v3a (2.ª Técnica), ridge v3b (2.ª Técnica), circuit v3a (2.ª Técnica), circuit v3b (2.ª Técnica).
## B6 · El azar da variedad, no decide · PASA
- σ v3/v2 en metros (v3a · v3b): sprint 15,0/15,2 m (0,99) · 14,6/15,0 m (0,98) — steps 20,1/21,5 m (0,94) · 20,3/21,6 m (0,94) — overlook 24,7/25,6 m (0,97) · 24,8/25,6 m (0,97) — ridge 26,5/28,0 m (0,95) · 26,6/28,2 m (0,95) — circuit 30,6/31,4 m (0,97) · 30,4/31,2 m (0,97) — open-sky 27,5/29,7 m (0,93) · 27,9/29,9 m (0,93) — canyon 29,2/31,4 m (0,93) · 29,5/31,8 m (0,93) — crossing 37,0/39,8 m (0,93) · 36,9/39,7 m (0,93) — breakaway 28,5/29,3 m (0,97) · 28,6/29,4 m (0,97).
- Ningún intervalo cruza 1,05.
## B7 · El motor rinde en un teléfono · FALLA
- p95 v3 results en crossing (3600 m): 10,74 → 11,00 · 11,69 → 11,36 · 11,36 → 11,28 · 10,96 → 10,67 · 9,81 → 13,38 ms; mediana 10,96 → 11,28.
- Informe: full 13,14 → 11,89 · 12,57 → 13,06 · 12,45 → 13,72 · 9,34 → 12,27 · 13,34 → 13,69 ms (mediana 12,57 → 13,06); razón v3/v2 1,54 → 1,51 (no bloquea).
## B8 · Lo viejo no se mueve · SIN DATOS
## E1 · Exigente al nivel del dueño · FALLA
- Pasan todas las metas en Exigente, atenta con las carreras de meta × 1,20 (umbral 55-85 %): peregrina v3a 99,9 [99,4-100,0] (1000) FUERA · peregrina v3b 100,0 [99,6-100,0] (1000) FUERA · cernicala v3a 75,2 → 72,9 [72,4 → 70,1-77,8 → 75,6] (1000) · cernicala v3b 76,2 → 74,2 [73,5 → 71,4-78,7 → 76,8] (1000) · caracara v3a 72,1 → 75,2 [69,2 → 72,4-74,8 → 77,8] (1000) · caracara v3b 72,8 → 78,1 [70,0 → 75,4-75,5 → 80,6] (1000).
```



## Parte 2 · #130 y #131, antes y después

### Informe de balance de la v5: antes y después de #130 y #131

Medido el 2026-12-09/10 en la sesión, todos los números de las tres corridas, línea por línea. En bloques de texto, «antes → después» donde cambia un número; «-» y «+» marcan una línea que cambió de forma.

- **Antes:** commit `31b2cff` (la v5 de F-5, sin #130). La política de referencia no podía jugar esa v5: intentaba aprender `iron-wings`, retirada en F-4, y la temporada se cortaba (`WorkshopError`). Para medirla se le agregó solo el filtro de retiradas a la política (`apps/cli/src/policy.ts`, una línea, sin commit), el mismo arreglo que trajo #130.
- **Después:** commit `f81832b` (playtest-ui con #130 y #131).
- **Qué cambió entre los dos en la v5:** las duraciones de las habilidades × largo / 2000; salen `last-gasp`, `lead-guard` y `pack-shadow` (taller, rivales, política); #131 no mueve nada (no hay contenido con `upgradeOf`).
- `balance:barandas` corrió con `measurement.ruleset` en v5 (cambio local sin commit), `--skip-b8` (B8 es la invariancia de la v3, la vigila el CI) y `--report-only B7`. B7 es tiempo de máquina y en esta máquina compartida varía entre corridas.
- La v4 no se movió: golden y B8 en el CI de #130 y #131.

#### 1. Temporadas (sim:season-batch --ruleset v5 --runs 500, las diez Falconess)

```text
ruleset v5
policy referencia  seeds batch-<i>
alcotana  runs 500  completed 79 → 80%  avg turns 45.5 → 45.4  win rate 94 → 93%
grades: SS 0%  S 1%  A 64%  B 14 → 15%  C 14 → 11%  D 6 → 7%  E 1%  F 0 → 1%  G 0%  (≥ B 79 → 80%; D12 gate 60%)
mean seasonScore 3182 → 3172 = stats 2839 → 2832 + skills 117 → 115 + races 226 → 225
mean final stats: agility 855 → 853  stamina 465 → 463  technique 488  courage 343  intelligence 687 → 685
goal races: 4.7 per season  won 94 → 93%  podium 99 → 100%  places 1st…8th 93.6 → 93.3 / 4.5 → 4.9 / 1.1 → 1.3 / 0.5 → 0.3 / 0.3 → 0.1 / 0.0 / 0.0 / 0.0 %  seasons that won every goal race 70 → 68%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T10 steps ≤ 1: passed 100%  reached 100%  passed/reached 100%  won/reached 100%
T20 overlook ≤ 1: passed 99%  reached 100%  passed/reached 100 → 99%  won/reached 100 → 99%
T30 steps ≤ 1: passed 92 → 90%  reached 99%  passed/reached 93 → 91%  won/reached 93 → 91%
T40 overlook ≤ 1: passed 81%  reached 92 → 90%  passed/reached 88 → 90%  won/reached 88 → 90%
T48 overlook ≤ 3: passed 79 → 80%  reached 81%  passed/reached 98 → 99%  won/reached 86 → 84%
skills learned 5.84 → 5.75 per season (unique included)  skill points left 238 → 207  simulator weeks 11.1 → 11.0
specialization (completed seasons, report only): stats ≥ 800 1.20 → 1.19  ≥ 1000 0.00  2nd − 3rd stat 197 → 195
stats at T12 (100% reached): agility 322  stamina 162  technique 171  courage 115  intelligence 189
stats at T24 (99% reached): agility 529 → 530  stamina 252  technique 273  courage 192 → 191  intelligence 339
stats at T36 (92 → 90% reached): agility 740  stamina 362  technique 389 → 390  courage 266 → 267  intelligence 532 → 531
stats at T46 (81% reached): agility 880  stamina 464 → 463  technique 491 → 492  courage 344 → 345  intelligence 685 → 680
goal failures by turn: T10:2 → 1  T20:2 → 5  T30:37 → 43  T40:55 → 44  T48:10 → 5
azora  runs 500  completed 80 → 78%  avg turns 44.7 → 44.3  win rate 33 → 34%
grades: SS 0%  S 1 → 0%  A 25 → 27%  B 54 → 51%  C 10 → 11%  D 1 → 0%  E 1%  F 1%  G 7 → 8%  (≥ B 80 → 78%; D12 gate 60%)
mean seasonScore 2939 → 2916 = stats 2768 → 2749 + skills 80 → 76 + races 91 → 92
mean final stats: agility 806 → 804  stamina 534 → 528  technique 431 → 428  courage 303 → 302  intelligence 694 → 687
goal races: 3.7 per season  won 33 → 34%  podium 72 → 73%  places 1st…8th 33.3 → 33.7 / 22.1 → 21.2 / 16.2 → 18.1 / 12.6 → 11.6 / 7.8 → 7.7 / 5.2 → 4.3 / 1.9 → 2.8 / 0.9 → 0.6 %  seasons that won every goal race 4%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 overlook ≤ 6: passed 93 → 92%  reached 100%  passed/reached 93 → 92%  won/reached 22 → 20%
T24 breakaway ≤ 6: passed 91 → 90%  reached 93 → 92%  passed/reached 98%  won/reached 43%
T36 circuit ≤ 6: passed 90 → 89%  reached 91 → 90%  passed/reached 99%  won/reached 34 → 36%
T46 ridge ≤ 4: passed 80 → 78%  reached 90 → 89%  passed/reached 89 → 88%  won/reached 35 → 37%
skills learned 4.00 → 3.78 per season (unique included)  skill points left 119 → 123  simulator weeks 11.1 → 11.0
specialization (completed seasons, report only): stats ≥ 800 1.17 → 1.18  ≥ 1000 0.00  2nd − 3rd stat 169 → 167
stats at T12 (100% reached): agility 287  stamina 192  technique 154  courage 109  intelligence 194
stats at T24 (93 → 92% reached): agility 478 → 479  stamina 294 → 293  technique 243  courage 188 → 187  intelligence 345 → 347
stats at T36 (91 → 90% reached): agility 674 → 676  stamina 421  technique 340 → 341  courage 251 → 252  intelligence 544 → 546
stats at T46 (90 → 89% reached): agility 827 → 832  stamina 535 → 534  technique 431  courage 302  intelligence 699 → 698
goal failures by turn: T12:35 → 40  T24:9 → 11  T36:6 → 5  T46:51 → 52
caracara  runs 500  completed 81 → 78%  avg turns 44.1 → 43.6  win rate 48%
grades: SS 0%  S 6 → 5%  A 47 → 48%  B 28 → 26%  C 9 → 10%  D 1 → 0%  E 0 → 1%  F 0%  G 9 → 11%  (≥ B 81 → 78%; D12 gate 60%)
mean seasonScore 3065 → 3035 = stats 2846 → 2819 + skills 105 → 102 + races 115 → 114
mean final stats: agility 774 → 766  stamina 631 → 625  technique 411 → 407  courage 318 → 316  intelligence 712 → 705
goal races: 3.7 → 3.6 per season  won 48%  podium 83 → 84%  places 1st…8th 48.0 → 48.3 / 22.6 → 21.8 / 12.7 → 14.1 / 8.6 → 7.3 / 4.2 / 2.7 / 0.9 → 1.4 / 0.4 → 0.3 %  seasons that won every goal race 9%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 breakaway ≤ 5: passed 91 → 89%  reached 100%  passed/reached 91 → 89%  won/reached 35 → 33%
T24 open-sky ≤ 6: passed 90 → 89%  reached 91 → 89%  passed/reached 100 → 99%  won/reached 51 → 50%
T36 canyon ≤ 5: passed 88 → 87%  reached 90 → 89%  passed/reached 98%  won/reached 56%
T46 open-sky ≤ 3: passed 81 → 78%  reached 88 → 87%  passed/reached 91 → 90%  won/reached 52 → 56%
skills learned 5.23 → 5.10 per season (unique included)  skill points left 136 → 127  simulator weeks 11.3 → 11.2
specialization (completed seasons, report only): stats ≥ 800 1.20  ≥ 1000 0.00  2nd − 3rd stat 93
stats at T12 (100% reached): agility 273  stamina 232  technique 162  courage 126  intelligence 204
stats at T24 (91 → 89% reached): agility 459 → 458  stamina 355 → 354  technique 242 → 243  courage 187  intelligence 387 → 388
stats at T36 (90 → 89% reached): agility 650 → 651  stamina 525  technique 335  courage 249  intelligence 570 → 571
stats at T46 (88 → 87% reached): agility 795 → 796  stamina 636  technique 418 → 419  courage 322  intelligence 734
goal failures by turn: T12:47 → 53  T24:2 → 4  T36:9 → 8  T46:39 → 43
cernicala  runs 500  completed 82 → 80%  avg turns 45.5 → 45.6  win rate 40 → 38%
grades: SS 0%  S 3%  A 51 → 48%  B 28 → 29%  C 11 → 13%  D 0%  E 1%  F 1 → 0%  G 4 → 5%  (≥ B 82 → 80%; D12 gate 60%)
mean seasonScore 3140 → 3139 = stats 2931 → 2936 + skills 104 → 100 + races 105 → 103
mean final stats: agility 830 → 832  stamina 537  technique 446 → 447  courage 315  intelligence 804 → 805
goal races: 3.8 per season  won 40 → 38%  podium 79 → 77%  places 1st…8th 39.7 → 38.1 / 23.2 → 23.8 / 15.6 → 15.3 / 9.8 → 9.5 / 6.6 → 7.8 / 2.6 → 3.1 / 1.9 → 1.8 / 0.5 %  seasons that won every goal race 7 → 5%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 overlook ≤ 6: passed 96 → 95%  reached 100%  passed/reached 96 → 95%  won/reached 28 → 27%
T24 breakaway ≤ 6: passed 93 → 94%  reached 96 → 95%  passed/reached 97 → 98%  won/reached 50 → 46%
T36 circuit ≤ 6: passed 92 → 93%  reached 93 → 94%  passed/reached 99%  won/reached 45 → 44%
T46 ridge ≤ 4: passed 82 → 80%  reached 92 → 93%  passed/reached 89 → 86%  won/reached 37 → 35%
skills learned 5.19 → 5.02 per season (unique included)  skill points left 125  simulator weeks 11.1
specialization (completed seasons, report only): stats ≥ 800 1.69 → 1.70  ≥ 1000 0.00  2nd − 3rd stat 255
stats at T12 (100% reached): agility 286  stamina 183  technique 174  courage 117  intelligence 254
stats at T24 (96 → 95% reached): agility 492  stamina 292 → 293  technique 258  courage 174  intelligence 434 → 435
stats at T36 (93 → 94% reached): agility 695  stamina 416 → 415  technique 353  courage 247 → 245  intelligence 653
stats at T46 (92 → 93% reached): agility 843 → 844  stamina 527 → 524  technique 443  courage 306 → 304  intelligence 812 → 811
goal failures by turn: T12:22 → 23  T24:12 → 8  T36:5 → 3  T46:53 → 65
chimanga  runs 500  completed 61 → 64%  avg turns 41.5 → 41.8  win rate 32 → 33%
grades: SS 0%  S 1 → 0%  A 27 → 26%  B 33 → 38%  C 21 → 18%  D 2%  E 1 → 2%  F 1%  G 13%  (≥ B 61 → 64%; D12 gate 60%)
mean seasonScore 2772 → 2785 = stats 2614 → 2625 + skills 76 → 74 + races 83 → 85
mean final stats: agility 735 → 737  stamina 560 → 563  technique 374 → 376  courage 277  intelligence 668 → 672
goal races: 3.5 per season  won 32 → 33%  podium 71 → 72%  places 1st…8th 31.5 → 33.3 / 23.3 → 21.6 / 16.5 → 16.8 / 11.9 → 11.6 / 8.4 → 8.7 / 5.3 → 4.3 / 2.6 → 2.9 / 0.6 → 0.8 %  seasons that won every goal race 4 → 3%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 breakaway ≤ 5: passed 87%  reached 100%  passed/reached 87%  won/reached 29%
T24 open-sky ≤ 6: passed 84%  reached 87%  passed/reached 97%  won/reached 31 → 33%
T36 canyon ≤ 5: passed 78 → 79%  reached 84%  passed/reached 92 → 94%  won/reached 32 → 35%
- T46 open-sky ≤ 3: passed 61%  reached 78%  passed/reached 79%  won/reached 35%  < 80%
+ T46 open-sky ≤ 3: passed 64%  reached 79%  passed/reached 81%  won/reached 38%
skills learned 3.78 → 3.71 per season (unique included)  skill points left 112 → 110  simulator weeks 10.7
specialization (completed seasons, report only): stats ≥ 800 1.14 → 1.10  ≥ 1000 0.00  2nd − 3rd stat 120 → 118
stats at T12 (100% reached): agility 277  stamina 207  technique 148  courage 111  intelligence 196
stats at T24 (87% reached): agility 460 → 458  stamina 319  technique 229  courage 176  intelligence 373
stats at T36 (84% reached): agility 657 → 655  stamina 477 → 476  technique 321  courage 227 → 228  intelligence 566
stats at T46 (78 → 79% reached): agility 802 → 799  stamina 600  technique 400 → 399  courage 298 → 296  intelligence 727 → 725
goal failures by turn: T12:67 → 64  T24:11 → 14  T36:32 → 25  T46:83 → 75
eleonora  runs 500  completed 83%  avg turns 44.6 → 44.1  win rate 53 → 56%
grades: SS 0%  S 1%  A 38 → 37%  B 45%  C 7 → 6%  D 1%  E 0%  F 0%  G 8 → 9%  (≥ B 83%; D12 gate 60%)
mean seasonScore 3008 → 2984 = stats 2780 → 2755 + skills 105 → 103 + races 123 → 126
mean final stats: agility 776 → 770  stamina 604 → 597  technique 402 → 399  courage 290 → 287  intelligence 707 → 702
goal races: 3.7 per season  won 53 → 56%  podium 86 → 87%  places 1st…8th 52.7 → 55.7 / 20.7 → 21.5 / 12.1 → 10.2 / 7.2 → 5.7 / 3.8 → 3.0 / 2.3 → 2.0 / 0.8 → 1.5 / 0.4 %  seasons that won every goal race 15%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 breakaway ≤ 5: passed 92 → 91%  reached 100%  passed/reached 92 → 91%  won/reached 43 → 44%
T24 open-sky ≤ 6: passed 92 → 90%  reached 92 → 91%  passed/reached 100 → 99%  won/reached 55 → 58%
T36 canyon ≤ 5: passed 90 → 88%  reached 92 → 90%  passed/reached 98%  won/reached 53 → 55%
T46 open-sky ≤ 3: passed 83%  reached 90 → 88%  passed/reached 93 → 94%  won/reached 60 → 67%
skills learned 5.24 → 5.16 per season (unique included)  skill points left 141 → 135  simulator weeks 11.0 → 10.9
specialization (completed seasons, report only): stats ≥ 800 1.03 → 1.05  ≥ 1000 0.00  2nd − 3rd stat 109 → 111
stats at T12 (100% reached): agility 264  stamina 201  technique 153  courage 120  intelligence 204
stats at T24 (92 → 91% reached): agility 460 → 461  stamina 335 → 334  technique 231  courage 168  intelligence 362
stats at T36 (92 → 90% reached): agility 646 → 647  stamina 478  technique 319 → 320  courage 241 → 242  intelligence 562 → 563
stats at T46 (90 → 88% reached): agility 795 → 798  stamina 608 → 607  technique 403  courage 290  intelligence 715 → 716
goal failures by turn: T12:41 → 47  T24:1 → 4  T36:10 → 7  T46:31 → 28
lanaria  runs 500  completed 61%  avg turns 43.5 → 43.8  win rate 91%
grades: SS 0%  S 0%  A 47 → 41%  B 14 → 20%  C 30 → 31%  D 5 → 3%  E 1 → 2%  F 2%  G 1%  (≥ B 61%; D12 gate 60%)
mean seasonScore 2998 → 2997 = stats 2681 → 2701 + skills 107 → 85 + races 210 → 212
mean final stats: agility 827 → 832  stamina 403 → 406  technique 464 → 466  courage 326 → 328  intelligence 661 → 669
goal races: 4.5 per season  won 91%  podium 98%  places 1st…8th 90.8 → 90.9 / 5.5 → 5.9 / 2.1 → 1.7 / 1.0 → 0.7 / 0.4 / 0.1 / 0.1 → 0.0 / 0.0 → 0.2 %  seasons that won every goal race 59%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T10 sprint ≤ 1: passed 99%  reached 100%  passed/reached 99%  won/reached 99%
T20 overlook ≤ 1: passed 96 → 97%  reached 99%  passed/reached 97%  won/reached 97%
T30 sprint ≤ 1: passed 90 → 92%  reached 96 → 97%  passed/reached 94 → 95%  won/reached 94 → 95%
T40 overlook ≤ 1: passed 61 → 63%  reached 90 → 92%  passed/reached 68%  won/reached 68%  < 80%
T48 sprint ≤ 3: passed 61%  reached 61 → 63%  passed/reached 99 → 97%  won/reached 96 → 94%
skills learned 5.37 → 4.25 per season (unique included)  skill points left 147 → 226  simulator weeks 10.5 → 10.6
specialization (completed seasons, report only): stats ≥ 800 1.22 → 1.24  ≥ 1000 0.00  2nd − 3rd stat 202 → 206
stats at T12 (99% reached): agility 307  stamina 162  technique 168 → 167  courage 119  intelligence 196
stats at T24 (96 → 97% reached): agility 522 → 521  stamina 253  technique 264  courage 183 → 182  intelligence 345
stats at T36 (90 → 92% reached): agility 732 → 731  stamina 360 → 359  technique 370  courage 257 → 256  intelligence 535 → 537
stats at T46 (61 → 63% reached): agility 882  stamina 431 → 427  technique 492 → 491  courage 343 → 342  intelligence 688 → 692
goal failures by turn: T10:4 → 3  T20:14 → 13  T30:31 → 25  T40:145 → 146  T48:3 → 9
mixta  runs 500  completed 86 → 85%  avg turns 45.5 → 45.9  win rate 40 → 41%
grades: SS 0%  S 1%  A 27%  B 58 → 57%  C 7 → 9%  D 0%  E 1 → 2%  F 1%  G 5 → 4%  (≥ B 86 → 85%; D12 gate 60%)
mean seasonScore 2989 → 3013 = stats 2800 → 2822 + skills 83 → 81 + races 106 → 109
mean final stats: agility 820 → 828  stamina 528 → 531  technique 440 → 443  courage 311 → 313  intelligence 700 → 707
goal races: 3.8 per season  won 40 → 41%  podium 80%  places 1st…8th 40.4 → 41.4 / 23.7 → 23.9 / 15.4 → 14.6 / 9.7 → 9.1 / 5.5 → 5.4 / 3.2 → 3.8 / 1.5 → 1.4 / 0.6 %  seasons that won every goal race 6%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 overlook ≤ 6: passed 95 → 96%  reached 100%  passed/reached 95 → 96%  won/reached 33 → 35%
T24 breakaway ≤ 6: passed 92 → 94%  reached 95 → 96%  passed/reached 97 → 98%  won/reached 38 → 39%
T36 circuit ≤ 6: passed 92 → 94%  reached 92 → 94%  passed/reached 100%  won/reached 48 → 49%
T46 ridge ≤ 4: passed 86 → 85%  reached 92 → 94%  passed/reached 93 → 91%  won/reached 43 → 44%
skills learned 4.17 → 4.06 per season (unique included)  skill points left 125 → 129  simulator weeks 10.9 → 11.0
specialization (completed seasons, report only): stats ≥ 800 1.15 → 1.17  ≥ 1000 0.00  2nd − 3rd stat 175 → 177
stats at T12 (100% reached): agility 275  stamina 171  technique 171  courage 127  intelligence 193
stats at T24 (95 → 96% reached): agility 479 → 478  stamina 289 → 290  technique 254  courage 169  intelligence 355 → 353
stats at T36 (92 → 94% reached): agility 680 → 678  stamina 413 → 412  technique 352 → 350  courage 242  intelligence 539 → 537
stats at T46 (92 → 94% reached): agility 830 → 829  stamina 517 → 518  technique 437  courage 304 → 303  intelligence 696 → 695
- goal failures by turn: T12:24  T24:14  T46:33
+ goal failures by turn: T12:18  T24:12  T36:2  T46:43
peregrina  runs 500  completed 82 → 83%  avg turns 46.2 → 46.3  win rate 96 → 95%
grades: SS 0%  S 2 → 1%  A 70 → 69%  B 10 → 12%  C 15 → 13%  D 3 → 4%  E 0%  F 0%  G 0%  (≥ B 82 → 83%; D12 gate 60%)
mean seasonScore 3252 → 3251 = stats 2901 → 2912 + skills 118 → 107 + races 232
mean final stats: agility 872 → 875  stamina 438 → 439  technique 517 → 520  courage 364 → 365  intelligence 710 → 713
goal races: 4.8 per season  won 96 → 95%  podium 99%  places 1st…8th 95.7 → 95.4 / 2.6 → 2.9 / 1.0 → 0.6 / 0.4 → 0.3 / 0.1 → 0.2 / 0.2 / 0.0 → 0.1 / 0.1 → 0.3 %  seasons that won every goal race 79 → 78%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T10 sprint ≤ 1: passed 100%  reached 100%  passed/reached 100%  won/reached 100%
T20 overlook ≤ 1: passed 100%  reached 100%  passed/reached 100%  won/reached 100%
T30 sprint ≤ 1: passed 95%  reached 100%  passed/reached 96 → 95%  won/reached 96 → 95%
T40 overlook ≤ 1: passed 83 → 85%  reached 95%  passed/reached 87 → 89%  won/reached 87 → 89%
T48 sprint ≤ 3: passed 82 → 83%  reached 83 → 85%  passed/reached 99 → 97%  won/reached 95 → 92%
skills learned 5.92 → 5.34 per season (unique included)  skill points left 242 → 263  simulator weeks 11.1 → 11.2
specialization (completed seasons, report only): stats ≥ 800 1.22 → 1.26  ≥ 1000 0.00  2nd − 3rd stat 187 → 194
stats at T12 (100% reached): agility 336  stamina 172  technique 179  courage 129  intelligence 207
stats at T24 (100% reached): agility 559 → 558  stamina 265  technique 277  courage 200  intelligence 355
stats at T36 (95% reached): agility 764 → 765  stamina 379  technique 383  courage 278 → 279  intelligence 546 → 548
stats at T46 (83 → 85% reached): agility 892 → 891  stamina 449 → 448  technique 510 → 509  courage 369 → 368  intelligence 691 → 695
- goal failures by turn: T20:1  T30:22  T40:62  T48:5
+ goal failures by turn: T30:23  T40:52  T48:11
primilla  runs 500  completed 79%  avg turns 44.1 → 44.2  win rate 40 → 39%
grades: SS 0%  S 1 → 0%  A 30 → 27%  B 49 → 52%  C 9 → 10%  D 1 → 0%  E 2 → 1%  F 1%  G 8 → 9%  (≥ B 79%; D12 gate 60%)
mean seasonScore 2932 → 2923 = stats 2750 → 2747 + skills 81 → 76 + races 102 → 99
mean final stats: agility 795 → 793  stamina 511  technique 412  courage 297  intelligence 735 → 734
goal races: 3.7 per season  won 40 → 39%  podium 78 → 76%  places 1st…8th 40.5 → 39.3 / 21.3 → 21.1 / 15.8 → 15.1 / 9.4 → 10.4 / 6.7 → 7.0 / 2.9 → 3.7 / 2.4 → 2.8 / 1.0 → 0.6 %  seasons that won every goal race 6 → 5%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 overlook ≤ 6: passed 92 → 91%  reached 100%  passed/reached 92 → 91%  won/reached 23%
T24 breakaway ≤ 6: passed 89%  reached 92 → 91%  passed/reached 97 → 98%  won/reached 50 → 48%
T36 circuit ≤ 6: passed 88 → 89%  reached 89%  passed/reached 99 → 100%  won/reached 51 → 49%
T46 ridge ≤ 4: passed 79%  reached 88 → 89%  passed/reached 90 → 89%  won/reached 39 → 38%
skills learned 4.03 → 3.81 per season (unique included)  skill points left 120 → 124  simulator weeks 10.7
specialization (completed seasons, report only): stats ≥ 800 1.38 → 1.33  ≥ 1000 0.00  2nd − 3rd stat 227 → 222
stats at T12 (100% reached): agility 279  stamina 173  technique 157  courage 113  intelligence 225
stats at T24 (92 → 91% reached): agility 481 → 480  stamina 280 → 281  technique 244 → 243  courage 166  intelligence 394 → 395
stats at T36 (89% reached): agility 683 → 682  stamina 408 → 406  technique 331  courage 241 → 239  intelligence 596 → 597
stats at T46 (88 → 89% reached): agility 828 → 824  stamina 518 → 516  technique 416 → 415  courage 299 → 298  intelligence 757 → 755
goal failures by turn: T12:41 → 43  T24:14 → 10  T36:4 → 2  T46:44 → 49
```

#### 2. Lote de carrera (sim:batch --ruleset v5 --runs 10000, perfil pr)

```text
<!-- falconess-balance-report -->
## Balance report: FAIL
`pr` profile · 9 943 → 934 races (10 000 planned) · ruleset `v5` · engine `v1` · season goal races `v1` · seeds `<profile>/<scenario>/<course>/<cell>/<k>` · DNF 0
Timing: 9 280 engine races in 39.7 → 35.1 s (4.28 → 3.78 ms per race), 180 seasons in 10.3 → 9.4 s, wall 17.6 → 16.8 s on 3 worker(s).
| # | Metric | Target | Cells pass / fail / inconclusive | Verdict |
| --- | --- | --- | --- | --- |
| 1 | Style win rate over all courses, equal stats (S1) | each style 15-35 % (mean of the course rates) | 4 / 0 / 0 | pass |
| 2 | Manufacturer win rate in home and weak cells (S2) | home 30-45 %, weak ≤ 15 % (one designated entry each: fair share 12.5 %) | 2 / 4 / 4 | FAIL |
| 3 | Generic vs signature, same Falconess (ratio of wins) (S3) | 0.85-0.90 in every (pair, course) cell (the signature wins 52.6-54.1 %) | 0 / 0 / 9 | inconclusive |
| 4 | Skill leave-one-out: mean gain (S4) | 0.5-8 m in every (skill, course) cell where the trigger can occur | 27 / 0 / 4 | inconclusive |
| 5 | Part ablation: carrier win-rate gain (S5) | ≤ 3 points on every course (pr: paired time gain converted at S6's σ) | 24 / 0 / 0 | pass |
| 6 | Same-build finish-time dispersion σ/mean (S6) | 0.8-2 % of the mean time on every course | 3 / 0 / 0 | pass |
| 7 | Season grade ≥ B with the fixed policy (S7) | ≥ 60 % of seasons per Falconess | 1 → 0 / 0 / 2 → 3 | inconclusive |
| 8 | Intelligence never lowers the win rate (S8) | adjacent-I win-rate difference, pooled over styles and courses, not significantly negative | 3 / 0 / 1 | inconclusive |
_Verdicts (§25.2.1): pass = the 95 % interval lies inside the target; fail = entirely outside; inconclusive = straddles an edge (the next `full` run decides)._
### 1. Style win rate over all courses, equal stats (S1): pass
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| all/dive | 27.7 % | [25.2, 30.3] % | 15.0-35.0 % | 1200 | pass | mean of 3 course(s) |
| all/hover | 25.3 % | [23.0, 27.9] % | 15.0-35.0 % | 1200 | pass | mean of 3 course(s) |
| all/glide | 24.1 % | [21.7, 26.6] % | 15.0-35.0 % | 1200 | pass | mean of 3 course(s) |
| all/ground | 22.9 % | [20.6, 25.4] % | 15.0-35.0 % | 1200 | pass | mean of 3 course(s) |
- S1: 8 neutral fixtures (rule none, PW 1.0), 2 per style, stats 600, no skills, lanes shuffled per seed; dead heats for first split the win.
- Interval: Wilson at the mean of the courses with n = their races.
### 2. Manufacturer win rate in home and weak cells (S2): FAIL
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| altair/sprint | 13.5 % | [9.4, 18.9] % | ≤ 15.0 % | 200 | inconclusive | weak |
| altair/canyon | 10.5 % | [7.0, 15.5] % | 30.0-45.0 % | 200 | FAIL | home |
| boneyard/sprint | 6.5 % | [3.8, 10.8] % | ≤ 15.0 % | 200 | pass | weak |
| boneyard/ridge | 9.0 % | [5.8, 13.8] % | 30.0-45.0 % | 200 | FAIL | home |
| koryu/sprint | 20.0 % | [15.0, 26.1] % | 30.0-45.0 % | 200 | FAIL | home |
| koryu/ridge | 14.0 % | [9.9, 19.5] % | 30.0-45.0 % | 200 | FAIL | home |
| lumiere/ridge | 14.5 % | [10.3, 20.0] % | ≤ 15.0 % | 200 | inconclusive | weak |
| steinhaus/sprint | 11.5 % | [7.8, 16.7] % | ≤ 15.0 % | 200 | inconclusive | weak |
| steinhaus/ridge | 9.0 % | [5.8, 13.8] % | ≤ 15.0 % | 200 | pass | weak |
| steinhaus/canyon | 12.0 % | [8.2, 17.2] % | ≤ 15.0 % | 200 | inconclusive | weak |
- S2 real frames: one designated entry per manufacturer (uniform non-signature frame, base 600, letters B, no skills, parts or quirks) + 3 neutral hover fillers; win share of the designated entry, dead heats split.
- A course matching both home and weak is neutral and only reported. The equal-PW variant is a sanity table (diagnostics), not gated.
### 3. Generic vs signature, same Falconess (ratio of wins) (S3): inconclusive
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| caracara/sprint | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| caracara/ridge | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| caracara/canyon | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| cernicala/sprint | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| cernicala/ridge | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| cernicala/canyon | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| peregrina/sprint | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| peregrina/ridge | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
| peregrina/canyon | 1.000 | [0.951, 1.051] | 0.850-0.900 | 150 | inconclusive | signature wins 50 % (sweeps: signature 0, generic 0, of 150); 95 % interval outside the band, z = 5 interval not: no pr fail, the full profile decides |
- S3: 1v1, both lane orders of one seed form a paired sample; both entries are the same Falconess (base 600, her letters, her unique skill as the only active, no parts or quirks).
- Ratio = generic wins / signature wins (a dead heat counts half each). A sample is a signature sweep, a split or a generic sweep; interval: paired score interval (Tango) of the difference of the two sweep rates, mapped to the signature's share 0.5 + Δ / 2 and through (1 − p) / p (ADR-0005 Pasada 2).
- pr: a metric 3 cell fails only when its z = 5 score interval lies outside the band as well (ADR-0005 Pasada 2: false fail ≤ 5e-7 per cell at a band edge; at 150 samples, 40 or more signature sweeps, share ≥ 63.3 %, or 16 or more generic sweeps, share ≤ 44.7 %). The band is 1.4 points of share and a 150-sample 95 % interval 2.5-5.5, so a 95 % fail alone cannot be told from a cell near a band edge and the fixed pr seeds would repeat it on every PR: it reads inconclusive and says so in its note, and the full profile (4000-8000 samples per cell) decides. No pr cell can pass at 150 samples: only the full profile can pass one.
### 4. Skill leave-one-out: mean gain (S4): inconclusive
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| canyon-sense/canyon | 0.66 m | [0.57, 0.76] m | 0.50-8.00 m | 20 | pass |  |
| clean-start/sprint | 4.56 m | [4.13, 4.98] m | 0.50-8.00 m | 20 | pass |  |
| clean-start/ridge | 5.24 m | [4.70, 5.77] m | 0.50-8.00 m | 20 | pass |  |
| clean-start/canyon | 4.09 m | [3.70, 4.48] m | 0.50-8.00 m | 20 | pass |  |
| cool-head/sprint | 1.46 m | [1.37, 1.54] m | 0.50-8.00 m | 20 | pass |  |
| cool-head/ridge | 1.30 m | [1.07, 1.54] m | 0.50-8.00 m | 20 | pass |  |
| cool-head/canyon | 1.36 m | [1.23, 1.49] m | 0.50-8.00 m | 20 | pass |  |
| corner-carver/sprint | 0.64 m | [-0.05, 1.33] m | 0.50-8.00 m | 20 | inconclusive |  |
| gravity-friend/ridge | 0.88 m | [0.33, 1.44] m | 0.50-8.00 m | 20 | inconclusive |  |
| hill-lungs/canyon | 0.92 m | [0.69, 1.16] m | 0.50-8.00 m | 20 | pass |  |
| iron-wings/sprint | 0.78 m | [0.52, 1.04] m | 0.50-8.00 m | 20 | pass |  |
| iron-wings/ridge | 1.10 m | [0.52, 1.68] m | 0.50-8.00 m | 20 | pass |  |
| iron-wings/canyon | 1.08 m | [0.84, 1.32] m | 0.50-8.00 m | 20 | pass |  |
| last-gasp/sprint | 1.49 m | [1.27, 1.71] m | 0.50-8.00 m | 20 | pass |  |
| last-gasp/ridge | 1.39 m | [1.17, 1.62] m | 0.50-8.00 m | 20 | pass |  |
| last-gasp/canyon | 0.80 m | [0.72, 0.88] m | 0.50-8.00 m | 20 | pass |  |
| lead-guard/sprint | 1.00 m | [0.90, 1.09] m | 0.50-8.00 m | 20 | pass |  |
| lead-guard/ridge | 1.09 m | [0.75, 1.43] m | 0.50-8.00 m | 20 | pass |  |
| lead-guard/canyon | 0.65 m | [0.50, 0.79] m | 0.50-8.00 m | 20 | pass |  |
| pack-shadow/sprint | 1.18 m | [0.94, 1.43] m | 0.50-8.00 m | 20 | pass |  |
| pack-shadow/ridge | 0.66 m | [0.33, 0.98] m | 0.50-8.00 m | 20 | inconclusive |  |
| pack-shadow/canyon | 0.79 m | [0.63, 0.95] m | 0.50-8.00 m | 20 | pass |  |
| scavenger-stride/ridge | 2.23 m | [1.98, 2.49] m | 0.50-8.00 m | 20 | pass |  |
| second-wind/sprint | 1.56 m | [1.48, 1.65] m | 0.50-8.00 m | 20 | pass |  |
| second-wind/ridge | 1.63 m | [1.53, 1.73] m | 0.50-8.00 m | 20 | pass |  |
| second-wind/canyon | 0.46 m | [0.39, 0.53] m | 0.50-8.00 m | 20 | inconclusive |  |
| stoop-strike/ridge | 3.74 m | [3.47, 4.00] m | 0.50-8.00 m | 20 | pass |  |
| water-skimmer/canyon | 0.98 m | [0.94, 1.02] m | 0.50-8.00 m | 20 | pass |  |
| wind-hover/sprint | 0.64 m | [0.54, 0.75] m | 0.50-8.00 m | 20 | pass |  |
| wind-hover/ridge | 1.05 m | [0.69, 1.41] m | 0.50-8.00 m | 20 | pass |  |
| wind-hover/canyon | 0.81 m | [0.67, 0.94] m | 0.50-8.00 m | 20 | pass |  |
- S4: the S1 field where every runner carries the skill; paired runs per seed, 'off' disables it on all 8 (draws aligned, D49). Gain per runner = (timeOff − timeOn) × L / timeOff, mean over 8 runners, then over seeds.
- Position triggers fire for whoever is in range in the 'on' run: the gain is the skill's value in a field where everyone has it.
### 5. Part ablation: carrier win-rate gain (S5): pass
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| altair-battery/sprint | 1.3 pts | [1.2, 1.5] pts | ≤ 3.0 pts | 30 | pass | time gain 0.088 % at σ 1.23 % |
| altair-battery/ridge | 0.5 pts | [-0.2, 1.2] pts | ≤ 3.0 pts | 30 | pass | time gain 0.038 % at σ 1.34 % |
| altair-battery/canyon | 0.1 pts | [-0.2, 0.5] pts | ≤ 3.0 pts | 30 | pass | time gain 0.007 % at σ 0.95 % |
| altair-firmware/sprint | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 1.23 % |
| altair-firmware/ridge | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 1.34 % |
| altair-firmware/canyon | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 0.95 % |
| boneyard-battery/sprint | 1.9 pts | [1.7, 2.1] pts | ≤ 3.0 pts | 30 | pass | time gain 0.124 % at σ 1.23 % |
| boneyard-battery/ridge | 1.5 pts | [1.0, 2.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0.108 % at σ 1.34 % |
| boneyard-battery/canyon | 1.1 pts | [0.6, 1.6] pts | ≤ 3.0 pts | 30 | pass | time gain 0.057 % at σ 0.95 % |
| koryu-firmware/sprint | 0.6 pts | [0.4, 0.8] pts | ≤ 3.0 pts | 30 | pass | time gain 0.04 % at σ 1.23 % |
| koryu-firmware/ridge | 0.8 pts | [0.5, 1.1] pts | ≤ 3.0 pts | 30 | pass | time gain 0.062 % at σ 1.34 % |
| koryu-firmware/canyon | 0.8 pts | [0.5, 1.2] pts | ≤ 3.0 pts | 30 | pass | time gain 0.043 % at σ 0.95 % |
| lumiere-stabilizer/sprint | 2.1 pts | [1.5, 2.7] pts | ≤ 3.0 pts | 30 | pass | time gain 0.136 % at σ 1.23 % |
| lumiere-stabilizer/ridge | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 1.34 % |
| lumiere-stabilizer/canyon | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 0.95 % |
| lumiere-turbine/sprint | -0.1 pts | [-0.5, 0.4] pts | ≤ 3.0 pts | 30 | pass | time gain -0.005 % at σ 1.23 % |
| lumiere-turbine/ridge | 0.0 pts | [-0.2, 0.2] pts | ≤ 3.0 pts | 30 | pass | time gain 0.001 % at σ 1.34 % |
| lumiere-turbine/canyon | -0.0 pts | [-0.1, 0.1] pts | ≤ 3.0 pts | 30 | pass | time gain -0.001 % at σ 0.95 % |
| steinhaus-stabilizer/sprint | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 1.23 % |
| steinhaus-stabilizer/ridge | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 1.34 % |
| steinhaus-stabilizer/canyon | 0.0 pts | [0.0, 0.0] pts | ≤ 3.0 pts | 30 | pass | time gain 0 % at σ 0.95 % |
| steinhaus-turbine/sprint | -1.8 pts | [-3.3, -0.2] pts | ≤ 3.0 pts | 30 | pass | time gain -0.134 % at σ 1.23 % |
| steinhaus-turbine/ridge | 0.2 pts | [0.1, 0.2] pts | ≤ 3.0 pts | 30 | pass | time gain 0.012 % at σ 1.34 % |
| steinhaus-turbine/canyon | 0.2 pts | [0.0, 0.3] pts | ≤ 3.0 pts | 30 | pass | time gain 0.009 % at σ 0.95 % |
- S5: the S1 field; the carrier is the runner in lane k mod 8 with fixtureBuild(content, [part], []), paired against the plain fixture.
- pr: the paired time gain (draws coincide) is converted to points with the equal-field model (one runner δ faster than 7 others, normal times of relative σ = this run's S6 value).
### 6. Same-build finish-time dispersion σ/mean (S6): pass
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| sprint | 1.23 % | [1.15, 1.32] % | 0.80-2.00 % | 400 | pass |  |
| ridge | 1.34 % | [1.24, 1.43] % | 0.80-2.00 % | 400 | pass |  |
| canyon | 0.95 % | [0.88, 1.01] % | 0.80-2.00 % | 400 | pass |  |
- S6: no extra races; each of the 8 S1 runners is a fixed build over the S1 seeds; value = mean over the 8 runners. Field interactions add a little variance (R10).
- Interval: σ × (1 ± 1.96 / √(2(N − 1))) with N = races per course.
### 7. Season grade ≥ B with the fixed policy (S7): inconclusive
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| caracara | 66.7 → 71.7 % | [54.1 → 59.2, 77.3 → 81.5] % | ≥ 60.0 % | 60 | inconclusive |  |
- | cernicala | 73.3 % | [61.0, 82.9] % | ≥ 60.0 % | 60 | pass |  |
+ | cernicala | 68.3 % | [55.8, 78.7] % | ≥ 60.0 % | 60 | inconclusive |  |
| peregrina | 56.7 → 60.0 % | [44.1 → 47.4, 68.4 → 71.4] % | ≥ 60.0 % | 60 | inconclusive |  |
- S7: seasons through the season engine with the reference policy 'attentive' (Agility as the pillar plus the Stamina her goals ask for; rest when vigor adds 10 % to the failure chance, simulator on a tired week, race in her best letter) (repairing a frame below 50 % durability, learning the useful generic actives its skill points pay for) and the reference hangar (shiden, mule, nimbus, falke); metric = share of seasons with gradeFor ≥ B (score ≥ 2550 and no failed goal).
- S7 DNF check: the season keeps only the player's result, so the batch's DNF count covers her goal races (a DNF is recorded with the course's maxTicks) but not the rivals in them.
### 8. Intelligence never lowers the win rate (S8): inconclusive
| Cell | Value | 95 % interval | Target | n | Verdict | Note |
| --- | --- | --- | --- | --- | --- | --- |
| 300-510 | 6.7 pts | [3.3, 10.0] pts | ≥ 0.0 pts | 240 | pass |  |
| 510-600 | 2.1 pts | [0.3, 3.9] pts | ≥ 0.0 pts | 240 | pass |  |
| 600-630 | 0.4 pts | [-0.4, 1.2] pts | ≥ 0.0 pts | 240 | inconclusive |  |
| 630-1000 | 20.4 pts | [15.3, 25.5] pts | ≥ 0.0 pts | 240 | pass |  |
- S8: 8 neutral fixtures of one style, stats 600; the measured runner (lane k mod 8) at I 300 / 510 / 600 / 630 / 1000 with shared seeds, so adjacent-I differences are paired.
- A step fails only when its 95 % interval lies entirely below 0; an interval straddling 0 is inconclusive.
<details><summary>Diagnostics (13 tables)</summary>
#### S1 style win rate per course (%)
| course | races | dive | hover | glide | ground |
| --- | --- | --- | --- | --- | --- |
| sprint | 400 | 28.2 | 24.8 | 22.8 | 24.3 |
| ridge | 400 | 29.8 | 28.7 | 21 | 20.5 |
| canyon | 400 | 25 | 22.5 | 28.5 | 24 |
#### S1 mean phase splits (s)
| course | style | start | middle | final |
| --- | --- | --- | --- | --- |
| sprint | dive | 10.8 | 27.03 | 17.06 |
| sprint | hover | 10.8 | 27.05 | 17.1 |
| sprint | glide | 10.53 | 26.91 | 17.5 |
| sprint | ground | 10.6 | 26.81 | 17.53 |
| ridge | dive | 16.6 | 42.16 | 27.78 |
| ridge | hover | 16.77 | 41.86 | 27.83 |
| ridge | glide | 16.8 | 41.9 | 27.94 |
| ridge | ground | 16.67 | 41.9 | 28.1 |
| canyon | dive | 24.05 | 64.58 | 47.01 |
| canyon | hover | 23.98 | 64.42 | 47.16 |
| canyon | glide | 23.83 | 64.2 | 47.47 |
| canyon | ground | 23.91 | 64.26 | 47.25 |
_From ledger.phaseTicks / 15, mean over the style's two runners._
#### S2 real frames: every cell
| manufacturer | course | cell | win % | 95 % lo | 95 % hi | verdict |
| --- | --- | --- | --- | --- | --- | --- |
| altair | sprint | weak | 13.5 | 9.4 | 18.9 | gated above |
| boneyard | sprint | weak | 6.5 | 3.8 | 10.8 | gated above |
| koryu | sprint | home | 20 | 15 | 26.1 | gated above |
| lumiere | sprint | none | 13 | 9 | 18.4 | reported only |
| steinhaus | sprint | weak | 11.5 | 7.8 | 16.7 | gated above |
| none (3 runners) | sprint | fillers | 35.5 | 29.2 | 42.3 | reported only |
| altair | ridge | none | 12.5 | 8.6 | 17.8 | reported only |
| boneyard | ridge | home | 9 | 5.8 | 13.8 | gated above |
| koryu | ridge | home | 14 | 9.9 | 19.5 | gated above |
| lumiere | ridge | weak | 14.5 | 10.3 | 20 | gated above |
| steinhaus | ridge | weak | 9 | 5.8 | 13.8 | gated above |
| none (3 runners) | ridge | fillers | 41 | 34.4 | 47.9 | reported only |
| altair | canyon | home | 10.5 | 7 | 15.5 | gated above |
| boneyard | canyon | none | 15.5 | 11.1 | 21.2 | reported only |
| koryu | canyon | neutral | 13 | 9 | 18.4 | reported only |
| lumiere | canyon | none | 7.5 | 4.6 | 12 | reported only |
| steinhaus | canyon | weak | 12 | 8.2 | 17.2 | gated above |
| none (3 runners) | canyon | fillers | 41.5 | 34.9 | 48.4 | reported only |
#### S2 equal-PW variant (sanity): designated entries on the neutral fixture with their rule, style hover
| manufacturer | course | cell | win % | 95 % lo | 95 % hi | verdict |
| --- | --- | --- | --- | --- | --- | --- |
| altair | sprint | weak | 2 | 0.9 | 4.3 | pass |
| boneyard | sprint | weak | 0 | 0 | 1.3 | pass |
| koryu | sprint | home | 15 | 11.4 | 19.5 | fail |
| lumiere | sprint | none | 37.3 | 32.1 | 42.9 | reported only |
| steinhaus | sprint | weak | 17 | 13.2 | 21.7 | inconclusive |
| none (3 runners) | sprint | fillers | 28.7 | 23.8 | 34 | reported only |
| altair | ridge | none | 2.7 | 1.4 | 5.2 | reported only |
| boneyard | ridge | home | 16.3 | 12.6 | 20.9 | fail |
| koryu | ridge | home | 11.3 | 8.2 | 15.4 | fail |
| lumiere | ridge | weak | 19 | 15 | 23.8 | inconclusive |
| steinhaus | ridge | weak | 13.3 | 9.9 | 17.6 | inconclusive |
| none (3 runners) | ridge | fillers | 37.3 | 32.1 | 42.9 | reported only |
| altair | canyon | home | 30.3 | 25.4 | 35.8 | inconclusive |
| boneyard | canyon | none | 7 | 4.6 | 10.5 | reported only |
| koryu | canyon | neutral | 7.3 | 4.9 | 10.9 | reported only |
| lumiere | canyon | none | 24 | 19.5 | 29.1 | reported only |
| steinhaus | canyon | weak | 7 | 4.6 | 10.5 | pass |
| none (3 runners) | canyon | fillers | 24.3 | 19.8 | 29.5 | reported only |
#### S1 real-frame variant (diagnostic): style win rate in the S2 real-frame field (%)
| course | races | dive | hover | glide | ground |
| --- | --- | --- | --- | --- | --- |
| sprint | 200 | 19.5 | 47.5 | 13.5 | 19.5 |
| ridge | 200 | 20 | 53.5 | 14.5 | 12 |
| canyon | 200 | 8 | 51 | 20 | 21 |
_Read from the S2 real-frame races (5 designated real frames + 3 neutral hover fillers): measures frame power more than style (every dive frame is PW 1.4), so it is never gated._
#### S6 real-frame dispersion (diagnostic): σ/mean per designated frame in the S2 real-frame field (%)
| frame | course | races | σ/mean % | 95 % lo | 95 % hi |
| --- | --- | --- | --- | --- | --- |
| erzherzog | canyon | 93 | 0.97 | 0.83 | 1.11 |
| erzherzog | ridge | 106 | 1.32 | 1.15 | 1.5 |
| erzherzog | sprint | 114 | 1.28 | 1.12 | 1.45 |
| etoile | canyon | 100 | 0.99 | 0.85 | 1.13 |
| etoile | ridge | 99 | 1.42 | 1.22 | 1.62 |
| etoile | sprint | 109 | 1.21 | 1.05 | 1.38 |
| falke | canyon | 107 | 0.96 | 0.83 | 1.09 |
| falke | ridge | 94 | 1.22 | 1.05 | 1.4 |
| falke | sprint | 86 | 1.23 | 1.05 | 1.42 |
| hayate | canyon | 109 | 0.96 | 0.83 | 1.09 |
| hayate | ridge | 96 | 1.3 | 1.11 | 1.48 |
| hayate | sprint | 100 | 1.15 | 0.99 | 1.31 |
| horizon | canyon | 100 | 1 | 0.86 | 1.14 |
| horizon | ridge | 95 | 1.39 | 1.19 | 1.59 |
| horizon | sprint | 91 | 1.19 | 1.02 | 1.36 |
| kite | canyon | 113 | 1 | 0.87 | 1.13 |
| kite | ridge | 89 | 1.43 | 1.22 | 1.64 |
| kite | sprint | 93 | 1.19 | 1.02 | 1.36 |
| mule | canyon | 87 | 0.95 | 0.81 | 1.09 |
| mule | ridge | 111 | 1.32 | 1.14 | 1.49 |
| mule | sprint | 107 | 1.17 | 1.02 | 1.33 |
| nimbus | canyon | 100 | 0.97 | 0.83 | 1.1 |
| nimbus | ridge | 105 | 1.29 | 1.12 | 1.47 |
| nimbus | sprint | 109 | 2.01 | 1.74 | 2.28 |
| shiden | canyon | 91 | 1.05 | 0.89 | 1.2 |
| shiden | ridge | 104 | 1.37 | 1.18 | 1.55 |
| shiden | sprint | 100 | 1.21 | 1.05 | 1.38 |
| sylphe | canyon | 100 | 0.91 | 0.79 | 1.04 |
| sylphe | ridge | 101 | 1.36 | 1.17 | 1.55 |
| sylphe | sprint | 91 | 1.4 | 1.19 | 1.6 |
_shiden is the hp-tight reference of R6 (≈ 0.61 % on the sprint at revision 2)._
#### S5 part ablation detail
| part | course | seeds | Δwin pts | 95 % lo | 95 % hi | without % | time gain % | 95 % lo | 95 % hi | metres | S6 σ % | converted pts |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| altair-battery | sprint | 30 | 0 | 0 | 0 | 16.7 | 0.088 | 0.079 | 0.097 | 1.05 | 1.23 | 1.3 |
| altair-battery | ridge | 30 | 0 | 0 | 0 | 13.3 | 0.038 | -0.012 | 0.088 | 0.76 | 1.34 | 0.5 |
| altair-battery | canyon | 30 | 0 | 0 | 0 | 6.7 | 0.007 | -0.012 | 0.025 | 0.21 | 0.95 | 0.1 |
| altair-firmware | sprint | 30 | 0 | 0 | 0 | 6.7 | 0 | 0 | 0 | 0 | 1.23 | 0 |
| altair-firmware | ridge | 30 | 0 | 0 | 0 | 13.3 | 0 | 0 | 0 | 0 | 1.34 | 0 |
| altair-firmware | canyon | 30 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0.95 | 0 |
| boneyard-battery | sprint | 30 | 3.3 | -3.2 | 9.9 | 10 | 0.124 | 0.11 | 0.138 | 1.48 | 1.23 | 1.9 |
| boneyard-battery | ridge | 30 | 0 | 0 | 0 | 0 | 0.108 | 0.071 | 0.144 | 2.15 | 1.34 | 1.5 |
| boneyard-battery | canyon | 30 | 0 | 0 | 0 | 20 | 0.057 | 0.03 | 0.084 | 1.7 | 0.95 | 1.1 |
| koryu-firmware | sprint | 30 | 0 | 0 | 0 | 13.3 | 0.04 | 0.026 | 0.054 | 0.48 | 1.23 | 0.6 |
| koryu-firmware | ridge | 30 | 0 | 0 | 0 | 13.3 | 0.062 | 0.04 | 0.084 | 1.24 | 1.34 | 0.8 |
| koryu-firmware | canyon | 30 | 0 | 0 | 0 | 3.3 | 0.043 | 0.025 | 0.06 | 1.28 | 0.95 | 0.8 |
| lumiere-stabilizer | sprint | 30 | 6.7 | -2.4 | 15.7 | 3.3 | 0.136 | 0.099 | 0.173 | 1.63 | 1.23 | 2.1 |
| lumiere-stabilizer | ridge | 30 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 1.34 | 0 |
| lumiere-stabilizer | canyon | 30 | 0 | 0 | 0 | 20 | 0 | 0 | 0 | 0 | 0.95 | 0 |
| lumiere-turbine | sprint | 30 | 0 | 0 | 0 | 10 | -0.005 | -0.036 | 0.026 | -0.06 | 1.23 | -0.1 |
| lumiere-turbine | ridge | 30 | 0 | 0 | 0 | 20 | 0.001 | -0.014 | 0.016 | 0.02 | 1.34 | 0 |
| lumiere-turbine | canyon | 30 | 0 | 0 | 0 | 3.3 | -0.001 | -0.005 | 0.003 | -0.03 | 0.95 | 0 |
| steinhaus-stabilizer | sprint | 30 | 0 | 0 | 0 | 20 | 0 | 0 | 0 | 0 | 1.23 | 0 |
| steinhaus-stabilizer | ridge | 30 | 0 | 0 | 0 | 20 | 0 | 0 | 0 | 0 | 1.34 | 0 |
| steinhaus-stabilizer | canyon | 30 | 0 | 0 | 0 | 13.3 | 0 | 0 | 0 | 0 | 0.95 | 0 |
| steinhaus-turbine | sprint | 30 | -3.3 | -9.9 | 3.2 | 10 | -0.134 | -0.253 | -0.014 | -1.61 | 1.23 | -1.8 |
| steinhaus-turbine | ridge | 30 | 0 | 0 | 0 | 13.3 | 0.012 | 0.011 | 0.013 | 0.24 | 1.34 | 0.2 |
| steinhaus-turbine | canyon | 30 | 0 | 0 | 0 | 6.7 | 0.009 | 0.003 | 0.015 | 0.27 | 0.95 | 0.2 |
_Δwin pts is measured directly; converted pts uses the time gain and this run's S6 σ (the pr verdict)._
#### S7 grade distribution (%)
| falconess | seasons | SS | S | A | B | C | D | E | F | G |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| caracara | 60 | 0 | 3.3 | 33.3 → 31.7 | 30 → 36.7 | 20 → 8.3 | 0 | 13.3 → 20 | 0 | 0 |
| cernicala | 60 | 0 | 1.7 | 46.7 → 51.7 | 25 → 15 | 13.3 → 16.7 | 0 | 3.3 → 0 | 0 → 1.7 | 10 → 13.3 |
| peregrina | 60 | 0 | 5 | 35 → 43.3 | 16.7 → 11.7 | 36.7 → 33.3 | 1.7 | 1.7 → 5 | 1.7 → 0 | 1.7 → 0 |
#### S7 mean seasonScore split
| falconess | stat total | skills | race bonuses | total | goal races |
| --- | --- | --- | --- | --- | --- |
| caracara | 2823.4 → 2760.8 | 94.3 → 92 | 76.5 → 79.5 | 2994.3 → 2932.3 | 3.7 → 3.6 |
| cernicala | 2814.1 → 2783.5 | 97.3 → 92.7 | 89.3 → 92.2 | 3000.8 → 2968.4 | 3.6 → 3.5 |
| peregrina | 2841.9 → 2893.2 | 104.7 → 104 | 95 → 90.5 | 3041.5 → 3087.7 | 3.7 → 3.8 |
#### S7 goal pass rates (reached % and passed %: of all seasons; passed / reached % and won / reached %: of the seasons that ran the race, flagged under 80 % passed, not gated)
| falconess | turn | course | min place | reached % | passed % | passed / reached % | won / reached % | flag |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| caracara | 12 | ridge | 7 | 100 | 100 | 100 | 26.7 → 25 |  |
| caracara | 24 | sprint | 6 | 100 | 86.7 → 80 | 86.7 → 80 | 1.7 → 3.3 |  |
| caracara | 36 | canyon | 5 | 86.7 → 80 | 86.7 → 80 | 100 | 48.1 → 47.9 |  |
- | caracara | 46 | ridge | 3 | 86.7 | 66.7 | 76.9 | 40.4 | under 80 % |
+ | caracara | 46 | ridge | 3 | 80 | 71.7 | 89.6 | 47.9 |  |
| cernicala | 12 | sprint | 7 | 100 | 90 → 86.7 | 90 → 86.7 | 20 → 10 |  |
| cernicala | 24 | canyon | 6 | 90 → 86.7 | 86.7 → 85 | 96.3 → 98.1 | 33.3 → 46.2 |  |
| cernicala | 36 | ridge | 5 | 86.7 → 85 | 85 → 81.7 | 98.1 → 96.1 | 38.5 → 49 |  |
| cernicala | 46 | canyon | 3 | 85 → 81.7 | 73.3 → 68.3 | 86.3 → 83.7 | 47.1 → 57.1 |  |
| peregrina | 12 | sprint | 7 | 100 | 98.3 → 100 | 98.3 → 100 | 63.3 → 51.7 |  |
| peregrina | 24 | ridge | 6 | 98.3 → 100 | 95 → 96.7 | 96.6 → 96.7 | 32.2 → 25 |  |
| peregrina | 36 | canyon | 5 | 95 → 96.7 | 76.7 → 80 | 80.7 → 82.8 | 19.3 → 22.4 |  |
| peregrina | 46 | ridge | 3 | 76.7 → 80 | 56.7 → 60 | 73.9 → 75 | 30.4 → 25 | under 80 % |
#### S7 goal races by the player's place (% of the goal races run; a DNF is last; all won: seasons that won every goal race, % of seasons)
| falconess | goal races | won % | podium % | 1. % | 2. % | 3. % | 4. % | 5. % | 6. % | 7. % | 8. % | all won % |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| caracara | 224 → 216 | 28.1 → 29.2 | 60.3 → 66.7 | 28.1 → 29.2 | 18.8 → 22.7 | 13.4 → 14.8 | 15.2 → 11.1 | 10.3 → 8.8 | 8.9 → 7.4 | 4.9 → 5.6 | 0.4 → 0.5 | 0 → 1.7 |
| cernicala | 217 → 212 | 34.1 → 39.2 | 72.4 → 71.7 | 34.1 → 39.2 | 23.5 → 18.9 | 14.7 → 13.7 | 8.8 → 13.2 | 4.1 → 6.6 | 8.3 → 2.8 | 3.2 → 1.4 | 3.2 → 4.2 | 3.3 → 0 |
| peregrina | 222 → 226 | 36.9 → 31.4 | 73 | 36.9 → 31.4 | 20.3 → 21.7 | 15.8 → 19.9 | 10.4 → 12.4 | 8.1 → 7.1 | 5.4 → 3.1 | 2.3 → 3.5 | 0.9 | 1.7 → 0 |
#### S8 measured runner, pooled over styles and courses (%)
| I | races per I | win % | top-3 % |
| --- | --- | --- | --- |
| 300 | 240 | 5.4 | 22.9 |
| 510 | 240 | 12.1 | 33.8 |
| 600 | 240 | 14.2 | 40 |
| 630 | 240 | 14.6 | 42.1 |
| 1000 | 240 | 35 | 64.2 |
#### S8 measured runner win % per (style, course) and I
| style | course | races per I | I 300 | I 510 | I 600 | I 630 | I 1000 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| dive | sprint | 20 | 10 | 15 | 15 | 20 | 30 |
| dive | ridge | 20 | 0 | 5 | 5 | 5 | 20 |
| dive | canyon | 20 | 5 | 5 | 5 | 5 | 40 |
| hover | sprint | 20 | 0 | 5 | 10 | 10 | 20 |
| hover | ridge | 20 | 20 | 15 | 20 | 20 | 45 |
| hover | canyon | 20 | 20 | 25 | 25 | 25 | 40 |
| glide | sprint | 20 | 0 | 10 | 15 | 15 | 60 |
| glide | ridge | 20 | 0 | 20 | 25 | 25 | 40 |
| glide | canyon | 20 | 5 | 10 | 10 | 10 | 30 |
| ground | sprint | 20 | 0 | 10 | 10 | 10 | 20 |
| ground | ridge | 20 | 5 | 15 | 20 | 20 | 40 |
| ground | canyon | 20 | 0 | 10 | 10 | 10 | 35 |
</details>
<details><summary>Run budget (§25.2.1)</summary>
| Line | Unit | Cells | Units per cell | Planned races | Races |
| --- | --- | --- | --- | --- | --- |
| S1 | 8-runner race | 3 | 400 | 1200 | 1200 |
| S2-real | 8-runner race | 3 | 200 | 600 | 600 |
| S2-equal-pw | 8-runner race | 3 | 300 | 900 | 900 |
| S3 | paired sample (2 two-runner races) | 9 | 150 | 2700 | 2700 |
| S4 | paired seed (2 8-runner races) | 31 | 20 | 1240 | 1240 |
| S5 | paired seed (2 8-runner races) | 24 | 30 | 1440 | 1440 |
| S7 | season (4 goal races) | 3 | 60 | 720 | 663 → 654 |
| S8 | I sweep (5 8-runner races, one per I) | 12 | 20 | 1200 | 1200 |
</details>
```

#### 3. Barandas B1-B7 y E1 (balance:barandas sobre la v5, bases v3a y v3b, 1000 temporadas por Falconess y base)

```text
- # Barandas de balance · v5-before
+ # Barandas de balance · v5-after
- Commit `31b2cff` (con cambios sin commit), motor `5d1649a5db9e`. Medida según `apps/cli/src/balance/barandas.json` (ADR-0010): bases v3a y v3b, campo equal y default, niveles 300, 450, 600, 750, 9 pistas, 1600 carreras por celda, 1000 temporadas por Falconess y base, Wilson 95 %. Frágil = pasa pero el intervalo cruza el umbral (no bloquea). Solo informe en esta corrida (una FALLA no bloquea): B7.
+ Commit `f81832b` (con cambios sin commit), motor `7993c4d0294c`. Medida según `apps/cli/src/balance/barandas.json` (ADR-0010): bases v3a y v3b, campo equal y default, niveles 300, 450, 600, 750, 9 pistas, 1600 carreras por celda, 1000 temporadas por Falconess y base, Wilson 95 %. Frágil = pasa pero el intervalo cruza el umbral (no bloquea). Solo informe en esta corrida (una FALLA no bloquea): B7.
| # | Baranda | Estado | Número clave |
|---|---|---|---|
| B1 | Piso y techo por pista | FRÁGIL | mín 16,4 % · máx 37,2 % |
| B2 | Cada posición tiene casa | FRÁGIL | casas mín. 1 · dudosas: 4 |
| B3 | Reparto a lo largo del calendario | FRÁGIL | más lejos de 25: Acecho 750 v3a 27,6 % |
- | B4 | Las Falconess, parejas | PASA | cota mín. 74,5 % (caracara v3a) · brecha 5,5 / 3,7 |
+ | B4 | Las Falconess, parejas | PASA | cota mín. 76,1 % (caracara v3b) · brecha 2,3 / 5,0 |
| B5 | La Agilidad es el pilar | PASA | Agilidad +100 = 26,4-57,4 m · margen mín. 3,2 m |
| B6 | El azar da variedad, no decide | PASA | razón máx. 0,99 (sprint v3a) |
| B7 | El motor rinde en un teléfono | FALLA | p95 9,19 → 10,96 ms (crossing, 5 corridas) |
| B8 | Lo viejo no se mueve | SIN DATOS | no se corrió (--skip-b8) |
| E1 | Exigente al nivel del dueño | FALLA | mín 72,2 → 72,1 % (caracara v3a) · máx 100,0 % (peregrina v3b) |
Veredicto: FALLA (B8, E1) · frágiles: B1, B2, B3 · fallan sin bloquear (solo informe): B7.
## B1 · Piso y techo por pista · FRÁGIL
- Mínimo: Remate steps 300 v3b (16,4 %). Máximo: Acecho steps 300 v3a (37,2 %).
- Celdas frágiles: Remate steps 300 v3b 16,4 [14,6-18,3].
## B2 · Cada posición tiene casa · FRÁGIL
- Casas (v3a / v3b): Punta 300: breakaway / crossing+breakaway · Pelotón 300: sprint+overlook+ridge+circuit+open-sky+canyon / sprint+overlook+open-sky+canyon · Acecho 300: steps+ridge+crossing+breakaway / steps+ridge+crossing · Remate 300: sprint+circuit / sprint+circuit · Punta 450: overlook+canyon+breakaway / overlook+canyon+crossing+breakaway · Pelotón 450: circuit+open-sky / overlook+circuit+open-sky+canyon · Acecho 450: sprint+steps+ridge+crossing / steps+overlook+ridge+crossing · Remate 450: sprint+overlook+ridge+circuit / sprint+overlook+ridge+circuit · Punta 600: canyon+breakaway / overlook+canyon+breakaway · Pelotón 600: open-sky+canyon / open-sky+canyon · Acecho 600: steps+overlook+ridge+open-sky+canyon+crossing / steps+overlook+ridge+open-sky+crossing+breakaway · Remate 600: sprint+ridge+circuit+open-sky+canyon / sprint+overlook+ridge+circuit · Punta 750: canyon / breakaway · Pelotón 750: open-sky+canyon / overlook+open-sky+canyon · Acecho 750: steps+overlook+circuit+open-sky+canyon+crossing+breakaway / steps+overlook+ridge+open-sky+canyon+crossing · Remate 750: sprint+overlook+ridge+circuit+breakaway / sprint+overlook+ridge+circuit+open-sky.
- Sin casa firme (todas a ≤ 2 dentro del ruido): Remate 300 v3a; Punta 750 v3a; Pelotón 750 v3a; Pelotón 750 v3b.
## B3 · Reparto a lo largo del calendario · FRÁGIL
- Pesos (carreras por temporada): sprint 1,81 · steps 0,81 · overlook 1,81 · ridge 1,14 · circuit 1,38 · open-sky 1,72 · canyon 1,38 · crossing 0,81 · breakaway 1,47.
- Reparto (v3a / v3b): Punta 450 24,2 / 24,1 · Pelotón 450 24,2 / 24,3 · Acecho 450 26,0 / 26,0 · Remate 450 25,6 / 25,6 · Punta 600 23,6 / 24,2 · Pelotón 600 23,6 / 23,1 · Acecho 600 26,6 / 26,5 · Remate 600 26,3 / 26,1 · Punta 750 23,1 / 23,8 · Pelotón 750 22,8 / 22,8 · Acecho 750 27,6 / 26,4 · Remate 750 26,6 / 27,0.
- Frágil: Acecho 750 v3a 27,57 [26,8-28,3].
## B4 · Las Falconess, parejas · PASA
- Métrica 7: peregrina v3a 82,7 → 80,4 [80,2 → 77,8-84,9 → 82,7] (1000) · cernicala v3a 81,7 → 81,5 [79,2 → 79,0-84,0 → 83,8] (1000) · caracara v3a 77,2 → 79,2 [74,5 → 76,6-79,7 → 81,6] (1000) · peregrina v3b 83,2 → 83,7 [80,8 → 81,3-85,4 → 85,9] (1000) · cernicala v3b 80,5 → 82,4 [77,9 → 79,9-82,8 → 84,6] (1000) · caracara v3b 79,5 → 78,7 [76,9 → 76,1-81,9 → 81,1] (1000).
- - Mejor − peor: v3a 5,5 (peregrina − caracara, hasta 9,0) · v3b 3,7 (peregrina − caracara, hasta 7,1) puntos.
+ - Mejor − peor: v3a 2,3 (cernicala − caracara, hasta 5,8) · v3b 5,0 (peregrina − caracara, hasta 8,4) puntos.
## B5 · La Agilidad es el pilar · PASA
- Metros de +100 (default 450): sprint v3a: Agi 29,1 Res 0,3 Téc 22,7 Cor 0,5 Int 2,1 · sprint v3b: Agi 29,2 Res 0,1 Téc 22,8 Cor 0,5 Int 2,3 · steps v3a: Agi 35,1 Res -0,3 Téc 22,9 Cor 0,4 Int 3,4 · steps v3b: Agi 35,4 Res -0,3 Téc 23,0 Cor 0,3 Int 3,4 · overlook v3a: Agi 37,9 Res -0,3 Téc 20,8 Cor 0,3 Int 3,8 · overlook v3b: Agi 38,0 Res -0,3 Téc 20,9 Cor 0,3 Int 3,8 · ridge v3a: Agi 26,6 Res 11,7 Téc 19,8 Cor 4,4 Int 3,2 · ridge v3b: Agi 26,4 Res 11,7 Téc 19,6 Cor 4,4 Int 3,1 · circuit v3a: Agi 57,0 Res -0,1 Téc 28,8 Cor 0,3 Int 4,9 · circuit v3b: Agi 57,4 Res -0,1 Téc 28,9 Cor 0,4 Int 4,9 · open-sky v3a: Agi 45,2 Res 41,8 Téc 20,8 Cor 5,1 Int 5,1 · open-sky v3b: Agi 45,2 Res 41,9 Téc 21,0 Cor 5,1 Int 5,1 · canyon v3a: Agi 45,1 Res 38,9 Téc 18,2 Cor 3,6 Int 6,3 · canyon v3b: Agi 44,9 Res 38,7 Téc 18,1 Cor 3,5 Int 6,3 · crossing v3a: Agi 54,5 Res 49,4 Téc 22,7 Cor 5,4 Int 7,0 · crossing v3b: Agi 54,4 Res 49,4 Téc 22,5 Cor 5,3 Int 7,0 · breakaway v3a: Agi 42,3 Res 35,9 Téc 9,6 Cor 5,1 Int 5,0 · breakaway v3b: Agi 42,1 Res 35,9 Téc 9,6 Cor 5,2 Int 4,9.
- La Agilidad gana con el intervalo lejos de 0 en todas.
- Objetivo (no puerta), Resistencia 2.ª en Media y Larga: no en ridge v3a (2.ª Técnica), ridge v3b (2.ª Técnica), circuit v3a (2.ª Técnica), circuit v3b (2.ª Técnica).
## B6 · El azar da variedad, no decide · PASA
- σ v3/v2 en metros (v3a · v3b): sprint 15,0/15,2 m (0,99) · 14,6/15,0 m (0,98) — steps 20,1/21,5 m (0,94) · 20,3/21,6 m (0,94) — overlook 24,7/25,6 m (0,97) · 24,8/25,6 m (0,97) — ridge 26,5/28,0 m (0,95) · 26,6/28,2 m (0,95) — circuit 30,6/31,4 m (0,97) · 30,4/31,2 m (0,97) — open-sky 27,5/29,7 m (0,93) · 27,9/29,9 m (0,93) — canyon 29,2/31,4 m (0,93) · 29,5/31,8 m (0,93) — crossing 37,0/39,8 m (0,93) · 36,9/39,7 m (0,93) — breakaway 28,5/29,3 m (0,97) · 28,6/29,4 m (0,97).
- Ningún intervalo cruza 1,05.
## B7 · El motor rinde en un teléfono · FALLA
- p95 v3 results en crossing (3600 m): 7,27 → 10,74 · 9,19 → 11,69 · 9,56 → 11,36 · 9,30 → 10,96 · 6,17 → 9,81 ms; mediana 9,19 → 10,96.
- Informe: full 7,58 → 13,14 · 8,17 → 12,57 · 10,66 → 12,45 · 9,59 → 9,34 · 7,51 → 13,34 ms (mediana 8,17 → 12,57); razón v3/v2 1,60 → 1,54 (no bloquea).
## B8 · Lo viejo no se mueve · SIN DATOS
## E1 · Exigente al nivel del dueño · FALLA
- Pasan todas las metas en Exigente, atenta con las carreras de meta × 1,20 (umbral 55-85 %): peregrina v3a 99,9 [99,4-100,0] (1000) FUERA · peregrina v3b 100,0 [99,6-100,0] (1000) FUERA · cernicala v3a 76,0 → 75,2 [73,3 → 72,4-78,5 → 77,8] (1000) · cernicala v3b 79,1 → 76,2 [76,5 → 73,5-81,5 → 78,7] (1000) · caracara v3a 72,2 → 72,1 [69,3 → 69,2-74,9 → 74,8] (1000) · caracara v3b 73,7 → 72,8 [70,9 → 70,0-76,3 → 75,5] (1000).
```
