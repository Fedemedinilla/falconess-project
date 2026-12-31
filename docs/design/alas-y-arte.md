# Alas y arte: guía de diseño y producción

Documento de referencia para todo lo que sea alas y arte. Se lee entero antes de pedir una imagen, de
diseñar un bastidor o de tocar cómo se ven las Falconess en el juego. Lo escribí (2026-12-02) a partir
de la investigación del dueño (`docs/design/arte/investigacion-alas-2026-12.pdf`, 17 páginas) y del
estado del repo. Lo marcado **[PROPUESTA]** espera el visto bueno del dueño. Lo que no se pudo
comprobar va como [SIN VERIFICAR].

- **Este documento manda en las alas.** `docs/design/prompts-arte.md` sigue mandando en los
  personajes: bloque A, fichas, splash y chibi. Su sección «Alas» de la v7.5
  (`prompts-arte.md:361-370`) y el punto 4 de su lista de control («4 placas por ala»,
  `prompts-arte.md:307`) quedan reemplazados por las secciones 4 a 10 de este documento.
- **Cada decisión nueva de arte se anota en la bitácora** (sección 13), con la fecha y quién la tomó.

## 1. Lo que ya fija el juego

Antes de diseñar, hay que tener en cuenta lo que el juego ya decidió. El informe externo trata las
alas como algo propio de cada Falconess. En el juego no son así:

- **Las alas son bastidores desmontables.** Corren con cualquier Falconess (`docs/BRIEF.md:7`), forman
  su propio pool de gacha (`docs/BRIEF.md:14`, `:445`) y el pilar 1 dice que «el arte de alas es
  modular y barato» (`docs/BRIEF.md:13`). La Falconess sale con el bastidor de su hangar cuyo estilo
  coincide con su posición preferida (`packages/sim/src/season/start.ts:172-175`).
- **Hay 13 bastidores** (`packages/content/frames/*.json`). Las tres firmas ya tienen nombre:
  - «Shiden Kaminari», de Peregrina (`packages/content/text/es.json:126`);
  - «Nimbus Vigil», de Cernícala (`:117`);
  - «Mule Carancho», de Caracara (`:116`).
- **Cada bastidor tiene un estilo, y en la v3 el estilo es un gesto de vuelo.**
  - Los cuatro estilos son `dive`, `hover`, `glide` y `ground` (`packages/schema/src/core.ts:39`).
  - El gesto que le corresponde a cada uno sale de `packages/sim/src/race/units.ts:86-89` y
    `packages/sim/src/rulesets/v3/constants.ts:495-500`.
  - La posición por defecto de cada estilo está en `packages/schema/src/core.ts:62-67`.
  - En la v3 las alas no tienen stats: todas comparten el mismo perfil y solo cambia el gesto de
    despegue (`docs/BRIEF.md:226`).

  | Estilo   | Gesto (v3) | Subir / bajar una banda | Posición por defecto |
  | -------- | ---------- | ----------------------- | -------------------- |
  | `dive`   | Lanza      | 2 / 2 ticks             | Remate               |
  | `hover`  | Columna    | 4 / 3 ticks             | Acecho               |
  | `glide`  | Rampa      | 8 / 4 ticks             | Punta                |
  | `ground` | Turbina    | 3 / 3 ticks             | Pelotón              |

- **Cada fabricante tiene dos colores** (`packages/content/manufacturers/<id>.json:4-7`):

  | Fabricante | Primario | Secundario |
  | ---------- | -------- | ---------- |
  | Kōryū      | #c0392b  | #f1c40f    |
  | Altair     | #1b2a49  | #2ec4f1    |
  | Boneyard   | #8b4513  | #6b7b3a    |
  | Lumière    | #f5f0e1  | #c9a227    |
  | Steinhaus  | #4a5a6a  | #c8d0d8    |

  Hoy la carrera pinta a la Falconess con los colores de su escudería, no con los de su bastidor
  (`apps/web/src/mobile/RunView.tsx:709-716`).
- **El registro de la carrera ya trae los estados del ala:** `takeoff` (con su gesto),
  `bandReached`, `diveStart`, `touchdown`, `airDirty` y `boostMode`
  (`packages/schema/src/race.ts:410`, `:467-478`, `:480`, `:512`, `:528`). Animar las alas no
  necesita tocar el motor.
- **Las alas de la v7.5 salieron chicas porque la medida era chica.** Las de Eleonora se pegaron con
  1400 px de envergadura (`docs/design/arte/recorte.py:11`) sobre una imagen de 2000 px de alto
  (`prompts-arte.md:16-17`): 0,7 veces su altura. El informe pide entre 1,6 y 2 veces con el ala
  abierta.

## 2. Principios

1. **Un vehículo, no un accesorio.** El ala planea, se orienta y frena; el motor se enciende como
   evento: despegue, impulso, remate. Es la lógica del Mehve de Nausicaä, y es la mecánica de
   nuestra carrera.
2. **Silueta de rapaz, construcción de planeador y energía solo en el clímax.** Las plumas
   literales y las alas de ángel quedan prohibidas: piden aleteo y empujan a lo genérico.
3. **Tres capas:** el fabricante da el lenguaje, el gesto da la silueta y la propulsión, la rareza da
   la complejidad. La firma suma lo personal de su dueña (sección 4).
4. **La propulsión siempre se ve.** Tiene que asomar alrededor del cuerpo, aunque el ala se pegue
   detrás (sección 6).
5. **Cada pieza tiene dónde guardarse.** Es la regla de NieR, «el diseño no miente»: bisagras
   visibles y un inventario cerrado de piezas.
6. **Jerarquía de tamaños.** Nunca placas iguales repetidas con neón en el borde: ese es el ala
   genérica que tenemos hoy.
7. **Cada estado del ala se lee como una emoción.** Plegada, despliegue, crucero, picada, impulso,
   frenado y aire sucio (sección 5), más una pose de ala para la victoria, la derrota y la espera.
8. **En miniatura se distingue.** Se rellena en negro, se achica al ícono del menú y se compara
   contra las otras siluetas (sección 9).
9. **El dibujo no promete reglas.** Una firma visual no puede sugerir una mecánica que el motor no
   tiene (CLAUDE.md, flujo, punto 4). Ejemplos del informe que no existen: «aire limpio» detrás de
   Mixta, o la estela de Caracara «que las demás pueden seguir». Como imagen valen, como texto del
   juego no.
10. **Principios, nunca firmas ajenas.** Quedan fuera las cuatro alas blancas (Wing Zero), las alas
    de luz rosadas (Destiny), el ala única negra (Sefirot), la propulsión en las piernas (Strike
    Witches) y el planeador blanco tipo gaviota (Mehve).

11. **Un ala de una pieza, no un abanico de varillas (dueño, 2026-12-02).** Muchas piezas
    angostas separadas se leen como libélula, alguacil o picaflor, no como avión ni rapaz (la misma
    crítica que recibió el Wing Zero de TV: «parece un insecto»). Cada ala es **una superficie
    continua y opaca**, con raíz ancha, un borde de ataque grueso y las placas superpuestas como
    tejas, que se ven solo como costuras. Solo se abre en la punta (2 a 4 puntas, como los dedos de
    una rapaz) y en el impulso (la segunda capa de una SSR). Nada de membranas translúcidas con
    líneas, que son de insecto. En la prueba de silueta, cada ala es **una sola mancha** con
    muescas solo en la punta.

## 3. Lo que cambia respecto del informe externo

| Del informe                                         | Acá                                                                          | Por qué                                                                                                     |
| --------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Un ala por Falconess                                | Un ala por bastidor; cada Falconess tiene un **ala de cabecera** (sección 8) | Las alas son bastidores intercambiables y de gacha (sección 1)                                              |
| Nombres de modelo nuevos (KR-1 Raijin-Hayate…)      | Los nombres del juego (Shiden Kaminari, Nimbus Vigil, Mule Carancho)         | Ya están en `es.json`. Además, «Raijin» es el avión de Sky Girls que el informe cita                        |
| Las SR de una escudería comparten la estela         | Estela = color del fabricante + **cantidad de chorros** + textura del modelo | En carrera la estela identifica a cada una, y el informe pide no repetir tono                               |
| Estela de Azora «casi invisible»                    | Distorsión de calor con un borde azul fino                                   | Lo invisible no se lee en la carrera                                                                        |
| Envergadura de 1,6 a 2 veces la altura en el splash | En el menú, ala **plegada**; abierta solo en gacha, taller y carrera         | El splash es vertical (ancho de 0,32 a 0,57 del alto, `apps/web/src/mobile/art.ts:49-66`): abierta no entra |
| Magenta para tres escuderías                        | Igual, pero `recorte.py` hoy solo saca verde                                 | Hay que agregarle el magenta (sección 10)                                                                   |

## 4. Gramática del ala

Cada bastidor sale de cuatro ejes. Si dos bastidores coinciden en todos, uno de los dos sobra.

### 4.1 El fabricante: lenguaje, color, tipo de propulsor y efecto

| Fabricante         | Forma base                        | Piezas                                                             | Propulsor                                          | Textura de estela                             | Efecto característico                        | Fondo para Gemini |
| ------------------ | --------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------- | --------------------------------------------- | -------------------------------------------- | ----------------- |
| Kōryū Racing       | triángulo y cimitarra             | láminas largas y estrechas con borde de ataque amarillo            | cohete con tobera de pétalos y diamantes de choque | cinta roja con núcleo amarillo y chispas      | anillo de choque rojo al encender            | verde #00FF00     |
| Altair Systems     | ala recta y larga de planeador    | paneles finos con líneas de luz cian, flaps en el borde de fuga    | iónico de tobera plana o anular, vectorial         | línea cian cortada con partículas hexagonales | suspensión en el aire y retícula holográfica | magenta #FF00FF   |
| Boneyard Works     | rectángulo de «puerta de granero» | placas de distintos tonos de oliva y óxido, remaches, cinchas      | turbina carenada o escape de motor                 | humo pardo en «burbujas» con chispas ámbar    | petardeo: humo y chispas en cada impulso     | magenta #FF00FF   |
| Lumière Aéronef    | curva en latigazo art nouveau     | marcos dorados con membrana crema, como vitrales; filigrana mínima | emisor «linterna» dorado                           | cinta dorada fina y persistente               | apertura en abanico, en cascada              | verde #00FF00     |
| Steinhaus Aerowerk | rectángulos y trapecios gruesos   | pocas placas gruesas, tornillos a la vista, números de serie       | turbina con el compresor visible                   | blanco azulado con distorsión de calor        | cono de vapor blanco al romper la velocidad  | magenta #FF00FF   |

### 4.2 El gesto: silueta, despliegue y propulsión

El gesto es mecánica (sección 1), así que el ala lo tiene que contar.

| Gesto                  | Silueta                                | Plegada                                          | Despegue                                               | Propulsión                                             |
| ---------------------- | -------------------------------------- | ------------------------------------------------ | ------------------------------------------------------ | ------------------------------------------------------ |
| **Lanza** (`dive`)     | flecha o cimitarra, puntas hacia atrás | delta compacta pegada a la espalda               | se abre de golpe y sube en línea recta corta (2 ticks) | empuje en el eje del cuerpo: 1 grande o un grupo junto |
| **Columna** (`hover`)  | ala recta, media, con cola en abanico  | panel doblado en dos tramos                      | sube vertical y se queda suspendida                    | toberas vectoriales que giran hacia abajo              |
| **Rampa** (`glide`)    | planeador de mucha envergadura         | tramos plegados como un metro de carpintero      | rampa larga y tendida (8 ticks)                        | empuje suave: varios chicos o uno bajo                 |
| **Turbina** (`ground`) | ancha y corta, cerca del cuerpo        | apenas recogida; el propulsor siempre a la vista | empuje horizontal a ras                                | 1 propulsor grande o 2 de escape                       |

### 4.3 La rareza: complejidad y acabado

| Rareza | Capas                                                | Acabado                          | Placas por ala (costuras)  |
| ------ | ---------------------------------------------------- | -------------------------------- | -------------------------- |
| R      | una                                                  | pintura gastada, piezas de serie | 2 o 3                      |
| SR     | una                                                  | limpio, de fábrica               | 3 o 4                      |
| SSR    | **segunda capa** que solo se despliega en el impulso | detalle de marca y luz propia    | 3 o 4, más la segunda capa |

La segunda capa es la jerarquía visual del gacha: con el impulso, una SSR «crece» en pantalla. Las
placas son costuras de una sola superficie (sección 2, punto 11); lo que se cuenta aparte son las
puntas.

### 4.4 La firma: lo personal

Un bastidor firma toma el modelo base de su fabricante y le suma tres cosas:

- un rasgo del ave de su dueña;
- un rasgo de su personalidad;
- un acento en la estela.

Tiene que distinguirse del modelo base en miniatura: una versión cruda y una refinada, como los dos
trajes de Falcon.

## 5. Estados del ala

| Estado              | Evento del registro | Forma                                                   | Propulsión                  | Efecto                                                                                      |
| ------------------- | ------------------- | ------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------- |
| Plegada (en tierra) | sin vuelo           | la del gesto (4.2); no pasa de los hombros              | apagada; un brillo mínimo   | destellos de calor en la tobera, líneas de unión visibles                                   |
| Despliegue          | `takeoff`           | las placas se abren en secuencia, de la raíz a la punta | encendido breve             | un «clac» por placa, vapor en las juntas, polvo del suelo                                   |
| Crucero             | `bandReached`       | envergadura máxima, flecha suave                        | baja o intermitente         | vórtices finos en las puntas, aire que tiembla tras la tobera                               |
| Picada              | `diveStart`         | repliegue en flecha o delta, como el halcón             | a fondo                     | la estela de su picada (sección 7), líneas de velocidad, cono de vapor                      |
| Impulso             | `boostMode`         | semiabierta en flecha; la SSR despliega su segunda capa | al máximo                   | cuadro blanco, anillo de choque, estela gruesa, cámara que sigue (Itano)                    |
| Aterrizaje          | `touchdown`         | según la pose de su picada (`carrera-grafica.md` §6)    | contraempuje, toberas abajo | el golpe y la marca en el suelo de su picada; sin picada, polvo radial y chispas            |
| Aire sucio          | `airDirty`          | apenas más cerrada                                      | ahorro                      | la estela de la de adelante se vuelve turbulenta y la de atrás cruza remolinos de ese color |

Para las poses fuera de la carrera **[PROPUESTA]**:

- **Victoria:** ala abierta en crucero con la propulsión encendida.
- **Derrota:** plegada y caída, con la tobera apagada.
- **Espera en el menú:** plegada con un brillo mínimo.

## 6. La propulsión que asoma

El ala se pega detrás de la corredora, y el torso tapa justo el centro de la espalda. Todo bastidor
cumple estas reglas:

- **Tomas de aire o anillos por encima de los hombros.**
- **Toberas por debajo de la cintura**, o a los costados de la cadera cuando hay dos.
- **Mochila de 1,1 a 1,3 veces el ancho de hombros**, para que los propulsores laterales queden
  fuera de la silueta.
- **Un brazo-pivote visible a cada lado,** que sale de la placa dorsal. Es la placa de montaje que
  ya lleva el bloque A de la v7.5.
- **El arnés sigue la lógica de un arnés de parapente:** nunca enmarca el pecho ni la cadera
  (pilar 1, ADR-0024).

Cantidad de propulsores: 1 grande, 2 medianos o 3 chicos. Siempre hay al menos uno.

## 7. Estelas: cómo se distingue cada una en la carrera

- **Una estela por chorro,** en crucero y en el impulso. Un propulsor deja una cinta, dos dejan
  dos líneas paralelas y tres dejan tres hilos trenzados. La cuenta del ala se ve en el aire.
- **El color es de la Falconess (dueño, 2026-12-02).** Una SR lleva los colores de la escudería
  que representa, como hoy en la carrera (`apps/web/src/mobile/RunView.tsx:709-716`). Una SSR
  tiene colores propios (tabla de abajo). Cambiar de bastidor no cambia el color. El fuego que
  elija la jugadora en el PvP, cuando exista, sí.
- **En crucero y en el impulso, la forma es del bastidor:** la cantidad de chorros y la textura de
  su fabricante (4.1). Peregrina con Hayate deja dos líneas paralelas, pero con sus colores.
- **En la picada y su salida, la forma es de la Falconess (dueño, 2026-12-30).** Lleva la misma con
  cualquier ala: Cernícala con un ala de un solo chorro conserva sus dos líneas. Las tres que hay
  están en `docs/design/carrera-grafica.md` §6.
- **Regla:** dos bastidores del mismo fabricante no repiten la combinación «cantidad de chorros +
  textura». La firma suma un acento propio (4.4).

| SSR       | Color principal          | Acento                               | Por qué                                           |
| --------- | ------------------------ | ------------------------------------ | ------------------------------------------------- |
| Peregrina | ámbar #FF9A28 (sus ojos) | crema claro #FFF8D8 (su mecha rubia) | se separa del rojo de Kōryū, que es el de Lanaria |
| Cernícala | celeste #2C9CF4          | blanco #FFFFFF                       | lo pidió el dueño (2026-12-30): fina y estilizada |
| Caracara  | verde #10B868            | verde claro #84F490                  | lo pidió el dueño (2026-12-30): recta y de frente |

**A mirar cuando se dibuje a Primilla:** su color es el cian de Altair (#2EC4F1), cerca del celeste de
Cernícala. En la picada las separa la forma; en crucero, las dos con un Nimbus se confundirían. El
celeste ya va corrido hacia el azul para eso.

Los colores propios de las SSR necesitan un dato nuevo (de la Falconess, no del fabricante): es un
cambio de esquema, con su plan antes (CLAUDE.md, flujo de trabajo, punto 1).

## 8. Fichas de los bastidores

**Ala de cabecera:** el ala con que se dibuja a cada Falconess en su splash, su tarjeta y su
material de gacha. Para una SSR es su firma. Para una SR, el bastidor de su escudería cuyo estilo
lleva a su posición preferida (la misma regla de `start.ts:172-175`).

### 8.1 Los 13 bastidores existentes

| Bastidor                        | Fabricante · rareza · gesto | Silueta y piezas por ala                                                                              | Propulsión                                    | Estela                                                 | Firma o rasgo                                                                                                                                                                    |
| ------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Shiden**                      | Kōryū · SSR · Lanza         | cimitarra en flecha; 6 láminas rojas escalonadas, la más larga arriba                                 | 1 cohete central grande, tobera de pétalos    | 1 cinta roja, núcleo amarillo                          | segunda capa: cresta de 2 láminas cortas sobre la raíz                                                                                                                           |
| **Shiden Kaminari** (Peregrina) | Kōryū · SSR · Lanza         | media luna en cimitarra, la más afilada del elenco; 7 láminas con borde amarillo                      | 1 cohete grande                               | 1 cinta roja con núcleo amarillo **en zigzag de rayo** | segunda capa: 2 canards en la raíz. Se abre con un «abanicazo» antes de despegar. En la recta final se repliega en delta (la picada del peregrino) y estalla el anillo de choque |
| **Hayate**                      | Kōryū · SR · Turbina        | ala corta y ancha en flecha baja; 5 láminas                                                           | 2 cohetes gemelos a los costados de la cadera | 2 líneas rojas paralelas                               | sin segunda capa                                                                                                                                                                 |
| **Horizon**                     | Altair · SSR · Rampa        | planeador larguísimo en dos tramos; 3 paneles largos navy con líneas cian                             | 3 iónicos chicos en triángulo                 | 3 hilos cian con hexágonos                             | segunda capa: puntas holográficas que se extienden                                                                                                                               |
| **Nimbus**                      | Altair · SR · Columna       | ala recta media; 5 tablillas cortas, sin cola                                                         | 2 iónicos vectoriales que giran hacia abajo   | 2 líneas cian cortadas                                 | sin segunda capa                                                                                                                                                                 |
| **Nimbus Vigil** (Cernícala)    | Altair · SSR · Columna      | ala de planeador fina; 3 paneles largos con membrana translúcida navy y cola en abanico               | 2 iónicos vectoriales                         | 2 líneas cian cortadas**con retícula**                 | segunda capa: cola de 4 tablillas que se abre al quedarse suspendida. Espera quieta en el aire, como el cernícalo, mientras una retícula marca la línea de ataque                |
| **Kite**                        | Boneyard · R · Rampa        | ala de **tela y varillas** como una cometa, con parches cosidos; 3 varillas                           | 2 escapes chicos                              | 2 hilos de humo pardo                                  | el único bastidor de tela del juego                                                                                                                                              |
| **Mule**                        | Boneyard · R · Turbina      | puerta de granero; 3 placas de tonos distintos, remaches                                              | 1 turbina carenada vieja, sin jaula           | 1 columna de humo pardo en burbujas                    | pintura gastada                                                                                                                                                                  |
| **Mule Carancho** (Caracara)    | Boneyard · SSR · Turbina    | ancha y rectangular, la punta dividida en dedos; 4 placas grandes más 1 de repuesto atada con cinchas | 1 turbina grande carenada con **jaula**       | humo pardo en burbujas, **chispas ámbar** y tierra     | segunda capa: barra antivuelco sobre los hombros, como una cresta, con alerones que suben. Petardea en cada impulso                                                              |
| **Étoile**                      | Lumière · SSR · Lanza       | media luna con puntas de pétalo que se pliegan en delta; 5 vitrales                                   | 1 linterna central con anillo ornamental      | 1 cinta dorada persistente                             | segunda capa: corona de 5 rayos dorados en el impulso                                                                                                                            |
| **Sylphe**                      | Lumière · SR · Columna      | **dos pares** de alas translúcidas crema con nervaduras doradas, de hada o libélula                   | 3 emisores chicos en triángulo, mirando abajo | 3 hilos dorados                                        | los dos pares vibran al quedarse suspendida                                                                                                                                      |
| **Erzherzog**                   | Steinhaus · SSR · Turbina   | trapecios gruesos; 4 placas numeradas                                                                 | 2 turbinas grandes gemelas, compresor visible | 2 llamas blanco azuladas                               | segunda capa: escudos laterales que bajan en el impulso                                                                                                                          |
| **Falke**                       | Steinhaus · SR · Rampa      | alas rectas largas Bauhaus; 3 placas gruesas, canto plateado                                          | 3 turbinas chicas con postcombustión          | 3 llamas blanco azuladas finas                         | números de serie grandes en las placas                                                                                                                                           |

La columna «Estela» da la forma en crucero y en el impulso; en la picada, la forma es de la
Falconess, y el color es siempre de quien lo lleva (sección 7). Desde la regla del ala de
una pieza (sección 2, punto 11), las «láminas», «placas», «paneles» y «pétalos» de estas fichas son
placas superpuestas de una sola superficie, no piezas separadas, y su número baja a lo de 4.3. Sylphe
deja de ser «de hada o libélula»: pasa a **biplano**, dos alas cortas y opacas por lado, una sobre
otra, unidas por montantes.

### 8.2 Cuatro bastidores SR nuevos (aprobados por el dueño, 2026-12-02)

Cuatro SR no tienen en su escudería un bastidor con su gesto. Les faltan Kōryū con Lanza (Lanaria),
Steinhaus con Lanza (Azora), Lumière con Rampa (Eleonora) y Lumière con Turbina (Mixta). Propongo
llenar esos huecos con cuatro bastidores SR, diseñados con las ideas del informe para cada una.

Agregarlos es contenido de gacha: hay que crear los archivos de bastidor y textos, y medir el pool.
Se hace en una tarea aparte.

| Bastidor         | Fabricante · gesto | Silueta y piezas                                                                                   | Propulsión                                              | Estela                                      | Para                                                                                                                                  |
| ---------------- | ------------------ | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Ōgi**          | Kōryū · Lanza      | abanico japonés rígido de borde superior recto; 5 láminas iguales, amarillas con raíz roja         | 3 cohetes chicos en fila                                | 3 hilos rojos rectos                        | Lanaria: perfeccionista y supersticiosa, abre las láminas una por una, con un pulso de luz en cada junta, siempre con el mismo ritual |
| **Schild**       | Steinhaus · Lanza  | ancha y redondeada como la del azor, con un timón de cola largo; 5 placas de blindaje como escamas | 1 turbina central enorme, el compresor girando despacio | distorsión de calor **con borde azul fino** | Azora: tímida e intimidante, en reposo las alas la envuelven como una capa; en el Remate se abren de golpe con el cono de vapor       |
| **Belle Époque** | Lumière · Rampa    | media luna larga en latigazo; 4 vitrales, y en la raíz una placa lisa y gastada de entrenamiento   | 2 linternas gemelas a los costados de la cadera         | 2 cintas doradas largas                     | Eleonora: orgullosa y refinada, humilde en secreto; los vitrales se iluminan uno tras otro al abrirse                                 |
| **Refuge**       | Lumière · Turbina  | ancha y redonda, puntas curvadas hacia adelante; 6 pétalos crema con nervios dorados               | 1 linterna grande y baja                                | nube ancha de partículas crema y oro        | Mixta: protectora y terca, nunca pliega antes de tiempo                                                                               |

### 8.3 El ala de cabecera de cada Falconess

| Falconess | Posición preferida | Ala de cabecera | Fondo   | Nota                                                      |
| --------- | ------------------ | --------------- | ------- | --------------------------------------------------------- |
| Peregrina | Remate             | Shiden Kaminari | verde   |                                                           |
| Lanaria   | Remate             | Ōgi             | verde   | sin ella: Shiden, que es SSR                              |
| Cernícala | Acecho             | Nimbus Vigil    | magenta |                                                           |
| Primilla  | Acecho             | Nimbus          | magenta | la versión cruda de la de Cernícala                       |
| Caracara  | Pelotón            | Mule Carancho   | magenta |                                                           |
| Chimanga  | Pelotón            | Mule            | magenta | la versión cruda de la de Caracara; va con una chatarrera |
| Alcotana  | Punta              | Falke           | magenta |                                                           |
| Azora     | Remate             | Schild          | magenta | sin ella: Erzherzog                                       |
| Eleonora  | Punta              | Belle Époque    | verde   | sin ella: Étoile                                          |
| Mixta     | Pelotón            | Refuge          | verde   | sin ella: Sylphe                                          |

**Comprobación rápida:** ninguna de las diez repite silueta y cantidad de chorros con otra.

## 9. Legibilidad

- **Prueba de miniatura** antes de cerrar cada diseño:
  - rellenar personaje y alas en negro;
  - achicar al ícono del menú;
  - comparar contra las otras siluetas.

  Si dos se confunden, cambia la silueta, no el color.
- **Formas base:**
  - triángulo para Kōryū y la Lanza (velocidad);
  - rectángulo para Boneyard y la Turbina (fuerza);
  - arco largo para Altair y la Rampa;
  - curva redonda para Lumière.
- **Chibi [PROPUESTA]:** sin alas abiertas; lleva la mochila plegada en 2 o 3 masas y conserva la
  cantidad de propulsores, que es lo que más identifica.
- **Tamaño:**
  - abierta (gacha, taller, carrera): envergadura de 1,6 a 2 veces la altura del personaje;
  - plegada (menú): no pasa los hombros.

  Las alas nunca tapan la cara, las manos ni la silueta de la cadera.

## 10. Producción

### 10.1 Dos imágenes por bastidor

1. **Abierta, en crucero**, formato 16:9 (o 2:1 si Gemini lo ofrece [SIN VERIFICAR]), para gacha,
   taller, ficha y carrera.
2. **Plegada**, formato 1:1, para pegar detrás del splash en el menú.

Las dos tienen el mismo centro de montaje. Gemini no centra con precisión [SIN VERIFICAR]: el centro
real se mide en cada imagen y se anota en la bitácora.

- **Abierta:** centro a 50 % del ancho y 45 % del alto.
- **Plegada:** centro a 50 % del ancho y 35 % del alto.

### 10.2 Plantilla para Gemini (en inglés)

La plantilla sigue la fórmula de Google: sujeto, acción, contexto, composición y estilo.

```text
A mechanical racing wing pack for an anime mobile game, shown alone with no person, in strict front
orthographic view, perfectly mirror-symmetrical left and right along a vertical center axis.
[STATE: fully spread in cruise / folded tight against the back].
A central back-plate harness mount with one visible pivot arm on each side, the mount centered at
[50 % across, 45 % down]. [N] [TYPE] thrusters: the intakes rise above shoulder height and the nozzles
sit below waist height, clearly outside the outline of a person standing in front of them; the pack is
about 1.2 times shoulder width.
Each wing is ONE solid, continuous, opaque [SHAPE] wing with no gaps or holes: the wing root is as
deep as the back plate and joins it along its full height; a thick armored leading edge; [K] large
overlapping plates show only as panel seams. Only at the tip does it split into exactly [T] short
tips. It reads as an aircraft crossed with a bird of prey, never as an insect.
Silhouette: [SILHOUETTE]. Manufacturer design language: [LANGUAGE].
Colors: [PRIMARY] and [SECONDARY]; thruster glow [GLOW].
[SSR ONLY: a second layer of [PIECES], folded flat at the root, visible but closed.]
Clean cel-shaded anime illustration, crisp fine line art, flat even lighting, no cast shadows,
on a perfectly flat, uniform, solid [GREEN #00FF00 / MAGENTA #FF00FF] background.
```

### 10.3 Reglas prácticas

- **Simetría:** se pide con el eje nombrado. Si igual sale desigual, se conserva la mejor mitad y se
  espeja al editar.
- **Conteo de piezas:** se cuentan las puntas, no las placas (las placas son costuras). Se dan por
  lado y se revisan a ojo. Si falla, una edición puntual: «the left wing has 2 tips; make it
  exactly 3 and keep everything else exactly the same». No se regenera. En la v1 se pedían placas
  numeradas y Gemini las separó en varillas (sección 2, punto 11).
- **Nunca la palabra «feather»,** ni en el ala ni en la ficha del personaje: mezclar plumas con
  metal da plumas de verdad. Es lo que le pasó a Caracara: su ficha decía «breast feathers» y «a
  feather», y salió con plumas reales en la coleta. El 2026-12-02 se sacó la palabra de las tres
  fichas (`prompts-arte.md:212`, `:241`, `:285`, `:290`). Se dice «blade panels» o se describe la
  forma. Queda «with no feathers at all» en el bloque A de la v7.4 (`prompts-arte.md:127`), que la
  v7.5 ya reemplaza por «NO WINGS».
- **Fondo:** el de 4.1, contrario a la paleta. Con magenta, nada magenta en el ala.
- **Coherencia dentro de un fabricante:** se sube el ala SSR de ese fabricante como referencia y se
  pide «same manufacturer design language, a different model: [cambios]». En los personajes la
  referencia hace copiar la pose (`prompts-arte.md:14-15`); en las alas no hay pose que copiar
  [SIN VERIFICAR hasta la primera prueba].
- **Evitar nombres de obras** («gundam», «angel», «Destiny»). Evitar también «cyber», «circuitry»
  y «gears» si no hacen falta: llenan todo de ruido.
- **Un cambio por edición,** terminando con «Keep everything else exactly the same»
  (`prompts-arte.md:18-21`).

### 10.4 Recorte

- **`recorte.py key`** saca el verde (`docs/design/arte/recorte.py:20`). **[PROPUESTA]** agregarle
  `--magenta`, que haga lo mismo con #FF00FF (desmezcla y derrame), y probarlo con un ala Altair.
- **`recorte.py alas`** (`recorte.py:49`) pega las alas dentro de la imagen del splash. Con capas
  (sección 11) deja de hacer falta para el juego. Queda para las imágenes de promoción.

### 10.5 Lista de control de cada ala

1. Es simétrica y tiene la cantidad de puntas pedida por lado.
2. En negro, cada ala es una sola mancha con muescas solo en la punta (sección 2, punto 11).
3. La propulsión asoma: tomas arriba de los hombros, toberas abajo de la cintura.
4. Tiene bisagras y un brazo-pivote visibles; cada pieza tiene dónde plegarse.
5. No hay plumas, ni texto, ni números (salvo los de serie de Steinhaus), ni cuerpo.
6. El fondo es plano y del color pedido.
7. Pasa la prueba de miniatura contra las otras alas de su fabricante.

### 10.6 Prompts de las alas de las tres SSR, v2 (2026-12-02)

La primera tanda (v1) salió con muchas varillas angostas separadas y se leía como libélula o
picaflor, no como avión ni rapaz (sección 2, punto 11). La v2 pide **un ala de una pieza** por lado.
Cada prompt va solo, sin imagen de referencia, en un chat nuevo. La abierta va en 16:9 y la plegada
en 1:1.

**Shiden Kaminari · Peregrina · abierta** (fondo verde)

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical left
and right along a vertical center axis. The wings are fully spread and fill about 90 % of the image
width. It reads at once as a fighter jet crossed with a falcon, never as an insect.
Mount: a flat rounded dark grey back plate centered at 50 % across and 45 % down.
Wing shape: each wing is ONE solid, continuous, opaque wing with no gaps or holes, shaped like a
peregrine falcon's wing and a swept fighter-jet wing: the wing root is deep, as tall as the back
plate, and joins the side of the plate along its full height; a thick armored leading edge sweeps
back from the root and curves into one long, sharp, pointed tip like a scimitar; the trailing edge is
broad near the body and narrows toward the tip. Only near the tip does the trailing edge split into
exactly 3 short pointed tips, like a falcon's wingtip. Three large overlapping armor plates show as
panel seams on the one surface.
Second layer, closed: 2 small triangular canard fins on each side at the wing root, folded flat.
Propulsion: ONE large central rocket thruster behind the plate. Its round air intake rises above the
top of the plate, and its nozzle, a cone of overlapping petal-shaped metal flaps, slightly open with
a faint amber-orange glow, sits below the plate.
Design language: a Japanese racing team; sharp triangles, clean fast lines. A bright yellow leading
edge along the whole front edge of each wing, and one yellow zigzag lightning mark near each tip.
Colors: racing red (#C0392B) wing, yellow (#F1C40F) leading edge and lightning mark, dark grey
(#3A3F44) plate and hinges; amber-orange (#E8892B) glow.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows, no motion blur.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers, no translucent parts. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid chroma-key green (#00FF00) everywhere, with no
gradient, no texture, no floor, no shadow and no particles; that green appears nowhere on the pack.
```

**Shiden Kaminari · Peregrina · plegada** (fondo verde)

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical,
FOLDED for walking on the ground. It reads as a falcon with its wings folded, never as an insect.
Mount: a flat rounded dark grey back plate centered at 50 % across and 35 % down.
Folded shape: each wing is ONE solid, continuous, opaque red wing with a thick yellow leading edge,
folded back and down along the side of the back like a falcon's folded wing at rest: one long
tapering shape that starts at the top of the plate and points down and slightly outward, its sharp
tip below the level of the hips; the 3 short pointed tips lie together at the end. The folded pack is
no wider than about 1.3 times a woman's shoulder width, and nothing rises above the top of the plate
except the rocket's round intake. 2 small canard fins lie flat at each wing root.
Propulsion: ONE central rocket, its round intake above the plate and its petal-shaped nozzle closed
below it, with a tiny warm glow.
Colors: racing red (#C0392B), yellow (#F1C40F) leading edges and one zigzag lightning mark per wing,
dark grey (#3A3F44) plate and hinges.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers, no translucent parts. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid chroma-key green (#00FF00) everywhere, with no
gradient, no texture, no floor, no shadow and no particles; that green appears nowhere on the pack.
```

**Nimbus Vigil · Cernícala · abierta** (fondo magenta)

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical left
and right along a vertical center axis. The wings are spread straight out with a slight upward angle
and fill about 90 % of the image width. It reads at once as a sailplane crossed with a kestrel,
never as an insect.
Mount: a flat rounded deep navy back plate with a white rim, centered at 50 % across and 45 % down.
Wing shape: each wing is ONE solid, continuous, opaque, straight sailplane wing with no gaps or
holes: the wing root is deep, about two thirds of the plate's height, and joins the side of the plate
along its full depth; the wing is about five times longer than its root is deep and tapers gently to
a squared tip that bends up into a small winglet holding a round teal lens. A thick navy leading edge,
a white trailing edge, a visible fold seam halfway along the wing, and 2 long hinged flaps along the
trailing edge shown as seams. Two thin cyan light lines run along the length of each wing.
Second layer, closed: under the plate, a narrow tail closed into one long pointed slat pointing
straight down.
Propulsion: TWO ion thrusters, one on each side of the plate. Each has a thin glowing ring intake
above the top of the plate and a flat rectangular nozzle below the plate on a swivel joint, turned to
point straight down; a cold, smokeless teal glow.
Design language: precise aerospace engineering; clean, calm and exact; no gears, no cables.
Colors: deep navy (#1B2A49) wing, white (#E8EEF2) edges, cyan (#2EC4F1) light lines, teal (#1FA4A8)
glow and lenses.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows, no motion blur.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers, no translucent parts, no membranes. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid magenta (#FF00FF) everywhere, with no gradient, no
texture, no floor, no shadow and no particles; no magenta or pink anywhere on the pack.
```

**Nimbus Vigil · Cernícala · plegada** (fondo magenta)

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical,
FOLDED for walking on the ground. It reads as a folded sailplane wing, never as an insect.
Mount: a flat rounded deep navy back plate with a white rim, centered at 50 % across and 35 % down.
Folded shape: each wing is ONE solid, continuous, opaque, straight navy wing with a white trailing
edge and two thin cyan light lines, folded in half at its middle seam: the outer half lies flat
behind the inner half, and the folded wing stands upright beside the back as one slim solid panel,
its top level with the top of the plate and its winglet with the round teal lens at the bottom. The
folded pack is no wider than about 1.3 times a woman's shoulder width. Under the plate, the narrow
tail is closed into one slat pointing down.
Propulsion: TWO ion thrusters, thin ring intakes above the plate and flat nozzles below it pointing
down, with a faint teal (#1FA4A8) glow.
Colors: deep navy (#1B2A49), white (#E8EEF2) edges, cyan (#2EC4F1) lines.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers, no translucent parts, no membranes. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid magenta (#FF00FF) everywhere, with no gradient, no
texture, no floor, no shadow and no particles; no magenta or pink anywhere on the pack.
```

**Nimbus Vigil · Cernícala, v3 (2026-12-03).** La v2 abierta salió como un dron: dos trapecios
rectos, una placa ovalada lisa y una cola de una sola púa que se lee como aguijón. Además, el ala
navy se funde con el traje de Cernícala, que también es navy (`docs/design/prompts-arte.md:247-249`), el
mismo problema que el rojo sobre rojo de Peregrina (sección 13). La v3 cambia:

- **Color:** superficie blanco perla con navy solo en los bordes, la carcasa y las puntas casi
  negras (las puntas oscuras del cernícalo). El rufo #B8612E va solo en la cola, lejos de su pelo.
- **Silueta:** el ala se quiebra en la costura del medio (la mitad de adentro sube, la de afuera se
  nivela), como el cernícalo que se sostiene en el aire, y termina en una sola punta afilada, sin
  winglet.
- **Cola:** la segunda capa es un abanico cerrado de 4 tablillas anchas, con banda navy y punta
  blanca, como la cola del cernícalo; nunca una púa.
- **Firma:** la carcasa en escudo lleva la retícula en una lente turquesa (sección 8.1).
- **Volumen:** borde de ataque grueso con brillo de bisel, paneles que se escalonan y líneas cian
  cortadas con hexágonos (el efecto de Altair, sección 4.1).
- **Propulsión:** las tomas de la plegada suben por encima de los hombros (la lección de Shiden
  Kaminari).

Abierta (fondo magenta):

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical left
and right along a vertical center axis, like a kestrel hovering in place, seen from behind. The wings
fill about 90 % of the image width. It reads at once as a high-tech sailplane crossed with a
hovering kestrel; never as an insect, a drone or a stealth bomber.
Mount: a sculpted shield-shaped back housing, centered at 50 % across and 45 % down, deep navy with
a white rim, wider at the top and tapering down, with a raised center ridge. In its upper center sits
the signature: a round targeting lens, a glowing teal ring with four short crosshair ticks and a small
dot in the middle, like a calm scope reticle.
Wing shape: each wing is ONE solid, continuous, opaque wing with no gaps or holes, long and slender
like a sailplane's, with a gentle bend at its middle seam: the inner half rises at a slight upward
angle from the housing and the outer half levels out, like a kestrel holding its wings up while it
hovers. The wing root is deep, about two thirds of the housing's height, and joins its side along its
full depth. The wing tapers to ONE long, sharp, pointed tip, like a falcon's; no winglet, no split
tip. Thickness and depth: a thick rounded navy leading edge with a bright bevel highlight along its
top, the upper surface in pale pearl white made of 3 long overlapping panels that step down slightly
from front to back, shown as seams, and 2 hinged flaps along the trailing edge. The outer third of
each wing darkens from navy to near-black at the tip, like a kestrel's dark wingtips. On each wing, a
cyan light line runs along the panel seam, broken into short dashes with tiny hexagons between them,
and a small round teal lens sits on the leading edge near the tip.
Second layer, closed: under the housing, a kestrel tail folded shut like a closed hand fan: 4 wide
stacked slats, all edges visible, forming a short wedge about half as wide as the housing at its
end; rufous slats with one navy band near the end and a white tip. Never a single spike or stinger.
Propulsion: TWO sculpted ion thruster pods, one on each side of the housing at the wing root, each on
a visible gimbal ring. Each has a glowing teal ring intake rising above the top of the housing and a
flat rectangular vector nozzle below the housing, turned to point straight down; a cold, smokeless
teal glow.
Design language: precise aerospace engineering; clean, calm and exact; layered panels with real
thickness; no gears, no cables, no exposed wires.
Colors: pale pearl white (#E8EEF2) with light grey-blue (#B9C6D3) shading on the wing surface, deep
navy (#1B2A49) leading edges, housing and pods, near-black navy (#10182B) wingtips, cyan (#2EC4F1)
light lines, teal (#1FA4A8) glow and lenses, rufous (#B8612E) only on the tail slats.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows, no motion blur.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers, no translucent parts, no membranes. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid magenta (#FF00FF) everywhere, with no gradient, no
texture, no floor, no shadow and no particles; no magenta or pink anywhere on the pack.
```

Plegada (fondo magenta):

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical,
FOLDED for walking on the ground. It reads as a folded sailplane wing on a kestrel's back, never as
an insect.
Mount: a sculpted shield-shaped back housing, centered at 50 % across and 35 % down, deep navy with a
white rim, wider at the top and tapering down, with a raised center ridge and, in its upper center,
a round targeting lens: a glowing teal ring with four short crosshair ticks and a small center dot.
Folded shape: each wing is ONE solid, continuous, opaque wing folded in half at its middle seam: the
outer half lies flat behind the inner half, and the folded wing stands upright beside the back as one
slim solid panel, its top level with the top of the housing and its sharp near-black tip pointing
down at the bottom. Its visible face is pale pearl white with seams between 3 long panels, a thick
navy leading edge on the outer side with a bright bevel highlight, and a dashed cyan light line with
tiny hexagons. The folded pack is no wider than about 1.3 times a woman's shoulder width.
Under the housing, the kestrel tail is folded shut like a closed hand fan: 4 wide stacked rufous
slats with a navy band and a white tip, forming a short wedge, never a spike.
Propulsion: TWO sculpted ion thruster pods on gimbal rings beside the housing. Their glowing teal
ring intakes stand clearly ABOVE the top of the housing, high enough to show above a woman's
shoulders; their flat nozzles sit below the housing, pointing down, with a faint teal glow.
Colors: pale pearl white (#E8EEF2) and light grey-blue (#B9C6D3) wing faces, deep navy (#1B2A49)
edges, housing and pods, near-black navy (#10182B) tips, cyan (#2EC4F1) lines, teal (#1FA4A8) glow,
rufous (#B8612E) only on the tail slats.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers, no translucent parts, no membranes. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid magenta (#FF00FF) everywhere, with no gradient, no
texture, no floor, no shadow and no particles; no magenta or pink anywhere on the pack.
```

**Mule Carancho · Caracara · abierta** (fondo magenta)

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical left
and right along a vertical center axis. The wings are spread wide and fill about 85 % of the image
width. It reads at once as a rally car's rear wing crossed with a caracara's broad wing.
Mount: a thick riveted olive back plate centered at 50 % across and 45 % down.
Wing shape: each wing is ONE solid, continuous, opaque, broad rectangular wing with no gaps or holes,
like a rally spoiler or an open barn door: the wing root is as tall as the whole back plate and joins
it along its full height with a heavy hinge; the wing stays nearly as deep as the root all the way
out. It is built from 4 big riveted metal plates in different worn tones of olive and rust that
overlap like roof tiles into the one surface, with brass rivets along the seams. Only at the outer
end does the wing split into exactly 4 short, square-ended metal fingers, like a caracara's
wingtip. On each wing, 1 extra spare plate is strapped across the surface with two canvas straps and
buckles.
Second layer, closed: a tubular roll bar arching above the mount like a crest, with 2 small flat
spoilers folded down against it.
Propulsion: ONE large ducted-fan turbine behind the plate, inside a round shroud with a protective
metal cage over its front; the top of the shroud rises above the top of the plate and its exhaust
pipe sits below the plate, with a warm orange glow inside.
Design language: a scrapyard rally workshop; rugged, patched and reliable; scratched paint, a few
neat welded repair seams; no gears, no loose cables.
Colors: olive green (#7A8C3C and #6B7B3A), rust orange (#C0612B), dark brown (#8B4513) straps,
brass rivets, warm orange (#E67E22) glow.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows, no motion blur.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid magenta (#FF00FF) everywhere, with no gradient, no
texture, no floor, no shadow and no particles; no magenta or pink anywhere on the pack.
```

**Mule Carancho · Caracara · plegada** (fondo magenta)

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical,
FOLDED for walking on the ground.
Mount: a thick riveted olive back plate centered at 50 % across and 35 % down.
Folded shape: each wing is ONE solid, continuous, broad rectangular wing of 4 overlapping riveted
plates in worn olive and rust tones, swung back and down beside the body like a closed barn door: one
solid slab hanging almost straight down from its heavy hinge, the 4 square metal fingers at the
bottom, the strapped spare plate on the outside. The folded pack is no wider than about 1.3 times a
woman's shoulder width. A tubular roll bar arches above the plate like a crest, spoilers folded.
Propulsion: ONE large ducted-fan turbine with a protective metal cage stays fully visible: the top of
its round shroud above the plate and its exhaust below it, with a faint warm orange glow.
Colors: olive green (#7A8C3C and #6B7B3A), rust orange (#C0612B), dark brown (#8B4513), brass rivets.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid magenta (#FF00FF) everywhere, with no gradient, no
texture, no floor, no shadow and no particles; no magenta or pink anywhere on the pack.
```

**Shiden Kaminari v3, Mule Carancho v3 y Belle Époque v1 (2026-12-03).** La v3 de Kaminari aplica
los cuatro problemas de la v2 (sección 13). Mule Carancho v2 no llegó a probarse, pero tenía el mismo
problema que Kaminari: oliva y óxido sobre un traje oliva y óxido (`prompts-arte.md:284`). Belle
Époque, el ala de cabecera de Eleonora (8.2 y 8.3), tenía el mismo riesgo: crema y oro sobre un traje
crema y oro (`docs/design/roster-sr.md:439-440`). Las tres toman el color del dorso del ave y dejan
el de la escudería en los bordes y los acentos:

- **Shiden Kaminari:**
  - **Color:** gris pizarra, el dorso del peregrino. El amarillo queda en el borde de ataque, el
    rojo solo en las costuras y los canards, y el rayo pasa a crema, su acento de estela (sección 7).
  - **Forma:** la raíz baja desde la placa sin nada que suba (fuera los «cuernos») y termina en una
    sola punta, como el halcón (fuera las garras de murciélago).
  - **Propulsión:** el cohete sigue siendo uno, pero suma dos tomas que suben por encima de los
    hombros y deja la tobera bajo la cintura.
- **Mule Carancho:**
  - **Color:** acero pardo oscuro, el dorso del carancho, con parches desparejos de oliva y óxido.
    La mancha clara cerca de los dedos es la «ventana» blanca de sus primarias.
  - **Forma:** la jaula de la turbina asoma sobre los hombros.
- **Belle Époque:**
  - **Vitrales:** paneles opacos de esmalte entre marcos dorados, sin membrana (sección 2, punto 11).
  - **Color:** los vitrales van de chocolate en la raíz a crema en la punta, las dos formas del
    halcón de Eleonor.
  - **Placa de la raíz:** de acero liso y gastado, su origen.
  - **Plegada:** en la plegada, cada ala va atada con un nudo de marinera, su grieta.

Shiden Kaminari · Peregrina · abierta, v3 (fondo verde, 16:9):

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical left
and right along a vertical center axis. The wings are fully spread and fill about 90 % of the image
width. It reads at once as a fighter jet crossed with a peregrine falcon; never as an insect, a bat
or a demon.
Mount: a flat rounded dark grey back plate centered at 50 % across and 45 % down, with one short,
visible pivot arm on each side.
Wing shape: each wing is ONE solid, continuous, opaque wing with no gaps or holes, shaped like a
peregrine falcon's wing and a swept fighter-jet wing. The wing root is deep, as tall as the back
plate, and joins its side along its full height. The top edge of the root starts level with the top
of the plate and slopes DOWN and outward from there: nothing at the root points up, no spikes, no
horns beside the plate. A thick armored leading edge sweeps back from the root in one smooth curve
and ends in ONE single long, sharp, pointed tip like a scimitar, the way a falcon's wing ends; the
tip is not split, with no fingers and no claws. The trailing edge is broad near the body and
narrows smoothly toward the tip. Three large overlapping armor plates step down slightly from front
to back and show only as panel seams on the one surface; a bright bevel highlight along the leading
edge shows its thickness.
Second layer, closed: 2 small triangular canard fins on each side, folded flat along the leading edge
near the root, pointing outward and back, never up.
Propulsion: ONE large central rocket behind the plate. Two short air-intake scoops branch up from
it, one on each side of the center, and rise clearly above the top of the plate, high enough to show
above a woman's shoulders. The nozzle, a cone of overlapping petal-shaped metal flaps, slightly open
with a faint amber-orange glow, sits well below the plate, below waist height, ringed by a thin red
band.
Design language: a Japanese racing team; sharp triangles, clean fast lines; sporty and premium.
Colors: the wing surface is slate blue-grey (#5E6E7E) with darker slate (#3E4A56) shading, like a
peregrine falcon's back; a bright yellow (#F1C40F) leading edge along the whole front edge; a thin
racing-red (#C0392B) line along each panel seam, and red canards; one cream (#F6E7B8) zigzag
lightning mark near each tip; dark grey (#3A3F44) plate, pivot arms and hinges; amber-orange
(#E8892B) glow. The wings are mostly slate grey, never mostly red.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows, no motion blur.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers, no translucent parts. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid chroma-key green (#00FF00) everywhere, with no
gradient, no texture, no floor, no shadow and no particles; that green appears nowhere on the pack.
```

Shiden Kaminari · Peregrina · plegada, v3 (fondo verde, 1:1):

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical,
FOLDED for walking on the ground. It reads as a falcon with its wings folded, never as an insect, a
bat or a demon.
Mount: a flat rounded dark grey back plate centered at 50 % across and 35 % down, with one short,
visible pivot arm on each side.
Folded shape: each wing is ONE solid, continuous, opaque slate-grey wing with a thick yellow leading
edge on its outer side, folded back and down close along the back like a falcon's folded wing at
rest: one long tapering shape that starts at the top of the plate, never above it, and runs down
and slightly inward, so the two single sharp tips nearly meet below the hips in a slim V. The folded
pack is no wider than about 1.2 times a woman's shoulder width. The small red canard fins lie flat
along each wing's outer edge, pointing down.
Propulsion: ONE central rocket. Its two short intake scoops rise clearly ABOVE the top of the plate,
one on each side of the center, high enough to show above a woman's shoulders; its petal-shaped
nozzle sits closed below the plate, with a tiny warm amber glow.
Colors: slate blue-grey (#5E6E7E) with darker slate (#3E4A56) shading, yellow (#F1C40F) leading
edges, thin racing-red (#C0392B) seam lines and canards, one cream (#F6E7B8) zigzag lightning mark
per wing, dark grey (#3A3F44) plate and hinges.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers, no translucent parts. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid chroma-key green (#00FF00) everywhere, with no
gradient, no texture, no floor, no shadow and no particles; that green appears nowhere on the pack.
```

Mule Carancho · Caracara · abierta, v3 (fondo magenta, 16:9):

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical left
and right along a vertical center axis. The wings are spread wide and fill about 85 % of the image
width. It reads at once as a rally car's rear wing crossed with a caracara's broad wing; never as an
insect or a bat.
Mount: a thick riveted dark steel back plate centered at 50 % across and 45 % down, with one heavy,
visible pivot arm on each side.
Wing shape: each wing is ONE solid, continuous, opaque, broad rectangular wing with no gaps or holes,
like a rally spoiler or an open barn door: the wing root is as tall as the whole back plate and
joins it along its full height with a heavy hinge, and the wing stays nearly as deep as the root all
the way out. It is built from 4 big riveted metal plates that overlap like roof tiles into the one
surface, with brass rivets along the seams and a few neat welded repair seams. Only at the outer end
does the wing split into exactly 4 short, square-ended metal fingers, like a caracara's wingtip. On
each wing, 1 extra spare plate is strapped across the surface with two brown canvas straps and
buckles.
Second layer, closed: one tubular roll bar arching above the plate like a bird's crest, with 2 small
flat spoilers folded down against it.
Propulsion: ONE large ducted-fan turbine behind the plate, inside a round shroud with a protective
metal cage over its front. The caged top of the shroud rises clearly above the top of the plate,
high enough to show above a woman's shoulders; its exhaust pipe sits below the plate, below waist
height, with a warm orange glow inside.
Design language: a scrapyard rally workshop; rugged, patched and reliable; scratched paint; no gears,
no loose cables.
Colors: the wing is mostly dark weathered brown steel (#4A3B30) with lighter worn edges, like a
caracara's dark back; the 4 plates are mismatched salvaged parts: one faded olive (#6B7B3A), one
rust orange (#C0612B), two dark brown steel; a pale cream-white (#EDE3CF) band across each wing just
before the fingers, like the pale patch in a caracara's wingtip; bare steel (#9AA3A8) leading edge;
the strapped spare plate is faded olive; dark brown (#8B4513) straps, brass rivets, warm orange
(#E67E22) glow. The wings are mostly dark brown, never mostly olive green.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows, no motion blur.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid magenta (#FF00FF) everywhere, with no gradient, no
texture, no floor, no shadow and no particles; no magenta or pink anywhere on the pack.
```

Mule Carancho · Caracara · plegada, v3 (fondo magenta, 1:1):

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical,
FOLDED for walking on the ground. It reads as a sturdy folded wing pack, never as an insect.
Mount: a thick riveted dark steel back plate centered at 50 % across and 35 % down, with one heavy,
visible pivot arm on each side.
Folded shape: each wing is ONE solid, continuous, broad rectangular wing of 4 overlapping riveted
plates, swung back and down beside the body like a closed barn door: one solid slab hanging almost
straight down from its heavy hinge, the pale cream-white band and the 4 square metal fingers at the
bottom, the strapped spare plate on the outside. The folded pack is no wider than about 1.3 times a
woman's shoulder width. A tubular roll bar arches above the plate like a crest, spoilers folded.
Propulsion: ONE large ducted-fan turbine with a protective metal cage stays fully visible: the caged
top of its round shroud stands clearly ABOVE the top of the plate, high enough to show above a
woman's shoulders, and its exhaust sits below the plate, with a faint warm orange glow.
Colors: mostly dark weathered brown steel (#4A3B30) with mismatched faded olive (#6B7B3A) and rust
orange (#C0612B) plates, a pale cream-white (#EDE3CF) band before the fingers, bare steel (#9AA3A8)
edges, dark brown (#8B4513) straps, brass rivets.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid magenta (#FF00FF) everywhere, with no gradient, no
texture, no floor, no shadow and no particles; no magenta or pink anywhere on the pack.
```

Belle Époque · Eleonora · abierta, v1 (fondo verde, 16:9):

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical left
and right along a vertical center axis. The wings are fully spread, very long and slender, and fill
about 95 % of the image width. It reads at once as an elegant sailplane crossed with a long-winged
falcon; never as an insect, a butterfly or an angel.
Mount: a flat rounded back plate centered at 50 % across and 45 % down, with one slim, visible pivot
arm on each side. The plate itself is plain, flat, scuffed and unpainted bare steel with a few old
rivets, like a worn training part: the only plain, humble piece in an otherwise refined design.
Wing shape: each wing is ONE solid, continuous, opaque wing with no gaps or holes, long like a
sailplane's, in the shape of a long crescent with an elegant art-nouveau whiplash curve: the leading
edge rises gently from the root, dips once in a soft S-curve and sweeps out to ONE single long, sharp,
pointed tip, like a falcon's. The wing root is deep, about two thirds of the plate's height, and
joins its side along its full depth. The surface is divided into exactly 4 large opaque enamel panes,
separated by raised gold frame lines that follow the curve of the wing, like a stained-glass window
seen in daylight with no light behind it; minimal filigree only along the frame lines.
Propulsion: TWO ornate gold lantern emitters, one on each side, on the pivot arms beside where a
woman's hips would be, below the plate and below waist height, each with an ornamental gold ring and
a soft warm gold glow. Above them, one small gold ring intake on top of each pivot arm rises clearly
above the top of the plate, high enough to show above a woman's shoulders.
Design language: a French luxury atelier; art nouveau curves, gold frames, calm and graceful; no
gears, no cables.
Colors: the panes shade from deep chocolate brown (#3B2A24) at the root to warm cream (#F5F0E1) at
the tip, like the dark and light forms of Eleonora's falcon; gold (#C9A227) frame lines and leading
edge; bare scuffed steel (#8E9499) back plate; soft gold (#E8C35A) glow.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows, no motion blur.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers, no translucent parts, no membranes, no glowing glass. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid chroma-key green (#00FF00) everywhere, with no
gradient, no texture, no floor, no shadow and no particles; that green appears nowhere on the pack.
```

Belle Époque · Eleonora · plegada, v1 (fondo verde, 1:1):

```text
A mechanical racing wing pack, shown alone, in strict front view, perfectly mirror-symmetrical,
FOLDED for walking on the ground. It reads as an elegant folded sailplane wing, never as an insect.
Mount: a flat rounded back plate of plain, scuffed, unpainted bare steel with a few old rivets,
centered at 50 % across and 35 % down, with one slim, visible pivot arm on each side.
Folded shape: each long wing is ONE solid, continuous, opaque wing folded in three sections like a
carpenter's folding ruler, the sections stacked flat on each other so the folded wing stands upright
beside the back as one slim, tall panel; its top is level with the top of the plate and its single
sharp cream tip points down at the bottom. Its visible face shows the gold frame lines and the
chocolate-to-cream enamel panes. Each folded wing is tied to its pivot arm with a short piece of thin
navy rope in one neat sailor's knot. The folded pack is no wider than about 1.2 times a woman's
shoulder width.
Propulsion: TWO ornate gold lanterns below the plate, one on each side, below waist height, with a
faint warm gold glow; one small gold ring intake on each pivot arm stands clearly ABOVE the top of
the plate, high enough to show above a woman's shoulders.
Colors: deep chocolate brown (#3B2A24) to warm cream (#F5F0E1) panes, gold (#C9A227) frames, bare
scuffed steel (#8E9499) plate, navy (#1B2A49) rope, soft gold (#E8C35A) glow.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows.
Only the wing pack: no person, no body, no straps across a chest, no digits, letters, logos or text,
no feathers, no translucent parts, no membranes, no glowing glass. Perfectly mirror-symmetrical.
The background is a perfectly flat, uniform, solid chroma-key green (#00FF00) everywhere, with no
gradient, no texture, no floor, no shadow and no particles; that green appears nowhere on the pack.
```

Correcciones típicas (una por edición, terminando con «Keep everything else exactly the same»):

- «Fill the gaps between the parts of each wing so it becomes one solid surface.»
- «The left wing has 2 tips; make it exactly 3, like the right wing.»
- «Make each wing root as tall as the back plate.»
- «Mirror the right half onto the left half.» (si no sale, se espeja al editar)

### 10.7 Unir la Falconess y su ala con Gemini (dueño, 2026-12-03)

Pegar el ala detrás no alcanza: cada pose da otro perfil (hombros girados, un brazo levantado) y el
ala tiene que seguirlo. Para el splash del menú, Gemini une las dos imágenes:

1. **Imagen 1:** el splash de la Falconess, sobre verde, tal como salió.
2. **Imagen 2:** su ala de cabecera plegada, sobre verde.

La Falconess queda igual al 100 % y el ala al 90 %. El 10 % restante es solo el ajuste a la pose:
inclinación, perspectiva, tamaño, qué tapa el cuerpo.

**Después de Gemini, el recorte vuelve a poner la Falconess original encima.** Gemini redibuja toda
la imagen y nunca deja un personaje idéntico píxel a píxel. Si la figura quedó en el mismo lugar,
se alinea con la original y se pega encima, y de Gemini queda solo el ala. Así la Falconess es de
verdad la del 100 %.

Esto vale para el ala de cabecera en el splash. Los demás bastidores siguen como capa (sección 11).

```text
I am attaching two images.
IMAGE 1 is an anime racer standing on a flat green background: the CHARACTER.
IMAGE 2 is a folded mechanical wing pack on a flat green background: the WINGS.
Mount the WINGS on the CHARACTER's back, as if she is wearing them, and return one single image.

THE CHARACTER STAYS 100 % IDENTICAL. Same pose, face, expression, eyes, hair, outfit, colors, line
art, proportions and size, in exactly the same position in the frame, on the same canvas size and
aspect ratio as IMAGE 1. Do not redraw, retouch, restyle, recolor, crop, move or resize her. Every
part of her that is visible in IMAGE 1 stays visible and unchanged.

THE WINGS STAY 90 % THE SAME. Keep their design, shapes, number of parts, colors, markings, back
plate, thruster and line style exactly as in IMAGE 2. The remaining 10 % is the only change
allowed, and only to make them sit naturally on her pose:
- tilt, rotate and adjust the perspective of each wing to follow the angle of her shoulders and
  torso; the left and right wing may differ slightly, because her pose is not symmetrical;
- scale them so the folded pack is about 1.3 times her shoulder width, with the back plate hidden
  behind her upper back, between her shoulder blades;
- the wings are BEHIND her: her body, arms, hands, hair, clothes and anything she holds stay in
  front and overlap the wings; any part of the wings behind her is hidden;
- the top of the thruster may show above her shoulders, behind her neck;
- light the wings with the same flat, even light as the character.
The wings never cover her face, her hands or her hips. Add nothing else: no new straps, no
harness across her chest, no effects, no shadows.

The background stays a perfectly flat, uniform, solid chroma-key green (#00FF00) everywhere, with
no gradient, no floor, no shadow and no particles.
```

Si algo se mueve, una edición puntual: «Her face/hands changed: restore them exactly as in IMAGE 1.
Keep everything else exactly the same.»

## 11. Cómo entra al juego (aprobado por el dueño, 2026-12-02)

**Lo que se ve es lo que se equipa.** Las alas pasan a ser una capa aparte: el splash muestra el
bastidor equipado, y por eso el arte de alas es modular y barato (pilar 1).

1. **Splash sin alas para las diez Falconess.** Las cinco del lanzamiento ya lo tienen en el juego
   (PR #105, originales en `docs/design/arte/splash/`); faltan Lanaria, Primilla, Chimanga, Azora y
   Mixta.
2. **Arte por bastidor** en `apps/web/src/mobile/art/frames/<frameId>-{plegada,abierta}.webp`, con su
   centro de montaje.
3. **`art.ts` suma a cada Falconess su punto de montaje** (`mount: {x, y, scale}`), medido sobre la
   placa dorsal de su splash. El ala se dibuja detrás del splash, en ese punto.
4. **Dónde va cada estado:**
   - el menú de la semana usa la plegada del bastidor equipado;
   - el gacha, el taller y la ficha del bastidor usan la abierta;
   - la carrera, más adelante, usa los estados de la sección 5 a partir del registro.
5. **Orden de trabajo:**
   1. las alas de Kōryū (Shiden Kaminari, Shiden, Hayate), para probar la gramática con el
      fabricante y las tres rarezas a la vez;
   2. el montaje en capa con Peregrina;
   3. después, fabricante por fabricante.

Cada paso de código va en su propia rama y su PR, con prueba (CLAUDE.md, flujo de trabajo).

## 12. Riesgos

| Riesgo                  | Cómo se ve                                                                                                     | Solución                                                     |
| ----------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Genérico                | placas iguales con luz en el borde, sin jerarquía, propulsión invisible                                        | progresión de tamaños, silueta del ave, propulsión que asoma |
| «Hecho por IA»          | engranajes y cables por todos lados, uniones derretidas, distinta cantidad de placas a cada lado, neón en todo | inventario cerrado y bisagras visibles; editar, no regenerar |
| Copiado                 | combinaciones de firma de otras obras                                                                          | sección 2, punto 10                                          |
| Sexualización indirecta | un arnés que enmarca el pecho o la cadera                                                                      | arnés de parapente (sección 6)                               |
| Ilegible en el celular  | detalle fino que desaparece                                                                                    | prueba de miniatura (sección 9)                              |
| Promete reglas          | una firma que parece una mecánica                                                                              | sección 2, punto 9                                           |

## 13. Bitácora

- **2026-12-02 (dueño).** Las alas no van con el personaje: v7.5, ala aparte sobre verde
  (`prompts-arte.md:326-370`).
- **2026-12-02 (dueño).** Las alas se rediseñan con más personalidad, espectáculo y física de anime
  exagerada. Al menos un método de propulsión: 1 grande, 2 chicos o 3 más chicos.
- **2026-12-02.** Investigación externa guardada en `docs/design/arte/investigacion-alas-2026-12.pdf`.
  Este documento la adapta a los bastidores del juego.
- **2026-12-02.** Se sacó la palabra «feather» de las fichas de Peregrina, Cernícala y Caracara
  (sección 10.3).
- **2026-12-02 (dueño).** Decidido:
  - el splash muestra el ala del bastidor equipado, como capa aparte (sección 11);
  - se crean los cuatro bastidores SR nuevos (8.2);
  - en el menú, el ala va plegada;
  - el color de la estela es de la Falconess: escudería para las SR, colores propios para las SSR
    (sección 7);
  - quedan los nombres Shiden y Hayate.
- **2026-12-02.** Prompts de las alas de las tres SSR (10.6).
- **2026-12-02 (dueño).** La v1 de las tres alas salió con muchas varillas angostas separadas, y en
  negro se leía como erizo, libélula o peine. Nueva regla: un ala de una pieza (sección 2, punto
  11), y prompts v2 en 10.6.
- **2026-12-02.** Shiden Kaminari v2 (abierta y plegada), montada detrás del splash de Peregrina
  (prueba, sin entrar al juego). Ya se lee como ave o avión, no como insecto. Quedan cuatro
  problemas:
  - **Rojo sobre rojo:** el ala se funde con el traje. Repintada a gris pizarra (el dorso del
    halcón peregrino y el color de su pelo) se separa del cuerpo, y el amarillo del borde resalta.
  - **Cuernos arriba de la raíz:** las dos puntas que suben a los lados de la cara se leen como
    alas de demonio.
  - **Tres puntas como garras:** la punta del ala se lee como la de un murciélago. El halcón tiene
    una sola punta afilada; los dedos son de las rapaces de ala ancha (carancho).
  - **El propulsor central queda tapado** por el cuerpo en el splash. Las tomas tienen que asomar
    sobre los hombros.
- **2026-12-03 (dueño).** El ala de cabecera se une al splash con Gemini (10.7), para que siga la
  pose; el recorte vuelve a pegar encima a la Falconess original.
- **2026-12-03 (dueño).** Nimbus Vigil v2 «se ve muy básica»: se lee como dron, y en navy se
  funde con el traje de Cernícala. Prompts v3 en 10.6: blanco perla, quiebre de cernícalo, cola en
  abanico y retícula.
- **2026-12-03.** Prompts de Shiden Kaminari v3, Mule Carancho v3 y Belle Époque v1 (10.6): el
  ala toma el color del dorso del ave para no fundirse con el traje, una sola punta en los halcones
  y las tomas por encima de los hombros.
- **2026-12-05 (dueño).** Splash sin alas de las cinco de la demo (paso 1 de la sección 11):
  Peregrina, Cernícala y Eleonora reemplazan a las que tenían alas pegadas, Alcotana entra (recortada
  de verde con `recorte.py key`) y Caracara queda igual. Los originales, con el nombre de cada una,
  están en `docs/design/arte/splash/`. El encuadre de cada splash (`fy`, `cx`, `fx`) se volvió a
  medir en `apps/web/src/mobile/art.ts`.
- **2026-12-30 (dueño).** Cada Falconess tiene su picada: Peregrina, un rayo ámbar grueso en zigzag;
  Caracara, una recta verde; Cernícala, dos líneas celestes finas que doblan en ángulo. La forma de
  la estela pasa a ser de la Falconess en la picada (sección 7) y los colores de Caracara y Cernícala
  cambian. Aprobadas en movimiento el 2026-12-31.
- **2026-12-31.** En la picada la propulsión va a fondo (sección 5): es lo que muestran las picadas
  aprobadas. Antes decía «apagada o mínima», por el vuelo del halcón.

## 14. Decisiones pendientes del dueño

Ninguna por ahora: las cinco del 2026-12-02 están en la bitácora.
