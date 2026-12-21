# Economía de la gacha: precio, spark y niveles (etapa 3, paso 9)

Fecha: 2026-12-21. Pedido: ROADMAP §3, paso 9 (ADR-0026 §6 y §7). Este informe mide; no cambia
`packages/content/gacha.json`. El número elegido entra con el paso 6 (pantalla de la gacha).

## 1. Qué cambió en el simulador

- **Banner parejo** (decisión de Federico, 21/12): sin destacada, cada Falconess sale con la misma
  probabilidad. `--featured` toma por defecto la del pozo (`apps/cli/src/economy/econ-sim.ts:79`),
  y en `falconess-standard` no hay ninguna. Con `--featured <id>` se mide un banner con destacada,
  como antes.
- **Cuenta con inicial y favorita.** Cada jugadora arranca con una de las tres iniciales y tiene una
  favorita de las cinco, cada una de su propio sorteo (`apps/cli/src/economy/model.ts:201`). Así no
  se mueve ningún sorteo viejo.
- **Copias.** El simulador cuenta las copias de cada Falconess. En el banner parejo, una jugadora
  que «tira hasta la destacada» pasa a tirar hasta tener las cinco y después guarda las plumas
  (`model.ts:210`). El spark se canjea por la primera que le falta y, si ya tiene todas, por su
  favorita (`model.ts:297`).
- **Medidas nuevas** (`model.ts:518`):
  - el día en que tiene las cinco;
  - el día en que su favorita llega a cada nivel cosmético (1, 3 y 5 copias extra,
    `account.levels.ssrExtraCopies`);
  - los canjes de spark por jugadora.
- **Banderas nuevas:** `--extra-copies` para probar otros umbrales y `--pulls all|until-featured`
  para que todos los perfiles tiren igual (`econ-sim.ts:99`).
- **Notas de la v5.** `grades.json` era de la v3. Ahora sale de la v5, que es el ruleset activo
  (`grades-fixture.ts`, 200 temporadas por Falconess y política).
- **Sin cambio con destacada.** Con `--featured peregrina` sobre las notas viejas, el informe da
  igual byte a byte que antes en sus campos de siempre: 2 duraciones, 5 perfiles y 20 agentes, 4471
  bytes. Lo nuevo solo agrega campos.

## 2. Cómo se midió

`bash grilla.sh <worktree> <salida>` (en project-files `etapa3-econ/`) corre `pnpm econ:sim` con:
- temporada de 10 minutos, que es el farmeo de `economia-e0.md` §7;
- 336 días, o sea 8 banners de 42;
- 200 agentes por perfil y tope de 1 botella comprada.

La grilla cruza el precio de la tirada (150, 600, 900, 1200, 1800) con el spark (150, 40, 25
tiradas). Se corrió dos veces:
- con los perfiles como están: las gratis juntan las cinco y paran;
- con `PULLS=all`: todas siguen tirando por su favorita.

Los crudos están en project-files `etapa3-econ/grilla/`, `grilla-all/` y `dest/`.

Ingresos con las notas de la v5:

| Perfil        | Temporadas por día | Plumas por semana |
| ------------- | ------------------ | ----------------- |
| gratis-casual | 2,8                | 1904              |
| gratis-activo | 5,76               | 4606              |
| delfín        | 6,76               | 5409              |
| ballena       | 6,81               | 5445              |

## 3. Resultados

**Con la tirada de hoy (150) todo llega en días.** Toda tirada da una Falconess (ADR-0026 §7): una
gratis activa tiene las cinco el día 3 (p90 día 4). Su favorita llega al nivel 4 el día 7 si sigue
tirando. El precio de hoy se calibró para un pozo con rarezas, no para este.

Días para tener las cinco (mediana / p90). Las gratis juntan y paran; el spark no mueve estas filas,
porque las cinco llegan antes de llenarlo.

| Tirada | gratis-casual | gratis-activo |
| ------ | ------------- | ------------- |
| 150    | 7 / 12        | 3 / 4         |
| 600    | 23 / 42       | 9 / 14        |
| 900    | 33 / 60       | 13 / 21       |
| 1200   | 43 / 77       | 17 / 28       |
| 1800   | 63 / 118      | 25 / 41       |

Día en que la favorita llega a cada nivel, si sigue tirando (mediana / p90, spark de 25):

| Tirada | casual N2 | casual N4 | activo N2 | activo N3 | activo N4 | ballena N4 |
| ------ | --------- | --------- | --------- | --------- | --------- | ---------- |
| 150    | 6 / 13    | 16 / 25   | 2 / 5     | 5 / 7     | 6 / 8     | 6 / 7      |
| 600    | 18 / 44   | 60 / 87   | 8 / 16    | 17 / 24   | 23 / 31   | 20 / 27    |
| 900    | 24 / 64   | 89 / 142  | 11 / 25   | 25 / 36   | 35 / 47   | 29 / 41    |
| 1200   | 33 / 85   | 118 / 189 | 15 / 33   | 33 / 55   | 50 / 68   | 39 / 54    |
| 1800   | 49 / 123  | 174 / 280 | 22 / 48   | 50 / 81   | 75 / 113  | 67 / 82    |
- **El spark** casi no importa con la tirada cara. Con 150 tiradas nunca se llena (0 canjes desde
  600). Con 25 tiradas, la gratis activa canjea 2 a 12 veces en 8 banners, y el N4 se adelanta entre
  0 y 3 días (hasta 6 en la ballena).
- **La ballena** llega al N4 entre un 11 y un 22 % antes que la gratis activa. El tope de una
  botella por día la frena: juega 6,81 temporadas por día contra 5,76.
- **El sumidero:** con jugadoras que siguen tirando, s/f da 0,99-1,0 en toda la grilla. Con
  jugadoras que paran al tener las cinco, da 0,32-0,40: las plumas se acumulan.

## 4. Lo que pide una decisión

1. **El precio de la tirada** fija el ritmo. Con el spark en 25, tres puntos de partida:
   - **1800:** la activa junta las cinco dentro del primer banner (25 / 41), la casual en 2 o 3
     banners, y el N4 de la favorita llega a los 2,5 meses (activa) o a los 6 (casual).
   - **1200:** las cinco en 17 / 28 días y el N4 en 7 a 10 semanas.
   - **900:** las cinco en 13 / 21 días y el N4 en 5 a 7 semanas.
2. **Los banners con una Falconess nueva van a ser fáciles** con cualquiera de estos precios. Con
   `--featured eleonora` (como si fuera nueva) a 1800, la gratis activa la consigue el día 1 del
   banner (p90 día 3), porque llega con plumas ahorradas. Con el 50 % de destacada, una Falconess
   nueva cuesta unas 2 tiradas. Si se quiere que un banner nuevo pese, la palanca no es el precio:
   - bajar la parte de la destacada;
   - poner un tope de plumas guardadas;
   - u otra regla que se decide con su ADR.

   Hoy no hace falta: es para cuando llegue la sexta.
3. **Los umbrales de nivel** (1, 3, 5) se pueden dejar. El N4 queda como meta de meses para la
   gratis y no se acerca a semanas salvo con la tirada barata.

## 5. Próximo paso

**Decidido** (Federico, card del 2026-12-21): tirada de 1800 plumas y spark de 25.

Con el precio y el spark elegidos, el paso 6 los escribe en `gacha.json` (`pullCost` y `pity` del
pozo `falconess-standard`) y la pantalla de la gacha muestra las probabilidades desde ahí.
