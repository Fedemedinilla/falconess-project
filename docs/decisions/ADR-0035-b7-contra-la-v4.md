# ADR-0035 · B7 mide el motor contra la v4

- **Estado:** aceptada por el dueño (2026-12-21, card en el hilo: «ADR: B7 contra la v4»).
- **Alcance:** la baranda B7 de ADR-0010, ADR-0030 y ADR-0031. Toca `apps/cli/src/balance/barandas.json`, `barandas.ts`, `evaluate.ts`, `jobs.ts` y `balance-barandas.ts`. No cambia el motor, los rulesets, las 5 corridas, la pista ni `pnpm bench`.
- **Relacionadas:** ADR-0030 (la razón contra la v2), ADR-0031 (factor por CPU), ADR-0033 (la v5 es la actual), `docs/design/perfil-velocidad-motor.md`.

## Contexto

Desde ADR-0030, B7 juzga la mediana de 5 razones p50: el ruleset medido dividido por la v2, con tope 1,75. Con la v5 activa (#193), B7 dio 1,75 y 1,76 en la CI, justo en el tope. La meta de ≈ 1,50 quedó para después de activar.

El 21/12 se midió en la misma máquina (4 núcleos Xeon, Node 22, 700 carreras alternadas en la Travesía, razón de p50). Los scripts están en los archivos del proyecto, `f10-runnertick-2/`.

```text
v5 / v4   1,050
v5 / v3   1,051
v5 / v2   1,666
v4 / v2   1,641
```

- La v5 cuesta solo un 5 % más que la v4. La v4 ya daba 1,64 contra la v2 cuando se aceptó ADR-0030.
- Llegar a 1,50 contra la v2 pedía que la v5 quedara un 9 % por debajo de la v4.
- El prototipo de un `runnerTick` partido, con una copia para los rulesets con vuelo, bajó la v5 solo un 1 % y la v2 un 11 %. La razón empeoró a 1,82.
- En un mismo proceso, la v2 paga por compartir las funciones con el motor de vuelo. La razón contra la v2 mezcla dos cosas: lo que cuesta el vuelo, que es parte del diseño desde la v3, y lo que se agregó después.

La tabla de ADR-0031 ya mostraba que, en cada CPU, la v5 sobre la v4 da lo mismo:

| CPU   | v5 / v4     |
| ----- | ----------- |
| 7763  | 1,00 a 1,04 |
| 9V74  | 1,05        |
| 8573C | 1,05        |
| 6975P | 1,04        |
| 9V45  | ≈ 1,05      |

La diferencia entre CPU que corregía el factor se cancela entre dos motores de vuelo.

## Decisión

1. **La referencia de B7 es la v4** (`B7.gate.reference` en `barandas.json`). El job de B7 alterna el ruleset medido con la referencia en el mismo worker, como antes con la v2.
2. **El tope es 1,10** (`maxP50Ratio`), y la regla de frágil es la misma: alguna corrida, ya dividida por el factor, da 1,10 o más. La v5 de la activación da 1,05. Una regresión del tamaño de F-10.P2 (≈ 7 %) la lleva a ≈ 1,12 y falla.
3. **La tabla de factores por CPU queda vacía.** El mecanismo de ADR-0031 sigue: una CPU que contra la v4 dé distinto entra con sus números (al menos 5 corridas de CI y un factor entre 0,8 y 1,2).
4. **La meta de 1,50 contra la v2 sale del ROADMAP.** Lo que vigila B7 es que la v5 no se ponga más lenta. Bajar el costo del vuelo es otro trabajo, con su propio plan, si un teléfono lo pide.

## Consecuencias

- B7 deja de depender de la v2. Un cambio en el código compartido que frene a los dos motores de vuelo no se ve, igual que antes un cambio que frenaba a la v5 y a la v2 juntas. Para eso están el informe en ms (p50, p95 y `full`) y `pnpm bench`.
- Si se mide la v4 misma (`--ruleset v4`), B7 da ≈ 1 y no dice nada. La v4 está congelada desde ADR-0033 y B8 la vigila byte a byte.
- Los informes viejos dicen «× v2». Desde acá dicen «× v4».
