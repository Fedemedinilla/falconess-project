# Traspaso: fondos de pantalla de la temporada 1 y chibi de Alcotana (2026-12-07)

## Objetivo

1. Escribir los prompts de arte que faltaban (alas, splash de SR, chibis) y los fondos de pantalla de
   las SSR: escenas cotidianas para que el jugador se encariñe (las copias dan cosméticos, ADR-0022 §4).
2. Sumar al juego los cinco fondos aprobados y el chibi de Alcotana.

## Estado

**Hecho y mergeado (todo a `playtest-ui`):**

| PR                    | Qué                                                                         | Merge     |
| --------------------- | --------------------------------------------------------------------------- | --------- |
| falconess-project#70  | Prompts de alas, splash de SR y hojas de chibi; techo del escote            | `fd8917f` |
| falconess-project#82  | Hojas v7.5 de splash y chibi de Alcotana, Azora y Mixta                     | `917ec8c` |
| falconess-project#89  | Prompts de los fondos de pantalla (Bloque W y las cinco escenas)            | `c834492` |
| falconess-project#97  | Los cinco fondos de la temporada 1 en `apps/web/src/mobile/art/wallpapers/` | `f206122` |
| falconess-project#109 | Chibi de Alcotana en el juego                                               | `20ca030` |

**No empezado:**

- Dónde se ven los fondos en el juego: los archivos están, pero ningún código los importa
  (`git grep wallpapers -- apps/web/src` sin resultados).
- Actualizar `docs/ROADMAP.md`: sigue diciendo que falta el chibi de Alcotana (`docs/ROADMAP.md:94`,
  `:187`, `:221`).

## Decisiones

1. **Los fondos son escenas horizontales 16:9, no splash verticales**: el dueño los quiere como
   wallpaper; el Bloque W pone el formato primero porque Gemini copiaba el del splash adjunto
   (`docs/design/prompts-arte.md:921`).
2. **Los personajes van en los tercios y puede haber varias Falconess por escena**: más vida que una
   pose centrada (pedido del dueño).
3. **La referencia adjunta es solo identidad, nunca pose ni gestos**: la primera Peregrina repitió el
   saludo del splash.
4. **Reacciones cómicas pedidas por su tropo de anime** (ojos «> <», boca en zigzag, líneas de
   pesadumbre, vena de enojo, dientes de tiburón): con nombre las dibuja, con descripción no.
5. **Los arreglos se piden de a uno sobre la imagen hecha, en lista, terminando con «Keep everything
   else exactly the same»**; la escala de una figura y el estilo general no se arreglan editando:
   van fijos en el primer prompt, con referencias de la escena (Cernícala falló 5 ediciones y se
   regeneró).
6. **Para corregir estilo o proporciones se adjunta una imagen aprobada como referencia de estilo**:
   el fondo de Alcotana salió lavado hasta usar el de Eleonora, y su chibi salió «chica, no chibi»
   hasta usar el de Peregrina.
7. **Sin trayectorias dibujadas que peguen en otra persona** (el chorro de la manguera hacia
   Chimanga rompió la imagen): se pide el resultado (empapada, charco).
8. **Fanservice dentro de ADR-0024** (adultas, sin sexualizar, nunca debajo de media esternón,
   piernas cubiertas): el dueño lo pidió para Eleonora y Caracara.
9. **Temporada 1: exactamente cinco fondos** (Peregrina con Caracara, Cernícala con Eleonora,
   Caracara con Chimanga, Eleonora «Gala», Alcotana «La libélula»).

## Archivos tocados

- `docs/design/prompts-arte.md` (secciones de alas, SR, chibis y «Fondos de pantalla de las SSR»,
  `:902` a `:1511` y siguientes).
- `apps/web/src/mobile/art/wallpapers/*.webp` (cinco archivos nuevos).
- `apps/web/src/mobile/art/alcotana-chibi.webp` (194 × 360, recortado con
  `docs/design/arte/recorte.py key`).
- `apps/web/src/mobile/art.ts:9` y `:94` (import y campo `chibi` de Alcotana).
- `apps/web/e2e/mobile-preload.spec.ts:25` (se precargan 5 chibis, no 4).

## Verificación

- Fondos medidos con Pillow: Alcotana 1376 × 768 (136 KB); Caracara, Cernícala, Eleonora y
  Peregrina 2000 × 1115-1116 (173-349 KB).
- #109: `pnpm typecheck` pasa (después de `pnpm install --frozen-lockfile`). El e2e
  `mobile-preload.spec.ts` con `toBe(4)` falla («Expected: 4, Received: 5») y con `toBe(5)` da
  «1 passed». CI de la cabeza `5b0d0f4`: verify, bench, batch-smoke, barandas-quick, e2e 1/2 y 2/2
  en `success`; mergeado como `20ca030`.
- #70, #82, #89, #97: `merged: true` según `gh api …/pulls/<n>`.
- Arte: cada imagen la aprobó el dueño a ojo; no hay prueba automática del contenido.

## Próximos pasos

1. **Plan de dónde se ven los fondos** (cosmético de las SSR: perfil, home, fondo de la semana).
   Listo: plan aprobado por el dueño y, después, un PR que los muestra con su e2e (incluida la
   prueba de rayas de la home si van ahí, `mobile-bands.spec.ts`).
2. **`docs/ROADMAP.md` al día con el chibi de Alcotana** (y lo que haga falta de los fondos).
   Listo: PR mergeado con las tres líneas corregidas.
3. **Alas de Caracara y bastidores** (ROADMAP §11). Listo: prompts en `prompts-arte.md` y arte
   aprobado por el dueño.

## Riesgos y dudas

- El hilo principal del proyecto (#111, ADR de la v4, Caracara en Normal, gacha-9) sigue en
  `docs/traspaso/2026-12-07-tecnica-metas-y-tanda.md`: este traspaso no lo reemplaza; leer los dos.
- Los fondos pesan en el build aunque no se usen todavía [SIN VERIFICAR si Vite los incluye sin
  import; en principio no].
- Gemini ignora a veces arreglos de estilo o escala: rehacer desde cero con el prompt corregido,
  no insistir con ediciones (pasó 4-5 veces).

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que el deploy de Pages de `20ca030` muestra el chibi de Alcotana: no abrí la página.
