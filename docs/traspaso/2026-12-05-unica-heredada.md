# Traspaso: la única heredada corre al 60 %, y los PR de cierre mergeados (2026-12-05)

## Objetivo

Arreglar el error que vio el dueño jugando con Cernícala: en la semana de meta, cualquier acción
fallaba («Salió un error al entrenar Courage»). Por pedido del dueño, la única heredada tiene que
rendir menos que en su dueña.

## Estado

**Hecho** (mergeado en `playtest-ui`, con CI en verde):

| PR  | Qué                                                                                      |
| --- | ---------------------------------------------------------------------------------------- |
| #80 | Cierre de la sesión de Pick en GM (#79)                                                  |
| #81 | Lección del scroll que acompaña una transición CSS en `CLAUDE.md`                        |
| #82 | Fichas de arte v7.5 de Alcotana, Azora y Mixta (de otra sesión)                          |
| #83 | La única heredada corre como su versión al 60 % (`<id>-inherited`, `inheritOf`)          |
| #84 | Lección de la única heredada en `CLAUDE.md` (conflicto con #81 resuelto: quedan las dos) |

**En curso:** nada. Ninguna rama tiene trabajo sin subir. Este traspaso va en
`claude/cierre-unica-heredada`.

**No empezado:** los mismos pendientes que el traspaso anterior
(`docs/traspaso/2026-12-04-pick-gm-scroll.md`): PR B, frases en inglés del #71, R4 y las lecciones de R3.

## Decisiones tomadas en esta sesión

**Del dueño:**
1. **La única heredada rinde menos, sí o sí:** efecto al 60 %, mismo disparador y misma duración
   (`docs/formulas.md:354`, nota en `docs/decisions/ADR-0020-cajas-con-suerte.md:48`).
2. **Orden de merge:** #82, #80, #81 y después #84.

**Mías:**
3. **Contenido, no regla de motor:** una versión por única (`stoop-strike-inherited`,
`wind-hover-inherited`, `scavenger-stride-inherited` en `packages/content/skills/`), con el campo
nuevo `inheritOf` (`packages/schema/src/skill.ts:40`). Es un campo agregado, no un renombre.
4. **La versión heredada conserva `uniqueTo`** (en el plan decía sacarlo). Así los filtros que ya
excluyen únicas (rivales `packages/sim/src/race/field.ts:128`, cajas
`packages/sim/src/season/grade.ts:108` y `:177`, carrera libre `field.ts:371`) la dejan afuera sin
tocarlos.
5. **La inscripción cambia la original ajena por su heredada** (`raceSkillId`,
`packages/sim/src/race/entry.ts:24`, usado en `:146`; la heredada se acepta en `:154`). Así una
partida que ya guardó la original sigue andando.
6. **El taller guarda la heredada** al aprender con el id de la original
(`packages/sim/src/season/workshop.ts:109`) y rechaza el id de la variante (`:102`).
7. **Las listas no muestran variantes:** web `apps/web/src/screens/model/workshop.ts:234`, race-view
`packages/race-view/src/field.ts:78`, catálogo del lote `apps/cli/src/batch/catalog.ts:157`.
8. **Una heredada por única,** de la misma dueña y tipo (`packages/schema/src/content-index.ts:182`),
por la revisión de `sim-reviewer`.

## Archivos tocados (#83)

- Esquema: `packages/schema/src/skill.ts`, `content-index.ts`, `schema.test.ts`
- Contenido: `packages/content/skills/*-inherited.json` (3), `text/es.json`, `text/en.json`
- Sim: `packages/sim/src/race/entry.ts`, `race/index.ts`, `index.ts`, `season/workshop.ts`
- Tests sim: `season/inherited-unique.test.ts` (nuevo, con la partida del dueño en
  `season/__fixtures__/inherited-unique-cernicala.json`), `season/box-luck.test.ts`, `race/entry.test.ts`
- Web y CLI: `apps/web/src/screens/model/workshop.ts` y su test, `packages/race-view/src/field.ts`,
  `apps/cli/src/batch/catalog.ts`
- Docs: `docs/formulas.md`, `docs/decisions/ADR-0020-cajas-con-suerte.md`, `CLAUDE.md` (#84)

## Verificación

- **`inherited-unique.test.ts`:** contra el código viejo, 5 de 5 fallan con el error del dueño
  (`player: skill "stoop-strike" is unique to "peregrina"`); con el arreglo, 5 de 5 pasan.
  - La acción «Courage» del juego es `train:risk-flight`; `train:courage` no existe.
- **Tests viejos que cambiaron a propósito:**
  - `box-luck` espera `wind-hover-inherited`.
  - `entry.test` espera la variante congelada y cuenta 18 activas.
- `pnpm typecheck` y `pnpm lint`: 0 errores.
- `pnpm test`: 2024 pasan y 45 saltan.
- `pnpm test:golden`: 39 pasan.
- `pnpm content:validate`: OK.
- **`pnpm balance:barandas -- --quick`:** con y sin el arreglo da los mismos B1-B6, B8 y E1. B7 cambia
  solo por reloj (p95 5,89 → 5,62 ms).
- **CI de #83 y de #84:** en verde (verify, e2e, barandas-quick, batch-smoke y bench).

## Próximos pasos

1. **Que el dueño confirme en el juego** que su partida de Cernícala (semilla 679182) sigue desde la
   semana 47.
   - Listo cuando: el dueño entrena en la semana 47 sin error.
2. **PR B, nivel de SR en la temporada:** plan en `docs/traspaso/2026-12-03-parentesco-plan-esquema.md`.
   - Listo cuando: `docs/formulas.md` está escrito, el test que falla pasa, existen `start.srLevel` y
     la validación en `newSeason`, y el PR lleva el reporte de `pnpm balance:sr --level`.
3. **Que el dueño apruebe las frases en inglés** (tabla del PR #71).
   - Listo cuando: `en.json` queda igual a lo aprobado.
4. **R4, Colección,** sobre `owned`, `srLevel` y `ssrCosmeticLevel`.
   - Listo cuando: hay mocks aprobados, e2e (con `mobile-bands` y la fuente ancha) y CI en verde.
5. **Lecciones de R3 para `CLAUDE.md`,** con el OK del dueño.
   - Listo cuando: el dueño aprueba las líneas y quedan en `playtest-ui`.

## Riesgos y dudas abiertas

- **Una única nueva necesita su versión heredada.** Si no la tiene, la original ajena vuelve a
  fallar en la inscripción. La validación no exige que exista; solo controla las que hay.
- **El 60 % no se midió en carreras:** la política de referencia no aprende únicas ajenas, así que
  las barandas no lo ven. Lo que vale una heredada contra una SR (`last-gasp`) está sin medir.
- **e2e inestables bajo carga** (del traspaso anterior): `mobile-pick:219`, `mobile-menu:277` y
  `mobile-season:303`.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que la partida del dueño sigue en la web: lo probé con `replaySeason` y
  `advanceSeason` en el test, no en el juego.
- [SIN VERIFICAR] Cómo se ve el nombre «… (heredada)» en la lista del taller del celular: no saqué
  capturas.
