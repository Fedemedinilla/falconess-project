# Traspaso: los seis pedidos del 2026-11-28 (arreglos, hojas, «Correr», E1, taller, chat)

## Objetivo

Hacer los puntos 1 a 6 que el dueño aprobó el 2026-11-28: arreglos chicos del menú de la semana, hojas
que cierran al toque, «Correr» más rápido, la baranda E1 automática, el taller que no gasta la semana y el chat en tuteo.

## Estado

**Hecho (mergeado en `playtest-ui`, squash):**
- #8 el chat sigue el tuteo del capítulo 6 (`afterScene` en `ChatTopic`).
- #9 «Correr» guarda la carrera que corrió y monta la repetición un cuadro después.
- #10 arreglos de la semana y hojas que cierran al toque con copia inerte (ADR-0017 decisión 2). El riel compacto bajo 740 px (`bd25c27`) llegó tarde al #10 y va en su propio PR, rama `claude/riel-compacto`.
- #11 el taller v3 no gasta la semana (ADR-0018), con E1 adentro (la rama incluía la de #7) y la final de Exigente de Caracara con `fieldPm` 1100.

**En curso:** nada.

**No empezado:**
- Medir B7 con la máquina quieta.
- La vista de pruebas `apps/web/src/screens/Workshop.tsx` sigue mandando el `workshop` viejo, que gasta la semana.

**Abierto sin sentido:** el PR #7 (E1). Su contenido ya entró con el squash de #11
(`apps/cli/src/balance/evaluate.ts` y `barandas.ts` usan `e1Outcome`). Hay que cerrarlo sin mergear.

## Decisiones tomadas en esta sesión

1. **E1 en `balance:barandas` (ADR-0012):**
   - la carrera de meta corre con stats × 1,2, con tope 1200, y la temporada conserva las reales;
   - si un valor exacto se saltea, se usa el más cercano a 2 puntos o menos.

   Porque así lo aprobó el dueño; el método quedó en el ADR y no en un script de `.work`.
2. **`advanceSeason` recibe un `onGoalRace` opcional** (aprobado por el dueño el 2026-11-28). Es la única forma de guardar el registro sin volver a simular la carrera.
3. **`onGoalRace` se llama al final de `runGoalRace`.** Si se llamara antes, quien recibe el registro podía cambiar el estado (lo encontró el revisor del simulador).
4. **Las hojas cierran al pedir el cierre**, y una copia `[data-sheet-copy]` sin ids hace el fundido. Así se cierra el hueco de reabrir una hoja mientras se cierra.
5. **La visita al taller (`workshop:visit`) no cierra la semana.** El flag `workshopVisit` va en los rulesets v1 (false) y v3 (true), con permiso del dueño. Porque el taller no debía costar una semana (ADR-0018).
6. **La baja de E1 de Peregrina (de 70,5 a 64,9 %) no se toca.** La causa es la Inteligencia de más (+110), que Milana convierte en sus stats útiles, y Peregrina sigue en la banda.
7. **Caracara vuelve a la banda con `fieldPm` 1100 en su final de Exigente.** Es una sola palanca, de sus propias metas (ADR-0014).
8. **Bajo 740 px de alto, el riel de lectura va en una línea por botón (30 px)** para que la tarjeta de la pista no lo tape. El `--foot` bajo 700 px pasa de 220 a 248 px, porque estaba medido sobre un desborde.

## Archivos tocados (principales)

- `packages/schema` (`workshop:visit`, `afterScene`).
- `packages/sim/src/season/advance.ts`, `goals.ts`, `workshop.ts` y los tests.
- `packages/sim/src/rulesets/v1/constants.ts` y `v3/constants.ts`: solo el flag.
- `packages/content/calendars/v3.json` y `calendar.test.ts`.
- `packages/content/text/es.json` y `en.json`.
- `apps/cli/src/balance/*`, `render.ts`, `play.ts`, las políticas.
- `apps/web/src/mobile/*`: `MenuScreen`, `MenuSheet`, `RunView`, `Mobile.module.css`, `flow/commands.ts`, `ui/modals` y `useModalDialog`.
- e2e: `mobile-flow`, `mobile-menu`, `mobile-seams`, `mobile-speed` (nuevo), `mobile-reload`, `mobile`.
- Decisiones: `docs/decisions/ADR-0012`, `ADR-0017`, `ADR-0018` (nuevo).
- Diseño: `docs/design/barandas-balance.md`, `temporada-v3.md`, `historia-peregrina.md`, `canon-peregrina.md`.
- `CLAUDE.md` (lecciones del 2026-11-28).

## Verificación

Todo lo corrí yo con `flock /home/user/e2e.lock`, en la rama de cada PR antes de abrirlo.

**#9 («Correr»)**
- typecheck pasa.
- test: 1851 pasan, 45 saltados y 1 falla, `first-person.test.ts:53`, por tiempo límite bajo carga. Corrido solo pasa, 13 de 13.
- golden: 39 de 39.
- lint: 22 avisos y 4 infos.
- recorridos del flujo: 801 de 801.
- e2e: 252 pasan y 1 falla, la inestable mobile-menu:232, que corrida sola pasa.
- Después del arreglo de `onGoalRace`: el proyecto sim da 684 pasan y golden 39.

**#10 (semana y hojas)**
- typecheck pasa.
- test: 1848 pasan, 45 saltados, 1 todo.
- golden: 39.
- lint: 22 avisos y 4 infos.
- contenido OK, 1953 claves.
- recorridos del flujo: 801.
- e2e: 261 pasan y 0 fallan.
- Con el riel nuevo: el e2e dio 259 pasan y 4 fallan.
  - Tres son del desvanecido; los arreglé en el mismo commit y sus tests más los de la tarjeta dan 8 de 8.
  - La cuarta es la inestable mobile-reload:196, que corrida sola pasa 3 de 3.

**#11 (taller)**
- typecheck pasa.
- test: 1878 pasan, 45 saltados, 1 todo.
- golden: 39.
- lint: 22 avisos y 4 infos.
- contenido OK, 1954 claves.
- recorridos del flujo: 805.
- e2e: 251 pasan y 1 falla, la inestable mobile-menu:232, que corrida sola pasa.
- `balance:barandas` en v3a y v3b:
  - B1, B4, B5, B6, B8 y E1 pasan;
  - B2 y B3 FRÁGIL, igual que antes;
  - B7 falla por la carga de la máquina (p95 de 5,49 y 6,98 ms contra 5).

**Tiempos de «Correr»** (mediana, misma sesión, antes y después): a ×4 bajó de 533 a 162 ms; a ×1, de 120 a 52 ms.

## Próximos pasos

1. **Cerrar el PR #7 sin mergear.** Listo cuando #7 queda cerrado y `grep -rn e1Outcome apps/cli/src` en `playtest-ui` sigue encontrando el código.
2. **Medir B7 con la máquina quieta:** `pnpm balance:barandas`, sin agentes ni e2e corriendo. Listo cuando el p95 da ≤ 5 ms en v3a y v3b, o, si falla con la máquina quieta, hay un issue con la medición.
3. **La vista de pruebas del taller** (`screens/Workshop.tsx`) en v3 manda `workshop:visit`, o el dueño decide dejarla así. Listo con un test de la vista y la verificación verde.
4. **Que el dueño confirme qué era «F5».** El agente lo tomó como la regla de las alas de la tarjeta de posición. Listo con la respuesta del dueño, y con un ajuste si era otra cosa.
5. **Pruebas del dueño en el aparato:**
   - la repetición en la tableta, que puede saltar cuadros durante el ensanchamiento del marco;
   - el riel compacto a 640 px de alto.

## Riesgos y dudas abiertas

- **Tests que fallan solos bajo carga:** mobile-menu:98 y :232, mobile-motion:918, :1462 y :1691, mobile-season:292, mobile-reload:196 y `race-view/first-person.test.ts:53`. Pasan corridos solos, pero un día van a tapar una falla de verdad.
- **El riel compacto mide 30 px de alto**, menos que los 44 px recomendados para un toque cómodo (cumple el mínimo de 24 px).
- **El `fieldPm` 1100 de Caracara deja su E1 en 78,6–80,1 %.** Si el taller o la herencia cambian, hay que volver a medirlo.

## Afirmaciones sin verificar

- [SIN VERIFICAR] B7 pasa con la máquina quieta.
- [SIN VERIFICAR] En la tableta, el montaje de la repetición (≈ 180 ms a ×4) no salta cuadros en un aparato real.
- [SIN VERIFICAR] «F5 del ADR» era la regla de las alas de la tarjeta de posición.

## Plan para la próxima sesión: diez tareas sin supervisión

Pedido del dueño (2026-11-30): la próxima sesión hace estas diez tareas sola y deja los PR esperando
su merge. Están elegidas para no depender entre sí ni tocar los mismos archivos, y ninguna necesita
una decisión de diseño, ni cambiar sim, schema o rulesets, ni escribir historia.

### Reglas para las diez

- **Una rama y un PR por tarea:** rama `claude/<tema>` desde el `origin/playtest-ui` más reciente; PR hacia `playtest-ui` por REST (`gh api repos/Fedemedinilla/falconess-project/pulls --input …`). Nunca mergear.
- **Si una tarea pide tocar algo que exige aprobación,** se para ahí:
  - qué exige aprobación: `packages/sim`, `packages/schema`, `packages/sim/src/rulesets`, `tests/golden`, archivos con `"handwritten": true`, un umbral de baranda o una decisión de diseño;
  - qué hacer: escribir la pregunta en el PR (o en este archivo, si no hay PR) con lo medido, y seguir con la tarea siguiente.
- **Barra verde de cada PR**, todo con `flock /home/user/e2e.lock -c "…"`:
  - `pnpm typecheck && pnpm test && pnpm lint`;
  - `FLOW_WALKS=all pnpm vitest run --project web-flow`;
  - `pnpm --filter @falconess/web test:e2e` con un `E2E_PORT` propio.
  - Una falla de la lista de inestables (tarea 2) se vuelve a correr sola con `--workers=1`, y se anota en el PR.
- **Después de abrir cada PR, mirar su CI** con la skill estado-ci. El PR va con los conteos y con el estado del CI.
- **Al terminar las diez,** actualizar este archivo con el estado de cada una (el número de su PR o por qué quedó parada).

### Orden

Primero la 3, porque necesita la máquina quieta. Después la 1 y la 2, en ese orden. La 8 va última, porque toca archivos sueltos de todo el repo.

1. **CI confiable.**
   - **El problema:** en los PR #9 y #10 el CI falló por tiempos. Fallaron estos trabajos:
     - `bench`;
     - `batch-smoke`, con `--max-wall-ms 6000`;
     - `e2e`;
     - `verify`, por el tiempo límite de `race-view/src/first-person.test.ts:53`.

     El #11 pasó.
   - **Qué hacer:** leer los registros de cada falla (`gh api …/actions/jobs/<id>/logs`) y separar el ruido del corredor de los errores reales. Es una tarea dedicada, así que puede tocar `.github/workflows/ci.yml` y las configs raíz.
   - **No bajar ningún umbral** (bench p95 5 ms, `--max-wall-ms`). Si la única salida es tocarlo, dejarlo propuesto en el PR con los tiempos medidos.
   - **Listo:** tres corridas seguidas de `ci` en verde en el PR (`workflow_dispatch`), o el PR con la propuesta y los datos.
2. **Los tests inestables bajo carga.**
   - **La lista:**
     - e2e: mobile-menu:98 (es y en) y :232; mobile-motion:918, :1343, :1462 y :1691; mobile-season:292; mobile-reload:196;
     - unidad: `packages/race-view/src/first-person.test.ts:53`.
   - **Qué hacer:** encontrar la causa de cada uno. Los arreglos válidos son esperar una condición en vez de un tiempo, o el reloj de Playwright (lección del 2026-11-10). No sirve subir tiempos límite a ciegas, ni `test.retry`.
   - **No tocar código de la app,** salvo que el test destape un error real. En ese caso, va un test que falla primero.
   - **Listo:** cada uno pasa 5 de 5 con `--repeat-each=5 --workers=4`, y la suite entera pasa una vez sin fallas.
3. **B7 con la máquina quieta.**
   - **Qué hacer:** correr `pnpm balance:barandas` sin agentes ni e2e corriendo, y comprobar antes que nada pesado esté andando (`uptime` y `ps`).
   - **Si pasa,** anotarlo en este archivo y en `docs/design/barandas-balance.md`.
   - **Si falla con la máquina quieta,** no tocar el motor (está congelado, ADR-0010): abrir un issue por REST con el p95 de cada base y el perfil (`pnpm bench`).
   - **Listo:** el resultado de B7 en v3a y v3b, escrito.
4. **La vista de pruebas del taller.**
   - **El problema:** `apps/web/src/screens/Workshop.tsx` todavía manda `workshop`, que gasta la semana.
   - **Qué hacer:** en v3 tiene que mandar `workshop:visit`, igual que el celular (`apps/web/src/mobile/flow/commands.ts`, `visit`); en v1 y v2 sigue el `workshop` viejo.
   - **Listo:** un test de la vista que falla primero, y la barra verde.
5. **«Elegir la acción» más rápida** (ADR-0017, la parte de la decisión abierta 6 que queda).
   - **Medir primero.** El script es `docs/traspaso/herramientas/taps.mjs`; por ejemplo, `node docs/traspaso/herramientas/taps.mjs --app apps/web --port <propio> --rate 4 --samples 10 --build`.
   - **El punto de partida:** «choose» a ×4 da ≈ 300 ms de proceso.
   - **Qué hacer:** buscar la causa con un perfil y no con supuestos. La regla es la misma que en «Correr»: nada se simula dos veces y el montaje pesado va un cuadro después.
   - **Si hace falta tocar `packages/sim`,** parar y proponerlo (regla de arriba).
   - **Listo:** el antes y después medidos en la misma sesión, con «Medición» actualizada en ADR-0017.
6. **La repetición en la tableta.**
   - **El riesgo:** desde el PR #9, el montaje de la repetición (≈ 180 ms a ×4) cae dentro del ensanchamiento del marco de 280 ms.
   - **Qué hacer:** medirlo a 1024 × 768 con la CPU frenada ×4 por CDP, contando los cuadros perdidos con `requestAnimationFrame`.
   - **Si se pierden cuadros,** montar la repetición al terminar el ensanchamiento, solo en la tableta, con un e2e que lo fije.
   - **Listo:** la medición antes y después (o la medición que muestra que no hace falta), con su e2e.
7. **El inglés al día.**
   - **Qué hacer:** buscar en `packages/content/text/en.json` las claves que siguen en castellano: valor igual al de `es.json`, o con «¿», «¡», «ñ» o tildes. Los nombres propios van en una lista de excepciones.
   - **Traducir solo la interfaz.** Si aparecen claves de escenas o chats (`story.*`, `chat.*`), listarlas en el PR para el dueño, sin escribirlas.
   - **Agregar un test** que falle si vuelve a aparecer castellano en `en.json`.
   - **Listo:** el test, que falla primero; las traducciones; y el e2e «language» en verde.
8. **Lint en cero.**
   - **Qué hacer:** `pnpm lint` da 22 avisos y 4 infos; llevarlo a 0 sin cambiar conducta.
   - **No usar `biome --write` sobre `docs/`** (lección de Biome 2.6), ni `any`, `as unknown as` o `// @ts-ignore`.
   - **Va última,** sobre el `playtest-ui` del momento.
   - **Listo:** `pnpm lint` sin avisos ni infos, y la barra verde.
9. **Documentación al día.**
   - **ROADMAP:** pasar `docs/ROADMAP.md` §0 al 2026-11-30. Entre lo que cambió:
     - las decisiones abiertas: el taller ya no cuesta una semana (ADR-0018);
     - la baranda E1;
     - el riel y las hojas;
     - «Correr».
   - **Comandos:** revisar que `docs/commands.md` coincida con los `scripts` de cada `package.json`.
   - **Evidencia:** cada afirmación sobre el código lleva `ruta:línea`. Pasarla por el agente verificador-de-hechos antes del PR.
   - **Listo:** el PR con el informe del verificador, sin afirmaciones falsas.
10. **Accesibilidad.**
    - **Qué hacer:** agregar `@axe-core/playwright` como devDependency de `apps/web`. Es una tarea dedicada, así que puede tocar su `package.json` y el lockfile.
    - **Agregar un e2e** que pase axe por el menú de la semana, cada hoja, la tarjeta de posición, la carrera y el resultado, a 390 × 844 y 360 × 640.
    - **Arreglar las fallas `serious` y `critical`** que no cambian el diseño. Las que lo cambiarían (contraste de un color de la marca, tamaño de un botón) se listan en el PR para el dueño.
    - **Listo:** el e2e de axe en verde, con las excepciones escritas y justificadas.

### Lo que no entra en las diez, porque necesita al dueño

- Las carreras opcionales (T3).
- Las letras iguales del Sprint, la Escalera y el Circuito.
- Los gráficos post-carrera (D26).
- El cuestionario PT3: dónde se guardan las respuestas.
- La página de itch.io.
- Las historias de Cernícala y Caracara.
- Los eventos en pausa.
- Los factores de la caja negra (tocan sim).
- El voseo que queda en escenas.
- «F5».
