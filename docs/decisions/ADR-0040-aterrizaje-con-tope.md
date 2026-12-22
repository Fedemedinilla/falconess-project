# ADR-0040: En la v5, aterrizar nunca acelera

- Estado: aceptado (dueño, 2026-12-22, card «Los siete, en dos PR»).
- Fecha: 2026-12-22
- Alcance: sim (`packages/sim/src/race/physics.ts`, `packages/sim/src/rulesets/`), schema
  (`packages/schema/src/race.ts`), docs.

## Contexto

Lo que se conserva al aterrizar es `830 + 200 × T / 1200` por mil desde la v4 (ADR-0027). Con Técnica
1026 pasa de 1000: la corredora sale del Salto más rápida de lo que entró, y el registro guarda una
pérdida negativa que `RaceLog` rechaza. Es el hallazgo M4 de
`docs/auditorias/2026-12-22-motor.md`.

En Normal no pasa, porque la stat topa en 900. En Exigente pide entrenar casi solo Técnica: apareció en 7
de 169 metas jugadas así y en ninguna de las 1429 de las jugadoras de referencia.

## Decisión

1. Constante de carrera nueva y opcional, `landKeepMaxPm`: el máximo por mil que conserva un aterrizaje. La
   v5 la pone en 1000. La v1 a la v4 no la tienen y siguen igual byte a byte.
2. `landing.speedLossMms`, `touchdown.lossMms` y `landingLossMms` pasan a tener signo en el esquema. Así
   valida también el registro de una carrera v4 con esa Técnica, que está congelada. Los nombres de los
   campos no cambian.

## Consecuencias

- Hasta Técnica 1025 las carreras de la v5 son las mismas: el golden, el digest y las rivales de siempre
  no se mueven.
- Con Técnica 1200 y corriendo sola, la v5 tarda 0,10 s más en la Escalera, 0,05 en la Pista de saltos y
  en la Escapada, y 0,003 en el Circuito (Remate en Picada, resto en 900, 40 semillas).
- Una partida v5 guardada antes de este cambio con Técnica 1026 o más puede repetir una carrera apenas
  distinta. Si con eso cambia su puesto, puede no abrirse, como con cualquier cambio de la v5.
- `packages/sim/src/race/landing-cap.test.ts` prueba el tope, que la v4 conserva su aterrizaje y que los
  dos registros son válidos.
