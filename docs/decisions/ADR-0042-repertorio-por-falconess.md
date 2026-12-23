# ADR-0042: Cada Falconess tiene su repertorio, detrás de una marca en el inicio de la temporada

- Estado: aceptado (dueño, 2026-12-23, cards «Sí, arrancá con el plan», «Su única y una blanca propia» y
  «Cambiar esos kits ahora»).
- Fecha: 2026-12-23
- Alcance: schema (`packages/schema/src/falconess.ts`, `calendar.ts`, `content-index.ts`, `season.ts`), temporada
  (`packages/sim/src/season/repertoire.ts` y quienes lo llaman), contenido (`packages/content/calendars/v5.json:292`),
  la CLI y su política de referencia, la web (`apps/web/src/game/controller.ts:185`, el taller y
  Cuadrillas), docs.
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
   orden (`packages/sim/src/season/grade.ts:66`). La CLI pasa por ahí en todas las temporadas que juega, menos en
   B8, que graba de la v1 a la v4 (`apps/cli/src/marked-starts.test.ts:51`). La web, en las dos partes donde arma
   un `start`: `GameController.start` y la vista previa de `NewSeason` (`apps/web/src/game/controller.ts:185`,
   `apps/web/src/screens/NewSeason.tsx:216`). Un test falla si aparece otro sin marca
   (`apps/web/src/game/controller.test.ts:488`).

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

### Lo que se ve en la web

- **El taller lista solo lo de ella**, por momento de la carrera y con la letra de cada condición. No lleva el
  filtro «Para ella / Todas»: la lista ya es la suya y al empezar tiene siete filas o menos
  (`apps/web/src/screens/model/workshop.ts:368`).
- **«De herencia»** va al final, con lo que abrieron sus cajas y las únicas de otras
  (`apps/web/src/screens/model/workshop.ts:385`). Cada fila dice de quién vino, leído de los padres y abuelas del
  `start`. Una blanca que abrió su dorada lleva el nombre de quien trajo la dorada. Si las cajas no lo dicen, va
  sin nombre. Sin nada heredado, la sección no aparece.
- **«Ya sabe»** nombra las que tiene, porque la blanca del inicio ocupa un lugar
  (`apps/web/src/mobile/WorkshopScreen.tsx:248`).
- **Cuadrillas** nombra la dorada que el vínculo enseñó de verdad, según el registro. Dice que ya está en el taller
  solo si tiene su blanca; si no, que aparece cuando la aprenda. Antes de 100 nombra la de la cuadrilla solo si es
  la que le daría hoy; si no, dice que le va a enseñar una de su repertorio. Si no le queda ninguna, lo dice, y al
  llegar a 100 no hay aviso (`apps/web/src/mobile/crewGold.ts:28`).
- **El resultado del entrenamiento** nombra la dorada, y no su blanca, cuando la pista de una cuadrilla llega con la
  blanca ya aprendida: la rebaja es de la dorada (`apps/web/src/mobile/flow/trainResult.ts:123`). Es la única
  corrección que también ve una temporada en curso.

### Por qué una marca y no un ruleset nuevo

La marca es opcional, como la dificultad (ADR-0012): una partida sin ella es una partida de antes y se repite con
las reglas de antes. Un v6 también las protegería, pero pide su calendario, sus golden y sus grupos de B8, y sumar
`v6` a cada habilidad que hoy dice solo `["v5"]`. El motor de carrera no cambia, así que no lo necesita.

## Consecuencias

- **En la web, toda temporada nueva se juega con repertorio.** Es lo que miden las barandas.
- **Una temporada en curso no cambia:** su `start` no tiene la marca, así que se repite con el taller abierto, su
  filtro y las doradas de las cuadrillas de antes. Lo único que se mueve son dos finales de Exigente (ver «El
  ajuste de Exigente»). La web carga las diez grabadas y lista lo mismo que antes
  (`apps/web/src/game/controller.test.ts:437`). La que empiece después ya lleva la marca.
- **La política de referencia** no paga por lo que `offered` rechaza y, con la marca, tampoco por una habilidad que
  no se dispara en ninguna meta que le queda, en la posición que corre (`apps/cli/src/policy.ts:85`, `:120`,
  `:126`). Sin la marca compra lo mismo que antes.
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
- Una dorada heredada no se ve en el taller hasta que aprende su blanca, como cualquier dorada (ADR-0028 §7).

## Medición

2026-12-23, antes en `519efa7` y después en `05ea602`, con las mismas semillas. La tabla es de
antes del ajuste de Exigente, que está más abajo.

### B4 y E1

Mil temporadas por celda. B4 es Normal con nota B o más; E1, Exigente con todas las metas y las carreras de
meta × 1,20. Las dos bases son v3a / v3b.

| Falconess | B4 antes    | B4 después  | E1 antes    | E1 después  |
| --------- | ----------- | ----------- | ----------- | ----------- |
| Peregrina | 76,9 / 77,8 | 77,2 / 78,2 | 80,6 / 75,7 | 82,6 / 78,0 |
| Cernícala | 81,0 / 82,7 | 81,0 / 82,9 | 81,0 / 82,0 | 81,9 / 82,7 |
| Caracara  | 83,1 / 83,6 | 83,2 / 83,9 | 77,4 / 75,6 | 78,6 / 76,5 |
| Alcotana  | 80,8 / 82,5 | 81,3 / 83,1 | 78,7 / 78,0 | 79,1 / 78,2 |
| Eleonora  | 81,6 / 81,0 | 82,3 / 82,0 | 78,6 / 76,8 | 79,3 / 77,2 |

Las barandas dan PASA. B4 tiene cota mínima 74,5 % (Peregrina v3a) y brecha 6,0 / 5,7 puntos (antes 6,2 / 5,8). B8
da 0 bytes en 27 chequeos. B1 (14,2 a 39,8 %) y B3 (Remate a 750, 22,4 %) quedan FRÁGIL: no juegan temporadas, así
que el repertorio no las mueve.

### El ajuste de Exigente

El plan aprobado fija 82 % como tope propio para E1, más corto que la puerta de 85: si se pasa, primero se cambia
una blanca y después se sube la final Exigente de la semana 48. Se pasaron dos celdas, Cernícala v3b (82,7) y
Peregrina v3a (82,6). Mil temporadas por celda, v3a / v3b:

| Palanca                                      | Peregrina                     | Cernícala                     |
| -------------------------------------------- | ----------------------------- | ----------------------------- |
| Sin tocar                                    | 82,6 / 78,0                   | 81,9 / 82,7                   |
| Sacar una blanca de afuera del kit, la mejor | 81,5 / 76,6 (Segundo aliento) | 81,8 / 82,7 (Segundo aliento) |
| Final de la semana 48, +10 ‰                 | **81,8 / 76,9**               | **80,9 / 81,7**               |
| Final de la semana 48, +20 ‰                 | 80,1 / 75,9                   | 79,6 / 80,2                   |
- **Cambiar una blanca no alcanza.** En Cernícala ninguna mueve más de medio punto. En Peregrina solo Segundo aliento,
  que es de las pocas que le rinden en Remate: sacarla sería quitarle una que le sirve para bajar un número.
- **Queda el +10 ‰:** Peregrina 1220 → 1230 y Cernícala 1200 → 1210 (`packages/content/calendars/v5.json:740`, `:781`).
  Peregrina queda 1,2 puntos arriba de lo que daba antes del repertorio y Cernícala, 0,3 abajo como mucho. Es solo
  de Exigente, así que B4 no se mueve, y es la última meta: no hay ninguna entrada después que una partida en curso
  tenga que repetir.

### Qué movió cada parte

Quinientas temporadas por celda, v3a / v3b, con las mismas semillas. Cada columna suma algo a la anterior:

- **Antes:** sin la marca.
- **Solo `offered`:** sin la marca, pero la política compra solo lo de su repertorio. El taller, el kit y las
  pistas son los de antes.
- **La marca:** la temporada con repertorio entera (la blanca que ya sabe, el kit nuevo, el taller cerrado y las
  reglas 10 y 11), con la política sin `firesIn`.
- **Todo:** además, la política no compra lo que no se dispara. Es lo que queda en el código.

En B4:

| Falconess | Antes       | Solo `offered` | La marca    | Todo        |
| --------- | ----------- | -------------- | ----------- | ----------- |
| Peregrina | 78,8 / 75,8 | 78,6 / 75,4    | 78,8 / 76,8 | 78,8 / 76,6 |
| Cernícala | 81,0 / 84,2 | 80,6 / 83,8    | 80,8 / 84,4 | 80,8 / 84,4 |
| Caracara  | 84,2 / 84,0 | 84,2 / 84,2    | 84,2 / 84,4 | 84,0 / 84,4 |
| Alcotana  | 80,0 / 84,4 | 80,4 / 84,4    | 80,8 / 84,8 | 81,0 / 84,8 |
| Eleonora  | 83,0 / 82,4 | 83,4 / 83,0    | 83,8 / 83,2 | 83,8 / 83,2 |

En E1:

| Falconess | Antes       | Solo `offered` | La marca    | Todo        |
| --------- | ----------- | -------------- | ----------- | ----------- |
| Peregrina | 80,8 / 75,2 | 81,4 / 76,0    | 81,8 / 76,2 | 82,8 / 78,0 |
| Cernícala | 82,6 / 82,0 | 82,8 / 82,6    | 83,0 / 82,6 | 83,4 / 82,8 |
| Caracara  | 77,0 / 73,4 | 77,2 / 73,6    | 77,4 / 74,2 | 78,4 / 74,4 |
| Alcotana  | 80,0 / 77,6 | 80,4 / 77,8    | 80,4 / 77,8 | 80,2 / 77,8 |
| Eleonora  | 81,8 / 77,2 | 82,0 / 77,8    | 82,4 / 77,6 | 82,4 / 77,6 |

Una temporada son 0,2 puntos.

- Comprar solo de su lista mueve B4 entre −0,4 y +0,6 puntos (a Peregrina y a Cernícala las baja) y E1 entre
  +0,2 y +0,8.
- Lo demás que trae la marca suma entre 0 y +1,4 puntos en B4 y entre −0,2 y +0,6 en E1. El +1,4 es Peregrina en
  la v3b: el punto que gana ahí contra el antes sale de esto y no del taller cerrado.
- No comprar lo que no se dispara no mueve B4 (0,2 como mucho) y en E1 le suma a Peregrina 1,0 y 1,8 puntos. En
  las otras cuatro, entre −0,2 y +1,0. Es una mejora de la jugadora de referencia, no del juego.
- Las otras cinco no tienen baranda. Lanaria llega a B en Normal el 49,2 / 50,0 % (antes 48,4 / 47,8).

### Las cajas cargadas

`pnpm sim:season-batch -- --loaded-boxes` (`apps/cli/src/season-batch.ts:366`) juega 500 temporadas con dos madres
de 3★ que traen su única y las doradas de afuera que se disparan en la posición de la hija, y las repite con las
mismas cajas sin habilidades. No tiene puerta: ninguna baranda juega con habilidades heredadas. Solo juega con
la política de referencia: las doradas salen de la posición en que ella la corre, y a una política que la corre
en la de sus alas no se le dispararían.

- Con la política de referencia, pasar las metas da igual en las diez y la nota sube 11 puntos como mucho
  (Peregrina, 3438 contra 3427). Es un piso: aprende entre 0 y 1,42 heredadas por temporada, casi todas blancas.
- Con una política que compra primero lo heredado (sin versionar, `heredera.mts` en los crudos) aprende una o dos
  doradas heredadas y las metas se mueven entre −1,0 y +0,4 puntos; la nota, entre −11 y +16.
- O sea que abrir una dorada ajena da otra forma de armarla, no una temporada más fácil.

### Lo que hay que saber de estos números

- **En Peregrina, Cernícala y Caracara la dorada del vínculo suele ser para su segunda posición.** En la que
  corre la política no se dispara el 91, el 73 y el 61 % de las veces (200 temporadas cada una); en las otras siete
  se puede disparar siempre. Sale de la regla 11, que enseña primero las doradas cerradas.
- **`pnpm sim:batch` da igual celda por celda.** Su métrica de temporada (S7) juega con el contenido sin calendario
  (`apps/cli/src/batch/worker.ts:56`), donde no hay repertorios.
- Las notas se movieron poco y `apps/cli/src/economy/grades.json` se rehízo. Los 16 tests de economía pasan sin
  cambiar un número. En `pnpm econ:sim` ningún plazo cambia más de un día. Lo que más cambia es la parte de cajas
  guardadas con S o más del perfil gratis-casual: de 56,9 a 61,9 % con temporadas de 10 minutos y de 27,7 a
  30,3 % con las de 20.
