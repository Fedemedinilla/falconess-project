# ADR-0025 · Los invariantes anti pay-to-win con las copias de las SR

- **Estado:** reemplazada por ADR-0026 (2026-12-05): sin nivel de SR, los invariantes 3 y 4 del
  BRIEF vuelven a su forma estricta. Antes: aceptada por el dueño (2026-12-03: «Dale con la ADR para que no haya choques entre
  invariantes»).
- **Alcance:** los invariantes 3 y 4 de `docs/BRIEF.md` §9 y su test,
  `packages/sim/tests/economy.test.ts`. No cambia ninguna regla de juego: pone por escrito lo que
  ADR-0022 §4 ya aprobó.
- **Relacionadas:** ADR-0021 (economía de la cuenta) y ADR-0022 (SSR, SR e inicial).
- **Reemplaza:** en BRIEF §9, la frase «Los repetidos de Falconess suben un nivel de "rango" que solo
  desbloquea trajes y episodios de vínculo, nunca stats» y el texto de los invariantes 3 y 4. Lo
  nuevo vale para las SR; para las SSR la regla no cambia.

## Contexto

El BRIEF §9 dice que los repetidos nunca dan stats. Lo dicen dos invariantes:

- el 3: «ningún objeto comprable modifica `FalconessStats`, `growth` ni `aptitudes`»;
- el 4: «el rango de repetidos no aparece en ninguna fórmula de `packages/sim`».

ADR-0022 §4, aceptada por el dueño, dice lo contrario para las SR: sus copias, y sus temporadas
completas, suben un nivel de 1 a 5 que aumenta su crecimiento. Ese nivel queda por debajo de su
SSR. La lista «Reemplaza» de ADR-0022 no nombró esos invariantes. Con eso, el PR A del esquema de
la gacha rompió el test del invariante 4 apenas las funciones de la cuenta nombraron las copias
(`packages/sim/src/account/account.ts`, `extraCopies`; `AccountLevels.ssrExtraCopies` en
`packages/schema/src/gacha.ts`).

Cambiar los nombres para que el test no los vea habría sido esconder el choque, no resolverlo.

## Decisión

1. **SSR:** sus copias no entran a ninguna fórmula de la temporada ni de la carrera. Solo dan
   niveles cosméticos (`ssrCosmeticLevel`, ADR-0022 §4). Esto no cambia.
2. **SR:** el nivel entra a la temporada solo como un número fijo de la entrada `start`
   (`srLevel`, de 1 a 5), elegido al empezar.
   - La temporada no lee la cuenta ni cuenta copias: lee ese número y la tabla de crecimiento del
     contenido.
   - `newSeason` rechaza un `srLevel` en una SSR o fuera de rango.
   - **El tope:** en nivel 5, cada SR queda por debajo de su SSR en las dos bases de
     `pnpm balance:sr`, en Normal ≥ B, Exigente completa, total de stats y estrellas de la caja. Lo
     mide el PR B, y el reporte va en el PR.
3. **Dónde viven las copias:** las reglas que cuentan copias y temporadas viven solo en
   `packages/sim/src/account/`, son puras y el servidor puede correr las mismas. Ningún archivo
   de la temporada ni de la carrera importa `account/`.
4. **Los invariantes del BRIEF quedan así:**
   - **3:** ningún objeto comprable modifica `FalconessStats`, `growth` ni `aptitudes`. La única
     excepción es el nivel de una SR (ADR-0022 §4), que también se sube jugando y tiene un tope
     por debajo de su SSR.
   - **4:** las copias no aparecen en ninguna fórmula de la temporada ni de la carrera. Las cuentan
     solo las reglas de la cuenta (`packages/sim/src/account/`), y el nivel de una SR entra a la
     temporada como `start.srLevel`.

## Cómo lo verifica el test

En `packages/sim/tests/economy.test.ts`, invariante 4:

- **Los esquemas que leen las fórmulas** (temporada, entradas, Falconess, bastidores, piezas,
  peculiaridades, carrera, builds y cajas) siguen sin ningún campo de copias ni de rango.
- **En `Economy`** el único campo de copias permitido es el de `account.levels`, que solo leen las
  reglas de la cuenta.
- **Los identificadores de copias** solo pueden estar en `packages/sim/src/account/`.
- **Ningún archivo de `packages/sim/src`** fuera de `account/` importa `account/`.
- **El PR B suma** que `newSeason` rechace `srLevel` en una SSR.

## Consecuencias

- Un pago futuro con dinero real acelera el nivel de una SR, pero no lo pasa del tope, y una cuenta
  gratis llega al mismo tope jugando (ADR-0022, «Por qué no es pay-to-win»).
- La partida guardada lleva el nivel en su entrada `start`, así que se repite exacta aunque la
  cuenta cambie después.
- El balance de las SR depende de una tabla de contenido nueva (`growthPm` por nivel). Cambiarla
  pide el reporte de `balance:sr`, como cualquier cambio de balance.

## Alternativas descartadas

- **Cambiar los nombres de los identificadores** para que el test no los vea: esconde el choque.
- **Sacar las reglas de la cuenta a otro paquete** para que el test quede igual al pie de la letra:
  el PR B igual le da crecimiento a las copias, así que contradice el invariante en el espíritu, y
  suma un paquete sin necesidad.
- **Que la temporada lea la cuenta y calcule el nivel:** una partida guardada dejaría de repetirse
  igual cuando la cuenta cambia.
