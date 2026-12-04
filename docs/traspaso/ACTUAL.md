# Traspaso: R3, Inicio en pasos (2026-12-04)

## Objetivo

Rediseño E, parte 3: el arranque de una temporada pasa a ir en pasos (elegir, ficha, herencia), con
transiciones fluidas, imágenes completas y la frase de cada Falconess. Queda en `playtest-ui`.

## Estado

**Hecho** (mergeado en `playtest-ui`, con CI en verde):

| PR  | Qué                                                                                         |
| --- | ------------------------------------------------------------------------------------------- |
| #71 | R3: tríptico para elegir → ficha → herencia aparte; frases; menú ⋯; tabla de `prompts-arte` |
| #72 | Pulido del cambio elegir → ficha: carteles reversibles, doble toque, sin zoom, scroll de GM |
| #74 | Placas oscuras en Cajas, Historia, Colección y Gacha, y fichas oscuras; e2e de las rayas    |
| #75 | En `main`: `docs/traspaso/ACTUAL.md` apunta a este traspaso (las sesiones clonan `main`)    |

**En curso:** nada. Ninguna rama tiene trabajo sin subir.

**No empezado:**
- PR B (nivel de SR en la temporada);
- R4 (Colección).

## Decisiones tomadas en esta sesión

**Del dueño:**
1. **Diseño:** S3 en dos pantallas, primero el tríptico S2 y después la ficha S3. El tríptico se
   abre y se convierte en la ficha, sin cambiar de pantalla. Recién «Empezar temporada» cambia de
   pantalla a la herencia (`PickSteps`, `apps/web/src/mobile/home/Pick.tsx:33`;
   `#m-herencia-paso`, `apps/web/src/mobile/SelectScreen.tsx:280`). Porque primero se elige, después
   se ven los detalles y se acepta.
2. **Título:** «ELIGE TU CORREDORA» sale a la izquierda y el nombre entra por la derecha, como un
   auto que se va y otro que llega. Porque el dueño pidió un cambio fluido, no una pantalla que
   cambia por otra.
3. **Imágenes:** se usan las imágenes completas, no los chibis. Se pueden cortar los pies, nunca la
   cara ni la cabeza. Porque los chibis no venden a la corredora.
4. **Frases:** las tres son la opción 1 que eligió el dueño, dirigidas al entrenador
   (`packages/content/text/es.json:1512-1514`). Porque las primeras repetían el resumen del
   personaje.
5. **Extras:** van como «Banner + menú ⋯»; el menú ⋯ quedó en la barra del nombre. **Sin cajas** la
   temporada arranca directo y los pasos dicen «de 2» (`SelectScreen.tsx:138`). **Todo en un solo
   PR** (#71).

**Mías:**
6. **Frases en inglés:** las escribí yo. Están en una tabla en el PR #71, sin aprobación explícita
del dueño (ver «Afirmaciones sin verificar»).
7. **GM siempre muestra el paso 3,** porque su panel vive ahí.
8. **Aviso de error:** se apoya sobre la fila del banner «Continuar». Sobre el tríptico tapaba
«Continuar».
9. **Ficha:** los datos (letras y stats) ceden con scroll y la única y la frase siempre se ven
enteras (`.data`, `apps/web/src/mobile/home/Pick.module.css:423`). Porque en el CI la fuente de
reserva es más ancha y la frase se cortaba.
10. **Carteles del título:** son transiciones, no keyframes. Así, al dar la vuelta a mitad de
camino, vuelven desde donde están. El nombre espera afuera de la columna, a `100vw`
(`Pick.module.css:102`).
11. **Doble toque:** el segundo toque sobre una franja se ignora (`isRepeatTap`, `Pick.tsx:309`;
`SelectScreen.tsx:252`). Porque un solo gesto tiene que dar un solo paso.
12. **Alto del arte:** sale del escenario más la fila del banner (`--pick-stage-h`, `Pick.tsx:83`,
`Pick.module.css:267`). Esa suma no cambia mientras el banner se pliega, así que la imagen no
hace zoom.
13. **Scroll de GM:** sigue a la franja abierta mientras las franjas cambian de ancho (`Pick.tsx:133`).
14. **F12:** espera cuadros reales (`realFrames`, `apps/web/e2e/motion.ts:379`). Porque el
`ResizeObserver` no lo maneja el reloj falso de Playwright.
15. **`docs/design/prompts-arte.md`:** alineé su tabla con `biome format --write`, solo ese archivo.
Venía de #70 y rompía el lint del CI.
16. **El arreglo del texto blanco sobre las rayas** en las otras pantallas fue en un PR aparte (#74).

**Del #74 (dueño, 2026-12-04):** la frase de Colección y Gacha va dentro de la placa, como
subtítulo, y las fichas de plumas y botellas también se oscurecen.

**Del #74 (mías):**
17. **La placa de la home es la de Pick, quieta:** `.plate` y `.plateLine`
(`apps/web/src/mobile/home/Home.module.css:139`, `:149`) copian su fondo, borde y corte. Pick
no se tocó.
18. **Las fichas** (`.res`, `Home.module.css:62`) llevan el fondo oscuro de «Volver».
19. **El e2e de las rayas** (`apps/web/e2e/mobile-bands.spec.ts`) captura cada línea de texto con
las rayas, sin ellas y otra vez con ellas. Solo cuentan los píxeles estables, y falla si alguno
cambia más de 40 (`:15`). La placa deja pasar ≈ 21 y el texto directo sobre una raya hasta 210.
Corre a 360 y 390 px, con la fuente normal y la ancha, en las 5 pestañas, con Kōryū y Altair.

## Archivos tocados

**Código:**
- `apps/web/src/mobile/home/Pick.tsx` (nuevo)
- `apps/web/src/mobile/home/Pick.module.css` (nuevo)
- `apps/web/src/mobile/SelectScreen.tsx`
- `apps/web/src/mobile/MobileGame.tsx`
- `apps/web/src/mobile/art.ts`: `fx` de cada imagen
- `apps/web/src/mobile/motion.css`, `motion.ts` y `motion.test.ts`: `--m-dur-pick`, `--m-dur-pick-lag`

**Texto:**
- `packages/content/text/es.json` y `en.json`: claves `ui.m.pick.*`, `ui.m.heir.*`, `ui.m.more`

**e2e:**
- `apps/web/e2e/mobile-helpers.ts`: `openSheet:351`, `openMore:367`, `toHeirs:374` y `startMobile:387`
- `apps/web/e2e/motion.ts`: `realFrames`
- `apps/web/e2e/mobile-pick.spec.ts` (nuevo, 18 tests)
- `apps/web/e2e/gm.spec.ts`: scroll de GM
- `apps/web/e2e/mobile-seams.spec.ts`: F12
- adaptados al flujo en pasos: `artifact`, `mobile-flow`, `mobile-home`, `mobile-inventory`,
  `mobile-kin`, `mobile-nogm`, `mobile-rank`, `season`, `mobile.spec`

**Docs:**
- `docs/design/prompts-arte.md`: solo la alineación de una tabla

## Verificación

- **#71:**
  - `pnpm typecheck`: 0 errores.
  - `pnpm lint`: 0 errores.
  - `pnpm test`: 2017 pasan, 45 saltados.
  - e2e local: 305 pasan, 2 saltados.
  - F12 repetido 120 veces: 120 pasan. En `playtest-ui` daba 40 de 40; con #71, antes del arreglo,
    fallaba más o menos 1 de cada 20.
  - CI: el primer intento falló en `verify` (la tabla de `prompts-arte`, que ya fallaba en #70) y
    en `e2e` (la frase de Cernícala a 360×640). Después de los arreglos, todo en verde.
- **#72:**
  - Los cuatro tests nuevos fallaban sobre `playtest-ui` (commit `5c0be48`).
  - El test de GM falla con el código viejo («off the middle: 111, 28»).
  - Después: e2e local 310 pasan, 2 saltados. `pnpm test`: 2017. Typecheck y lint: 0.
  - CI en verde.
- **#74:**
  - el e2e nuevo falla 4 de 4 sobre el código viejo y da 20 de 20 con las placas (`--repeat-each 5`);
  - `pnpm typecheck`: 0 errores; `pnpm lint`: 0 errores; `pnpm test`: 2017 pasan, 45 saltados;
  - e2e local: 313 pasan, 2 saltados, 1 inestable (`mobile-menu:277`, ver «Riesgos»);
  - CI en verde (corrida 47304210171).
- **Medición con el CPU frenado ×4, a 390×844, antes → después:**

  | Caso                                | Antes        | Después      |
  | ----------------------------------- | ------------ | ------------ |
  | Salto de un cartel al dar la vuelta | 495 px       | 0            |
  | Nombre asomado en el borde          | 140 ms       | nunca        |
  | Zoom del arte con «Continuar»       | 667 → 733 px | 734 → 734 px |
  | Franja abierta en GM (márgenes)     | 148 / −9 px  | 69 / 70 px   |
  | Cuadro típico (p50)                 | 16,7 ms      | 16,7 ms      |

## Próximos pasos

1. **Que el dueño apruebe las frases en inglés** (tabla del PR #71).
   - Listo cuando: el dueño las aprueba o cambia y `en.json` queda igual a lo aprobado.
2. **PR B, nivel de SR en la temporada:** plan del traspaso del 2026-12-03.
   - Listo cuando: `docs/formulas.md` está escrito, el test que falla pasa, existen `start.srLevel`
     y la validación en `newSeason`, y el PR lleva el reporte de `pnpm balance:sr --level`.
3. **R4, Colección,** sobre `owned`, `srLevel` y `ssrCosmeticLevel`.
   - Listo cuando: hay mocks aprobados por el dueño, la pestaña está implementada con e2e y el CI
     está en verde.
4. **Lecciones de R3 en `CLAUDE.md`,** con el OK del dueño (propuestas abajo).

## Riesgos y dudas abiertas

- **Con el CPU frenado ×4 quedan cuadros sueltos de 33-50 ms** al abrir la ficha. Vienen del cambio
  de ancho de las franjas con imágenes grandes (`flex-basis`, `clip-path` y el filtro gris).
  Sacarlos pide animar las franjas con transform, que es una reescritura.
- **El CI usa fuentes de reserva más anchas que el entorno de desarrollo.** Toda pantalla nueva con
  texto ajustado necesita una pasada con DejaVu Sans, como `WIDE` en
  `apps/web/e2e/mobile-pick.spec.ts:114`.
- **El e2e del CI tarda unos 15 minutos de 25.** Sigue creciendo: #71 sumó unos 15 tests.
- **Dos e2e inestables bajo carga** (en la suite local completa del #74, no en el CI):
  `mobile-pick.spec.ts:219` (un cartel a 113 px de donde estaba) y `mobile-menu.spec.ts:277`
  (timeout en `#m-menu-cerrar`). Solos dan 20 de 20 y 10 de 10.
- **Los restos del build de `playtest-ui`** (`apps/web/.tsbuild`, `dist-gm`, `dist-artifact`,
  `.work/`) aparecen como sin seguir si el checkout vuelve a `main`, que no tiene `apps/web`.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que el dueño aprobó las frases en inglés. Están en el PR #71, pero no lo dijo.
- [SIN VERIFICAR] Que el balance FAIL de la métrica 2 (fabricantes) ya estaba en `playtest-ui`.
  Los PR no tocan `packages/sim` ni el contenido de carrera, y el job salió en verde, pero no lo
  comparé contra el reporte de la base.
- [SIN VERIFICAR] Cómo se ve el flujo en el panel ancho de escritorio (`DESK_QUERY`): `mobile-desk`
  pasa, pero no revisé capturas.
- [SIN VERIFICAR] La sensación en un celular real. Lo medí con Chromium frenado ×4, no en un
  aparato.
