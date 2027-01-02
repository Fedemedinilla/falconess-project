# Roadmap de Falconess

Versión 1.5 · 2026-12-22 · Fuente de verdad del diseño: `docs/BRIEF.md` y
`docs/design/flujo-de-juego.md`.

Reemplaza al plan del MVP de 30 días, que se siguió hasta su fase 2 y quedó atrás con el cambio de
rumbo del 2026-11-30. Está archivado en `docs/roadmap-mvp-2026-11.md`. Las referencias viejas a
«ROADMAP §0–§9» o a los días D1–D37 apuntan a ese archivo.

## Cómo leerlo

Las etapas van en orden: cada una se apoya en la anterior. Se trabaja en una sola a la vez, salvo lo
transversal (§11) y el arte de la carrera (§13), que avanza en paralelo desde el 2026-12-30.

- ✅ hecho y mergeado
- 🟣 hecho, en un PR esperando merge
- 🟡 en parte: lo hecho está mergeado y falta el resto
- ⬜ pendiente
- 👤 necesita una decisión o una aprobación del dueño
- 🔧 para mantenimiento: no frena nada y se hace cuando se toque esa parte

**Foco actual: cerrar la etapa 3.** De la gacha y el roster queda solo el paso 4, Alcotana y Eleonora.
Después de las auditorías del 2026-12-22 (§12), el plan del dueño es cerrar lo que se pueda y dejar el
resto para mantenimiento. De la etapa 2 falta medir con una persona cuánto dura una temporada repetida.
Desde el 2026-12-03 toda prueba juega como quien ya tiene cajas: dos padres de otras Falconess (§11,
«Pruebas con dos cajas»).

## El juego en una línea

Farmeás cajas negras con las temporadas de tus principales; con esas cajas criás a tus Falconess
random, y con ellas competís en ligas PvP por clase.

---

## 1. Base del juego ✅

Todo lo que existía antes del cambio de rumbo. El detalle está en `docs/roadmap-mvp-2026-11.md` §0 y
en los ADR 0001–0018.

- ✅ **Simulación pura y determinista:** temporada de 48 semanas, carrera de vuelo v3 congelada
  (ADR-0010, 0011) y 8 barandas de balance.
- ✅ **Las tres principales con temporada completa,** dificultades Normal y Exigente (ADR-0012) y
  herencia con inspiraciones (ADR-0013).
- ✅ **Juego para el celular:**
  - flujo por beats (ADR-0017);
  - vista lateral y en primera persona;
  - escenas de historia de Peregrina;
  - música;
  - castellano e inglés.
- ✅ **Demo pública** en GitHub Pages y demo del Modo Historia de Nina.

## 2. La temporada de una principal como fábrica de cajas ✅

`docs/design/temporada-de-farmeo.md`, `docs/design/economia-roadmap.md` (fases E0–E1).

- ✅ **Metas dentro de la especialidad,** la Nemesis (Gerifalte) en las tres temporadas y las escenas
  de la Larga al modo historia (ADR-0019, PR #27).
- ✅ **Cajas con suerte:** abuelas a la mitad, descuento de habilidades, única aprendible y 2 cargas
  (ADR-0020, PR #34).
- ✅ **Versión game master** (`/gm/`) y la recomendación del rango 1200 (PR #34).
- ✅ **Cuenta de plumas plateadas, desarmar, inventario lleno, botellas ganadas y GM completa**
  (ADR-0021, PR #37 y #42).
- ✅ **Simulador de economía** (`pnpm econ:sim`), gacha pura con spark y duración de temporada
  medida (PR #37).
- ✅ **Los primeros números** (`docs/design/economia-e0.md` §7, PR #43): plumas ×0,08 con tabla propia
  de v3, desarme ×0,05 y spark 150. El tope de 1 botella comprada por día espera a la tienda (etapa 8).
- ⬜ 👤 **Medir con una persona** cuánto dura una temporada repetida. Hoy solo hay un piso de máquina
  y un modelo.

## 3. La gacha y el roster 🟡 ← foco

ADR-0022 (PR #39) y ADR-0026 (PR #88, que la reemplaza en parte). Decidido:
- **Una sola categoría de Falconess:** todas con única, metas, historia y arte al nivel de las
  principales. Sus copias dan solo cosméticos.
- **Cinco al lanzamiento:** Peregrina, Cernícala, Caracara, Alcotana (milla, Punta) y Eleonora
  (larga, Punta). Lanaria, Primilla, Chimanga, Azora y Mixta llegan por banner cuando estén completas.
- **La inicial a elección** entre las tres principales (`gacha.json`, `account.starters`). La
  demo normal ya muestra a las cinco en la elección (dueño, 2026-12-05, PR #105, `LAUNCH_ROSTER` en
  `apps/web/src/mobile/roster.ts`); `account.starters` sigue con tres porque lo leen el lote,
  los golden y la simulación de economía.
- **Tirada y chispa:** 1800 plumas la tirada y chispa de 25, con tope; la mitad de los puntos pasa al
  banner siguiente (dueño, 2026-12-22, `gacha.json`). El banner de lanzamiento es parejo, sin destacada.
- **Herencia:** sin parientes directos.

Pasos, en orden:
1. ✅ **Esquema** (PR #65, ajustado por el PR de ADR-0026): en la cuenta, inicial, copias y spark
   por banner (`packages/schema/src/account.ts`); las funciones de la cuenta `grantPulls` y
   `ssrCosmeticLevel` (`packages/sim/src/account/account.ts`); las copias se cuentan solo en
   `packages/sim/src/account/`.
2. ✅ **Sin rareza ni nivel de SR** (ADR-0026): sale `rarity`, `srLevel`, `srSeasons`, `srPoints`,
   `srGrowthPm` y `balance:sr`; el pozo tiene a las cinco con una tasa provisoria de 1000 ‰.
3. ✅ **La regla de herencia sin parientes directos** (PR #60): `kinProblems` y `newSeason` en
   `packages/sim/src/season/kin.ts`; las partidas guardadas se repiten sin validar.
4. 🟡 👤 **Alcotana y Eleonora al nivel de las principales** (ADR-0026 §3): perfil (el sprint de
   Alcotana baja a B), única, metas, historia y balance en B4. Hechos y mergeados en el PR #110 el
   Sprint B y el crecimiento de Técnica de Alcotana y las dos únicas con su heredada
   (`temporada-v3.md`, «Alcotana y Eleonora: perfil y únicas»). Sus metas propias sobre la v4
   (F-2, `temporada-v3.md`, «Metas propias de Alcotana y Eleonora en la v4»): Alcotana corre la
   Milla y las dos quedan en ≈ 80 % Normal ≥ B y ≈ 69-70 % Exigente. Su splash sin alas (PR #105) y
   el chibi de Alcotana (PR #109) ya están. En la v5:
   - ✅ las pasivas de las dos, Quiebre de alcotán y Aliento de migrante (ADR-0037, PR #206);
   - ✅ sus metas y su entrada a B4 y E1 (PR #214);
   - ✅ el crecimiento de Eleonora, Resistencia 0,2 y Agilidad 0,1, solo en la v5 y con sus metas vueltas a
     medir (ADR-0041, PR #219);
   - ⬜ 👤 su historia: hay un borrador del canon de cada una para corregir.
5. ✅ **La elección de la inicial** (PR #199): una cuenta nueva elige entre las tres principales. La
   animación y los textos definitivos quedan para corregir.
6. ✅ **La pantalla de la gacha** (PR #200): probabilidades antes de tirar, chispa, canje y el aviso de
   los puntos que pasan.
7. ✅ **La colección (R4, PR #195):** las cinco, sin etiquetas de rareza, con copias y niveles cosméticos.
   El nivel 2 desbloquea primero el fondo de pantalla de cada una (ADR-0026 §6).
8. ✅ **Cada modo historia se abre al tener a su Falconess** (PR #202), y solo se corre la temporada de las
   que tenés (PR #201). Hoy solo Peregrina tiene escenas.
9. ✅ **`econ:sim`** con el banner parejo, las copias, los niveles y la chispa (PR #198): con la tirada a
   1800, una jugadora gratis activa tiene las cinco el día 25. ⬜ 👤 La cadencia de banners (ADR-0026 §7)
   se decide cuando llegue la sexta.

## 4. La Falconess random ⬜

`flujo-de-juego.md` §2, §4 y §11.

1. ⬜ 👤 **El documento de diseño:**
   - qué es al azar y qué no;
   - generador con semilla;
   - almacén de 12 y 3 titulares;
   - contrato 1 de 3 con plumas plateadas;
   - contrato doble.
2. ⬜ **Generador, almacén y contrato** (esquema, sim y web).
3. ⬜ **El precio del contrato** en el simulador. Es el sumidero que falta (`economia-e0.md` §5, P3).

## 5. La temporada de una random ⬜

1. ⬜ 👤 **Diseño:** más larga, sin historia, gasta 1 carga de cada caja padre, no cuesta energía, y
   su clase sale de sus cajas (`flujo-de-juego.md` §10 y §11).
2. ⬜ **Implementación** con sus barandas.
3. ⬜ **La `Build`** que deja para el PvP (BRIEF §10).
4. ⬜ **Medir cuánto vale farmear una caja buena.** Es la pregunta abierta de ADR-0020.

## 6. PvP local ⬜

1. ⬜ 👤 **Formato:** ligas por clase (900 y 1200), squads de 3 y premios (por ejemplo, el contrato
   doble).
2. ⬜ **Ligas contra `Build` guardadas,** en el navegador, sin servidor.

## 7. Servidor ⬜

`economia-roadmap.md` E3.

1. ✅ **Velocidad del motor** (issue #14): desde ADR-0035 (PR #196) B7 mide la v5 contra la v4
   (1,05 hoy, tope 1,10) para que no se ponga más lenta. La meta de ≈ 1,50 contra la v2 salió: la
   v4 ya daba 1,64 y la v5 cuesta solo un 5 % más; partir `runnerTick` no la bajaba
   (`f10-runnertick-2/prototipo-partido.md` en los archivos del proyecto). Bajar el costo del vuelo
   va con su propio plan si un teléfono lo pide. Perfil en `docs/design/perfil-velocidad-motor.md`.
2. ⬜ **Supabase:**
   - cuentas, billetera y `economy_ledger` de doble entrada, con RLS y pgTAP;
   - la temporada validada reproduciendo sus entradas;
   - energía con el reloj del servidor.

   Las migraciones van como archivo en un PR, y se aplican en una sesión dedicada.
3. ⬜ **El PvP pasa al servidor,** con `Build` firmadas.
4. ⬜ 👤 **Lo que pidió la auditoría del 2026-12-22** (`docs/auditorias/2026-12-22-web.md` §4 y
   `docs/auditorias/2026-12-22-motor.md`, M5 a M7), antes de la primera cuenta real:
   - la semilla de cada temporada y la de cada tirada las da el servidor;
   - se guarda de a cuántas se tiró, porque diez juntas no dan lo mismo que diez sueltas;
   - la caja negra se sortea con una sal del servidor, para que no se pueda elegir;
   - toda entrada pasa por `RunInput.parse` antes de repetirse;
   - la botella diaria mira que el día sea posterior, no distinto;
   - cada partida queda atada a la cuenta que la jugó;
   - dominio propio, con la política de contenido (CSP) como cabecera.

## 8. Monetización ⬜

`economia-roadmap.md` E4–E5.

1. ⬜ 👤 **Decisiones D1–D9 del roadmap de economía:** doradas intransferibles, tope de botellas
   compradas, verificación de edad y proveedor de pagos.
2. ⬜ **Plumas doradas** y la gacha con las dos monedas.
3. ⬜ **Tienda de comodidad** y pase de temporada.
4. ⬜ **Revisión legal** antes de cobrar: Corea, Brasil, Australia, Apple y Google.

## 9. Mercado de cajas negras ⬜

`economia-roadmap.md` E6–E8.

1. ⬜ **Precio fijo,** con escrow, comisiones, bind-on-buy y límites.
2. ⬜ **Subasta inglesa** con cierre suave.
3. ⬜ **Órdenes de compra por filtro.**

## 10. Guilds ⬜

- ⬜ 👤 **Diseño:** contratos semanales, préstamo de cajas y ligas de clanes.

## 11. Transversal

Se trabaja en paralelo, sin cambiar el foco:

- ⬜ 👤 **Los eventos de temporada en pausa** (`docs/design/eventos-en-pausa.md`), que son la variedad
  de la repetición.
- ⬜ 👤 **Historias:**
  - el modo historia de Cernícala y Caracara;
  - pasar el texto de juego a español neutro (lecciones del 2026-11-17).
- ⬜ **Prueba externa:** página de itch.io, testers y cuestionario (plan viejo, fase 5).
- 🟡 **Arte de personajes:**
  - ✅ el sistema de prompts anime v7.3 y el pilar 1 nuevo, «atractivas, adultas y nunca
    sexualizadas» (`docs/design/prompts-arte.md`, ADR-0024, PR #45): cuerpo, escote, altura y
    palabras clave por personaje;
  - ✅ arte v7.5 de las tres SSR (PR #53) y la guía de alas y arte (`docs/design/alas-y-arte.md`,
    PR #54);
  - ✅ splash con las alas plegadas de Peregrina (Shiden Kaminari) y de Cernícala (Nimbus Vigil v3),
    del mismo tamaño en el menú (PR #55, #56 y #58; los prompts de Nimbus Vigil v3 en #57);
  - ✅ splash sin alas de las cinco del lanzamiento (PR #105, dueño 2026-12-05): reemplaza a los de
    alas pegadas, primer paso del sistema de capas (`alas-y-arte.md` §11); los originales están en
    `docs/design/arte/splash/`;
  - ✅ el chibi de Alcotana (PR #109);
  - ✅ los cinco fondos de pantalla de la temporada 1, el cosmético de las copias (prompts en
    `docs/design/prompts-arte.md`, PR #89; archivos en `apps/web/src/mobile/art/wallpapers/`, PR
    #97). Son la primera recompensa del nivel cosmético 2 de cada Falconess (dueño, 2026-12-07,
    ADR-0026 §6); falta el código que los desbloquea y los muestra: ningún código los importa
    todavía;
  - ⬜ las alas de Caracara y el sistema de capas de alas (`alas-y-arte.md` §11);
  - ⬜ los bastidores de Alcotana y Eleonora y el color de estela propio de cada SSR, que es un dato nuevo del
    esquema (`alas-y-arte.md`, «El color es de la Falconess»);
  - ⬜ 👤 elegir y corregir la imagen final de cada una (las cinco del lanzamiento primero);
  - ⬜ decidir si es arte provisional o de lanzamiento.
- 🟡 👤 **Stats con verbo: la Técnica ejecuta** (`docs/design/stats-con-verbo.md`, PR #111):
  - ✅ perillas de Técnica, letras de distancia y temporada como borradores, apagadas en v1-v3;
    el candidato `ux3-metas` pasa todas las barandas; el evento «Salida limpia» (`cleanStart`) en
    el registro; la meta de Técnica de la jugadora de referencia queda en 550 ‰ (§4.6);
  - ✅ ADR-0027 aceptada por el dueño (2026-12-08): nace una v4 y la v3 queda igual byte a byte;
  - ✅ la adopción: B8 sobre la v3 (#123), ruleset, calendario y golden v4 (#124), y la web juega
    la v4 con las cajas v3 como padres (dueño, 2026-12-09; ADR-0027, «Registro de la adopción»);
    Alcotana y Eleonora ya tienen metas propias sobre la v4 (F-2); quedan sin medir de nuevo
    Azora, Chimanga, Lanaria, Mixta y Primilla, que llegan por banner;
  - ⬜ Coraje e Inteligencia, con el mismo método (`stats-con-verbo.md` §6).
- 🟡 **La v5: las habilidades como pilar** (ADR-0028; tareas F-(n), mapa en `roadmap-2026`):
  - ✅ F-7, las 23 habilidades nuevas, blancas y doradas, y la pausa al activarse (#130 a #137);
  - ✅ F-8, un kit por Falconess (únicas, dos familias, pistas de cuadrilla y la dorada del vínculo
    al máximo; ADR-0028 §8): las reglas detrás de perillas apagadas (F-8a, #140), las cinco únicas
    nuevas (F-8b.1, #141), Suspensión y Zancada (F-8b.2, #142) y los diez kits con sus pistas de
    cuadrilla (F-8c, #144);
  - ✅ F-9, la economía de la v5: la economía de habilidades en el informe de temporada (F-9a, #145),
    los precios por escalones 80 / 100 / 160 (F-9b, #146), las doradas como SR (F-9b.2, #147), la
    pista de cuadrilla a 75 ‰ y la dorada del vínculo a 300 ‰ (F-9c.1, #150) y la dorada a 40 en la
    nota (F-9c.2, #151);
  - ✅ F-10, calibrar y activar la v5 (#152 a #196). Además de las barandas, entran (dueño, 2026-12-11) **el kit de
    las rivales**, que en F-8 siguen sorteando habilidades como hoy, y las pantallas del kit
    marcado en el taller, la dorada bloqueada, el aviso de pista y la dorada de cuadrilla:
    - ✅ F-10.0, `balance:barandas --ruleset` para medir la v5 (#152);
    - ✅ F-10.1, Salida limpia ≈1 m y Largada de rayo ≈2,3 m (#153);
    - ✅ F-10.2, las ventanas de Escapada final y Salida del pelotón (#154);
    - ✅ F-10.P1, las posiciones (ADR-0029, opción C del dueño del 2026-12-15): el campo de una
      meta corre todas las posiciones (#155);
    - ✅ F-10.P2, contención antes de la ventana y ahorro de físico (#156);
    - ✅ F-10.P3, ritmo por posición y tramo, «solo ritmo»: la Agilidad 600 entera quedó
      descartada por B5 (#161);
    - ✅ F-10.P4, Técnica en el remate, la Técnica sobre su media empuja a Acecho y Remate en la
      final (#162);
    - ✅ F-10.1 y F-10.2 medidas de nuevo con las posiciones nuevas: siguen en rango (#163);
    - ✅ F-10.3, devoluciones al final (Ahorro de cola 13, Cola de reserva 30, Suspensión 20) y
      Zancada a velocidad 1,2 (#163, #165);
    - ✅ F-10.P5, contención según la ventaja: la Remate del dueño va 1.ª al cerrar el medio en el
      23 % de sus metas, antes 73 % (#166);
    - ✅ F-10.4, `pnpm play` y el bot de los walks usan el precio del taller de la v5 (`skillCost`)
      en vez del `cost` del JSON (#168);
    - ✅ F-10.5, el kit de las rivales: cada rival sortea su cantidad entre las blancas genéricas que
      se disparan para su posición y la distancia, sin doradas, como la jugadora (#170);
    - ✅ F-10.6, las finales Exigente sin Némesis: la T48 de Peregrina, Cernícala y Caracara corre
      un campo de 1200, 1200 y 1250 ‰, y E1 de la v5 pasa con 69,7-81,4 % (#174);
    - ✅ F-10.7, las pantallas del kit en la v5: el taller marca el kit, el precio con pista y la
      dorada sin pista en gris (#176); el log dice qué cuadrilla dio cada pista y el entreno lo
      muestra (ADR-0028 §12, #177); la dorada de cuadrilla en el panel y en los efectos (#178);
    - ✅ F-10.8, la lista de habilidades de la v5: el taller las agrupa por momento de la carrera,
      con la condición y la letra de la corredora, el efecto y el filtro «Para ella» (#180);
    - ✅ F-10 D3, los puntos sin gastar: en la semana de su última meta, la jugadora de referencia de
      la v5 compra lo que le alcanza en vez de ahorrar; sobran 8-13 puntos menos (#182);
    - ✅ F-10 paso 3a, las posiciones de la v5 como la variante s3: Acecho 965/997/993 y contención
      con `hpPm` 450; B4 pasa (8,6), B1 baja de 33 a 20 celdas afuera y B5 de −4,7 a −2,5 m
      (ADR-0029 §P6, #183);
    - ✅ F-10 paso 5, `runnerTick` sin lecturas repetidas: 1,5-2 % menos y los mismos resultados;
      el perfil queda plano, así que el dueño eligió quedarse con este paso y dejar la meta de
      1,50 × v2 para después de activar (#184, con `v5-digest.test.ts`);
    - ✅ F-10 paso 3b.1, una pista puede tener su versión en un solo ruleset (`Calendar.courses`,
      ADR-0032, #185);
    - ✅ B1 frágil dentro del ruido: una celda afuera de 15-40 % cuyo intervalo de Wilson todavía
      alcanza el umbral es frágil, no falla (ADR-0034, #188);
    - ✅ F-10 paso 3b.2, las pistas propias de la v5 (seis pistas `version` 2), el ritmo de la Punta
      (1000/987/976) y del Pelotón (985/996/991) y las metas de Caracara; ya no falla ninguna
      baranda de la v5: B2, B5 y B6 pasan, y B1, B3, B4, B7 y E1 quedan frágiles (ADR-0032 §5,
      #189);
    - ✅ F-10.9a, B8 vigila también a la v4 (ADR-0033 §1, #187);
    - ✅ F-10.9c.1, los e2e del taller de alas cargan una partida v4 (#190);
    - ✅ F-10.9b, los golden de la v5 (ADR-0033 §2, #191);
    - ✅ F-10.9c.2, **la v5 es el ruleset actual**: las temporadas nuevas de la demo la juegan, las
      barandas de la CI la miden y B8 vigila la v1 a la v4 (ADR-0033, #193);
    - ✅ B7 contra la v4, tope 1,10: la v5 da 1,05 (ADR-0035, #196). Partir `runnerTick` no
      bajaba la razón contra la v2 (la v5 −1 %, la v2 −11 %).
- ✅ **Un repertorio por Falconess** (tanda 2; dueño, 2026-12-23; ADR-0042): cada una entrena y compra lo
  suyo, y lo de afuera llega por las cajas, solo por esa temporada. Son cuatro PR:
  - ✅ la medida y la regla que arma cada lista (`docs/design/medida-repertorio.md`, #225);
  - ✅ el motor, detrás de una marca en el `start` (#226);
  - ✅ los diez repertorios en el calendario de la v5, con las barandas y dos finales de Exigente ajustadas
    (#227);
  - ✅ la web: las temporadas nuevas llevan la marca, el taller muestra lo de ella y «De herencia», y
    Cuadrillas dice qué dorada enseñó cada vínculo (#228). Las partidas en curso siguen con el taller de
    antes.

  Los kits se volvieron a medir después de la tanda 3 y salieron iguales: las listas quedan como están
  (dueño, 2026-12-29; `docs/design/medida-repertorio.md`).
- ✅ **Tanda 3: que Coraje e Inteligencia se noten, temporadas más largas y metas mejor repartidas** (dueño,
  2026-12-24). De a un PR:
  - ✅ la dorada del vínculo se dispara en su posición (ADR-0043, #229);
  - ✅ Coraje en el final e Inteligencia en el medio (ADR-0044): la regla apagada (✅ #231), cómo se ve en la
    carrera (✅ #232) y sus números (✅ #233);
  - ✅ las carreras opcionales (ADR-0045): el motor (✅ #234), cinco formas de jugarlas y su reporte (✅ #235) y la
    pantalla, en dos partes (✅ #236, ✅ #237);
  - ✅ stats más bajos y dos compañeras (dueño, 2026-12-27), en cinco PR: ✅ los stats, apagados (ADR-0046, #241);
    ✅ las dos compañeras, apagadas (ADR-0047, #242); ✅ la medida (`docs/design/medida-companeras.md`, #243);
    ✅ la calibración de notas, cajas y metas (ADR-0048, #244); ✅ lo que se ve en la temporada (ADR-0049,
    #245); ✅ la elección al empezar, que enciende todo (#246);
  - ✅ lo que mide y prueba el juego, con los números nuevos: ✅ las medidas de la CLI y `pnpm play` (#247); ✅ el creador
    y las mesas del PvP (#248);
  - ✅ la prueba P9 (Resistencia), que fallaba muy de vez en cuando con pares al azar (ADR-0050, #249);
  - unos diez eventos cortos con dos opciones (ADR-0051), en tres PR: ✅ la regla y cómo se lee el cierre
    (#250), ✅ los diez eventos y sus textos (#251), ✅ el encendido en toda temporada nueva (#252);
  - ✅ las metas: Exigente más duro antes de la final y Normal con podio en las dos últimas (`design/metas-exigente.md`,
    #253).
- ✅ **Peregrina, pareja en sus posiciones** (dueño, 2026-12-28): la meta de la semana 20 de Exigente pasa del Mirador a la
  Pista de saltos (`design/metas-exigente.md`, #255).
- ✅ **Sin límite de habilidades** (dueño, 2026-12-29, [plan](https://claude.ai/artifact/XeuzTV9UeJ9t3HymqXnoRQ), opción C),
  en cinco PR (el del PvP se separó por los 20 archivos):
  - ✅ el límite afuera en la v5 (ADR-0052, #260);
  - ✅ la técnica de la rival: terminar una opcional entre las tres primeras enseña una pista, apagada (ADR-0053, #261);
  - ✅ el repertorio amplio: desde la séptima, cada habilidad hace 15 % más fuertes a todas, apagado (ADR-0054, #262);
  - ✅ la pantalla, que enciende las dos en las temporadas nuevas (ADR-0055, #263);
  - ✅ el PvP de la GM: cada Falconess del creador con su repertorio amplio (#264).
- ✅ **Comodidad en escritorio:** ningún texto se selecciona con el mouse, salvo los campos de texto
  (`apps/web/src/styles/global.css:22-30`, PR #59).
- ✅ **Pruebas con dos cajas** (dueño, 2026-12-03):
  - seis cajas de prueba de Agilidad ★★★, dos de cada SSR (`apps/web/src/gm/testBoxes.ts:20`), con un
    botón en la GM que las deja en lugar del inventario (PR #59);
  - todos los e2e arrancan con dos de padres y pasan la tarjeta de herencia, y las partidas de
    `e2e/saves` también tienen dos padres (PR #61);
  - sin padres quedan solo la primera temporada de una jugadora nueva y los tests que traen sus
    propias cajas.
- ✅ **Salud de CI:**
  - tests que fallaban con la máquina cargada (PR #35 y #47);
  - margen de velocidad en CI (ADR-0023, PR #40);
  - el e2e con 25 minutos y la caché del Chromium de Playwright (PR #67).
- ✅ **Rediseño de la interfaz** (dueño, 2026-12-03, diseño E «Velocidad»):
  - ✅ R1: inicio con cinco pestañas (Cajas · Historia · Inicio · Colección · Gacha), la pestaña
    Cajas en grilla con filtros y orden, y los colores de la escudería elegida (PR #66);
  - ✅ R2: la herencia y el inventario lleno con la grilla, candado y leyenda de parentesco (PR #68);
  - ✅ R3: Inicio en tres pasos (PR #71 y #72); elegir → ficha → volver fluido en el celular, con
    las porciones como un mazo que solo se mueve en el compositor (PR #105); los nombres de las
    porciones en Safari y la precarga del arte (PR #106); las reglas, la medición y la lista de
    control en `docs/design/rendimiento-web.md`;
  - ✅ R4: la pestaña Colección (PR #195): las cinco en cartas con su escudería y filtros por
    distancia, la ficha con el nivel por copias (barra 1/2/4/6) y el fondo de pantalla desde el
    Nv 2; las tres iniciales cuentan como tuyas hasta la gacha (dueño, 2026-12-21).

## 12. Auditorías del 2026-12-22

Informes: `docs/auditorias/2026-12-22-motor.md` y `docs/auditorias/2026-12-22-web.md`. Entre paréntesis,
el número del hallazgo.

**Hecho** (mergeado el 2026-12-22)

- ✅ `vite` 8.3.8, por un aviso crítico (#207).
- ✅ Permisos mínimos en los trabajos de la CI (#208).
- ✅ La guarda de pureza usa una lista de lo permitido y mira también `packages/schema` (#209).
- ✅ Un toque, una decisión: gacha, inventario lleno y menú (#210).
- ✅ Lo guardado y lo pegado no se pierde, no se repite y no rompe la pantalla (#211).
- ✅ La v5 corre las 14 propiedades de carrera (#212, ADR-0038).
- ✅ B8 mira a las diez Falconess y las stats altas (#213, ADR-0039).
- ✅ Metas v5 de Alcotana y Eleonora (#214).
- ✅ 60 partidas viejas grabadas, con padres, Exigente y su caja (#215).

**Los pasos que dejó la auditoría,** todos hechos. Las decisiones de A1 a A5 son de Federico (cards del
2026-12-22) y están en el traspaso.

- **A1** ✅ (#219) **El crecimiento de Eleonora, solo en la v5** (M1, ADR-0041).
- **A2** ✅ (#217) **Entradas, esquema y registro:** el estado con abuelas (M2), lo que ellas suman al empezar,
  que no se veía (M16), la Salida fuera del hangar (M3), las ramas de evento sin validar (M10), el hash
  de las entradas (M7) y `diveSkill` (M9). Un PR chico que no mueve resultados.
- **A3** ✅ (#218) **El aterrizaje con Técnica alta** (M4): tope en la v5 y esquema con signo, con ADR y reporte.
- **A4** ✅ (#220) **Margen para B3, B4 y E1** (sección 6 del informe del motor): una pista del mes, el campo de
  Caracara y la final Exigente de Peregrina, en un PR con reporte.
- **A5** ✅ (#221) **`/gm/` con su propia cuenta** (W1): todo lo que guarda lleva el prefijo `gm/`.
- **A6** ✅ (#222) **El panel «Por qué» explica toda la energía** (M14): suma subir y sostener la altura.

**Para mantenimiento**

- 🔧 Con el próximo ruleset: el ritmo final sin redondeos encadenados (M8), la puerta sin mirar el
  carril (M11) y el golpe de la picada que replanea (M13).
- 🔧 Textos corridos y cotas de la v5 en `race-engine.md`, `formulas.md` y
  `packages/schema/src/falconess.ts` (M12 y M15).
- 🔧 Opcional: que el B8 rápido de cada PR juegue las cuatro temporadas, unos 2 segundos más (G6).
- 🔧 Opcional: una huella del contenido que leen la v1 a la v4. Avisa también de lo que ninguna partida
  grabada usa.
- ✅ La revisión semanal de paquetes y del propio pnpm (`.github/workflows/audit.yml`), pnpm 10.34.10 con
  14 días de espera para versiones nuevas (#257) y las acciones por SHA (#258).
- 🔧 La energía con el reloj adelantado y la copia de lo ilegible con el almacenamiento lleno.
- 🔧 Más de un banner a la vez pide una chispa por banner.
- 🔧 Probar el doble toque y la partida pegada en Safari y en un iPhone.

## 13. El arte de la carrera

Aprobado por el dueño el 2026-12-30: el aspecto con la pista amplia, el repo privado para la fábrica, la carrera a pantalla
completa y los metros y km/h mostrados por tres. La página que manda es `docs/design/carrera-grafica.md`; las decisiones
están en ADR-0056, ADR-0057 y ADR-0058. El motor no se toca. Cada etapa tiene una condición de salida, y si la Demo no
convence, el elenco no se produce.

- 🟡 **E0. Aspecto, teléfono y fábrica:**
  - ✅ 👤 el aspecto: la pista (2026-12-30) y los cuerpos, las formas de correr, las picadas y el combate en el aire (2026-12-31);
  - ✅ los tres ADR, la página de diseño y esta sección (#267);
  - 🟡 👤 la prueba en el iPhone: a 60 cuadros por segundo en dos de tres mediciones (2026-12-31). Falta repetir la tercera;
  - ✅ 👤 56 px (2026-12-31);
  - ✅ la fábrica de arte, en su repo privado (`falconess-fabrica`, PR 1 y 2). El aspecto nuevo va en su PR 3;
  - ⬜ los pedidos para las hojas de las cuatro alas.
- 🟡 **E1. Carrera provisoria:** el reloj de presentación, la pista, la cámara, las ocho corredoras y la interfaz, con arte
  provisorio. Acá cambian todos los metros y km/h mostrados (PR 7b, ADR-0058).
  - ✅ 👤 el ritmo: 15 filas por segundo, el real del motor (2026-12-30);
  - ✅ el reloj de presentación, con Ritmo Normal, Rápido y Directo (#268). Todavía no lo usa ninguna pantalla.
  - ✅ el paquete de arte de las dos carreras de la Demo, provisorio y con sus controles (#270, ADR-0057, nota del 2026-12-31).
    Ninguna pantalla lo usa. Entra al dibujo con Pixi, en otro PR.
  - ✅ la pista en 3D, el lugar de cada corredora y la cámara, sin Pixi (#272, `docs/design/carrera-grafica.md` §4), y las cámaras
    de Seguimiento y Televisiva (#278);
  - ✅ la pista dibujada con Pixi en `/gm/#carrera`, con bolos en lugar de corredoras (#279; ADR-0056, nota del 2027-01-01);
  - ✅ qué dibujo lleva cada corredora en cada cuadro, sin Pixi (#274, `docs/design/carrera-grafica.md` §5). Ninguna pantalla lo usa;
  - ✅ 👤 cinco tamaños por corredora y no diez (2026-12-31);
  - 🟡 la medición estándar de fluidez, en `/gm/#medir` (dueño, 2026-12-31; `docs/design/medir-fluidez.md`; #271). Falta terminar de medir la carrera en un teléfono;
  - ✅ un solo lugar para la cuenta de metros y velocidades que se ven, con factor 1 (#273, ADR-0058). La pantalla no cambia;
  - ✅ la interfaz a pantalla completa, sin usarla en el juego: se ve en `/gm/#carrera` (#276 y #277, `carrera-grafica.md` §8);
  - ✅ la cámara de Seguimiento, con más pista por delante (#283), y las tribunas con el público nuevo (#284);
  - ✅ los metros y km/h por tres en todo el juego (#285, ADR-0058);
  - ✅ las dos carreras de la Demo, grabadas (#286, `carrera-grafica.md` §9);
  - ✅ el botón de prueba en la demo (dueño, 2026-12-31; ADR-0057, nota del 2027-01-02; #288);
  - ✅ 👤 el tope de colores por paleta: 128 en lugar de 63 (2027-01-01);
  - ✅ los tamaños y las vistas de las tres cámaras en el dibujo y en el paquete (#280; ADR-0057, segunda nota del 2027-01-01);
  - ✅ las corredoras con su arte, sombra, llama y estela, en una página privada (#281; ADR-0057, tercera nota);
  - ✅ 👤 la interfaz propuesta (2027-01-01; `docs/design/carrera-grafica.md` §8);
  - ✅ el paquete rehecho con esas medidas, Shiden plegada (Navaja) y la cabeza nueva de Peregrina (ADR-0057, nota del 2027-01-01).
    Sigue provisorio (#275);
  - ⬜ el público nuevo, aprobado el 2027-01-01, dibujado en el juego: no viaja en el paquete.
- 🟡 **Velocidad y potencia** (dueño, 2027-01-02: va antes de la E2; `docs/design/carrera-grafica.md` §5):
  - ✅ el golpe de Peregrina: la pausa al tocar el suelo, el cráter que queda, los terrones y el polvo (#289);
  - 🟡 su rayo, la estrella, los anillos y la escena que se oscurece. Falta el merge;
  - ⬜ las rayas del suelo y la cámara, las pisadas, el impulso, y el golpe de Caracara y Cernícala.
- ⬜ 👤 **E2. Peregrina y Shiden:** cabeza, correr, ala y las 30 poses, de a una aprobación.
- ⬜ 👤 **E3. Escenario** dentro del juego.
- ⬜ 👤 **E4. La Gran picada,** con su corte y la versión con movimiento reducido.
- ⬜ **E5. Demo Gráfica:** dos carreras Sprint completas, con rivales, cuatro alas, efectos y sonido.
- ⬜ 👤 **E6. Veredicto** con los criterios D1 a D10. Recién acá se estima el resto.
- ⬜ **E7. Producción del final,** en cuatro tandas. Desde acá, un archivo por corredora (dueño, 2027-01-01).
- ⬜ 👤 **E8. Cambio de vista:** pasa a ser la de siempre cuando lo diga el dueño.

## Próximos pasos, en orden

1. 👤 La historia de Alcotana y Eleonora, sobre el borrador del canon. Con eso cierra la etapa 3.
2. Arte: las alas de Caracara, el sistema de capas y los bastidores (§11).
3. 👤 Medir cuánto dura una temporada repetida (etapa 2) y decidir si la energía frena también en la demo.
4. En paralelo, el arte de la carrera (§13): cerrar E0 con la medición que falta en el iPhone y seguir E1: la pista con Pixi y después las corredoras.
