# Rendimiento en el celular: animaciones y carga del arte

Guía para que no vuelvan los tres errores que el dueño encontró en el iPhone el 2026-12-05. Se lee
antes de animar algo que lleve imágenes grandes, de sumar arte nuevo o de tocar la pantalla de
elección (`apps/web/src/mobile/home/Pick.tsx`).

## 1. Los tres errores y su arreglo

| Error (dueño, 2026-12-05)                                                  | Causa                                                                                                                                                                                                  | Arreglo                                                                                                         | PR   |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | ---- |
| Elegir → ficha → volver «demasiado tosca, se traba»                        | Las porciones animaban `flex-basis`, `margin`, `clip-path`, `left` y un filtro gris sobre los splash, y «Continuar» se plegaba con `max-height`: cada cuadro volvía a pintar las imágenes grandes a 3× | Las porciones son un mazo que solo se mueve con `translate` y `opacity`                                         | #105 |
| Los nombres de las porciones que se movieron aparecían tarde (solo Safari) | El nombre se pintaba en la capa de la tarjeta, debajo de la capa propia del arte; WebKit no lo subía hasta que la tarjeta dejaba de moverse                                                            | El nombre tiene su propia capa (`will-change: transform`, `apps/web/src/mobile/home/Pick.module.css:374`)       | #106 |
| Los chibis de Cajas tardaban en cargar                                     | En Pages cada imagen es un archivo que se pedía recién cuando una pantalla la mostraba                                                                                                                 | Al arrancar se pide y se decodifica todo el arte (`apps/web/src/main.tsx:58`, `apps/web/src/mobile/preload.ts`) | #106 |

Medido con `apps/web/scripts/trace-motion.mjs` (sección 4), 12 transiciones a CPU ×4: la
rasterización bajó de 2303 ms a 134 ms y el pintado de 637 ms a 61 ms (#105).

## 2. Reglas

1. **Una transición sobre imágenes grandes solo anima `transform`, `translate` u `opacity`.** Nada
   de ancho, alto, `flex-basis`, `margin`, `left`/`top`, `max-height`, `clip-path` ni `filter`:
   cada uno vuelve a pintar la imagen en cada cuadro. Si un elemento tiene que cambiar de tamaño,
   se diseña para que no lo haga: en el mazo, la porción abierta mide lo mismo que el arte de la
   ficha (`--W`, `Pick.module.css:245`) y las cerradas son la misma tarjeta tapada por la de su
   derecha (`.slice`, `Pick.module.css:272`).
2. **Un filtro no se anima: se funde una copia.** El gris de una porción cerrada es una segunda
   imagen con el filtro fijo que solo cambia de opacidad (`.artGrey`, `Pick.module.css:343`). La
   excepción son las placas del título, con su capa propia (`will-change: transform, filter`).
3. **Lo que se oculta y vuelve queda en opacidad 0,001, no en 0.** Una capa en 0 no se dibuja,
   pierde sus tiles y al volver se rasteriza entera de golpe (`Pick.module.css:398`).
4. **Lo que va encima de una capa promovida lleva su propia capa.** Si un hijo tiene
   `will-change` (el arte de la tarjeta), todo lo que se pinta encima de él dentro del mismo padre
   (el nombre) también lleva `will-change`. Chromium lo resuelve solo; Safari no mientras el padre
   se mueve.
5. **Las capas que una transición crea al empezar se declaran antes.** Los elementos que se funden
   o se mueven al abrir la ficha (`.back`, `.sheet`, el pie, el fondo de la ficha) llevan
   `will-change`; si no, el navegador crea la capa en el primer cuadro y repinta el documento.
6. **Un plegado no se anima con la altura.** «Continuar» se apoya sobre el escenario y se funde
   (`.top`, `Pick.module.css:118`); el escenario mide lo mismo en los dos pasos, así el arte no
   cambia de tamaño.
7. **El arte de una Falconess entra en la precarga.** Toda imagen nueva de una Falconess va en
   `ART` (`apps/web/src/mobile/art.ts:58`): `artUrls()` (`art.ts:103`) la suma a lo que se pide al
   arrancar, primero los splash, después los chibis y al final las escenas de entrenamiento. Una
   imagen grande que no es de una Falconess y sale en una pantalla frecuente se suma a la lista de
   `preloadImages` en `main.tsx`.
8. **«Escribir solo si cambió» no compara contra `NaN`.** `Math.abs(x - NaN) >= 2` es falso y no
   escribe nunca: se escribe `!(Math.abs(x - last) < 2)` (`Pick.tsx:91`).

## 3. Lo que lo cuida

- `apps/web/src/mobile/home/pick-motion.test.ts`: las transiciones de la pantalla de elección solo
  nombran `opacity`, `transform`, `translate` y `visibility` (y el filtro de las placas), y el nombre
  y el arte de una porción tienen su capa. Con el CSS anterior a #105 falla.
- `apps/web/e2e/mobile-preload.spec.ts`: en la pantalla de título ya se pidieron los 4 chibis y los
  5 splash. Antes de #106 falla.
- `apps/web/e2e/mobile-pick.spec.ts:128`: la cara de cada una se ve en su porción, a 360 y 390 px
  de ancho y con la fuente ancha; detectó el error de `NaN` de la regla 8.

Estos tests miran la pantalla de elección. Una pantalla nueva con animaciones sobre imágenes
grandes copia el test de `pick-motion.test.ts` para su propio CSS.

## 4. Cómo medir

El hilo principal no muestra el problema: los cuadros que se pierden están en el pintado y la
rasterización, que `requestAnimationFrame` no ve. Se mide con un trace de Chromium:

```bash
node apps/web/scripts/trace-motion.mjs http://127.0.0.1:4319/
```

- Por defecto toca `#m-titulo` y después alterna Alcotana y Peregrina: elegir, ver la ficha y
  volver, 4 veces, a 390 × 844 (3×) con la CPU a ×4.
- `--steps "a,b,c"` cambia los toques, `--setup` lo que se toca antes de medir, `--cpu` la
  lentitud.
- Para cada paso da los cuadros presentados y perdidos, los ms de `Paint`, `RasterTask`, `Layout`
  y estilo, y los nodos que más pintaron.
- Se compara siempre contra la base con los mismos argumentos. Los números son de esta máquina, no
  de un celular: lo que confirma es probarlo en el iPhone.
- Se sirve el build con `vite preview --port 4319`: el 4317 es el de los e2e.

Los cuadros por segundo de la carrera en un teléfono se miden con `/gm/#medir`: `docs/design/medir-fluidez.md`. Es la medición
estándar cada vez que se revisa ese rendimiento (dueño, 2026-12-31).

## 5. Lista de control

Antes de abrir un PR que anime algo con arte o sume arte:

1. ¿La transición nombra solo `transform`, `translate`, `opacity` o `visibility`?
2. ¿Algo con filtro cambia? Entonces es una copia que se funde.
3. ¿Algo se oculta y vuelve? Opacidad 0,001.
4. ¿Hay algo pintado encima de una capa con `will-change`? Entonces también lleva `will-change`.
5. ¿El arte nuevo está en `ART`, o en la precarga de `main.tsx`?
6. ¿`trace-motion.mjs` da, contra la base, el mismo pintado y la misma rasterización o menos?
7. ¿Se probó en Safari (el iPhone del dueño)? En este entorno solo hay Chromium.
