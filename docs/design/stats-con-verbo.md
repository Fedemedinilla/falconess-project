# Stats con verbo

2026-12-06. Documento de game design. Fija qué hace cada stat en la carrera v3 y cómo llegar a que
la Técnica, el Coraje y la Inteligencia importen. Empieza por la Técnica. Se basa en la charla con
el dueño del 2026-12-06 y en las medidas de `.work/tecnica/` (locales, no versionadas).

## 1. El problema

En la carrera v3, +100 de cada stat vale (B5, campo por defecto, nivel 450, en metros):

| Stat         | Sprint | Milla (Escalera, Mirador) | Media (Cresta, Circuito, Escapada) | Larga (Cielo abierto, Cañón, Travesía) |
| ------------ | -----: | ------------------------: | ---------------------------------: | -------------------------------------: |
| Agilidad     |   32,3 |                 37,3-38,8 |                          28,8-60,8 |                              43,5-58,3 |
| Resistencia  |    0,5 |                  −0,3-0,0 |                           0,6-36,8 |                              37,4-49,5 |
| Técnica      |    5,9 |                   5,6-6,7 |                            2,8-8,3 |                                4,7-6,9 |
| Coraje       |    0,7 |                   0,2-0,4 |                            1,0-5,3 |                                3,4-5,1 |
| Inteligencia |    2,3 |                   3,5-3,6 |                            3,3-5,0 |                                5,5-7,5 |

Las tres de abajo valen entre 5 y 10 veces menos que la Agilidad. Además, lo que valen casi no se
ve: es el mismo problema que la Sabiduría y las Agallas de Umamusume.

## 2. Las decisiones del dueño (2026-12-06)

1. **Cada stat es dueña de un verbo.**

   | Stat         | Verbo       | Qué se ve                                                            |
   | ------------ | ----------- | -------------------------------------------------------------------- |
   | Agilidad     | corre       | va más rápido                                                        |
   | Resistencia  | aguanta     | llega con físico                                                     |
   | Técnica      | ejecuta     | sale, re-acelera, toma curvas y aterriza limpio                      |
   | Coraje       | se la juega | presiona, arriesga y no se rinde                                     |
   | Inteligencia | elige       | cuándo y por dónde: el despegue, el hueco, la distancia de la picada |

2. **Cuánto valen.** La Técnica, el Coraje y la Inteligencia valen parecido entre ellas, y cada una
   **la mitad que la Agilidad** (+100 de la stat contra +100 de Agilidad, B5). La Agilidad y la
   Resistencia siguen arriba.
3. **El Coraje es la garra**, no la stat de descarte. Es el protagonista de shonen que no se rinde:
   no es el más fuerte, pero cubre las grietas de las otras stats. Una mala decisión por poca
   Inteligencia puede salir bien por mucho Coraje. Paga cuando algo sale mal.
4. **Una stat baja no suma, pero no castiga.** Con poca Inteligencia no hace lo bueno, pero tampoco
   comete errores visibles a propósito. Se puede revisar más adelante.
5. **Ninguna de las tres suma velocidad escondida.** Lo que valen sale de algo que pasa en la pista
   y queda en el log.
6. **Primero la Técnica.** Después la Inteligencia y el Coraje.
7. **Las curvas pueden pasar en parte a la Técnica** (recomendación aceptada). Tomar una curva limpia
   es técnica; la Agilidad conserva la mayor parte y sigue siendo la primera en todas las pistas
   (B5).

## 3. Qué hace cada stat hoy (v3)

| Stat         | Qué hace                                                                                                                                                                                | Dónde                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Agilidad     | Crucero ×(1 + 0,35·A/1200), sin techo; pérdida en curvas 20 %·(1 − A/1200); lo que agrega la línea de afuera.                                                                           | `physics.ts:203`, `physics.ts:26`, `state.ts:1188`                                                    |
| Resistencia  | Divide el gasto ×(1 + St/1000). El tanque no depende de ella.                                                                                                                           | `physics.ts:261`                                                                                      |
| Técnica      | Aceleración 0,4 m/s² × (600 + T)/1200; energía de cada Salto; velocidad al aterrizar 90 % + 6 %·T/1200; costo de cambiar de línea; aire sucio; ritmo en el aire relativo a su promedio. | `physics.ts:95`, `physics.ts:329`, `physics.ts:162`, `state.ts:1184`, `flight.ts:410`, `flight.ts:72` |
| Coraje       | Cansancio del final ×(1,5 − 0,4·C/1200); tolerancia al calor; prueba de nervios al picar; hueco para pasar; potencia de la picada relativa a su promedio.                               | `physics.ts:266`, `physics.ts:282`, `state.ts:1173`, `state.ts:1183`, `flight.ts:385`                 |
| Inteligencia | Activación de habilidades 1 − 90/I; ritmo medio ±2,2 %; error del plan; cuándo sale del aire sucio, cuánto mira, cerrar la puerta.                                                      | `physics.ts:377`, `physics.ts:364`, `physics.ts:372`, `state.ts:1181`, `state.ts:1189`                |

La largada: todas arrancan a 3 m/s y suben 24 m/s² hasta el 85 % de `min(velocidad base, objetivo)`
(`v1/constants.ts:281-282`). Ese arranque no lee ninguna stat. Después aceleran a 0,4 m/s² con
Técnica 600: tardan ≈ 15 s en llegar al crucero, más de un cuarto de un Sprint.

## 4. La Técnica

### 4.1 El techo

Lo primero fue medir cuánto pierde el campo en cada momento que la Técnica podría ejecutar mejor.
El método: hacer perfecto ese momento para todas, en memoria y sin tocar `rulesets/`, y medir cuánto
gana cada corredora (campo por defecto, nivel 450, 300 carreras por pista,
`.work/tecnica/ceiling.ts`). La Técnica nunca puede valer más que esto.

| Momento (perfecto) | Sprint | Escalera | Mirador | Cresta | Circuito | Cielo abierto | Cañón | Travesía | Escapada |
| ------------------ | -----: | -------: | ------: | -----: | -------: | ------------: | ----: | -------: | -------: |
| Aceleración        |   59,2 |     60,8 |    50,3 |   37,3 |     79,3 |          48,5 |  46,3 |     66,3 |     34,3 |
| Curvas             |   61,9 |     30,0 |    28,2 |    0,0 |    114,5 |          59,1 |   0,0 |     51,8 |     28,7 |
| Aterrizaje         |    0,2 |      9,3 |     0,2 |    3,1 |      4,0 |           0,1 |   0,1 |      0,1 |      3,1 |
| Cambio de línea    |    0,5 |      0,6 |     0,4 |    0,5 |      0,4 |           0,3 |   0,4 |      0,8 |      0,3 |
| Aire sucio         |    0,3 |      0,5 |     0,5 |    0,3 |      0,6 |           0,4 |   0,7 |      0,6 |      0,3 |

La aceleración y las curvas son los momentos grandes; el aterrizaje solo cuenta donde hay Saltos.
El cambio de línea y el aire sucio cuestan menos de un metro: no alcanzan para darle valor a una
stat.

### 4.2 Las perillas

Viven en `packages/sim/src/race/technique.ts`. Un ruleset las lleva como un campo `technique`, que
el motor lee por su forma (`techniqueOf`). Sin ese campo, es decir v1, v2 y v3, valen
`TECHNIQUE_OFF`, que da las fórmulas de v3 byte a byte. Lo prueban los golden y
`technique.test.ts`.

| Perilla                    | Qué hace                                                                                                                                                          | v3        |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| `accK0`, `accK1Pm`         | Aceleración ∝ `accK0 + accK1Pm·T/1000`. Con el pivote en 600, mantener `accK0 + 0,6·accK1Pm = 1200` deja igual a quien tiene 600.                                 | 600, 1000 |
| `dashTechPm`               | **Salida limpia:** el arranque de 24 m/s² llega hasta `850 + dashTechPm·(T − 600)/600` ‰. Prendida, el último tick del arranque para justo ahí (`engine.ts:573`). | 0         |
| `curvesTechPm`             | **Curva limpia:** la curva lee `A·(1 − w) + T·w`, con w en ‰.                                                                                                     | 0         |
| `landBasePm`, `landTechPm` | **Aterrizaje limpio:** son constantes que ya existían (`physics.ts:162`). El borrador las ensancha con el pivote en 600: 830 + 200·T/1200.                        | 900, 60   |

Sin el corte exacto, el arranque sube 1,6 m/s por tick y correr su final solo cambia en qué tick
termina: +100 de Técnica valía 0 m o 31 m según el caso. Con el corte exacto la salida crece pareja.

### 4.3 Las rondas

+100 de Técnica, en metros, promedio de las 9 pistas; entre paréntesis, la razón contra la Agilidad.
`.work/tecnica/measure.ts`, 200-300 carreras por pista.

| Variante                                                        | Nivel 300   | Nivel 450   | Nivel 750   | Agilidad a 450 |
| --------------------------------------------------------------- | ----------- | ----------- | ----------- | -------------- |
| v3                                                              | 6,3 (0,15)  | 5,7 (0,13)  | 4,8 (0,11)  | 43,7           |
| Aceleración ×2 (`accK0` 0, `accK1Pm` 2000)                      |             | 11,5 (0,26) |             | 44,1           |
| Curvas 50 %                                                     |             | 9,7 (0,24)  |             | 40,4           |
| Curvas 100 %                                                    |             | 13,1 (0,36) |             | 36,4           |
| Aterrizaje 830 + 200                                            |             | 6,4 (0,15)  |             | 43,7           |
| Salida 300                                                      |             | 20,3 (0,47) |             | 43,5           |
| m5: aceleración 300 + 1500, curvas 30 %, salida 200, aterrizaje | 28,3 (0,72) | 21,8 (0,52) | 14,2 (0,33) | 41,5           |
| m7: curvas 30 %, salida 300, aterrizaje                         | 28,1 (0,71) | 23,2 (0,56) | 15,6 (0,36) | 41,3           |
| m10: aceleración plana, curvas 30 %, salida 350, aterrizaje     | 20,9 (0,53) | 19,3 (0,47) | 15,7 (0,36) | 41,0           |

Lo que se aprendió:

- **Curvas 100 % rompe B5.** En el Sprint la Técnica supera a la Agilidad (24,5 contra 20,5), y en
  Cielo abierto y la Travesía la Resistencia queda primera. Con el 30 % la Agilidad pierde ≈ 2 m
  y sigue arriba.
- **Una pendiente de aceleración más empinada castiga los niveles bajos.** A Técnica 300 la
  aceleración queda en la mitad; la razón a nivel 300 sube a 0,72.
- **El valor de la Técnica baja con el nivel** aunque la aceleración no cambie (m10: 0,53 a 300,
  0,36 a 750). Es un rendimiento decreciente, como en Umamusume: a más Técnica, menos le queda por
  ganar en la largada. La mitad se mide a nivel 450, que es el nivel de B5.

### 4.4 El candidato `tec-t1`

Curvas 30 %, salida 250 y aterrizaje 830 + 200. La aceleración queda como en v3. Es el borrador
`tec-t1` de `apps/cli/src/balance/drafts.ts`, y se mide con
`pnpm balance:barandas -- --draft tec-t1`.

+100 de Técnica contra +100 de Agilidad, en metros, promedio de las 9 pistas
(`.work/tecnica/measure.ts`, 200 carreras por pista):

| Nivel | Técnica v3 | Técnica `tec-t1` | Agilidad `tec-t1` | Razón |
| ----- | ---------: | ---------------: | ----------------: | ----: |
| 300   |        6,3 |             24,7 |              39,5 |  0,63 |
| 450   |        5,7 |             20,7 |              41,3 |  0,50 |
| 750   |        4,8 |             15,0 |              43,6 |  0,34 |

A 300 y a 750 la Agilidad no es la primera en algunas pistas (la Resistencia en el Cañón, la
Cresta y la Travesía), pero eso ya pasaba en v3. Lo único nuevo es la Cresta a 300: la Técnica le
gana a la Agilidad por medio metro, aunque ahí la primera es la Resistencia. B5 se mide a 450.

`pnpm balance:barandas -- --draft tec-t1` (completo, bases v3a y v3b), contra v3 (`13df538`):

| Baranda | v3                                | `tec-t1`                                                      | Lectura                                       |
| ------- | --------------------------------- | ------------------------------------------------------------- | --------------------------------------------- |
| B1      | FRÁGIL, 17,7-36,5 %               | FRÁGIL, 16,4-37,2 %                                           | igual                                         |
| B2      | FRÁGIL                            | FRÁGIL, 4 dudosas                                             | igual                                         |
| B3      | FRÁGIL, Acecho 750 27,7 %         | FRÁGIL, Acecho 750 27,6 %                                     | igual                                         |
| B4      | PASA, cota 75,5 %, brecha 4,1/4,0 | FRÁGIL, cota 65,0 % (Caracara), brecha 9,6/9,7                | se mueve: Caracara 68 %, las otras dos ≈ 77 % |
| B5      | PASA                              | PASA: Técnica 19,6-28,9 m, Agilidad 26,4-57,4 m, margen 3,2 m | la mitad, con la Agilidad primera en todas    |
| B6      | PASA                              | PASA, razón máx. 0,99                                         | igual                                         |
| B7      | FRÁGIL / PASA, 3,7-4,4 ms         | FRÁGIL, 4,04 ms                                               | igual (ruido del corredor)                    |
| B8      | PASA, 0 bytes                     | PASA, 0 bytes                                                 | v1 y v2 no se mueven                          |
| E1      | PASA, 78,6-80,9 %                 | **FALLA**: Peregrina 87,4-89,5 %, Caracara 72,5-73,4 %        | Peregrina se pasa del 85 %                    |

La carrera llegó a la mitad sin romper nada de la carrera (B1-B3, B5, B6). Lo que se mueve es la
temporada (B4, E1). La jugadora de referencia entrena la Técnica hasta el 55 % de su Agilidad
(`apps/cli/src/policy.ts:244`), una meta fijada cuando la Técnica valía 5 m. Las Falconess
reparten distinto su Técnica y su crecimiento, y las rivales tienen su propio reparto
(`v1/constants.ts:418`).

### 4.5 La ronda siguiente (temporada)

1. Revisar cuánta Técnica entrena una jugadora atenta ahora que vale la mitad de la Agilidad
   (`ATTENTIVE_TECHNIQUE`), medido con la misma vara que la Resistencia por distancia.
2. Volver a medir B4 y E1. Si una Falconess queda afuera, se corrige con su propio contenido
   (metas, crecimiento o kit, ADR-0014), nunca con el motor.

## 5. Lo que sigue

1. **Que se vea.** Cada conducta de la Técnica tiene que dejar un evento en el log («Salida
   limpia», «Curva limpia», «Aterrizaje limpio»), para que los carteles de la carrera la muestren.
   Hoy el log ya trae la velocidad y los aterrizajes; falta el evento de la salida.
2. **El ADR.** Agregar perillas al motor y cambiar el valor de las stats pide un ADR nuevo:
   ADR-0010 congela el motor y B5 dice que la Técnica es «situacional». El ADR decide también la
   versión: o cambia la v3 (se mueven los golden y cómo se repiten las temporadas guardadas) o nace
   una v4.
3. **Inteligencia y Coraje**, con el mismo método: primero el techo, después las perillas.
   - Inteligencia: elegir la distancia de la picada (vale entre 17 % y 35 % de victorias para el
     Remate), elegir el vuelo que evita el aire sucio, tomar el rebufo. El ritmo medio de ±2,2 %
     (`physics.ts:364`) es velocidad escondida y es candidato a salir.
   - Coraje: recuperar parte de lo perdido cuando algo sale mal (un aterrizaje torcido, una caja,
     quedarse sin físico cerca de la meta) y un duelo visible en el remate. El cansancio del final
     (`physics.ts:266`) es una segunda Resistencia y es candidato a salir.
