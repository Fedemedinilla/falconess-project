# Informe de balance de la v5: las cinco únicas nuevas (F-8b.1)

El antes y el después de las cinco únicas nuevas, completo y sin filtrar.

## Resumen

- Lanaria, Primilla, Chimanga, Azora y Mixta reciben su única, solo en la v5 (`rulesets: ["v5"]`). Cada una trae su heredada al 60 % (ADR-0020 §4). La v4 no se mueve: `sim:batch` y `sim:season-batch` de la v4 dan lo mismo que `playtest-ui`, y los golden y `v1-invariance` pasan.
- En la casa de su dueña valen de +1,05 a +2,03 m. Las cinco de antes valen de +0,48 a +2,47 m. Ninguna queda por encima de las de antes.
- Hay cuatro desvíos de su ficha. Se anotan acá para F-10 y no se ajustan en este PR, como pediste para F-7c:
  - Tirón de lanario rinde más en lo largo que en lo corto.
  - Tirón de lanario y Planeo azul valen casi lo mismo.
  - Curva mixta no da nada en dos pistas sin curvas.
  - La heredada de Respiro de chimango rinde el 80 % y no el 60 %.
- Las temporadas casi no se mueven. La única ocupa un lugar, así que la política compra una habilidad menos y le sobran ~20 puntos más. ≥ B se mueve entre 0 y +2 puntos, dentro del ruido de 500 temporadas (±3,5 puntos por lado). Las otras cinco Falconess dan lo mismo byte a byte.
- `sim:batch` de la v5 da igual: el lote no mide las habilidades con `rulesets` (ADR-0028 §7), y las tiene este informe.

## Cómo se midió

- Antes: `playtest-ui` en `a819f51` (F-8a).
- Después: la rama, con el mismo árbol más las cinco únicas y sus heredadas.
- Los comandos se corrieron en la misma máquina, alternando las ramas:
  - `pnpm sim:batch -- --ruleset v4|v5 --runs 10000`;
  - `pnpm sim:season-batch -- --ruleset v4|v5 --runs 500`;
  - `pnpm exec tsx apps/cli/src/unique-report.ts --ruleset v5 --levels 300,450,750`, con metros pareados en 2 bases × 9 pistas × 3 niveles × 360 carreras y `stray 0`.
- Las habilidades que ya estaban miden igual, porque cada una se mide sola sobre la misma carrera.

## Las cinco únicas

Números provisorios, que el plan de F-8 deja para medir. Los nombres también son provisorios y se cambian después, solo en los textos.

| Dueña    | Única                                 | Rol                             | Disparador                        | Efecto                         |
| -------- | ------------------------------------- | ------------------------------- | --------------------------------- | ------------------------------ |
| Lanaria  | Tirón de lanario (`lanner-snap`)      | Velocidad de Remate en lo corto | final, puesto 0,5-1               | +1,6 m/s, 40 ticks             |
| Primilla | Salida de primilla (`kestrel-break`)  | Aceleración desde el medio      | final, puesto 0,3-0,7             | +1,0 m/s y +0,3 m/s², 45 ticks |
| Chimanga | Respiro de chimango (`chimango-rest`) | Recuperación en lo largo        | tramo medio, corriendo en Pelotón | 22 de energía                  |
| Azora    | Planeo azul (`azure-glide`)           | Velocidad sostenida de Remate   | final, puesto 0,5-1               | +0,45 m/s, 160 ticks           |
| Mixta    | Curva mixta (`mixed-arc`)             | Velocidad en curvas             | cada curva (hasta 3 veces)        | +0,5 m/s, 30 ticks             |

## Lo que vale cada una

La referencia son las cinco únicas de antes en la misma corrida. En su casa, es decir su posición A y las pistas de sus metas, valen +0,48 (Zancada carroñera) a +2,47 m (Marea larga).

| Única               |              Metros (todas) |      En su casa | Dispara en su casa | Heredada en su casa |
| ------------------- | --------------------------: | --------------: | -----------------: | ------------------: |
| Tirón de lanario    |                       +1,86 |  +1,48 (Remate) |               52 % |               +0,89 |
| Salida de primilla  |                       +1,22 |  +1,05 (Acecho) |               39 % |               +0,65 |
| Respiro de chimango | +0,56 (solo Pelotón: +2,25) | +2,01 (Pelotón) |               80 % |               +1,70 |
| Planeo azul         |                       +1,99 |  +2,03 (Remate) |               50 % |               +1,22 |
| Curva mixta         |                       +0,96 | +1,06 (Pelotón) |               60 % |               +0,65 |

## Desvíos para F-10 (no se ajustan acá)

| Única               | Número                                     | Por qué                                                                                                                                               | Propuesta para F-10                                                                                            |
| ------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Tirón de lanario    | +1,32 m en el Sprint, +2,63 en la Travesía | En la v5 la duración crece con el largo (ADR-0028 §7), así que un tirón «corto» rinde más en lo largo. Además vale lo mismo en las cuatro posiciones. | Sumarle `runningPosition: "closer"` y una condición de Sprint o Milla, o subir la velocidad y bajar los ticks. |
| Planeo azul         | +1,99 m, contra +1,86 de Tirón de lanario  | Tiene el mismo disparador que Tirón de lanario. Las dos difieren en la forma, no en el resultado.                                                     | Dejarla en Media y Larga (`distance`), con `runningPosition: "closer"`.                                        |
| Curva mixta         | 0 m en ridge y canyon                      | Esas pistas no tienen curvas. Mixta corre ridge en su última meta.                                                                                    | Sumarle otro tramo (bajadas o subidas), o dejarla así y que el kit compense.                                   |
| Respiro de chimango | heredada al 80 % de la original            | La energía rinde menos a medida que sobra: 13 de energía valen el 80 % de 22.                                                                         | Bajar la heredada a 9 de energía (60 % en metros), o aceptar la diferencia, que es contenido.                  |

## Temporadas (500 por Falconess, Normal, ruleset v5)

Solo cambian las cinco Falconess que reciben única. Las otras cinco (Alcotana, Caracara, Cernícala, Eleonora y Peregrina) dan la misma salida byte a byte.

| Falconess | Completa    | ≥ B         | Gana metas  | Habilidades | Puntos de habilidad en la nota | Puntos sin gastar |
| --------- | ----------- | ----------- | ----------- | ----------- | ------------------------------ | ----------------- |
| Azora     | 77 % → 79 % | 77 % → 79 % | 34 %        | 4,62 → 5,38 | 92 → 108                       | 110 → 131         |
| Chimanga  | 65 %        | 65 %        | 35 % → 36 % | 4,42 → 5,10 | 88 → 102                       | 109 → 130         |
| Lanaria   | 64 %        | 64 %        | 91 % → 92 % | 5,72 → 5,84 | 114 → 117                      | 165 → 163         |
| Mixta     | 83 %        | 83 %        | 42 %        | 4,91 → 5,53 | 98 → 111                       | 114 → 142         |
| Primilla  | 80 %        | 80 %        | 38 %        | 4,76 → 5,44 | 95 → 109                       | 109 → 134         |

## La v4 y el lote de carrera

| Comando                                    | Antes contra después                                    |
| ------------------------------------------ | ------------------------------------------------------- |
| `sim:season-batch --ruleset v4 --runs 500` | igual byte a byte                                       |
| `sim:batch --ruleset v4 --runs 10000`      | igual (en `balance.json` solo cambia `metadata.timing`) |
| `sim:batch --ruleset v5 --runs 10000`      | igual (solo `metadata.timing`)                          |

## Apéndice A: cada número de las cinco únicas en `unique-report`

Cada fila de las cinco únicas y sus heredadas, en cada tabla del informe de la corrida (`unique-f8b1`, 12,7 min).

```text

Resumen
| Habilidad | Costo | Metros | Punta | Pelotón | Acecho | Remate | Puntos | Dispara | En el aire | A la meta |
| Planeo azul (`azure-glide`) | única | +1,99 ± 0,03 | +2,00 | +1,97 | +1,99 | +2,00 | +0,28 | 49 % | 46 % | 694 m |
| Planeo azul (heredada) (`azure-glide-inherited`) | heredada | +1,20 ± 0,02 | +1,20 | +1,19 | +1,19 | +1,20 | +0,19 | 49 % | 46 % | 694 m |
| Respiro de chimango (`chimango-rest`) | única | +0,56 ± 0,02 | 0,00 | +2,25 | 0,00 | 0,00 | +0,48 | 20 % | 0 % | 1908 m |
| Respiro de chimango (heredada) (`chimango-rest-inherited`) | heredada | +0,45 ± 0,01 | 0,00 | +1,81 | 0,00 | 0,00 | +0,35 | 20 % | 0 % | 1908 m |
| Salida de primilla (`kestrel-break`) | única | +1,22 ± 0,03 | +1,26 | +1,27 | +1,24 | +1,13 | +0,52 | 39 % | 34 % | 590 m |
| Salida de primilla (heredada) (`kestrel-break-inherited`) | heredada | +0,75 ± 0,02 | +0,77 | +0,78 | +0,76 | +0,70 | +0,31 | 39 % | 34 % | 590 m |
| Tirón de lanario (`lanner-snap`) | única | +1,86 ± 0,03 | +1,83 | +1,94 | +1,81 | +1,88 | +0,26 | 49 % | 46 % | 694 m |
| Tirón de lanario (heredada) (`lanner-snap-inherited`) | heredada | +1,13 ± 0,02 | +1,11 | +1,17 | +1,09 | +1,17 | +0,16 | 49 % | 46 % | 694 m |
| Curva mixta (`mixed-arc`) | única | +0,96 ± 0,02 | +0,88 | +1,07 | +0,84 | +1,06 | +0,84 | 62 % | 32 % | 1587 m |
| Curva mixta (heredada) (`mixed-arc-inherited`) | heredada | +0,58 ± 0,02 | +0,54 | +0,65 | +0,50 | +0,63 | +0,51 | 62 % | 32 % | 1587 m |

Por posición: dispara y metros cuando dispara
| Habilidad | Punta | Pelotón | Acecho | Remate |
| Planeo azul | 48 % · +4,14 | 49 % · +4,02 | 49 % · +4,04 | 51 % · +3,88 |
| Planeo azul (heredada) | 48 % · +2,49 | 49 % · +2,42 | 49 % · +2,43 | 51 % · +2,33 |
| Respiro de chimango | 0 % · — | 80 % · +2,80 | 0 % · — | 0 % · — |
| Respiro de chimango (heredada) | 0 % · — | 80 % · +2,25 | 0 % · — | 0 % · — |
| Salida de primilla | 40 % · +3,19 | 39 % · +3,25 | 41 % · +3,03 | 37 % · +3,05 |
| Salida de primilla (heredada) | 40 % · +1,96 | 39 % · +1,99 | 41 % · +1,85 | 37 % · +1,88 |
| Tirón de lanario | 48 % · +3,80 | 49 % · +3,95 | 49 % · +3,67 | 51 % · +3,65 |
| Tirón de lanario (heredada) | 48 % · +2,29 | 49 % · +2,39 | 49 % · +2,22 | 51 % · +2,27 |
| Curva mixta | 62 % · +1,43 | 63 % · +1,71 | 63 % · +1,34 | 62 % · +1,72 |
| Curva mixta (heredada) | 62 % · +0,88 | 63 % · +1,03 | 63 % · +0,80 | 62 % · +1,02 |

Únicas contra heredadas
| Única | Dueña (posición A) | Original | Heredada | Razón | En su casa: original | Heredada | Razón | Puntos orig. / hered. |
| Planeo azul | azora (Remate) | +1,99 ± 0,03 | +1,20 ± 0,02 | 60 % | +2,00 ± 0,07 | +1,20 ± 0,04 | 60 % | +0,28 / +0,19 |
| Respiro de chimango | chimanga (Pelotón) | +0,56 ± 0,02 | +0,45 ± 0,01 | 80 % | +2,25 ± 0,04 | +1,81 ± 0,03 | 80 % | +0,48 / +0,35 |
| Salida de primilla | primilla (Acecho) | +1,22 ± 0,03 | +0,75 ± 0,02 | 61 % | +1,24 ± 0,05 | +0,76 ± 0,03 | 61 % | +0,52 / +0,31 |
| Tirón de lanario | lanaria (Remate) | +1,86 ± 0,03 | +1,13 ± 0,02 | 61 % | +1,88 ± 0,07 | +1,17 ± 0,05 | 62 % | +0,26 / +0,16 |
| Curva mixta | mixta (Pelotón) | +0,96 ± 0,02 | +0,58 ± 0,02 | 60 % | +1,07 ± 0,04 | +0,65 ± 0,03 | 60 % | +0,84 / +0,51 |

Por pista: metros (todas las posiciones)
| Habilidad | sprint | steps | overlook | ridge | circuit | open-sky | canyon | crossing | breakaway |
| Planeo azul | +1,45 | +1,20 | +1,79 | +1,45 | +2,28 | +2,50 | +2,77 | +2,82 | +1,63 |
| Planeo azul (heredada) | +0,87 | +0,72 | +1,07 | +0,87 | +1,37 | +1,51 | +1,66 | +1,70 | +0,98 |
| Respiro de chimango | +0,64 | +0,80 | +0,61 | +0,44 | +0,58 | +0,55 | +0,48 | +0,53 | +0,43 |
| Respiro de chimango (heredada) | +0,46 | +0,53 | +0,46 | +0,42 | +0,57 | +0,44 | +0,40 | +0,36 | +0,43 |
| Salida de primilla | +1,00 | +1,10 | +0,87 | +0,99 | +1,44 | +1,30 | +1,62 | +1,66 | +1,04 |
| Salida de primilla (heredada) | +0,61 | +0,68 | +0,53 | +0,61 | +0,90 | +0,79 | +0,99 | +1,02 | +0,64 |
| Tirón de lanario | +1,32 | +1,40 | +1,60 | +1,58 | +2,00 | +2,17 | +2,35 | +2,63 | +1,72 |
| Tirón de lanario (heredada) | +0,79 | +0,85 | +0,96 | +0,95 | +1,21 | +1,31 | +1,42 | +1,65 | +1,05 |
| Curva mixta | +0,82 | +0,67 | +0,63 | 0,00 | +2,25 | +1,69 | 0,00 | +1,79 | +0,83 |
| Curva mixta (heredada) | +0,48 | +0,40 | +0,39 | 0,00 | +1,34 | +1,03 | 0,00 | +1,07 | +0,51 |

Por pista: dispara
| Habilidad | sprint | steps | overlook | ridge | circuit | open-sky | canyon | crossing | breakaway |
| Planeo azul | 51 % | 48 % | 50 % | 49 % | 50 % | 48 % | 50 % | 52 % | 47 % |
| Planeo azul (heredada) | 51 % | 48 % | 50 % | 49 % | 50 % | 48 % | 50 % | 52 % | 47 % |
| Respiro de chimango | 20 % | 21 % | 20 % | 20 % | 19 % | 20 % | 20 % | 21 % | 20 % |
| Respiro de chimango (heredada) | 20 % | 21 % | 20 % | 20 % | 19 % | 20 % | 20 % | 21 % | 20 % |
| Salida de primilla | 45 % | 37 % | 38 % | 39 % | 38 % | 38 % | 40 % | 40 % | 36 % |
| Salida de primilla (heredada) | 45 % | 37 % | 38 % | 39 % | 38 % | 38 % | 40 % | 40 % | 36 % |
| Tirón de lanario | 51 % | 48 % | 50 % | 49 % | 50 % | 48 % | 50 % | 52 % | 47 % |
| Tirón de lanario (heredada) | 51 % | 48 % | 50 % | 49 % | 50 % | 48 % | 50 % | 52 % | 47 % |
| Curva mixta | 79 % | 80 % | 80 % | 0 % | 80 % | 79 % | 0 % | 81 % | 79 % |
| Curva mixta (heredada) | 79 % | 80 % | 80 % | 0 % | 80 % | 79 % | 0 % | 81 % | 79 % |

Por nivel de stats: metros (dispara)
| Habilidad | 300 | 450 | 750 |
| Planeo azul | +1,64 (44 %) | +1,97 (50 %) | +2,36 (54 %) |
| Planeo azul (heredada) | +0,98 (44 %) | +1,18 (50 %) | +1,42 (54 %) |
| Respiro de chimango | +0,47 (18 %) | +0,57 (20 %) | +0,65 (22 %) |
| Respiro de chimango (heredada) | +0,37 (18 %) | +0,45 (20 %) | +0,53 (22 %) |
| Salida de primilla | +1,19 (36 %) | +1,20 (39 %) | +1,28 (42 %) |
| Salida de primilla (heredada) | +0,74 (36 %) | +0,74 (39 %) | +0,78 (42 %) |
| Tirón de lanario | +1,49 (44 %) | +1,84 (50 %) | +2,25 (54 %) |
| Tirón de lanario (heredada) | +0,91 (44 %) | +1,13 (50 %) | +1,36 (54 %) |
| Curva mixta | +0,82 (56 %) | +0,98 (62 %) | +1,10 (69 %) |
| Curva mixta (heredada) | +0,49 (56 %) | +0,58 (62 %) | +0,67 (69 %) |

Las dos bases de semillas: metros
| Habilidad | v3a | v3b |
| Planeo azul | +1,94 ± 0,05 | +2,03 ± 0,05 |
| Planeo azul (heredada) | +1,17 ± 0,03 | +1,22 ± 0,03 |
| Respiro de chimango | +0,56 ± 0,02 | +0,57 ± 0,02 |
| Respiro de chimango (heredada) | +0,45 ± 0,02 | +0,46 ± 0,02 |
| Salida de primilla | +1,21 ± 0,04 | +1,23 ± 0,04 |
| Salida de primilla (heredada) | +0,74 ± 0,02 | +0,76 ± 0,02 |
| Tirón de lanario | +1,83 ± 0,04 | +1,89 ± 0,04 |
| Tirón de lanario (heredada) | +1,12 ± 0,03 | +1,15 ± 0,03 |
| Curva mixta | +0,96 ± 0,03 | +0,97 ± 0,03 |
| Curva mixta (heredada) | +0,57 ± 0,02 | +0,59 ± 0,02 |
```

## Apéndice B: el diff completo de `sim:season-batch --ruleset v5 --runs 500`

```text
23,34c23,34
< azora  runs 500  completed 77%  avg turns 44.7  win rate 34%
<   grades: SS 0%  S 1%  A 28%  B 49%  C 14%  D 0%  E 1%  F 1%  G 7%  (≥ B 77%; D12 gate 60%)
<   mean seasonScore 2954 = stats 2769 + skills 92 + races 93
<   mean final stats: agility 809  stamina 533  technique 431  courage 305  intelligence 691
<   goal races: 3.8 per season  won 34%  podium 72%  places 1st…8th 34.0 / 20.4 / 17.9 / 11.1 / 8.5 / 5.0 / 2.1 / 0.9 %  seasons that won every goal race 4%
<   goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
<     T12 overlook ≤ 6: passed 93%  reached 100%  passed/reached 93%  won/reached 26%
<     T24 breakaway ≤ 6: passed 92%  reached 93%  passed/reached 98%  won/reached 42%
<     T36 circuit ≤ 6: passed 90%  reached 92%  passed/reached 99%  won/reached 35%
<     T46 ridge ≤ 4: passed 77%  reached 90%  passed/reached 85%  won/reached 34%
<   skills learned 4.62 per season (unique included)  skill points left 110  simulator weeks 11.1
<   specialization (completed seasons, report only): stats ≥ 800 1.17  ≥ 1000 0.00  2nd − 3rd stat 168
---
> azora  runs 500  completed 79%  avg turns 44.9  win rate 34%
>   grades: SS 0%  S 1%  A 29%  B 49%  C 13%  D 0%  E 1%  F 1%  G 6%  (≥ B 79%; D12 gate 60%)
>   mean seasonScore 2983 = stats 2781 + skills 108 + races 94
>   mean final stats: agility 812  stamina 535  technique 433  courage 306  intelligence 695
>   goal races: 3.8 per season  won 34%  podium 74%  places 1st…8th 34.1 / 21.4 / 18.1 / 11.3 / 8.2 / 4.1 / 2.1 / 0.8 %  seasons that won every goal race 4%
>   goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
>     T12 overlook ≤ 6: passed 94%  reached 100%  passed/reached 94%  won/reached 27%
>     T24 breakaway ≤ 6: passed 92%  reached 94%  passed/reached 99%  won/reached 42%
>     T36 circuit ≤ 6: passed 91%  reached 92%  passed/reached 98%  won/reached 35%
>     T46 ridge ≤ 4: passed 79%  reached 91%  passed/reached 87%  won/reached 33%
>   skills learned 5.38 per season (unique included)  skill points left 131  simulator weeks 11.1
>   specialization (completed seasons, report only): stats ≥ 800 1.17  ≥ 1000 0.00  2nd − 3rd stat 169
36,39c36,39
<   stats at T24 (93% reached): agility 478  stamina 293  technique 243  courage 187  intelligence 345
<   stats at T36 (92% reached): agility 674  stamina 421  technique 340  courage 251  intelligence 542
<   stats at T46 (90% reached): agility 829  stamina 534  technique 431  courage 302  intelligence 696
<   goal failures by turn: T12:35  T24:7  T36:6  T46:66
---
>   stats at T24 (94% reached): agility 478  stamina 293  technique 243  courage 187  intelligence 346
>   stats at T36 (92% reached): agility 674  stamina 422  technique 340  courage 251  intelligence 543
>   stats at T46 (91% reached): agility 828  stamina 534  technique 432  courage 302  intelligence 697
>   goal failures by turn: T12:32  T24:7  T36:8  T46:59
77,88c77,88
< chimanga  runs 500  completed 65%  avg turns 42.3  win rate 35%
<   grades: SS 0%  S 1%  A 28%  B 37%  C 19%  D 2%  E 2%  F 1%  G 12%  (≥ B 65%; D12 gate 60%)
<   mean seasonScore 2830 = stats 2653 + skills 88 + races 89
<   mean final stats: agility 746  stamina 568  technique 380  courage 281  intelligence 677
<   goal races: 3.5 per season  won 35%  podium 73%  places 1st…8th 35.0 / 20.3 / 17.7 / 10.9 / 8.9 / 3.7 / 2.4 / 1.1 %  seasons that won every goal race 4%
<   goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
<     T12 breakaway ≤ 5: passed 88%  reached 100%  passed/reached 88%  won/reached 34%
<     T24 open-sky ≤ 6: passed 85%  reached 88%  passed/reached 97%  won/reached 33%
<     T36 canyon ≤ 5: passed 81%  reached 85%  passed/reached 95%  won/reached 33%
<     T46 open-sky ≤ 3: passed 65%  reached 81%  passed/reached 80%  won/reached 40%
<   skills learned 4.42 per season (unique included)  skill points left 109  simulator weeks 10.8
<   specialization (completed seasons, report only): stats ≥ 800 1.13  ≥ 1000 0.00  2nd − 3rd stat 118
---
> chimanga  runs 500  completed 65%  avg turns 42.0  win rate 36%
>   grades: SS 0%  S 1%  A 31%  B 33%  C 18%  D 2%  E 3%  F 1%  G 12%  (≥ B 65%; D12 gate 60%)
>   mean seasonScore 2831 = stats 2639 + skills 102 + races 90
>   mean final stats: agility 742  stamina 566  technique 378  courage 279  intelligence 673
>   goal races: 3.5 per season  won 36%  podium 74%  places 1st…8th 36.0 / 20.4 / 17.3 / 11.7 / 7.4 / 3.6 / 2.5 / 1.2 %  seasons that won every goal race 4%
>   goals (passed and reached: share of all seasons; passed/reached: of the seasons that ran the race, flagged under 80%; won/reached: of the same seasons):
>     T12 breakaway ≤ 5: passed 88%  reached 100%  passed/reached 88%  won/reached 35%
>     T24 open-sky ≤ 6: passed 85%  reached 88%  passed/reached 96%  won/reached 34%
>     T36 canyon ≤ 5: passed 80%  reached 85%  passed/reached 95%  won/reached 35%
>     T46 open-sky ≤ 3: passed 65%  reached 80%  passed/reached 81%  won/reached 41%
>   skills learned 5.10 per season (unique included)  skill points left 130  simulator weeks 10.8
>   specialization (completed seasons, report only): stats ≥ 800 1.13  ≥ 1000 0.00  2nd − 3rd stat 119
91,93c91,93
<   stats at T36 (85% reached): agility 655  stamina 477  technique 320  courage 228  intelligence 563
<   stats at T46 (81% reached): agility 800  stamina 598  technique 400  courage 297  intelligence 724
<   goal failures by turn: T12:59  T24:14  T36:20  T46:81
---
>   stats at T36 (85% reached): agility 655  stamina 478  technique 321  courage 228  intelligence 564
>   stats at T46 (80% reached): agility 801  stamina 599  technique 400  courage 297  intelligence 725
>   goal failures by turn: T12:59  T24:18  T36:23  T46:75
113,115c113,115
< lanaria  runs 500  completed 64%  avg turns 43.9  win rate 91%
<   grades: SS 0%  S 0%  A 49%  B 15%  C 27%  D 5%  E 1%  F 2%  G 1%  (≥ B 64%; D12 gate 60%)
<   mean seasonScore 3035 = stats 2707 + skills 114 + races 213
---
> lanaria  runs 500  completed 64%  avg turns 43.9  win rate 92%
>   grades: SS 0%  S 0%  A 49%  B 16%  C 27%  D 5%  E 1%  F 2%  G 1%  (≥ B 64%; D12 gate 60%)
>   mean seasonScore 3038 = stats 2707 + skills 117 + races 214
117c117
<   goal races: 4.5 per season  won 91%  podium 99%  places 1st…8th 91.4 / 5.3 / 2.0 / 0.8 / 0.2 / 0.1 / 0.1 / 0.2 %  seasons that won every goal race 61%
---
>   goal races: 4.5 per season  won 92%  podium 99%  places 1st…8th 91.7 / 5.2 / 1.9 / 0.7 / 0.2 / 0.1 / 0.0 / 0.1 %  seasons that won every goal race 63%
123,125c123,125
<     T48 sprint ≤ 3: passed 64%  reached 65%  passed/reached 99%  won/reached 95%
<   skills learned 5.72 per season (unique included)  skill points left 165  simulator weeks 10.6
<   specialization (completed seasons, report only): stats ≥ 800 1.22  ≥ 1000 0.00  2nd − 3rd stat 203
---
>     T48 sprint ≤ 3: passed 64%  reached 65%  passed/reached 100%  won/reached 97%
>   skills learned 5.84 per season (unique included)  skill points left 163  simulator weeks 10.6
>   specialization (completed seasons, report only): stats ≥ 800 1.21  ≥ 1000 0.00  2nd − 3rd stat 203
130c130
<   goal failures by turn: T10:3  T20:12  T30:28  T40:134  T48:3
---
>   goal failures by turn: T10:3  T20:12  T30:28  T40:134  T48:1
133,136c133,136
<   grades: SS 0%  S 1%  A 31%  B 52%  C 10%  D 0%  E 1%  F 1%  G 4%  (≥ B 83%; D12 gate 60%)
<   mean seasonScore 3024 = stats 2817 + skills 98 + races 109
<   mean final stats: agility 825  stamina 530  technique 442  courage 314  intelligence 706
<   goal races: 3.8 per season  won 42%  podium 80%  places 1st…8th 41.8 / 21.6 / 16.1 / 8.8 / 6.6 / 2.8 / 1.6 / 0.7 %  seasons that won every goal race 7%
---
>   grades: SS 0%  S 1%  A 32%  B 50%  C 10%  D 0%  E 1%  F 1%  G 4%  (≥ B 83%; D12 gate 60%)
>   mean seasonScore 3037 = stats 2817 + skills 111 + races 110
>   mean final stats: agility 825  stamina 531  technique 442  courage 314  intelligence 706
>   goal races: 3.8 per season  won 42%  podium 80%  places 1st…8th 42.2 / 21.8 / 15.9 / 8.9 / 6.2 / 2.6 / 1.6 / 0.7 %  seasons that won every goal race 7%
138c138
<     T12 overlook ≤ 6: passed 96%  reached 100%  passed/reached 96%  won/reached 37%
---
>     T12 overlook ≤ 6: passed 96%  reached 100%  passed/reached 96%  won/reached 38%
140c140
<     T36 circuit ≤ 6: passed 93%  reached 94%  passed/reached 100%  won/reached 49%
---
>     T36 circuit ≤ 6: passed 93%  reached 94%  passed/reached 100%  won/reached 50%
142c142
<   skills learned 4.91 per season (unique included)  skill points left 114  simulator weeks 11.0
---
>   skills learned 5.53 per season (unique included)  skill points left 142  simulator weeks 11.0
147,148c147,148
<   stats at T46 (93% reached): agility 830  stamina 517  technique 437  courage 304  intelligence 698
<   goal failures by turn: T12:21  T24:11  T36:2  T46:49
---
>   stats at T46 (93% reached): agility 830  stamina 518  technique 437  courage 305  intelligence 698
>   goal failures by turn: T12:21  T24:11  T36:2  T46:50
169,173c169,173
< primilla  runs 500  completed 80%  avg turns 45.0  win rate 38%
<   grades: SS 0%  S 1%  A 30%  B 49%  C 11%  D 0%  E 1%  F 1%  G 6%  (≥ B 80%; D12 gate 60%)
<   mean seasonScore 2987 = stats 2792 + skills 95 + races 100
<   mean final stats: agility 809  stamina 518  technique 418  courage 301  intelligence 746
<   goal races: 3.8 per season  won 38%  podium 76%  places 1st…8th 38.0 / 21.4 / 16.6 / 10.1 / 7.0 / 3.9 / 2.1 / 0.9 %  seasons that won every goal race 4%
---
> primilla  runs 500  completed 80%  avg turns 45.1  win rate 38%
>   grades: SS 0%  S 1%  A 31%  B 49%  C 11%  D 0%  E 1%  F 1%  G 6%  (≥ B 80%; D12 gate 60%)
>   mean seasonScore 3009 = stats 2798 + skills 109 + races 102
>   mean final stats: agility 811  stamina 520  technique 419  courage 301  intelligence 747
>   goal races: 3.8 per season  won 38%  podium 77%  places 1st…8th 38.3 / 21.8 / 17.2 / 9.5 / 6.9 / 3.5 / 2.0 / 0.8 %  seasons that won every goal race 4%
175c175
<     T12 overlook ≤ 6: passed 94%  reached 100%  passed/reached 94%  won/reached 26%
---
>     T12 overlook ≤ 6: passed 94%  reached 100%  passed/reached 94%  won/reached 27%
177,180c177,180
<     T36 circuit ≤ 6: passed 91%  reached 92%  passed/reached 99%  won/reached 47%
<     T46 ridge ≤ 4: passed 80%  reached 91%  passed/reached 88%  won/reached 31%
<   skills learned 4.76 per season (unique included)  skill points left 109  simulator weeks 10.9
<   specialization (completed seasons, report only): stats ≥ 800 1.36  ≥ 1000 0.00  2nd − 3rd stat 224
---
>     T36 circuit ≤ 6: passed 92%  reached 92%  passed/reached 99%  won/reached 48%
>     T46 ridge ≤ 4: passed 80%  reached 92%  passed/reached 88%  won/reached 31%
>   skills learned 5.44 per season (unique included)  skill points left 134  simulator weeks 10.9
>   specialization (completed seasons, report only): stats ≥ 800 1.36  ≥ 1000 0.00  2nd − 3rd stat 223
183,185c183,185
<   stats at T36 (92% reached): agility 681  stamina 406  technique 330  courage 241  intelligence 595
<   stats at T46 (91% reached): agility 825  stamina 516  technique 416  courage 298  intelligence 754
<   goal failures by turn: T12:32  T24:9  T36:3  T46:57
---
>   stats at T36 (92% reached): agility 681  stamina 405  technique 331  courage 241  intelligence 594
>   stats at T46 (92% reached): agility 826  stamina 516  technique 416  courage 298  intelligence 754
>   goal failures by turn: T12:31  T24:8  T36:3  T46:56
```
