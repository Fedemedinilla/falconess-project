# Roadmap de Falconess

Versión 1.0 · 2026-12-02 · Fuente de verdad del diseño: `docs/BRIEF.md` y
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
persona cuánto dura una temporada repetida.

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
1. 🟡 👤 **Las 7 SR** (`docs/design/roster-sr.md`, PR #46):
   - hecho: rol, ave, escudería, personalidad con palabras clave, altura, cuerpo y escote, y su
     ficha de arte;
   - falta que el dueño decida los nombres (del ave o compuestos) y las letras, y generar su arte.
2. ⬜ **Esquema:** rareza de cada Falconess, y en la cuenta: inicial, copias y temporadas por SR.
3. ⬜ 👤 **Plan del motor de temporada** (CLAUDE.md, «Plan primero»): el nivel de una SR y la regla de
   herencia. Después, el arnés de E1 sin padres de la misma Falconess y `pnpm balance:barandas`.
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
  - ⬜ 👤 elegir y corregir la imagen final de cada una (las tres SSR y las siete SR);
  - ⬜ decidir si es arte provisional o de lanzamiento.
- ✅ **Salud de CI:**
  - tests que fallaban con la máquina cargada (PR #35 y #47);
  - margen de velocidad en CI (ADR-0023, PR #40).

## Próximos pasos, en orden

1. 👤 Las 7 SR: nombres y letras (etapa 3, paso 1), y su arte con el sistema v7.3.
2. El esquema y el plan del motor para ADR-0022 (etapa 3, pasos 2 y 3).
3. La inicial, la gacha y la colección (etapa 3, pasos 4 a 8).
4. 👤 Medir cuánto dura una temporada repetida (etapa 2).
5. 👤 Decidir si la energía frena también en la demo pública o espera al servidor.
