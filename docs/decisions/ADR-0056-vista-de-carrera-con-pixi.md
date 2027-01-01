# ADR-0056: La carrera nueva se dibuja con PixiJS, como tercera vista

- Estado: propuesto; se acepta con el merge de su PR. El aspecto y la pantalla completa ya los aprobó el dueño
  (cards del 2026-12-30).
- Fecha: 2026-12-30
- Alcance: `apps/web` y un módulo puro nuevo en `packages/race-view`. El motor, el esquema del registro y los golden no
  cambian.
- Relacionadas: ADR-0011 (la carrera v3), ADR-0017 (flujo del celular), ADR-0057 (paquete de arte), ADR-0058 (escala
  mostrada). La página que manda en el aspecto es `docs/design/carrera-grafica.md`.

## Contexto

La carrera de hoy tiene dos cámaras, `side` y `fpv` (`apps/web/src/race/flight/FlightReplay.tsx:87`), y las dos se dibujan
con Canvas 2D sobre el mismo `<canvas>` (`FlightReplay.tsx:505-507`, `stage.ts:216`, `first-person.ts:121`). El dueño aprobó un
aspecto en píxeles, con una pista de 80 m de ancho y una cámara que gira. Eso pide una malla 3D, sprites con paleta y
profundidad.

El dibujo tampoco se puede llevar a un instante con seguridad: la cámara lenta, la pausa del impacto, la sacudida y la
parada de las habilidades se acumulan cuadro a cuadro (`FlightReplay.tsx:516-569`). Los datos sí se leen por instante: posición,
velocidad, altura, línea y orden salen de funciones de `packages/race-view/src/flight-view.ts:469-538`.

## Decisión

1. **Una tercera vista.** La dibujada y la de primera persona siguen como están. La nueva se suma con su propio
   `<canvas>`, porque uno que ya dio un contexto 2D no puede dar uno WebGL. Pasa a ser la vista por defecto en la etapa
   E8, cuando lo diga el dueño.
2. **PixiJS 8.24.0, versión exacta, solo en `apps/web/package.json`.** Se eligió porque dibuja la malla con profundidad y
   recupera sola el contexto perdido. En la prueba, el WebGL2 a mano no lo recuperó.
3. **Solo presentación.** La vista lee el registro y `packages/race-view`. No cambia el motor, el orden ni los resultados,
   y no agrega eventos. Lo decorativo que el registro no trae se inventa, con la excepción que explica el apartado
   siguiente.
4. **Un reloj de presentación puro.** Una función de `packages/race-view` lleva del tiempo de pantalla a la fila de la
   carrera, con cámara lenta, pausas y Ritmo adentro. El mismo instante da la misma imagen al reproducir, saltar o
   rebobinar. El dibujo no lee `performance.now()`: recibe el instante. Es `presentationClock`
   (`packages/race-view/src/presentation-clock.ts:121`).
5. **Pantalla completa** (dueño, 2026-12-30). Hoy el cuadro mide 1,32 veces su ancho, entre 450 y 560 px
   (`apps/web/src/race/flight/stage.ts:230`). En escritorio llena la columna del juego.
6. **Imagen chica, agrandada por CSS.** El canvas tiene unos 234 px de ancho y se agranda con
   `image-rendering: pixelated`. En la prueba dio casi la misma imagen que agrandar dentro de Pixi, con 5 a 9 veces menos trabajo.
7. **Respaldo.** Sin WebGL, o si Pixi no arranca, se abre la vista dibujada de hoy, sin error a la vista. Si el contexto
   se pierde y no vuelve, también.

## Lo que cambia de las reglas escritas

- **El registro no se amplía para un adorno.** La regla dice que si falta un dato en el registro, el registro se amplía
  (`CLAUDE.md:14`, `docs/BRIEF.md:57`). Este ADR suma una sola excepción: el lugar a lo ancho de quien corre por el suelo, la
  altura dibujada dentro de cada banda, el público, el viento de las mangas y las nubes se inventan en el dibujo. Salen
  siempre iguales para el mismo registro y el mismo instante, y la lista completa está en `carrera-grafica.md` §3.
- **La regla sigue para todo lo demás.** Un dato que diga puesto, distancia, banda, velocidad, energía o resultado nunca se
  inventa: si falta, se amplía el registro con su propio ADR.
- **Pixi ocupa el lugar de Phaser.** El brief fija Phaser 4.x para la escena de carrera (`docs/BRIEF.md:76`), pero nunca se
  instaló: la carrera se hizo con Canvas 2D (`docs/roadmap-mvp-2026-11.md:423-425`). El PR que suma Pixi (el 4 del plan)
  corrige esa línea del brief y las que nombran a Phaser como lector del registro.

## Reglas del repo que hay que cumplir

- **La página de un solo archivo no puede cargar nada.** El control la rechaza si contiene `fetch(`, `XMLHttpRequest` o
  `sendBeacon` (`apps/web/scripts/artifact.ts:88-90`), y Pixi trae un `fetch(`. Un plugin de Vite saca esa llamada al
  compilar. El control no se afloja. Una prueba prohíbe usar el cargador de Pixi (`Assets.load` y parecidos): las
  texturas llegan como imágenes ya importadas por Vite.
- **Sin `eval`.** Se importa `pixi.js/unsafe-eval`, el módulo de Pixi para páginas que no lo permiten. Sin él, Pixi no
  arrancó con una CSP estricta. La página publicada en claude.ai sí permite `eval`, y no deja pedir datos a
  otros sitios, salvo a los de Google Fonts (cabecera leída el 2026-12-31). El módulo se importa igual, por si otro visor
  no lo permite.
- **`packages/sim` sigue puro.** `tests/repo/purity.test.ts:35` solo le deja importar lo suyo, `rng`, `schema` y `zod`. Esa
  guarda lee también `presentation-clock.ts` y, con permiso para senos y raíces, la pista y la cámara de la vista nueva y lo
  que importan (`tests/repo/purity.test.ts:122`). El resto de `packages/race-view` no lo lee.
- **14 días de espera** (`pnpm-workspace.yaml:10`). La 8.24.0 se publicó el 2026-12-18 a las 20:32 UTC, así que se puede
  agregar desde el **2027-01-01 a las 17:32 de Buenos Aires**. No se usa la lista de excepciones.
- **Un corte sin aviso.** En la app de Claude del iPhone, la página se detuvo 11,6 s y no llegó ningún `visibilitychange`
  (2026-12-31). La vista nueva también toma como pausa un salto largo entre dos cuadros: sigue desde la fila en que estaba y no
  adelanta la carrera.
- **Animaciones y capas.** Los temporizadores siguen a ADR-0017: se frenan con la pestaña oculta. Con movimiento reducido no
  hay destello, sacudida ni cámara lenta.

- **El visor puede abrir la página en un marco sin medida** (2026-12-31). La página de prueba, un solo archivo con Pixi, le
  anduvo al dueño por el link y no desde el artefacto. La versión siguiente le abrió también en el artefacto del iPhone. En
  una copia local del visor, la primera daba errores si el marco nacía escondido o con alto cero, aunque en Chromium se recuperaba
  al mostrarlo. La segunda espera a que tenga medida y no da ninguno. Es la causa más probable y no está probada: del iPhone
  no hay registro de la falla. La
  vista nueva espera la medida, y una prueba la abre en un marco escondido y en uno de alto cero.

## Cómo se comprueba

- El orden en pantalla es el de `orderAt` (`packages/race-view/src/flight-view.ts:538`) en todo instante. No se exige un evento
  `pass` por cada pasada: el registro solo lo escribe en el aire o en el impulso de la picada, y si se sostiene 8 ticks
  (`packages/schema/src/race.ts:523-527`).
- Saltar, reproducir y rebobinar hasta el mismo instante dan la misma imagen, con el mismo Chromium.
- El archivo único compila y pasa su control.
- La fluidez se mide en el iPhone del dueño (criterios D6 y D7 de `carrera-grafica.md` §9).

## Consecuencias

- La prueba de escena con Pixi pesó 119 KB comprimida, contra 11,6 KB del WebGL2 a mano. Dentro del archivo único, el plan
  reserva 0,4 MB.
- El primer dibujo de Pixi tardó de 350 a 560 ms con el CPU ×4. Se prepara mientras se ve la tarjeta previa.
- Quedan tres vistas para mantener. Lo que se agregue al registro se tiene que ver en las tres o decir por qué no.
- Todas esas medidas son de un navegador en la nube sin placa de video. En el iPhone del dueño, la página de prueba dio 17 ms de
  mediana y 18 en el 95 % (2026-12-31, `carrera-grafica.md` §11).

## Alternativas descartadas

- **Phaser 4,** lo que decía el brief: es un motor de juego entero, con su reloj, sus escenas y su cargador, y acá el tiempo y
  los datos ya salen del registro. No se midió.
- **WebGL2 a mano:** pesa mucho menos, pero hay que escribir y mantener la recuperación del contexto, los textos y las
  partículas.
- **three.js:** 24 KB comprimidos más que Pixi, por luces, sombras y modelos que esta vista no usa.
- **Pista falsa por franjas:** 0,6 KB menos que la malla y más lenta por cuadro. Solo sirve para mirar a lo largo de la pista.
- **Canvas 2D para todo:** queda como plan si el iPhone no llega a D6.
- **Aflojar el control de `fetch(`:** protege a la página de cargar cosas de afuera, y alcanza con un plugin.

## Nota del 2027-01-01: cómo quedó con Pixi puesto

La pista se dibuja con Pixi en `/gm/#carrera` (`apps/web/src/race/pixel/`). Lo que cambió respecto de lo escrito arriba:

- **Un solo lienzo y un solo renderer por sesión** (`apps/web/src/race/pixel/gpu.ts:55`). La carrera lo pone y lo saca; no lo cierra. En WebKitGTK,
  abrir y cerrar 15 le sacó el contexto a otro lienzo vivo, y con uno solo reusado 40 veces no pasó.
- **El contexto WebGL 2 lo crea el juego y no Pixi** (`apps/web/src/race/pixel/gpu.ts:59`): Pixi puede seguir con WebGL 1 sin avisar.
- **Pixi 8.24.0 lleva un parche** (`patches/pixi.js@8.24.0.patch`) por dos fallas con el contexto perdido: `init()` no termina nunca si ya está
  perdido, y si se pierde mientras se compilan los programas la imagen vuelve negra. Al cambiar de versión hay que volver a mirar las dos.
- **El respaldo, con tiempos.** Un contexto perdido tiene 3 s para volver, contados con la página a la vista. Después se prueba con un
  lienzo más, y si tampoco, la vista dibujada. Un píxel testigo dice si la primera imagen, y la que sigue a cada vuelta, salió vacía
  (`apps/web/src/race/pixel/scene.ts:241`).
- **Sin placa de video se pide la vista dibujada** (`failIfMajorPerformanceCaveat`): con WebGL en el procesador la carrera va a los
  tirones. El Chromium de las pruebas no le hace caso a ese pedido, así que `pista.gm.spec.ts` corre con WebGL y las demás sin.
- **El reloj interno de Pixi queda parado** (`apps/web/src/race/pixel/gpu.ts:83`): pedía un cuadro todo el tiempo, también sin carrera.
- **La última imagen se dibuja dos veces** (`apps/web/src/race/pixel/PixelTrack.tsx:87`). En WebKitGTK, con la carrera en pausa quedaba a la vista la anterior.
- **El código de red de Pixi se saca al compilar** (`apps/web/scripts/pixi-plugin.ts`), y `apps/web/scripts/player-build.test.ts` lo comprueba.
