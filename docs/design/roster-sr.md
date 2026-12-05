# Las 7 Falconess SR (propuesta)

> **Histórico.** ADR-0026 (2026-12-05) reemplazó las dos rarezas: no hay SR, todas las Falconess
> son de una sola categoría y las copias dan solo cosméticos. Este documento queda como registro de
> la propuesta; sus fichas y personajes siguen sirviendo, sus reglas de SR y sus números no.
- **Estado:** propuesta para el dueño (2026-12-02). Nombres, roles, letras y fichas, todo a corregir.
- **Base:**
  - ADR-0022 (gacha, SSR y SR);
  - `docs/design/prompts-arte.md` (sistema de arte v7.4, PR #45);
  - `docs/world.md`;
  - `docs/design/biblia-escritura.md` y `docs/design/investigacion-personajes.md`, leídas enteras
    antes de escribir.
- **Qué son las SR** (dueño, 2026-12-02):
  - la base de los jugadores casuales y gratis;
  - buenas de usar y sólidas, pero siempre por debajo de las SSR;
  - sin habilidad única y sin modo historia;
  - se juntan con facilidad y sirven para mezclar linajes con las SSR (herencia sin parientes
    directos).

## 1. La investigación

### Lo que busqué en la web (2026-12-02)

Cinco búsquedas:
1. los arquetipos del anime (dere y genki);
2. los clichés criticados en personajes femeninos;
3. el diseño de personajes de Umamusume;
4. legibilidad de silueta y color en el gacha;
5. el «gap moe».

No encontré estudios de Cygames sobre Umamusume: lo específico de Umamusume sale de prensa y de
comunidad. Las fuentes están al final.

### Lo que dice

- **Los arquetipos son puntos de partida, no personajes.** Tsundere, kuudere, dandere y genki son
  códigos que el público reconoce al instante (Kotaku, CBR, Wikipedia). Un estudio sobre datos de
  MyAnimeList (arXiv 2604.05507) encuentra dos cosas:
  - lo visual predice mejor el atractivo que la personalidad;
  - el público prefiere los personajes menos convencionales dentro de esos códigos.

  Usarlos como base y sumarles algo propio es lo mismo que dice Blue Archive en nuestra propia
  investigación («personalidad claramente codificada más individualidad»,
  `investigacion-personajes.md` §10).
- **Gap moe:** la gracia está en el contraste entre lo que se espera y lo que el personaje es
  (Pixiv, Japanese with Anime). Una grieta demasiado grande desarma al personaje: tiene que haber un
  eje sólido. Coincide con la regla «una sola grieta, con raíz» (`investigacion-personajes.md`
  reglas 3 y 4).
- **Umamusume:** el animal real arma al personaje. Sus datos, su historia y su forma de correr dan
  la personalidad (Number, Bunshun), y los fans valoran que cada una sea distinta en aspecto y
  carácter. Las críticas apuntan a las que son «demasiado básicas».
- **Diseño de gacha:** silueta y color tienen que leerse al instante, incluso chicos o en grises
  (guías de diseño de juego). El vestuario y el color comunican el rol.
- **Críticas a evitar:**
  - el diseño que solo sirve a la mirada masculina;
  - los bustos exagerados;
  - la «chica fuerte» cuyo único rasgo es la fuerza;
  - los personajes etiqueta (The Mary Sue, Feminism in India, CBR).

  Nuestra biblia agrega la prueba anti-kawaii (Tema 8), que prohíbe tapar un rasgo con ternura.

### Qué sí y qué no

| Sí                                                                                                        | No                                                                              |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Partir de un arquetipo reconocible y torcerlo con una sola grieta que nazca de su pasado o de sus valores | El arquetipo puro (la tsundere de manual, la fría y perfecta, la tímida tierna) |
| Sacar la conducta del ave real: cómo caza, cómo vive, cómo migra                                          | El ave como disfraz, o explicada con un discurso de documental                  |
| Que cada una sea distinta de su SSR en silueta, color y carácter                                          | La SR como copia barata de su SSR: otro color con la misma persona              |
| Que el rasgo cueste algo, dé algo y decida algo en la carrera                                             | El rasgo como chiste, o tapado con ternura                                      |
| Cuerpo según el rol y escote según la personalidad, bajo el techo (ADR-0024)                              | El mismo cuerpo para todas, o el busto como rasgo de personalidad               |
| Adultas siempre, con un deseo propio que existe sin el jugador                                            | El romance obligatorio o la chica que solo vive para el entrenador              |

## 2. El roster

Siete aves reales, ninguna repetida con las SSR ni con las rivales que ya existen (Gerifalte,
Milana, Esmerejona, Aguilucha).
- **Tres son espejo de una SSR:** mismo rol, menos poder y otra persona.
- **Cuatro cubren combinaciones de posición y distancia que las SSR no tienen.** Es lo que les da
  valor para mezclar cajas.

Las cinco escuderías fundadoras quedan con al menos una corredora. Hoy Steinhaus y Lumière no tienen
ninguna.

| SR       | Ave                | Escudería | Posición | Distancias (propuesta) | Espejo de                     |
| -------- | ------------------ | --------- | -------- | ---------------------- | ----------------------------- |
| Lanaria  | halcón lanario     | Kōryū     | Remate   | Sprint A · Milla B     | Peregrina                     |
| Primilla | cernícalo primilla | Altair    | Acecho   | Media A · Milla B      | Cernícala                     |
| Chimanga | chimango           | Boneyard  | Pelotón  | Larga A · Media B      | Caracara                      |
| Alcotana | alcotán            | Steinhaus | Punta    | Sprint A · Milla A     | (nueva: la Punta veloz)       |
| Azora    | azor               | Steinhaus | Remate   | Media A · Milla B      | (nueva: Remate de media)      |
| Eleonora | halcón de Eleonor  | Lumière   | Punta    | Larga A · Media B      | (nueva: la escapada de fondo) |
| Mixta    | gavilán mixto      | Lumière   | Pelotón  | Milla A · Media A      | (nueva: Pelotón de milla)     |

**Por qué son menos que una SSR:** no tienen habilidad única (su caja nunca trae ese factor) y su
nivel máximo da como mucho el 90 % del crecimiento de una SSR (ADR-0022). Además, cada espejo tiene
una letra A menos que su SSR: Lanaria tiene Milla B donde Peregrina tiene A. Las letras son
propuesta y se miden con las barandas antes de entrar al contenido.

**Los nombres:** siguen la convención de las SSR (el nombre del ave en femenino). El dueño quería
nombres compuestos, como en Umamusume (`docs/handoff/generador-de-nombres.md`); si se adoptan, se
renombran todas juntas, SSR incluidas.

## 3. Las siete

**Palabras clave de personalidad** (dueño, 2026-12-02): cinco adjetivos por corredora.
- Los de castellano van en su carta y su presentación.
- Los de inglés van en la ficha de Gemini (_Personality keywords_).
- Ninguna repite el primer adjetivo con otra Falconess, SSR incluidas.
- El último es el de su grieta.
- La regla y las tres SSR están en `docs/design/prompts-arte.md`, «Palabras clave de personalidad».

| SR       | Para el jugador                                                 | Para Gemini                                                         |
| -------- | --------------------------------------------------------------- | ------------------------------------------------------------------- |
| Lanaria  | formal, perfeccionista, educada, rígida, supersticiosa          | formal, perfectionist, polite, rigid, superstitious                 |
| Primilla | parlanchina, sociable, enérgica, leal, nerviosa                 | chatty, sociable, energetic, loyal, nervous                         |
| Chimanga | sarcástica, pícara, desconfiada, ingeniosa, generosa en secreto | sarcastic, mischievous, distrustful, resourceful, secretly generous |
| Alcotana | impaciente, temeraria, directa, inquieta, tomboy                | impatient, reckless, blunt, restless, tomboyish                     |
| Azora    | tímida, callada, literal, paciente, de aspecto intimidante      | shy, quiet, literal, patient, intimidating-looking                  |
| Eleonora | elegante, refinada, segura, orgullosa, humilde en secreto       | elegant, refined, self-assured, proud, secretly humble              |
| Mixta    | madura, protectora, confiable, cálida, terca                    | mature, protective, dependable, warm, stubborn                      |

**Altura** (dueño, 2026-12-02): sale del tamaño del ave y del rol, de 154 a 182 cm. Las bajas tienen
proporciones y cara de adulta (ADR-0024). La regla está en `docs/design/prompts-arte.md`, «Altura»,
con las tres SSR (Peregrina 168, Cernícala 162 y Caracara 176).

| SR       | Altura | Cabezas | Por qué                                                |
| -------- | ------ | ------- | ------------------------------------------------------ |
| Primilla | 154 cm | 7       | la más baja: el primilla es el cernícalo más chico     |
| Alcotana | 158 cm | 7       | velocista liviana; el alcotán es un halcón chico       |
| Chimanga | 160 cm | 7       | compacta y fibrosa, como el chimango                   |
| Lanaria  | 170 cm | 7,5     | un poco más alta que Peregrina; la postura la agranda  |
| Mixta    | 174 cm | 8       | alta y firme, la hermana mayor                         |
| Eleonora | 178 cm | 8,5     | muy alta y de piernas larguísimas, silueta de pasarela |
| Azora    | 182 cm | 8,5     | la más alta: el azor es la rapaz más grande del roster |

**Ojos y lenguaje corporal** (2026-12-02): cada ficha suma _Eye shape_ y _Body language_, la
personalidad traducida a lo que Gemini dibuja (`docs/design/prompts-arte.md`, «Ojos y lenguaje
corporal»).

Formato de cada una:
- **Palabras clave:** los cinco adjetivos para el jugador.
- **Brief:** quién es en una línea, su deseo, su grieta y de qué ave sale.
- **En pista:** cómo el carácter decide su forma de correr.
- **Frente a su SSR o al elenco:** qué la hace distinta.
- **Cuerpo y escote:** por qué, según la regla de ADR-0024.
- **Ficha:** para Gemini, con el bloque A v7.4 de `docs/design/prompts-arte.md`.

### 3.1 Lanaria · halcón lanario · Kōryū · Remate · Sprint

- **Palabras clave:** formal, perfeccionista, educada, rígida, supersticiosa.
- **Brief:** la compañera de entrenamiento de Peregrina en Kōryū. Formal, prolija, cumple cada
  procedimiento al pie de la letra.
- **Deseo visible:** ganarle a Peregrina una vez, en la pista de casa.
- **Deseo oculto:** encontrar una picada propia, porque la que usa la aprendió mirándola.
- **Grieta:** tan ordenada en todo, menos en una cosa: antes de cada carrera hace un ritual de
  cábala que no puede explicar.
- **Del ave:** el lanario caza en pareja y persigue en vuelo más que en picada pura. Es el halcón
  «parecido al peregrino, pero no tanto».
- **En pista:** ataca un poco antes que Peregrina, porque calcula y no se arriesga. A veces le
  sobra, a veces le falta.
- **Frente a Peregrina:** Peregrina es canchera e instintiva; Lanaria, ceremoniosa y metódica.
  Rivalidad sin rencor (`investigacion-personajes.md` §4.2).
- **Cuerpo y escote:** velocista, liviana y de poco busto. Prolija: cuello cerrado hasta arriba.

```text
CHARACTER: LANARIA, a lanner-falcon racer. Formal, meticulous, composed and secretly superstitious; a
sprinter who strikes from behind.
Personality keywords: formal, perfectionist, polite, rigid, superstitious; they show in her expression,
posture and body language.
Eye shape: neat, almond-shaped, slightly upturned eyes with a polite, controlled gaze.
Body language: upright and stiff, squared shoulders, chin level, elbows close to her body, hands neat;
nothing about her is casual or relaxed.
Height: 170 cm, about 7.5 heads tall: slightly tall, with an upright posture that makes her look taller.
Build: a lean sprinter's build: light and streamlined, a small bust, narrow hips and long slender legs;
upright, perfect posture.
Neckline: neat and formal: the zip is fully closed up to her throat and the high collar is fastened; no
collarbones and no cleavage show.
Hair: long straight cream-blonde hair with a warm rufous-orange crown on top of her head, tied in a single
tidy braid that falls over her right shoulder; a straight fringe.
Eyes: both eyes dark amber-brown (#9A5B1E) with gold highlights.
Face markings: one thin dark charcoal vertical stripe under each eye, finer and shorter than a peregrine's
mark.
Skin: fair, warm skin tone.
Bodysuit: deep crimson (#9E2A2B) with thin gold (#F1C40F) piping along the seams of the arms and legs; dark
grey (#3A3F44) knee pads; a black racing belt with a gold buckle.
Outer layer: a long-sleeved crimson racing jacket worn closed and neatly zipped to the chest, with a gold
Kōryū-style mandarin collar.
Signature pieces: a small red-and-white paper charm with a tassel tied to her left wrist; a gold armband
on her right upper arm; a pair of thin dark goggles hanging around her neck.
Gloves and boots: crimson fingerless gloves; tall crimson racing boots with gold trim.
Wings: narrow, swept-back angular plates like a fighter jet's wings, slimmer than a peregrine's, crimson
with gold edges; yellow seam lights.
Prop: a crimson full-face racing helmet with a single gold stripe, held upright against her chest with both
hands, like a ceremony.
Pose: standing with perfect posture, her heels together and one knee slightly bent, her body turned a
little to the side.
Expression: a calm, polite, faint smile that hides a determined look; she looks at the viewer.
```

### 3.2 Primilla · cernícalo primilla · Altair · Acecho · Media

- **Palabras clave:** parlanchina, sociable, enérgica, leal, nerviosa.
- **Brief:** la más sociable de Altair. Habla sin parar, organiza las salidas del equipo y conoce
  a todas las mecánicas por el nombre.
- **Deseo visible:** que Altair gane el campeonato por equipos.
- **Deseo oculto:** que la tomen en serio como estratega y no solo como «la simpática».
- **Grieta:** la charla constante es cómo maneja los nervios. En carrera, en cambio, queda en
  silencio total (Tema 8: se muestra con conducta, no se nombra).
- **Del ave:** el primilla es colonial y gregario, caza en grupo y vuelve cada año a la misma
  colonia.
- **En pista:** lee al pelotón y se mueve cuando ve un hueco. Cernícala lo calcula de antemano;
  Primilla lo improvisa.
- **Frente a Cernícala:** la misma escudería y la misma posición, pero Cernícala es calma y
  solitaria, y Primilla, ruidosa y de grupo.
- **Cuerpo y escote:** de media, compacta y más baja, con busto moderado. Casual: el cierre a la
  clavícula.

```text
CHARACTER: PRIMILLA, a lesser-kestrel racer. Chatty, sociable, quick-witted and team-minded; a mid-distance
racer who reads the pack.
Personality keywords: chatty, sociable, energetic, loyal, nervous; they show in her expression, posture
and body language.
Eye shape: big, round, sparkling eyes that look lively and curious.
Body language: bouncy and open, leaning toward people, wide gestures, mouth caught mid-word; she is never
still.
Height: 154 cm, about 7 heads tall: petite, the shortest racer, with fully adult proportions and a mature
face, never childlike.
Build: compact and athletic, a little shorter than most racers, a moderate bust, a slim waist and quick,
springy legs.
Neckline: casual: the zip is open just to the collarbone, her collarbones showing, with no cleavage.
Hair: a short wavy bob in soft blue-grey with warm rufous-orange tips, and a small side ponytail tied with a
cyan band.
Eyes: both eyes bright cyan-blue (#3FB8E0) with white highlights, never brown.
Face markings: one short thin dark vertical stripe under each eye, softer than a kestrel's full pattern.
Skin: light, warm-peach skin tone.
Bodysuit: deep navy (#1B2A49) with wide cyan (#2EC4F1) side panels and small white (#E8EEF2) diamond
patterns on the shoulders; a navy harness belt with cyan clips.
Outer layer: an oversized cropped white racing hoodie with cyan trim, worn open, the hood down.
Signature pieces: a small cyan earpiece in her left ear; a row of colorful enamel team pins on the hoodie;
a lanyard with a tiny walkie-talkie clipped to her belt.
Gloves and boots: white fingerless gloves; navy high-top racing boots with cyan laces and white armor
plates.
Wings: short, rounded, gently curved plates like a small glider's wings, navy with white tips; cyan seam
lights.
Prop: none in her hands.
Pose: mid-wave, her right hand raised high in a big wave toward someone off to the side, her weight on one
leg and the other foot kicked up behind her.
Expression: a wide, open, talkative smile, mouth slightly open as if calling a name; she glances at the
viewer.
```

### 3.3 Chimanga · chimango · Boneyard · Pelotón · Larga

- **Palabras clave:** sarcástica, pícara, desconfiada, ingeniosa, generosa en secreto.
- **Brief:** la desarmadora de Boneyard. Cínica, regatea cada pieza y se ríe de las escuderías
  ricas.
- **Deseo visible:** terminar entre las cinco primeras de la Larga con alas armadas por ella.
- **Deseo oculto:** que Boneyard deje de ser «la escudería de los restos».
- **Grieta:** habla como si nada le importara, pero arregla gratis las alas de cualquiera que se
  quede sin repuesto, rivales incluidas, y no deja que se lo agradezcan.
- **Del ave:** el chimango es oportunista y urbano, se adapta a todo y aprovecha lo que otros
  dejan.
- **En pista:** va metida en el pelotón y aprovecha el rebufo y los errores ajenos. Gasta poco y
  llega entera.
- **Frente a Caracara:** las dos de Boneyard, Pelotón y Larga. Caracara es aventurera y luminosa;
  Chimanga, callejera y burlona.
- **Cuerpo y escote:** fondista, fibrosa y fuerte, pero más chica y menos plena que Caracara.
  Despreocupada: el cierre abierto, pero menos que Caracara.

```text
CHARACTER: CHIMANGA, a chimango-caracara racer. Sarcastic, street-smart, resourceful and secretly generous;
a long-distance racer who rides the pack.
Personality keywords: sarcastic, mischievous, distrustful, resourceful, secretly generous; they show in
her expression, posture and body language.
Eye shape: narrow, half-lidded, upturned eyes with a skeptical, sizing-you-up look.
Body language: slouched and lazy, weight dropped on one hip, one eyebrow cocked, arms loose; she looks
unimpressed on purpose.
Height: 160 cm, about 7 heads tall: short and compact, wiry rather than small.
Build: wiry and tough: lean muscle, defined arms and strong legs, a moderate bust, smaller and less curvy
than a full endurance build.
Neckline: careless: the zip is open a little below the collarbone, showing a small, modest hint of
cleavage.
Hair: a shaggy, messy brown wolf-cut with sandy-blonde streaks, shoulder-length at the back, strands falling
over one eye.
Eyes: both eyes sharp honey-yellow (#D4A017) with bright highlights.
Face markings: a thin pale cream line above each eye like a bird's eyebrow, and a small dark smudge of
grease on one cheek.
Skin: olive, warm medium skin tone.
Bodysuit: rust-brown (#8B4513) with olive-green (#6B7B3A) side panels and mismatched patched sections in
sand color; a tool harness with many small pockets across her hips.
Outer layer: a sleeveless olive work vest full of pockets, worn open.
Signature pieces: a welding visor pushed up on her head; a necklace made of a few small metal washers on a
cord; a rolled bandana tied around her upper arm.
Gloves and boots: cut-off work gloves with metal knuckle plates; scuffed brown work boots with steel caps.
Wings: plates built from salvaged metal of different shades, bolted and patched, rust-brown and olive,
slightly asymmetric in their patches but symmetric in shape; warm orange (#E67E22) seam lights.
Prop: a big adjustable wrench resting on her shoulder.
Pose: leaning her weight on one hip, the wrench on her shoulder, her free hand on her hip; one foot crossed
lazily in front of the other.
Expression: a crooked, mocking half-smile with one eye narrowed; she looks at the viewer.
```

### 3.4 Alcotana · alcotán · Steinhaus · Punta · Sprint y Milla

- **Palabras clave:** impaciente, temeraria, directa, inquieta, tomboy.
- **Brief:** la que larga primero y pregunta después. Impaciente, directa y adicta a la
  aceleración.
- **Deseo visible:** liderar una carrera de punta a punta sin que nadie la pase.
- **Deseo oculto:** demostrar que en Steinhaus, la escudería de la ingeniería pesada, también cabe
  alguien rápida y liviana.
- **Grieta:** no puede esperar nada (la fila del comedor la saca de quicio), pero antes de cada
  largada repasa en voz baja una lista de pasos escrita en el guante. Es su estrategia propia
  (Tema 8).
- **Del ave:** el alcotán caza vencejos y libélulas en pleno vuelo; es de los halcones más ágiles.
  Tiene el pecho barrado y los «pantalones» rojizos en las patas.
- **En pista:** sale a la punta desde la largada y se defiende. Si la alcanzan antes de la final,
  pierde.
- **Frente al elenco:** ninguna SSR corre de Punta, y Alcotana abre esa posición para las mezclas.
- **Cuerpo y escote:** velocista, liviana y de poco busto. Deportiva: el cierre a la clavícula.

```text
CHARACTER: ALCOTANA, a Eurasian-hobby racer. Impatient, blunt, restless and fearless; a front-running
sprinter.
Personality keywords: impatient, reckless, blunt, restless, tomboyish; they show in her expression,
posture and body language.
Eye shape: sharp, narrow, upturned eyes (tsurime) with a fierce, impatient focus.
Body language: coiled and restless, leaning forward on the balls of her feet as if about to bolt, tense
shoulders; all forward motion.
Height: 158 cm, about 7 heads tall: short and light, all legs and energy, with adult proportions.
Build: a light, wiry sprinter's build: narrow shoulders, a small bust, a flat stomach and long, quick legs;
always looks ready to bolt.
Neckline: sporty: the zip is open just to the collarbone, with no cleavage.
Hair: a short dark slate-grey pixie cut with an undercut on one side, the long side swept forward over her
forehead.
Eyes: both eyes vivid orange-red (#E2552D) with bright highlights.
Face markings: one bold dark charcoal stripe under each eye, slanted down, and white cheeks.
Skin: pale, cool skin tone.
Bodysuit: steel slate (#4A5A6A) with thin silver (#C8D0D8) horizontal bars across the chest like a hobby's
streaked breast, and rufous-orange (#C1502E) panels on the thighs like a hobby's red "trousers"; a silver
harness belt.
Outer layer: a short, sleeveless silver racing vest with Steinhaus-style industrial bolts at the shoulders,
worn open.
Signature pieces: a checklist written in marker on the back of her left glove; a single silver earring
shaped like a dragonfly; a stopwatch on a short chain clipped to her vest.
Gloves and boots: slate fingerless gloves; light slate racing boots with silver toe caps.
Wings: short, thick, angular plates with visible industrial bolts, like heavy engineered blades, slate with
silver edges; orange (#E67E22) seam lights.
Prop: none in her hands.
Pose: leaning forward on her front foot as if about to sprint, knees bent, one hand pointing straight
ahead past the viewer, the other arm back.
Expression: a fierce, impatient grin, eyebrows down, eager to go; she looks at the viewer.
```

### 3.5 Azora · azor · Steinhaus · Remate · Media

- **Palabras clave:** tímida, callada, literal, paciente, de aspecto intimidante.
- **Brief:** la callada de Steinhaus. Su mirada intimida, pero en realidad es literal, paciente y
  amable.
- **Deseo visible:** ganar una Media desde el fondo.
- **Deseo oculto:** que dejen de tenerle miedo por su cara.
- **Grieta:** parece amenazante (ojos rojizos y ceño serio) y su pasión es cuidar un vivero en el
  hangar. Nace de su pasado: creció en una reserva de bosque (gap moe con raíz, no pegado).
- **Del ave:** el azor caza al acecho en el bosque, entre los árboles, con arrancadas cortas y
  potentes. De adulto tiene los ojos rojo anaranjados, una ceja blanca y el pecho barrado.
- **En pista:** guarda todo y remata con una arrancada brutal en el último tramo. Si la final es
  larga, no llega.
- **Frente al elenco:** ninguna SSR remata en la Media. Y Azora no es «la fría perfecta»: es
  tímida para hablar, no para competir.
- **Cuerpo y escote:** de media y de remate, alta y atlética, con piernas potentes y busto
  moderado. Reservada: el cuello cerrado.

```text
CHARACTER: AZORA, a northern-goshawk racer. Quiet, literal, patient and gentle behind an intimidating look;
a mid-distance closer.
Personality keywords: shy, quiet, literal, patient, intimidating-looking; they show in her expression,
posture and body language.
Eye shape: sharp, upturned eyes that look intimidating, softened by gentle, slightly lowered lids.
Body language: tall but withdrawn, shoulders curved slightly inward, head a little lowered, looking up
from under her fringe, hands close to her chest; she takes up less space than her height.
Height: 182 cm, about 8.5 heads tall: the tallest racer, broad-shouldered; she towers over the others.
Build: tall and athletic, with strong shoulders, powerful thighs and calves built for a late burst, and a
moderate bust.
Neckline: reserved: the zip is fully closed up to her throat and a high collar covers her neck; no
collarbones and no cleavage show.
Hair: long straight ash-grey hair down to her waist, with a clean white streak running above each eye like
a goshawk's white eyebrow; a few strands fall over her face.
Eyes: both eyes deep orange-red (#C4381F) with bright highlights; a serious gaze.
Face markings: none besides the white streaks in her hair; a clean face.
Skin: very fair, cool skin tone.
Bodysuit: dark steel grey (#3E4A56) with fine silver (#C8D0D8) horizontal barring across the chest and
stomach like a goshawk's breast; a heavy grey harness belt with silver buckles.
Outer layer: a long, knee-length dark grey hooded racing coat worn open, its hem flowing behind her.
Signature pieces: a small potted green seedling held carefully in her left hand; a leather sheath on her
thigh holding a small garden trowel; a thin silver chain at her wrist.
Gloves and boots: dark grey full-finger gloves; tall dark grey racing boots with silver armor plates.
Wings: broad, rounded, heavy plates with industrial bolts, like armored panels, dark grey with silver
edges; deep red (#B03020) seam lights.
Prop: the potted seedling (see signature pieces).
Pose: standing still with her weight on one leg, holding the seedling close in front of her chest with
both hands, her shoulders slightly hunched as if shy.
Expression: a serious, intense look softened by a small, shy smile at the corner of her mouth; she looks at
the viewer.
```

### 3.6 Eleonora · halcón de Eleonor · Lumière · Punta · Larga

- **Palabras clave:** elegante, refinada, segura, orgullosa, humilde en secreto.
- **Brief:** la elegante de Lumière. Modales impecables, postura de pasarela y una calma que
  parece de familia rica.
- **Deseo visible:** liderar una Larga de principio a fin.
- **Deseo oculto:** que nadie descubra que viene de una isla de pescadores y que aprendió los
  modales sola, mirando.
- **Grieta:** refinada en todo, excepto cuando se arremanga: ata sus alas con nudos de marinera y
  come como en el puerto.
- **Del ave:** el halcón de Eleonor cría en acantilados de islas, en colonias, y migra miles de
  kilómetros. Tiene una forma oscura y otra clara.
- **En pista:** la escapada de fondo. Sale adelante y administra el ritmo sola durante kilómetros.
  Sobre el final la alcanzan las remates.
- **Frente al elenco:** el arquetipo de la «ojou-sama» (la niña rica), torcido: es elegante porque
  se lo ganó, no porque nació así.
- **Cuerpo y escote:** fondista y alta, de piernas largas, con busto moderado a pleno. Elegante y
  segura: el cierre abierto en V hasta el pecho, sin pasar del techo.

```text
CHARACTER: ELEONORA, an Eleonora's-falcon racer. Elegant, poised, self-made and secretly down-to-earth; a
front-running distance racer.
Personality keywords: elegant, refined, self-assured, proud, secretly humble; they show in her expression,
posture and body language.
Eye shape: long, elegant almond eyes with long lashes and calm, half-lidded poise.
Body language: poised like a fashion model, long neck, chin slightly raised, relaxed open shoulders, soft
graceful wrists; serene and self-assured.
Height: 178 cm, about 8.5 heads tall: very tall, with very long legs and a model's silhouette.
Build: tall and long-legged with a refined, elegant posture, a slim waist and a moderately full bust; an
endurance runner's long, toned legs.
Neckline: elegant and confident: the zip forms a modest V open to the upper chest, showing a little
cleavage, never lower.
Hair: long, sleek, glossy dark chocolate-brown hair, almost black, with a deep side part, falling in soft
waves down her back; one side tucked behind her ear.
Eyes: both eyes warm hazel-gold (#C99A3E) with bright highlights.
Face markings: a small dark teardrop-shaped mark under her right eye.
Skin: warm, golden-olive Mediterranean skin tone.
Bodysuit: cream (#F5F0E1) with elegant gold (#C9A227) piping in curved art-nouveau lines along the sides and
legs, and dark chocolate panels on the shoulders; a slim gold chain belt.
Outer layer: a fitted cropped cream racing jacket with gold buttons and a high gold-trimmed collar, worn open.
Signature pieces: a pair of long, flowing cream ribbon tails at the back of her belt; a coil of thin
navy rope tied in a sailor's knot at her hip; a small gold earring shaped like a seashell.
Gloves and boots: long cream gloves to the elbow with the fingertips cut off; tall cream racing boots with
gold heels and trim.
Wings: long, elegantly curved plates with gold filigree edges, like art-nouveau ornaments, cream with
gold; soft gold (#E8C35A) seam lights.
Prop: none in her hands.
Pose: walking forward with a graceful runway step, one foot in front of the other, her right hand resting
lightly on her hip and her left arm relaxed, chin slightly raised.
Expression: a calm, confident, elegant smile; she looks at the viewer.
```

### 3.7 Mixta · gavilán mixto · Lumière · Pelotón · Milla y Media

- **Palabras clave:** madura, protectora, confiable, cálida, terca.
- **Brief:** la hermana mayor del vestuario. Coordina, contiene y organiza.
- **Deseo visible:** que su compañera de escudería, Eleonora, gane una G1.
- **Deseo oculto:** ganar algo para ella sola, sin estar pendiente de nadie.
- **Grieta:** cuida a todas, pero no acepta ayuda: se le rompe el ala y la arregla de noche, sola,
  para que nadie se entere.
- **Del ave:** el gavilán mixto es el rapaz que caza en grupo familiar y se reparte los roles, a
  veces encaramados uno sobre otro. Chocolate, con hombros castaños y la cola con banda blanca.
- **En pista:** dentro del pelotón ordena el ritmo y abre lugar. Es la mejor para correr en
  equipo y la que más se sacrifica.
- **Frente al elenco:** ninguna SSR es de Pelotón en Milla.
- **Cuerpo y escote:** de pelotón y de media, atlética y madura, con la figura más plena del grupo
  SR. Relajada y cálida: el cierre abierto hasta la mitad del esternón, en el techo.

```text
CHARACTER: MIXTA, a Harris's-hawk racer. Warm, dependable, protective and stubbornly independent; a
pack racer who organizes the field.
Personality keywords: mature, protective, dependable, warm, stubborn; they show in her expression, posture
and body language.
Eye shape: soft, gently drooping eyes (tareme) with a warm, kind gaze.
Body language: grounded and open, a stable stance, shoulders relaxed and slightly forward as if leaning in
to help, an open hand; a protective, caring presence.
Height: 174 cm, about 8 heads tall: tall and grounded, a solid, reassuring presence.
Build: athletic and mature: strong shoulders, a defined waist, wide hips, strong legs and a full bust; a
confident, grounded frame.
Neckline: relaxed and warm: the zip is open down to the middle of her sternum, showing a visible but
tasteful cleavage, never lower.
Hair: long, thick chocolate-brown hair with chestnut highlights, tied in a low loose braid over one
shoulder, the end of the braid white like a Harris's hawk's tail band.
Eyes: both eyes warm amber-brown (#B5651D) with bright highlights.
Face markings: a soft chestnut-colored blush-like mark on the upper cheeks.
Skin: deep brown, warm skin tone.
Bodysuit: dark chocolate (#4A2C1D) with chestnut (#A0522D) shoulder and thigh panels and cream (#F5F0E1)
accents with gold (#C9A227) piping; a wide gold-buckled cream harness belt.
Outer layer: a cream short racing cape that covers one shoulder, clasped with a gold pin.
Signature pieces: a small first-aid pouch on her belt; a whistle on a gold cord around her neck; a white
band at the end of her braid.
Gloves and boots: chocolate fingerless gloves; chestnut racing boots with gold trim and cream armor
plates.
Wings: broad, rounded, sturdy plates, chocolate with chestnut edges and white tips; soft gold (#E8C35A)
seam lights.
Prop: a second racing helmet, cream and gold, held under her left arm as if carrying it for a teammate.
Pose: standing with her weight on one leg and her body slightly turned, her right hand raised toward the
viewer as if offering a hand to help someone up.
Expression: a warm, reassuring, big-sister smile; she looks at the viewer.
```

## 4. Lo que queda para el dueño

1. **Los nombres:** ¿del ave en femenino, como las SSR, o compuestos (generador de nombres)?
2. **Roles y letras:** las tres espejo y las cuatro nuevas. ¿Cubren lo que querés para mezclar?
3. **Personalidades:** cada una tiene una sola grieta. ¿Alguna se cruza con algo del canon que yo no
   conozca?
4. **Arte:** generar cada ficha con el bloque A v7.4 y corregir con la edición
   (`prompts-arte.md`, «Método»).
5. Si se aprueban, cada una pasa a su borrador en `docs/design/historia/personajes/<id>.md` con su
   ficha de voz (biblia, «Plantilla de ficha de voz»), y al contenido con su ADR y sus barandas
   (ADR-0022).

## Fuentes de la investigación web

- [Kuudere, Wikipedia](https://en.wikipedia.org/wiki/Kuudere)
- [How to identify popular Japanese character types, Kotaku](https://kotaku.com/how-to-identify-popular-japanese-character-types-1155221567)
- [Kuudere vs. dandere, CBR](https://www.cbr.com/kuudere-dandere-anime-character-key-differences/)
- [Types of dere, CBR](https://www.cbr.com/anime-types-of-dere/)
- [What is a tsundere, Game Rant](https://gamerant.com/what-is-a-tsundere/)
- [Estudio sobre atractivo de personajes con datos de MyAnimeList, arXiv 2604.05507](https://arxiv.org/pdf/2604.05507)
- [Worst outdated anime character tropes, CBR](https://www.cbr.com/worst-outdated-anime-character-tropes/)
- [Deconstructing the «strong» female character tropes, Feminism in India](https://feminisminindia.com/2021/01/25/japanese-anime-strong-female-characters/)
- [The Mary Sue](https://www.themarysue.com/?p=379957)
- [List of Umamusume characters, Wikipedia](https://en.wikipedia.org/wiki/List_of_Umamusume:_Pretty_Derby_characters)
- [Number (Bunshun), sobre los personajes de Umamusume](https://number.bunshun.jp/articles/-/848011)
- [Why Umamusume's popularity will last, Gfinity](https://www.gfinityesports.com/article/umamusume-pretty-derby-why-its-a-gacha-game-whose-popularity-will-likely-never-die)
- [Making a splash: Wuthering Waves characters, Game Developer](https://gamedeveloper.com/design/making-a-splash-how-wuthering-waves-characters-draw-players-into-its-world)
- [Shape language in game character design, RocketBrush](https://rocketbrush.com/blog/shape-language-in-game-character-design-how-to-make-characters-readable-and-consistent)
- [Color psychology of game characters, Game-Ace](https://game-ace.com/blog/color-psychology-of-game-characters-the-good-the-bad-the-ugly/)
- [Gap moe, Japanese with Anime](https://www.japanesewithanime.com/2017/11/gap-moe.html)
- [Moe, Pixiv Encyclopedia](https://dic.pixiv.net/en/a/Moe)
