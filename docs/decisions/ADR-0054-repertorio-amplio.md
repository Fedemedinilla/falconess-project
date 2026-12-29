# ADR-0054: El repertorio amplio

- Estado: aceptado (dueño, 2026-12-29, card «C: pistas y repertorio amplio» sobre el
  [plan](https://claude.ai/artifact/XeuzTV9UeJ9t3HymqXnoRQ)). Es el tercero de sus cuatro PR y queda apagado: ninguna
  temporada lleva la marca hasta el cuarto. El tope del punto 3 salió de la medida y no estaba en el plan.
- Fecha: 2026-12-29
- Alcance: cuánto rinden en carrera las habilidades de la jugadora, en la v5.
- Relacionadas: ADR-0052 (sin límite), ADR-0053 (la técnica de la rival), ADR-0028 §7 (qué habilidades entran).

## Contexto

Con la técnica de la rival, quien corre carreras extra termina con unas 12 habilidades en vez de 7 u 8. Pero cada una
vale alrededor de un metro, así que juntarlas casi no cambia quién gana.

## Decisión

1. **Desde la séptima, cada habilidad aprendida hace 15 % más fuertes a todas** (`skills.wide`: `from` 6, `stepPm` 150).
   Con 7 rinden 1,15 veces lo que dice su ficha, con 10, 1,6 y con 12, 1,9. Con seis o menos nada cambia.
2. **Sube la velocidad, la aceleración y la energía que dan.** No cambian la duración ni la chance de activarse.
3. **Tope de 2,8 veces, que se alcanza con 18** (`maxPm` 2800). Más arriba, una habilidad sola pasaría los 8 metros de
   media que fija `docs/BRIEF.md`. En 2400 temporadas nadie llegó: el máximo fue 15.
4. **Cuentan todas las aprendidas,** también las que no entran en esa carrera por posición o distancia. Una dorada
   ocupa el lugar de su blanca y cuenta una vez.
5. **Es solo de la jugadora.** Las rivales no lo tienen. La Némesis, que copiaba sus habilidades, ya no está en la v5.
6. **Detrás de una marca en el `start`** (`wideRepertoire`), que pasa al estado y a su inscripción. Sin ella no corre
   nada y ninguna carrera cambia. No sortea nada. Lo que rinde cada habilidad queda en el registro de la carrera.

Los límites de `RaceSkillEffect` suben para que entre la habilidad más fuerte con el tope: 6000 mm/s, 3000 mm/s² y
90 000 de energía. Las cuentas del motor siguen lejos de su límite (`docs/race-engine.md` §1.5).

## Lo medido

**Temporadas enteras.** Las dos partes de la comparación tienen la técnica de la rival; cambia solo esta regla. Son 300
temporadas por celda, 30 por Falconess. «Gana» es la Falconess terminada contra un mismo grupo de rivales. Exigente va
con dos cajas de 2★ y stats × 1,2.

| Dificultad y carreras por mes | Habilidades | Gana, sin → con | Pasa las metas, sin → con |
| ----------------------------- | ----------- | --------------- | ------------------------- |
| Normal, una                   | 11,6        | 76,6 → 79,8 %   | 97,7 → 97,7 %             |
| Normal, dos                   | 12,7        | 69,8 → 75,0 %   | 97,0 → 96,7 %             |
| Exigente, una                 | 11,8        | 80,2 → 82,8 %   | 98,3 → 98,3 %             |
| Exigente, dos                 | 12,8        | 74,9 → 78,9 %   | 99,7 → 99,3 %             |

Correr dos por mes sigue rindiendo menos que correr una, pero la diferencia baja de 6,8 a 4,8 puntos en Normal y de 5,3
a 3,9 en Exigente.

**Cada habilidad suelta** (campo parejo, 5760 carreras pareadas por habilidad). Media entre las cuatro posiciones, el
criterio del brief: la más fuerte es Marea larga, con 2,7 m hoy, 5,6 con 13 habilidades y 7,6 ± 0,2 con 18. En una sola
posición puede pasar de 8: con 18, en la posición de su dueña, cuatro de las diez únicas dan de 8,4 a 9,0 m, y en las
pistas de sus metas Marea larga llega a 10,6 y Planeo azul a 9,7. Con 13, que es lo que de verdad se junta, ninguna pasa.

**El PvP.** La misma Peregrina, con las mismas stats, contra copias suyas con 6, 9, 12 y 15 habilidades
(`docs/design/pvp-mesas.md`): entre 6 y 12 habilidades hay de 13 a 27 metros, cuando sin la regla hay de 6 a 18. Cien
puntos de Agilidad valen unos 30.

**La velocidad del motor.** Con las ocho corredoras a 11 habilidades en vez de 3, una carrera tarda 24 % más. En el juego
solo la jugadora tiene muchas. Fortalecerlas no cuesta nada.

## Consecuencias

- Ninguna partida guardada cambia y ninguna temporada nueva la tiene todavía.
- **En el PvP, entre dos Falconess iguales gana la de más habilidades.** Es lo que se buscaba, pero suma a la ventaja de
  quien juega hace más tiempo.
- La pantalla del cuarto PR tiene que mostrar el porcentaje y los números ya subidos: hoy el taller lee los de la ficha
  (`apps/web/src/screens/model/describe.ts`).
- El creador y la mesa del PvP tienen que llevar la marca en cada Falconess, también al ver una carrera y en su código.
