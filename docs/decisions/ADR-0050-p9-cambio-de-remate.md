# ADR-0050 · P9: más Resistencia también puede cambiar el remate, con tope de 0,5 %

- **Estado:** aceptada. La propuso el coordinador del proyecto (2026-12-27) y el dueño la aceptó al mergear su PR (#249,
  2026-12-27).
- **Alcance:** el nivel (b) de P9 (`docs/race-engine.md` §24.2) en `packages/sim/tests/support/race-properties.ts`
  (`monotone`). No cambian el motor, los rulesets, los golden ni ninguna carrera.
- **Relacionadas:** ADR-0036, que hizo lo mismo para Agilidad y dejó a P9 como estaba.

## Contexto

La CI de `2e48aa4` (#247) falló en P9 (b) sobre `SPEC_RULESET`: etoile en 1083 m de llano, con Agilidad 909, Técnica 50 y
Coraje 852. Con Resistencia 351 tarda 635 342 mt y con 355 tarda 636 703, un 0,21 % más. Ninguna se agota, y el tope es un
tick (1000 mt). Ese PR no tocaba `packages/sim`: fast-check sortea pares nuevos en cada corrida.

La causa es la de ADR-0036. Hasta 354 de Resistencia el plan elige un remate que empieza ya, a 3,28 m/s; con 355 elige uno
de 4,38 m/s que espera 71 m, y pierde ticks de empuje.

Es más raro que con Agilidad. Medido sobre `SPEC_RULESET`, con los pares que sortea la propiedad:

| Stat                | Pares   | Alas        | Fuera de un tick |
| ------------------- | ------- | ----------- | ---------------- |
| Agilidad (ADR-0036) | 600 000 | todas       | 4                |
| Agilidad (ADR-0036) | 150 000 | solo etoile | 17               |
| Resistencia         | 300 000 | todas       | 0                |
| Resistencia         | 300 000 | solo etoile | 0                |

## Decisión

La regla de ADR-0036 vale para las dos stats: si con más Agilidad o más Resistencia el primer plan pasa de un remate que
empieza en el punto del plan a uno que espera, el tope es 0,5 %. Todo otro par sin agotamiento sigue con el tope de un
tick.

Opción descartada: dejar P9 como está y relanzar la CI cuando falle. Pasa muy pocas veces, pero cada una pide volver a
buscar la misma causa.

## Consecuencias

- El par de la CI queda fijo en `properties.test.ts`, por la misma regla que los pares sorteados.
- Una inversión de más de un tick sin cambio de remate sigue fallando, y un cambio de remate que cueste más de 0,5 %
  también.
- La v5 no cambia: usa su propio tope de 1 % (ADR-0038).
