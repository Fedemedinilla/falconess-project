# Traspaso: auditorías del motor y de la web, y metas v5 de Alcotana y Eleonora (2026-12-22)

Sigue a `docs/traspaso/2026-12-19-f10-p3-b7.md`. Entre los dos se activó la v5 (#193) y se hizo casi toda
la etapa 3 (#198 a #206); el detalle de esos PR está en `docs/ROADMAP.md`.

Se escribió sobre `playtest-ui` en `2a3e6c4` y se puso al día con cada PR, hasta #255.

## Objetivo

Cerrar lo que se pueda del proyecto y dejar el resto para mantenimiento. Esta noche: auditar el motor, la
web y la cuenta, arreglar lo que no necesita decisión y dejar en tarjetas lo que sí.

## Estado

**Mergeados el 2026-12-22 y el 23,** en este orden, por Federico.

| Orden | PR   | Qué                                                                       | Etiqueta  |
| ----- | ---- | ------------------------------------------------------------------------- | --------- |
| 1     | #207 | `vite` 8.3.8, por un aviso crítico                                        |           |
| 2     | #211 | Lo guardado y lo pegado no se pierde, no se repite y no rompe la pantalla |           |
| 3     | #210 | Un toque, una decisión: gacha, inventario lleno y menú                    |           |
| 4     | #213 | B8 mira a las diez Falconess y las stats altas (ADR-0039)                 | `balance` |
| 5     | #214 | Metas v5 de Alcotana y Eleonora, y su entrada a B4 y E1                   | `balance` |
| 6     | #215 | 60 partidas viejas grabadas, con padres, Exigente y su caja               |           |
| 7     | #212 | La v5 corre las 14 propiedades de carrera (ADR-0038)                      |           |
| 8     | #209 | La guarda de pureza usa una lista de lo permitido                         |           |
| 9     | #208 | Permisos mínimos en los trabajos de la CI                                 | `balance` |
| 10    | #216 | Los dos informes, el ROADMAP y este traspaso                              |           |
| 11    | #217 | A2: seis arreglos del motor que no mueven resultados                      | `balance` |
| 12    | #218 | A3: el tope del aterrizaje en la v5 (ADR-0040)                            | `balance` |
| 13    | #219 | A1: el crecimiento de Eleonora solo en la v5 (ADR-0041)                   | `balance` |
| 14    | #220 | A4: margen para B3, B4 y E1 en la v5 (ADR-0028 §14)                       | `balance` |
| 15    | #221 | A5: `/gm/` guarda su propia cuenta                                        |           |
| 16    | #222 | A6: el panel «Por qué» explica toda la energía                            |           |

**Informes:** `docs/auditorias/2026-12-22-motor.md` y `docs/auditorias/2026-12-22-web.md`.

**La auditoría quedó cerrada** con #222, que trae esta línea. Los seis pasos A1 a A6 de `docs/ROADMAP.md` §12
están hechos y lo que sigue ahí es mantenimiento.

**Las tandas de Federico (23/12).** La 1 y la 2 están mergeadas; la 3 va de a un PR.

| Tanda | PR   | Qué                                                                    | Etiqueta  |
| ----- | ---- | ---------------------------------------------------------------------- | --------- |
| 1     | #223 | El taller dice qué hace cada habilidad antes de comprarla              |           |
| 1     | #224 | Las carreras se ven más largas, sin tocar el motor                     |           |
| 2     | #225 | La medida del repertorio y la regla que arma cada lista                |           |
| 2     | #226 | El motor juega con el repertorio, detrás de una marca (ADR-0042)       | `balance` |
| 2     | #227 | Los diez repertorios y dos finales de Exigente                         | `balance` |
| 2     | #228 | El taller ofrece solo el repertorio, y lo heredado va en «De herencia» | `balance` |
| 3     | #229 | La dorada del vínculo se dispara en su posición (ADR-0043)             | `balance` |
| 3     | #231 | Coraje empuja el final e Inteligencia el medio, apagado (ADR-0044)     | `balance` |
| 3     | #232 | Coraje e Inteligencia se ven en la carrera                             |           |
| 3     | #233 | Los números de Coraje e Inteligencia, y Exigente 14 % más fuerte       | `balance` |
| 3     | #234 | El motor de las carreras opcionales, detrás de una marca (ADR-0045)    | `balance` |
| 3     | #235 | Cinco formas de jugar las opcionales y su reporte                      | `balance` |
| 3     | #236 | El flujo y los textos de las carreras opcionales, sin encender         | `balance` |
| 3     | #237 | La pantalla de las carreras opcionales, que las enciende               | `balance` |

#237 se mergeó el 26/12 (b143dd1). Después entraron #238, #239 y #240: el creador de Falconess, la mesa para ocho y
el informe del PvP.

## Decisiones

Las del traspaso del 17/12 (1 a 15) siguen valiendo.

16. **B7 como razón contra la v2, con su ADR** (Federico, 2026-12-17). Hecho en ADR-0030 con tope
    1,75. La optimización de `runnerTick` queda pendiente, con meta ≈ 1,50.
17. **F-10.P3, «solo ritmo»** (Federico, 2026-12-18). La Agilidad 600 entera quedó descartada.
18. **F-10.P5, «contención según la ventaja»** (Federico, 2026-12-18, opción 1).
19. **F-10.4 como estaba** y **F-10.5 sin doradas, como la jugadora** (Federico, cards del
    2026-12-18).
20. **F-10.6, «las tres, como en la tabla»** (Federico, card del 2026-12-19). Se sube el `fieldPm` de
    la final Exigente T48 de Peregrina (900 → 1200), Cernícala (1155 → 1200) y Caracara
    (1155 → 1250) en `calendars/v5.json`. Toca solo la Exigente, así que B4 no se mueve. E1 medido
    en `20e35a7` con 1000 temporadas por base: 81,4 / 77,2, 80,0 / 80,6 y 74,6 / 69,7. Los crudos
    están en project-files `f10-6-metas/`.
21. **B7, «factor por CPU, medir primero»** (Federico, card del 2026-12-19). Hecho en ADR-0031.
22. **B1 frágil si la celda cruza el 15 %**, con su ADR (Federico, card del 2026-12-21). Hecho en
    ADR-0034.
23. **B7 contra la v4, con tope 1,10** (Federico, card del 2026-12-21). Hecho en ADR-0035 (#196).
24. **Colección:** las tres iniciales cuentan como propias hasta que haya gacha, y el fondo de
    pantalla es una fila de la ficha con vista completa (Federico, cards del 2026-12-21, #195).
25. **Etapa 3** (Federico, cards del 2026-12-21):
    - el orden de los PR es econ:sim, inicial, gacha e historia;
    - con gacha, solo se corren las temporadas de las Falconess que tenés; el GM y la carrera de
      prueba ven a las cinco;
    - el banner de lanzamiento es parejo, sin destacada;
    - un capítulo del modo historia, al lanzamiento, son las escenas de su temporada.
26. **Paso 2, Alcotana y Eleonora** (Federico, cards del 2026-12-21):
    - Eleonora crece Resistencia 0,2 + Agilidad 0,1;
    - las dos llevan pasiva, en fichas antes del código;
    - sus metas se vuelven a medir en la v5 y entran a B4 y E1 cuando pasen;
    - la historia la escribo en borrador para que él la corrija.
27. **P3 de Agilidad:** acotar la regla al cambio de remate, con tope de 0,5 %; el resto sigue en un
    tick y no cambia ninguna carrera (Federico, card del 2026-12-22, ADR-0036).
28. **Propiedades de carrera en la v5:** la CI corre las 10 de 14 que valen ahí, con tope de 1 % en
    Agilidad y Resistencia (Federico, card del 2026-12-22, ADR-0038).
29. **Pasivas de Alcotana y Eleonora:** Quiebre de alcotán y Aliento de migrante con +15 de
    Resistencia, solo en la v5, con el campo `rulesets` de la habilidad (Federico, cards del
    2026-12-22, ADR-0037, #206).
30. **Arte de carrera, el aspecto:** va el de las muestras, con la pista amplia (Federico, card del
    2026-12-30, `docs/design/carrera-grafica.md`).
31. **Arte de carrera, la fábrica:** en un repo privado; a este solo entra lo aprobado (Federico, card
    del 2026-12-30, ADR-0057).
32. **Arte de carrera, la pantalla:** la carrera pasa a pantalla completa (Federico, card del
    2026-12-30, ADR-0056).
33. **Metros y km/h mostrados, por tres:** «Sí, y los km/h también por tres». El motor no cambia
    (Federico, card del 2026-12-30, ADR-0058).

Decisiones que llegaron del Manager:

- En la pregunta del plan de P3 se decidió por: ritmo por tramo + Agilidad 600 hasta la final (Federico, vía el Manager, 17/12/2026).
- En la pregunta de si P2 va solo o con P3 se decidió por: P2 solo, P3 enseguida (Federico, vía el Manager, 17/12/2026).
- En la pregunta de B7 se decidió por: medirlo como razón contra la v2, con su ADR; la optimización queda para después (Federico, vía el Manager, 17/12/2026).
- En la pregunta de la Zancada se decidió por: 1,2 (Federico, vía el Manager, 19/12/2026).
- En la pregunta del Remate se decidió por: la opción 1, ya mergeada en #166 (Federico, vía el Manager, 19/12/2026).
- En la pregunta de F-10.4 se decidió por: hacerla como estaba, ya mergeada en #168 (Federico, vía el Manager, 19/12/2026).
- En la pregunta del kit de las rivales se decidió por: sin doradas, como la jugadora, ya mergeada en #170 (Federico, vía el Manager, 19/12/2026).
- En la pregunta del rojo de B7 se decidió por: relanzarlo una vez y hacer B7 más estable, sin tocar el tope (Federico, vía el Manager, 19/12/2026).
- En la pregunta de cómo estabilizar B7 se decidió por: factor por CPU, medir primero (Federico, 19/12/2026).
- En la pregunta del merge de #172 se decidió por: SI, con Squash (Federico, vía el Manager, 19/12/2026).
- En la pregunta de cómo se trabaja se decidió por: tareas en secuencia, PR acumulados y revisión conjunta (Federico, vía el Manager, 20/12/2026).
- En la pregunta de la tirada y la chispa se decidió por: tirada de 1800 plumas, chispa 25, banner parejo y sorteo con la semilla de la cuenta más un contador (Federico, card del 22/12/2026).
- En la pregunta del rojo de la Agilidad (P3) se decidió por: va en un hilo aparte, no en el de la etapa 3 (Federico, vía el Manager, 22/12/2026).
- En la pregunta de cómo se abren los PR se decidió por: no encadenar; el próximo se abre con el anterior mergeado y verificado (Federico, vía el Manager, 22/12/2026).
- En la pregunta de los PR de la noche del 22/12 se decidió por: independientes, cada uno desde playtest-ui, sin tocar archivos de otro PR abierto y con hasta 20 archivos (Federico, vía el Manager, 22/12/2026).
- En la pregunta de ULTRACODE para esa noche se decidió por: sí, con Opus 5.6 (Federico, vía el Manager, 22/12/2026).
- En la pregunta del objetivo se decidió por: cerrar lo que se pueda del proyecto y dejar el resto para mantenimiento (Federico, vía el Manager, 22/12/2026).
- En la pregunta de P3 se decidió por: acotar la regla al cambio de remate, ADR-0036 (Federico, card, 22/12/2026).
- En la pregunta de dónde va el crecimiento nuevo de Eleonora se decidió por: en el calendario de la v5, con ADR, y después sus metas vueltas a medir (Federico, card, 22/12/2026).
- En la pregunta del margen de B3, B4 y E1 se decidió por: los tres ajustes, en un PR con reporte: Mirador en vez de Pista larga en el mes 1, metas Normal de Caracara 1,5 % más duras y final Exigente de Peregrina a 1220 (Federico, card, 22/12/2026).
- En la pregunta de los arreglos chicos del motor y el esquema se decidió por: los siete, en dos PR. Uno sin mover resultados (M2, M3, M7, M9, M10 y M16) y otro que topa el aterrizaje en la v5 (M4), con ADR y reporte (Federico, card, 22/12/2026).
- En la pregunta de la cuenta de `/gm/` se decidió por: su propia cuenta (Federico, card, 22/12/2026).
- En la pregunta de la duración de las carreras se decidió por: que se vean más largas, como cambio solo visual y de tiempo, sin tocar energía, resultados ni el motor (Federico, vía el Manager, 23/12/2026).
- En la pregunta del taller de habilidades se decidió por: que cada habilidad diga qué hace antes de comprarla, con el mismo resumen que hoy sale solo en el aviso de «se compraron estas habilidades» (Federico, vía el Manager, 23/12/2026).
- En la pregunta del orden de los cambios de Federico se decidió por: tres tandas; esta es la 1. Después vienen el repertorio por Falconess y, al final, Coraje e INT, las metas y la duración de la temporada (Federico, vía el Manager, 23/12/2026).
- En la pregunta del repertorio se decidió por: cada Falconess tiene sus habilidades aprendidas por defecto y el taller le ofrece solo su repertorio, no todas las del juego. Una habilidad fuera del repertorio llega solo por herencia o cajas negras (Federico, vía el Manager, 23/12/2026).
- En la pregunta de la habilidad heredada se decidió por: vale solo en la temporada en la que llegó; no se suma para siempre al repertorio (Federico, vía el Manager, 23/12/2026).
- En la pregunta del plan del repertorio se decidió por: el plan entero, que toca motor y esquema en la v5, en cuatro PR: la medida, el motor apagado, los diez repertorios y el taller (Federico, card, 23/12/2026).
- En la pregunta de qué sabe cada Falconess al empezar la temporada se decidió por: su única y una blanca propia (Federico, card, 23/12/2026).
- En la pregunta de las habilidades de kit que casi no se disparan se decidió por: cambiar esos kits ahora, y volver a medirlos después de la tanda 3 (Federico, card, 23/12/2026).
- En la pregunta del PR 3 de la tanda 2 se decidió por: mergear #227 con los diez repertorios y las dos finales de Exigente (Federico, vía el Manager, 24/12/2026).
- En la pregunta del tamaño del PR 3 de la tanda 2 se decidió por: 21 archivos en un solo PR (Federico, 24/12/2026).

Las seis de la tanda 3, sobre el [plan](https://claude.ai/artifact/K8dS8qGwWnvv49N1zWgvTJ):

- En la pregunta de la dorada del vínculo se decidió por: la cuadrilla enseña primero una que se dispare en su posición (Federico, card, 24/12/2026).
- En la pregunta de Coraje e Inteligencia se decidió por: Coraje empuja en el final e Inteligencia en el medio, sin castigar a quien las tiene bajas (Federico, card, 24/12/2026).
- En la pregunta de las carreras opcionales se decidió por: entran, con los números de octubre (Federico, card, 24/12/2026).
- En la pregunta de los eventos se decidió por: vuelven unos diez, cortos y con dos opciones, empezando por las cuadrillas (Federico, card, 24/12/2026).
- En la pregunta de las metas se decidió por: Exigente más duro antes de la final, y en Normal podio en las dos últimas metas (Federico, card, 24/12/2026).
- En la pregunta de dónde va la tanda 3 se decidió por: todo en la v5, con aviso a Federico antes de cada PR que corte una temporada a medio jugar (Federico, card, 24/12/2026).
- En la pregunta de #229 se decidió por: mergeado con Squash (Federico, vía el Manager, 24/12/2026).
- En la pregunta de roadmap-2026#131 se decidió por: mergeado con Squash (Federico, vía el Manager, 24/12/2026).
- En la pregunta de #231 se decidió por: mergeado con Squash y verificado en playtest-ui, ci, balance y demo en verde (Federico, vía el Manager, 25/12/2026).
- En la pregunta de cómo trabajar el 25/12 se decidió por: MODO DORMIR 4, sin esperar a Federico entre pasos; él solo aprueba los merges en el chat del Manager (Federico, vía el Manager, 25/12/2026).
- En la pregunta de #232 se decidió por: mergeado con Squash, b4e8f5e (Federico, vía el Manager, 25/12/2026).
- En la pregunta de subir 14 % el nivel de las rivales en las metas de Exigente anteriores a la final, para que E1 quede en 75-84 % se decidió por: sí (Federico, vía el Manager, 25/12/2026).
- En la pregunta de los números de las carreras opcionales se decidió por: los medidos en la v5, en vez de los de octubre (Federico, card, 25/12/2026).
- En la pregunta de #234 se decidió por: mergeado con Squash, 787828f (Federico, vía el Manager, 25/12/2026).
- En la pregunta de roadmap-2026#136 se decidió por: mergeado con Squash, 2b1466e (Federico, vía el Manager, 25/12/2026).
- En la pregunta de #236 se decidió por: mergeado con Squash, 53dc81c (Federico, vía el Manager, 25/12/2026).
- En la pregunta de roadmap-2026#139 se decidió por: mergeado con Squash, b06ab5b (Federico, vía el Manager, 25/12/2026).
- En la pregunta de los eventos se decidió por: escribir primero los textos, para que Federico los lea antes de los PR (Federico, vía el Manager, 26/12/2026).
- En la pregunta de los textos de los diez eventos se decidió por: aprobados (Federico, 27/12/2026).
- En la pregunta de los stats altos se decidió por: bajarlos parejo y con freno arriba (Federico, card, 27/12/2026).
- En la pregunta de la amistad de las cuadrillas se decidió por: elegir dos compañeras al empezar la temporada (Federico, card, 27/12/2026).
- En la pregunta del [plan de stats y compañeras](https://claude.ai/artifact/GdK8PiwydyH9LSe7wUBrUH) se decidió por: los cinco PR, de a uno, sin cortar las temporadas a medio jugar (Federico, card, 27/12/2026).
- En la pregunta del merge de #241 se decidió por: mergeado con Squash, 80bf4e2 (Federico, 27/12/2026).
- En la pregunta del merge de #242 se decidió por: mergeado con Squash, c82a0d9 (Federico, 27/12/2026).
- En la pregunta del merge de #243 se decidió por: mergeado con Squash, 80fc05c (Federico, 27/12/2026).
- En la pregunta del merge de #244 se decidió por: mergeado con Squash, 9ec75e2 (Federico, 27/12/2026).
- En la pregunta del merge de #245 se decidió por: mergeado con Squash, 05915ae (Federico, 27/12/2026).
- En la pregunta del merge de #246 se decidió por: mergeado con Squash, 83f3516 (Federico, 27/12/2026).
- En la pregunta del merge de #247 se decidió por: mergeado con Squash, 42bc8f0 (Federico, 27/12/2026).
- En la pregunta del merge de #248 se decidió por: mergeado con Squash, e2ef7e5 (Federico, 27/12/2026).
- En la pregunta de la prueba P9 (ADR-0050, propuesta del coordinador) se decidió por: mergear #249 con Squash, 262d015 (Federico, 27/12/2026).
- En la pregunta de los eventos cortos se decidió por: primero los textos, para leerlos sin PR (Federico, vía el Manager, 26/12/2026), y aprobados como estaban (Federico, 27/12/2026).
- En la pregunta del merge de #250 se decidió por: mergeado con Squash, 772a9cc (Federico, 27/12/2026).
- En la pregunta del merge de #251 se decidió por: mergeado con Squash, 09cde80 (Federico, 27/12/2026).
- En la pregunta del merge de #252 se decidió por: mergeado con Squash, 977e310 (Federico, 27/12/2026).
- En la pregunta de cuánto endurecer Exigente se decidió por: «Más duro», la opción recomendada; mergeó #253 con esa versión, 17b04c3 (Federico, 27/12/2026).
- En la pregunta de qué va primero después de la tanda 3 se decidió por: primero Peregrina en Punta o Pelotón (pasa Exigente el 95 % o más), después remedir los repertorios (Federico, vía el Manager, 28/12/2026).
- En la pregunta de qué meta de Exigente cambiar para emparejar las posiciones de Peregrina se decidió por: la semana 20 en Pista de saltos (Federico, card, 28/12/2026).
- En la pregunta del límite de habilidades aprendidas se decidió por: sacarlo, y dar herramientas para que juntar muchas corriendo carreras extra sea viable (Federico, 28/12/2026).
- En la pregunta de qué herramientas suman las carreras extra se decidió por: la C, pistas de la rival y repertorio amplio, en cuatro PR (Federico, card, 28/12/2026).
- En la pregunta del repertorio amplio se decidió por: el premio tiene tope en 18 habilidades (Federico, vía el Manager, 29/12/2026).
- En la pregunta del merge de #255 se decidió por: mergeado con Squash, cb5c168 (Federico, 28/12/2026).
- En la pregunta de qué hacer con los repertorios después de volver a medirlos se decidió por: dejarlos como están (Federico, card, 29/12/2026).
- En la pregunta de las novedades del 28/12 se decidió por: sí a pnpm, a las acciones de GitHub, a la revisión semanal y a la espera de paquetes nuevos (Federico, vía el Manager, 28/12/2026).
- En la pregunta de los merges de #257 y #258 se decidió por: mergeados con Squash, 02af7e8 y 8727f1a (Federico, vía el Manager, 29/12/2026).
- En la pregunta de desde dónde corre la revisión semanal de paquetes se decidió por: `playtest-ui` como rama por defecto del repo (Federico, card, 29/12/2026).
- En la pregunta de las ★ de las carreras opcionales se decidió por: mostrar cuán difícil es cada carrera en su lugar (Federico, 30/12/2026).
- En la pregunta del pronóstico se decidió por: un botón «Pronóstico» antes de correr, con una marca por stat (O bien, − justa, X no alcanza), sin contar las habilidades (Federico, 30/12/2026).
- En la pregunta del ritmo de la carrera nueva se decidió por: el real del motor, 15 filas por segundo, en la vista nueva; la de hoy sigue en 10 (Federico, 30/12/2026).
- En la pregunta de qué cuerpo usan las corredoras se decidió por: el ágil, de 3,3 cabezas (Federico, sobre las muestras, 31/12/2026).
- En la pregunta de las picadas se decidió por: una propia para cada Falconess, ámbar en zigzag Peregrina, verde y recta Caracara, celeste con dos líneas finas Cernícala (Federico, 30/12/2026; aprobadas el 31/12/2026).
- En la pregunta de cómo entra el arte de carrera se decidió por: el plan del paquete (Federico, card, 31/12/2026).
- En la pregunta de cuántos tamaños lleva cada corredora se decidió por: cinco y no diez (Federico, 31/12/2026).
- En la pregunta de mostrar la carrera nueva antes de terminar el arte se decidió por: sí, como botón de prueba en la demo, al terminar E1 (Federico, 31/12/2026).
- En la pregunta de 56 o 64 px se decidió por: 56 (Federico, card, 31/12/2026).
- En la pregunta de cómo se mide la fluidez se decidió por: la medición de la página del iPhone como estándar (Federico, 31/12/2026).
- En la pregunta de cuándo sumar Pixi se decidió por: esperar los 14 días, sin excepciones en `minimumReleaseAgeExclude`; se instala desde el 1/1/2027 a las 17:32 de Buenos Aires (Federico, vía el Manager, 31/12/2026).
- En la pregunta de la interfaz de la carrera se decidió por: la propuesta: la cara sube en la cinta, «Saltar» se esconde a los 4 s y la clasificación va plegada en el resultado (Federico, card, 1/1/2027).
- En la pregunta del ala plegada se decidió por: la Navaja (Federico, card, 1/1/2027).
- En la pregunta del color de Shiden se decidió por: pizarra con borde amarillo (Federico, card, 1/1/2027).
- En la pregunta de la cabeza de Peregrina se decidió por: la nueva, con dos colas largas (Federico, card, 1/1/2027).
- En la pregunta del público de la carrera se decidió por: el nuevo, con personas (Federico, card, 1/1/2027).
- En la pregunta de un archivo por corredora se decidió por: recién desde E7; la Demo sigue con un solo paquete (Federico, card, 1/1/2027).
- En la pregunta del tope de colores por paleta se decidió por: 128 (Federico, card, 1/1/2027).
- En la pregunta de los tamaños de la toma aérea se decidió por: sumarlos y sacar el 0,53 de las rivales en `low` y `mid`, con 37 px de mínimo para una rival (Federico, card, 1/1/2027). Lo reemplaza la elección de las tres cámaras, del mismo día: la toma aérea ya no existe y los tamaños son los de sus videos.
- En la pregunta del tamaño de la rival que se sigue se decidió por: 45 px (Federico, card, 1/1/2027).
- En la pregunta de la cámara de la carrera se decidió por: tres que se adaptan y siguen a la elegida, Seguimiento (con una toma para el teléfono parado y otra acostado) y Televisiva, sin anunciar nunca lo que viene (Federico, 1/1/2027).
- En la pregunta del corte de la Televisiva a los 10 s se decidió por: un movimiento en lugar del corte; el resto queda como en los videos (Federico, 1/1/2027).
- En la pregunta de los consejos sobre Pixi se decidió por: verificar cada uno antes de aplicarlo y decir en el PR cuáles entraron, cuáles no y por qué (Federico, vía el Manager, 1/1/2027).
- En la pregunta de la gran Larga de Peregrina se decidió por: 10.800 metros, que mantiene el «tres veces su Sprint»; los 400 y los 100 metros del final pasan a 1200 y 300 (Federico, vía el Manager, 02/01/2027).
- En la pregunta del nombre «Milla» se decidió por: dejar los cuatro nombres de distancia como están (Federico, vía el Manager, 02/01/2027).
- En la pregunta de las alturas se decidió por: no mostrar alturas en metros; se siguen diciendo por banda (Federico, vía el Manager, 02/01/2027).
- En la pregunta de los textos de Peregrina con los metros por tres se decidió por: aprobados como están en #285 (Federico, vía el Manager, 02/01/2027).
- Pendiente con Pixi ya puesto: el brief (`docs/BRIEF.md`) y `CLAUDE.md` todavía nombran a Phaser; van en un PR de documentos.

Las del creador de Falconess para probar el PvP (`apps/web/src/gm/pvp/`, en `/gm/#creador` y `/gm/#mesa`):

- En la pregunta de qué falta para el PvP se decidió por: un creador de Falconess que simule las de los jugadores, para correrlas entre ellas (Federico, vía el Manager, 26/12/2026).
- En la pregunta de cómo se arma cada una se decidió por: dos cajas negras padre elegidas a mano, stats cargadas a mano y un nombre libre (Federico, vía el Manager, 26/12/2026).
- En la pregunta de qué más medir se decidió por: sumar las pruebas por distancia, el peso de la herencia y la carrera exportada como código (Federico, vía el Manager, 26/12/2026).
- En la pregunta del merge de #238 se decidió por: Squash and merge, b961a45 (Federico, vía el Manager, 26/12/2026).

La decisión de P3 que llegó del Manager el 17/12 («Agilidad 600 hasta la final») no es la que entró. Con
los números de la rama, Federico eligió «solo ritmo» (decisión 17).

## Verificación

- Los 15 tests del anexo del informe del motor fallan sobre `2a3e6c4`, cada uno por su motivo. Los de los
  arreglos ya hechos entraron al repo con su PR.
- Cada PR lleva en su cuerpo los comandos que corrió y su resultado.
- Node es 22.24.0, el de `.nvmrc`, verificado por SHA256.

## Mapa del roadmap

El [mapa de falconess-project](https://claude.ai/artifact/MNJKDabwvNj1RKqW2jGMWN) está en
`roadmap-2026/mapas/falconess-project/`. Con
roadmap-2026#110 suma el área «Auditorías del 22/12» y pasan a verde `gacha-8` (#202) y `serv-1` (#196). Se pone al día con
cada PR.

## Próximos pasos

1. **Stats y compañeras:** los cinco PR del plan están mergeados (#241 a #246) y toda temporada nueva empieza así
   (ADR-0049); las medidas (#247) y el creador y las mesas del PvP (#248) también. Los eventos cortos
   (ADR-0051) ya tienen la regla (#250) y los diez con sus textos (#251), y salen en toda temporada nueva
   (#252). Las metas (`docs/design/metas-exigente.md`) cerraron la tanda 3 (#253). La semana 20
   de Exigente de Peregrina pasa a la Pista de saltos para emparejar sus posiciones (#255). Los
   repertorios se volvieron a medir y quedan como están (`docs/design/medida-repertorio.md`).
2. **La historia de Alcotana y Eleonora.** Los borradores del canon están en los archivos del proyecto,
   `etapa3-paso2/`. Listo cuando Federico los corrige. Con eso cierra la etapa 3.
3. **El arte:** las alas de Caracara, el sistema de capas y los bastidores (`docs/ROADMAP.md` §11).
4. **Cuánto dura una temporada repetida,** medido con una persona. Decide si la energía frena también en la
   demo.
5. **Seguridad de paquetes y CI.** Mergeados: pnpm 10.34.10 con 14 días de espera para versiones nuevas
   (#257) y las acciones de GitHub al día y fijadas por SHA (#258). La revisión semanal
   (`.github/workflows/audit.yml`) corre los lunes desde `playtest-ui`, la rama por defecto desde el
   29/12. Listo cuando la primera corrida con horario, la del lunes 4/1, salga en verde.
6. **Muchas habilidades como estrategia** ([plan](https://claude.ai/artifact/XeuzTV9UeJ9t3HymqXnoRQ), opción C):
   terminada. La v5 sin límite (#260), la técnica de la rival (#261), el repertorio amplio (#262), la pantalla que
   enciende los dos en toda temporada nueva (#263, ADR-0055) y el PvP de la GM con el repertorio amplio (#264).
7. **Mantenimiento:** la lista de `docs/ROADMAP.md` §12, cuando se toque cada parte.

## Riesgos y dudas

- **B1 y B3 siguen marcadas frágiles** en el reporte de #220; B4 y E1 ya no. El riesgo de que B3 dé rojo por
  ruido bajó de 29 a 8 %.
- **B1 puede salir en rojo sin que nada empeore** cuando un cambio vuelve a sortear las carreras: el 38 % de las
  veces. Antes de culpar al cambio, repetir esas celdas con 3200 carreras.

## Afirmaciones sin verificar

- [SIN VERIFICAR] La protección contra el doble toque en Safari y en un iPhone.
- [SIN VERIFICAR] Si una jugadora con cajas muy fuertes llega a Técnica 1026 en Exigente.
