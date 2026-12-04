# Traspaso: elegir → ficha en la build de GM, sin salto y volviendo a donde estaba (2026-12-04)

## Objetivo

Arreglar el bug que reportó el dueño en el paso elegir → ficha de la build de GM (10 franjas que
scrollean): la franja abierta daba un paso atrás antes de irse, y «Volver» no dejaba la fila como estaba.

## Estado

**Hecho** (mergeado en `playtest-ui`, con CI en verde):

| PR  | Qué                                                                                       |
| --- | ----------------------------------------------------------------------------------------- |
| #77 | Cierre de la sesión de las rayas (#74-#76)                                                |
| #78 | Lecciones de las rayas y del puntero en `CLAUDE.md`                                       |
| #79 | Elegir → ficha en GM: las franjas se deslizan con el plegado; «Volver» restaura el scroll |

**En curso:** nada. Ninguna rama tiene trabajo sin subir. Este traspaso va en
`claude/cierre-pick-gm`.

**No empezado** (viene del traspaso de R3, `docs/traspaso/2026-12-04-r3-inicio-en-pasos.md`):
- la aprobación de las frases en inglés del PR #71;
- PR B (nivel de SR en la temporada);
- R4 (Colección);
- las lecciones de R3 para `CLAUDE.md` (no están escritas en ningún lado: hay que redactarlas).

## Decisiones tomadas en esta sesión

**Del dueño:**
1. **El bug va antes que el PR B,** porque el dueño lo vio jugando en la build de GM.

**Mías:**
2. **El scroll ya no persigue al plegado.** Al tocar «Ver a …», el scroll pasa a 0 y las franjas se
deslizan esa distancia con una animación de `translate` de la misma duración y curva que el
plegado (`slide`, `apps/web/src/mobile/home/Pick.tsx:395`; el cambio en `:135`). Porque el
navegador recortaba el scroll cuando la fila se achicaba, y eso hacía que la franja saltara a la
derecha.
3. **Descarté mover el scroll cuadro a cuadro con `requestAnimationFrame`.** Arreglaba la
dirección, pero dejaba saltos de un cuadro (23 → 12 → 20 px): el JS va un cuadro detrás de la
transición CSS.
4. **«Volver» desliza las franjas hasta donde estaba la fila** (`stood`, `Pick.tsx:118`). Al final,
ese desplazamiento vuelve a ser el scroll en el mismo cuadro (`settle`, `:150`). El final se
mira con un timer y `playState` (`timeLeft`, `:415`), no con `finished`, que prohíbe
`no-animationend.test.ts`. Antes, el efecto veía una fila que todavía no desbordaba y dejaba el
scroll en 0.
5. **Dar la vuelta a mitad de camino** sigue desde el desplazamiento que se ve en ese momento
(`slidX`, `:407`), sin saltar al principio.

## Archivos tocados

- `apps/web/src/mobile/home/Pick.tsx`: el efecto del scroll, `slide`, `slidX`, `timeLeft`
- `apps/web/e2e/gm.spec.ts`: `traceOpen` (`:174`) y el test nuevo (`:194`)
- `docs/traspaso/2026-12-04-pick-gm-scroll.md` (este archivo) y `ACTUAL.md`

## Verificación

- **El test nuevo** (`gm.spec.ts:194`, Caracara, Eleonora y Peregrina a 390×844) revisa dos cosas:
  que en ningún cuadro de la ida la franja vaya a la derecha, y que después de «Volver» el scroll
  sea el de antes (±2 px).
  - Sobre `playtest-ui` (commit `68e866f`) falló en las tres corredoras y en las dos cosas.
  - Con el arreglo, `--repeat-each 5`: 10 de 10, junto con «ends whole in the middle».
- **Trazado cuadro a cuadro**, con el CPU normal y frenado ×4: ningún cuadro va en sentido
  contrario, ni a la ida ni a la vuelta. La fila vuelve a su scroll: 42, 209 y 361 px.

  | Caso      | Ida, antes        | Ida, después | Vuelta, antes       | Vuelta, después      |
  | --------- | ----------------- | ------------ | ------------------- | -------------------- |
  | Caracara  | 81 → 19 → 49 → 12 | 81 → 12      | 12 → 123 (scroll 0) | 12 → 81 (scroll 42)  |
  | Eleonora  | 81 → 6 → 107 → 12 | 81 → 12      | scroll 0            | 12 → 81 (scroll 209) |
  | Peregrina | 95 → 171 → 12     | 95 → 12      | scroll 0            | 12 → 95 (scroll 361) |

- **Typecheck y lint:** `pnpm typecheck` y `pnpm lint` dan 0 errores.
  - El aviso de `noDescendingSpecificity` en `.heirHead > .back` ya estaba en la base.
- **Unit tests:** `pnpm test` pasa 2017 y salta 45.
- **e2e local completo:** 313 pasan, 2 saltados y 2 fallan con toda la suite junta.
  - `mobile-pick:219` falla con el mismo 113,49 px que antes del cambio. Solo da 20 de 20.
  - `mobile-season:303` cortó por tiempo en `#m-resultado-seguir`. Solo pasa.
- **CI del #79:** en verde (corrida 47409250160). El e2e tardó 16 min 36 s.

## Próximos pasos

1. **PR B, nivel de SR en la temporada:** plan del traspaso del 2026-12-03
   (`docs/traspaso/2026-12-03-parentesco-plan-esquema.md`).
   - Listo cuando: `docs/formulas.md` está escrito, el test que falla pasa, existen `start.srLevel`
     y la validación en `newSeason`, y el PR lleva el reporte de `pnpm balance:sr --level`.
2. **Que el dueño apruebe las frases en inglés** (tabla del PR #71).
   - Listo cuando: el dueño las aprueba o las cambia, y `en.json` queda igual a lo aprobado.
3. **R4, Colección,** sobre `owned`, `srLevel` y `ssrCosmeticLevel`.
   - Listo cuando: hay mocks aprobados por el dueño, la pestaña está implementada con e2e (también
     con `mobile-bands` en verde y la fuente ancha) y el CI está en verde.
4. **Lecciones de R3 y de esta sesión en `CLAUDE.md`,** con el OK del dueño.
   - Listo cuando: el dueño aprueba las líneas y quedan en `CLAUDE.md` de `playtest-ui`.

## Riesgos y dudas abiertas

- **Tres e2e inestables bajo carga:** `mobile-pick.spec.ts:219`, `mobile-menu.spec.ts:277` y
  `mobile-season.spec.ts:303`. Solos pasan y el CI salió en verde, pero en local fallan uno o dos
  por corrida de la suite completa.
- **El e2e del CI tardó 16 min 36 s de 25,** y sigue creciendo.
- **La animación de las franjas usa WAAPI con `fill: "forwards"`:** queda retenida hasta el próximo
  cambio de paso. Si algún día otro código mueve `translate` en `.slice`, va a chocar con ella.
- **Toda pestaña nueva de la home** tiene que pasar `mobile-bands`.

## Afirmaciones sin verificar

- [SIN VERIFICAR] La sensación en un celular real: lo medí con Chromium, no en un aparato.
- [SIN VERIFICAR] Cómo se ve el paso en el panel ancho de escritorio (`DESK_QUERY`) de la build de
  GM: no saqué capturas.
- [SIN VERIFICAR] Que el dueño aprobó las frases en inglés del #71.
