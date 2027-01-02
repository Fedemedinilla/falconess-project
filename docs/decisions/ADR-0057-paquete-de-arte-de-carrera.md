# ADR-0057: El arte de carrera se hace en un repo privado y entra al juego sellado

- Estado: propuesto; se acepta con el merge de su PR. El repo privado ya lo aprobó el dueño (card del 2026-12-30).
- Fecha: 2026-12-30
- Alcance: dónde vive cada archivo de arte, qué puede entrar a este repo y qué controla la CI.
- Relacionadas: ADR-0056 (la vista), `docs/design/carrera-grafica.md`, `docs/design/alas-y-arte.md`.

## Contexto

El arte de la carrera sale casi todo de scripts, con muchas pruebas que se descartan. Este repo es público, y tres cosas no
van acá:

- los scripts que usan la API de Blender, que si se publican piden una licencia compatible con la GPL;
- los borradores rechazados, que quedarían para siempre en la historia;
- los sonidos comprados sueltos, que ElevenLabs no deja redistribuir.

## Decisión

1. **Dos repos.**

   | Fábrica (privado)                                               | Juego (este repo)                                        |
   | --------------------------------------------------------------- | -------------------------------------------------------- |
   | Scripts, originales, pedidos, gastos, borradores y aprobaciones | Atlas aprobados, su JSON, el código que dibuja y pruebas |

2. **Solo entra lo aprobado, con su huella.** Cada archivo aprobado tiene su SHA-256 en el manifiesto. Si cambia un byte,
   pierde el sello y necesita otra aprobación del dueño.
3. **Un JSON por atlas,** con los cuadros de cada pose, el ancla del pie, los puntos de unión de la cabeza y del ala y las
   paletas. Su esquema vive en `packages/schema`, que es la única definición de datos (`CLAUDE.md:12`), y se valida al
   compilar. `packages/sim` no lo lee. El PR que lo agrega (el 3 del plan) lleva la etiqueta `balance`: corre las barandas
   completas aunque no cambie ningún número.
4. **Los ids son los del juego.** Un ala se busca por el id de su bastidor y una rival se pinta con la paleta de su
   fabricante. Si falta un ala, se dibuja la silueta de su gesto y la carrera sigue.
5. **Se importa, no se pide.** Los archivos van en `apps/web/src/race/` y los importa Vite, nunca en `apps/web/public`: el
   archivo único se compila sin esa carpeta (`apps/web/vite.config.ts:26`) y nada se carga después (ADR-0056).
6. **Lo provisorio no se publica.** El arte de los PR 3 a 8 del plan y la prueba de Caracara llevan `provisional: true`. Una
   página pública no los puede contener, tampoco `/gm/`: las dos se publican con cada merge que toca la web
   (`.github/workflows/demo.yml:12-19`). Se ven en una página privada.
7. **La procedencia queda escrita:** método, herramienta con su versión, fecha, licencia y aprobación de cada pieza.

## Pesos

La página de un archivo tiene un tope de 16 MiB, que son 16,78 MB (`apps/web/scripts/artifact.ts:12`), y pesaba 12,40 MB en
`b840608`. Un archivo incrustado ocupa un tercio más.

| Destino                                     | Tope    |
| ------------------------------------------- | ------- |
| Arte de carrera de la Demo                  | 1,2 MB  |
| Arte de carrera final                       | 1,8 MB  |
| Splash y chibi de las cinco que faltan      | 0,55 MB |
| Sonidos (0,35 MB) y reserva (0,2 MB)        | 0,55 MB |
| Aviso de la CI para la página de un archivo | 15,5 MB |

**Con todos los topes llenos casi no queda lugar.** La cuenta, en MB dentro de la página:

| Qué                                           | MB    | Suma  |
| --------------------------------------------- | ----- | ----- |
| Página de hoy                                 | 12,40 | 12,40 |
| Pixi                                          | 0,40  | 12,80 |
| Demo sola (1,2)                               | 1,60  | 14,40 |
| En lugar de la Demo, el arte final (1,8)      | 2,40  | 15,20 |
| Splash y chibi de las cinco que faltan (0,55) | 0,73  | 15,93 |
| Sonidos (0,35) y reserva (0,2)                | 0,73  | 16,67 |

La Demo entra. El final entero entra por 0,11 MB y pasa el aviso de 15,5: para quedar debajo, los archivos nuevos tienen que sumar
2,0 MB y no 2,9. El aviso no frena el PR; lo que frena es el tope de 16 MiB.

Qué cede, en este orden, como propuesta: la reserva, las figuras de corte (la primera cuenta del arte final ya daba unos 2 MB y
había que achicarlas) y los splash de las cinco que faltan, que quedarían solo en GitHub Pages. Los topes finales los elige el
dueño en E6, con los pesos reales. Hasta entonces manda el tope de la Demo.

## Qué controla la CI de este repo

Frena el PR si:

- la huella de un archivo no es la del manifiesto, o hay un atlas sin manifiesto;
- falta un ancla, un cuadro se sale del atlas o una paleta pasa de 128 colores (eran 63 hasta la nota del 2027-01-01);
- un ala o un evento de las carreras de la Demo no tiene su clip;
- el paquete pasa su tope;
- hay arte provisorio en lo que se publica.

La CI no corre Blender ni llama a un servicio de imágenes. Los controles de dibujo (contorno, píxeles sueltos, pie quieto,
bucle que cierra) corren en la fábrica, antes de que la pieza llegue al dueño.

## Consecuencias

- Para rehacer un atlas hace falta la fábrica: desde este repo solo se lo puede usar.
- Cada tanda de arte son dos pasos: la aprobación en la fábrica y un PR acá.
- Las capturas del juego de referencia no entran a ninguno de los dos repos ni a los pedidos de imágenes.
- `docs/design/arte/` sigue como está. Lo que ya es público no se mueve.

## Alternativas descartadas

- **Todo en este repo, en `tools/art`:** publica los scripts de Blender y los borradores.
- **Solo los archivos finales, sin sello:** nadie podría saber si lo que se ve es lo que se aprobó.
- **Hornear en la CI:** el paquete de Blender para Python pesa 428 MB y la imagen podría cambiar con la versión.

## Nota del 2026-12-31: el contrato del paquete

El dueño aprobó el plan de cómo entra el arte al juego (card del 2026-12-31). Donde esta nota y lo de arriba difieren, vale esta
nota. El esquema es `packages/schema/src/race-art.ts`, y el paquete está en `apps/web/src/race/art/demo/`, copiado byte por byte de
la fábrica.

**Qué cambia**

- **Un paquete y no un JSON por atlas** (puntos 2 y 3). Son cuatro archivos: `runners.webp` y `scenery.webp`, `sheets.json` con los
  cuadros y los colores, y `manifest.json` con la huella, los bytes, la procedencia y el estado de cada pieza.
- **Las láminas son índices.** Cada WebP va sin pérdida y en gris: el gris es el número de color en la paleta y el 0 es
  transparente. Así una rival cambia de colores sin otro dibujo.
- **El aspecto vive en el paquete.** `looks` dice con qué cuerpo, ala, forma de correr, picada y fuego va cada Falconess. Ningún
  esquema del juego cambió. `packages/content`, `packages/sim` y las partidas no se enteran.
- **Si falta un ala, se dibuja la de su gesto** (punto 4), con un ala entera y no con una silueta: Shiden en picada, Nimbus en
  suspensión, Falke en planeo y Mule en el suelo. Los 13 bastidores tienen dibujo.
- **Si falta una Falconess, corre un cuerpo común** con la paleta y el fuego del fabricante de su bastidor.
- **Una Falconess con aspecto propio conserva su cuerpo y el ala con que está dibujada,** aunque lleve otro bastidor. El cuerpo y el
  ala son un solo dibujo, y cambiarla por un cuerpo común la volvería irreconocible. `runnerLook`
  (`apps/web/src/race/art/look.ts`) avisa en `standIns` qué no pudo dibujar como se pidió.
- **Cinco escalones de tamaño y no diez** (dueño, 2026-12-31). Con diez, el conjunto completo pesa 8,9 MB de láminas; con cinco, 4,8. Al
  cambiar de escalón el salto es de 19 % en vez de 10. En doce segundos de la carrera 7100 se ven 21 cambios de unos 7 píxeles
  del juego con cinco, y 45 de unos 3 con diez. Pasar a diez es volver a exportar, y no entra en el tope.

**Qué controla `pnpm test`**

- La forma de los dos JSON, y que todo lo que nombran exista en el paquete y en el juego (`raceArtProblems`).
- La huella, los bytes y el tamaño de cada lámina contra el manifiesto, un archivo suelto y el tope de 1,2 MB, que se cuenta con los
  cuatro archivos. El de hoy pesa 1,157.
- Un cuadro fuera de su lámina, un ancla lejos de su dibujo, una pose o una paleta que falta. Cada vista tiene su lista de poses,
  y quien tiene aspecto propio lleva además sus impulsos a ras y su llegada.
- Los escalones que trae cada cuerpo en cada vista, uno por uno (`SIZES`, en `package.test.ts`).
- Que las ocho corredoras de `demo-sprint-7100` y `demo-sprint-19028` tengan dibujo.
- **Que lo provisorio no llegue a una página** (punto 6): ningún módulo de `apps/web` nombra con su ruta un archivo del
  paquete, no hay una copia con otro nombre en `public` ni en `src`, y las tres compilaciones no llevan adentro sus láminas,
  sus cuadros, su escenario ni sus colores. Una lámina vuelta a comprimir con otro nombre no se detecta. Lo decide una sola
  línea, `PROVISIONAL_ART_IN_APP`, en `apps/web/src/race/art/testing/package.ts`. Está en no.

Los píxeles los controla la fábrica: abrir un WebP desde Node pide una dependencia nueva. Un dibujo que usa un número fuera de su
paleta, por ejemplo, se frena allá, y la huella prueba que el archivo es el que pasó.

**El botón de prueba** (dueño, 2026-12-31)

Cambia el punto 6. Al terminar E1, la demo puede llevar el arte provisorio, con estas condiciones:

- Se abre solo con un botón que dice que es una prueba. La carrera de siempre sigue por defecto hasta E8.
- El paquete sigue marcado como provisorio: el botón no aprueba ninguna pieza.
- Lo habilita el PR que suma el botón, no antes. Hasta ese PR, `PROVISIONAL_ART_IN_APP` queda en no.
- Ese PR cambia también el control: en vez de dejar pasar cualquier uso, prueba que solo la vista de la prueba lee el paquete.

**Qué faltaba decidir**

- **El tope de 63 colores y los tamaños de la toma aérea.** Se decidieron el 2027-01-01: la nota que sigue.
- **Las vistas que no entraron:** los tres cuartos de la recta final (0,32 MB), la recta de frente (0,17) y correr visto desde
  arriba (0,23). Con el tope de 1,2 MB quedan 49 KB libres.

## Nota del 2027-01-01: 128 colores, los tamaños y el arte nuevo

El dueño aprobó estas decisiones (card del 2027-01-01). Donde difieren de lo de arriba, valen estas. El paquete se volvió a copiar
de la fábrica: pesa 1 151 317 bytes de 1 200 000, sigue en el formato 1 y sigue provisorio.

- **Hasta 128 colores por paleta,** en lugar de 63 (`RACE_ART_MAX_COLORS`, `packages/schema/src/race-art.ts`). No cuentan el
  transparente ni los índices sin color. Peregrina usa 122, Caracara 112 y Cernícala 96; las rivales siguen entre 48 y 63. Achicar las
  paletas no ahorra peso (con 63 el paquete subía de 1,157 a 1,177 MB) y junta en un color partes distintas, como la bota y el
  guante: después no se puede cambiar una sin la otra. La lista de excepciones de `package.test.ts` ya no existe.
- **La toma aérea tiene sus tamaños.** Cada rival trae ahí tres (37, 30 y 24 px) y Peregrina suma el de 56.
- **Las rivales ya no traen el escalón 0,53 (30 px) en `low` ni en `mid`.** Fuera de la toma aérea ninguna baja de 37 px
  (`RUNNER_PX`, `packages/race-view/src/race-draws.ts`), y a 37 el escalón más cercano es 0,66. La que sigue la cámara va a 45. Una
  prueba exige que a menos del 1 % de los dibujos le falte su tamaño, en cinco carreras y siguiendo a dos corredoras en cada una.
- **Un archivo por corredora, recién desde E7.** La Demo sigue con un solo paquete. El formato se cierra en E6 y se cambia antes de
  la primera Falconess de E7. Con el elenco entero, el arte se estima en 3,9 MB: no entra en la página de un solo archivo, que se
  queda con la Demo. El tope de 1,8 MB de «Pesos» se pensó para esa página. Cuál va por carrera es [PROPUESTA]: 1,8 MB.
- **El arte nuevo que trae:** Shiden plegada con el diseño Navaja, en pizarra con borde amarillo, y la cabeza y las colas nuevas de
  Peregrina. El público nuevo **no** viaja en el paquete: está en los videos de la fábrica y el juego tendrá que dibujar el suyo.

Que el dueño haya elegido estos diseños no aprueba las piezas: eso es `art approve`, en la fábrica. `PROVISIONAL_ART_IN_APP` sigue en no.

## Nota del 2027-01-01 (2): los tamaños de las tres cámaras

El paquete se volvió a copiar de la fábrica: pesa 1 184 642 bytes de 1 200 000, sigue en el formato 1 y sigue provisorio. Donde
difiere de la nota anterior, vale esta.

- **Los tamaños son los de las tres cámaras** que el dueño eligió ese día (`docs/design/carrera-grafica.md` §4 y §5), más lejanas que
  la anterior. Con ellas una rival del fondo mide 30 px y la jugadora, 37 casi todo el tiempo. Las rivales vuelven a traer el
  escalón 0,53 y dejan el de 56 px, que ya nadie les pide. El 0,43 no lo trae ninguna: a ese tamaño les toca el de 30.
- **La vista `intro` salió y entró `front`.** La toma aérea se fue con la cámara anterior. `front` es como se ven la picada de la
  jugadora y la recta final con el teléfono parado. Cambia la lista de vistas de `RaceArtView`; ningún paquete publicado la usaba.
- **A menos del 4 % de los dibujos le falta su tamaño** en las dos carreras de la Demo, con las dos cámaras y el teléfono parado o
  acostado. Lo exige `apps/web/src/race/art/draws.test.ts`. En la mayor parte es una rival de 24 px a la que le toca el de 30.
- **Quedan 15 KB libres.** Lo que sigue afuera: los tres cuartos de la recta final y correr visto desde arriba.

## Nota del 2027-01-01 (3): la página privada

El punto 6 pide que lo provisorio se vea en una página privada. Así se hace, y así se cuida.

- **Una sola puerta:** `virtual:race-art` (`apps/web/scripts/race-art-plugin.ts`). Trae el paquete con
  `vite build --mode arte` y da `null` en toda otra compilación. Ningún módulo de la app nombra los archivos del paquete.
- **La página es un archivo solo,** `out/arte/index.html`, fuera de git y de lo que publica `demo.yml`.
- **Las pruebas** (`apps/web/scripts/player-build.test.ts`) exigen que la privada lo lleve, que las demás no y que ningún
  workflow la arme. Los e2e del proyecto `pista` sí la arman, para probarla, y no la publican.
- **La huella `pixels` del manifiesto** es el SHA-256 de «(alto, ancho)» seguido de los índices. El juego la calcula igual.

## Nota del 2027-01-02: el botón de prueba, hecho

Cumple la nota «El botón de prueba» del 2026-12-31. El paquete sigue provisorio.

- **Dónde se ve:** la pantalla de título de la demo tiene «Carrera nueva (prueba)» (`apps/web/src/mobile/TitleScreen.tsx`). Abre
  `?prueba=carrera` (`apps/web/src/main.tsx`), con un aviso de que el arte es provisional y un enlace para volver al juego,
  que queda aunque la carrera falle
  (`apps/web/src/gm/carrera/trial.tsx`). No lee ni guarda la partida. Si el archivo no baja, vuelve al juego.
- **Qué baja:** la carrera nueva, su arte y Pixi van en archivos aparte, que se piden recién al abrir la prueba.
- **Dónde no está:** `/gm/` y la página de un solo archivo siguen sin el paquete (`WITH_ART`,
  `apps/web/scripts/race-art-plugin.ts`).
- **El control nuevo:** `PROVISIONAL_ART_IN_APP` ya no existe. Su lugar lo toma `PROVISIONAL_ART_READER`
  (`apps/web/src/race/art/testing/package.ts`): mientras el paquete sea provisorio, un solo módulo puede leerlo. Y
  `apps/web/scripts/player-build.test.ts` exige que nada de lo que el juego carga, al abrir o después, llegue
  al arte sin pasar por la prueba.
