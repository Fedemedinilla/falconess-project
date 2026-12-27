# Tanda 3: los textos de los diez eventos

- **Estado:** borrador para que lo lea el dueño (2026-12-27). Nada de esto está en el juego.
- **Qué son:** eventos cortos con dos opciones, primero de las cuadrillas (decisión 4 del plan de la
  tanda 3, 2026-12-24).
- **Cómo se leen:** sale el texto, se elige una opción y aparece su cierre. «Ella» es la Falconess de
  la temporada, sea cual sea.
- **Escritos con** `docs/design/biblia-escritura.md` y `docs/design/investigacion-personajes.md`, leídas
  enteras. Español neutro con tuteo.

## 1. Los textos

### Box Kōryū

#### 1. El cronómetro tapado

> La Jefa tapa el cronómetro con la mano. «Medio segundo mejor que ayer. O medio segundo peor.
> ¿Quieres saberlo, o que corra otra vez?»
- **Destapar el cronómetro.** _Era mejor. Ella pide ver el número. Después pide ver el de ayer._
- **Que corra otra vez.** _La Jefa mira el tiempo nuevo y se guarda el cronómetro sin decir nada. En
  Kōryū, eso es un aplauso._

#### 2. La orquesta de los martes

> Ishida, el asesor de pilotos, ofrece la orquesta de Kōryū para el entrenamiento del martes. Son
> sesenta músicos. Ya afinaron.
- **Aceptar la orquesta.** _El de los platillos se queda mirándola pasar y entra dos compases tarde.
  Ishida lo anota._
- **Pedir un solo tambor.** _Ishida escribe «un tambor» como quien escribe una mala noticia. El martes,
  ella pisa cada golpe._

### Sala de telemetría Altair

#### 3. Dos preguntas

> La analista Quist trae un formulario para ella. «Es breve. Dos preguntas.» La segunda tiene cuarenta
> partes.
- **Contestarlo entero.** _Tres horas después, Quist sabe a qué hora del día corre mejor. Ella también._
- **Contestar solo la primera.** _Era «¿Durmió bien?». Quist anota el «sí» y, al lado, «dudoso». Esa
  tarde la sala cierra temprano._

#### 4. Sin datos

> Todas las pantallas de Altair están apagadas. Quist sostiene un vaso de agua en medio de la sala.
> «Falla general. Hasta mañana, ella no tiene velocidad.»
- **Entrenar sin datos.** _Quist la sigue desde la baranda. Al final levanta un pulgar, lo mira y le
  corrige el ángulo._
- **Ayudar a Quist con los cables.** _La primera pantalla que se enciende muestra la última vuelta de
  ella. Quist la deja ahí todo el día._

### Cuadrilla Boneyard

#### 5. Sobró un tornillo

> La cuadrilla terminó de armar las alas. En la mesa queda un tornillo. Cuatro mecánicos lo miran como
> si acabara de entrar por la puerta.
- **Desarmar hasta encontrarle lugar.** _Era de la radio. Ahora la radio funciona, y ella conoce sus
  alas pieza por pieza._
- **Que las pruebe así, a un metro del piso.** _Vuelan bien. Vuelan muy bien. Desde hoy el tornillo
  tiene su propio clavo en la pared._

#### 6. La mesa del sábado

> Es sábado y hay una mesa larga en medio del taller, con un plato para ella y otro para ti. Detrás
> armaron una rampa. «Por si se aburren», dice alguien.
- **Sentarse a comer.** _En tres horas nadie habla de tiempos. Ella se va con medio pastel envuelto en
  un plano viejo._
- **Ir a ver la rampa.** _Son dos puertas atornilladas. Una todavía tiene timbre, y ella lo pisa en
  cada salto._

### Taller Steinhaus

#### 7. Dos kilos

> El maestro del taller pone en el banco una placa de metal numerada. «Pesa dos kilos. No sirve para
> nada. Que la lleve puesta una semana.»
- **Que la lleve.** _El viernes se la quitan. Ella da un paso normal y llega a la otra punta del
  taller._
- **Preguntarle para qué.** _El maestro saca un cuaderno con veinte años de placas y lo abre en la
  primera hoja. Ella no se va hasta la última._

#### 8. En mantenimiento

> El maestro cuelga un cartel en la máquina de entrenar: «En mantenimiento». La máquina funciona
> perfecto. «El cartel es para ella», dice.
- **Respetar el cartel.** _Ella duerme hasta las once. Cuando vuelve, el cartel ya no está y la máquina
  tiene aceite nuevo._
- **Negociar una hora.** _El maestro acepta una hora. La cuenta parado al lado, con el reloj de pared en
  la mano._

### Fuera de las cuadrillas

#### 9. La pizarra (después de una carrera sin podio)

> Hoy no hubo podio. En la pizarra sigue escrito el entrenamiento de mañana a las siete, y nadie se
> anima a borrarlo.
- **Borrarlo.** _Ella llega a las siete igual. Se sienta en la baranda y mira la pista vacía hasta que
  le da hambre._
- **Dejarlo escrito.** _A las siete ella lee la pizarra y empieza. Nadie nombra la carrera hasta el
  jueves._

#### 10. Alas de cartón

> En la baranda hay una niña con alas de cartón. No pide una firma. Pide una revisión técnica.
- **Que ella las revise en serio.** _Ella mide el cartón con los dedos y receta más cinta en la
  izquierda. La niña sale corriendo a corregirlo, sin despedirse._
- **Llevarla al hangar.** _La cuadrilla deja todo durante veinte minutos. Las alas de cartón se van con
  un número de serie de verdad._

## 2. Lo que conviene que mires

1. **No hay eventos de Lumière.** En el celular cada temporada empieza con las mismas cuatro cuadrillas,
   y Lumière no está (`apps/web/src/screens/model/new-season.ts:14`,
   `apps/web/src/mobile/SelectScreen.tsx:146`). Un evento suyo no saldría nunca. Sus dos lugares los
   ocupan el 9 y el 10.
2. **Hay personajes de apoyo.** La Jefa ya está en el juego. Ishida y Quist salen de los capítulos en
   propuesta de la historia principal (`docs/design/historia/capitulos/`), así que usarlos acá los
   estrena. El maestro de Steinhaus es nuevo y no tiene nombre. Si preferís guardar a alguno, su lugar
   lo ocupa «alguien de la cuadrilla» y el texto se ajusta.
3. **Son dos opciones y no tres.** La biblia pide aceptar, rechazar y desviar; para los eventos cortos
   aprobaste dos. Cada par usa dos de esas tres posturas y ninguna es la correcta.
4. **El cierre necesita un cambio chico.** Hoy solo tienen texto de resultado las opciones con azar
   (`packages/schema/src/event.ts:23`). Entraría en el primer PR, con el lugar donde se lee.

## 3. Efectos propuestos

Son un punto de partida: los números salen de medirlos en el segundo PR. Cada opción da algo, ninguna
es mala suerte y solo dos opciones de veinte mueven el ánimo, porque es lo que más pesa en el balance.

| Evento              | Opción             | Postura  | Efecto                          |
| ------------------- | ------------------ | -------- | ------------------------------- |
| 1. El cronómetro    | Destapar           | aceptar  | INT +10, vínculo Kōryū +5       |
|                     | Que corra otra vez | desviar  | AGI +15, vigor −10              |
| 2. La orquesta      | Aceptar            | aceptar  | ánimo +1                        |
|                     | Un solo tambor     | desviar  | AGI +10, vínculo Kōryū +5       |
| 3. Dos preguntas    | Entero             | aceptar  | INT +15, vigor −10              |
|                     | Solo la primera    | rechazar | vigor +10, vínculo Altair +5    |
| 4. Sin datos        | Entrenar           | desviar  | TÉC +10                         |
|                     | Los cables         | aceptar  | INT +5, vínculo Altair +10      |
| 5. El tornillo      | Desarmar           | rechazar | TÉC +10, vínculo Boneyard +5    |
|                     | Probarlas          | aceptar  | COR +15, vigor −10              |
| 6. La mesa          | Comer              | aceptar  | vigor +10, vínculo Boneyard +10 |
|                     | La rampa           | desviar  | COR +10                         |
| 7. Dos kilos        | Que la lleve       | aceptar  | RES +15, vigor −10              |
|                     | Para qué           | desviar  | INT +5, vínculo Steinhaus +10   |
| 8. En mantenimiento | Respetar           | aceptar  | vigor +20                       |
|                     | Una hora           | desviar  | RES +10, vínculo Steinhaus +5   |
| 9. La pizarra       | Borrarlo           | rechazar | vigor +15                       |
|                     | Dejarlo            | aceptar  | COR +10                         |
| 10. Alas de cartón  | Revisarlas         | aceptar  | TÉC +10                         |
|                     | Al hangar          | desviar  | ánimo +1                        |

**Cuándo salen:** una vez por temporada cada uno. El primero de cada cuadrilla, en la primera mitad; el
segundo, en la segunda y con el vínculo en 40 o más. El 9 sale solo después de una carrera sin podio que
no corte la temporada. Las semanas exactas se eligen midiendo, para que no caigan todos juntos.

## 4. En inglés

Van con el mismo tono, no palabra por palabra.

| Evento | Texto                                                                                                                                                                                | Opción 1 y su cierre                                                                                                                                                      | Opción 2 y su cierre                                                                                                                                       |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1      | The crew chief covers the stopwatch with her hand. "Half a second better than yesterday. Or half a second worse. Want to know, or should she run it again?"                          | **Uncover the stopwatch.** It was better. She asks to see the number. Then she asks to see yesterday's.                                                                   | **Have her run it again.** The chief reads the new time and pockets the stopwatch without a word. At Kōryū, that's applause.                               |
| 2      | Ishida, the pilots' advisor, offers the Kōryū orchestra for Tuesday's training. Sixty musicians. They've already tuned up.                                                           | **Accept the orchestra.** The cymbal player watches her go by and comes in two bars late. Ishida makes a note of it.                                                      | **Ask for a single drum.** Ishida writes "one drum" the way you'd write bad news. On Tuesday, she lands on every beat.                                     |
| 3      | Quist, the analyst, has a form for her. "It's brief. Two questions." The second one has forty parts.                                                                                 | **Fill in all of it.** Three hours later, Quist knows what time of day she runs best. So does she.                                                                        | **Answer just the first one.** It was "Did you sleep well?" Quist writes down the "yes" and, next to it, "doubtful". The room closes early that afternoon. |
| 4      | Every screen at Altair is dark. Quist stands in the middle of the room holding a glass of water. "Total failure. Until tomorrow, she has no speed."                                  | **Train without data.** Quist follows her from the rail. At the end she gives a thumbs up, looks at it, and corrects the angle.                                           | **Help Quist with the cables.** The first screen to light up shows her last lap. Quist leaves it there all day.                                            |
| 5      | The crew has finished putting the wings together. There's one screw left on the table. Four mechanics stare at it as if it had just walked in.                                       | **Take them apart until it fits somewhere.** It was from the radio. Now the radio works, and she knows her wings piece by piece.                                          | **Have her try them as they are, a meter off the ground.** They fly well. They fly really well. As of today, the screw has its own nail on the wall.       |
| 6      | It's Saturday, and there's a long table in the middle of the workshop, with a plate for her and one for you. Behind it, they've built a ramp. "In case you get bored," someone says. | **Sit down to eat.** Three hours, and nobody mentions lap times. She leaves with half a pie wrapped in an old blueprint.                                                  | **Go look at the ramp.** It's two doors bolted together. One still has its doorbell, and she hits it on every jump.                                        |
| 7      | The workshop master sets a numbered metal plate on the bench. "Weighs two kilos. Does nothing. She wears it for a week."                                                             | **Have her wear it.** On Friday it comes off. She takes one normal step and ends up across the workshop.                                                                  | **Ask what it's for.** The master brings out a notebook with twenty years of plates and opens it to the first page. She doesn't leave until the last.      |
| 8      | The master hangs a sign on the training machine: "Under maintenance". The machine works perfectly. "The sign is for her," he says.                                                   | **Respect the sign.** She sleeps until eleven. When she's back, the sign is gone and the machine has fresh oil.                                                           | **Bargain for an hour.** The master agrees to one hour. He times it standing next to her, holding the wall clock.                                          |
| 9      | No podium today. Tomorrow's seven o'clock training is still on the board, and nobody dares to erase it.                                                                              | **Erase it.** She shows up at seven anyway. She sits on the rail and watches the empty track until she gets hungry.                                                       | **Leave it up.** At seven she reads the board and starts. Nobody mentions the race until Thursday.                                                         |
| 10     | There's a girl at the rail with cardboard wings. She doesn't want an autograph. She wants a technical inspection.                                                                    | **Have her inspect them properly.** She measures the cardboard with her fingers and prescribes more tape on the left. The girl runs off to fix it without saying goodbye. | **Take the girl to the hangar.** The crew drops everything for twenty minutes. The cardboard wings leave with a real serial number.                        |
