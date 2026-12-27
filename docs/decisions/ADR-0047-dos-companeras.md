# ADR-0047: Dos compañeras por temporada

- Estado: aceptado (dueño, 2026-12-27, cards «Elegir 2 compañeras al empezar» y «Sí, con los cinco PR» sobre el
  [plan](https://claude.ai/artifact/GdK8PiwydyH9LSe7wUBrUH)). Entra apagado: ninguna temporada lleva todavía el campo.
- Fecha: 2026-12-27
- Alcance: schema (un campo del `start` y del estado), motor de temporada y constantes de la v5.
- Relacionadas: ADR-0016 (la sintonía), ADR-0028 §8 y ADR-0043 (la dorada del vínculo), ADR-0046 (los stats, del
  mismo plan).

## Contexto

Quien sigue a sus cuadrillas lleva a las cuatro a sintonía en todas las temporadas, entre las semanas 15 y 29. El
bono llega de cualquiera, así que no importa a quién se elija. Hacer que el vínculo crezca más lento solo atrasa ese
bono: tampoco obliga a elegir.

## Decisión

1. **El campo.** `companions` en el `start` guarda dos cuadrillas, por su fabricante. Sin el campo valen las reglas de
   ADR-0016, así que ninguna temporada guardada ni a medio jugar cambia.
2. **El vínculo crece solo con ellas:** en los entrenamientos, en la Salida y en los eventos. Las otras dos se quedan
   en 0, nunca llegan a sintonía y no enseñan su dorada. Una Salida con una de ellas sigue subiendo el ánimo.
3. **Los bonos.** Una compañera en sintonía suma 40 % y cualquier cuadrilla sin sintonía, 5 % (eran 25 y 10). La
   sintonía sigue empezando en vínculo 80.
4. **Las otras dos siguen viniendo** al entrenamiento y pueden dejar una pista suelta, como hoy.
5. **El par va en el orden del hangar.** La suerte de la caja sale de las entradas de la temporada: si el mismo par
   valiera en los dos órdenes, habría dos cajas posibles para la misma elección. En otro orden, repetido, fuera del
   hangar o en un ruleset sin la tabla (`season.companions`), empezar es un error.

## Medición

Temporadas que pasan todas las metas, en Normal y sin cajas, con los stats de ADR-0046. Son 100 por casilla, con un
margen de hasta 10 puntos. Juega una jugadora simulada que sigue a su par.

| Par                  | Peregrina | Cernícala | Caracara | Alcotana | Eleonora |
| -------------------- | --------- | --------- | -------- | -------- | -------- |
| Kōryū y Boneyard     | 97 %      | 88 %      | 79 %     | 65 %     | 31 %     |
| Kōryū y Altair       | 96 %      | 88 %      | 72 %     | 30 %     | 18 %     |
| Kōryū y Steinhaus    | 93 %      | 83 %      | 94 %     | 67 %     | 80 %     |
| Boneyard y Altair    | 92 %      | 80 %      | 73 %     | 53 %     | 19 %     |
| Boneyard y Steinhaus | 80 %      | 65 %      | 84 %     | 53 %     | 75 %     |
| Altair y Steinhaus   | 74 %      | 78 %      | 86 %     | 55 %     | 81 %     |

Las dos llegan a sintonía en todas las temporadas, en promedio entre las semanas 11 y 14 la primera y entre la 16 y
la 20 la segunda.

## Lo que queda afuera

- **Eleonora sin Steinhaus y Alcotana con Kōryū y Altair** pasan menos del 40 % que busca el plan para el peor par.
  Se corrige en la calibración, antes de encender.
- **La jugadora de referencia** todavía trata a las cuatro igual (`apps/cli/src/policy.ts`). Elige su par en el PR de
  la medida.
- **Las pantallas** que muestran el vínculo y los bonos leen los números de ADR-0016. Cambian en el PR que lo enciende.
