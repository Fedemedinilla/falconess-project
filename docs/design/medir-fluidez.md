# Medir la fluidez de la carrera

Es la medición estándar de cuadros por segundo de Falconess (dueño, 2026-12-31). Repite la de la página de prueba del iPhone, pero
sobre la carrera del juego. Decide el criterio D6 de `docs/design/carrera-grafica.md` §9.

Vive en `/gm/#medir`, la compilación de prueba (`apps/web/src/gm/pvp/main.tsx:22`), y se llega también con el enlace «FPS» del panel
GM. La demo no la lleva ni cambia por ella (`apps/web/scripts/player-build.test.ts:87`).

## 1. Cuándo se mide

- Cada vez que se quiera revisar el rendimiento de la carrera en cuadros por segundo (dueño, 2026-12-31).
- **[PROPUESTA]** También antes de aprobar un cambio grande de sus gráficos: una vista nueva, un escenario, más efectos o más
  corredoras. El dueño todavía no lo decidió.
- Para comparar dos versiones, en el mismo teléfono, el mismo día y con la misma vista.
- No reemplaza a `apps/web/scripts/trace-motion.mjs`, que dice qué parte cuesta (`docs/design/rendimiento-web.md` §4). Esta dice
  si en el teléfono se nota.

## 2. Qué corre

- **Siempre la misma carrera:** `demo-sprint-7100`, la que Peregrina gana. Su receta está en un solo lugar
  (`packages/race-view/src/field.ts:175`), y la página la corre con las reglas del día. Un cambio de balance puede cambiarla: si dos
  informes no traen la misma cantidad de filas, no se comparan.
- **El último minuto,** que trae lo más pesado: el vuelo, la Gran picada y la recta final. Si la carrera se acaba antes, vuelve al
  mismo punto de partida. Qué filas son la picada y cuáles la recta final sale del registro (`apps/web/src/gm/fps/race.ts:24`).
- **Dibujos de verdad,** a ×1 y con cámara lenta. No saben que los miden: la página usa sus botones
  (`apps/web/src/gm/fps/views.tsx:58`).
- **Cada vista por separado,** porque solo se comparan mediciones de la misma. Son las entradas de `VIEWS`
  (`apps/web/src/gm/fps/views.tsx:190`):

| Botón                     | Qué dibuja                                                                                 | Dónde está                       |
| ------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------- |
| Pixi, con corredoras      | La carrera a pantalla completa de `#carrera`, con las ocho y su arte, sombra y llama       | Solo en la página privada        |
| Pixi, sin corredoras      | La misma pista. En lugar de cada corredora va una ficha de dos colores, que casi no cuesta | `/gm/#medir` y la página privada |
| Anterior, lateral         | `FlightReplay`, la vista del juego de hoy                                                  | `/gm/#medir` y la página privada |
| Anterior, primera persona | La misma, con los ojos de ella                                                             | `/gm/#medir` y la página privada |

Las dos de Pixi se miden a pantalla completa, como se juegan, con la cámara de seguimiento. La televisiva no se mide. La página
privada es `vite build --mode arte`, que nadie publica: a la medición se entra con «Medir los FPS». Comparar las dos vistas de
Pixi, en el mismo teléfono, el mismo día y en la misma posición, dice si las corredoras hacen perder cuadros. Si las dos pasan, no dice
cuánto cuestan ni cuánto margen queda: eso lo mide `trace-motion.mjs` (§1).

**Quién dibujó.** Si el teléfono no le da WebGL a Pixi, entra una vista de respaldo más simple. El resultado y el texto copiado lo dicen:
«dibujó Pixi» o «entró la vista de respaldo». Una medición del respaldo no habla de Pixi, aunque pase.

El minuto de las dos clases de vista no empieza en la misma fila: la pantalla completa avanza 15 filas por segundo y la anterior, 10. El
informe da la fila de cada una.

## 3. Los pasos

1. Apagar el ahorro de batería y desenchufar el teléfono:
   - en el iPhone, Configuración → Batería → Modo de bajo consumo;
   - en Android, Ajustes → Batería → Ahorro de batería. Si la pantalla permite elegir 60, 90 o 120 Hz, dejarla como se usa siempre.
2. Cerrar las otras apps y abrir `/gm/#medir`. Conviene el navegador: Safari en el iPhone, Chrome en Android. Si se abre dentro de otra
   app, decirlo al pasar el resultado.
3. Elegir la vista y tocar «Medir 60 segundos». No tocar la pantalla hasta que termine.
4. Tocar «Medir otra vez» hasta completar tres, sin descansos largos: la tercera muestra si el teléfono se calienta y afloja.
5. Tocar «Copiar resultado» y pegarlo en el hilo. Si el navegador no deja copiar, el texto queda marcado para copiarlo a mano. La
   página no manda nada. Recargarla borra las mediciones, así que conviene copiar antes. Guarda las últimas nueve.

## 4. Cuándo pasa

| Qué                    | Umbral                                                   | Dónde                               |
| ---------------------- | -------------------------------------------------------- | ----------------------------------- |
| Mediana entre cuadros  | 17 ms o menos                                            | `apps/web/src/gm/fps/frames.ts:12`  |
| El 95 % de los cuadros | 20 ms o menos                                            | `apps/web/src/gm/fps/frames.ts:12`  |
| Picada y recta final   | Los mismos dos, cada una por su lado                     | `apps/web/src/gm/fps/frames.ts:174` |
| Tres válidas seguidas  | Las tres pasan, y ninguna empeora más de 20 % la primera | `apps/web/src/gm/fps/frames.ts:188` |

Pedirle lo mismo a la picada y a la recta final es más estricto que D6. Viene de la página de prueba: un minuto bueno puede esconder
una picada trabada.

El peor cuadro y los cuadros perdidos se informan y no deciden. Los perdidos se cuentan contra la velocidad real de la pantalla (60, 90,
120 o 144 Hz), que se estima con los cuadros medidos (`apps/web/src/gm/fps/frames.ts:30`). En una de 120 Hz, una carrera a 60 pasa D6
y puede figurar con la mitad de los cuadros perdidos.

**Pareja a 30 cuadros por segundo** se dice aparte. No pasa, pero casi siempre la frena el teléfono o la app, no el dibujo.

## 5. Qué la invalida

Una medición que no vale no suma ni vuelve la cuenta a cero. Hay que repetirla.

- **Un salto de más de 1,5 s entre dos cuadros** (`apps/web/src/gm/fps/frames.ts:10`), aunque el navegador no avise. Pasó en la app de
  Claude del iPhone: 11,6 s sin aviso.
- **Que la página quede oculta:** otra app adelante o el teléfono bloqueado. La página pide que la pantalla no se apague
  (`apps/web/src/gm/fps/Meter.tsx:242`); si el teléfono no lo permite, hay que alargar el bloqueo automático.
- **Que cambie el tamaño de la carrera,** por ejemplo al girar el teléfono, **o la vista.**
- **Que Pixi deje de dibujar,** aunque después vuelva: la imagen queda quieta y los cuadros salen gratis
  (`apps/web/src/gm/fps/views.tsx:162`).
- **Que la carrera salga de la pantalla o no avance.**

Con «Reducir movimiento» activado se mide igual, pero queda escrito y es otra serie: se dibuja sin cámara lenta ni sacudidas.

## 6. Lo que cuesta medir

En cada cuadro se anotan dos números en listas ya reservadas y se lee la fila de la carrera. La página no se vuelve a dibujar por cuadro:
solo cambia el texto del tiempo, una vez por segundo. En Chromium, a 390 × 844, costó 0,014 ms por cuadro contra 0,63 de la carrera;
con la CPU a ×4, 0,06 contra 2,5. Es cerca del 2 %. En un teléfono no está medido.

Los tiempos salen de `requestAnimationFrame`, que no ve todo: un cuadro que la placa entrega tarde puede no aparecer.

## 7. Resultados

Una fila por medición, con lo que dice el informe copiado. Las que dicen «página de prueba» no son del juego: otro dibujo, con WebGL y a
15 filas por segundo. No se comparan con las de `/gm/#medir`.

| Fecha      | Qué se midió                   | Teléfono              | Mediana | 95 % | Peor  | Perdidos    | Resultado                            |
| ---------- | ------------------------------ | --------------------- | ------- | ---- | ----- | ----------- | ------------------------------------ |
| 2026-12-31 | Página de prueba, 56 px, n.º 1 | iPhone, app de Claude | 17,0 ms | 18,0 | 72,0  | 53 de 3610  | Pasa                                 |
| 2026-12-31 | Página de prueba, 56 px, n.º 2 | iPhone, app de Claude | 17,0 ms | 18,0 | 73,0  | 60 de 3609  | Pasa                                 |
| 2026-12-31 | Página de prueba, 56 px, n.º 3 | iPhone, app de Claude | 17,0 ms | 18,0 | 506,0 | 147 de 3613 | No vale: se detuvo 11,6 s sin avisar |
| 2026-12-31 | Anterior, lateral (82a11ca)    | iPhone, Safari        | 17,0 ms | 17,0 | 21,0  | 0 de 3599   | Pasa. Van 1 de 3                     |

**La carrera con Pixi todavía no se midió en ningún teléfono,** y ninguna vista se midió en Android.
