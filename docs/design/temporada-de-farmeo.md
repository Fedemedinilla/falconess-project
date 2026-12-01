# La temporada de farmeo: el grindeo singleplayer

Estado: **borrador para revisar con el dueño** (2026-11-30). Baja a detalle la temporada de una
Falconess principal como **fábrica de cajas negras** (`docs/design/flujo-de-juego.md` §2): todo lo
que el jugador hace antes de las Falconess random. Lo que dice **[ABIERTO]** no está decidido; lo
que dice **[MEDIR]** se fija con `pnpm balance:barandas` o con un lote antes de entrar.

Nada de esto toca código todavía. Cambia decisiones aceptadas (ADR-0012 a ADR-0015), así que pide
un ADR nuevo antes de implementarse (§8).

## 1. Decisiones del dueño (2026-11-30)

1. **Metas dentro de la especialidad.** Una meta puede ser de otra distancia que la de su
   especialidad, pero **nunca de la contraria**.
2. **Peregrina:** una milla antes de la final, y la **final es un Sprint**. La Travesía (Larga) sale
   de su temporada.
3. **Cernícala:** su final de Exigente pasa de milla a **Media**.
4. **Nemesis en las tres temporadas:** una rival que se arma sobre la build del jugador y crece con
   él.
   - «Nemesis» es **solo el nombre interno** (código y documentos). En el juego lleva otro nombre
     [ABIERTO], por la patente del «Nemesis System» de Warner Bros. (ADR-0012, decisión 3;
     `docs/design/temporada-v3.md`, T20).
   - Reemplaza a Milana (ADR-0015) y a Gerifalte (ADR-0012) en las temporadas. Milana y la Larga
     pasan al modo historia de Peregrina.
5. **Dos rangos: 900 y 1200.** No se bloquean con un número: el juego da una **recomendación de
   poder** (por ejemplo, «se recomiendan dos cajas de 2★ en tu stat principal»). El jugador puede
   intentar el rango 1200 cuando quiera; si no tiene con qué, pierde.
6. **Cajas: mezcla de azar y mérito (opción C).** Ni muy al azar ni tan determinista como para
   explotarlo. Algunas cosas quedan ambiguas a propósito.
7. **Abuelos:** una caja guarda también los factores de sus padres, que valen **mucho menos**. Los
   padres influyen; los abuelos influyen poco, pero existen.
8. **Afinidad: para después.** En Umamusume la afinidad está limitada porque son caballos reales
   que no pueden correr carreras que no fueron suyas. Acá el diferencial es el contrario: el
   jugador mezcla e inventa sin esa limitación.
9. **Energía como la de Umamusume** (tope 100, 30 por temporada de una principal, se recupera con el
   tiempo), con **notificación push** cuando la energía se llena.

## 2. Las metas

### 2.1 La regla «distinta sí, contraria no»

Propuesta para que la regla sea objetiva: **una meta nunca cae en una distancia donde la Falconess
tiene C.** Usa las letras que ya tienen:

| Falconess | Sprint | Milla | Media | Larga | Distancias prohibidas |
| --------- | ------ | ----- | ----- | ----- | --------------------- |
| Peregrina | A      | A     | B     | C     | Larga                 |
| Cernícala | C      | B     | A     | B     | Sprint                |
| Caracara  | C      | C     | B     | A     | Sprint y Milla        |

Letras en `packages/content/falconess/{peregrina,cernicala,caracara}.json:27-32`.

[ABIERTO] Si el dueño prefiere otra definición de «contraria».

### 2.2 Cómo quedan

Las metas de la v3 están en `packages/content/calendars/v3.json` (`goals` y `exigenteGoals`).
Pistas por distancia (`docs/BRIEF.md:265`):
- **Sprint:** Sprint.
- **Milla:** Escalera, Mirador.
- **Media:** Pista de saltos, Circuito, Escapada.
- **Larga:** Cielo abierto, Pista larga, Travesía.

|                     | Hoy                                                                        | Cambio                                               | ¿Cumple 2.1?                               |
| ------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------ |
| Peregrina, Normal   | Sprint, Mirador, Sprint, Mirador, **Travesía** (contra Milana)             | S40 queda en milla; **S48 Sprint con la Nemesis**    | Hoy no; con el cambio sí                   |
| Peregrina, Exigente | Sprint, Mirador, Sprint, Mirador, **Travesía, ganar** (contra Milana)      | Igual, con **final Sprint, ganar** contra la Nemesis | Hoy no; con el cambio sí                   |
| Cernícala, Normal   | Mirador, Escapada, Circuito, Pista de saltos                               | Se agrega la Nemesis en la última meta               | Sí                                         |
| Cernícala, Exigente | Mirador, Escalera, Circuito, Mirador, Circuito, **Escalera, ganar**        | **Final en una Media** (Circuito o Pista de saltos)  | Sí; con el cambio queda en su especialidad |
| Caracara, Normal    | Escapada, Cielo abierto, Pista larga, Cielo abierto                        | Se agrega la Nemesis en la última meta               | Sí                                         |
| Caracara, Exigente  | Cielo abierto, Pista larga, Travesía, Cielo abierto, Travesía, Pista larga | Sin cambios                                          | Sí                                         |

[MEDIR] Las metas nuevas mueven B4 (la jugadora atenta en Normal) y E1 (Exigente al nivel del
dueño): se corre `pnpm balance:barandas` entero en las dos bases antes de proponer los números
(categoría, `fieldPm` y puesto de cada meta).

### 2.3 La Nemesis

Hoy existe en la Copa de Exigente: «Gerifalte», la rival que toma el total de stats del campo × 0,95
más el 80 % de lo que el jugador tenga por encima de eso, lo reparte en las proporciones del
jugador, tiene sus letras, corre en su posición y conoce sus habilidades genéricas, pero no las
únicas ni la pasiva (ADR-0012, decisión 3).
- Los parámetros generales están en `mirrorRival: { floorPm: 950, excessPm: 800 }`
  (`packages/sim/src/rulesets/v3/constants.ts:807`).
- Cada meta la activa con `"mirrorRival": true` (`packages/content/calendars/v3.json:208` y `:215`).

**Propuesta:**
- **En Exigente:** la Nemesis de hoy, en la semifinal y la final de las tres.
- **En Normal:** una Nemesis más suave, solo en la final. Por ejemplo, el 50–60 % del excedente en
  vez del 80 %.
- **Su identidad:** en las tres temporadas es la misma rival, con su nombre de juego. Recuerda poco
  o nada: solo crece con la build. Así queda lejos de la estructura del «Nemesis System» (que
  recuerda, sube de rango y deja marcas).

[MEDIR] Qué porcentaje del excedente deja Normal desafiante sin bloquear a la jugadora atenta.

[ABIERTO] El nombre en el juego.

## 3. Los rangos

|                              | Rango 900      | Rango 1200             |
| ---------------------------- | -------------- | ---------------------- |
| Tope por stat                | 900            | 1200                   |
| Estrellas máximas de la caja | 2★             | 3★                     |
| Metas                        | las de `goals` | las de `exigenteGoals` |
| Clase de las crías           | 900            | 1200                   |

Hoy se llaman Normal y Exigente, y sus topes salen de
`statCapByDifficulty: { normal: 900, exigente: 1200 }`
(`packages/sim/src/rulesets/v3/constants.ts:799`).

**Límite técnico:** 1200 es el techo del motor de carrera congelado (`statMax`). Un rango «1200+»
pide tocar el motor, con ADR y barandas: queda para más adelante.

**Recomendación, no bloqueo.** Antes de empezar una temporada del rango 1200, el juego muestra lo
que se recomienda y lo que el jugador tiene. Por ejemplo:

> Recomendado: dos cajas con 2★ o más en tu stat principal, o una Falconess que llegue a 800 en
> Agilidad. Tus cajas: 1 de 2★ en Agilidad, 1 de 1★ en Técnica.

[ABIERTO] Qué mide la recomendación: estrellas de las cajas, la suma de sus stats, la nota media de
las últimas temporadas. Propuesta: las estrellas de las dos cajas elegidas como padres, porque es lo
que el jugador controla al empezar.

[MEDIR] Con qué cajas se pasa el rango 1200 en el 50 % de las temporadas: ese es el número que se
recomienda.

## 4. Las cajas negras

### 4.1 Cómo Umamusume genera sus factores

Resumen de la investigación del 2026-11-30 (fuentes al final):

| Color                                     | De dónde sale                             | Cómo se elige                                           | Estrellas                        |
| ----------------------------------------- | ----------------------------------------- | ------------------------------------------------------- | -------------------------------- |
| Azul (stat)                               | Uno por uma                               | Al azar entre las 5 stats                               | Al azar, según el total de stats |
| Rosa (aptitud)                            | Una aptitud en A o S                      | Al azar entre ellas                                     | Al azar                          |
| Verde (habilidad única)                   | Solo una uma de 3★                        | Su habilidad única                                      | Al azar, según el rango final    |
| Blanco (habilidades, carreras, escenario) | Cada habilidad aprendida y cada G1 ganada | Cada una tira por separado (≈ 20 %, ≈ 40 % las doradas) | Al azar, según el rango final    |

Al heredar, cada factor de los padres y de los abuelos tira su probabilidad en los eventos de
inspiración. Los abuelos rinden más o menos la mitad.

### 4.2 Cómo son hoy nuestras cajas

`createBlackBox` (`packages/sim/src/season/grade.ts:46-101`):

| Factor                     | Hoy                                                                                                                                                                                                                     | ¿Azar?                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| **Stat** (azul)            | Se sortea entre las cinco, con peso por cuánto pasa de 400; las estrellas se sortean con una tabla según el valor (`packages/sim/src/season/inheritance.ts:48-69`, `packages/sim/src/rulesets/v3/constants.ts:816-821`) | **Sí: ya es la opción C** |
| **Aptitud** (rojo)         | La mejor letra de posición; las estrellas salen de la letra                                                                                                                                                             | No                        |
| **Distancia**              | Su mejor letra de nacimiento; sube una letra, hasta B                                                                                                                                                                   | No                        |
| **Habilidades** (verde)    | Las tres primeras habilidades aprendidas (no las únicas)                                                                                                                                                                | No                        |
| **Afinidad de fabricante** | El fabricante del bastidor con más victorias                                                                                                                                                                            | No                        |

### 4.3 Propuesta (opción C en todos los factores)

| Factor                                        | Propuesta                                                                                           | Por qué                                                               |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **Stat** (azul)                               | Como hoy. [MEDIR] La tabla de estrellas por rango (900 llega a 2★, 1200 a 3★).                      | Ya mezcla mérito y suerte.                                            |
| **Aptitud** (rojo)                            | Se sortea entre sus letras en A, con peso por la letra; estrellas al azar según la nota.            | Hoy siempre da lo mismo para cada principal: no hay nada que farmear. |
| **Distancia**                                 | Se sortea entre sus distancias en A.                                                                | Una caja de Peregrina da Sprint o Milla.                              |
| **Habilidades**                               | Cada habilidad aprendida tira por separado (≈ 20 %; las raras ≈ 40 %), con estrellas según la nota. | Lo que aprendiste importa; qué queda es suerte.                       |
| **Pasiva o habilidad propia de la principal** | Solo con nota alta (por ejemplo, A o más), y con chance, no seguro.                                 | Es el premio caro del farmeo, como la verde de Umamusume.             |

**Lo ambiguo, a propósito:** el jugador ve qué factores tiene una caja y sus estrellas, pero no las
probabilidades exactas. La interfaz da pistas («la stat más alta suele quedar») en vez de números.

### 4.4 Abuelos

- Una caja guarda sus propios factores y los de sus dos padres (sin las estrellas de los padres de
  los padres: la cadena se corta en dos generaciones).
- Los factores de los abuelos **valen menos**. Propuesta: la mitad de la probabilidad de activarse
  en una inspiración y la mitad del efecto por estrella. [MEDIR]
- Al heredar, la cría tira primero los factores de sus padres y después los de los abuelos.

Hoy cada estrella vale 20 puntos de su stat al empezar y en cada inspiración, que ocurre en las
semanas 24 y 40 con una chance de 650, 800 o 900 ‰ según las estrellas
(`packages/sim/src/rulesets/v3/constants.ts:813-823`).

### 4.5 Cargas e inventario

Decidido en `flujo-de-juego.md` §4:
- **2 cargas.** La temporada de una principal hereda sin gastar; la de una random gasta 1 de cada
  caja.
- **Inventario de 20.** Cada caja se puede gastar, desarmar (da plumas plateadas) o romper.

## 5. La energía

Umamusume:
- tope de 100;
- cada carrera cuesta 30;
- se recupera 1 punto cada 10 minutos (una guía dice 5);
- el ítem «Toughness 30» se gana jugando;
- 10 de la moneda premium = 30;
- los ítems pueden pasar el tope, pero arriba de 100 no se recupera solo.

**Propuesta para Falconess:**

|                            | Valor                                                                           |
| -------------------------- | ------------------------------------------------------------------------------- |
| Tope                       | 100                                                                             |
| Temporada de una principal | 30                                                                              |
| Temporada de una random    | 0 (su costo son las cargas)                                                     |
| Recuperación               | 1 punto cada 8 a 10 minutos [MEDIR]                                             |
| Ítem de energía            | +30; se gana en misiones diarias y logros; también se compra con plumas doradas |
| Por encima del tope        | Los ítems pueden pasarlo; arriba de 100 no se recupera solo                     |
| Notificación               | Push al celular cuando la energía se llena                                      |

[MEDIR] Cuánto dura una temporada en Rápido y en Directo. El ritmo de recuperación sale de cuántas
temporadas por día se quieren para un jugador gratis.

**Nota técnica:** la notificación push y la recuperación con el tiempo necesitan un reloj que no se
pueda adelantar desde el celular. Un servidor guarda la energía y manda el push. Hoy el juego es
estático (GitHub Pages): esto entra junto con el servidor (Supabase), no antes. Mientras tanto, la
energía puede vivir en el navegador para probarla.

## 6. Afinidad (para después)

En Umamusume, la afinidad sube la chance de heredar entre umas que se «conocen» (las mismas
carreras G1, la misma familia). Está limitada porque son caballos reales.

En Falconess la ventaja es la contraria: mezclar cajas de principales distintas y armar
combinaciones que no existen. Cuando se diseñe, tiene que premiar mezclar, no castigarlo.

## 7. Lo que no entra en este documento

- La Falconess random y su temporada: es el siguiente documento.
- Las plumas plateadas por nota y por desarmar una caja: van con la economía, cuando haya números
  medidos.
- Los eventos de temporada en pausa (`docs/design/eventos-en-pausa.md`): dan variedad a la
  repetición y conviene reformularlos. Van en su propio documento.

## 8. El ADR que hace falta

Un ADR nuevo que reemplace:
- **ADR-0012:** los rangos con recomendación en vez de dificultad elegida sin guía; la Nemesis
  también en Normal.
- **ADR-0013:** los factores con azar en todos los colores, los abuelos y las cargas.
- **ADR-0014 y ADR-0015:** las metas de Peregrina y Cernícala; Milana sale de la temporada.

Va con `pnpm balance:barandas` en las dos bases, la medida del farmeo (cuántas temporadas hacen falta
para una caja 3★ buscada) y los golden de v3 regenerados si cambian.

## 9. Preguntas abiertas

1. El nombre de la Nemesis en el juego.
2. Si la regla «nunca en una distancia con C» es la definición de «contraria».
3. Qué mide la recomendación del rango 1200.
4. Qué nota hace falta para que la caja pueda traer la pasiva de la principal.

## Fuentes

- [uma.guide: Sparks & Inheritance](https://uma.guide/guides/sparks)
- [uma.guide: Parenting in Umamusume](https://uma.guide/guides/parenting-in-umamusume)
- [GameTora: Legacies](https://gametora.com/umamusume/legacies)
- [Calculadora de sparks (GitHub)](https://github.com/Connor-McDevitt/Uma-Musume-Spark-Calculator)
- [umamusu.wiki: herencia](https://umamusu.wiki/Game:Inheritance)
- [eog.gg: afinidad](https://eog.gg/games/umamusume/guides/parenting/)
- [Sportskeeda: TP explicado](https://www.sportskeeda.com/esports/tp-umamusune-pretty-derby-explained)
- [Deltia's Gaming: cómo funciona el TP](https://deltiasgaming.com/?p=280586)

Los números de la comunidad no coinciden en todo; los de este documento son referencia, no reglas.
