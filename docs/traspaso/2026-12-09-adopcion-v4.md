# Traspaso: la v4 adoptada (ADR-0027), #122 a #125 mergeados (2026-12-09)

Sigue a `docs/traspaso/2026-12-09-tecnica-cierre.md`. Los hilos abiertos de
`docs/traspaso/2026-12-07-tecnica-metas-y-tanda.md` siguen vigentes.

## Objetivo

Aceptar ADR-0027 y adoptarla: ruleset v4, calendario, golden, B8 sobre la v3, barandas y web, con
la v3 intacta byte a byte (tablero F-1).

## Estado

**Hecho y mergeado:**

| PR                    | Qué                                                              | Merge     |
| --------------------- | ---------------------------------------------------------------- | --------- |
| falconess-project#122 | ADR-0027 aceptada; ROADMAP al día                                | `0661266` |
| falconess-project#123 | B8 vigila los registros v3 y las temporadas de referencia v3     | `facb95c` |
| falconess-project#124 | Ruleset v4, `calendars/v4.json`, golden v4, barandas miden la v4 | `142a7e1` |
| falconess-project#125 | `CURRENT_RULESET` = v4; cajas v3 como padres; e2e de 20 cajas v3 | `15b74c7` |

**En curso:** roadmap-2026#38 (mapa con `trans-8` en verde), abierto. Este traspaso, en su PR.

**No empezado:** las metas propias de las siete Falconess sin calibrar, medidas sobre la v4.

## Decisiones

1. **ADR-0027 aceptada: nace una v4 y la v3 queda igual byte a byte** (dueño, 2026-12-08). Por qué:
   ADR-0010 congeló el motor v3.
2. **Las corridas largas van a los checks de GitHub, desde la rama** (dueño, 2026-12-09). Por qué:
   barandas completas y e2e son largos; quedó en la memoria del proyecto.
3. **Las cajas cruzan versiones como padres, sin corte** (dueño, 2026-12-09). `heritable`
   (`apps/web/src/game/boxes.ts`) acepta toda caja de la v3 en adelante. Por qué: la caja guarda
   stats y factores, no reglas.
4. **Las perillas de la v4 son campos tipados opcionales de `Ruleset`** (`technique`, `letters`,
   `seasonKnobs`, antes `seasonDraft`). Por qué: dejar de detectarlas por forma; no son del esquema.
5. **Las partidas grabadas de los e2e (`e2e/saves`) y las cajas de prueba quedan en la v3.** Por
   qué: se repiten con su versión, y así todo e2e con padres prueba el cruce v3 → v4.

## Archivos tocados

- #122: `docs/decisions/ADR-0027-tecnica-que-ejecuta-v4.md`, `docs/ROADMAP.md`.
- #123: `apps/cli/src/balance/{invariance.ts,invariance-api.ts,invariance.json,barandas.json}`,
  `apps/cli/src/balance-barandas.ts`, `docs/design/barandas-balance.md`.
- #124: `packages/sim/src/rulesets/{v4/constants.ts,index.ts}`, `packages/content/calendars/v4.json`,
  `packages/content/gacha.json` (`feathersByRuleset.v4`), `tests/golden/v4/` (12 archivos), CLI de
  golden, track-demands, content-validate, barandas, docs (`formulas.md`, `commands.md`, ADR).
- #125: `apps/web/src/game/boxes.ts`, `mobile/flow/box.ts`, `Home.tsx`, `SelectScreen.tsx`,
  `flow/testing/invariants.ts`, tests que esperaban la v3, e2e `mobile-inventory`, `mobile`,
  `ruleset` y `vigor`, ADR-0027 «Registro de la adopción», ROADMAP, `commands.md`, CLAUDE.md
  (lección).

## Verificación

- #125 en local: `pnpm lint`, `pnpm typecheck` y `pnpm test` → 2120 pasan, 45 saltados;
  `mobile-inventory.spec.ts` 5/5.
- CI de #125 (`9304f34`): verify, e2e 1/2 y 2/2, barandas completas, barandas-quick, bench y
  batch-smoke en `success`. La primera corrida falló 3 e2e que esperaban la v3 por defecto
  (letras del calendario, rótulo «reglas v3», fallo del vuelo de riesgo 12 % → 6 %); se
  corrigieron y pasaron.
- Barandas sobre la v4: PASA; frágiles B1, B2, B3; B7 solo informe (p95 6,32 ms); B8 0 bytes en 19
  chequeos; E1 67,9-75,4 %.
- Merge: `merged: true`, `15b74c7`; en `playtest-ui` `ci`, `balance` y `demo` en `success`;
  deploy `github-pages` en `success`.

## Mapa del roadmap

[Mapa de falconess-project](https://claude.ai/artifact/MNJKDabwvNj1RKqW2jGMWN), versión
`1796794326-6dac`. `trans-8` pasó de amarillo a **verde**; `gacha-4` sigue en amarillo con la
subida de Alcotana y Eleonora en su detalle. El archivo entra con roadmap-2026#38.

## Próximos pasos

1. **El dueño mergea roadmap-2026#38.** Listo: `merged: true`.
2. **Metas propias de Alcotana y Eleonora sobre la v4** (`gacha-4`, decisión del dueño). Con la v4,
   Normal ≥ B subió: Alcotana 74 → 88 %, Azora 66 → 76, Chimanga 60 → 62, Eleonora 53 → 64,
   Lanaria 56 → 65, Mixta 68 → 83, Primilla 75 → 79. Listo: PR con sus metas por ADR-0014 y
   `pnpm balance:barandas` entero en los checks de la rama.
3. Lo que sigue de `docs/traspaso/2026-12-07-tecnica-metas-y-tanda.md`: Caracara en Normal,
   habilidades por distancia y posición, momento del vuelo por Técnica, gacha-9.
4. Coraje e Inteligencia con el mismo método (`stats-con-verbo.md` §6): irían a una v5.

## Riesgos y dudas

- B1, B2 y B3 quedan frágiles en la v4 (pasan, el intervalo cruza el umbral).
- Toda temporada nueva ya es v4: los jugadores de la demo ven la Técnica que ejecuta desde el
  deploy de `15b74c7`.
- Las siete Falconess sin metas propias quedan más fáciles en la v4 hasta que se calibren.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que la página de Pages de `15b74c7` se vea bien en un teléfono: el deploy dio
  `success`, pero no la abrí.
