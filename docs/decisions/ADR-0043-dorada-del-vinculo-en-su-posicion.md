# ADR-0043: La dorada del vínculo se dispara en su posición

- Estado: aceptado (dueño, 2026-12-24, card «Sí a las seis» sobre el
  [plan de la tanda 3](https://claude.ai/artifact/K8dS8qGwWnvv49N1zWgvTJ)).
- Fecha: 2026-12-24
- Alcance: schema (`packages/schema/src/season.ts`), temporada (`packages/sim/src/season/repertoire.ts`,
  `start.ts`), la política de referencia (importa `bestLetterPosition` del motor), docs.
- Relacionadas: ADR-0042 (reemplaza su regla 11 en las temporadas nuevas), ADR-0028 §8 (los vínculos).

## Contexto

Con el vínculo a 100, una cuadrilla enseña una dorada. La regla 11 de ADR-0042 elegía la de la cuadrilla si es
del repertorio y, si no, la primera cerrada de su lista, sin mirar la posición. A Peregrina, Cernícala y
Caracara les tocaba casi siempre Escapada final, que solo se dispara en Punta, y ninguna de las tres tiene ahí
su mejor letra.

## Decisión

1. Entre las doradas de su repertorio que todavía ganan algo, primero van las que se disparan en la posición de
   su mejor letra: las que no piden posición o piden esa. Entre ellas sigue el orden de ADR-0042: la de la
   cuadrilla, después las cerradas y después las abiertas. Si ninguna se dispara ahí, vale ese mismo orden sobre
   el resto (`bondGoldFor`, `packages/sim/src/season/repertoire.ts`).
2. La de la cuadrilla también espera si no se dispara en su posición: Steinhaus ya no le enseña primero Escapada
   final a Peregrina.
3. La posición es la de las letras de esa temporada; en un empate, su preferida (`bestLetterPosition`). Esa
   función pasa de la política de referencia al motor, sin cambios: moverla ahora mueve temporadas guardadas.
4. No mira la distancia ni en qué puesto va: Ritmo de media sigue contando como una que sirve.
5. Va detrás de una marca nueva del `start`, `bondByPosition: true`, que pone `withRepertoire` junto con la del
   repertorio. Una temporada empezada antes no la tiene y conserva el orden con que se jugó. Sola, sin
   `repertoire`, la temporada no arranca.

Se descartó reordenar las listas del calendario: ese orden también decide otras cosas y movería las partidas en
curso.

## Consecuencias

- **Ninguna temporada en curso se corta.** Tres temporadas grabadas en `318b2f1`, en las que la dorada enseñada
  fue Escapada final y la compró, dan el mismo estado y la misma caja (`old-seasons.test.ts`).
- Cuadrillas nombra la dorada de la cuadrilla solo si es la que le va a dar, así que ahora promete menos
  veces la propia. No hubo que tocar la pantalla.
- El sorteo de la caja lee las decisiones de la temporada, con sus marcas: con la misma semilla y las mismas
  decisiones, la caja de una temporada nueva puede salir distinta que antes. Las chances son las mismas.

## Medición

Doscientas temporadas por casilla (bases v3a y v3b) con la jugadora de referencia; Exigente, con sus stats en las
metas × 1,20. «Se dispara» cuenta cada carrera de meta que le queda después de que se la enseñan, y si no la
compró se la corre igual con ella puesta.

| Falconess | Dificultad | Se dispara, antes → después | La compra, antes → después | Pasa las metas, antes → después |
| --------- | ---------- | --------------------------- | -------------------------- | ------------------------------- |
| Peregrina | Normal     | 10 → 57 %                   | 10 → 48 %                  | 78,0 → 78,0 %                   |
| Peregrina | Exigente   | 8 → 62 %                    | 8 → 52 %                   | 76,5 → 76,5 %                   |
| Cernícala | Normal     | 19 → 46 %                   | 23 → 46 %                  | 78,0 → 78,0 %                   |
| Cernícala | Exigente   | 18 → 41 %                   | 24 → 50 %                  | 76,0 → 76,0 %                   |
| Caracara  | Normal     | 26 → 78 %                   | 10 → 32 %                  | 83,5 → 83,5 %                   |
| Caracara  | Exigente   | 23 → 61 %                   | 37 → 83 %                  | 75,0 → 75,5 %                   |

En las otras siete ningún número se mueve.

**Lo que queda afuera.** Una dorada puede ser de su posición y casi no dispararse, porque pide además un puesto en
el grupo: las del Remate de Lanaria se disparan entre el 1 y el 7 % y las de Azora entre el 13 y el 44 %. Se mira
al volver a medir los repertorios, después de la tanda 3.
