# Las primeras tres SR: stats, temporadas y balance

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
