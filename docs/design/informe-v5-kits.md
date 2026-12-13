# Informe de balance de la v5: los diez kits y las pistas de cuadrilla (F-8c)

El antes y el después de prender las reglas del kit en la v5, completo. La v4 da igual byte a byte.

## Resumen

- Las diez Falconess tienen su kit (`skillKit`), con las dos familias de la tabla del plan de F-8. Las diez combinaciones son distintas y ninguna familia está en más de cuatro kits (Curva respirada está en cuatro).
- Las cinco cuadrillas tienen sus familias (`crew.hints`) y su dorada de vínculo (`crew.bondGold`), también de la tabla.
- `WORKSHOP.kit` de la v5 queda prendido con los números provisorios del plan: `kitHintPm` 200, `goldNeedsHint` true, `crewHint` 150 ‰ con paso 100 ‰ y `bondGoldPm` 500. F-9 fija los de verdad.
- La política de referencia de la v5 compra primero lo que trae pista (su kit, una cuadrilla, una caja) y nunca intenta una dorada bloqueada. En la v1 a la v4 sigue comprando la más barata primero.
- **Lo que cambia para la jugadora de referencia:** antes, las diez compraban lo mismo (Ahorro de cola, Aire limpio y Salida limpia, en el 85-100 % de las temporadas). Ahora cada una compra su kit: de 0 a 1 habilidad del kit por temporada pasa a 1,7-2,0, y las doradas suben de 0-0,8 a 0,7-2,1 por temporada.
- **El costo:** aprende entre 0,3 y 1,0 habilidades menos por temporada, porque ahorra para las doradas, que cuestan 160-200. La nota cambia entre −48 y +18 puntos y el ≥ B entre −3 y +4 puntos. Son cambios chicos y van a F-9 y F-10.

## Cómo se midió

- Antes: `playtest-ui` en `98d479b`, en un worktree aparte. Después: la rama, en `9a8222e` y `c258d1d`, con el mismo contenido y la misma política (el último commit solo cambia la condición del orden, que da lo mismo con estos números).
- Los dos en la misma máquina (4 vCPU), con Node 22 (el `.nvmrc` del repo):
  - `pnpm sim:season-batch -- --ruleset v4|v5 --runs 500`;
  - `pnpm sim:batch -- --ruleset v4|v5 --runs 10000 --report … --markdown …`;
  - un script de medición fuera del repo (`kitstats.mts`, en la carpeta del proyecto) que juega las mismas 500 temporadas por Falconess (`batch-<i>`, la política de referencia, sin padres) y cuenta qué compra.
- Las barandas (B1-B8, E1) las corre la CI de la rama con la etiqueta `balance`. Miden la v4, así que tienen que dar lo mismo que en `playtest-ui`.

| Comando                                    | Antes contra después                                       |
| ------------------------------------------ | ---------------------------------------------------------- |
| `sim:season-batch --ruleset v4 --runs 500` | igual byte a byte                                          |
| `sim:batch --ruleset v4 --runs 10000`      | igual: en `balance.json` solo cambia `metadata.timing`     |
| `sim:batch --ruleset v5 --runs 10000`      | S1-S6 y S8 iguales; solo se mueve S7 (la temporada), abajo |
| `sim:season-batch --ruleset v5 --runs 500` | cambia en las diez, abajo                                  |

## La temporada v5 por Falconess (`sim:season-batch`, 500 temporadas)

| Falconess |       ≥ B | completó metas | victorias en metas | habilidades aprendidas | puntos sin gastar |        nota (stats + habilidades) |
| --------- | --------: | -------------: | -----------------: | ---------------------: | ----------------: | --------------------------------: |
| alcotana  | 79 → 82 % |      79 → 82 % |          93 → 94 % |            5,82 → 5,32 |         161 → 151 | 3149 → 3167 (2809+116 → 2834+106) |
| azora     | 79 → 77 % |      79 → 77 % |          34 → 33 % |            5,38 → 4,90 |         131 → 121 |  2983 → 2968 (2781+108 → 2778+98) |
| caracara  | 79 → 78 % |      79 → 78 % |          50 → 46 % |            5,39 → 4,97 |         157 → 130 |  3055 → 3031 (2830+108 → 2820+99) |
| cernicala | 80 → 79 % |      80 → 79 % |          37 → 36 % |            5,56 → 4,97 |         136 → 120 |  3162 → 3142 (2949+111 → 2944+99) |
| chimanga  | 65 → 66 % |      65 → 66 % |          36 → 38 % |            5,10 → 4,80 |         130 → 118 |  2831 → 2828 (2639+102 → 2639+96) |
| eleonora  | 86 → 84 % |      86 → 84 % |          57 → 53 % |            5,53 → 5,04 |         165 → 138 | 3034 → 3005 (2794+111 → 2781+101) |
| lanaria   | 64 → 61 % |      64 → 61 % |          92 → 91 % |            5,84 → 4,84 |         163 → 143 |  3038 → 2990 (2707+117 → 2683+97) |
| mixta     | 83 → 82 % |      83 → 82 % |          42 → 41 % |            5,53 → 5,09 |         142 → 124 | 3037 → 3023 (2817+111 → 2814+102) |
| peregrina | 79 → 83 % |      79 → 83 % |          95 → 96 % |            5,91 → 5,05 |         164 → 149 | 3224 → 3235 (2878+118 → 2902+101) |
| primilla  | 80 → 80 % |      80 → 80 % |          38 → 38 % |            5,44 → 4,95 |         134 → 120 |  3009 → 2996 (2798+109 → 2797+99) |

Las stats también se mueven (−24 a +25 de total). No es el kit: cada visita al taller es una entrada, y el sorteo de cada semana sale de `seed/inputsApplied`, así que una visita de más o de menos vuelve a sortear el resto de la temporada.

## Qué compra (500 temporadas por Falconess)

«Del kit» cuenta las blancas y doradas de sus dos familias; en el antes se cuenta con el mismo kit, aunque todavía no existía. «Pistas nuevas» son las habilidades que ganaron una pista durante la temporada (cuadrilla o vínculo; la blanca y la dorada cuentan por separado). «Doradas al descuento máximo» son las doradas que terminan la temporada en 500 ‰, casi siempre por el vínculo.

| Falconess | Aprendidas (sin la única) |     Del kit |     Doradas | Doradas del kit | Doradas fuera del kit | Pistas nuevas en la temporada | Doradas al descuento máximo | Lo que más compra (después)                                   |
| --------- | ------------------------: | ----------: | ----------: | --------------: | --------------------: | ----------------------------: | --------------------------: | ------------------------------------------------------------- |
| alcotana  |               4,82 → 4,32 | 0,99 → 1,97 | 0,80 → 1,95 |     0,80 → 1,08 |           0,00 → 0,87 |                          5,47 |                        1,37 | clean-start-gold 87%, lead-kick 77%, closer-kick-gold 65%     |
| azora     |               4,38 → 3,90 | 0,93 → 1,86 | 0,00 → 0,85 |     0,00 → 0,27 |           0,00 → 0,58 |                          5,48 |                        1,45 | medium-kick 88%, closer-breath 71%, clean-start 48%           |
| caracara  |               4,39 → 3,97 | 0,00 → 1,74 | 0,01 → 0,70 |     0,00 → 0,20 |           0,01 → 0,50 |                          5,79 |                        1,31 | pack-breath 77%, curve-breath 76%, closer-breath 41%          |
| cernicala |               4,56 → 3,97 | 0,00 → 1,68 | 0,00 → 0,75 |     0,00 → 0,30 |           0,00 → 0,44 |                          5,24 |                        1,37 | curve-breath 71%, stalk-break 67%, clean-start 51%            |
| chimanga  |               4,10 → 3,80 | 0,88 → 1,77 | 0,00 → 0,81 |     0,00 → 0,40 |           0,00 → 0,41 |                          5,55 |                        1,43 | pack-breath 82%, clean-start 54%, closer-breath 42%           |
| eleonora  |               4,53 → 4,04 | 0,00 → 1,76 | 0,00 → 0,70 |     0,00 → 0,16 |           0,00 → 0,55 |                          5,61 |                        1,36 | lead-kick 91%, curve-breath 70%, clean-start 43%              |
| lanaria   |               4,84 → 3,84 | 0,99 → 1,98 | 0,65 → 1,77 |     0,00 → 1,37 |           0,65 → 0,40 |                          3,90 |                        1,14 | closer-kick-gold 74%, closer-breath-gold 63%, clean-start 41% |
| mixta     |               4,53 → 4,09 | 0,00 → 1,68 | 0,00 → 0,76 |     0,00 → 0,16 |           0,00 → 0,60 |                          5,94 |                        1,41 | medium-kick 81%, curve-breath 71%, clean-start 51%            |
| peregrina |               4,91 → 4,05 | 1,00 → 1,99 | 0,80 → 2,09 |     0,80 → 1,74 |           0,00 → 0,35 |                          4,06 |                        1,29 | clean-start-gold 90%, closer-kick-gold 85%, closer-breath 57% |
| primilla  |               4,44 → 3,95 | 0,00 → 1,86 | 0,00 → 0,82 |     0,00 → 0,36 |           0,00 → 0,45 |                          5,46 |                        1,36 | medium-kick 81%, stalk-break 69%, clean-start 46%             |

## `sim:batch` v5: lo que se mueve en S7

Las carreras sueltas (S1-S6, S8) no cambian: el kit solo actúa en la temporada. En S7 (60 temporadas por Falconess, tres Falconess) el lote corre 9 928 carreras en vez de 9 931 (la temporada decide cuántas) y cambian estas filas:

| Falconess | Métrica 7 (pasa todas las metas) | Nota media (stats + habilidades + carreras) |
| --------- | -------------------------------: | ------------------------------------------: |
| caracara  |                    55,0 → 50,0 % |                                 2863 → 2824 |
| cernicala |                    71,7 → 70,0 % |                                 2991 → 2952 |
| peregrina |                    53,3 → 58,3 % |                                 3052 → 3053 |

Las tres son «inconclusive» antes y después (intervalos de 25 puntos con 60 temporadas). El detalle está en `after/balance-v5.md`.

## Para F-9 y F-10

- **Puntos sin gastar: 118-151 por temporada.** La política ahorra para una dorada del kit y termina sin gastarlos. Es el primer número de F-9: precio de las doradas, puntos por semana o una regla de «gastá lo que queda al final».
- **Menos habilidades aprendidas** (−0,3 a −1,0). Con 20 puntos de nota por habilidad, eso baja la nota aunque las doradas valgan más en carrera. F-9 decide cuánto pesa una habilidad en la nota (¿una dorada vale más que una blanca?).
- **Las doradas de vínculo llegan a casi todas** (1,1-1,5 doradas al descuento máximo por temporada). El vínculo 100 con una cuadrilla se alcanza casi siempre, así que la dorada de cuadrilla es casi segura. F-9 decide si es lo buscado o si el vínculo tiene que costar más.
- **Pistas de cuadrilla: 3,9-5,9 por temporada** con 150 ‰ por entrenamiento. Lanaria y Peregrina tienen menos porque Koryu repite su kit.
- **Lanaria baja más** (≥ B 64 → 61 %, nota −48): compra las dos doradas de Remate (Remate largo y Ahorro de cola) y aprende una habilidad menos que las otras. Se mira en F-10, con el valor en metros de esas doradas.
- Siguen abiertos los desvíos de los informes de F-7 y F-8b (Largada de rayo, Salida limpia primero).

## Archivos de la medición

En la carpeta del proyecto, `f8c-kits/`: `before/` y `after/` con `season-v4.txt`, `season-v5.txt`, `batch-v4.txt`, `batch-v5.txt`, `balance-v4|v5.json|md` y `kitstats.txt`, más el script `kitstats.mts`.
