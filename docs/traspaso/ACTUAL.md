# Traspaso: barandas en el CI, cinco arreglos, la demo con las cinco y el rendimiento en el celular (2026-12-06)

## Objetivo

1. Cerrar las tareas técnicas que quedaron del traspaso anterior (#98-#104).
2. Poner las cinco iniciales en la demo normal, con arte sin alas, una animación de elección fluida y
   el arte cargado antes de que se vea (#105-#107).

## Estado

**Hecho y mergeado en `playtest-ui` (todo squash):**

| PR   | Qué                                                                                     |
| ---- | --------------------------------------------------------------------------------------- |
| #98  | `balance.yml` corre las ocho barandas (ADR-0010); B7 solo informa (`--report-only`)     |
| #99  | Lo ilegible de energía, escenas, chat, semana y herencia también se guarda aparte       |
| #100 | El CI corre en cada push a `playtest-ui`                                                |
| #101 | `unique-report`: lo que vale cada única y su heredada en la carrera v3, pareado         |
| #102 | Ningún test saltado para siempre; las escenas de eventos de `week.spec` vuelven solas   |
| #103 | `sim:batch` solo informa sus veredictos (fuera `--fail-on-verdict` y `--gate-report`)   |
| #104 | `docs/commands.md` apunta el humo de `sim:batch` a `ci.yml:102`, con test               |
| #105 | Demo con las cinco iniciales (arte sin alas) y elegir → ficha → volver fluido           |
| #106 | Nombres de las porciones en Safari y precarga de todo el arte al arrancar               |
| #107 | Guía `docs/design/rendimiento-web.md` y herramienta `apps/web/scripts/trace-motion.mjs` |

El dueño probó #105 y #106 en su iPhone: funcionan.

**En curso:** nada. Ninguna rama tiene trabajo sin subir.

**No empezado:**

- el chibi de Alcotana (`art.ts` lo tiene opcional, sin chibi);
- las únicas de Alcotana y Eleonora (en `mobile-pick.spec.ts` están en `NO_UNIQUE`);
- R4, la Colección (del traspaso anterior);
- pasar `playtest-ui` a `main` (decisión del dueño).

## Decisiones

1. **La demo usa su propia lista (`DEMO_ROSTER`, `apps/web/src/mobile/SelectScreen.tsx:34`) y
   `economy.account.starters` queda en tres (`packages/content/gacha.json:47`).** El lote de
   balance, golden y `econ:sim` leen `starters`; sumar dos ahí movía todas las métricas.
2. **La pantalla de elección es un mazo: todas las tarjetas miden lo mismo y solo se mueven con
   `translate` y `opacity`.** Animar ancho, margen, recorte o filtro sobre los splash repintaba
   las imágenes en cada cuadro (rasterización 2303 ms → 134 ms en 12 transiciones a CPU ×4).
3. **El gris de una porción cerrada es una copia con el filtro fijo que se funde.** Un filtro
   animado repinta la imagen en cada cuadro.
4. **Lo oculto queda en opacidad 0,001.** En 0 pierde sus tiles y al volver se rasteriza de golpe
   (237 ms → ≈ 45 ms al volver).
5. **El nombre de cada porción tiene su propia capa (`will-change: transform`,
   `apps/web/src/mobile/home/Pick.module.css:374`).** Safari no lo pintaba sobre la capa del arte
   mientras la tarjeta se movía.
6. **Todo el arte de las Falconess se pide y se decodifica al arrancar
   (`apps/web/src/main.tsx:58`).** En Pages cada imagen es un archivo aparte; los chibis de Cajas
   llegaban tarde.
7. **La solución queda en una guía con reglas, tests y lista de control**, y `CLAUDE.md` manda a
   leerla antes de animar arte (#107). Así no depende de esta sesión.
8. **Los originales del arte quedan en `docs/design/arte/splash/`** con el nombre de cada Falconess,
   para no perderlos (pedido del dueño).

## Archivos tocados (#105-#107)

- `apps/web/src/mobile/art.ts`, `apps/web/src/mobile/preload.ts` (nuevo), `apps/web/src/main.tsx`
- `apps/web/src/mobile/SelectScreen.tsx`, `Home.tsx`, `TrainScreen.tsx`, `Inspiration.tsx`,
  `EndScreen.tsx` (guardas de `chibi`)
- `apps/web/src/mobile/home/Pick.tsx`, `Pick.module.css`, `pick-motion.test.ts` (nuevo)
- `apps/web/src/mobile/art/*-splash.webp` (cuatro reemplazados y `alcotana-splash.webp` nuevo)
- `docs/design/arte/splash/` (cinco originales)
- e2e: `mobile-pick.spec.ts`, `gm.spec.ts`, `artifact.spec.ts`, `mobile-nogm.spec.ts`,
  `mobile-preload.spec.ts` (nuevo)
- `apps/web/scripts/trace-motion.mjs` (nuevo), `docs/design/rendimiento-web.md` (nuevo)
- `docs/design/alas-y-arte.md`, `docs/ROADMAP.md`, `docs/commands.md`, `CLAUDE.md`

Los archivos de #98-#104 están en cada PR.

## Verificación

- `pick-motion.test.ts` fallaba con el CSS anterior a #105; `mobile-preload.spec.ts` fallaba antes
  de #106.
- Antes de #106, local: `pnpm typecheck` 0 errores; `pnpm lint` 0 errores y 17 avisos (los del
  motor, previos); `pnpm test` 195 archivos, 2480 tests pasan; e2e 316 pasan, 2 se saltan.
- Trace con `trace-motion.mjs`, 12 transiciones a CPU ×4: rasterización 2303 → 134 ms, pintado
  637 → 61 ms.
- CI en verde en todos los jobs de #105, #106 y #107 antes del merge.
- Producción después de #105 y #106: 5 porciones, 10 imágenes cargadas, 14 pedidos de arte en la
  pantalla de título, sin errores en la consola.

## Próximos pasos

1. **Chibi de Alcotana.** Leer antes `docs/design/alas-y-arte.md`.
   - Listo cuando: está en `ART` (entra en la precarga) y `mobile-preload.spec.ts` espera 5 chibis.
2. **Únicas de Alcotana y Eleonora**, con su heredada (ADR-0020 §4, #92), dentro del plan de
   perfil de ADR-0026 §3.
   - Listo cuando: el plan está aprobado, salen de `NO_UNIQUE` y las barandas enteras pasan en las
     dos bases.
3. **R4, la Colección**, con las cinco y sin rarezas.
   - Listo cuando: mocks aprobados, e2e con `mobile-bands` y la fuente ancha, CI en verde.
4. **Pasar `playtest-ui` a `main`** si el dueño lo decide.
   - Listo cuando: una sesión nueva clona `main` y ve las lecciones de hoy en `CLAUDE.md`.

## Riesgos y dudas abiertas

- **`main` está muy atrás de `playtest-ui`.** Una sesión nueva no ve las lecciones ni la guía hasta
  leer `origin/playtest-ui`.
- **Safari no se puede probar acá**: solo hay Chromium. Todo cambio de animación con arte se
  confirma en el iPhone del dueño (lista de control de la guía, punto 7).
- **La precarga pide todo el arte al arrancar.** Con más Falconess o escenas más pesadas puede
  hacer falta repartirla; hoy son 14 pedidos.
- **17 avisos de lint en el motor congelado**, igual que antes.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que `--report-only` de B7 en `balance.yml` no bloquee una corrida con un CPU lento:
  se probó en el test, no en una corrida de CI con B7 fallando.
