# Traspaso: arte de los splash, regla de parentesco y pruebas con dos cajas (2026-12-03)

## Objetivo

Seguir la etapa 3 del roadmap (`docs/ROADMAP.md`, la gacha y el roster) con la regla de herencia de
ADR-0022 §5 hecha en todos lados, y dejar las pruebas jugando como juega quien ya tiene cajas. El
traspaso anterior está en `docs/traspaso/2026-12-02-economia-gm.md`.

## Estado

**Mergeado en esta tanda** (en `playtest-ui`):

| PR  | Qué                                                                                      |
| --- | ---------------------------------------------------------------------------------------- |
| #56 | Splash de Peregrina con sus alas plegadas, del tamaño de los otros                       |
| #57 | Prompts de Nimbus Vigil v3 para Cernícala (`docs/design/alas-y-arte.md` §10.6 y §13)     |
| #58 | Splash de Cernícala con sus alas, recorte magenta (`recorte.py --magenta`) y escala 1.22 |
| #59 | Texto no seleccionable en toda la web y las seis cajas de prueba en la GM                |
| #60 | Regla de parentesco en sim, web, CLI y arnés, y cajas legibles por colores y estrellas   |

**Abiertos:**

| PR  | Rama                      | Qué                                                                 |
| --- | ------------------------- | ------------------------------------------------------------------- |
| #61 | `claude/e2e-dos-cajas`    | Todos los e2e y las partidas de `e2e/saves` arrancan con dos padres |
| —   | `claude/roadmap-traspaso` | Roadmap 1.1 y este traspaso                                         |

**En curso:** nada.

**Necesita al dueño:**
- Mergear #61 y el PR de este traspaso.
- Aprobar las bandas y los números de las SR (`docs/design/sr-temporadas.md`, «Estado»).
- El arte de las seis SR que no tienen (solo Eleonora tiene splash y chibi).
- El plan del nivel de las SR (copias y temporadas jugadas) antes de tocar `packages/sim`.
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
    (`apps/web/e2e/mobile-helpers.ts`, en la rama de #61);
  - un spec que arranca a mano usa `seedTestBoxes` antes de `goto`, `pickParents` después de elegir
    la Falconess y `passStartCard`;
  - la tarjeta sale después del prólogo de Peregrina.
- **Partidas de `e2e/saves`:**
  - `testParents` por defecto (`apps/web/scripts/e2e-saves.test.ts`, en la rama de #61);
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

## Próximos pasos

1. Mergear #61 y este traspaso.
2. Con los números de las SR aprobados, el esquema de ADR-0022: rareza de cada Falconess, y en la
   cuenta la inicial, las copias y las temporadas por SR. Plan primero.
3. El plan del nivel de las SR.
4. La elección de la inicial, la pantalla de la gacha y la colección (etapa 3, pasos 4 a 8).
5. Arte:
   - las alas de Kaminari v3 y de Caracara;
   - el sistema de capas de alas (`alas-y-arte.md` §11);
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
