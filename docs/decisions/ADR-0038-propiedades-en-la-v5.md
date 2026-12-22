# ADR-0038 · La v5 corre 10 de las 14 propiedades de carrera, con tope de 1 % en monotonía

- **Estado:** aceptada por el dueño (2026-12-22, card «¿Qué hacemos con las propiedades de carrera en
  la v5?», opción «Correr en la v5 las que valen ahí»).
- **Alcance:** `FLIGHT_SUITE` en `packages/sim/tests/support/race-properties.ts` y su corrida sobre
  `RULESET_V5` en `packages/sim/src/race/properties-live.test.ts`. No cambian el motor, los rulesets,
  los golden ni ninguna carrera. Sobre `SPEC_RULESET` y la v1 la suite sigue entera y con los topes
  de `docs/race-engine.md` §24.2 (ADR-0036 incluido).
- **Relacionadas:** ADR-0003 D41 y D52, ADR-0033, ADR-0036.

## Contexto

La suite de §24.2 se escribió para el motor de suelo y corría solo sobre `SPEC_RULESET` y la v1. La
v5 es la versión actual (ADR-0033) y nada vigilaba estas propiedades en ella. Corrida entera sobre la
v3, la v4 y la v5, fallan las mismas 5 de 14.

Medido en la v5, con los mismos pares que sortea la propiedad:

| Stat        | Alas      | Pares   | Fuera de la regla de §24.2 | Peor caso       | Fuera del 1 % |
| ----------- | --------- | ------- | -------------------------- | --------------- | ------------- |
| Agilidad    | todas     | 450 000 | 15                         | 0,76 % (kite)   | 0             |
| Agilidad    | solo kite | 600 000 | 39                         | 2,08 %, agotada | 7             |
| Resistencia | todas     | 250 000 | 15 232                     | 0,15 % (6 alas) | 0             |

En Resistencia, kite sola no tiene ningún par fuera de la regla en 300 000, así que P9 no necesita
semilla fija. Con todas las stats en 150 o más, ningún par de Agilidad pasa la regla en 150 000.

## Decisión

La v5 corre 10 de las 14 propiedades. P3 (b)(c) y P9 usan un solo tope: más Agilidad o más
Resistencia nunca cuesta más de 1 % del tiempo, se agote o no. Las otras 8 corren sin cambios.

Los pares de P3 salen de una semilla fija. Kite pasa el 1 % en 7 de 600 000 pares propios, todos con
Resistencia y Técnica por debajo de 100. Con pares nuevos en cada corrida, la CI volvería a fallar al
azar en commits que no tocan la carrera. Con la semilla fija solo falla si cambia el motor, el
contenido o la prueba.

Quedan afuera cuatro:

- **P2, empate exacto:** builds iguales sin ruido no llegan juntas.
- **P3 (a), sin boost:** se pasa por milésimas de tick (5 mt en el contraejemplo).
- **P5, registro:** la cuenta de energía de la prueba no cierra.
- **P7, opciones:** `derived.flightPlan` solo sale en el registro completo. Los resultados dan iguales.

De P2, P3 (a) y P5 no se diagnosticó la causa.

## Consecuencias

- Un cambio que rompa en la v5 el determinismo, los límites por tick, los sorteos o la monotonía más
  allá del 1 % falla en `verify`.
- La semilla fija mira siempre los mismos 500 pares: no encuentra casos raros nuevos.
- Que más Resistencia cueste hasta 0,15 % en 1 de cada 16 pares queda tolerado y sin causa conocida.
- ~~Sumar una de las cuatro que faltan pide adaptarla al vuelo y sacarla de `omit`.~~ Hecho el
  2026-12-22 (abajo): `omit` ya no existe.

## Actualización (2026-12-22): las cuatro que faltaban

La auditoría del motor encontró la causa de cada una (`docs/auditorias/2026-12-22-motor.md`). Desde
entonces la v5 corre la suite entera; `omit` se borró. No cambia el motor ni ninguna carrera.

| Propiedad    | Por qué fallaba                                                                                                                                     | Cómo corre ahora                                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| P2, empate   | Cada vuelo sortea su propio aire y la prueba no lo apagaba.                                                                                         | Con ese sorteo en 0 (`still`) y desde cualquier posición. Empate exacto.                                                          |
| P3 (a)       | La picada, el aire y la Técnica del final leen una stat contra la media de la propia build: 5 puntos de Agilidad les restan 1.                      | Estricta, con esos tres términos apagados (`absoluteBuild`). El tope de 1 % de P3 (b)(c) los cubre prendidos.                     |
| P5, registro | La cuenta no sumaba lo que cuesta subir y sostener la altura. Además, un aterrizaje con Técnica de 1026 o más da velocidad y el esquema lo rechaza. | La cuenta cierra exacta con el vuelo. El esquema se prueba hasta 1025 de Técnica, hasta que se arregle el aterrizaje en el motor. |
| P7, opciones | `derived.flightPlan` sale solo en el registro completo, a propósito.                                                                                | Todo lo demás es idéntico en los dos modos, y el registro completo es idéntico con y sin arena.                                   |

P5 suma además un caso con ocho corredoras casi iguales y un solo replaneo permitido, porque con
campos al azar el tope de replaneos casi no se toca.

Desde ADR-0040 el aterrizaje de la v5 no acelera, y P5 valida el registro con cualquier Técnica.
