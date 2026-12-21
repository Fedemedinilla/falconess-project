# ADR-0033 · La v5 pasa a ser el ruleset actual

- **Estado:** aceptada por el dueño (2026-12-21, vía el Manager: «F-10.9c: la activación, con el
  ADR-0033 y la etiqueta balance»). El paso 1 (B8 vigila a la v4) entró con F-10.9a (#187), el 2
  (golden v5) va en F-10.9b (#191) y el cambio de `CURRENT_RULESET` en F-10.9c.2.
- **Alcance:** B8 (`apps/cli/src/balance/invariance*.ts`, `invariance.json`); después, los golden
  v5, `packages/sim/src/rulesets/index.ts`, `apps/cli/src/balance/barandas.json` y la CLI.
- **Relacionadas:** ADR-0010 (B8), ADR-0011 §7, ADR-0027 (la adopción de la v4, paso 4), ADR-0028
  a ADR-0032 (la v5).

## Contexto

El dueño quiere probar la v5 en la demo (plan de seis pasos del 2026-12-20, paso 6). Para eso la
v5 tiene que ser `CURRENT_RULESET` (`packages/sim/src/rulesets/index.ts:122`). Cuando la v4 deje de
ser la actual queda congelada, como la v3 después de ADR-0027. Hoy B8 vigila v1, v2, v3 y los
interruptores de la v3 (`apps/cli/src/balance/invariance.ts:39`), pero no la v4: un cambio del
contenido compartido que la moviera no fallaría ninguna baranda.

## Decisión

1. **B8 vigila a la v4 (F-10.9a).** `GATED_GROUPS` suma `v4` (registros sobre las pistas
   compartidas) y `v4-seasons` (temporadas de la política de referencia sobre `calendars/v4.json`).
   Las referencias se grabaron en playtest-ui (d2ca5c3), antes de cualquier cambio de la
   activación, con `pnpm balance:barandas -- --record-invariance`. Dos grabaciones dieron el mismo
   archivo byte a byte, y los grupos viejos no cambiaron.
2. **Golden v5 (F-10.9b).** Un set `tests/golden/v5/` con los doce escenarios de la v3 y la v4
   (`packages/sim/src/race/golden-v5.ts`), corridos con la v5 sobre su contenido de temporada, así
   corren sus pistas propias (ADR-0032) y su kit de rivales. Se escribió dos veces con
   `pnpm golden:update -- --set v5 --yes`, y la segunda dejó los doce archivos sin cambios.
   `test:golden` y `tests/repo/golden-present.test.ts` lo incluyen. `v5-digest.test.ts` queda:
   fija la v5 sobre las pistas compartidas, que los golden no corren.
3. **Activación (F-10.9c).** `CURRENT_RULESET` pasa a la v5
   (`packages/sim/src/rulesets/index.ts:123`). Las barandas de la CI miden la v5
   (`apps/cli/src/balance/barandas.json`: `measurement.ruleset` y los pesos de B3 en
   `calendars/v5.json`). `pnpm sim:race` corre el contenido de temporada del ruleset
   (`seasonContent` en `apps/cli/src/sim-race.ts`), así la v5 corre sus pistas propias, y el
   catálogo ya no pisa una pista que el ruleset trae. `sim:batch` nombra la política de S7 de la
   v5. Los tests que probaban algo de la v4 (Gerifalte, equipar un ala) fijan la v4. Los que
   esperaban la v4 como actual pasan a esperar la v5. Los e2e del taller de alas cargan una partida
   v4 desde F-10.9c.1 (#190).

## Consecuencias

- Desde F-10.9a, un cambio que mueva la v4 hace fallar B8. Solo entra regrabando las referencias
  con un ADR, como pide `invariance.json`.
- B8 tarda un poco más: dos grupos más, unos 4 segundos en la grabación completa.
