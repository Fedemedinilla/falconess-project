# Traspaso: fondos de pantalla, chibi de Alcotana y mapa del roadmap al día (2026-12-07)

Sigue a `docs/traspaso/2026-12-07-arte-fondos-y-chibi.md` (misma sesión): suma la lección de arte en
CLAUDE.md y la puesta al día del mapa del roadmap.

## Objetivo

1. Dejar en el juego los cinco fondos de pantalla de la temporada 1 y el chibi de Alcotana, con sus
   prompts y lecciones.
2. Dejar el mapa del roadmap de falconess-project igual a `docs/ROADMAP.md` v1.2 y a los PRs.

## Estado

**Hecho y mergeado:**

| PR                    | Qué                                                                  |
| --------------------- | -------------------------------------------------------------------- |
| falconess-project#89  | Prompts de los fondos de pantalla (Bloque W y las cinco escenas)     |
| falconess-project#97  | Los cinco fondos en `apps/web/src/mobile/art/wallpapers/`            |
| falconess-project#109 | Chibi de Alcotana                                                    |
| falconess-project#114 | Traspaso de la sesión de arte                                        |
| falconess-project#115 | Lección «Arte con Gemini» en CLAUDE.md                               |
| roadmap-2026#25       | Mapa: gacha-4 en espera y paso nuevo arte-10 (fondos)                |

**Esperando merge:** roadmap-2026#30 (la fuente del mapa pasa a `ROADMAP.md` v1.2). El artefacto
ya está republicado con ese cambio.

**No empezado:** dónde se ven los fondos en el juego (necesita plan); ningún código los importa.

## Decisiones

1. **gacha-4 queda en espera, no en verde**: #110 hizo solo las únicas, el Sprint B y el
   crecimiento de Técnica de Alcotana; faltan metas, crecimiento y pasiva de Eleonora, historia y B4
   (`docs/ROADMAP.md:91-96`). Lo había pasado a verde por error y se corrigió en roadmap-2026#25.
2. **arte-10 (fondos) entra al mapa como hecho**: el trabajo está mergeado; #116 (otra sesión) lo
   sumó a `docs/ROADMAP.md:191-193`.
3. **El merge de un paso se verifica contra la CI de `playtest-ui`**, no la de `main`, porque en
   este repo los PRs van ahí (la skill `mapa-roadmap` dice `main`).
4. **El PR #111 (Técnica que ejecuta) no tiene paso en el mapa**: tampoco está en `docs/ROADMAP.md`,
   que es la fuente.

## Archivos tocados

- `CLAUDE.md` (última lección, #115).
- `roadmap-2026/mapas/falconess-project/mapa-roadmap.html` (con `mapa.py`, de `claude-kit`).
- `docs/ROADMAP.md`: no lo toqué; #116 ya tenía el chibi y los fondos al pedirlo.
- Los de la primera parte de la sesión: ver el traspaso anterior.

## Verificación

- #115: los seis checks de `f9d8034` en `success`; mergeado.
- Mapa: `mapa.py validar` → válido; `mapa.py resumen` → hecho 25, pr 0, espera 11, pendiente 24.
- Los 21 pasos en verde que citan PR tienen todos sus PR con `merged: true` (`gh api …/pulls/<n>`);
  base-1 a base-4 no citan PR y no los revisé.
- Los 35 pasos no verdes, contra `docs/ROADMAP.md` y los PRs #40-#116: ninguno tiene un PR que lo
  cierre.
- El diff de #116 (`git diff 64a7753 d97a687 -- docs/ROADMAP.md`) coincide con el mapa (arte-5,
  arte-10, gacha-4, gacha-9).
- Artefacto: republicado desde el archivo, versión `1796666284-8326`.

## Próximos pasos

1. **Mergear roadmap-2026#30.** Listo: `merged: true` y el archivo de `main` igual al artefacto.
2. **Plan de dónde se ven los fondos** (cosmético de las SSR). Listo: plan aprobado y, después, un PR
   con su e2e (y `mobile-bands.spec.ts` si van en la home).
3. **Alas de Caracara y sistema de capas** (arte-6). Listo: prompts en `prompts-arte.md` y arte
   aprobado.
4. **Si #111 sigue**: sumarlo a `docs/ROADMAP.md` y después al mapa. Listo: paso en los dos.

## Riesgos y dudas

- El hilo principal (#111, ADR de la v4, Caracara en Normal, gacha-9) sigue en
  `docs/traspaso/2026-12-07-tecnica-metas-y-tanda.md`: leer también ese.
- Otras sesiones tocan el mapa en paralelo (roadmap-2026#28 republicó el artefacto mientras yo
  trabajaba): antes de republicar, `get_artifact` y partir del archivo de `main` recién traído.
- `publish_files` solo adjunta archivos de la carpeta de trabajo: el mapa se copia antes al
  scratchpad.
- ui-4 (R4) figura pendiente en el mapa y 🟡 en el roadmap (hay mocks, no PR).

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que el artefacto vivo es byte a byte el archivo de la rama de #30: lo republiqué
  desde una copia de ese archivo, pero no lo releí.
- [SIN VERIFICAR] Que la CI `ci` de `d97a687` (#116) terminó en verde: estaba en curso al escribir esto.
