# ADR-0024 · Pilar 1: atractivas, adultas y nunca sexualizadas

- **Estado:** aceptada por el dueño (2026-12-02: «Los personajes deben ser MÁS atractivos… no deben
  estar sexualizados, pero un poco de fanservice tiene que haber»; eligió el nivel 2 de las tres
  pruebas de Peregrina).
- **Alcance:** el pilar 1 de `docs/BRIEF.md` y el arte de personajes (`docs/design/prompts-arte.md`).
  No toca la simulación, el contenido ni el balance.
- **Reemplaza:** el pilar «Waifu-factible» de BRIEF y las exclusiones de
  `docs/design/prompts-arte-provisional.md` (sin escote, sin ombligo, sin traje ceñido).

## Contexto

Los testers dijeron que los personajes no eran atractivos. Las exclusiones del arte provisional
dejaban a las corredoras sobrias, y el estilo salía occidental. El dueño pidió más atractivo y algo
de fanservice, sin sexualizarlas, y un estilo anime japonés.

## Decisión

1. **El pilar 1 pasa a decir:** «Atractivas, adultas y nunca sexualizadas: elenco de Falconess
   adultas de 20 a 30 años basadas en especies reales de rapaces, con diseño atractivo y un
   fanservice leve que sale de la ropa deportiva. Nunca desnudez, lencería, poses insinuantes,
   encuadres al busto o la cadera, ni rasgos que las hagan parecer menores. El arte de personajes es
   escaso y caro; el arte de alas es modular y barato».
2. **Cada Falconess tiene su propio cuerpo y su propio escote,** con un techo común. La contextura y
   el busto salen de su rol en la carrera; el escote, de su personalidad (dueño, 2026-12-02). El
   techo: nunca más abajo de la mitad del esternón, nunca un escote profundo. (La prohibición de una abertura en el escote se sacó el 2026-12-04, a pedido del dueño.)
3. **El estilo es anime japonés** de gacha para celular, y lo fija el sistema de prompts v7.2
   (`docs/design/prompts-arte.md`).

## Consecuencias

- Las SR y toda Falconess nueva se diseñan con la misma plantilla de ficha. Su contextura y su
  escote se deciden por su rol y su personalidad, dentro del techo.
- El arte provisional anterior queda como historia.
- [A CONFIRMAR] La clasificación por edad en las tiendas sale de este techo y de la gacha. Se revisa
  antes de publicar la app (`docs/design/economia-roadmap.md`, decisión D4).
