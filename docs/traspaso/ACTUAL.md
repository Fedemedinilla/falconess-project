# Traspaso: texto sobre las rayas de la home, y el traspaso visible desde `main` (2026-12-04)

## Objetivo

Que ningún texto de las pestañas de la home quede sobre las rayas de velocidad (pedido pendiente de
R3), y que una sesión nueva, que clona `main`, encuentre el traspaso vigente.

## Estado

**Hecho** (mergeado, con CI en verde donde corre):

| PR  | Base          | Qué                                                                                |
| --- | ------------- | ---------------------------------------------------------------------------------- |
| #74 | `playtest-ui` | Placas oscuras en Cajas, Historia, Colección y Gacha; fichas oscuras; e2e de rayas |
| #75 | `main`        | `docs/traspaso/ACTUAL.md` en `main`: un puntero al traspaso de `playtest-ui`       |
| #76 | `playtest-ui` | El traspaso de R3 actualizado con #74 y #75                                        |

**En curso:** nada. Ninguna rama tiene trabajo sin subir. Este traspaso va en
`claude/cierre-rayas`.

**No empezado** (viene del traspaso de R3, `docs/traspaso/2026-12-04-r3-inicio-en-pasos.md`):
- la aprobación de las frases en inglés del PR #71;
- PR B (nivel de SR en la temporada);
- R4 (Colección);
- las lecciones de R3 para `CLAUDE.md`.

## Decisiones tomadas en esta sesión

**Del dueño:**
1. **Colección y Gacha:** la frase va dentro de la placa, como subtítulo. Así se lee como el «Paso
   1 de 3» de Pick.
2. **Las fichas de plumas y botellas también se oscurecen,** aunque no estaban en el pedido. El «0»
   blanco se perdía igual sobre la raya grande.
3. **El traspaso tiene que poder leerse desde `main`** (#75), porque las sesiones nuevas clonan
   `main` y `docs/traspaso/` solo existe en `playtest-ui`.

**Mías:**
4. **La placa de la home copia la de Pick, quieta** (`.plate` y `.plateLine`,
`apps/web/src/mobile/home/Home.module.css:139`, `:149`). No toqué Pick, para no arriesgar lo de
#71 y #72.
5. **Las fichas** (`.res`, `Home.module.css:62`) llevan el fondo de «Volver»:
`rgb(7 9 13 / 0.85)` con borde `white/0.3`.
6. **El e2e mide píxeles, no colores calculados** (`apps/web/e2e/mobile-bands.spec.ts`). Captura
cada línea de texto con las rayas, sin ellas y otra vez con ellas; solo cuentan los píxeles
estables, y falla si alguno cambia más de 40 (`:15`). La placa al 90 % deja pasar ≈ 21 y el
texto directo sobre una raya hasta 210, así que una sombra de texto sola no alcanza. Inicio
entra como guardia.
7. **El `ACTUAL.md` de `main` es un puntero, no una copia,** para que no quede viejo. Cuando
`playtest-ui` se mergee a `main`, el conflicto se resuelve quedándose con el de `playtest-ui`.
8. **#73 ya estaba mergeado cuando el dueño pidió actualizarlo:** la actualización fue un PR nuevo
(#76).

## Archivos tocados

- `apps/web/src/mobile/home/Home.module.css`: `.plate`, `.plateLine`, `.res`
- `apps/web/src/mobile/home/Home.tsx`: placas en Cajas y en `SoonTab`
- `apps/web/src/mobile/home/StoryTab.tsx`: placa en Historia
- `apps/web/e2e/mobile-bands.spec.ts` (nuevo)
- `docs/traspaso/ACTUAL.md`: en `main` (#75, puntero) y en `playtest-ui` (#76)
- `docs/traspaso/2026-12-04-rayas-placas.md` (este archivo)

## Verificación

- **#74:**
  - `mobile-bands` sobre el código viejo: 4 de 4 fallan. Con las placas, `--repeat-each 5`: 20 de
    20 pasan.
  - `pnpm typecheck`: 0 errores. `pnpm lint`: 0 errores. `pnpm test`: 2017 pasan, 45 saltados.
  - e2e local, primera corrida: 312 pasan, 2 saltados, 2 fallan (`mobile-bands`, por una imagen
    que se decodificaba entre capturas, arreglado en `810ab66`; y `mobile-pick:219`).
  - e2e local, segunda corrida: 313 pasan, 2 saltados, 1 falla (`mobile-menu:277`, timeout).
  - Solos: `mobile-pick:219` 20 de 20 y `mobile-menu:277` 10 de 10.
  - CI en verde (corrida 47304210171).
- **#76:** `biome format --write` sobre ese archivo solo; `pnpm lint`: 0 errores.
- **#75 y #76:** después de cada merge, `git show origin/<rama>:docs/traspaso/ACTUAL.md` muestra la
  versión nueva.

## Próximos pasos

1. **Que el dueño apruebe las frases en inglés** (tabla del PR #71).
   - Listo cuando: el dueño las aprueba o las cambia, y `en.json` queda igual a lo aprobado.
2. **PR B, nivel de SR en la temporada:** plan del traspaso del 2026-12-03
   (`docs/traspaso/2026-12-03-parentesco-plan-esquema.md`).
   - Listo cuando: `docs/formulas.md` está escrito, el test que falla pasa, existen `start.srLevel`
     y la validación en `newSeason`, y el PR lleva el reporte de `pnpm balance:sr --level`.
3. **R4, Colección,** sobre `owned`, `srLevel` y `ssrCosmeticLevel`.
   - Listo cuando: hay mocks aprobados por el dueño, la pestaña está implementada con e2e (también
     con `mobile-bands` en verde y la fuente ancha) y el CI está en verde.
4. **Lecciones de R3 y de esta sesión en `CLAUDE.md`,** con el OK del dueño.
   - Listo cuando: el dueño aprueba las líneas y quedan en `CLAUDE.md` de `playtest-ui`.

## Riesgos y dudas abiertas

- **Dos e2e inestables bajo carga:** `mobile-pick.spec.ts:219` (un cartel a 113 px de donde estaba)
  y `mobile-menu.spec.ts:277` (timeout en `#m-menu-cerrar`). Solos pasan; el CI salió en verde.
- **El e2e del CI tarda unos 15 minutos de 25.** `mobile-bands` suma 4 tests de unos 5 s cada uno.
- **Toda pestaña nueva de la home** (Colección y Gacha de verdad, R4) tiene que pasar
  `mobile-bands`: texto sobre placa o debajo de las rayas.
- **Los restos del build de `playtest-ui`** (`apps/web/.tsbuild`, `dist-gm`, `dist-artifact`,
  `.work/`) aparecen como sin seguir si el checkout vuelve a `main`. El hook de cierre pide
  commitearlos: no hay que hacerlo; volver a una rama de `playtest-ui`.
- **El hook de push a `main` mira el texto del comando:** un mensaje de commit que dice «main» en
  el mismo comando que un `git push` se bloquea aunque la rama sea otra.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Las lecciones de R3 «propuestas abajo» que cita el traspaso de R3 no están en
  ningún archivo: hay que volver a escribirlas.
- [SIN VERIFICAR] Cómo se ven las placas en el panel ancho de escritorio (`DESK_QUERY`): no saqué
  capturas.
- [SIN VERIFICAR] Que el dueño aprobó las frases en inglés del #71.
