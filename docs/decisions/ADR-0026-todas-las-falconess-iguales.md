# ADR-0026 · Todas las Falconess al mismo nivel, cinco al lanzamiento y las demás por banner

- **Estado:** aceptada por el dueño (2026-12-05: «Todas pasan a ser SSR. Todas al mismo nivel. Todas
  diferentes a su propia manera, pero todas potencialmente útiles»; confirmó los cinco puntos de la
  propuesta el mismo día).
- **Alcance:** el pozo de Falconess, qué hace una copia, qué Falconess hay al lanzamiento, cómo se
  eligen las que llegan por banner y qué se saca del código. No toca el motor de carrera, el pozo
  de bastidores ni la regla de parentesco.
- **Relacionadas:**
  - ADR-0010 (barandas de la carrera v3; B4, «las Falconess, parejas»);
  - ADR-0014 (metas por Falconess);
  - ADR-0020 (cajas con suerte);
  - ADR-0021 (economía de la cuenta).
- **Reemplaza:**
  - de ADR-0022: §1 (dos rarezas), §2 en lo que reparte por rareza, el lado SR de §4, el párrafo
    sobre las SR de §5, «Por qué no es pay-to-win» en lo que dice de las SR, y en «Consecuencias»
    los puntos 1 (`rarity`, `srSeasons`), 2 (el nivel de una SR) y 7 (las SR sin modo historia);
  - ADR-0025 entera: sus decisiones 2 y 4 existían solo para el nivel de las SR;
  - de `docs/BRIEF.md` §9 (`docs/BRIEF.md:447`, `:453-454`): la frase de las SR y la excepción de
    los invariantes 3 y 4, que vuelven a su forma estricta (abajo, decisión 6).

## Contexto

ADR-0022 armó el pozo con dos rarezas: 3 SSR con única y 7 SR sin única, con un nivel de 1 a 5
que las acercaba a su SSR sin pasarla. El PR B (#86) lo llevó al motor.

El dueño lo revisó con el modelo de Umamusume: ninguna corredora es mejor que otra, el motor se
congela y se suman corredoras. Cada jugador arma su propia lista de favoritas, y no tener a una no
le quita nada. Con dos rarezas, las SR pasan a ser el premio consuelo hasta conseguir una SSR, y
eso choca con el arte de las Falconess, que los testers juzgaron a la altura (8 de 10 no lo vieron
hecho con IA).

Hoy las tres principales cubren una especialidad cada una:

| Falconess | Posición | Sprint | Milla | Media | Larga |
| --------- | -------- | ------ | ----- | ----- | ----- |
| Peregrina | Remate   | A      | A     | B     | C     |
| Cernícala | Acecho   | C      | B     | A     | B     |
| Caracara  | Pelotón  | C      | C     | B     | A     |

(`packages/content/falconess/peregrina.json`, `cernicala.json` y `caracara.json`, campos
`preferredPosition` y `distanceAptitude`.)

## Decisión

1. **Una sola categoría de Falconess.** Toda Falconess jugable tiene su habilidad única, sus metas,
   su historia y su arte al nivel de las tres principales. No hay Falconess de segunda.
   - La interfaz no muestra una etiqueta de rareza en las Falconess: no distingue nada.
   - Los bastidores conservan su rareza (`packages/schema/src/frame.ts:11`); este ADR no los toca.
2. **Cinco al lanzamiento:**
   - las tres principales: Peregrina, Cernícala y Caracara;
   - **Alcotana**, de milla y en la Punta. Hoy es A en sprint y en milla
     (`packages/content/falconess/alcotana.json`): su sprint baja a B, para que sea más de milla que
     Peregrina;
   - **Eleonora**, de larga y en la Punta. Ya es A en larga
     (`packages/content/falconess/eleonora.json`), y ya tiene splash y chibi
     (`apps/web/src/mobile/art/eleonora-*.webp`).

   Con las cinco quedan dos de distancias cortas, una de medias y dos de largas, y las cuatro
   posiciones cubiertas.
3. **Alcotana y Eleonora suben al nivel de las principales.** Para cada una, en este orden:
   - **su perfil:** crecimiento, letras de distancia y de posición, al nivel de una principal;
   - **su habilidad única,** diseñada con el dueño;
   - **sus metas,** moldeadas a su historia (ADR-0014);
   - **su historia,** con `docs/design/canon.md`, `docs/design/biblia-escritura.md` y
     `docs/design/investigacion-personajes.md`;
   - **su balance:** entra a B4 en las dos bases de semillas (abajo, «Reglas internas»).
4. **Las otras cinco quedan para banners:** Lanaria, Primilla, Chimanga, Azora y Mixta.
   - Su contenido se conserva. Salen del pozo y de la elección del jugador, pero las cajas y las
     partidas que las nombran siguen cargando.
   - Cada una llega cuando cumple lo mismo que la decisión 3: perfil propio, única, metas, historia,
     arte y balance. Ninguna llega a medio hacer.
   - Lanaria, Primilla y Chimanga tienen hoy las mismas letras y la misma posición que una
     principal. Antes de su banner necesitan un perfil propio, no solo una única.
5. **Cómo se elige la próxima.** El banner llena el hueco más grande de la tabla distancia ×
   posición, para que quien tiene una especialidad favorita pueda elegir también la forma de
   correrla.
   - **Punto de partida que dio el dueño:** primero una segunda de medias (2-2-2), después una de
     largas (2-2-3), y así, buscando que queden parejas.
   - Es un criterio, no un calendario fijo: el orden, el ritmo y la cantidad de banners se deciden
     banner por banner.
6. **Qué hace una copia:** lo mismo para todas. La primera da la Falconess. Las repetidas dan solo
   niveles cosméticos: nivel 2 con 1 repetida, 3 con 3 y 4 con 5 (`ssrCosmeticLevel`,
   `packages/sim/src/account/account.ts:121`; umbrales `ssrExtraCopies`, «a medir»). La primera
   recompensa del nivel 2, el primer desbloqueo, es el fondo de pantalla de esa Falconess (dueño,
   2026-12-07). Qué más dan los niveles 2, 3 y 4 está por definir.
   - **Invariante 3** (BRIEF §9), estricto: ningún objeto comprable modifica `FalconessStats`,
     `growth` ni `aptitudes`. Sin excepciones.
   - **Invariante 4**, estricto: las copias no aparecen en ninguna fórmula de la temporada ni de la
     carrera, y la temporada no recibe ningún número que salga de las copias.
7. **El pozo:** una sola tasa para todas las Falconess.
   - Toda tirada da una Falconess.
   - La destacada del banner conserva su parte (`featuredSharePm`) y el resto se reparte parejo.
   - El spark se canjea por cualquier Falconess del pozo, con el tope de 150 puntos y la mitad que
     pasa al banner siguiente (ADR-0022 §2, que sigue vigente en eso).
   - Las tasas exactas salen de `pnpm econ:sim`, no de este ADR.
8. **La inicial:** se elige entre Peregrina, Cernícala y Caracara (ADR-0022 §3). Alcotana, Eleonora
   y las que lleguen salen de la gacha.
9. **El modo historia** de cada Falconess se abre al tenerla (ADR-0022, punto 7, ahora para todas).
   El de Nina sigue abierto para todos.

## Reglas internas (no se publican)

Estas reglas son para el equipo: guían el balance y el diseño. **Nada de esto se le muestra al
jugador**, ni en la interfaz, ni en la ayuda (?), ni en notas de versión, ni en comunicación
pública. Al jugador solo se le muestra lo que es un hecho del juego (cuántas copias tiene, qué
desbloquea).

- **Paridad:** toda Falconess jugable cae dentro de la banda de B4 en las dos bases de semillas
  (`apps/cli/src/balance/barandas.json`, B4). Alcotana y Eleonora se suman a la lista de B4 cuando
  su balance esté listo; hoy tiene a las tres principales (`barandas.json:84`).
- **Diferentes, no mejores:** una Falconess nueva se mide contra la tabla distancia × posición. Si
  rinde igual que otra en el mismo lugar y juega igual, no está lista.
- **No hay jerarquía:** no se escribe, en ningún texto para el jugador, que una Falconess rinde más
  o menos que otra.

## Qué se saca del código

Todo en un PR con su test, que muestra que ninguna partida guardada se mueve:

- **Esquema** (es sacar campos: este ADR cubre la regla de CLAUDE.md):
  - `Falconess.rarity` (`packages/schema/src/falconess.ts:122`) y su chequeo en el pozo
    (`packages/schema/src/content-index.ts:226-231`);
  - `start.srLevel` y `SeasonState.srLevel` (`packages/schema/src/season.ts:61`, `:181`);
  - `AccountLevels.srPoints` y `srGrowthPm` (`packages/schema/src/gacha.ts`);
  - `AccountState.srSeasons` (`packages/schema/src/account.ts:30`).
- **Las cuentas guardadas siguen cargando.** `AccountState` es estricto
  (`packages/schema/src/account.ts:9`) y las cuentas del navegador ya tienen `srSeasons`. La lectura
  (`apps/web/src/game/account.ts:22`) descarta ese campo antes de validar, y un test carga una
  cuenta guardada con él.
- **Motor:** el bono de nivel (`packages/sim/src/season/training.ts:39`), su validación en
  `newSeason` (`packages/sim/src/season/kin.ts`), `startSeason` (`packages/sim/src/season/start.ts:200`)
  y las reglas de la cuenta `srLevel` y `addSrSeason` (`packages/sim/src/account/account.ts:112`,
  `:131`). La rareza de una Falconess en la gacha (`packages/sim/src/gacha/roll.ts:23`) pasa a ser
  una sola.
- **Contenido:**
  - `"rarity": "SR"` de las 7 (`packages/content/falconess/*.json:57`);
  - `srPoints` y `srGrowthPm` de `packages/content/gacha.json`;
  - el pozo (`gacha.json:51-75`) con las cinco del lanzamiento.
- **CLI:** `pnpm balance:sr` (`apps/cli/src/balance/sr-report.ts`) y el `srLevel` de los trabajos
  (`apps/cli/src/balance/jobs.ts`). Las cinco del lanzamiento se miden con `balance:barandas`.
- **Tests:** `packages/sim/src/season/sr-level.test.ts` sale, y
  `packages/sim/tests/economy.test.ts` vuelve a exigir los invariantes 3 y 4 sin excepción.
- **Docs:**
  - `docs/formulas.md`, «Nivel de una SR», sale;
  - BRIEF §9 vuelve a los invariantes estrictos;
  - `docs/ROADMAP.md`, etapa 3, cambia el plan;
  - `docs/design/roster-sr.md` y `docs/design/sr-temporadas.md` quedan como historia, con una nota
    al principio que apunta a este ADR.

No se toca `packages/sim/src/rulesets/` ni `tests/golden/`: el nivel de SR nunca estuvo en un
ruleset, y sin nivel todo quedaba igual byte a byte.

## Consecuencias

- **El trabajo grande es de contenido, no de código:** única, metas e historia de Alcotana y
  Eleonora antes del lanzamiento, y de cada Falconess antes de su banner.
- **La economía cambia de forma.** Con cinco en el pozo, un jugador las junta rápido. Lo que
  sostiene la gacha es la Falconess nueva de cada banner y los cosméticos de las copias. `econ:sim`
  mide tasas, spark y ritmo de banners antes de fijar números.
- **La Colección (R4)** muestra a las cinco, sin etiquetas de rareza, con sus niveles cosméticos.
  Los mocks se ajustan a esto.
- **El PvP** sigue fuera de foco (CLAUDE.md). La tabla distancia × posición le sirve el día que
  llegue, pero no es un requisito de este ADR.

## Alternativas descartadas

- **Mantener SSR y SR** (ADR-0022): las SR quedan como descarte, y el arte no lo merece.
- **Las diez al mismo nivel desde el lanzamiento:** siete únicas, metas e historias de una vez. Es
  demasiado para hacerlo con la calidad de las principales, y deja a la gacha sin novedades.
- **Banners en un orden fijo:** ata el calendario a una lista que todavía no está diseñada.

## Preguntas abiertas

- Qué más dan los niveles cosméticos 2, 3 y 4 (el fondo de pantalla es la primera recompensa del 2,
  punto 6).
- Las únicas de Alcotana y Eleonora.
- Las tasas, el ritmo de banners y la parte de la destacada, con `econ:sim`.
