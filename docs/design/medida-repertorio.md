# Medida: el repertorio de cada Falconess

Fecha: 2026-12-23. Estado: **regla y listas aprobadas por el dueño y puestas en el calendario de la v5**
(`packages/content/calendars/v5.json:292`). Rigen en las temporadas que llevan la marca de ADR-0042. La
llevan las que juega la CLI (`apps/cli/src/marked-starts.test.ts:51`), y así miden las barandas; menos la
métrica de temporada de `pnpm sim:batch` (S7), que carga el contenido sin calendario
(`apps/cli/src/batch/worker.ts:56`) y sigue con el taller abierto. La web la pone en toda temporada nueva
(`apps/web/src/game/controller.ts:185`). Sin la marca, como en una partida guardada de antes, el taller le
sigue vendiendo a cada una todas las blancas del ruleset y el kit es el de su ficha
(`packages/schema/src/falconess.ts:133`).

**Los números de esta página son de `fb7771f`**, con el taller abierto y los kits viejos. La herramienta ya
juega temporadas con la marca (`apps/cli/src/repertoire/measure.ts:91`), así que una corrida nueva no
repite estos metros aunque no cambie el motor. No se volvió a correr.

Se volvió a medir después de la tanda 3 (sección «La segunda medida»): los diez kits salen iguales y las
listas quedan como están (dueño, 2026-12-29).

## Qué se mide

`apps/cli/src/repertoire-report.ts` juega temporadas con la jugadora de referencia, sin padres
(`apps/cli/src/repertoire/measure.ts:91-97`), y en cada carrera de meta corre pares: la carrera solo
con sus únicas (`measure.ts:185`) y la misma carrera, con la misma semilla, sumándole una sola
habilidad (`measure.ts:213-214`). Mide las 22 blancas y las 8 doradas que la v5 vende.

- **Metros** = (t0 − t1) / t0 × largo (`measure.ts:151`), media por carrera de meta. Una meta donde la
  habilidad no puede dispararse cuenta 0. Un par donde no termina una de las dos carreras queda fuera
  de la cuenta (`measure.ts:150`).
- **Dispara** = parte de las carreras de meta en que se activó.
- **Posiciones:** las que tienen letra A o B (`measure.ts:74-78`). Abajo, «su posición» es la
  preferida de la ficha y «la segunda» es la otra. Chimanga, Eleonora, Lanaria y Primilla tienen una
  sola.
- **Dificultades:** Normal con sus stats y Exigente con las stats de la carrera × 1,2, el nivel del
  dueño de E1. El número sale de `apps/cli/src/balance/barandas.json:181`. Las dos se suman.

La diferencia con `unique-report.ts`: aquel mide una corredora neutra en un campo parejo
(`docs/design/medida-unica-heredada.md`); este, a cada Falconess con sus stats, sus rivales y sus
metas.

La corrida: 60 temporadas por Falconess, dificultad y base (v3a y v3b), 2400 en total, con el motor y
el contenido de `fb7771f`, en 11,8 min con 3 hilos. Son 542 370 combinaciones de carrera de meta,
posición y habilidad: se corrieron 214 711 pares, sin abandonos, y las demás cuentan 0 porque ahí la
habilidad no puede dispararse. Cada posición quedó con entre 931 carreras de meta (Lanaria) y 1189
(Mixta).

## La regla

Está en `apps/cli/src/repertoire/choose.ts`, con cada número en una constante (`choose.ts:12-37`). Los
empates van por id.

1. **Sirve** en una posición si da 0,25 m o más por carrera, el intervalo al 95 % queda arriba de 0 y se
   dispara en el 25 % de las carreras o más.
2. **Kit:** se quedan las blancas del kit aprobado que sirven en alguna de sus posiciones. El aprobado es
   el del repertorio, si lo tiene, y si no el de la ficha (`choose.ts:107`). Si faltan
   para dos, entra la familia con dorada que más rinde, sumando blanca y dorada; primero las de su
   posición o distancia que sirven en su posición. Acá y en el punto 4, un metro en la segunda
   posición cuenta 0,6.
3. **Suyas:** blancas de posición o de distancia que sirven en su posición, por metros, hasta 5 contando
   el kit. Después, hasta 2 de posición que sirven solo en la segunda.
4. **El resto, hasta 8:** genéricas y de terreno, ordenadas por lo que rinden sobre el promedio de las
   diez, que cuenta como mínimo 0,2 m. Ninguna entra en más de 6 repertorios.
5. **Mínimo:** la que no llega a 5 recupera su kit aprobado, aunque no pase el punto 1.
6. **La que sabe al empezar:** de su lista, una blanca de 80 puntos, de su posición o de una distancia
   con letra A, que sirve en su posición y se dispara en la mitad de las carreras o más; la más cercana
   a 0,5 m. Si ninguna llega a la mitad, la que más se dispara. El precio es el del taller
   (`packages/sim/src/rulesets/v5/constants.ts:93`).

## Las listas

`apps/cli/src/repertoire/choose.test.ts:565` comprueba que la regla da estas diez listas desde el
resumen de la medida (`apps/cli/src/repertoire/__fixtures__/measure-v5.json`), y `choose.test.ts:606` que
son las del calendario. Ahí las del kit van siempre primero, porque el orden decide qué dorada enseña un
vínculo (ADR-0042 §11). La única que cambia de orden contra la salida de la regla es Lanaria, que recupera
su kit al final, por el punto 5.

**Con los kits nuevos de entrada la regla da las mismas diez listas**, con las mismas sumas
(`choose.test.ts:615`). Lo único que cambia es el motivo de las cuatro blancas que entraron al kit: ahora
figuran como kit aprobado.

| Falconess | Posición (segunda) | Sabe             | Kit                              | Suyas                                      | De la segunda               | Del resto                                                              |
| --------- | ------------------ | ---------------- | -------------------------------- | ------------------------------------------ | --------------------------- | ---------------------------------------------------------------------- |
| Alcotana  | Punta (Acecho)     | Escapada final   | Escapada final, Salida limpia    | Aire limpio, Milla firme                   | Paciencia, Salto de acecho  | Pulmones de cuesta, Amiga de la gravedad                               |
| Azora     | Remate (Acecho)    | Ritmo de media   | Ahorro de cola, Ritmo de media   | Remate largo, Milla firme                  | Paciencia, Salto de acecho  | Segundo aliento, Rasante                                               |
| Caracara  | Pelotón (Punta)    | Reserva de fondo | Rueda tranquila, Curva respirada | Fondo largo, Reserva de fondo              | Escapada final, Aire limpio | Salida limpia, Trazadora de curvas                                     |
| Cernícala | Acecho (Punta)     | Ritmo de media   | Curva respirada, Ritmo de media  | Paciencia, Salto de acecho, Milla firme    | Aire limpio, Escapada final | Segundo aliento                                                        |
| Chimanga  | Pelotón            | Reserva de fondo | Salida limpia, Curva respirada   | Fondo largo, Reserva de fondo              | —                           | Trazadora de curvas, Rasante, Pulmones de cuesta, Amiga de la gravedad |
| Eleonora  | Punta              | Fondo largo      | Escapada final, Curva respirada  | Reserva de fondo, Aire limpio, Fondo largo | —                           | Sentido del pasillo, Salida limpia, Rasante                            |
| Lanaria   | Remate             | Pique corto      | Remate largo, Ahorro de cola     | Milla firme, Pique corto                   | —                           | Segundo aliento                                                        |
| Mixta     | Pelotón (Acecho)   | Ritmo de media   | Ritmo de media, Curva respirada  | Rueda tranquila                            | Paciencia, Salto de acecho  | Amiga de la gravedad, Trazadora de curvas, Pulmones de cuesta          |
| Peregrina | Remate (Punta)     | Pique corto      | Salida limpia, Curva respirada   | Milla firme, Pique corto                   | Escapada final, Aire limpio | Segundo aliento, Amiga de la gravedad                                  |
| Primilla  | Acecho             | Ritmo de media   | Ritmo de media, Salida limpia    | Paciencia, Salto de acecho, Milla firme    | —                           | Amiga de la gravedad, Segundo aliento, Rasante                         |

Cuatro kits cambian contra la ficha, cada uno en una blanca:

| Falconess | Sale                                     | Entra                                                            |
| --------- | ---------------------------------------- | ---------------------------------------------------------------- |
| Peregrina | Remate largo: 12 %, +0,12 ± 0,06 m       | Curva respirada: 83 %, +0,44 ± 0,03 m en Punta (+0,06 en Remate) |
| Cernícala | Salida del pelotón: 12 %, +0,11 ± 0,11 m | Ritmo de media: 51 %, +0,49 ± 0,10 m                             |
| Primilla  | Salida del pelotón: 10 %, +0,10 ± 0,02 m | Salida limpia: 83 %, +0,74 ± 0,34 m                              |
| Chimanga  | Rueda tranquila: 45 %, +0,19 ± 0,26 m    | Curva respirada: 55 %, +0,39 ± 0,08 m                            |

Lanaria conserva el suyo por el punto 5: Remate largo y Ahorro de cola se disparan en el 14 % de sus
carreras (+0,19 ± 0,07 y +0,30 ± 0,07 m). Con las otras tres llega a 5 blancas.

## Los límites

- **La muestra alcanza justo.** Con una sola base (la mitad de las temporadas) cambian 6 de las 77
  blancas, sea cual sea la base. Entre las dos bases, la lista es la misma en 1 de las 10 Falconess
  (Eleonora), y cambian 2 kits (Chimanga y Peregrina) y 5 de las que saben al empezar. Con la v3a sola,
  Lanaria queda en 4 blancas y sin ninguna para saber. Con 20 temporadas por base en vez de 60 cambian 6
  de las 77, 2 kits y 4 de las que saben. Un cambio de ese tamaño en la próxima medida no dice nada sin
  más temporadas; el informe avisa cuando la corrida es más chica que esta
  (`apps/cli/src/repertoire/report.ts:34`).
- **Chimanga cambia el kit por un valor en duda.** Rueda tranquila no sale por disparar poco, sino por
  rendir 0,19 m, y su intervalo (± 0,26) incluye el piso de 0,25. Con la base v3a sola se queda.
- **Peregrina lleva un kit de Punta.** Sus dos blancas de kit sirven en la segunda posición y casi nada
  en Remate (+0,01 ± 0,33 y +0,06 ± 0,06 m). Cinco de sus ocho blancas sirven solo en Punta.
- **El vínculo de las tres iniciales enseña para su segunda posición.** A 100 da primero las doradas
  cerradas (`packages/sim/src/season/repertoire.ts:156`), y en Peregrina, Cernícala y Caracara esa es la
  de Escapada final, que solo se dispara en Punta. En la posición en que las corre la jugadora de
  referencia no se dispara el 91, el 73 y el 61 % de las doradas de vínculo (200 temporadas cada una); en
  las otras siete, ninguna. Se arregló en las temporadas nuevas con ADR-0043.
- **El tope de 6 no frena a un kit.** Salida limpia y Curva respirada ya están en 6 repertorios, y
  Curva respirada llega solo con kits: un séptimo kit la llevaría a 7.
- **Una habilidad a la vez.** No se mide cómo se combinan dos, ni con padres, ni con las que ya
  aprendió: la carrera de control lleva solo sus únicas.
- **El par no cambia solo la habilidad.** Cada una toma su sorteo de activación por su lugar en el
  orden de ids (`packages/sim/src/race/entry.ts:104`): la que va antes que la única le corre el sorteo a
  la única. Es así en 134 795 de los 214 711 pares, y en 22 117 (el 10,3 % del total) el corrimiento
  solo ya cambia la llegada. El informe cuenta menos en «Controles», 11 142, porque ve nada más los
  pares donde la habilidad no se activó. Se comprobó aparte, en las mismas 2400 temporadas, con un
  control que lleva la habilidad apagada (`disableSkill`, `packages/sim/src/race/fixtures.ts:129`) y
  conserva los sorteos. Casi todos los intervalos se achican y cambia una blanca de las 77: Mixta
  llevaría Milla firme (en Pelotón, de +0,20 ± 0,11 a +0,26 ± 0,02 m) en lugar de Pulmones de cuesta. Los
  kits y las que saben quedan igual. La herramienta no usa ese control: las listas de arriba son las
  aprobadas.
- **Las doradas no se eligen.** Se miden y pesan en el punto 2, pero la regla no las filtra.

## La segunda medida (2026-12-28)

Sobre `cb5c168`, con la tanda 3 y #255 adentro, la marca puesta y el doble de temporadas: 120 por
Falconess, dificultad y base, 4800 en total. **Las listas no se tocan** (dueño, 2026-12-29).

- **Los diez kits salen iguales.** Medidas a la vez, la cuenta aprobada y la del control con la habilidad
  apagada dan las mismas diez listas.
- **La regla movería 6 de las 77 blancas,** casi todas pegadas a un umbral del punto 1:

  | Falconess | Saldría                       | Entraría             |
  | --------- | ----------------------------- | -------------------- |
  | Alcotana  | Amiga de la gravedad          | Segundo aliento      |
  | Azora     | Rasante (23 % de disparo)     | Amiga de la gravedad |
  | Chimanga  | Reserva de fondo (+0,24 m)    | Rueda tranquila      |
  | Lanaria   | Pique corto (+0,24 m)         | —                    |
  | Peregrina | Milla firme (24 % de disparo) | Trazadora de curvas  |
  | Primilla  | Rasante (24 % de disparo)     | Pulmones de cuesta   |

  En Alcotana el cambio es peor: Amiga de la gravedad rinde más en sus dos posiciones. Lanaria quedaría
  en 4 blancas y sin una para saber al empezar.
- **En temporadas enteras no se nota.** Con las listas de la regla, pasar todas las metas cambia 0,8
  puntos o menos en las ocho Falconess con cambios (800 a 1000 temporadas por celda, Normal sin cajas y
  Exigente con dos cajas 2★ y stats × 1,2).
- **La que sabe al empezar cambiaría en siete.** Donde más se vería es en Cernícala y Primilla: Paciencia se
  dispara en el 78 y el 77 % de sus carreras, y Ritmo de media en el 49. Pero son temporadas cortadas:
  182 de 189 (Cernícala) y 179 de 184 (Primilla) en la semana 40 de Normal, porque la que
  ya compró Ritmo de media dorado no puede repetir su partida.
- **Un kit de Remate para Peregrina** (Salida limpia y Ahorro de cola) tampoco mueve nada: 70,1 contra
  70,0 % en Exigente y 83,9 contra 83,6 en Normal. Ahorro de cola se dispara en el 17 % de sus carreras.

Los datos y los scripts están en los archivos del proyecto, `repertorios-remedida/`.

## Cómo volver a correrlo

```bash
pnpm exec tsx apps/cli/src/repertoire-report.ts --label <nombre>
```

Escribe `out/repertoire/repertoire-<nombre>.json` (las sumas) y `.md` (las listas y, por Falconess, cada
blanca con sus metros y el motivo por el que entra o queda afuera). Debajo de las listas avisa si la
corrida es más chica que la aprobada, y qué Falconess quedan con menos de 5 blancas o sin una para saber
al empezar. `--from <json>` rehace el informe de una corrida guardada sin correr carreras, al lado de ese
archivo y con su nombre, con las letras, los kits y los precios de ese día.

`--seasons` es por Falconess, dificultad y base (60), y `--ruleset` usa el actual. También
`--falconess`, `--bases`, `--difficulties`, `--workers`, `--shard` y `--out`. Si falta una Falconess o
una dificultad, el informe muestra lo medido y no da listas
(`apps/cli/src/repertoire/report.ts:114`): el promedio y el tope del punto 4 salen de las diez.
