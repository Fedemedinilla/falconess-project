# Traspaso: #111 «La Técnica ejecuta» listo para revisar (2026-12-08)

Sigue a `docs/traspaso/2026-12-08-fondos-nivel-2.md`. Los hilos abiertos de
`docs/traspaso/2026-12-07-arte-y-mapa.md` siguen vigentes; los de
`docs/traspaso/2026-12-07-tecnica-metas-y-tanda.md` sobre #111 los cierra este.

## Objetivo

Terminar falconess-project#111 con lo que el propio PR pedía: traer `playtest-ui`, ajustar la meta
de Técnica de la jugadora de referencia, volver a medir las barandas, el evento «Salida limpia» en
el registro y el ADR que decide entre cambiar la v3 o una v4.

## Estado

**En curso, esperando al dueño:**

| PR                    | Qué                                                                                     | Estado             |
| --------------------- | --------------------------------------------------------------------------------------- | ------------------ |
| falconess-project#111 | Perillas de Técnica, letras y temporada; borradores; `cleanStart`; ADR-0027 (propuesta) | listo para revisar |
| roadmap-2026#35       | Mapa: `trans-7` en violeta con #111, `trans-8` (ADR-0027) en espera                     | abierto            |

**No empezado:** la adopción de ADR-0027 (ruleset, calendario, golden y web; PR aparte, con
aprobación para tocar `packages/sim/src/rulesets/` y `tests/golden/`).

## Decisiones

1. **La meta de Técnica de la jugadora de referencia queda en 550 ‰.** Por qué: con `tec-t1`
   ninguna meta de 400 a 1000 ‰ pasa E1; bajarla arregla B4 y sube a Peregrina en E1 hasta el
   92 %, subirla hunde a Caracara en B4 (`docs/design/stats-con-verbo.md` §4.6).
2. **E1 y B4 se arreglan con las metas de cada Falconess (ADR-0014), no con la política.** El
   candidato medido es `ux3-metas` (`apps/cli/src/balance/drafts.ts`), que pasa todas las barandas.
3. **«Salida limpia» se registra solo con la perilla prendida** (`cleanStart`,
   `packages/schema/src/race.ts:572`, `packages/sim/src/race/engine.ts:569-572`): una vez por
   corredora y nunca para el arranque que sigue a un choque (`engine.ts:995-997`). Por qué: así
   v1-v3 no cambian un byte (golden 39/39, B8 0 bytes en 17 chequeos).
4. **ADR-0027 recomienda una v4**, con la v3 igual byte a byte; lo decide el dueño. La revisión
   adversarial del ADR mostró que es una práctica nueva (la v3 ya cambió en el lugar, ADR-0019) y
   que una v4 corta las cajas entre versiones: eso se resuelve antes de mover `CURRENT_RULESET`.

## Archivos tocados

- #111 (esta sesión): `CLAUDE.md` (merge de lecciones y dos lecciones nuevas),
  `apps/cli/src/balance/drafts.ts` (metas 400, 475 y 625), `packages/schema/src/race.ts` y su
  test, `packages/sim/src/race/{engine,log}.ts`, `packages/sim/src/race/clean-start.test.ts`,
  `packages/sim/src/race/golden.test.ts`, `packages/race-view/src/{events,view.test}.ts`,
  `docs/race-engine.md`, `docs/design/stats-con-verbo.md` (§4.6 y §6),
  `docs/decisions/ADR-0027-tecnica-que-ejecuta-v4.md`, `docs/ROADMAP.md`, este traspaso y
  `ACTUAL.md`.
- roadmap-2026#35: `mapas/falconess-project/mapa-roadmap.html`.

## Verificación

- Después del merge de `playtest-ui` (`d2a7ba5`) y en la cabeza de código `79fa32f`:
  `pnpm typecheck` OK; `pnpm test` 199 archivos, 2097 tests pasan; `pnpm test:golden` 39/39;
  `pnpm lint` 0 errores; `pnpm content:validate` OK (este último, sobre `d2a7ba5`).
- `cleanStart`: los tests fallaron antes de implementar («expected [] to have a length of 1») y
  pasan después; cuatro revisores (determinismo, tests con mutantes, invariancia, consumidores)
  encontraron 5 problemas, todos arreglados (`844d6ee`, `79fa32f`).
- Barandas completas, bases v3a y v3b, cabeza `79fa32f` (motor `5186c313db53`): v3 PASA,
  `tec-t1` FALLA (E1), `ux3-metas` PASA. Barrido de la política sobre `8cbcdb1` (el evento no cambia
  resultados): 400, 475, 550 y 625 ‰, las cuatro con E1 FALLA. Reportes locales en el scratchpad de
  la sesión (no versionados).
- B7 repetido: la v3 sin cambios dio 3,88 ms (PASA) y 5,64 ms (FALLA) en dos corridas seguidas.

## Mapa del roadmap

[Mapa de falconess-project](https://claude.ai/artifact/MNJKDabwvNj1RKqW2jGMWN), versión
`1796717571-3508`. Pasos nuevos: `trans-7` (violeta, #111) y `trans-8` (amarillo, ADR-0027).

## Próximos pasos

1. **El dueño revisa y mergea #111** (merge commit recomendado). Listo: `merged: true`, CI verde en
   `playtest-ui` y `trans-7` en verde en el mapa.
2. **El dueño decide ADR-0027** (v4 o v3 cambiada, y cómo cruzan las cajas). Listo: ADR aceptado.
3. **La adopción** según ADR-0027, «Consecuencias». Listo: PR con el ruleset, el calendario, los
   golden, B8 sobre la v3 y las barandas en verde sobre la nueva versión.
4. Los pendientes de `docs/traspaso/2026-12-07-tecnica-metas-y-tanda.md` que no son #111:
   Caracara en Normal, habilidades por distancia y posición, momento del vuelo por Técnica,
   gacha-9.

## Riesgos y dudas

- `ux3-metas` solo calibra las metas de las tres principales; las otras siete corren la v4 con sus
  metas de la v3 sin medir (ADR-0027, decisión 2).
- B7 depende del corredor: un FRÁGIL o FALLA de B7 en una corrida suelta no dice nada del borrador.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que `InventoryFull` no lea las cajas por otro lado (ADR-0027, decisión 6); no se
  probó en el navegador.
- [SIN VERIFICAR] Que la CI de #111 pase en la cabeza final; se mira con la skill estado-ci después
  del último push.
