# Las primeras tres SR: stats, temporadas y balance

> **Histórico.** ADR-0026 (2026-12-05) reemplazó las dos rarezas: no hay SR, todas las Falconess
> son de una sola categoría y las copias dan solo cosméticos. Este documento queda como registro de
> la propuesta; sus fichas y personajes siguen sirviendo, sus reglas de SR y sus números no.
- **Estado:** propuesta medida (2026-12-02). El dueño aprueba las bandas y los números.
- **Base:**
  - ADR-0022 (SSR y SR);
  - `docs/design/roster-sr.md` (quiénes son);
  - las barandas (ADR-0010 y ADR-0012) como método de medida.
- **Regla del dueño (2026-12-02):** «las SR siempre serán una versión inferior y más débil que las
  SSR».

## 1. Cuáles y con qué temporada

Una por familia de distancia, cada una espejo de la SSR que corre lo mismo. Ninguna temporada es
nueva:
- cada SR usa las metas de su SSR, en Normal y en Exigente (`packages/content/calendars/v3.json`,
  `goals` y `exigenteGoals`);
- las carreras, los campos y la Nemesis son los mismos.

| SR       | Escudería | Temporada de | Familia        |
| -------- | --------- | ------------ | -------------- |
| Lanaria  | Kōryū     | Peregrina    | Sprint y Milla |
| Primilla | Altair    | Cernícala    | Media          |
| Chimanga | Boneyard  | Caracara     | Larga          |

Es todo contenido. No cambia el motor, el ruleset ni las SSR.

## 2. Por qué son más débiles

|                      | SSR                                  | SR                                                                   |
| -------------------- | ------------------------------------ | -------------------------------------------------------------------- |
| Habilidad única      | sí                                   | no (`uniqueSkills: []`)                                              |
| Pasiva propia        | sí                                   | no (sin `passive`)                                                   |
| Stats de base (suma) | 470                                  | 450                                                                  |
| Bono de crecimiento  | +0,2 y +0,1 (Caracara, además +0,05) | Lanaria +0,1 Agilidad · Chimanga +0,1 Resistencia · Primilla ninguno |
| Letras               | las de su ficha                      | Lanaria: Milla B (Peregrina A); las otras dos, las mismas que su SSR |

## 3. Cómo se mide

`pnpm balance:sr` (`apps/cli/src/balance/sr-report.ts`) corre los mismos trabajos de las barandas:
- la jugadora atenta;
- las bases de semillas v3a y v3b;
- 1000 temporadas por base;
- intervalos de Wilson al 95 %.

Pone cada SR al lado de su SSR, en dos métricas:
- **Normal:** % de temporadas con nota B o mejor (la métrica de B4).
- **Exigente:** % de temporadas completas al nivel del dueño (la de E1, con stats × 1,2 en las
  carreras de meta).

Las SR no están en `barandas.json`: B4 y E1 siguen midiendo solo a las tres SSR.

## 4. Resultados

Valor de la base v3a / v3b:

|             | Normal ≥ B    | Diferencia con su SSR | Exigente completa | Diferencia con su SSR |
| ----------- | ------------- | --------------------- | ----------------- | --------------------- |
| Lanaria     | 61,2 / 64,3 % | −20,1 / −15,2         | 72,9 / 71,8 %     | −8,0 / −8,4           |
| Primilla    | 74,6 / 74,6 % | −9,4 / −7,6           | 74,6 / 71,8 %     | −5,7 / −7,4           |
| Chimanga    | 67,3 / 66,3 % | −12,6 / −11,9         | 66,8 / 66,1 %     | −13,3 / −12,5         |
| (Peregrina) | 81,3 / 79,5 % |                       | 80,9 / 80,2 %     |                       |
| (Cernícala) | 84,0 / 82,2 % |                       | 80,3 / 79,2 %     |                       |
| (Caracara)  | 79,9 / 78,2 % |                       | 80,1 / 78,6 %     |                       |

Las tres SR quedan por debajo de su SSR en las dos métricas y en las dos bases. Los números de las
SSR son los mismos de las barandas oficiales, lo que confirma que el reporte mide igual.

## 5. Las rondas y lo que enseñaron

| Ronda | Cambio                                                | Efecto                                       |
| ----- | ----------------------------------------------------- | -------------------------------------------- |
| 1     | las tres, como en §2 (Primilla con +0,1 Inteligencia) | Primilla 78 % en Normal, casi como Cernícala |
| 2     | Primilla sin bono de crecimiento                      | Normal −4 puntos (74,6 %)                    |
| 2     | Lanaria Coraje 95 → 90                                | sin efecto: revertido                        |
| 3     | Primilla Inteligencia de base 108 → 100               | sin efecto: revertido                        |
| 4     | Primilla Acecho A → B                                 | sin efecto: revertido                        |
- **El crecimiento es la palanca que mueve una SR.** Unos puntos de base o una letra de posición
  casi no se notan, porque la jugadora atenta entrena y lo compensa.
- **En Exigente, la Nemesis empareja.** Se arma sobre la propia jugadora (ADR-0019): si la jugadora
  es más débil, la rival también. Por eso la diferencia con la SSR en Exigente queda en 6 a 13
  puntos, aunque en Normal sea mayor.

## 6. Bandas propuestas (para el dueño)

Propongo reglas relativas a su SSR, no un porcentaje fijo, porque cada SR hereda la dificultad de la
temporada que copia:
- **Normal:** al menos 8 puntos por debajo de su SSR, y por encima del 60 % (que se pueda jugar).
- **Exigente:** al menos 5 puntos por debajo de su SSR. La Nemesis no deja más distancia sin tocar el
  motor.

Con esas reglas pasan las tres, en las dos bases. Si se quiere más distancia en Exigente, la palanca
es la Nemesis de las SR (un `mirrorRival` propio en sus metas). Es contenido, pero rompe «la misma
temporada que su SSR».

## 7. Lo que falta

- **Arte:** fichas en `roster-sr.md`, sistema v7.4. Hasta que haya arte, la pantalla de elección las
  muestra sin imagen.
- **Rareza en el esquema, la inicial, la gacha y la colección:** ADR-0022, pasos 2 a 8 del roadmap,
  etapa 3. Mientras tanto, las SR se
  eligen solo en la versión game master (`/gm/`); la demo sigue con las tres SSR.
- **Las otras cuatro SR** (Alcotana, Azora, Eleonora y Mixta). Corren posiciones que ninguna SSR
  tiene, así que su temporada se elige por distancia (Sprint y Milla, Media o Larga), con el mismo
  método.

## 8. Ronda 5: la Nemesis como palanca (2026-12-02)

El dueño propuso balancear las SR con la dificultad de la Nemesis. Lo que ya se midió:
- **Una «Peregrina» rival con nombre (ADR-0015)** en la final de Lanaria la hizo **más fácil**
  (98 %). La Nemesis copia la build que la jugadora entrenó; un perfil fijo de SSR rinde menos, y
  el motor no deja que una rival use la habilidad única de otra.
- **La Nemesis al 100 % del excedente** (en vez del 90 % de Peregrina o el 80 % del ruleset) sí
  separa a las SR.

**Aplicado:** la final de Exigente de cada SR lleva `mirrorRival: { floorPm: 950, excessPm: 1000 }`.
- **Normal:** probé 700 ‰ en la final y movió 0 a 1 punto (la nota de Normal depende del puntaje de
  la temporada más que de la final), así que queda en 500 ‰, como su SSR.
- **Test:** `calendar.test.ts` exige que la temporada de una SR tenga las mismas carreras que su SSR y
  una Nemesis igual o más fuerte.

|          | Normal ≥ B (v3a / v3b) | Exigente completa | Exigente vs su SSR |
| -------- | ---------------------- | ----------------- | ------------------ |
| Lanaria  | 61,1 / 64,4 %          | 60,8 / 56,8 %     | −20 / −23          |
| Primilla | 74,3 / 74,6 %          | 54,0 / 50,1 %     | −26 / −29          |
| Chimanga | 66,4 / 65,4 %          | 50,1 / 48,9 %     | −30 / −30          |

(Las columnas de Normal son de la corrida con 700 ‰; con 500 ‰ son las de §4, a 0-1 punto.)

### Qué deja una temporada: SR contra SSR, Exigente (las dos bases juntas, 2000 temporadas)

|           | Agi  | Res | Téc | Cor | Int | Total | Nota S o más | Estrellas de la caja | Stat 3★ | Con única |
| --------- | ---- | --- | --- | --- | --- | ----- | ------------ | -------------------- | ------- | --------- |
| Lanaria   | 991  | 461 | 549 | 374 | 685 | 3061  | 57 %         | 5,26                 | 13 %    | 0 %       |
| Peregrina | 1037 | 480 | 572 | 393 | 701 | 3183  | 80 %         | 6,44                 | 18 %    | 60 %      |
| Primilla  | 841  | 529 | 463 | 306 | 745 | 2885  | 49 %         | 4,92                 | 1 %     | 0 %       |
| Cernícala | 858  | 539 | 493 | 313 | 850 | 3053  | 79 %         | 6,08                 | 3 %     | 57 %      |
| Chimanga  | 824  | 626 | 458 | 305 | 765 | 2979  | 48 %         | 4,88                 | 1 %     | 0 %       |
| Caracara  | 827  | 667 | 466 | 331 | 772 | 3062  | 79 %         | 6,04                 | 0 %     | 59 %      |

Lectura:
- **Stats:** una SR termina con un 3 a 6 % menos de total que su SSR (−83 a −168 puntos), y su stat
  principal un poco más abajo (Agilidad 991 contra 1037; Inteligencia 745 contra 850).
- **Nota:** saca S o más en la mitad de las temporadas; su SSR, en cuatro de cada cinco.
- **Caja:** unas 1,1 estrellas menos de media, sobre todo porque nunca trae única. La SSR la trae
  en casi el 60 % de sus cajas de Exigente. El factor de stat de 3★ también es más raro.
- **En Normal**, la misma forma: total −170 a −210, caja 4,0-4,3 estrellas contra 4,5-4,6, única 0 %
  contra ≈ 19 %.

Conclusión: la caja de una SR sirve para mezclar (stat, posición, distancia, habilidades), pero la
caja buena, con única y más estrellas, sale de una SSR.

## 9. Ronda 6: más distancia y las siete (2026-12-02)

El dueño pidió más diferencia de stats y las cuatro que faltaban. Todas las SR pasan a suma de base 420
y crecimiento 0 (las SSR: 470, con +0,2 y +0,1). Cada una copia la temporada de una SSR con las mismas
familias de distancia, y la final de Exigente lleva la Nemesis al 100 %.

| SR       | Base (Agi, Res, Téc, Cor, Int) | Posición A | Distancia A    | Temporada de |
| -------- | ------------------------------ | ---------- | -------------- | ------------ |
| Lanaria  | 98, 72, 86, 89, 75             | Remate     | Sprint         | Peregrina    |
| Alcotana | 105, 70, 80, 100, 65           | Punta      | Sprint y Milla | Peregrina    |
| Primilla | 77, 86, 90, 67, 100            | Acecho     | Media          | Cernícala    |
| Azora    | 88, 92, 78, 92, 70             | Remate     | Media          | Cernícala    |
| Mixta    | 80, 90, 95, 65, 90             | Pelotón    | Milla y Media  | Cernícala    |
| Chimanga | 72, 103, 80, 93, 72            | Pelotón    | Larga          | Caracara     |
| Eleonora | 80, 105, 75, 65, 95            | Punta      | Larga          | Caracara     |

Con las tres SSR, cada posición y cada distancia tiene al menos una A; la Punta solo la cubren SR.

`pnpm balance:sr` (1000 temporadas por base):

|           | Normal ≥ B (v3a / v3b) | Exigente completa | Total Normal | Total Exigente | ★ caja Exigente |
| --------- | ---------------------- | ----------------- | ------------ | -------------- | --------------- |
| Lanaria   | 47,4 / 45,4 %          | 60,0 / 56,2 %     | 2378         | 2947           | 5,12            |
| Alcotana  | 62,6 / 61,4 %          | 58,5 / 55,5 %     | 2597         | 2979           | 5,13            |
| Primilla  | 71,1 / 70,0 %          | 53,5 / 49,4 %     | 2690         | 2830           | 4,92            |
| Azora     | 59,9 / 60,1 %          | 45,2 / 44,0 %     | 2622         | 2826           | 4,73            |
| Mixta     | 68,7 / 68,8 %          | 53,2 / 51,0 %     | 2642         | 2835           | 4,83            |
| Chimanga  | 53,0 / 53,7 %          | 42,3 / 39,5 %     | 2540         | 2856           | 4,65            |
| Eleonora  | 43,7 / 44,4 %          | 37,2 / 36,8 %     | 2439         | 2813           | 4,64            |
| Peregrina | 81,3 / 79,5 %          | 80,9 / 80,2 %     | 2831         | 3183           | 6,44            |
| Cernícala | 84,0 / 82,2 %          | 80,3 / 79,2 %     | 2953         | 3053           | 6,08            |
| Caracara  | 79,9 / 78,2 %          | 80,1 / 78,6 %     | 2938         | 3062           | 6,04            |
- La diferencia de total con su SSR en Exigente pasa de 83-168 a 206-236 en las tres primeras.
- Lanaria, Chimanga y Eleonora quedan bajo el 60 % de Normal que §6 proponía como piso: el dueño
  decide si el piso sigue.

### Ronda 6b: +0,05 de crecimiento a las tres que quedaban bajo el 60 %

Lanaria (Agilidad), Chimanga y Eleonora (Resistencia):

|          | Normal ≥ B (v3a / v3b) | Exigente completa | Total Normal | Total Exigente |
| -------- | ---------------------- | ----------------- | ------------ | -------------- |
| Lanaria  | 52,4 / 53,2 %          | 59,4 / 55,7 %     | 2464         | 2980           |
| Chimanga | 60,0 / 57,6 %          | 45,6 / 41,6 %     | 2598         | 2895           |
| Eleonora | 47,2 / 49,9 %          | 40,7 / 40,9 %     | 2480         | 2841           |

Suben 5 a 7 puntos en Normal; ninguna llega al 60 % en las dos bases.

### Ronda 6c: la misma palanca para todas (regla del dueño)

**Regla (dueño, 2026-12-02):** todas las SR se miden con las mismas palancas y los mismos cambios;
nada específico por Falconess. La 6b queda reemplazada: cada SR lleva +0,1 de crecimiento en su
stat de base más alta (empate: la primera en el orden Agi, Res, Téc, Cor, Int; solo Azora, Res = Cor
= 92) y 0 en las demás.

|           | Stat +0,1    | Normal ≥ B (v3a / v3b) | Exigente completa | Total Normal | Total Exigente | ★ caja Exigente |
| --------- | ------------ | ---------------------- | ----------------- | ------------ | -------------- | --------------- |
| Lanaria   | Agilidad     | 56,2 / 57,1 %          | 59,4 / 56,1 %     | 2501         | 3013           | 5,15            |
| Alcotana  | Agilidad     | 71,1 / 72,1 %          | 58,3 / 55,4 %     | 2691         | 3044           | 5,17            |
| Primilla  | Inteligencia | 75,2 / 72,8 %          | 54,5 / 51,3 %     | 2762         | 2904           | 4,97            |
| Azora     | Resistencia  | 65,8 / 67,8 %          | 49,0 / 47,4 %     | 2697         | 2884           | 4,79            |
| Mixta     | Técnica      | 69,1 / 69,8 %          | 53,0 / 50,2 %     | 2649         | 2848           | 4,88            |
| Chimanga  | Resistencia  | 60,3 / 61,7 %          | 45,1 / 46,5 %     | 2636         | 2926           | 4,83            |
| Eleonora  | Resistencia  | 52,2 / 53,0 %          | 43,1 / 41,4 %     | 2527         | 2872           | 4,77            |
| Peregrina | (SSR)        | 81,3 / 79,5 %          | 80,9 / 80,2 %     | 2831         | 3183           | 6,44            |
| Cernícala | (SSR)        | 84,0 / 82,2 %          | 80,3 / 79,2 %     | 2953         | 3053           | 6,08            |
| Caracara  | (SSR)        | 79,9 / 78,2 %          | 80,1 / 78,6 %     | 2938         | 3062           | 6,04            |
- Todas quedan por debajo de todas las SSR en las dos métricas, las dos bases, el total y la caja.
- Lanaria (56-57 %) y Eleonora (52-53 %) siguen bajo el 60 % de Normal. Lo que las separa de las
  demás es la mezcla (Remate en Sprint, Punta en la Larga), no los números.
- La Técnica de Mixta casi no la movió (69 % antes y después): no toda stat paga igual en la misma
  temporada.
