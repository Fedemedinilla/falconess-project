# Informe de balance de la v5: Suspensión en el pelotón y Zancada carroñera (F-8b.2)

El antes y el después de las versiones v5 de las únicas de Cernícala y Caracara, completo.

## Resumen

- `wind-hover-v5` es Suspensión en el pelotón sin el enfriamiento: le saca `heatCool`. `scavenger-stride-v5` es Zancada carroñera sin la protección de las alas: le saca `durabilityGuard`. Cada una trae su heredada al 60 %, y todo lo demás queda igual: disparador, energía, velocidad y duración.
- La v5 no tiene calor ni desgaste, porque las alas no se gastan desde la v3 (ADR-0028 §4). Los dos efectos que salen no hacían nada, así que las versiones v5 valen exactamente lo mismo que las viejas.
- Las viejas salen de la v5 con `retiredSkills` (ADR-0028 §4), con sus heredadas. Cernícala y Caracara listan las dos versiones, y cada ruleset toma la suya (`uniqueSkillsOf`): la v1 a la v4 corren la vieja y la v5, la nueva.
- No cambia ningún número.
  - La v4 da igual que `playtest-ui`.
  - En la v5, `sim:season-batch` da la misma salida byte a byte.
  - `unique-report` da la misma tabla número por número; solo cambian los ids.

## Por qué `retiredSkills` y no `rulesets` en las viejas

El plan decía que las viejas pasaban a `rulesets: ["v1", "v2", "v3", "v4"]`. Eso movía la v4: el lote de carrera (`apps/cli/src/batch/catalog.ts:161`) no mide ninguna habilidad con `rulesets`, así que `wind-hover` y `scavenger-stride` habrían salido del S4 de la v4. Retirarlas en la v5 da lo mismo para la v5 y deja la v4 intacta. Es el mecanismo que ADR-0028 §4 ya usa para las habilidades del calor y la durabilidad. Toca una lista de `rulesets/v5/constants.ts`.

## Cómo se midió

- Antes: `playtest-ui` en `b61a20e` (F-8b.1). Para `unique-report`, la corrida de F-8b.1 (`aca16ad`), que tiene el mismo contenido de juego.
- Después: la rama.
- Los comandos se corrieron en la misma máquina:
  - `pnpm sim:batch -- --ruleset v4|v5 --runs 10000`;
  - `pnpm sim:season-batch -- --ruleset v4|v5 --runs 500`;
  - `pnpm exec tsx apps/cli/src/unique-report.ts --ruleset v5 --levels 300,450,750` (2 bases × 9 pistas × 3 niveles × 360 carreras, `stray 0`).

| Comando                                    | Antes contra después                                           |
| ------------------------------------------ | -------------------------------------------------------------- |
| `sim:season-batch --ruleset v4 --runs 500` | igual byte a byte                                              |
| `sim:season-batch --ruleset v5 --runs 500` | igual byte a byte, en las diez Falconess                       |
| `sim:batch --ruleset v4 --runs 10000`      | igual (en `balance.json` solo cambia `metadata.timing`)        |
| `sim:batch --ruleset v5 --runs 10000`      | igual (solo `metadata.timing`)                                 |
| `unique-report --ruleset v5`               | 655 líneas, iguales salvo el título, el commit y los ids `-v5` |

## Lo que valen (sin cambios)

| Única                                      | Metros (todas) | Punta | Pelotón | Acecho | Remate | Dispara |                En su casa |
| ------------------------------------------ | -------------: | ----: | ------: | -----: | -----: | ------: | ------------------------: |
| Suspensión en el pelotón (`wind-hover-v5`) |          +0,93 | +1,25 |   +1,37 |  +0,66 |  +0,44 |    60 % | +0,69 (Cernícala, Acecho) |
| su heredada                                |          +0,60 | +0,79 |   +0,87 |  +0,46 |  +0,29 |    60 % |                     +0,47 |
| Zancada carroñera (`scavenger-stride-v5`)  |          +0,66 | +0,59 |   +0,85 |  +0,64 |  +0,58 |    35 % | +0,48 (Caracara, Pelotón) |
| su heredada                                |          +0,41 | +0,35 |   +0,52 |  +0,40 |  +0,36 |    35 % |                     +0,29 |

## Para F-10

Las dos siguen siendo las únicas que menos valen en su casa: +0,69 y +0,48 m, contra +1,05 a +2,47 de las otras ocho. Cernícala vale más en Punta y Pelotón (+1,25 y +1,37) que en su Acecho (+0,66). Se anota para F-10, con los kits, sin ajustarlas acá.

Las cajas v4 que traen `wind-hover` o `scavenger-stride` como única dejan en la v5 una pista que no se puede usar, porque la habilidad está retirada. Es lo mismo que ya pasa con las otras retiradas (ADR-0028, «Consecuencias»).
