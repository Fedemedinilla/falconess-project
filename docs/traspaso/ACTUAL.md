# Traspaso: el grindeo singleplayer, etapas 1 a 3, y la versión game master (2026-12-01)

## Objetivo

Dejar firme el grindeo singleplayer: la temporada de una Falconess principal como fábrica de cajas
negras (`docs/design/temporada-de-farmeo.md`, PR #26). El traspaso anterior, con el cambio de
rumbo del 2026-11-30, está en `docs/traspaso/2026-11-30-cambio-de-rumbo.md`.

## Estado

**Hecho, en PR abiertos** (orden de merge: #26 y #28 sueltos; después #27 → #29 → #30 → #31):

| PR  | Qué                                                                                                                                                                    |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #26 | `docs/design/temporada-de-farmeo.md`: el diseño, con la investigación de Umamusume                                                                                     |
| #27 | Etapa 1 (ADR-0019): metas dentro de la especialidad, la Nemesis en las tres temporadas, las escenas de la Larga de Peregrina fuera de la temporada (`inSeason: false`) |
| #28 | Arreglos de la repetición en teléfono y tableta (huecos del PR #21)                                                                                                    |
| #29 | Etapa 2 (ADR-0020): cajas con suerte en todos los factores, abuelas a la mitad, descuento de habilidades, la única heredada se aprende, 2 cargas                       |
| #30 | La versión game master (`…/gm/`): energía y cajas a medida; la energía como el TP de Umamusume                                                                         |
| #31 | Etapa 3: la recomendación del rango 1200, medida                                                                                                                       |

Cada PR tiene su barra en el cuerpo. #29, #30 y #31 salen de ramas anteriores a los arreglos de #27
y #28: sus e2e muestran dos fallas que esos PR ya arreglan.

**En curso:** nada.

**No empezado (necesita al dueño):**
- **La economía:**
  - plumas plateadas por nota y por desarmar una caja;
  - el inventario lleno, con gastar, desarmar o romper;
  - de dónde salen las botellas (misiones, logros).
- **Los eventos de temporada** en pausa (`docs/design/eventos-en-pausa.md`): son la variedad de la
  repetición.
- **La Falconess random y su temporada:** el siguiente documento de diseño.

## Decisiones tomadas en esta sesión

Del dueño:
1. **Peregrina:** una milla antes de la final, y la final en el Sprint. **Cernícala:** la final de
   Exigente en una Media. Distinta de su especialidad sí, contraria no (ninguna meta en una
   distancia con C).
2. **La Nemesis en las tres temporadas.** «Nemesis» solo en el código; en el juego, «Gerifalte».
3. **Las escenas de la Larga de Peregrina:** al modo historia, fuera de la temporada.
4. **La única heredada se aprende en el taller.** Las habilidades de una caja dan descuento.
5. **Rangos 900 y 1200,** con recomendación en vez de bloqueo.
6. **Una versión game master aparte** para probar ítems y consumibles.

Mías, medidas y escritas en los ADR:
- **Nemesis en Normal:** 950 / 500 ‰.
- **Nemesis en la final de Exigente de Peregrina:** 950 / 900 ‰. Es la palanca que la deja en E1 ≈ 80 %; el campo no la movía.
- **Final de Cernícala:** `fieldPm` 1050.
- **Números de las cajas:** chance de quedarse cada habilidad, chance de la única, estrellas por nota, abuelas a la mitad, 10 % de descuento por estrella (hasta 50 %), única a 200 puntos.
- **La energía solo frena en la versión GM;** la demo normal no cambia hasta que haya de dónde ganar botellas.

## Verificación

- `pnpm balance:barandas`, v3a y v3b:
  - **E1:** 78,6–80,9 % para las tres (antes Peregrina 64,2–64,9 %);
  - **B4:** 78,2–84,0 %;
  - **B8:** 0 bytes;
  - **B7:** falla como siempre (issue #14).

  Iguales con y sin la etapa 2.
- **Recomendación del rango 1200** (jugadora atenta, 400 temporadas): ver el PR #31.
- **PR #28:** e2e completo, 272 pasan y 0 fallan. Con 8 lazos de CPU ocupados, sus tests 25 de 25.

## Próximos pasos

1. Mergear en el orden de arriba.
2. Las decisiones de economía (plumas por nota y por desarmar, el inventario lleno, las botellas).
   Listo con un documento aprobado.
3. Medir cuánto dura una temporada en Rápido y en Directo, jugada por una persona. De ahí sale el
   ritmo real de la energía.
4. El documento de la Falconess random.

## Riesgos y dudas abiertas

- **La lista de tests inestables no era toda inestabilidad.** mobile-season:292 fallaba por una
  regla que cambió; mobile-speed:42 y :70, por huecos reales del PR #21. Ante una falla «conocida»,
  probarla sola antes de descartarla.
- **A nivel de la jugadora atenta, Peregrina pasa Exigente mucho más que Caracara** (47 % contra
  15 % sin cajas). Al nivel del dueño están parejas.
- **La energía vive en el navegador:** se puede adelantar el reloj. El aviso push necesita servidor.

## Afirmaciones sin verificar

- [SIN VERIFICAR] Cuánto vale farmear una caja buena: se mide cuando exista la temporada de una
  random, que es la que la usa.
- [SIN VERIFICAR] El ritmo de 1 punto cada 10 minutos, hasta medir la duración real de una
  temporada.
