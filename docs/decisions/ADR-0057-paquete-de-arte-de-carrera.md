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
- falta un ancla, un cuadro se sale del atlas o una paleta pasa de 63 colores;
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
