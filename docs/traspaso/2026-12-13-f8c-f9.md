# Traspaso: F-8c, F-9a, F-9b y el e2e del sello (2026-12-13)

Sigue a `docs/traspaso/2026-12-12-f8-kits.md`. Cubre F-8c (los kits), la economía de la v5 hasta
F-9b.2, el arreglo del e2e frágil de `mobile-motion.spec.ts` y el plan de F-9c. Se escribió sobre
`playtest-ui` en `b47696d`, en la tanda de MODO DORMIR 3 del 2026-12-13.

## Objetivo

Que la economía de habilidades de la v5 tenga sus números: precios, rareza de las doradas, pistas
de cuadrilla, vínculo y peso de la dorada en la nota. La v4 queda intacta byte a byte. La v5 sigue
sin activarse: eso es F-10.

## Estado

**Hecho y mergeado:**

| PR                    | Qué                                                                  | Merge     |
| --------------------- | -------------------------------------------------------------------- | --------- |
| falconess-project#144 | F-8c: los diez kits y las pistas de cuadrilla en la v5               | `9ef67d5` |
| roadmap-2026#55       | Mapa: F-8c en violeta y F-9 (`reest-16`) agregado                    | —         |
| falconess-project#145 | F-9a: la economía de habilidades en el informe de temporada (medida) | `de77dbf` |
| roadmap-2026#56       | Mapa: F-8c (`reest-15`) en verde, F-9 en violeta                     | —         |
| falconess-project#146 | F-9b: precios de la v5 por escalones (80 / 100 / 160)                | `b47696d` |

La CI de `playtest-ui` en `b47696d` está en verde: `demo`, `ci` y `balance` (barandas B1-B8 y E1
PASA, B8 0 bytes en 19 chequeos). Lo verifiqué en las corridas 49043114429, 49043114463 y
49043114437.

**Abierto, esperando merge** (cada uno sale de `b47696d` y no depende de los otros):

- falconess-project#147, F-9b.2: las ocho doradas de la v5 pasan a SR.
- falconess-project#148: el e2e del sello mide con el marco de la tablet quieto.
- Este traspaso, con `docs/design/informe-v5-kits.md`.

**No empezado:**

- F-9c, las pistas de cuadrilla, el vínculo y la nota. El plan está en el doc
  https://claude.ai/artifact/F9eE9oeB9beXgzhorAK5jP, esperando el OK del dueño.
- F-10, calibrar y activar la v5.

## Decisiones

1. **El plan de F-9** (dueño, 2026-12-12; doc https://claude.ai/artifact/8FBDtNfa6VLo4bS31osh9y)
   salió con las seis opciones recomendadas:
   - precios por escalones;
   - medir los puntos antes de tocarlos;
   - la pista de cuadrilla más rara y el vínculo más caro;
   - las doradas en SR;
   - en la nota, 20 la blanca y 40 la dorada;
   - el corte F-9a → F-9b → F-9b.2 → F-9c, con F-9c llevando su propio plan antes del código.
2. **Los precios de la v5 viven en su propia tabla** (card del dueño, 2026-12-12):
   `WORKSHOP.skillPrices` en `rulesets/v5/constants.ts`, que `skillCost` lee antes que el `cost`.
   La razón es que siete blancas genéricas también se venden en la v4: canyon-sense, clean-start,
   corner-carver, gravity-friend, hill-lungs, second-wind y water-skimmer. ADR-0028 §9.
3. **El informe de F-8c va en el cuerpo del PR** (card del dueño, 2026-12-12) y entra a
   `docs/design/informe-v5-kits.md` con este traspaso.
4. **El e2e frágil no se saltea ni se desactiva** (dueño, 2026-12-12). Primero se mide la causa y
   después se arregla el test (#148).
5. Siguen valiendo las reglas del traspaso anterior: la etiqueta `balance` en todo PR que toque
   sim, schema o rulesets, un máximo de 20 archivos por PR y un parte por PR.

## Archivos tocados

- **F-8c (#144):**
  - 10 Falconess (`skillKit`) y 5 escuderías (`crew.hints`, `crew.bondGold`);
  - `rulesets/v5/constants.ts` (`WORKSHOP.kit` prendido);
  - `apps/cli/src/policy.ts`;
  - `kit.test.ts`, `policy.test.ts` y `v5-skills.test.ts`.
- **F-9a (#145):** `apps/cli/src/season-batch.ts` y su test.
- **F-9b (#146):**
  - `rulesets/v5/constants.ts` (`skillPrices`) y `season/workshop.ts` (`skillCost`);
  - `prices.test.ts` y `kit.test.ts`;
  - ADR-0028 §9 y `docs/formulas.md`.
- **F-9b.2 (#147):** 8 JSON de doradas, `prices.test.ts` y ADR-0028 §9.
- **e2e (#148):** `apps/web/e2e/mobile-motion.spec.ts`.

## Verificación

Cada antes se corrió en la misma máquina que el después. Los crudos están en project-files:
`f8c-kits/`, `f9a-economia/`, `f9b-precios/` y `f9b2-doradas/`.

| PR   | Comando                                   | Resultado                                                   |
| ---- | ----------------------------------------- | ----------------------------------------------------------- |
| #144 | `season-batch` v4, `sim:batch` v4         | iguales; en la v5 solo se mueve S7                          |
| #145 | `season-batch` v1-v5                      | v1-v4 iguales byte a byte; la v5 suma una línea             |
| #146 | `pnpm test`                               | 2210 pasan; `prices.test.ts` falló primero (3 de 5)         |
| #146 | `season-batch` v1-v4, `sim:batch` v4      | iguales; en la v5 sobran 3-8 puntos menos, ≥ B entre 0 y −2 |
| #147 | `season-batch` v1-v5, `sim:batch` v4 y v5 | iguales byte a byte (la rareza solo pesa en la caja)        |
| #148 | `playwright … :1920 --repeat-each 30`     | 30 pasan; el chequeo nuevo falló primero 5 de 5             |

En todos, `pnpm typecheck` y `pnpm lint` dan exit 0, con los mismos 17 avisos y 4 infos.

## Mapa del roadmap

[Mapa de falconess-project](https://claude.ai/artifact/MNJKDabwvNj1RKqW2jGMWN).

- `reest-15` (F-8c) está en verde desde roadmap-2026#56.
- `reest-16` (F-9) queda en violeta hasta que se mergee F-9c. Esta tanda no pasa nada a verde.

## Próximos pasos

1. **Mergear #147, #148 y este traspaso.** No dependen entre sí. Listo cuando los tres están
   mergeados y la CI de `playtest-ui` está en verde.
2. **F-9c, con el OK del plan.** Va en dos PR, los dos con la etiqueta `balance`: pistas y vínculo
   primero, y la nota después. El detalle está en el doc del plan. Listo cuando los dos están
   mergeados y `reest-16` pasa a verde.
3. **F-10, calibrar y activar la v5.** Lleva los desvíos de los informes de la v5, con «Largada de
   rayo» y «Salida limpia» primero. También el kit de las rivales, las pantallas del kit y los
   puntos que sobran. Además, los dos nits del sim-reviewer en #146: `bots.ts:82` y `play.ts:74`
   leen el `cost` crudo.

## Riesgos y dudas

- Después de los precios, siguen sobrando entre 111 y 146 puntos por temporada en la v5. De esos,
  entre 61 y 87 llegan en la última semana de meta o después. F-9 no los ataca: van a F-10.
- La rareza SR de las doradas (#147) no se midió en las cajas: el informe de temporada no las mira.
- El e2e del sello (#148) falló en la CI una sola vez. El arreglo se probó en local (30 de 30) y
  con un chequeo que fallaba siempre sin él (5 de 5), pero todavía no corrió muchas veces en la CI.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que el e2e del sello no vuelva a fallar en la CI con el arreglo de #148. En
  local, ni la versión vieja falló en 36 corridas, así que la prueba fuerte es el chequeo nuevo.
