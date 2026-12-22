# ADR-0039 · B8 vigila a las diez Falconess y las stats altas

- **Estado:** propuesta (2026-12-22, auditoría del motor pedida por el dueño). Queda aceptada si el
  dueño mergea el PR.
- **Alcance:** `apps/cli/src/balance/invariance.ts`, `invariance.json` y su test. No cambian el
  motor, los rulesets, los golden, el contenido ni ningún umbral.
- **Relacionadas:** ADR-0010 (B8), ADR-0033 (B8 suma a la v4), ADR-0037 (pasivas por ruleset).

## Contexto

B8 promete que lo viejo no se mueve. Tenía dos huecos:

1. **Solo jugaba temporadas de Peregrina, Cernícala y Caracara.** Las letras, el crecimiento, la
   pasiva y la única de cada Falconess viven en `packages/content/falconess/*.json`, que leen todas
   las versiones. Cambiar a una de las otras siete movía sus partidas viejas con B8 en verde. No es
   teoría: el paso 2 de la etapa 3 pedía subir el crecimiento de Eleonora en ese archivo, y las
   pasivas nuevas de Alcotana y Eleonora habrían movido la v3 y la v4 sin el campo de ADR-0037.
2. **Corría stats de 300 a 750.** Una temporada llega a 1200. Desde 1026 de Técnica el aterrizaje
   de la v4 da velocidad en vez de quitarla (`docs/auditorias/2026-12-22-motor.md`): arreglarlo sin
   perilla movería la v4 y B8 no lo vería.

## Decisión

`GATED_GROUPS` suma seis grupos. Los que ya estaban no cambian.

| Grupo                                              | Qué guarda                                                            |
| -------------------------------------------------- | --------------------------------------------------------------------- |
| `v1-roster`, `v2-roster`, `v3-roster`, `v4-roster` | Temporadas de la política de referencia con las otras siete Falconess |
| `v3-high`, `v4-high`                               | Registros en las nueve pistas con stats de 900 a 1200                 |

Una Falconess nueva lleva su propio grupo: sumarla a la lista de siete cambiaría cuatro referencias a
la vez y taparía otro cambio. `invariance.test.ts` falla si una Falconess del contenido no está en
ningún grupo de temporadas de la v2, la v3 o la v4.

Las referencias se grabaron en playtest-ui (2a3e6c4) con
`pnpm balance:barandas -- --record-invariance`. Los 19 grupos viejos dieron lo mismo que antes.

## Cómo se probó

- Las seis referencias dan igual en ad0693a, antes de las pasivas de ADR-0037: esas pasivas no
  movieron ninguna partida vieja.
- Con el crecimiento de Eleonora cambiado a Resistencia 0,2 y Agilidad 0,1, los tres grupos
  `-seasons` quedan iguales y los cuatro `-roster` cambian.
- Con un tope de 1000 en el aterrizaje (`packages/sim/src/race/physics.ts:168`), `v3` y `v4` quedan
  iguales y `v4-high` cambia.

## Consecuencias

- Cambiar el contenido compartido de cualquier Falconess hace fallar B8 si mueve una partida vieja.
  Entra detrás de un campo por versión, o regrabando las referencias con su ADR.
- La grabación completa tarda alrededor de un minuto, y la corrida rápida de cada PR suma unos
  segundos.
