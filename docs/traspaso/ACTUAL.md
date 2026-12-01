# Traspaso: la economía de la cuenta, el simulador E0 y la versión GM completa (2026-12-02)

## Objetivo

Seguir el roadmap de la economía (`docs/design/economia-roadmap.md`, PR #33) en dos ramas en
paralelo: el loop singleplayer, del principio hasta antes de las Falconess random (la fase E1 más la
versión GM), y el simulador de economía (E0). El traspaso anterior está en
`docs/traspaso/2026-12-01-grindeo-etapas.md`.

## Estado

**PR abiertos.** Orden de merge: #34, #33, #35, después #36 y #37, y al final este traspaso.

| PR  | Rama                      | Qué                                                                                                                    |
| --- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| #34 | `claude/cajas-gm-rango`   | Rearma #29, #30 y #31, que GitHub cerró al borrarse sus ramas base                                                     |
| #33 | `claude/roadmap-economia` | El roadmap de la economía y el informe de investigación                                                                |
| #35 | `claude/e2e-carga`        | Dos e2e que fallaban con la máquina cargada esperan estado, no tiempo                                                  |
| #36 | `claude/economia-local`   | ADR-0021: billetera de plumas plateadas, desarmar, inventario lleno, botellas ganadas y la versión GM completa         |
| #37 | `claude/econ-sim`         | `rollGacha` con spark, `pnpm econ:sim`, `docs/design/economia-e0.md` con la duración medida y los números recomendados |

#36 sale de #34, y #37 sale de #36. Todos apuntan a `playtest-ui`, así que ninguno se cierra si se
borra una rama. Hasta que se mergee el anterior, cada diff muestra también sus commits.

**En curso:** nada.

**Necesita al dueño:**
- **Aprobar los valores por defecto de ADR-0021:**
  - botella diaria más la de la primera S;
  - la energía frena solo en la versión GM;
  - con el inventario lleno, se puede romper la caja nueva.
- **Aplicar los números de `economia-e0.md` §7 al contenido:** plumas ×0,08, spark 150, desarme
  ×0,05, tope de 1 botella comprada. Va en un PR aparte, con su aprobación.
- **Qué da una tirada del pozo de Falconess que no sale SSR.** Hoy no da nada: es la pregunta
  abierta de ADR-0021.
- **Cuál es la destacada y su parte de las SSR.** El contenido todavía no tiene destacada.
- **Medir con una persona cuánto dura una temporada repetida.** El piso de máquina y el modelo están
  en §7.

## Decisiones tomadas en esta sesión

Del dueño: hacer las dos ramas en paralelo y las próximas 10 tareas sin supervisión.

Mías, con los valores por defecto propuestos el 2026-12-01 (el dueño no los contestó):
- `Economy.account` es aditivo y opcional;
- las reglas de la cuenta son funciones puras en `packages/sim/src/account/`;
- la cuenta vive en `falconess.juego.cuenta`;
- las cajas nuevas esperan en `falconess.juego.cajas-nuevas`;
- desarmar paga 1/8 de la nota por carga. Es provisorio: el simulador propone 1/16 sobre la escala
  nueva.

## Verificación

- **#36:**
  - typecheck y lint pasan;
  - tests de la cuenta (8), de la web y de las cajas;
  - e2e del inventario (3) y de la GM (2), más mobile-nogm.
- **#37:**
  - tests de la gacha 8/8: 100 000 tiradas dentro de su intervalo de Wilson al 99,9 %;
  - tests del modelo 9/9;
  - `pnpm econ:sim` corre.
- **#35:** bajo carga (4 quemadores de CPU, 10 repeticiones, 4 workers), 30 de 30.
- **La barra completa sobre #37,** que contiene #34 y #36, está en el cuerpo de #37.

## Próximos pasos

1. Mergear en el orden de arriba.
2. Con los números aprobados, aplicarlos a `gacha.json` y volver a correr `econ:sim` y los tests.
3. La pantalla de la gacha (E2), cuando se sepa qué da una tirada que no sale SSR.
4. El documento de la Falconess random, que es lo que gasta las cajas y les da valor.

## Riesgos y dudas abiertas

- **La cuenta y la energía viven en el navegador:** se pueden editar. No pasan al servidor
  (decisión D8 del roadmap).
- **La duración real de una temporada no la midió una persona.** Hoy solo están el piso y un modelo
  con tiempo de pensar.
- **El gratis casual** consigue la destacada dentro del banner solo en el 27 % de los casos con los
  números recomendados. La meta del informe es para el gratis activo.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que una temporada repetida dure entre 3 y 14 minutos según el ritmo
  (`economia-e0.md` §7).
- [SIN VERIFICAR] Las plumas de los eventos de la temporada: el simulador solo cuenta la nota.
