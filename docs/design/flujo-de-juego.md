# Flujo de juego: modos, recorrido del jugador y economía

Estado: **borrador para revisar con el dueño** (2026-11-30). Une lo que el dueño definió en la
sesión del 2026-11-30 con la propuesta de «Core Loop & Monetization» que armó con Gemini. Es la
capa de afuera: qué modos hay, cómo se conectan y qué recursos pasan de uno a otro. Lo de adentro
(qué es random en una Falconess, cómo es una carrera de PvP) va en documentos aparte.

Lo que dice **[ABIERTO]** todavía no está decidido.

## 1. La idea en una línea

El jugador dirige una escudería. Farmea **cajas negras** con las Falconess principales, las usa para
criar a sus **Falconess random** (únicas, sin historia, como los soldados de XCOM) y lleva a las
mejores a las **ligas PvP**. La historia del mundo se cuenta aparte, en los modos de historia; la
historia de cada Falconess random la pone el jugador.

## 2. Los modos

| Modo                                                                                       | Para qué                                                                                                                                            | ¿Se juega?                                                  | Qué produce                                                            |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------- |
| **Historia de Nina**                                                                       | El modo historia principal: pone al jugador en los ojos de alguien que entra al mundo, aprende cómo es y cómo funcionan sus mecánicas. Abarca todo. | No. Nina nunca es jugable: son capítulos para leer y ver.   | Conocer el mundo. [ABIERTO] Si va abriendo los otros modos.            |
| **Historia de cada Falconess principal** (Peregrina, Cernícala, Caracara y las que vengan) | Conocer al personaje: más corta, enfocada en ella y compacta en un momento del mundo.                                                               | No.                                                         | Conocerla.                                                             |
| **Temporada de una Falconess principal** (48 semanas)                                      | **Farmear cajas negras.** Cada principal es la base de una distancia y una posición.                                                                | Sí. Conserva sus mini eventos de historia.                  | **Una caja negra** de esa Falconess. No gasta cajas.                   |
| **Temporada de una Falconess random** (más larga que 48 semanas)                           | **Criar a una Falconess propia** para el PvP. Sin historia.                                                                                         | Sí.                                                         | Gasta **2 cajas** (1 carga de cada una) y deja su **`Build`** firmada. |
| **Ligas PvP**                                                                              | Competir con las Falconess propias en eventos con formato (sprint, milla, media, larga).                                                            | Sí, asincrónico: compiten las `Build` y el servidor simula. | Premios.                                                               |
| **Guilds** (más adelante)                                                                  | Lo social del final del juego: contratos semanales, préstamo de cajas, ligas de clanes.                                                             | Sí.                                                         | Premios.                                                               |

### Las Falconess principales

Son personajes con nombre, historia y modo propio. No compiten en el PvP: son las **fábricas de
cajas**. Cada una cubre una distancia y una posición, así que sus cajas sirven para criar distintos
tipos de corredora.

| Falconess | Letras de distancia (Sprint · Milla · Media · Larga) | Sus cajas sirven para |
| --------- | ---------------------------------------------------- | --------------------- |
| Peregrina | A · A · B · C                                        | cortas                |
| Cernícala | C · B · A · B                                        | medias                |
| Caracara  | C · C · B · A                                        | largas                |

Las letras son las del brief (`docs/BRIEF.md:265`, §5).

**Regla nueva para su temporada:** las metas quedan **dentro de su especialidad**. Una temporada
que se farmea para sacar una caja de sprinter no puede obligar a subir Resistencia. Hoy la final de
Peregrina es una Larga contra Milana (ADR-0015): sale de su temporada y pasa a su modo historia.
Lo mismo se revisa en Cernícala y Caracara.

### Las Falconess random

- Se reclutan con un **contrato de 1 entre 3**: salen tres generadas al azar y el jugador se queda
  con una.
- Cada una nace de su propia semilla. Qué define esa semilla (stats base, techo, letras de
  distancia y posición, rasgos, aspecto, nombre) va en su documento [ABIERTO]. Para el nombre está
  el generador de nombres compuestos (`docs/handoff/generador-de-nombres.md`, en `main`).
- No tienen historia escrita.

## 3. Cómo se conectan

```
 [Historia de Nina]  [Historia de cada principal]          ← leer
            │
            ▼
 [Temporada de una principal] ── 48 semanas, metas de su especialidad
            │ produce
            ▼
 [Caja negra] ── 2 cargas
            │ 2 cajas como padres: 1 carga de cada una
            ▼
 [Contrato 1 de 3] ─► [Almacén: 12 Falconess random] ─► [Temporada de una random]
                                                               │ produce
                                                               ▼
                       [3 titulares] ◄──────────────────── [Build firmada]
                            │
                            ▼
                     [Ligas PvP con formato] ─► premios ─┐
                            ▲                            │
                            └── «la próxima es de sprint: farmeo cajas de cortas» ◄┘
```

### El recorrido del jugador

**Primera vez** [ABIERTO: el orden exacto]
1. Título → Historia de Nina, capítulo 1: qué es el mundo y qué son las Falconess.
2. Su primera temporada con una principal, que hace de tutorial del entrenamiento: su primera caja.
3. Su primer contrato 1 de 3: su primera Falconess random.
4. Su primera temporada random con dos cajas → su primera `Build` → su primera liga.

**El bucle de siempre**
1. Mira la próxima liga y su formato: por ejemplo, sprint.
2. Elige qué Falconess random va a criar o a mejorar.
3. Farmea cajas con la principal que le sirve. Puede mezclar: una de Peregrina y otra de una
   principal nueva de milla que corre de Pelotón, para sumar sus habilidades o correr en otra
   posición.
4. Hace la temporada de su random con esas dos cajas.
5. Lleva la `Build` a la liga.
6. Con los premios vuelve a empezar.

**Por qué se repite:** las cajas se gastan, las ligas cambian de formato, cada temporada sale
distinta y cada Falconess random es única.

## 4. Reglas que decidió el dueño (2026-11-30)

1. **Cajas negras: 2 cargas.** Criar a una random gasta 1 carga de cada una de sus dos cajas. Con 0
   cargas la caja desaparece.
2. **Energía de entrenamiento** (como en Umamusume):
   - tope de 100 puntos;
   - cada temporada cuesta 30, así que con el tope se juegan tres seguidas y quedan 10;
   - para seguir, un ítem de energía que se gana jugando o se compra en la tienda.
   - [ABIERTO] Si se recupera con el tiempo, a qué ritmo, y si la temporada de una principal y la
     de una random cuestan lo mismo.
   - **PvP y Guilds no gastan energía.**
3. **Sin clima ni tipo de suelo** por ahora. Coincide con ADR-0007 (pistas sin biomas): la variedad
   la dan las pistas y sus perfiles.
4. **Contrato doble** (quedarse con 2 de las 3 de un contrato): es un consumible. Se gana como
   premio de ligas o torneos PvP, y también se compra en la tienda.
5. **Almacén de 12 Falconess random, y 3 titulares**: las que representan al jugador en el PvP y en
   otras actividades.
6. **Dos monedas:**
   - **Plumas plateadas**, la moneda del juego: se ganan jugando.
   - **Plumas doradas**, la premium: se compran.
7. **La gacha trae nuevas Falconess principales**, una por temporada del pase. Cada una suma otra
   combinación de distancia y posición, y por lo tanto otras cajas para mezclar. Ejemplo: después de
   Peregrina, una de milla que corre de Pelotón.

### Decisiones del dueño, segunda ronda (2026-11-30)

8. **La temporada de una principal lleva herencia y no gasta cajas.** Por ejemplo, Peregrina con
   una caja de Caracara y otra de Cernícala como padres: las cajas vuelven al inventario con sus
   cargas intactas. Solo la temporada de una random gasta cargas.
9. **Inventario de 20 cajas negras.** Con el inventario lleno, el jugador decide qué hacer con cada
   caja:
   - **gastarla** en una random (sus dos cargas);
   - **desarmarla**, que da plumas plateadas;
   - **romperla**, para hacer lugar.

   Se pueden comprar más lugares, pero 20 alcanzan para jugar sin pagar.
10. **Principio de recursos: que se puedan gastar, no que se rompan solos.** Nada se desgasta por
    usarlo de forma normal: no queremos «el hacha que se rompe al tercer árbol» y un inventario de 30
    hachas. Cada recurso tiene un uso que lo consume si el jugador quiere, y una forma de renovarse.
11. **Todos los modos están abiertos desde el principio.** Cuando se consigue una principal nueva
    (por ejemplo, de la gacha), se tiene todo con ella: su historia y su temporada.
    [MÁS ADELANTE] Un sistema de afecto por detrás, como en Umamusume, donde el afecto con una
    Falconess abre más capítulos de su historia. Por ahora no se implementa.
12. **La energía se recupera con el tiempo.** El costo de cada temporada se discute en la sección 6.
13. **Los contratos se pagan con plumas plateadas.** Lo que ayuda a progresar no va detrás de un
    muro de pago.
14. **La gacha siempre tiene pity** y tiene dos formas de tirar en la misma gacha: con plumas
    plateadas o con doradas. [ABIERTO] Cómo conviven las dos: ver la sección 8.
15. **Regla de la tienda:** solo comodidad, para quien tiene plata y no tiempo. **Nunca** se vende:
    - renovar las cargas de una caja negra;
    - elegir directamente una Falconess random (en vez de un contrato);
    - nada que dé más stats, mejores probabilidades o cajas más fuertes.

## 5. Economía

### Monedas

| Moneda               | Cómo se consigue                                                  | En qué se gasta                                                                                                                 |
| -------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **Plumas plateadas** | Nota de cada temporada, ligas, contratos diarios, ítems de premio | Mantenimiento, lugares iniciales, consumibles comunes, [ABIERTO] contratos 1 de 3                                               |
| **Plumas doradas**   | Compra con dinero, track pago del pase, pocas por hitos           | Cosméticos, lugares extra (almacén, bóveda de cajas, presets de squad), pase, ítems de energía, contrato doble, [ABIERTO] gacha |

Hoy el juego ya da una moneda por nota al cerrar la temporada: `feathers`
(`packages/sim/src/season/advance.ts:30-31`, tabla `feathersByGrade` en
`packages/schema/src/gacha.ts:31-34`). Pasa a ser la de **plumas plateadas**.

### Consumibles

- **Ítem de energía:** suma energía de entrenamiento. Se gana jugando o se compra.
- **Contrato 1 de 3:** recluta una Falconess random. [ABIERTO] Si es un ticket o un costo en plumas.
- **Contrato doble:** quedarse con 2 de las 3. Premio de PvP o compra.

### Lugares (almacenamiento)

- Almacén de Falconess random: 12 lugares. [ABIERTO] Si se amplía con plumas doradas.
- Bóveda de cajas negras: [ABIERTO] cuántos lugares.
- Presets de squad: [ABIERTO].

### Pase de temporada

- **Track gratis:** plumas plateadas, contratos, materiales, un cosmético.
- **Track pago:** cosméticos de la temporada, parte de las plumas doradas de vuelta y comodidades
  (por ejemplo, acelerar animaciones).

## 6. Pay-to-win: dónde está la línea

**Principio:** quien paga no puede tener corredoras con más stats, mejores probabilidades de
entrenamiento ni cajas o Falconess random más fuertes que quien no paga.

Tres decisiones del dueño **compran tiempo** y conviene dejarlas por escrito, porque rozan esa
línea:

1. **Ítems de energía comprables:** pagar permite farmear más temporadas por día. No da más poder
   por temporada.
2. **Contrato doble comprable:** pagar da más opciones al reclutar. No cambia las probabilidades.
3. **Gacha de Falconess principales:** si una principal nueva solo sale pagando, sus cajas (otra
   combinación de distancia y posición) son ventaja en el PvP.

[ABIERTO] Cómo se compensa:
- límites por semana para lo comprado;
- la principal nueva conseguible con plumas plateadas o con pity;
- el mismo contrato doble como premio de PvP, que ya está decidido.

El schema ya protege una regla estructural: la gacha solo puede traer Falconess o alas, nunca
piezas ni rasgos (`packages/schema/src/gacha.ts:4-8`).

## 7. Lo que cambia en lo que ya existe

| Hoy                                                                                                              | Cambio                                                                                                                                                                       | Toca                          |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| La temporada de una principal hereda dos cajas como padres (ADR-0013)                                            | La de una principal **no gasta cajas**: solo las produce. La herencia pasa a la temporada de una random. [ABIERTO] Si la de una principal puede llevar padres sin gastarlos. | sim, schema, ADR nuevo        |
| Las metas de Peregrina siguen su historia (cuatro «salir primera» y la Larga contra Milana, ADR-0014 y ADR-0015) | Metas dentro de su especialidad. Milana y la Larga pasan a su modo historia.                                                                                                 | contenido, `balance:barandas` |
| `BlackBox` no tiene cargas (`packages/schema/src/blackbox.ts:7-34`)                                              | Agregar cargas (2) y su descuento atómico al usarla.                                                                                                                         | schema, ADR                   |
| No hay Falconess random, ni almacén, ni contratos                                                                | Generador con semilla, almacén de 12, 3 titulares, contrato 1 de 3.                                                                                                          | schema, sim, web              |
| No hay temporada para una random                                                                                 | Temporada más larga, sin historia, que gasta cajas.                                                                                                                          | sim, contenido                |
| No hay energía                                                                                                   | Tope 100, 30 por temporada, ítem de energía.                                                                                                                                 | web y servidor                |
| `feathers` es la única moneda                                                                                    | Plumas plateadas y doradas.                                                                                                                                                  | schema, economía              |
| El PvP no existe (BRIEF §10 lo deja preparado)                                                                   | Ligas con formato y squads de 3.                                                                                                                                             | todo, con servidor            |

## 8. Orden propuesto para construirlo

1. **La temporada de una principal como fábrica de cajas:** metas dentro de su especialidad
   (empezando por Peregrina) y cajas con 2 cargas. ADR nuevo, `balance:barandas`.
2. **Falconess random:** documento de qué es random, generador con semilla, almacén y contrato 1 de 3.
3. **La temporada de una random,** que gasta cajas.
4. **PvP:** documento del formato. Primero local contra `Build` guardadas, después en servidor.
5. **Economía y tienda:** monedas, energía, consumibles y pase.
6. **Guilds.**

## 9. Preguntas abiertas de esta capa

1. ¿La temporada de una principal lleva padres (sin gastarlos) o va siempre sin herencia?
2. ¿Los modos se desbloquean con la Historia de Nina, o están todos abiertos desde el principio?
3. Energía: ¿se recupera con el tiempo? ¿Cuesta lo mismo la temporada de una principal que la de una
   random?
4. ¿Cómo se paga el contrato 1 de 3: ticket o plumas plateadas?
5. Gacha: ¿con qué moneda? ¿Hay pity? ¿La principal nueva se puede conseguir sin pagar?
6. ¿Dónde entra la dificultad Exigente (ADR-0012) en este mapa: la temporada de una principal, la
   de una random o las dos?
7. ¿Cuántos lugares tiene la bóveda de cajas?

## Fuentes

- Decisiones del dueño en la sesión del 2026-11-30.
- «FALCONESS — Core Loop & In-Game Monetization Design Document» (propuesta armada con Gemini):
  se tomaron el contrato 1 de 3, el almacén, los squads de 3, las cargas, las Guilds, la tienda
  cosmética y el pase. Se descartaron el clima y el suelo (ADR-0007) y la tercera moneda; las cargas
  quedaron en 2 y no en 3.
- `docs/BRIEF.md` §8 (caja negra) y §10 (multijugador, `Build` firmada).
