# Metas: Exigente más duro y Normal con podio al final

Último paso de la tanda 3 (dueño, 2026-12-24, punto 5 de la card «Sí a las seis»). Solo cambia
`packages/content/calendars/v5.json`; el motor queda igual.

## Normal

Las dos últimas metas piden podio (3.er puesto) a las que pedían 4.º, 5.º o 6.º: Cernícala, Caracara, Eleonora y las cinco
que no son principales, menos Lanaria. Peregrina, Alcotana y Lanaria ya lo pedían. La jugadora de referencia pasa entre 1 y
4 puntos menos.

## Exigente

Las rivales de las metas anteriores a la final son más fuertes, con un número por meta y por Falconess. La final queda casi
como estaba. Es el `leanFieldPm` de cada meta (ADR-0048); el `fieldPm` no se toca, así que una temporada sin los stats de
ADR-0046 conserva sus rivales.

Temporadas que pasan todas las metas, en %, con las stats a × 1,2 en las carreras de meta (el nivel del dueño, ADR-0012).
De 300 a 400 temporadas por casilla:

| Falconess | Semanas                | Campo antes                        | Campo ahora                        | Sin cajas   | Con dos cajas 2★ |
| --------- | ---------------------- | ---------------------------------- | ---------------------------------- | ----------- | ---------------- |
| Peregrina | 10, 20, 30, 40, 48     | 1055, 1055, 1055, 1055, 1340       | 1118, 1203, 1192, 1182, 1340       | no se midió | 82 → 74          |
| Cernícala | 12, 24, 36, 44, 46, 48 | 1254, 1254, 1254, 1254, 1254, 1210 | 1304, 1229, 1392, 1354, 1392, 1246 | 78 → 71     | 96 → 91          |
| Caracara  | 12, 24, 36, 44, 46, 48 | 1197, 1197, 1197, 1197, 1197, 1300 | 1436, 1341, 1305, 1424, 1341, 1287 | 81 → 66     | 94 → 89          |
| Alcotana  | 10, 20, 30, 40, 48     | 969, 969, 969, 969, 1310           | 1231, 1124, 1269, 1211, 1297       | 84 → 66     | 94 → 91          |
| Eleonora  | 12, 24, 36, 44, 46, 48 | 1140, 1140, 1140, 1140, 1140, 1330 | 1482, 1300, 1265, 1414, 1322, 1297 | 78 → 66     | 94 → 90          |
| Lanaria   | 10, 20, 30, 40, 48     | 969, 969, 969, 969, 900            | 969, 940, 988, 969, 1080           | 66 → 62     | 78 → 78          |
| Primilla  | 12, 24, 36, 44, 46, 48 | 1140, 1140, 1140, 1140, 1140, 1050 | 1231, 1186, 1311, 1265, 1311, 1145 | 86 → 68     | 98 → 89          |
| Chimanga  | 12, 24, 36, 44, 46, 48 | 1140, 1140, 1140, 1140, 1140, 1100 | 1368, 1288, 1254, 1368, 1288, 1188 | 95 → 62     | 99 → 90          |
| Azora     | 12, 24, 36, 44, 46, 48 | 1140, 1140, 1140, 1140, 1140, 1050 | 1300, 1174, 1334, 1277, 1334, 1113 | 79 → 66     | 90 → 82          |
| Mixta     | 12, 24, 36, 44, 46, 48 | 1140, 1140, 1140, 1140, 1140, 1050 | 1436, 1311, 1368, 1436, 1391, 1187 | 97 → 67     | 100 → 92         |

Peregrina se mide siempre con dos cajas 2★, como en E1. Sus tres primeras metas cambiaron después: están al final.

**Por qué no alcanza con una suba pareja.** Con 10 % más para todas, Cernícala baja a 57 % y Alcotana queda en 80: a
Cernícala la cortan las dos primeras metas y a Alcotana casi ninguna. Por eso cada meta tiene su número.

## Barandas

Completas, con 1000 temporadas por base: B1 a B8 pasan (frágiles B1 y B3, como antes; B4, cota mínima 81,9 %) y E1 pasa sin
ser frágil, de 61,0 a 77,9 % (antes, de 77,0 a 84,6 %, con tope de 85).

## Temporadas a medio jugar

Una temporada se repite desde sus entradas con las metas de hoy. De 60 temporadas por Falconess y dificultad, medidas en las
cinco principales:

- **Normal:** casi ninguna se corta. Lo peor es Cernícala: 6 de 56 en la semana 47.
- **Exigente:** la mayoría. En la semana 24, del 35 al 38 % en Peregrina y Cernícala, y del 67 al 86 % en las otras tres; en
  la semana 47, casi todas menos las de Peregrina (17 de 30).

## Peregrina, pareja en sus posiciones

Con esas metas Peregrina pasaba Exigente el 95 % de las veces en Punta y el 96 en Pelotón, contra el 75 en Remate, su
posición. **La causa es la contención** (`positions.hold`, ADR-0029 §P2 y §P5): la corredora que va por delante del lugar de
su posición corre frenada hasta el último tercio. Al nivel del dueño Peregrina es más fuerte que el campo, así que en Remate
corre frenada y en Punta nunca. Las letras de posición y las habilidades casi no pesan.

El dueño eligió (card, 2026-12-28) la palanca de pistas, con sus propias metas (ADR-0014):

| Semana | Antes         | Ahora                 |
| ------ | ------------- | --------------------- |
| 10     | Sprint, 1118  | Sprint, 1000          |
| 20     | Mirador, 1203 | Pista de saltos, 1200 |
| 30     | Sprint, 1192  | Sprint, 1080          |
| 40, 48 | sin cambios   | sin cambios           |

Temporadas que pasan todas las metas, en %, con dos cajas 2★ y stats × 1,2 (600 por casilla, bases v3a y v3b). La política
compra las habilidades de la posición que corre:

| Posición | Antes | Ahora |
| -------- | ----- | ----- |
| Punta    | 95    | 59    |
| Pelotón  | 96    | 73    |
| Acecho   | 84    | 63    |
| Remate   | 75    | 72    |
- **Cambiar de posición en cada meta** todavía rinde: Remate en la semana 20 y Punta en las otras pasa el 87 %.
- **Sin cajas** (120 por casilla), el Remate va de 58 a 54 % y la Punta de 88 a 36.
- **Normal no cambia:** ahí pasa el 99 % en Punta y el 85 en Remate.
- **Lanaria tiene lo mismo** en Exigente: 96 en Punta y 67 en Remate (120 temporadas). Queda sin tocar.
- **Temporadas a medio jugar** (80 jugadas con las stats reales): en la semana 24 no se abren 6 de 46 en Remate y 41 de 52 en
  Punta; en la 47, 6 de 28 y 33 de 43.

**Nota de cambio:** «En Exigente, la segunda meta de Peregrina ahora es en la Pista de saltos. En Punta ganaba casi siempre,
y sus bajadas le devuelven el lugar al Remate».
