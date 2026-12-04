# Roadmap de Falconess

Versión 1.1 · 2026-12-03 · Fuente de verdad del diseño: `docs/BRIEF.md` y
`docs/design/flujo-de-juego.md`.

Reemplaza al plan del MVP de 30 días, que se siguió hasta su fase 2 y quedó atrás con el cambio de
rumbo del 2026-11-30. Está archivado en `docs/roadmap-mvp-2026-11.md`. Las referencias viejas a
«ROADMAP §0–§9» o a los días D1–D37 apuntan a ese archivo.

## Cómo leerlo

Las etapas van en orden: cada una se apoya en la anterior. Se trabaja en una sola a la vez, salvo lo
transversal (§11).

- ✅ hecho y mergeado
- 🟣 hecho, en un PR esperando merge
- ⬜ pendiente
- 👤 necesita una decisión o una aprobación del dueño

**Foco actual: etapa 3, la gacha y el roster.** La etapa 2 está cerrada; solo queda medir con una
persona cuánto dura una temporada repetida. Desde el 2026-12-03 toda prueba juega como quien ya
tiene cajas: dos padres de otras Falconess (§11, «Pruebas con dos cajas»).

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

## 3. La gacha y el roster ⬜ ← foco

ADR-0022 (PR #39, mergeado). Decidido:
- **SSR:** las tres de inicio más una destacada por banner. Sus copias dan cosméticos.
- **SR:** 7, sin única. Sus copias suben su nivel, siempre por debajo de una SSR.
- **La inicial a elección.**
- **Spark:** 150, con tope, y la mitad pasa al banner siguiente.
- **Herencia:** sin parientes directos.

Pasos, en orden:
1. 🟡 👤 **Las 7 SR:**
   - ✅ quiénes son (`docs/design/roster-sr.md`, PR #46): rol, ave, escudería, personalidad, altura,
     cuerpo y ficha de arte;
   - ✅ en el contenido, con su temporada (la de la SSR de su familia) y su balance medido
     (`docs/design/sr-temporadas.md`, `pnpm balance:sr`, PR #51); se juegan en la versión GM;
   - ⬜ 👤 el dueño aprueba las bandas y los números (`sr-temporadas.md`, «Estado»);
   - ⬜ 👤 su arte: solo Eleonora tiene splash y chibi (`apps/web/src/mobile/art/`).
2. ✅ **Esquema** (PR #65):
   - en la cuenta: inicial, copias, temporadas por SR y spark por banner
     (`packages/schema/src/account.ts:26-35`);
   - el pozo de ADR-0022: SSR 30 ‰, SR 970 ‰, las 10 Falconess y spark de 150;
   - las funciones de la cuenta: `grantPulls`, `srLevel`, `ssrCosmeticLevel` y `addSrSeason`
     (`packages/sim/src/account/account.ts:94-131`);
   - las copias se cuentan solo en `packages/sim/src/account/` (ADR-0025).
3. 🟡 **Plan del motor de temporada** (CLAUDE.md, «Plan primero»):
   - ✅ la regla de herencia sin parientes directos (PR #60):
     - `kinProblems` y `newSeason` en `packages/sim/src/season/kin.ts:16` y `:33`;
     - las temporadas nuevas pasan por `newSeason` en la web, la CLI y el arnés;
     - las partidas guardadas se repiten sin validar, así cargan las viejas;
     - el arnés de E1 usa padres de otras Falconess, y la temporada da igual (solo cambia la suerte de
       la caja que deja);
   - ✅ la selección explica por qué una caja no se puede elegir, y las cajas se leen por colores y
     estrellas (PR #60);
   - 🟡 el nivel de una SR (copias y temporadas jugadas): el plan está aprobado (PR B, en
     `docs/traspaso/2026-12-03-parentesco-plan-esquema.md`) y falta implementarlo.
Los pasos 4 a 8 van sobre el rediseño de la interfaz (§11).

4. ⬜ **La elección de la inicial:** animación y tres cartas con stats, única y su historia. El texto
   sigue las dos biblias de escritura.
5. ⬜ **La pantalla de la gacha:** probabilidades antes de tirar, spark y el aviso de los puntos que
   pasan.
6. ⬜ **La colección:** copias, niveles cosméticos de las SSR y niveles de las SR.
7. ⬜ **Cada modo historia de una SSR se abre al tenerla.**
8. ⬜ **`econ:sim`** con las tasas, las copias y el spark de ADR-0022.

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

1. ⬜ **Velocidad del motor** (issue #14, B7): la carrera v3 en pista larga tarda 6–7 ms contra el
   objetivo de 5. Pagar antes de validar carreras en el servidor.
2. ⬜ **Supabase:**
   - cuentas, billetera y `economy_ledger` de doble entrada, con RLS y pgTAP;
   - la temporada validada reproduciendo sus entradas;
   - energía con el reloj del servidor.

   Las migraciones van como archivo en un PR, y se aplican en una sesión dedicada.
3. ⬜ **El PvP pasa al servidor,** con `Build` firmadas.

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
  - ⬜ las alas de Caracara y el sistema de capas de alas (`alas-y-arte.md` §11);
  - ⬜ los bastidores de las SR y el color de estela propio de cada SSR, que es un dato nuevo del
    esquema (`alas-y-arte.md`, «El color es de la Falconess»);
  - ⬜ 👤 elegir y corregir la imagen final de cada una (las tres SSR y las siete SR);
  - ⬜ decidir si es arte provisional o de lanzamiento.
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
- 🟡 **Rediseño de la interfaz** (dueño, 2026-12-03, diseño E «Velocidad»):
  - ✅ R1: inicio con cinco pestañas (Cajas · Historia · Inicio · Colección · Gacha), la pestaña
    Cajas en grilla con filtros y orden, y los colores de la escudería elegida (PR #66);
  - ✅ R2: la herencia y el inventario lleno con la grilla, candado y leyenda de parentesco (PR #68);
  - ⬜ R3: Inicio en tres pasos, con plan y capturas para el dueño antes del código;
  - ⬜ R4: la pestaña Colección.

## Próximos pasos, en orden

1. 👤 Elegir qué va primero: R3 (Inicio en pasos) o el PR B (el nivel de las SR en la temporada).
2. El que no fue primero.
3. R4, la colección, y los pasos 4 a 8 de la etapa 3 sobre el diseño nuevo.
4. 👤 Aprobar los números de las SR (`sr-temporadas.md`) y generar su arte con el sistema v7.5.
5. Arte: las alas de Caracara, el sistema de capas y los bastidores de las SR (§11).
6. 👤 Medir cuánto dura una temporada repetida (etapa 2).
7. 👤 Decidir si la energía frena también en la demo pública o espera al servidor.
