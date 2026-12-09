# Traspaso: #111 «La Técnica ejecuta» mergeado; ADR-0027 espera al dueño (2026-12-09)

Sigue a `docs/traspaso/2026-12-08-tecnica-ejecuta.md` (misma sesión), que tiene el detalle de las
mediciones. Los hilos abiertos de `docs/traspaso/2026-12-07-arte-y-mapa.md` siguen vigentes.

## Objetivo

Terminar falconess-project#111 con lo que el propio PR pedía y dejarlo mergeado, con el roadmap, el
mapa y el traspaso al día.

## Estado

**Hecho y mergeado:**

| PR                    | Qué                                                                                     | Merge              |
| --------------------- | --------------------------------------------------------------------------------------- | ------------------ |
| falconess-project#111 | Perillas de Técnica, letras y temporada; borradores; `cleanStart`; ADR-0027 (propuesta) | `4636414` (squash) |

**En curso:**

- roadmap-2026#35: el mapa con `trans-7` en verde y `trans-8` (ADR-0027) en espera. Abierto.
- Este traspaso, en su PR contra `playtest-ui`.
- El parte se mandó a la sesión «GitHub manager y roadmaps» (entregado).

**No empezado:** la adopción de ADR-0027 (ruleset, calendario, golden y web), que pide la decisión
del dueño y su aprobación para tocar `packages/sim/src/rulesets/` y `tests/golden/`.

## Decisiones

1. **La meta de Técnica de la jugadora de referencia queda en 550 ‰.** Por qué: ninguna meta medida
   (400 a 850 ‰) pasa B4 y E1 a la vez con `tec-t1` (`docs/design/stats-con-verbo.md` §4.6).
2. **E1 y B4 se arreglan con las metas de cada Falconess (ADR-0014).** Por qué: `ux3-metas` pasa
   todas las barandas; la política no mueve la Exigente de Peregrina.
3. **«Salida limpia» (`cleanStart`) se registra solo con la perilla prendida.** Por qué: v1-v3 quedan
   byte a byte (golden 39/39, B8 0 bytes en 17 chequeos).
4. **ADR-0027 recomienda una v4 y queda como propuesta.** Por qué: cambia la carrera, que ADR-0010
   congeló; la revisión adversarial dejó escrito que una v4 corta las cajas entre versiones.

## Archivos tocados

- #111: ver `docs/traspaso/2026-12-08-tecnica-ejecuta.md`, «Archivos tocados».
- Este cierre: `docs/ROADMAP.md` (el primer subpunto del paso pasa a ✅), este traspaso y
  `ACTUAL.md`.
- roadmap-2026#35: `mapas/falconess-project/mapa-roadmap.html`.

## Verificación

- Merge de #111: `gh api …/pulls/111` → `merged: true`, `4636414`; `git diff 4481dea 4636414`
  vacío; `ci`, `balance` y `demo` (deploy de Pages) en `success` sobre `playtest-ui` en `4636414`.
- En la cabeza de #111 (`4481dea`): `ci` y `balance` en `success`.
- Mediciones y tests: `docs/traspaso/2026-12-08-tecnica-ejecuta.md`, «Verificación».
- Mapa: `mapa.py validar` → válido; `mapa.py resumen` → hecho 26, pr 0, espera 12, pendiente 24.

## Mapa del roadmap

[Mapa de falconess-project](https://claude.ai/artifact/MNJKDabwvNj1RKqW2jGMWN), versión
`1796775092-6132`. Cambios de color en la sesión: `trans-7` (nuevo) pasó de violeta a **verde**;
`trans-8` (nuevo) quedó en **amarillo**. El archivo entra con roadmap-2026#35.

## Próximos pasos

1. **El dueño decide ADR-0027** (v4 o v3 cambiada, y cómo cruzan las cajas). Listo: ADR-0027 en
   estado aceptada y `trans-8` movido en el mapa.
2. **La adopción** según ADR-0027, «Consecuencias». Listo: PR con el ruleset, el calendario, los
   golden, B8 sobre la v3 y las barandas en verde sobre la nueva versión.
3. **El dueño mergea roadmap-2026#35.** Listo: `merged: true`.
4. Lo que sigue de `docs/traspaso/2026-12-07-tecnica-metas-y-tanda.md`: Caracara en Normal,
   habilidades por distancia y posición, momento del vuelo por Técnica, gacha-9.

## Riesgos y dudas

- #111 entró con squash: los hashes que citan el ADR y los traspasos (`79fa32f`, `844d6ee`,
  `a6150a0`) no están en la historia de `playtest-ui`; siguen en la rama `claude/tecnica-ejecuta`
  mientras no se borre.
- `ux3-metas` solo calibra las metas de las tres principales; las otras siete corren sin medir.
- B7 depende del corredor: una corrida suelta en FALLA no dice nada del borrador.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que `InventoryFull` no lea las cajas por otro lado (ADR-0027, decisión 6).
- [SIN VERIFICAR] Que la página de Pages de `4636414` se vea bien: el workflow `demo` dio `success`,
  pero no la abrí.
