# ADR-0055: Juntar muchas habilidades, encendido

- Estado: aceptado (dueño, 2026-12-29, card «C: pistas y repertorio amplio» sobre el
  [plan](https://claude.ai/artifact/XeuzTV9UeJ9t3HymqXnoRQ)). Es el cuarto PR del plan: la pantalla, que enciende la técnica
  de la rival (ADR-0053) y el repertorio amplio (ADR-0054).
- Fecha: 2026-12-29
- Alcance: el inicio de la temporada en el juego y en las medidas, la carrera opcional y el taller.
- Relacionadas: ADR-0052 (sin límite), ADR-0053, ADR-0054, ADR-0042 (el taller con su repertorio).

## Contexto

Las dos reglas estaban en el motor detrás de una marca que ninguna temporada llevaba. Encendidas sin pantalla no se
entenderían: el taller mostraría como herencia lo que enseñó una rival y nada diría que la séptima habilidad mejora a las
otras seis.

## Decisión

1. **Toda temporada nueva de la v5 lleva las dos marcas** (`rivalHints` y `wideRepertoire`), en el juego
   (`apps/web/src/game/controller.ts`) y en las medidas de la CLI (`apps/cli/src/balance/new-numbers.ts`). Una guardada antes
   sigue sin ellas, con sus reglas y sus pantallas.
2. **La lista de carreras opcionales avisa** que terminar entre las tres primeras da una pista.
3. **El resultado de la carrera la nombra.** Si ya tiene la blanca, nombra la dorada, que es para lo que sirve la pista.
4. **El taller separa «De tus rivales» de «De herencia».** Lo que abrió una rival y también trajo una caja queda en
   «De herencia», con el nombre de quién la trajo. Lo que ya es de su repertorio sigue en su momento de la carrera, con la
   pista descontada.
5. **El taller dice cuánto rinde el repertorio amplio:** el porcentaje de hoy y cuánto suma la próxima. Cuenta las del
   pedido antes de confirmarlo.

Los textos de las habilidades de la v5 no llevan números, así que no hay ninguno que subir. Si alguno los lleva, tiene que
mostrar el valor con `widePm`.

## El PvP de la GM

En un PR aparte, para no pasar los 20 archivos:

- **Cada Falconess nueva del creador lleva la marca,** y con ella sus carreras, la mesa y los códigos que se copian. Una
  creada antes sigue como estaba.
- **El creador ofrece todas las habilidades genéricas de la v5,** porque cualquiera puede llegar por una rival. Las de fuera
  de su repertorio y de sus cajas dicen «de una rival».
- **Muestra cuánto rinden de más** con las elegidas.

## Consecuencias

- **Las barandas B4 y E1 empiezan con las dos reglas, pero no las notan.** Su jugadora de referencia no corre opcionales y
  compra solo lo que sirve en sus metas: en 180 temporadas (Peregrina, Caracara y Eleonora) nunca pasó de 6 habilidades, y
  dieron lo mismo con y sin las marcas. No avisan si juntar muchas se vuelve demasiado fuerte: eso está medido en ADR-0054,
  con quien corre una y dos opcionales por mes, y hay que repetirlo si cambian sus números.
- Una temporada a medio jugar no cambia ni se corta.
