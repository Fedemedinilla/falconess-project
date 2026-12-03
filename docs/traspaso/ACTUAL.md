# Traspaso: regla de parentesco, pruebas con dos cajas y el plan del esquema de la gacha (2026-12-03)

## Objetivo

Seguir la etapa 3 del roadmap (`docs/ROADMAP.md`, la gacha y el roster). Lo hecho: la regla de herencia
de ADR-0022 §5 en todos lados, y las pruebas jugando como quien ya tiene cajas. **Lo que sigue: el
esquema de la gacha y el nivel de las SR**, con el plan de la sección «Plan para la próxima sesión».
El dueño aprobó ese plan y contestó sus preguntas; también pidió un rediseño total de la interfaz.
El traspaso anterior está en `docs/traspaso/2026-12-02-economia-gm.md`.

## Estado

**Mergeado en esta tanda** (en `playtest-ui`):

| PR  | Qué                                                                                      |
| --- | ---------------------------------------------------------------------------------------- |
| #56 | Splash de Peregrina con sus alas plegadas, del tamaño de los otros                       |
| #57 | Prompts de Nimbus Vigil v3 para Cernícala (`docs/design/alas-y-arte.md` §10.6 y §13)     |
| #58 | Splash de Cernícala con sus alas, recorte magenta (`recorte.py --magenta`) y escala 1.22 |
| #59 | Texto no seleccionable en toda la web y las seis cajas de prueba en la GM                |
| #60 | Regla de parentesco en sim, web, CLI y arnés, y cajas legibles por colores y estrellas   |
| #61 | Todos los e2e y las partidas de `e2e/saves` arrancan con dos padres                      |
| #62 | Roadmap 1.1 y el primer borrador de este traspaso                                        |

**Abiertos:** el PR de esta versión del traspaso (`claude/traspaso-plan-esquema`).

**En curso:** nada. Ninguna rama tiene trabajo sin subir.

**Necesita al dueño:**
- ~~Contestar las cuatro preguntas del plan~~: contestadas el 2026-12-03 (abajo, «Respuestas del
  dueño»). El plan de los PR A y B está aprobado.
- **Aprobar el plan del rediseño de la interfaz** (abajo, «Rediseño de la interfaz») antes de las
  pantallas de la inicial, la gacha y la colección.
- Aprobar las bandas y los números de las SR (`docs/design/sr-temporadas.md`, «Estado»).
- El arte de las seis SR que no tienen (solo Eleonora tiene splash y chibi).
- Medir con una persona cuánto dura una temporada repetida.

## Decisiones tomadas en esta sesión

Del dueño (2026-12-03):
- **La regla de parentesco va en las temporadas nuevas y en todos lados:** web, CLI, arnés de E1 y
  balance. Las partidas guardadas viejas se siguen cargando.
- **Las filas rosas de la tarjeta de caja** son la letra de posición o de distancia que hereda. Los
  colores son azul para la stat, rosa para la letra, verde para la única y gris para las
  habilidades.
- **Seis cajas de prueba de Agilidad ★★★,** dos de cada SSR, y todas las pruebas arrancan con dos de
  ellas como padres: «un jugador con dos cajas nunca vuelve a hacer una temporada con los stats
  base».
- **Ningún texto se selecciona con el mouse** (en escritorio, un doble clic rápido seleccionaba la
  palabra del botón).
- **Cernícala ocupa en el menú lo mismo que Peregrina:** `scale` 1.22 en su arte
  (`apps/web/src/mobile/art.ts`).

Mías:
- `newSeason` valida y `startSeason` no: una temporada nueva entra siempre por `newSeason`
  (`packages/sim/src/season/kin.ts:33`), y una partida guardada se repite por `startSeason`.
- En el arnés de E1 la caja padre es de otra Falconess (`apps/cli/src/balance/jobs.ts`, `e1Box`).
  La temporada da igual; solo cambia la suerte de la caja que deja, porque sale del hash de sus
  entradas.
- Al elegir una Falconess, se sacan sus propias cajas ya elegidas, con un aviso
  (`#m-herencia-aviso`).
- Las pruebas sin padres son solo:
  - la primera temporada de una jugadora nueva (`startMobile(page, id, { parents: 0 })`, el consejo
    de rango);
  - los tests que traen sus propias cajas: inventario lleno, cuenta de la GM, parentesco y herencia.

## Cómo se prueba ahora

- **e2e:**
  - `startMobile` siembra las cajas, elige dos padres y pasa la tarjeta de herencia
    (`apps/web/e2e/mobile-helpers.ts:355`);
  - un spec que arranca a mano usa `seedTestBoxes` antes de `goto`, `pickParents` después de elegir
    la Falconess y `passStartCard`;
  - la tarjeta sale después del prólogo de Peregrina.
- **Partidas de `e2e/saves`:**
  - `testParents` por defecto (`apps/web/scripts/e2e-saves.test.ts`);
  - se regeneran con `WRITE_SAVES=1 npx vitest run scripts/e2e-saves.test.ts` desde `apps/web`.
- **Los e2e corren sobre `vite preview` del build:** antes de un spec suelto, hay que correr
  `npx vite build`, `npx vite build --mode artifact` y `npx vite build --mode gm --outDir dist-gm`.
- **Los tests unitarios se corren desde la raíz** (`pnpm test`). Desde `apps/web`, vitest levanta los
  specs de Playwright y falla.

## Verificación

- **#61:**
  - `npx playwright test` completo: 289 pasan y 2 quedan saltados, igual que antes;
  - `pnpm test`: 1992 tests pasan;
  - `pnpm typecheck` y `pnpm lint` pasan;
  - CI en verde (e2e, verify, bench, batch-smoke, barandas-quick).
- **#60:**
  - CI en verde después de arreglar 4 e2e que usaban cajas de Peregrina para Peregrina;
  - la sonda de E1 (40 temporadas, base e1a) dio igual antes y después: 30/32/26 completadas.
- **Producción:** `version.txt` mostró el sha de #58 y los hashes de los splash coincidieron con el
  repo.

## Plan para la próxima sesión: el esquema de la gacha y el nivel de las SR

Es la etapa 3, pasos 2 y 3, del roadmap. **El plan ya se le presentó al dueño; falta su OK y sus
respuestas.** CLAUDE.md pide plan primero para todo cambio en sim, esquema o rulesets.

### Lo que ya existe

- **`Falconess.rarity`** («SSR» o «SR», sin él SSR) está desde el #51
  (`packages/schema/src/falconess.ts:122`), y las 7 SR lo llevan.
- **La regla de parentesco** (`packages/sim/src/season/kin.ts:16`, `:33`) está desde el #60.
- **La gacha pura** está en `packages/sim/src/gacha/roll.ts`:
  - `rollGacha`, línea 57;
  - `sparkExchange`, línea 96.

  Hoy una Falconess que el código no conoce cuenta como la rareza más alta del pozo, y el spark
  ofrece solo la destacada.
- **El pozo** (`packages/content/gacha.json:45`) todavía tiene las tasas viejas (SSR 8, SR 60, R 932)
  y solo las tres SSR.
- **La cuenta** (`packages/schema/src/account.ts:9`) tiene plumas, temporadas pagadas, botella
  diaria y botellas por primera nota. Su valor nuevo es `NEW_ACCOUNT`
  (`packages/sim/src/account/account.ts:8`).

### PR A: cuenta, pozo y spark (no toca la temporada)

1. **`AccountState`.** Todo aditivo: sigue siendo `v: 1`, con valores por defecto, y las cuentas
   guardadas cargan igual. Campos nuevos:
   - `starter?`: la SSR inicial elegida. Sin ella, la próxima vez se ofrece la elección (paso 4 del
     roadmap).
   - `owned: { [id]: copias }`: cuántas veces salió cada Falconess, incluida la primera.
   - `srSeasons: { [id]: n }`: temporadas completas con cada SR.
   - `spark?: { pool, points }`: si el dueño dice que sí a la pregunta 4.
2. **El pozo** (ADR-0022 §2):
   - tasas SSR 30 ‰, SR 970 ‰ y R 0 (`Rarity` sigue teniendo R para los bastidores);
   - `items` con las 3 SSR y las 7 SR;
   - `featured` vacío hasta que exista la SSR destacada (Pepita), con `featuredSharePm` 500.
3. **La gacha:**
   - la rareza de cada Falconess sale del contenido (`rarityOf` lee `Falconess.rarity`);
   - los puntos topan en `pool.pity` (150);
   - `sparkExchange` ofrece cualquier SSR del pozo;
   - `carrySpark(points)` pasa la mitad, redondeada hacia abajo, al banner siguiente.

   Cada regla lleva primero su test que falla.
4. **Funciones puras de la cuenta** (`packages/sim/src/account/`):
   - `grantPulls` suma copias a `owned`;
   - `srLevel(account, id)` da el nivel por copias más temporadas;
   - `ssrCosmeticLevel` da los niveles 2, 3 y 4 con 1, 3 y 5 copias extra (ADR-0022 §4).

   Los umbrales van en el contenido (`gacha.json`, `account`).
5. **Verificación:** `pnpm typecheck && pnpm test`, `pnpm content:validate`, y `pnpm econ:sim` para
   ver que corre. Actualizar el simulador con las tasas nuevas es el paso 8, aparte.

### PR B: el nivel de una SR en la temporada (motor)

1. **La entrada `start`** (`packages/schema/src/season.ts:51`) lleva `srLevel` opcional, de 1 a 5;
   sin él, 1.
   - El nivel queda fijo al empezar, así una partida guardada se repite exacta.
   - `newSeason` rechaza un nivel en una SSR o fuera de rango.
2. **El crecimiento:** en `packages/sim/src/season/training.ts:52`, el crecimiento de cada stat suma
   `growthPm[nivel]` de una tabla del contenido.
   - Con nivel 1 suma 0: v1, v2, los golden, B8 y todas las partidas quedan iguales byte a byte.
   - No toca `rulesets/`: el crecimiento ya es una palanca de contenido.
3. **La medida:**
   - `pnpm balance:sr` (`apps/cli/src/balance/sr-report.ts`) gana un `--level`.
   - Se miden las 7 SR en nivel 5, con la tabla inicial 0 / 10 / 20 / 30 / 40 ‰.
   - La meta: en las dos bases, cada SR sigue por debajo de su SSR en Normal ≥ B, Exigente
     completa, total de stats y estrellas de la caja.
   - La tabla final va con su reporte en el PR.
   - Regla del dueño (ronda 6c de `sr-temporadas.md`): la misma palanca para todas las SR, nada por
     Falconess.
4. **Documentar la fórmula** en `docs/formulas.md` antes de implementarla (CLAUDE.md, convenciones).

### Respuestas del dueño (2026-12-03)

El dueño aprobó el plan y aceptó las cuatro recomendaciones:
1. **El nivel de una SR sube el crecimiento de todas sus stats por igual.** Es la misma palanca para
   todas las SR, como en la ronda 6c.
2. **Los puntos de nivel** son las copias repetidas más las temporadas jugadas:

   | Nivel | Puntos |
   | ----- | ------ |
   | 1     | 0      |
   | 2     | 2      |
   | 3     | 5      |
   | 4     | 10     |
   | 5     | 20     |

3. **Solo una temporada completada (semana 48) suma un punto.** Una cortada por una meta fallada no
   suma.
4. **El spark por banner entra ya en este esquema de la cuenta** (`spark: { pool, points }`).

### Después de los PR A y B (etapa 3, pasos 4 a 8)

1. **La elección de la inicial:**
   - animación y tres cartas con stats, única y un poco de historia;
   - el texto sigue `docs/design/biblia-escritura.md` y `docs/design/investigacion-personajes.md`,
     en neutro latino.
2. **La pantalla de la gacha:**
   - las probabilidades antes de tirar;
   - el spark;
   - el aviso de los puntos que pasan («tus 140 puntos ahora son 70»).
3. **La colección:** copias, niveles cosméticos de las SSR y niveles de las SR.
4. **Solo se elige para correr una Falconess que el jugador tiene.** La GM tiene todas.
5. **El modo historia de cada SSR se abre al tenerla.** El de Nina es para todas.
6. **`econ:sim`:** tasas, copias, spark y semanas hasta el tope de una SR.

## Rediseño de la interfaz (dueño, 2026-12-03)

Con la gacha, la colección, las copias, los niveles y cada vez más cajas negras, la interfaz de hoy
se vuelve un caos: listas de filas una debajo de otra. Algunos ejemplos son la herencia de la
pantalla de elección (`apps/web/src/mobile/SelectScreen.tsx:205`) y el inventario lleno (`:398`).
**El dueño pide un rediseño total de los menús principales y de las listas.** Va antes de las
pantallas de los pasos 4 a 8 de la etapa 3, con un plan que el dueño aprueba primero.

**Referencia:** la lista de legados de Umamusume («Veteran Roster»), en
`docs/design/referencias/umamusume-lista-legados.webp`. Lo que tiene:
- **Grilla de retratos:** redondos, 5 por fila, con desplazamiento, en vez de filas de texto.
- **Sello de nota:** arriba a la derecha de cada retrato (A, A+, B+…).
- **Tres chips cortos con estrellas** debajo de cada retrato:
  - azul, la stat (SPD, STA, PWR);
  - rosa, la aptitud (TURF, MILE, LATE, PACE…);
  - verde, la única (UNIQ).
- **Abajo de la lista:**
  - un contador «Registrados 72/200»;
  - un botón de filtros;
  - un orden a elección (por factores, ascendente o descendente).
- **Dos botones grandes:** «Volver» y «Transferir».
- **Barra de navegación fija abajo de todo:**
  - 5 íconos grandes: Mejorar, Historia, Inicio, Carrera y Gacha;
  - la sección en la que estás, resaltada.

**Lo que ya sirve:** nuestras cajas usan los mismos colores, que son los de `BoxFactors` y
`factorRows` (`apps/web/src/mobile/BoxCard.tsx:66`, `:25`, PR #60):
- azul, la stat;
- rosa, la letra de posición o de distancia;
- verde, la única;
- gris, las habilidades.

**La idea a proponer en el plan:**
- **Grilla:** las cajas pasan a una grilla compacta de retratos con nota y chips. El detalle completo
  se ve al tocar una.
- **Filtros y orden:** por Falconess, stat, nota y estrellas.
- **Navegación principal por pestañas** abajo, con lugar para:
  - la temporada;
  - la gacha;
  - la colección y las cajas;
  - la historia.
- **Lo que sigue valiendo:** el flujo por beats de `#juego` (ADR-0017), el panel ancho de escritorio
  y las lecciones de diseño del celular de CLAUDE.md.

El plan tiene que decir:
- qué pantallas cambian;
- cómo se navega entre ellas;
- qué pasa con el menú de la semana;
- qué e2e se rehacen.

## Próximos pasos

1. Leer este traspaso y `docs/decisions/ADR-0022-gacha-ssr-sr-e-inicial.md` entero.
2. El PR A (aprobado), en una rama `claude/<tema>` hacia `playtest-ui`, con el test que falla
   primero y commits chicos.
3. El PR B (aprobado, con las respuestas de arriba), con el reporte de `pnpm balance:sr --level` en
   el PR.
4. El plan del rediseño de la interfaz, para que el dueño lo apruebe.
5. Los pasos 4 a 8 de la etapa 3 sobre el diseño nuevo, en el orden de «Después de los PR A y B».
6. Arte, en paralelo:
   - las alas de Kaminari v3 y de Caracara;
   - el sistema de capas de alas (`docs/design/alas-y-arte.md` §11);
   - los cuatro bastidores SR;
   - el color de estela de cada SSR en el esquema.

## Riesgos y dudas abiertas

- **Las cajas de prueba son todas de Agilidad ★★★:**
  - una prueba que dependa de otra stat heredada necesita sus propias cajas;
  - las inspiraciones de las semanas 24 y 40 salen seguido, y `settle` las pasa.
- **El test de movimiento 6.2** ahora mide la tarjeta de herencia bajo la salida del prólogo, no el
  menú: el menú bajo una escena que se va solo se prueba en una temporada sin padres.
- **Las capturas de `motion-shots`** (fuera de la corrida normal) también arrancan con las cajas de
  prueba. «scene-leave» muestra la tarjeta debajo de la salida.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que la tarjeta de herencia entre igual en un teléfono de 640 px de alto con las dos
  cajas de prueba. Los e2e de 640 px no la miran.
