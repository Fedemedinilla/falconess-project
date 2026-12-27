# La medida con los stats nuevos y las dos compañeras

¿Qué cambia si las temporadas empiezan con los stats más bajos (ADR-0046) y dos compañeras (ADR-0047)? La jugadora de
referencia pasa casi lo mismo que hoy, con un 24 % menos de stats, y siempre le conviene Kōryū. Lo que más se mueve son las
notas, que hoy piden totales que ya no se alcanzan.

Medido el 27/12/2026 con la v5. El juego todavía no empieza ninguna temporada así: esto se pide a mano.

## Cómo se mide

- **Barandas:** `pnpm balance:barandas -- --draft numeros-nuevos`. B4 y E1 juegan las temporadas nuevas y las carreras de
  B1 a B3 y B5 a B7 son las mismas de siempre.
- **Temporadas:** `pnpm sim:season-batch -- --new-numbers`.
- **Formas de correr opcionales:** `pnpm exec tsx apps/cli/src/race-plan-report.ts --new-numbers`.
- **Mesas de PvP:** `pnpm exec tsx apps/web/scripts/pvp-tables.ts a 1000 --new-numbers`.

Sin la marca, todos miden el juego de hoy y dan lo mismo que antes.

## La jugadora de referencia y su par

Con compañeras, solo sale con ellas y solo cuenta como inversión el vínculo que puede crecer
(`apps/cli/src/policy.ts`, `crewTraining` y `outingInput`). Su par es **Kōryū y Altair** para las diez
(`apps/cli/src/balance/new-numbers.ts`).

Temporadas pasadas en Normal, 300 por casilla, sin cajas:

| Falconess | Hoy  | Kōryū y Boneyard | Kōryū y Altair | Kōryū y Steinhaus | Boneyard y Altair | Boneyard y Steinhaus | Altair y Steinhaus |
| --------- | ---- | ---------------- | -------------- | ----------------- | ----------------- | -------------------- | ------------------ |
| Alcotana  | 90 % | 87 %             | 88 %           | 87 %              | 82 %              | 82 %                 | 83 %               |
| Azora     | 91 % | 91 %             | 91 %           | 92 %              | 89 %              | 89 %                 | 89 %               |
| Caracara  | 87 % | 95 %             | 96 %           | 95 %              | 91 %              | 89 %                 | 92 %               |
| Cernícala | 86 % | 90 %             | 89 %           | 90 %              | 88 %              | 88 %                 | 90 %               |
| Chimanga  | 89 % | 92 %             | 93 %           | 93 %              | 91 %              | 88 %                 | 90 %               |
| Eleonora  | 85 % | 90 %             | 91 %           | 90 %              | 85 %              | 83 %                 | 86 %               |
| Lanaria   | 56 % | 59 %             | 59 %           | 58 %              | 48 %              | 47 %                 | 45 %               |
| Mixta     | 94 % | 94 %             | 94 %           | 94 %              | 91 %              | 92 %                 | 93 %               |
| Peregrina | 84 % | 86 %             | 86 %           | 87 %              | 81 %              | 81 %                 | 82 %               |
| Primilla  | 87 % | 90 %             | 89 %           | 89 %              | 88 %              | 87 %                 | 87 %               |
| **Media** | 85 % | 87 %             | 88 %           | 88 %              | 83 %              | 83 %                 | 84 %               |

En Exigente, al nivel del dueño (300 por casilla; Peregrina con las dos cajas de E1):

| Falconess | Hoy  | Kōryū y Boneyard | Kōryū y Altair | Kōryū y Steinhaus | Boneyard y Altair | Boneyard y Steinhaus | Altair y Steinhaus |
| --------- | ---- | ---------------- | -------------- | ----------------- | ----------------- | -------------------- | ------------------ |
| Alcotana  | 85 % | 80 %             | 83 %           | 82 %              | 76 %              | 73 %                 | 77 %               |
| Azora     | 78 % | 84 %             | 83 %           | 82 %              | 78 %              | 77 %                 | 77 %               |
| Caracara  | 80 % | 79 %             | 83 %           | 82 %              | 72 %              | 65 %                 | 74 %               |
| Cernícala | 75 % | 81 %             | 82 %           | 78 %              | 72 %              | 68 %                 | 69 %               |
| Chimanga  | 91 % | 90 %             | 92 %           | 91 %              | 86 %              | 84 %                 | 87 %               |
| Eleonora  | 83 % | 74 %             | 78 %           | 78 %              | 73 %              | 71 %                 | 76 %               |
| Lanaria   | 60 % | 65 %             | 64 %           | 65 %              | 57 %              | 52 %                 | 53 %               |
| Mixta     | 97 % | 98 %             | 98 %           | 98 %              | 95 %              | 94 %                 | 96 %               |
| Peregrina | 80 % | 89 %             | 90 %           | 88 %              | 84 %              | 83 %                 | 83 %               |
| Primilla  | 84 % | 89 %             | 89 %           | 87 %              | 84 %              | 79 %                 | 80 %               |
| **Media** | 81 % | 83 %             | 84 %           | 83 %              | 78 %              | 75 %                 | 77 %               |

Las medias de las diez:

| Par                  | Total al final, Normal | B o mejor, Normal | Total al final, Exigente |
| -------------------- | ---------------------- | ----------------- | ------------------------ |
| Hoy                  | 3056                   | 85 %              | 3118                     |
| Kōryū y Boneyard     | 2294                   | 55 %              | 2312                     |
| Kōryū y Altair       | 2318                   | 59 %              | 2336                     |
| Kōryū y Steinhaus    | 2297                   | 56 %              | 2316                     |
| Boneyard y Altair    | 2232                   | 37 %              | 2251                     |
| Boneyard y Steinhaus | 2203                   | 31 %              | 2227                     |
| Altair y Steinhaus   | 2234                   | 37 %              | 2254                     |

Lo que se ve:

- **Kōryū está en los tres mejores pares de casi todas.** Trae Agilidad, y esta jugadora pone la Agilidad primero. Entre los
  tres pares con Kōryū las diferencias entran en el ruido (± 5 puntos por casilla). Kōryū y Altair deja el total más
  alto en las diez y en las dos dificultades, por eso es el elegido.
- **El peor par no hunde a ninguna** en esta medida: la más baja es Lanaria con Altair y Steinhaus, que hoy ya es la que
  menos pasa.
- **Esta jugadora no dice qué par recomendar.** Sigue su plan y apenas cambia de entrenamiento por una cuadrilla. Con otra que
  sí las persigue, a Caracara le iba mejor con Kōryū y Steinhaus y a Eleonora con Altair y Steinhaus (100
  temporadas por par). El par que recomiende la pantalla sale de esa medida, con las diez.
- **Las notas quedan altas para los números nuevos:** las temporadas con B o mejor bajan aunque se pasen las mismas
  metas. Es lo primero de la calibración.

## Las barandas

B4 y E1 con los números nuevos, 1000 temporadas por base de semillas (v3a / v3b):

| Falconess | B4: B o mejor en Normal | Pasa Normal   | E1: pasa Exigente |
| --------- | ----------------------- | ------------- | ----------------- |
| Peregrina | 79,9 / 80,9 %           | 84,4 / 84,1 % | 93,0 / 90,0 %     |
| Cernícala | 65,4 / 68,4 %           | 90,0 / 90,4 % | 75,3 / 77,0 %     |
| Caracara  | 72,6 / 70,5 %           | 94,9 / 93,4 % | 76,6 / 76,5 %     |
| Alcotana  | 75,4 / 76,9 %           | 85,0 / 85,3 % | 81,1 / 77,6 %     |
| Eleonora  | 61,8 / 60,7 %           | 89,3 / 88,2 % | 75,6 / 76,5 %     |

Con los umbrales de hoy, las dos fallan, y son lo que tiene que arreglar la calibración antes de encender nada:

- **B4** pide un mínimo de 60 % en el intervalo de Wilson y no más de 12 puntos entre Falconess. Eleonora queda en 57,6 % y entre
  ella y Peregrina hay unos 20 puntos. Es por las notas: todas pasan sus metas en el 84 % o más.
- **E1** pide entre 55 y 85 %. Peregrina, que juega con sus dos cajas, queda en 90 a 93 %.

Las barandas de cada PR siguen midiendo el juego de hoy, sin estos números.

## Después de la calibración

Con las notas, las cajas y las metas de ADR-0048, medido el mismo día. Esto reemplaza lo de «Las barandas».

| Falconess | B4: B o mejor en Normal (v3a / v3b) | E1: pasa Exigente (v3a / v3b) |
| --------- | ----------------------------------- | ----------------------------- |
| Peregrina | 84,4 / 84,1 %                       | 83,1 / 80,8 %                 |
| Cernícala | 90,0 / 90,4 %                       | 75,3 / 77,0 %                 |
| Caracara  | 90,4 / 89,0 %                       | 76,6 / 76,5 %                 |
| Alcotana  | 89,0 / 89,5 %                       | 81,1 / 77,6 %                 |
| Eleonora  | 92,2 / 92,3 %                       | 75,6 / 76,5 %                 |
- **B4 pasa:** el mínimo es 84,1 % y la brecha, 7,8 y 8,2 puntos (tope 12). Quien pasa sus metas vuelve a tener B.
- **E1 pasa,** entre 75,3 y 83,1 % (de 55 a 85). Peregrina v3a queda frágil, como hoy: su intervalo cruza el 85.

Las letras, entre las temporadas que pasan (1200 por casilla, las diez Falconess):

| Jugadora y dificultad          | Hoy                     | Con la marca             |
| ------------------------------ | ----------------------- | ------------------------ |
| Referencia, Normal             | S 7, A 63, B 30 %       | S 15, A 56, B 29 %       |
| Sigue a sus cuadrillas, Normal | SS 32, S 61, A 7 %      | SS 25, S 59, A 15, B 1 % |
| Referencia, Exigente           | SS 7, S 58, A 33, B 1 % | SS 8, S 59, A 31, B 1 %  |

En Exigente se cuenta el total que ella entrenó, sin el × 1,2 del nivel del dueño.

### El par de cada una

La jugadora que sí sigue a sus cuadrillas: Normal, sin cajas ni opcionales, 200 temporadas por casilla (± 7 puntos). En negrita,
el mejor.

| Falconess | Kōryū y Boneyard | Kōryū y Altair | Kōryū y Steinhaus | Boneyard y Altair | Boneyard y Steinhaus | Altair y Steinhaus |
| --------- | ---------------- | -------------- | ----------------- | ----------------- | -------------------- | ------------------ |
| Alcotana  | **80 %**         | 48 %           | 64 %              | 56 %              | 58 %                 | 62 %               |
| Azora     | **86 %**         | 66 %           | **86 %**          | 82 %              | 79 %                 | 83 %               |
| Caracara  | 69 %             | 66 %           | **81 %**          | 60 %              | 70 %                 | 79 %               |
| Cernícala | **89 %**         | 88 %           | 76 %              | 84 %              | 65 %                 | 76 %               |
| Chimanga  | **78 %**         | 76 %           | 77 %              | 58 %              | 73 %                 | **78 %**           |
| Eleonora  | 63 %             | 66 %           | **88 %**          | 43 %              | 72 %                 | 71 %               |
| Lanaria   | **84 %**         | **84 %**       | 76 %              | 67 %              | 60 %                 | 46 %               |
| Mixta     | **94 %**         | 79 %           | 82 %              | 84 %              | 84 %                 | 84 %               |
| Peregrina | **96 %**         | 93 %           | 88 %              | 88 %              | 82 %                 | 77 %               |
| Primilla  | **88 %**         | 82 %           | 81 %              | 74 %              | 70 %                 | 75 %               |
- **Elegir importa:** entre el mejor y el peor par hay de 15 a 45 puntos.
- **El peor par de cada una pasa el 43 % o más.** El piso buscado era 40 %; antes de mover las metas, Eleonora quedaba en 25 % y
  Alcotana en 32 %.
- **Kōryū está en el mejor par de las diez,** porque la Agilidad es el pilar (en Chimanga empata con Altair y Steinhaus). La segunda compañera es la que cambia: Boneyard para
  casi todas y Steinhaus para Caracara y Eleonora, que corren largo.
- **En Exigente, con cajas de 2★, opcionales y las stats × 1,2, esa misma jugadora pasa entre el 83 y el 100 %.** Con los números de
  hoy pasaba entre el 82 y el 96 %. Queda para el PR de las metas.
