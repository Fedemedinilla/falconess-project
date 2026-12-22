# ADR-0037: La pasiva de una Falconess corre solo en los rulesets de su habilidad

- Estado: aceptado (dueño, 2026-12-22, card «Sí, con el campo rulesets»).
- Fecha: 2026-12-22
- Alcance: sim (`packages/sim/src/race/entry.ts`), docs. Sin campos de esquema nuevos.

## Contexto

La etapa 3, paso 2, les da pasiva a Alcotana y Eleonora (fichas en project-files
`etapa3-paso2/fichas-pasivas.md`; el dueño eligió el 2026-12-22 medir A1 «Quiebre» y E1 «Aliento»).
`freezeEntry` lee `Falconess.passive` en todo ruleset con alas neutras (v3, v4 y v5,
`entry.ts:172`), así que sumarles una pasiva cambiaría cómo se repiten las partidas v3 y v4 de las
dos. B8 no lo vería, porque sus temporadas de referencia son de las otras tres. El dueño eligió que
la pasiva nueva quede solo en la v5 («lo viejo no se mueve»).

## Decisión

1. `freezeEntry` usa la pasiva de la Falconess solo si el `rulesets` de su habilidad (el campo que
   las habilidades ya tienen, ADR-0028 §7) está ausente o incluye el ruleset de la carrera. Si no la
   incluye, la entrada queda como la de una Falconess sin pasiva.
2. Las pasivas de Peregrina, Cernícala y Caracara no tienen `rulesets`: corren como antes en todos.
   v1 y v2 no leen la pasiva de la Falconess (no tienen alas neutras).
3. Las pasivas nuevas de Alcotana y Eleonora llevan `rulesets: ["v5"]`.

## Consecuencias

- v1-v4 quedan iguales byte a byte: B8 y los golden lo prueban, y
  `packages/sim/src/race/passive-rulesets.test.ts` prueba las dos ramas.
- Una pasiva que cambie en un ruleset futuro sale como habilidad nueva con su propio `rulesets`, no
  editando la vieja.
