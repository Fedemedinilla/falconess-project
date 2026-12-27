# ADR-0046: Stats más bajos y con freno arriba

- Estado: aceptado (dueño, 2026-12-27, cards «Parejo y con freno arriba» y «Sí, con los cinco PR» sobre el
  [plan](https://claude.ai/artifact/GdK8PiwydyH9LSe7wUBrUH)). Entra detrás de una marca que todavía no pone nadie.
- Fecha: 2026-12-27
- Alcance: schema (una marca), motor de temporada, campo de rivales y constantes de la v5.
- Relacionadas: ADR-0011 (el freno), ADR-0013 (la herencia), ADR-0044 (el vuelo de riesgo), ADR-0045 (la marca y las
  carreras opcionales).

## Contexto

En Umamusume, llegar a 1200 de una stat es un logro y casi siempre deja otras flojas. Acá, quien persigue Agilidad
en Exigente con cajas de tres estrellas llega al tope en el 91 a 95 % de las temporadas. Un entrenamiento da unos 70
puntos y un vuelo de riesgo puede dar 150. Federico pidió bajar los números al menos 30 %.

Bajar solo la tabla de entrenamiento no alcanza: con 30 % menos por semana el total baja cerca de 19 %, porque el
freno y el tope ya recortaban lo que ahora deja de sobrar. Por eso se mueven juntas todas las fuentes.

## Decisión

1. **La marca.** `leanStats: true` en el `start` prende los números nuevos para esa temporada. Sin la marca nada
   cambia, así que ninguna partida guardada ni a medio jugar se corta. En un ruleset sin la tabla
   (`season.leanStats`), empezar con la marca es un error.
2. **Los números.**

   | Qué                                     | Hoy                | Con la marca       |
   | --------------------------------------- | ------------------ | ------------------ |
   | Entrenamiento, por nivel de instalación | 44, 52, 60, 68, 76 | 31, 36, 40, 44, 48 |
   | Freno: lo que cuenta un punto desde 600 | 75 %               | 70 %               |
   | Freno: lo que cuenta un punto desde 900 | 50 %               | 40 %               |
   | Vuelo de riesgo, Coraje y Agilidad      | × 1,8 y × 0,45     | × 1,3 y × 0,3      |
   | Herencia e inspiraciones, por estrella  | 20                 | 14                 |
   | Carrera opcional, cada una de sus stats | 66                 | 46                 |

   Los topes no se mueven: 900 en Normal y 1200 en Exigente.
3. **Las rivales bajan con ella:** corren al 72 % de su nivel en las metas y en las opcionales. En la Némesis y en
   una rival con nombre baja solo su piso; lo que copian del excedente de la jugadora sigue igual.
4. **Un solo lugar decide.** `season/lean.ts` dice qué constantes valen en cada temporada; los demás archivos le
   preguntan a él.
5. **La enciende la pantalla**, en el último PR del plan. Antes van las dos compañeras, la medida y la calibración
   de notas, estrellas de caja y metas.

## Medición

La jugadora de referencia, 500 temporadas por casilla (cinco Falconess, bases `sa` y `sb`). Exigente, con cajas de
dos estrellas y sus stats × 1,2 en las carreras.

| Dificultad | Qué                             | Hoy  | Con la marca |
| ---------- | ------------------------------- | ---- | ------------ |
| Normal     | Pasa las metas                  | 85 % | 88 %         |
| Normal     | Suma de las cinco stats         | 3055 | 2318         |
| Normal     | Lo que sube la stat que entrena | 58,7 | 41,5         |
| Exigente   | Pasa las metas                  | 93 % | 92 %         |
| Exigente   | Suma de las cinco stats         | 3274 | 2437         |
| Exigente   | Lo que sube la stat que entrena | 58,0 | 41,2         |

En esta medida perder una meta no corta la temporada: se cuenta aparte. No es la cuenta de B4 ni la de E1.

Con × 0,75 en las rivales, la de referencia pasaba 80 % en Normal y 86 % en Exigente.

## Lo que queda afuera

- **Notas y estrellas de caja.** Con los umbrales de hoy las notas bajan de A a B y C, y las cajas dan menos
  estrellas. Se mueven en el PR de la calibración, antes de encender.
- **Los borradores de balance** que cambian el vuelo de riesgo no actúan en una temporada con la marca.
- **Las letras de pista** se miden sobre la curva de rivales sin la marca. Se decide en la calibración.
