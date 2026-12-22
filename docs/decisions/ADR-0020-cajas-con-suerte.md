# ADR-0020 · Cajas negras con suerte, abuelas y habilidades heredadas

- **Estado:** aceptada por el dueño (decisiones del 2026-11-30 en
  `docs/design/temporada-de-farmeo.md` §1 y §4; el 2026-12-01: «la única se aprende en el taller» y
  «descuento en el taller» para las habilidades).
- **Alcance:** la caja negra que deja una temporada del ruleset v3 y lo que da a la que la hereda.
  v1 y v2 no cambian (B8): sin `inheritance.luck` la caja es la de ADR-0013.
- **Reemplaza:** de ADR-0013, la caja con solo la stat sorteada (la posición salía de la letra, la
  distancia era su mejor letra y las habilidades eran las tres primeras, sin efecto al heredar).
- **Relacionadas:** ADR-0013 (herencia con suerte), ADR-0019 (metas de farmeo),
  `docs/design/flujo-de-juego.md` §4 (cargas, inventario).

## Contexto

En la temporada de farmeo el jugador repite muchas veces la temporada de una principal para sacar
cajas. Una caja que sale siempre igual no da nada que farmear, y una que sale al azar puro frustra
(Umamusume: el factor azul puede salir de una stat que no entrenaste). El dueño pidió una mezcla
«ni muy random ni tan determinista como para explotarla», abuelas que valgan menos que los padres,
y que las habilidades de una caja sirvan de algo.

## Decisión

1. **Cada factor mezcla mérito y suerte** (`createBlackBox`, `packages/sim/src/season/grade.ts`):
   - **stat:** como ADR-0013 (se sortea con peso por cuánto pasa de 400; las estrellas por su valor);
   - **posición:** una de sus mejores letras, sorteada; las estrellas por la nota;
   - **distancia:** una de sus distancias de nacimiento en A, sorteada (Peregrina: Sprint o Milla);
   - **habilidades:** cada habilidad aprendida, salvo la única, queda con una chance según su rareza
     (R 20 %, SR y SSR 40 %), con estrellas por la nota; como mucho tres;
   - **única:** su habilidad única queda con chance desde la nota A (A 30 %, S 50 %, SS 80 %).

   Estrellas por nota, ‰ de 1★/2★/3★: hasta B 700/280/20, A 450/500/50, S 300/600/100, SS 200/700/100.
   Una temporada de tope 900 no da más de 2★ en ningún factor (como la stat).
   Los factores nuevos sortean de su propio `Rng(`${seed}/box-luck/${inputsHash}`)`: el sorteo de la
   stat no se mueve y la misma temporada deja siempre la misma caja.
2. **La caja guarda a sus padres** (`ancestors`), con sus propios factores y sin los de ellos: dos
   generaciones. Para una cría, son sus abuelas, y valen la mitad (`ancestorPm` 500):
   - la mitad de la stat al empezar y la mitad de la chance de subir su letra de posición;
   - en las inspiraciones, después de los padres, con la mitad de la chance y de la ganancia;
   - la mitad del descuento de sus habilidades.

   Las abuelas sortean al empezar de su propio `Rng(`${seed}/ancestors`)`: ningún sorteo de la
   temporada se corre.
   **Lo que suman al empezar queda en el registro** (Federico, 2026-12-22, auditoría M16): desde la v5
   (`logAncestors`) la primera entrada anota cada abuela después de los padres, como ya hacían las
   semanas de inspiración, y la tarjeta «¡Herencia!» lo muestra. No cambia sorteos, stats ni cajas. La
   v3 y la v4 anotan solo a los padres, así sus estados quedan igual.
3. **Las habilidades de una caja abaratan aprenderlas:** 10 % por estrella desde un padre, 5 % desde
   una abuela, hasta 50 % (`skillHints` del estado, `skillCost` en `packages/sim/src/season/workshop.ts`).
   Es el «posibilidad de aprender con descuento» del BRIEF §8.
4. **La única heredada se puede aprender en el taller:** cuesta 200 puntos antes de su descuento.
   Sin una caja que la traiga, la única de otra Falconess sigue sin poder aprenderse.
   **Corre como su versión heredada** (dueño, 2026-12-04): el efecto al 60 %, con el mismo
   disparador y la misma duración (`<id>-inherited`, `inheritOf`; `docs/formulas.md`, «Única
   heredada»). Hasta ese día la carrera rechazaba la única ajena aprendida y la semana de meta
   siguiente fallaba.
5. **Cada caja nueva trae 2 cargas** (`charges`). Hoy nada las gasta: las gastará la temporada de una
   Falconess random (`flujo-de-juego.md` §2).
6. **El schema crece sin renombrar:** `BoxFactors` y `BoxAncestor` se separan de `BlackBox`;
   `skillStars`, `unique`, `ancestors` y `charges` son opcionales, así una caja vieja se sigue leyendo
   y sigue sirviendo de padre. El estado suma `skillHints` y la marca `ancestor` en `inheritance`.
7. **La web y la política** leen el precio real: `learnableSkills` y `planReport` usan `skillCost`, y
   la política de referencia también (`usefulGenericActives`). La línea de una caja (`boxText`) suma
   su distancia, sus habilidades, su única y sus padres.

## Lo que no entra todavía

- **El inventario lleno:** hoy la web guarda hasta 20 cajas y, llena, descarta la más vieja
  (`apps/web/src/game/boxes.ts:10`). Elegir entre gastar, desarmar y romper llega con la economía
  (las plumas plateadas que da desarmar todavía no existen fuera de la temporada).
- **La afinidad**: para después (`temporada-de-farmeo.md` §6).

## Medida

`pnpm balance:barandas` (`--label cajas1`), bases v3a y v3b: **igual que sin este cambio**
(ADR-0019, `metas2`). B1, B4, B5, B6, B8 y E1 pasan con los mismos números (E1 78,6-80,9 %, B4
78,2-84,0 %); B2 y B3 frágiles; B7 falla como siempre (issue #14). Es lo esperado: B4 juega sin
padres y E1 con cajas de solo su factor de stat, así que la suerte nueva de la caja, las abuelas y
los descuentos no entran en esas medidas. Lo que mueven (cuánto vale farmear una caja buena) se mide
cuando exista la temporada de una Falconess random, que es la que las usa para el PvP.
