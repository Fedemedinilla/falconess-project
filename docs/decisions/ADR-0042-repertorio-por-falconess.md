# ADR-0042: Cada Falconess tiene su repertorio, detrás de una marca en el inicio de la temporada

- Estado: aceptado (dueño, 2026-12-23, cards «Sí, arrancá con el plan», «Su única y una blanca propia» y
  «Cambiar esos kits ahora»).
- Fecha: 2026-12-23
- Alcance: schema (`packages/schema/src/falconess.ts`, `calendar.ts`, `content-index.ts`, `season.ts`), temporada
  (`packages/sim/src/season/repertoire.ts` y quienes lo llaman), docs. Ningún contenido cambia: todavía no hay
  repertorios y nadie pone la marca.
- Relacionadas: ADR-0020 (la herencia y la caja), ADR-0028 §8 (el kit y las cuadrillas), ADR-0041 (un dato de
  una Falconess en el calendario de un ruleset).

## Contexto

En la v5 el kit es un descuento y no un filtro: una blanca de afuera se compra sin ninguna traba, y la única
que solo pide pista es la dorada (ADR-0028 §8). El taller le ofrece a cualquiera las 22 blancas y las 8 doradas
(`packages/sim/src/season/prices.test.ts:41`). Las diez Falconess eligen de la misma lista.

Una partida guardada son su semilla y sus decisiones, que se repiten enteras al abrirla
(`packages/sim/src/season/replay.ts:8`). Si el taller de la v5 se cierra sin más, una compra vieja de afuera da
error y la partida no abre. Ningún test repetía una partida v5 guardada: `old-seasons.test.ts` iba de la v1 a la v4.

## Decisión

### Los datos

1. Un **repertorio** es una blanca que ya sabe (`knows`), un kit de dos (`kit`) y de cinco a ocho blancas en
   total (`whites`), con las otras adentro (`packages/schema/src/falconess.ts:98`). Ni el kit ni `whites` repiten
   una, pero la que ya sabe puede ser una del kit: pasa en cinco de las diez listas medidas, y de esa familia el
   kit solo abarata la dorada. La dorada de una blanca entra con ella y no se lista.
2. Viene del calendario del ruleset, por id de Falconess, al lado de `growth`
   (`packages/schema/src/calendar.ts:67`). `withCalendar` lo pone en su ficha y rechaza una Falconess que no
   existe, una habilidad que no es blanca, activa y genérica de ese ruleset, y un kit con una blanca sin dorada
   (`packages/schema/src/calendar.ts:131`). Las habilidades que un ruleset retira viven en `packages/sim`, así que
   esto no las ve: con una de ellas la temporada con marca no arranca
   (`packages/sim/src/season/repertoire.ts:42`). La ficha base no puede traer un repertorio
   (`packages/schema/src/content-index.ts:148`): lo leerían todos los rulesets y nadie lo revisaría.

### La marca

3. `start` puede traer `repertoire: true` (`packages/schema/src/season.ts:61`) y el estado guarda la misma marca.
   Sin ella no rige ninguna de las reglas de abajo, tampoco si el contenido trae repertorios. Con ella y sin un
   repertorio que leer, la temporada no arranca (`packages/sim/src/season/repertoire.ts:30`): por eso no vale de la
   v1 a la v4.
4. La pone un solo lugar, `withRepertoire` (`packages/sim/src/season/repertoire.ts:20`), si el contenido trae el
   de esa Falconess. Va última en el JSON: el id y el sorteo de la caja salen de las decisiones con sus claves en
   orden (`packages/sim/src/season/grade.ts:66`).

### Las reglas con la marca

5. **Al empezar** sabe sus únicas y su blanca (`packages/sim/src/season/start.ts:235`). Ocupan dos de los seis
   lugares (`packages/sim/src/rulesets/v1/constants.ts:112`).
6. **El taller y los eventos** solo enseñan sus blancas, las doradas de sus blancas y lo que abrieron sus cajas
   (`offered`, `packages/sim/src/season/repertoire.ts:63`). Una única sigue con sus reglas de siempre. Esta puerta
   no está en `skillAvailable`, que también usan las rivales (`packages/sim/src/race/field.ts:220`): lo que ellas
   sortean no cambia.
7. **La herencia abre** lo que trajeron las cajas de madres y abuelas y no es suyo
   (`packages/sim/src/season/repertoire.ts:84`). Una blanca se abre a sí misma y no a su dorada; una dorada abre
   también su blanca, que queda a precio lleno. No abren nada las únicas, las pasivas, las retiradas ni las que no
   existen. Queda en `inheritedSkills`, y solo si hay algo.
8. **Vale por esa temporada:** una habilidad que abrió una caja no entra en la caja de la hija
   (`packages/sim/src/season/grade.ts:197`).
9. **El kit** es el del repertorio en lugar de `skillKit`, en las pistas del inicio y en qué doradas no piden otra
   pista (`packages/sim/src/season/repertoire.ts:53`). Las otras doradas suyas piden pista, como hasta ahora.
10. **La pista de una cuadrilla** sale de sus familias que son del repertorio y todavía ganan algo; si no hay, de
    las familias con dorada del repertorio; si tampoco, de las blancas que le faltan
    (`packages/sim/src/season/repertoire.ts:117`). «Ganar algo» es que la blanca o la dorada no esté aprendida y su
    pista no haya llegado al tope. Una blanca aprendida ya no recibe pista. El sorteo usa el mismo stream.
11. **La dorada de un vínculo a 100** es la de la cuadrilla si es del repertorio y todavía gana; si no, otra dorada
    suya: primero las que siguen cerradas, después las abiertas, en el orden de sus blancas
    (`packages/sim/src/season/repertoire.ts:143`). El registro nombra la que enseñó de verdad.
12. Las rivales no cambian.

Reemplaza la frase «Las blancas siguen abiertas para todas» de ADR-0028 §8 para las temporadas con marca.

### Por qué una marca y no un ruleset nuevo

La marca es opcional, como la dificultad (ADR-0012): una partida sin ella es una partida de antes y se repite con
las reglas de antes. Un v6 también las protegería, pero pide su calendario, sus golden y sus grupos de B8, y sumar
`v6` a cada habilidad que hoy dice solo `["v5"]`. El motor de carrera no cambia, así que no lo necesita.

## Consecuencias

- Con todo esto mergeado el juego es el mismo: ningún calendario trae repertorios.
- **Las partidas v5 en curso siguen abriendo.** Diez temporadas enteras grabadas antes de tocar el motor, una por
  Falconess y todas con compras de afuera, dan el mismo estado y la misma caja con este código, con y sin
  repertorios en el contenido (`packages/sim/src/season/old-seasons.test.ts:100`). Con la marca puesta no se repite
  ninguna.
- **Cambiar un repertorio ya publicado** puede dejar sin abrir una temporada con marca a medio jugar: si compró
  algo que sale de la lista, si ya sabe lo que después compró o si una pista deja de darse. Es lo mismo que pasa
  con las metas y el crecimiento (ADR-0041): medirlo, decirlo en el PR y avisar antes del merge.
- Las cajas viejas siguen valiendo: lo que traen de afuera se abre por esa temporada.
- Con las diez listas medidas, 8 de las 50 parejas de cuadrilla y Falconess no comparten ninguna familia y en 35 la
  dorada del vínculo es de afuera; las reglas 10 y 11 las cubren.
- Un vínculo a 100 no enseña nada cuando ya no le quedan doradas que ganen algo. Con esas listas Alcotana,
  Chimanga, Lanaria y Primilla tienen dos: les pasa en el tercero. Las que tienen tres, en el cuarto. Solo Caracara
  tiene cuatro.
- Falta: las listas en `calendars/v5.json` con las barandas medidas (PR 3), y que la CLI, la política de referencia y
  la web pongan la marca y usen `offered` (PR 3 y PR 4).
