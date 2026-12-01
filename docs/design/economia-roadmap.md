# Roadmap de la economía

- **Fecha:** 2026-12-01.
- **Base:** el informe de investigación (`docs/design/investigacion-economia.md`) y lo que el dueño ya
  decidió en `docs/design/flujo-de-juego.md` §4, §5, §6, §10, §11 y §12.
- **Estado:** propuesta. Falta que el dueño apruebe las decisiones de §3. Ningún número de este
  documento está calibrado: los números salen de la fase E0.

## 1. El informe en diez líneas

1. **Se puede tener un mercado de cajas sin pay-to-win** si es cerrado:
   - se paga solo con plumas plateadas;
   - las doradas no se transfieren ni se cambian por plateadas;
   - cada venta paga comisiones, que funcionan como sumidero;
   - las cuentas nuevas tienen límites.
2. **El peligro no es el mercado directo, sino la cadena indirecta:** energía comprada → más
   temporadas → más cajas → venta por plateadas → mejores cajas. Se corta con un tope diario de
   botellas compradas y con las comisiones.
3. **La gacha pagada con doradas es una loot box pagada** para Corea, Australia, Brasil, Apple y
   Google:
   - hay que publicar las probabilidades;
   - Brasil exige bloquearla a menores desde el 17-03-2026.
4. **El contrato doble comprado con doradas también es una compra con azar.**
5. **Spark duro sin soft pity:** las tasas publicadas quedan simples. Con p = 1 % y spark 150, se
   esperan 77,9 tiradas.
6. **Mercado en dos pasos:** primero precio fijo; después, subasta inglesa con cierre suave. Las
   órdenes de compra por filtro llegan cuando haya volumen.
7. **Comisiones iniciales:** 3 % por publicar, no reembolsable, y 8 % por vender.
8. **Bind-on-buy:** una caja comprada no se revende.
9. **Base técnica:**
   - ledger de doble entrada;
   - escrow;
   - funciones SQL transaccionales con clave de idempotencia;
   - cierre de subastas con pg_cron y `FOR UPDATE SKIP LOCKED`.
10. **Diablo III cerró su casa de subastas porque reemplazaba al bucle del juego.** El mercado
    tiene que complementar la crianza, no sustituirla.

## 2. Lo que tomo del informe, lo que ajusto y lo que descarto

**Lo tomo tal cual:**

- el mercado solo en plateadas;
- las doradas intransferibles;
- el ledger, el escrow y la idempotencia;
- el spark duro;
- la publicación de probabilidades;
- los límites para cuentas nuevas;
- ningún producto pago baja comisiones (la lección de Black Desert y Albion).

**Lo ajusto:**

- **Los números de ingreso del informe no sirven con la escala actual.** Hoy:
  - una tirada cuesta 150 plumas (`packages/content/gacha.json:3`);
  - una temporada con B da 1200 (`packages/content/gacha.json:6-16`, que la temporada suma en
    `packages/sim/src/season/advance.ts:30-31`).

  Con la energía natural (1 punto cada 10 minutos = 144 por día ≈ 4,8 temporadas), alguien que juega
  dos temporadas por día junta unas 2400 plumas diarias. Son ≈ 16 tiradas por día y el spark de 150
  llega en menos de 10 días. Además, el informe propone «C 80 · B 120 · A 160 · S 220» por nota y, a
  la vez, 5000 por semana de ingreso: las dos cifras no cierran entre sí. La escala se fija en E0 a
  partir de la duración medida de una temporada, no del informe.
- **El pozo actual no es el del informe.** Hoy:
  - SSR a 8 ‰ con pity 90 (`packages/content/gacha.json:23,27`);
  - sin destacada;
  - `premiumEnabled` fijo en `false` (`packages/schema/src/gacha.ts:30`).

  La destacada, el spark y la segunda moneda piden un `Economy` nuevo, aditivo y con su versión, sin
  renombrar los campos de hoy (CLAUDE.md, «Prohibido sin aprobación»).
- **El desarme no puede ser «30-60 % del precio mediano de mercado»** antes de que exista el
  mercado. Hasta E6 va por tabla (nota de la caja × cargas que le quedan). Recién con datos de ventas
  se puede atar al precio.
- **El tope de 2 cajas compradas por squad** tiene confianza baja-media en el propio informe. No se
  decide ahora: se simula en E0 y se decide antes de E6.

**Lo descarto:**

- **La «marca de linaje de mercado» visible:** estigmatiza al que compra sin dar información útil
  para jugar. Si el tope por squad hace falta, alcanza con el tope.
- **Las cifras de energía de Umamusume, Genshin, Arknights y FGO:** el informe no las verificó
  ([SIN DATOS]). El TP de Umamusume ya está investigado en `docs/design/temporada-de-farmeo.md`.

## 3. Decisiones que necesita el dueño

Cada una con mi recomendación. La columna «Fase» dice cuándo hace falta.

| #   | Decisión                                                   | Recomendación                                                                                                                                                                                           | Fase |
| --- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| D1  | ¿Las doradas se pueden transferir o cambiar por plateadas? | **No, nunca.** Corta el pay-to-win por el mercado y baja el riesgo legal de que las cajas tengan «valor monetario».                                                                                     | E1   |
| D2  | Tope diario de botellas **compradas**                      | **Sí, 1 o 2 por día.** Las que se ganan jugando no tienen tope. Cierra la pregunta [ABIERTO] de `flujo-de-juego.md` §6.                                                                                 | E4   |
| D3  | Contrato doble comprado con doradas                        | **Que se siga pudiendo comprar**, con pantalla de probabilidades y dentro del age-gate, como la gacha. Otra opción: dejarlo solo como premio de PvP, que lo saca del problema legal.                    | E4   |
| D4  | Menores de edad (Brasil, Australia)                        | **Age-gate** para todo lo que se compra con azar (gacha con doradas, contrato doble). La gacha con plateadas sigue abierta; [SIN VERIFICAR] si eso alcanza en Brasil: lo revisa un abogado antes de E4. | E4   |
| D5  | El pase pago, ¿da plateadas?                               | **No.** Con mercado, las plateadas compran cajas. El pase pago da cosméticos, comodidad y una parte de las doradas de vuelta.                                                                           | E5   |
| D6  | Bind-on-buy (una caja comprada no se revende)              | **Sí.** Mata la reventa especulativa y el lavado en cadena. Cuesta un poco de liquidez.                                                                                                                 | E6   |
| D7  | ¿Qué cargas puede tener una caja en venta?                 | **1 o 2**, con las cargas a la vista. Llega con las que le quedan (principio de recursos, `flujo-de-juego.md` §4.10).                                                                                   | E6   |
| D8  | ¿La plata de prueba (navegador) pasa al servidor?          | **No.** La billetera local es para pruebas y se puede editar a mano. Al abrir el servidor, todos arrancan en cero; si se quiere premiar a quien probó, que sea con un cosmético.                        | E3   |
| D9  | Pago real                                                  | **Ninguna compra con dinero antes de E3** (servidor autoritativo). Proveedor: [ABIERTO] Stripe en la web, compras de la tienda en las apps nativas.                                                     | E4   |
| D10 | Tipo de mercado al lanzar                                  | **Precio fijo** (E6) y después **subasta inglesa con cierre suave** (E7), como recomienda el informe.                                                                                                   | E6   |

## 4. Principios de la implementación

1. **El servidor decide cuánto gana cada uno.** Una temporada vale plumas solo si el servidor la
   reproduce con su semilla y sus entradas y llega a la misma nota. La simulación ya es
   determinista (CLAUDE.md, «Arquitectura»), así que el cliente no puede inventar una nota.
2. **Todo movimiento pasa por un ledger de doble entrada:**
   - cada transacción suma cero;
   - hay una cuenta «faucet» y una «sink» del sistema;
   - nada toca un saldo sin dejar un asiento.
3. **Los números viven en datos, no en código:**
   - primero en `packages/content` (JSON validado, con versión);
   - en el servidor, en una tabla `economy_config` que se ajusta sin deploy.
4. **Cada faucet y cada sink entra primero al simulador de economía (E0) y después al juego.** Es la
   misma regla que el balance de carrera: sin el reporte no se tocan números.
5. **La tienda solo vende comodidad** (`flujo-de-juego.md` §4.15), y ningún producto pago mejora el
   mercado.
6. **Toda tabla nueva lleva RLS y un test pgTAP**, con el rol permitido y el denegado. Las
   migraciones son archivos en `supabase/migrations/` dentro de un PR, y se aplican en una sesión
   dedicada.

## 5. Fases

Cada fase termina con un PR, su verificación y, si cambia algo de la temporada, `pnpm
balance:barandas`.

### E0 · Modelo y simulador de economía (sin juego nuevo)

**Previo:** medir cuánto dura una temporada en Normal, Rápido y Directo, jugada por una persona
(`docs/traspaso/ACTUAL.md`, «Próximos pasos» 3). De ahí sale cuántas temporadas por día juega cada
perfil.

**Qué se hace:**

- `docs/design/economia.md`: la tabla de faucets y sinks por moneda, con su intención y su rango
  (como `docs/formulas.md` para las fórmulas).
- Un simulador por agentes, puro y con semilla, en `apps/cli` (`pnpm econ:sim`):
  - **perfiles:**
    - gratis casual;
    - gratis activo;
    - delfín;
    - ballena;
    - bot;
  - **entradas:**
    - la distribución de notas por política, que sale del lote de temporadas existente;
    - las cajas por nota;
    - la energía;
    - el precio de la tirada y el spark;
    - los contratos;
    - el desarme;
    - las comisiones;
  - **salidas:**
    - tiempo hasta la destacada por perfil;
    - relación sinks/faucets;
    - Gini de plateadas;
    - cajas por semana;
    - correlación entre gasto y calidad de cajas.

**Puerta:**

- el gratis activo consigue la destacada dentro del banner en el 100 % de las corridas;
- la relación sinks/faucets queda entre 0,8 y 1,0;
- la ballena no saca cajas mejores por temporada, solo más temporadas por día.

El dueño aprueba los números.

### E1 · La economía local de la cuenta (navegador, sin servidor)

- **Billetera de cuenta:** plumas plateadas fuera del estado de la temporada.
  - Hoy la temporada guarda `wallet.feathers` (`packages/schema/src/season.ts:205`). El campo queda;
    la cuenta suma lo que la temporada deja al cerrar.
  - En pantalla, «plumas plateadas».
- **Faucet:** la nota de la temporada, con la tabla de E0.
- **Inventario lleno:**
  - hoy, con 20 cajas, se descarta la más vieja (`apps/web/src/game/boxes.ts:10,34`);
  - pasa a pedir una decisión: gastar, desarmar (da plateadas, por tabla) o romper.
- **Faucet de botellas:** de dónde salen las ganadas (por ejemplo, una diaria por jugar, logros). Con
  eso, la energía se activa también en la demo normal (hoy solo frena en la versión GM, PR #30).
- **GM:** dar y quitar plumas, y llenar el inventario.

**Verificación:**

- tests del modelo;
- e2e del inventario lleno;
- el GM lo prueba a mano.

### E2 · Gacha y contratos locales

- **`rollGacha` puro en `packages/sim`**, con su propio stream de `Rng`:
  - destacada;
  - spark duro contado en puntos de cuenta, no transferibles;
  - tasas desde `Economy` versionado.
- **Pantalla de probabilidades** antes de cada tirada (desde ya, aunque todavía no se pague: es lo
  que piden Apple, Google y Corea).
- **Contrato 1 de 3 con plateadas.** Depende del documento de la Falconess random, que define qué
  se recluta.
- **Prueba de la gacha:** 100 000 tiradas con semilla dan las tasas publicadas dentro de su
  intervalo, y nadie pasa el spark.

### E3 · Servidor autoritativo (Supabase)

- **Tablas:** cuentas, `wallets`, `economy_ledger`, `idempotency_keys`, `boxes` (con dueño y cargas)
  y `economy_config`. Cada una con RLS de solo lectura para su dueño y test pgTAP.
- **RPC `security definer`** para cada movimiento, con clave de idempotencia. Se prueba que un error
  a mitad de la función revierte todo: el informe solo lo respalda con discusiones de GitHub, así
  que el pgTAP lo prueba.
- **Una Edge Function que valida una temporada:** reproduce las entradas con `packages/sim` y acredita
  la nota y la caja. La energía pasa al reloj del servidor, que hoy se puede adelantar
  (`docs/traspaso/ACTUAL.md`, «Riesgos»).
- **Instrumentación desde el primer día:** eventos `faucet`, `sink`, `gacha_pull` y `box_created`.

### E4 · Plumas doradas y tienda de comodidad

- Las doradas no se transfieren, no vencen y no se cambian por plateadas (D1).
- **Tienda:**
  - botellas, con el tope diario de D2;
  - lugares de almacén e inventario;
  - contrato doble (D3);
  - cosméticos.
- **La gacha con las dos monedas:** mismo pozo, mismo spark (`flujo-de-juego.md` §12, opción A), y
  un precio que no haga irracional tirar con plateadas.
- **Age-gate y revisión legal** (D4): Corea, Brasil, Australia, y las reglas de Apple y Google sobre
  moneda virtual, que el informe dejó [SIN DATOS].

### E5 · Pase de temporada

- **Carril gratis:** plateadas, puntos de spark, contratos, un cosmético.
- **Carril pago:** cosméticos, comodidad y doradas de vuelta, sin plateadas (D5).

### E6 · Mercado v1: precio fijo

**Previo, fuera de la economía:**

- la Falconess random;
- su temporada, que gasta cargas;
- PvP con clases.

Sin eso, una caja no tiene más uso que la herencia de una principal, y el mercado no tiene demanda.

**Qué se hace:**

- **Publicar una caja:**
  - 1 o 2 cargas (D7);
  - escrow por columna: una caja en venta no se puede usar;
  - 3 % de publicación, no reembolsable.
- **Comprar:** 8 % de comisión de venta, que va al sink. La caja llega con bind-on-buy (D6).
- **Límites:**
  - 7 días de antigüedad y N temporadas completadas para vender;
  - de 3 a 5 operaciones por día;
  - bandas del 30 % al 300 % de la mediana de su «firma» (estrellas, única, cargas y clase);
  - si no hay historial, límites estrictos;
  - retención de 24 h de lo cobrado para cuentas de menos de 30 días.
- **Historial público por firma,** con la mediana de 7 días: sirve para descubrir precios y para las
  bandas.
- **Desarme:** se revisa la tabla de E1 contra los precios reales.

### E7 · Mercado v2: subasta inglesa

- Subasta opcional de 12 a 24 h, con cierre suave (cada puja en los últimos minutos extiende el
  cierre).
- La puja retiene plateadas en `held`, y la superada las libera.
- Las subastas se cierran con `close_auctions()` cada minuto, en pg_cron, con `FOR UPDATE SKIP LOCKED`
  y una sola transacción por subasta.

### E8 · Órdenes por filtro y Guilds

- **Órdenes de compra por criterios:** por ejemplo, «Agilidad ★3 + Larga A, hasta X plumas».
- **Préstamo de cajas dentro de la Guild:**
  - antigüedad mínima en la Guild;
  - renta con tope;
  - cargas que se gastan de forma explícita.

  El informe no encontró precedentes ([SIN DATOS]): va con su propio documento.

### Transversal: panel de economía

Desde E3, un panel diario con:

- relación sinks/faucets;
- mediana de saldos por cohorte;
- índice de precios por firma;
- Gini;
- tiempo hasta la destacada.

Las palancas viven en `economy_config`: comisiones, bandas, topes y plumas por nota. Cada cambio de
palanca pasa antes por `pnpm econ:sim`.

## 6. Orden y dependencias

```
medir duración ─▶ E0 ─▶ E1 ─▶ E2 ─▶ E3 ─▶ E4 ─▶ E5
                              │      │
   doc random ─▶ random ─▶ temporada random ─▶ PvP con clases
                                     │              │
                                     └──── E3 ──────┴─▶ E6 ─▶ E7 ─▶ E8
```

- E0 a E2 se hacen sin servidor y se prueban en la demo y en la versión GM.
- El mercado (E6) espera dos cosas: el servidor (E3) y que las cajas sirvan para algo más que
  heredar (random y PvP).
- No se pide dinero real antes de E3 (D9).

## 7. Riesgos propios, además de la matriz del informe (§5)

- **La billetera local se puede editar.** Hasta E3, la economía es para probar el ritmo, no para
  guardar valor (D8).
- **El ritmo depende de cuánto dura una temporada,** y eso todavía no se midió con una persona. Si
  la temporada en Directo dura 5 minutos, el ingreso diario de una ballena con botellas se dispara: el
  tope de D2 y el simulador de E0 lo cubren.
- **Con el mercado, las cajas tienen precio,** y un error del motor que cambie una nota cambia
  plata. Antes de E6, la validación del servidor (E3) tiene que reproducir exactamente: misma
  versión de ruleset, mismo contenido y la prueba B8 en CI.

## Fuentes

- `docs/design/investigacion-economia.md`: el informe completo, con sus fuentes.
- `docs/design/flujo-de-juego.md`: las decisiones del dueño del 2026-11-30.
- `docs/traspaso/ACTUAL.md`: el estado del grindeo singleplayer.
