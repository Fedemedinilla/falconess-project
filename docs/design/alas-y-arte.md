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

| Rareza | Capas                                                | Acabado                          | Piezas por ala             |
| ------ | ---------------------------------------------------- | -------------------------------- | -------------------------- |
| R      | una                                                  | pintura gastada, piezas de serie | 3                          |
| SR     | una                                                  | limpio, de fábrica               | 4 a 6                      |
| SSR    | **segunda capa** que solo se despliega en el impulso | detalle de marca y luz propia    | 5 a 7, más la segunda capa |

La segunda capa es la jerarquía visual del gacha: con el impulso, una SSR «crece» en pantalla.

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
| Picada              | `diveStart`         | repliegue en flecha o delta, como el halcón             | apagada o mínima            | líneas de velocidad, cono de vapor, partículas estiradas                                    |
| Impulso             | `boostMode`         | semiabierta en flecha; la SSR despliega su segunda capa | al máximo                   | cuadro blanco, anillo de choque, estela gruesa, cámara que sigue (Itano)                    |
| Aterrizaje          | `touchdown`         | abierta y empinada, aerofrenos arriba                   | contraempuje, toberas abajo | polvo radial, chispas en los patines, vapor que se disipa                                   |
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

- **Una estela por chorro.** Un propulsor deja una cinta, dos dejan dos líneas paralelas y tres
  dejan tres hilos trenzados. La cuenta del ala se ve en el aire.
- **El color es de la Falconess (dueño, 2026-12-02).** Una SR lleva los colores de la escudería
  que representa, como hoy en la carrera (`apps/web/src/mobile/RunView.tsx:709-716`). Una SSR
  tiene colores propios (tabla de abajo). Cambiar de bastidor no cambia el color.
- **La forma de la estela es del bastidor:** la cantidad de chorros y la textura de su fabricante
  (4.1). Peregrina con Hayate deja dos líneas paralelas, pero con sus colores.
- **Regla:** dos bastidores del mismo fabricante no repiten la combinación «cantidad de chorros +
  textura». La firma suma un acento propio (4.4).

| SSR       | Color principal                               | Acento                                    | Por qué                                                |
| --------- | --------------------------------------------- | ----------------------------------------- | ------------------------------------------------------ |
| Peregrina | ámbar anaranjado #E8892B (sus ojos)           | rayo crema claro #F6E7B8 (su mecha rubia) | se separa del rojo de Kōryū, que es el de Lanaria      |
| Cernícala | verde azulado #1FA4A8 (sus ojos)              | rufo #B8612E (su pelo)                    | se separa del cian de Altair, que es el de Primilla    |
| Caracara  | rojo anaranjado #E0552B (la marca de su cara) | ámbar dorado #D9922B (sus ojos)           | se separa del pardo de Boneyard, que es el de Chimanga |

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

La columna «Estela» da la forma; el color es de quien lo lleva (sección 7).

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
Each wing has exactly [K] rigid [SHAPE] blade panels, numbered 1 to [K] from top to bottom, the longest
at the top, each joined to the next by a visible hinge, and each with a place to fold into.
Silhouette: [SILHOUETTE]. Manufacturer design language: [LANGUAGE].
Colors: [PRIMARY] and [SECONDARY]; thruster glow [GLOW].
[SSR ONLY: a second layer of [PIECES], folded flat at the root, visible but closed.]
Clean cel-shaded anime illustration, crisp fine line art, flat even lighting, no cast shadows,
on a perfectly flat, uniform, solid [GREEN #00FF00 / MAGENTA #FF00FF] background.
```

### 10.3 Reglas prácticas

- **Simetría:** se pide con el eje nombrado. Si igual sale desigual, se conserva la mejor mitad y se
  espeja al editar.
- **Conteo de piezas:** se dan por lado, numeradas y con la progresión de tamaños, y se revisa a
  ojo. Si falla, una edición puntual: «the left wing has 6 panels; make it 5 and keep everything
  else exactly the same». No se regenera.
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

1. Es simétrica y tiene la cantidad de piezas pedida por lado.
2. La propulsión asoma: tomas arriba de los hombros, toberas abajo de la cintura.
3. Tiene bisagras y un brazo-pivote visibles; cada pieza tiene dónde plegarse.
4. No hay plumas, ni texto, ni números (salvo los de serie de Steinhaus), ni cuerpo.
5. El fondo es plano y del color pedido.
6. Pasa la prueba de miniatura contra las otras alas de su fabricante.

### 10.6 Prompts de las alas de las tres SSR (2026-12-02)

Seis imágenes: abierta y plegada de Shiden Kaminari, Nimbus Vigil y Mule Carancho. Cada prompt va
solo, sin imagen de referencia, en un chat nuevo. El colchón de abajo (`BASE`) es igual en los seis:
se pega al final de cada uno.

```text
BASE (paste at the end of every wing prompt):
The numbers are only for counting: do not draw any digits, letters, logos or text anywhere.
Clean cel-shaded anime illustration for a mobile game, crisp fine even line art, vivid matte colors,
crisp shadow edges with soft gradients on top, flat even lighting, no cast shadows, no motion blur.
No person, no body, no head, no arms, no straps across a chest: only the wing pack and its harness
mount. No feathers of any kind: every surface is rigid metal or composite, or a taut membrane where
stated. Perfectly mirror-symmetrical: the left half is an exact mirror of the right half.
The background is a perfectly flat, uniform, solid [BACKGROUND] everywhere, with no gradient, no
texture, no floor, no horizon, no shadow, no particles and no bokeh; that color appears nowhere on
the wing pack.
```

**Shiden Kaminari · Peregrina · abierta** (16:9, o 2:1 si Gemini lo ofrece; fondo verde)

```text
A mechanical racing wing pack, shown alone, in strict front orthographic view, perfectly
mirror-symmetrical left and right along a vertical center axis. The wings are fully spread in cruise
and fill about 90 % of the image width.
Mount: a flat rounded dark grey back plate, about one eighth of the full span wide, centered at 50 %
across and 45 % down, with one thick visible pivot arm on each side where each wing joins it.
Propulsion: ONE large central rocket thruster behind the plate. Its round air intake rises above the
top of the plate (above shoulder height), and its nozzle sits below the plate (below waist height):
a cone of overlapping petal-shaped metal flaps, slightly open, with a faint amber-orange glow inside.
Each wing has exactly 7 rigid, long, narrow blade panels, numbered 1 to 7 from top to bottom. Blade 1
is the longest and each blade below is a little shorter, so together they form a sharp crescent swept
far back like a scimitar, the sharpest wing in the game, like a peregrine falcon's long pointed wing.
Each blade is joined to the next at the root by a visible hinge, so the blades could fan closed.
Second layer, closed: 2 small triangular canard fins on each side at the wing root, folded flat
against the first blade.
Design language: a Japanese racing team; sharp triangles, long thin blades, clean lines; a bright
yellow leading edge along the top edge of every blade, and a small yellow zigzag lightning mark near
each blade tip.
Colors: racing red (#C0392B) blades, yellow (#F1C40F) leading edges and lightning marks, dark grey
(#3A3F44) hinges, pivot arms and plate; amber-orange (#E8892B) thruster glow.
[BASE, with BACKGROUND = chroma-key green (#00FF00)]
```

**Shiden Kaminari · Peregrina · plegada** (1:1; fondo verde)

```text
The same mechanical racing wing pack, shown alone, in strict front orthographic view, perfectly
mirror-symmetrical, now FOLDED for walking on the ground.
Mount: the flat rounded dark grey back plate, centered at 50 % across and 35 % down, with one pivot
arm on each side.
Folded shape: on each side the 7 red blades are stacked tightly on top of one another and swept down
and back into a compact delta that hugs the back; the folded pack is no wider than about 1.3 times a
woman's shoulder width and nothing rises above the top of the plate except the rocket's round
intake. The yellow leading edges show as thin stripes along the stack; the 2 canard fins lie flat at
the root.
Propulsion: the one central rocket, its round intake above the plate and its petal-shaped nozzle
closed below it, with only a tiny warm glow.
Colors: racing red (#C0392B), yellow (#F1C40F) edges, dark grey (#3A3F44) hinges and plate.
[BASE, with BACKGROUND = chroma-key green (#00FF00)]
```

**Nimbus Vigil · Cernícala · abierta** (16:9, o 2:1; fondo magenta)

```text
A mechanical racing wing pack, shown alone, in strict front orthographic view, perfectly
mirror-symmetrical left and right along a vertical center axis. The wings are spread straight out
like a sailplane's, with a slight upward angle, and fill about 90 % of the image width.
Mount: a flat rounded deep navy back plate with white edges, about one eighth of the full span wide,
centered at 50 % across and 45 % down, with one visible pivot arm on each side.
Propulsion: TWO ion thrusters, one on each side of the plate. Each has a thin glowing ring intake
that rises above the top of the plate (above shoulder height), and a flat rectangular nozzle below
the plate (beside the hips) on a swivel joint, turned to point straight down; a cold, smokeless teal
glow.
Each wing has exactly 3 long, slender, straight panels, numbered 1 to 3 from top to bottom, panel 1
the longest. Each panel is a thin navy frame holding a taut translucent navy membrane, with thin cyan
light lines along it and a white trailing-edge flap. The panels join at the root with visible hinges,
and each wing has a visible fold hinge halfway along its length. At each wingtip, a small round lens.
Second layer, closed: below the plate, a tail fan of 4 narrow slats, folded together into one slat
pointing straight down.
Design language: precise aerospace engineering; long glider lines, minimal movement, calm and exact;
no gears, no cables.
Colors: deep navy (#1B2A49) frames, translucent navy membranes, white (#E8EEF2) edges, cyan (#2EC4F1)
light lines, teal (#1FA4A8) thruster glow and lenses.
[BASE, with BACKGROUND = magenta (#FF00FF)]
```

**Nimbus Vigil · Cernícala · plegada** (1:1; fondo magenta)

```text
The same mechanical racing wing pack, shown alone, in strict front orthographic view, perfectly
mirror-symmetrical, now FOLDED for walking on the ground.
Mount: the flat rounded deep navy back plate, centered at 50 % across and 35 % down, with one pivot
arm on each side.
Folded shape: each wing is folded in half at its middle hinge, the outer half folded down behind the
inner half, and the folded wing stands upright along the side of the back like a narrow closed
panel; the folded pack is no wider than about 1.3 times a woman's shoulder width and its top is level
with the top of the plate. The 3 panels and their cyan lines show as a slim stack. The tail fan is
closed into one slat pointing down.
Propulsion: the two ion thrusters, ring intakes above the plate and flat nozzles below it pointing
down, with only a faint teal glow.
Colors: deep navy (#1B2A49), translucent navy membranes, white (#E8EEF2) edges, cyan (#2EC4F1) lines.
[BASE, with BACKGROUND = magenta (#FF00FF)]
```

**Mule Carancho · Caracara · abierta** (16:9, o 2:1; fondo magenta)

```text
A mechanical racing wing pack, shown alone, in strict front orthographic view, perfectly
mirror-symmetrical left and right along a vertical center axis. The wings are spread wide and fill
about 85 % of the image width; they are broad and rectangular, like a rally car's rear wing or a pair
of open barn doors.
Mount: a thick riveted olive back plate, about one seventh of the full span wide, centered at 50 %
across and 45 % down, with one heavy visible pivot arm on each side.
Propulsion: ONE large ducted-fan turbine behind the plate, inside a round shroud with a protective
metal cage of bars over its front; the top of the shroud rises above the top of the plate (above
shoulder height) and its exhaust pipe sits below the plate (below waist height), with a warm orange
glow inside.
Each wing has exactly 4 big, wide, rectangular metal plates, numbered 1 to 4 from top to bottom,
plate 1 the longest; each plate is a different worn tone of olive green or rust, with brass rivets,
and they join at the root with visible hinges. The outer end of each wing is split into four short,
rigid, square-ended metal fingers. On each wing, 1 extra spare plate is strapped across the plates
with two canvas straps and buckles.
Second layer, closed: a tubular roll bar that arches above the mount like a crest, with 2 small flat
spoilers folded down against it.
Design language: a scrapyard rally workshop; rugged, patched and reliable; scratched paint, a few
neat welded repair seams; no gears, no loose cables.
Colors: olive green (#7A8C3C and #6B7B3A), rust orange (#C0612B), dark brown (#8B4513) straps and
pivot arms, brass rivets, warm orange (#E67E22) turbine glow.
[BASE, with BACKGROUND = magenta (#FF00FF)]
```

**Mule Carancho · Caracara · plegada** (1:1; fondo magenta)

```text
The same mechanical racing wing pack, shown alone, in strict front orthographic view, perfectly
mirror-symmetrical, now FOLDED for walking on the ground.
Mount: the thick riveted olive back plate, centered at 50 % across and 35 % down, with one heavy
pivot arm on each side.
Folded shape: each wing swings back and down beside the body like a closed barn door: the 4 plates
stacked flat and hanging almost straight down from the pivot arm, the metal fingers at the bottom,
the strapped spare plate on the outside. The folded pack is no wider than about 1.3 times a woman's
shoulder width. The roll bar crest arches above the plate, spoilers folded.
Propulsion: the big caged turbine stays fully visible: the top of its shroud above the plate and
its exhaust below it, with only a faint warm glow.
Colors: olive green (#7A8C3C and #6B7B3A), rust orange (#C0612B), dark brown (#8B4513), brass rivets.
[BASE, with BACKGROUND = magenta (#FF00FF)]
```

Correcciones típicas (una por edición, terminando con «Keep everything else exactly the same»):

- «The left wing has 6 blades; make it exactly 7, like the right wing.»
- «Remove the digits drawn on the panels.»
- «Make the thruster intake rise clearly above the top of the back plate.»
- «Mirror the right half onto the left half.» (si no sale, se espeja al editar)

## 11. Cómo entra al juego (aprobado por el dueño, 2026-12-02)

**Lo que se ve es lo que se equipa.** Las alas pasan a ser una capa aparte: el splash muestra el
bastidor equipado, y por eso el arte de alas es modular y barato (pilar 1).

1. **Splash sin alas para las diez Falconess.** Las SSR ya lo tienen (PR #53). Eleonora tiene las
   alas pegadas en su imagen (`apps/web/src/mobile/art/eleonora-splash.webp`): hay que volver a
   recortarla sin alas a partir de su original.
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

## 14. Decisiones pendientes del dueño

Ninguna por ahora: las cinco del 2026-12-02 están en la bitácora.
