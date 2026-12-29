# Las cinco mesas del PvP

¿Las decisiones de crianza cambian quién gana? **Sí.** Con el mismo entrenamiento gastado de otra
manera, una Peregrina gana todas las carreras de una pista y ninguna de otra. La herencia también
pesa, sobre todo en la media y la larga.

Medido el 26/12/2026 con la v5 y los stats de entonces, 1000 carreras por mesa y pista. El script,
`pnpm exec tsx apps/web/scripts/pvp-tables.ts` (`a`, `b`, `c`, `e`, `suerte` o `amplio` para una sola), usa los stats nuevos desde
ADR-0049: repite las tablas de «Con los stats nuevos». Las crianzas están en `apps/web/src/gm/pvp/examples.ts`.

## Cómo leer las tablas

- Cada celda es: victorias (intervalo de Wilson del 95 %) · metros contra la media de la carrera.
- Con ocho iguales, a cada una le toca el 12,5 %.
- Las ocho rotan de carril, así ninguno favorece a nadie.
- Todas gastan 2800 puntos de entrenamiento, cerca de lo que deja una temporada completa. Las cajas
  suman aparte y son de 3★.

## (a) y (d): ocho Peregrinas en tres distancias

| Falconess      | Sprint (1200 m)                        | Pista de saltos (2000 m)             | Travesía (3000 m)                     |
| -------------- | -------------------------------------- | ------------------------------------ | ------------------------------------- |
| De manual      | 0,0 % (0,0 a 0,4) · +3,5 ± 0,8 m       | 60,9 % (57,8 a 63,9) · +51,3 ± 1,0 m | 44,8 % (41,7 a 47,9) · +120,9 ± 1,8 m |
| Velocista      | 0,0 % (0,0 a 0,4) · -2,1 ± 0,8 m       | 24,9 % (22,3 a 27,7) · +39,5 ± 1,0 m | 0,0 % (0,0 a 0,4) · -36,7 ± 1,8 m     |
| Fondista       | 0,0 % (0,0 a 0,4) · -4,8 ± 0,8 m       | 3,8 % (2,8 a 5,2) · +19,4 ± 1,0 m    | 3,2 % (2,3 a 4,5) · +82,3 ± 1,5 m     |
| Técnica        | 0,0 % (0,0 a 0,4) · -7,5 ± 0,9 m       | 0,0 % (0,0 a 0,4) · -10,8 ± 1,2 m    | 0,0 % (0,0 a 0,4) · -87,2 ± 2,4 m     |
| Coraje         | 0,0 % (0,0 a 0,4) · -39,4 ± 1,0 m      | 0,0 % (0,0 a 0,4) · -48,4 ± 0,9 m    | 0,0 % (0,0 a 0,4) · -110,6 ± 2,1 m    |
| Cabeza         | 0,0 % (0,0 a 0,4) · -37,6 ± 1,2 m      | 0,0 % (0,0 a 0,4) · -70,6 ± 1,5 m    | 0,0 % (0,0 a 0,4) · -93,0 ± 2,4 m     |
| Punta veloz    | 100,0 % (99,6 a 100,0) · +68,0 ± 0,7 m | 0,2 % (0,1 a 0,7) · -3,8 ± 0,9 m     | 0,0 % (0,0 a 0,4) · -2,7 ± 1,8 m      |
| Punta de fondo | 0,0 % (0,0 a 0,4) · +19,8 ± 0,8 m      | 10,2 % (8,5 a 12,2) · +23,3 ± 1,2 m  | 52,0 % (48,9 a 55,1) · +127,0 ± 1,9 m |

Lo que se ve:

- **No gana siempre la misma.** Punta veloz gana todas las del Sprint y ninguna de la Travesía.
- **La Resistencia hace lo que se buscaba, entre las Puntas.** Punta de fondo pierde en la corta y es
  la que más gana en la larga. Tiene 210 puntos más de Resistencia que Punta veloz, sacados
  de las otras stats, y una caja de Resistencia en vez de Agilidad.
- **En Remate no alcanza.** Fondista (800 de Resistencia) mejora con la distancia, pero en la larga
  sale segunda o tercera y gana el 3 %.
- **Coraje, Inteligencia y Técnica como plan principal no ganan en ninguna pista.** Son tres crianzas
  que nadie elegiría para competir.
- **El Sprint está resuelto:** 100 % para una sola crianza no deja lugar a la sorpresa.

Con otra suerte de herencia (20 sorteos de 40 carreras) se mantiene: Punta veloz gana 20 de 20 mesas
en el Sprint. En la Travesía se reparten De manual (13) y Punta de fondo (7): ahí las dos están cerca,
y cuál va primera depende de la suerte.

## (b) Peregrina, Cernícala y Caracara mezcladas

Tres Peregrinas, tres Cernícalas y dos Caracaras, cada una criada para su posición.

| Falconess | Sprint (1200 m)                      | Pista de saltos (2000 m)             | Travesía (3000 m)                    |
| --------- | ------------------------------------ | ------------------------------------ | ------------------------------------ |
| Peregrina | 15,8 % (13,7 a 18,2) · +9,1 ± 1,2 m  | 0,2 % (0,1 a 0,7) · -22,0 ± 1,2 m    | 0,2 % (0,1 a 0,7) · -39,4 ± 2,7 m    |
| Cernícala | 14,7 % (12,6 a 17,0) · -11,5 ± 2,6 m | 33,4 % (30,5 a 36,4) · +26,3 ± 1,7 m | 1,5 % (0,9 a 2,5) · -17,4 ± 3,3 m    |
| Caracara  | 3,1 % (2,2 a 4,4) · +2,1 ± 1,1 m     | 1,3 % (0,8 a 2,2) · -5,3 ± 1,0 m     | 46,9 % (43,8 a 50,0) · +88,0 ± 3,3 m |
| Peregrina | 14,6 % (12,5 a 16,9) · +9,7 ± 1,1 m  | 0,5 % (0,2 a 1,2) · -23,3 ± 1,2 m    | 0,0 % (0,0 a 0,4) · -42,2 ± 2,7 m    |
| Cernícala | 16,2 % (14,0 a 18,6) · -11,9 ± 2,6 m | 30,5 % (27,7 a 33,4) · +26,3 ± 1,7 m | 2,4 % (1,6 a 3,5) · -18,3 ± 3,3 m    |
| Caracara  | 3,6 % (2,7 a 5,0) · +2,0 ± 1,1 m     | 0,9 % (0,5 a 1,7) · -5,5 ± 1,0 m     | 47,4 % (44,3 a 50,5) · +88,1 ± 3,3 m |
| Peregrina | 16,9 % (14,7 a 19,3) · +9,3 ± 1,3 m  | 0,2 % (0,1 a 0,7) · -22,9 ± 1,3 m    | 0,0 % (0,0 a 0,4) · -41,0 ± 2,7 m    |
| Cernícala | 15,0 % (13,0 a 17,4) · -8,8 ± 2,4 m  | 33,0 % (30,2 a 36,0) · +26,3 ± 1,7 m | 1,6 % (1,0 a 2,6) · -18,0 ± 3,3 m    |

Cada una tiene su distancia: Cernícala la media y Caracara la larga. En el Sprint, Peregrina y
Cernícala ganan parecido.

## (c) El control: ocho copias

| Falconess | Sprint (1200 m)                     | Pista de saltos (2000 m)            | Travesía (3000 m)                   |
| --------- | ----------------------------------- | ----------------------------------- | ----------------------------------- |
| De manual | 12,1 % (10,2 a 14,3) · -2,0 ± 3,0 m | 11,9 % (10,0 a 14,1) · +1,5 ± 2,1 m | 12,1 % (10,2 a 14,3) · +0,9 ± 3,1 m |
| De manual | 13,0 % (11,1 a 15,2) · +0,1 ± 3,0 m | 12,7 % (10,8 a 14,9) · +0,0 ± 2,1 m | 12,1 % (10,2 a 14,3) · -0,1 ± 3,1 m |
| De manual | 12,4 % (10,5 a 14,6) · +0,9 ± 2,9 m | 14,7 % (12,6 a 17,0) · +1,2 ± 2,1 m | 14,5 % (12,5 a 16,8) · +1,9 ± 3,1 m |
| De manual | 13,3 % (11,3 a 15,5) · +0,1 ± 2,9 m | 14,3 % (12,3 a 16,6) · +0,5 ± 2,1 m | 14,1 % (12,1 a 16,4) · +1,1 ± 3,1 m |
| De manual | 11,2 % (9,4 a 13,3) · -0,2 ± 2,9 m  | 11,3 % (9,5 a 13,4) · +0,3 ± 2,1 m  | 12,5 % (10,6 a 14,7) · +0,6 ± 3,0 m |
| De manual | 11,1 % (9,3 a 13,2) · -0,0 ± 3,0 m  | 12,1 % (10,2 a 14,3) · -0,6 ± 2,1 m | 13,4 % (11,4 a 15,7) · -0,5 ± 3,2 m |
| De manual | 14,0 % (12,0 a 16,3) · +1,3 ± 2,9 m | 11,6 % (9,8 a 13,7) · -1,1 ± 2,0 m  | 10,6 % (8,8 a 12,7) · -1,7 ± 3,1 m  |
| De manual | 12,9 % (11,0 a 15,1) · -0,1 ± 3,0 m | 11,4 % (9,6 a 13,5) · -1,7 ± 2,1 m  | 10,7 % (8,9 a 12,8) · -2,3 ± 3,1 m  |

Van todas del 10,6 al 14,7 %. De los 24 intervalos, uno deja afuera el 12,5 % por una décima, lo
esperable por azar. Las diferencias de (a) no son ruido.

## (e) El peso de la herencia sola

La misma Peregrina, con el mismo entrenamiento, contra siete rivales con cajas de 2★. Corre las
mismas semillas dos veces: con cajas de Agilidad de 3★ y de 1★. Son 42 sorteos de herencia por
24 carreras.

| Pista           | Gana con 3★ | Gana con 1★ | Diferencia en victorias | Diferencia en metros |
| --------------- | ----------- | ----------- | ----------------------- | -------------------- |
| Sprint          | 17,3 %      | 10,5 %      | +6,7 ± 3,2 puntos       | +4,2 ± 3,5 m         |
| Pista de saltos | 30,5 %      | 1,1 %       | +29,4 ± 2,9 puntos      | +53,2 ± 2,5 m        |
| Travesía        | 29,8 %      | 0,4 %       | +29,4 ± 2,9 puntos      | +102,8 ± 4,1 m       |

Las cajas de 3★ dejan en promedio 312 puntos de Agilidad y las de 1★, 91. **En la media y la larga,
con cajas de 1★ casi no se gana.** Para un PvP esto importa: quien juega hace más tiempo llega con
mejores cajas y con ventaja.

## Lo que esta medida no dice

- Son ocho crianzas elegidas a mano, no todas las posibles. Puede haber una mejor en las tres pistas.
- La primera Fondista (700 de Agilidad, 900 de Resistencia) salía última o cerca en todas, y no había
  dos Puntas. Se cambiaron después de probarlas, para comparar crianzas que alguien elegiría.
- (e) mide solo cajas de Agilidad. Las habilidades y únicas heredadas quedaron afuera.
- Ánimo parejo y alas de cabecera para todas.

## Con los stats nuevos

Medido el 27/12/2026 (ADR-0046): las mismas ocho crianzas, con 2100 puntos de entrenamiento repartidos en
la misma proporción y cajas de 14 puntos por estrella en vez de 20. Desde ADR-0049 el
juego empieza así toda temporada, y el script y el creador también: las tablas de arriba son de antes.

Quién gana en (a), 1000 carreras por pista:

| Falconess      | Sprint | Pista de saltos | Travesía |
| -------------- | ------ | --------------- | -------- |
| De manual      | 0,0 %  | 24,7 %          | 59,8 %   |
| Velocista      | 0,0 %  | 67,3 %          | 2,1 %    |
| Fondista       | 0,0 %  | 3,1 %           | 15,7 %   |
| Técnica        | 0,1 %  | 0,1 %           | 0,0 %    |
| Coraje         | 0,0 %  | 0,0 %           | 0,0 %    |
| Cabeza         | 0,0 %  | 0,0 %           | 0,0 %    |
| Punta veloz    | 99,9 % | 0,0 %           | 0,5 %    |
| Punta de fondo | 0,0 %  | 4,8 %           | 21,9 %   |
- **Sigue sin ganar siempre la misma,** y ahora cada pista tiene otra ganadora: Punta veloz, Velocista y De manual.
- **El Sprint sigue resuelto** por una sola crianza, y Coraje, Técnica y Cabeza siguen sin ganar. Bajar los stats no
  arregla eso.
- **La herencia pesa parecido:** las cajas de 3★ dan 231 puntos en vez de 312 y suman 14,5 puntos de victoria en el
  Sprint (antes 6,7), 24,7 en la de saltos (29,4) y 27,8 en la Travesía (29,4).

El reparto es proporcional, no el de una temporada jugada: con el freno de arriba, a quien persigue un solo stat le
cuesta más llegar a esa forma.

## Muchas habilidades (ADR-0054, encendido con ADR-0055)

Medido el 29/12/2026. La misma Peregrina «De manual», con las mismas stats, dos copias con 6 habilidades, dos con 9, dos
con 12 y dos con 15, todas de las que se activan en Remate. 1000 carreras por fila. Cada celda es lo que ganan las dos
copias juntas (parejo: 25 %) y sus metros contra la media.

| Pista           | Repertorio amplio | 6                | 9               | 12              | 15              |
| --------------- | ----------------- | ---------------- | --------------- | --------------- | --------------- |
| Sprint          | No                | 6,4 % · -7,2 m   | 31,2 % · +2,2 m | 28,5 % · +1,8 m | 33,9 % · +3,2 m |
| Sprint          | Sí                | 0,9 % · -12,6 m  | 14,7 % · +0,3 m | 28,8 % · +3,9 m | 55,6 % · +8,3 m |
| Pista de saltos | No                | 12,6 % · -13,1 m | 28,0 % · +3,2 m | 29,4 % · +4,4 m | 30,0 % · +5,5 m |
| Pista de saltos | Sí                | 8,0 % · -20,2 m  | 24,9 % · +3,7 m | 31,8 % · +7,1 m | 35,3 % · +9,4 m |
| Travesía        | No                | 22,5 % · -3,5 m  | 23,4 % · -1,6 m | 28,4 % · +2,5 m | 25,7 % · +2,6 m |
| Travesía        | Sí                | 16,1 % · -9,0 m  | 26,2 % · +1,2 m | 29,9 % · +4,5 m | 27,8 % · +3,3 m |

- **Entre iguales, juntar habilidades pasa a decidir el Sprint** y pesa menos cuanto más larga es la carrera.
- **La crianza sigue pesando más:** en el Sprint, «Punta veloz» le saca 65 metros a «De manual» en la tabla (a), y las
  12 habilidades le sacan 17 a las 6.
