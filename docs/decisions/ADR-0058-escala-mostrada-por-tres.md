# ADR-0058: Los metros y los km/h que ve el jugador van por tres

- Estado: aceptado (dueño, 2026-12-30, card «Sí, y los km/h también por tres»). Las preguntas del final
  las respondió el 2027-01-02.
- Fecha: 2026-12-30
- Alcance: los números que muestra `apps/web` y los textos de `packages/content/text`. Este ADR no cambia código.
- Relacionadas: ADR-0056 (la vista nueva), ADR-0003 D1 (unidades del motor), ADR-0032 (pistas de la v5).

## Contexto

En el motor corren a unos 20 m/s, 72 km/h: lento para alguien con propulsores. La vista nueva dibuja cada metro del motor
como tres, y el Sprint de 1200 m se ve de 3600 m. Si el cartel dijera 72 km/h, no coincidiría con lo que se ve.

## Decisión

1. **Todo metro y toda velocidad que lee un jugador se muestra por tres.** Un Sprint dice «3600 m» y un crucero de
   72 km/h dice «216 km/h».
2. **El motor no se entera.** `packages/sim`, `packages/schema`, los rulesets, los calendarios, las pistas, el registro,
   `tests/golden`, los ids, los ADR y los reportes de balance siguen en metros del motor. También la CLI, que es una
   herramienta: `pnpm play` y `pnpm sim:race` muestran metros del motor.
3. **Un solo ayudante,** `apps/web/src/text/shown.ts`, con el factor (`SHOWN_SCALE = 3`) y las funciones que pasan mm y mm/s
   a texto. `metres`, `mps` y `kmh` salen de ahí. Nadie más multiplica ni divide para mostrar.
4. **Primero se multiplica y después se redondea.** Con 24,4 m del motor se muestra 73 m, no 72.
5. **Los segundos no cambian.** Distancia y velocidad van por el mismo factor, así que siguen cerrando entre sí. Por eso los
   m/s y los m/s² también van por tres: son la misma velocidad en otra unidad. La card nombra metros y km/h; los m/s
   son la consecuencia, anotada acá para que se vea.
6. **Cambian todos juntos, en un PR propio, justo antes de la interfaz nueva.** El PR 7 del plan se abre en tres, y el plan
   pasa de 15 a 17:

   | PR  | Qué hace                                                                 | Qué ve el jugador |
   | --- | ------------------------------------------------------------------------ | ----------------- |
   | 7a  | Suma el ayudante con factor 1 y hace pasar por él todo lo del inventario | Lo mismo que hoy  |
   | 7b  | Sube el factor a 3 y corrige los textos escritos a mano y las pruebas    | Todo por tres     |
   | 7c  | La interfaz a pantalla completa (el PR 7 del plan)                       | La interfaz nueva |

   **Nota del 2027-01-01, con el 7a hecho.** El inventario se volvió a mirar sobre `dbd1e298`: está completo; lo que entró
   después (la medición de fluidez, el reloj y la cámara nuevos) no muestra metros ni velocidades. El ayudante tiene dos
   funciones más que las de la decisión 3: `wholeMetres`, metros enteros para las cuentas que cambian en cada cuadro, y
   `toShown`, para lo que ya viene en metros o en m/s. Los números de línea de abajo son los de `0cba950`. La guarda está en
   `tests/repo/shown-scale.test.ts`. El 7b además pasa por `metres` los dos números pelados de «Los cinco dígitos», que en el
   7a siguen igual para no cambiar la pantalla en inglés.

   **Nota del 2027-01-02, con el 7b hecho.** El factor es 3 (`apps/web/src/text/shown.ts:11`). Los dos números pelados llevan
   separador por `formatInt` y `formatSigned`, porque ya vienen en metros y no en mm. Los pasos de la escala se eligen en metros
   mostrados y vuelven a mm con `shownMm`, del mismo ayudante (`apps/web/src/race/track.ts`): el Sprint se marca 0, 1000, 2000,
   3000 y 3600. Entre los consejos cambió una prueba más de las de la lista: la que arma los metros con el registro de una
   carrera.

## Por qué ahí

- **Todos juntos,** porque la tarjeta de la pista, la tarjeta previa y la vista hablan de la misma carrera. Si cambiara solo
  la vista nueva, un jugador vería «Sprint · 1200 m» y después una cuenta regresiva desde 3600.
- **La vista de hoy cambia ese día también.** Su dibujo no se toca: la regla del suelo no lleva números
  (`apps/web/src/race/flight/stage.ts:1008-1016`) y las figuras ya se dibujan más grandes que su escala.
- **Antes de la interfaz nueva,** para que nazca con el ayudante y no haya que corregirla después.
- **En dos pasos,** porque juntos tocan unos 24 archivos y el tope es de 20 por PR. El 7a toca unos 15: el ayudante, los 12
  archivos que hoy hacen la cuenta y dos pruebas nuevas. El 7b, unos 13: el ayudante y su prueba, los dos idiomas, las cinco pruebas
  de abajo, los pasos de la escala y tres comentarios.
- **No en E8,** cuando la vista nueva pase a ser la de siempre: desde la tanda 3 del final ya se ofrece como opción, y
  habría dos escalas en el mismo juego durante semanas.
- **No ahora:** se podría, porque no depende de Pixi, pero cambiaría el juego publicado mucho antes de que se vea el porqué.

Ninguno de los dos mueve un resultado. Su prueba: `pnpm test:golden` igual y ningún archivo de `packages/sim` ni de
`packages/schema` en el diff. En el 7a, además, las pruebas que hoy llevan metros escritos pasan sin tocarlas.

## Inventario

Revisado en `0cba950`. Los textos tienen la misma línea en `es.json` y en `en.json`.

### Se corrigen en el ayudante

Estos ya pasan por `metres`, `mps` o `kmh`. Al cambiar esas funciones quedan bien, sin tocar cada pantalla.

| Qué ve el jugador                                            | Dónde (`apps/web/src/`)                                                          |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Definición de `metres` y `mps`                               | `race/words.ts:30`, `:32`                                                        |
| Margen de llegada                                            | `race/words.ts:114`                                                              |
| Plan de remate, su evento y el detalle técnico               | `race/words.ts:123-125`, `:150-157`, `:481`, `:506`                              |
| Aterrizaje y picada en la lista de eventos                   | `race/words.ts:211`, `:240`                                                      |
| «Por qué»: sin físico, aterrizajes, alas rotas               | `race/words.ts:407-424`, `:599-608`                                              |
| Consejo después de la carrera, también en m/s²               | `race/advice.ts:90`, `:117`, `:134-138`, `:157`, `:168`, `:187`                  |
| Resultados: crucero por tramo y metro de cada evento         | `race/Results.tsx:187`, `:396`                                                   |
| Vista de carriles: largo, tramos y su etiqueta para lectores | `race/RaceReplay.tsx:158`, `race/LaneChart.tsx:104-105`, `:136`, `:279`, `:336`  |
| Panel en vivo: metros atrás y velocidad                      | `race/LivePanel.tsx:68`, `:125`                                                  |
| Elección de pista en la carrera libre                        | `race/FreeRace.tsx:296`                                                          |
| Elección de pista en la mesa del PvP (GM)                    | `gm/pvp/Table.tsx:157`                                                           |
| Velocímetro                                                  | `race/flight/words.ts:22`, usado en `race/flight/FlightReplay.tsx:117`           |
| Carteles, textos y lista de momentos con km/h                | `race/flight/words.ts:68`, `:86-100`, `:160`, `:169-182`, `:279`, `:285`, `:311` |

### Hacen la cuenta por su lado y pasan al ayudante

| Qué ve el jugador                                           | Dónde (`apps/web/src/`)                                                                            |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Metros con un decimal y m/s de los carteles                 | `race/flight/words.ts:24`, `:26`, usados en `:47-48`, `:68`, `:93` y `:237`                        |
| Metros que faltan                                           | `race/flight/FlightReplay.tsx:684`                                                                 |
| Velocímetro de la primera persona                           | `race/flight/FlightReplay.tsx:295`; la cuenta está en `packages/race-view/src/first-person.ts:286` |
| Cuenta regresiva del despegue, en el texto y en el dibujo   | `race/flight/FlightReplay.tsx:692`, `race/flight/stage.ts:1786`                                    |
| Velocidad perdida al despegar                               | `race/flight/FlightReplay.tsx:134`                                                                 |
| Tarjeta previa: largo y plan de vuelo                       | `race/flight/FlightReplay.tsx:698`, `:838-839`                                                     |
| «A 12,4 m» de la de adelante                                | `race/flight/stage.ts:1278`                                                                        |
| «+35 m» de las que quedan fuera del cuadro                  | `race/flight/stage.ts:1878`, `:1910` (el « m» está escrito en el código)                           |
| Hoja de la pista                                            | `mobile/TrackCard.tsx:252`                                                                         |
| Meta de la semana, visible y en el `title`                  | `mobile/Parts.tsx:92`, `:100`                                                                      |
| Antes de la carrera                                         | `mobile/RaceScreens.tsx:127`                                                                       |
| Panel de metas                                              | `mobile/Panels.tsx:282` (el « m» está escrito en el código)                                        |
| Semana de carrera en la pantalla ancha                      | `screens/TurnActions.tsx:286`                                                                      |
| Franja de la pista, con su etiqueta para lectores           | `screens/shared/CourseStrip.tsx:23-26`, `:42`, `:55`, `:64`                                        |
| Efecto de una habilidad en m/s y m/s²                       | `screens/model/describe.ts:178-179`                                                                |
| «El calor no le quita velocidad en los primeros {meters} m» | `screens/model/describe.ts:81`                                                                     |
| «Metros contra la media» de la mesa del PvP (GM), con su ±  | `gm/pvp/Table.tsx:265-267`; `gm/pvp/table.ts:109` sigue en metros del motor                        |

Cuatro detalles para esos PR:

- **El velocímetro de la primera persona** llega ya redondeado desde `packages/race-view`. La web pasa a calcularlo con `kmh` y la
  velocidad del registro, como el otro. Si multiplicara el redondeado, los dos podrían diferir en 1 o 2 km/h.
- **Las marcas redondas.** La escala y las marcas de la vista de carriles eligen pasos de 50, 100 o 500 m del motor
  (`race/track.ts:35`, `:136`). Por tres darían 150 o 1500. Los pasos se eligen en metros mostrados.
- **La coma.** `race/flight/stage.ts:1278` escribe coma decimal también en inglés. El 7a lo arregla, y es lo único que cambia en
  pantalla ese día.
- **Los cinco dígitos.** La Larga de 3600 m del motor pasa a 10.800. Los textos con hueco ya ponen el separador solos
  (`text/interpolate.ts:14`), pero dos lugares imprimen el número pelado: `mobile/Panels.tsx:282` y `race/flight/stage.ts:1910`.

### Textos con el número escrito

| Clave (línea)                                  | Hoy                 | Queda    |
| ---------------------------------------------- | ------------------- | -------- |
| `quirk.hot-head.brief` (200)                   | primeros 300 m      | 900 m    |
| `skill.last-gasp.brief` (255)                  | +1 m/s              | +3 m/s   |
| `ui.race.legend.reserve` y `.brief` (815, 816) | últimos 60 m        | 180 m    |
| `story.peregrina-long.1` (1922)                | 3600 m, tres veces  | 10.800 m |
| `story.peregrina-long-lost.1` (1942)           | faltando 400 m      | 1200 m   |
| `story.peregrina-long-won.1` (1957)            | últimos 100 m       | 300 m    |
| `ev.boneyard-spare-screw.opt1` (2348)          | a un metro del piso | igual    |

Los demás textos con unidad llevan un hueco (`{m}`, `{kmh}`, `{v}`, `{at}`…) y no se tocan. Los que dicen «cuesta metros» sin
cifra, tampoco. La clave `ui.flight.meta` (1169) no la usa ningún archivo de `apps/web/src`.

### Lo que lee un lector de pantalla

El texto de la carrera que se anuncia (`race/flight/FlightReplay.tsx:1004`), la etiqueta de los carriles
(`race/LaneChart.tsx:334-336`) y la de la franja (`screens/shared/CourseStrip.tsx:21-28`) salen de las mismas funciones. Cambian el
mismo día que lo que se ve.

### Filtros y nombres de distancia

La Colección filtra por «Cortas», «Medias» y «Largas» (`es.json:2168-2170`), sin metros, y no
cambia. Los nombres tampoco: salen del largo en metros del motor (`packages/sim/src/race/flight.ts:104`), con los cortes 1400,
1800 y 2400 (`packages/sim/src/rulesets/v3/constants.ts:702`).

### Lo que no cambia aunque parezca

- **La cámara lateral** corre a la seguida en el cuadro cuando pasa de 86 a 112 km/h del motor
  (`race/flight/stage.ts:1054-1055`). Es encuadre, no texto: sigue con la velocidad del motor.
- **El ángulo de la primera persona** se abre con la velocidad del motor (`packages/race-view/src/first-person.ts:120-121`). Sigue
  igual.
- **«Ala con ala»** aparece a menos de 1,5 m del motor (`race/flight/stage.ts:1276`). Sigue igual.
- **Todo lo que ubica en el dibujo** (`race/flight/stage.ts:265`, `race/flight/first-person.ts:184-185`, `packages/race-view`).
- **Los atributos `data-*`, los ids y las partidas guardadas.**
- **`docs/`:** los informes y las mesas del PvP (`docs/design/pvp-mesas.md`) hablan en metros del motor.

### Pruebas que se actualizan

Con el factor en 3 fallan estas, que se corrigen en el 7b:

- `race/words.test.ts:66-68`, metros escritos;
- `race/advice.test.ts:169-187` y `:203`, metros en los consejos;
- `screens/model/describe.test.ts:54-57`, «+0,5 m/s» y «+1,5 m/s»;
- `race/track.test.ts:55-65`, los pasos de la escala, cuando se elijan en metros mostrados;
- `apps/web/e2e/mobile.spec.ts:135`, que espera `m: 1200` en la hoja de la pista.

Se comprobó en una copia descartable con las cifras por tres en los ayudantes, las tarjetas y las habilidades: de las pruebas de
Vitest de la web fallaron las tres primeras y ninguna otra. En esa copia no se tocaron los pasos de la escala ni se corrieron
los e2e, así que las dos últimas salen de leerlas.

Se suman dos: una del ayudante (1200 m del motor dan «3600 m» y 20 m/s dan «216 km/h») y otra que falla si un archivo de
`apps/web/src` arma metros o velocidades para mostrar sin pasar por él.

## Las preguntas para el dueño, respondidas

1. **La gran Larga de Peregrina.** Respondida (dueño, vía el Manager, 2027-01-02): 10.800 metros, que mantiene el «tres veces su
   Sprint»; los 400 y los 100 metros del final pasan a 1200 y 300, también en el canon (`docs/design/canon-peregrina.md:19`, `:24`).
   Lo que se preguntó: el texto decía «Tres mil seiscientos metros: tres veces su Sprint», y el canon, 3600. Con la escala nueva, 3600 m es lo que mide el Sprint. Opciones: 10.800 m, que mantiene
   el «tres veces», o decirlo sin cifra. Los 400 y los 100 metros del final van con la misma respuesta. Son textos de historia:
   se escriben con la biblia y los aprueba él.
2. **«Milla».** Respondida (dueño, vía el Manager, 2027-01-02): los cuatro nombres quedan como están. Es la de
   1400 a 1800 m del motor. La Escalera, de 1600, diría 4800 m, que son tres millas. La propuesta era
   dejar los cuatro nombres como nombres de categoría.
3. **Alturas y viento.** Respondida (dueño, vía el Manager, 2027-01-02): no se muestran alturas en metros; se siguen diciendo por
   banda. Hoy el juego no muestra ninguno en metros ni en km/h: la altura se dice por banda
   (`race/flight/words.ts:32-37`) y las pistas ya no tienen viento (ADR-0007). El registro no trae la altura en metros. Si la vista nueva
   quiere mostrar una, hace falta decidir de dónde sale.
4. **El ritmo.** Respondida (dueño, 2026-12-30, después de probar los dos en su iPhone): la vista nueva corre a 15 filas por
   segundo, el tiempo real del motor (`packages/race-view/src/presentation-clock.ts:35`). A ×1, el suelo pasa a la velocidad que
   dice el cartel. La vista de hoy sigue en 10 (`race/clock.ts:16`): ahí el cartel dirá 216 km/h y el suelo pasará a dos tercios
   de eso.

## Consecuencias

- Hay dos escalas: la del motor en el código y los documentos, y la mostrada en la pantalla. Un número que el dueño lea en el
  juego hay que dividirlo por tres antes de buscarlo en un reporte.
- La web y la CLI dejan de mostrar las mismas cifras. Hay que corregir los comentarios que dicen lo contrario
  (`race/words.ts:1-6`, `text/format.ts:3-8`, `race/flight/words.ts:1-5`).
- Una captura vieja del juego no se compara con una nueva sin mirar la fecha.

## Alternativas descartadas

- **Cambiar los metros del motor:** mueve todas las carreras, los golden y las barandas, para el mismo resultado en pantalla.
- **Solo los km/h:** el cartel diría 216 km/h en una pista de 1200 m que tarda un minuto.
- **Multiplicar en cada pantalla:** son más de treinta lugares, y alcanza con olvidar uno.
