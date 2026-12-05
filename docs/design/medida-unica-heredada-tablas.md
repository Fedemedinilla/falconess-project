# Lo que vale cada habilidad activa en la carrera v3 · 2026-12-05

Commit `f206122` · `apps/cli/src/unique-report.ts` · bases v3a y v3b · niveles 300, 450, 600, 750 · 9 pistas · 360 carreras por celda (5,8 min). Campo parejo de las barandas (ADR-0010, letras en B); en cada carrera una corredora, la sujeta (una posición distinta por carrera, cada una en un cuarto), lleva una sola habilidad y se compara con la misma carrera sin ella.

Metros: cuánto antes llega la sujeta con la habilidad, (t0 − t1) / t0 × largo, media ± IC 95 %. Puntos: cambio de su parte de las victorias, en puntos (sin habilidad, 12,5 %). Dispara: carreras en que se activó. En el aire: de esas, cuántas se activaron volando y se guardaron hasta tocar tierra (L7). A la meta: metros desde la primera activación hasta la meta.

## Resumen

| Habilidad                                                    |    Costo |       Metros | Punta | Pelotón | Acecho | Remate | Puntos | Dispara | En el aire | A la meta |
| ------------------------------------------------------------ | -------: | -----------: | ----: | ------: | -----: | -----: | -----: | ------: | ---------: | --------: |
| Zancada carroñera (`scavenger-stride`)                       |    única | +0,66 ± 0,02 | +0,62 |   +0,82 |  +0,63 |  +0,59 |  +0,59 |    36 % |       19 % |    1272 m |
| Zancada carroñera (heredada) (`scavenger-stride-inherited`)  | heredada | +0,40 ± 0,01 | +0,37 |   +0,50 |  +0,38 |  +0,35 |  +0,33 |    36 % |       19 % |    1272 m |
| Golpe en picada (`stoop-strike`)                             |    única | +1,72 ± 0,02 | +0,68 |   +0,69 |  +2,84 |  +2,68 |  +1,19 |    49 % |       82 % |     677 m |
| Golpe en picada (heredada) (`stoop-strike-inherited`)        | heredada | +1,04 ± 0,01 | +0,41 |   +0,41 |  +1,72 |  +1,62 |  +0,69 |    49 % |       82 % |     677 m |
| Suspensión en el pelotón (`wind-hover`)                      |    única | +0,99 ± 0,02 | +1,32 |   +1,40 |  +0,78 |  +0,46 |  +0,57 |    59 % |        0 % |    1733 m |
| Suspensión en el pelotón (heredada) (`wind-hover-inherited`) | heredada | +0,64 ± 0,01 | +0,83 |   +0,89 |  +0,55 |  +0,30 |  +0,40 |    59 % |        0 % |    1733 m |
| Sentido del pasillo (`canyon-sense`)                         |     R 80 | +0,21 ± 0,01 | +0,29 |    0,00 |  +0,26 |  +0,29 |  +0,13 |    27 % |       25 % |    2022 m |
| Salida limpia (`clean-start`)                                |     R 60 | +5,40 ± 0,06 | +5,71 |   +5,69 |  +5,12 |  +5,09 |  +4,72 |    81 % |        0 % |    2291 m |
| Cabeza fría (`cool-head`)                                    |     R 80 | +1,20 ± 0,01 | +1,32 |   +1,12 |  +1,15 |  +1,21 |  +0,94 |    71 % |        0 % |     265 m |
| Trazadora de curvas (`corner-carver`)                        |    R 100 | +0,90 ± 0,02 | +0,76 |   +1,06 |  +0,77 |  +1,00 |  +0,73 |    63 % |       32 % |    1587 m |
| Amiga de la gravedad (`gravity-friend`)                      |     R 90 | +0,29 ± 0,01 | +0,24 |   +0,22 |  +0,34 |  +0,35 |  +0,21 |    58 % |       67 % |    1077 m |
| Pulmones de cuesta (`hill-lungs`)                            |    R 100 | +0,42 ± 0,01 | +0,39 |   +0,45 |  +0,42 |  +0,42 |  +0,28 |    27 % |       42 % |    1949 m |
| Alas de hierro (`iron-wings`)                                |     R 70 | +1,02 ± 0,03 | +0,28 |   +1,39 |  +1,18 |  +1,24 |  +0,81 |    81 % |       19 % |    1909 m |
| Último suspiro (`last-gasp`)                                 |   SR 150 | +1,03 ± 0,01 | +1,03 |   +1,11 |  +1,02 |  +0,96 |  +0,70 |    65 % |       53 % |     764 m |
| Guardia de punta (`lead-guard`)                              |     R 90 | +0,81 ± 0,01 | +1,24 |   +1,18 |  +0,45 |  +0,37 |  +0,88 |    41 % |        0 % |    1762 m |
| Sombra del pelotón (`pack-shadow`)                           |     R 70 | +0,89 ± 0,02 | +0,52 |   +0,93 |  +1,05 |  +1,06 |  +0,54 |    69 % |       28 % |    1843 m |
| Segundo aliento (`second-wind`)                              |     R 90 | +0,91 ± 0,01 | +0,94 |   +0,83 |  +0,89 |  +0,98 |  +0,68 |    79 % |        0 % |     222 m |
| Rasante (`water-skimmer`)                                    |     R 80 | +0,35 ± 0,01 | +0,34 |   +0,38 |  +0,33 |  +0,37 |  +0,19 |    27 % |       34 % |    1005 m |

## Por posición: dispara y metros cuando dispara

| Habilidad                           |        Punta |      Pelotón |       Acecho |       Remate |
| ----------------------------------- | -----------: | -----------: | -----------: | -----------: |
| Zancada carroñera                   | 36 % · +1,71 | 36 % · +2,26 | 36 % · +1,75 | 35 % · +1,66 |
| Zancada carroñera (heredada)        | 36 % · +1,03 | 36 % · +1,37 | 36 % · +1,05 | 35 % · +1,00 |
| Golpe en picada                     | 18 % · +3,75 | 18 % · +3,76 | 81 % · +3,50 | 81 % · +3,32 |
| Golpe en picada (heredada)          | 18 % · +2,26 | 18 % · +2,26 | 81 % · +2,12 | 81 % · +2,02 |
| Suspensión en el pelotón            | 57 % · +2,31 | 57 % · +2,47 | 67 % · +1,17 | 58 % · +0,79 |
| Suspensión en el pelotón (heredada) | 57 % · +1,46 | 57 % · +1,57 | 67 % · +0,83 | 58 % · +0,52 |
| Sentido del pasillo                 | 27 % · +1,07 |  27 % · 0,00 | 27 % · +0,99 | 27 % · +1,08 |
| Salida limpia                       | 81 % · +7,05 | 82 % · +6,95 | 81 % · +6,30 | 81 % · +6,32 |
| Cabeza fría                         | 76 % · +1,74 | 68 % · +1,66 | 66 % · +1,74 | 76 % · +1,60 |
| Trazadora de curvas                 | 63 % · +1,21 | 64 % · +1,66 | 64 % · +1,21 | 63 % · +1,59 |
| Amiga de la gravedad                | 44 % · +0,54 | 27 % · +0,81 | 81 % · +0,42 | 81 % · +0,43 |
| Pulmones de cuesta                  | 27 % · +1,45 | 27 % · +1,63 | 27 % · +1,55 | 27 % · +1,56 |
| Alas de hierro                      | 81 % · +0,35 | 82 % · +1,70 | 81 % · +1,45 | 81 % · +1,55 |
| Último suspiro                      | 65 % · +1,58 | 66 % · +1,68 | 66 % · +1,54 | 64 % · +1,50 |
| Guardia de punta                    | 54 % · +2,30 | 50 % · +2,36 | 28 % · +1,60 | 30 % · +1,20 |
| Sombra del pelotón                  | 63 % · +0,83 | 62 % · +1,49 | 76 % · +1,39 | 74 % · +1,43 |
| Segundo aliento                     | 80 % · +1,18 | 76 % · +1,10 | 80 % · +1,12 | 79 % · +1,24 |
| Rasante                             | 27 % · +1,24 | 27 % · +1,38 | 27 % · +1,24 | 27 % · +1,36 |

## Únicas contra heredadas

| Única                    | Dueña (posición A) |     Original |     Heredada | Razón | En su casa: original |     Heredada | Razón | Puntos orig. / hered. |
| ------------------------ | -----------------: | -----------: | -----------: | ----: | -------------------: | -----------: | ----: | --------------------: |
| Zancada carroñera        | caracara (Pelotón) | +0,66 ± 0,02 | +0,40 ± 0,01 |  60 % |         +0,82 ± 0,04 | +0,50 ± 0,03 |  60 % |         +0,59 / +0,33 |
| Golpe en picada          | peregrina (Remate) | +1,72 ± 0,02 | +1,04 ± 0,01 |  61 % |         +2,68 ± 0,04 | +1,62 ± 0,03 |  61 % |         +1,19 / +0,69 |
| Suspensión en el pelotón | cernicala (Acecho) | +0,99 ± 0,02 | +0,64 ± 0,01 |  65 % |         +0,78 ± 0,03 | +0,55 ± 0,02 |  71 % |         +0,57 / +0,40 |

## Cada única en la casa de su dueña, sobre sus metas

Su posición A y las pistas de sus metas (una suma por meta), con la heredada y dos activas del taller medidas igual.

| Dueña     |    Casa |                               Metas |     Su única | Dispara | Heredada | Salida limpia | Último suspiro |
| --------- | ------: | ----------------------------------: | -----------: | ------: | -------: | ------------: | -------------: |
| caracara  | Pelotón |      breakaway, open-sky ×2, canyon | +0,35 ± 0,03 |    20 % |    +0,21 |         +4,48 |          +0,98 |
| peregrina |  Remate |              sprint ×3, overlook ×2 | +3,53 ± 0,06 |    80 % |    +2,12 |         +6,06 |          +1,26 |
| cernicala |  Acecho | overlook, breakaway, circuit, ridge | +0,93 ± 0,05 |    69 % |    +0,66 |         +4,92 |          +1,07 |

## Por pista: metros (todas las posiciones)

| Habilidad                           | sprint | steps | overlook | ridge | circuit | open-sky | canyon | crossing | breakaway |
| ----------------------------------- | -----: | ----: | -------: | ----: | ------: | -------: | -----: | -------: | --------: |
| Zancada carroñera                   |   0,00 | +1,32 |     0,00 | +1,80 |   +1,58 |     0,00 |   0,00 |     0,00 |     +1,28 |
| Zancada carroñera (heredada)        |   0,00 | +0,80 |     0,00 | +1,09 |   +0,95 |     0,00 |   0,00 |     0,00 |     +0,77 |
| Golpe en picada                     |  +1,90 | +1,21 |    +3,12 | +2,92 |   +1,74 |    +1,06 |  +1,07 |    +1,18 |     +1,28 |
| Golpe en picada (heredada)          |  +1,14 | +0,73 |    +1,88 | +1,76 |   +1,05 |    +0,65 |  +0,65 |    +0,72 |     +0,77 |
| Suspensión en el pelotón            |  +0,68 | +1,59 |    +1,01 | +1,00 |   +1,17 |    +0,83 |  +0,75 |    +0,68 |     +1,17 |
| Suspensión en el pelotón (heredada) |  +0,39 | +1,11 |    +0,66 | +0,69 |   +0,77 |    +0,52 |  +0,47 |    +0,42 |     +0,75 |
| Sentido del pasillo                 |   0,00 |  0,00 |     0,00 |  0,00 |    0,00 |     0,00 |  +0,62 |    +0,62 |     +0,67 |
| Salida limpia                       |  +6,28 | +6,20 |    +6,27 | +6,04 |   +5,92 |    +5,30 |  +5,30 |    +5,13 |     +2,19 |
| Cabeza fría                         |  +1,32 | +1,25 |    +1,43 | +1,40 |   +0,47 |    +1,30 |  +1,36 |    +1,28 |     +0,99 |
| Trazadora de curvas                 |  +1,02 | +1,36 |    +1,11 |  0,00 |   +1,39 |    +1,09 |   0,00 |    +0,98 |     +1,13 |
| Amiga de la gravedad                |  +0,18 | +0,23 |    +0,42 | +0,75 |   +0,40 |    +0,21 |  +0,07 |    +0,19 |     +0,12 |
| Pulmones de cuesta                  |   0,00 |  0,00 |    +1,35 |  0,00 |    0,00 |     0,00 |  +1,18 |     0,00 |     +1,23 |
| Alas de hierro                      |  +1,00 | +0,69 |    +1,22 | +0,97 |   +1,15 |    +0,94 |  +1,19 |    +0,80 |     +1,25 |
| Último suspiro                      |  +1,35 | +1,16 |    +1,11 | +1,05 |   +1,14 |    +0,79 |  +0,89 |    +0,83 |     +0,94 |
| Guardia de punta                    |  +0,96 | +1,19 |    +0,95 | +0,88 |   +0,90 |    +0,62 |  +0,57 |    +0,45 |     +0,78 |
| Sombra del pelotón                  |  +1,03 | +0,78 |    +1,16 | +0,72 |   +1,07 |    +0,82 |  +0,87 |    +0,68 |     +0,88 |
| Segundo aliento                     |  +1,31 | +1,46 |    +1,19 | +0,93 |   +1,30 |    +0,63 |  +0,55 |    +0,29 |     +0,53 |
| Rasante                             |   0,00 |  0,00 |     0,00 |  0,00 |   +1,27 |     0,00 |  +1,01 |    +0,92 |      0,00 |

## Por pista: dispara

| Habilidad                           | sprint | steps | overlook | ridge | circuit | open-sky | canyon | crossing | breakaway |
| ----------------------------------- | -----: | ----: | -------: | ----: | ------: | -------: | -----: | -------: | --------: |
| Zancada carroñera                   |    0 % |  81 % |      0 % |  81 % |    81 % |      0 % |    0 % |      0 % |      80 % |
| Zancada carroñera (heredada)        |    0 % |  81 % |      0 % |  81 % |    81 % |      0 % |    0 % |      0 % |      80 % |
| Golpe en picada                     |   41 % |  40 % |     82 % |  81 % |    41 % |     41 % |   40 % |     41 % |      40 % |
| Golpe en picada (heredada)          |   41 % |  40 % |     82 % |  81 % |    41 % |     41 % |   40 % |     41 % |      40 % |
| Suspensión en el pelotón            |   65 % |  63 % |     62 % |  62 % |    59 % |     58 % |   55 % |     57 % |      53 % |
| Suspensión en el pelotón (heredada) |   65 % |  63 % |     62 % |  62 % |    59 % |     58 % |   55 % |     57 % |      53 % |
| Sentido del pasillo                 |    0 % |   0 % |      0 % |   0 % |     0 % |      0 % |   81 % |     82 % |      80 % |
| Salida limpia                       |   81 % |  81 % |     82 % |  81 % |    81 % |     82 % |   81 % |     82 % |      80 % |
| Cabeza fría                         |   75 % |  78 % |     78 % |  74 % |    58 % |     75 % |   73 % |     71 % |      60 % |
| Trazadora de curvas                 |   81 % |  81 % |     82 % |   0 % |    81 % |     82 % |    0 % |     82 % |      80 % |
| Amiga de la gravedad                |   47 % |  47 % |     82 % |  81 % |    48 % |     82 % |   47 % |     47 % |      44 % |
| Pulmones de cuesta                  |    0 % |   0 % |     82 % |   0 % |     0 % |      0 % |   81 % |      0 % |      80 % |
| Alas de hierro                      |   81 % |  81 % |     82 % |  81 % |    81 % |     82 % |   81 % |     82 % |      80 % |
| Último suspiro                      |   65 % |  66 % |     65 % |  65 % |    65 % |     65 % |   66 % |     67 % |      64 % |
| Guardia de punta                    |   40 % |  47 % |     43 % |  40 % |    39 % |     41 % |   38 % |     39 % |      38 % |
| Sombra del pelotón                  |   66 % |  71 % |     70 % |  69 % |    71 % |     69 % |   67 % |     70 % |      66 % |
| Segundo aliento                     |   72 % |  81 % |     82 % |  81 % |    81 % |     81 % |   80 % |     82 % |      67 % |
| Rasante                             |    0 % |   0 % |      0 % |   0 % |    81 % |      0 % |   81 % |     82 % |       0 % |

## Por nivel de stats: metros (dispara)

| Habilidad                           |          300 |          450 |          600 |          750 |
| ----------------------------------- | -----------: | -----------: | -----------: | -----------: |
| Zancada carroñera                   | +0,55 (31 %) | +0,61 (36 %) | +0,72 (38 %) | +0,77 (39 %) |
| Zancada carroñera (heredada)        | +0,34 (31 %) | +0,37 (36 %) | +0,43 (38 %) | +0,46 (39 %) |
| Golpe en picada                     | +1,27 (43 %) | +1,60 (49 %) | +1,87 (52 %) | +2,13 (54 %) |
| Golpe en picada (heredada)          | +0,78 (43 %) | +0,97 (49 %) | +1,13 (52 %) | +1,28 (54 %) |
| Suspensión en el pelotón            | +0,71 (52 %) | +0,99 (58 %) | +1,06 (62 %) | +1,18 (65 %) |
| Suspensión en el pelotón (heredada) | +0,47 (52 %) | +0,65 (58 %) | +0,69 (62 %) | +0,76 (65 %) |
| Sentido del pasillo                 | +0,16 (24 %) | +0,21 (27 %) | +0,21 (28 %) | +0,27 (29 %) |
| Salida limpia                       | +4,22 (71 %) | +5,24 (80 %) | +5,84 (85 %) | +6,31 (88 %) |
| Cabeza fría                         | +1,02 (57 %) | +1,15 (67 %) | +1,27 (78 %) | +1,36 (84 %) |
| Trazadora de curvas                 | +0,77 (56 %) | +0,88 (62 %) | +0,95 (66 %) | +0,99 (69 %) |
| Amiga de la gravedad                | +0,42 (51 %) | +0,30 (57 %) | +0,22 (61 %) | +0,20 (63 %) |
| Pulmones de cuesta                  | +0,32 (24 %) | +0,41 (27 %) | +0,43 (28 %) | +0,51 (29 %) |
| Alas de hierro                      | +0,89 (71 %) | +0,99 (80 %) | +1,05 (85 %) | +1,17 (88 %) |
| Último suspiro                      | +0,79 (57 %) | +0,97 (64 %) | +1,11 (70 %) | +1,25 (71 %) |
| Guardia de punta                    | +0,56 (36 %) | +0,81 (40 %) | +0,89 (42 %) | +0,99 (45 %) |
| Sombra del pelotón                  | +0,77 (61 %) | +0,86 (68 %) | +0,92 (72 %) | +1,01 (74 %) |
| Segundo aliento                     | +0,47 (67 %) | +0,78 (77 %) | +1,05 (84 %) | +1,34 (88 %) |
| Rasante                             | +0,29 (24 %) | +0,36 (27 %) | +0,36 (28 %) | +0,40 (29 %) |

## Únicas por pista y posición: metros

### Zancada carroñera

| Pista     |        Punta |      Pelotón |       Acecho |       Remate |
| --------- | -----------: | -----------: | -----------: | -----------: |
| sprint    |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |
| steps     | +0,44 ± 0,17 | +1,94 ± 0,24 | +1,27 ± 0,18 | +1,64 ± 0,11 |
| overlook  |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |
| ridge     | +2,59 ± 0,09 | +2,52 ± 0,09 | +1,35 ± 0,05 | +0,72 ± 0,07 |
| circuit   | +1,58 ± 0,06 | +1,56 ± 0,06 | +1,62 ± 0,05 | +1,58 ± 0,06 |
| open-sky  |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |
| canyon    |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |
| crossing  |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |
| breakaway | +0,96 ± 0,24 | +1,39 ± 0,08 | +1,43 ± 0,15 | +1,33 ± 0,09 |

### Zancada carroñera (heredada)

| Pista     |        Punta |      Pelotón |       Acecho |       Remate |
| --------- | -----------: | -----------: | -----------: | -----------: |
| sprint    |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |
| steps     | +0,24 ± 0,15 | +1,18 ± 0,21 | +0,81 ± 0,14 | +0,96 ± 0,08 |
| overlook  |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |
| ridge     | +1,57 ± 0,06 | +1,51 ± 0,06 | +0,82 ± 0,03 | +0,45 ± 0,05 |
| circuit   | +0,95 ± 0,03 | +0,93 ± 0,03 | +0,97 ± 0,03 | +0,95 ± 0,03 |
| open-sky  |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |
| canyon    |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |
| crossing  |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |  0,00 ± 0,00 |
| breakaway | +0,60 ± 0,20 | +0,85 ± 0,06 | +0,82 ± 0,12 | +0,81 ± 0,07 |

### Golpe en picada

| Pista     |        Punta |      Pelotón |       Acecho |       Remate |
| --------- | -----------: | -----------: | -----------: | -----------: |
| sprint    |  0,00 ± 0,00 |  0,00 ± 0,00 | +3,81 ± 0,13 | +3,81 ± 0,14 |
| steps     |  0,00 ± 0,00 |  0,00 ± 0,00 | +3,40 ± 0,13 | +1,43 ± 0,05 |
| overlook  | +3,06 ± 0,12 | +3,18 ± 0,11 | +3,15 ± 0,11 | +3,10 ± 0,13 |
| ridge     | +3,02 ± 0,11 | +3,00 ± 0,12 | +2,86 ± 0,12 | +2,80 ± 0,13 |
| circuit   |  0,00 ± 0,00 |  0,00 ± 0,00 | +3,26 ± 0,13 | +3,69 ± 0,18 |
| open-sky  |  0,00 ± 0,00 |  0,00 ± 0,00 | +2,05 ± 0,14 | +2,18 ± 0,11 |
| canyon    |  0,00 ± 0,00 |  0,00 ± 0,00 | +2,07 ± 0,10 | +2,21 ± 0,10 |
| crossing  |  0,00 ± 0,00 |  0,00 ± 0,00 | +2,39 ± 0,09 | +2,31 ± 0,09 |
| breakaway |  0,00 ± 0,00 |  0,00 ± 0,00 | +2,57 ± 0,11 | +2,55 ± 0,11 |

### Golpe en picada (heredada)

| Pista     |        Punta |      Pelotón |       Acecho |       Remate |
| --------- | -----------: | -----------: | -----------: | -----------: |
| sprint    |  0,00 ± 0,00 |  0,00 ± 0,00 | +2,29 ± 0,08 | +2,29 ± 0,08 |
| steps     |  0,00 ± 0,00 |  0,00 ± 0,00 | +2,04 ± 0,08 | +0,88 ± 0,03 |
| overlook  | +1,85 ± 0,07 | +1,91 ± 0,07 | +1,90 ± 0,07 | +1,87 ± 0,08 |
| ridge     | +1,82 ± 0,07 | +1,80 ± 0,07 | +1,73 ± 0,07 | +1,69 ± 0,08 |
| circuit   |  0,00 ± 0,00 |  0,00 ± 0,00 | +1,97 ± 0,07 | +2,23 ± 0,11 |
| open-sky  |  0,00 ± 0,00 |  0,00 ± 0,00 | +1,25 ± 0,08 | +1,34 ± 0,07 |
| canyon    |  0,00 ± 0,00 |  0,00 ± 0,00 | +1,27 ± 0,06 | +1,35 ± 0,06 |
| crossing  |  0,00 ± 0,00 |  0,00 ± 0,00 | +1,47 ± 0,06 | +1,43 ± 0,05 |
| breakaway |  0,00 ± 0,00 |  0,00 ± 0,00 | +1,56 ± 0,07 | +1,53 ± 0,07 |

### Suspensión en el pelotón

| Pista     |        Punta |      Pelotón |       Acecho |       Remate |
| --------- | -----------: | -----------: | -----------: | -----------: |
| sprint    | +1,38 ± 0,10 | +1,33 ± 0,10 |  0,00 ± 0,00 |  0,00 ± 0,00 |
| steps     | +1,66 ± 0,18 | +1,82 ± 0,10 | +1,46 ± 0,09 | +1,40 ± 0,08 |
| overlook  | +1,50 ± 0,10 | +1,64 ± 0,10 | +0,89 ± 0,10 | +0,02 ± 0,02 |
| ridge     | +0,61 ± 0,07 | +1,44 ± 0,13 | +0,60 ± 0,09 | +1,36 ± 0,12 |
| circuit   | +1,88 ± 0,12 | +1,83 ± 0,12 | +0,97 ± 0,12 |  0,00 ± 0,00 |
| open-sky  | +1,22 ± 0,09 | +1,20 ± 0,10 | +0,70 ± 0,08 | +0,18 ± 0,05 |
| canyon    | +1,21 ± 0,09 | +1,14 ± 0,10 | +0,64 ± 0,09 | +0,01 ± 0,01 |
| crossing  | +1,12 ± 0,07 | +1,13 ± 0,09 | +0,49 ± 0,06 |  0,00 ± 0,00 |
| breakaway | +1,26 ± 0,09 | +1,05 ± 0,09 | +1,26 ± 0,09 | +1,12 ± 0,09 |

### Suspensión en el pelotón (heredada)

| Pista     |        Punta |      Pelotón |       Acecho |       Remate |
| --------- | -----------: | -----------: | -----------: | -----------: |
| sprint    | +0,79 ± 0,06 | +0,78 ± 0,06 |  0,00 ± 0,00 |  0,00 ± 0,00 |
| steps     | +1,21 ± 0,17 | +1,11 ± 0,06 | +1,08 ± 0,06 | +1,05 ± 0,06 |
| overlook  | +0,91 ± 0,06 | +0,99 ± 0,06 | +0,72 ± 0,09 | +0,01 ± 0,01 |
| ridge     | +0,47 ± 0,05 | +0,98 ± 0,11 | +0,46 ± 0,07 | +0,86 ± 0,08 |
| circuit   | +1,20 ± 0,08 | +1,16 ± 0,08 | +0,72 ± 0,08 |  0,00 ± 0,00 |
| open-sky  | +0,75 ± 0,06 | +0,74 ± 0,06 | +0,49 ± 0,06 | +0,11 ± 0,03 |
| canyon    | +0,75 ± 0,06 | +0,70 ± 0,06 | +0,43 ± 0,06 | +0,01 ± 0,01 |
| crossing  | +0,67 ± 0,05 | +0,71 ± 0,07 | +0,31 ± 0,04 |  0,00 ± 0,00 |
| breakaway | +0,77 ± 0,06 | +0,83 ± 0,07 | +0,74 ± 0,06 | +0,67 ± 0,05 |

## Las dos bases de semillas: metros

| Habilidad                           |          v3a |          v3b |
| ----------------------------------- | -----------: | -----------: |
| Zancada carroñera                   | +0,67 ± 0,03 | +0,66 ± 0,02 |
| Zancada carroñera (heredada)        | +0,40 ± 0,02 | +0,40 ± 0,02 |
| Golpe en picada                     | +1,71 ± 0,03 | +1,73 ± 0,03 |
| Golpe en picada (heredada)          | +1,04 ± 0,02 | +1,05 ± 0,02 |
| Suspensión en el pelotón            | +0,97 ± 0,02 | +1,01 ± 0,02 |
| Suspensión en el pelotón (heredada) | +0,63 ± 0,02 | +0,65 ± 0,02 |
| Sentido del pasillo                 | +0,21 ± 0,02 | +0,21 ± 0,01 |
| Salida limpia                       | +5,40 ± 0,08 | +5,40 ± 0,08 |
| Cabeza fría                         | +1,20 ± 0,02 | +1,20 ± 0,02 |
| Trazadora de curvas                 | +0,89 ± 0,03 | +0,90 ± 0,03 |
| Amiga de la gravedad                | +0,29 ± 0,02 | +0,29 ± 0,02 |
| Pulmones de cuesta                  | +0,42 ± 0,02 | +0,41 ± 0,02 |
| Alas de hierro                      | +1,03 ± 0,04 | +1,02 ± 0,03 |
| Último suspiro                      | +1,02 ± 0,02 | +1,04 ± 0,02 |
| Guardia de punta                    | +0,82 ± 0,02 | +0,80 ± 0,02 |
| Sombra del pelotón                  | +0,90 ± 0,03 | +0,88 ± 0,03 |
| Segundo aliento                     | +0,91 ± 0,02 | +0,92 ± 0,02 |
| Rasante                             | +0,36 ± 0,01 | +0,35 ± 0,01 |

## Controles

- Pares medidos: 466560; fuera por un abandono de la sujeta: 0.
- Pares donde la habilidad no se activó y la carrera igual cambió: 0 (tiene que ser 0: los sorteos de una habilidad están hechos de antemano).
