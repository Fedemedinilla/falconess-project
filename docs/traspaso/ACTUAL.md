# Traspaso: los fondos de pantalla son el premio del nivel cosmético 2 (2026-12-08)

Sigue a `docs/traspaso/2026-12-07-tanda-kit.md` (misma sesión). Los hilos abiertos de
`docs/traspaso/2026-12-07-arte-y-mapa.md` y de `docs/traspaso/2026-12-07-tecnica-metas-y-tanda.md`
siguen vigentes: leer los tres.

## Objetivo

1. Dejar escrita la decisión del dueño sobre los fondos de pantalla de la temporada 1.
2. Dejar el roadmap y su mapa iguales a esa decisión, y la tanda de claude-kit cerrada.

## Estado

**Hecho y mergeado:**

| PR                    | Qué                                                                            | Merge     |
| --------------------- | ------------------------------------------------------------------------------ | --------- |
| falconess-project#118 | Traspaso de cierre de la tanda de claude-kit                                   | `383fdee` |
| falconess-project#119 | El fondo de pantalla es la primera recompensa del nivel cosmético 2 (ADR-0026) | `a6cc050` |
| roadmap-2026#30       | Mapa: la fuente pasa a `ROADMAP.md` v1.2 (de la sesión anterior)               | mergeado  |
| roadmap-2026#32       | Mapa: detalles de arte-10 y gacha-7 con la decisión de los fondos              | `01fc442` |

**En curso:** nada. No quedan PR abiertos de esta sesión, suscripciones ni chequeos programados.

**No empezado:** el código que desbloquea el fondo con el nivel 2 y lo muestra; va con la Colección
(R4, `docs/ROADMAP.md:100-101`).

## Decisiones

1. **El fondo de pantalla de cada Falconess es la primera recompensa de su nivel cosmético 2**, el
   primer desbloqueo, que se gana con 1 copia repetida (dueño, 2026-12-07;
   `docs/decisions/ADR-0026-todas-las-falconess-iguales.md:84-86`). Por qué: los fondos son el
   cosmético de las copias (ADR-0022 §4) y el dueño los quiere como lo primero que se gana.
2. **Lo demás que dan los niveles 2, 3 y 4 sigue abierto** (ADR-0026, «Preguntas abiertas»). Por
   qué: el dueño decidió solo el primer desbloqueo.
3. **«Dónde se ven los fondos» deja de ser una decisión pendiente de arte** y pasa a ser trabajo de
   R4 (`docs/ROADMAP.md:192-196`, `:231`). Por qué: el desbloqueo ya dice dónde se ganan.
4. **Si la CI de claude-kit vuelve a no arrancar (`startup_failure`), se trata como patrón**; una
   sola vez no se investiga más (dueño). Por qué: Actions corrió bien media hora después.

## Archivos tocados

- #119: `docs/decisions/ADR-0026-todas-las-falconess-iguales.md`, `docs/ROADMAP.md`.
- roadmap-2026#32: `mapas/falconess-project/mapa-roadmap.html` (con `mapa.py estado`).
- Este traspaso y `ACTUAL.md`.

## Verificación

- #119: `npx biome check . --diagnostic-level=error` → 953 archivos, 0 errores. Los seis checks
  de `cb6109d` dieron `success`. Merge `a6cc050`: los dos archivos tienen el mismo blob en la
  cabeza y en el merge, y `ci`, `demo` y el deploy de Pages sobre `playtest-ui` dieron `success`.
- #118: los tres archivos tienen el mismo blob en `9aeb240` y en `383fdee`, y `ci`, `demo` y Pages
  dieron `success`.
- Mapa: `mapa.py validar` → válido; `mapa.py resumen` → hecho 25, pr 0, espera 11, pendiente 24
  (igual que antes). El archivo de `main` de roadmap-2026 trae los detalles de #32 y la fuente
  v1.2 de #30.

## Mapa del roadmap

[Mapa de falconess-project](https://claude.ai/artifact/MNJKDabwvNj1RKqW2jGMWN), versión
`1796686977-cc44`. Ningún paso cambió de color; cambiaron los detalles de arte-10 (fondos) y
gacha-7 (la colección).

## Próximos pasos

1. **R4, la Colección**, sobre los mocks elegidos (cartas B y ficha A), con las cinco, sin rarezas y
   con el fondo de pantalla como lo primero que desbloquea el nivel 2. Listo: PR mergeado con su
   e2e y `mobile-bands.spec.ts` si toca la home, y gacha-7 en verde en el mapa.
2. **Qué más dan los niveles cosméticos 2, 3 y 4** (dueño). Listo: la respuesta en ADR-0026.
3. Los próximos pasos de `docs/traspaso/2026-12-07-tecnica-metas-y-tanda.md` (#111, ADR de la v4,
   Caracara en Normal, gacha-9) y de `docs/traspaso/2026-12-07-arte-y-mapa.md` (alas de Caracara).

## Riesgos y dudas

- «Tier 1» en el pedido del dueño se tomó como el nivel cosmético 2, que es el primer desbloqueo
  (1 copia repetida); el dueño lo aprobó así al pedir el PR. Si quiso decir el nivel 1 (tener a la
  Falconess), el fondo llegaría al conseguirla y hay que corregir ADR-0026 §6.
- El hook `avisar-mapa` instalado en esta sesión es el del arranque: avisó en cada push aunque
  claude-kit#14 ya lo arregló. Una sesión nueva carga el hook nuevo [SIN VERIFICAR].

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que el artefacto del mapa es byte a byte el archivo de `main` de roadmap-2026:
  coinciden las 799 líneas, la posición del bloque de datos y los textos cambiados, pero no se
  comparó entero.
- [SIN VERIFICAR] Que una sesión nueva carga el hook `avisar-mapa` de claude-kit#14.
