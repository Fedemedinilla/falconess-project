# ADR-0033 · La v5 pasa a ser el ruleset actual

- **Estado:** propuesta. El paso 1 (B8 vigila a la v4) va en F-10.9a; los golden v5 y el cambio de
  `CURRENT_RULESET` van en F-10.9b y F-10.9c, con la aprobación del dueño.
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
2. **Golden v5 (F-10.9b).** Un set `tests/golden/v5/`, escrito con `pnpm golden:update -- --set v5
   --yes`, sobre las pistas propias de la v5 (ADR-0032).
3. **Activación (F-10.9c).** `CURRENT_RULESET` pasa a la v5, las barandas de la CI miden la v5
   (`barandas.json` `measurement.ruleset`) y `pnpm sim:race` lee el contenido de temporada.

## Consecuencias

- Desde F-10.9a, un cambio que mueva la v4 hace fallar B8. Solo entra regrabando las referencias
  con un ADR, como pide `invariance.json`.
- B8 tarda un poco más: dos grupos más, unos 4 segundos en la grabación completa.
