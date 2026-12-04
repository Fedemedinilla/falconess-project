# Traspaso: cuenta y gacha (PR A), rediseño R1 y R2, y el CI del e2e (2026-12-04)

## Objetivo

Seguir la etapa 3 del roadmap (`docs/ROADMAP.md`, la gacha y el roster) y el rediseño total de la
interfaz que pidió el dueño. Lo hecho:
- el esquema de la cuenta y de la gacha (PR A);
- ADR-0025;
- el diseño E «Velocidad», elegido por el dueño;
- las dos primeras partes del rediseño (R1 y R2);
- el arreglo del CI del e2e.

**Lo que sigue: R3 (Inicio en pasos) o el PR B (nivel de SR en la temporada).** El dueño elige. El
traspaso anterior está en `docs/traspaso/2026-12-03-parentesco-plan-esquema.md`, y su plan de los PR
A y B sigue valiendo.

## Estado

**Mergeado en esta tanda** (en `playtest-ui`, todos con CI en verde):

| PR  | Qué                                                                                  |
| --- | ------------------------------------------------------------------------------------ |
| #65 | PR A: copias en la cuenta, el pozo de ADR-0022, reglas del spark, ADR-0025           |
| #66 | R1: inicio con cinco pestañas, la pestaña Cajas en grilla, colores por escudería     |
| #67 | CI: el e2e con 25 minutos y la caché del Chromium de Playwright                      |
| #68 | R2: la herencia y el inventario lleno con la grilla, candado y leyenda de parentesco |

**Abiertos:** el PR de este traspaso (`claude/traspaso-r2`).

**En curso:** nada. Ninguna rama tiene trabajo sin subir.

**Producción** (https://fedemedinilla.github.io/falconess-project/#juego), probada con Playwright
después de cada deploy, sin errores de consola:
- **#66, como jugadora nueva:**
  - salen las cinco pestañas, con Inicio marcada;
  - el acento es `#e2402f` con Peregrina y `#8fa04a` con Caracara;
  - Cajas está vacía.
- **#68, con las seis cajas de prueba en `localStorage`:**
  - salen 6 fichas en la herencia;
  - los padres elegidos llevan el orden 1 y 2;
  - hay 4 candados y la leyenda tiene 3 líneas.

**Necesita al dueño:**
- Elegir qué va primero: R3 o el PR B.
- Ver el plan de R3, con capturas, antes de que se toque el código. Cambia el arranque que usan casi
  todos los e2e.
- Lo que seguía pendiente del traspaso anterior:
  - las bandas de las SR (`docs/design/sr-temporadas.md`);
  - el arte de las seis SR;
  - medir con una persona cuánto dura una temporada repetida.

## Decisiones tomadas en esta sesión

**Del dueño** (2026-12-03):
- **El ADR de invariantes** se escribió como ADR-0025
  (`docs/decisions/ADR-0025-invariantes-con-copias-de-sr.md`), porque 0023 y 0024 ya existían. Las
  copias se cuentan solo en `packages/sim/src/account/`, y ningún archivo de temporada o de carrera
  lo importa. El nivel de una SR entra a la temporada solo como `start.srLevel` (PR B).
- **Diseño E «Velocidad»:**
  - fondo oscuro con bandas diagonales planas;
  - la barra inferior de la opción 10, con Inicio elevado en el centro;
  - chips con borde como los de las opciones 9 y 10.

  Los mocks están en el artefacto de diseño
  (https://claude.ai/artifact/XYJjiVkXCNhhu2jJXPAD56).
- **Los colores siguen a la escudería** de la Falconess elegida, y **Boneyard va en verde**
  (`#8fa04a`), no en cobre (`apps/web/src/mobile/home/theme.ts:46`).
- **Las pestañas son Cajas · Historia · Inicio · Colección · Gacha.**

**Mías:**
- **Inicio** (`SelectScreen`) queda como estaba, con sus ids, oscurecido con variables
  (`.mainHome` en `apps/web/src/mobile/home/Home.module.css`), hasta R3. Así los e2e que arrancan
  una temporada no cambiaron.
- **La grilla tiene 5 columnas, y 4 bajo 400 px de ancho**
  (`apps/web/src/mobile/home/Home.module.css:152`, `:158`): con 5, «REM A ★★★» se cortaba a 360 px. Un e2e
  lo mide.
- **La cara de una ficha** (`TileFace`, `apps/web/src/mobile/home/Home.tsx:165`) es la misma en
  Cajas, en la herencia y en el inventario lleno.
- **En la herencia,** las cajas que no pueden ir llevan solo un candado. El motivo va en una leyenda
  debajo (`kinLines`, `apps/web/src/mobile/SelectScreen.tsx:332`) y en la etiqueta accesible.
- **En el inventario lleno,** cada caja es una fila, con su ficha al lado de «Desarmar» y «Romper».
  No es grilla porque cada caja necesita dos botones de tamaño táctil.
- **Un aviso cuya ancla quedó fuera de la vista** desplaza su contenedor hasta que entra (`bringAnchor`,
  `apps/web/src/mobile/NoticeHost.tsx:254`). Con la barra de pestañas, la selección ya no entra en
  844 px.
- **CI:** el e2e tiene 25 minutos (`.github/workflows/ci.yml:129`). El Chromium se cachea por versión
  de Playwright (`:147`). Con caché, solo se instalan las librerías de apt.

## Cómo se prueba ahora

Todo lo del traspaso anterior sigue igual. Lo nuevo:
- **`e2e/mobile-home.spec.ts`:** pestañas, grilla, filtros, detalle y desarmar, colores por escudería,
  y 360 × 640 sin chips cortados. Con `HOME_SHOTS=<carpeta>` guarda capturas.
- **`e2e/mobile-kin.spec.ts`:**
  - el chip nuevo (abreviatura, `data-stars`, borde azul `#4d8dff`);
  - el orden 1 y 2 de los padres;
  - el candado y la leyenda;
  - 360 px sin chips cortados.
- **`e2e/mobile-inventory.spec.ts`:** la caja nueva va primero, y cada fila tiene su sello y sus chips.
- **`e2e/artifact.spec.ts:155`:** espera `3 + TEST_BOXES.length` imágenes, por el retrato de cada caja
  de la herencia.
- **Un spec suelto del proyecto `app`** tiene que llamarse como pide `apps/web/playwright.config.ts:65`:
  `mobile-<letras>.spec.ts`, sin dígitos.

## Verificación

- **#68:**
  - `pnpm typecheck && pnpm test`: 2017 tests pasan, 45 saltados, 1 todo;
  - suite e2e completa: 295 pasan y 1 falla (el conteo de imágenes de artifact); corregida, artifact
    da 4 de 4;
  - CI en verde: e2e en 13 min 58 s, verify, bench, batch-smoke y barandas-quick.
- **#66:**
  - suite e2e completa: 294 pasan, 2 saltados;
  - CI en verde después de #67: el e2e tardó 14 min 57 s, a 3 s del límite viejo.
- **#67:** dos intentos en verde.

  | Intento   | Instalación de Playwright | e2e         |
  | --------- | ------------------------- | ----------- |
  | Sin caché | 38 s                      | 14 min 16 s |
  | Con caché | 10 s                      | 12 min 58 s |

- **#65:**
  - `pnpm typecheck && pnpm test`: 2009 tests pasan;
  - lint y `content:validate` pasan;
  - `econ:sim` corre.

## Próximos pasos

1. Que el dueño elija entre R3 y el PR B.
2. **R3, Inicio en tres pasos:** corredora, después padres y dificultad, después empezar.
   - Plan con capturas primero.
   - Mantener los ids. `startMobile` y `pickParents` (`apps/web/e2e/mobile-helpers.ts:338`, `:355`)
     avanzan los pasos.
3. **PR B:** el plan aprobado del traspaso anterior.
   - Primero `docs/formulas.md`.
   - Después el test que falla, `start.srLevel`, la validación en `newSeason` y `growthPm` en el
     contenido.
   - Al final, el reporte de `pnpm balance:sr --level` en el PR.
4. **R4, Colección:** sobre `owned`, `srLevel` y `ssrCosmeticLevel`
   (`packages/sim/src/account/account.ts:112`, `:121`).
5. **Etapa 3, pasos 4 a 8,** sobre el diseño nuevo:
   - la inicial con tres cartas;
   - la gacha, con tasas, spark y el aviso del arrastre (`carrySpark`,
     `packages/sim/src/gacha/roll.ts:131`);
   - correr solo con Falconess propias;
   - el modo historia de las SSR;
   - `econ:sim`.

## Riesgos y dudas abiertas

- **El e2e del CI tarda 13-15 minutos de 25.** Si sigue creciendo, hay que partirlo en shards o
  cachear las librerías de apt.
- **La caché de Chromium no se comparte entre ramas de PR.** Cada rama nueva instala una vez (≈ 20 s).
  `playtest-ui` no corre `ci` en sus pushes, así que no tiene caché propia.
- **Inicio sigue siendo la pantalla vieja, oscurecida.** Con la herencia, la dificultad y el botón
  de empezar, a 844 px de alto ya se desplaza.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Que el aviso de `bringAnchor` no se mueva raro en las otras pantallas con ancla:
  la tarjeta de carrera, el final y la pestaña de la pista. La suite completa pasa, pero ningún e2e
  mira un aviso con su ancla fuera de la vista en esas pantallas.
- [SIN VERIFICAR] Que la grilla de la herencia se vea bien en el panel ancho de escritorio
  (`DESK_QUERY`). `mobile-desk` pasa, pero no hay captura revisada.
