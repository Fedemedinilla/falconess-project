# Economía E0: el simulador y lo que dicen los números de hoy

- **Fecha:** 2026-12-01.
- **Fase:** E0 de `docs/design/economia-roadmap.md` (rama `claude/roadmap-economia`), con la gacha
  pura de E2.
- **Estado:** reporte. Ningún número del contenido cambia acá: las propuestas de §5 se miden con
  banderas del simulador y las aprueba el dueño.

## 1. Qué modela

El simulador juega jugadores de cinco perfiles durante 84 días (12 semanas, como pide el plan de
validación del informe, §6) y reporta lo que la puerta de E0 mira.

- **Energía:** la de la web, copiada y no importada (`apps/cli/src/economy/model.ts:28`, copia de
  `apps/web/src/game/energy.ts:13-17`). Tope 100, 30 por temporada, 1 punto cada 10 minutos (144
  por día) y 30 por botella, que puede pasar el tope.
- **Días y sesiones:** cada perfil abre el juego unas veces por día, repartidas en su horario, y en
  cada sesión juega temporadas seguidas mientras le queden energía y minutos del día. La duración de
  una temporada es el parámetro principal (`--durations`, por defecto 10, 20, 30 y 40 minutos).
- **Botellas:** primero toma las ganadas; si no tiene y su perfil compra, compra hasta el tope diario
  `--bought-bottles` (2 por defecto, decisión D2 del roadmap; `model.ts:293`).
- **Pago de la temporada:** `paySeason` de `@falconess/sim` (`packages/sim/src/account/account.ts:36`)
  con las plumas de su nota (`packages/content/gacha.json:6-16`), la botella del día y la de la
  primera S por principal. Las principales se turnan.
- **Nota:** se sortea de la distribución medida en un lote de temporadas v3 (§2), con la política de
  referencia o con `stat-baja` según la atención del perfil (`model.ts:241-248`).
- **Cajas:** una por temporada. Con más de `boxSlots` (20, `gacha.json:29`) desarma la de peor nota
  con `dismantleValue` (`account.ts:69`; `model.ts:264`). Las cajas no se gastan todavía (no hay
  Falconess random), así que todas tienen 2 cargas.
- **Gacha:** `rollGacha` y `sparkExchange` (`packages/sim/src/gacha/roll.ts:57`, `:96`) sobre el pozo
  `falconess-standard` (SSR 8 ‰, `gacha.json:38`) con una destacada de prueba: Peregrina, con 500 ‰
  de las SSR (`apps/cli/src/economy/econ-sim.ts:74`). Hoy el contenido no tiene destacada. El spark
  vale `pity` puntos, uno por tirada, y se pierde al empezar el banner siguiente (`model.ts:277`).
- **Política de tiradas:** los gratis tiran solo hasta la destacada del banner; delfín, ballena y bot
  tiran todo lo que tienen (`model.ts:57-117`).

Lo que no modela:

- las plumas de los eventos de la temporada: solo cuenta la nota [SIN VERIFICAR] cuánto suman;
- las plumas doradas, la tienda, el pase, los contratos y el mercado (E4-E7);
- un jugador gratis que, con la destacada en la mano, sigue tirando por otras cosas.

### Los perfiles

Todos los valores son supuestos míos [SIN VERIFICAR] y viven en `model.ts:57-117`.

| Perfil        | Minutos/día | Sesiones | Días que juega | Atención | Compra/día | Mezcla |
| ------------- | ----------- | -------- | -------------- | -------- | ---------- | ------ |
| gratis-casual | 45          | 1        | 70 %           | 50 %     | 0          | 50 %   |
| gratis-activo | 120         | 3        | 100 %          | 100 %    | 0          | 30 %   |
| delfin        | 150         | 3        | 100 %          | 100 %    | 1          | 12 %   |
| ballena       | 360         | 4        | 100 %          | 100 %    | tope       | 3 %    |
| bot           | 24 h        | 48       | 100 %          | 100 %    | 0          | 5 %    |

«Atención» es la parte de sus temporadas que se juega como la política de referencia; el resto se
juega como `stat-baja`. «Mezcla» es el peso del perfil en la población del Gini.

## 2. Comando y datos

```
pnpm econ:sim                       # 200 jugadores por perfil, 10/20/30/40 min
pnpm econ:sim -- --durations 30 --pull-cost 150 --pity 150 --feathers-scale 100
```

Escribe `out/econ-sim.json`. Las banderas (`econ-sim.ts:1-12`) prueban propuestas sin tocar el
contenido: `--pull-cost`, `--pity`, `--feathers-scale` y `--dismantle-scale` (por mil),
`--featured-share`, `--bought-bottles`, `--banner-days`, `--days`, `--agents` y `--seed`.

La distribución de notas está en `apps/cli/src/economy/grades.json`. Sale de
`pnpm exec tsx apps/cli/src/economy/grades-fixture.ts --runs 200`, que juega las mismas temporadas
que `pnpm sim:season-batch -- --runs 200` y `-- --policy stat-baja` (ruleset v3, semillas
`batch-<i>`). Con la política de referencia, la nota por caja da 5,25 (entre B y A) y ≥ B queda en
77-83 % por Falconess, como en el lote.

Verificación: `pnpm vitest run --project cli src/economy` pasa 9 de 9: determinismo, conservación
(ganado − gastado = saldo), energía nunca negativa, tope de botellas, inventario y estadísticas. La
gacha pasa 8 de 8 en `pnpm vitest run --project sim src/gacha`: 100 000 tiradas dentro del intervalo
de Wilson al 99,9 % de cada tasa y de la parte de la destacada, y nadie pasa el spark.

## 3. Resultados con los números de hoy

Tirada de 150 plumas, spark de 90, plumas por nota de `gacha.json:6-16` y desarme de
`gacha.json:18-28`. Semilla `econ`, 200 jugadores por perfil.

«Plumas» son las ganadas por semana (temporadas más desarme); «s/f» es gastado sobre ganado;
«Destacada» es el día del banner en que la consigue (mediana / p90); «En banner» es la parte de los
banners en que la consigue.

| Min | Perfil        | Temp/día | Cajas/sem | Plumas/sem | s/f  | Destacada | En banner |
| --- | ------------- | -------- | --------- | ---------- | ---- | --------- | --------- |
| 10  | gratis-casual | 2,82     | 19,7      | 22 541     | 0,08 | 2 / 7     | 100 %     |
| 10  | gratis-activo | 5,79     | 40,5      | 65 169     | 0,03 | 1 / 2     | 100 %     |
| 10  | delfin        | 6,79     | 47,5      | 76 679     | 1,00 | 2 / 2     | 100 %     |
| 10  | ballena       | 7,84     | 54,9      | 88 699     | 1,00 | 2 / 2     | 100 %     |
| 10  | bot           | 5,87     | 41,1      | 66 204     | 1,00 | 2 / 2     | 100 %     |
| 20  | gratis-casual | 1,41     | 9,9       | 10 879     | 0,17 | 3 / 13    | 100 %     |
| 20  | gratis-activo | 5,77     | 40,4      | 65 047     | 0,03 | 1 / 2     | 100 %     |
| 20  | delfin        | 6,77     | 47,4      | 76 538     | 1,00 | 2 / 2     | 100 %     |
| 20  | ballena       | 7,84     | 54,9      | 88 699     | 1,00 | 2 / 2     | 100 %     |
| 30  | gratis-casual | 0,70     | 4,9       | 5 145      | 0,36 | 5 / 24    | 100 %     |
| 30  | gratis-activo | 4,00     | 28,0      | 44 854     | 0,04 | 1 / 3     | 100 %     |
| 30  | delfin        | 5,00     | 35,0      | 56 350     | 1,00 | 2 / 3     | 100 %     |
| 30  | ballena       | 7,84     | 54,9      | 88 699     | 1,00 | 2 / 2     | 100 %     |
| 40  | gratis-casual | 0,70     | 4,9       | 5 145      | 0,36 | 5 / 24    | 100 %     |
| 40  | gratis-activo | 3,00     | 21,0      | 33 448     | 0,06 | 1 / 4     | 100 %     |
| 40  | delfin        | 3,00     | 21,0      | 33 516     | 1,00 | 3 / 4     | 100 %     |
| 40  | ballena       | 7,84     | 54,9      | 88 679     | 1,00 | 2 / 2     | 100 %     |

El bot da lo mismo en todas las duraciones (5,87 temporadas por día, 41,1 cajas por semana): lo
frena la energía, no el tiempo.

Sobre toda la población (mezcla de §1):

| Min | s/f mezcla | Gini ganadas | Gini saldos | corr(botellas, cajas) | corr(botellas, guardadas) |
| --- | ---------- | ------------ | ----------- | --------------------- | ------------------------- |
| 10  | 0,36       | 0,28         | 0,43        | 1,00                  | 0,16                      |
| 20  | 0,42       | 0,39         | 0,55        | 1,00                  | 0,16                      |
| 30  | 0,50       | 0,46         | 0,62        | 0,79                  | 0,34                      |
| 40  | 0,51       | 0,45         | 0,59        | 0,82                  | 0,51                      |

Las correlaciones se miden entre los perfiles de igual atención (activo, delfín, ballena y bot), para
que la habilidad no se mezcle con el dinero. «Guardadas» es la nota media de las 20 cajas que quedan.
La correlación con la nota por caja da 0,01 en las cuatro duraciones.

## 4. Lo que dice contra las metas del informe

1. **El gratis activo consigue la destacada dentro del banner en el 100 %:** se cumple, pero sobra.
   La consigue el día 1 o 2 del banner de 42 días. Con 150 plumas por tirada y 1200 por una B, una
   temporada paga 8 tiradas y el spark de 90 cuesta 13 500 plumas, unas 11 temporadas. El banner no
   significa nada.
2. **sinks/faucets entre 0,8 y 1,0:** no se cumple. La mezcla queda en 0,36-0,51. El gratis activo
   gasta el 3-6 % de lo que gana y los saldos crecen sin techo (Gini de saldos 0,43-0,62). Es la
   inflación de la matriz de riesgos del informe (§5, «s/f < 0,7 sostenida»).
3. **La ballena no saca mejores cajas por temporada, solo más temporadas:**
   - por temporada, se cumple. La nota por caja es 5,25 en el activo, el delfín y la ballena, y la
     correlación entre botellas compradas y nota por caja es 0,01;
   - más temporadas, también. Cada botella comprada es una temporada más por día: con temporadas de
     10-20 minutos, la ballena juega 7,84 por día contra 5,79 del activo (+35 %);
   - pero el inventario sí mejora. Con más cajas desarma las peores y guarda mejores: a 40 minutos,
     el 100 % de sus cajas guardadas son S o más, contra el 63 % del activo. La correlación entre
     botellas y nota guardada sube a 0,51. A 40 minutos casi todo eso es tiempo, no dinero: una
     ballena sin botellas juega 5,85 por día contra 3,00 del activo, porque juega 360 minutos.
4. **La duración de la temporada lo decide todo:** de 20 a 40 minutos, el ingreso del activo cae a
   la mitad (de 65 047 a 33 448 por semana). Hasta 20 minutos, a todos los frena la energía; desde 30,
   a los gratis los frena su tiempo. Sin medir la duración con una persona (el previo de E0), ningún
   número de §5 está cerrado [SIN VERIFICAR].

## 5. Propuestas (sin cambiar el contenido)

Las tres se midieron con banderas, con la semilla `econ` y 200 jugadores por perfil.

**P1 · Bajar las plumas por nota a la décima parte y llevar el spark a 150.**

- `--feathers-scale 100 --pity 150`: C 100 · B 120 · A 150 · S 180 · SS 200, casi la escala del
  informe (§4: C 80 · B 120 · A 160 · S 220). La tirada queda en 150 y el spark en 150, como
  recomienda el informe.
- Con temporadas de 30 minutos, el gratis activo gana unas 4500 por semana. Consigue la destacada
  el día 27 de mediana y el 36 de p90, en el 100 % de los banners.
- A 40 minutos ya no alcanza: 50,8 % dentro del banner. Para esa duración hace falta
  `--feathers-scale 150` (con el desarme de P2: 100 %, mediana 27, p90 37).
- La regla para fijar la escala cuando se mida la duración: el ingreso semanal del gratis activo
  tiene que ser de unas 1,2 × spark × tirada / 6 semanas, o sea ≈ 4500 con spark 150 y tirada 150.

**P2 · Desarme a la mitad de su proporción actual (1/16 de la nota por carga).**

- Con P1 y `--dismantle-scale 100`, el desarme es el 19 % del ingreso del activo (1256 de 6511
  por semana a 20 minutos). Con `--dismantle-scale 50`, baja al 11 % (652 de 5908) y el mismo jugador
  sigue en 100 % dentro del banner a 30 minutos (mediana 31, p90 40).
- Así el desarme es una salida del inventario y no una fábrica de plumas, que es lo que pide
  ADR-0021 §3. Y le quita al bot y a la ballena la parte del ingreso que crece con el volumen.
- Con P1 y P2, la mezcla queda en s/f 0,75 (10 min), 0,75 (20), 0,86 (30) y 0,91 (40).

**P3 · Un sumidero para el gratis que ya tiene la destacada, antes de mirar s/f.**

- Aun con P1 y P2, el gratis activo gasta el 49-70 % de lo que gana (de 10 a 30 minutos), porque deja de tirar al
  conseguir la destacada. La mezcla llega a 0,8 solo con temporadas de 30 minutos o más.
- No propongo bajar más el ingreso, porque rompería la meta 1. Propongo que el contrato 1 de 3 (E2)
  y el desarme como entrada al mercado (E6) sean ese sumidero, y medirlos con el simulador cuando
  tengan precio.
- Mientras tanto, el tope de botellas compradas en 1 (D2) le saca a la ballena una temporada por día
  (de 7,84 a 6,85 a 20 minutos), pero no cambia el inventario a 40 minutos: ahí manda el tiempo de
  juego.

## 6. Pendientes

- Medir cuánto dura una temporada jugada por una persona (§7 da el piso de máquina y un modelo).
- Sumar las plumas de los eventos de la temporada a la distribución de §2 [SIN VERIFICAR].
- Decidir la destacada y su parte de las SSR (hoy el contenido no tiene ninguna) y qué da una tirada
  del pozo de Falconess que no sale SSR (pregunta abierta de ADR-0021).

## 7. Duración medida y números recomendados (2026-12-02)

**El piso de máquina.** Un recorrido de Playwright jugó la temporada de Peregrina de
`apps/web/e2e/saves/peregrina-ended.json`, la misma de `mobile-season.spec.ts`, a 390 × 844 y con
la máquina quieta:
- las escenas saltadas;
- los efectos terminando solos;
- las carreras miradas enteras, sin «Saltar»;
- cada decisión tomada al instante.

El spec quedó fuera del repo, porque solo mide.

| Ritmo   | Total    | Carreras | Efectos | Toques | Escenas |
| ------- | -------- | -------- | ------- | ------ | ------- |
| Normal  | 7,24 min | 6,19 min | 0,70    | 186    | 12      |
| Rápido  | 3,99 min | 3,11 min | 0,54    | 186    | 12      |
| Directo | 0,65 min | 0,01 min | 0,39    | 176    | 12      |

**El modelo:** duración ≈ piso + decisiones × tiempo de pensar.
- Una temporada tiene unas 53 decisiones: 48 semanas y 5 carreras.
- Con 3 a 8 s por decisión, se suman entre 2,7 y 7 minutos.
- En el farmeo, las escenas vistas no se repiten.

Así, una temporada repetida dura entre 10 y 14 minutos en Normal, entre 7 y 11 en Rápido y entre 3 y
8 en Directo [SIN VERIFICAR con una persona].

**Lo que cambia:** las filas de 20 a 40 minutos de §3 no son el caso del farmeo. Con 5 o 10 minutos,
la energía frena a todos los perfiles antes que su tiempo de juego. El gratis activo juega 5,79
temporadas por día: 4,8 de la recarga más la botella diaria. Bajo unos 15 minutos, la duración ya no
mueve el ingreso: lo fija la energía.

**Recomendación**, medida con `pnpm econ:sim -- --durations 10 --feathers-scale 80 --pity 150
--dismantle-scale 50 --bought-bottles 1`, sin cambiar el contenido:
- **plumas por nota a ×0,08:** C 80, B 96, A 120, S 144, SS 160;
- **spark de 150 tiradas,** con la tirada en 150;
- **desarme a ×0,05:** 1/16 de la nota por carga, la P2 de §5;
- **tope de 1 botella comprada por día** (D2 del roadmap).

**Resultado:**
- **El gratis activo** consigue la destacada en el 100 % de los banners: mediana día 21, p90 día 33.
- **La mezcla** da s/f 0,80, dentro de la meta del informe (0,8–1,0).
- **El gratis casual** la consigue en el 27 % dentro del banner. La meta del informe es para el
  activo.
- **La ballena** juega 6,84 temporadas por día contra 5,79 del activo (+18 %). Su nota por caja es
  la misma (correlación 0,04).

| Escala de plumas | Mediana del activo | p90 del activo | En banner | s/f de la mezcla |
| ---------------- | ------------------ | -------------- | --------- | ---------------- |
| ×0,06            | día 33             | día 42         | 93 %      | 0,87             |
| ×0,07            | día 27             | día 37         | 100 %     | 0,83             |
| ×0,08            | día 21             | día 33         | 100 %     | 0,80             |
| ×0,10            | día 11             | día 27         | 100 %     | 0,76             |

Las cuatro filas usan las mismas banderas que la recomendación y cambian solo la escala. ×0,06 y
×0,10 se corrieron con tope 2 de botellas compradas; con tope 1 cambia solo la ballena.

Los números se aplican a `packages/content/gacha.json` con la aprobación del dueño, en un PR aparte.
Los valores de hoy (×1) dan la destacada el día 1 o 2 y s/f 0,36.

**Aplicado el 2026-12-02** (ADR-0021, «Números aplicados»). Desde entonces `pnpm econ:sim` lee
la tabla de v3 (`feathersByRuleset.v3`), y `--feathers-scale` escala esa tabla, no la vieja: las
corridas de §3 a §7 se hicieron sobre la escala vieja (B 1200).
