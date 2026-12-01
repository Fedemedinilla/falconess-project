# ADR-0023 · Margen de velocidad en CI

- **Estado:** aceptada por el dueño (2026-12-02, opción 2: «dale un margen mucho más amplio»).
- **Alcance:** los dos controles de velocidad de `.github/workflows/ci.yml`: `bench` (p95 del
  canyon) y `batch-smoke` (1000 carreras). No cambia el motor, las barandas (B7 sigue con su umbral)
  ni los límites de `docs/race-engine.md` 22 y 24.4 en una máquina quieta.
- **Relacionadas:** issue #14 (B7, la velocidad del motor), PR #15 (el paso «Runner CPU»).

## Contexto

Los runners de 4 vCPU de GitHub vienen en dos velocidades, ×1,8 entre sí (PR #15). El AMD EPYC
7763 es el lento. Con los límites del spec, PR que no tocan el motor fallaban según la máquina que
les tocara, apenas pasados del límite:

- **bench, p95:** 5,28, 5,52 y 5,93 ms contra 5;
- **batch-smoke:** 6091, 6205, 6542, 6685 y 7252 ms contra 6000.

Fallaron hasta PR que eran solo documentación (#33 y #39, 2026-12-01). Como los controles son
obligatorios para mergear, cortaban el flujo de trabajo.

## Decisión

1. **En CI, el doble del límite del spec:**
   - `bench`: p95 por debajo de 10 ms. El job pone `BENCH_BUDGET_MS: "10"`, y
     `packages/sim/bench/race.bench.ts` lo lee. Sin la variable, sigue en 5 ms.
   - `batch-smoke`: `--max-wall-ms 12000`, en vez de 6000.
2. **En una máquina quieta valen los límites del spec:** 5 ms y 6 s (`pnpm bench`, `pnpm sim:batch --
   --runs 1000 --max-wall-ms 6000`). Son los que mide B7.
3. **`tests/repo/ci.test.ts` fija los dos números,** para que no se cambien sin otro ADR.

## Por qué el doble

- La diferencia entre las dos máquinas es ×1,8. Con el doble, el runner lento pasa holgado cuando el
  motor está dentro del spec: la peor medida vista fue 7,3 s contra 12 y 5,9 ms contra 10.
- Una regresión grande del motor sigue cortando el CI. En el runner rápido, un motor 2,5 veces más
  lento pasa los 10 ms.

## Consecuencias

- CI deja de detectar regresiones chicas de velocidad: entre ×1 y ×2 en el runner lento. Esas las
  sigue midiendo B7 en `pnpm balance:barandas`.
- Si el issue #14 se resuelve (el motor baja con holgura de los 5 ms), se puede volver a ajustar el
  margen con otro ADR.
