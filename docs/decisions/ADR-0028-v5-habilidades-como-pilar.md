# ADR-0028 · La v5: el taller solo enseña habilidades, sin Némesis, y las habilidades como pilar

- **Estado:** aceptada por el dueño (2026-12-09). Decisiones del dueño en el hilo de la
  reestructuración: «Sacar lo que sobra del taller. Bastidores. Piezas, todo ese menú del Taller.
  Dejando solo las Skills», «Poner la Nemesis en PAUSA. Sacarla de las temporadas, y archivar la
  idea» y «darle más peso a las habilidades». En tarjetas de decisión eligió una **v5 nueva** (la v4
  queda igual byte a byte) y que la v5 **no se active** hasta que entren las habilidades nuevas.
- **Alcance:** nace el ruleset v5 como copia de la v4. Este ADR registra las tres partes y en qué
  tarea entra cada una:
  - F-4 (este PR): el taller de la v5 solo enseña habilidades;
  - F-5: la Némesis sale de `calendars/v5.json` y su diseño se archiva;
  - F-7 en adelante: las condiciones nuevas de las habilidades y el catálogo (informe F-3).
- **Relacionadas:** ADR-0011 (la v3 y las alas neutras), ADR-0018 (la visita al taller),
  ADR-0012 y ADR-0019 (la Némesis), ADR-0020 (pistas y descuentos de habilidades), ADR-0027 (cómo
  nació la v4). Informe F-3: «Cómo arma Umamusume sus habilidades, y qué tomamos para Falconess»
  (Claude Doc del 2026-12-09).

## Contexto

Desde la v3 las alas son neutras (`flight.neutralFrames`, `packages/sim/src/race/entry.ts`): en la
carrera no cuentan las piezas, las peculiaridades, la pasiva del bastidor ni la durabilidad. Solo
queda el estilo, que da la posición por defecto. Aun así, el taller sigue ofreciendo cambiar de
alas, y el esquema y el contenido siguen cargando piezas, peculiaridades y reparación. En la
temporada del 2026-12-09 el dueño terminó con 730 puntos de habilidad sin gastar y una sola
habilidad: las habilidades no eran una decisión.

## Decisiones

1. **Nace la v5 como copia de la v4.** `packages/sim/src/rulesets/v5/constants.ts` y
   `RULESET_V5` en `rulesets/index.ts`. Carrera, temporada, letras y Técnica son las de la v4.
   `CURRENT_RULESET` sigue en la v4 hasta que entren las habilidades nuevas (decisión del dueño).
   La v1 a la v4 no cambian: nada de la v5 las toca.
2. **El taller de la v5 solo enseña habilidades** (`Ruleset.workshop.skillsOnly`). Una entrada
   `workshop` o `workshop:visit` con otra operación (`equip-frame`, `install-part`, `remove-part`,
   `repair`, `reroll-quirks`) se rechaza. Las alas son las que se eligen al armar el hangar, como
   hoy al empezar: la del estilo de su posición preferida, o la primera. En la web, el taller de la
   v5 no tiene la pestaña de alas.
3. **Sin peculiaridades en la v5.** Al empezar no se sortean (`frameQuirks` vacío). En la carrera ya
   no contaban (alas neutras). El sorteo de la v4 no cambia.
4. **Salen las habilidades atadas al calor y a la durabilidad** (`Ruleset.workshop.retiredSkills`):
   `cool-head` (enfría el calor) e `iron-wings` (protege la durabilidad, que desde la v3 no se
   gasta). En la v5 no se aprenden y las rivales no las llevan. Sus archivos quedan para la v1-v4.
   - Quedan `obstacle-armor` y `scrap-armor` (la pasiva de Caracara): su armadura es contra saltos
     fallados y agua, no contra la chatarra (dueño, 2026-12-09).
   - `heat-to-energy` es la pasiva de un bastidor (`frames/horizon.json`) y con alas neutras ya no
     corre.
   - Las partes de calor y protección de dos únicas (`wind-hover` enfría, `scavenger-stride`
     protege) se revisan con el kit de cada Falconess en F-7, sin cambiar su archivo en la v4.
5. **El calendario de la v5 nace igual al de la v4** (`calendars/v5.json`) y la tabla de plumas
   también (`gacha.json`, `feathersByRuleset.v5`). F-5 le sacó la Némesis: ninguna meta de la v5
   trae `mirrorRival` (27 en la v4) y el diseño queda en `docs/design/archivo/nemesis.md`.
6. **Las condiciones nuevas de habilidad** (posición de carrera, distancia, duración según el largo,
   blanca y dorada) son reglas de motor de la v5, aprobadas por el dueño el 2026-12-09 en el informe
   F-3. Entran con su propia sección de este ADR, antes de que la v5 se active.
7. **Condiciones de habilidad de la v5** (F-7b, plan aprobado por el dueño el 2026-12-09, fichas en
   F-7a). Se resuelven al inscribir a la corredora en la carrera (`skillsForRace` en
   `packages/sim/src/race/entry.ts`), no dentro del motor: el motor de la v3 y la v4 y el registro de
   carrera no cambian, y no hay golden que regenerar.
   - `trigger.runningPosition` (Punta, Pelotón, Acecho, Remate): la habilidad entra a la carrera solo
     si corre en esa posición.
   - `trigger.distance` (Sprint, Milla, Media, Larga): entra solo si la pista es de esa distancia, con
     la misma regla que las letras de distancia (`distanceOfLength`).
   - La duración se estira con el largo: `floor(ticks × largo / 2000)` (`SKILLS.durationRefM`). 2000 m
     y no los 1000 m de Umamusume, para que las duraciones de hoy no cambien de escala. El tope de la
     duración congelada (`RaceSkillEffect.durationTicks`) sube de 300 a 600: Long Tide en la Travesía
     llega a 540.
   - `rulesets` en la habilidad: las versiones en que existe; sin el campo, en todas, como hasta hoy.
     Una sola puerta, `skillAvailable`, la junta con las retiradas (§4) y la usan el taller, las
     rivales, los eventos, la lista del taller y la política de referencia. El lote de carrera
     (`sim:batch`) no mide las habilidades con `rulesets`: tienen su propio informe (F-7c).
   - Salen de la v5, por pisarse con las nuevas (dueño, 2026-12-09: «no dejemos habilidades basura»):
     `lead-guard`, `last-gasp` y `pack-shadow`. Quedan las de terreno, `second-wind` y `clean-start`.
   - Sin `ruleset.skills` (v1-v4) nada de esto corre: las habilidades pasan igual que antes.
   - Una rival sortea sus habilidades del total de la v5 y pierde al inscribirse las que no son de su
     posición o de la distancia: corre con menos de `rivalMaxSkills`. F-7c lo mide antes de decidir si
     el sorteo filtra por rival.
   - **Dorada sobre blanca** (F-7b.2, dueño 2026-12-09: «la dorada reemplaza a la blanca cuando se
     compra»): `upgradeOf` en la dorada nombra su blanca. El taller no la vende sin la blanca y, al
     comprarla, la dorada ocupa el lugar de la blanca (no cuenta para el tope de 6); una blanca ya
     mejorada no se vuelve a comprar. Un evento la enseña con la misma regla, y una rival que sortea
     las dos lleva solo la dorada (sin mover sorteos). El contenido se valida: blanca y dorada son
     activas genéricas, de un solo nivel, con el mismo disparador, y cada blanca tiene a lo sumo una
     dorada, y la dorada solo existe en rulesets donde existe su blanca. Como ocupa un lugar, en la
     nota de la temporada vale lo mismo que la blanca (`scorePerSkill`): el peso de una habilidad en
     la nota es de F-9. Sin contenido con `upgradeOf` (v1-v4) nada cambia.
8. **Un kit por Falconess** (F-8, plan aprobado por el dueño el 2026-12-11), como las habilidades
   propias de una trainee y las Support Cards de Umamusume. Todo vive en `Ruleset.workshop.kit`
   (`KitKnobs`) y en F-8a queda apagado (`KIT_OFF`); sin `workshop` (v1-v4) no corre nada.
   - **Kit:** `skillKit` en la Falconess, hasta dos blancas con dorada. Al empezar, cada blanca del
     kit y su dorada reciben `kitHintPm` ‰ de pista, sumadas a las de las cajas y con su tope
     (`skillDiscountMaxPm`).
   - **La dorada pide pista** (`goldNeedsHint`): una dorada se aprende solo si su blanca está en el
     kit o si una pista la trajo (caja, cuadrilla). Las blancas siguen abiertas para todas.
     **Reemplazado (2026-12-23):** en una temporada con repertorio, el taller solo enseña las blancas de
     esa Falconess, sus doradas y lo que abrieron sus cajas (ADR-0042).
   - **Pistas de cuadrilla:** `crew.hints` lista sus familias. Cada cuadrilla presente en el
     entrenamiento que hizo da, con `crewHint.chancePm` ‰, la pista de una familia de su lista
     (`stepPm` ‰ en la blanca y en la dorada). El sorteo usa su propio stream,
     `${seed}/crew-hint/${turn}`, así que ningún sorteo de la temporada se mueve.
   - **La dorada del vínculo** (dueño, 2026-12-11, como una Pal con la amistad al máximo): la
     primera vez que el vínculo con una escudería llega a `bondMax` (100; el vínculo no baja, así
     que es una vez por temporada), su cuadrilla enseña `crew.bondGold` y la blanca de esa dorada:
     las dos quedan con al menos `bondGoldPm` ‰ y la dorada se desbloquea. No se aprenden gratis:
     se compran en el taller y ocupan lugar recién al comprarlas. Una blanca ya aprendida no recibe
     nada; con la dorada ya aprendida no pasa nada. El vínculo sube como en la v3 (14 por
     entrenamiento con la cuadrilla, 10 por Salida).
   - **Una única es de su ruleset:** `uniqueSkillsOf` filtra `uniqueSkills` con `skillAvailable`.
     Una única que solo existe en la v5 no entra en una temporada v4 ni en su caja. Las únicas de
     hoy no tienen `rulesets`, así que v1-v4 dan lo mismo.
   - **Suspensión y Zancada en la v5** (F-8b.2): `wind-hover-v5` y `scavenger-stride-v5` son las de
     siempre sin el enfriamiento y sin la protección de las alas, que la v5 no tiene. Las viejas, y
     sus heredadas, se retiran en la v5 (§4). Cernícala y Caracara listan las dos versiones y cada
     ruleset toma la suya. No se usa `rulesets` en las viejas porque el lote de carrera no mide las
     habilidades con `rulesets` y la v4 se habría movido.
   - Las rivales siguen sin kit hasta F-10. Ningún campo se renombra: `skillKit`, `hints` y
     `bondGold` son nuevos y opcionales, y el contenido se valida (cada uno es una familia con
     dorada; `bondGold` es una dorada).
9. **Precios de la v5** (F-9b, plan F-9 «Precios», opción B, dueño 2026-12-12): la v5 cobra sus
   habilidades por escalones en su propia tabla, `Ruleset.workshop.skillPrices`: una blanca de
   posición o de distancia 80, una blanca genérica 100 y una dorada 160. `skillCost` toma el precio
   de la tabla antes que el `cost` de la habilidad, y la pista descuenta su ‰ sobre ese precio. La
   tabla vive en el ruleset y no en cada archivo porque siete blancas genéricas (`canyon-sense`,
   `clean-start`, `corner-carver`, `gravity-friend`, `hill-lungs`, `second-wind`,
   `water-skimmer`) también se venden en la v4, que conserva su `cost`. La única de otra Falconess
   sigue costando `uniqueLearnCost`. Sin `skillPrices` (v1-v4) nada cambia.
   F-10.1 (plan F-10, opción A, dueño 2026-12-14): Salida limpia valía +5,4 m y Largada de rayo
   +11,7 m en la v5, contra ≈ 1 m de una genérica de 100. La v5 retira `clean-start` (la v4 la
   conserva) y corre `clean-start-v5` (aceleración 0,05, ≈ 1,0 m); la dorada queda sobre ella con
   0,1 (≈ 2,3 m). Desde ahí son seis las blancas genéricas que la v5 comparte con la v4.
   F-10.2 (opción A, dueño 2026-12-15): Escapada final y Fuga imposible disparan en la mitad de
   adelante (`positionRange` 0-0,5, puestos 1 a 4 de 8; antes 0-0,15, puestos 1 y 2, en el 31 %
   de las carreras de Punta) y valen 0,72 y 1,60 m, como las otras patadas. Salida del pelotón y
   Hueco abierto pasan de aceleración a velocidad (0,6 y 1,2) desde atrás (0,6-1,0, puestos 6 a
   8, segunda tarjeta de F-10.2), sin compartir ningún puesto con Salto de acecho (0,3-0,7,
   puestos 4 y 5): 0,55 y 1,22 m.
   Las ocho doradas son SR (F-9b.2, opción B del plan): una caja guarda una dorada con la chance de
   una SR (`skillKeepPm`, 400 ‰ contra 200 ‰ de una R) y su blanca sigue siendo R. Las doradas
   solo existen en la v5, así que la v4 no se mueve.
   En la nota de la temporada una dorada aprendida suma `workshop.scorePerGold` 40 en vez de
   `scorePerSkill` 20 (F-9c.2, plan F-9c, dueño 2026-12-13); la blanca sigue en 20. Así se cumple
   lo que §7 dejaba para F-9. Sin `scorePerGold` (v1-v4) toda habilidad vale 20.
10. **El kit de las rivales** (F-10.5, plan F-10 frente 6, dueño 2026-12-18 «sin doradas, como
    la jugadora»). Reemplaza el «las rivales siguen sin kit hasta F-10» de §8. En la v5
    (`field.rivalKit`), cada rival sigue sorteando `min(rivalMaxSkills, fl(turno,
    rivalTurnsPerSkill))` habilidades, pero solo entre las que pueden dispararse en su carrera: las
    blancas de su posición, las de la distancia de la pista y las genéricas (`rivalKitPools`,
    `packages/sim/src/race/field.ts`). Nunca saca una dorada, porque una dorada pide pista
    (`goldNeedsHint`) y ella no tiene. Antes sorteaba de todo el pool genérico (30 habilidades, 8
    doradas), y solo la mitad de lo que sacaba entraba a la carrera (`skillsForRace`). El sorteo
    usa su propio `Rng(`${raceSeed}/rival-kit`)` y el barajado viejo de `/field` se sigue
    consumiendo, así que bastidores, stats y carriles no se mueven. La Némesis y las rivales con
    nombre conservan sus habilidades. Sin `rivalKit` (v1-v4) nada cambia.
11. **Las finales Exigente sin Némesis** (F-10.6, dueño 2026-12-19 «las tres, como en la
    tabla»). F-5 sacó la Némesis de las metas de la v5 y la final Exigente (T48) quedó fácil: E1
    daba Peregrina 98,8 %, Caracara 89 % y Cernícala 84,4 % (banda 55-85). Con la palanca de cada
    Falconess (ADR-0014), el `fieldPm` de su T48 en `calendars/v5.json` sube: Peregrina 900 → 1200,
    Cernícala 1155 → 1200 y Caracara 1155 → 1250. Solo se mueve la lista Exigente, así que la
    Normal (B4) no cambia. E1, 1000 temporadas por base: 81,4 / 77,2, 80,0 / 80,6 y 74,6 / 69,7.
    La escala de toda la lista no alcanzaba (× 1,15 dejaba a Peregrina en 92 / 91), y volver a
    poner la Némesis chocaba con su pausa. La v4 conserva sus finales con Némesis.
12. **El log dice qué cuadrilla dio cada pista** (F-10.7b, dueño 2026-12-19, tarjeta «Ampliar el
    log de la semana»). Cinco familias se repiten entre cuadrillas, así que comparar `skillHints`
    no dice cuál la dio cuando entrenan dos juntas. `TurnLogEntry.hints` (opcional) guarda cada
    pista que cambió algo: `{ source: "crew", crew, skill }` con la blanca de la familia al
    entrenar, y `{ source: "bond", crew, skill }` con la dorada que enseña el vínculo al máximo.
    No se escribe cuando la pista no cambió nada (tope del descuento o dorada ya aprendida). La
    web lo lee para poner «Pista: X» sobre la cuadrilla en el resultado del entrenamiento. Es un
    campo nuevo, no un renombre. Solo lo escribe un ruleset con kit, así que v1-v4 quedan iguales
    byte a byte y ningún golden cambia. Ningún sorteo se mueve.
13. **Las metas de Alcotana y Eleonora, y su entrada a B4 y E1** (etapa 3, paso 2, dueño
    2026-12-21 y 2026-12-22). Las dos salen en la gacha y ninguna baranda las medía. Con las
    metas que traían de la v4 les sobraba: pasaban la Normal en 91 a 96 % de las temporadas y la
    Exigente en 94 a 99,6 %. La palanca es el `fieldPm` de sus propias metas (ADR-0014), en
    `calendars/v5.json`:

    | Falconess | Lista    | Semanas             | Antes                   | Ahora                    |
    | --------- | -------- | ------------------- | ----------------------- | ------------------------ |
    | Alcotana  | Normal   | 10, 20, 30, 40 y 48 | 735, 735, 893, 893, 945 | 800, 790, 950, 930, 1100 |
    | Alcotana  | Exigente | 48                  | 900                     | 1310                     |
    | Eleonora  | Normal   | 12, 24, 36 y 46     | 940 en las cuatro       | 980, 1030, 1040, 1040    |
    | Eleonora  | Exigente | 48                  | 1100                    | 1260                     |

    Con eso Alcotana da 80,8 / 82,5 % en B4 y 80,0 / 77,6 % en E1; Eleonora, 79,9 / 79,1 % y 81,2 /
    77,8 % (v3a / v3b; 1000 temporadas por base en B4 y 500 en E1). Subir toda la lista por igual
    también servía para B4, pero dejaba la dificultad en metas del medio: en Alcotana la que más
    cortaba era la T40, y así vuelve a ser la final. Las dos entran a las listas `falconess` de B4
    y E1 en `barandas.json`; los umbrales no se tocan. Sus metas pasan a pesar en B3, que con las
    cinco se mueve hasta 0,2 puntos y sigue frágil por la Remate a 750 (22,15 %).

    El crecimiento de Eleonora (Resistencia 0,2 y Agilidad 0,1) no entra acá: vive en
    `packages/content/falconess/eleonora.json`, que leen todas las versiones, y movería las
    partidas viejas (v1-v4). Lo resolvió ADR-0041 (2026-12-22): el crecimiento va en el calendario de la
    v5, y con él las metas de Eleonora suben a 1030, 1080, 1090 y 1090 en Normal y a 1330 en la final
    Exigente.
14. **Margen para B3, B4 y E1** (dueño 2026-12-22, card «Los tres ajustes»). Las tres pasaban, pero tan
    cerca del borde que un cambio neutro, con solo volver a sortear las carreras, podía dejarlas en rojo
    (`docs/auditorias/2026-12-22-motor.md` §6). Todo va en `calendars/v5.json`:

    | Baranda | Cambio                                                      | Antes (v3a / v3b) | Ahora (v3a / v3b) |
    | ------- | ----------------------------------------------------------- | ----------------- | ----------------- |
    | B3      | Pista del mes 1: de la Pista larga al Mirador; Remate a 750 | 22,15 / 22,63 %   | 22,45 / 22,92 %   |
    | B4      | Metas Normal de Caracara × 1,015 (1076 → 1092, 1023 → 1038) | 86,1 / 86,7 %     | 83,1 / 83,6 %     |
    | E1      | Final Exigente de Peregrina, 1200 → 1220                    | 82,8 / 79,5 %     | 80,6 / 75,7 %     |

    B4 y E1, 1000 temporadas por base; B3, las 1600 carreras por celda de la baranda. La diferencia entre
    la Falconess que más pasa y la que menos baja de 9 a unos 6 puntos (el tope es 12). El riesgo de que
    B3 dé rojo por puro ruido baja de 29 a 8 %, pero la Remate a 750 sigue marcada frágil: su intervalo
    todavía toca el 22 %.

    La temporada no ofrece carreras opcionales todavía (`packages/schema/src/calendar.ts`), así que la
    pista del mes solo pesa en B3 y quien juega no la ve. Las letras de pista no cambian: la semana de
    referencia del Mirador está fija y la de la Pista larga sale de una meta.

    Una partida v5 de Caracara a medio jugar se repite con las metas nuevas y puede no abrirse (ADR-0041): el
    15 % de las guardadas en la semana 20 y el 32 % de las de la semana 40, con la jugadora de referencia. A
    las de Peregrina no les pasa: solo cambia su última carrera.

    **Nota de cambio para el jugador:** «Las rivales de las metas de Caracara y de la final Exigente de
    Peregrina son un poco más fuertes.»

## Consecuencias

- Una partida v4 se repite igual. Una caja v4 sirve de padre en la v5 (`heritable`); si trae una
  habilidad retirada, su pista no se puede usar.
- La v5 se calibra una sola vez, cuando tenga las habilidades nuevas y no tenga Némesis: ahí corren
  las barandas B1-B8 y E1 sobre la v5.
- El esquema de las operaciones del taller (`WorkshopOp`) no cambia: la v1 a la v4 las siguen
  usando.
