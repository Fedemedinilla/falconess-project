# ADR-0021 · La economía de la cuenta: plumas plateadas, desarmar cajas y botellas ganadas

- **Estado:** propuesta. Usa los valores por defecto que propuse el 2026-12-01, porque el dueño no
  contestó las preguntas («si no me contestás, arranco con mis propuestas»). El dueño los revisa en
  el PR.
- **Alcance:** lo que el jugador tiene fuera de una temporada (fase E1 de
  `docs/design/economia-roadmap.md`). No cambia la temporada, la carrera ni los rulesets: v1, v2 y
  v3 juegan igual (B8).
- **Relacionadas:**
  - `docs/design/flujo-de-juego.md` §4 (inventario de 20 cajas, desarmar, botellas);
  - ADR-0020 (cargas de las cajas);
  - `docs/design/economia-roadmap.md` (fases E0–E8).

## Contexto

La temporada ya paga plumas por nota (`packages/sim/src/season/advance.ts:30-31`), pero quedan en el
estado de esa temporada. No existe una cuenta que las junte, y nada se gasta.

Con 20 cajas, la web descarta la más vieja sin preguntar (`apps/web/src/game/boxes.ts:34`). Las
botellas de energía solo se consiguen en la versión game master.

## Decisión

1. **Una cuenta con plumas plateadas** (`AccountState`, `packages/schema/src/account.ts`).
   - Junta las plumas que deja cada temporada de una principal al cerrarse: su nota más sus eventos.
   - Cada temporada se paga una vez, identificada por el id de su caja. La cuenta recuerda las
     últimas 50.
   - En el campo se sigue llamando `feathers`: no se renombra nada.
2. **Las reglas son funciones puras en `packages/sim/src/account/`:** `paySeason` y
   `dismantleValue`. El día entra como parámetro, porque la simulación no tiene reloj. El servidor
   (E3) correrá las mismas.
3. **Desarmar una caja** da `dismantlePerCharge[nota] × cargas que le quedan`.
   - Una caja de antes de las cargas cuenta como nueva (2).
   - Valores provisorios: 1/8 de lo que paga esa nota por carga. Una caja B entera da 300, la cuarta
     parte de su temporada. Desarmar sirve como salida, no como fábrica de plumas.
   - El simulador de E0 calibra estos números.
4. **Botellas ganadas jugando** (`bottles`):
   - 1 por el primer cierre de temporada de cada día (el día del aparato);
   - 1, una sola vez por principal, por su primera temporada con nota S o mejor.

   Las botellas compradas son tema de la tienda (E4) y llevan su tope diario (decisión D2 del
   roadmap).
5. **El inventario lleno pide una decisión.**
   - Con `boxSlots` cajas (20), la caja nueva espera aparte, sin perderse.
   - Antes de la próxima temporada, el jugador desarma o rompe una caja guardada, o rompe la nueva.
   - Gastar una caja llega con la Falconess random.
6. **La energía sigue frenando solo en la versión game master.** La demo pública queda libre hasta
   que haya cuentas en un servidor (decisión 3 de las propuestas del 2026-12-01).
7. **Todo en `Economy.account`, opcional** (`packages/schema/src/gacha.ts`). Sin esa sección no hay
   cuenta. El contenido de hoy la trae en `packages/content/gacha.json`.

## Lo que no entra

- La gacha en pantalla. Una tirada que no da una principal todavía no tiene premio definido: es una
  pregunta para el dueño.
- Las plumas doradas, la tienda y el pase: E4 y E5.
- El servidor: E3. Hasta entonces la cuenta vive en el navegador y se puede editar. No pasa al
  servidor (decisión D8 del roadmap).

## Verificación

- `packages/sim/src/account/account.test.ts`: se paga una vez, una botella por día, la primera S por
  principal, 50 recordadas, y el desarme por nota y cargas.
- Los tests de la web y los e2e del inventario y de la versión game master acompañan cada paso del
  PR.

## Números aplicados (2026-12-02)

El dueño aprobó la recomendación del simulador (`docs/design/economia-e0.md` §7), medida con
temporadas de 10 minutos:

- **Plumas por nota en v3** (`feathersByRuleset.v3` de `packages/content/gacha.json`): ×0,08. Quedan
  C 80, B 96, A 120, S 144 y SS 160.
  - v1 y v2 siguen con `feathersByGrade` (B 1200), porque sus partidas grabadas guardan esas plumas
    y no pueden moverse (B8, `packages/sim/src/season/v1-invariance.test.ts`).
  - La tabla la elige `seasonFeathers` (`packages/sim/src/season/feathers.ts`): la del ruleset si
    existe, si no la vieja. El campo es nuevo y aditivo.
- **Desarme por carga:** ×0,05 de los valores provisorios. Queda B 8; una caja B entera da 16, 1/12
  de lo que paga su temporada.
- **Spark del pozo de Falconess:** 150 tiradas (`pity` 150).
- **Tope de 1 botella comprada por día:** se aplica cuando exista la tienda (E4, decisión D2 del
  roadmap de economía).

**Verificación:** `pnpm econ:sim -- --durations 10 --bought-bottles 1`, ya sin banderas de escala,
da lo mismo que la recomendación:
- el gratis activo consigue la destacada en el 100 % de los banners (mediana día 21, p90 día 33);
- la mezcla gasta 0,80 de lo que gana;
- la ballena saca la misma nota por caja (correlación 0,04).
