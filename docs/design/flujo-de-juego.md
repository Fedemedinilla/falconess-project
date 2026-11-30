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
12. **La energía se recupera con el tiempo.** El costo de cada temporada se discute en la sección 10.
13. **Los contratos se pagan con plumas plateadas.** Lo que ayuda a progresar no va detrás de un
    muro de pago.
14. **La gacha siempre tiene pity** y tiene dos formas de tirar en la misma gacha: con plumas
    plateadas o con doradas. [ABIERTO] Cómo conviven las dos: ver la sección 12.
15. **Regla de la tienda:** solo comodidad, para quien tiene plata y no tiempo. **Nunca** se vende:
    - renovar las cargas de una caja negra;
    - elegir directamente una Falconess random (en vez de un contrato);
    - nada que dé más stats, mejores probabilidades o cajas más fuertes.

## 5. Economía

### Monedas

| Moneda               | Cómo se consigue                                                                         | En qué se gasta                                                                                                                      |
| -------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Plumas plateadas** | Nota de cada temporada, ligas, contratos diarios, ítems de premio, desarmar cajas negras | Mantenimiento, lugares iniciales, consumibles comunes, contratos 1 de 3, tiradas de gacha                                            |
| **Plumas doradas**   | Compra con dinero, track pago del pase, pocas por hitos                                  | Cosméticos, lugares extra (almacén, inventario de cajas, presets de squad), pase, ítems de energía, contrato doble, tiradas de gacha |

Hoy el juego ya da una moneda por nota al cerrar la temporada: `feathers`
(`packages/sim/src/season/advance.ts:30-31`, tabla `feathersByGrade` en
`packages/schema/src/gacha.ts:31-34`). Pasa a ser la de **plumas plateadas**.

### Consumibles

- **Ítem de energía:** suma energía de entrenamiento. Se gana jugando o se compra.
- **Contrato 1 de 3:** recluta una Falconess random. Se paga con plumas plateadas.
- **Contrato doble:** quedarse con 2 de las 3. Premio de PvP o compra.

### Lugares (almacenamiento)

- Almacén de Falconess random: 12 lugares. [ABIERTO] Si se amplía con plumas doradas.
- Inventario de cajas negras: 20 lugares, ampliable con plumas doradas.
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

| Hoy                                                                                                              | Cambio                                                                                                                    | Toca                          |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| La temporada de una principal hereda dos cajas como padres, que no se gastan (ADR-0013)                          | Sigue con herencia y **no gasta cargas**. La temporada de una random también hereda, y esa sí gasta 1 carga de cada caja. | sim, schema, ADR nuevo        |
| Las metas de Peregrina siguen su historia (cuatro «salir primera» y la Larga contra Milana, ADR-0014 y ADR-0015) | Metas dentro de su especialidad. Milana y la Larga pasan a su modo historia.                                              | contenido, `balance:barandas` |
| `BlackBox` no tiene cargas (`packages/schema/src/blackbox.ts:7-34`)                                              | Agregar cargas (2), su descuento atómico al usarla, el inventario de 20 y desarmar por plumas plateadas.                  | schema, ADR                   |
| No hay Falconess random, ni almacén, ni contratos                                                                | Generador con semilla, almacén de 12, 3 titulares, contrato 1 de 3.                                                       | schema, sim, web              |
| No hay temporada para una random                                                                                 | Temporada más larga, sin historia, que gasta cajas.                                                                       | sim, contenido                |
| No hay energía                                                                                                   | Tope 100, 30 por temporada, ítem de energía.                                                                              | web y servidor                |
| `feathers` es la única moneda                                                                                    | Plumas plateadas y doradas.                                                                                               | schema, economía              |
| El PvP no existe (BRIEF §10 lo deja preparado)                                                                   | Ligas con formato y squads de 3.                                                                                          | todo, con servidor            |

## 8. Orden propuesto para construirlo

1. **La temporada de una principal como fábrica de cajas:** metas dentro de su especialidad
   (empezando por Peregrina) y cajas con 2 cargas. ADR nuevo, `balance:barandas`.
2. **Falconess random:** documento de qué es random, generador con semilla, almacén y contrato 1 de 3.
3. **La temporada de una random,** que gasta cajas.
4. **PvP:** documento del formato. Primero local contra `Build` guardadas, después en servidor.
5. **Economía y tienda:** monedas, energía, consumibles y pase.
6. **Guilds.**

## 9. Preguntas abiertas de esta capa

Resueltas el 2026-11-30:
- herencia de la principal (8), desbloqueos (11), recuperación de la energía (12), pago del
  contrato (13), pity de la gacha (14) e inventario de cajas (9);
- el costo de energía de cada temporada: **opción C** (sección 10);
- la dificultad: **opción B**, escalera de rangos con ligas por clase (sección 11);
- la gacha de dos monedas: **opción A** (sección 12).

Quedan:
1. A qué ritmo se recupera la energía.
2. Cuántas plumas plateadas da desarmar una caja (¿según su nota y las cargas que le quedan?).
3. Cómo se decide la clase de una Falconess random (sección 11, «Clase de una random»).
4. Los números de la escalera (cuántos rangos y sus topes) y de la gacha (precio por tirada, pity,
   plumas plateadas por semana).

## 10. Energía: cuánto cuesta cada temporada

**El problema:** la temporada de una random ya consume dos cargas de caja negra. Si además cuesta
energía, se cobra dos veces la misma actividad.

**Un dato que ordena todo:** una caja tiene 2 cargas y una temporada de una random gasta 2 (una de
cada padre). O sea, **cada temporada de una random gasta, en promedio, una caja entera**, y cada caja
salió de una temporada de una principal. Con la principal a 30, una random ya cuesta 30 de energía
**por adentro**, aunque no se la cobre.

| Opción                      | Principal         | Random                                              | A favor                                                                                                                                                                                       | En contra                                                                                                                                           |
| --------------------------- | ----------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Iguales**              | 30                | 30                                                  | Simple: «una temporada = 30».                                                                                                                                                                 | Cobra dos veces: en total la random sale ≈ 60 (30 por la caja que gasta + 30). Y además es más larga. Es lo que el dueño ve injusto.                |
| **B. La random más barata** | 30                | 10–15                                               | Reconoce la caja que gasta. Sigue habiendo un tope diario de crías.                                                                                                                           | Dos números para recordar. Un costo chico se siente como un impuesto sin sentido.                                                                   |
| **C. La random gratis**     | 30                | 0                                                   | **Un costo por actividad:** farmear cuesta energía; criar cuesta cajas. Nunca se cobra dos veces. Las crías quedan limitadas igual, porque las cajas salen de temporadas que cuestan energía. | Si hay cajas que no salen de temporadas (premios de liga, préstamos de Guild), esas crías no tienen tope de energía: se limita del lado del premio. |
| **D. Energía por semanas**  | 30 por 48 semanas | proporcional a su largo (ej. 40 si dura 64 semanas) | Paga por tiempo de juego.                                                                                                                                                                     | Cobra dos veces y más caro: lo peor para el jugador.                                                                                                |

**Recomendación: C.** Farmear cuesta energía y criar cuesta cajas. Es justo, se explica en una
frase y sigue el principio 10: cada recurso con un solo uso claro. Si en las pruebas las crías
resultan demasiado rápidas, se pasa a B con un costo chico, sin rehacer nada.

**Decidido por el dueño (2026-11-30): C.** La temporada de una principal cuesta 30 de energía; la
de una random no cuesta energía: su costo son las dos cargas de caja negra.

## 11. Dificultad: Normal y Exigente en este mapa

**Hoy** (ADR-0012), en la temporada de una principal:

|                      | Normal                                | Exigente                                                                    |
| -------------------- | ------------------------------------- | --------------------------------------------------------------------------- |
| Tope por stat        | 900                                   | 1200                                                                        |
| Estrellas de la caja | hasta 2★ (la 3★ pide una stat ≥ 1000) | hasta 3★                                                                    |
| Metas                | las de su calendario                  | escalera más dura y la Copa contra Gerifalte, que se arma sobre la jugadora |

**Límite técnico:** 1200 es el techo del motor de carrera congelado (`statMax`; ADR-0012, decisión
1). Una dificultad que «saltee el tope» por encima de 1200 pide cambiar el motor, con ADR y
barandas. Dentro de 1200 se puede escalonar libremente.

**Para qué sirve el tope en este mapa:** sin tope, una random criada con cajas muy buenas crece sin
límite, y el PvP se decide por quién farmeó más. Con topes, el progreso tiene escalones claros y el
PvP se puede dividir por clase.

| Opción                                          | Cómo funciona                                                                                                                                                      | A favor                                                          | En contra                                                        |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | ---------------------------------------------------------------- |
| **A. Como hoy**                                 | Dos dificultades, en las dos temporadas (principal y random).                                                                                                      | Ya existe y está medido (E1).                                    | Un solo salto grande (900 → 1200). Normal deja de servir rápido. |
| **B. Escalera de rangos** (estilo Star Savior)  | Tres o cuatro rangos, por ejemplo 900 / 1000 / 1100 / 1200. Cada uno se abre pasando el anterior, con metas más duras y cajas de más estrellas.                    | Siempre hay un siguiente objetivo. El tope ordena la progresión. | Más metas para calibrar y más barandas que medir por rango.      |
| **C. El tope en la random, no en la principal** | La principal corre con un tope fijo; la dificultad elegida solo cambia sus metas y las estrellas de la caja. La random hereda un tope según la mejor caja que use. | Junta la dificultad con la calidad de las cajas.                 | Más difícil de explicar.                                         |

**Recomendación: B en la temporada de una principal**, combinada con **ligas por clase**:
- cada liga dice su tope, por ejemplo «Clase 900» o «Clase abierta (1200)»;
- un jugador nuevo compite desde el principio, en su clase;
- Normal sigue sirviendo, para farmear cajas de la clase baja;
- los rangos altos dan las cajas de 3★.

Lo que ya existe (Normal = 900, Exigente = 1200) son los dos extremos; la escalera agrega escalones
en el medio.

**Decidido por el dueño (2026-11-30): B, la escalera de rangos, con ligas por clase**, como las
copas de Umamusume: un torneo dice su clase, y solo entran las Falconess de esa clase. A una liga
de tope 900 no entra una Falconess criada con cajas de Exigente; las demás no clasifican.

**Clase de una random** [ABIERTO]: hay dos formas de decidirla, y el dueño elige:
1. **Por sus stats finales:** entra a la liga de 900 si ninguna stat pasa de 900. Simple, pero una
   Falconess criada con cajas de Exigente que quedó por debajo de 900 entraría igual.
2. **Por la clase de sus cajas** (recomendada): la temporada de una random corre con el tope del
   rango más alto de sus dos cajas, y su `Build` lleva esa clase. Una caja de Exigente da clase
   1200, aunque las stats hayan quedado bajas. Es lo que pide el dueño: la caja define a qué copa se
   puede ir.

## 12. Gacha de dos monedas

El dueño quiere una sola gacha que se pueda tirar con plumas plateadas y con doradas.

| Opción                                | Cómo funciona                                                                                                          | A favor                                                      | En contra                                                                                 |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| **A. Mismo pozo, dos precios**        | Una tirada cuesta X plateadas o Y doradas, con las mismas tasas. El pity cuenta las tiradas de las dos monedas juntas. | Lo más simple y justo: pagar solo acelera.                   | Hay que balancear X para que se pueda llegar al pity sin pagar en una temporada del pase. |
| **B. Plateadas con límite**           | Plateadas: una tirada por día o por semana. Doradas: sin límite. Pity compartido.                                      | Controla la inflación de la moneda blanda.                   | El límite se siente como un muro.                                                         |
| **C. Pity con plateadas garantizado** | Las doradas tiran al azar. Con plateadas no se tira: se junta para el pity, que da la principal destacada segura.      | Asegura que cualquiera la consigue en la temporada del pase. | Quien juega gratis nunca vive la emoción de la tirada.                                    |

**Recomendación: A**, con el pity calibrado para que un jugador gratis activo llegue a la principal
destacada dentro de la temporada del pase. Así la principal nueva no es pay-to-win: cualquiera la
tiene; pagar solo la trae antes.

**Decidido por el dueño (2026-11-30): A.** Una sola gacha que se tira con plumas plateadas o con
doradas, mismas tasas y pity compartido. [ABIERTO] Los números: precio por tirada, pity y plumas
plateadas por semana.

## Fuentes

- Decisiones del dueño en la sesión del 2026-11-30.
- «FALCONESS — Core Loop & In-Game Monetization Design Document» (propuesta armada con Gemini):
  se tomaron el contrato 1 de 3, el almacén, los squads de 3, las cargas, las Guilds, la tienda
  cosmética y el pase. Se descartaron el clima y el suelo (ADR-0007) y la tercera moneda; las cargas
  quedaron en 2 y no en 3.
- `docs/BRIEF.md` §8 (caja negra) y §10 (multijugador, `Build` firmada).
