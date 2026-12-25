# ADR-0044: Coraje empuja en el final e Inteligencia en el medio

- Estado: aceptado (dueño, 2026-12-24, card «Sí a las seis» sobre el
  [plan de la tanda 3](https://claude.ai/artifact/K8dS8qGwWnvv49N1zWgvTJ)). La regla queda apagada: los
  números van en otro PR, con el reporte de las barandas.
- Fecha: 2026-12-24
- Alcance: schema (un evento del registro), motor de carrera y perillas de la v5 (`packages/sim`), docs.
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
   su `overMax`. Ningún ruleset las trae todavía, así que ninguna carrera cambia.
6. El registro lleva un evento nuevo, `statPush`, cuando empieza la fase de la corredora: qué stat empuja y
   cuántos ‰. Sale una vez por stat y solo si su ‰ es mayor que cero. No mira el físico: una que ya está agotada
   también lo registra, y la vista que lo muestre tiene que mirar `hpEmpty`. La web lo
   muestra como un cartel corto al empezar la fase, y ahí la agotada no lo lleva.

## Lo que se descartó

- **Que empujen con una rival cerca** (rebufo en el medio, duelo en el final): dejaba a la Punta afuera.
- **Que cuente el valor entero y no lo que pasa de la media:** la Resistencia pasaba a valer 6 m más que la
  Agilidad en una pista, y B5 falla.

## Consecuencias

- Con las perillas en 300 ‰ (Coraje) y 150 ‰ (Inteligencia) en las cuatro posiciones, el prototipo dio 13,1 m y
  9,0 m por +100, y la Agilidad siguió arriba en todas las pistas. Son el punto de partida del PR de los números.
- Falta otra palanca para el Coraje. En ese prototipo, la temporada que lo entrena mucho pasaba de 68 a 72 % de
  metas, y la de referencia de 81 a 85. El PR de los números la busca y mide.
- Encenderlas cambia las carreras de la v5 y puede cortar una temporada a medio jugar: se le avisa al dueño antes
  de ese merge.
