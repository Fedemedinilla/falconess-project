# ADR-0044: Coraje empuja en el final e Inteligencia en el medio

- Estado: aceptado (dueño, 2026-12-24, card «Sí a las seis» sobre el
  [plan de la tanda 3](https://claude.ai/artifact/K8dS8qGwWnvv49N1zWgvTJ)). La regla entró
  apagada (#231) y el punto 7 la enciende en la v5.
- Fecha: 2026-12-24
- Alcance: schema (un evento del registro), motor de carrera y perillas de la v5 (`packages/sim`),
  metas de Exigente de la v5 (`packages/content/calendars/v5.json`), docs.
- Relacionadas: ADR-0029 §P4 (la Técnica en el remate, la misma forma), ADR-0010 (las barandas).

## Contexto

En la v5, +100 de Inteligencia vale 2,8 m y +100 de Coraje 2,2 m, contra 30,4 de la Agilidad, 14,1 de la
Resistencia y 13,2 de la Técnica (nivel 450, media de las nueve pistas). Entrenarlas es perder la semana. La
regla de `docs/design/stats-con-verbo.md` §2 pide que cada stat valga cerca de la mitad de la Agilidad y que
se vea en la carrera.

## Decisión

1. El crucero de la final gana `fl(pm[posición] × clamp(Coraje − media, 0, overMax), 1000)` ‰, y el del medio lo
   mismo con la Inteligencia. `media` es la media entera de sus cinco stats. Vale en tierra y en el aire.
2. Una stat por debajo de su media no resta nada. Es la diferencia con la Técnica de ADR-0029 §P4, que sí resta.
3. En la final se suma al ‰ de la Técnica y se aplica una sola vez.
4. Quien se quedó sin físico corre a su velocidad de agotada, y ahí el empuje no llega.
5. Las perillas son dos, `positions.courageFinal` y `positions.intelMiddle`, cada una con un `pm` por posición y
   su `overMax`. La v1 a la v4 no las traen, así que sus carreras no cambian.
6. El registro lleva un evento nuevo, `statPush`, cuando empieza la fase de la corredora: qué stat empuja y
   cuántos ‰. Sale una vez por stat y solo si su ‰ es mayor que cero. No mira el físico: una que ya está agotada
   también lo registra, y la vista que lo muestre tiene que mirar `hpEmpty`. La web lo
   muestra como un cartel corto al empezar la fase, y ahí la agotada no lo lleva.

7. **Los números de la v5** (2026-12-25):

   | Perilla                    | Antes      | Ahora                                         |
   | -------------------------- | ---------- | --------------------------------------------- |
   | `positions.courageFinal`   | ninguna    | 300 ‰ en las cuatro posiciones, `overMax` 400 |
   | `positions.intelMiddle`    | ninguna    | 150 ‰ en las cuatro posiciones, `overMax` 400 |
   | `season.riskFlightCourage` | 1400 ‰     | 1800 ‰                                        |
   | `season.riskFlightAgility` | 300 ‰      | 450 ‰                                         |
   | `exigenteGoals`, `fieldPm` | 850 a 1100 | × 1,14 en toda meta anterior a la final (T48) |

   El vuelo de riesgo es la palanca que le faltaba al Coraje. Con 1400 y 300, una temporada que lo entrena mucho
   pasa el 66 % de las metas en Normal, contra 84 de la de referencia; con 1800 y 450 pasa entre 78 y 82, y la de
   referencia no se mueve. Llevar el Coraje a 400 ‰ no cambia nada (66).

   La regla sola deja fácil a Exigente: E1 sube a 84-91 % y su techo es 85. Por eso el campo de las metas de
   antes de la final crece un 14 %. Donde la meta no traía `fieldPm` se escribe 1140. Las finales y Normal
   quedan igual.

   Con todo junto pasan las ocho barandas y E1, en las dos bases: B4 da 82,9-88,8 %, E1 75,1-83,9 % y el margen
   mínimo de la Agilidad en B5, 1,8 m. B1, B3 y E1 quedan frágiles (B1 y B3 ya lo eran).

## Lo que se descartó

- **Que empujen con una rival cerca** (rebufo en el medio, duelo en el final): dejaba a la Punta afuera.
- **Que cuente el valor entero y no lo que pasa de la media:** la Resistencia pasaba a valer 6 m más que la
  Agilidad en una pista, y B5 falla.

## Consecuencias

- Lo que vale +100 de cada stat, en metros (media de las nueve pistas):

  | Nivel | Agilidad | Resistencia | Técnica | Coraje | Inteligencia |
  | ----- | -------- | ----------- | ------- | ------ | ------------ |
  | 300   | 30,6     | 16,9        | 17,0    | 11,6   | 10,0         |
  | 450   | 29,9     | 14,0        | 13,0    | 13,3   | 8,9          |
  | 600   | 28,9     | 2,4         | 9,9     | 14,6   | 9,4          |
  | 750   | 29,9     | −1,0        | 7,6     | 14,4   | 9,7          |

- **Corta temporadas v5 a medio jugar.** Una partida guardada se repite con los números nuevos, y si pierde una
  meta que había pasado o no le alcanzan los puntos de una compra ya hecha, no se abre (ADR-0041). Con la
  jugadora de referencia, 60 temporadas por Falconess y dificultad:

  | Dificultad | Guardada en la semana 24 | Guardada en la semana 40 |
  | ---------- | ------------------------ | ------------------------ |
  | Normal     | 4 %                      | 7 %                      |
  | Exigente   | 28 %                     | 50 %                     |

  La jugadora de referencia gasta sus puntos apenas puede. Quien guarda puntos tiene más margen. Las cajas ya
  guardadas no cambian.
- De las 13 temporadas v5 grabadas en `packages/sim/src/season/__fixtures__/`, dos dejaron de repetirse (Primilla y
  Caracara, en Exigente). Se volvieron a grabar con una y dos compras menos; las otras 11, con sus mismas
  entradas.
- Los doce golden de la v5 y el digest de `v5-digest.test.ts` se regrabaron: el ritmo del medio y de la final
  cambia en toda corredora con Inteligencia o Coraje sobre su media, y con él su reserva para la final.
- Cinco puntos más de Agilidad suben 1 la media propia y le sacan 1 al exceso de Coraje y de Inteligencia: en un
  par medido, +2 de Agilidad cuesta una milésima de segundo. Es el caso de ADR-0038 con la picada, el aire y la
  Técnica del final, y se trata igual: P3 (a) corre estricta con los dos empujes apagados (33 000 pares), y con la
  regla prendida ni más Agilidad ni más Resistencia cuestan más del 1 % (98 000 pares).
- **Nota de cambio para el jugador:** «El Coraje empuja en el final y la Inteligencia en el medio. El vuelo de
  riesgo enseña más. En Exigente, las rivales de las metas anteriores a la final son más fuertes.»
