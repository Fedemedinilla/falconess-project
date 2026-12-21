# ADR-0034 · B1: una celda afuera pero dentro del ruido es frágil, no falla

- **Estado:** aceptada por el dueño (2026-12-21, card «¿Cómo cierro B1, que ya queda dentro del
  ruido de su medida?», opción «ADR: B1 frágil si cruza 15»).
- **Alcance:** la regla de la celda de B1 (ADR-0010) en `apps/cli/src/balance/barandas.ts`
  (`b1Cell`), `evaluate.ts` y el texto `fragileRule` de `barandas.json`. No cambian los umbrales
  (15 % y 40 %), el campo, los niveles, las pistas ni las 1600 carreras por celda. No cambia
  ninguna otra baranda.
- **Relacionadas:** ADR-0010, ADR-0032 §5 (pistas propias de la v5).

## Contexto

B1 mira 144 celdas por base (posición × pista × nivel) y falla si una sola queda bajo 15 % o sobre
40 %. Hasta ahora una celda que pasaba con el intervalo cruzando el umbral era frágil, pero una que
quedaba afuera por una décima fallaba aunque su intervalo llegara de sobra al umbral.

Con 1600 carreras, el intervalo de Wilson al 95 % de una celda cerca del 15 % mide ± 1,7 puntos. En
el 3b.2 (pistas propias de la v5), la mejor variante medida (p16) deja 7 celdas entre 14,2 y 14,8 %,
todas con el intervalo cruzando el 15 %. Las rondas siguientes movían qué celdas quedaban abajo,
no cuántas: es el ruido de la medida, no un desbalance que una pista pueda corregir.

## Decisión

Una celda de B1 es:

- **pasa** si su valor está entre 15 y 40 y su intervalo no cruza ninguno de los dos;
- **frágil** si su intervalo cruza 15 o 40, esté su valor adentro o afuera;
- **falla** solo si el intervalo entero queda afuera (el techo del intervalo bajo 15, o el piso sobre
  40).

B1 falla si alguna celda falla, y es frágil si alguna es frágil. Lo frágil no bloquea (ADR-0010).

## Consecuencias

- Con 1600 carreras, una celda bajo el piso deja de fallar hasta ≈ 13,4 %, y una sobre el techo
  hasta ≈ 42 %. Debajo o arriba de eso falla como antes.
- La celda frágil afuera se lista en las notas de B1 con su valor y su intervalo, igual que las
  frágiles de adentro, para vigilarla en el próximo cambio.
- Ninguna medida grabada cambia de veredicto salvo las que tenían una celda afuera dentro del
  ruido: la v4 de la CI pasa B1 sin celdas afuera y sigue igual; p16 pasa de FALLA a FRÁGIL.
