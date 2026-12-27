# ADR-0051: Eventos cortos

- Estado: aceptado (dueño, 2026-12-24, card «Sí a las seis» sobre el
  [plan de la tanda 3](https://claude.ai/artifact/K8dS8qGwWnvv49N1zWgvTJ), punto 4; textos aprobados el 2026-12-27).
  Encendido en toda temporada nueva; las que ya estaban a medio jugar siguen sin eventos.
- Fecha: 2026-12-27
- Alcance: schema (una marca del `start` y del estado, dos campos del evento), eventos de la temporada y el celular.
- Relacionadas: ADR-0006 D8 (los eventos), ADR-0042 (las marcas del `start`), ADR-0047 (las dos compañeras).

## Contexto

La v5 no tiene eventos desde que se pausaron en la v3. El plan pide unos diez, cortos, con dos opciones y primero de
las cuadrillas. Hoy un evento nuevo de la v5 saldría también en las temporadas a medio jugar, que se repiten desde sus
entradas: quedaría esperando una respuesta que la partida no tiene, y no se podría abrir.

Los textos aprobados terminan cada opción con un cierre. El juego solo tiene texto de resultado en las opciones con azar,
y en el celular no se lee en ningún lado.

## Decisión

1. **La marca.** `shortEvents: true` en el `start`, y `short: true` en el evento. Un evento corto se descarta antes de
   cualquier sorteo si la temporada no lleva la marca, así que ninguna partida guardada cambia.
2. **El cierre.** `resultKey` en la opción: queda en el registro después del texto del evento.
3. **Dónde se lee.** En el celular, apenas se elige y antes de los efectos de la semana, en el mismo cuadro del evento.
   Trae también lo que se movieron sus stats y su vigor, que no se muestran en otro lado. Sale del registro, no de lo que
   prometía la opción: una stat en su tope sube menos.
4. **Nunca en la semana en que una meta termina la temporada.** No habría nada después del evento.
5. **Después de una carrera, también de una opcional,** el evento espera y la temporada sigue desde ahí.

## Los diez eventos

Cada uno sale como mucho una vez por temporada. Los de cuadrilla piden vínculo con la suya (10 el primero, 40 el
segundo), y con ADR-0047 solo crece el de las dos compañeras: en una temporada salen los de tu par, así que elegir
compañeras elige también sus historias. Las semanas están repartidas para que no caigan todos juntos, porque con
`eventChance` en 600 ‰ un evento sale casi apenas se habilita.

| Evento                                 | Semanas | Opción 1               | Opción 2              |
| -------------------------------------- | ------- | ---------------------- | --------------------- |
| Kōryū, el cronómetro                   | 6 a 14  | INT +5, vínculo +5     | AGI +6, vigor −10     |
| Kōryū, la orquesta                     | 24 a 32 | vigor +15              | AGI +5, vínculo +5    |
| Altair, dos preguntas                  | 8 a 16  | INT +6, vigor −10      | vigor +10, vínculo +5 |
| Altair, sin datos                      | 28 a 36 | TÉC +5                 | INT +3, vínculo +10   |
| Boneyard, el tornillo                  | 6 a 14  | TÉC +5, vínculo +5     | COR +6, vigor −10     |
| Boneyard, la mesa del sábado           | 26 a 34 | vigor +10, vínculo +10 | COR +5                |
| Steinhaus, dos kilos                   | 8 a 16  | RES +6, vigor −10      | INT +3, vínculo +10   |
| Steinhaus, el cartel                   | 30 a 38 | vigor +20              | RES +5, vínculo +5    |
| La pizarra, tras una carrera sin podio | 1 a 47  | vigor +15              | COR +5                |
| Alas de cartón                         | 17 a 23 | TÉC +5                 | vigor +15             |

**Por qué son chicos y ninguno mueve el ánimo.** Con los efectos propuestos junto a los textos, llevados a los stats de
ADR-0046 (+7 y +10, y ánimo +1 en dos opciones), Exigente pasaba de 75-83 % a 82-90 %, y el tope de E1 es 85. Medido por
partes, con 600 temporadas por Falconess: sin el ánimo baja de 2 a 6 puntos; el vigor y el vínculo no mueven nada que se
note. Con los números de la tabla y todo encendido, las barandas completas pasan y E1 da de 77,0 a 84,6 %: entra, pero Alcotana queda cerca del tope.

## Encendido

La web pone la marca en toda temporada nueva que lleva los stats de ADR-0046, y el arnés mide siempre con ella
(`balance/new-numbers.ts`). Salen unos 4,7 eventos por temporada. Barandas completas con todo encendido: B1 a B8 pasan
(B4, cota mínima 81,9 %; frágiles B1 y B3, como sin eventos) y E1 pasa frágil, de 77,0 a 84,6 %. Un evento nuevo, o uno
que suba el ánimo, pide medir E1 otra vez.
