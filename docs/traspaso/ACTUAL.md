# Traspaso: una sola categoría de Falconess (ADR-0026) y cinco arreglos técnicos (2026-12-05)

## Objetivo

1. Sacar del código la rareza y el nivel de SR, como pide ADR-0026 (#88).
2. Hacer al menos cinco tareas técnicas o pendientes que no necesitan la revisión del dueño y que
   evitan errores futuros.

## Estado

**Mergeado antes en esta sesión:**

- #86: nivel de SR (PR B). Ya lo deshace el #90.
- #87: lecciones de R3 y de la sesión.
- #88: ADR-0026.

**Abiertos, contra `playtest-ui`:**

| PR  | Qué                                                                                   | Rama                           |
| --- | ------------------------------------------------------------------------------------- | ------------------------------ |
| #90 | Una sola categoría de Falconess: sin `rarity`, `srLevel`, `srSeasons` ni `balance:sr` | `claude/quitar-rareza-sr`      |
| #91 | `balance:barandas --out` con ruta absoluta escribía dentro del repo                   | `claude/barandas-out-absoluta` |
| #92 | Toda única necesita su versión heredada (validación de contenido)                     | `claude/unica-sin-heredada`    |
| #93 | Lo ilegible del navegador (cuenta, cajas, partida, historial) se guarda aparte        | `claude/respaldo-ilegible`     |
| #94 | El e2e del CI en dos tandas paralelas                                                 | `claude/e2e-en-dos`            |
| #95 | Un test falla si falta una carpeta de golden (hoy se saltan en silencio)              | `claude/golden-sin-saltar`     |

**En curso:** nada. Ninguna rama tiene trabajo sin subir.

**No empezado:**

- los mocks de la Colección (R4) con las cinco y sin etiquetas;
- el plan de perfil y única de Alcotana y Eleonora.

## Decisiones

**Del dueño:**

1. **«Qué reemplaza a no es SR»:** la opción (a). Un campo nuevo, `economy.account.starters` en
   `gacha.json`, con las tres principales. Lo leen la selección de la web, el lote de carreras,
   golden, `entry.test`, `econ:sim` y los tests de calendario.
2. **La tasa del pozo:** la opción (b), 1000 ‰ para todas, como valor provisorio. `econ:sim` muestra
   que así todas tienen la destacada el primer día; la tasa definitiva sale de su propia tarea.
3. **Al menos cinco tareas técnicas** sin su revisión, con PR, links, orden y tipo de merge.

**Mías:**

4. **`ssrExtraCopies` y `ssrCosmeticLevel` conservan su nombre:** renombrarlos pide un ADR, y
   ADR-0026 §6 los nombra así.
5. **El `addOutcome` de `apps/cli/src/balance/jobs.ts` queda.** Lo usaba `balance:sr`, pero su
   salida es parte de los resultados de cada trabajo; sacarlo es otro cambio.
6. **Los 7 archivos de las Falconess no lanzadas conservan sus metas copiadas.** Se rehacen cuando
   cada una tenga su temporada (ADR-0026 §4). El test que exigía la copia (espejo de una SSR) salió.
7. **Lo ilegible se guarda en una sola clave nueva:** `falconess.juego.ilegible`, con
   `{ clave: texto }` y la primera copia de cada clave. No hay pantalla para recuperarlo: queda para
   una migración, si algún día hace falta.

## Verificación (comandos corridos)

**#90:**

- el test que falla primero: 11 de 38 fallaban;
- `pnpm typecheck`: 0 errores;
- `pnpm lint`: 0 errores;
- `pnpm test`: 2024 pasan y 45 se saltan;
- `pnpm test:golden`: 39 pasan;
- `pnpm content:validate`: OK;
- `pnpm balance:barandas -- --quick` en la base y en la rama: iguales menos B7, que es reloj;
- `econ:sim` antes y después, en el cuerpo del PR.

**#91:**

- `args.test.ts`: 2 de 2 fallaban;
- corrida real con `--out` absoluto: el informe cae en esa ruta y en el repo no aparece `tmp/`.

**#92:**

- el test fallaba antes del arreglo;
- `content:validate`: OK;
- `pnpm test`: 2036 pasan.
- El primer push falló `verify` por el formato del test (un salto de línea perdido); se corrigió en
  un commit aparte.

**#93:**

- `unreadable.test.ts`: 5 tests que fallaban;
- tests de la web: 763 pasan.

**#94:**

- `--list` local: la tanda 1 tiene 159 tests y la 2 tiene 158 (317 en total);
- en el CI del PR las tandas tardaron 8,2 y 8,6 min, contra 15,1 y 17,1 min del e2e en una sola
  tanda (#90 y #93), en la misma tanda de PRs.

**#95:**

- con `tests/golden/v3` movida, `golden-v3` saltaba 13 comparaciones sin fallar y el test nuevo
  fallaba;
- la carpeta se devolvió a su lugar.

**e2e marcados como inestables** (`mobile-pick:219`, `mobile-menu:277`, `mobile-season:303`):

- 18 de 18 pasan con `--repeat-each 6 --workers 6`;
- no se reproducen, así que no hubo arreglo;
- salen de la lista de riesgos hasta que vuelvan a fallar en CI.

## Orden de merge (todos squash)

1. **#95, #91 y #92:** chicos e independientes, en cualquier orden.
2. **#94:** cambia el CI; los siguientes ya corren en dos tandas.
3. **#93:** solo toca la web.
4. **#90:** el grande. Si alguno de los anteriores lo deja desactualizado, traer `playtest-ui` a su
   rama y esperar el CI.

## Próximos pasos

1. **R4, la Colección:** actualizar los mocks del canvas a las cinco y sin rarezas. Después, código
   sobre `owned` y `ssrCosmeticLevel`.
   - Listo cuando: mocks aprobados, e2e con `mobile-bands` y la fuente ancha, CI en verde.
2. **Alcotana y Eleonora** (ADR-0026 §3): perfil (el sprint de Alcotana baja a B), única con su
   heredada (#92 ya la exige), metas, historia y balance en B4.
   - Listo cuando: el plan está aprobado y las barandas enteras pasan en las dos bases.
3. **`econ:sim`:** tasas, parte de la destacada y cadencia de banners para un pozo de cinco.

## Riesgos y dudas abiertas

- **El informe de `sim:batch` dice FALLA en cada PR** (S2 y S3, métricas de alas con stats de la
  v1). ADR-0010 pide que con la v3 reporte las ocho barandas y que el CI falle si alguna no pasa
  (`docs/decisions/ADR-0010-barandas-de-balance.md:53`). Ese cambio está pendiente y conviene que
  lo decida el dueño, porque convierte el lote en una puerta.
- **El 60 % de la única heredada sigue sin medirse en carreras** (traspaso del #85).
- **17 avisos de lint en el motor** (`useOptionalChain` en `engine.ts`, `entry.ts` y `state.ts`): el
  motor está congelado y no se tocaron.

**CI:** #90, #91, #93 y #94 en verde, con todos los jobs. #92 y #95 tenían el e2e corriendo cuando se
escribió este traspaso; los demás jobs ya estaban en verde.

## Afirmaciones sin verificar

- [SIN VERIFICAR] El e2e de #92 y de #95: corría al escribir esto.
