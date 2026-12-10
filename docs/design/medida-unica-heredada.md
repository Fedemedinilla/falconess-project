# Medida: lo que vale una única y su heredada en la carrera v3

Fecha: 2026-12-05. Estado: **medida, sin cambios de números**. Las propuestas del final son para que
el dueño decida; ninguna está aplicada.

## La pregunta

ADR-0020 §4 hace correr la única de otra Falconess como su versión heredada, al 60 % del efecto
(`packages/sim/src/season/inherited-unique.test.ts:52` lo comprueba en el contenido). Aprenderla
cuesta 200 puntos menos un 10 % por estrella de la caja, con un tope de 50 %
(`packages/sim/src/rulesets/v3/constants.ts:845-847`, `packages/sim/src/season/workshop.ts:71-82`):
entre 100 y 180 puntos. Nadie había medido cuánto vale eso en una carrera, ni cuánto vale la
original en manos de su dueña.

## Cómo se midió

- `pnpm exec tsx apps/cli/src/unique-report.ts` (`apps/cli/src/unique/measure.ts`): carreras
  pareadas sobre el campo parejo de las barandas (`apps/cli/src/balance/field.ts`, ADR-0010): ocho
  corredoras con las mismas stats y letra B, dos por posición, alas rotadas por las 90 matrices. En
  la carrera `k`, la corredora `k % 8` (la sujeta) lleva una sola habilidad, y la misma carrera,
  con la misma semilla, se corre también sin ella. Cada posición es la sujeta en un cuarto de las
  carreras.
- Metros = (t0 − t1) / t0 × largo, con t0 y t1 los tiempos de la sujeta sin y con la habilidad.
  Puntos = cambio de su parte de las victorias (sin habilidad, 12,5 %).
- Los sorteos de una habilidad están hechos antes de largar (`packages/sim/src/race/skills.ts:22-28`,
  `packages/sim/src/race/state.ts:1247-1249`; el bloque de sorteos por corredora no depende de
  cuántas habilidades lleve, `state.ts:951`): si no se activa, la carrera tiene que salir idéntica.
  El control dio 0 diferencias en 466 560 pares, y ningún abandono.
- 2 bases (v3a, v3b) × 9 pistas × 4 niveles (300, 450, 600, 750) × 360 carreras × 19 corridas (sin
  habilidad y con cada una de las 18 activas): 492 480 carreras, 5,8 min con 4 hilos, commit
  `f206122`.
- Las tablas completas, generadas por el script: `docs/design/medida-unica-heredada-tablas.md`.
  Escala: +100 de Agilidad valen 28,5-60,6 m (B5, corrida de barandas de `f206122`, PR #98), así
  que 1 m equivale a 1,7-3,5 puntos de Agilidad.

## Resultados

| Habilidad                        | Costo   | Metros | Punta | Pelotón | Acecho | Remate | Puntos | Dispara |
| -------------------------------- | ------- | -----: | ----: | ------: | -----: | -----: | -----: | ------: |
| Golpe en picada (Peregrina)      | única   |  +1,72 | +0,68 |   +0,69 |  +2,84 |  +2,68 |  +1,19 |    49 % |
| Golpe en picada (heredada)       | 100-180 |  +1,04 | +0,41 |   +0,41 |  +1,72 |  +1,62 |  +0,69 |    49 % |
| Suspensión en el pelotón (Cern.) | única   |  +0,99 | +1,32 |   +1,40 |  +0,78 |  +0,46 |  +0,57 |    59 % |
| Suspensión en el pelotón (her.)  | 100-180 |  +0,64 | +0,83 |   +0,89 |  +0,55 |  +0,30 |  +0,40 |    59 % |
| Zancada carroñera (Caracara)     | única   |  +0,66 | +0,62 |   +0,82 |  +0,63 |  +0,59 |  +0,59 |    36 % |
| Zancada carroñera (heredada)     | 100-180 |  +0,40 | +0,37 |   +0,50 |  +0,38 |  +0,35 |  +0,33 |    36 % |
| Salida limpia                    | R 60    |  +5,40 | +5,71 |   +5,69 |  +5,12 |  +5,09 |  +4,72 |    81 % |
| Cabeza fría                      | R 80    |  +1,20 | +1,32 |   +1,12 |  +1,15 |  +1,21 |  +0,94 |    71 % |
| Último suspiro                   | SR 150  |  +1,03 | +1,03 |   +1,11 |  +1,02 |  +0,96 |  +0,70 |    65 % |
| Alas de hierro                   | R 70    |  +1,02 | +0,28 |   +1,39 |  +1,18 |  +1,24 |  +0,81 |    81 % |

(`docs/design/medida-unica-heredada-tablas.md:11-24`; el intervalo al 95 % de cada media de la
columna Metros es de ± 0,01 a ± 0,06 m. El costo de la heredada es el de aprenderla.)

Cada única en la casa de su dueña (su posición A) y sobre sus propias metas de la v3
(`packages/content/calendars/v3.json:34`, `:75`, `:101`), con la misma cuenta, una suma por meta
(`docs/design/medida-unica-heredada-tablas.md:65-69`):

| Dueña     | Casa    | Metas                               | Su única     | Dispara | Heredada | Salida limpia | Último suspiro |
| --------- | ------- | ----------------------------------- | ------------ | ------: | -------: | ------------: | -------------: |
| Peregrina | Remate  | sprint ×3, overlook ×2              | +3,53 ± 0,06 |    80 % |    +2,12 |         +6,06 |          +1,26 |
| Cernícala | Acecho  | overlook, breakaway, circuit, ridge | +0,93 ± 0,05 |    69 % |    +0,66 |         +4,92 |          +1,07 |
| Caracara  | Pelotón | breakaway, open-sky ×2, canyon      | +0,35 ± 0,03 |    20 % |    +0,21 |         +4,48 |          +0,98 |

## Lo que dicen

1. **La heredada vale lo que el diseño quería.** El 60 % del efecto da el 60-61 % de los metros en
   las dos únicas de velocidad y el 65 % en la de energía (71 % en Acecho): la primera energía
   devuelta vale más que la última (`docs/design/medida-unica-heredada-tablas.md:57-59`).
2. **Las tres únicas están muy desparejas.** En su casa y sobre sus metas, la de Peregrina vale
   +3,53 m; la de Cernícala +0,93, menos que Último suspiro (SR 150) en las mismas carreras
   (+1,07); la de Caracara +0,35, una décima parte que la de Peregrina
   (`docs/design/medida-unica-heredada-tablas.md:67-69`).
3. **A Caracara su única no le sirve en tres de sus cuatro metas.** Se dispara solo en un salto
   (`packages/content/skills/scavenger-stride.json:8-10`), y de sus metas solo breakaway tiene uno
   (`packages/content/courses-v3/breakaway.json:12`): `packages/content/courses-v3/open-sky.json` y
   `packages/content/courses/canyon.json` no tienen tramos `jump`. Dispara en el 80 % de las
   carreras de breakaway y en ninguna de open-sky ni de canyon
   (`docs/design/medida-unica-heredada-tablas.md:98`): el 20 % de sus metas.
4. **En la v3 el «sin daño» no hace nada.** No hay desgaste
   (`packages/sim/src/rulesets/v3/constants.ts:673`; todo daño sale antes de restarse,
   `packages/sim/src/race/engine.ts:853-855`), y la guarda tampoco evita el tropiezo de un salto
   fallido: el freno a ×0,4 y los 20 ticks perdidos (`packages/sim/src/rulesets/v1/constants.ts:339-340`,
   que la v3 hereda) los cambia solo el blindaje (`engine.ts:966-976`).
   Le pasa a la Zancada carroñera y a Alas de hierro, y sus textos lo prometen: «Más rápida y sin
   daño en los saltos», «Protege las alas en el medio» (`packages/content/text/es.json:251`, `:267`).
5. **La Suspensión en el pelotón le paga más a otras que a su dueña.** Vale +1,32 m en Punta y
   +1,40 en Pelotón, pero +0,78 en Acecho, la casa de Cernícala, aunque ahí se dispara más (67 %
   contra 57 %): cuando se dispara, en Acecho vale la mitad (+1,17 m contra +2,31-2,47)
   (`docs/design/medida-unica-heredada-tablas.md:15`, `:38`). La energía devuelta rinde donde la
   energía falta; en el sprint, una Acecho no gana nada con ella (`:202`). Heredada, le rinde más a
   una Punta (+0,83, `:16`) que la original a Cernícala.
6. **El Golpe en picada es de las que se tiran en picada, como su dueña.** Se dispara en el 81 %
   de las carreras de Acecho y Remate y en el 18 % de las de Punta y Pelotón
   (`docs/design/medida-unica-heredada-tablas.md:36`): la caída desde la
   banda alta cuenta como bajada para las habilidades (`packages/sim/src/race/engine.ts:483-489`), y
   como se dispara volando se guarda hasta tocar tierra y se suelta entera (L7, `engine.ts:308-310`).
   Las de adelante solo la usan donde hay bajadas reales en el final (overlook, ridge;
   `docs/design/medida-unica-heredada-tablas.md:176-177`).
7. **Salida limpia es un caso aparte.** +5,40 m y +4,72 puntos en todas las posiciones y pistas
   (+2,2 m en breakaway), al precio más bajo del taller: más de tres veces lo que vale cualquier
   otra (la que le sigue es el Golpe en picada, +1,72)
   (`docs/design/medida-unica-heredada-tablas.md:13`, `:18`, `:82`). Con ella, la mejor compra del
   taller no depende de la Falconess ni de la pista.
8. **Fuera de Salida limpia, una habilidad mueve poco.** De media, ninguna pasa de +1,72 m (el
   Golpe en picada); en la casa de Peregrina y sobre sus metas llega a +3,53 m, unos 6-12 puntos de
   Agilidad. Una heredada, de media por posición, entre +0,30 y +1,72 m: entre 0,5 y 6 puntos
   (`docs/design/medida-unica-heredada-tablas.md:12-16`).

## Propuestas para decidir (no aplicadas)

Dos condiciones para cualquiera de ellas:

- Una habilidad es la misma en v1, v2 y v3 (no tiene `rulesets`, como los eventos): cambiar su JSON
  mueve también las carreras viejas. Las tres únicas están en 2 golden de v1 y 3 de v3, y Salida
  limpia en 12 y 9 (`tests/golden/`). Hace falta un ADR y regrabar los golden (solo el líder), o una
  versión del contenido por regla, como la heredada (`<id>-inherited`), que hoy no existe para
  reglas.
- Es un cambio de balance: una sola palanca de contenido por vez, las ocho barandas en las dos bases
  y una nota de cambio (CLAUDE.md, flujo 5). Antes de elegir, medir la opción con este mismo script
  en una rama: tarda 6 min.

Cada única conserva su nombre y lo que dice de su dueña:

- **Zancada carroñera (Caracara).** La carroñera aprovecha lo que el terreno y las otras le dejan;
  es de Pelotón y su ala, la Mule Carancho, es una chatarra que petardea en cada impulso
  (`docs/design/alas-y-arte.md:232`). Opciones:
  - a) Cambiar la mitad que no existe en v3 («sin daño») por algo de carroñera que sí exista:
    devolver energía en el salto («come lo que el salto le cuesta»). No arregla las metas sin
    saltos.
  - b) Cambiar el disparador del salto a uno de carroñera que esté en todas sus metas: en el medio
    de la carrera, desde atrás de las primeras, como quien espera las sobras. Ningún tipo de tramo
    salvo el llano está en sus cuatro metas, y un disparador tiene un solo tipo
    (`packages/schema/src/skill.ts:7`). Se parece a Sombra del pelotón (R 70, medio, posición
    0,4-1), así que el efecto tendría que ser otro (la zancada: velocidad larga y baja).
  - Con cualquiera de las dos, el texto del brief tiene que dejar de prometer «sin daño».
- **Suspensión en el pelotón (Cernícala).** El cernícalo espera quieto en el aire mientras marca la
  línea de ataque (`docs/design/alas-y-arte.md:229`), y Cernícala es de Acecho. Opción: que la
  suspensión termine en el ataque, con parte del efecto en velocidad corta (menos energía devuelta,
  algo de velocidad), que rinde también donde la energía sobra. Sin pisar a Peregrina: la picada
  es de ella.
- **Golpe en picada (Peregrina).** Es coherente con su dueña y vale lo que una única tendría que
  valer en su casa. Sin propuesta.
- **Salida limpia** (no es única, pero fija la escala de todo el taller): subirle el costo no toca
  ninguna carrera; bajarle la aceleración mueve los golden de v1 y v3. Cualquiera de las dos, con
  su medida.

## Límites

- La sujeta no lleva pasiva (`packages/sim/src/race/fixtures.ts:108`). La de Peregrina, Garra
  fija, suma 0,1 a la probabilidad de activación en el final
  (`packages/content/skills/talon-lock.json:13-17`), así que su única vale algo más con ella
  [SIN MEDIR].
- Una habilidad por vez: no mide combinaciones ni cuánto se pisan dos de velocidad en el final.
- Campo parejo con letra B y stats iguales, no el campo de una meta (rivales de la semana,
  `fieldPm`). En una meta, lo que vale un metro depende de la distancia a la rival.

## Alcotana y Eleonora (2026-12-06)

Medidas con el mismo script después de darles única (ADR-0026 §3), commit `69e2adb` con los valores
de `ff77431`, 360 carreras por celda, 0 pares cambiados sin activación:

| Habilidad           | Efecto              | Metros | Su casa (Punta, su distancia)       | Heredada / original | Puntos | Dispara |
| ------------------- | ------------------- | -----: | ----------------------------------- | ------------------: | -----: | ------: |
| Arranque de alcotán | +1,9 m/s, 55 ticks  |  +1,60 | +1,81 (steps +1,89, overlook +1,72) |                61 % |  +3,23 |    30 % |
| Marea larga         | +0,3 m/s, 300 ticks |  +1,72 | +1,80 (open-sky, canyon, crossing)  |                60 % |  +2,54 |    41 % |
- **El límite que manda es la media** (dueño, 2026-12-06). En el campo parejo, con letra B, la Punta
  llega adelante al final igual que las otras posiciones (las dos disparan parecido en las cuatro),
  así que su casa vale casi lo mismo que su media, y «casa ≥ +2,0» con «media ≤ +1,72» no entraban
  juntas. En el juego, con su letra A y su plan de Punta, disparan más [SIN MEDIR].
- **Una aceleración no sirve en el final:** Alcotana con +0,6 m/s² durante 90 ticks valió +0,14 m
  (overlook 0,00): quien va adelante en el final ya está en su velocidad objetivo.
- **Las dos valen más en el sprint** (+2,43 y +2,27 en la Punta): un empuje de velocidad del final
  rinde más donde la σ es chica. La de Eleonora, baja y larga, queda más pareja entre distancias que
  la primera prueba (+0,5 m/s, 150 ticks: sprint +2,10, Larga ≈ +1,3).
- **Son las únicas que más puntos de victoria dan** (+3,23 y +2,54, contra +1,19 del Golpe en
  picada): disparan cuando la sujeta ya va adelante, y ahí un metro decide más. Frágil: mirarlo
  cuando tengan metas propias.

## Cómo repetirla

```bash
pnpm exec tsx apps/cli/src/unique-report.ts --label <nombre>
```

Escribe `out/unique/unique-<nombre>.{json,md}` (≈ 6 min con 4 hilos). `--from <json>` rehace las
tablas de una corrida guardada sin correr carreras. También `--races` (por celda, 360), `--bases`,
`--levels`, `--tracks`, `--workers`, `--shard` y `--out`. Sale con 1 si una habilidad que no se
activó movió la carrera.

`--ruleset v5` (F-7c.0) corre la v5: solo mide las habilidades que la v5 tiene (`rulesets` y las
retiradas del taller), y cada una entra a la carrera como en una temporada (`skillsForRace`,
ADR-0028 §7): queda afuera si la posición de la sujeta o la distancia de la pista no coinciden con
su condición (esa carrera cuenta 0 m, sin correrla), y dura × largo / 2000 m. Las columnas por
posición y la tabla por pista leen cada condición; el «Metros» del resumen es la media sobre las
cuatro posiciones.
