# ADR-0031 · B7 divide la razón por el factor de la CPU del corredor

- **Estado:** aceptada por el dueño (2026-12-19, en el hilo: «factor por CPU, medir primero»; antes,
  vía el Manager: «hacer B7 más estable, sin subir el tope y sin apagar la baranda»).
- **Alcance:** la baranda B7 de ADR-0010 y ADR-0030 (`apps/cli/src/balance/barandas.json`,
  `barandas.ts`, `evaluate.ts`, `balance-barandas.ts`). No cambia el motor, los rulesets, el umbral
  (1,75), el denominador (la v2), las 5 corridas ni `pnpm bench`.
- **Relacionadas:** ADR-0010, ADR-0023, ADR-0030, `docs/design/perfil-velocidad-motor.md`.

## Contexto

Desde ADR-0030, B7 juzga la mediana de 5 razones p50 (ruleset medido ÷ v2). En la CI falló dos
veces: 1,88 después de #161 (`07d223a`) y 1,87 después de #170 (`20e35a7`). En el PR #170, con el
mismo motor, había dado 1,64.

Las dos fallas cayeron en un corredor **AMD EPYC 9V45**. En 63 corridas de barandas de la CI
(artefactos `barandas` de `balance.yml`, CPU del paso «Runner CPU»), esa CPU da la razón entre un
12 y un 15 % más alta que las demás, y adentro de una corrida las 5 razones se separan ± 0,03 (en
#170: 1,87 · 1,87 · 1,89 · 1,86 · 1,89). No es ruido: más corridas o una mediana de más muestras
dan el mismo número. El motor cuesta más contra la v2 en esa CPU, siempre.

## Medición (2026-12-19)

Una rama de experimento (`claude/b7-cpu-medida-1797644568`, no se mergea) corrió el job de B7 de
`jobs.ts` para la v3, la v4 y la v5 en 12 corredores, 5 corridas cada uno (corrida
[50427047346](https://github.com/Fedemedinilla/falconess-project/actions/runs/50427047346)).
Razón p50 contra la v2, mediana de las 5:

```text
CPU                         jobs  v3           v4           v5           v2 p50 (ms)
AMD EPYC 7763                 2   1,60-1,66    1,61-1,64    1,60-1,70    3,8-3,9
AMD EPYC 9V74                 3   1,64-1,66    1,65-1,66    1,73-1,74    2,6-2,7
Intel Xeon Platinum 8573C     1   1,65         1,64         1,73         2,9
Intel Xeon 6975P-C            1   1,55         1,56         1,62         2,3
AMD EPYC 9V45                 5   1,73-1,89    1,74-1,89    1,82-1,97    1,7-1,8
```

Con la historia de la CI (v4, ADR-0030): 9V74 1,64-1,68, 7763 1,65-1,67, 8573C 1,64-1,65,
6975P/6973P 1,58-1,60, 9V45 1,87-1,88 (y una de 1,64, la del reintento de #170).

- Las CPU de referencia (9V74, 7763, 8573C) dan la v4 en ≈ 1,65.
- La 9V45 da la v4 en 1,86 de mediana (1,13 × la referencia); la v3 da 1,13 y la v5 1,14. El
  factor es el mismo en los tres rulesets: es la CPU, no un ruleset.
- La 6975P/6973P da 1,56-1,60 (0,96 × la referencia).
- La 9V45 no siempre da alto: 2 de 8 corridas dieron 1,64-1,74. Con el factor esas pasan con más
  margen; ninguna da una falla falsa.

## Decisión

1. **Cada corrida de B7 se divide por el factor de la CPU del corredor.** La tabla está en
   `barandas.json` (`B7.gate.cpuFactors`): `AMD EPYC 9V45` 1,13, `Xeon(R) 6975P` 0,96,
   `Xeon(R) 6973P` 0,96. La CPU se lee de `os.cpus()` (el «model name» de `/proc/cpuinfo`), y la
   primera clave que aparece en el nombre, sin mirar mayúsculas, da el factor. Una CPU que no está
   en la tabla lleva 1, y el informe lo dice.
2. **El umbral sigue en 1,75 y el denominador sigue siendo la v2.** Frágil si alguna corrida, ya
   dividida, da 1,75 o más.
3. **El informe muestra la CPU, el factor y la razón sin corregir.**
4. **Una CPU nueva entra a la tabla solo con números,** con al menos 5 corridas de CI y un factor
   entre 0,8 y 1,2 (`barandas.test.ts` lo exige). Un factor no se toca para que un PR pase.

## Consecuencias

- Con la tabla, la v4 queda en 1,45-1,67 en todas las CPU medidas (la 9V45 de #170 da 1,65): B7
  ya no salta cerca del tope por la máquina que tocó.
- En la 9V45 que da bajo, el factor esconde hasta un 13 % de costo. Una regresión como F-10.P2
  (≈ 7 %) igual se ve en las otras CPU y en la 9V45 que da alto, que es la más común (6 de 8).
- **Aviso para la activación de la v5:** en la CI la v5 da 1,73-1,74 en la 9V74 y la 8573C, ya
  corregida (factor 1). En la máquina quieta del perfil daba 1,62-1,66. Cuando la CI pase a medir
  la v5, B7 va a quedar frágil o fallar por el costo del motor, no por la CPU. Eso lo arregla la
  optimización de `runnerTick` pendiente en el ROADMAP (§7.1), no esta tabla.
- El caché de barandas no cambia de clave: los factores solo se aplican al evaluar.
