# Traspaso: F-7 completo, las habilidades de la v5 (2026-12-11)

Sigue a `docs/traspaso/2026-12-09-adopcion-v4.md`. Cubre la reestructuración (tablero F-n) desde
F-2 hasta F-7d.

## Objetivo

Hacer de las habilidades un pilar de la v5 (ADR-0028), al estilo Umamusume. Las piezas son:

- condiciones de habilidad nuevas en el motor;
- la dorada que se aprende sobre su blanca;
- 23 habilidades con un informe de antes y después;
- una pausa visual en la página al activar una habilidad.

La v4 queda intacta.

## Estado

**Hecho y mergeado:**

| PR                    | Qué                                                                 | Merge     |
| --------------------- | ------------------------------------------------------------------- | --------- |
| falconess-project#127 | F-2: metas v4 propias de Alcotana y Eleonora                        | `31ea30e` |
| falconess-project#128 | F-4: ruleset v5 con un taller que solo vende habilidades (ADR-0028) | `de66a9a` |
| falconess-project#129 | F-5: la Némesis en pausa en la v5 y su diseño archivado             | `31b2cff` |
| falconess-project#130 | F-7b.1: condiciones de posición, distancia y duración por largo     | `af099bf` |
| falconess-project#131 | F-7b.2: la dorada se aprende sobre su blanca                        | `f81832b` |
| falconess-project#132 | F-7c.0: `unique-report --ruleset v5` mide con las condiciones       | `1639f61` |
| falconess-project#133 | F-7c.1a: los tests eligen solo las habilidades del ruleset          | `f19518f` |
| falconess-project#134 | F-7c.1: las 15 blancas, con `docs/design/informe-v5-blancas.md`     | `11edc5c` |
| falconess-project#135 | F-7c.2: las 8 doradas, con `docs/design/informe-v5-doradas.md`      | `7858d26` |
| falconess-project#137 | F-7d: pausa y nombre al activar una habilidad (solo la página)      | `9893ce1` |

**En curso:** el mapa con F-7d en verde (roadmap-2026#50) y este traspaso, en su PR.

**No empezado:**

- F-8, kits por Falconess. Lleva plan primero y espera el OK del dueño.
- F-9, economía.
- F-10, calibrar y activar la v5.

## Decisiones

1. **La v5 no se activa hasta F-10** (dueño, 2026-12-09). Mientras tanto se juega la v4, con
   Némesis. Así hay una sola calibración.
2. **Un PR hace una sola cosa, con menos de 20 archivos** (dueño). Por eso F-7b y F-7c se
   partieron. Una habilidad que mide fuera de su ficha se anota en el informe con su número y una
   propuesta, y se ajusta en F-10.
3. **La pausa de F-7d** (dueño, 2026-12-09 y 2026-12-11):
   - Solo la Falconess propia pausa: unos 0,6 s con una blanca o una dorada, y alrededor de 1 s
     con su única.
   - Las rivales brillan sin frenar.
   - Con Rápido la pausa dura la mitad y con Directo no hay pausa.
   - Con «reducir movimiento» la carrera no se congela, pero el nombre sale igual.
   - Agregado en el PR:
     - La pausa corre solo con la cámara sobre ella.
     - La única heredada pausa 0,6 s.
     - La única brilla con el color primario de su escudería, o con el secundario si el primario
       es oscuro.
4. **En F-10 van primero «Largada de rayo» y «Salida limpia»** (dueño, 2026-12-10). Miden
   +11,7 m y +5,4 m.

## Verificación

- #137:
  - Las 4 pruebas de `apps/web/e2e/mobile-skills.spec.ts` fallan sobre `c892fbe` y pasan con el
    cambio.
  - `pnpm typecheck`, `pnpm lint` (0 errores) y `pnpm test` (2174 tests) pasan.
  - 71 pruebas de la página que tocan la carrera pasan.
- CI de `9893ce1` en `playtest-ui`:
  - `ci` en `success`: verify, e2e 1/2 y 2/2, bench, batch-smoke y barandas-quick.
  - `demo` en `success`, con el deploy.
  - `balance` no corrió, porque #136 lo saltea cuando el cambio no lo necesita.

## Mapa del roadmap

[Mapa de falconess-project](https://claude.ai/artifact/MNJKDabwvNj1RKqW2jGMWN), versión
`1797005758-85dd`. `reest-6` (F-7d) pasa a **verde** con #137, así que todos los pasos de F-7
están en verde. El archivo entra con roadmap-2026#50.

## Próximos pasos

1. **El dueño mergea roadmap-2026#50.**
2. **F-8, kits por Falconess.** Primero va el plan: qué cambia, qué archivos toca, si toca sim,
   schema o rulesets, y cómo se mide con `sim:batch`. Después, esperar el OK. Cada Falconess trae
   como mínimo su única más 2 blancas con sus 2 doradas.
3. F-9 economía, después F-10 para calibrar y activar la v5, con los desvíos anotados en los dos
   informes.

## Riesgos y dudas

- Solo 5 Falconess tienen única: Peregrina, Cernícala, Caracara, Alcotana y Eleonora. F-8 tiene que
  decidir las otras.
- Los desvíos de los informes siguen abiertos hasta F-10:
  - Escapada final dispara el 31 %.
  - Salida del pelotón y Hueco abierto miden casi 0.
  - Ahorro de cola y Cola de reserva rinden poco.
- B7 del CI depende del procesador del runner; para comparar, medir las dos ramas en la misma
  máquina.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que la pausa se vea bien en un teléfono real. La revisé en Chromium con capturas
  a 420 px, no en Safari.
