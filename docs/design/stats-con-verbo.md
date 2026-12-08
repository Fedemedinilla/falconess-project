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
| `dashTechPm`               | **Salida limpia:** el arranque de 24 m/s² llega hasta `850 + dashTechPm·(T − 600)/600` ‰. Prendida, el último tick del arranque para justo ahí (`engine.ts:581`). | 0         |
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

### 4.5 La meta de Técnica de la jugadora atenta (temporada, 2026-12-06)

1000 temporadas por Falconess y base (v3a, v3b), jugadora atenta; B4 = % con nota ≥ B, E1 =
Exigente al nivel del dueño (`apps/cli/src/balance/barandas.json`). Script local
`.work/tecnica/season-screen.ts`; el borrador lleva la meta en `attentive`
(`apps/cli/src/policy.ts:272`, `attentiveShares`).

| Borrador              | Técnica final | B4 peor (cota ≥ 60) | Brecha B4 (≤ 12) | E1 (55-85)           |
| --------------------- | ------------- | ------------------- | ---------------- | -------------------- |
| v3                    | 480           | Caracara 78,2       | 4,1              | 78,6-80,9 pasa       |
| `tec-t1` (meta 550 ‰) | 476           | Caracara 68,0       | 9,7              | Peregrina 89,5 FALLA |
| meta 700 ‰            | 544           | Caracara 59,1       | 20,1             | FALLA                |
| meta 850 ‰            | 599           | Caracara 51,1       | 24,0             | FALLA                |

Subir la meta empeora: cada semana que pasa de Agilidad a Técnica cambia un punto que vale 1 por uno
que vale ½. La meta queda en 550 ‰. Lo que mueve B4 es Caracara: con `tec-t1` pierde en el Sprint
(puesto medio 2,0 → 2,7) y en el Cañón (1,9 → 2,5), termina con la Técnica más baja de las tres
(440) y las rivales arman la Técnica casi a la par de su Agilidad (`rivalWeights`,
`packages/sim/src/race/field.ts:143`): si la Técnica vale más, ellas ganan más que ella.

### 4.6 La meta de Técnica, medida con las barandas (2026-12-08)

Pedido del dueño: ajustar la meta de la jugadora de referencia hasta que E1 pase y B4 vuelva a
PASA. §4.5 midió hacia arriba con un script local; esta ronda mide hacia abajo y entre medio con la
herramienta oficial (`pnpm balance:barandas -- --draft tec-t1-a<meta>`, completo, bases v3a y
v3b; borradores en `apps/cli/src/balance/drafts.ts:77-79`):

| Meta de Técnica  | B4                                 | Brecha B4   | E1 Peregrina | E1 Cernícala | E1 Caracara | Veredicto    |
| ---------------- | ---------------------------------- | ----------- | ------------ | ------------ | ----------- | ------------ |
| 400 ‰            | PASA, cota 68,0 % (Peregrina v3a)  | 7,4 / 4,9   | 91,1-92,0    | 72,1-72,6    | 74,4-75,2   | E1 FALLA     |
| 475 ‰            | PASA, cota 67,9 % (Caracara v3a)   | 7,4 / 4,3   | 87,8-90,2    | 74,6-74,7    | 74,3-74,5   | E1 FALLA     |
| 550 ‰ (`tec-t1`) | FRÁGIL, cota 65,0 % (Caracara v3b) | 9,6 / 9,7   | 87,4-89,5    | 74,8-75,7    | 72,5-73,4   | E1 FALLA     |
| 625 ‰            | FALLA, cota 59,8 % (Caracara v3b)  | 13,8 / 16,3 | 87,9-88,0    | 74,0-74,9    | 67,6-69,4   | B4, E1 FALLA |

(E1 en %, umbral 55-85; 1000 temporadas por Falconess y base. 700 y 850 ‰ en §4.5: B4 59,1 y 51,1.)

Ninguna meta pasa las dos. Las dos barandas tiran para lados opuestos:

- **Bajar la meta** da más Agilidad a las tres y arregla B4 (a 400 ‰ Caracara deja de ser la
  última), pero Peregrina, que es la que más rinde con la Agilidad, sube en E1 hasta el 92 %.
- **Subirla** hunde a Caracara en B4 (cada semana cambia un punto que vale 1 por uno que vale ½,
  §4.5) y Peregrina sigue en 87,9-88,0 % en E1 a 625 ‰ (a 700 y 850 ‰, E1 también falla, §4.5).

Con `tec-t1`, Peregrina nunca baja del 87,4 % en E1 en las metas medidas: lo que hay que mover es
su Exigente, y no se mueve con la política. La salida es la palanca de la regla 5 del flujo y de
ADR-0014, las metas de cada Falconess: `tp-premio-g2` (§5.1, la final Exigente de Peregrina contra la Némesis con piso 1000) y
`ux3-metas` (§5.5). La meta de la jugadora de referencia queda en 550 ‰.

## 5. Pares de entrenamiento y la falla del Coraje (2026-12-06)

Hoy entrenar Coraje (vuelo de riesgo) suma una falla fija de 120 ‰ a la curva
(`packages/sim/src/rulesets/v1/constants.ts:72`, `packages/sim/src/season/rules.ts:59-61`), toda
falla puede ser lesión (`rules.ts:63-66`) y cansa 30 en vez de 20: la atenta lo entrena 3 semanas y
falla el 13 %. Las perillas de temporada de borrador (`packages/sim/src/season/draft-knobs.ts`:
garra y terciarios) y cinco opciones (`apps/cli/src/balance/drafts.ts`), todas sobre `tec-t1`:

| Opción          | Pares                              | Coraje                                  | B4 (P / C / Ca)    | Brecha | E1 (P / C / Ca) | Falla Coraje |
| --------------- | ---------------------------------- | --------------------------------------- | ------------------ | ------ | --------------- | ------------ |
| `tec-t1` (base) | los de hoy                         | 120 ‰ fija                              | 77,8 / 77,3 / 68,2 | 9,7    | 88 / 75 / 73    | 13 %         |
| `tp-minimo`     | los de hoy                         | sin fija, cansa 25                      | 87 / 89 / 76       | 14,6   | 91 / 86 / 80    | 1 %          |
| `tp-espejo`     | Agi→Téc, Res→Cor, Téc→Res, Sim→Agi | Cor + Agi 200 + Téc 200                 | 68 / 71 / 62       | 10,6   | 91 / 60 / 64    | 1 %          |
| `tp-rueda`      | Agi→Téc→Int→Cor, Res→Agi           | Cor + Res 200                           | 62 / 65 / 54       | 13,4   | 91 / 57 / 56    | 0 %          |
| `tp-premio`     | los del Espejo                     | 60 ‰ fija, Cor 1400 + Agi 300 + Téc 300 | 81 / 83 / 69       | 15,7   | 89 / 78 / 73    | 7 %          |
| `tp-garra`      | los del Espejo                     | Espejo + garra 500                      | 69 / 72 / 61       | 11,2   | 91 / 61 / 65    | 1 %          |

(B4 y E1 en %, base v3a; la brecha es la peor de las dos bases.) Ninguna pasa B4 y E1: todas cargan
el desequilibrio de `tec-t1` (Peregrina arriba en E1, Caracara abajo en B4), que los pares no
arreglan. Lo que dicen:

- Sacar la falla fija sola (`tp-minimo`) infla todo: el Coraje deja de costar y la nota sube.
- Los pares del Espejo bajan la Técnica final (430) y suben el Simulador (13 semanas): a las tres
  les cuesta B4, menos a Peregrina en E1 (91), que es la que más Agilidad saca del Simulador.
- La garra casi no se ve con la atenta: descansa antes de fallar (falla 1 %); sirve a quien se
  arriesga, no a la política de referencia. Con la garra, E1 corta una temporada en 6000
  (`owner-level.ts:58`): escalar el Coraje cambia la falla de la semana. Antes de adoptarla,
  `advanceAtOwnerLevel` tiene que escalar sin el Coraje o aceptar ese caso.
- `tp-premio` es la que menos mueve respecto de la base y le da al Coraje un motivo: menos falla
  (7 %) y un entrenamiento que paga tres stats.

Siguiente paso: §5.1.

### 5.1 `tp-premio` con las metas de cada una (2026-12-06, luz verde del dueño)

El dueño eligió `tp-premio`. Lo que faltaba se corrige con las metas de cada Falconess (ADR-0014),
como parche del borrador (`goals` en `apps/cli/src/balance/drafts.ts`, `draftContent`): el
calendario de la v3 no cambia. Cada una defiende sus distancias (Peregrina Sprint y Milla, Cernícala
Milla y Media, Caracara Media y Larga, `packages/content/calendars/v3.json`).

| Borrador       | Caracara (Normal)                                      | Peregrina (Exigente)                  | B4 P / C / Ca | E1 P / C / Ca |
| -------------- | ------------------------------------------------------ | ------------------------------------- | ------------- | ------------- |
| `tp-premio`    | —                                                      | —                                     | 81 / 82 / 69  | 89 / 77 / 73  |
| `tp-premio-g1` | S36 y S46 `fieldPm` 950                                | S48 Némesis piso 1000                 | 81 / 82 / 81  | 88 / 77 / 73  |
| `tp-premio-g2` | S24, S36, S46 `fieldPm` 950; S46 Némesis excedente 300 | S48 Némesis piso 1000, excedente 1000 | 81 / 82 / 83  | 72 / 77 / 73  |
| `tp-premio-g3` | S24, S36, S46 `fieldPm` 900                            | S40 `fieldPm` 900; S48 piso 1050      | 81 / 82 / 90  | 86 / 77 / 73  |

(base v3a.) Las metas de una no mueven a las otras: Cernícala da igual en las cuatro. Barandas
completas de `tp-premio-g2` (`out/barandas/barandas-081e433-tp-premio-g2.md`): **PASA**; B4 cota
mínima 78,8 %, brecha 1,7 / 1,6; E1 entre 72,3 y 78,2 %; B5 margen 3,2 m; B6 0,99; B7 3,97 ms; B8 0
bytes; B1-B3 frágiles como en la v3. Es el candidato para la v4.

### 5.2 Moldeables, pero no extremas (medición, 2026-12-06)

El dueño: «armar una Peregrina para millas es viable, pero una para largas es muy difícil y hasta
contraproducente». Medición sobre `tp-premio`: cada Falconess juega una temporada con metas neutras
en una sola distancia (S12 puesto 6, S24 5, S36 4, S46 3, campo `fieldPm` 1100, pistas de esa
distancia), la atenta se arma para esa distancia, 500 temporadas × 2 bases, con sus letras reales y
con todas en B (`.work/tecnica/mold.ts`, local).

| Falconess           | Sprint | Milla  | Media  | Larga  |
| ------------------- | ------ | ------ | ------ | ------ |
| Peregrina (A A B C) | 45,0 % | 31,6 % | 28,1 % | 32,0 % |
| Cernícala (C B A B) | 23,8 % | 36,4 % | 23,7 % | 26,3 % |
| Caracara (C C B A)  | 52,6 % | 41,0 % | 30,3 % | 24,1 % |

(% de temporadas que pasan las cuatro metas.) Con todas las letras en B cada celda da lo mismo ± 3
puntos: hoy la letra no decide. Una letra vale ≈ 3 m por paso en una carrera a 450 (A +2,6 a +4,5 m,
C −2,5 a −4,3 m, E −8 a −13 m contra B; `.work/tecnica/letter-probe.ts`), cuando +100 de Agilidad
vale 26-57 m (B5): A contra C es ≈ +15 de Agilidad. La razón está en el motor: la letra solo cambia
3 % de un aspecto del vuelo por paso (`distancePm`, `packages/sim/src/rulesets/v3/constants.ts:703`;
`distanceLetterPm`, `packages/sim/src/race/flight.ts:109`). Caracara, la de la Larga, pasa más en el
Sprint que en la Larga; Peregrina, la del Sprint, pierde el Sprint contra Caracara. Lo que decide es
el total de stats y la letra de posición, no la distancia.

### 5.3 Letras como Umamusume (borrador `uma-letras`, 2026-12-06)

El dueño eligió la regla de Umamusume: la letra de distancia multiplica el término de Velocidad de la
velocidad objetivo solo en el tramo final y el sprint final (S..G 1,05 · 1,0 · 0,9 · 0,8 · 0,6 · 0,4
· 0,2 · 0,1, [uma.guide](https://uma.guide/guides/target-speed)). Acá: en la fase final (último
tercio, `packages/sim/src/race/geometry.ts:118`) la Agilidad del crucero se multiplica por el valor
de la letra al cuadrado relativo a B, porque las rivales están en B (`LETTERS_UMA`,
`packages/sim/src/race/letters.ts`); las letras de vuelo de la v3 quedan en 0 (`distancePm`). Con B
en 1000, un campo todo en B corre la v3 byte a byte (`letters.test.ts`).

Una letra a 450 contra B: A +8,7 a +14,9 m, C −8,1 a −15,5 m, E −33 a −68 m
(`.work/tecnica/letter-probe.ts`): una C vale ≈ −27 de Agilidad. Es un tercio de lo que vale en
Umamusume, donde la Velocidad solo cuenta en el tramo final: acá la Agilidad cuenta toda la
carrera.

Moldeables (mismo método que §5.2, % que pasa las cuatro metas):

| Falconess           | Sprint      | Milla       | Media       | Larga       |
| ------------------- | ----------- | ----------- | ----------- | ----------- |
| Peregrina (A A B C) | 57,4 (45,0) | 41,7 (31,6) | 28,1 (28,1) | 23,4 (32,0) |
| Cernícala (C B A B) | 18,2 (23,8) | 36,4 (36,4) | 30,1 (23,7) | 26,3 (26,3) |
| Caracara (C C B A)  | 37,7 (52,6) | 26,6 (41,0) | 30,3 (30,3) | 28,5 (24,1) |

(entre paréntesis, `tp-premio` sin la regla.) Dentro de cada distancia, la de la A pasa más que las
de B y C. Las distancias no se comparan entre sí: cada una tiene su campo y sus pistas. B4: 83,3 %
de cota mínima, brecha 2,0 (sube ≈ 5 puntos para las tres: sus metas son de su distancia A). E1:
Peregrina 71,7-71,8, Cernícala 83,0-83,6 (cerca de 85), Caracara 77,9-79,3; la Némesis copia las
letras del jugador (`packages/sim/src/race/field.ts:363`), así que en esas finales la letra se
anula.

### 5.4 Opción 2: la C cuesta lo que en Umamusume (`uma-letras-x3`, 2026-12-06)

Mismo tramo final, la diferencia con B × 3 (A 1700, C 370 ‰ de la Agilidad; D..G 150, 50, 10, 0,
elegidos para que sigan bajando). A 450 contra B: A +25 a +39 m, C −26 a −51 m (≈ −95 de Agilidad
en toda la carrera, el −21 % de Umamusume), E −40 a −83 m.

| Falconess           | Sprint | Milla | Media | Larga |
| ------------------- | ------ | ----- | ----- | ----- |
| Peregrina (A A B C) | 70,3   | 56,0  | 28,1  | 7,6   |
| Cernícala (C B A B) | 4,3    | 36,4  | 46,7  | 26,3  |
| Caracara (C C B A)  | 10,3   | 4,5   | 30,3  | 41,0  |

(% que pasa las cuatro metas, método de §5.2.) Una B es viable, una C casi no. B4 sube a 86,9 % de
cota (las metas de cada una son de su A); E1 sale de la franja: Cernícala 88,5-89,8, Caracara
84,8-85,7, Peregrina 67,9-68,8 (su final es contra la Némesis, que copia su letra). Con esta regla
las metas se calibran de nuevo.

### 5.5 Las metas de la opción 2 (`ux3-metas`, 2026-12-06)

Con la C cara, cada una gana más en sus A y la temporada se vuelve fácil. Las metas se recalibran
con su propia palanca (ADR-0014): un multiplicador del campo rival de todas sus metas
(`normalFieldScalePm` / `exigenteFieldScalePm`, `apps/cli/src/balance/drafts.ts:50-51`), medido
en una grilla de 1000 temporadas por base (`ux3-k1050/1100/1150`, `drafts.ts:172-186`):

| Campo × k               | 1,05               | 1,10                  | 1,15            |
| ----------------------- | ------------------ | --------------------- | --------------- |
| ≥ B Normal (P / C / Ca) | 82-84 / 82-84 / 80 | 70-71 / 70-71 / 64-67 | 52-54 / 56 / 49 |
| Exigente (C / Ca)       | 83-85 / 74-75      | 73-75 / 57-60         | 61 / 44-45      |

`ux3-metas` (`drafts.ts:189-197`) toma de cada una el punto medido más cerca del objetivo: Normal
× 1,05 las tres; Exigente × 1,10 Cernícala (× 1,05 quedaba pegada a 85) y × 1,05 Caracara (× 1,10
quedaba a 2 puntos del piso de 55). La Exigente de Peregrina no se toca: su final es la Némesis,
que copia su letra.

Barandas completas (`pnpm balance:barandas -- --draft ux3-metas`,
`out/barandas/barandas-f02e3d2-ux3-metas.md`): **PASA**, frágiles B1-B3 como en v3. B4 cota 76,9 %
(Caracara v3b), brecha 2,4 / 4,8; B5 margen 3,2 m; B6 0,99; B7 p95 3,73 ms; B8 0 bytes; E1
67,9-75,4 % (Peregrina 67,9-68,8, Cernícala 72,8-74,8, Caracara 73,6-75,4).

## 6. Lo que sigue

1. **Que se vea.** Cada conducta de la Técnica tiene que dejar un evento en el log («Salida
   limpia», «Curva limpia», «Aterrizaje limpio»), para que los carteles de la carrera la muestren.
   La salida ya lo tiene (2026-12-08): `cleanStart` (`packages/schema/src/race.ts:572`), una vez
   por corredora, solo con la perilla de salida prendida, así que v1-v3 no cambian. Falta el
   cartel que lo lea, y los eventos de «Curva limpia» y «Aterrizaje limpio».
2. **El ADR.** Agregar perillas al motor y cambiar el valor de las stats pide un ADR nuevo:
   ADR-0010 congela el motor y B5 dice que la Técnica es «situacional». Propuesta:
   `docs/decisions/ADR-0027-tecnica-que-ejecuta-v4.md` (nace una v4; decide el dueño).
3. **Inteligencia y Coraje**, con el mismo método: primero el techo, después las perillas.
   - Inteligencia: elegir la distancia de la picada (vale entre 17 % y 35 % de victorias para el
     Remate), elegir el vuelo que evita el aire sucio, tomar el rebufo. El ritmo medio de ±2,2 %
     (`physics.ts:364`) es velocidad escondida y es candidato a salir.
   - Coraje: recuperar parte de lo perdido cuando algo sale mal (un aterrizaje torcido, una caja,
     quedarse sin físico cerca de la meta) y un duelo visible en el remate. El cansancio del final
     (`physics.ts:266`) es una segunda Resistencia y es candidato a salir.
