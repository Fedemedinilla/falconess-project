# ADR-0027 · La Técnica que ejecuta nace como ruleset v4 y la v3 queda igual byte a byte

- **Estado:** aceptada por el dueño (2026-12-08: «Aprobado el ADR-0027»). Pregunta del dueño:
  «¿cambia la v3 o nace una v4?». Nace una v4. Es una práctica nueva (la v3 ya cambió en el lugar
  varias veces) y pide resolver antes las cajas entre versiones (decisión 6). Las preguntas
  abiertas del final siguen abiertas hasta que el dueño las conteste.
- **Alcance:** qué ruleset lleva las perillas de «la Técnica ejecuta» y los borradores de balance del
  PR #111 (`tec-t1`, `tp-premio`, `uma-letras-x3`, `ux3-metas`); qué pasa con la v3, con sus
  partidas guardadas y con la web; qué trabajo pide la adopción. Este ADR no toca
  `packages/sim/src/rulesets/` ni `tests/golden/`: eso es un PR posterior, con aprobación del dueño.
- **Relacionadas:**
  - ADR-0010 (motor congelado y barandas B1-B8; B5 «la Agilidad es el pilar»);
  - ADR-0011 (cómo nació la v3: registro, calendario, golden, B8);
  - ADR-0012 (E1, Exigente al nivel del dueño);
  - ADR-0014 (las metas de cada Falconess son su palanca);
  - `docs/design/stats-con-verbo.md` (diseño y mediciones).
- **Reemplaza:**
  - solo para la v4: en `docs/design/barandas-balance.md:131-133` (B5, «Protege»), la Técnica deja
    de ser «situacional» y pasa a valer la mitad de la Agilidad. Para la v3 la frase sigue igual;
  - ADR-0010 §1 y §3, para la v4: se agregan reglas de motor (Técnica y letras del tramo final)
    para mover el valor de una stat, y se cambian cuatro palancas juntas. El texto de §1 congela
    «la etapa 1 de la carrera v3» (`ADR-0010-barandas-de-balance.md:19-21`), que la v4 deja como
    está, pero su alcance es «todo cambio de balance posterior»
    (`ADR-0010-barandas-de-balance.md:4-5`): la v4 también se aparta de él. Los umbrales (§2) no
    cambian (abajo, decisión 5).

## Contexto

En la carrera v3, +100 de Técnica vale entre 5 y 10 veces menos que +100 de Agilidad
(`docs/design/stats-con-verbo.md:11-17`). El dueño decidió el 2026-12-06 que cada stat sea dueña de
un verbo y que la Técnica, el Coraje y la Inteligencia valgan cada una **la mitad que la Agilidad**
(`stats-con-verbo.md:34-36`), empezando por la Técnica.

El PR #111 lo midió sin tocar los rulesets protegidos. Las perillas viven fuera de `rulesets/` y el
motor las lee por la forma del ruleset:

| Perillas                                          | Dónde                                                                    | Sin el campo (v1, v2, v3)                            |
| ------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------- |
| Técnica: aceleración, salida limpia, curva limpia | `packages/sim/src/race/technique.ts:11-30`, `techniqueOf` en `:58`       | `TECHNIQUE_OFF` (`technique.ts:33-39`), la v3 exacta |
| Letras de distancia en el tramo final             | `packages/sim/src/race/letters.ts:12-15`, `lettersOf` en `:30`           | `null`: la Agilidad no cambia (`letters.ts:55-64`)   |
| Temporada: garra y ganancias terciarias           | `packages/sim/src/season/draft-knobs.ts:11-21`, `seasonKnobsOf` en `:29` | `SEASON_KNOBS_OFF` (`draft-knobs.ts:23`)             |

El motor las lee en `packages/sim/src/race/state.ts:997-998`, `packages/sim/src/race/engine.ts:294`,
`packages/sim/src/season/rules.ts:34` y `packages/sim/src/season/training.ts:119`. Los borradores
de balance están en `apps/cli/src/balance/drafts.ts`. Cada uno conserva la versión `"v3"`
(`drafts.ts:4`, `:221`), así que juega el contenido y el calendario de la v3, con las metas
parchadas solo en memoria (`draftContent`, `drafts.ts:283-326`).

Lo que se midió, en cadena (`pnpm balance:barandas -- --draft <nombre>`, bases v3a y v3b):

- **`tec-t1` solo no alcanza.** La carrera llega a la mitad sin romper B1-B3, B5 ni B6, pero E1
  falla (Peregrina 87,4-89,5 %) y B4 queda FRÁGIL (Caracara, cota 65,0 %)
  (`stats-con-verbo.md:155`, `:160`).
- **La meta de Técnica de la atenta no lo arregla.** Subirla de 550 ‰ a 700 u 850 ‰ empeora B4 y
  E1 (`stats-con-verbo.md:176-183`).
- **`tp-premio`**, pares de entrenamiento elegidos por el dueño (`stats-con-verbo.md:223`), más las
  metas propias de Caracara y Peregrina (`tp-premio-g2`), pasa (`stats-con-verbo.md:236-238`).
- **`uma-letras-x3`**, opción 2 de las letras (`drafts.ts:168-174`), hace la temporada fácil:
  cada Falconess corre sus metas en sus A (`stats-con-verbo.md:293-308`).
- **`ux3-metas`** recalibra el campo de las metas de cada una (ADR-0014) y **pasa todas las
  barandas** (`stats-con-verbo.md:327-331`).

Agregar reglas de carrera y cambiar el valor de una stat choca con ADR-0010 §1 («ninguna regla de
motor se agrega o se cambia para mover un número de balance»,
`docs/decisions/ADR-0010-barandas-de-balance.md:19-21`) y con la regla 5 del flujo de CLAUDE.md
(`CLAUDE.md:26-30`). `stats-con-verbo.md:337-340` deja la pregunta abierta: o cambia la v3 (se
mueven sus golden y la forma en que se repiten sus temporadas guardadas) o nace una v4.

## Decisión

1. **Nace una v4. La v3 queda igual byte a byte** en motor, constantes y calendario (el contenido
   compartido no tiene versión, decisión 6). La v4 es un ruleset nuevo del registro, como lo
   fue la v3 sobre la v2 (`packages/sim/src/rulesets/index.ts:60-81`). La v3 conserva sus
   constantes, su calendario (`packages/content/calendars/v3.json`), sus golden (`tests/golden/v3/`)
   y su motor congelado. Las perillas siguen apagadas en la v3: un ruleset sin los campos
   `technique`, `letters` o `seasonDraft` lee los valores apagados (tabla de arriba).

2. **Qué prende la v4.** Es la cadena de cinco borradores `ux3-metas` → `uma-letras-x3` →
   `tp-premio-g2` → `tp-premio` → `tec-t1` (`drafts.ts:54-199`): los cuatro del pedido más
   `tp-premio-g2`, que son las metas propias de Caracara y Peregrina sobre `tp-premio`. Nada más.

   **Técnica (`tec-t1`, `drafts.ts:54-57`):**

   | Perilla                     | v3         | v4        | Qué hace                                             |
   | --------------------------- | ---------- | --------- | ---------------------------------------------------- |
   | `curvesTechPm`              | 0          | 300       | la curva lee `A·0,7 + T·0,3` (curva limpia)          |
   | `dashTechPm`                | 0          | 250       | la salida de 24 m/s² llega más lejos con más Técnica |
   | `landBasePm` / `landTechPm` | 900 / 60   | 830 / 200 | aterrizaje limpio, con el pivote en Técnica 600      |
   | `accK0` / `accK1Pm`         | 600 / 1000 | igual     | la aceleración no cambia                             |
   | `dashMaxPm`                 | 1000       | igual     |                                                      |

   (v3: `technique.ts:33-39`; `landBasePm` y `landTechPm` en
   `packages/sim/src/rulesets/v3/constants.ts:748-749`.) Con `dashTechPm` prendido, el motor
   corta el último tick de la salida justo en su fin (`engine.ts:294`, `:581-584`) y escribe el
   evento `cleanStart` («Salida limpia») en el registro (`packages/schema/src/race.ts:572`,
   `packages/sim/src/race/log.ts:387-388`, `engine.ts:569-572`; una vez por corredora, y nunca para el
   arranque que sigue a un choque, `engine.ts:995-997`). La v3 nunca lo emite.

   **Entrenamiento (`tp-premio`, `drafts.ts:108-118`):**

   | Qué                                   | v3                        | v4                                                 |
   | ------------------------------------- | ------------------------- | -------------------------------------------------- |
   | Secundaria de `train:technique`       | Agilidad                  | Resistencia                                        |
   | Secundaria de `train:simulator`       | Técnica                   | Agilidad                                           |
   | Secundarias de Agilidad y Resistencia | Técnica y Coraje          | igual                                              |
   | Falla fija del vuelo de riesgo        | 120 ‰                     | 60 ‰                                               |
   | Vigor del vuelo de riesgo             | 30                        | 25                                                 |
   | Lo que paga el vuelo de riesgo        | Coraje 1200, Agilidad 500 | Coraje 1400, Agilidad 300, Técnica 300 (terciaria) |
   | Garra (`gritPm`)                      | 0                         | 0: queda apagada                                   |

   (v3: `packages/sim/src/rulesets/v1/constants.ts:54-55`, `:61`, `:72`, `:250-256`, heredados por
   la v2 y la v3.) La garra no entra: con ella, E1 corta una temporada en `owner-level.ts:58`
   (`stats-con-verbo.md:212-214`).

   **Letras de distancia (`uma-letras-x3`, `drafts.ts:170-174`):** en la fase final la Agilidad del
   crucero se multiplica por la letra de la distancia: S 2000, A 1700, B 1000, C 370, D 150, E 50,
   F 10 y G 0 ‰. Las letras de vuelo de la v3 (`distancePm`, `v3/constants.ts:703`) quedan en 0.
   Las letras de cada Falconess (contenido) no cambian.

   **Metas (`ux3-metas`, `drafts.ts:192-199`, sobre los parches de `tp-premio-g2`,
   `drafts.ts:134-146`):** el campo rival (`fieldPm`) de cada meta, y la Némesis donde cambia.
   Salen de aplicar `draftContent("v3+ux3-metas", …)` a `calendars/v3.json` (corrido para este
   ADR):

   | Falconess | Modo     | v3                                                     | v4                                                 |
   | --------- | -------- | ------------------------------------------------------ | -------------------------------------------------- |
   | Peregrina | Normal   | S10 y S20 700, S30 y S40 850, S48 900                  | S10 y S20 735, S30 y S40 893, S48 945              |
   | Peregrina | Exigente | S10-S40 850, S48 900, Némesis piso 950 y excedente 900 | campos iguales; Némesis piso 1000 y excedente 1000 |
   | Cernícala | Normal   | todas 1000                                             | todas 1050                                         |
   | Cernícala | Exigente | S12-S46 1000, S48 1050                                 | S12-S46 1100, S48 1155                             |
   | Caracara  | Normal   | todas 1000; S46 Némesis excedente 500                  | S12 1050, S24-S46 998; S46 Némesis excedente 300   |
   | Caracara  | Exigente | S12-S46 1000, S48 1100                                 | S12-S46 1050, S48 1155                             |

   En la v4 son contenido propio: un calendario `calendars/v4.json` con sus `goals` y
   `exigenteGoals` (`packages/schema/src/calendar.ts:38`, `:43`). `calendars/v3.json` no cambia.

   La cadena solo da metas a las tres de B4 (`drafts.ts:192-199`; B4 mide a Peregrina, Cernícala y
   Caracara, `barandas.json:84`). Las otras siete del calendario (`calendars/v3.json` tiene metas
   de diez), entre ellas Alcotana y Eleonora, que salen al lanzamiento (`docs/ROADMAP.md:72`),
   corren en la v4 con la Técnica, las letras del tramo final y los pares nuevos, pero con sus
   metas de la v3 copiadas y sin medir. «Pasa todas las barandas» vale para las tres. Antes de
   adoptar se miden las siete con `pnpm balance:sr` o con B4 ampliada [SIN VERIFICAR: cómo quedan
   con las letras de la opción 2].

   **Medido en la adopción (2026-12-09):** `pnpm sim:season-batch -- --runs 1000 --falconess <id>
   --ruleset v3|v4` (política de referencia, semillas `batch-0` … `batch-999`; `balance:sr` ya no
   existe, ADR-0026). Temporadas Normal con nota ≥ B, v3 → v4: Alcotana 74 → 88 %, Azora 66 → 76,
   Chimanga 60 → 62, Eleonora 53 → 64, Lanaria 56 → 65, Mixta 68 → 83, Primilla 75 → 79; las tres
   de B4 casi no se mueven (Peregrina 82 → 83, Cernícala 85 → 84, Caracara 78 → 79). Sin sus
   propias metas, la v4 les hace la temporada más fácil a las siete (+2 a +15 puntos), como pasó
   con las tres antes de `ux3-metas`. Se corrige con las metas de cada una (ADR-0014), en el
   trabajo de Alcotana y Eleonora (`docs/ROADMAP.md`, próximos pasos), no en este ADR.

   **Política de referencia:** la jugadora atenta sigue con el 550 ‰ de Técnica y el 400 ‰ de
   Coraje (`apps/cli/src/policy.ts:244-245`). La v4 no lleva el campo `attentive`
   (`policy.ts:272`). Las variantes de la meta (`tec-t1-a400` … `tec-t1-a1000`,
   `drafts.ts:77-82`) son medidas, no parte de la v4.

3. **Resultados de las barandas de la v4** (antes: v3; después: la cadena `ux3-metas`, que la v4
   reproduce):

   `pnpm balance:barandas` completo, bases v3a y v3b, cabeza `79fa32f` (motor `5186c313db53`), con
   la v3 sin borrador, con `tec-t1` solo y con `ux3-metas`:

   | Baranda | v3                                       | `tec-t1`                                  | `ux3-metas`                              |
   | ------- | ---------------------------------------- | ----------------------------------------- | ---------------------------------------- |
   | B1      | PASA, 17,7-36,5 %                        | FRÁGIL, 16,4-37,2 %                       | FRÁGIL, 16,4-37,2 %                      |
   | B2      | FRÁGIL, 4 dudosas                        | FRÁGIL, 4 dudosas                         | FRÁGIL, 4 dudosas                        |
   | B3      | FRÁGIL, Acecho 750 27,7 %                | FRÁGIL, Acecho 750 27,6 %                 | FRÁGIL, Acecho 750 27,6 %                |
   | B4      | PASA, cota 75,5 % (Caracara), 4,1 / 4,0  | FRÁGIL, cota 65,0 % (Caracara), 9,6 / 9,7 | PASA, cota 76,9 % (Caracara), 2,4 / 4,8  |
   | B5      | PASA, Agilidad 28,5-60,6 m, margen 6,9 m | PASA, Agilidad 26,4-57,4 m, margen 3,2 m  | PASA, Agilidad 26,4-57,4 m, margen 3,2 m |
   | B6      | PASA, 1,00                               | PASA, 0,99                                | PASA, 0,99                               |
   | B7      | PASA 3,88 ms; repetida, FALLA 5,64 ms    | FRÁGIL, 4,61 ms                           | PASA 4,10 ms; repetida, FRÁGIL 4,39 ms   |
   | B8      | PASA, 0 bytes (17 chequeos)              | PASA, 0 bytes                             | PASA, 0 bytes                            |
   | E1      | PASA, 78,6-80,9 %                        | **FALLA**, Peregrina 87,4-89,5 %          | PASA, 67,9-75,4 %                        |

   E1 de `ux3-metas` por Falconess: Peregrina 67,9-68,8, Cernícala 72,8-74,8, Caracara 73,6-75,4.
   B7 es la mediana de cinco corridas contra 5 ms (`barandas.json`, B7): la v3 sin cambios dio 3,88
   y 5,64 ms en dos corridas seguidas de la misma máquina, así que su veredicto mide el corredor,
   no el borrador (ADR-0023). B1 pasa de PASA a FRÁGIL con `tec-t1`: el Remate de la Escalera a
   300 queda en 16,4 % y su intervalo (14,6-18,3) baja del piso de 15.

4. **B5 en la v4: la Técnica vale la mitad de la Agilidad.** Lo decidió el dueño el 2026-12-06
   (`stats-con-verbo.md:34-36`). Con `tec-t1`, +100 de Técnica vale 20,7 m contra 41,3 m de
   Agilidad a nivel 450, una razón de 0,50 (`stats-con-verbo.md:138-142`), y la Agilidad sigue
   primera en todas las pistas con 3,2 m de margen (`stats-con-verbo.md:156`). La puerta de B5 no
   cambia (la Agilidad vale más que cada otra stat, `apps/cli/src/balance/barandas.json:92-106`).
   Cambia lo que protege: para la v4 la Técnica ya no es «situacional».

5. **Los umbrales no cambian.** B1-B8 y E1 quedan como están (`barandas.json:35-188`). Las cifras de
   la v4 se miden contra los mismos umbrales y, para que el antes y el después sean pareados, en las
   mismas bases de semillas (v3a y v3b, `barandas.json:10`).

6. **Las partidas v3 siguen en la v3, para siempre.** Una partida guardada es la semilla y sus
   entradas, con la versión en que se jugó (`apps/web/src/game/run.ts:1-5`). Se repite con
   `getRuleset(state.rulesetVersion)` (`apps/web/src/game/controller.ts:158`, `:338-339`), y el
   motor rechaza avanzar un estado con otro ruleset (`packages/sim/src/season/advance.ts:73-75`).
   Nada se migra. Una temporada v3 a medio jugar el día de la adopción termina en la v3. Sus cajas
   conservan su `rulesetVersion` (`packages/schema/src/blackbox.ts:40`).

   «Igual byte a byte» quiere decir motor, constantes y calendario. El resto del contenido no tiene
   versión: `loadSeasonContent` cambia solo el calendario y toma todo lo demás de `loadContent()`,
   compartido (`packages/content/src/node.ts:75-85`). Un cambio en `packages/content/falconess/`,
   en las habilidades o en las pistas sigue moviendo la repetición de las partidas v3, como el
   crecimiento de Técnica de Alcotana en #110 (`9ec8f79`). Para que la v3 quede fija de verdad,
   ese contenido también necesitaría versión [decisión del dueño].

   Desde la adopción la v3 ya no se mide en las barandas (punto 5 de la adopción): queda para
   repetir sus partidas, con metas que nadie vuelve a calibrar. Una repetición pegada sin versión se
   lee como del ruleset actual (`apps/web/src/game/run.ts:69`), o sea como v4: el PR de adopción
   hace que la exportación de la CLI lleve la versión, o que la lectura rechace las repeticiones
   sin versión.

   **Las cajas tienen que poder cruzar versiones antes de mover `CURRENT_RULESET`.** La home y la
   elección de padres muestran solo las cajas de la versión de la temporada
   (`apps/web/src/mobile/home/Home.tsx:236`, `apps/web/src/mobile/SelectScreen.tsx:77`), pero
   `addBox` cuenta todas las cajas, de cualquier versión, contra los lugares
   (`apps/web/src/game/boxes.ts:62-72`; 20 lugares, `packages/content/gacha.json:42`). Con 20 cajas
   v3, la caja de la primera temporada v4 queda en espera, `full` se vuelve verdadero
   (`SelectScreen.tsx:84`), «Empezar» se deshabilita (`SelectScreen.tsx:132`, `:421`) y
   `InventoryFull` recibe solo las cajas filtradas (`SelectScreen.tsx:337-340`), así que no deja
   sacar las v3 [SIN VERIFICAR: que `InventoryFull` no lea las cajas por otro lado; no se probó en
   el navegador]. Es un bloqueo, no una pregunta: la adopción hace que las cajas se usen entre
   versiones, o al menos que se vean y se puedan sacar, y un e2e lo prueba con 20 cajas v3
   sembradas. Sin eso, la herencia (ADR-0013) y la economía (ADR-0021) se cortan por versión.

7. **Después de la adopción la web juega la v4 por defecto.** `CURRENT_RULESET` pasa a ser la v4
   (`index.ts:74-75`). Toda temporada nueva (`controller.ts:161-172`) y la carrera libre
   (`apps/web/src/race/FreeRace.tsx:39-40`) empiezan en la v4.

8. **El motor de la v4 queda congelado al adoptarse,** con las mismas reglas que ADR-0010 da a la v3.
   Lo que siga de «stats con verbo» (Coraje e Inteligencia, `stats-con-verbo.md:341-347`) va a una
   versión siguiente, salvo que el dueño prefiera esperar y adoptar todo junto (preguntas
   abiertas).

## Por qué una v4 y no cambiar la v3

Hasta ahora la v3 cambió en el lugar y aceptó que sus partidas guardadas se repitieran distinto:
constantes de temporada (`3f75b02`, `7fc5e33`, `6c20d6d`), reglas de temporada (ADR-0016, ADR-0018,
ADR-0020) y metas (`calendars/v3.json`: ADR-0014, ADR-0015, ADR-0019 y #51). ADR-0019 lo dejó
escrito:
«Una temporada v3 grabada antes de este cambio se reproduce con las metas nuevas: puede terminar
distinto en sus metas finales» (`ADR-0019-metas-de-farmeo-y-nemesis.md:87-89`), y sus partidas e2e
se regeneran con un comando (`:85-86`). La lección del 2026-12-05 pide revisarlo, no lo prohíbe:
«Antes de mover un número de contenido que el motor lee, buscar si hay partidas que lo usan»
(`CLAUDE.md:187`). **Que la v3 quede igual es una práctica nueva, no una continuidad.** Las razones
para adoptarla ahora:

- **Esta vez cambia la carrera, no la temporada.** Lo que se cambió en el lugar fueron temporada,
  metas y campo; los golden v3 se regrabaron por el campo, «the engine did not change» (mensajes de
  `547eaee` y `656b417`). El cambio de carrera anterior, el vuelo, nació como versión: la v3 al
  lado de la v2 (`docs/decisions/ADR-0011-carrera-v3-vuelo.md:122-124`). Y ADR-0010 §1 fija la
  etapa 1 de la carrera v3 (`ADR-0010-barandas-de-balance.md:19-21`). Las dos rutas se
  apartan del espíritu de §1 (se agrega una regla de motor para mover el valor de una stat;
  «Reemplaza», arriba). La v4 lo limita a un ruleset nuevo y deja la carrera v3 como estaba.
- **Las partidas v3 se repiten desde la semilla y las entradas.** El estado no guarda los números
  que lee el motor, así que cambiar la carrera v3 cambia cada carrera de cada temporada guardada, no
  solo sus metas finales. [SIN VERIFICAR: si la demo pública guarda partidas de terceros que el
  dueño quiera proteger; el motivo de fondo de la práctica nueva lo da el dueño.]
- **Golden y B8.** Cambiar la v3 obliga a regrabar sus golden, como ya pasó en `547eaee` y
  `656b417`. B8 hoy no controla la v3: la imprime como informe (`balance-barandas.ts:338`), y la
  vigilan sus golden (`barandas.json:142-144`, chequeo `golden`) y los interruptores `off-*`
  (`invariance.ts:39-56`). Con una v4, la v3 pasa a tener una referencia propia en B8 (punto 4 de
  la adopción), cosa que el cambio en el lugar no da.
- **«Los rulesets viejos no se borran»** (`CLAUDE.md:15`; `docs/BRIEF.md:56`). Cambiar la v3 en el
  lugar no la borra, pero la v3 que jugaron las partidas guardadas deja de existir; una v4 es un
  ruleset nuevo al lado del viejo.
- **Una palanca por cambio** (ADR-0010 §3) no prevé un ruleset nuevo: la v4 cambia cuatro cosas
  juntas y por eso figura en «Reemplaza». Cada pieza se midió sola, en cadena (Contexto).
- **Las metas de una Falconess son su palanca** (ADR-0014): en una v4 viven en su propio
  calendario, sin reescribir las de la v3.

## Alternativas descartadas

- **Cambiar la v3 en el lugar.** Es la práctica vigente para la temporada y las metas (arriba), y
  su costo conocido es regenerar los golden v3 y las partidas de `apps/web/e2e/saves/`. A favor:
  no parte las cajas ni la herencia entre versiones (decisión 6), y hay un solo juego que se mide y
  se balancea. En contra: cambia las reglas de la carrera v3, que ADR-0010 §1 fijó, y cada carrera
  de cada temporada guardada.
- **Cambiar la v3 en el lugar mientras el juego no se lanzó, y congelar con una versión nueva
  recién en el lanzamiento.** Sin lanzamiento (`docs/ROADMAP.md:47`: demo pública), las partidas
  v3 son de la demo y del dueño. Las tres stats con verbo (Técnica, Coraje, Inteligencia,
  `stats-con-verbo.md:341-347`) entrarían sin v5 ni v6, habría un solo calendario de 853 líneas
  donde escribir las metas que faltan de Alcotana y Eleonora (`docs/ROADMAP.md:90-93`), y las cajas
  no se cortarían. En contra: la carrera v3 deja de estar fija justo cuando ADR-0010 la fijó, y la
  repetición de las partidas de la demo cambia [la razón por la que se descarta la da el dueño].
- **Una v4 con `tec-t1` solo.** Falla E1 (Peregrina 87,4-89,5 %) y deja B4 FRÁGIL
  (`stats-con-verbo.md:155`, `:160`).
- **Una v4 sin la opción 2 de las letras** (`tp-premio-g2`, que también pasa,
  `stats-con-verbo.md:236-238`). La letra de distancia casi no pesa ahí (≈ 3 m por paso,
  `stats-con-verbo.md:254-256`), y el dueño eligió que la C cueste lo que en Umamusume
  (`drafts.ts:168-169`) [SIN VERIFICAR: la elección del dueño solo consta en ese comentario y en el
  pedido de este ADR].
- **Subir la meta de Técnica de la atenta** para que la Técnica «se entrene a la par». Empeora B4 y
  E1 (`stats-con-verbo.md:176-183`).
- **Dejar las perillas como borradores para siempre.** El juego nunca tendría lo que decidió el
  dueño, y los borradores conservan la versión `"v3"` (`drafts.ts:4`), así que ninguna partida
  podría jugarlos.

## Consecuencias

### El trabajo de adopción (PR aparte, con aprobación del dueño)

Tocar `packages/sim/src/rulesets/` y `tests/golden/` pide aprobación explícita (`CLAUDE.md:34`).
Es el mismo camino que la v3 (ADR-0011 §6-§8):

1. **Ruleset.** Agregar `packages/sim/src/rulesets/v4/constants.ts` (`RULESET_VERSION = "v4"`,
   `RACE` con el aterrizaje, `SEASON` con el vuelo de riesgo, `TRAINING_SECONDARY` con los pares,
   `FLIGHT` con `distancePm` en 0, y las perillas de Técnica, letras y temporada). Sumar
   `RULESET_V4` al registro y a `getRuleset` (`index.ts:77-88`) y mover `CURRENT_RULESET`
   (`index.ts:75`). Decidir si `technique`, `letters` y `seasonDraft` pasan a ser campos tipados
   opcionales de `Ruleset` (`index.ts:19-33`), y con qué nombre: «draft» no sirve en un ruleset
   adoptado. Las perillas de `technique.ts`, `letters.ts` y `draft-knobs.ts` quedan: la v3 sigue
   leyendo sus valores apagados.
2. **Contenido.**
   - `packages/content/calendars/v4.json`: copia de la v3 con las metas de la decisión 2.
     `loadSeasonContent` la toma por la versión (`packages/content/src/node.ts:76-85`), y la web
     también (`apps/web/src/content/load.ts:85-108`); después, `pnpm vitest --clearCache`.
   - `trackDemands` de la v4, regenerado: las letras de pista salen de la sonda de B5, que cambia
     con la Técnica. Hoy la herramienta está fija en la v3 (`apps/cli/src/track-demands.ts:34`).
   - `pnpm content:validate` también para la v4: hoy valida solo
     `loadCalendar("v3")` (`apps/cli/src/content-validate.ts:25`).
   - Eventos: los que llevan `rulesets` hoy nombran solo v1 o v2 (31 archivos en
     `packages/content/events/`), así que la v4 tiene los mismos eventos que la v3
     (`packages/sim/src/season/events.ts:43`).
3. **Golden.**
   - Un set `tests/golden/v4/` con su `golden-v4.ts`, escrito dos veces con
     `pnpm golden:update -- --set v4 --yes` y byte a byte igual. Hoy `golden-update` acepta solo
     v1 y v3 (`apps/cli/src/golden-update.ts:74`).
   - Sumarlo a `test:golden` (`package.json:16`) y a `tests/repo/golden-present.test.ts:14`.
   - Los golden v1 y v3 no se tocan.
4. **B8 vigila a la v3.** Hoy la v3 es solo informe en B8 («lo vigilan sus golden»,
   `apps/cli/src/balance-barandas.ts:338`; `invariance.json` no tiene referencias de la v3). Con la
   v4, sumar a `GATED_GROUPS`
   (`apps/cli/src/balance/invariance.ts:39`) los registros v3 y unas temporadas v3 de referencia,
   grabados en `invariance.json` antes de tocar nada, con su ADR (`invariance.json:2`). Los
   interruptores `off-*` siguen siendo de la v3.
5. **Barandas sobre la v4.**
   - `barandas.json` mide la v4: `measurement.ruleset` (`:8`) y el calendario de B3 (`:72`).
   - `balance-barandas.ts` hoy fija la v3 (`:133`, `:352`): de ahí sale que los borradores se
     midan como `v3+<nombre>`. `balanceRuleset` acepta cualquier versión registrada antes del `+`
     (`drafts.ts:202-207`), así que `v4+<nombre>` no pide cambios ahí.
   - B4 sigue con las mismas Falconess (`barandas.json:84`).
6. **Otras herramientas fijas en la v3.** `econ:sim` (`apps/cli/src/economy/econ-sim.ts:38`),
   `unique-report` (`apps/cli/src/unique-report.ts:152`), `unique/measure.ts:87` y las políticas de
   S7 (`apps/cli/src/batch/options.ts:10`). La política de referencia de la v4 cae en «atenta»
   (`policy.ts:514-515`) [SIN VERIFICAR: que no haga falta nada más para la v4].
7. **Web.**
   - Las cajas: `boxToKeep` solo guarda la caja de una temporada v3
     (`apps/web/src/mobile/flow/box.ts:14`), así que sin cambiarlo una temporada v4 no deja caja.
   - Las cajas entre versiones, antes de mover `CURRENT_RULESET`: la home y la elección de padres
     las filtran por versión, y sin cambiarlo una cuenta con 20 cajas v3 no puede empezar una
     temporada después de la primera v4 (decisión 6). Un e2e lo prueba con 20 cajas v3 sembradas.
   - Una repetición pegada desde la CLI, sin versión, se toma como del ruleset actual
     (`apps/web/src/game/run.ts:69`): la exportación de la CLI lleva la versión, o la lectura
     rechaza las repeticiones sin versión (decisión 6).
   - Las invariantes del flujo miran la v3 (`apps/web/src/mobile/flow/testing/invariants.ts:437`).
   - Las diez partidas de `apps/web/e2e/saves/` llevan `"rulesetVersion": "v3"`, y el generador
     escribe la versión de `CURRENT_RULESET` (`apps/web/scripts/e2e-saves.test.ts:168`, `:203`,
     `:460`): regenerarlas después de la adopción las pasa a la v4. Decidir si los e2e siguen
     sobre partidas v3 o pasan a la v4 [SIN VERIFICAR: qué espera cada e2e que las carga].
8. **Docs.**
   - `docs/formulas.md`: las fórmulas de la Técnica, las letras del tramo final y los pares, con
     intención y rango.
   - `docs/design/barandas-balance.md`, B5: la frase de «situacionales» para la v4.
   - CLAUDE.md, regla 5 del flujo: que diga v3 y v4.

### Lo que cambia para el jugador

- Una temporada nueva corre la v4: la Técnica se ve en la salida, las curvas y los aterrizajes, el
  vuelo de riesgo falla menos y paga tres stats, y una C de distancia pesa en el tramo final. Cada
  cambio lleva su nota de una línea (ADR-0010 §3).
- La carrera muestra «Salida limpia» si la web lee el evento `cleanStart`. «Curva limpia» y
  «Aterrizaje limpio» todavía no tienen evento: el esquema define solo `cleanStart`
  (`packages/schema/src/race.ts:572`).

## Preguntas abiertas

- **¿Adoptar la v4 ya o esperar al Coraje y la Inteligencia** (`stats-con-verbo.md:341-347`)? Con
  el motor de la v4 congelado al adoptarse, lo siguiente iría a una v5. Esperar da un solo salto de
  versión, pero deja la Técnica sin jugar hasta entonces.
- **Cómo cruzan las cajas v3 a una temporada v4:** respondida por el dueño el 2026-12-09: «como
  padres, sin corte». Ver «Registro de la adopción», paso 7.
- **El costo por versión.** Cada versión repite la adopción completa (los ocho puntos de arriba,
  con unos quince lugares fijos en «v3»), suma un calendario que se mantiene en paralelo y vuelve a
  separar las cajas. Coraje e Inteligencia (`stats-con-verbo.md:341-347`) serían una v5 y una v6, o
  una espera. Ver la alternativa de cambiar la v3 hasta el lanzamiento.
- **El contenido compartido** (Falconess, habilidades, pistas) sin versión mueve las partidas v3
  igual (decisión 6). ¿Se versiona también, o se acepta?
- **Los nombres de los campos tipados** de la v4 (`technique`, `letters`, `seasonDraft`). Renombrar
  un campo de esquema pide ADR (`CLAUDE.md:36`). Estos no son del esquema, pero conviene fijarlos en
  el PR de adopción.
- **«Curva limpia» y «Aterrizaje limpio»** en el registro antes de adoptar, o después. Un evento que
  solo se emite con la perilla prendida no mueve los golden v3.

## Registro de la adopción

- **B8 (paso 4):** `v3` y `v3-seasons` grabados en `invariance.json` sobre `356b745`, antes de la v4
  (PR #123). Los 15 digests que ya había no cambiaron.
- **Ruleset y contenido (pasos 1, 2, 5, 6 y 8):** `rulesets/v4/constants.ts` es el borrador
  `ux3-metas` campo por campo (`apps/cli/src/balance/ruleset-v4.test.ts`). Las perillas pasan a ser
  campos tipados opcionales de `Ruleset`: `technique`, `letters` y `seasonKnobs` (antes
  `seasonDraft`). `calendars/v4.json` sale de aplicar el borrador a `calendars/v3.json`, con sus
  `trackDemands` medidos sobre la v4. `gacha.json` suma `feathersByRuleset.v4`, igual a la de la v3
  (sin eso, una temporada v4 pagaba las plumas de `feathersByGrade`). `CURRENT_RULESET` sigue en
  la v3 hasta el paso 7.
- **Golden (paso 3):** los doce escenarios de la v3 corridos con la v4 (`golden-v4.ts`), escritos
  con `pnpm golden:update -- --set v4 --yes` dos veces, iguales byte a byte. Los golden v1 y v3 no
  cambian.
- **Web (paso 7):** `CURRENT_RULESET` pasa a la v4. Las cajas cruzan como padres, sin corte
  (dueño, 2026-12-09): `heritable` (`apps/web/src/game/boxes.ts`) acepta toda caja de la v3 en
  adelante, la home y la elección de padres leen `readHeritableBoxes` y `boxToKeep` guarda la caja
  de una temporada v3 o v4. Las v1 y v2 siguen sin dejar caja. El e2e «twenty v3 boxes stay in a
  v4 inventory» (`apps/web/e2e/mobile-inventory.spec.ts`) siembra 20 cajas v3 y una v4 nueva:
  el inventario lleno deja desarmar una v3, la herencia ofrece las dos versiones y dos padres v3
  empiezan una temporada v4. Los e2e que arrancan con las cajas de prueba (v3) ya juegan v4 con
  padres v3. Las partidas grabadas (`e2e/saves`) quedan v3 y se repiten en la v3.
