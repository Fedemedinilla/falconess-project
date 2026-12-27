# ADR-0048: Notas, cajas y metas para los stats más bajos

- Estado: aceptado (dueño, 2026-12-27, card «Sí, con los cinco PR» sobre el
  [plan](https://claude.ai/artifact/GdK8PiwydyH9LSe7wUBrUH)). Solo actúa en una temporada con la marca `leanStats`, que
  todavía no pone nadie.
- Fecha: 2026-12-27
- Alcance: constantes de la v5, un campo opcional de las metas (`leanFieldPm`) y el calendario de la v5.
- Relacionadas: ADR-0013 (las cajas), ADR-0014 (las metas de cada una son su palanca), ADR-0046 y ADR-0047 (los stats y
  las compañeras).

## Contexto

Con los stats más bajos una temporada termina con un 24 % menos. Las notas y las estrellas de las cajas se leen sobre
esos totales, así que con los umbrales de hoy Eleonora pasa sus metas en el 89 % de las temporadas y llega a B en el
61 %. Además, algunas metas quedaron fuera de lugar: Peregrina con cajas pasa Exigente en el 90 a 93 % (E1 pide 85 como
mucho), y una Eleonora criada sin Resistencia no llega al 40 % en Normal.

## Decisión

1. **Las notas** piden lo de siempre × 0,777. Es la escala con la que la jugadora de referencia y una que sigue a sus
   cuadrillas reparten casi las mismas letras que hoy.

   | Nota             | SS   | S    | A    | B    | C    | D    | E    | F    |
   | ---------------- | ---- | ---- | ---- | ---- | ---- | ---- | ---- | ---- |
   | Hoy              | 3960 | 3610 | 3260 | 2550 | 2200 | 1850 | 1500 | 1140 |
   | Con stats nuevos | 3080 | 2800 | 2530 | 1980 | 1710 | 1440 | 1170 | 890  |

2. **La stat de la caja** se sortea por lo que cada una pasa de 300 (era 400), y sus estrellas cambian en 450, 600 y 850
   (eran 600, 800 y 1000). Las chances de cada escalón no se tocan. Normal sigue sin dar 3★: lo impide su tope.
3. **`leanFieldPm`**, opcional en una meta: el campo de esa meta en una temporada con la marca, en lugar de `fieldPm`. El
   72 % de las rivales (ADR-0046) se aplica igual encima.

   | Falconess | Dificultad | Semanas            | `fieldPm`              | `leanFieldPm`          |
   | --------- | ---------- | ------------------ | ---------------------- | ---------------------- |
   | Peregrina | Exigente   | 10, 20, 30, 40, 48 | 969 (×4), 1230         | 1055 (×4), 1340        |
   | Eleonora  | Normal     | 12, 24, 36, 46     | 1030, 1080, 1090, 1090 | 1100, 1185, 915, 995   |
   | Alcotana  | Normal     | 40, 48             | 930, 1100              | 900, 1055              |
   | Caracara  | Normal     | 12, 24, 36, 46     | 1092, 1038, 1038, 1038 | 1130, 1075, 1075, 1075 |

   En Eleonora se cambia dónde está la dificultad: las dos primeras más fuertes y las dos largas del final más flojas,
   que es donde caía quien no tenía Resistencia.
4. **Una temporada sin la marca no cambia:** lee sus notas, sus cajas y su `fieldPm` de siempre.

## Medición

`docs/design/medida-companeras.md`: B4 y E1 con 1000 temporadas por base, los seis pares y el reparto de notas y
estrellas.

## Lo que queda afuera

- **Exigente para quien corre opcionales y trae cajas** sigue fácil: la jugadora que sigue a sus cuadrillas pasa casi
  siempre. Ya era fácil antes y no lo arregla una escala pareja, porque sin cajas ni opcionales esa misma jugadora casi no
  pasa con Alcotana ni Eleonora. Es del PR de las metas.
- **Las letras de pista** (`trackDemands`) son lo que se ve en la tarjeta de la pista. Se rehacen con la curva de rivales
  de estas temporadas en el PR de la pantalla, que es quien las muestra.
