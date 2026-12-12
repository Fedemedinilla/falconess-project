# Traspaso: F-8 hasta F-8b.2, los kits de la v5 (2026-12-12)

Sigue a `docs/traspaso/2026-12-11-f7-habilidades.md`. Cubre lo que va de F-8 (tablero F-n): el bug
del menú, F-8a, F-8b.1 y F-8b.2. F-8c y el plan de F-9 quedan para la sesión siguiente.

## Objetivo

Que cada Falconess de la v5 tenga su kit: su única más dos familias, cada una con su blanca y su
dorada. Las cuadrillas dan pistas y, con el vínculo al máximo, su dorada. La v4 queda intacta.

## Estado

**Hecho y mergeado:**

| PR                    | Qué                                                                     | Merge     |
| --------------------- | ----------------------------------------------------------------------- | --------- |
| falconess-project#139 | Los menús no dejan seleccionar su texto (bug del título seleccionado)   | `e9bf1d7` |
| roadmap-2026#51       | Mapa: F-10 suma «las rivales con kit» (`reest-11`)                      | —         |
| falconess-project#140 | F-8a: las reglas del kit en la v5, apagadas, y las únicas por ruleset   | `a819f51` |
| falconess-project#141 | F-8b.1: las cinco únicas nuevas, con `docs/design/informe-v5-unicas.md` | `b61a20e` |
| falconess-project#142 | F-8b.2: Suspensión y Zancada en la v5, con su informe                   | `18e6375` |
| roadmap-2026#53       | Mapa: F-8a y F-8b.1 en verde, F-8b.2 en PR, F-8c pendiente              | —         |

La CI de `playtest-ui` en `18e6375` está en verde: barandas, barandas-quick, verify, e2e 1/2 y 2/2,
bench, batch-smoke, build y deploy. Lo verifiqué en sus check-runs.

**En curso:** este traspaso y el mapa con F-8b.2 en verde, cada uno en su PR.

**No empezado:**

- F-8c, los kits.
- El plan de F-9, la economía.
- F-10, calibrar y activar la v5.

## Decisiones

1. **El plan de F-8** (dueño, 2026-12-11; doc https://claude.ai/artifact/QGFNcPU9oHQwYkEdQi6qZY):
   - Las pistas del kit están desde la semana 1, y la dorada pide pista.
   - Los diez kits y las cinco únicas son los de la tabla del plan. Cada kit tiene su rol y su
     motivo.
   - Va en cuatro PR: F-8a, F-8b.1, F-8b.2 y F-8c.
2. **La regla de la amistad** (dueño, 2026-12-11). La primera vez en la temporada que el vínculo con
   una escudería llega a 100, su cuadrilla enseña su dorada (`crew.bondGold`) y la blanca de esa
   dorada. Las dos quedan con el descuento máximo y la dorada se desbloquea. No se aprenden gratis.
   Sale de las Support Cards de Pal de Umamusume.
3. **Las rivales siguen sin kit en F-8, y no hay pantallas nuevas** (dueño). Las dos cosas son de
   F-10: el kit marcado en el taller, la dorada bloqueada, el aviso de pista y la dorada de
   cuadrilla. Quedan anotadas en `docs/ROADMAP.md` §11 y en el mapa (`reest-11`).
4. **Las perillas del kit viven en `WORKSHOP.kit` de `rulesets/v5/constants.ts`** (F-8a), y su tipo
   `KitKnobs` está ahí, no en v1. Todas quedan apagadas (`KIT_OFF`) hasta F-8c. Así la v1 a la v4
   no tienen nada que leer.
5. **Una única es de su ruleset** (F-8a). `uniqueSkillsOf` filtra `uniqueSkills` con
   `skillAvailable` en `start.ts`, `grade.ts`, el S3 del lote, la GM, Pick y Nueva temporada.
6. **Suspensión y Zancada viejas se retiran en la v5 con `retiredSkills`, no con `rulesets`** (OK
   del dueño, 2026-12-12). El lote de carrera no mide las habilidades con `rulesets`
   (`apps/cli/src/batch/catalog.ts:161`), así que la otra forma movía el S4 de la v4.
7. **Todo PR que toque `packages/sim`, `packages/schema` o los rulesets lleva la etiqueta `balance`
   desde que se abre** (dueño, 2026-12-11). Sin la etiqueta, la barandas completa sale «skipped».
   Un PR de solo contenido que cambia números de la v5 también la lleva.
8. **Un PR por vez** (dueño, 2026-12-11). El siguiente arranca recién cuando el anterior está
   mergeado y la CI de `playtest-ui` en verde, barandas incluidas. Son 20 archivos como máximo y va
   un parte por PR abierto, con el link.

## Archivos tocados

- **F-8a:**
  - esquema: `packages/schema/src/{falconess,manufacturer,content-index}.ts`;
  - motor: `packages/sim/src/season/{start,training,hangar,workshop,grade}.ts`,
    `packages/sim/src/index.ts`;
  - ruleset: `packages/sim/src/rulesets/v5/constants.ts`;
  - apps: `apps/cli/src/batch/scenarios.ts`, `apps/web/src/{gm/boxes.ts,mobile/home/Pick.tsx,screens/NewSeason.tsx}`;
  - test: `packages/sim/src/season/kit.test.ts`;
  - docs: ADR-0028 §8, `docs/formulas.md`, `docs/ROADMAP.md`.
- **F-8b.1:** 10 JSON en `packages/content/skills/`, 5 Falconess, `es.json` y `en.json`, `kit.test.ts`,
  `inherited-unique.test.ts` y `docs/design/informe-v5-unicas.md`.
- **F-8b.2:**
  - 4 JSON (`wind-hover-v5`, `scavenger-stride-v5` y sus heredadas);
  - `cernicala.json` y `caracara.json`, `es.json` y `en.json`;
  - `rulesets/v5/constants.ts` (`retiredSkills`);
  - 5 tests;
  - `docs/design/informe-v5-suspension-zancada.md` y ADR-0028 §8.

## Verificación

Cada antes se corrió sobre `playtest-ui`, en la misma máquina que el después.

| PR   | Comando                                  | Resultado                                                                    |
| ---- | ---------------------------------------- | ---------------------------------------------------------------------------- |
| #140 | `pnpm test`                              | 2188 tests pasan; `kit.test.ts` falló primero (falta `KIT_OFF`)              |
| #140 | `sim:batch` y `season-batch`, v4 y v5    | iguales; en `balance.json` solo cambia `metadata.timing`                     |
| #140 | `balance:barandas` (CI, run 48857257710) | PASA, frágiles B1-B3, igual a `playtest-ui`; B7 4,49 contra 4,51 ms (runner) |
| #141 | `pnpm test`                              | 2192 pasan; el test falló primero (`unknown skill "lanner-snap"`)            |
| #141 | `season-batch` v5                        | solo cambian las 5 dueñas: ≥ B de 0 a +2 puntos                              |
| #141 | `unique-report --ruleset v5`             | nuevas en su casa +1,05 a +2,03 m; las de antes +0,48 a +2,47; `stray 0`     |
| #142 | `pnpm test`                              | 2194 pasan; 3 tests fallaron primero                                         |
| #142 | `season-batch` v4 y v5, `unique-report`  | iguales byte a byte; los efectos que salen no hacían nada en la v5           |

En los tres, `pnpm typecheck` da exit 0 y `pnpm lint` exit 0, con los mismos 17 avisos y 4 infos.

## Mapa del roadmap

[Mapa de falconess-project](https://claude.ai/artifact/MNJKDabwvNj1RKqW2jGMWN).

- Con roadmap-2026#53, `reest-12` (F-8a) y `reest-13` (F-8b.1) quedan en verde. También se agregó
  `reest-15` (F-8c) como pendiente.
- Con el PR de este cierre, `reest-14` (F-8b.2) pasa de violeta a verde.

## Próximos pasos

1. **F-8c, los diez kits y las pistas de cuadrilla.** El plan ya está aprobado (doc del plan,
   «F-8c»).
   - `skillKit` en las diez Falconess, con los kits de la tabla del plan.
   - `crew.hints` y `crew.bondGold` en las cinco escuderías, según la tabla de cuadrillas:
     - Koryu: `closer-kick-gold`;
     - Altair: `stalk-break-gold`;
     - Boneyard: `pack-breath-gold`;
     - Lumiere: `curve-breath-gold`;
     - Steinhaus: `lead-kick-gold`.
   - Prender `WORKSHOP.kit` con los números provisorios: `kitHintPm` 200, `goldNeedsHint` true,
     `crewHint` 150 / 100 y `bondGoldPm` 500.
   - La política de referencia de la v5 (`apps/cli/src/policy.ts`) compra primero lo de su kit y
     sus pistas.
   - Test primero: las diez combinaciones son distintas y cada kit y cada pista existen en la v5.
   - Informe `docs/design/informe-v5-kits.md`, con el antes y el después de `season-batch` v5,
     `sim:batch` v4 y v5, y la v4 igual.
   - Etiqueta `balance` y unos 19 archivos.
   - Listo cuando: el PR está abierto con su informe, la CI está en verde y el parte fue al
     Manager con el link.
2. **El plan de F-9, la economía de la v5.** Va como documento para el OK del dueño, sin código, al
   abrir el PR de F-8c. Tiene que cubrir los precios de las 33 habilidades v5, los puntos de
   habilidad, el valor de cada pista (kit, cuadrilla, caja), la rareza de las doradas y el peso de
   una habilidad en la nota. Listo cuando: el documento está publicado y el dueño lo tiene.
3. **F-10, calibrar y activar la v5,** con todos los desvíos anotados en los cuatro informes de la
   v5. Primero van «Largada de rayo» y «Salida limpia». Además entran el kit de las rivales y las
   pantallas.

## Riesgos y dudas

- `KIT_OFF` está escrito dos veces: en `workshop.ts`, y como valores en 0 en `WORKSHOP.kit`. F-8c
  cambia solo el de `WORKSHOP.kit`.
- Desvíos abiertos para F-10, además de los de F-7:
  - Tirón de lanario rinde más en lo largo que en lo corto.
  - Tirón de lanario y Planeo azul valen casi lo mismo.
  - Curva mixta da 0 m en ridge y canyon.
  - La heredada de Respiro de chimango rinde el 80 % y no el 60 %.
  - Suspensión y Zancada siguen siendo las únicas que menos valen en su casa: +0,69 y +0,48 m.
- Con `goldNeedsHint` prendido, la política de referencia de hoy puede intentar comprar doradas
  bloqueadas. F-8c tiene que filtrar con `goldUnlocked`.
- Los artefactos de GitHub Actions (`barandas.zip`) no se pueden bajar desde las sesiones en la nube:
  el host del blob está bloqueado. El resultado de las barandas se lee del log del job
  (`actions/jobs/<id>/logs`).

## Afirmaciones sin verificar

- [SIN VERIFICAR] La regla de la amistad con contenido real. Está probada con `kitContent` en
  `kit.test.ts`, que imita a Koryu. Con las cinco escuderías reales recién se ve en F-8c.
