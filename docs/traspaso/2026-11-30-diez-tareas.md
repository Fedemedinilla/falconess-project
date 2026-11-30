# Traspaso: las diez tareas sin supervisión del 2026-11-30

## Objetivo

Hacer las diez tareas del «Plan para la próxima sesión» del traspaso anterior
(`docs/traspaso/2026-11-30-seis-arreglos.md`), sin supervisión, con una rama y un PR hacia
`playtest-ui` por tarea, sin mergear.

## Estado

**Hecho: diez PR o issue. El dueño mergeó los nueve PR el 2026-11-30; el issue #14 sigue abierto.** Las tareas marcadas «parada» o «a medias»
esperan una decisión del dueño, escrita en su PR.

| #   | Tarea                         | Resultado                                                                                                                                                                                                       | Dónde     |
| --- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 3   | B7 con la máquina quieta      | **Falla** con la máquina quieta: p95 de la Travesía 7,30 ms (corrida completa) y 6,17 ms (segunda corrida). Perfil: `runnerTick` 38,5 % del tiempo propio.                                                      | issue #14 |
| 1   | CI confiable                  | No hay tres corridas verdes sin tocar umbrales: `bench` y `batch-smoke` fallan según el corredor (AMD EPYC 7763, ×1,8 más lento). El CI ahora nombra el CPU de cada trabajo. Propuesta con 5 corridas de datos. | PR #15    |
| 2   | Tests inestables              | 4 arreglados con causa demostrada (first-person, mobile-motion «fades in» y «Ver otra vez», mobile-flow «two scenes»); el resto no se reprodujo, con hipótesis.                                                 | PR #20    |
| 4   | Vista de pruebas del taller   | En v3 manda `workshop:visit`. El e2e destapó otro error: el registro no tenía texto para una visita y la página se caía.                                                                                        | PR #19    |
| 5   | «Elegir la acción» más rápida | **Parada:** el 64 % del toque es la carrera de meta que la vista previa simula y nadie lee. Sacarla pide una opción en `packages/sim`.                                                                          | PR #18    |
| 6   | La repetición en la tableta   | Cuadros perdidos en el ensanchamiento: mediana 19 → 6, peor hueco 200 → 33 ms. La repetición espera el ensanchamiento con un timer de flujo.                                                                    | PR #21    |
| 7   | El inglés al día              | No quedaba castellano en `en.json`. Test nuevo que lo vigila, con listas de excepciones explicadas.                                                                                                             | PR #16    |
| 8   | Lint en cero                  | **A medias:** de 22 avisos y 4 infos a 16 y 4. Los 20 que quedan están en `packages/sim` (15 `useOptionalChain` en el motor congelado).                                                                         | PR #22    |
| 9   | Documentación al día          | ROADMAP §0 al 2026-11-30 y `commands.md` contra los `scripts`. El verificador encontró 38 afirmaciones verdaderas, 1 falsa (corregida) y 3 sin sustento (verificadas a mano).                                   | PR #23    |
| 10  | Accesibilidad                 | e2e de axe en verde. Ninguna falla seria arreglable sin cambiar el diseño; 4 excepciones para el dueño (2 de contraste y 2 de nombre accesible).                                                                | PR #17    |

**En curso:** nada.

## Decisiones tomadas en esta sesión

1. **Los umbrales de tiempo no se tocaron** (bench 5 ms, `--max-wall-ms 6000`, B7). Las fallas se
   documentaron con el CPU de cada corredor y quedan como propuesta (PR #15, issue #14).
2. **`workshopInput` es la única regla del input del taller** para el celular y la vista de pruebas
   (`apps/web/src/screens/model/workshop.ts`, PR #19), y `visitOps` se mudó ahí desde `commands.ts`.
3. **En la tableta, la repetición espera el ensanchamiento con `useFlowTimer`, no con el final de la
   animación:** lo exige `apps/web/src/mobile/no-animationend.test.ts` (plan §2.3).
4. **`holdNewAnimations`** (`apps/web/e2e/motion.ts`, PR #20) congela las animaciones y termina las
   que ya corrían: así `freezeAt` mueve solo lo que monta el toque.
5. **Los avisos de lint de CSS que son falsos positivos van con `biome-ignore` y su motivo,** en vez
   de reordenar reglas (PR #22).

## Verificación

Todas las barras corrieron con `flock /home/user/e2e.lock`, en la rama de cada PR. El detalle está en
cada PR. Resumen de los PR con código:

| PR             | typecheck | test       | lint | recorridos | e2e                                                            |
| -------------- | --------- | ---------- | ---- | ---------- | -------------------------------------------------------------- |
| #19 taller     | pasa      | 1896 pasan | 22/4 | 805        | 267 pasan, 0 fallan                                            |
| #20 inestables | pasa      | 1892 pasan | 22/4 | 805        | 266 pasan, 0 fallan                                            |
| #21 tableta    | pasa      | 1892 pasan | 22/4 | 805        | 266 pasan, 1 falla (mobile-season:292, inestable; sola 3 de 3) |
| #22 lint       | pasa      | 1892 pasan | 16/4 | 805        | 266 pasan, 0 fallan                                            |
| #16 inglés     | pasa      | 1895 pasan | 22/4 | 805        | 265 pasan, 1 falla (inestable; sola pasa)                      |
| #17 axe        | pasa      | 1892 pasan | 22/4 | 805        | 270 pasan                                                      |
| #23 docs       | —         | 1892 pasan | 22/4 | —          | — (solo documentación)                                         |

En CI, `bench` y a veces `batch-smoke` fallan en los PR que cayeron en un AMD EPYC 7763; es la
tarea 1, no esos cambios.

## Próximos pasos (necesitan al dueño)

1. **PR #15 y issue #14:** decidir dónde viven las puertas de tiempo (máquina fija, informe en los
   PR, o saltear el EPYC 7763). Listo cuando el CI de un PR sin cambios de motor sale verde tres veces
   seguidas.
2. **PR #18:** aprobar o no una opción de `AdvanceOptions` para que la vista previa no corra la
   carrera de meta (≈ 190 ms menos a 4×).
3. **PR #22:** decidir los 20 avisos de `packages/sim`.
4. **PR #17:** las 4 excepciones de accesibilidad (contraste del chat con el color de Peregrina, y
   nombres accesibles distintos del texto visible en «Entrenar» y la pista).
5. **PR #19:** el título de «Lo que pasó» después de una visita al taller dice «¡Entrenamiento
   exitoso!».
6. **PR #21:** probar en una tableta real si se nota el retraso de ≈ 0,3 s antes de la carrera.
7. Sigue abierto desde antes: cerrar el PR #7 sin mergear (su contenido entró con #11).

## Riesgos y dudas abiertas

- **Orden de merge:** #20 arregla el `verify` que #15 ve fallar en el EPYC 7763; conviene mergear
  #20 primero.
- **Inestables sin causa confirmada:** mobile-menu:98, mobile-reload:190, mobile-motion:77 y :1829,
  mobile-season:292. Sus hipótesis están en el PR #20.
- **mobile-motion:1829 puede ser un error real:** el ajuste de los sellos (`fitStamps`, 4 rondas)
  podría no converger con la letra de respaldo de CI.

## Afirmaciones sin verificar

- [SIN VERIFICAR] En la tableta real, el retraso de la repetición no molesta (PR #21).
- [SIN VERIFICAR] Que ningún número mostrado antes de «Correr» lea el estado posterior a la carrera
  de la vista previa (condición de la propuesta del PR #18).
- [SIN VERIFICAR] Las hipótesis de los inestables no reproducidos (PR #20).
