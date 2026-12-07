# Traspaso: cierre de #117 y una tanda de MODO DORMIR 5 en claude-kit (2026-12-07)

Sigue a `docs/traspaso/2026-12-07-arte-y-mapa.md`. Los hilos abiertos de ese traspaso y de
`docs/traspaso/2026-12-07-tecnica-metas-y-tanda.md` siguen vigentes: leer los tres.

## Objetivo

1. Dejar mergeable el PR de traspaso #117 y verificar su merge.
2. Hacer una tanda de «MODO DORMIR 5» con las tareas que se podían terminar sin el dueño.

## Estado

**Hecho y mergeado:**

| PR                    | Qué                                                                         | Merge     |
| --------------------- | --------------------------------------------------------------------------- | --------- |
| falconess-project#117 | Traspaso de la sesión de arte; sus tablas formateadas con Biome             | `493147c` |
| claude-kit#14         | `avisar-mapa` compara contra la rama de la que sale la rama, no contra main | `cdbdb4d` |
| claude-kit#16         | Las skills `modo-dormir` y `mapa-roadmap` nombran la rama base del repo     | `a85952d` |

**La tanda hizo 2 de 5.** El resto pedía una decisión del dueño, o era del toolkit, donde otra
sesión trabajaba al mismo tiempo (#73, #74 y #75 de applied-ai-toolkit).

**Esperando merge:** roadmap-2026#30 (la fuente del mapa pasa a `ROADMAP.md` v1.2), de la sesión
anterior. No lo toqué.

## Decisiones

1. **La base del hook es la rama remota que deja menos commits propios.** Quedan afuera las ramas
   `claude/*` y `dependabot/*` y la remota de la misma rama; si empatan, gana la rama por defecto
   (`claude-kit/global/hooks/avisar-mapa.sh:16-27` en `a85952d`).
2. **El desempate no lleva test:** con historia lineal, un empate da la misma merge-base y el mismo
   diff (lo dice el comentario del hook).
3. **Las skills definen «la rama base» una vez:** `main`, salvo que el CLAUDE.md o el traspaso del
   repo nombren otra. Para falconess es `playtest-ui`, que ya dice este traspaso.
4. **El mapa no cambia:** ninguna de las tareas mueve un paso de `docs/ROADMAP.md`.

## Archivos tocados

- #117: `docs/traspaso/ACTUAL.md` y `docs/traspaso/2026-12-07-arte-y-mapa.md` (solo el ancho de las
  tablas).
- claude-kit#14: `global/hooks/avisar-mapa.sh`, `tests/test-hooks.sh`, `README.md` y
  `setup-script.sh` (generado).
- claude-kit#16: `global/skills/modo-dormir/SKILL.md`, `global/skills/mapa-roadmap/SKILL.md`,
  `global/CLAUDE.md` y `setup-script.sh` (generado).
- Este traspaso, `ACTUAL.md` y la última lección de `CLAUDE.md` (la del hook).

## Verificación

- #117: `verify` fallaba con 2 errores de formato de Biome en los dos traspasos. Después de
  `biome format --write`, `biome check .` dio 0 errores. Los seis checks de `8aecec0` y los
  workflows `ci`, `demo` y `deploy` sobre `493147c` dieron `success`. El diff de `docs/traspaso/`
  entre `8aecec0` y `493147c` está vacío.
- claude-kit#14: el test nuevo falló sin el arreglo (`OK: 31  FALLAS: 2`). Con el arreglo y los
  casos de la revisión de tests da `OK: 38  FALLAS: 0`. Tres mutantes del hook, cada uno sin una
  exclusión, dan 1, 2 y 1 fallas. Sobre una rama real de falconess que sale de `playtest-ui`, el
  hook viejo da exit 2 y el nuevo, exit 0. Diff vacío contra el merge y CI de `main` en `success`
  sobre `cdbdb4d`.
- claude-kit#16: `test-hooks.sh` 38/0, `test-mapa.sh` 29/0 y `test-cargador.sh` 17/0. CI del PR
  en verde, diff vacío contra el merge y CI de `main` en `success` sobre `a85952d`.

## Próximos pasos

1. **Mergear roadmap-2026#30.** Listo: `merged: true` y el archivo de `main` igual al artefacto.
2. Los de `docs/traspaso/2026-12-07-arte-y-mapa.md`: dónde se ven los fondos, las alas de
   Caracara y #111.
3. Los de `docs/traspaso/2026-12-07-tecnica-metas-y-tanda.md`: #111, el ADR de la v4, Caracara
   en Normal, gacha-9, habilidades y el momento del vuelo.

## Riesgos y dudas

- **La CI del primer push de claude-kit#14 no arrancó:** `startup_failure`, 0 jobs y sin re-run
  posible (HTTP 403). Media hora después, Actions corrió bien en el mismo repo. Mi hipótesis eran
  los minutos o el límite de gasto de Actions (`claude-kit` es privado) [SIN VERIFICAR: el proxy
  no deja leer el uso de Actions].
- Se cierran dos riesgos del traspaso anterior: el hook `avisar-mapa` que avisaba de más en este
  repo (#14) y los conteos de tests viejos del README de claude-kit (#14).
- La rama huérfana `claude/modo-dormir-huecos` de claude-kit sigue ahí; la borra el dueño.

## Afirmaciones sin verificar

- [SIN VERIFICAR] La causa del `startup_failure` de claude-kit#14.
