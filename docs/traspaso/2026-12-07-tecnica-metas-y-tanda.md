# Traspaso: Técnica que ejecuta, letras de distancia, metas de la opción 2 y una tanda de modo dormir (2026-12-07)

## Objetivo

1. Darle verbo a la Técnica y medir las letras de distancia estilo Umamusume como borradores de balance
   (perillas apagadas por defecto), con sus metas recalibradas (#111, abierto).
2. Cerrar una tanda de MODO DORMIR 2 (#112 y el mapa del roadmap) y explicar por qué la temporada de
   Caracara del dueño fue fácil.

## Estado

**Hecho y mergeado:**

| PR                    | Qué                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------- |
| falconess-project#112 | `econ:sim` pasa la mitad del spark al banner siguiente (`carrySpark`, ADR-0022 §2)  |
| claude-kit#10         | `mapa.py resumen \| head` ya no falla con el caño cortado                           |
| roadmap-2026#20       | Mapa del roadmap de falconess-project (`mapas/falconess-project/mapa-roadmap.html`) |
| roadmap-2026#21       | gacha-9 vuelve a `pendiente` tras #112                                              |

**En curso, esperando decisión del dueño:** falconess-project#111 (rama `claude/tecnica-ejecuta`,
borrador). Tiene las perillas de Técnica (`packages/sim/src/race/technique.ts`), las letras de
distancia (`packages/sim/src/race/letters.ts`), las perillas de temporada
(`packages/sim/src/season/draft-knobs.ts`) y los borradores `tec-t1` → `tp-premio` →
`tp-premio-g2` → `uma-letras` → `uma-letras-x3` → `ux3-metas` (`apps/cli/src/balance/drafts.ts`).
CI verde en su cabeza `3476408`; las barandas de `ux3-metas` PASAN
(`out/barandas/barandas-f02e3d2-ux3-metas.md`, local). Ninguna perilla está prendida en un ruleset:
pasar a uno es el ADR de la v4.

**No empezado:**

- ADR de la v4 (falta el visto bueno del dueño).
- Restricción de habilidades por distancia y posición; momento del vuelo según la Técnica (preguntas
  abiertas abajo).
- gacha-9: tasas, copias y cadencia (el arrastre del spark ya está).
- #110 (únicas de Alcotana y Eleonora) se mergeó (`9ec8f79`) mientras se cerraba esta sesión; no es de esta sesión y su merge no está verificado aquí.

## Decisiones

1. **Las reglas nuevas de Técnica y letras van detrás de perillas apagadas, como borradores**: así
   v1-v3 quedan byte a byte y B8 lo vigila.
2. **Pares de entrenamiento: `tp-premio`** (elección del dueño).
3. **Letras de distancia: opción 2 (`uma-letras-x3`), que cuestan como en Umamusume** (elección del
   dueño).
4. **Metas de la opción 2 (`ux3-metas`): Normal ×1,05 para las tres, Exigente ×1,10 Cernícala y
   ×1,05 Caracara** (`apps/cli/src/balance/drafts.ts:189-197`): elegidas de la grilla de `fieldPm`
   porque las letras caras hacían más fácil la temporada.
5. **gacha-9 no va en verde con #112**: el paso pide también tasas, copias y cadencia.
6. **El mapa del roadmap vive en `roadmap-2026/mapas/falconess-project/`**, como pide la regla para
   repos públicos.

## Archivos tocados

- #111: `packages/sim/src/race/{technique,letters,engine,physics,state,index}.ts` y sus tests,
  `packages/sim/src/season/{draft-knobs,rules,training}.ts`, `packages/sim/src/index.ts`,
  `apps/cli/src/balance/{drafts,jobs}.ts`, `apps/cli/src/balance-barandas.ts`, `apps/cli/src/policy.ts`,
  `docs/design/stats-con-verbo.md`, `CLAUDE.md`.
- #112: `apps/cli/src/economy/model.ts`, `apps/cli/src/economy/model.test.ts`.
- Fuera de este repo: `claude-kit` (`global/skills/mapa-roadmap/mapa.py`, `tests/test-mapa.sh`,
  `setup-script.sh`), `roadmap-2026` (el mapa).
- Local, sin versionar: `.work/caracara/` (`save.json`, `replay.ts`, `lead.ts`, `normal-owner.ts`),
  `.work/mapa-roadmap.html`.

## Verificación

- #111: CI de la cabeza `3476408` en verde (verify, bench, batch-smoke, e2e 1/2 y 2/2, barandas-quick,
  barandas B1-B8 y E1).
- #112: el test nuevo de `model.test.ts` falló con el mutante («expected 11 to be 15») y pasa con el
  arreglo; `econ:sim` con los parámetros por defecto da la misma salida byte a byte antes y después.
  Merge `91e95fb`: `git diff a9468c1 91e95fb` vacío en los dos archivos; `ci` y `demo` en
  `playtest-ui` dieron `success`.
- claude-kit#10: `tests/test-mapa.sh` 29 pasan, 0 fallan (Python 3.11, 3.12, 3.13); merge `00e66da`
  con diff vacío contra la cabeza `3f4784c` y CI de `main` en `success`.
- roadmap-2026#20 (`f0c2598`) y #21 (`60ac5c3`): `merged: true`, diff de `mapas/` vacío contra la
  cabeza; `mapa.py validar`: válido. Ese repo no tiene CI.

## Mapa del roadmap

[Mapa de falconess-project](https://claude.ai/artifact/MNJKDabwvNj1RKqW2jGMWN). Se creó en esta
sesión (24 hechos, 1 con PR, 10 en espera, 24 pendientes). Cambio de color: gacha-9 pasó a violeta con
#112 y volvió a pendiente tras el merge, con el detalle de lo que falta; gacha-4 sigue violeta con #110 en el mapa: #110 ya se mergeó y falta verificar ese merge y pasarlo a verde.

## Próximos pasos

1. **Decidir #111**: el dueño elige si se mergea como borrador. Listo: merge con CI verde en
   `playtest-ui`.
2. **ADR de la v4** (con el visto bueno): fija qué perillas de #111 prende un ruleset nuevo. Listo:
   ADR en `docs/decisions/` y barandas B1-B8 en las dos bases con el ruleset nuevo.
3. **Caracara en Normal**: el dueño elige 1 (dejar, Exigente es el desafío), 2 (baranda de informe:
   Normal con dos cajas típicas gana las cuatro ≤ 25 %) o 3 (campo de Normal que sigue al nivel).
   Listo: la opción hecha y medida con `pnpm balance:barandas`.
4. **Habilidades por distancia y posición**: respuestas a «¿compra bloqueada o en gris?» y «¿la de
   salida vale para Punta y Acecho o solo Punta?». Listo: regla escrita en el brief o ADR.
5. **Momento del vuelo por Técnica**: ancho de la ventana, si la Técnica baja conserva lo de hoy,
   sentido del Coraje y si entra en el rediseño. Listo: respuestas y un borrador medido.
6. **gacha-9**: tasas, copias y cadencia en `econ:sim`. Listo: PR mergeado y el paso en verde.

## Riesgos y dudas

- El hook `avisar-mapa` del kit compara contra `main`: en este repo (base `playtest-ui`) avisa de más
  (pasó en #112).
- Los conteos de tests del README de claude-kit están viejos.
- `docs/ROADMAP.md` está atrasado: no dice que el chibi está hecho (#109) [SIN VERIFICAR si #110 lo actualizó].
- Caracara: el dueño gana con ≈ ×1,2 de nivel y dos cajas padre contra una Normal calibrada sin
  padres; Normal no está pensada para ese caso.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Las tres cifras del análisis de Caracara (10 %, 43 % y 96 % de ganar las cuatro)
  salen de `.work/caracara/normal-owner.ts`; no volví a correrlo al escribir esto ni anoto aquí qué
  configuración corresponde a cada una.
- [SIN VERIFICAR] Que el deploy de Pages de `91e95fb` está publicado: el workflow `demo` dio
  `success`, pero no abrí la página.
