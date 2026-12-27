# ADR-0051: Eventos cortos

- Estado: aceptado (dueño, 2026-12-24, card «Sí a las seis» sobre el
  [plan de la tanda 3](https://claude.ai/artifact/K8dS8qGwWnvv49N1zWgvTJ), punto 4; textos aprobados el 2026-12-27).
  Entra apagado: ninguna temporada lleva todavía la marca y ningún evento la pide.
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

## Lo que queda para el PR del contenido

- Los diez eventos, con los efectos recalculados para los stats de ADR-0046.
- Los de cuadrillas piden vínculo con la suya, y con ADR-0047 solo crece el de las dos compañeras. En una temporada salen
  entonces los de tu par, y elegir compañeras elige también sus historias.
- La medida (B1-B8, E1) y el encendido en la web y en el arnés.
