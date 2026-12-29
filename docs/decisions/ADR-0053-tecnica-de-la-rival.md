# ADR-0053: La técnica de la rival

- Estado: aceptado (dueño, 2026-12-29, card «C: pistas y repertorio amplio» sobre el
  [plan](https://claude.ai/artifact/XeuzTV9UeJ9t3HymqXnoRQ)). Es el segundo de sus cuatro PR y queda apagado: ninguna
  temporada lleva la marca hasta el cuarto.
- Fecha: 2026-12-29
- Alcance: las carreras opcionales de la v5 y qué ofrece el taller en esa temporada.
- Relacionadas: ADR-0052 (sin límite), ADR-0042 (el repertorio), ADR-0045 (las carreras opcionales), ADR-0028 §8 (las
  pistas).

## Contexto

Sin el límite de 6, quien corre carreras extra compra una o dos habilidades más y se queda sin nada que comprar: el
repertorio de cada Falconess tiene de cinco a ocho blancas. Juntar muchas necesita una fuente de habilidades nuevas, y
esa fuente es correr.

## Decisión

1. **Terminar una carrera opcional entre las tres primeras enseña una pista** (`optionalRaces.rivalHint`: `places` 3,
   `stepPm` 100): 10 % menos en una blanca y en su dorada, hasta el tope de siempre (`skillDiscountMaxPm`). La pista
   también desbloquea la dorada.
2. **Es una habilidad que sirve en esa carrera:** genérica, de la v5, que puede dispararse en esa pista (por distancia
   y por terreno) y en la posición en que corrió. Así, elegir pista y posición es elegir qué se puede aprender.
3. **Se sortea entre las que le faltan.** Cuando no queda ninguna, entre las doradas que le faltan. Si tampoco hay, la
   carrera no enseña nada.
4. **Puede ser de fuera de su repertorio.** Queda abierta solo esa temporada (`inheritedSkills`) y no entra en su caja
   negra, igual que lo que abre una caja (ADR-0042). Lo que ya era suyo sigue siendo suyo y puede entrar.
5. **Detrás de una marca en el `start`** (`rivalHints`, que pide `optionalRaces`). Sin ella no corre nada. Con ella el
   sorteo usa su propio `Rng` (`${seed}/rival-hint/${turn}`), así que no mueve ningún otro de la temporada.
6. **El resultado de la carrera la nombra** (`raceResults[].optional.hint`, por su blanca) para que la pantalla la
   muestre.

## Lo medido

Con esta regla en el motor, los stats de ADR-0046 y la jugadora de referencia comprando todo lo que puede. Son 300
temporadas por celda, 30 por Falconess, con una y con dos carreras opcionales por mes. Exigente va con dos cajas de 2★
y stats × 1,2.

| Dificultad y carreras por mes | Habilidades, sin → con | Puntos sin gastar, sin → con | Pasa las metas, sin → con |
| ----------------------------- | ---------------------- | ---------------------------- | ------------------------- |
| Normal, una                   | 7,5 → 11,6             | 239 → 81                     | 96,3 → 97,7 %             |
| Normal, dos                   | 7,5 → 12,7             | 468 → 93                     | 97,0 → 97,0 %             |
| Exigente, una                 | 7,5 → 11,8             | 367 → 151                    | 98,3 → 98,3 %             |
| Exigente, dos                 | 7,5 → 12,8             | 621 → 189                    | 99,3 → 99,7 %             |

Contra un mismo grupo de rivales, la Falconess terminada gana entre 0,4 y 1,8 puntos más: las habilidades sueltas pesan
poco. Que juntar muchas se note en la pista es trabajo del tercer PR.

## Consecuencias

- Ninguna partida guardada cambia y ninguna temporada nueva la tiene todavía.
- Las Falconess que corren mucho se parecen más entre sí esa temporada, porque aprenden de fuera de su repertorio.
- **Sumar o sacar una blanca genérica de la v5 mueve este sorteo.** Una temporada a medio jugar con la marca puede dejar
  de abrir si había comprado la habilidad que le enseñó una rival. Hay que medirlo y avisar antes del merge, como con
  las metas (ADR-0041).
- La pantalla del cuarto PR tiene que separar en el taller lo que enseñó una rival de lo que trajo una caja: las dos
  cosas viven en `inheritedSkills`.
