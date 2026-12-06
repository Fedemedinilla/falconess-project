# Prompts del arte de personajes (sistema v7.5)

Sistema para generar con Gemini el arte de splash de las Falconess, todas con el mismo estilo (las alas, en `docs/design/alas-y-arte.md`).
Reemplaza a `docs/design/prompts-arte-provisional.md`. Lo definió el dueño en ocho tandas de prueba
(2026-12-02; v7.3 suma la altura y las palabras clave; v7.4, la forma de los ojos y el lenguaje corporal) y responde al pilar 1 de `docs/BRIEF.md` (ADR-0024).

[A CONFIRMAR] Sigue siendo arte hecho con IA. Si se publica, se usa en marketing o se reemplaza antes
de lanzar lo decide el dueño, como decía el documento anterior.

## Método

1. **Prompt = bloque A + ficha completa.** El bloque A no se toca. La ficha se pega entera, nunca solo
   las líneas que cambian: sin ella, Gemini inventa el pelo, los colores y el traje (tanda 6).
2. **Sin imagen de referencia.** Con una referencia, Gemini copia la pose, el fondo y hasta los números
   del piso, y deja de lado la ficha (tanda 3).
3. **Siempre el mismo modelo y formato:** vertical 9:16, la opción que entrega imágenes `.jpg` de
   1116 × 2000. Las salidas `.webp` de 768 px se ven más planas.
4. **Elegir y corregir.** De cada tanda se elige la mejor imagen y se corrige con la edición de
   Gemini: un solo cambio por pedido, terminando con «Keep everything else exactly the same». Para
   detalles chicos (una pinza, un pie, una raya del casco), editar es más preciso que volver a
   generar.

## Cuerpo y escote: según el rol y la personalidad

Las Falconess no comparten figura (dueño, 2026-12-02, por lo que dijeron los testers):

- **Contextura y busto:** salen de su rol en la carrera.
  - La velocista es liviana y aerodinámica.
  - La estratega es fina.
  - La fondista es la más fuerte y plena.
- **Escote** (línea _Neckline_ de la ficha): sale de su personalidad.
  - La prolija lo lleva cerrado hasta el cuello.
  - La canchera, a la altura de la clavícula.
  - La despreocupada, abierto hasta la mitad del esternón.
- **El techo es el mismo para todas** (pilar 1):
  - nunca más abajo de la mitad del esternón;
  - nunca un escote profundo;
  - nunca piernas al aire, látex ni poses insinuantes;
  - nunca nada que las haga parecer menores.

## Palabras clave de personalidad

Cada Falconess tiene cinco adjetivos que la distinguen, en dos versiones:
- **para el jugador**, en castellano: van en su carta, su presentación y su ficha de voz;
- **para Gemini**, en inglés: van en la línea _Personality keywords_ de la ficha, y se ven en la cara,
  la postura y el lenguaje corporal.

Reglas:
- **Ninguna comparte el primer adjetivo con otra.**
- **Un adjetivo es de contraste:** el de la grieta.
- **En inglés, nunca «immature», «young», «childish» ni «cute»:** Gemini los traduce en una cara o un
  cuerpo aniñados. La inmadurez se pide como «playful», «impulsive» o «restless».

| Falconess | Para el jugador                                            | Para Gemini                                           |
| --------- | ---------------------------------------------------------- | ----------------------------------------------------- |
| Peregrina | confiada, competitiva, canchera, carismática, impulsiva    | confident, competitive, cocky, charismatic, impulsive |
| Cernícala | calma, analítica, independiente, intelectual, reservada    | calm, analytical, independent, intellectual, reserved |
| Caracara  | compinche, aventurera, extrovertida, despreocupada, tomboy | friendly, adventurous, outgoing, carefree, tomboyish  |

## Ojos y lenguaje corporal

Los adjetivos solos no alcanzan: Gemini dibuja distinto lo que se ve. Por eso cada ficha traduce la
personalidad en dos líneas.
- **Eye shape:** la forma de los ojos es el rasgo de personalidad más fuerte del anime.
  - Tsurime: rasgados y hacia arriba; leen como seguros, fieros o fríos.
  - Tareme: caídos y suaves; leen como cálidos o tranquilos.
  - Redondos: leen como abiertos y alegres.
  - Almendrados: leen como serenos o elegantes.
- **Body language:** postura, hombros, cabeza, manos y energía. Es lo que hace que dos corredoras con
  la misma pose no se vean iguales.

Ninguna comparte la misma combinación de ojos y lenguaje corporal.

## Altura

La altura es un rasgo visual: separa siluetas en una tarjeta chica y en una escena con varias.
- **De dónde sale:** del tamaño del ave y del rol. Las aves grandes y las fondistas son más altas; las
  aves chicas y las velocistas, más bajas o livianas.
- **Rango:** de 154 a 182 cm, de 7 a 8,5 cabezas.
- **El techo del pilar vale para la altura:** una Falconess baja tiene proporciones y cara de adulta,
  nunca aniñadas (ADR-0024). Por eso la ficha de una baja dice «fully adult proportions».
- **Gemini no mide centímetros en una imagen sola,** así que la ficha da tres pistas juntas: los
  centímetros, las cabezas y una palabra relativa (petite, average, tall).

| Falconess | Altura | Cabezas | Cómo se ve          |
| --------- | ------ | ------- | ------------------- |
| Peregrina | 168 cm | 7,5     | media alta, liviana |
| Cernícala | 162 cm | 7,5     | media, fina         |
| Caracara  | 176 cm | 8       | alta y sólida       |

## Bloque A (fijo)

```text
STYLE. A modern Japanese anime illustration in the style of a high-end Japanese mobile gacha game's
character splash art. Anime rendering: crisp, clean-edged cel shadows (two shadow tones with hard edges)
layered with soft gradient light overlays, rim light and gentle bloom; rich, saturated colors. Clean, fine
anime line art in dark tones of each area's color, with a thin and even line weight everywhere: the outer
silhouette line is as thin as the inner lines, never a thick or bold outline. Hair drawn in defined anime
locks with sharp, band-shaped glossy highlights. Metal parts with crisp anime reflections.

ANIME FACE (important). A Japanese anime face, not a semi-realistic or western one: large eyes that take a
prominent part of the face, with layered glossy irises, two bright catchlights and bold dark upper lashes;
thin, simple eyebrows; a very small nose drawn as a tiny shadow or a single short stroke, with no nostrils
and no nose volume; a small mouth drawn with a simple line, with no defined lips and no lipstick; a soft,
smooth face with almost no shading, a gently tapered jaw and a small chin; light blush on the cheeks. No
realistic facial anatomy, no makeup look. Her eye shape and the look in them are given in her
character sheet and must differ from other racers.

BODY AND AGE. She is clearly an adult woman in her mid-twenties, with a mature anime face (not childlike),
always feminine and graceful. Her height and head-to-body ratio (between 7 and 8.5 heads tall) are given in
her character sheet and must show: a petite racer is short with fully adult proportions, a tall racer has
long limbs. Her body type and bust size come from her racing role and are also given in her sheet; follow
them exactly. Racers differ from each other in height, build, shoulders, hips and bust: never give every
character the same figure.

OUTFIT RULES. Her base layer is a full-length racing bodysuit made of matte satin technical fabric with
visible seams, stitched panels, light padding on the shoulders and the sides, and small zips; it fits her
figure but looks like real sports gear, never like latex or vinyl. It covers her from neck to ankles,
including both legs completely; it is never a leotard, swimsuit or shorts, and the legs are never bare. A
racing belt or harness sits on her hips over a structured front panel, so the fabric never clings at the
crotch. How far the front zip is open is given in her character sheet ("Neckline") and must be followed
exactly; it is never open further than the middle of the sternum, never a deep plunge. Her outer layer, signature pieces, gloves and boots are given in her character sheet.

WINGS. A mechanical wing frame is mounted on her back through a compact backpack harness with two shoulder
straps: two rigid mechanical wings, half spread behind her shoulders and symmetric. Each wing has only four
long overlapping metal plates, eight plates in total, solid and with some volume, with no feathers at all.
Thin glowing seam lights run along the plates. The wings' shape, colors and light color are given in her
character sheet.

POSE. A natural, dynamic pose with a clear contrapposto: the weight on one leg, the hips and shoulders tilted
in opposite directions, the body slightly turned. Never stiff, never perfectly symmetric, never a frontal
stance with the feet apart. Use exactly the pose described in her character sheet and nothing else: no hand
in her hair unless the sheet says so.

COMPOSITION. Vertical 9:16. Full body from the top of the head to the soles of the boots, both feet fully
visible, character centered and filling about 85 % of the image height, camera at her chest height, with a
slight 3/4 turn of the body.

LIGHTING. A clear golden-hour sunset, not foggy: the sky behind her is a gradient from deep orange at the
horizon to soft violet and dusky blue at the top. A strong warm orange rim light from behind outlines her
hair, shoulders, hips and wings; a soft warm front fill keeps her face bright and readable. Gentle bloom only
around the light sources, a few floating light particles, shallow depth of field.

BACKGROUND. An empty racetrack starting straight at sunset, seen behind her and strongly blurred with large
round bokeh lights from the floodlights; plain asphalt with a simple white starting line. The background has
no people, no cars, no screens, no flags and no buildings in focus.

THE IMAGE MUST NOT CONTAIN: any text, letters, numbers, logos or sponsor names anywhere, including on the
asphalt, the helmet and the suit; nudity, lingerie, a leotard, bare legs, a deep plunge;
shiny latex or vinyl fabric; fabric clinging at the crotch; a camera angle aimed at the chest or hips;
suggestive or sexual poses; a childlike face or body; a semi-realistic or western face, realistic lips,
lipstick or a modeled nose; thick black or bold outlines, flat cartoon coloring; a hazy, washed-out look;
extra fingers or limbs; cropped feet; a busy background.
```

## Plantilla de la ficha

Todos los campos, en este orden. Los colores del traje salen de la paleta de su escuela
(`packages/content/manufacturers/*.json`), así el arte y la interfaz usan los mismos.

```text
CHARACTER: <NAME>, a <bird species> racer. <Three or four personality words>; <racing role>.
Personality keywords: <five English adjectives from her sheet>; they show in her expression, posture
and body language.
Eye shape: <tsurime (sharp, upturned), tareme (soft, drooping), round or almond, and the look in them>.
Body language: <posture, shoulders, head, hands and energy that show her personality>.
Height: <cm>, about <7 to 8.5> heads tall: <short, average or tall, and how it reads>.
Build: <body type and bust size, from her racing role>.
Neckline: <how far the zip is open, from her personality; never past the middle of the sternum>.
Hair: <length, cut, color and the bird's pattern>.
Eyes: both eyes <color (#hex)>, never <the color Gemini tends to use instead>.
Face markings: <the bird's facial pattern; what it is not>.
Skin: <tone>.
Bodysuit: <main color (#hex)> with <secondary color (#hex)> <pattern>; <pads>; <belt or harness>.
Outer layer: <one garment and how she wears it>.
Signature pieces: <two or three pieces that change her silhouette, from the bird and the school>.
Gloves and boots: <description>.
Wings: <plate shape, from the school>, <colors>; <color> seam lights.
Prop: <one object and exactly how she holds it>.
Pose: <one pose, with where the feet and hands are>.
Expression: <one expression>; she looks at the viewer.
```

## Fichas

### Peregrina · halcón peregrino · Kōryū · Remate · Sprint y Milla

```text
CHARACTER: PEREGRINA, a peregrine-falcon racer. Bold, competitive and charming; the fastest sprinter.
Personality keywords: confident, competitive, cocky, charismatic, impulsive; they show in her expression,
posture and body language.
Eye shape: sharp, slightly upturned eyes (tsurime) with a confident, teasing glint.
Body language: chest out and chin up, loose confident shoulders, a cocky lean on one hip; she owns the
space around her.
Height: 168 cm, about 7.5 heads tall: average-tall, light and long-limbed.
Build: a lean, aerodynamic sprinter's build: a light, streamlined frame, a small bust, narrow hips, a flat
toned stomach and long, slender, powerful legs; built for speed, like a falcon in a dive.
Neckline: the zip is closed up to just below the collarbone and the high collar stands open around her
neck; her collarbones show, with no cleavage.
Hair: short layered bob that reaches the jawline, slate blue-grey, with a single cream-blonde streak in the
front left lock; slightly windswept.
Eyes: both eyes bright amber-orange (#E8892B) with gold highlights, never grey or brown.
Face markings: under each eye, two short dark charcoal diagonal stripes painted like a peregrine falcon's
"moustache" mark.
Skin: light, warm skin tone.
Bodysuit: racing red (#C0392B) with yellow (#F1C40F) speed lines that run from the shoulders down the sides
and the outer legs; dark grey (#3A3F44) knee pads; a dark grey racing belt with a red buckle.
Outer layer: a cropped red racing jacket with grey ribbed cuffs and a high collar, worn open and slipping
off her left shoulder, leaving that shoulder bare.
Signature pieces: two long pointed red coat tails hanging from the back of the jacket's waist like a
falcon's tail, swaying behind her legs; a single angular dark grey armored guard on her right
shoulder; a small gold hairpin shaped like a falcon's talon above the cream streak.
Gloves and boots: red fingerless gloves with dark grey knuckle plates; red racing boots with dark grey armor
plates.
Wings: sharp, swept-back angular plates like a fighter jet's wings, broad at the base, red with dark grey
edges and joints; yellow seam lights.
Prop: a red full-face racing helmet with two clearly visible thin yellow stripes running over its top from
front to back, and a dark visor, held by its chin guard in her left hand, hanging relaxed beside her thigh.
Pose: her feet close together, the right foot slightly in front of the left with the toe pointed, her
weight on the back leg and her hips tilted to one side; her right hand gives a casual two-finger salute
from her brow.
Expression: a bold, cocky grin with one eyebrow raised; she looks at the viewer.
```

### Cernícala · cernícalo · Altair · Acecho · Media

```text
CHARACTER: CERNICALA, a kestrel racer. Kind, clever, calm and careful; the team's strategist.
Personality keywords: calm, analytical, independent, intellectual, reserved; they show in her expression,
posture and body language.
Eye shape: calm, softly rounded almond eyes with a steady, observant gaze.
Body language: composed and still, shoulders relaxed, head slightly tilted as if analyzing; every movement
small and deliberate.
Height: 162 cm, about 7.5 heads tall: average height, slim and elegant.
Build: slender and graceful, an elegant long-legged silhouette, narrow shoulders, a slim waist and a
moderate bust.
Neckline: neat and closed: the zip is fully closed up to her throat and the high white collar is buttoned;
no collarbones and no cleavage show.
Hair: shoulder-length straight hair in a warm chestnut-rufous color, with a soft side-swept fringe, tucked
behind one ear; a few small dark speckles appear only on the hair strands, like a kestrel's speckled markings, never
on her skin.
Eyes: both eyes deep teal (#1FA4A8) with bright cyan highlights, never brown.
Face markings: two thin dark vertical stripes on each cheek, one under the eye and one in front of the ear,
like a kestrel's face pattern; the rest of her face is clean, with no freckles or spots.
Skin: fair skin with a warm undertone.
Bodysuit: deep navy (#1B2A49) with thin cyan (#2EC4F1) circuit-like panel lines along the arms, the sides and
the legs; white (#E8EEF2) accents at the collar; a slim white harness belt at her hips.
Outer layer: a fitted navy racing jacket with cyan piping, worn open and pushed back off both shoulders,
hanging at her elbows.
Signature pieces: a translucent cyan aerodynamic half-skirt panel that wraps one hip and falls to
mid-thigh on her left side, like a kestrel's spread tail; a slim white headset with a small microphone over
her right ear; a glowing cyan data band on her left forearm.
Gloves and boots: navy fingerless gloves with cyan fingertip lights; navy racing boots with white armor
plates and cyan trim.
Wings: long, slender, gently curved plates like a glider's wings, navy with white edges; cyan seam lights.
Prop: a translucent cyan visor worn up on her head like a headband, and a slim glowing data tablet.
Pose: she holds the tablet in both hands at waist height as if she was just reading it, and looks up at the
viewer; her weight is on one leg, the other knee bent with the heel slightly lifted, her head tilted.
Expression: a warm, gentle smile with a knowing look; she looks at the viewer.
```

### Caracara · carancho · Boneyard · Pelotón · Larga

```text
CHARACTER: CARACARA, a crested-caracara racer. Adventurous, warm, friendly and carefree; a long-distance
fighter.
Personality keywords: friendly, adventurous, outgoing, carefree, tomboyish; they show in her expression,
posture and body language.
Eye shape: big, round, bright eyes, wide open with excitement.
Body language: open and energetic, big relaxed gestures, a swinging stride; she looks ready for anything.
Height: 176 cm, about 8 heads tall: tall and solid, she stands above most racers.
Build: a strong endurance runner's build, the sturdiest of the three: visibly broader shoulders, toned arms,
a strong core, wide hips, powerful legs and a full bust; the curviest figure of the three, still feminine
and graceful.
Neckline: relaxed and carefree: the zip is open down to the middle of her sternum, showing a visible but
tasteful cleavage, never lower.
Hair: long glossy black hair tied in a high ponytail swept back like a bird's crest, with two cream-white
streaks at the temples; the ponytail swings to one side with her movement.
Eyes: both eyes warm golden-amber (#D9922B) with bright highlights.
Face markings: a soft orange-red (#E0552B) blush-like mark on the upper cheeks just under each eye, like a
caracara's bare facial skin; it does not cross the nose and is not a mask or a visor.
Skin: sun-kissed, warm golden-tan skin tone.
Bodysuit: olive green (#7A8C3C) with rust-orange (#C0612B) side panels and three thin cream barred stripes
across the upper chest like the barred chest of a caracara.
Outer layer: a short cropped rust-brown leather bomber jacket with a cream fleece collar, worn open; a cream
scarf around her neck, its ends fluttering in the wind.
Signature pieces: a wide brown leather utility belt slung on her hips with pouches, a small wrench and a
canteen; her left forearm wrapped in cream grip tape from the wrist to the elbow; at the base of her
ponytail, a small hard dark-bronze metal hair clip shaped like a slim pointed blade, flat and shiny like
jewelry.
Gloves and boots: brown leather fingerless gloves; laced olive rally boots with rust-orange armor plates.
Wings: broad, sturdy plates made of riveted metal panels with a few neat welded repair patches, olive green
with rust-orange edges; warm orange (#E67E22) seam lights.
Prop: aviator goggles with amber lenses resting on top of her head.
Pose: walking toward the viewer mid-stride, the front leg stepping forward, her ponytail and scarf swinging;
her right hand lifts the goggles slightly from her forehead, her left arm swings relaxed at her side.
Expression: a big, open, adventurous grin full of energy; she looks at the viewer.
```

## Lista de control de cada imagen

1. **Cara anime:** nariz mínima, sin labios marcados, ojos grandes.
2. **Línea y color:** línea fina y pareja, sin contorno grueso. Colores vivos, sin bruma.
3. **Traje:** entero y mate, con las piernas cubiertas, cinturón sobre el panel frontal y el escote que
   dice su ficha.
4. **Alas:** van aparte; su lista de control está en `docs/design/alas-y-arte.md` (sección 10.5).
5. **Ficha:** las prendas propias, el objeto y la pose. Si falla uno solo, se corrige editando.
6. **Fondo:** sin gente, sin texto ni números. Los dos pies se ven completos.

## Qué aprendimos en las pruebas (2026-12-02)

- **El estilo:** «Light novel» lo leyó como semirrealista, y «cel shading» lo leyó como cartoon de
  contorno grueso. Lo que lleva al anime japonés es describir la cara rasgo por rasgo y pedir
  sombras de borde nítido con degradés encima.
- **Los huecos de la ficha:** lo que la ficha no fija, Gemini lo inventa. Así salieron un leotardo,
  alas de plumas, gente al fondo y números en el piso. Por eso el bloque A prohíbe todo eso por
  escrito.
- **La pose:** con una pose rígida, el personaje se ve western. Una pose distinta por ficha, con la
  regla de contraposto, les da personalidad.
- **El traje:** el brillo «satinado» salió como látex, y un traje sin cinturón marcaba la
  entrepierna. Tela mate y un cinturón sobre un panel frontal lo resuelven.
- **El escote:** a igual regla, a más busto, más escote. Por eso el escote va por ficha, según la
  personalidad.

## v7.5: alas aparte, fondo verde y chibi (dueño, 2026-12-02)

Gemini no dibuja bien las alas junto al personaje. Desde la v7.5 cada Falconess lleva tres imágenes:

1. **Splash, parada** (menú de la semana): el bloque A con tres cambios, más la ficha sin la línea
   _Wings_.
2. **Chibi** (entrenamiento y lista): un prompt propio con la ficha corta y una pose de su grieta.
3. **Alas**, solas, en 16:9: un prompt especializado con el diseño de su escudería.

Las tres van sobre verde plano (#00FF00). `docs/design/arte/recorte.py` saca el verde y pega las
alas detrás del splash (sus parámetros con Eleonora están en el script). El juego las carga desde
`apps/web/src/mobile/art/<id>-splash.webp` (1024 px de alto) y `<id>-chibi.webp` (360 px), con su
encuadre en `art.ts`.

### Los tres cambios del bloque A

- **WINGS** pasa a **NO WINGS**: «She wears NO wings and NO wing frame of any kind: nothing rises
  above or spreads beside her shoulders. Wings are added later as a separate layer. On her back
  there are only two slim shoulder straps that meet at a small, flat, low-profile round mounting
  plate between her shoulder blades, mostly hidden by her body. Her full silhouette (hair, arms,
  ribbons) must be clear of anything behind her.»
- **LIGHTING** se queda con la luz sobre ella (contraluz naranja y relleno cálido), sin cielo.
- **BACKGROUND** pasa a «A perfectly flat, uniform, solid chroma-key green background (#00FF00),
  the same exact green everywhere, with no gradient, no texture, no floor, no ground shadow, no
  horizon, no light particles and no bokeh. No green anywhere on the character.» La lista
  «THE IMAGE MUST NOT CONTAIN» suma las alas, los bastidores y todo fondo que no sea verde plano.

### Chibi

- Estilo de sticker de gacha, 2,5 cabezas, línea fina y sombras de dos tonos.
- La chibi de una mujer adulta: nada aniñado fuera de las proporciones.
- El traje de la ficha simplificado, con el cierre cerrado hasta el cuello. Sin alas.
- La pose muestra su grieta (Eleonora: el gesto de dama con el meñique en alto y, en la otra mano,
  un nudo de marinera perfecto).

### Alas

**Reemplazado** por `docs/design/alas-y-arte.md` (2026-12-02): las alas tienen su propio documento.

- Solo las alas, sin cuerpo: un centro de montaje en el medio de la imagen, a 40 % de arriba.
- Dos alas simétricas, a medio abrir, vistas de frente, con cuatro placas cada una y una luz en
  cada borde.
- El diseño es el de la escudería (Lumière: placas largas y curvas, crema con filigrana dorada).
- Gemini deja un brillo dorado sobre el verde: el recorte lo trata con `--sin-verde`.

### Lo que salió en la primera prueba (Eleonora)

Las tres salieron bien al primer intento. El splash vino en un verde más oscuro que el pedido
(#1F9A48 en vez de #00FF00) y la chibi con un borde blanco de sticker: el recorte se ajusta al verde
del borde de cada imagen y el borde blanco queda, como en las otras chibi.

### Las tres SSR en v7.5 (2026-12-02)

- Splash y chibi de Peregrina, Cernícala y Caracara, sin alas: el dueño decidió diseñar las alas
  aparte, con más espectáculo, después de una investigación propia (las alas son el mayor atractivo
  del juego).
- Caracara salió sobre verde aunque su traje es oliva: `recorte.py key … --borde 4` solo transparenta
  lo que está a 4 px del fondo, y el oliva del interior queda entero. Para una próxima con verde en el
  traje, mejor pedir fondo magenta (#FF00FF).
- Pendiente de edición: la mano y el casco de Peregrina en el splash; las plumas reales en la coleta
  de Caracara (la ficha pide un broche de metal).

## Las SR en v7.5: Lanaria, Primilla y Chimanga (2026-12-03)

Las fichas de `docs/design/roster-sr.md` (3.1 a 3.3) eran de la v7.4: llevaban la línea _Wings_ y
dejaban a Gemini el cuerpo, los ojos y la pose. Estas las reemplazan para el splash:

- **Sin alas,** con el bloque A v7.5 armado entero abajo.
- **Cuerpo línea por línea:** hombros, busto, cintura, cadera y piernas.
- **Ojos propios:** forma, color e iris de cada una.
- **Pose con cada pie y cada mano** en su lugar, y su grieta a la vista.

**Ojos: ninguna repite color.** Cinco Falconess ya tienen ojos ámbar, dorados u oro:

| Falconess | Ojos      |
| --------- | --------- |
| Peregrina | `#E8892B` |
| Caracara  | `#D9922B` |
| Eleonora  | `#C99A3E` |
| Mixta     | `#B5651D` |
| Lanaria   | `#9A5B1E` |

Además, Azora y Alcotana comparten el rojo anaranjado. Las tres nuevas salen del ámbar y del cian
de Altair, y cada una tiene un iris con dibujo propio:

| Falconess | Color de ojos              | Iris                                                       |
| --------- | -------------------------- | ---------------------------------------------------------- |
| Lanaria   | violeta amatista `#7B5EA7` | degradé de ciruela arriba a lila abajo, anillo dorado fino |
| Primilla  | azul aciano `#4F86E8`      | estrella de rayos celestes, borde navy, chispas            |
| Chimanga  | verde jade `#3E9E74`       | anillo miel alrededor de la pupila (heterocromía central)  |

**[PROPUESTA]** cambiar también los de Azora o Alcotana y los de Mixta cuando se hagan sus fichas.

**Cambios frente a la v7.4:**
- **Lanaria:** pasa a traje marfil con paneles carmesí, así no queda en el mismo rojo que Peregrina
  («la SR como copia barata», `roster-sr.md:65`). Además, la pose muestra su cábala.
- **Primilla:** la mano libre enreda el cordón del walkie-talkie, sus nervios.
- **Chimanga:** va sobre magenta, porque su traje tiene oliva (la lección de Caracara).

### Bloque A v7.5 (armado)

```text
STYLE. A modern Japanese anime illustration in the style of a high-end Japanese mobile gacha game's
character splash art. Anime rendering: crisp, clean-edged cel shadows (two shadow tones with hard edges)
layered with soft gradient light overlays, rim light and gentle bloom; rich, saturated colors. Clean, fine
anime line art in dark tones of each area's color, with a thin and even line weight everywhere: the outer
silhouette line is as thin as the inner lines, never a thick or bold outline. Hair drawn in defined anime
locks with sharp, band-shaped glossy highlights. Metal parts with crisp anime reflections.

ANIME FACE (important). A Japanese anime face, not a semi-realistic or western one: large eyes that take a
prominent part of the face, with layered glossy irises, two bright catchlights and bold dark upper lashes;
thin, simple eyebrows; a very small nose drawn as a tiny shadow or a single short stroke, with no nostrils
and no nose volume; a small mouth drawn with a simple line, with no defined lips and no lipstick; a soft,
smooth face with almost no shading, a gently tapered jaw and a small chin; light blush on the cheeks. No
realistic facial anatomy, no makeup look. Her eye shape, eye color and iris pattern are given in her
character sheet and must differ from other racers.

BODY AND AGE. She is clearly an adult woman in her mid-twenties, with a mature anime face (not childlike),
always feminine and graceful. Her height and head-to-body ratio (between 7 and 8.5 heads tall) are given in
her character sheet and must show: a petite racer is short with fully adult proportions, a tall racer has
long limbs. Her body type, shoulders, bust, waist and hips come from her racing role and are also given in
her sheet; follow them exactly. Racers differ from each other in height, build, shoulders, hips and bust:
never give every character the same figure.

OUTFIT RULES. Her base layer is a full-length racing bodysuit made of matte satin technical fabric with
visible seams, stitched panels, light padding on the shoulders and the sides, and small zips; it fits her
figure but looks like real sports gear, never like latex or vinyl. It covers her from neck to ankles,
including both legs completely; it is never a leotard, swimsuit or shorts, and the legs are never bare. A
racing belt or harness sits on her hips over a structured front panel, so the fabric never clings at the
crotch. How far the front zip is open is given in her character sheet ("Neckline") and must be followed
exactly; it is never open further than the middle of the sternum, never a deep plunge. Her outer layer, signature pieces, gloves and boots are given in her character sheet.

NO WINGS. She wears NO wings and NO wing frame of any kind: nothing rises above or spreads beside her
shoulders. Wings are added later as a separate layer. On her back there are only two slim shoulder straps
that meet at a small, flat, low-profile round mounting plate between her shoulder blades, mostly hidden by
her body. Her full silhouette (hair, arms, ribbons) must be clear of anything behind her.

POSE. A natural, dynamic pose with a clear contrapposto: the weight on one leg, the hips and shoulders tilted
in opposite directions, the body slightly turned. Never stiff, never perfectly symmetric, never a frontal
stance with the feet apart. Use exactly the pose described in her character sheet and nothing else: no hand
in her hair unless the sheet says so.

COMPOSITION. Vertical 9:16. Full body from the top of the head to the soles of the boots, both feet fully
visible, character centered and filling about 85 % of the image height, camera at her chest height, with a
slight 3/4 turn of the body.

LIGHTING. Warm golden-hour light on her: a strong warm orange rim light from behind outlines her hair,
shoulders and hips; a soft warm front fill keeps her face bright and readable. The light is only on her:
no sky, no sun, no bloom particles in the background.

BACKGROUND. A perfectly flat, uniform, solid chroma-key [GREEN (#00FF00) / MAGENTA (#FF00FF)] background,
the same exact color everywhere, with no gradient, no texture, no floor, no ground shadow, no horizon, no
light particles and no bokeh. No [green / magenta or pink] anywhere on the character.

THE IMAGE MUST NOT CONTAIN: any text, letters, numbers, logos or sponsor names anywhere, including on the
helmet and the suit; wings, wing frames or anything spreading behind her; any background other than the
flat chroma-key color; nudity, lingerie, a leotard, bare legs, a deep plunge; shiny
latex or vinyl fabric; fabric clinging at the crotch; a camera angle aimed at the chest or hips; suggestive
or sexual poses; a childlike face or body; a semi-realistic or western face, realistic lips, lipstick or a
modeled nose; thick black or bold outlines, flat cartoon coloring; a hazy, washed-out look; extra fingers
or limbs; cropped feet.
```

### Lanaria · halcón lanario · Kōryū · Remate · Sprint (fondo verde)

```text
CHARACTER: LANARIA, a lanner-falcon racer. Formal, meticulous, composed and secretly superstitious; a
sprinter who strikes from behind.
Personality keywords: formal, perfectionist, polite, rigid, superstitious; they show in her expression,
posture and body language.
Eye shape: narrow, sharply cut almond eyes with a straight, level upper lid and a slight upward tilt at
the outer corners; a polite, controlled, attentive gaze, never relaxed and never teasing.
Body language: upright and stiff like a cadet on parade: shoulders squared and pulled back, a long straight
neck, chin level, elbows close to her body, fingers neat and together; nothing about her is casual.
Height: 170 cm, about 7.5 heads tall: slightly tall, and her perfect posture makes her look taller.
Build: a lean, light sprinter's build with straight lines: shoulders of average width, squared and held
back; a small bust; a defined slim waist; narrow hips; long, slender, toned legs. Her figure reads straight
and tidy, less curvy than a distance runner.
Neckline: neat and formal: the zip is fully closed up to her throat and the high collar is fastened; no
collarbones and no cleavage show.
Hair: long, straight cream-blonde (#EFE0B9) hair with a warm rufous-orange (#C8743A) crown on top of her
head, like a lanner falcon's rufous cap; a straight, even fringe cut exactly at the eyebrows; the rest
tied in one tight, tidy braid that falls over her right shoulder to her waist, ending in a small gold clasp.
Not a single strand out of place.
Eyes: both eyes violet-amethyst (#7B5EA7). Iris: a deep plum (#4B3470) band at the top under the lashes,
fading to a pale lilac (#B9A3D9) at the bottom, with a fine thin gold ring around a small round pupil and
two neat, small catchlights. Never red, brown, amber or blue.
Face markings: one thin, short dark charcoal vertical stripe under each eye, finer and shorter than a
peregrine's mark; the rest of the face clean.
Skin: fair, porcelain skin with a warm undertone.
Bodysuit: ivory white (#F2EEE6) with racing-crimson (#C0392B) panels down the sides of the torso and the
outer legs, and thin gold (#F1C40F) piping along every seam; dark grey (#3A3F44) knee pads; a black racing
belt with a square gold buckle, perfectly centered.
Outer layer: a fitted crimson (#C0392B) long-sleeved racing jacket worn CLOSED and zipped to the throat
like a formal uniform, with a gold mandarin collar, gold cuffs and a short tailored hem at the waist.
Signature pieces: a small red-and-white paper good-luck charm with a short red tassel, tied to her left
wrist; a gold armband on her right upper arm; a pair of slim dark racing goggles hanging neatly at the
front of her collar.
Gloves and boots: white full-finger racing gloves, spotless; tall, polished crimson racing boots with gold
trim and dark grey armor plates.
Prop: a crimson full-face racing helmet with a single gold stripe over the top and a dark visor, tucked
under her right arm against her right hip.
Pose: standing very straight in a formal stance: her weight on her right leg, so her right hip sits a
little higher and her shoulders tilt the other way; her left foot slightly in front, its toe turned out and
its heel near the instep of her right foot. The helmet is tucked under her right arm. Her left hand is
raised to the center of her chest and closes around the paper charm on her wrist, pressing it over her
heart like a small private ritual before a race. Her body is turned 3/4 to her right, her head straight.
Expression: a calm, polite, faint closed-mouth smile; her eyes are calm but determined; she looks at the
viewer.
```

### Primilla · cernícalo primilla · Altair · Acecho · Media (fondo verde)

```text
CHARACTER: PRIMILLA, a lesser-kestrel racer. Chatty, sociable, quick-witted and team-minded; a
mid-distance racer who reads the pack.
Personality keywords: chatty, sociable, energetic, loyal, nervous; they show in her expression, posture
and body language.
Eye shape: big, round, wide-open eyes whose outer corners droop very slightly, lively and quick to light
up; a curious, friendly look that also shows a little nervous energy.
Body language: bouncy and open, leaning toward people, big gestures, mouth caught mid-word; her free hand
always fidgets with something; she is never still.
Height: 154 cm, about 7 heads tall: petite, the shortest racer, with fully adult proportions, a mature
face and an adult woman's figure, never childlike.
Build: compact and athletic: small, rounded shoulders; a medium bust; a slim, soft waist; rounded hips;
strong, springy thighs and calves. She looks quick and light on her feet, shorter but not slighter than
the others.
Neckline: casual: the zip is open just to the collarbone, her collarbones showing, with no cleavage.
Hair: a short, wavy, chin-length bob in soft blue-grey (#8C9BB0) with warm rufous-orange (#C8743A) tips,
lively flyaway strands, and a small short side ponytail above her left ear tied with a cyan band.
Eyes: both eyes cornflower blue (#4F86E8). Iris: a starburst pattern of lighter sky-blue (#9CC8FF) rays
radiating from the pupil, a dark navy rim, one big catchlight and three tiny star-shaped sparkles. Never
cyan, teal, green or grey.
Face markings: one short, thin dark vertical stripe under each eye, softer than a kestrel's full pattern;
the rest of the face clean.
Skin: light skin with a warm peach undertone and a light rosy blush.
Bodysuit: deep navy (#1B2A49) with wide cyan (#2EC4F1) side panels and small white (#E8EEF2) diamond
patterns on the shoulders; a navy harness belt with cyan clips.
Outer layer: an oversized, cropped white (#E8EEF2) racing hoodie with cyan trim, worn open, the hood down
and the sleeves pushed up to her forearms.
Signature pieces: a small cyan earpiece in her left ear; a row of colorful enamel team pins on the left
chest of the hoodie; a tiny walkie-talkie on a navy lanyard clipped to her belt.
Gloves and boots: white fingerless gloves; navy high-top racing boots with cyan laces and white armor
plates.
Prop: the walkie-talkie's lanyard, wound around the fingers of her left hand.
Pose: mid-wave: her right arm raised high above her head, waving with fingers spread toward someone off to
her left. Her weight is on her left leg; her right foot is kicked up behind her, knee bent, the sole of
the boot showing. Her shoulders tilt with the wave (right shoulder up) and her torso leans a little toward
it. Her left hand rests at her waist, fidgeting with the lanyard wound around her fingers. Both feet fully
visible.
Expression: a wide, open, talkative smile, mouth slightly open as if calling a name, eyebrows raised; she
glances at the viewer.
```

### Chimanga · chimango · Boneyard · Pelotón · Larga (fondo magenta)

```text
CHARACTER: CHIMANGA, a chimango-caracara racer. Sarcastic, street-smart, resourceful and secretly generous;
a long-distance racer who rides the pack.
Personality keywords: sarcastic, mischievous, distrustful, resourceful, secretly generous; they show in
her expression, posture and body language.
Eye shape: narrow, half-lidded, upturned eyes with a skeptical, sizing-you-up look; the lids stay heavy
even when she smiles.
Body language: slouched and lazy on purpose: weight dropped on one hip, shoulders loose and uneven, head
tilted, chin a little down, one eyebrow cocked; she looks unimpressed, but her hands are always busy.
Height: 160 cm, about 7 heads tall: short and compact, wiry rather than small, with adult proportions.
Build: a wiry, tough endurance build: shoulders a little broad for her size and squared; defined, sinewy
arms; a moderate bust; a narrow, hard waist with a flat stomach; straight, athletic hips; strong legs. Less
curvy than a full endurance build, all lean muscle.
Neckline: careless: the zip is open a little below the collarbone, showing a small, modest hint of
cleavage, never lower.
Hair: a shaggy, messy wolf-cut in warm brown (#6B4A32) with sandy-blonde (#C9A66B) streaks, longer at the
nape and choppy on top, one long strand falling over her right eye.
Eyes: both eyes jade green (#3E9E74). Iris: a honey-amber (#D49A2A) ring around the pupil fading out into
the jade (central heterochromia), a darker green rim, slightly narrow oval pupils and one sharp catchlight.
Never fully yellow, brown or blue.
Face markings: a thin pale cream line above each eye like a bird's eyebrow stripe; a small dark smudge of
grease on her left cheek.
Skin: olive, warm medium skin tone.
Bodysuit: rust-brown (#8B4513) with olive-green (#6B7B3A) side panels and patched sections in sand
(#C9B48A), sewn on with visible stitching; a tool harness with many small pockets across her hips.
Outer layer: a sleeveless olive work vest full of pockets, worn open.
Signature pieces: a welding visor pushed up on top of her head; a necklace of a few small metal washers on
a dark cord; a rolled rust-red bandana tied around her right upper arm.
Gloves and boots: cut-off brown work gloves with metal knuckle plates; scuffed brown work boots with steel
toe caps.
Prop: a big adjustable wrench resting on her right shoulder, held loosely by the end of its handle; with
her left thumb she flips a small hex nut into the air, the nut a little above her left hand.
Pose: leaning lazily with her weight dropped on her left hip, her right foot crossed in front of the left
with only its toe resting on the ground; her shoulders tilt the opposite way to her hips, the wrench on
her right shoulder; her left hand at chest height, mid-flip, the nut in the air; her head tilted slightly
to her right, chin down.
Expression: a crooked, mocking half-smile with one eyebrow raised and the eye under the strand narrowed;
she looks at the viewer.
```

### Chibi de las SR (2026-12-04)

- **Cómo se arma:** el prompt es el bloque C más la ficha chibi de cada una, sin imagen de
  referencia, en formato 1:1.
- **Qué fija el bloque C:** las reglas de la v7.5 para el chibi (sección «Chibi»): sticker de
  gacha, 2,5 cabezas, línea fina, dos tonos de sombra y cierre cerrado hasta el cuello.
- **Sin alas:** como las chibi del juego. La mochila plegada de `alas-y-arte.md` §9 sigue como
  propuesta.
- **Qué lleva cada ficha:**
  - lo que la reconoce en chico: pelo, color e iris de los ojos, marcas, colores del traje y una
    o dos prendas;
  - una pose de su grieta.

Bloque C (fijo):

```text
A chibi SD character sticker for a Japanese mobile gacha game: one adult woman racer drawn in super-
deformed proportions, about 2.5 heads tall, full body, slightly turned in 3/4 view, centered and filling
about 85 % of the image height, both feet fully visible.
Style: clean, fine anime line art with an even thin line weight, two-tone cel shading with crisp edges,
soft highlights, vivid matte colors. A big head with large anime eyes that keep her exact eye color and
iris pattern, a tiny nose, a small simple mouth; a short body with small hands and feet.
She is an adult: only the proportions are chibi; her expression, hairstyle and outfit stay those of a
grown woman, never a child's face or a baby look.
Outfit: her racing outfit from the sheet, simplified into a few clear shapes, the same colors; the front
zip is CLOSED up to the neck; the legs fully covered.
No wings, no wing frame, no backpack.
The background is a perfectly flat, uniform, solid chroma-key [GREEN (#00FF00) / MAGENTA (#FF00FF)]
everywhere, with no gradient, no floor, no shadow, no particles and no white sticker border; no
[green / magenta or pink] anywhere on the character.
The image must not contain any text, letters, numbers or logos, speech bubbles, extra characters,
wings, a busy background, extra fingers or limbs, or cropped feet.
```

Lanaria (fondo verde):

```text
CHARACTER: LANARIA, a formal, perfectionist lanner-falcon racer.
Look: long straight cream-blonde (#EFE0B9) hair with a rufous-orange (#C8743A) crown, a straight fringe at
the eyebrows and one tidy braid over her right shoulder with a gold clasp; narrow almond eyes, violet-
amethyst (#7B5EA7) fading from plum at the top to lilac at the bottom with a thin gold ring around the
pupil; one thin dark stripe under each eye; fair porcelain skin.
Outfit: ivory (#F2EEE6) bodysuit with crimson (#C0392B) side panels and gold piping; a crimson jacket
closed to the throat with a gold mandarin collar; white gloves; tall crimson boots with gold trim; a small
red-and-white paper charm with a red tassel on her left wrist.
Pose (her superstition): standing very straight with her heels together, eyes shut tight, head bowed a
little, both hands pressed together in front of her face holding the paper charm between her palms like a
tiny pre-race ritual; her crimson helmet with a gold stripe set neatly on the ground beside her right foot;
one small drop of nervous sweat at her temple.
Expression: lips pressed in a serious, concentrated line.
```

Primilla (fondo verde):

```text
CHARACTER: PRIMILLA, a chatty, energetic lesser-kestrel racer, the shortest of all.
Look: a short wavy blue-grey (#8C9BB0) bob with rufous-orange (#C8743A) tips and a small side ponytail
above her left ear tied with a cyan band; big round eyes, cornflower blue (#4F86E8) with a starburst of
sky-blue rays and tiny star sparkles; one short thin stripe under each eye; light warm-peach skin.
Outfit: navy (#1B2A49) bodysuit with cyan (#2EC4F1) side panels; an oversized cropped white hoodie with
cyan trim, open, hood down, with a row of colorful pins; navy high-top boots with cyan laces; a cyan
earpiece in her left ear.
Pose (talking through her nerves): bouncing on her left foot with the right foot kicked up behind her,
holding a tiny walkie-talkie up to her mouth with her left hand and waving her right arm wide as she talks
non-stop; two small motion lines beside the waving hand and one small drop of nervous sweat at her
temple.
Expression: mouth wide open mid-sentence in an excited grin, eyebrows high.
```

Chimanga (fondo magenta):

```text
CHARACTER: CHIMANGA, a sarcastic, secretly generous chimango-caracara racer.
Look: a shaggy messy brown (#6B4A32) wolf-cut with sandy-blonde streaks and one strand over her right
eye; a welding visor pushed up on her head; narrow half-lidded eyes, jade green (#3E9E74) with a honey-
amber ring around the pupil; a thin cream line above each eye and a small grease smudge on her left
cheek; olive, warm medium skin.
Outfit: rust-brown (#8B4513) bodysuit with olive (#6B7B3A) side panels and sand-colored patches; an open
sleeveless olive vest full of pockets; a necklace of small metal washers; a rust-red bandana on her right
upper arm; cut-off work gloves; scuffed brown work boots.
Pose (she helps but won't be thanked): standing with her weight on one hip, her face turned away to her
left with her nose in the air, while her right arm stretches out toward the viewer, holding out a small
freshly repaired metal part, as if saying "here, take it, whatever"; a big adjustable wrench hangs from
her left hand at her side.
Expression: a sulky, scoffing pout with a faint blush on her cheeks, one eye peeking sideways at the
viewer.
```

### Alcotana, Azora y Mixta en v7.5 (2026-12-04)

Fichas de splash (bloque A v7.5) y de chibi (bloque C), con los mismos criterios que las tres
anteriores. Cambios frente a `docs/design/roster-sr.md` 3.4, 3.5 y 3.7:

- **Ojos:**
  - Alcotana pasa a gris hielo, porque compartía el rojo anaranjado con Azora.
  - Azora se queda con ese rojo, el ojo real del azor.
  - Mixta pasa a granate rosado, porque su ámbar era el quinto ámbar del elenco.
- **Pelo:**
  - Alcotana pasa a negro carbón: con Peregrina, Primilla y Azora ya había cuatro grises.
  - Mixta pasa a castaño rojizo con las puntas blancas: el chocolate largo era el de Eleonora,
    que es de su misma escudería.
- **Fondo:** Azora va sobre magenta, porque el plantín que lleva es verde.
- **La grieta a la vista:**
  - Alcotana lleva el guante con la lista hacia el frente.
  - Mixta tiene una curita en los nudillos de la mano que ofrece y grasa en el ruedo de la capa:
    arregla su ala de noche.

| Falconess | Color de ojos             | Iris                                                      |
| --------- | ------------------------- | --------------------------------------------------------- |
| Alcotana  | gris hielo `#B8C4CF`      | rayas radiales como líneas de velocidad, aro naranja fino |
| Azora     | rojo anaranjado `#C4381F` | borde carmesí, centro ámbar, brillo bajo que la suaviza   |
| Mixta     | granate rosado `#9B3D5A`  | mitad de abajo rosa dorado, anillos suaves, pupila grande |

#### Alcotana · alcotán · Steinhaus · Punta · Sprint y Milla (fondo verde)

```text
CHARACTER: ALCOTANA, a Eurasian-hobby racer. Impatient, blunt, restless and fearless; a front-running
sprinter.
Personality keywords: impatient, reckless, blunt, restless, tomboyish; they show in her expression,
posture and body language.
Eye shape: sharp, narrow, upturned eyes (tsurime) with a straight, low brow line; a fierce, impatient,
locked-on focus, as if she is already looking at the finish line.
Body language: coiled and restless: leaning forward on the balls of her feet as if about to bolt, tense
shoulders pulled slightly forward, fists ready; all forward motion, nothing relaxed.
Height: 158 cm, about 7 heads tall: short and light, all legs and energy, with fully adult proportions
and a mature face, never childlike.
Build: a light, wiry sprinter's build: narrow, compact shoulders; a small bust; a flat, toned stomach; a
slim, narrow waist; narrow hips; long, quick legs for her height with defined calves. Lean and springy,
the lightest frame of the cast.
Neckline: sporty: the zip is open just to the collarbone, her collarbones showing, with no cleavage.
Hair: a short charcoal-black (#22262B) pixie cut with a cool blue sheen, an undercut on her left side and
the long right side swept forward over her forehead in sharp, wind-blown points.
Eyes: both eyes ice silver-grey (#B8C4CF). Iris: sharp radial streaks like speed lines from the pupil to a
dark slate (#3E4A56) rim, and a thin bright orange-red (#E2552D) ring around a small pupil; one sharp
catchlight. Never blue, brown or red overall.
Face markings: one bold dark charcoal stripe slanting down under each eye, like a hobby's moustache mark,
and clean pale cheeks.
Skin: light, sun-touched skin with a neutral undertone.
Bodysuit: steel slate (#4A5A6A) with thin silver (#C8D0D8) horizontal bars across the chest like a hobby's
streaked breast, and rufous-orange (#C1502E) panels on the thighs like a hobby's red "trousers"; a silver
harness belt.
Outer layer: a short, sleeveless silver racing vest with industrial bolts at the shoulders, worn open.
Signature pieces: on the back of her left glove, a few short lines of marker scribbles like a checklist,
not readable; a single silver earring shaped like a dragonfly; a stopwatch on a short chain clipped to her
vest.
Gloves and boots: slate fingerless gloves; light slate racing boots with silver toe caps.
Prop: none in her hands.
Pose: a sprinter about to bolt: her weight on her bent left leg in front, her right leg stretched back
with only the toes of the boot touching the ground, her torso leaning forward. Her right arm points
straight ahead past the viewer's right side, finger extended; her left fist is drawn back at her hip with
the back of the glove facing the viewer, the marker scribbles visible. Her shoulders and hips twist in
opposite directions; her head is up, eyes forward.
Expression: a fierce, impatient grin showing her teeth, eyebrows down; she looks at the viewer.
```

```text
CHARACTER: ALCOTANA, an impatient, reckless Eurasian-hobby sprinter.
Look: a short charcoal-black pixie cut with an undercut on the left and sharp bangs swept over her
forehead; narrow upturned eyes, ice silver-grey with radial streaks and a thin orange-red ring around the
pupil; one bold slanted dark stripe under each eye; light skin.
Outfit: steel-slate (#4A5A6A) bodysuit with thin silver bars across the chest and rufous-orange
(#C1502E) thighs; an open sleeveless silver vest with bolts at the shoulders; slate fingerless gloves
with marker scribbles on the back of the left one; slate boots with silver toe caps; a stopwatch on a
chain.
Pose (she can't wait, but follows her list): standing and tapping one foot fast on the ground, two small
motion lines at the foot, her left glove raised to her face as she reads the scribbles on its back under
her breath, her right hand gripping the stopwatch; a small puff of impatient steam above her head.
Expression: eyebrows down, cheeks puffed, lips moving as she counts the steps.
```

**Chibi de Alcotana, segunda vuelta (dueño, 2026-12-06):** la primera salió como una versión achicada
de la original, de unas 4 cabezas y con piernas largas, y no como las otras chibi. Además, la lista
del guante salió con letras legibles. Como el tamaño y el estilo no se arreglan con ediciones, se
regenera con la chibi de Peregrina adjunta como referencia de proporciones, con este párrafo antes
del bloque C:

```text
STYLE AND PROPORTION REFERENCE. The attached image is a finished chibi from the same game. Draw the new
character with exactly the same chibi proportions and rendering: a huge head that is about 40 % of her
whole height, about 2.5 heads tall in total, a short, small, rounded body, short stubby legs about one
head long, tiny hands and feet; the same line weight, cel shading and colors quality. Do NOT copy the
reference's character, hair, outfit, colors, helmet or pose: only the proportions and the drawing
style. Never a slim, long-legged figure and never a shrunken version of a normal body.
```

En la ficha, la lista del guante se pide así: «a few short wavy marker lines and tick marks like a
checklist, with no letters, words or numbers».

#### Azora · azor · Steinhaus · Remate · Media (fondo magenta)

```text
CHARACTER: AZORA, a northern-goshawk racer. Quiet, literal, patient and gentle behind an intimidating look;
a mid-distance closer.
Personality keywords: shy, quiet, literal, patient, intimidating-looking; they show in her expression,
posture and body language.
Eye shape: sharp, upturned, deep-set eyes under low straight brows that look intimidating, softened by
gentle, slightly lowered lids and long lower lashes.
Body language: tall but withdrawn: shoulders curved slightly inward, head a little lowered, looking up
from under her fringe, elbows in, hands held close to her chest; she takes up less space than her height.
Height: 182 cm, about 8.5 heads tall: the tallest racer, with very long limbs; she towers over the
others even while she stoops.
Build: tall and athletic: broad, strong shoulders; a moderate bust; a defined waist; strong hips; long,
powerful thighs and calves built for a late burst. A big, strong frame that she tries to make smaller.
Neckline: reserved: the zip is fully closed up to her throat and a high collar covers her neck; no
collarbones and no cleavage show.
Hair: long straight ash-grey (#8E959C) hair down to her waist, with a clean white streak running back
above each eye like a goshawk's white eyebrow; a heavy fringe and a few strands falling over her face.
Eyes: both eyes deep orange-red (#C4381F). Iris: a dark crimson (#7A1E14) rim, a warm amber (#E8892B) glow
around a round pupil, and one soft catchlight low in the eye that keeps the gaze gentle. Never brown or
pink.
Face markings: none besides the white streaks in her hair; a clean face with a faint blush.
Skin: very fair skin with a cool undertone.
Bodysuit: dark steel grey (#3E4A56) with fine silver (#C8D0D8) horizontal barring across the chest and
stomach like a goshawk's breast; a heavy grey harness belt with silver buckles.
Outer layer: a long, knee-length dark grey hooded racing coat worn open, the hood down, its hem swinging
behind her legs.
Signature pieces: a small potted seedling with two bright leaves in a plain clay pot; a leather sheath on
her right thigh holding a small garden trowel; a thin silver chain at her left wrist.
Gloves and boots: dark grey full-finger gloves; tall dark grey racing boots with silver armor plates.
Prop: the potted seedling, held carefully in both hands.
Pose: standing still with her weight on her right leg, her left knee bent and turned slightly inward, her
body turned 3/4 to her left. She cradles the clay pot in both hands close in front of her chest, thumbs
curled protectively over its rim; her shoulders are a little hunched and her head is lowered, so she
looks up at the viewer from under her fringe.
Expression: a serious, intense look softened by a small, shy smile at the corner of her mouth and a light
blush.
```

```text
CHARACTER: AZORA, a shy, gentle northern-goshawk racer who looks intimidating.
Look: long straight ash-grey hair to her waist with a white streak above each eye and a heavy fringe;
sharp deep-set eyes, deep orange-red with a crimson rim and an amber glow around the pupil; very fair
skin.
Outfit: dark steel-grey (#3E4A56) bodysuit with fine silver barring across the chest; an open long dark
grey coat to the knees; grey gloves; tall grey boots with silver plates; a small trowel in a sheath on
her thigh.
Pose (scary face, gentle hobby): crouching low with her long coat pooling around her, gently watering a
small seedling in a clay pot on the ground with a tiny watering can held in both hands, her shoulders
hunched so she looks smaller; two leaves of the seedling perk up toward her.
Expression: her brows still look stern, but her eyes are soft and she smiles a small, happy smile with a
light blush.
```

#### Mixta · gavilán mixto · Lumière · Pelotón · Milla y Media (fondo verde)

```text
CHARACTER: MIXTA, a Harris's-hawk racer. Warm, dependable, protective and stubbornly independent; a pack
racer who organizes the field.
Personality keywords: mature, protective, dependable, warm, stubborn; they show in her expression,
posture and body language.
Eye shape: soft, gently drooping eyes (tareme) with full lids and a warm, kind, steady gaze; the outer
corners lift a little when she smiles.
Body language: grounded and open: a stable, planted stance, shoulders relaxed and slightly forward as if
leaning in to help, an open hand; a protective, big-sister presence that fills the space calmly.
Height: 174 cm, about 8 heads tall: tall and grounded, a solid, reassuring presence.
Build: athletic and mature, the fullest figure of the SR racers: strong, rounded shoulders; a full bust;
a defined waist; wide hips; strong thighs and legs. A confident, grounded frame.
Neckline: relaxed and warm: the zip is open down to the middle of her sternum, showing a visible but
tasteful cleavage, never lower.
Hair: thick, voluminous, layered wavy hair to just below the shoulders, dark chocolate (#3B2418) at the
roots warming to chestnut-auburn (#8A3E1E) through the lengths, with the very tips white like a
Harris's hawk's tail band; tied half-up in a small loose bun at the back, a few soft waves framing her
face.
Eyes: both eyes garnet-rose (#9B3D5A). Iris: a lighter rose-gold (#D99A8A) lower half, soft concentric
rings, a large round pupil and two soft catchlights. Never brown, amber, red or purple.
Face markings: a soft chestnut-colored blush-like mark on the upper cheeks, like a Harris's hawk's
chestnut shoulders.
Skin: deep brown, warm skin tone.
Bodysuit: dark chocolate (#4A2C1D) with chestnut (#A0522D) shoulder and thigh panels and cream (#F5F0E1)
accents with gold (#C9A227) piping; a wide cream harness belt with a gold buckle.
Outer layer: a short cream racing cape that covers her left shoulder, clasped with a gold pin; a faint
smear of dark grease near its hem.
Signature pieces: a small first-aid pouch on her belt; a whistle on a gold cord around her neck; a small
fresh bandage across the knuckles of her right hand.
Gloves and boots: chocolate fingerless gloves; chestnut racing boots with gold trim and cream armor
plates.
Prop: a second racing helmet, cream and gold, held against her left hip under her left arm, as if she is
carrying it for a teammate.
Pose: her weight on her left leg, her right knee relaxed and her right foot a half step forward, her
body turned 3/4 to her left. She leans slightly toward the viewer and holds out her right hand, palm up
and open, as if offering a hand to help someone up; the bandage on her knuckles shows. Her shoulders
tilt opposite to her hips; her head tilts a little to one side.
Expression: a warm, reassuring, big-sister smile; she looks at the viewer.
```

```text
CHARACTER: MIXTA, a warm, protective Harris's-hawk racer who never accepts help.
Look: thick wavy shoulder-length hair, dark chocolate fading to chestnut-auburn with white tips, tied
half-up in a small bun; soft drooping eyes, garnet-rose with a rose-gold lower half; a chestnut blush
mark on her cheeks; deep brown skin.
Outfit: dark chocolate (#4A2C1D) bodysuit with chestnut shoulder and thigh panels and gold piping; a
short cream cape on her left shoulder with a gold pin; a whistle on a gold cord; chestnut boots with
gold trim.
Pose (she fixes her own wing alone at night): sitting cross-legged on the ground with a small metal wing
plate across her lap, tightening a screw with a screwdriver, a small flashlight held in her teeth to
light her work, a bandage on her knuckles; one small drop of sweat on her temple.
Expression: tired but stubborn, eyes half-closed with concentration, cheeks puffed around the flashlight.
```

## Fondos de pantalla de las SSR (2026-12-05)

**Qué son:** cosméticos de copia de las SSR. Las copias de una SSR suben su nivel de cosméticos,
nunca su poder; el nivel 2 puede dar un fondo de pantalla (ADR-0022 §4).

**El tono:** lo cotidiano, para que el jugador se enamore. Son escenas fuera de la pista, con ropa
de todos los días, en las que su personalidad se lee en lo que hacen.

**Diferencias con el splash:**
- **Va con imagen de referencia:** el splash de cada Falconess de la escena. El bloque W le dice a Gemini que tome de ahí solo la
  identidad (cara, pelo, ojos, marcas, cuerpo) y no copie la pose, la ropa ni el encuadre. Es el
  problema que anotó la tanda 3 (sección «Método»).
- **Encuadre:** una escena horizontal (16:9), con cámara cinematográfica, ángulo, movimiento y
  fondo pintado. Las Falconess no van centradas y puede haber más de una (dueño).
- **Sin el objeto del splash:** Peregrina va sin casco y Cernícala sin tablet (dueño).

**El mismo techo (ADR-0024):** adultas, sin poses insinuantes y sin encuadres al busto o la cadera.
Las piernas van cubiertas también en ropa de calle.

### Bloque W (fijo, va primero)

```text
FORMAT. A HORIZONTAL 16:9 LANDSCAPE illustration, wider than tall: a wallpaper of a whole scene, not
a character portrait and not a vertical splash. Do NOT copy the size, the vertical format or the framing
of the attached images.

REFERENCE. Each attached image shows one character, in the order given below. Use each image ONLY for
that character's identity: her face, eye shape, eye color and iris, face markings, hair (cut, color,
streaks), skin tone, height and body proportions. Never mix features between the characters. Do NOT copy
their poses, outfits, props, framing, lighting or flat backgrounds: all of those are new and described
below. Each must be instantly recognizable as the same woman.
The references are standing, front-facing character-select poses: do not reuse their body positions,
camera angles, head tilts or any of their hand gestures. This picture has its own poses, described
below; if anything is unclear, pose them differently from the references, never like them.

STYLE. A high-end Japanese anime illustration for a mobile gacha game's collectible wallpaper, like a
key visual: cinematic, painterly backgrounds with depth, crisp clean-edged cel shadows (two tones with
hard edges) layered with soft gradient light overlays, rim light and gentle bloom; rich, saturated but
natural colors. Clean, fine anime line art in dark tones of each area's color, thin and even, never a
thick outline. Hair in defined anime locks with band-shaped glossy highlights.

ANIME FACE (important). A Japanese anime face, not semi-realistic or western: large eyes with layered
glossy irises and two catchlights, bold dark upper lashes, thin simple eyebrows, a very small nose as a
tiny shadow, a small simple mouth with no defined lips and no lipstick, a soft face with almost no
shading, light blush. Her eye shape, colors and markings exactly as in the reference and her sheet.

BODY AND AGE. She is clearly an adult woman in her mid-twenties with a mature anime face, feminine and
graceful, with her own height and figure from the reference; never childlike.

CAMERA. A cinematic shot, like a frame from an anime film: a deliberate camera angle and lens as
described, a real environment with foreground, middle ground and background that fills much of the
frame, depth of field, and a sense of a moment caught in motion (wind, steam, light, hair and fabric
moving). The characters are NOT centered: place them on the thirds of the frame as described, with
room for the setting around them; they are part of the scene, at the size the description gives.

LIMITS. Casual everyday clothes as described; legs fully covered; no nudity, no lingerie, no
swimsuit, no suggestive pose, no camera aimed at the chest or hips.

THE IMAGE MUST NOT CONTAIN: any readable text, letters, numbers, logos or brand names anywhere (signs,
screens, packaging, clothes); wings or wing frames; any people other than the characters described; a
vertical or portrait-format image; a childlike face or body; a
semi-realistic or western face, realistic lips or a modeled nose; thick black outlines; flat cartoon
coloring; a hazy, washed-out look; extra fingers or limbs.
```

### Peregrina y Caracara · «Congelamiento de cerebro»

Peregrina no sabe esperar (su comedia en `historia-peregrina.md:70`): muerde el helado en vez de
chuparlo, y le duele la cabeza. Caracara, que es su compañera en la historia (`historia-peregrina.md:97`),
se le ríe en la cara, con su propio helado chupado despacio. Es una tarde de verano después del
entrenamiento, en la vereda de un almacén, y la escena es canchera, impulsiva y divertida.

**Versiones (2026-12-05):**
- **v1:** copió la pose del splash. La mano en la frente era su saludo de dos dedos, la cámara iba de
  frente y el guiño repetía su ceja levantada.
- **v2:** las dos manos quedan abajo de los hombros, la cámara la toma de costado y cierra los dos ojos;
  el bloque W prohíbe repetir los gestos de la referencia.
- **v3 (dueño):** el fondo de pantalla es una escena horizontal (16:9), no un splash vertical. Las
  Falconess no van centradas y puede haber más de una. Entra Caracara.

Se adjuntan dos imágenes en este orden: el splash de Peregrina y el de Caracara.

**Arreglos sobre la v3 (2026-12-05):** la composición salió bien. Se corrigieron tres cosas, una por
pedido:
1. Peregrina tenía dos relojes.
2. Su cara no se leía como sufrimiento gracioso. El dueño mandó ejemplos de anime con la misma
   reacción: ojos «> <», boca en zigzag con los dientes apretados, líneas azules en la frente,
   gotas de sudor y lágrimas en la punta de los ojos.
3. Faltaba el efecto de congelamiento: escarcha azul en la frente, marcas de temblor y un pelo
   erizado.

Con las tres ediciones (y la traba de Caracara pasada a una hoja de metal) el dueño la aprobó.

**Lo que aprendimos para los próximos fondos:**
- **Formato primero:** con la referencia adjunta, Gemini copia el formato vertical, la pose y el
  encuadre del splash. El bloque W abre con el formato y prohíbe repetir los gestos de la referencia.
- **Ningún gesto se parece al del splash:** una mano en la frente se lee como el saludo de Peregrina.
- **Reacciones con recursos con nombre:** una cara de anime cómica sale bien si se le piden los
  recursos con nombre: ojos «> <», boca en zigzag, líneas azules en la frente, gotas y marcas de
  temblor.
- **Un pedido por edición:** los arreglos van de a uno, sobre la última imagen buena.

```text
CHARACTERS (keep from the references; image 1 is Peregrina, image 2 is Caracara):
PEREGRINA, a peregrine-falcon racer, 168 cm, lean and light, long-limbed, a small bust and narrow hips. A
short layered slate blue-grey bob to the jaw with one cream-blonde streak in the front left lock and a
small gold hairpin shaped like a falcon's talon above it; sharp, slightly upturned eyes, bright
amber-orange (#E8892B) with gold highlights; two short dark charcoal diagonal stripes under each eye;
light, warm skin. Confident, competitive, cocky, charismatic, impulsive.
CARACARA, a crested-caracara racer, 176 cm, clearly taller and sturdier than Peregrina: broader shoulders,
toned arms, wide hips, a full bust. Long glossy black hair in a high ponytail swept back like a bird's
crest, with two cream-white streaks at the temples; big, round, bright eyes, warm golden-amber (#D9922B);
a soft orange-red (#E0552B) blush-like mark on the upper cheeks under each eye, not crossing the nose;
sun-kissed, warm golden-tan skin. Friendly, adventurous, outgoing, carefree, tomboyish.

SCENE: "Brain freeze". A hot summer evening after training, outside a small corner shop at the edge of a
racing town. Peregrina has bitten into a red popsicle far too fast, like she does everything, and the
brain freeze just hit: she winces and laughs at the same time. Caracara, who is eating her own popsicle
slowly and properly, is laughing at her out loud.

OUTFITS (casual, no racing suits, no helmet):
Peregrina: an oversized racing-red (#C0392B) hoodie with yellow (#F1C40F) drawstrings, hood down, sleeves
pushed up to her elbows; underneath, a dark grey crew-neck T-shirt; slim black jogger pants with one thin
yellow stripe down the side; red-and-white sneakers; a thin black sports watch; her talon hairpin.
Caracara: an open rust-brown flannel shirt with the sleeves rolled to the elbows over a plain cream tank
top with a modest scoop neck; loose olive (#7A8C3C) cargo pants; worn brown hiking boots; her amber-lensed
aviator goggles pushed up on her head; cream grip tape wrapped around her left wrist.
No logos and no text on anything.

POSES:
Peregrina, on the LEFT third of the frame: she sits sideways along the top of the low concrete wall,
curled forward over her knees, turned 3/4 toward Caracara. BOTH HANDS STAY BELOW HER SHOULDERS: no hand
touches or goes near her face, forehead or head. Her right arm is stretched straight out, holding the
half-bitten red popsicle at arm's length as if it betrayed her, one red drip falling from it. Her left
hand is a fist thumping her own knee. Her shoulders are scrunched up to her ears, her chin tucked, both
sneakers kicking up off the wall in a little stomp.
Caracara, on the RIGHT third of the frame: standing and leaning back against the glowing vending machine,
one boot crossed over the other. She bends forward with laughter, her left hand pressed to her stomach;
her right hand points a half-eaten blue popsicle at Peregrina. Her ponytail swings forward with the laugh.

EXPRESSIONS:
Peregrina: BOTH eyes squeezed tightly shut, her nose scrunched, a wide clenched-teeth grin, laughing
through the pain, as if saying "worth it". No wink and no raised eyebrow.
Caracara: a huge open-mouthed laugh, eyes crinkled almost shut with tears of laughter at the corners,
looking at Peregrina, not at the viewer.

SETTING: between and behind them, the warm glowing window of the shop (no readable signs) and the vending
machine with a blank glowing panel; overhead power lines crossing the frame; a wide sky from deep orange
to violet with one long white contrail drawn diagonally across it like a speed line; the empty street
fading into the sunset on the left. A plastic shop bag on the wall beside Peregrina with a bottle of
water inside. A light evening wind lifts their hair, Peregrina's hoodie strings and Caracara's shirt.

CAMERA: a wide horizontal shot from across the narrow street, slightly below them, about a 24 mm lens,
showing both women full-body at about half the frame height, with the shop and the sky around them; a
gentle 5 degree dutch tilt for energy; a blurred street-sign pole (no text) in the near foreground at
one edge; shallow depth of field with warm bokeh from the street lights; golden-hour backlight with an
orange rim on their hair and shoulders and a soft warm fill on their faces. Both faces are sharp.
```

### Cernícala y Eleonora · «El café exacto»

Las dos son de exigencia alta, cada una a su manera. Eleonora es la dama de Lumière, que aprendió sola
los modales y en el fondo come como en el puerto (`roster-sr.md:402`). Cernícala quiere ser tan fina
como ella, pero sigue siendo una científica que trasnocha (dueño): despeinada, con ojeras, y aun así
sirve el café con un hilo de agua perfecto. Su gesto de ave es quedarse quieta corrigiendo milímetros
(`ev.cernicala-stillness`).

Un sábado a la mañana, Eleonora vino a desayunar. Sostiene la taza de porcelana como una dama, pero se
sacó los tacos y tiene una medialuna mordida en el platito. El jugador entra a la cocina y las dos lo
miran. En el balcón, un cernícalo de verdad mira la escena.

**Versiones (2026-12-05):**
- **v1:** Cernícala sola, en vertical.
- **v2 (dueño):** horizontal y con Eleonora. Salió bien en general, pero:
  - Cernícala repitió la pose del splash: el peso en una pierna, la rodilla doblada y la cabeza
    inclinada.
  - La medialuna de Eleonora flotaba frente a su boca.
  - Había dos cafeteras.
- **v3 (dueño):**
  - **Cernícala:** trasnochada, despeinada y con ojeras, sin lápiz ni anteojos, y con una pose
    nueva.
  - **Eleonora:** la medialuna va en el platito y toma la taza con más finura. Se mantienen la pose
    y los pies descalzos. Sus pies van con más detalle y más luz: fanservice leve, elegante, dentro
    del techo del ADR-0024.
  - **La escena:** una sola cafetera, más polvo y más sol de mañana.

Se adjuntan dos imágenes en este orden: el splash de Cernícala y el de Eleonora.

**Arreglos sobre la imagen v2 (dueño, 2026-12-05):** en vez de generar la v3, el dueño eligió
corregir la v2, que tenía a Eleonora perfecta. Van como ediciones de a una, en este orden, con la
imagen adjunta:

```text
1. Remove the second coffee maker: the electric drip coffee machine with its glass pot on the counter at the far left edge of the image, behind Cernicala (the woman on the left in the cream sweater). Fill that spot with plain counter and wall. Keep only the pour-over dripper on the glass carafe in front of her. Keep everything else exactly the same.
2. Remove the round glasses from Cernicala's face (the woman on the left in the cream sweater) and remove the pencil from behind her ear; show her eyes and her ear clearly. Keep her face, her eye color, her face markings and everything else exactly the same.
3. Change only Cernicala's pose (the woman on the left in the cream sweater), because it repeats her character-select pose: now she slouches with her hip and her free forearm leaning heavily on the counter, her shoulders drooping and her head a little low, both feet flat on the floor, apart, with the toes turned slightly in; no bent knee and no lifted foot. Her other hand keeps pouring from the kettle into the dripper with a perfectly straight stream, and, copying Eleonora, she lifts her pinkie off the kettle handle. Keep her outfit, Eleonora and everything else exactly the same.
4. Make Cernicala (the woman on the left in the cream sweater) look like a sleepless scientist who worked all night: her hair becomes a wild, messy bedhead, the navy claw clip barely holding a lopsided bun, big tufts and strands sticking out in all directions and one long lock falling over her eye; heavy half-closed sleepy eyes with soft dark circles under them, her teal eyes still clear; a sleepy, lopsided little smile, still looking at the viewer. Keep her face markings, her hair color with its small dark speckles, her pose and everything else exactly the same.
5. Eleonora's croissant (the woman on the right in the striped top) is floating in front of her mouth. Put the croissant, with one big bite missing, resting on the small saucer she holds in her lower hand. Keep her cheek puffed full, the flake on her lip, her surprised face, her pose and everything else exactly the same.
6. Make Eleonora's grip on the teacup more refined and classy (the woman on the right in the striped top): thumb and index finger lightly pinching the top of the cup's handle, the middle finger resting just under the handle, the ring finger and pinkie curled gracefully, her wrist soft and elegant, the cup near her lips. Keep everything else exactly the same.
7. Give Eleonora's bare feet more presence and detail (the woman on the right in the striped top): the foot of her crossed leg hangs in a soft, relaxed point, lit by a warm sunbeam; slender, elegant feet with a high arch, neatly drawn toes and soft pale-gold polish on the toenails, and a delicate thin gold anklet on that ankle catching the light. Drawn with the same care as her hands and face; elegant and natural, never suggestive. Keep her pose, her heels on the floor and everything else exactly the same.
8. Add much more morning sunlight and dust: strong, clear golden volumetric light shafts pouring through the tall window and cutting across the kitchen and through the coffee steam, many glowing dust motes floating in the beams everywhere, and warm light pooling on the counter and the floor. Keep both women, their faces, their poses and everything else exactly the same.
```

```text
CHARACTERS (keep from the references; image 1 is Cernicala, image 2 is Eleonora):
CERNICALA, a kestrel racer, 162 cm, slim and elegant, narrow shoulders, a slim waist, a moderate bust.
Warm chestnut-rufous hair with a few small dark speckles only on the hair strands, never on her skin;
softly rounded almond eyes, deep teal (#1FA4A8) with bright cyan highlights; two thin dark vertical
stripes on each cheek, one under the eye and one in front of the ear; fair skin with a warm undertone.
Calm, analytical, independent, intellectual, reserved.
ELEONORA, an Eleonora's-falcon racer, 178 cm, very tall with very long legs and a model's silhouette, a
slim waist and a moderately full bust; clearly taller than Cernicala even when seated. Long, sleek, glossy
dark chocolate-brown hair, almost black, with a deep side part, falling in soft waves down her back, one
side tucked behind her ear; long, elegant almond eyes with long lashes, warm hazel-gold (#C99A3E) with
bright highlights; one small dark teardrop-shaped mark under her right eye; a small gold earring shaped
like a seashell; warm, golden-olive Mediterranean skin. Elegant, refined, self-assured, proud, secretly
humble.

SCENE: "The exact coffee". A quiet Saturday morning in Cernicala's small apartment kitchen, by a tall
window. Cernicala clearly worked all night and has not slept: she wants to look as classy as her friend,
but she is a sleepless scientist. Still, she pours hot water from a slim gooseneck kettle in a slow,
perfect spiral into a pour-over coffee dripper on a glass carafe, and the stream is flawless. Eleonora
came over for breakfast and sits on a tall stool at the end of the counter, barefoot, a lady with her
porcelain cup and a bitten croissant on her saucer. Someone (the viewer) has just walked into the
kitchen, and both look up. On the balcony railing outside, a real small kestrel watches them.

OUTFITS (casual, no racing suits, no headset, no tablet, no glasses, no pencil, no wings):
Cernicala: an oversized cream knit sweater, a little rumpled, the sleeves falling over half her hands;
loose navy (#1B2A49) lounge pants; mismatched socks, one grey wool and one navy. Her hair is a wild,
messy bedhead: a navy claw clip barely holding a lopsided bun, big tufts and strands sticking out in all
directions, a long lock falling over one eye.
Eleonora: a navy-and-white striped boat-neck top with the sleeves pushed up to her elbows; high-waisted,
wide-leg cream linen trousers that end at her ankles; a thin gold bracelet; a delicate thin gold anklet on
her left ankle; her hair down. Her elegant cream heels lie kicked off on the floor under the stool, one
tipped over.
No logos and no text on anything.

POSES:
Cernicala, on the LEFT third of the frame (a new pose, nothing like her reference): she slouches with her
left hip and her left forearm leaning heavily on the counter, her shoulders drooping, her head a little
low, her feet apart and flat on the floor with the toes turned slightly in. Her right hand pours from the
kettle with surprising precision, and, copying Eleonora, she raises her pinkie off the kettle handle. Her
left hand, half hidden in the sweater sleeve, covers a yawn.
Eleonora, on the RIGHT third of the frame: seated sideways on the tall stool, upright and graceful from
the waist up, one long leg crossed over the other at the knee. In her right hand, a fine porcelain teacup
held with refined etiquette: thumb and index finger lightly pinching the top of the handle, the middle
finger resting under it, the ring finger and pinkie curled gracefully, the cup lifted near her lips. In
her left hand, at chest height, the matching saucer, and on it the enormous flaky croissant with one big
bite missing. A few flakes on her top and on the counter.

FEET (important detail): Eleonora's bare feet are a clear, beautifully drawn detail of the picture. The
crossed leg's foot hangs in the air in a soft, relaxed point, lit by a warm sunbeam; the other foot rests
on the stool's footrest with the heel lifted. Slender, elegant feet with a high arch, neatly drawn toes
and soft pale-gold polish on the toenails, the gold anklet catching the light. Drawn with the same care
as her hands and face; elegant and natural, never suggestive.

EXPRESSIONS:
Cernicala: exhausted but proud of her pour: heavy half-closed eyes with soft dark circles under them, a
sleepy, lopsided little smile behind her sleeve, looking at the viewer; her teal eyes still clear.
Eleonora: caught mid-chew, looking at the viewer with wide eyes and raised eyebrows, one cheek puffed full
of croissant, a flake on her lip, a light blush rising; still keeping her elegant posture. Funny and
endearing, never ugly.

SETTING: bright golden morning sun pouring through the tall window in strong, clear volumetric light
shafts that cut across the kitchen, crossing the rising steam of the coffee; many glowing dust motes
floating in the beams everywhere; warm light pooling on the counter and the floor. Only ONE coffee maker
in the whole scene: the pour-over dripper on the glass carafe in front of Cernicala, no other coffee
machine or carafe anywhere. Signs of her all-nighter: a few empty mugs by the sink and crumpled sticky
notes with abstract pencil curves, no letters or numbers. On the counter, a paper bakery bag (no text)
closed with a perfect little sailor's knot of navy string, and a small plate of more croissants. A small
potted herb and a neat row of glass jars on a shelf; outside, city rooftops and a pale blue sky, softly
out of focus; the kestrel on the balcony railing, in the middle of the frame between the two women, sharp
enough to read as a kestrel (rufous back, grey head, dark eye stripe).

CAMERA: a wide horizontal shot from the kitchen doorway, at standing eye level, about a 35 mm lens, with
the counter running diagonally from the near foreground into the scene; a blurred white coffee mug in the
near foreground at the lower edge; Eleonora's stool close enough that her crossed legs and bare feet read
clearly in the lower right; focus on both faces, Cernicala's hands and the kettle, and Eleonora's hands
and feet; strong warm morning backlight from the window, a golden rim on their hair and shoulders, gentle
fill on their faces.
```

**Segunda ronda de arreglos (dueño, 2026-12-05):** sobre el resultado de la primera ronda.

```text
1. Cernicala (the woman on the left in the cream sweater) looks too short and stubby next to Eleonora. Make her taller, with longer legs and an adult's proportions: 162 cm, about 7.5 heads tall, slim and elegant; standing, even while slouching against the counter, her head reaches clearly higher than the head of Eleonora seated on her stool. Keep her messy hair, her sleepy face, her pose, her outfit, Eleonora and everything else exactly the same.
2. Eleonora (the woman on the right in the striped top) has a round mole under her right eye, but her mark is a teardrop. Replace the round dot with one small dark teardrop-shaped mark just under the outer corner of her right eye, rounded at the bottom and pointed at the top, like a single painted tear. Keep her eyes, her face, her expression and everything else exactly the same.
3. Remove the blurred white coffee mug in the near foreground at the bottom center of the image, with its steam; show the edge of the counter and the kitchen behind it instead. Keep everything else exactly the same.
4. Add a second real bird on the balcony railing, just to the right of the kestrel: a real Eleonora's falcon, slightly larger and slimmer than the kestrel, with long pointed wings folded past its tail, a dark slate-brown back, a cream-buff breast with dark streaks, white cheeks, a dark moustache stripe under the eye and a yellow ring around the eye. Like the kestrel, it is perched and looking into the kitchen, toward Eleonora. Both birds are drawn sharp and natural. Keep the kestrel, both women and everything else exactly the same.
```

**Tercera ronda (dueño, 2026-12-05):**
- **La altura de Cernícala no cambió.** Además, el pedido estaba mal planteado: en una banqueta
  alta, Eleonora sentada queda casi a la altura de Cernícala parada, así que «más alta que Eleonora»
  no podía cumplirse. Lo que se ve mal son las proporciones: cabeza grande y piernas cortas. Se
  corrige dentro de la misma altura, con la cabeza más chica y las piernas más largas.
- **El halcón de Eleonora salió atravesando la baranda.** Se pide parado sobre el pasamanos.

```text
1. Cernicala (the woman on the left in the cream sweater) still has stubby proportions: her head is too big and her legs are too short. Keep the top of her head and her feet exactly where they are, and redraw her proportions inside that same height: a head about 15 % smaller, a slightly longer neck and torso, and much longer, slimmer legs, with her knees higher and her hips higher on the counter, so she reads as a slim, elegant adult about 7.5 heads tall. Keep her messy hair, her sleepy face, her pose, her outfit, Eleonora and everything else exactly the same.
2. The Eleonora's falcon (the darker bird on the balcony railing, next to Eleonora) is passing through the railing: the vertical bars cross its body. Move it up so it stands ON TOP of the top handrail, its yellow feet clearly gripping the rail, its whole body above the rail and in front of the sky, its long tail hanging down behind the rail; no bar passes through it. Keep its look, its size, the kestrel and everything else exactly the same.
```

**Cierre (2026-12-05):** el dueño la dio por terminada después de la tercera ronda. El halcón quedó
sobre la baranda. La altura de Cernícala no cambió en cinco intentos: las ediciones de Gemini corrigen
detalles, caras, poses y objetos, pero no cambian el tamaño de una figura ya dibujada. Para los
próximos fondos de pantalla, la escala de cada una se fija en el prompt inicial, con medidas
concretas de la escena (por ejemplo, «su cintura queda a la altura de la mesada»), y no se deja para
un arreglo.

**v4, desde cero (dueño, 2026-12-05):** junta en el prompt todo lo que se arregló en las tres rondas,
y fija la escala de Cernícala con medidas de la escena. Va con el bloque W y los dos splashes
(Cernícala primero).

```text
CHARACTERS (keep from the references; image 1 is Cernicala, image 2 is Eleonora):
CERNICALA, a kestrel racer, 162 cm, about 7.5 heads tall, slim and elegant, with long slender legs that
make up about half of her height, narrow shoulders, a slim waist and a moderate bust; an adult with a
small head, never stubby or childlike. Warm chestnut-rufous hair with a few small dark speckles only on
the hair strands, never on her skin; softly rounded almond eyes, deep teal (#1FA4A8) with bright cyan
highlights, never grey or blue; two thin dark vertical stripes on each cheek, one under the eye and one
in front of the ear; fair skin with a warm undertone. Calm, analytical, independent, intellectual,
reserved.
ELEONORA, an Eleonora's-falcon racer, 178 cm, about 8.5 heads tall, very tall with very long legs and a
model's silhouette, a slim waist and a moderately full bust. Long, sleek, glossy dark chocolate-brown
hair, almost black, with a deep side part, falling in soft waves down her back, one side tucked behind
her ear; long, elegant almond eyes with long lashes, warm hazel-gold (#C99A3E) with bright highlights;
under her right eye, one small dark TEARDROP-shaped mark, rounded at the bottom and pointed at the top
like a single painted tear, never a round mole or dot; a small gold earring shaped like a seashell;
warm, golden-olive Mediterranean skin. Elegant, refined, self-assured, proud, secretly humble.

SCENE: "The exact coffee". A quiet Saturday morning in Cernicala's small apartment kitchen, by a tall
window that opens onto a balcony. Cernicala clearly worked all night and has not slept: she wants to
look as classy as her friend, but she is a sleepless scientist. Still, she pours hot water from a slim
gooseneck kettle in a slow, perfect spiral into a pour-over coffee dripper on a glass carafe, and the
stream is flawless. Eleonora came over for breakfast and sits on a tall stool at the end of the
counter, barefoot, a lady with her porcelain cup and a bitten croissant on her saucer. Someone (the
viewer) has just walked into the kitchen, and both look up. On the balcony handrail outside, two real
birds watch them: a kestrel and an Eleonora's falcon, like their owners.

SCALE AND PLACEMENT (important): Cernicala stands a step closer to the camera than Eleonora, so she is
at least as large in the frame. Standing, with her hip leaning on the kitchen counter, the counter top
reaches just below her waist, at the top of her hip bones, and her legs from the hip to the floor are
long. The top of her head is level with the top of Eleonora's head, even though Eleonora is seated on a
tall bar stool. Eleonora's long legs, crossed, reach almost to the floor from the stool.

OUTFITS (casual, no racing suits, no headset, no tablet, no glasses, no pencil, no wings):
Cernicala: an oversized cream knit sweater, a little rumpled, the sleeves falling over half her hands;
loose navy (#1B2A49) lounge pants; thick grey wool socks. Her hair is a wild, messy bedhead: a navy
claw clip barely holding a lopsided bun, big tufts and strands sticking out in all directions, one long
lock falling over her eye.
Eleonora: a navy-and-white striped boat-neck top with the sleeves pushed up to her elbows;
high-waisted, wide-leg cream linen trousers that end at her ankles; a thin gold bracelet; a delicate
thin gold anklet on the ankle of her crossed leg; her hair down. Her elegant cream high heels lie
kicked off on the floor beside the stool, one tipped over.
No logos and no text on anything.

POSES:
Cernicala, on the LEFT third of the frame (a new pose, nothing like her reference): she slouches with
her hip and her free forearm leaning heavily on the counter, her shoulders drooping, her head a little
low, both feet flat on the floor, apart, with the toes turned slightly in; no bent knee and no lifted
foot. Her other hand pours from the kettle with surprising precision, the stream perfectly straight,
and, copying Eleonora, she lifts her pinkie off the kettle handle.
Eleonora, on the RIGHT third of the frame: seated sideways on the tall stool, upright and graceful from
the waist up, one long leg crossed over the other at the knee. In her right hand, a fine porcelain
teacup held with refined etiquette: thumb and index finger lightly pinching the top of the handle, the
middle finger resting just under it, the ring finger and pinkie curled gracefully, her wrist soft, the
cup near her lips. In her left hand, at chest height, the matching saucer, and resting ON the saucer
the enormous flaky croissant with one big bite missing; nothing floats in the air. A few flakes on her
top and on the counter.

FEET (important detail): Eleonora's bare feet are a clear, beautifully drawn detail of the picture. The
foot of her crossed leg hangs in the air in a soft, relaxed point, lit by a warm sunbeam; the other
foot rests on the stool's footrest with the heel lifted. Slender, elegant feet with a high arch, neatly
drawn toes and soft pale-gold polish on the toenails, the gold anklet catching the light. Drawn with
the same care as her hands and face; elegant and natural, never suggestive.

EXPRESSIONS:
Cernicala: exhausted but proud of her pour: heavy half-closed sleepy eyes with soft dark circles under
them, her teal eyes still clear, a sleepy, lopsided little smile, looking at the viewer.
Eleonora: caught mid-chew, looking at the viewer with wide eyes and raised eyebrows, one cheek puffed
full of croissant, a flake on her lip, a light blush rising; still keeping her elegant posture. Funny
and endearing, never ugly.

BIRDS: on the balcony, in the middle of the frame between the two women, two real birds stand ON TOP of
the top handrail, their feet clearly gripping the rail, their whole bodies above the rail and in front
of the sky, their tails hanging down behind it; no bar passes through them. Both look into the kitchen.
On the left, a kestrel (rufous back with dark spots, blue-grey head, dark eye stripe), looking at
Cernicala. On the right, an Eleonora's falcon, slightly larger and slimmer than the kestrel, with long
pointed wings folded past its tail, a dark slate-brown back, a cream-buff breast with dark streaks,
white cheeks, a dark moustache stripe under the eye and a yellow ring around the eye, looking at
Eleonora. Both drawn sharp and natural.

SETTING: bright golden morning sun pouring through the tall window in strong, clear volumetric light
shafts that cut across the kitchen, crossing the rising steam of the coffee; many glowing dust motes
floating in the beams everywhere; warm light pooling on the counter and the floor. Only ONE coffee
maker in the whole scene: the pour-over dripper on the glass carafe in front of Cernicala, no electric
coffee machine, no other carafe and no mug in the foreground. On the counter, a paper bakery bag (no
text) closed with a perfect little sailor's knot of navy string, and a small plate of more croissants.
On the wall by the window, a small shelf with a potted herb and a neat row of glass jars, and three
small sticky notes with abstract pencil curves and arrows, no letters or numbers. Outside, city
rooftops and a pale blue sky, softly out of focus.

CAMERA: a wide horizontal shot from the kitchen doorway, at standing eye level, about a 35 mm lens,
with the counter running diagonally into the scene; nothing blurred in the foreground; the full figures
of both women visible from head to feet; focus on both faces, Cernicala's hands and the kettle, and
Eleonora's hands and feet; strong warm morning backlight from the window, a golden rim on their hair
and shoulders, gentle fill on their faces.
```

### Caracara · «Una fría después de la manguera»

Caracara es compinche, aventurera y despreocupada, y es la mecánica de Boneyard. Su entrenador
canon corre y entrena con ella y después se toman unas cervezas en el taller
(`historia/personajes/caracara.md`). El dueño eligió juntar dos opciones: la manguera (fanservice y
juego) y la cerveza en el taller (compinche).

Lavaron su camioneta vieja, terminó en guerra de agua y ella ganó. Ahora, sentada en la caja,
empapada, te pasa una botella fría para hacer las paces. La cámara es el punto de vista del jugador:
se ve su mano chocando la botella.

- **Sin ala:** lava la camioneta y no su ala, porque el bloque W prohíbe alas y bastidores (Gemini
  se las pondría en la espalda).
- **Escala:** fijada desde el prompt inicial (lección del café de Cernícala).
- **Fanservice leve, dentro del ADR-0024:** musculosa húmeda pero opaca, gotas sobre la piel y la
  cámara a la altura de los ojos.

Se adjunta su splash.

```text
CHARACTER (keep from the reference): CARACARA, a crested-caracara racer, 176 cm, about 8 heads tall,
tall and solid, the sturdiest of the racers: visibly broader shoulders, toned arms, a strong core, wide
hips, powerful long legs and a full bust; feminine and graceful. Long glossy black hair tied in a high
ponytail swept back like a bird's crest, with two cream-white streaks at the temples, and at the base
of the ponytail a small hard dark-bronze metal hair clip shaped like a slim pointed blade, flat and
shiny like jewelry; big, round, bright eyes, warm golden-amber (#D9922B) with bright highlights; a soft
orange-red (#E0552B) blush-like mark on the upper cheeks just under each eye, not crossing the nose;
sun-kissed, warm golden-tan skin. Friendly, adventurous, outgoing, carefree, tomboyish: everyone's best
buddy.

SCENE: "A cold one after the hose". A scorching summer afternoon in the yard of the Boneyard workshop,
a cheerful junkyard garage. She and the viewer (her trainer) just washed her old pickup truck, and it
turned into a water fight: she won, and the viewer got soaked. Now she sits on the open tailgate of the
gleaming wet truck, still dripping, and hands the viewer a cold bottle to make peace: the two bottles
clink right in front of the camera.

SCALE AND PLACEMENT (important): a horizontal 16:9 frame. Caracara sits on the tailgate on the RIGHT
third of the frame, close to the camera and large in the frame, seen from head to boots. She is tall:
seated on the tailgate, her boots hang just above the wet ground, and her head is at the viewer's eye
level. The clinking bottles are a little left of the center of the frame.

OUTFIT (casual workwear, no racing suit, no wings): an olive (#7A8C3C) mechanic's coverall, unzipped
and pulled down to the waist, its sleeves tied around her hips; a plain white ribbed tank top with a
modest scoop neck, damp from the water fight and clinging to her body, opaque, never see-through; her
left forearm wrapped in cream grip tape from the wrist to the elbow; amber-lensed aviator goggles
pushed up on her head; worn brown leather work boots, wet; her brown fingerless gloves tucked into a
coverall pocket; a small smudge of grease on her nose. No logos and no text on anything.

POSE: sitting on the edge of the tailgate, leaning forward toward the viewer with her left forearm
resting on her knee, her legs apart and relaxed, one boot swinging. Her right hand holds out a cold
amber glass bottle (no label), clinking it against the viewer's bottle. Her left hand still loosely
holds the garden hose nozzle, which drips onto the ground. Her wet ponytail hangs over one shoulder,
dripping, and a few wet strands stick to her cheek and neck.

THE VIEWER: only the viewer's forearm and hand are visible, entering the frame from the lower left, in
a soaked grey work-shirt sleeve, holding a matching cold amber bottle (no label) that clinks against
hers. Nobody else is in the scene.

EXPRESSION: a huge, warm, teasing grin, one eye squinting because a drop of water is running down from
her hair, looking straight at the viewer, as if saying "you had it coming, partner"; a light flush from
the heat and the laughing.

WATER AND FANSERVICE (light, playful, never suggestive): glittering water droplets on her shoulders,
her toned arms and her collarbones, catching the sun; her damp skin with a soft glossy sheen; drops
falling from her ponytail and her boots; condensation beading on the cold bottles; the camera at eye
level, never aimed at her chest or hips.

SETTING: behind her, the old rust-and-olive pickup truck, freshly washed, wet and gleaming, with a
blank license plate; the open doors of a big corrugated-metal hangar with a half-repaired engine and
shelves of tools inside, in warm shadow; stacks of scrap metal and old tires around the yard; puddles
on the concrete reflecting the sky; the garden hose snaking across the ground, a last spray from it
making a small rainbow in the air; a string of unlit bulb lights over the hangar door; a deep blue
summer sky with a few big white clouds.

CAMERA: a horizontal shot at eye level, from the viewer's point of view, slightly to her left, about a
35 mm lens; the clinking bottles sharp in the near foreground, her face and body sharp, the hangar and
the yard softly out of focus; strong late-afternoon golden sunlight from behind her and to the side, a
bright golden rim on her wet hair, shoulders and arms, sparkling highlights on every drop, and warm
bounce light from the wet ground on her face.
```

**Arreglos sobre la imagen (dueño, 2026-12-05):** salió bien al primer intento. Se suma a Chimanga de
fondo, empapada y furiosa, en clave de comedia de anime: el dueño mandó ejemplos con cachetes
inflados, la vena de enojo, los ojos «> <» y la boca abierta con dientes de tiburón. Para la edición
se adjuntan el fondo (imagen 1) y el splash de Chimanga (imagen 2), en un pedido solo.

```text
1. Image 1 is the wallpaper to edit; image 2 is CHIMANGA, used ONLY for her identity (face, eyes, hair, markings, body); do not copy her pose, outfit or background. Add Chimanga in the background on the left, standing on the wet concrete just outside the open hangar door, between the hangar and the hose, small in the frame but full-body and in focus: 160 cm, about 7 heads tall, wiry and compact, clearly shorter than Caracara, with adult proportions. She is completely soaked from the water fight and furious about it, in an exaggerated, funny anime way: her shaggy warm-brown (#6B4A32) wolf-cut with sandy-blonde streaks is plastered flat and dripping over her face; jade-green (#3E9E74) eyes; a thin pale cream line above each eye; olive skin. She wears a soaked rust-brown T-shirt, a sleeveless olive work vest full of pockets, brown work pants and scuffed steel-toe boots, with her welding visor pushed up on her head, water pouring off its edge. Pose: stomping toward Caracara, both fists clenched and shaking at her sides, shoulders hunched up, one boot splashing in a puddle. Expression: a huge comic anime rage aimed at Caracara: eyebrows slashed down hard, wide glaring eyes with tiny pupils, red cheeks puffed with anger, her mouth wide open in a shout showing small pointed shark-like teeth, a red cross-shaped anger vein on her forehead, a little puff of angry steam from her head and a tiny dark rain cloud hovering over her. No text and no letters. Keep Caracara, the bottles, the viewer's hand and everything else exactly the same.
```

Arreglos opcionales sobre Caracara:

```text
2. Caracara's tank top (the woman on the right) looks see-through where it is wet. Make it an opaque plain white ribbed tank top, damp and clinging but never translucent, with no skin showing through the fabric. Keep everything else exactly the same.
3. The grease smudge on Caracara's nose (the woman on the right) covers her whole nose and looks like a dark nose. Make it one small, thin dark streak of grease across the bridge of her nose, with her nose otherwise the same skin tone as her face. Keep everything else exactly the same.
```

**Chimanga, segunda edición (dueño):** salió enojada, pero no se entendía por qué. Se pide empapada
de forma exagerada, con un charco a los pies y el chorro de la manguera pegándole.

```text
4. Make Chimanga (the small angry woman in the background by the hangar door) dramatically, comically SOAKED, so it is obvious why she is angry: the spray from the hose on the ground now arcs up and splashes straight onto her, with the small rainbow in its spray; her hair hangs flat and plastered over her face, pouring water; her T-shirt, vest and pants are dark and heavy with water and stuck to her; streams of water run off her elbows, her fingertips, the edge of her welding visor and her vest pockets, and a little jet squirts out of the top of one boot; she stands in a big, wide puddle with splashes around her feet. Keep her furious expression, the anger vein, the rain cloud and the steam puff, Caracara and everything else exactly the same.
```

**Cierre (2026-12-05):** el dueño la aprobó. El chorro hacia Chimanga rompió la imagen: Gemini no
logra que una trayectoria termine en una persona. Se volvió a la imagen anterior y se pidió solo lo
empapado, con el charco y sin chorros ni arco iris nuevos. Así salió bien.

**Primera temporada:** cinco fondos de pantalla (dueño): Peregrina, Cernícala y Caracara hechos;
faltan Eleonora y Alcotana.

### Eleonora · «Gala, puerta de atrás»

Eleonora es la dama de Lumière que viene en secreto de una isla de pescadores (`roster-sr.md:402`).
En plena gala de su escudería se escapa por la puerta de servicio de la cocina y, sentada en un cajón
de pescado con el vestido de noche, come pescado frito de un cucurucho de papel con los dedos. Lo
comparte con un gato callejero y es feliz.

El dueño la quiere curvilínea, muy elegante y sensual por naturaleza, haciendo algo simpático y del
todo casual. Para quedar dentro del techo del ADR-0024:
- **Escote:** el vestido lleva escote en V hasta el pecho, nunca más abajo de la mitad del esternón.
- **Espalda descubierta y falda larga** que le cubre las piernas.
- **Sin pose insinuante:** lo sensual sale de cómo se sostiene, no de la pose.
- **No mira al jugador:** come con los ojos cerrados, feliz, así no repite la cara de «descubierta»
  del desayuno con Cernícala.

Se adjunta su splash.

```text
CHARACTER (keep from the reference): ELEONORA, an Eleonora's-falcon racer, 178 cm, about 8.5 heads
tall, very tall with very long legs and a model's silhouette; a curvy, elegant hourglass figure with a
slim waist, rounded hips and a full bust; graceful and sensual by nature, in the way she holds herself,
never in a posed or suggestive way. Long, sleek, glossy dark chocolate-brown hair, almost black, with a
deep side part, in soft waves; long, elegant almond eyes with long lashes, warm hazel-gold (#C99A3E)
with bright highlights; under her right eye, one small dark TEARDROP-shaped mark, rounded at the bottom
and pointed at the top like a single painted tear, never a round mole or dot; small gold earrings
shaped like seashells; warm, golden-olive Mediterranean skin. Elegant, refined, self-assured, proud,
secretly humble: a fisher-island girl who taught herself her perfect manners.

SCENE: "Gala, back door". A warm summer night. Inside a grand hotel, the Lumiere team's gala is in full
swing, but Eleonora has slipped out through the kitchen's service door into the quiet back alley.
Sitting on an upturned wooden fish crate in her evening gown, she eats fried fish from a paper cone
with her fingers, completely happy, sharing bites with a stray cat that came begging. It is a small,
candid, sweet moment she thinks nobody sees.

SCALE AND PLACEMENT (important): a horizontal 16:9 frame. Eleonora sits on the RIGHT third of the
frame, close to the camera and large in the frame, seen from head to bare feet. She is very tall:
seated on the low crate, her long legs reach far forward under the gown, her knees well above the
crate, and her head is about level with the middle of the open service door.

OUTFIT (evening wear, no racing suit, no wings): a long, floor-length midnight-navy satin evening gown
that follows her curves, with thin straps, an elegant V neckline to the upper chest that never goes
lower than mid-sternum, and an open back to the waist; the long skirt pools softly on the crate and
over the cobblestones and covers her legs. A fine gold chain necklace, her gold seashell earrings and a
thin gold bracelet. Her hair is swept over her left shoulder in glossy waves, leaving her bare back and
right shoulder visible. Her elegant gold high heels stand neatly side by side on the crate next to her,
and she is barefoot, her bare toes peeking out from under the hem on the warm cobblestones. No logos
and no text on anything.

POSE: sitting sideways on the crate, her back straight and graceful even now, her body turned 3/4
toward the camera so her open back and shoulder catch the light. On her lap, her left hand holds a
paper cone (no text) of golden fried fish and lemon wedges. Her right hand, with the pinkie still
raised out of habit, lowers a small piece of fried fish toward a scruffy little tabby cat sitting up on
its hind legs beside her skirt, one paw reaching for it.

EXPRESSION: pure, unguarded happiness: her eyes softly closed, her head tilted a little back, a wide,
genuine, contented smile while she chews, a light blush; a tiny crumb at the corner of her mouth. She
does not look at the viewer.

SETTING: the back alley of the grand hotel at night: the service door wide open on the left of the
frame, spilling warm golden kitchen light and a little steam onto the wet cobblestones; above, tall
arched ballroom windows glowing with chandelier light, blurred and without visible people; stacked
wooden crates, a coiled navy rope tied in a neat sailor's knot hanging on a hook by the door, an old
brick wall with climbing jasmine, a single iron wall lamp; puddles reflecting the warm light; a deep
blue night sky with a few stars and a crescent moon between the rooftops.

CAMERA: a horizontal shot at a low seated eye level, from slightly to her front left, about a 35 mm
lens; Eleonora, the paper cone and the cat sharp; the alley and the glowing windows softly out of focus
with warm bokeh. Warm golden light from the kitchen door rims her bare back, her shoulder and her hair
from behind, glints on the satin, the gold jewelry and the cat's whiskers; a cool, soft blue moonlight
fills her face and the alley, a gentle warm-and-cool contrast.
```

**Arreglos sobre la imagen (dueño, 2026-12-05):** salió bien. Las piernas quedaron raras: el prompt
pedía que se estiraran «muy adelante» con las rodillas por encima del cajón, y eso no tiene una postura
posible. Se corrige con la postura sentada concreta. Además se sacan la soga y la miga, y la marca se
pasa a lágrima. El vestido azul noche queda: el dorado de Lumière ya está en las joyas y los tacos, y
el azul es el de su soga.

```text
1. Fix Eleonora's legs (the woman in the navy gown on the right), which look twisted and too long: she sits normally on the crate, her thighs resting flat along the top of the crate, her knees bent at a natural right angle at the front edge of the crate, her shins going straight down, and both bare feet resting flat on the cobblestones just below her knees, ankles lightly crossed. The satin gown drapes over her thighs and knees and falls straight down to the ground, following the shape of her legs, her bare toes peeking out from under the hem. Keep her upper body, her face, her hands, the cat and everything else exactly the same.
2. On Eleonora's face (the woman in the navy gown on the right): remove the crumb from her lip, and replace the round dark mole under her right eye with one small dark teardrop-shaped mark, rounded at the bottom and pointed at the top, like a single painted tear. Keep her closed eyes, her smile, her blush and everything else exactly the same.
3. Remove the coiled navy rope hanging on the hook on the brick wall at the far left of the image, and the hook with it; show plain brick wall there. Keep everything else exactly the same.
4. (optional) Add a fine gold art-nouveau embroidery along the edges of Eleonora's navy gown (the woman on the right): thin, flowing gold lines along the neckline, the straps and the hem. Keep the gown's color, shape and everything else exactly the same.
```

**Cierre de Eleonora (2026-12-05):** el dueño la aprobó con los tres arreglos, sin el bordado
opcional.

### Alcotana · «La libélula»

Alcotana es impaciente y temeraria, y nunca se queda quieta (`roster-sr.md`, 3.4). El alcotán caza
libélulas en pleno vuelo, y ella lleva un aro con forma de libélula. Salió a correr y una libélula se
le posó en la punta de la nariz. Por primera vez en su vida se quedó congelada a mitad de un paso, sin
respirar, para no espantarla. La que nunca espera por fin atrapó una, esperando.

- **Ropa:** de correr. Las calzas llevan paneles rojizos en los muslos, como los «pantalones» del
  alcotán, y en la mano tiene la lista de marcador.
- **Escala:** fijada desde el principio. Está en el tercio izquierdo y el estanque se abre a la
  derecha.
- **Alas:** el bloque W prohíbe alas, así que el prompt aclara que las únicas alas son las de las
  libélulas.

Se adjunta su splash. En el bloque W, la línea LIMITS dice «Clothes as described in the scene».

```text
CHARACTER (keep from the reference): ALCOTANA, a Eurasian-hobby racer, 158 cm, about 7 heads tall:
short and light, all legs and energy, with fully adult proportions and a mature face, never childlike.
A light, wiry sprinter's build: narrow, compact shoulders, a small bust, a flat toned stomach, a slim
waist, narrow hips and long, quick legs for her height with defined calves. A short charcoal-black
(#22262B) pixie cut with a cool blue sheen, an undercut on her left side and the long right side swept
forward over her forehead in sharp, wind-blown points; sharp, narrow, upturned eyes, ice silver-grey
(#B8C4CF) with sharp radial streaks like speed lines, a dark slate (#3E4A56) rim and a thin bright
orange-red (#E2552D) ring around a small pupil, never blue, brown or red overall; one bold dark
charcoal stripe slanting down under each eye; light, sun-touched skin; a single small silver earring
shaped like a dragonfly. Impatient, reckless, blunt, restless, tomboyish: she has never stood still in
her life.

SCENE: "The dragonfly". A summer evening by a quiet pond outside town. Alcotana was out on a run, as
fast as always, when a dragonfly landed right on the tip of her nose. For the first time in her life
she has stopped dead and is holding perfectly still, frozen mid-stride, not even breathing, so it will
not fly away. More dragonflies dance around her in the golden light. The hobby falcon hunts
dragonflies; she has finally caught one, by waiting.

SCALE AND PLACEMENT (important): a horizontal 16:9 frame. Alcotana stands on the dirt path along the
pond on the LEFT third of the frame, close to the camera and large in the frame, seen from head to
running shoes; the pond, the reeds and the sunset open up on the right. She is short and light, but
long-legged, with adult proportions.

OUTFIT (casual running clothes, no racing suit, no wings): a sleeveless slate-grey (#4A5A6A) running
tank with thin rufous-orange (#C1502E) trim at the armholes and a modest crew neck; full-length black
running tights with a rufous-orange panel on each thigh like a hobby's red "trousers"; light
silver-and-orange running shoes; a slim black sports watch on her left wrist; on the back of her left
hand, a few faint short lines of marker scribbles like a checklist, not readable. No logos and no text
on anything.

POSE: frozen mid-stride like a statue: her weight on her bent left leg, her right foot lifted behind
her with only the toe of the shoe touching the path, as if stopped in the middle of a step; both arms
stiff and stretched out to the sides for balance, fingers spread and rigid; her shoulders up, her neck
stiff, her chin pulled in. A dragonfly sits on the very tip of her nose, its tiny wings spread.

EXPRESSION: comically intense concentration: both eyes crossed, staring at the dragonfly on her nose;
eyebrows raised high; lips pressed tight and cheeks slightly puffed from holding her breath; a single
small sweat drop on her temple; a faint blush. Funny and sweet, never ugly.

SETTING: a quiet pond at golden hour: tall reeds and cattails glowing at the water's edge, water
lilies, wildflowers along the dirt path; the low sun near the horizon over the water, a sky from warm
gold to soft peach with a few pink clouds; the still water mirroring the sky; six or seven more
dragonflies hovering and darting around her, their thin translucent wings glittering like glass in the
backlight, one hovering right beside her dragonfly earring as if comparing; tiny glowing insects and
floating seeds drifting in the light; a light breeze moving the reeds and her bangs.

WINGS NOTE: the only wings in the picture are the dragonflies' own tiny natural wings. She has no wings
or wing frames of any kind.

CAMERA: a horizontal shot from a low angle on the path, slightly to her front right, about a 50 mm
lens; Alcotana and the dragonfly on her nose sharp, the pond, the reeds and the sunset softly out of
focus with warm bokeh. Strong golden backlight from the low sun behind her and to the right, a bright
golden rim on her hair, her stiff arms and her legs, the dragonfly wings sparkling; a soft warm fill on
her face.
```

**Arreglos (2026-12-05):** la primera imagen salió más lavada y plana que las otras cuatro. Gemini
arregló las zapatillas (tenían una franja con forma de logo), pero no cambió el estilo, la cara ni el
color con ediciones. Pasó lo mismo que con la escala de Cernícala: una edición no cambia el estilo de
una imagen. La lista en el dorso de la mano tampoco salió, porque la mano mostraba la palma: el pedido
estaba mal.

Se regeneró en un chat nuevo con una segunda imagen como referencia de estilo, el fondo de Eleonora
ya terminado, y este párrafo después del bloque W:

```text
STYLE REFERENCE. Image 2 is a finished wallpaper from the same game. Use it ONLY for the drawing
style: the same high-end anime rendering, line weight, crisp cel shading, rich saturated colors,
contrast and lighting quality. Do NOT copy its scene, its character, its pose, its setting or its
colors palette of night and navy: this picture is a golden-hour scene by a pond, described below.
Image 1 is Alcotana, used only for her identity.
```

Salió con más color, más contraste y la cara a 3/4. Para los próximos fondos, adjuntar siempre un
fondo aprobado como referencia de estilo mantiene parejo el set.

```text
Alcotana's running shoes have a stripe that looks like a brand logo. Replace it with plain silver
shoes with simple rufous-orange (#C1502E) soles and laces and no stripes, swooshes or logo-like
shapes. Keep everything else exactly the same.
```
