# ADR-0041: El crecimiento de una Falconess puede tener su versión en un solo ruleset

- Estado: aceptado (dueño, 2026-12-22, card «En el calendario de la v5»).
- Fecha: 2026-12-22
- Alcance: schema (`packages/schema/src/calendar.ts`, `packages/schema/src/falconess.ts`), content
  (`packages/content/calendars/v5.json`), docs. El motor no cambia.
- Relacionadas: ADR-0014 (las metas de cada Falconess), ADR-0032 (una pista con versión por ruleset),
  ADR-0037 (la pasiva por ruleset).

## Contexto

El dueño eligió el 2026-12-21 que Eleonora crezca Resistencia 0,2 y Agilidad 0,1; hoy crece Resistencia
0,1. `growth` vive en su ficha, que leen los cinco rulesets (`packages/sim/src/season/training.ts:53`).
Cambiarla ahí haría que sus partidas v1 a v4 guardadas se repitan distinto. Es el hallazgo M1 de
`docs/auditorias/2026-12-22-motor.md`.

## Decisión

1. El calendario de un ruleset puede traer `growth`: por id de Falconess, las cinco stats enteras y con el
   mismo tope de la ficha (0,3). `withCalendar` lo pone en lugar del de ella. Quien no figura conserva el
   suyo, y un id desconocido es un error de contenido.
2. `calendars/v5.json` le da a Eleonora Agilidad 0,1 y Resistencia 0,2. Su ficha no cambia, así que la v1 a
   la v4 siguen igual.
3. Con más stats sus metas quedaban fáciles, así que se sube el campo de esas metas (ADR-0014): 50 ‰ en las
   cuatro de Normal, y la final Exigente de 1260 a 1330.

## Consecuencias

Temporadas v5 de Eleonora con la jugadora de referencia, en las dos bases de semillas (1000 por base; «solo el crecimiento», 500):

| Medida                         | Antes         | Solo el crecimiento | Con las metas nuevas |
| ------------------------------ | ------------- | ------------------- | -------------------- |
| Normal, nota B o mejor (B4)    | 79,9 y 79,1 % | 91,4 y 90,8 %       | 81,6 y 81,0 %        |
| Exigente, todas las metas (E1) | 77,8 y 78,0 % | 90,0 y 85,6 %       | 78,6 y 76,8 %        |
- Una partida v5 de Eleonora a medio jugar se repite con el crecimiento y las metas nuevas, y puede no
  abrirse: si con las metas nuevas gana menos puntos, una compra de habilidades ya no le alcanza, y si pierde
  una meta, la temporada termina antes. Le pasa al 5 % de las guardadas en la semana 20 y al 9 % de las de la
  semana 40 (200 temporadas de la jugadora de referencia, que gasta los puntos al límite). La web avisa «La
  partida no se pudo reproducir con el contenido de esta versión.». Vale para cualquier cambio de metas de
  la v5.
- Las stats base, las letras y la posición siguen sin versión. Si hace falta calibrar una en un solo
  ruleset, se suma al calendario de la misma forma.

**Nota de cambio para el jugador:** «Eleonora crece más: Resistencia y también Agilidad. A cambio, las
rivales de sus metas son un poco más fuertes.»
