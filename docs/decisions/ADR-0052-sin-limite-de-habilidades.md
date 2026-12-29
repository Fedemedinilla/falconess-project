# ADR-0052: Sin límite de habilidades

- Estado: aceptado (dueño, 2026-12-29, card «C: pistas y repertorio amplio» sobre el
  [plan](https://claude.ai/artifact/XeuzTV9UeJ9t3HymqXnoRQ)). Este ADR cubre el primero de sus cuatro PR.
- Fecha: 2026-12-29
- Alcance: constantes y taller de la v5, cuántas habilidades entran a una carrera, y el taller en la web.
- Relacionadas: ADR-0003 D36 (el tope de 6), ADR-0042 (el repertorio), ADR-0045 (las carreras opcionales).

## Contexto

Quien corre una carrera opcional por mes llega a las 6 habilidades cerca de la semana 25, y con dos por mes cerca de la 20. Desde
ahí los puntos no compran nada: en Normal sobran 389 de 989 con una por mes y 630 de 1225 con dos. Federico quiere que
juntar muchas habilidades sea una estrategia válida.

## Decisión

1. **La v5 no tiene límite** (`season.noSkillLimit`): aprende todo lo que su taller le ofrece y puede pagar. Las v1 a v4
   siguen con 6, más las ranuras de las alas.
2. **En una carrera entran hasta 24** (`race.maxSkills`, antes 8), contadas después de las condiciones de posición y
   distancia. Es más de lo que hoy puede entrar junto; un test lo compara con el contenido.
3. **El azar no se corre.** Las ocho primeras habilidades leen el bloque de siempre. Desde la novena, sus valores se
   sortean al final, la misma cantidad para cada carril: lo que lleva una no le cambia el azar a otra. Una carrera
   donde nadie tiene nueve sale idéntica.
4. **Sin marca en el `start`.** Todo lo que una partida guardada aprendió sigue siendo válido, y ningún evento de la v5
   enseña habilidades, así que ninguna temporada a medio jugar cambia: solo puede aprender más.

## Consecuencias

- Solo con esto se compran una o dos habilidades más, porque se acaba el repertorio. Lo resuelven los otros tres PR.
- La jugadora de referencia compra también esas, así que las barandas de temporada se vuelven a correr.
- Una habilidad que sume mucha velocidad tiene que respetar la cota de `docs/race-engine.md` §1.5; el mismo test lo mira.
