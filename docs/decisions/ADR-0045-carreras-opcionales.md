# ADR-0045: Carreras opcionales

- Estado: aceptado (dueño, 2026-12-24, card «Sí a las seis» sobre el
  [plan de la tanda 3](https://claude.ai/artifact/K8dS8qGwWnvv49N1zWgvTJ)). El motor entró detrás de una marca
  (#234); con la pantalla, la ponen todas las temporadas nuevas de la web y del arnés (`withRepertoire`).
- Fecha: 2026-12-25
- Alcance: schema (una entrada, una marca y un campo del resultado), motor de temporada y constantes de la v5.
- Relacionadas: ADR-0011 §6 (el calendario que ya repartía la oferta), ADR-0042 (la marca del `start`), ADR-0010.

## Contexto

Casi todas las semanas son un toque: la temporada tiene de 4 a 6 carreras y nada más para elegir. Las carreras
opcionales están decididas desde octubre (`docs/design/temporada-v3.md` §T3), con sus números y el tope por
temporada. El calendario de la v5 ya trae cuántas semanas ofrece y la pista de cada mes, pero la temporada no las
usaba.

## Decisión

1. **La marca.** `optionalRaces: true` en el `start` prende la regla para esa temporada. Sin la marca no se ofrece
   ninguna carrera y no se mueve ningún sorteo, así que ninguna partida guardada cambia.
2. **La oferta.** 22 semanas con tres pistas cada una, de `calendars/v5.json`. Nunca la primera semana, la de una
   meta ni la anterior a una meta, y como mucho tres por mes. Sale de la semilla (`${seed}/offers`): se conoce
   desde el principio y nada de lo que haga la jugadora la cambia.
3. **Qué pistas.** La pista del mes ocupa un lugar en dos semanas de su mes (en una, los dos meses que quedan con
   una sola oferta). Las demás rotan por el catálogo. Una
   semana muestra como mucho una pista de sus mejores distancias (letra A o mejor), salvo que no haya otra.
4. **Las estrellas** salen de su letra en la distancia: A o mejor ★★★, B ★★, C o peor ★. En octubre lo decidían el
   bioma y su escuela; el bioma ya no existe (ADR-0007) y la letra de distancia ocupa su lugar.
5. **La entrada** `race:optional {courseId, position?}` gasta la semana. Se rechaza si la semana no ofrece esa
   pista o si está lesionada. Corre con la semilla de una meta de esa semana.
6. **El costo.** 15 de vigor. La tercera carrera seguida, contando las metas, cuesta 25 y le baja el ánimo la mitad
   de las veces; desde la cuarta, siempre.
7. **El premio** es una parte del tope, según el puesto: 100, 90, 80, 70, 60, 50, 45 y 40 %.

   | Estrellas | Puntos de habilidad al ganar | Rivales, contra las de una meta sin ajuste esa semana |
   | --------- | ---------------------------- | ----------------------------------------------------- |
   | ★         | 25                           | × 1,10                                                |
   | ★★        | 30                           | × 1,15                                                |
   | ★★★       | 40                           | × 1,20                                                |

   En Exigente, las rivales son además × 1,235 más fuertes: su nivel de referencia corre con stats × 1,2 (ADR-0012 §4). Dos stats al azar suben 66 cada uno al ganar, antes
   del rendimiento decreciente: unas dos semanas de entrenamiento de base. Las ocho primeras de la temporada
   pagan enteras y las siguientes el 60 %. Ganar sube el ánimo; del 6.º para atrás lo baja, como en una meta.
8. **Perderla no termina la temporada.** El resultado se guarda con las estrellas y los puntos que pagó, y cuenta
   en la nota igual que el de una meta.

## Por qué no los números de octubre

Octubre pedía rivales a −70, −50 y −30 puntos por stat, 50 en dos stats, diez carreras enteras y el resto a la
mitad, y × 1,25 desde la semana 25. Se calcularon con otro ruleset. En la v5 la jugadora de referencia gana el 97 %
de esas carreras y pasa del 97,5 al 98,5 % de las temporadas, contra 84 % sin correr: correr siempre conviene y la
decisión desaparece. Federico eligió los números medidos el 2026-12-25. Tres cosas cambiaron, medidas sobre cinco formas de jugar:

- **Rivales en proporción, no en puntos.** Restar puntos fijos deja la carrera regalada al principio y casi pareja
  al final. Un ‰ de la curva pesa igual toda la temporada.
- **El último puesto cobra 40 % y no 15 %.** Con la tabla vieja, ganar llevaba a ganar más y perder, a perder más:
  un 5 % de premio movía 10 puntos de temporadas pasadas.
- **El premio se carga al principio** (ocho enteras, sin el × 1,25 tardío): acerca a quien corre dos por mes a quien
  corre una.

## La medida

Porcentaje de temporadas que pasan todas las metas: media de las cinco Falconess, 160 temporadas por Falconess y
celda, en las dos bases de semillas, con los números de Coraje e Inteligencia de ADR-0044 puestos. En Exigente las
carreras corren al nivel del dueño (stats × 1,2, ADR-0012 §4), también las opcionales. `gana` es el porcentaje de
opcionales ganadas y `A` las temporadas de Normal con nota A o mejor (v3a / v3b).

| Forma de jugar          | Normal      | A           | Gana    | Exigente    | Gana    |
| ----------------------- | ----------- | ----------- | ------- | ----------- | ------- |
| Nunca corre             | 86,8 / 86,4 | 72,6 / 72,0 | –       | 79,6 / 80,9 | –       |
| Una por mes             | 89,8 / 87,9 | 85,8 / 83,0 | 54 / 54 | 83,4 / 82,9 | 52 / 55 |
| Hasta dos por mes       | 86,2 / 85,1 | 85,0 / 84,1 | 64 / 64 | 77,2 / 78,1 | 63 / 62 |
| Solo las que cree ganar | 88,5 / 89,8 | 77,1 / 78,0 | 54 / 56 | 82,6 / 83,5 | 72 / 72 |
| Todas                   | 81,2 / 82,9 | 80,0 / 82,2 | 62 / 63 | 72,5 / 72,6 | 61 / 61 |

Ninguna forma razonable queda a más de 4 puntos de no correr, y correr todas pierde. Lo que correr sí da es mejor
nota: 11 a 13 puntos más de temporadas con A, por los puntos de habilidad y las stats.

## Lo que queda abierto

- El premio está en un filo: con 72 en vez de 66 por stat, correr siempre alcanza a no correr.
- Se vuelve a medir con `pnpm exec tsx apps/cli/src/race-plan-report.ts` (ayuda en su encabezado).
- La media esconde a cada Falconess: a Peregrina correr le suma 13 a 17 puntos en Exigente y Normal, y a Cernícala y
  Eleonora correr dos o más por mes les resta hasta 16. Si hace falta emparejarlas, es con sus propias metas
  (ADR-0014).
- **Correr sin vigor sale gratis.** El vigor topa en 0 y la carrera no lo lee, así que una jugadora agotada corre sin
  pagar. No rinde: es lo que hace «correr siempre», la peor de las formas medidas. Si se quiere un castigo, es una
  regla nueva.
- Las cuadrillas, que en octubre podían sumar hasta 50 % de puntos, no entran en esta versión.

## Consecuencias

- Ninguna partida guardada cambia: una temporada a medio jugar no lleva la marca y se repite igual, sin carreras
  opcionales. Las nuevas la llevan en su `start`, y con eso cambia la suerte de sus cajas negras. Las barandas
  completas dan los mismos números con la marca puesta: su jugadora no corre opcionales.
