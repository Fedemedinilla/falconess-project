> Informe de Claude deep research (2026-12-01), encargado con el prompt de la sesión del 2026-12-01. Se guarda tal cual llegó. Lo que el proyecto toma, ajusta o descarta está en `docs/design/economia-roadmap.md` §2.

# Economía de «Falconess»: monedas, sumideros, gacha ético y mercado de subastas de cajas negras

El mercado de cajas negras se puede lanzar sin romper la regla de cero pay-to-win si cumple cuatro condiciones desde el día 1: opera solo con plumas plateadas, las doradas nunca se transfieren ni se convierten en plateadas, cada venta paga comisiones que retiran moneda (sinks) y hay límites para cuentas nuevas. Aun así, el mayor riesgo que encontré no está en el mercado sino en el gacha: tirar con doradas lo convierte en una «loot box pagada» a efectos de varios reguladores y de las tiendas de apps, y en Brasil eso ya obliga a bloquear la función a menores desde el 17 de marzo de 2026.

## TL;DR

- **El mercado es viable si es cerrado:** solo plateadas, doradas intransferibles, comisiones del 8 al 12 % en total, órdenes de precio fijo más subastas inglesas cortas con cierre suave (soft close), límites para cuentas nuevas y un libro contable (ledger) con escrow desde el día 1. Diablo III (casa de subastas con dinero real, cerrada el 18 de marzo de 2014) muestra lo que pasa si el mercado reemplaza al bucle principal del juego.
- **El gacha necesita pity con números explícitos:** con tasa de destacada p y spark S, el número esperado de tiradas es (1−(1−p)^S)/p. Con p = 1 % y S = 150 da 77,9 tiradas. El ingreso de plateadas de un jugador gratis activo tiene que cubrir S × precio dentro del banner. Los números son una propuesta y hay que calibrarlos con telemetría.
- **El riesgo regulatorio es grave y concreto:** Apple (guideline 3.1.1, desde 2017) y Google Play (desde 2019) exigen publicar probabilidades antes de comprar. Corea lo exige por ley desde el 22 de marzo de 2024. Australia clasifica como M los juegos con loot boxes pagadas desde el 22 de septiembre de 2024. Brasil (Lei 15.211/2025, art. 20) prohíbe las loot boxes pagadas para menores. El «contrato doble» con doradas también puede contar como compra aleatorizada.

---

## Resumen ejecutivo

1. **Decisión 1. Mercado solo en plateadas; doradas intransferibles y sin conversión a plateadas.** Esto corta la cadena «dinero → moneda → caja poderosa». WoW Token y PLEX son puentes oficiales entre dinero real y moneda de juego, y los dos generan inflación medible en la moneda de juego. Confianza alta.
2. **Decisión 2. Comisión de publicación no reembolsable más comisión de venta.** Rango inicial: 3 % de publicación y 8 % de venta. Los precedentes van del 2 % de RuneScape al 35 % de Black Desert, y Guild Wars 2 cobra 5 % + 10 %. Confianza media-alta.
3. **Decisión 3. Ledger de doble entrada, escrow y funciones SQL transaccionales en Supabase, con cierre de subastas por pg_cron.** Confianza alta; es la base técnica de todo lo demás.
4. **Decisión 4. Gacha con spark (canje garantizado) compartido entre las dos monedas, tasas publicadas y verificación de edad.** Así se cumple con Apple, Google, Corea y Brasil. Confianza alta en el requisito, media en los números.
5. **Decisión 5. Límites antiabuso desde el día 1:** antigüedad mínima para vender, tope diario de compras, bandas de precio relativas a un precio de referencia y bind-on-buy (una caja comprada no se revende). Precedentes: Warframe, Lost Ark, RuneScape y Black Desert. Confianza media-alta.

Riesgo grave fuera del mercado: la tienda vende energía y el «contrato doble» por dinero, y el mercado convierte producción en plateadas. Sin topes diarios a la energía comprada, quien paga produce más cajas, las vende y compra las mejores. Eso es una vía indirecta de pay-to-win (inferencia propia, confianza media).

---

## Convenciones

- **[OFICIAL]**: fuente del estudio, plataforma o regulador.
- **[COMUNIDAD]**: wiki de jugadores, foro, blog o prensa secundaria.
- **[ACADÉMICO]**: paper revisado por pares o working paper.
- **[INFERENCIA]**: conclusión propia del equipo, no respaldada directamente por una fuente.
- **[SIN DATOS]**: no encontré evidencia verificable en esta investigación.
- **[CONFLICTO ENTRE FUENTES]**: las fuentes no coinciden.

---

## A. Arquitectura de monedas y flujos

### A1. Modelado faucets, sinks, conversores y stocks

- **Lo que sí está documentado [OFICIAL/COMUNIDAD]:** EVE Online publica un Monthly Economic Report (MER) que desglosa faucets y sinks. Según el análisis de The Nosy Gamer sobre el MER de enero de 2026, ese mes se negociaron 175,1 billones de ISK en PLEX (unos 38,2 millones de PLEX) y los faucets de ISK sumaron 203,6 billones. The Ancient Gaming Noob, sobre el MER de julio de 2025, reporta 35,1 billones de ISK en impuesto de transacción y 11,6 billones en comisiones de bróker: los impuestos de mercado están entre los sinks principales de EVE.
- **Métricas que conviene vigilar [INFERENCIA]:** relación sinks/faucets por día, stock total y mediana de plateadas por cohorte, índice de precios de cajas por «canasta» de factores, velocidad de circulación (volumen de mercado / stock), coeficiente de Gini de plateadas y de valor de cajas, y tiempo hasta la destacada. No encontré GDC talks ni documentos de estudios que fijen umbrales para Gini o velocidad en juegos F2P **[SIN DATOS]**.
- **Herramientas de simulación:** Machinations y la simulación por agentes son la práctica habitual, pero no verifiqué documentación primaria en esta investigación **[SIN DATOS]**. El plan de validación (sección 6) propone una simulación propia en SQL o Python.

### A2. Dos monedas contra tres o más

- **Precedentes de moneda premium transferible:** las Royal Crystals de Lost Ark se pueden cambiar por oro. Amazon tuvo que restringir ese cambio a cuentas «Trusted» en marzo de 2022 por fraude y bots [OFICIAL, vía GameSpot y NME]. En foros oficiales, los jugadores relacionan directamente bots, venta de oro y precio de los cristales [COMUNIDAD]. Warframe permite comerciar Platinum entre jugadores, pero detrás de Mastery Rank 2, 2FA y un número de intercambios diarios igual al Mastery Rank [COMUNIDAD, wiki oficial de Warframe].
- **Moneda de premium a blanda con mercado de por medio:** en Guild Wars 2, según la Guild Wars 2 Wiki (Currency Exchange), cada cambio aplica una comisión del 17,5 % y un ciclo oro → gemas → oro pierde aproximadamente un 32 %; además, las cuentas nuevas deben esperar 72 horas antes de usar el cambio [COMUNIDAD, wiki GW2].
- **Recomendación para Falconess:** dos monedas, como ya está decidido, más «tokens» no transferibles si hace falta (por ejemplo, puntos de spark). Los puntos de spark son una moneda de esfuerzo atada a la cuenta: no inflan el mercado ni se pueden comerciar. Confianza media-alta, por los precedentes de Lost Ark y Warframe.

### A3. Sumideros que no se sienten como impuesto

- **Impuestos de mercado (precedentes verificados):** Guild Wars 2 cobra 5 % de publicación no reembolsable más 10 % de venta [COMUNIDAD, wiki GW2]. Albion Online cobra 2,5 % de setup al crear o editar una orden más 8 % de venta (4 % con Premium) [COMUNIDAD, wiki Albion]. Black Desert cobra 35 % (30 % de comisión + 5 % territorial) y el Value Pack eleva lo que recibe el vendedor al 84,5 % [OFICIAL, guía de Pearl Abyss]. Old School RuneScape cobra 2 % con tope de 5 millones de gp por ítem y usa parte de esa recaudación para recomprar y destruir ítems [COMUNIDAD, OSRS Wiki].
- **Rechazo documentado:** en Black Desert, la comunidad describe el Value Pack como una «suscripción encubierta», porque pagar reduce el impuesto de mercado [COMUNIDAD, Steam y guías]. Lección para Falconess **[INFERENCIA]**: ningún producto de pago debe reducir comisiones de mercado. Albion hace lo mismo con Premium (4 % contra 8 %), y en un juego con PvP de clase eso favorece a quien paga.
- **Decaimiento:** el principio del dueño («los recursos no se degradan solos») descarta el decaimiento pasivo, y lo respeto. Las cargas que se gastan son un sink de ítems por uso, no por tiempo.

### A4. Energía y stamina

- **Cálculo con los parámetros actuales [INFERENCIA, aritmética]:** 1 punto cada 10 minutos son 144 puntos al día, unas 4,8 temporadas principales. Con tope 100, la barra se llena desde cero en 1.000 minutos (16 h 40 min). Un jugador que entra dos veces al día pierde energía si pasa más de unas 16 h sin entrar.
- **Datos de Umamusume (TP), Genshin (Resin), Arknights (Sanity) y FGO (AP):** no verifiqué los valores primarios de tope, recarga ni límites diarios de recarga en esta investigación **[SIN DATOS]**. Tampoco encontré estudios primarios con datos de retención por energía **[SIN DATOS]**.
- **Recomendación [INFERENCIA, confianza media]:** mantener las botellas que superan el tope, poner un **tope diario de botellas compradas** (1–2 por día) y no limitar las ganadas jugando. Motivo: con mercado, la energía comprada se convierte en cajas, y las cajas en plateadas (ver el riesgo grave del resumen).

---

## B. Gacha ético con dos monedas

### B5. Matemática del pity (fórmulas explícitas, cálculo propio)

Notación: p es la probabilidad de la destacada por tirada (independiente), N el número de tiradas y S el spark (garantía al llegar a S tiradas o canje de S puntos).

- Probabilidad de al menos una destacada en N tiradas, sin pity: **P(N) = 1 − (1 − p)^N**.
- Con spark en S: P(N ≥ S) = 1.
- Número esperado de tiradas hasta conseguirla, con spark: **E = Σ_{k=0}^{S−1} (1−p)^k = (1 − (1−p)^S) / p**.

**Tabla 1. Probabilidad acumulada sin spark (valores calculados):**

| p (destacada) | N = 50 | N = 100 | N = 150 | N = 200 |
| ------------- | ------ | ------- | ------- | ------- |
| 0,75 %        | 31,4 % | 52,9 %  | 67,7 %  | 77,8 %  |
| 1 %           | 39,5 % | 63,4 %  | 77,9 %  | 86,6 %  |
| 2 %           | 63,6 % | 86,7 %  | 95,2 %  | 98,2 %  |

Ejemplo de cálculo: con p = 1 % y N = 100, 0,99^100 = 0,366, así que P = 63,4 %.

**Tabla 2. Tiradas esperadas con spark:**

| p      | S = 100 | S = 150 | S = 200 |
| ------ | ------- | ------- | ------- |
| 0,75 % | 70,6    | 89,2    | 103,7   |
| 1 %    | 63,4    | 77,9    | 86,6    |
| 2 %    | 43,4    | 47,6    | 49,1    |

Lectura: el spark fija el **peor caso** y es lo que garantiza que un jugador gratis llegue. El soft pity (subir p tras X tiradas) reduce la varianza, pero complica la publicación de probabilidades, que en Corea debe ser por ítem y debe incluir los mecanismos de techo (ver D15). **Recomendación [INFERENCIA, confianza media-alta]:** hard spark sin soft pity, para que las tasas publicadas sean simples y verificables.

**Calibración del ingreso:** el ingreso de plateadas destinado al gacha durante el banner tiene que ser al menos S × precio por tirada. Ejemplo (supuestos propios): banner de 6 semanas, S = 150 y 150 plateadas por tirada dan 22.500 plateadas, unas 3.750 por semana para el gacha. Si el jugador gratis activo además debe pagar contratos y comisiones, el ingreso semanal total tiene que ser de alrededor de 5.000–5.500.

### B6. Misma gacha con dos monedas

- No verifiqué precedentes concretos de títulos con un pozo compartido entre moneda blanda y premium **[SIN DATOS]**.
- Riesgo regulatorio **[REGULADOR]**: Australia asigna clasificación M cuando las loot boxes se compran con dinero o con moneda comprada con dinero. Los juegos donde la recompensa aleatoria no se puede obtener con dinero real quedan fuera (Pocket Gamer y Vooks, que citan al gobierno australiano). Corea exime solo los ítems obtenidos **totalmente gratis** (guía del MCST, vía indiegame.com). Que el pozo sea compartido no exime: **la gacha de Falconess es una loot box pagada.**
- **Para que la premium no sea la única vía real [INFERENCIA]:** spark compartido, mismo precio en las dos monedas, ingreso de plateadas calibrado como en B5 y ningún paquete de doradas «con descuento» por tirada que haga irracional usar plateadas.

### B7. Pase de temporada

- No verifiqué en esta investigación casos con números de retorno de moneda premium **[SIN DATOS]**.
- **Propuesta [INFERENCIA, confianza media]:** el carril gratis da plateadas y puntos de spark; el carril pago da cosméticos, comodidad (por ejemplo, +1 lugar de almacén) y un retorno parcial de doradas. **Nunca** en el carril pago: plateadas extra (por el mercado, se convierten en cajas), cajas, cargas, tiradas exclusivas ni energía por encima del tope diario.
- Nota Brasil: el pase determinístico no es loot box, pero un pase que entregue tiradas de gacha sí la alimenta [INFERENCIA, basada en la definición del art. 20].

---

## C. Mercado entre jugadores

### C8. Casos de estudio

- **Diablo III [OFICIAL]:** Blizzard anunció que retiraba las casas de subastas con oro y con dinero real el 18 de marzo de 2014. John Hight, director de producción de Diablo III, escribió en Battle.net el 17 de septiembre de 2013 que, pese a sus ventajas y a que muchos jugadores lo usaban, el sistema «en última instancia socava» el núcleo del juego: matar monstruos para conseguir botín. NBC News recogió la crítica de Edward Castronova: integrar dinero real debilitaba el argumento de que el juego estaba separado de la economía real. **Lección:** si la forma más eficiente de conseguir poder es comprar, el bucle de crianza muere.
- **Path of Exile [OFICIAL]:** el «Trade Manifesto» de Grinding Gear Games (hilo 2025870 del foro oficial) sostiene que el comercio fácil reduce la cantidad de mejoras que hace un personaje y que es más divertido mejorar de a poco. Por eso GGG mantiene fricción deliberada. Chris Wilson dejó GGG y en 2026 defendió en público proteger la «integridad económica» aunque cueste ingresos (Notebookcheck) [COMUNIDAD]. Hay críticas fuertes de jugadores a la toxicidad de esa fricción [COMUNIDAD].
- **WoW Token [OFICIAL/COMUNIDAD]:** salió en América en abril de 2015 a USD 20 por 30.000 de oro, con el objetivo de competir con el RMT ilegal. El 22 de noviembre de 2026 rondaba 313.678 de oro en EE. UU., unas 10,5 veces más (Pound Sterling Live, con datos de wowtoken.app). **Lección:** un puente oficial dinero → moneda de juego deja medir la inflación, pero institucionaliza el pay-for-gold.
- **EVE Online [OFICIAL vía blogs/COMUNIDAD]:** mercados regionales con impuesto de venta y comisión de bróker. Una calculadora comunitaria indica un impuesto base de 7,5 %, que baja hasta 3,375 % con la habilidad Accounting V. Según CCP («Restructuring Taxes After Relief», eveonline.com), en la expansión Grand Heist (julio de 2021) el impuesto de venta y la comisión de bróker base en estaciones NPC se redujeron a la mitad, de 5,0 % a 2,5 % cada uno, durante tres meses, y en octubre de 2021 las tasas base pasaron a 8,0 % de venta + 3,0 % de bróker (11 % en total). **[CONFLICTO ENTRE FUENTES]:** la calculadora comunitaria indica 7,5 % de base actual, así que las tasas vigentes hay que verificarlas en el MER.
- **Guild Wars 2:** el Trading Post es global y anónimo, con órdenes de compra y de venta. Cobra 5 % de publicación no reembolsable (que desalienta relistar y usar el mercado como depósito) y 10 % de venta [COMUNIDAD, wiki GW2].
- **Albion Online:** los mercados son locales a cada ciudad. Cobra 2,5 % de setup, que también se paga al editar, y 8 % de venta, o 4 % con Premium [COMUNIDAD, wiki Albion].
- **Black Desert:** Central Market con precio base, mínimo y máximo, y preórdenes por prioridad de precio. En ítems populares al tope, el comprador se elige al azar entre quienes pre-ordenaron. Impuesto del 35 % [OFICIAL, guías de Pearl Abyss].
- **RuneScape:** el Grand Exchange limita las compras por ítem cada 4 horas. RS3 cobra 2 % desde el 9 de enero de 2023 [COMUNIDAD, RuneScape Wiki]. OSRS introdujo un 1 % en diciembre de 2021 y lo subió a 2 % el 29 de mayo de 2025, con tope de 5 M y un item sink [COMUNIDAD, OSRS Wiki]. **[CONFLICTO ENTRE FUENTES]:** la OSRS Wiki fecha la introducción el 9 de diciembre de 2021 y otra web, el 5 de diciembre. En OSRS, las cuentas F2P nuevas necesitan 10 quest points, 20 horas de juego y nivel total 100 para comerciar ciertos ítems [COMUNIDAD, fandom].
- **Warframe:** intercambio directo con Platinum. Requiere Mastery Rank 2 y 2FA, da tantos intercambios diarios como el Mastery Rank y cobra un impuesto en créditos según la rareza. Los Riven exigen MR 8 a ambos jugadores y los Legendary Arcanes, MR 11 [COMUNIDAD, wiki oficial].
- **Lost Ark:** en marzo de 2022, Amazon restringió a las cuentas no «Trusted» (en Steam, gasto inferior a USD 5): no pueden iniciar intercambios, enviar regalos, cambiar Royal Crystals por oro ni enviar correo con adjuntos. Amazon informó más de 1 millón de cuentas ilegítimas baneadas en la ola del 4 de marzo de 2022 (PC Gamer/PCGamesN) y, en su blog recogido por GameSpot el 20 de mayo de 2022, «several million» cuentas baneadas por bots, hacks o venta de oro [OFICIAL vía prensa].

### C9. Mecanismo de subasta para un ítem único con muchos atributos

**[INFERENCIA; no encontré estudios empíricos de juegos que comparen formatos — SIN DATOS]**

- **Subasta inglesa con compra inmediata y reserva:** es la más fácil de entender y descubre precio cuando hay varios interesados. El sniping se resuelve con **soft close**: cada puja en los últimos 2–5 minutos extiende el cierre.
- **Vickrey (segundo precio, sobre cerrado):** en teoría induce a pujar el valor verdadero, pero los jugadores la entienden mal y no da feedback en vivo. No la recomiendo para el lanzamiento.
- **Holandesa:** sirve para vender rápido, pero con poca liquidez inicial castiga al vendedor.
- **Órdenes de compra por filtro** (por ejemplo, «compro caja con stat ★3 de Velocidad + aptitud Larga, máximo X»): GW2, BDO y Albion usan órdenes de compra para ítems fungibles. Las cajas no son fungibles, así que la orden tiene que ser **por criterios**. Esto aporta liquidez con pocos jugadores.
- **Recomendación (confianza media):** al lanzar, **listados a precio fijo** (como GW2 o Albion) más **subasta inglesa opcional de 12–24 h con soft close**. Cuando haya volumen, órdenes de compra por filtros.
- **Descubrimiento de precio:** historial público de ventas por «firma» de factores (estrellas totales, presencia de única, cargas restantes, rango de clase), mediana de los últimos 7 días por firma y filtros por estrella y habilidad. Esa mediana se usa también como **precio de referencia** para las bandas antiabuso.

### C10. El mercado como sumidero

- Rango observado: 2 % (RuneScape), 6,5–10,5 % (Albion), 15 % (GW2), 35 % (BDO).
- Efecto medido sobre la inflación: no encontré mediciones causales publicadas **[SIN DATOS]**. Lo único cuantitativo es que los impuestos de EVE suman decenas de billones de ISK al mes (MER, vía blogs).
- **Propuesta (confianza media):** 3 % de publicación no reembolsable, 8 % de venta y cancelación sin devolución de la tarifa. Que el impuesto sea progresivo es opcional; para empezar basta un recargo en las ventas por encima de 2 veces la mediana de la firma (también cumple función antilavado).

### C11. La cadena de pay-to-win

Cadena teórica: compra de doradas → conversión → plateadas → cajas fuertes → PvP. Cada eslabón con su corte:

1. **Doradas intransferibles y sin canje por plateadas.** Corta el eslabón directo. Confianza alta (los problemas de Lost Ark con Royal Crystals → oro lo ilustran).
2. **Cadena indirecta:** energía comprada → más temporadas → más cajas y plateadas → venta. Se corta con un tope diario de botellas compradas y con **comisiones**. Confianza media.
3. **Ítems comprados con doradas atados a la cuenta:** las Falconess principales obtenidas con doradas producen cajas comerciables. Esto es aceptable porque el pozo es el mismo que con plateadas.
4. **Límites diarios, antigüedad y nivel mínimos para vender:** precedentes en Warframe (MR2 + 2FA), Lost Ark (Trusted) y OSRS (horas, quests y nivel). Confianza alta.
5. **Bandas de precio:** BDO usa mínimo y máximo dinámicos. Propuesta: rechazar listados por debajo del 30 % o por encima del 300 % de la mediana de la firma; si no hay historial, exigir revisión o aplicar límites estrictos para cuentas nuevas. Confianza media.
6. **La caja llega con las cargas que le queden.** Es obligatorio, por coherencia con el principio de no degradación.
7. **Tope de cajas compradas por liga y clase:** propuesta de máximo 2 de las 6 cajas padre de un squad (3 corredoras × 2 padres). Confianza baja-media; hay que simularlo.

- **¿Solo plateadas?** Sí. Confianza alta.
- **¿Las cajas compradas cuentan distinto para la clase?** No lo recomiendo: duplica la complejidad de las clases. Mejor un tope por squad más una marca visible de «linaje de mercado». Confianza media.

### C12. Interacción con las cargas

- **¿Se puede vender una caja con 1 carga?** Sí, mostrando las cargas de forma prominente; el mercado la valorará aproximadamente a la mitad [INFERENCIA].
- **Valoración esperada [INFERENCIA]:** valor ≈ f(estrellas de stat, aptitudes, habilidades★, única) × (cargas/2) + prima por abuelas. Las abuelas valen la mitad según el diseño, así que su prima debería ser menor. Hay que verificarlo con los datos de ventas.
- **Bind-on-buy (una caja comprada no se revende):** recomendado (confianza media-alta). Elimina el flipping especulativo y el lavado en cadena, y obliga a usarla o desarmarla. Costo: menos liquidez.

### C13. Fraude, RMT, bots y lavado

- **Patrones:** bots que farmean moneda y la venden (Lost Ark: foros oficiales y baneos masivos) y transferencias de valor a través de ventas a precio absurdo [INFERENCIA a partir de lo anterior].
- **Contramedidas documentadas:** estatus de confianza para cuentas nuevas (Lost Ark), 2FA y rango mínimo (Warframe), límites de compra por ventana de tiempo (RuneScape, 4 h) y bandas de precio (BDO).
- **Día 1 [INFERENCIA, confianza alta]:** ledger inmutable; escrow; antigüedad mínima de 7 días y X temporadas completadas para vender; tope de 3–5 ventas y compras por día; bandas de precio; alerta por pares de cuentas con transacciones repetidas; retención de 24 h de los fondos de ventas para cuentas menores de 30 días.

### C14. Guilds y préstamo de cajas

- No encontré precedentes primarios verificados de préstamo de ítems con renta **[SIN DATOS]**. La «renta» de padres entre amigos en Umamusume no se verificó en esta investigación.
- **Riesgos [INFERENCIA]:** la renta en plateadas es otro canal de transferencia de valor. Mitigación: préstamo solo dentro de la guild, con antigüedad mínima de membresía, renta con tope y la caja sin consumir cargas del dueño durante el préstamo, o consumiéndolas de forma explícita.

---

## D. Regulación y plataformas

### D15. Loot boxes y gacha

- **Bélgica:** en 2018 la Kansspelcommissie concluyó que las loot boxes pagadas son juego de azar ilegal sin licencia. Xiao (2023, _Collabra: Psychology_) encontró que el 82 % de los 100 juegos de iPhone con mayor recaudación en Bélgica seguía monetizando con mecanismos aleatorizados, y el 80,2 % de los aptos para 12+ [ACADÉMICO].
- **Países Bajos:** el 9 de marzo de 2022, el Raad van State (ECLI:NL:RVS:2022:690) anuló la multa a EA. Consideró que abrir los packs de FUT no es un juego independiente sino parte de un juego de habilidad [REGULADOR/ACADÉMICO].
- **China:** el aviso del Ministerio de Cultura 文市发〔2016〕32号 (diciembre de 2016), vigente desde el 1 de mayo de 2017, obliga a publicar nombre, propiedades, contenido, cantidad y probabilidad de sorteo de todos los ítems virtuales, y a conservar los registros de sorteo más de 90 días (Lexology, 21 de junio de 2017) [REGULADOR vía Lexology].
- **Corea del Sur:** desde el 22 de marzo de 2024 la Game Industry Promotion Act exige publicar la probabilidad por ítem, también en la interfaz y en la publicidad. El MCST y el GRAC tienen un equipo de monitoreo de 24 personas (indiegame.com) [OFICIAL vía Kim & Chang]. Xiao y Park (2025, _Acta Psychologica_) observaron mejor cumplimiento que con la autorregulación de la industria [ACADÉMICO].
- **Japón (kompu gacha):** el 18 de mayo de 2012 la Consumer Affairs Agency publicó que la kompu gacha puede encuadrarse como «card matching» prohibido por la Ley de Premios y Representaciones, y la aplica desde el 1 de julio de 2012 [OFICIAL, caa.go.jp].
- **Reino Unido:** en julio de 2022 el gobierno respondió que no extenderá la Gambling Act a las loot boxes y pidió que los menores no puedan comprarlas sin habilitación parental. **[CONFLICTO ENTRE FUENTES]:** GOV.UK fecha la respuesta el 17 de julio de 2022; Hansard y Parlamento, el 18. El 18 de julio de 2023, Ukie publicó 11 principios del Technical Working Group convocado por DCMS, que se reunió 8 veces entre septiembre de 2022 y junio de 2023 [OFICIAL].
- **PEGI y ESRB (etiqueta «In-Game Purchases (Includes Random Items)»):** no la verifiqué con fuente primaria en esta investigación **[SIN DATOS]**.
- **Australia:** desde el 22 de septiembre de 2024, las compras con elemento de azar reciben clasificación M (no recomendada para menores de 15) y el juego de azar simulado, R18+ [REGULADOR, classification.gov.au]. Leon Xiao advierte que la M es solo orientativa (ACS) [ACADÉMICO].
- **Brasil:** la Lei 15.211/2025 (ECA Digital), art. 20, prohíbe las loot boxes en juegos dirigidos a menores o de acceso probable por ellos, y rige desde el 17 de marzo de 2026. Las multas llegan al 10 % de la facturación en Brasil o hasta R$ 50 millones por infracción. En abril de 2026, el Ministerio de Justicia reclasificó EA Sports FC 26, NBA 2K26 y WWE 2K26 como no recomendados para menores de 18 (zigg.com.br, secundaria) [COMUNIDAD]. La política de Google Play por país ya incorpora este requisito [OFICIAL].
- **Argentina, México y resto de Latinoamérica:** no encontré normativa específica **[SIN DATOS]**.

### D16. Mercado entre jugadores y «valor monetario»

- En el caso FIFA, la primera instancia neerlandesa dio peso a que el contenido tenía «valor monetario» al poder comerciarse, y el Raad van State revocó la sanción por otros fundamentos (resumen de gamblingnews.com, secundario) [COMUNIDAD]. **[INFERENCIA, confianza media]:** un mercado que opera solo con moneda blanda, no convertible ni retirable, y sin canje doradas → plateadas reduce el riesgo de que las cajas se consideren «premios con valor monetario». El RMT externo puede debilitar ese argumento, y por eso la lucha contra el RMT también es cumplimiento regulatorio.

### D17. Apple y Google

- **Apple, guideline 3.1.1:** las apps con loot boxes o mecanismos de ítems aleatorios a la venta deben revelar las probabilidades de cada tipo de ítem antes de la compra; la regla se añadió en diciembre de 2017. Los créditos comprados no pueden expirar (resumen de appsium.io) [OFICIAL vía prensa].
- **Google Play:** las probabilidades se revelan antes de la compra y «en proximidad cercana y oportuna» a ella; la regla está en la política vigente de Monetization y Ads (Payments, punto 7).
- **Comercio entre usuarios y transferencia de moneda:** no verifiqué el texto vigente de Apple ni de Google sobre esto **[SIN DATOS]**. Antes de la app nativa hay que revisar la sección 3.1 completa.
- **Rediseño obligatorio al pasar a app [INFERENCIA]:** pantalla de probabilidades por Falconess antes de cada tirada y antes de comprar el «contrato doble» (si se paga con doradas, es una compra aleatorizada); age-gate para Brasil; doradas compradas sin vencimiento.

---

## E. Diversión y psicología

- **E18:** no verifiqué en esta investigación estudios primarios sobre aversión a la pérdida, efecto dotación o acumulación en ítems consumibles **[SIN DATOS]**. Principios de diseño propuestos [INFERENCIA]: (a) que el inventario de 20 cajas obligue a decidir entre usar, vender, desarmar o guardar; (b) mostrar en la caja su «valor de mercado» y «valor de desarme» para que el jugador decida con datos; (c) anunciar en el feed los momentos que se pueden contar («caja SS con única»). El manifiesto de PoE respalda la idea de que la mejora gradual es más divertida que comprar el final de una vez.
- **E19:** no encontré datos verificados de conversión, ARPPU ni ARPDAU de juegos con monetización solo cosmética o de comodidad **[SIN DATOS]**. No doy cifras.

---

## F. Implementación (Supabase/Postgres, un desarrollador)

- **Transacciones:** supabase-js no agrupa consultas en una transacción; la lógica de varias sentencias va en una función de base de datos llamada con `supabase.rpc(...)`, y PostgREST ejecuta la consulta dentro de una transacción [OFICIAL, docs de Supabase]. Que un `raise exception` revierta todo lo confirman discusiones de GitHub, no la documentación oficial vigente.
- **Jobs programados:** Supabase Cron usa pg_cron, guarda los jobs en `cron.job` y el historial en `cron.job_run_details`, y puede llamar funciones de base de datos, por ejemplo cada 5 minutos con `cron.schedule` [OFICIAL].
- **Concurrencia:** `SELECT … FOR UPDATE SKIP LOCKED` salta las filas que no se pueden bloquear de inmediato, así que sirve para procesar cierres de subastas sin dobles cierres. El nivel por defecto de Postgres es Read Committed [OFICIAL, docs de PostgreSQL].
- **Modelo de datos propuesto [INFERENCIA, confianza alta en el patrón]:**
  - `wallets(account_id, currency, balance, held)`: los saldos se modifican solo desde funciones con privilegios elevados (security definer); RLS solo de lectura para el dueño.
  - `economy_ledger(id, tx_id, account_id, currency, delta, reason, ref_type, ref_id, created_at)`: doble entrada (cada `tx_id` suma cero, con una cuenta «sink» y una «faucet» del sistema).
  - `idempotency_keys(key, account_id, result, created_at)`: cada RPC de compra, publicación o puja recibe una clave del cliente; si la clave ya existe, devuelve el resultado guardado.
  - `listings(id, box_id, seller_id, kind[fixed|auction], reserve, buyout, ends_at, status)`; `bids(listing_id, bidder_id, amount)`: la puja retiene plateadas en `held` y la puja superada las libera.
  - `boxes(owner_id, charges, locked_by_listing, bind_on_buy)`: el escrow del ítem es un bloqueo por columna; la caja no se puede usar mientras está publicada.
  - Job `close_auctions()` cada minuto con pg_cron: selecciona las subastas vencidas con `FOR UPDATE SKIP LOCKED`, liquida en una sola transacción (transferencia de la caja, cobro, comisión al sink y asientos en el ledger) y marca el estado.
- **F21, instrumentación:** eventos `faucet` y `sink` (fuente, monto), `listing_created`, `sale` (precio, firma de factores, cargas), `bid` y `gacha_pull` (moneda, contador de spark). Panel diario: relación sinks/faucets, mediana de saldos por cohorte, índice de precios por firma, Gini y tiempo hasta la destacada. Palancas en una tabla `economy_config` sin deploy: comisiones, bandas, topes diarios y plumas por nota.

---

## 3. Tabla comparativa de mercados

| Juego         | Moneda            | Tipo                                    | Comisiones                                         | Antiabuso                                              | Relación con la premium             | Resultado y lección                               |
| ------------- | ----------------- | --------------------------------------- | -------------------------------------------------- | ------------------------------------------------------ | ----------------------------------- | ------------------------------------------------- |
| Diablo III    | Oro y dinero real | Subasta                                 | [SIN DATOS verificados]                            | —                                                      | Dinero real directo                 | Cerrada el 18-03-2014; socavaba el bucle de botín |
| EVE Online    | ISK               | Órdenes regionales                      | Impuesto de venta + comisión de bróker (variables) | Habilidades y regiones                                 | PLEX comerciable                    | Sink grande; tasas ajustadas varias veces         |
| WoW           | Oro               | Casa de subastas                        | [SIN DATOS verificados]                            | —                                                      | Token USD 20 ↔ oro                  | Inflación visible (30k → ~314k de oro)            |
| Guild Wars 2  | Oro               | Órdenes globales                        | 5 % + 10 %                                         | Validación de cuentas nuevas [COMUNIDAD]               | Gemas ↔ oro                         | Fricción de relistado útil                        |
| Path of Exile | Orbes (trueque)   | Sitio de comercio + trato manual        | —                                                  | Fricción deliberada                                    | No transferible                     | Más grind; críticas por toxicidad                 |
| Albion Online | Plata             | Órdenes locales                         | 2,5 % + 8 % (4 % Premium)                          | Mercados locales                                       | Oro ↔ plata                         | Premium reduce el impuesto                        |
| Black Desert  | Plata             | Mercado central con bandas y preórdenes | 35 % (84,5 % con VP)                               | Bandas de precio, sorteo                               | Ítems de Pearl Shop vendibles       | Estable pero percibido como pay-to-win            |
| RuneScape     | Monedas           | Grand Exchange                          | 2 % (tope 5 M en OSRS)                             | Límites de compra cada 4 h; requisitos para F2P nuevas | Bonos                               | Item sink financiado con el impuesto              |
| Warframe      | Platinum          | Intercambio directo                     | Créditos según rareza                              | MR2 + 2FA; intercambios diarios = MR                   | La premium es la moneda de comercio | Funciona con límites duros                        |
| Lost Ark      | Oro               | Casa de subastas                        | [SIN DATOS verificados]                            | Estatus «Trusted»                                      | Cristales → oro                     | Bots masivos; millones de baneos                  |

---

## 4. Propuesta de economía para Falconess (todo es [INFERENCIA] salvo lo indicado)

### Faucets y sinks

| Moneda          | Faucets                                                               | Sinks                                                                                                       |
| --------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Plateadas       | Nota de la temporada, ligas, desarme de cajas, carril gratis del pase | Tiradas, contratos, comisiones de mercado, ampliaciones cosméticas, renta de guild (transferencia, no sink) |
| Doradas         | Compra; retorno parcial del pase pago                                 | Tiradas, cosméticos, botellas (con tope), contrato doble, almacén                                           |
| Puntos de spark | 1 por tirada (cualquier moneda)                                       | Canje por la destacada                                                                                      |

### Números iniciales (rangos para calibrar)

- **Precio por tirada:** 150 plateadas o su equivalente en doradas. **Spark:** 150 tiradas por banner. Opción B: 200 tiradas con p = 1 %. Recomendada: S = 150 con p = 1 %, que da E = 77,9 tiradas.
- **Ingreso del jugador gratis activo:** unas 5.000–5.500 plateadas por semana. Se calibra con I = (temporadas por semana × plumas medias por nota) + ligas + desarme.
- **Plumas por nota:** C 80 · B 120 · A 160 · S 220. **Desarme:** 30–60 % del precio mediano de mercado de una caja del mismo rango, para que vender sea mejor que desarmar pero desarmar no sea ruinoso.
- **Contrato 1 de 3:** 300–600 plateadas.
- **Mercado:** 3 % de publicación + 8 % de venta; bandas de 30–300 % de la mediana; 3–5 operaciones por día; antigüedad de 7 días; bind-on-buy.
- **Opciones de tipo de mercado:** (A) solo precio fijo; (B) precio fijo + subasta inglesa con soft close (**recomendada**); (C) subasta pura.

---

## 5. Matriz de riesgos

| Riesgo                                                      | Prob. | Impacto | Mitigación                                                             | Señal temprana                                                                       |
| ----------------------------------------------------------- | ----- | ------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Pay-to-win indirecto (energía comprada → cajas → plateadas) | Media | Alto    | Tope diario de botellas; comisiones; tope de cajas compradas por squad | Porcentaje de cajas top vendidas por pagadores; correlación entre gasto y rating PvP |
| Inflación de plateadas                                      | Alta  | Medio   | Comisiones y precios de contratos ajustables                           | Relación sinks/faucets < 0,7 sostenida; mediana de saldos en alza                    |
| RMT y lavado                                                | Media | Alto    | Bandas, retención de fondos, bind-on-buy, edad de cuenta               | Ventas al extremo de la banda; pares de cuentas repetidos                            |
| Bots                                                        | Media | Medio   | Límites diarios, 2FA para vender                                       | Cuentas nuevas con producción alta y uniforme                                        |
| Regulación (Brasil, Corea, tiendas)                         | Alta  | Alto    | Tasas publicadas, age-gate, revisión del contrato doble                | Rechazo en la revisión de la tienda; tráfico brasileño menor de edad                 |
| Percepción del jugador                                      | Media | Alto    | Comunicar comisiones; sin ventajas de pago en el mercado               | Reseñas que mencionen «pay to win»                                                   |

---

## 6. Plan de validación

- **Antes de construir:** simulación por agentes (perfiles gratis casual, gratis activo, delfín y ballena; bot) durante 12 semanas, con las tablas de B5 y los parámetros de la sección 4. Revisar el Gini de plateadas, el tiempo hasta la destacada del jugador gratis activo (meta: 100 % dentro del banner) y la relación sinks/faucets (meta: 0,8–1,0).
- **Primera temporada, éxito:** al menos el 90 % de los jugadores gratis activos consigue la destacada; mediana de precios estable (±25 %); fraude detectado < 1 % de las operaciones.
- **Fracaso:** correlación fuerte entre gasto y ranking de liga; inflación del índice de precios > 50 % por temporada.

---

## 7. Lo que no encontré o quedó sin confirmar

- Valores primarios de TP en Umamusume, Resin en Genshin, Sanity en Arknights y AP en FGO; impacto de la energía en la retención.
- Informes del economista Eyjólfur Guðmundsson y GDC talks sobre economía: no los consulté directamente.
- Comisiones de la casa de subastas de WoW, de Diablo III y de Lost Ark.
- Normativa en Argentina, México y el resto de Latinoamérica (salvo Brasil).
- Etiquetas de PEGI y ESRB, texto vigente de Apple sobre transferencia de moneda virtual, título formal de la guía de Ukie.
- Datos de ARPPU y ARPDAU de juegos solo cosméticos; estudios sobre efecto dotación en ítems consumibles; precedentes de préstamo con renta en guilds.

## Nota sobre fuentes

Cada dato lleva en el texto el nombre de su fuente, su fecha y su tipo ([OFICIAL], [COMUNIDAD], [ACADÉMICO], [REGULADOR]). Lo que no pude verificar está marcado como [SIN DATOS].
