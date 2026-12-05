# ADR-0022 · La gacha: SSR, SR, la inicial a elección y las copias

- **Estado:** reemplazada en parte por ADR-0026 (2026-12-05): ya no hay SSR ni SR, y las copias
  solo dan cosméticos. Siguen vigentes el spark, la inicial a elección y la regla de parentesco.
  Antes: aceptada por el dueño en lo conceptual (2026-12-02). Los números marcados como
  «a medir» se fijan con `pnpm econ:sim` y `pnpm balance:barandas` antes de ir al contenido.
- **Alcance:** el pozo de Falconess, qué da cada tirada, qué hace una copia, con qué empieza una
  cuenta nueva y una regla de herencia. No toca el motor de carrera.
- **Relacionadas:**
  - ADR-0020 (cajas con suerte);
  - ADR-0021 (economía de la cuenta);
  - `docs/design/economia-e0.md` (simulador);
  - `docs/design/flujo-de-juego.md` §4 y §12.
- **Reemplaza:**
  - de `flujo-de-juego.md` §4.11, «todas las principales para todos desde el principio»: ahora
    empieza una y las demás salen de la gacha;
  - de ADR-0021, la pregunta abierta «qué da una tirada que no sale SSR».

## Contexto

El pozo de hoy (`packages/content/gacha.json`) tiene SSR 8 ‰, SR 60 ‰ y R 932 ‰, pero solo tres
ítems, las tres principales. El 99 % de las tiradas no tenía nada detrás.

El dueño descartó las versiones de temporada de las principales («una de Navidad en junio no es
justa»). También descartó que las copias den stats a las SSR, como en Umamusume, porque es
pay-to-win.

## Decisión

1. **Dos rarezas en el pozo de Falconess:**
   - **SSR:** las principales con habilidad única, que hoy son Peregrina, Cernícala y Caracara, más
     una nueva por banner (en el ejemplo, Pepita).
   - **SR:** 7 Falconess con nombre y **sin habilidad única**. Cada una cumple un rol parecido al de
     una SSR, pero rinde menos. Por ejemplo, la «Peregrina SR» corre sprint y milla, de picada.
2. **Tasas iniciales:**
   - SSR 30 ‰:
     - la destacada, 15 ‰ (`featuredSharePm` 500);
     - las demás SSR se reparten los otros 15 ‰ (5 ‰ cada una con tres).
   - SR 970 ‰, parejas entre las 7 (≈ 139 ‰ cada una).
   - No hay R: toda tirada da una Falconess.
   - **Spark** (el pity hecho consumible): cada tirada da un punto, con cualquiera de las dos
     monedas. Con 150 puntos se canjea **cualquier SSR del banner**, sin azar: la destacada o
     cualquiera de las otras SSR del pozo (`economia-e0.md` §7). Como todas son parejas, quien
     prefiere a Peregrina puede canjearla a ella y sumar una copia para sus cosméticos.
   - **Puntos que sobran al terminar el banner:** se pierden y la mitad, redondeada hacia abajo, pasa
     al banner siguiente. Al abrir el nuevo banner se avisa: «tus 140 puntos del banner anterior
     ahora son 70». Así ahorrar sirve, pero no se acumula sin fin.
   - **Los puntos topan en 150** (dueño, 2026-12-02): con el spark lleno, las tiradas no suman hasta
     canjear. Así lo más que pasa al banner siguiente es 75.
3. **La inicial a elección.** Al crear la cuenta, una animación presenta las tres SSR de inicio como
   cartas, con:
   - sus fortalezas y sus stats;
   - su habilidad única;
   - un poco de su historia.

   El jugador elige una, como el inicial de Pokémon. Las otras dos SSR y las SR salen de la gacha.
4. **Qué hace una copia:**
   - **SSR → cosméticos, nunca poder:**
     - nivel 2 con 1 copia, 3 con 3 y 4 con 5;
     - cada nivel da algo para mostrar que te gusta: fondo de pantalla, fondo del menú, ícono de
       jugador o skin de la interfaz;
     - los umbrales son «a medir».
   - **SR → niveles que suben sus stats y habilidades,** con tope por debajo de una SSR. Las SSR
     no suben de nivel, así que una SR al máximo nunca supera a una SSR (al revés que las cartas de
     soporte de Umamusume, donde una SR al máximo le gana a una SSR de nivel bajo). Las SR son para
     mezclar y experimentar; las SSR son el objetivo:
     - 5 niveles; el nivel 5 da como mucho el 90 % del crecimiento de una SSR, sin única
       («a medir» con las barandas);
     - **suben con copias y también jugando:** cada temporada completa con esa SR cuenta como una
       copia;
     - como las SR son el 97 % de las tiradas, un gratis activo junta ≈ 4 copias de cada una por
       semana (≈ 31 tiradas de SR por semana con la economía recomendada). Pagar solo acelera.
5. **Herencia: nada de parientes directos** (dueño, 2026-12-02):
   - **los padres no pueden ser de la misma Falconess que corre:** una caja de Peregrina no es padre
     de una temporada de Peregrina;
   - **los dos padres tienen que ser de Falconess distintas entre sí** (regla A): Peregrina SR +
     Cernícala sí, Cernícala + Cernícala no;
   - **las abuelas pueden ser de cualquiera,** también de la que corre: una Peregrina puede ser
     abuela de otra Peregrina. La gracia es que el jugador mezcle linajes.

   Así una SR sirve también a quien ya tiene su SSR: una Peregrina corre con padres de Peregrina SR
   y de otra Falconess, y suma la abuela de Peregrina que traiga cualquiera de esas cajas.

## Por qué no es pay-to-win

- **Las SSR:** el poder es tenerla, no tener copias, y se consigue sin pagar. La destacada sale con
  spark; las otras, a 5 ‰ cada una, en unas 200 tiradas.
- **Las SR:** sus niveles dan poder, pero la tasa (97 %) y las temporadas jugadas las llevan al tope
  sin pagar en unas semanas. El tope queda por debajo de una SSR.
- **Las copias de SSR** solo dan cosméticos.

## Consecuencias y trabajo

1. **Esquema** (aditivo, sin renombrar):
   - `Falconess.rarity` («SSR» | «SR»), opcional; sin él, SSR;
   - en `AccountState`: `starter`, `owned` (copias por Falconess) y `srSeasons` (temporadas
     completas por SR).
2. **Simulación:** el nivel de una SR multiplica su crecimiento al empezar la temporada.
   - Es una regla nueva de temporada detrás de una constante cuyo valor viejo no cambia nada
     (lección del 2026-11: v1/v2 iguales, B8).
   - La validación de la herencia rechaza un padre de la misma Falconess que corre y dos padres de
     la misma Falconess; las abuelas no se validan.
   - **Plan primero:** antes de tocar `packages/sim` presento el diff de constantes.
3. **Barandas:** E1 hoy arma sus dos padres con la misma Falconess que corre
   (`apps/cli/src/balance/jobs.ts:201`), y la regla de §5 lo prohíbe. El arnés pasa a tomar los
   padres de las otras dos Falconess, y E1 se vuelve a medir.
4. **La pantalla de elección** ofrece como padres solo cajas de otras Falconess, y no deja elegir dos
   de la misma (`apps/web/src/mobile/SelectScreen.tsx`).
5. **Contenido:**
   - las 7 SR, con su documento de diseño aprobado por el dueño: nombres, roles, combinaciones de
     distancia y posición, escudería y línea de presentación;
   - las cartas de las tres iniciales;
   - el pozo con las tasas de §2.

   Todo texto de juego sigue `docs/design/biblia-escritura.md` y
   `docs/design/investigacion-personajes.md`.
6. **Web:**
   - la animación y las cartas de la inicial;
   - la pantalla de la gacha, con la pantalla de probabilidades antes de tirar;
   - la colección con los niveles;
   - solo se elige para correr una Falconess que el jugador tiene.
7. **Modos de historia** (dueño, 2026-12-02): el de cada SSR se abre recién al tenerla; el de
   Nina, para todos. Las SR no tienen modo historia: son una versión barata y más fácil de juntar
   de las SSR.
8. **Simulador:** las tasas nuevas, las copias de SR y las semanas hasta el tope de una SR por
   perfil.

## Preguntas abiertas

- El simulador (`apps/cli/src/economy/`) tiene que pasar la mitad de los puntos de un banner al
  siguiente y dejar canjear cualquier SSR antes de medir los números de esta decisión.
