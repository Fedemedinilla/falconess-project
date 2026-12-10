# Informe de balance de la v5: las 8 doradas (F-7c.2)

El antes y el después de las 8 doradas, completo y sin filtrar.

## Resumen

- Las 8 doradas entran solo en la v5 (`rulesets: ["v5"]`), cada una sobre su blanca (`upgradeOf`), con el mismo disparador. La v4 no se mueve: los golden y `pnpm test` pasan sin cambios.
- Cada dorada vale entre 1,6 y 2,7 veces los metros de su blanca, por 2 a 2,7 veces su precio.
- Tres quedan fuera de su ficha y se anotan para F-10, sin ajustarlas acá. Largada de rayo vale +11,7 m, seis veces una única. Hueco abierto vale +0,22 m en Acecho. Cola de reserva vale +0,50 m en Remate.
- Las temporadas casi no se mueven: la política compra doradas cuando le sobran puntos (Alcotana y Peregrina gastan ~125 puntos más), y la cantidad de habilidades queda igual porque la dorada ocupa el lugar de su blanca. Lanaria sube de 58 a 64 % de ≥ B, dentro del ruido de 500 temporadas (±3,5 puntos por lado).
- Barandas: el mismo veredicto. B1-B3, B5 y B6 dan los mismos números (su campo de carrera no lleva habilidades). B4 pasa (cota mínima 75,5 → 75,6 %). E1 falla igual, por la Némesis que sacó F-5 (va a F-10).
- B7 da 6,00 ms contra 11,28 del antes. No es el código: el antes se corrió ayer con la máquina cargada y el después hoy; las carreras de B7 no llevan habilidades.

## Cómo se midió

- Antes: `b666760`, las 15 blancas (el «después» de F-7c.1). `playtest-ui` en `11edc5c` tiene el mismo contenido de juego (cambian solo textos y el informe), así que es la misma v5.
- Después: el mismo árbol más las 8 doradas.
- Los mismos comandos que en F-7c.1: `sim:season-batch --ruleset v5 --runs 500`, `sim:batch --ruleset v5 --runs 10000`, `balance:barandas -- --skip-b8 --report-only B7` con `measurement.ruleset` en `v5` solo para la corrida, y `unique-report --ruleset v5` (metros pareados, 2 bases × 9 pistas × 4 niveles × 360 carreras, `stray 0`).
- Las 32 habilidades que ya estaban miden igual: cada una se mide sola sobre la misma carrera.

## Lo que vale cada dorada

Metros en su condición (su posición, sus pistas, o todas para las que no tienen condición), contra su blanca. Referencia: las únicas valen de +0,68 a +2,00 m de media (Golpe en picada +3,0 m en Acecho y Remate).

| Dorada                                 | Sobre              | Precio (blanca) |          Metros (blanca) | Al disparar (blanca) | Veces la blanca | Metros por 100 puntos |
| -------------------------------------- | ------------------ | --------------: | -----------------------: | -------------------: | --------------: | --------------------: |
| Curva maestra (`curve-breath-gold`)    | Curva respirada    |       200 (100) |            +1,68 (+0,62) |        +2,66 (+0,98) |             2,7 |                  0,84 |
| Rueda de seda (`pack-breath-gold`)     | Rueda tranquila    |        180 (70) | +1,85 en Pelotón (+0,98) |        +3,29 (+1,74) |             1,9 |                  1,03 |
| Cola de reserva (`closer-breath-gold`) | Ahorro de cola     |        180 (70) |  +0,50 en Remate (+0,29) |        +0,79 (+0,46) |             1,7 |                  0,28 |
| Fuga imposible (`lead-kick-gold`)      | Escapada final     |        200 (80) |   +0,96 en Punta (+0,43) |        +3,09 (+1,39) |             2,2 |                  0,48 |
| Remate de halcón (`closer-kick-gold`)  | Remate largo       |        200 (80) |  +1,42 en Remate (+0,71) |        +3,31 (+1,66) |             2,0 |                  0,71 |
| Media perfecta (`medium-kick-gold`)    | Ritmo de media     |        180 (70) |   +2,32 en Media (+1,05) |          +2,9 (+1,3) |             2,2 |                  1,29 |
| Hueco abierto (`stalk-break-gold`)     | Salida del pelotón |        180 (80) |  +0,22 en Acecho (+0,14) |        +0,53 (+0,33) |             1,6 |                  0,12 |
| Largada de rayo (`clean-start-gold`)   | Salida limpia      |        160 (60) |           +11,71 (+5,40) |         +14,4 (+6,7) |             2,2 |                  7,32 |

Curva maestra vale más para la Punta (+2,76 m) que para la Remate (+0,54 m), como su blanca. Media perfecta vale +2,17 a +2,63 m en las tres pistas de Media.

## Desvíos para F-10 (no se ajustan acá)

| Dorada          | Número                                   | Por qué                                                                                                                                          | Propuesta para F-10                                                                                                                  |
| --------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Largada de rayo | +11,71 m, 7,3 m por 100 puntos           | Hereda el desvío de Salida limpia (+5,4 m, ya anotado en F-7c.1): una aceleración en la largada vale toda la carrera. Vale seis veces una única. | Bajar Salida limpia y su dorada juntas (por ejemplo aceleración 0,3 → 0,15 y 0,6 → 0,3) o subirles el precio; medir las dos en F-10. |
| Hueco abierto   | +0,22 m en Acecho, 0,12 m por 100 puntos | Hereda el problema de Salida del pelotón: una aceleración al final no da nada a quien ya va a su velocidad objetivo.                             | Lo mismo que su blanca: pasarla a velocidad, o sacar las dos.                                                                        |
| Cola de reserva | +0,50 m en Remate, 0,28 m por 100 puntos | Hereda lo de Ahorro de cola: a la Remate le sirve poco la energía en el medio.                                                                   | Subir la devolución con la de su blanca (10 → 16 y 30 → 45), o moverlas a la fase final.                                             |
| Fuga imposible  | +0,96 m en Punta                         | Dispara en el 31 % de las carreras de Punta, como su blanca; al disparar vale +3,09 m.                                                           | Abrir la ventana a 0-0,3 con la de su blanca.                                                                                        |
| Curva maestra   | +1,68 m de media, +2,76 en Punta         | Por encima de dos únicas (Zancada carroñera +0,68, Suspensión en el pelotón +0,96).                                                              | Mirarla en F-10 con los kits: es la única dorada sin condición de posición ni distancia.                                             |

## Rareza

Las doradas quedan en rareza R, como sus blancas. La rareza decide la chance de que una habilidad quede en la caja (`grade.ts:178`), así que cambiarla es una decisión del loop de cajas (F-9 o F-13), no de este PR.

## Temporadas (500 por Falconess, Normal)

| Falconess | Completa    | ≥ B         | Gana metas  | Habilidades | Puntos de habilidad en la nota | Puntos sin gastar |
| --------- | ----------- | ----------- | ----------- | ----------- | ------------------------------ | ----------------- |
| Alcotana  | 77 % → 79 % | 77 % → 79 % | 93 %        | 5,85 → 5,82 | 117 → 116                      | 287 → 161         |
| Azora     | 77 %        | 77 %        | 34 %        | 4,62        | 92                             | 110               |
| Caracara  | 80 % → 79 % | 80 % → 79 % | 50 %        | 5,45 → 5,39 | 109 → 108                      | 159 → 157         |
| Cernícala | 80 %        | 80 %        | 37 %        | 5,49 → 5,56 | 110 → 111                      | 136               |
| Chimanga  | 66 % → 65 % | 66 % → 65 % | 35 %        | 4,47 → 4,42 | 89 → 88                        | 107 → 109         |
| Eleonora  | 86 %        | 86 %        | 57 %        | 5,53        | 111                            | 167 → 165         |
| Lanaria   | 58 % → 64 % | 58 % → 64 % | 90 % → 91 % | 5,68 → 5,72 | 114                            | 196 → 165         |
| Mixta     | 84 % → 83 % | 84 % → 83 % | 41 % → 42 % | 4,98 → 4,91 | 100 → 98                       | 114               |
| Peregrina | 79 %        | 79 %        | 95 %        | 5,92 → 5,91 | 118                            | 293 → 164         |
| Primilla  | 80 %        | 80 %        | 38 %        | 4,77 → 4,76 | 95                             | 106 → 109         |

## Lote de carrera

S1-S6 y S8 dan el mismo veredicto (el lote corre el motor v1; las doradas no tienen `v1`). S7 se mueve dentro de su intervalo con 60 temporadas (pasa de 1/0/2 a 0/0/3 celdas). Una carrera de meta de S7 menos (9933 → 9931). El tiempo por carrera baja de 3,93 a 2,96 ms: es la máquina, igual que B7.

## Apéndice: todos los números, línea por línea

Cada línea de las salidas, en bloques de texto, con «antes → después» donde cambia un número; «-» y «+» marcan una línea que cambió de forma. Las salidas crudas están en el proyecto (`f7c/after1` y `f7c/after2`).

#### Temporadas (sim:season-batch --ruleset v5 --runs 500), línea por línea

```text
ruleset v5
policy referencia  seeds batch-<i>
alcotana  runs 500  completed 77 → 79%  avg turns 45.1 → 45.0  win rate 93%
grades: SS 0%  S 1%  A 62%  B 13 → 16%  C 15 → 11%  D 6%  E 1%  F 1%  G 1%  (≥ B 77 → 79%; D12 gate 60%)
mean seasonScore 3152 → 3149 = stats 2812 → 2809 + skills 117 → 116 + races 223
mean final stats: agility 848 → 847  stamina 461  technique 484 → 483  courage 340 → 339  intelligence 678 → 679
goal races: 4.7 per season  won 93%  podium 99%  places 1st…8th 93.0 → 93.5 / 5.0 → 4.7 / 1.4 → 1.2 / 0.6 → 0.3 / 0.0 → 0.2 / 0.0 / 0.0 / 0.0 %  seasons that won every goal race 67 → 70%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T10 steps ≤ 1: passed 99%  reached 100%  passed/reached 99%  won/reached 99%
T20 overlook ≤ 1: passed 98 → 97%  reached 99%  passed/reached 98%  won/reached 98%
T30 steps ≤ 1: passed 91 → 90%  reached 98 → 97%  passed/reached 93 → 92%  won/reached 93 → 92%
T40 overlook ≤ 1: passed 78 → 80%  reached 91 → 90%  passed/reached 86 → 89%  won/reached 86 → 89%
T48 overlook ≤ 3: passed 77 → 79%  reached 78 → 80%  passed/reached 98 → 99%  won/reached 86 → 87%
skills learned 5.85 → 5.82 per season (unique included)  skill points left 287 → 161  simulator weeks 10.9
specialization (completed seasons, report only): stats ≥ 800 1.19 → 1.18  ≥ 1000 0.00  2nd − 3rd stat 193 → 194
stats at T12 (99% reached): agility 322  stamina 162  technique 171  courage 115  intelligence 189 → 190
stats at T24 (98 → 97% reached): agility 530 → 531  stamina 253  technique 274  courage 192  intelligence 339 → 338
stats at T36 (91 → 90% reached): agility 740 → 742  stamina 363 → 362  technique 389  courage 267 → 266  intelligence 531 → 534
stats at T46 (78 → 80% reached): agility 880  stamina 466 → 465  technique 491  courage 346 → 344  intelligence 682 → 681
goal failures by turn: T10:4 → 6  T20:8  T30:33 → 37  T40:63 → 48  T48:8 → 6
azora  runs 500  completed 77%  avg turns 44.6 → 44.7  win rate 34%
grades: SS 0%  S 1%  A 30 → 28%  B 47 → 49%  C 13 → 14%  D 1 → 0%  E 1%  F 1%  G 7%  (≥ B 77%; D12 gate 60%)
mean seasonScore 2949 → 2954 = stats 2764 → 2769 + skills 92 + races 93
mean final stats: agility 807 → 809  stamina 531 → 533  technique 432 → 431  courage 304 → 305  intelligence 689 → 691
goal races: 3.7 → 3.8 per season  won 34%  podium 73 → 72%  places 1st…8th 34.0 / 20.6 → 20.4 / 18.5 → 17.9 / 11.2 → 11.1 / 8.4 → 8.5 / 4.2 → 5.0 / 2.4 → 2.1 / 0.7 → 0.9 %  seasons that won every goal race 3 → 4%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 overlook ≤ 6: passed 93%  reached 100%  passed/reached 93%  won/reached 23 → 26%
T24 breakaway ≤ 6: passed 91 → 92%  reached 93%  passed/reached 98%  won/reached 42%
T36 circuit ≤ 6: passed 90%  reached 91 → 92%  passed/reached 99%  won/reached 36 → 35%
T46 ridge ≤ 4: passed 77%  reached 90%  passed/reached 86 → 85%  won/reached 35 → 34%
skills learned 4.62 per season (unique included)  skill points left 110  simulator weeks 11.0 → 11.1
specialization (completed seasons, report only): stats ≥ 800 1.16 → 1.17  ≥ 1000 0.00  2nd − 3rd stat 164 → 168
stats at T12 (100% reached): agility 287  stamina 192  technique 154  courage 109  intelligence 194
stats at T24 (93% reached): agility 478  stamina 294 → 293  technique 243  courage 187  intelligence 346 → 345
stats at T36 (91 → 92% reached): agility 673 → 674  stamina 421  technique 341 → 340  courage 252 → 251  intelligence 543 → 542
stats at T46 (90% reached): agility 827 → 829  stamina 534  technique 433 → 431  courage 304 → 302  intelligence 697 → 696
goal failures by turn: T12:34 → 35  T24:11 → 7  T36:6  T46:63 → 66
caracara  runs 500  completed 80 → 79%  avg turns 44.3 → 43.8  win rate 50%
grades: SS 0%  S 6%  A 48 → 47%  B 26 → 27%  C 10%  D 1%  E 0 → 1%  F 0 → 1%  G 9%  (≥ B 80 → 79%; D12 gate 60%)
mean seasonScore 3081 → 3055 = stats 2855 → 2830 + skills 109 → 108 + races 118 → 117
mean final stats: agility 777 → 771  stamina 632 → 626  technique 413 → 410  courage 320 → 317  intelligence 713 → 707
goal races: 3.7 per season  won 50%  podium 84 → 85%  places 1st…8th 49.8 → 49.7 / 21.8 → 21.6 / 12.6 → 13.4 / 8.2 → 7.3 / 4.2 → 4.1 / 2.1 / 0.9 → 1.1 / 0.6 → 0.7 %  seasons that won every goal race 13 → 10%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 breakaway ≤ 5: passed 91 → 90%  reached 100%  passed/reached 91 → 90%  won/reached 36 → 35%
T24 open-sky ≤ 6: passed 91 → 89%  reached 91 → 90%  passed/reached 99 → 98%  won/reached 51 → 50%
T36 canyon ≤ 5: passed 89 → 87%  reached 91 → 89%  passed/reached 98%  won/reached 59 → 58%
T46 open-sky ≤ 3: passed 80 → 79%  reached 89 → 87%  passed/reached 90%  won/reached 54 → 57%
skills learned 5.45 → 5.39 per season (unique included)  skill points left 159 → 157  simulator weeks 11.3 → 11.2
specialization (completed seasons, report only): stats ≥ 800 1.22 → 1.20  ≥ 1000 0.00  2nd − 3rd stat 94
stats at T12 (100% reached): agility 273  stamina 232  technique 162  courage 126  intelligence 204
stats at T24 (91 → 90% reached): agility 459  stamina 354 → 355  technique 242  courage 187  intelligence 388 → 387
stats at T36 (91 → 89% reached): agility 650 → 652  stamina 525  technique 335  courage 248  intelligence 572 → 570
stats at T46 (89 → 87% reached): agility 795 → 797  stamina 636 → 635  technique 418 → 419  courage 323 → 322  intelligence 734 → 733
goal failures by turn: T12:44 → 48  T24:3 → 7  T36:10 → 8  T46:44 → 42
cernicala  runs 500  completed 80%  avg turns 45.4 → 45.9  win rate 37%
grades: SS 0%  S 3%  A 52 → 51%  B 25 → 26%  C 12 → 14%  D 0%  E 2%  F 0 → 1%  G 5 → 3%  (≥ B 80%; D12 gate 60%)
mean seasonScore 3137 → 3162 = stats 2926 → 2949 + skills 110 → 111 + races 101
mean final stats: agility 830 → 837  stamina 535 → 539  technique 446 → 450  courage 314 → 316  intelligence 801 → 808
goal races: 3.8 → 3.9 per season  won 37%  podium 77 → 76%  places 1st…8th 37.4 → 37.0 / 23.8 → 24.4 / 15.4 → 14.3 / 11.2 → 12.1 / 6.7 → 6.8 / 2.9 → 3.0 / 2.1 → 1.7 / 0.5 → 0.6 %  seasons that won every goal race 5%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 overlook ≤ 6: passed 95 → 97%  reached 100%  passed/reached 95 → 97%  won/reached 28 → 31%
T24 breakaway ≤ 6: passed 93 → 95%  reached 95 → 97%  passed/reached 98%  won/reached 50 → 47%
T36 circuit ≤ 6: passed 92 → 94%  reached 93 → 95%  passed/reached 99%  won/reached 44 → 41%
T46 ridge ≤ 4: passed 80%  reached 92 → 94%  passed/reached 87 → 86%  won/reached 27 → 29%
skills learned 5.49 → 5.56 per season (unique included)  skill points left 136  simulator weeks 11.0 → 11.2
specialization (completed seasons, report only): stats ≥ 800 1.71 → 1.70  ≥ 1000 0.00  2nd − 3rd stat 257 → 255
stats at T12 (100% reached): agility 286  stamina 183  technique 174  courage 117  intelligence 254
stats at T24 (95 → 97% reached): agility 492  stamina 293 → 292  technique 258  courage 174  intelligence 435
stats at T36 (93 → 95% reached): agility 693 → 694  stamina 416 → 415  technique 353 → 352  courage 246 → 245  intelligence 655 → 653
stats at T46 (92 → 94% reached): agility 843 → 842  stamina 525 → 523  technique 444 → 443  courage 306 → 304  intelligence 811 → 810
goal failures by turn: T12:24 → 17  T24:10  T36:6 → 4  T46:58 → 67
chimanga  runs 500  completed 66 → 65%  avg turns 42.4 → 42.3  win rate 35%
grades: SS 0%  S 1%  A 29 → 28%  B 36 → 37%  C 17 → 19%  D 3 → 2%  E 1 → 2%  F 1%  G 11 → 12%  (≥ B 66 → 65%; D12 gate 60%)
mean seasonScore 2839 → 2830 = stats 2660 → 2653 + skills 89 → 88 + races 89
mean final stats: agility 749 → 746  stamina 568  technique 381 → 380  courage 280 → 281  intelligence 681 → 677
goal races: 3.6 → 3.5 per season  won 35%  podium 74 → 73%  places 1st…8th 34.6 → 35.0 / 21.2 → 20.3 / 17.8 → 17.7 / 12.1 → 10.9 / 6.3 → 8.9 / 4.4 → 3.7 / 2.3 → 2.4 / 1.2 → 1.1 %  seasons that won every goal race 5 → 4%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 breakaway ≤ 5: passed 89 → 88%  reached 100%  passed/reached 89 → 88%  won/reached 32 → 34%
T24 open-sky ≤ 6: passed 87 → 85%  reached 89 → 88%  passed/reached 97%  won/reached 33%
T36 canyon ≤ 5: passed 80 → 81%  reached 87 → 85%  passed/reached 92 → 95%  won/reached 37 → 33%
T46 open-sky ≤ 3: passed 66 → 65%  reached 80 → 81%  passed/reached 83 → 80%  won/reached 38 → 40%
skills learned 4.47 → 4.42 per season (unique included)  skill points left 107 → 109  simulator weeks 10.9 → 10.8
specialization (completed seasons, report only): stats ≥ 800 1.13  ≥ 1000 0.00  2nd − 3rd stat 124 → 118
stats at T12 (100% reached): agility 277  stamina 207  technique 148  courage 111  intelligence 196
stats at T24 (89 → 88% reached): agility 459  stamina 320  technique 229  courage 176  intelligence 373 → 372
stats at T36 (87 → 85% reached): agility 656 → 655  stamina 476 → 477  technique 321 → 320  courage 227 → 228  intelligence 566 → 563
stats at T46 (80 → 81% reached): agility 802 → 800  stamina 598  technique 400  courage 297  intelligence 728 → 724
goal failures by turn: T12:53 → 59  T24:14  T36:34 → 20  T46:68 → 81
eleonora  runs 500  completed 86%  avg turns 45.0 → 44.9  win rate 57%
grades: SS 0%  S 1%  A 40%  B 45%  C 5%  D 1%  E 1%  F 0%  G 7%  (≥ B 86%; D12 gate 60%)
mean seasonScore 3040 → 3034 = stats 2799 → 2794 + skills 111 + races 130
mean final stats: agility 782 → 780  stamina 608 → 606  technique 404  courage 292 → 291  intelligence 713
goal races: 3.8 → 3.7 per season  won 57%  podium 88 → 89%  places 1st…8th 56.5 → 56.6 / 20.8 → 20.1 / 10.6 → 11.8 / 5.7 → 4.9 / 3.5 → 3.3 / 1.9 → 2.0 / 0.7 → 0.9 / 0.3 → 0.4 %  seasons that won every goal race 17 → 15%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 breakaway ≤ 5: passed 93%  reached 100%  passed/reached 93%  won/reached 46 → 43%
T24 open-sky ≤ 6: passed 92%  reached 93%  passed/reached 99%  won/reached 58 → 59%
T36 canyon ≤ 5: passed 91 → 90%  reached 92%  passed/reached 98%  won/reached 60 → 59%
T46 open-sky ≤ 3: passed 86%  reached 91 → 90%  passed/reached 95 → 96%  won/reached 63 → 68%
skills learned 5.53 per season (unique included)  skill points left 167 → 165  simulator weeks 11.1
specialization (completed seasons, report only): stats ≥ 800 1.03 → 1.04  ≥ 1000 0.00  2nd − 3rd stat 112
stats at T12 (100% reached): agility 264  stamina 201  technique 153  courage 120  intelligence 204
stats at T24 (93% reached): agility 459 → 460  stamina 334  technique 231  courage 168  intelligence 362 → 361
stats at T36 (92% reached): agility 645  stamina 478  technique 320  courage 242 → 241  intelligence 563 → 562
stats at T46 (91 → 90% reached): agility 797 → 796  stamina 608 → 609  technique 403  courage 290 → 291  intelligence 716
goal failures by turn: T12:36 → 35  T24:4 → 6  T36:7 → 11  T46:22 → 17
lanaria  runs 500  completed 58 → 64%  avg turns 43.4 → 43.9  win rate 90 → 91%
grades: SS 0%  S 0%  A 47 → 49%  B 11 → 15%  C 32 → 27%  D 5%  E 2 → 1%  F 2%  G 1%  (≥ B 58 → 64%; D12 gate 60%)
mean seasonScore 2997 → 3035 = stats 2675 → 2707 + skills 114 + races 208 → 213
mean final stats: agility 824 → 832  stamina 403 → 407  technique 463 → 470  courage 325 → 331  intelligence 659 → 667
goal races: 4.5 per season  won 90 → 91%  podium 99%  places 1st…8th 90.1 → 91.4 / 6.3 → 5.3 / 2.1 → 2.0 / 0.9 → 0.8 / 0.3 → 0.2 / 0.1 / 0.0 → 0.1 / 0.2 %  seasons that won every goal race 56 → 61%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T10 sprint ≤ 1: passed 99%  reached 100%  passed/reached 99%  won/reached 99%
T20 overlook ≤ 1: passed 97%  reached 99%  passed/reached 98%  won/reached 98%
T30 sprint ≤ 1: passed 90 → 91%  reached 97%  passed/reached 93 → 94%  won/reached 93 → 94%
T40 overlook ≤ 1: passed 59 → 65%  reached 90 → 91%  passed/reached 66 → 71%  won/reached 66 → 71%  < 80%
T48 sprint ≤ 3: passed 58 → 64%  reached 59 → 65%  passed/reached 98 → 99%  won/reached 94 → 95%
skills learned 5.68 → 5.72 per season (unique included)  skill points left 196 → 165  simulator weeks 10.4 → 10.6
specialization (completed seasons, report only): stats ≥ 800 1.24 → 1.22  ≥ 1000 0.00  2nd − 3rd stat 205 → 203
stats at T12 (99% reached): agility 307  stamina 162  technique 168 → 167  courage 119  intelligence 196
stats at T24 (97% reached): agility 521 → 522  stamina 253 → 252  technique 264  courage 182  intelligence 344 → 345
stats at T36 (90 → 91% reached): agility 733 → 732  stamina 359  technique 370 → 369  courage 256  intelligence 535 → 536
stats at T46 (59 → 65% reached): agility 882  stamina 431 → 428  technique 493 → 489  courage 343 → 342  intelligence 693 → 687
goal failures by turn: T10:4 → 3  T20:12  T30:33 → 28  T40:155 → 134  T48:5 → 3
mixta  runs 500  completed 84 → 83%  avg turns 46.3 → 45.7  win rate 41 → 42%
grades: SS 0%  S 1%  A 30 → 31%  B 53 → 52%  C 12 → 10%  D 0%  E 1%  F 0 → 1%  G 3 → 4%  (≥ B 84 → 83%; D12 gate 60%)
mean seasonScore 3054 → 3024 = stats 2845 → 2817 + skills 100 → 98 + races 109
mean final stats: agility 836 → 825  stamina 534 → 530  technique 447 → 442  courage 315 → 314  intelligence 713 → 706
goal races: 3.9 → 3.8 per season  won 41 → 42%  podium 79 → 80%  places 1st…8th 40.6 → 41.8 / 23.5 → 21.6 / 15.2 → 16.1 / 9.7 → 8.8 / 5.9 → 6.6 / 3.6 → 2.8 / 0.9 → 1.6 / 0.6 → 0.7 %  seasons that won every goal race 8 → 7%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 overlook ≤ 6: passed 97 → 96%  reached 100%  passed/reached 97 → 96%  won/reached 37%
T24 breakaway ≤ 6: passed 96 → 94%  reached 97 → 96%  passed/reached 99 → 98%  won/reached 40 → 42%
T36 circuit ≤ 6: passed 95 → 93%  reached 96 → 94%  passed/reached 99 → 100%  won/reached 48 → 49%
T46 ridge ≤ 4: passed 84 → 83%  reached 95 → 93%  passed/reached 88 → 89%  won/reached 37 → 39%
skills learned 4.98 → 4.91 per season (unique included)  skill points left 114  simulator weeks 11.1 → 11.0
specialization (completed seasons, report only): stats ≥ 800 1.14 → 1.15  ≥ 1000 0.00  2nd − 3rd stat 172 → 175
stats at T12 (100% reached): agility 275  stamina 171  technique 171  courage 127  intelligence 193
stats at T24 (97 → 96% reached): agility 479  stamina 289  technique 255 → 254  courage 169  intelligence 354 → 353
stats at T36 (96 → 94% reached): agility 678 → 680  stamina 411 → 412  technique 351  courage 242  intelligence 539 → 541
stats at T46 (95 → 93% reached): agility 830  stamina 516 → 517  technique 435 → 437  courage 304  intelligence 695 → 698
goal failures by turn: T12:16 → 21  T24:5 → 11  T36:3 → 2  T46:57 → 49
peregrina  runs 500  completed 79%  avg turns 45.8 → 45.7  win rate 95%
grades: SS 0%  S 2%  A 69%  B 9 → 8%  C 16%  D 4%  E 0%  F 0%  G 0%  (≥ B 79%; D12 gate 60%)
mean seasonScore 3229 → 3224 = stats 2882 → 2878 + skills 118 + races 229 → 228
mean final stats: agility 867 → 866  stamina 436 → 435  technique 514 → 512  courage 360 → 362  intelligence 704
goal races: 4.7 per season  won 95%  podium 99%  places 1st…8th 94.6 → 94.9 / 3.5 → 3.4 / 1.1 → 0.8 / 0.4 / 0.2 → 0.1 / 0.1 / 0.1 → 0.2 / 0.1 → 0.0 %  seasons that won every goal race 75 → 76%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T10 sprint ≤ 1: passed 100%  reached 100%  passed/reached 100%  won/reached 100%
T20 overlook ≤ 1: passed 99%  reached 100%  passed/reached 100%  won/reached 100%
T30 sprint ≤ 1: passed 94 → 93%  reached 99%  passed/reached 94%  won/reached 94%
T40 overlook ≤ 1: passed 81 → 80%  reached 94 → 93%  passed/reached 87 → 86%  won/reached 87 → 86%
T48 sprint ≤ 3: passed 79%  reached 81 → 80%  passed/reached 97 → 98%  won/reached 92 → 94%
skills learned 5.92 → 5.91 per season (unique included)  skill points left 293 → 164  simulator weeks 11.0
specialization (completed seasons, report only): stats ≥ 800 1.24  ≥ 1000 0.00  2nd − 3rd stat 190 → 192
stats at T12 (100% reached): agility 336  stamina 172  technique 179  courage 129  intelligence 207
stats at T24 (99% reached): agility 559  stamina 265 → 266  technique 277  courage 200  intelligence 355
stats at T36 (94 → 93% reached): agility 766  stamina 380 → 379  technique 383  courage 279  intelligence 547 → 548
stats at T46 (81 → 80% reached): agility 891 → 892  stamina 448 → 450  technique 509  courage 370  intelligence 692 → 693
goal failures by turn: T10:2  T20:1 → 2  T30:28 → 29  T40:63 → 65  T48:11 → 7
primilla  runs 500  completed 80%  avg turns 44.7 → 45.0  win rate 38%
grades: SS 0%  S 1%  A 30%  B 50 → 49%  C 10 → 11%  D 0%  E 1%  F 1%  G 7 → 6%  (≥ B 80%; D12 gate 60%)
mean seasonScore 2976 → 2987 = stats 2780 → 2792 + skills 95 + races 100
mean final stats: agility 805 → 809  stamina 516 → 518  technique 417 → 418  courage 300 → 301  intelligence 743 → 746
goal races: 3.7 → 3.8 per season  won 38%  podium 76%  places 1st…8th 38.4 → 38.0 / 20.7 → 21.4 / 16.8 → 16.6 / 11.1 → 10.1 / 6.3 → 7.0 / 3.7 → 3.9 / 1.8 → 2.1 / 1.2 → 0.9 %  seasons that won every goal race 5 → 4%
goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
T12 overlook ≤ 6: passed 93 → 94%  reached 100%  passed/reached 93 → 94%  won/reached 23 → 26%
T24 breakaway ≤ 6: passed 91 → 92%  reached 93 → 94%  passed/reached 97 → 98%  won/reached 50 → 49%
T36 circuit ≤ 6: passed 90 → 91%  reached 91 → 92%  passed/reached 99%  won/reached 50 → 47%
T46 ridge ≤ 4: passed 80%  reached 90 → 91%  passed/reached 89 → 88%  won/reached 32 → 31%
skills learned 4.77 → 4.76 per season (unique included)  skill points left 106 → 109  simulator weeks 10.8 → 10.9
specialization (completed seasons, report only): stats ≥ 800 1.36  ≥ 1000 0.00  2nd − 3rd stat 225 → 224
stats at T12 (100% reached): agility 279  stamina 173  technique 157  courage 113  intelligence 225
stats at T24 (93 → 94% reached): agility 480  stamina 280  technique 243  courage 166  intelligence 393
stats at T36 (91 → 92% reached): agility 683 → 681  stamina 406  technique 331 → 330  courage 239 → 241  intelligence 598 → 595
stats at T46 (90 → 91% reached): agility 827 → 825  stamina 515 → 516  technique 416  courage 298  intelligence 755 → 754
goal failures by turn: T12:34 → 32  T24:12 → 9  T36:3  T46:49 → 57
```


#### Lote de carrera (sim:batch --ruleset v5 --runs 10000), línea por línea

```text
balance: FAIL (pr, 9933 → 9931 races, engine v1)
1. Style win rate over all courses, equal stats: pass (4 / 0 / 0)
2. Manufacturer win rate in home and weak cells: fail (2 / 4 / 4)
3. Generic vs signature, same Falconess (ratio of wins): inconclusive (0 / 0 / 9)
4. Skill leave-one-out: mean gain: inconclusive (27 / 0 / 4)
5. Part ablation: carrier win-rate gain: pass (24 / 0 / 0)
6. Same-build finish-time dispersion σ/mean: pass (3 / 0 / 0)
7. Season grade ≥ B with the fixed policy: inconclusive (1 → 0 / 0 / 2 → 3)
8. Intelligence never lowers the win rate: inconclusive (3 / 0 / 1)
timing: 9280 engine races, 36.5 → 27.5 s engine, 3.93 → 2.96 ms/race, wall 17.9 → 12.8 s, 3 worker(s)
report: /tmp/bal/after1 → 2/balance.json
markdown: /tmp/bal/after1 → 2/balance.md
```


#### Lote de carrera: tabla de métricas (balance.md), línea por línea

```text
<!-- falconess-balance-report -->
## Balance report: FAIL
`pr` profile · 9 933 → 931 races (10 000 planned) · ruleset `v5` · engine `v1` · season goal races `v1` · seeds `<profile>/<scenario>/<course>/<cell>/<k>` · DNF 0
Timing: 9 280 engine races in 36.5 → 27.5 s (3.93 → 2.96 ms per race), 180 seasons in 9.5 → 6.7 s, wall 17.9 → 12.8 s on 3 worker(s).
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
| caracara | 56.7 → 55.0 % | [44.1 → 42.5, 68.4 → 66.9] % | ≥ 60.0 % | 60 | inconclusive |  |
- | cernicala | 75.0 % | [62.8, 84.2] % | ≥ 60.0 % | 60 | pass |  |
+ | cernicala | 71.7 % | [59.2, 81.5] % | ≥ 60.0 % | 60 | inconclusive |  |
| peregrina | 65.0 → 53.3 % | [52.4 → 40.9, 75.8 → 65.4] % | ≥ 60.0 % | 60 | inconclusive |  |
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
| caracara | 60 | 0 | 3.3 → 1.7 | 30 → 36.7 | 23.3 → 16.7 | 15 → 23.3 | 0 → 1.7 | 28.3 → 20 | 0 | 0 |
| cernicala | 60 | 0 | 1.7 → 3.3 | 51.7 → 46.7 | 21.7 | 13.3 → 15 | 0 | 1.7 → 0 | 1.7 | 8.3 → 11.7 |
| peregrina | 60 | 0 | 6.7 → 5 | 40 → 33.3 | 18.3 → 15 | 26.7 → 38.3 | 5 → 1.7 | 1.7 → 3.3 | 1.7 | 0 → 1.7 |
#### S7 mean seasonScore split
| falconess | stat total | skills | race bonuses | total | goal races |
| --- | --- | --- | --- | --- | --- |
| caracara | 2630.4 → 2699.3 | 97.7 → 100.3 | 70 → 63.7 | 2798.1 → 2863.3 | 3.4 → 3.6 |
| cernicala | 2855.4 → 2804 | 105.7 → 102 | 84.5 → 84.7 | 3045.6 → 2990.7 | 3.7 → 3.6 |
| peregrina | 2898.2 → 2852.1 | 111 → 109 | 95.2 → 91.2 | 3104.3 → 3052.3 | 3.8 → 3.7 |
#### S7 goal pass rates (reached % and passed %: of all seasons; passed / reached % and won / reached %: of the seasons that ran the race, flagged under 80 % passed, not gated)
| falconess | turn | course | min place | reached % | passed % | passed / reached % | won / reached % | flag |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| caracara | 12 | ridge | 7 | 100 | 100 | 100 | 20 → 18.3 |  |
| caracara | 24 | sprint | 6 | 100 | 71.7 → 78.3 | 71.7 → 78.3 | 5 → 0 | under 80 % |
| caracara | 36 | canyon | 5 | 71.7 → 78.3 | 71.7 → 76.7 | 100 → 97.9 | 53.5 → 36.2 |  |
| caracara | 46 | ridge | 3 | 71.7 → 76.7 | 56.7 → 55 | 79.1 → 71.7 | 37.2 → 34.8 | under 80 % |
| cernicala | 12 | sprint | 7 | 100 | 91.7 → 88.3 | 91.7 → 88.3 | 11.7 |  |
| cernicala | 24 | canyon | 6 | 91.7 → 88.3 | 88.3 → 86.7 | 96.4 → 98.1 | 27.3 → 32.1 |  |
| cernicala | 36 | ridge | 5 | 88.3 → 86.7 | 88.3 → 83.3 | 100 → 96.2 | 45.3 → 44.2 |  |
| cernicala | 46 | canyon | 3 | 88.3 → 83.3 | 75 → 71.7 | 84.9 → 86 | 35.8 → 38 |  |
| peregrina | 12 | sprint | 7 | 100 | 100 → 98.3 | 100 → 98.3 | 53.3 → 51.7 |  |
| peregrina | 24 | ridge | 6 | 100 → 98.3 | 96.7 → 93.3 | 96.7 → 94.9 | 38.3 → 37.3 |  |
| peregrina | 36 | canyon | 5 | 96.7 → 93.3 | 80 | 82.8 → 85.7 | 24.1 → 23.2 |  |
- | peregrina | 46 | ridge | 3 | 80 | 65 | 81.3 | 25 |  |
+ | peregrina | 46 | ridge | 3 | 80 | 53.3 | 66.7 | 22.9 | under 80 % |
#### S7 goal races by the player's place (% of the goal races run; a DNF is last; all won: seasons that won every goal race, % of seasons)
| falconess | goal races | won % | podium % | 1. % | 2. % | 3. % | 4. % | 5. % | 6. % | 7. % | 8. % | all won % |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| caracara | 206 → 213 | 26.2 → 20.7 | 62.6 → 58.7 | 26.2 → 20.7 | 19.9 → 21.1 | 16.5 → 16.9 | 14.1 → 16 | 8.3 → 10.8 | 5.8 → 5.6 | 5.8 → 6.1 | 3.4 → 2.8 | 0 |
| cernicala | 221 → 215 | 29.4 → 30.7 | 70.6 → 72.1 | 29.4 → 30.7 | 29.9 → 25.6 | 11.3 → 15.8 | 10.4 → 9.3 | 8.6 → 5.6 | 5 → 6.5 | 2.7 → 2.8 | 2.7 → 3.7 | 0 → 1.7 |
| peregrina | 226 → 223 | 35.8 → 34.5 | 72.6 → 70.9 | 35.8 → 34.5 | 18.1 → 19.3 | 18.6 → 17 | 12.4 → 13.5 | 7.1 → 7.2 | 5.8 → 4 | 1.3 → 3.6 | 0.9 | 5 → 3.3 |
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
| S7 | season (4 goal races) | 3 | 60 | 720 | 653 → 651 |
| S8 | I sweep (5 8-runner races, one per I) | 12 | 20 | 1200 | 1200 |
</details>
```


#### Barandas (balance:barandas sobre la v5), línea por línea

```text
- barandas v5-after1 (motor 4afa208ebb7f): 240 trabajos, 240 sin caché
+ barandas v5-after2 (motor fbf01a230e99): 240 trabajos, 240 sin caché
25/240 trabajos, 51 → 35 s
50/240 trabajos, 117 → 83 s
75/240 trabajos, 161 → 116 s
100/240 trabajos, 269 → 196 s
125/240 trabajos, 637 → 454 s
150/240 trabajos, 834 → 586 s
175/240 trabajos, 975 → 680 s
200/240 trabajos, 1073 → 740 s
225/240 trabajos, 1218 → 833 s
240/240 trabajos, 1275 → 876 s
- Barandas ADR-0010 y E1 (ADR-0012) · v5-after1 · motor 4afa208ebb7f · bases v3a, v3b
+ Barandas ADR-0010 y E1 (ADR-0012) · v5-after2 · motor fbf01a230e99 · bases v3a, v3b
B1  Piso y techo por pista            FRÁGIL    mín 16,4 % · máx 37,2 %
B2  Cada posición tiene casa          FRÁGIL    casas mín. 1 · dudosas: 4
B3  Reparto a lo largo del calendario FRÁGIL    más lejos de 25: Acecho 750 v3a 27,6 %
- B4  Las Falconess, parejas            PASA      cota mín. 75,5 % (cernicala v3b) · brecha 1,8 / 3,7
+ B4  Las Falconess, parejas            PASA      cota mín. 75,6 % (cernicala v3a) · brecha 2,6 / 3,6
B5  La Agilidad es el pilar           PASA      Agilidad +100 = 26,4-57,4 m · margen mín. 3,2 m
B6  El azar da variedad, no decide    PASA      razón máx. 0,99 (sprint v3a)
B7  El motor rinde en un teléfono     FALLA     p95 11,28 → 6,00 ms (crossing, 5 corridas)
B8  Lo viejo no se mueve              SIN DATOS no se corrió (--skip-b8)
- E1  Exigente al nivel del dueño       FALLA     mín 72,9 % (cernicala v3a) · máx 100,0 % (peregrina v3b)
+ E1  Exigente al nivel del dueño       FALLA     mín 77,5 % (cernicala v3a) · máx 99,9 % (peregrina v3a)
Veredicto: FALLA (B8, E1) · frágiles: B1, B2, B3 · fallan sin bloquear (solo informe): B7
→ ../bal/after1 → 2/barandas/barandas-v5-after1 → 2.md
```


#### Barandas: informe completo (barandas-v5-*.md), línea por línea

```text
# Barandas de balance · v5-after1 → 2
- Commit `b666760` (con cambios sin commit), motor `4afa208ebb7f`. Medida según `apps/cli/src/balance/barandas.json` (ADR-0010): bases v3a y v3b, campo equal y default, niveles 300, 450, 600, 750, 9 pistas, 1600 carreras por celda, 1000 temporadas por Falconess y base, Wilson 95 %. Frágil = pasa pero el intervalo cruza el umbral (no bloquea). Solo informe en esta corrida (una FALLA no bloquea): B7.
+ Commit `96e64af` (con cambios sin commit), motor `fbf01a230e99`. Medida según `apps/cli/src/balance/barandas.json` (ADR-0010): bases v3a y v3b, campo equal y default, niveles 300, 450, 600, 750, 9 pistas, 1600 carreras por celda, 1000 temporadas por Falconess y base, Wilson 95 %. Frágil = pasa pero el intervalo cruza el umbral (no bloquea). Solo informe en esta corrida (una FALLA no bloquea): B7.
| # | Baranda | Estado | Número clave |
|---|---|---|---|
| B1 | Piso y techo por pista | FRÁGIL | mín 16,4 % · máx 37,2 % |
| B2 | Cada posición tiene casa | FRÁGIL | casas mín. 1 · dudosas: 4 |
| B3 | Reparto a lo largo del calendario | FRÁGIL | más lejos de 25: Acecho 750 v3a 27,6 % |
- | B4 | Las Falconess, parejas | PASA | cota mín. 75,5 % (cernicala v3b) · brecha 1,8 / 3,7 |
+ | B4 | Las Falconess, parejas | PASA | cota mín. 75,6 % (cernicala v3a) · brecha 2,6 / 3,6 |
| B5 | La Agilidad es el pilar | PASA | Agilidad +100 = 26,4-57,4 m · margen mín. 3,2 m |
| B6 | El azar da variedad, no decide | PASA | razón máx. 0,99 (sprint v3a) |
| B7 | El motor rinde en un teléfono | FALLA | p95 11,28 → 6,00 ms (crossing, 5 corridas) |
| B8 | Lo viejo no se mueve | SIN DATOS | no se corrió (--skip-b8) |
- | E1 | Exigente al nivel del dueño | FALLA | mín 72,9 % (cernicala v3a) · máx 100,0 % (peregrina v3b) |
+ | E1 | Exigente al nivel del dueño | FALLA | mín 77,5 % (cernicala v3a) · máx 99,9 % (peregrina v3a) |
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
- Métrica 7: peregrina v3a 80,7 → 80,9 [78,1 → 78,3-83,0 → 83,2] (1000) · cernicala v3a 80,2 → 78,3 [77,6 → 75,6-82,6 → 80,7] (1000) · caracara v3a 82,0 → 79,1 [79,5 → 76,5-84,3 → 81,5] (1000) · peregrina v3b 80,5 → 82,0 [77,9 → 79,5-82,8 → 84,3] (1000) · cernicala v3b 78,2 → 78,4 [75,5 → 75,7-80,6 → 80,8] (1000) · caracara v3b 81,9 → 79,5 [79,4 → 76,9-84,2 → 81,9] (1000).
- - Mejor − peor: v3a 1,8 (caracara − cernicala, hasta 5,2) · v3b 3,7 (caracara − cernicala, hasta 7,2) puntos.
+ - Mejor − peor: v3a 2,6 (peregrina − cernicala, hasta 6,1) · v3b 3,6 (peregrina − cernicala, hasta 7,1) puntos.
## B5 · La Agilidad es el pilar · PASA
- Metros de +100 (default 450): sprint v3a: Agi 29,1 Res 0,3 Téc 22,7 Cor 0,5 Int 2,1 · sprint v3b: Agi 29,2 Res 0,1 Téc 22,8 Cor 0,5 Int 2,3 · steps v3a: Agi 35,1 Res -0,3 Téc 22,9 Cor 0,4 Int 3,4 · steps v3b: Agi 35,4 Res -0,3 Téc 23,0 Cor 0,3 Int 3,4 · overlook v3a: Agi 37,9 Res -0,3 Téc 20,8 Cor 0,3 Int 3,8 · overlook v3b: Agi 38,0 Res -0,3 Téc 20,9 Cor 0,3 Int 3,8 · ridge v3a: Agi 26,6 Res 11,7 Téc 19,8 Cor 4,4 Int 3,2 · ridge v3b: Agi 26,4 Res 11,7 Téc 19,6 Cor 4,4 Int 3,1 · circuit v3a: Agi 57,0 Res -0,1 Téc 28,8 Cor 0,3 Int 4,9 · circuit v3b: Agi 57,4 Res -0,1 Téc 28,9 Cor 0,4 Int 4,9 · open-sky v3a: Agi 45,2 Res 41,8 Téc 20,8 Cor 5,1 Int 5,1 · open-sky v3b: Agi 45,2 Res 41,9 Téc 21,0 Cor 5,1 Int 5,1 · canyon v3a: Agi 45,1 Res 38,9 Téc 18,2 Cor 3,6 Int 6,3 · canyon v3b: Agi 44,9 Res 38,7 Téc 18,1 Cor 3,5 Int 6,3 · crossing v3a: Agi 54,5 Res 49,4 Téc 22,7 Cor 5,4 Int 7,0 · crossing v3b: Agi 54,4 Res 49,4 Téc 22,5 Cor 5,3 Int 7,0 · breakaway v3a: Agi 42,3 Res 35,9 Téc 9,6 Cor 5,1 Int 5,0 · breakaway v3b: Agi 42,1 Res 35,9 Téc 9,6 Cor 5,2 Int 4,9.
- La Agilidad gana con el intervalo lejos de 0 en todas.
- Objetivo (no puerta), Resistencia 2.ª en Media y Larga: no en ridge v3a (2.ª Técnica), ridge v3b (2.ª Técnica), circuit v3a (2.ª Técnica), circuit v3b (2.ª Técnica).
## B6 · El azar da variedad, no decide · PASA
- σ v3/v2 en metros (v3a · v3b): sprint 15,0/15,2 m (0,99) · 14,6/15,0 m (0,98) — steps 20,1/21,5 m (0,94) · 20,3/21,6 m (0,94) — overlook 24,7/25,6 m (0,97) · 24,8/25,6 m (0,97) — ridge 26,5/28,0 m (0,95) · 26,6/28,2 m (0,95) — circuit 30,6/31,4 m (0,97) · 30,4/31,2 m (0,97) — open-sky 27,5/29,7 m (0,93) · 27,9/29,9 m (0,93) — canyon 29,2/31,4 m (0,93) · 29,5/31,8 m (0,93) — crossing 37,0/39,8 m (0,93) · 36,9/39,7 m (0,93) — breakaway 28,5/29,3 m (0,97) · 28,6/29,4 m (0,97).
- Ningún intervalo cruza 1,05.
## B7 · El motor rinde en un teléfono · FALLA
- p95 v3 results en crossing (3600 m): 11,00 → 4,08 · 11,36 → 6,32 · 11,28 → 4,73 · 10,67 → 6,00 · 13,38 → 6,27 ms; mediana 11,28 → 6,00.
- Informe: full 11,89 → 7,07 · 13,06 → 5,66 · 13,72 → 6,43 · 12,27 → 6,79 · 13,69 → 7,65 ms (mediana 13,06 → 6,79); razón v3/v2 1,51 → 1,48 (no bloquea).
## B8 · Lo viejo no se mueve · SIN DATOS
## E1 · Exigente al nivel del dueño · FALLA
- Pasan todas las metas en Exigente, atenta con las carreras de meta × 1,20 (umbral 55-85 %): peregrina v3a 99,9 [99,4-100,0] (1000) FUERA · peregrina v3b 100,0 → 99,8 [99,6 → 99,3-100,0 → 99,9] (1000) FUERA · cernicala v3a 72,9 → 77,5 [70,1 → 74,8-75,6 → 80,0] (1000) · cernicala v3b 74,2 → 79,0 [71,4 → 76,4-76,8 → 81,4] (1000) · caracara v3a 75,2 → 80,1 [72,4 → 77,5-77,8 → 82,5] (1000) · caracara v3b 78,1 → 79,8 [75,4 → 77,2-80,6 → 82,2] (1000).
```
