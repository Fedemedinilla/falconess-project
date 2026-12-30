# Fórmulas y constantes

Cada fórmula se documenta aquí **antes** de implementarse: intención, expresión, unidades, rango
esperado y constante(s) implicadas. Las constantes viven en `packages/sim/src/rulesets/v1/constants.ts`
y solo cambian con un reporte de `pnpm sim:batch` adjunto al PR.

Convención de unidades: enteros; unidades públicas ×1000 (`1 m = 1000`, `1 m/s = 1000`) en
constantes, log y documentos; multiplicadores en per-mille (`1000 = ×1.0`). Dentro del motor de
carrera la posición va en pu = 1/225 mm y la velocidad en vu = 1/15 mm/s (mm y mm/s con el resto
por tick en el mismo entero; ADR-0003 D1, pendiente de aceptación: ver "Unidades del motor").
Redondeo: floor, salvo que se diga otra cosa.

## Temporada

### Stats efectivas

Intención: una sola conversión de stats base a stats "del día" antes de entrenar o correr.
`S_eff = floor(S_base × m_mood × a_aptitud / 1000 / 1000)` con `m_mood ∈ {1100,1050,1000,980,950}`
(v1; v2 en "Temporada v2") para ánimo +2…−2 y `a_aptitud` por letra S…G = 1100, 1050, 1000, 950, 900, 850, 800, 700.
La letra de la posición de carrera multiplica `intelligence` (ADR-0008; antes, la del estilo de las
alas); `agility` no lleva letra (ADR-0007 quitó la aptitud de bioma). Rango: 1–1320.

### Cuántas habilidades

Intención: que juntar habilidades sea una estrategia. En la v1 a la v4 aprende hasta 6 más las ranuras de sus alas, y
corre con hasta 8. En la v5 no hay límite al aprender y entran a una carrera hasta 24, más de lo que hoy puede coincidir
(`season.noSkillLimit`, `race.maxSkills`, ADR-0052).

### Ganancia de entrenamiento

Intención: el nivel de pista (1–5) fija la base, el ánimo y las cuadrillas presentes la escalan.
`gain = floor(base[level] × (1000 + Σ crewBonus) × m_mood × (1000 + growth) / 10^9)` (`m_mood` de
entrenamiento: `trainMoodMult`, en v1 igual a la tabla de carrera), un solo
redondeo al final, con `base = [44, 52, 60, 68, 76]` (el brief proponía 8–14; con 48 turnos esa
base deja la temporada en ~135 por stat, lejos del objetivo 550–800, así que se recalibró en la
primera pasada y queda pendiente de `sim:season-batch` con el motor real) y `growth` el multiplicador
de la Falconess para esa stat (0–300 per-mille; el calendario de un ruleset puede darle el suyo,
ADR-0041); nivel de pista = `1 + floor(usos / 4)`, máximo 5.
Cada entrenamiento simple sube además una stat secundaria al 50 % (`agility→technique`,
`stamina→courage`, `technique→agility`, `simulator→technique`); `risk-flight` da `courage ×1.5` y
`agility ×0.5`; `simulator` da `intelligence` y +5 puntos de habilidad. Rango por sesión: 5–30.

Sin bonos por copias ni por nivel de cuenta: ninguna Falconess crece más rápido por tener copias
o temporadas jugadas (ADR-0026 §6, BRIEF §9 invariantes 3 y 4). El nivel de las SR que puso el
PR B (#86) se sacó con la rareza.

### Fallo de entrenamiento (v1)

`p_fail = 50 + floor(fatigue / 4)` per-mille para entrenamientos simples; `risk-flight` 120 con 30
de fallo grave (lesión: 2 turnos). Fallo = −(gain/2) en la stat y ánimo −1. En el código es
`failModel` "linear" (v2 usa la curva: ver "Temporada v2").

### Fatiga (v1)

Costos: entrenamientos simples +20, `risk-flight` +30, `simulator` +10, `workshop` +5, `rest` −40,
`outing` −10. `fatigue ≥ 80` fuerza `rest`. Rango 0–100.

### Cuadrillas en el hangar

Cada turno, cada fabricante del hangar aparece en los entrenamientos de sus stats con probabilidad
`350 + 50 × bondLevel` per-mille, `bondLevel = floor(bond / 20)`, bond 0–100.

**Sintonía (ADR-0016, ruleset v3).** Intención: el vínculo sirve para llegar a la sintonía (el
entrenamiento de amistad de Umamusume), en vez de que el bono de la cuadrilla esté desde la semana 1.

- Presencia: `crewPresenceBase` 500 + 50 × `bondLevel` ‰; la cuadrilla que viene se para en **uno**
  de sus entrenamientos, sorteado con su propio `Rng(${seed}/crew/${turn}/${cuadrilla})` (ningún
  sorteo viejo se mueve).
- Bono en `Σ crewBonus`: `crewSync.basePm` 100 si `bond < crewSync.minBond` (80), `crewSync.syncPm`
  250 desde 80; el `trainingBonus` del fabricante solo vale en v1/v2.
- Vínculo: +14 por entrenar con ella (`bondPerTraining`), +10 por la Salida con la cuadrilla elegida
  (`bondPerOuting`), tope 100.
- Rango esperado (jugadora que sigue a sus cuadrillas, Normal): primera sintonía en la semana 25-28,
  11-17 % de sus entrenamientos en sintonía (`.work/bond`).

**Dos compañeras (ADR-0047, `season.companions`; solo si el `start` trae `companions`).** Intención: que importe a qué
cuadrillas se elige. El vínculo crece solo con las dos elegidas; las otras quedan en 0.

- Bono en `Σ crewBonus`: `companions.syncPm` 400 con vínculo `crewSync.minBond` (80) o más, `companions.basePm` 50 en
  cualquier otro caso. La presencia y lo que sube el vínculo no cambian.
- Rango esperado (jugadora que sigue a su par, Normal): la primera en sintonía entre las semanas 11 y 14, la segunda
  entre la 16 y la 20.

### Temporada v2 (ADR-0006)

Decisión del dueño tras el playtest 1: el vigor se vacía al entrenar y se llena al descansar, no hay
descanso forzado, el riesgo de fallar sube cuando el vigor baja y el ánimo pesa más. Constantes en
`packages/sim/src/rulesets/v2/constants.ts`; v1 lleva los mismos campos con valores que reproducen
v1 exactamente (columna "v1"). Todo en enteros; un solo `floor` al final de cada producto.

**Vigor (solo presentación).** Intención: una barra que se vacía, como la energía de Umamusume, sin
cambiar el estado. `vigor = fatigueMax − fatigue` (0–100); el campo del estado y de los eventos sigue
siendo `fatigue`. Un costo de fatiga +20 se muestra como vigor −20. Helper: `vigor(ruleset, fatigue)`.

**Curva de fallo.** Intención: entrenar fresca no falla; con poco vigor fallar es cada vez más
probable y el jugador lo ve en el botón. Con `failModel` "curve" y la fatiga **antes** de entrenar:
`x = max(0, fatigue − failCurveStart)`, `span = fatigueMax − failCurveStart`,
`curva = floor(failCurveMax × x × x / (span × span))` ‰. Simple: `curva`. Vuelo de riesgo:
`riskFlightFail + curva`. Simulador: `floor(failCurveMax × simulatorFailPm × x × x / (span × span ×
1000))` (la mitad de la curva, un solo floor). Tope 1000. Rango (v2: start 40, max 600; simple):
vigor ≥ 60 → 0; 50 → 16; 40 → 66; 30 → 150; 20 → 266; 10 → 416; 0 → 600 ‰. Vuelo de riesgo
120-720, simulador 0-300. v1: `failModel` "linear" (la fórmula de arriba). Helper:
`trainingRisk(ruleset, fatigue, kind)`.

**Lesión.** Intención: entrenar agotada puede costar semanas, no solo stats. Curva: un fallo es
lesión (`injuryTurns` 2 semanas) con `injuryPm = floor(p_fail × injuryShareOfFail / 1000)` cuando
es un vuelo de riesgo o cuando `fatigue ≥ injuryFromFatigue` (v2 80, vigor ≤ 20; v1 101, nunca).
Una sola tirada: `roll < injuryPm` lesión, `roll < p_fail` fallo. Rango v2: simple con vigor 20 →
66 ‰ de lesión, con vigor 0 → 150 ‰; vuelo de riesgo fresco 30 ‰ (lo mismo que v1), con vigor 0
180 ‰. Costo del fallo, igual en v1 y v2: `max(1, floor(gain × failLossPm / 1000))` en cada stat
entrenada (`failLossPm` 500) y ánimo −`failMoodLoss` (1).

**Descanso.** Intención: descansar es una decisión con resultado variable, como en Umamusume.
Descanso elegido: recupera `restRecovery[i]` de vigor con `i` sorteado por `restRecoveryWeights`
(stream `training`); con una sola opción no hay sorteo (v1: 40). v2: +30 / +50 / +70 con 25 / 50 /
25 % (media 50). Después, ánimo +1 con `restMoodUpChance` (v1 500, v2 250). Una semana lesionada
recupera `−fatigueCost.rest` (v1 40, v2 50) sin sorteo. Descanso forzado con `fatigue ≥
forcedRestAt` (v1 80; v2 101: nunca). Helper: `restOptions(ruleset)`.

**Salida y simulador (v2).** Salida: vigor +20 (`fatigueCost.outing` −20; v1 −10) y ánimo +1.
Simulador: vigor +5 (`fatigueCost["train:simulator"]` −5; v1 +10, vigor −10), como pide el
estudio (§9; `b3722b5`): el entrenamiento de las semanas cansadas, que falla con la mitad de la
curva.

**Ánimo al entrenar.** Intención: el ánimo pesa en lo que rinde cada semana (×0,80 … ×1,20 como en
Umamusume) y poco en la carrera. La ganancia usa `trainMoodMult[ánimo + 2]` en lugar de
`moodMult`: `gain = floor(base × (1000 + Σ crewBonus) × trainMoodMult × (1000 + growth) / 10^9)`.
v2 [800, 900, 1000, 1100, 1200]; v1 la tabla de carrera. Rango v2 (base 44, sin cuadrilla ni
crecimiento): 35 / 39 / 44 / 48 / 52. Ánimo en carrera (`moodMult`, stats efectivas): v2 [960, 980,
1000, 1020, 1040]; v1 [950, 980, 1000, 1050, 1100]. Helpers: `trainingMoodMultiplier`,
`moodMultiplier`.

**Deriva del ánimo.** Intención: entrenar semana tras semana cansa la cabeza; el ánimo se gasta
solo y se recompra con salidas. En cada semana de entrenamiento (después de la tirada de fallo,
stream `training`), ánimo −1 con `p = moodDriftBase + moodDriftPerStreak × max(0, racha −
moodDriftFreeStreak)` ‰, donde `racha` = semanas de entrenamiento seguidas contando esta (una semana
lesionada, un descanso forzado, un descanso, una salida o el taller la cortan; elegir un evento no).
Con base y pendiente 0 no hay sorteo (v1). v2: 1.ª y 2.ª 20 ‰, 3.ª 60, 4.ª 100, 5.ª 140 … (tope
1000). Helpers: `trainingStreak(state)`, `moodDriftPm(ruleset, racha)`,
`nextTrainingDriftPm(ruleset, state)` (la próxima semana de entrenamiento).

**Carrera mala.** Intención: perder feo desanima. Una carrera objetivo terminada en el puesto
`raceLossMoodAt` o peor (DNF = último) cuesta ánimo −1 después de la carrera. v2 6.º; v1 9 (nunca
con 8 corredoras). Helper: `raceLossCostsMood(ruleset, puesto)`.

**Rivales y nota (v2).** Media por stat de los rivales `60 + 11 × turno` (192 / 324 / 456 / 566 en
T12 / T24 / T36 / T46; v1 75 + 9). Umbrales de nota ×1,1: SS 4950, S 4510, A 4070, B 3190, C 2750,
D 2310, E 1870, F 1430.

Rango esperado de la temporada con v2 según el estudio (`.work/design2/fatiga-animo.md` §8-§9, 500
temporadas por Falconess y política), **medido con su simulador (vigor +5) y sin eventos de
suerte**: la jugadora cuidadosa (descansa o sale antes de que el fallo suba, sale con ánimo < +1)
llega a B o mejor en 74-75 % y gana 38-40 % de sus carreras objetivo; la que nunca sale, 45 %; la
que descansa con vigor 20, 30 %; la que descansa con vigor 0, 7 %; el spam de un solo
entrenamiento, 0-0,1 %. Stat media final de la cuidadosa ≈ 710.

Con las constantes de `b3722b5` (el simulador del estudio) y los eventos de suerte el rango medido
es (ADR-0006 «Eventos al azar: balance»; 500 temporadas por Falconess, dos a cuatro bases de
semillas): cuidadosa 73-76 % de B o mejor y 37-38 % de victorias, stat media final ≈ 653; la que
nunca sale, 44-46 %; la que descansa con vigor 20, 27-30 %; con vigor 0, 5-8 %; el spam, 0 %. Sin
eventos, la cuidadosa 74-75 % y la que nunca sale 41-43 %. Por Falconess, la cuidadosa llega a B o
mejor en el 72 / 63 / 85 % de las temporadas de Caracara, Cernícala y Peregrina (1500 cada una): la
métrica 7 pasa para las tres juntando las bases, y Cernícala queda inconclusa en cada base de 500
(ADR-0006 «Consecuencias»).

### Eventos al azar (v2, ADR-0006 D8)

Intención: la suerte de la semana, buena o mala, que el jugador no elige pero ve en «Lo que pasó»
(pedido del dueño): los malos bajan el ánimo o el vigor, los buenos dan stats, vigor o ánimo.

Mecánica (la de todos los eventos): al cerrar la semana, después de la acción y de la carrera, un
evento de historia en su `fixedTurn` sale siempre; si no hay, con `eventChance` (600 ‰) sale uno de
los ponderados elegibles, elegido por `weight` (stream `events`). Un evento con `auto` se aplica en
esa misma entrada: efectos de su única opción, la rama de azar si tiene, y sus notas. Los de suerte
(`packages/content/events/luck-*.json`) llevan `rulesets: ["v2"]`: v1 no los ve y no sortea
distinto.

Contenido (16): cada uno sale como mucho una vez por temporada (`maxOccurrences` 1) y vive en uno de
los tramos entre carreras objetivo (semanas 2-11, 13-23, 25-35 y 37-45), así ninguno le quita la
semana de carrera a `podium-interview` o `hard-loss`. Efectos: malo = ánimo −1 o vigor −10 … −15
(`fatigue` +10 … +15); bueno = una o dos stats +6 … +10, vigor +20 (`fatigue` −20) o ánimo +1; dos
eventos tiran una moneda entre un resultado bueno y uno malo (75/25 y 60/40). Pesos 3-20: más altos
en el primer tramo, donde compiten con más eventos con elección; los de ánimo, los más bajos (3-4),
porque un −1 de ánimo le cuesta una semana a quien lo cuida y un +1 le ahorra las salidas a quien no
sale.

Rango medido (política cuidadosa, 500 temporadas por Falconess, constantes de `b3722b5`): 8,7
eventos de suerte por temporada, uno cada 5,1 semanas jugadas (2,1 / 2,5 / 2,4 / 1,7 por tramo); los
eventos con elección bajan de 13,9 a 13,3 por temporada (los del primer tramo se corren a los
siguientes). Efecto en la temporada: la cuidadosa ≈ −1 punto de B o mejor (−1,3 / −1,4 en las dos
bases de semillas; entre −1,4 y +1,2 en cuatro bases); la que nunca sale, +3 a +4 (detalle y tablas
en ADR-0006 «Eventos al azar: balance»).

## Carrera

Especificación completa, pseudocódigo y pruebas: `docs/race-engine.md`; desviaciones del brief:
ADR-0003. Aquí, cada fórmula con su intención, expresión, unidades, rango y constantes (`RACE.*`).
Revisión 2 (ronda de críticos, `docs/race-engine.md` §28.1): términos de estilo y de regla, ritmo
con centro que sube con la Inteligencia, plan que no gasta dentro de los saltos, aterrizaje, desvío
de ground 1,10 y banda relativa de rivales; los rangos se midieron con el prototipo de la revisión 2.
Revisión 3 (segunda ronda, `docs/race-engine.md` §28.2): ninguna fórmula física ni constante cambia;
se unifican las cantidades del plan de pulsos, los rivales van sin peculiaridades, el lote tiene
presupuesto por escenario y la métrica 7 se mide por la nota (ver "Métricas del lote").
Revisión 4 (tercera ronda, `docs/race-engine.md` §28.3): ninguna fórmula física ni constante
cambia. La métrica 2 se cuenta con una entrada designada por fabricante, y S3 tiene una
construcción exacta con veredicto por casilla (ver "Métricas del lote"). Los términos de regla se
declaran bonificaciones numéricas, con su equivalente en stats (ver "Términos de regla").
`fl(a, b)` = división entera con piso (`floorDiv`); `ceilDiv(a, b) = fl(a + b − 1, b)`. `A, St, T,
C, I` son las stats efectivas congeladas (1–2000).

### Unidades del motor

Estado: propuesto en ADR-0003 D1 (desviación de BRIEF §2 regla 2); bloquea D8 hasta que el dueño
acepte el ADR entero (puerta G1). Intención: que un tick de 1/15 s mueva exactamente `v` sin restos. Posición en pu = 1/225 mm
(`1 m = 225 000`), velocidad en vu = 1/15 mm/s (`1 m/s = 15 000`, `1 vu = 1 pu/tick`); una
aceleración de `a` mm/s² cambia la velocidad exactamente `a` vu por tick. hp en µhp (`1 hp = 10^6`),
energía, calor y durabilidad en milésimas. Las constantes y el log usan las unidades públicas
(mm, mm/s, milésimas); `VBASE = vBase × 15`, `KBOOST = kBoost × 15`. Constantes: `ticksPerSecond`.

### Velocidad de crucero

Intención: la agilidad y la relación peso-potencia fijan el ritmo; el terreno lo modula.
`vC = fl(fl(vA × pwc × f_seg × stylePace[fase], 10^9) × (1000 + pace[fase]), 1000)` vu, con
`vA = fl(VBASE × (1 200 000 + kA × A), 1 200 000)` y `pwc = 1000 + fl(pwCruiseWeight × (PW − 1000), 1000)`
(PW en ‰; `pwCruiseWeight` 1000 = brief literal; v1 5, ADR-0005, aceptado por el dueño el
2026-10-28: el PW mueve el crucero ±0,2 %, `pwc` 998 a PW 0,7 y 1002 a PW 1,4). Rango: A 600, PW 1,0, llano = 23,5 m/s; el terreno lo mueve
entre ×0,8 (agua 0,2) y ×1,15. Rebufo de hover (término de estilo): en la fase media, mientras está en el
pelotón medio, su objetivo de velocidad ×`hoverDraftPm` (1020; nunca agotada, nunca en solitario).
Constantes: `vBase` 20 000 mm/s, `kA` 350 ‰, `pwCruiseWeight`, `stylePace` (1000 neutro),
`style.hoverDraftPm` 1020.

### Aceleración, salida y desaceleración

Intención: la técnica gobierna cuánto tarda en alcanzar el crucero; la salida reconstruye Umamusume.
`acc = fl(kAcc × (600 + T) × pwc × f_seg, 1 200 000 000)` vu por tick (= `k_acc·(0,5 + T/1200)·PW·f`
en mm/s²). Salida: `v0 = vStart`; mientras `vCore < fl(min(VBASE, objetivo) × dashUntilPm, 1000)` se
suma `kStartDash`; el mismo sprint se reactiva tras un salto fallido. Si el objetivo baja,
`vCore` baja a `kDecel` por tick. Glide en la fase de salida acelera ×`glideStartAccelPm` (1100;
"toma la punta"); Altair acelera ×`telemetryAccelPm` (800; término de regla). Rango: 0,40 m/s² a
T 600 (0,3–0,5 entre T 300 y 900); 17 m/s en 9 ticks, crucero en ~15 s a T 600. Constantes: `kAcc`
400 mm/s², `vStart` 3000 mm/s, `kStartDash` 24 000 mm/s², `dashUntilPm` 850, `kDecel` 3000 mm/s²,
`style.glideStartAccelPm` 1100, `telemetryAccelPm` 800.

### Velocidad movida

Intención: el boost y las habilidades son instantáneos (`v += k_boost·PW`).
`vOut = penalizado ? fl(vTot × heatPenaltyMult, 1000) : vTot`, `vTot = max(0, vCore + empuje + skillSpeed)`;
empuje `B = fl(KBOOST × pwb, 1000)` (pulso: `Bp = fl(KBOOST × pwb × pulseBoostMult, 10^6)`), con
`pwb = 1000 + fl(pwBoostWeight × (PW − 1000), 1000)` (v1 `pwBoostWeight` 250, ADR-0005: `pwb` 925 a
PW 0,7 y 1100 a PW 1,4). El empuje de un tick de pulso pasa además por
el aire de Kōryū (`airPm`, ver "Términos de regla"), y el de dive por la picada: ×`diveStoopPm`
(1400) en descensos y en la fase final ("gasta todo en descensos y en el sprint final"). Rango:
+3 m/s (PW 1,0; dive en la final 4,2), pulso +4,05 m/s antes de su base (5,87 con la base ×1,45 de
toda pista; 14,7 en un descenso). Constantes: `kBoost` 3000 mm/s, `pwBoostWeight` 250, `heatPenaltyMult` 920, `style.diveStoopPm` 1400.

### hp máximo

Intención: la pista fija la reserva y la stamina la hace durar; las pistas largas exigen stamina.
`hpMax = (hpBase + fl(hpPerKm × Lmm, 10^6)) × 10^6` µhp. Rango: 915 / 1235 / 1635 hp en 1200 / 2000 /
3000 m; un 600 equilibrado termina el ridge con ~2 %. Constantes: `hpBase` 435, `hpPerKm` 400.

### Drenaje de hp y fatiga final

Intención: correr rápido cansa con el cuadrado de la velocidad; la stamina lo divide y el coraje
reduce la fatiga de la fase final. `drain = fl(r × r × dK, 10^6)` µhp por tick, `r = fl(vOut × 1000, VBASE)`
(el cuadrado como producto entero); `dK = fl(kHp × 1000 × 1 200 000, stamDiv)` antes de la final y
`fl(kHp × 1000 × 1 200 000 × fat, stamDiv × 1000)` en la final, `stamDiv = 1 200 000 + kS × St`,
`fat = max(1000, fatigueBase − fl(fatigueCourage × C, 1200))`; glide en punta ×`glideLeadDrainPm`;
Altair ×`telemetryDrainPm` (950; término de regla). Rango: 0,86 / 1,12 hp por tick a 23,5 m/s con
St y C 600. Constantes: `kHp` 1000, `kS` 1200, `fatigueBase` 1500, `fatigueCourage` 400,
`glideLeadDrainPm` 980 (revisión 2; era 950), `telemetryDrainPm` 950.

### Agotamiento

Intención: sin hp la velocidad cae a un mínimo propio del bastidor y del terreno, sin boost.
`vMin = fl(fl(VBASE × exhaustSpeedPm × pwc × f_seg, 10^9) × (1000 + pace), 1000)`; empuje desactivado.
Rango: 17 m/s con PW 1,0 en llano. Constante: `exhaustSpeedPm` 850.

### Factor de segmento

Intención: cada terreno pide algo distinto. `flat` 1000; `climb` `1000 − fl(kClimb × grade‰, 1000)`;
`descent` `1000 + fl(kDescent × grade‰, 1000)`; `water` `1000 − fl(kWater × drag‰, 1000)`; `canyon`
1000 (sin viento desde ADR-0007); `curves`
`1000 − fl(kCurves × (1200 − min(A, 1200)) × curvesScale, 1 200 000)`; `jump` 1000. Modificadores:
override = máximo de los override, luego producto de los multiply, acotado a [500, 1500]. Boneyard
multiplica `curvesScale` por `repairableCurvesPm` (1500; término de regla). Rango de contenido: 800
(agua 0,2) a 1030 (bajada 0,3); curvas 900 a A 600 (Boneyard 850). Constantes: `kClimb`
150, `kDescent` 100, `kWater` 1000, `kCurves` 200, `segFactorMin` 500, `segFactorMax`
1500, `repairableCurvesPm` 1500.

### Boost, energía y calor

Intención: el boost gasta energía y calienta; sin boost se enfría y, si el bastidor lo permite,
regenera. Por tick con boost: `energía −= kE` (pulso `fl(kE × pulseCostMult, 1000)`), `calor += kH`;
sin boost: `calor −= coolTick`, `energía += regenTick` (×multiplicador en el pelotón medio), con
`coolTick = fl(kCool × dissF, 1000)` (neutro = `kCool`), ×`massThrustCoolPm` en Steinhaus (50 en
toda pista, el valor del desierto; término de regla; ADR-0007). Ninguna cantidad baja de 0 ni pasa su máximo. Rango:
100 de energía ≈ 100 ticks ≈ 20 m a PW 1,0. Constantes: `kE` 1000, `kH` 2000, `kCool` 1000,
`regenPerTick` 100 (brief 0,5 por tick; ADR-0005), `coolDissWeight` 0, `dissRef` 60, `massThrustCoolPm` 50.

### Umbral de sobrecalentamiento y gobernador

Intención: el coraje es la stat dueña de la disipación: eleva el calor tolerable antes de la
penalización y antes de cortar el boost. `heatCap = fl(D × (1000 + fl(heatToleranceCourage × C, 1200)), 1000)`
mh con `D = dissipation × 1000`; sobrecalentado si `calor > heatCap`: ×0,92 en la velocidad movida y
`durability −= dmgTick` por tick (`1000 × (Steinhaus ? 2 : 1) × (ground ? 0,5 : 1)` md). Gobernador: un
tick de boost solo si `calor + kH ≤ capLim` (`capLim = D` en telemetry, `heatCap` en el resto); la
licencia de Steinhaus (plan y remate) e inmunidad permite superarlo si la durabilidad proyectada tras
la cola de enfriamiento queda sobre `overheatFloorPm`. Rango: 69 de calor con dissipation 60 y C 600;
ciclo neutro de 1/3. Constantes: `heatToleranceCourage` 300, `heatPenaltyMult` 920,
`overheatDurPerTick` 1000, `massThrustDurMult` 2000, `groundDamagePm` 500, `overheatFloorPm` 250.

### Durabilidad a cero

Intención (BRIEF §5): alas rotas pierden un cuarto de potencia el resto de la carrera, sea cual
sea el peso del PW. Dos factores, cada uno neutro en uno de los dos rulesets (ADR-0003 D56):
`PW' = fl(PW × durabilityZeroPowerMult, 1000)` entra en los pesos de PW como cualquier PW, y
`brokenSpeedPm` multiplica después el PW pesado de la variante rota:
`pwc' = fl((1000 + fl(pwCruiseWeight × (PW' − 1000), 1000)) × brokenSpeedPm, 1000)` (igual `pwb'`
con `pwBoostWeight`). Crucero, aceleración, mínimo y empuje son lineales en `pwc` y `pwb`, así que
caen todos `1000 − brokenSpeedPm` ‰; las reparaciones no lo deshacen. v1 (ADR-0005 «Pasada 2»):
`durabilityZeroPowerMult` 1000 y `brokenSpeedPm` 750, el PW × 0,75 del brief tal como cuesta a
peso completo; con los pesos 5 / 250 el corte de PW solo daba `pwc` 998 y `pwb` 937 (≈ 0,2 % de
tiempo). La especificación (`SPEC_RULESET`) rompe por el PW (750 y 1000): a pesos 1000 / 1000 las
dos vías dan tablas idénticas. Rango: empezar roto cuesta 29,6-30,7 % de tiempo en un campo S1 y
la velocidad media de una carrera en solitario queda en 0,76-0,77 de la intacta. El log lo explica
con el evento `durabilityBroken` (dónde, `PW'`) y `derived.brokenSpeedPm`. Constantes:
`durabilityZeroPowerMult` 1000, `brokenSpeedPm` 750.

### Pulsos Kōryū

Intención: ráfagas que rinden más por energía pero con enfriamiento. Ráfaga de `pulseTicks` ticks con
empuje `Bp` (cada `chainIndex`-ésima consecutiva ×(1 + bono)), coste 1200 por tick, `+kH` por tick;
luego `pulseCooldownTicks` (o el `pulse-cooldown` del tipo de segmento del disparo). El empuje de
cada tick de ráfaga ×`airPm[segmento]` (ver "Términos de regla"). Dispara si
`energía − 14 400 ≥ reserva de salto` y `calor + 24 000 ≤ heatCap`. Rango: un pulso cada 42 ticks como
máximo; 4,05 m/s × 12 ticks = 3,24 m por pulso a PW 1,0 (3,73 m en llano con la base de Kōryū). Constantes:
`pulseTicks` 12, `pulseCooldownTicks` 30, `pulseBoostMult` 1350, `pulseCostMult` 1200.

### Salto

Intención: la técnica multiplica la energía disponible para despegar. `liftF = fl((600 + T) × (1000 + liftBonus), 1200)`,
`lift = fl(energía × liftF, 1000)`; éxito si `lift ≥ liftRequired × 1000`: gasta `min(energía, req)` y
cruza a velocidad de crucero; al aterrizar conserva `landPm = landBasePm + fl(landTechPm × min(T, 1200), 1200)`
‰ de la velocidad (T 600: 860; Lumière pierde el doble, Boneyard nada: términos de regla) y
vuelve a acelerar; fallo: `durability −= kCrash × 1000` (0 con guardia o blindaje) y
`kJumpPenaltyTicks` ticks parada; sin blindaje además `v = fl(v × crashSpeedMult, 1000)` y sprint de
recuperación; con `obstacle-armor` conserva la velocidad y la parada suma `extraTicks`; quien cae no
aterriza. Ground recorre `groundDetourMult` × longitud (Boneyard: la mitad del alargue) sin energía,
daño ni aterrizaje. Reserva de salto: `R_j = max(ceilDiv(req_j × 10^6, liftF), req_j × 1000 + R_{j+1})`;
con ella quien vuela nunca falla un salto que puede pagar, y el nicho de ground es el tiempo
(aterrizaje y energía de los demás contra su desvío). Rango: el salto de 20 pide 20 de energía a
T 600 (34 a T 100); un aterrizaje cuesta ~13,5 m (0,58 s) a T 600; un fallo cuesta ~3,35 s.
Constantes: `kCrash` 25, `kJumpPenaltyTicks` 20, `crashSpeedMult` 400, `groundDetourMult` 1100
(BRIEF 1,25; ADR-0003 D46), `landBasePm` 800, `landTechPm` 120.

### Agua

Intención: el agua frena (`f_seg`) y daña las alas al entrar. `daño = fl(drag‰ × waterHitPerDrag × (ground ? 500 : 1000), 1000)`
md (0 con guardia u `obstacle-armor`). Rango: 10 de durabilidad con drag 0,2. Constante:
`waterHitPerDrag` 50.

### Activación de habilidades

Intención: la Inteligencia decide si una habilidad sale, una vez por ranura y carrera.
`pAct = max(activationFloor, 1000 − ceilDiv(activationNumerator × 1000, I))`,
`p = clamp(fl(pAct × activationBase, 1000) + bonos de fase + (telemetry ? 150 : 0), 0, 1000)`
(lucky-bolt: 1000); se activa en el primer tick con disparador cumplido y `u < p`, con `u` ∈ [0, 999]
sorteado antes del tick 0. Una habilidad con `disabled` (solo el lote, ablación S4) tiene `p = 0`
antes de cualquier bono o de lucky-bolt y conserva su ranura de sorteo. Rango: I 300 → 700 ‰, I 600 → 850 ‰, I ≤ 112 → 200 ‰. Constantes:
`activationNumerator` 90, `activationFloor` 200, `telemetryActivationBonus` 150, `maxSkillActivations` 3.

### Condiciones y duración de habilidades en la v5 (ADR-0028 §7)

Intención: que una habilidad sea una elección de build (para qué posición y qué distancia) y que
rinda lo mismo en proporción en una pista corta y en una larga, como en Umamusume. Al inscribirse,
una habilidad con `runningPosition` distinta de la posición de la carrera, o con `distance` distinta
de la de la pista, no entra. La duración que entra es `fl(durationTicks × largo_mm, durationRefM × 1000)`
con `durationRefM` 2000, al menos 1 tick si la ficha dura algo; más de 600 es un error de contenido
(lanza, no se recorta). Una habilidad que queda afuera corre las ranuras de sorteo de las que la siguen
en orden de id (determinista). Rango: `clean-start` (30 ticks) da 24 en 1600 m, 30 en 2000 m, 54 en
3600 m; `long-tide` (300) llega a 540 en la Travesía (tope 600). Solo con `ruleset.skills` (v5).

### Repertorio amplio (ADR-0054, `skills.wide`; con la marca `wideRepertoire`, que lleva toda temporada nueva desde ADR-0055)

Intención: que juntar muchas habilidades se note en la pista. Con `n` habilidades aprendidas (cuentan todas, también las que
no entran en esa carrera), cada una rinde `pm = min(maxPm, 1000 + stepPm × max(0, n − from))`, con `from` 6, `stepPm`
150 y `maxPm` 2800 (se alcanza con 18). Velocidad, aceleración y energía pasan a `fl(valor × pm, 1000)`; la duración y la
chance de activarse no cambian. Rango: 1000 ‰ hasta 6 habilidades, 1900 con 12, 2800 desde 18.

### Carreras opcionales (ADR-0045, `season.optionalRaces`; solo con la marca `optionalRaces`)

Intención: que una semana sin meta tenga algo para elegir además de entrenar, sin que correr siempre ni no
correr nunca sea lo mejor. Con `p` = `placePm[puesto]` (1000, 900, 800, 700, 600, 500, 450, 400) y `e` las
estrellas:

- puntos de habilidad = `fl(pointsByStars[e] × p, 1000)`, con 25, 30 y 40;
- `raw = fl(statGain × tope, 1000)`, con `statGain` 66 y `tope` 1000 en las ocho primeras (`fullRuns`) y 600
  después; cada uno de los dos stats sorteados gana `fl(raw × p, 1000)`, después del rendimiento decreciente
  (`growthBands`);
- rivales: la media de una meta de esa semana × `rivalPmByStars[e]` (1100, 1150, 1200 ‰), y en Exigente
  × `exigenteRivalPm` (1235 ‰, medido con las stats × 1,2 del nivel del dueño, ADR-0012 §4);
- vigor: 15, o 25 desde la tercera semana seguida con carrera; ánimo −1 con 0, 0, 500 y 1000 ‰;
- técnica de la rival (ADR-0053, con la marca `rivalHints`, que lleva toda temporada nueva desde ADR-0055): con puesto ≤ `rivalHint.places` (3), una blanca que
  puede dispararse en esa pista y posición, y su dorada, suman `rivalHint.stepPm` (100 ‰) de descuento, hasta
  `skillDiscountMaxPm`. Rango: de 7,5 a unas 12 habilidades por temporada.

Rango: ganar una ★★★ da 40 puntos (una meta, 100) y 132 de stats; quedar última, 16 y 52.

### Stats más bajos (ADR-0046, `season.leanStats`; solo con la marca `leanStats`)

Intención: que llegar al tope de una stat sea un logro y deje otras flojas. Las fórmulas son las mismas; la marca
cambia sus constantes (`season/lean.ts`):

- entrenamiento: `trainBase` 31, 36, 40, 44 y 48 por nivel (eran 44 a 76);
- freno: `growthBands` 700 ‰ desde 600 y 400 ‰ desde 900 (eran 750 y 500);
- vuelo de riesgo: `riskFlightCourage` 1300 y `riskFlightAgility` 300 (eran 1800 y 450);
- herencia, abuelas e inspiraciones: `statInheritPerStar` 14 (eran 20);
- carreras opcionales: `optionalStatGain` 46 en lugar de `statGain` 66;
- rivales: `fieldPm′ = fl(fieldPm × rivalPm, 1000)` con `rivalPm` 720 (una meta sin `fieldPm` cuenta como 1000), y lo
  mismo con el `floorPm` de la Némesis y de una rival con nombre y con cada `rivalPmByStars`. Una meta con `leanFieldPm`
  lo usa en lugar de su `fieldPm` (ADR-0048);
- notas: `gradeThresholds` 3080, 2800, 2530, 1980, 1710, 1440, 1170 y 890 de SS a F (los de siempre × 0,777);
- la stat de la caja: `statFloor` 300 (era 400) y `starsByValue` con escalones en 450, 600 y 850 (eran 600, 800 y 1000).

Rango: la semana que daba 70 da 48. La jugadora de referencia termina Normal con 2318 en total, contra 3055.

### Kit y pistas de la v5 (ADR-0028 §8)

Intención: que cada Falconess compre distinto, como una trainee de Umamusume con sus habilidades
propias, y que la cuadrilla elegida pese en lo que aprende. Cada pista es un descuento en ‰ sobre el
precio y todas suman con las de las cajas hasta `skillDiscountMaxPm` (500):
`pista′ = min(500, pista + paso)`; la dorada del vínculo usa `pista′ = min(500, max(pista, bondGoldPm))`.
Cuál es: primero una que se dispare en la posición de su mejor letra (ADR-0043).
El precio sigue siendo `fl(costo × (1000 − pista), 1000)`. Números de F-9c.1 (plan F-9c, dueño
2026-12-13): kit 200 ‰ en sus dos blancas y sus dos doradas; pista de cuadrilla con 75 ‰ de chance
por cuadrilla presente (era 150) y 100 ‰ por pista; dorada del vínculo 300 ‰ (era 500), así que una
dorada de 160 cuesta 112 al llegar el vínculo. Rango: `closer-kick` con el kit cuesta el 80 %; una
familia que llega al tope cuesta la mitad; con 8 entrenamientos con la misma cuadrilla el vínculo
llega a 100. Sin `workshop.kit` encendido (v1-v4 y la v5 de F-8a) nada cambia.

### Precios de la v5 (ADR-0028 §9, F-9b)

Intención: que el precio diga qué tan amplia es una habilidad. Una blanca atada a una posición o a
una distancia sirve en menos carreras que una genérica, y una dorada reemplaza a su blanca con más
efecto. La v5 los toma de su tabla (`workshop.skillPrices`) en vez del `costo` de cada habilidad:
blanca de posición o distancia 80, blanca genérica 100, dorada 160. El precio pagado es
`fl(tabla × (1000 − pista), 1000)`; una habilidad que no está en la tabla usa su `costo`. Rango:
de 40 (una blanca de posición en el tope de pista) a 160; una dorada comprada sobre su blanca suma 240 o 260 sin
pistas. Sin `skillPrices` (v1-v4) nada cambia: las seis blancas que comparte con la v4 cuestan
60-100 ahí. Desde F-10.1 la v5 retira `clean-start` y corre `clean-start-v5` (aceleración 0,05
durante 30 ticks, ≈ 1,0 m, precio 100); su dorada `clean-start-gold` pasa a 0,1 durante 35 ticks
(≈ 2,3 m). La v4 conserva `clean-start` a 0,3.

### Habilidades en la nota de la v5 (ADR-0028 §9, F-9c.2)

Intención: que comprar una dorada se note en la nota y no solo en la carrera. La parte de habilidades
de la nota es `Σ (scorePerGold si es dorada, si no scorePerSkill)` sobre las aprendidas: 40 una
dorada y 20 las demás (la única incluida). La dorada reemplaza a su blanca en la lista, así que cada
una suma 20 más que antes. Rango medido en `3a15f38`: 0,6-1,9 doradas por temporada, de +12 a +38 de
nota media. Sin `scorePerGold` (v1-v4) toda habilidad vale 20.

### Única heredada (ADR-0020 §4)

Intención: la única que trae una caja se aprende, pero rinde menos que en su dueña (dueño,
2026-12-04), para que farmear la única de otra no valga lo mismo que jugar a su dueña. Es contenido,
no una regla del motor: cada única tiene su versión heredada (`<id>-inherited`, con
`inheritOf: <id>` y el mismo `uniqueTo`), con el efecto al 60 % y todo lo demás igual.
`speed′ = round(speed × 600) / 1000`, `accel′ = round(accel × 600) / 1000`,
`energyRefund′ = round(energyRefund × 600 / 1000)`, `heatCool′ = round(heatCool × 600 / 1000)`;
disparador, duración, `activationBase` y `durabilityGuard` sin cambios. Rango: `stoop-strike`
+1,5 → +0,9 m/s (45 ticks; `last-gasp`, SR, da +1,0 m/s por 30 ticks en cualquier final);
`wind-hover` 15 → 9 de energía y 10 → 6 de calor; `scavenger-stride` +0,6 → +0,36 m/s. El taller
la aprende con el id de la original (200 puntos antes del descuento) y guarda la heredada; una
partida que ya guardó la original corre con la heredada. La dueña de la única nunca la recibe.

### Ritmo e Inteligencia

Intención: la dispersión de tiempos de §12, con la Inteligencia elevando el ritmo medio sin cambiar
la dispersión (revisión 2). Ancho fijo `W0 = paceHalfWidth`; centro
`c = fl(paceCentreSpan × min(I, 1200), 1200) − fl(paceCentreSpan, 2)` ‰; `pace[fase]` uniforme en
`[c − W0, c + W0]` (tres sorteos previos). El plan percibe `energía × (1000 + planErr)` con `planErr`
en `±fl(planErrorMax × (1200 − min(I, 1200)), 1200)` (media cero, pero todo error cuesta tiempo).
Rango: c = −11 / 0 / +14 ‰ a I 300 / 600 / 1000 (+100 de I ≈ 0,36 % de velocidad ≈ 7 m en 2000 m);
σ del tiempo ≈ 1,0–1,3 % con margen de hp, igual para toda I; la tasa de victoria en un campo
igualado es no decreciente en I (S8). Constantes: `paceHalfWidth` 43, `paceCentreSpan` 43,
`planErrorMax` 150.

### Sprint final

Intención: gastar la energía para dejarla en 0 a 60 m de la meta, al ritmo que minimiza el tiempo
estimado. Candidatos de `sMax` hacia abajo en pasos de `sprintLevelStepMms`; cada uno gasta la
energía percibida en un tramo que termina en `L − 60 m` (o en la entrada de un salto que contenga ese
punto: `kickAt`; o en el agotamiento proyectado), con precio por calor (ticks permitidos
`fl(capLim − h1 + tb × coolTick, kH + coolTick)`) y por hp; gana el candidato limpio de mayor
ganancia neta (empates: el nivel más alto). Para quien no es ground el tramo cuenta solo distancia y
ticks fuera de los saltos (en el aire no hay empuje): el arranque del esfuerzo se corre hacia atrás
lo que mida el salto y el acumulador no suma dentro de él. Desde `kickAt`, remate con lo que quede.
Bastidores de pulsos (una sola definición, la de `docs/race-engine.md` §3.3):
`Bon = fl(fl(Bp × pulseBasePm, 1000) × (dive ? diveStoopPm : 1000), 1000)`,
`costOn = fl(kE × pulseCostMult, 1000)`, `unit = Bon × pulseTicks`,
`sMax = fl(unit, pulseTicks + pulseCooldownTicks)` (cadencia máxima 12/42). Rango (dive con picada):
1,8 m/s desde 801 m en el sprint; 2,6 m/s desde 1800 m en el ridge (hover: 1,3 m/s desde 841 m y
1,5 m/s desde 1723 m); nivel máximo de pulsos: shiden 38 758 vu (2,58 m/s), hayate
26 426 vu (1,76 m/s) (`pwBoostWeight` 250, `pulseBasePm` 1450). Constantes: `finalSprintReserveMeters` 60, `sprintLevelStepMms` 100,
`maxReplans` 4, `pulseTicks`, `pulseCooldownTicks`, `pulseBasePm`, `style.diveStoopPm`.

### Controladores de posición (antes, de estilo)

Intención: §5 hecho exacto. Desde ADR-0008 el controlador lo elige la **posición** de carrera y los
términos de estilo son física de las **alas** (`docs/race-engine.md` 9.9). Remate (por defecto de
dive) boostea en descensos guardando el 50 %; Acecho (hover) alcanza al pelotón medio
(`posFrac > 750`) guardando el 50 % y planifica al 70 %; Punta (glide) persigue la punta en salida y
media guardando el 60 %; Pelotón (ground) gasta de forma uniforme antes de la final el 60 % del
tanque menos la reserva de saltos de la largada:
`nivel = min(sMax, fl(Bon × max(0, fl(Emax × 600, 1000) − jrStart), max(1, preTicks) × costOn))`,
con `preTicks` los ticks de crucero en que puede empujar antes de la final (unas alas que vuelan no
empujan en un salto). Para alas Rasante `jrStart = 0` y la fórmula es la de v1, número por número;
unas alas que vuelan llegan a la final con el 40 % más la reserva de los saltos que faltan (Pista de
saltos, T 600: 55 de 100) y nunca fallan un salto que no fallarían sin boostear.
`posFrac = fl(delante × 1000, n − 1)`; pelotón medio 250–750 ‰. Términos de estilo (la fase donde
brilla cada uno; con energía lineal los controladores solos dan tiempos iguales): dive, picada
(empuje ×1,4 en descensos y en la final); hover, rebufo (objetivo ×1,02 en la fase media dentro
del pelotón medio); glide, salida (aceleración ×1,1 en la fase de salida); ground, ruta de
obstáculos (desvío 1,10 sin aterrizaje ni energía de salto). Rango: S1 media de las tres pistas 26,2 /
26,3 / 25,8 / 21,8 % (dive / hover / glide / ground; 25,6 / 26,3 / 26,2 / 22,0 con el viento del
cañón, antes de ADR-0007), ground gana el ridge (38 %). Constantes:
`style.*` (incluidos `diveStoopPm` 1400, `hoverDraftPm` 1020, `glideStartAccelPm` 1100),
`surplusHeatPm` 800, `regenOverflowHeatPm` 900, `freeBoostMaxTicks` 12.

### Términos de regla (numéricos; ADR-0003 D45)

Intención: que las casillas casa/débil de §7 salgan de la regla de cada fabricante. Cada regla gana
un término numérico que se compila con su `RuleSpec`. Son bonificaciones numéricas, en desviación
de BRIEF §7 («no como bonificación numérica»; ADR-0003 D45).

- Dentro del mecanismo de su regla, ligados a un tipo de segmento o a toda pista (ADR-0007):
  - Steinhaus: `coolTick × massThrustCoolPm` (50 en toda pista: el valor del desierto, ADR-0005 y
    ADR-0007). Ninguna stat lo iguala; enfría 0,05 por tick: el ciclo de boost
    gobernado en el tope de calor baja de 1/3 a 1/41 y el tanque no se vacía en ninguna pista
    (≈ 46 / 58 / 77 ticks de boost en sprint / ridge / cañón).
  - Kōryū: empuje de ráfaga × `airPm = fl(pulseAirPm[segmento] × pulseBasePm, 1000)`
    (descenso 2500, agua 600; base 1450 en toda pista, el valor del desierto; ADR-0005 y ADR-0007).
    Una ráfaga empuja ×1,45 en llano y ×3,625 en un descenso (terreno líquido ×0,87), con el
    crucero igual.
- Fuera del mecanismo de su regla:
  - Lumière: pérdida de aterrizaje × `regenLandLossPm` (2000). ≈ 54 m por aterrizaje en vez de
    13,5 m a T 600; ninguna técnica lo iguala.
  - Boneyard: pérdida de aterrizaje y alargue del desvío × `repairableRuggedPm` (0; ADR-0005):
    aterriza sin perder velocidad y su ruta de suelo mide lo mismo que el salto (−18 m de desvío en
    el ridge); penalización de curvas × `repairableCurvesPm` (1500), la de A 300 en las curvas.
  - Altair, global (todo segmento de toda pista, sin clave de segmento): drenaje ×
    `telemetryDrainPm` (950) y aceleración × `telemetryAccelPm` (800; ADR-0005). Equivale a ≈ +84
    de stamina y −240 de técnica a 600 / 600: `St' = (1000 + St) / 0,95 − 1000` y `T' = 0,8 T − 120`.
    Sus casillas salen del largo de la pista.

Ninguna regla lee un rasgo de pista. Rango (PW y estilo iguales, constantes de ADR-0003): Altair
+0,77 % en el sprint y −1,22 % en el cañón; Boneyard +2,89 % en el sprint y −0,99 % en el ridge;
Lumière +0,60 % en el ridge frente a −2,93 % en el sprint; Kōryū y Steinhaus < 0,2 % con `kE` 1000.
Con los valores de ADR-0005 (bastidores reales, S2 `full`, 600 carreras por pista): Kōryū 35 % del
sprint y del ridge, Boneyard 33-34 % del ridge, Altair 36 % del cañón; Steinhaus ≤ 10 %, Lumière 0 %
del ridge, Altair 5-6 % y Boneyard 0 % del sprint. Constantes: las nombradas.

### Llegada y márgenes

Intención: tiempos sub-tick y márgenes reales en milímetros. `finishMilli = t × 1000 + fl((L − prevPos) × 1000, disp)`
mili-ticks; margen = distancia real del siguiente al cruzar el anterior; guarda DNF
`dnfTicksPerMeter × L_m + dnfTicksBase`. Constantes: `dnfTicksPerMeter` 8, `dnfTicksBase` 2400.

### Rivales de las carreras objetivo

Intención: bastidores de la misma clase de PW que la jugadora (banda de PW) y stats algo por debajo
de la curva de la Falconess de referencia (política de la stat más baja, 220 / 339 / 470 / 591 por
stat en las carreras de T12 / T24 / T36 / T46): razón 0,83-0,86, más cerca al principio de la
temporada. No es un campo igualado en stats: la referencia gana ≈ la mitad de sus carreras objetivo
(43-59 % según la Falconess; cuota justa 12,5 %) y las metas piden puesto, no victoria (escalera
7 / 6 / 5 / 3, decisión del dueño, ADR-0005 «Pasada 2»). Potencia
`fl(5 × (rivalBase + rivalPerTurn × turno) × (1000 ± rivalNoise), 1000)` repartida por pesos de estilo
(±`rivalStatJitter`); bastidores genéricos con `|PW − pw0| × 1000 ≤ rivalPwBandPm × pw0`, donde
`pw0` es el PW base del bastidor de la jugadora (banda relativa del 5 %; mínimo 1 bastidor, elección
con reemplazo); los rivales no llevan piezas ni peculiaridades (revisión 3), así que su PW construido
es su PW base y queda dentro de la banda;
`min(rivalMaxSkills, fl(turno, rivalTurnsPerSkill))` activas genéricas. Rango: media por stat 183 /
291 / 399 / 489 en los turnos 12 / 24 / 36 / 46 (`rivalBase` 75, `rivalPerTurn` 9; ADR-0005: la
curva del stub, 95 + 9 × turno, dejaba la primera meta a la par; 60 + 8 × turno, razón 0,71-0,74,
hacía casi automáticas las carreras objetivo). Constantes: `FIELD.*`.

Kit de las rivales (v5, ADR-0028 §10, `field.rivalKit`). Intención: que lo que sortea una rival
le sirva en su carrera, con las reglas de la jugadora. Las mismas `min(rivalMaxSkills, fl(turno,
rivalTurnsPerSkill))` activas salen solo de las genéricas sin dorada cuya posición
(`runningPosition`) es la de la rival y cuya distancia es la de la pista, o que no piden ninguna.
Se barajan con `Rng(`${raceSeed}/rival-kit`)`, en el orden de las rivales. Rango: 0 / 1 / 2 / 3
habilidades en las semanas 0-11 / 12-23 / 24-35 / 36 en adelante, y las tres entran a la carrera
(antes entraba la mitad en promedio).

Campo mezclado (v5, ADR-0029, `positions.mixedField`). Intención: que ninguna posición gane una
meta por descarte. Las posiciones van en ronda (Punta, Pelotón, Acecho, Remate y otra vez) hasta
`n`, así que con un `n` que no es múltiplo de 4 los lugares de más caen en Punta y después en
Pelotón. Se saca una vez la de la jugadora y la de cada rival fija (Némesis en la de la jugadora,
rival con nombre en la suya) y el resto se mezcla con `Rng(`${raceSeed}/positions`)`. Cada rival
sortea, con el mismo único sorteo de bastidor, entre los genéricos del estilo de su posición. Rango:
en 8, dos de cada posición; con tres fijas en una misma posición, esa lleva 3 y una de las otras 1.

Contención (v5, ADR-0029 §P2, §P5 y §P6, `positions.hold`). Intención: que nadie corra por delante de
su ventana antes de la final, que la que espera guarde físico para ella y que cuanto más adelante
vaya, más se frene. Antes de `finalStart`, una corredora cuyo `posFrac` está por debajo del borde
delantero de su ventana (`windowLoPm`: Punta 0, Pelotón 142, Acecho 428 y Remate 714 ‰, las ventanas
de un campo de 8) corre su crucero al `cruisePm − fl(depthPm × (windowLo − posFrac), 1000)` ‰ (935 y
140: 93,5 % en el borde, ≈ 83,6 % para una Remate que va primera), en tierra y en el aire, no quiere
boost y gasta `hpPm` (450 ‰ desde §P6; antes 600) del físico (desgaste y goteo). Un tick con empate en el orden (la
largada) no contiene a nadie. Rango: en un campo parejo, cada posición pasa en su ventana el 74-85 %
del medio (antes 44-60 %); la Remate al nivel del dueño va 1.ª al cerrar el medio en ≈ 23 % (con la
contención pareja de P2, 73 %).

Ritmo por tramo (v5, ADR-0029 §P3 y §P6, ADR-0032 §5, `positions.pacePm`). Intención: que cada posición tenga su
forma de correr (la Punta sale y se apaga, la Remate guarda y remata). El crucero de cada tramo
multiplica el `stylePace` del ala por el ‰ de su posición (largada / medio / final): Punta 1000 /
987 / 976, Pelotón 985 / 996 / 991 (3b.2, con las pistas propias de la v5; antes 985 / 975 y 995 / 990), Acecho 965 / 997 / 993 (§P6; antes 965 / 1000 / 1000) y Remate 950 / 1000 / 1005. La
Agilidad propia vale en los tres tramos. Rango: en un campo parejo, la victoria queda en 10-18 %
por posición (con la contención sola, la Punta ganaba el 26 %).

Técnica en el remate (v5, ADR-0029 §P4, `positions.techFinal`). Intención: que la Técnica empuje
al Acecho y a la Remate en la final sin sesgar las posiciones por nivel de stats. En la final, el
ritmo de su posición (el del ala por `pacePm`) gana `fl(pm[posición] × clamp(T − media, −relMax,
relMax), 1000)` ‰, donde `media` es la media entera de sus cinco stats (`pm` Acecho 60 y Remate 100,
`relMax` 400; la Punta y el Pelotón 0). Vale en tierra y en el aire. Un campo parejo no gana nada
a ningún nivel. Rango: a la Remate, la máxima es +4 % del ritmo de la final; +100 de Técnica sobre
un reparto parejo da +8 ‰ y, en un campo parejo, 2,7-7,4 m más que sin la perilla (sprint,
crossing y ridge a 300, 450 y 750, sobre P3).

Coraje e Inteligencia que empujan (ADR-0044, `positions.courageFinal` y `positions.intelMiddle`;
encendidas desde la v5). Intención: que entrenarlas pague en carrera sin castigar a quien las
tiene bajas. El ritmo de su posición gana `fl(pm[posición] × clamp(stat − media, 0, overMax), 1000)` ‰:
en el medio con la Inteligencia y en la final con el Coraje, sumado ahí al ‰ de la Técnica. `media` es la
media entera de sus cinco stats, así que un campo parejo no gana nada. Vale en tierra y en el aire, no
para una agotada, y se registra como `statPush` al empezar la fase. La v5 usa 300 ‰ de Coraje y 150 ‰ de
Inteligencia, con `overMax` 400: +100 sobre un reparto parejo da 13 y 9 m a 450 (la Agilidad, 30).

### Métricas del lote (D14)

Intención: que `pnpm sim:batch` juzgue cada métrica de BRIEF §12 con un tamaño de muestra que quepa
en su presupuesto. Perfil `pr` (`--runs 10000`, < 60 s, cada PR): S1 1200, S2 600 + 900, S3 2700
carreras de dos, S4 1240, S5 1440, S7 ≤ 720 carreras objetivo, S8 1200 (suma 10 000; escala con
`--runs`); perfil `full` (nocturno, < 20 min) con S3, S5 y S8 completos. Veredicto con el intervalo
del 95 %: falla si queda entero fuera del objetivo, no concluyente si cruza un borde (lo decide el
siguiente `full`). Métrica 2: el campo de S2 tiene cinco entradas designadas, una por fabricante:
un bastidor no firma de ese fabricante, sorteado de forma uniforme. Las completan tres bastidores
neutros `none`, que no cuentan para nadie. La tasa de un fabricante es victorias de su entrada /
carreras; un empate en el primer puesto reparte la victoria. La cuota justa es 12,5 %, con un
veredicto por casilla casa o débil (fabricante, pista). La variante de PW igual usa el mismo campo
y el mismo conteo. Métrica 3: S3 en 1 contra 1 pareado, las dos entradas de la misma Falconess
(stats base 600, sus letras de aptitud, su habilidad única como única activa, sin piezas, genérico
sin peculiaridades). Un veredicto por casilla (par, pista); toda pista cuenta como casa
(ADR-0007 quitó los biomas; antes «bioma casa» se leía como desierto, ADR-0003 D47). Métrica 5: los puntos de tasa de
victoria que gana una corredora `δ` más rápida que las otras siete en un campo igualado con tiempos normales de σ relativa; 3 puntos ≈ `δ`
0,155 % con σ 0,99 % y 0,185 % con σ 1,18 % (las piezas del contenido inicial valían 5-87 puntos, `docs/race-engine.md`
R18; ADR-0005 las deja en ≤ 2,3). Métrica 7, literal: cuota de temporadas con `gradeFor ≥ B` ≥ 60 % por Falconess con la
política de referencia del ruleset (v1: la de la stat más baja; v2: la cuidadosa, ADR-0006 «Métrica 7»), donde `seasonScore = total de stats + scorePerSkill × habilidades +
scoreWinBonus × victorias + scorePodiumBonus × segundos y terceros puestos`, y B exige
`seasonScore ≥ 2900` (v2: 3190) y ningún objetivo fallado (un fallo limita la nota a C). Constantes: `SEASON.gradeThresholds`, `scorePerSkill` 20, `scoreWinBonus` 50,
`scorePodiumBonus` 20, `gradeCapOnGoalFailure`; los tamaños de muestra viven en el lote
(`apps/cli`), no en el ruleset.

### Vuelo (ruleset v3, ADR-0011)

Intención: que volar se sienta (despegue por ala, lucha arriba, picada) y que no sea gratis; que
la Agilidad siga siendo el pilar, la Resistencia la segunda en Media y Larga y que el azar no
decida (ADR-0010). Constantes en `packages/sim/src/rulesets/v3/constants.ts`; todo en enteros,
‰ y unidades del motor (sección 30 de `docs/race-engine.md`).

- **Distancia:** Sprint si el largo es ≤ 1400 m, Milla ≤ 1800 m, Media ≤ 2400 m, Larga si no.
- **Letra de distancia:** `d = distancePm[letra]` (S −60, A −30, B 0, C +30, D +60 … ‰ de
  dificultad; las rivales son B, o sea 0). Actúa en el aspecto de vuelo de esa distancia:
  - todas: crucero en el aire × (1000 − ⌊d × distanceAirPm[dist] / 1000⌋) / 1000
    (`distanceAirPm` 250 / 250 / 200 / 100);
  - Sprint (despegue y picada): costo de subir × (1000 + d) / 1000 y η de la picada × (1000 −
    min(900, 2d)) / 1000;
  - Milla (la línea arriba): el bono de la línea ganada × (1000 − d) / 1000;
  - Larga (el descanso): descanso de las piernas × (1000 + ⌊d × 250 / 1000⌋) / 1000.
    Rango: con A o C, ±0,3 a ±0,75 % del crucero en el aire y ±3 % del costo, del bono o del
    descanso de su aspecto (stamina-final.md del prototipo).
- **Aire propio:** `aire = centro − W + ⌊byte × (2W + 1) / 256⌋` ‰ del crucero, con
  `centro = ⌊airTechPm × (min(Técnica, 1200) − 600) / 1200⌋`, `W = airWPm` (18) y `byte`
  pre-sorteado por vuelo. Con `airTechRel` (v3 en adelante) la Técnica se lee contra la propia
  build: 600 + Técnica − la media de sus cinco stats. Rango: ±18 ‰ más ±15 ‰ por Técnica.
- **Sostener una banda:** `banda × pu × bandHoldPm[banda] / 1000` (baja con `skimHoldPm`), ×
  `dirtyHoldPm` / 1000 en aire sucio (×2,5 a Técnica 0, menos con Técnica).
- **Picada:** Δv = ⌊diveVMms[banda] × η × diveWingPm / 10⁶⌋, η = diveEtaBasePm + diveEtaCouragePm ×
  min(C, 1200) / 1200 (‰; con `diveCourRel`, el Coraje se lee contra su propia build), × (1000 +
  pm) / 1000 con la pasiva de vuelo (ADR-0009: Garra fija +100 / +250 / +500 / +500 ‰ por
  distancia desde la banda alta). La línea ganada suma `overDivePm` (800) o `sideDivePm` (650) de
  una banda más. Rango: alta ≈ 5 m, techo ≈ 6 m nominales; la gran picada deja ≥ 300 m a la meta.
- **Físico del esfuerzo:** cada maniobra resta hp (`hpTakeoff` 30, vuelo a ras 20, `hpDiveBand` 15
  por banda, `hpSwitch` 32, `hpKnock` y `hpDoor` 144 en tráfico, cuyos golpes la Resistencia achica dos veces, `hpTrafficSq`;
  `hpDirtyPm`, `hpBoxedPm` por tick), × `hpDistPm[dist]` / 1000 (1000 / 50 / 20 / 0: casi solo en
  el Sprint) y achicado por la Resistencia; la barra presupuesta los golpes del propio plan a su
  Resistencia (`hpPlanOwn`).
- **Remate a físico bajo (Sprint):** `kick(h) = 1000` si `h ≥ 150`, si no `⌊1000 h / 150⌋`, con
  `h` el físico que sobra al planear el remate, en ‰ de su barra, más allá del crucero a la meta.
  El remate gasta `kick` ‰ de su energía; el resto queda. Rango: la Resistencia en el Sprint pasa
  de 0,2 a ≈ 0,8 m por +100 (2,3 m en carreras peleadas).

### La Técnica ejecuta (ruleset v4, ADR-0027)

Intención: la Técnica vale la mitad que la Agilidad (decisión del dueño, 2026-12-06,
`docs/design/stats-con-verbo.md` §2), con un verbo propio: salir, doblar y aterrizar limpio. La v4 es
el borrador `ux3-metas` adoptado; la v3 queda igual byte a byte (sin los campos, el motor lee los
valores apagados). Constantes en `packages/sim/src/rulesets/v4/constants.ts`.

- **Salida limpia:** el arranque de 24 m/s² llega hasta `850 + fl(dashTechPm × (T − 600), 600)` ‰ de
  `min(vBase, objetivo)`, entre 0 y `dashMaxPm`, y el último tick para justo ahí (`dashExact`); la
  primera vez por corredora se registra `cleanStart`. Rango: 725 ‰ a T 300, 850 a T 600, 975 a T 900,
  1000 desde T 960. `dashTechPm` 250, `dashMaxPm` 1000.
- **Curva limpia:** la curva lee `fl(A × (1000 − w) + T × w, 1000)` con `w = curvesTechPm` 300 (A·0,7 +
  T·0,3).
- **Aterrizaje limpio:** la fórmula de «Salto» con `landBasePm` 830 y `landTechPm` 200: 880 ‰ a T 300,
  930 a T 600 (lo mismo que la v3), 980 a T 900. En la v5 topa en `landKeepMaxPm` 1000, desde T 1026
  (ADR-0040): aterrizar nunca acelera.
- **Aceleración:** sin cambios (`accK0` 600, `accK1Pm` 1000).
- **Letras del tramo final:** en la fase final, la Agilidad que lee el crucero es `fl(A × finalAgiPm[letra],
  1000)` con S..G = 2000, 1700, 1000, 370, 150, 50, 10, 0 (B, la de las rivales, es 1000). Las letras
  de vuelo de la v3 (`distancePm`) quedan en 0.
- **Entrenamiento:** las secundarias son las de Umamusume (Agilidad → Técnica, Resistencia → Coraje,
  Técnica → Resistencia, Simulador → Agilidad). El vuelo de riesgo falla 60 ‰ (v3 120), cuesta 25 de
  vigor (v3 30) y paga Coraje 1400 ‰, Agilidad 300 ‰ y Técnica 300 ‰ como terciaria (v3: Coraje 1200,
  Agilidad 500; v5: 1800 y 450, ADR-0044 §7). Sin garra (`gritPm` 0).

Rango: a nivel 450, +100 de Técnica vale 20,7 m y +100 de Agilidad 41,3 m (razón 0,50), y la
Agilidad sigue primera en todas las pistas con 3,2 m de margen (B5, `stats-con-verbo.md` §4.4).
Las metas de cada Falconess viven en `packages/content/calendars/v4.json` (ADR-0027, decisión 2).

### Lo que pide una pista (tarjeta de pista, v3 y v4)

Intención: que las pistas se distingan sin números exactos (dueño, 2026-11-10): la tarjeta dice
qué stats pide cada pista con letras, nunca su valor ni una comparación con las de ella. Medido,
no inventado: `pnpm content:track-demands` lo escribe en `calendars/v3.json` (`trackDemands`);
el código está en `apps/cli/src/track-demands/derive.ts`.

- **Peso de una stat en la pista:** `w = metros(+100 de la stat) / metros(+100 de Agilidad)`,
  acotado a 0 … 1, con la sonda de B5 (campo default, nivel 450, semillas pareadas, 1600 carreras
  por pista en v3a y v3b). La Agilidad pesa 1 (B5: siempre la que más vale).
- **Qué stats pide:** Agilidad y luego las otras con `w ≥ 0,12`, la más pesada primero; dos o tres
  en total (si ninguna llega, la más pesada).
- **Semana de referencia:** la meta más tardía en esa pista (calendario v3); si no es meta, la
  mitad de su último mes como pista del mes (mes i de 12 = semanas 4i+1 … 4i+4).
- **Nivel pedido:** `nivel = rival(stat, semana) × √w`, con `rival = 5 × (rivalBase + rivalPerTurn
  × semana) × fila media de las rivales (‰)`. La raíz deja a una stat que vale la mitad en ≈ 70 %
  del nivel.
- **Letra:** el nivel en la escala de stats G < 100 ≤ F < 200 ≤ E < 300 ≤ D < 400 ≤ C < 600 ≤ B <
  800 ≤ A < 1000 ≤ S (los escalones de Umamusume).

Rango (2026-11-10): Agilidad D (Escapada, T24), C (T30-T36) o B (T46); Resistencia C-D en Media y
Larga; Técnica, Coraje o Inteligencia E-F como tercera. Las pistas cortas piden Agilidad y Técnica,
las largas Agilidad y Resistencia; el perfil dibujado (Saltos, Colinas, Curvas…) las separa.

En la v5 las rivales corren al 72 % (`leanStats.rivalPm`, ADR-0046) y el nivel pedido baja con ellas. Rango (2026-12-27):
Agilidad E (Escapada, T24), D o C (T46); Resistencia D en Media y Larga; el Coraje entra en siete de las nueve, porque
empuja en el final desde ADR-0044.

### El pronóstico de una carrera (v5, solo pantalla)

Intención (dueño, 2026-12-30): que nadie corra a ciegas. Antes de una carrera, la pantalla dice cuán difícil es y qué
le falta. Es una lectura de la web (`apps/web/src/screens/model/forecast.ts`): no toca el motor, no corre ninguna
carrera y no cuenta las habilidades de ella ni las de las rivales.

- **Contra qué compara:** `nivel = su stat / la media de las siete rivales en esa stat`, con las rivales que van a correr
  (`optionalRaceSetup`, `goalRaceSetup`).
- **Lo que pide la carrera,** en veces la media de las rivales: Agilidad 1,3; Resistencia 0,7 en Sprint y Milla, 1 en
  Media y 1,15 en Larga; Técnica 1,1; Coraje e Inteligencia 0,8.
- **Marcas:** O desde lo que pide, − desde el 85 % y X por debajo. La letra de distancia: O con A o S, − con B, X con C
  o peor.
- **Dificultad:** la chance de llegar al puesto que busca (ganar, en una opcional; el de la meta, en una meta). Fácil
  desde 75 %, Pareja desde 50 %, Difícil desde 25 %, Muy difícil por debajo. La chance de terminar entre las `k`
  primeras es `1 / (1 + e^-(suma + corte[k]))`. La suma lleva `peso × ln(nivel)` de cada stat (Agilidad 5,8;
  Técnica 2,9; Resistencia 0,1, 2,4 o 3,1 según la distancia; Inteligencia 0,9; Coraje 0), la distancia (A +1, C o
  peor −1,8), el ánimo (0,22 por punto) y la posición (Acecho −0,9, Remate −1).
- **«Lo más probable»:** el primer puesto `k` con 75 % de chance o más.

Medido el 2026-12-30 sobre `b840608`: el ajuste, con 30 temporadas de stats y posiciones sorteadas; el control, con
otras 40 (las diez Falconess, Normal y Exigente). Opcionales ganadas en el control, tres carreras por estado (una oferta de una semana) sin sus
habilidades y dos con las suyas:

| Dice        | Estados  | Gana sin habilidades | Gana con las suyas |
| ----------- | -------- | -------------------- | ------------------ |
| Fácil       | 982      | 83 %                 | 85 %               |
| Pareja      | 655      | 69 %                 | 72 %               |
| Difícil     | 595      | 42 %                 | 50 %               |
| Muy difícil | 903      | 12 %                 | 13 %               |

Termina en «lo más probable» o mejor entre el 85 y el 88 % de las veces. El Coraje pesa 0 porque el ajuste no le encontró
efecto en la chance de ganar; su marca igual se muestra. Las metas difíciles son pocas en el control (20), así que ahí
la medida es floja.

Si cambia el balance de la v5 hay que volver a ajustarlo. `forecast.test.ts` corre 216 carreras y se pone en rojo si las
fáciles dejan de ganarse o las muy difíciles empiezan a ganarse; un corrimiento chico no lo ve.

## Constantes v1 (valores iniciales, BRIEF §6)

| Constante       | Valor     | Intención                                        |
| --------------- | --------- | ------------------------------------------------ |
| `k_a`           | 0.35      | Cuánto pesa `agility` en la velocidad de crucero |
| `k_acc`         | 0.40 m/s² | Aceleración base                                 |
| `k_hp`          | 1.0       | Drenaje de hp por tick a velocidad base          |
| `k_s`           | 1.2       | Cuánto reduce `stamina` el drenaje               |
| `k_boost`       | 3.0 m/s   | Velocidad extra con boost                        |
| `k_e`           | 1.0       | Energía por tick de boost                        |
| `k_h`           | 2.0       | Calor por tick de boost                          |
| `k_cool`        | 1.0       | Enfriamiento por tick sin boost                  |
| `k_crash`       | 25        | Daño a durabilidad por salto fallido             |
| `k_jumpPenalty` | 20 ticks  | Ticks perdidos por salto fallido                 |
