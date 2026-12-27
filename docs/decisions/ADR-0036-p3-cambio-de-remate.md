# ADR-0036 · P3: más Agilidad puede cambiar el remate, con tope de 0,5 %

- **Estado:** aceptada por el dueño (2026-12-22, card «¿Cómo arreglamos la propiedad P3 de
  Agilidad?», opción «Acotar la regla al cambio de remate»).
- **Alcance:** el nivel (b) de P3 (ADR-0003 D41, `docs/race-engine.md` §24.2) en
  `packages/sim/tests/support/race-properties.ts` (`monotone`). No cambian el motor, los rulesets,
  los golden ni ninguna carrera. P9 (Resistencia) y los niveles (a) y (c) quedan como estaban.
- **Relacionadas:** ADR-0003 D41 y D52. ADR-0050 lleva la misma regla a P9 (Resistencia).

## Contexto

La CI de `90d9372` falló en P3 (b) sobre `SPEC_RULESET`: etoile en 912 m de llano, con Agilidad 723
tarda 553 665 mt y con 919 tarda 554 891. Ninguna se agota, y el nivel (b) tolera un tick (1000 mt).

No es una regresión. El par da los mismos dos números desde `77a5903` (2026-10-28), el commit que
agregó la propiedad. fast-check sortea pares nuevos en cada corrida y este caso es raro.

El plan del remate (`planSprint`, `packages/sim/src/race/sprint.ts`) compara dos remates casi
empatados: uno suave que empieza ya y uno fuerte que espera. Los evalúa a velocidad de crucero, y
con Técnica muy baja la corredora todavía está acelerando. Un poco más de Agilidad da vuelta la
elección. En el par de la CI el remate pasa de 3,18 m/s desde el punto del plan a 5,38 m/s después
de esperar 89 m, y la final queda con 61 ticks de empuje en vez de 69.

Medido con los mismos pares que sortea la propiedad, corridas de 500:

| Ruleset | Pares   | Alas        | Fuera de un tick | Peor caso       |
| ------- | ------- | ----------- | ---------------- | --------------- |
| SPEC    | 600 000 | todas       | 4, todos etoile  | 1226 mt, 0,24 % |
| SPEC    | 150 000 | solo etoile | 17               | 2176 mt, 0,32 % |
| v1      | 150 000 | todas       | 0                |                 |

Los 21 casos cambian de un remate que empieza ya a uno que espera. Con todas las alas, eso es una
falla cada ≈ 300 corridas de la propiedad.

## Decisión

En el nivel (b) de P3, si con más Agilidad el primer plan pasa de un remate que empieza en el punto
del plan a uno que espera, vale el tope del nivel (c): 0,5 %. Todo otro par sin agotamiento sigue
con el tope de un tick (una ráfaga en los bastidores de pulsos).

Opciones descartadas:

- **Corregir el plan en un ruleset nuevo.** Ataca la causa, pero cambia carreras. Además
  `SPEC_RULESET` es una copia fija de las constantes aceptadas, así que la CI seguiría fallando.
- **Tolerar tres ticks en todos los pares.** Afloja la prueba para todas las alas por un caso que
  solo aparece en una.

## Consecuencias

- El contraejemplo de la CI queda fijo en `properties.test.ts`, por la misma regla que los pares
  sorteados.
- Una inversión de más de un tick sin cambio de remate sigue fallando, y un cambio de remate que
  cueste más de 0,5 % también.
- El plan sigue eligiendo mal en estos pares. Si un ruleset nuevo toca `planSprint`, conviene que
  evalúe con la velocidad real y no con la de crucero.
- Las propiedades corren sobre `SPEC_RULESET` y la v1, no sobre la v5. Medida aparte, la v5 tiene 3
  pares fuera de regla en 150 000: dos del nivel (b), donde el remate ya esperaba y espera más, y
  uno del (c) (kite, 0,76 %). Este ADR no los cubre.
