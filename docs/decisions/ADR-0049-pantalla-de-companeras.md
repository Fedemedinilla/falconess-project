# ADR-0049: La pantalla de las dos compañeras

- Estado: aceptado (dueño, 2026-12-27, card «Sí, con los cinco PR» sobre el
  [plan](https://claude.ai/artifact/GdK8PiwydyH9LSe7wUBrUH)). Es el PR 5 del plan, partido en dos para no pasar los 20
  archivos: este muestra la temporada con compañeras y el que sigue agrega la elección y la enciende.
- Fecha: 2026-12-27
- Alcance: schema (un campo opcional del calendario), calendario v5, el inicio y las pantallas de la temporada.
- Relacionadas: ADR-0016 (la sintonía), ADR-0046 y ADR-0047 (los stats y las compañeras), ADR-0048 (la calibración).

## Contexto

Con dos compañeras, el vínculo con las otras dos cuadrillas no crece nunca (ADR-0047). Las pantallas mostraban una barra
de vínculo, la sintonía y la dorada de las cuatro: a dos les prometían algo que no llega.

## Decisión

1. **El par recomendado** de cada Falconess va en `companions` del calendario, por su id y en el orden del hangar. Es un
   consejo de la pantalla: el motor no lo lee. Sale de la jugadora que sigue a sus cuadrillas en Normal
   (`docs/design/medida-companeras.md`, «El par de cada una»): Kōryū y Boneyard para ocho, y Kōryū y Steinhaus para
   Caracara y Eleonora.
2. **El panel Cuadrillas** pone primero a las compañeras, con su marca. Las otras dos no tienen barra ni dorada: dice cuánto
   suman cuando vienen y qué entrenan.
3. **El entrenamiento** muestra la barra de vínculo solo de una compañera. La cara de las otras sigue avisando que vinieron.
4. **La Salida** ofrece solo a las compañeras, porque con las otras no sube nada más que el ánimo.
5. **Una temporada sin compañeras se ve como antes.**

En el PR que sigue, que es el que cambia el juego:

6. **La elección es un paso del inicio,** después de la ficha y antes de la herencia. Ninguna viene elegida: si el par
   recomendado viniera puesto, se empezaría sin mirar, y lo que se busca es que elegir se sienta. El recomendado lleva una
   marca y cada cuadrilla dice qué entrena. Cambiar de Falconess borra la elección.
7. **Desde ahí, toda temporada nueva** lleva `leanStats` (ADR-0046) y las dos elegidas. Una guardada antes se repite sin las
   marcas, con sus reglas.
8. **La vista de pruebas** no pregunta: usa el par recomendado si está en el hangar, y si no las dos primeras.
9. **Las letras de pista** se vuelven a medir con las rivales al 72 %, que es contra quienes se corre. Quien tenga una
   temporada a medio jugar ve las letras nuevas; sus rivales no cambian.

## Lo que queda afuera

- **Las medidas y el creador del PvP** siguen pidiendo los números nuevos con una bandera. Pasan a usarlos siempre en un PR
  aparte, sin cambios en el juego.
