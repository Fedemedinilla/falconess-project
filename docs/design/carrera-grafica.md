# La carrera en píxeles: aspecto, cámara y etapas

Manda en el arte de la vista nueva de la carrera. Se lee entera antes de dibujar una pieza, mover la cámara o tocar esa
vista. El aspecto lo aprobó el dueño el 2026-12-30, con el clip de la pista amplia.

- Cómo se dibuja: `docs/decisions/ADR-0056-vista-de-carrera-con-pixi.md`.
- Dónde vive el arte y cómo entra: `docs/decisions/ADR-0057-paquete-de-arte-de-carrera.md`.
- Metros y km/h en pantalla: `docs/decisions/ADR-0058-escala-mostrada-por-tres.md`.
- Rendimiento de las imágenes: `docs/design/rendimiento-web.md`, y acá la §6, «La carga de las imágenes».
- Las alas se diseñan con `docs/design/alas-y-arte.md`, y las figuras de corte con `docs/design/prompts-arte.md`.

**[MUESTRA]** marca un número medido en el clip, que se armó con Python fuera del juego. **[PROPUESTA]** espera el sí del
dueño.

## 1. El aspecto

Píxeles grandes y parejos, de día, con aire de fiesta. Una pista de pasto ancha, con las líneas blancas cruzándola, tribunas
hechas con fuselajes, ruinas de máquinas hundidas, banderas y mangas de viento con los colores de las escuderías. Las Falconess son
chibis de cabeza grande que corren hacia la derecha.

La carrera va a pantalla completa (dueño, 2026-12-30). La imagen se arma con unos 234 px de ancho y el teléfono la agranda.

## 2. La escala

- **Un metro del motor se dibuja como tres,** a lo largo y a lo ancho. El Sprint de 1200 m se ve de 3600 m.
- **La pista tiene 80 m dibujados de ancho.**
- **Un solo factor para todo:** suelo, valla, público, meta y corredoras. Así ninguna posición miente.
- **Las figuras son más grandes que su escala,** con un mínimo para que se lean de lejos: 20 px las rivales en la toma aérea y
  32 después; Peregrina, 36 y 44 [MUESTRA].
- **Velocidades** [MUESTRA]: de 190 a 214 km/h de crucero y 314 en la picada.
- **El ritmo es el real del motor: 15 filas por segundo** (dueño, 2026-12-30, después de probar los dos en su iPhone: a 10 «se ve
  todo como en cámara lenta»). Está en `packages/race-view/src/presentation-clock.ts:35`. La vista de hoy sigue en 10
  (`apps/web/src/race/clock.ts:16`) y no cambia.
- **La consecuencia: las carreras duran un tercio menos que hoy.** Hasta que llega la última, con pausas y cámara lenta, las dos
  de la Demo pasan de 107 a 72 s y de 111 a 75. Así, a ×1, el suelo pasa a la velocidad que dice el cartel. Lo que corre en
  segundos de pantalla no se acorta: la parada de las habilidades, la pausa del impacto y la sacudida.

## 3. Lo que se inventa

El registro no trae todo lo que se dibuja. Esto se decide una sola vez, igual para el mismo instante, y nunca cambia un puesto:

- el lugar de cada corredora a lo ancho cuando corre por el suelo;
- la altura de vuelo en metros. El registro da la banda, de 0 a 3 (`packages/race-view/src/flight-view.ts:491`); la muestra usó 20, 36
  y 54 m dibujados;
- el público, el viento de las mangas y las nubes.

Es una excepción a la regla de ampliar el registro, y vale solo para esta lista (ADR-0056). El puesto, la distancia, la banda, la
velocidad y la energía salen siempre del registro.

## 4. La cámara

| Momento               | Plano                                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------------ |
| Toma aérea            | Alta, con cerca de 1 km de pista y su curva; dura 1 a 2 s y baja a la persecución                            |
| Carrera en general    | Costado en diagonal, desde arriba, con los 80 m de ancho a la vista; se desliza según persiga o vaya primera |
| Despegue y duelo      | Cercano, 48 a 60 m dibujados a lo ancho; la rival pasada queda al lado                                       |
| Vuelo                 | Sube hasta 34° para mostrar el ala abierta                                                                   |
| Picada e impacto      | Seguimiento corto, y ×2 en el impacto                                                                        |
| Meta                  | Fijo y sin giro, con foto de llegada si hace falta                                                           |
| Recta final, desde E7 | Tres cuartos de frente                                                                                       |
- **Siempre de izquierda a derecha.** No se espeja: el mechón de Peregrina cambiaría de lado.
- **En un primer plano, la escena entera** se arma a media resolución y se agranda ×2, para que todos los píxeles midan igual.
- **La posición exacta la da la cinta,** no los cuerpos: antes del despegue van demasiado juntas para contarlas. Muestra el
  orden de las ocho y su altura.
- **La sensación de velocidad** la dan el suelo, los postes y una valla cercana abajo, que pasa más rápido.
- **Nada que se repite avanza por cuadro más de la mitad de su separación,** o el ojo lo ve ir hacia atrás.

## 5. La pisada

**El pie apoyado no se corre más de 1 px.** La pose sale de los metros recorridos, nunca de un reloj: si va más rápido, da
pasos más rápido. En el apoyo, el dibujo cuelga del punto del suelo donde pisó y el cuerpo absorbe el redondeo.

- El mayor corrimiento entre cuadros fue de 0,71 px y la mayor distancia al punto de apoyo, de 0,93 px [MUESTRA]. Se midió en el
  modelo 3D, no en los píxeles dibujados.
- La zancada mide 12 m dibujados en crucero y 15,5 m después de la picada, con un tramo en el aire [MUESTRA].
- El clip usa 44 imágenes por ciclo en cada ángulo.
- La única excepción es el aterrizaje de la picada, que patina dentro de un surco visible: 20 m Peregrina y 8 las rivales
  [MUESTRA].

### El impulso a ras

Cuando el registro marca que una corredora empuja en el suelo, no da saltitos: hace **un mini vuelo veloz con propulsión, que
avanza** (dueño, 2026-12-30). La vista de hoy ya lo saca del registro y lo dibuja como un salto bajo
(`apps/web/src/race/flight/stage.ts:677`); la nueva usa los mismos momentos.

- **Cuándo:** los tramos `hops` de `packages/race-view/src/flight-view.ts:355`, de 9 ticks y separados 12 de comienzo a comienzo
  (`:47-48`). Aparecen en la largada y, sobre todo, encadenados en la recta final: en `demo-sprint-7100` Peregrina hace cuatro.
- **Cómo:** apoya y empuja, encienden las toberas, avanza casi horizontal con las alas en flecha, apoya y enciende el siguiente. La
  altura sube y baja poco: no hay parábola.
- **La posición sale siempre del registro.** La sensación la dan la pose, la llama, la marca que queda en el pasto y la cámara.
- **Se distingue** de correr, del vuelo en altura y de la picada. Entre un impulso y otro vale la regla de la pisada.

## 6. El dibujo

- **Tamaño:** 56 px de pie, con unos 24 de cabeza. **Sin decidir:** 56 o 64, en el teléfono del dueño, en E0.
- **Cara:** siempre en 2D, girada hacia la cámara y con los dos ojos. Se mueve de a píxeles enteros para que no vibre.
- **Contorno:** el tono más oscuro de cada material, no negro parejo.
- **Color:** 63 como máximo por archivo.
- **Rivales:** un cuerpo común con casco, pintado con la paleta de su fabricante, sin redibujar.

### Las alas

- Una sola punta afilada, con el borde y las toberas a la vista. Plegada tiene que leerse como una máquina, no como una capa.
- Las primeras son **Shiden, Nimbus, Mule y Falke,** una por gesto. Son las del hangar con que empieza la temporada
  (`apps/web/src/screens/model/new-season.ts:14`), y en la v5 el taller es solo de habilidades
  (`packages/sim/src/rulesets/v5/constants.ts:63`).
- La misma ala tiene que encajar en todos los cuerpos.
- El color de Shiden, pizarra con borde amarillo o rojo como en su ficha, se decide en E2.

### La estela

El color es de la Falconess y la forma, de su ala (`docs/design/alas-y-arte.md` §7). Aparece solo cuando el registro lo
justifica: vuelo, impulso o picada. No es un adorno de quien corre por el suelo. Siete Falconess todavía no tienen color propio;
se eligen en E7.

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

La vista nueva no pierde nada de lo que hoy da `apps/web/src/race/flight/FlightReplay.tsx`.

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
| Primera persona                             | Sigue, con el dibujo de hoy; sacarla pide el sí del dueño |

Se prueba en el celular, con la muesca y la barra de abajo, y en la columna de escritorio. Los textos van en `es.json` y en `en.json`.
Con movimiento reducido no hay destello, sacudida ni cámara lenta.

## 9. Cuándo está aprobada la Demo

La Demo son dos carreras Sprint de la v5 con registros reales y fijos: una que Peregrina gana remontando (`demo-sprint-7100`) y
otra que pierde por 0,01 s (`demo-sprint-19028`). Los umbrales son [PROPUESTA]. Los obligatorios frenan la producción del elenco.

| #   | Criterio                                                                                                                                                 | Obligatorio |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| D1  | El dueño reconoce a Peregrina sin leer el nombre, en movimiento y a tamaño real                                                                          | Sí          |
| D2  | Quiere volver a ver la picada con su corte                                                                                                               | Sí          |
| D3  | En 10 fragmentos de 3 s acierta el puesto de Peregrina y la altura de una rival en 8 o más, con la cinta                                                 | Sí          |
| D4  | Mira la carrera A sin acelerarla; si la acelera, se anota el segundo y se corrige ese tramo                                                              | No          |
| D5  | Al lado de la vista de hoy, la siente más rápida                                                                                                         | Sí          |
| D6  | En su iPhone, 60 s con 17 ms de mediana entre cuadros y 20 ms o menos en el 95 %; tres carreras seguidas sin que empeore más de 20 %                     | Sí          |
| D7  | Vuelve bien después de bloquear el teléfono o cambiar de app                                                                                             | Sí          |
| D8  | La cinta coincide siempre con `orderAt` (`packages/race-view/src/flight-view.ts:528`), y el mismo instante da la misma imagen al saltar o rebobinar      | Sí          |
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

Mientras tanto, desde E1, avanza lo que no depende de los cuerpos: la geometría de colina, bajada, salto, agua y pasillo, los
sonidos candidatos y los pedidos escritos.

Si el dueño dice que no dos veces a la cabeza, al correr o al ala, se frena el pulido y se comparan a ciegas otros métodos solo para
esa parte.

## 11. Lo que todavía no está probado

- **En el iPhone del dueño corrió una sola vez,** el 2026-12-30: abrió la página de prueba por el link y dijo que anda y se ve
  bien. Faltan los números de fluidez (D6), la prueba de bloquear y volver (D7) y elegir 56 o 64 px. Las medidas que hay son de un
  navegador en la nube, sin placa de video.
- **Desde el artefacto no le funcionó.** La causa es [SIN VERIFICAR], y hay que encontrarla antes de sumar Pixi al archivo único.
- **La pista amplia ya corre dentro de Pixi** en esa página de prueba. Falta medir en el iPhone la memoria de los ángulos y de las
  44 imágenes de correr; si no entra, se usan menos ángulos.
- **La largada, la recta final y la meta** no están en el clip.
- **Solo Peregrina** tiene una cara probada a este tamaño.
- **«Un ala sirve para todos los cuerpos»** se probó con dos cuerpos y un ala.
- **Las dos carreras de la Demo** usan niveles y habilidades aproximados.

Fallas a la vista en el clip aprobado:

- la toma aérea arranca lenta;
- el público se lee como franjas de color, no como gente;
- en la persecución, Peregrina queda casi en el mismo lugar del cielo;
- el dibujo cambia de ángulo a saltos cuando la cámara baja;
- el ala plegada todavía no se lee como máquina.
