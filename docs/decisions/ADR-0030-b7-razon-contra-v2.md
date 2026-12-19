# ADR-0030 · B7 mide la razón contra la v2, no los ms de la máquina

- **Estado:** aceptada por el dueño (2026-12-17, vía el Manager: «medirlo como razón contra la v2,
  con su ADR; la optimización queda para después»).
- **Alcance:** la baranda B7 de ADR-0010 (`apps/cli/src/balance/barandas.json`, `evaluate.ts`,
  `jobs.ts`) y su `--report-only` en `.github/workflows/balance.yml`. No cambia el motor, los
  rulesets, `pnpm bench` ni los márgenes de CI de ADR-0023 (`bench` < 10 ms, `batch-smoke` < 12 s).
- **Relacionadas:** ADR-0010 (las ocho barandas), ADR-0023 (margen de velocidad en CI), issue #14,
  `docs/design/perfil-velocidad-motor.md`.

> **Nota (2026-12-19):** la razón sí depende del modelo de CPU (en el AMD EPYC 9V45 es un 13 % más
> alta, siempre). ADR-0031 la divide por un factor medido por CPU; el umbral y el resto de esta
> decisión siguen igual.

## Contexto

B7 pedía un p95 por debajo de 5 ms en la Travesía, mediana de 5 corridas. El perfil del
2026-12-17 (`perfil-velocidad-motor.md` §6 y §8) mostró que ese número mide la máquina más que el
motor:

- el mismo motor (`fea037962435`) dio 5,83 y 10,69 ms en dos corridas de CI;
- las 50 semillas de B7 tardan casi igual (mediana por semilla de la v5 entre 4,40 y 4,80 ms): la
  cola del p95 sale de la máquina, no de carreras difíciles;
- un contenedor del mismo tipo con otro procesador (2,30 GHz contra 2,10) da la v5 en 4,0-4,2 ms y
  pasa, y el de 2,10 GHz da 5,44 ms y falla (§10).

Por eso CI corría B7 con `--report-only` (ADR-0023): ninguna corrida de B7 en GitHub decidía nada.

## Decisión

1. **B7 juzga la razón entre el p50 del ruleset medido y el de la v2,** en la pista más larga del
   catálogo, detalle `results`. Las dos van alternadas carrera por carrera en el mismo worker (como
   ya medía `jobs.ts`), así que una máquina lenta o cargada frena a las dos. Se toma la mediana de
   las razones de 5 corridas. Es el p50 y no el p95 porque la razón de p95 sube con la carga (de
   1,62-1,67 a 1,78-2,02 en la misma máquina) y la de p50 no se mueve (1,62-1,66 en las dos,
   `perfil-velocidad-motor.md` §10).
2. **Umbral: razón ≤ 1,75.** Frágil si alguna corrida da 1,75 o más. Los ms (p50, p95, `full`) y
   la razón de p95 siguen en el informe y no bloquean.
3. **CI ya no pasa `--report-only B7`:** la razón no depende del corredor, así que B7 bloquea en
   GitHub como las otras.
4. **La meta del motor no cambia:** ≈ 1,50, que son los 5 ms del teléfono contra el p95 de la v2 en
   la máquina quieta del perfil (5 / 3,34). Optimizar `runnerTick` hasta ahí queda pendiente en el
   ROADMAP (§7, «Velocidad del motor»). Cuando se haga, el umbral baja con otro ADR.

## Por qué 1,75

Lo medido el 2026-12-18, 5 corridas por ruleset (`perfil-velocidad-motor.md` §10):

| Ruleset                    | Razón p50 |
| -------------------------- | --------- |
| v3 y v4                    | 1,59-1,61 |
| v5 (`67023c8`)             | 1,62-1,66 |
| v5 con F-10.P3 (`8647115`) | 1,66-1,68 |
- Con 1,70, la v5 con F-10.P3 quedaría a 0,02-0,04 del umbral, dentro del ruido de una corrida
  (± 0,02): B7 fallaría o saldría frágil por azar.
- Con 1,75 hay ≈ 4 % sobre la v5 más cara medida. Un paso que cueste lo que costó F-10.P2 (≈ 7 %,
  §5 del perfil) falla B7, y entonces se optimiza o se discute con otro ADR. Es la tarea de B7:
  que el motor no se siga encareciendo sin que nadie lo vea.
- 1,50 (la meta) dejaría a todos los rulesets de vuelo en FALLA hasta la optimización, y B7 de
  nuevo no diría nada.

## Consecuencias

- B7 da el mismo veredicto en una máquina quieta, en una cargada y en los dos corredores de GitHub.
  Una regresión de velocidad de la v3 a la v5 aparece en CI en el PR que la trae.
- B7 deja de ver una regresión que frene a la v2 y al ruleset medido por igual (código compartido).
  La ven `pnpm bench` y `batch-smoke` (ADR-0023), que siguen en ms.
- El caché de barandas cambia de clave (cambió `jobs.ts`): la primera corrida después de este ADR
  mide todo de nuevo.
