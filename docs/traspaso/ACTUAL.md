# Traspaso: el cambio de rumbo del 2026-11-30 (flujo de juego, cajas y PvP)

## Objetivo

Rediseñar el juego alrededor de la repetición. La temporada de una Falconess principal deja de
servir al canon de su historia y pasa a ser una **fábrica de cajas negras** que se juega muchas
veces. Las cajas sirven para criar **Falconess random** (estilo XCOM/RimWorld, sin historia) que
compiten en **ligas PvP**. Esta sesión cerró la capa de afuera (modos, recorrido, economía). La
siguiente diseña lo de adentro: la Falconess random y después el PvP.

## Estado

**Hecho:**
- Las diez tareas sin supervisión: nueve PR mergeados en `playtest-ui` (#15 a #23) y el issue #14
  (B7) abierto. Detalle en `docs/traspaso/2026-11-30-diez-tareas.md`.
- El dueño probó en su iPhone X: «anda mucho más rápido todo».
- `docs/design/flujo-de-juego.md`, en el **PR #25 (abierto)**: modos, recorrido del jugador,
  economía, la línea del pay-to-win y lo que cambia en lo que ya existe, con todas las decisiones de
  abajo. Une las decisiones del dueño con la propuesta «Core Loop & Monetization» que armó con
  Gemini.
- Este PR (#24): el conflicto con `playtest-ui` resuelto, el ROADMAP §0 al día y este traspaso.

**En curso:** nada.

**No empezado:** el diseño de la Falconess random, el del PvP y todo el código del nuevo rumbo.

## Decisiones tomadas en esta sesión (dueño, 2026-11-30)

Todas están en `docs/design/flujo-de-juego.md` §4, §10, §11 y §12.

**Modos**

1. **Historia de Nina:** el modo historia principal. Nina nunca es jugable: enseña el mundo y las
   mecánicas.
2. **Historia de cada Falconess principal:** más corta y enfocada en ella. Tampoco se juega.
3. **Temporada de una principal** (48 semanas):
   - sirve para farmear cajas negras;
   - conserva sus mini eventos de historia;
   - lleva herencia, y sus padres **no gastan cargas**;
   - sus metas quedan **dentro de su especialidad**. Hoy la final de Peregrina es una Larga contra
     Milana, que obliga a subir Resistencia a quien farmea una sprinter: eso sale de su temporada.
4. **Temporada de una random:** más larga y sin historia. Gasta 1 carga de cada una de sus dos cajas
   y deja una `Build` para el PvP.
5. **Todos los modos están abiertos desde el principio.** Un sistema de afecto que abra capítulos
   queda para más adelante.

**Cajas negras**

6. **2 cargas** cada una; con 0 cargas desaparece.
7. **Inventario de 20 cajas.** Cada caja se puede gastar, desarmar por plumas plateadas o romper.
8. **Principio de recursos:** que se puedan gastar, no que se rompan solos. Nada de «el hacha que
   se rompe al tercer árbol».

**Falconess random**

9. Almacén de **12**; **3 titulares** que representan al jugador.
10. Se reclutan con un **contrato 1 de 3**, que se paga con plumas plateadas.
11. El **contrato doble** (2 de 3) es un consumible: premio de PvP o compra.

**Energía**

12. Tope de 100 y se recupera con el tiempo.
13. **Opción C:** la temporada de una principal cuesta 30; la de una random cuesta 0, porque su
    costo son las dos cargas. Farmear cuesta energía y criar cuesta cajas, así nunca se cobra dos
    veces.
14. PvP y Guilds no gastan energía. El ítem de energía se gana jugando o se compra.

**Dificultad**

15. **Opción B:** escalera de rangos (Normal 900 y Exigente 1200 son los extremos) con **ligas por
    clase**, como las copas de Umamusume.
16. **La clase de una random sale de sus cajas:** su temporada corre con el tope del rango más alto
    de sus dos cajas, y su `Build` lleva esa clase.

**Economía**

17. Dos monedas: **plumas plateadas**, la del juego (hoy `feathers`), y **plumas doradas**, la
    premium.
18. **Gacha, opción A:**
    - cada temporada del pase trae una principal nueva, con otra combinación de distancia y
      posición;
    - una sola gacha, que se tira con plateadas o con doradas;
    - mismas tasas y pity compartido.
19. **Regla de la tienda:** solo comodidad. **Nunca** se vende renovar cargas, elegir una Falconess
    random directamente, ni nada que dé más poder.

**Afuera:** clima y tipo de suelo (coincide con ADR-0007).

## Archivos tocados

- `docs/design/flujo-de-juego.md` (nuevo, PR #25).
- `docs/ROADMAP.md` §0:
  - el taller de la vista de pruebas ya manda una visita;
  - B7 falla con la máquina quieta (#14) y el CI depende del corredor (#15);
  - el perfil de «elegir la acción»;
  - la prueba en tableta;
  - el cambio de rumbo como siguiente paso.
- `CLAUDE.md`: cinco lecciones del 2026-11-30, juntadas con la del riel que trajo `playtest-ui`
  (era el conflicto).
- `docs/traspaso/2026-11-30-diez-tareas.md`: el traspaso anterior, archivado.

## Verificación

- PR #24, después de resolver el conflicto:
  - `pnpm lint`: 16 avisos y 4 infos, todos en `packages/sim` (los que esperan decisión desde el PR
    #22);
  - `pnpm typecheck`: pasa;
  - `pnpm test`: 170 archivos y 1900 tests pasan, 45 se omiten y queda 1 todo.
- PR #25: solo documentación. `pnpm lint` sin avisos nuevos; las citas `ruta:línea` del documento
  se comprobaron contra `playtest-ui`.

## Próximos pasos

1. **Mergear el #25 y el #24, y cerrar el #13 sin mergear** (el #24 lo contiene).
   - Listo cuando `docs/design/flujo-de-juego.md` y este `ACTUAL.md` están en `playtest-ui`.
2. **Documento de la Falconess random** (`docs/design/falconess-random.md`):
   - qué define su semilla: stats base, techo de crecimiento, letras de distancia y posición,
     rasgos (los `quirks` existentes pueden servir), aspecto y nombre (generador de nombres, en
     `main`, todavía no en `playtest-ui`);
   - si hay rarezas;
   - cómo funciona el contrato 1 de 3.

   Listo con el documento aprobado por el dueño. Va con preguntas, no con reglas inventadas.
3. **Documento del PvP:**
   - cómo corre un squad de 3 en un motor de 8 corredoras (tres contra tres con dos de relleno,
     cuatro escuderías de 2, o tus 3 en una carrera de 8);
   - los formatos de liga;
   - la clase de cada liga.
4. **Recién después, el código.** El primer paso es la temporada de una principal como fábrica:
   - metas dentro de su especialidad (empezando por Peregrina);
   - cajas con cargas;
   - todo con su ADR, que reemplaza la parte de herencia de ADR-0013, más `balance:barandas`.

   Toca contenido, schema y sim: **plan primero y aprobación del dueño**.

## Pendientes de antes (siguen abiertos)

- **Issue #14:** B7 falla con la máquina quieta. Decidir dónde viven las puertas de tiempo; la
  propuesta está en el PR #15.
- **20 avisos de lint en `packages/sim`:** arreglarlos o silenciarlos (PR #22).
- **Elegir la acción:** una opción en `AdvanceOptions` para que la vista previa no corra la carrera
  de meta, unos 190 ms menos a 4× (PR #18).
- **Accesibilidad:** cuatro excepciones (PR #17).
- **El título de «Lo que pasó» tras visitar el taller** dice «¡Entrenamiento exitoso!» (PR #19).
- **Tests inestables sin causa confirmada:** mobile-menu:98, mobile-reload:190, mobile-motion:77 y
  :1829, y mobile-season:292 (hipótesis en el PR #20).
- **Fase 5** (cuestionario PT3, itch.io, testers): queda detrás del cambio de rumbo.

## Riesgos y dudas abiertas

- **El cambio de rumbo toca decisiones aceptadas:**
  - ADR-0013 (herencia);
  - ADR-0014 y ADR-0015 (metas y rivales de Peregrina, Milana y la Larga);
  - ADR-0012 (dificultades).

  Cada uno necesita su ADR nuevo, no una edición silenciosa.
- **Las metas nuevas de cada principal mueven las barandas** (B4, E1): se miden con
  `pnpm balance:barandas` entero antes de proponerlas.
- **Pay-to-win:** la energía y el contrato doble comprables compran tiempo. Queda abierto un límite
  por semana (`flujo-de-juego.md` §6).
- **El generador de nombres está solo en `main`:** hay que traerlo a `playtest-ui` antes de usarlo
  para las random.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que las cajas de una principal con metas solo de su especialidad sigan dando
  notas parecidas a las de hoy: hay que medirlo.
- [SIN VERIFICAR] Que la opción C de energía no haga demasiado rápidas las crías: se ve en pruebas.
