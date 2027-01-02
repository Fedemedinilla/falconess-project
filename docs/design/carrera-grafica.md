# La carrera en píxeles: aspecto, cámara y etapas

Manda en el arte de la vista nueva de la carrera. Se lee entera antes de dibujar una pieza, mover la cámara o tocar esa
vista. El dueño aprobó la pista amplia el 2026-12-30, y los cuerpos, las formas de correr, las picadas y el combate en el aire el
2026-12-31, con las muestras de la fábrica.

- Cómo se dibuja: `docs/decisions/ADR-0056-vista-de-carrera-con-pixi.md`.
- Dónde vive el arte y cómo entra: `docs/decisions/ADR-0057-paquete-de-arte-de-carrera.md`.
- Metros y km/h en pantalla: `docs/decisions/ADR-0058-escala-mostrada-por-tres.md`.
- Rendimiento de las imágenes: `docs/design/rendimiento-web.md`, y acá la §6, «La carga de las imágenes».
- Cuadros por segundo en el teléfono (D6): `docs/design/medir-fluidez.md`.
- Las alas se diseñan con `docs/design/alas-y-arte.md`, y las figuras de corte con `docs/design/prompts-arte.md`.

**[MUESTRA]** marca un número medido en los clips, que se arman con Python fuera del juego. **[PROPUESTA]** espera el sí del
dueño. Las rutas que empiezan con `fabrica:` son del repo privado `falconess-fabrica`.

## 1. El aspecto

Píxeles grandes y parejos, de día, con aire de fiesta. Una pista de pasto ancha, con las líneas blancas cruzándola, tribunas
hechas con fuselajes, ruinas de máquinas hundidas, banderas y mangas de viento con los colores de las escuderías. Las Falconess son
figuras ágiles de 3,3 cabezas que corren hacia la derecha: cabeza grande, piernas largas y cintura a la vista. Con el cuerpo
anterior, de 2,3 cabezas, se mezclaban entre ellas (dueño, 2026-12-30).

La carrera va a pantalla completa (dueño, 2026-12-30). La imagen se arma con unos 234 px de ancho y el teléfono la agranda.

## 2. La escala

- **Un metro del motor se dibuja como tres,** a lo largo y a lo ancho. El Sprint de 1200 m se ve de 3600 m.
- **La pista tiene 80 m dibujados de ancho.**
- **Un solo factor para todo:** suelo, valla, público, meta y corredoras. Así ninguna posición miente.
- **Las figuras son más grandes que su escala,** para que se lean de lejos. Los tamaños son los de los videos de las tres cámaras
  (dueño, 2027-01-01): la jugadora mide de 30 px, con la cámara lejos, a 56, en su picada, y una rival de 30 a 45 (§5).
- **Velocidades** [MUESTRA]: de 190 a 214 km/h de crucero y 314 en la picada.
- **El ritmo es el real del motor: 15 filas por segundo** (dueño, 2026-12-30, después de probar los dos en su iPhone: a 10 «se ve
  todo como en cámara lenta»). Está en `packages/race-view/src/presentation-clock.ts:35`. La vista de hoy sigue en 10
  (`apps/web/src/race/clock.ts:16`) y no cambia.
- **La consecuencia: las carreras duran un tercio menos que hoy.** Hasta que llega la última, con pausas y cámara lenta, las dos
  de la Demo pasan de 107 a 71 s y de 111 a 74. Así, a ×1, el suelo pasa a la velocidad que dice el cartel. Lo que corre en
  segundos de pantalla no se acorta: la parada de las habilidades, la pausa del impacto y la sacudida.

## 3. Lo que se inventa

El registro no trae todo lo que se dibuja. Esto se decide una sola vez, igual para el mismo instante, y nunca cambia un puesto:

- el lugar de cada corredora a lo ancho cuando corre por el suelo, que depende de a quién se sigue (§4);
- la altura de vuelo en metros. El registro da la banda, de 0 a 3 (`packages/race-view/src/flight-view.ts:501`); la muestra usó 20, 36
  y 54 m dibujados;
- la forma de correr de cada una: el largo del paso, los brazos y la postura (§5);
- la inclinación en el aire y la pose con que cae;
- lo que pasa después de la raya de llegada;
- dónde hay tribunas (`standsOf`, `packages/race-view/src/track-mesh.ts`), el público, el viento de las mangas y las nubes.

Es una excepción a la regla de ampliar el registro, y vale solo para esta lista (ADR-0056). El puesto, la distancia, la banda, la
velocidad y la energía salen siempre del registro.

**El combate en el aire no está en esa lista.** En el video aprobado, el duelo y sus dos roces están actuados. En el juego un roce
se dibuja solo donde el registro ya marca un bloqueo o una pasada; qué evento sirve es [SIN VERIFICAR] y se mira en E1.

## 4. La cámara

Hay tres, las eligió el dueño el 2027-01-01 sobre doce capturas y cuatro videos, y se cambian con un botón. Las tres siguen a la
corredora elegida y la tienen siempre en cuadro. El teléfono parado y el acostado llevan tomas distintas.

| Cámara                | En el suelo                  | En el aire                             | En la acción                                                                      |
| --------------------- | ---------------------------- | -------------------------------------- | --------------------------------------------------------------------------------- |
| Seguimiento, acostado | Lejos y baja, de costado     | Baja y mira hacia arriba, con el cielo | La misma: nunca corta                                                             |
| Seguimiento, parado   | Un poco más cerca y más alta | Igual que acostado                     | Gira hacia el frente en su picada y cuando va primera en la recta final           |
| Televisiva            | Un dron, alto y lejos        | La del cielo de Seguimiento            | Se acerca: a su lado en el suelo, desde abajo en su despegue, encima en su picada |
- **La cámara nunca anuncia.** La carrera ya está corrida cuando se ve, y eso sirve para no hacer algo de más (ir al cielo por un
  vuelo de 3 s, volver al dron para cortar enseguida), nunca para apuntar antes de que pase. Los dos permisos están en `PEEKS`.
- **La Televisiva corta solo en su despegue y en su picada.** Todo lo demás es un movimiento. Volver del vuelo al dron con un corte
  giraba el cuadro 45° de golpe y era lo único que rompía la vista (dueño, 2027-01-01): mientras ella vuela, la calma es el cielo.
- **No es solo de ella.** Con el dron entran de cinco a ocho corredoras; cuando no pasa nada por 7 s se acerca igual, así que
  acercarse no quiere decir que viene algo.
- **Seguimiento muestra lo que viene.** Ella va en la mitad de atrás del cuadro: a un cuarto del ancho si va última y a dos quintos si
  va primera, que es cuando importa quién la sigue. Antes iba de un tercio a dos tercios, y la pista ya corrida ocupaba hasta dos
  tercios del cuadro sin decir nada (dueño, 2027-01-02). `AHEAD` en `packages/race-view/src/race-shots.ts`.
- Con movimiento reducido queda Seguimiento, sin sacudida.

Lo que sigue vale para las tres:

- **Al salir de una picada, ella se adelanta en la pantalla** y la cámara la alcanza. Cuánto se escapa es de cada picada (§6): 30 px
  Peregrina, 14 Cernícala y 6 Caracara [MUESTRA].
- **Siempre de izquierda a derecha.** No se espeja: el mechón de Peregrina cambiaría de lado.
- **En un primer plano, la escena entera** se arma a media resolución y se agranda ×2, para que todos los píxeles midan igual.
- **La posición exacta la da la cinta,** no los cuerpos: antes del despegue van demasiado juntas para contarlas. Muestra el
  orden de las ocho y su altura.
- **La sensación de velocidad** la dan el suelo, los postes y una valla cercana abajo, que pasa más rápido.
- **Nada que se repite avanza por cuadro más de la mitad de su separación,** o el ojo lo ve ir hacia atrás.

### La pista y la cámara en el código

Se ve en `/gm/#carrera`, dibujada con Pixi (`apps/web/src/race/pixel/`, ADR-0056) y con bolos en lugar de las corredoras: el
arte sigue provisorio y no sale en ninguna página. La parte que no depende de Pixi vive en `packages/race-view`, junto al reloj
(ADR-0056, decisión 4), porque sale entera del registro y del instante. Usa senos y raíces, que la guarda del reloj prohíbe:
el reloj no la importa, y tiene su propia prueba en `tests/repo/purity.test.ts`.

- **Una sola función lleva de metros y lugar a lo ancho al mundo:** `trackPoint` (`packages/race-view/src/track-path.ts:173`). La usan
  el suelo, las vallas, los postes, la cámara y las corredoras.
- **Las curvas se dibujan más abiertas que en el registro** (`packages/race-view/src/track-path.ts:29`): a su radio real, una de 200 m a 60 gira
  191° y la pista se cruzaría. Con × 1,83, un radio de 60 da los 330 m dibujados del clip aprobado. El lado hacia el que dobla
  no está en el registro: lo elige el dibujo, siempre igual, para que no se cruce.
- **La corredora seguida ocupa el lugar a lo ancho de la jugadora, y la jugadora el suyo** (`packages/race-view/src/race-stage.ts:123`).
  Las otras seis no se mueven. La cámara va siempre del lado de acá y su encuadre es para ese lugar: con cada una en el suyo,
  al seguir a una rival del fondo otra corría pegada a la lente. Cambiar de seguida tiene que ser un corte. Ningún puesto cambia.
- **En la persecución nadie corre entre la cámara y la seguida.** Los clips aprobados tenían dos corredoras de ese lado. Acá la
  persecución dura dos tercios de la carrera, y la que quedaba ahí llegaba a tapar la lente cuando volaba más alto. Las siete
  van del otro lado (`packages/race-view/src/race-stage.ts:28`).
- **Las lomas se dibujan al 35 % de su pendiente** (`packages/race-view/src/track-path.ts:31`), y la cámara acompaña el suelo.
- **Las tres cámaras están en `packages/race-view/src/race-shots.ts`** (`shotPlan` y `shotCamera`). Su prueba esconde el futuro:
  atrasa cada picada de ella cuatro segundos y pide que hasta ese momento el cuadro sea el mismo.
- **Cada movimiento sale de lo que ya pasó:** es un promedio de las filas anteriores, así que arranca y termina quieto.
- **La pantalla entera decide la toma** (`frameOf`), no el lugar que dejan los controles: abrirlos no cambia de cámara.
- **Al cruzar la raya, la cámara se frena** pasada la meta y queda quieta.
- **Lo que se repite cumple la regla de la mitad a ×1 y a ×2.** En las dos carreras de la Demo nadie avanza más de 1,5 m
  dibujados por cuadro. Los postes, cada 24 m, la cumplen hasta ×8 y a 60 cuadros por segundo; las flechas de la valla del
  clip, cada 7,5 m, no la cumplen desde ×4: ahí el dibujo tiene que apagarlas, y todavía no lo hace.
- **El suelo se barre con los metros que ella corre** en un treintavo de segundo, no con lo que se mueve la cámara
  (`apps/web/src/race/pixel/scene.ts`): un corte no deja estela, y pasada la meta no hay barrido.
- **El impacto dibuja a la mitad y duplica cada píxel.** Esos programas se arman con la primera imagen, para que no se trabe ahí.

## 5. La pisada

**El pie apoyado no se corre más de 1 px.** La pose sale de los metros recorridos, nunca de un reloj: si va más rápido, da
pasos más rápido. En el apoyo, el dibujo cuelga del punto del suelo donde pisó y el cuerpo absorbe el redondeo.

- El mayor corrimiento entre cuadros fue de 0,71 px y la mayor distancia al punto de apoyo, de 0,93 px [MUESTRA]. Se midió en el
  modelo 3D, no en los píxeles dibujados.
- La zancada, en metros dibujados, es `(4 + 0,15 × velocidad) × el largo de paso de su forma de correr` (`fabrica:data/clips/run.json`),
  con un tramo en el aire. Quien da pasos cortos da más, a la misma velocidad.
- Cada forma de correr usa 44 imágenes por ciclo en cada ángulo.
- La única excepción es el aterrizaje de la picada, que patina dentro de una marca visible: 20 m la que tira su picada en el plano
  y 8 las demás [MUESTRA].

### La forma de correr

Cada Falconess corre a su manera (dueño, 2026-12-30). Cambia el dibujo y nada más: metros, puesto y velocidad salen del registro.

| Forma       | Quién                 | Largo de paso | Cómo se ve                                                     |
| ----------- | --------------------- | ------------- | -------------------------------------------------------------- |
| `dagger`    | Peregrina             | × 1,0         | tirada adelante, rodilla alta, manos rectas: corre en serio    |
| `lope`      | Caracara              | × 1,2         | pasos largos, pecho abierto, brazos largos y sueltos           |
| `metronome` | Cernícala y una rival | × 0,8         | pasos cortos y rápidos, erguida, codos fijos, la cabeza quieta |
| `piston`    | rivales               | × 0,96        | la técnica de manual                                           |
| `bulldozer` | rivales               | × 0,86        | encorvada, codos afuera, pegada al pasto                       |

Las manos son muy chicas a este tamaño: la diferencia está en las piernas, los brazos y la espalda.

### El impulso a ras

Cuando el registro marca que una corredora empuja en el suelo, no da saltitos: hace **un mini vuelo veloz con propulsión, que
avanza** (dueño, 2026-12-30). La vista de hoy ya lo saca del registro y lo dibuja como un salto bajo
(`apps/web/src/race/flight/stage.ts:677`); la nueva usa los mismos momentos.

- **Cuándo:** los tramos `hops` de `packages/race-view/src/flight-view.ts:365`, de 9 ticks y separados 12 de comienzo a comienzo
  (`:47-48`). Aparecen en la largada y, sobre todo, encadenados en la recta final: en `demo-sprint-7100` Peregrina hace cuatro.
- **Cómo:** apoya y empuja, encienden las toberas, avanza casi horizontal con las alas en flecha, apoya y enciende el siguiente. La
  altura sube y baja poco: no hay parábola.
- **La posición sale siempre del registro.** La sensación la dan la pose, la llama, la marca que queda en el pasto y la cámara.
- **Se distingue** de correr, del vuelo en altura y de la picada. Entre un impulso y otro vale la regla de la pisada.

### Las corredoras en el código

La parte que no depende de Pixi está en `packages/race-view`: los pasos en `race-gait.ts` y la lista de dibujos en
`race-draws.ts`. `drawRunners` (`packages/race-view/src/race-draws.ts:837`) recibe la fila que
da el reloj y la cámara, y llena una lista con las ocho, de la más lejana a la más cercana: qué dibujo del paquete, en qué píxel,
con qué sombra, hacia dónde va en la pantalla y qué hace su ala. El dibujo no se agranda, no se gira ni se espeja.

La otra parte está en `apps/web/src/race/pixel`, y se ve en la prueba de la demo y en una página privada (ADR-0057,
notas del 2027-01-01 (3) y del 2027-01-02): en `/gm/#carrera` siguen los bolos.

- **La lámina se comprueba antes de usarla** (`sheet.ts:19`): se sube a la placa de video, se vuelve a leer y se compara con la
  huella del paquete. Si un solo píxel cambió, la carrera va a la vista dibujada.
- **Dos corredoras que se tapan llevan un borde claro de 1 px** entre ellas, solo donde una tapa a la otra, como en los videos.
- **Las llamas salen de las toberas del dibujo** y van contra el movimiento en la pantalla; la estela sigue el camino que hizo
  (`runners.ts:96`). En crucero la llama es corta y el cuerpo la tapa casi entera, igual que en los videos.
- **En el impacto de la Televisiva los píxeles se duplican,** y los dibujos se piden para esa pantalla de la mitad: ella se ve
  cerca de un tercio más grande.
- **El golpe de Peregrina** (dueño, 2027-01-02: «Sí, primero la picada»; `packages/race-view/src/race-impacts.ts`). La carrera frena
  0,2 s cuando ella ya está dibujada en el suelo, y no un tick antes, todavía en el aire. El cráter y su surco quedan en el pasto
  hasta el final; los terrones y el polvo duran 1,35 s. Su tiempo sale del reloj de la carrera (`secondsSince`,
  `packages/race-view/src/presentation-clock.ts`): pausar, saltar o rebobinar da la misma imagen. La pausa es solo de la
  seguida; el cráter y el polvo salen en toda picada `rayo`, también si la cámara sigue a otra.
- **Una habilidad que se suelta en el golpe de una picada no frena la carrera** en la vista nueva: su nombre sale mientras baja.
  Antes la imagen quedaba quieta un segundo justo antes del golpe. En una caída sin golpe (desde la banda más baja, sin coraje)
  sigue frenando como siempre.
- **El rayo de Peregrina** (`packages/race-view/src/race-bolt.ts`) usa las formas y los tiempos de los clips aprobados, con los tonos
  de su fuego. Baja del cielo hasta ella y reemplaza a la estela; aguanta 0,23 s después del golpe y se parte en sus quiebres. Al
  caer abre una estrella y dos anillos, y mientras dura su empuje deja un trazo corto en el pasto. Si le fallan los nervios, el
  rayo baja igual y se corta al tocar el suelo, sin estrella ni anillos: antes de eso, la imagen no avisa. Una caída por un golpe
  ajeno no lleva rayo.
- **La escena se oscurece** hasta un 40 % en el golpe y vuelve en un tercio de segundo. Baja una vez y sube: nunca parpadea ni
  hay un cuadro blanco. Pasa solo en la picada de la seguida.
- **Falta:** el golpe de Caracara y Cernícala. Las otras Falconess siguen con 0,08 s de pausa y sin marca.

- **El pie apoyado queda a 0,71 px o menos de donde cayó,** en toda la carrera: es lo que cuesta redondear a píxeles enteros. De un
  cuadro al otro puede correrse hasta 1,38 px, y 0,46 en el cuadro del medio. La fábrica baja ese número mirando el cuadro
  anterior; acá no se puede, porque el mismo instante dejaría de dar la misma imagen.
- **Los pasos se acomodan a lo que marca el registro** (`packages/race-view/src/race-gait.ts:110`): empuja cada impulso con el pie
  derecho en su primera fila, cae con el izquierdo en la última, sale del patinazo sobre un pie y cruza la raya en una zancada larga.
- **Tamaños** (`packages/race-view/src/race-draws.ts:54`), sobre el paquete de 56 px: salen de una tabla según lo cerca que esté la
  toma, la misma con que se hicieron los videos de las cámaras (dueño, 2027-01-01). A la misma distancia, la jugadora es siempre un
  poco más grande que una rival. Reemplaza a los tamaños fijos (56 la jugadora, 45 la rival seguida y 37 de mínimo), que eran de la
  cámara anterior.
- **El tamaño que no está en el paquete se cambia por el más cercano y se cuenta** en `missing`: menos del 4 % de los dibujos. Los
  tamaños y las vistas se leen del paquete: si trae otros, esto no cambia.
- **La vista es la más parecida a cómo la ve la cámara** (`packages/race-view/src/race-draws.ts:434`), de las cuatro del paquete: de
  costado, desde el dron, desde el pasto y de frente, que es la de su picada y la recta final con el teléfono parado. Si esa vista
  no trae la pose (las del impulso, por ejemplo), va la siguiente más parecida.
- **Cuerpo, ala, forma de correr, picada, fuego y paleta llegan sueltos,** una fila por corredora.
- **Picada es la que ella decide desde la segunda banda para arriba** (`packages/race-view/src/race-gait.ts:59`), la misma cuenta
  que hacen hoy los carteles. Si al final le falla el coraje, igual se ve la picada, pero sale sin empuje. Quien baja planeando
  desde la banda más baja, o se cae sin energía, no lleva pose ni estela de picada.

## 6. El dibujo

- **Tamaño:** 56 px de pie, con unos 17 de cabeza (56 / 3,3). Lo eligió el dueño el 2026-12-31, después de medirlo en su iPhone; a 64 el paquete no entra en el tope.
- **Cara:** siempre en 2D, girada hacia la cámara y con los dos ojos. Se mueve de a píxeles enteros para que no vibre.
- **Contorno:** el tono más oscuro de cada material, no negro parejo. La que va adelante lleva además 1 px claro, solo donde tapa a
  otra, para que no se mezclen.
- **Color:** 128 como máximo por paleta (dueño, 2027-01-01; ADR-0057). Eran 63.
- **Rivales:** un cuerpo común con casco, pintado con la paleta de su fabricante, sin redibujar.

### Las alas

- Una sola punta afilada, con el borde y las toberas a la vista. Plegada tiene que leerse como una máquina, no como una capa.
- Las primeras son **Shiden, Nimbus, Mule y Falke,** una por gesto. Son las del hangar con que empieza la temporada
  (`apps/web/src/screens/model/new-season.ts:14`), y en la v5 el taller es solo de habilidades
  (`packages/sim/src/rulesets/v5/constants.ts:63`).
- La misma ala tiene que encajar en todos los cuerpos.
- **Shiden es pizarra con borde amarillo** (dueño, 2027-01-01).
- **Shiden plegada es la Navaja** (dueño, 2027-01-01): un brazo de metal, el codo y la hoja doblada sobre la mochila. Así corre, y se
  abre al empujar. Al despegar hay un solo dibujo en el medio (`take1`): toda corredora que la lleve pasa por él antes de volar,
  o el ala cambia de golpe. Lo cuida `apps/web/src/race/art/draws.test.ts`.
- **Peregrina lleva la cabeza nueva** (dueño, 2027-01-01): melena corta, mechón de una sola franja, broche en diagonal y dos colas
  largas.

### La estela

El color es de la Falconess. La forma es de su ala en crucero y en el impulso, y **de la Falconess en la picada**
(`docs/design/alas-y-arte.md` §7). Aparece solo cuando el registro lo justifica: vuelo, impulso o picada. No es un adorno de quien
corre por el suelo. Las siete Falconess que faltan llevan el color de su escudería y todavía no tienen picada: se elige en E7.

### Las picadas

Cada Falconess tiene la suya (dueño, 2026-12-30; aprobadas en movimiento el 2026-12-31). Los números son [MUESTRA] y están en
`fabrica:data/dives/`.

|                      | Peregrina, `rayo`                                | Caracara, `recta`                  | Cernícala, `omega`                    |
| -------------------- | ------------------------------------------------ | ---------------------------------- | ------------------------------------- |
| Color                | ámbar                                            | verde                              | celeste                               |
| Estela               | una, gruesa y en zigzag (5 m)                    | una, pareja y recta (4 m)          | dos, finas, que doblan juntas (1,3 m) |
| Golpe                | estrella de 15 puntas, dos anillos, tiras claras | losas chatas y un anillo           | cuatro agujas y dos anillos finos     |
| Suelo                | cráter y mucho polvo                             | grietas y polvo bajo               | dos cortes, sin polvo                 |
| Cómo cae             | zancada baja y larga                             | agachada, con las piernas abiertas | una rodilla abajo y la espalda recta  |
| Qué tiene que contar | imponente y veloz                                | fuerza sin vueltas                 | estilizada y exacta                   |

**El golpe y la salida de Peregrina son los más fuertes:** es Remate, y esa caída es todo su plan de carrera. La fábrica prueba que
les gane a las otras dos en el ancho de la estela, lo que se queda quieta la imagen, lo que dura el estallido, el segundo golpe al
salir y lo que se le escapa a la cámara (`fabrica:tests/test_carrera.py:84`). Una picada nueva se suma a esa prueba.

### Lo que se puede cambiar

Cuerpo, forma de correr, ala, picada y fuego son piezas sueltas: cualquiera se combina con cualquiera y ninguna toca el motor.
Sirve para el PvP, que todavía no está hecho.

| Pieza           | Qué cuesta una nueva                                                        | Para la jugadora [PROPUESTA]       |
| --------------- | --------------------------------------------------------------------------- | ---------------------------------- |
| Fuego           | nada: son cuatro tonos que pintan toberas, impulso, estela, golpe y reflejo | lista abierta, el primero en salir |
| Forma de correr | 88 dibujos por cuerpo, ala y tamaño                                         | premio, de a pocas                 |
| Picada          | código y datos, más 3 dibujos por ángulo si trae otra pose de golpe         | no se cambia: es su identidad      |

En el juego, picada, fuego y forma de correr son datos nuevos de la Falconess: cambio de esquema, con su plan y su ADR antes.

### La carga de las imágenes

Vale `docs/design/rendimiento-web.md` entero, con su lista de control (§5). Para esta vista:

- **Las figuras de corte de una Falconess** van en `ART` (`apps/web/src/mobile/art.ts:64`), como su splash y su chibi: se piden y se
  decodifican al arrancar.
- **Los atlas aprobados de la carrera** se suman al final de la lista de `preloadImages` (`apps/web/src/main.tsx:58`), después del arte que
  piden las primeras pantallas. Mientras se ve la tarjeta previa se arman las texturas, con Pixi ya preparado. Si algo no
  llegó, la tarjeta espera: la carrera no arranca con huecos.
- **Lo que se mueve por CSS encima de la carrera,** como la figura del corte, anima solo `transform`, `translate` u `opacity`.
- **Cada PR que sume arte o movimiento** se mide con `apps/web/scripts/trace-motion.mjs` contra la base, y se confirma en el iPhone.

La precarga deja las imágenes decodificadas en memoria (`apps/web/src/mobile/preload.ts:17`). Cuánto suman los atlas en un iPhone no
está medido; se mira en E1, y si es demasiado se decodifican recién en la tarjeta previa.

## 7. Que no se parezca de más

La referencia es Umamusume: Party Dash. Se toma la idea de una carrera en píxeles vista de costado, no sus dibujos.

- No se marca a la corredora seguida con un anillo luminoso fijo. La onda del impacto, que dura un instante, sí va.
- El sello propio son las ruinas de máquinas, las tribunas de fuselaje, las mangas de viento y los colores de escudería.
- Sus capturas no entran a ningún repo ni a un pedido de imágenes.
- En E3 y en E5 se comparan los dos lado a lado.

## 8. La interfaz que se conserva

La vista nueva no pierde nada de lo que hoy da `apps/web/src/race/flight/FlightReplay.tsx`. El dueño aprobó la propuesta el
2027-01-01: en la cinta, la altura se ve porque sube la cara; «Saltar» se esconde a los 4 s de la salida y queda en los controles;
y el resultado suma la clasificación, plegada.

| Hoy                                         | En la vista nueva                                         |
| ------------------------------------------- | --------------------------------------------------------- |
| Puesto, metros que faltan y reloj           | Arriba, junto a la cinta                                  |
| Tarjeta previa con el perfil de la pista    | Antes de la largada, mientras Pixi se prepara             |
| Energía y físico                            | Compactos, junto a la corredora seguida                   |
| Seguir a otra corredora                     | Tocando su ficha en la cinta, o a ella                    |
| Lista de momentos                           | Botones y marcas en la barra                              |
| Relato para el lector de pantalla           | Igual                                                     |
| Reiniciar, velocidad, cámara lenta y saltar | En el panel de controles                                  |
| Resultado                                   | La tarjeta de hoy                                         |
| Cámara                                      | Seguimiento o Televisiva; queda guardada                  |
| Primera persona                             | Sigue, con el dibujo de hoy; sacarla pide el sí del dueño |

**Programada en el paso 7c** (propuesta aprobada por el dueño el 2027-01-01), todavía fuera del juego: `apps/web/src/race/full/`.
`FullRace.tsx` recibe la pista y las caras por props (`track.ts`): el lienzo de Pixi entró ahí sin tocar lo demás. Se ve en
`/gm/#carrera`, con unas caras de relleno. Lo que no se ve leyendo el código:

- La cara de la cinta pasa por la mitad del cambio justo en la fila en que pasa a la otra, y tarda cinco filas.
- En la gran picada solo una habilidad suya tapa el nombre de la picada, y el impacto borra lo que se dijo al bajar.
- Un corte largo entre dos cuadros (pestaña oculta, celular bloqueado) no adelanta la carrera: sigue desde su fila.
- Los controles se cierran solos a los 4 s, salvo en pausa, en «Momentos», en «Datos», con el dedo en la barra o con el foco del
  teclado adentro.
- En pausa cada cara va a su lugar entero: a mitad de un cambio una tapaba a otra y no se la podía tocar.
- Desde 700 px de ancho **del lugar que le dan**, no de la ventana, y con el teléfono acostado, los controles van a la derecha y
  las tarjetas no se estiran. La pista recibe cuánto tapan (`right`) y la encuadra al lado.

Se prueba en el celular, con la muesca y la barra de abajo, y en la columna de escritorio. Los textos van en `es.json` y en `en.json`.
Con movimiento reducido no hay estrella, anillos, oscurecida, sacudida, pausa en el golpe, terrones ni cámara lenta: quedan el rayo,
el cráter y el polvo.

## 9. Cuándo está aprobada la Demo

La Demo son dos carreras Sprint de la v5 con registros reales y fijos: una que Peregrina gana remontando (`demo-sprint-7100`) y
otra que pierde por 0,01 s (`demo-sprint-19028`). Están grabadas en `apps/web/src/race/demo/`: un cambio de balance no las mueve, y
volver a grabarlas (`apps/web/scripts/demo-races.ts`) es cambiar de carrera, así que lo decide el dueño. En `/gm/#carrera`,
«Continuar» pasa de una a la otra. Los umbrales son [PROPUESTA]. Los obligatorios frenan la producción del elenco.

| #   | Criterio                                                                                                                                                 | Obligatorio |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| D1  | El dueño reconoce a Peregrina sin leer el nombre, en movimiento y a tamaño real                                                                          | Sí          |
| D2  | Quiere volver a ver la picada con su corte                                                                                                               | Sí          |
| D3  | En 10 fragmentos de 3 s acierta el puesto de Peregrina y la altura de una rival en 8 o más, con la cinta                                                 | Sí          |
| D4  | Mira la carrera A sin acelerarla; si la acelera, se anota el segundo y se corrige ese tramo                                                              | No          |
| D5  | Al lado de la vista de hoy, la siente más rápida                                                                                                         | Sí          |
| D6  | En su iPhone, 60 s con 17 ms de mediana entre cuadros y 20 ms o menos en el 95 %; tres carreras seguidas sin que empeore más de 20 %                     | Sí          |
| D7  | Vuelve bien después de bloquear el teléfono o cambiar de app                                                                                             | Sí          |
| D8  | La cinta coincide siempre con `orderAt` (`packages/race-view/src/flight-view.ts:538`), y el mismo instante da la misma imagen al saltar o rebobinar      | Sí          |
| D9  | El arte pesa 1,2 MB o menos, el archivo único compila y no hay piezas sin aprobar, salvo la prueba de Caracara, marcada como provisoria y fuera del peso | Sí          |
| D10 | Reconoce a Caracara, hecha con los mismos comandos y todavía con arte provisorio                                                                         | Sí          |

## 10. Las etapas

El estado de cada una está en `docs/ROADMAP.md` §13.

| Etapa | Qué se hace                                                                                                  | Sale cuando                                                                    |
| ----- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| E0    | Aspecto, prueba en el iPhone, tamaño, fábrica y estos documentos                                             | El aspecto y el tamaño tienen el sí, y la prueba cumple D6 y D7                |
| E1    | La carrera entera con arte provisorio: reloj, pista, cámara, cinta, interfaz y la escala mostrada (ADR-0058) | Pasan D3, D5 y D8                                                              |
| E2    | Peregrina y Shiden: cabeza, correr, ala y las 30 poses, en ese orden                                         | Las tres primeras están aprobadas en movimiento y el ala encaja en otro cuerpo |
| E3    | El escenario dentro del juego, con curva, largada, meta y público                                            | Aprobado en el teléfono con Peregrina encima, y D6 sigue pasando               |
| E4    | La Gran picada entera, con el corte de la única y su versión con movimiento reducido                         | Pasan D1 y D2                                                                  |
| E5    | La Demo: rivales, las otras tres alas, efectos, sonido y Caracara provisoria                                 | Pasan los nueve criterios obligatorios                                         |
| E6    | El veredicto: se congelan tamaño, paletas y formato, y se estima el resto                                    | El dueño elige seguir, seguir con cambios o cambiar de método en lo que falló  |
| E7    | El elenco, las alas y los mundos, en cuatro tandas                                                           | Cada tanda, con su aprobación                                                  |
| E8    | La vista nueva pasa a ser la de siempre                                                                      | Lo dice el dueño y no queda nada provisorio                                    |

El golpe, el rayo y los demás efectos de la velocidad se adelantan a la E2 (dueño, 2027-01-02): no dependen de los cuerpos. La E4
conserva el corte de la única.

Mientras tanto, desde E1, avanza lo que no depende de los cuerpos: la geometría de colina, bajada, salto, agua y pasillo, los
sonidos candidatos y los pedidos escritos.

Si el dueño dice que no dos veces a la cabeza, al correr o al ala, se frena el pulido y se comparan a ciegas otros métodos solo para
esa parte.

## 11. Lo que todavía no está probado

- **La fluidez en el iPhone del dueño (D6) va bien y le falta una medición.** El 2026-12-31, en la app de Claude y a 56 px, dos de
  60 s dieron 17 ms de mediana y 18 en el 95 %, también en la picada y en la recta final; se perdió cerca del 1,5 % de los cuadros. La tercera no
  vale, porque la página se detuvo 11,6 s en el medio.
- **Bloquear y volver (D7):** la imagen volvió, se movía y no se perdió el contexto gráfico. La app no avisó que la página quedaba
  oculta, así que la prueba no lo dio por hecho. La vista nueva no puede confiar solo en ese aviso (ADR-0056).
- **Sin medir:** cualquier teléfono con Android. La página de prueba usa 15,1 MB en la placa; no es todavía la carrera
  del juego.
- **La largada** no está en ningún clip.
- **Caracara y Cernícala son provisorias:** la cabeza, la paleta y el ala salieron de su ficha y su splash, y falta el sí a cada pieza.
- **«Un ala sirve para todos los cuerpos»** se ve en los clips con cuatro alas, una por corredora. Ningún ala se cruzó entre las tres
  Falconess.
- **Las dos carreras de la Demo** usan niveles y habilidades aproximados.

Fallas a la vista en el clip aprobado. El 2027-01-01 el dueño aprobó el arreglo de dos: el público nuevo, que son personas y se
dibuja en la tarjeta de video (`CROWD`, `apps/web/src/race/pixel/shaders.ts`), y el ala plegada, que ya viene en el paquete. Cada
persona ocupa 4,4 m dibujados a lo largo y cada fila tiene 5 de fondo, como en la muestra aprobada: el público va más grande que la escala para
que se lea como gente. Los fuselajes sobre los techos son de la E3.

- la toma aérea arranca lenta;
- el público se lee como franjas de color, no como gente;
- en la persecución, Peregrina queda casi en el mismo lugar del cielo;
- el dibujo cambia de ángulo a saltos cuando la cámara baja;
- el ala plegada todavía no se lee como máquina.
