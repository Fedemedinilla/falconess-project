# Traspaso: auditorías del motor y de la web, y metas v5 de Alcotana y Eleonora (2026-12-22)

Sigue a `docs/traspaso/2026-12-19-f10-p3-b7.md`. Entre los dos se activó la v5 (#193) y se hizo casi toda
la etapa 3 (#198 a #206); el detalle de esos PR está en `docs/ROADMAP.md`.

Se escribió sobre `playtest-ui` en `2a3e6c4`, con la CI de ese commit en verde. Solo cambia documentación.

## Objetivo

Cerrar lo que se pueda del proyecto y dejar el resto para mantenimiento. Esta noche: auditar el motor, la
web y la cuenta, arreglar lo que no necesita decisión y dejar en tarjetas lo que sí.

## Estado

**En PR, sin mergear.** Todos salen de `playtest-ui`, no comparten archivos y se pueden mergear en cualquier
orden. El recomendado es el de la tabla.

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
| 10    | este | Los dos informes, el ROADMAP y este traspaso                              |           |

**Informes:** `docs/auditorias/2026-12-22-motor.md` y `docs/auditorias/2026-12-22-web.md`.

**No empezado:** los pasos A1 a A6 de `docs/ROADMAP.md` §12. Federico ya decidió los que lo necesitaban; ahora
esperan el merge de #207 a #216.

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

La decisión de P3 que llegó del Manager el 17/12 («Agilidad 600 hasta la final») no es la que entró. Con
los números de la rama, Federico eligió «solo ritmo» (decisión 17).

## Verificación

- Los 15 tests del anexo del informe del motor fallan sobre `2a3e6c4`, cada uno por su motivo.
- Cada PR lleva en su cuerpo los comandos que corrió y su resultado.
- Node es 22.24.0, el de `.nvmrc`, verificado por SHA256.

## Mapa del roadmap

El [mapa de falconess-project](https://claude.ai/artifact/MNJKDabwvNj1RKqW2jGMWN) está en
`roadmap-2026/mapas/falconess-project/`. Con
roadmap-2026#110 suma el área «Auditorías del 22/12» (siete pasos en violeta, cuatro en amarillo y dos en
azul), y pasan a verde `gacha-8` (#202) y `serv-1` (#196).

## Próximos pasos

1. **Mergear #207 a #215 y este PR.** Listo cuando la CI de `playtest-ui` queda en verde con todos.
2. **A1, el crecimiento de Eleonora solo en la v5.** Listo cuando B8 da 0 bytes en la v1 a la v4 y
   Eleonora vuelve a quedar cerca de 80 % en Normal.
3. **A4, el margen de B3, B4 y E1.** Listo cuando las tres pasan sin ser frágiles, con su reporte.
4. **A2 y A3, los arreglos chicos del motor y el esquema.** Listo cuando sus tests del anexo pasan a verde.
5. **A5 y A6, `/gm/` con su cuenta y el panel «Por qué».** Listo cuando «Borrar todo» en `/gm/` no toca la
   demo y la energía del panel cierra.
6. **La historia de Alcotana y Eleonora.** Los borradores del canon están en los archivos del proyecto,
   `etapa3-paso2/`. Listo cuando Federico los corrige.

## Riesgos y dudas

- **B1 y B3 pueden salir en rojo sin que nada empeore** cuando un cambio vuelve a sortear las carreras: 38 %
  y 30 % de las veces. Antes de culpar al cambio, repetir esas celdas con 3200 carreras.
- **#213 y #214 se midieron por separado.** B8 no mira las metas de la v5, así que no deberían pisarse; la
  barandas de `playtest-ui` después de los dos merges lo confirma.
- **No usar `vite --host`** hasta mergear #207.

## Afirmaciones sin verificar

- [SIN VERIFICAR] La protección contra el doble toque en Safari y en un iPhone.
- [SIN VERIFICAR] Si una jugadora con cajas muy fuertes llega a Técnica 1026 en Exigente.
