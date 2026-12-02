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
  - nunca un escote profundo ni una abertura en el escote;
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
exactly; it is never open further than the middle of the sternum, never a deep plunge and never a cleavage
window. Her outer layer, signature pieces, gloves and boots are given in her character sheet.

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
asphalt, the helmet and the suit; nudity, lingerie, a leotard, bare legs, a deep plunge or a cleavage window;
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
