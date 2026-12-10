/* Textos en espanol e ingles, y traduccion de condiciones de activacion y de evolucion.
   Los nombres y descripciones de habilidades vienen del juego en ingles en ambos idiomas. */
(function (root) {
  'use strict';

  const UI = {
    es: {
      simTitle: 'Simulación de carreras', simRaces: 'Carreras', simRivals: 'Rivales', simNormal: 'Normales', simStrong: 'Fuertes', simVeryStrong: 'Muy fuertes',
      cmpStars: 'Estrellas', ratingParts: (stats, unique, skills) => `Calculado: stats ${stats} + única ${unique} + habilidades ${skills}`,
      ratingReal: (real, calc) => `Del juego: ${real} · calculado aquí: ${calc}`, ratingMissing: n => `faltan valores de ${n} habilidades`,
      teamTitle: 'Mi equipo en el juego', teamHint: 'Pincha un puesto para elegir quién va ahí. Para comparar o editar, arrástrala abajo o usa ↓A / ↓B; para reemplazar un puesto, arrastra A o B hasta él.',
      teamByHand: 'A mano', teamByHandHint: 'Elige una uma: queda en el puesto y baja a A para que le pongas stats y habilidades.', teamFromSide: (side, name) => `Traer la de ${side}: ${name}`,
      teamManual: 'a mano', teamNoStats: 'a mano · faltan stats', teamCreated: where => `Completa sus datos en A y pulsa «Guardar en ${where}».`,
      teamDragUp: 'Arrástrala a un puesto de tu equipo para guardarla ahí', teamReplace: (name, where) => `${name} (${where}) está hecha a mano y se perderá. ¿Reemplazarla?`,
      aceShort: 'la que más puntos hace en su pista: conviene ponerla de Ace',
      aceHint: 'Conviene que sea tu Ace: es la que más puntos hace en esta pista según la simulación. El Ace gana un 10 % extra (según GameTora).',
      dTrials: 'una carrera de Team Trials: llena tu equipo en «Comparar»',
      trialsLoad: 'Cargar de Team Trials', trialsLoadHint: 'Elige un archivo de umadump de la carpeta race_replays/team_stadium (TT-….json). Da igual si ganaste o perdiste.',
      trialsWhich: '¿Cuál es tu equipo?', trialsWhichHint: 'El archivo trae también al rival. Elige el tuyo: solo se guarda ese, sin nombres de entrenador.',
      trialsNoName: n => `Equipo ${n}`, trialsReplace: 'Se reemplazará tu equipo de «Comparar», incluidas las umas que hiciste a mano. ¿Continuar?',
      trialsLoaded: n => `Equipo cargado: ${n} umas.`, trialsEmpty: 'Ese archivo no trae umas que se puedan leer.',
      teamFromTrials: 'de Team Trials', cmpSrcTrials: 'De Team Trials',
      flagStep: 'Porcentaje bajo el que avisa', flagUnder: 'se activa en menos del', flagOfRaces: 'de las carreras',
      flagEstimate: 'Porcentajes estimados con la simulación.',
      flagDisclaimer: n => `Los porcentajes son una estimación: salen de ${n} carreras simuladas contra rivales inventados y no representan lo que va a pasar en el juego.`,
      flagNever: 'Nunca se activa en esta pista o estilo (conviene cambiarla):', flagRare: n => `Se activa poco (menos del ${n} % de las carreras, o por su posición):`,
      flagNeverShort: 'nunca se activa ahí', flagRareShort: 'se activa poco', flagHover: 'Pasa el mouse por encima para ver cuáles.',
      flagAnalyze: 'Los porcentajes salen con «Analizar equipo».', flagUnique: 'única', flagWeather: 'depende del clima (la simulación corre siempre con sol)',
      teamSend: side => `Comparar como ${side}`, teamRemove: 'Quitar del equipo', teamTaken: where => `Ya está en ${where}`, teamHere: 'Es la de este puesto',
      teamLoad: 'Mis datos', cmpDropHere: 'Arrastra aquí una uma de tu equipo, o elige una.', teamNoData: 'Para elegir tus entrenadas, cárgalas en «Mis datos». También puedes crearlas a mano.',
      teamNoVet: 'ya no está en tus datos', teamAnalyze: 'Analizar equipo', teamDone: 'Equipo analizado', teamPts: n => `${n} pts est.`,
      teamDetail: (skills, place, average, count) => `Habilidades ${skills} + puesto ${place}\nPuesto promedio ${average} · ${count} habilidades por carrera`,
      teamShort: (average, count) => `puesto ${average} · ${count} hab.`, teamTop: n => `Ver el top del 1 al ${n}`, teamPending: n => `Faltan ${n} por analizar.`,
      teamNote: n => `El orden es por puntos estimados: habilidades que se activan más puesto de llegada, con tus umas de cada pista corriendo juntas (${n} carreras por pista). Sin bonos de equipo, de tiempo ni de Ace, así que no es el puntaje de Team Trials. En rojo, las 3 más bajas.`,
      simRivalsHelp: 'Cambian las stats de las umas inventadas con habilidades: los 3 rivales y las compañeras que falten (las de tu equipo corren tal cual).\n• Normales: la base.\n• Fuertes: un 8 % más en todas sus stats.\n• Muy fuertes: un 15 % más.\nNo cambian sus habilidades, las 6 de relleno ni las pistas. Se nota sobre todo en el puesto y en las habilidades que dependen de la posición.',
      simRun: 'Simular', simRunning: p => `Simulando… ${p} %`, simNeedStats: 'Faltan stats en alguna de las dos builds.',
      simBoth: 'En las dos', simOnly: side => `Solo en ${side}`,
      simPlace: 'En el lugar de', simEmpty: 'puesto vacío', simNoTeam: 'Sin mi equipo',
      simTeamPts: 'Puntos estimados del equipo por carrera', simUmaPts: 'Puntos estimados por carrera',
      simWith: names => `Corren junto a ${names}, de tu equipo.`, simAlone: 'Sin tu equipo: las compañeras son inventadas y se cuenta solo la uma comparada.',
      simAvgPlace: 'Puesto promedio', simWins: 'Carreras que gana', simCount: 'Habilidades por carrera',
      simSkillPart: 'Puntos por habilidades', simPlacePart: 'Puntos por puesto', simOthers: 'Puntos de las otras de tu equipo',
      simStale: 'Cambiaste algo después de simular: pulsa Simular otra vez.', simUnknown: names => `El motor no conoce: ${names}`,
      simMissing: 'No se pudo cargar el simulador (simulador/salida/motor.js). Recarga la página e inténtalo de nuevo.', simFailed: e => `La simulación falló: ${e}`,
      simNote: (n, v) => `A y B corren las mismas ${n} carreras, en pistas variadas de esta distancia, con las mismas compañeras y contra rivales inventados. Los puntos son las habilidades que se activan más el puesto de llegada (tabla de GameTora), sin bonos de equipo, de tiempo ni de Ace. Es una estimación: no representa lo que va a pasar en el juego ni es el puntaje oficial. Motor: kachi-dev/uma-race-simulator (${v}).`,
      viewInherit: 'Herencia', inhTitle: 'Árbol de herencia', inhIntro: 'Elige la rosa que quieres en cada casilla y al lado salen tus entrenadas que cumplen.',
      inhReset: 'Vaciar árbol', inhConfirm: '¿Vaciar el árbol?', inhStart: 'Empieza por el objetivo: la uma que quieres entrenar.',
      inhTarget: 'Objetivo', inhParent: n => `Padre ${n}`, inhGrand: (p, n) => `Abuelo ${n} del padre ${p}`, inhGrandShort: n => `Abuelo ${n}`, inhGreat: 'Padre suyo',
      inhVet: 'tu entrenada', inhPlanned: 'por entrenar', inhWithVet: 'viene con el padre',
      inhChoose: 'Elegir', inhWantPink: 'Rosa', inhHave: n => `Tienes ${n} así`, inhTrain: 'No tienes: hay que entrenarlo',
      inhNoneTrain: 'No tienes ninguna entrenada así: vas a tener que entrenarla.', inhAskHint: 'Para filtrar, elige una rosa en las casillas del árbol.', inhNoPink: 'Quitar rosas pedidas',
      inhG1: (a, b) => `G1 que puede correr: ${a} de ${b}`, inhMinNote: '(con C o mejor en superficie y distancia)', inhWins: n => `${n} G1 ganadas`, inhAffinity: n => `Afinidad ${n}`,
      inhSummary: 'El objetivo con este árbol', inhLost: n => `G1 que no puede correr (${n})`, inhAll: 'Puede correr todas.', inhSkills: n => `Habilidades que puede heredar (${n}, de la lista en uso)`,
      inhFor: where => `Elegir: ${where}`, inhLocked: 'Este abuelo ya viene con la entrenada que pusiste de padre. Para cambiarlo, cambia ese padre.',
      inhMyVets: 'Mis entrenadas', inhPlanTab: 'Uma por entrenar', inhSkillsOf: 'Habilidades que buscas',
      inhNoStyle: 'Sin estilo', inhNoTrack: 'Sin distancia', inhFound: n => `${n} entrenadas`, inhDeltaAff: n => `afinidad ${n}`, inhDeltaParentAff: n => `al entrenar ese padre ${n}`,
      inhHits: (n, s) => `${n} habilidades · ${s}★`, inhWithParents: n => `${n} contando a sus padres`,
      inhSort: { best: 'Lo mejor en conjunto', skills: 'Habilidades', g1: 'G1 ganadas', affinity: 'Afinidad' },
      viewTeams: 'Equipos', viewCompare: 'Comparar', compareBtn: 'Comparar',
      cmpTrack: 'Pista', cmpChoose: 'Elegir build', cmpChange: 'Cambiar', cmpClear: 'Quitar', cmpSearch: 'Buscar…', cmpStyle: 'Estilo',
      cmpFromTrained: 'Mis entrenadas', cmpFromTeams: 'Mis equipos (plan)', cmpFromUma: 'Cualquier uma', cmpWanted: n => `${n} habilidades pedidas`,
      cmpSrcVet: (id, pts) => `Entrenada #${id}${pts ? ` · ${pts} pts` : ''}`, cmpSrcEdited: id => `Teórica, copiada de la entrenada #${id}`, cmpSrcPlan: 'Teórica, de tu plan', cmpSrcManual: 'Teórica',
      cmpCopyAll: other => `Copiar todo a ${other}`, cmpCopyStats: other => `Copiar stats y aptitudes a ${other}`, cmpPut: where => `Guardar en ${where}`, cmpPlaced: where => `Guardada en ${where}.`,
      cmpAddSkill: '+ Habilidad', cmpNoSkills: 'Sin habilidades.', cmpLevel: 'Nivel', cmpNone: 'Elige las dos builds para compararlas.',
      cmpExcluded: name => `Choca con ${name}`, cmpIncluded: name => `Ya la incluye ${name}`,
      cmpDimSkills: 'habilidades', cmpDimStats: 'stats', cmpDimApt: 'aptitudes',
      cmpVerdictA: l => `A debería ser mejor: no pierde en nada y gana en ${l}.`, cmpVerdictB: l => `B debería ser mejor: no pierde en nada y gana en ${l}.`,
      cmpVerdictSame: 'Sin diferencias en lo que se puede calcular sin simular.', cmpVerdictUnclear: 'No está claro sin simular la carrera.',
      cmpWins: (side, l) => `${side} gana en ${l}.`, cmpMixed: l => `Repartido en ${l}.`,
      cmpNoStats: 'Faltan stats para dar un veredicto.', cmpBySkills: (side, n) => `Solo por habilidades, ${side} suma ${n} puntos más.`, cmpSkillsEqual: 'Por habilidades suman casi lo mismo.',
      cmpUnique: 'Única', cmpGold: n => `Doradas (${n} c/u)`, cmpWhite: n => `Blancas (${n} c/u)`,
      cmpSkillPoints: 'Puntos por habilidades', cmpStatsTitle: 'Stats', cmpSkillsOf: n => `Habilidades (${n})`,
      cmpScoreExpected: 'Puntos esperados por habilidades', cmpScoreMax: 'Puntos por habilidades si todo activa', cmpTie: 'Iguales',
      cmpUnder: (max, p) => `${max} si todo activa · Wit ${p} %`, cmpUnderNoWit: max => `${max} si todo activa`,
      cmpLegend: 'En color, las habilidades que solo tiene ese lado; en gris, las que tienen los dos; tachadas, las que no activan aquí.',
      cmpNote: 'Es un cálculo rápido, no una simulación: no cuenta el puesto final, si la condición se da durante la carrera ni los bonus de equipo. Los puntos por habilidad son los que usa UMA Legacy, no un dato oficial. En carrera, lo que cada stat pasa de 1200 rinde la mitad.',
      welcomeTitle: 'Te damos la bienvenida a Uma Team Builder',
      welcomeIntro: 'Un planificador para los Team Trials de Uma Musume: decide qué umas llevarás a cada pista, con qué cartas y qué habilidades puedes conseguir.',
      welcomeSteps: [
        ['Equipos:', 'elige 3 umas por pista: Sprint, Mile, Medium, Long y Dirt.'],
        ['Cartas:', 'arma un deck de 6 cartas de apoyo para cada uma.'],
        ['Habilidades:', 'elige las que quieres y mira cuáles te dan la uma, su deck o el escenario.'],
        ['Herencia:', 'mira cuáles deberías conseguir a través de los padres, con sugerencias entre tus umas entrenadas.'],
      ],
      welcomeNote: 'Todo se guarda en tu navegador. Cargar los datos de tu cuenta es opcional (botón «Mis datos»). Puedes cambiar el idioma cuando quieras con ES / EN, arriba.',
      welcomeStart: 'Empezar',
      welcomeNew: v => `Novedad de la versión ${v}: la pestaña «Herencia», para armar el árbol de padres y abuelos con tus entrenadas y las rosas que quieres.`,
      guideOpen: '¿Cómo funciona?', guideTitle: 'La pestaña Comparar', guideClose: 'Entendido',
      guideIntro: 'Planificaste, entrenaste y ahora quieres saber si la nueva es mejor que la que tienes puesta. Aquí se hace eso.',
      guideSteps: [
        ['Tu equipo:', 'arriba van las 15 umas que usas en el juego. Lo más rápido es «Cargar de Team Trials» con un archivo de umadump de cualquier carrera; también puedes pinchar cada puesto para elegirlas entre tus entrenadas o crearlas a mano.'],
        ['Rating y avisos:', 'cada puesto muestra su nota. ✕ marca habilidades que ahí nunca se activan y ⚠ las que probablemente se activen poco.'],
        ['Comparar dos:', 'arrastra una uma a A y otra a B (o usa ↓A / ↓B) para ver sus habilidades, stats y aptitudes lado a lado.'],
        ['Guardar:', 'para poner una en tu equipo, arrastra A o B sobre su puesto (o pincha el puesto y elige la de A o la de B).'],
      ],
      guideSim: ['Simular:', '«Analizar equipo» y «Simular» corren carreras para estimar activaciones y puntos, señalar la más floja y sugerir el Ace.'],
      guideNote: 'Todo se calcula en tu navegador; tus datos no se envían a ningún sitio.',
      teamsTitle: 'Equipos', slotTitle: 'Uma seleccionada', scenario: 'Escenario', noScenario: 'Sin escenario',
      showUpcomingCards: 'Mostrar cartas que aún no salen', showUpcomingUmas: 'Mostrar umas que aún no salen',
      notYet: 'aún no sale', expected: d => `Previsto para el ${d}`, buyWord: 'Compra', evoWord: 'Evo', goldWord: 'Dorada', useEvo: 'Quiero la evo', keepGold: 'Dejar solo la dorada',
      evoFit: 'Hecha para tu estilo/distancia', evoOk: 'Activa aquí', evoDepends: 'Depende de la pista', evoNo: 'No encaja aquí',
      evoReqStyle: s => `Un requisito pide jugar como ${s}`, excludedBy: n => `No se puede junto a ${n}`,
      missingRec: 'Recomendadas que te faltan (por herencia)', availableRec: 'Recomendadas que puedes conseguir', others: 'Las demás',
      showAll: 'Mostrar también las doradas que no puedes conseguir', hiddenCount: n => `${n} doradas ocultas`,
      cardsToAdd: 'Cartas que te podrían servir', givesWanted: 'Que quieres', givesRec: 'Recomendadas', whereCard: '¿En qué hueco?', notOwnedBorrow: 'No la tienes: úsala como prestada.',
      goldSection: 'Doradas', whiteSection: 'Blancas', addCardLabel: 'Añadir carta:', needDeck: 'No la da tu deck', upgrades: 'Mejoras ◎', goldNeedDeck: n => `Necesitas conseguir ${n}`,
      seekS: 'Buscar rosas aunque ya tenga A (para S)', blueFilter: 'Azules', blueAll: 'Sin filtro', blueSame: '9★ de un mismo atributo', blueAny: '9★ sumando atributos',
      noFilter: 'Ninguna entrenada cumple los filtros.', sortBy: 'Ordenar por', sortSkills: 'Skills y chispas', sortAffinity: 'Afinidad',
      greenRequired: 'Verde obligatoria', greenNone: 'Ninguna', greenWhere: 'En', greenAny: 'Padre o abuelo', greenMain: 'Padre principal', greenGrand: 'Abuelo', withThis: 'Con este:', whiteCount: (a, b, c) => `Blancas: ${a} que faltan · ${b} con descuento · ${c} generales`,
      aptNote: 'La aptitud mostrada es la del inicio de carrera (tope A); la S solo sale por los eventos de inspiración.',
      lists: 'Recomendadas', listsTitle: 'Mis habilidades recomendadas', listDefault: 'Del proyecto', listMine: 'Mis recomendadas', listMyRec: 'Mis recomendadas', listAsWhite: n => `se guarda como «${n}»`, listAutoCopy: n => `Se creó tu copia «${n}»; la del proyecto no cambia.`, listActive: 'Lista en uso',
      listIntro: 'Las recomendaciones salen de la lista en uso. Elige un grupo y busca habilidades: clic en una para ver sus condiciones, «+» para añadirla. Se guardan solas en este navegador. También puedes añadirlas desde la ficha de cualquier habilidad.',
      listName: 'Nombre', listNew: 'Nueva lista vacía', listDup: 'Duplicar', listRename: 'Renombrar', listDelete: 'Eliminar', listExport: 'Exportar .json', listImport: 'Importar .json',
      listProject: 'Estás usando la lista del proyecto. Al primer cambio se crea una copia tuya; o empieza desde cero con «Nueva lista vacía».', listSection: 'Grupo', listGeneral: 'Generales', listCombo: 'Estilo + pista', coveredHidden: n => `Ocultas porque ya entran por Generales, el estilo o la pista: ${n}.`, inGeneral: 'Ya está en Generales: vale para todos los grupos.',
      listInList: 'En este grupo', listSearch: 'Buscar habilidad para añadir', listEmpty: 'Vacío', listNoMatch: 'Sin resultados', listCount: n => `${n} en total`,
      listImported: n => `Listas importadas: ${n}`, listBad: 'Ese archivo no es una lista válida', listDeleted: name => `Lista «${name}» eliminada`, listConfirmDelete: name => `¿Eliminar la lista «${name}»?`,
      listNote: 'Solo se pueden añadir habilidades que se heredan (con chispa blanca). Las listas se guardan en este navegador; para llevarlas a otro, exporta el archivo.',
      aptTitle: 'Aptitudes al empezar la carrera', aptGold: 'En dorado: ya están en A y podrían llegar a S por eventos', aptUsed: 'Las marcadas con un punto son las que usa este puesto', chipHint: 'Doble clic: dejar solo ese filtro; otra vez, todos',
      stuckGold: 'No puedes conseguir esta dorada con tu uma, deck ni escenario.', nStuck: n => `${n} dorada(s) imposible(s)`,
      countGeneral: 'Contar las habilidades generales', yourPick: 'Tu elección', parent1: 'Padre 1', parent2: 'Padre 2', choose: 'Elegir', saveParents: 'Guardar padres',
      chooseFirst: 'Elige una entrenada de la lista', chooseSecond: 'Elige la segunda, o pídela prestada en', bestPartners: n => `Mejores parejas para ${n}`,
      removeOne: 'Quita uno de los dos para ver otras opciones.', pairApt: (a, b) => `Aptitudes ${a}/${b}`, pairGeneral: (a, b) => `Generales ${a}/${b}`, generalOf: n => `Generales: ${n}`,
      image: 'Imagen', imageTitle: 'Imagen de los equipos', imageCopy: 'Copiar imagen', imageCopied: 'Imagen copiada: pégala donde quieras.', imageNoCopy: 'No se pudo copiar. Haz clic derecho en la imagen y elige «Copiar imagen».', imageDrawing: 'Dibujando…', imageEmpty: 'Todavía no hay umas en los equipos.',
      parentsTitle: 'Padres', findParents: 'Recomendar padres', changeParents: 'Cambiar padres', dropParents: 'Quitar padres',
      targetNeed: 'Te faltan:', targetDiscount: 'Ya las tienes (la chispa suma descuento):', targetPink: 'Aptitudes a subir:', blueStat: 'Priorizar chispa azul',
      bestPairs: 'Mejores parejas entre tus entrenadas', bestSingles: 'Mejores padres sueltos', singlesNote: 'Útil si el otro padre lo pides prestado en',
      pin: 'Fijar', unpin: 'Soltar', noPairs: 'No hay dos entrenadas compatibles.', plannerNoSkills: 'Añade primero las habilidades que quieres: el recomendador se basa en ellas.',
      pairAffinity: n => `Afinidad ${n}`, pairNeed: (a, b) => `Faltantes ${a}/${b}`, pairDiscount: (a, b) => `Descuentos ${a}/${b}`, vetAffinity: n => `Afinidad ${n}`, sharedG1: n => `${n} G1 compartidas`,
      plannerNote: 'La afinidad es la base entre personajes; no suma el bono por G1 compartidas, así que la real puede ser mayor. Una chispa da la pista con probabilidad, no está garantizada.',
      myData: 'Mis datos', close: 'Cerrar', back: '← Volver', search: 'Buscar...',
      estimated: 'estimado', isNew: 'nuevo',
      uma: 'Uma', umaN: n => `Uma ${n}`, noStyle: 'Sin estilo', pickUma: 'Elegir uma', changeUma: 'Cambiar uma', clear: 'Vaciar',
      potential: 'Potencial', compare: 'Entrenada', trainedTitle: 'Entrenada',
      pickAll: 'Todas las umas', pickVets: n => `Mis entrenadas (${n})`, aptOnly: track => `Solo aptas (A o S) para ${track}`,
      rosterCount: (n, total) => `Entrenadas en el tablero: ${n}/15 · rating total ${total}`, fillTeams: n => `Rellenar huecos con mis entrenadas (${n})`,
      filled: n => (n === 1 ? '1 hueco rellenado.' : `${n} huecos rellenados.`), filledWeak: n => `${n} con alguna aptitud por debajo de A.`, filledNone: 'No hay entrenadas disponibles sin repetir personaje.',
      reloadVets: 'Vuelve a cargar trained_chara_data.json en «Mis datos» para ver las aptitudes y niveles de tus entrenadas.', statBonus: 'Bonus de stats', noBonus: 'sin bonus',
      weakApt: l => `Aptitud baja en ${l}: conviene heredar chispas rosas.`,
      unique: 'Única', innate: 'Innatas', potentialSkills: 'Potencial', evolutions: 'Evoluciones',
      evolvesTo: 'Evoluciona a', evolveNeeds: 'Requisitos', or: 'o',
      evoNote: n => `Las evoluciones ya están en el archivo del juego Global; llegan con ${n}. Los requisitos son los de la versión japonesa.`,
      nSkills: n => `${n} skills`, nInherit: n => `${n} herencia`, nBad: n => `${n} sin fuente`, nNotOwned: n => `${n} sin tener`, nNoActivate: n => `${n} no activan`, moveWarn: (uma, track, n, names) => `${uma} en ${track}: ${n} ${n === 1 ? 'habilidad no se activa' : 'habilidades no se activan'} (${names})`,
      card: n => `Carta ${n}`, borrowed: 'Prestada', borrowedCard: 'Carta prestada', notOwned: 'no la tienes', removeCard: 'Quitar carta',
      copyDeck: 'Copiar deck', pasteDeck: 'Pegar deck', saveDeck: 'Guardar deck', myDecks: n => `Mis decks (${n})`, clearDeck: 'Vaciar deck',
      deckCopied: 'Deck copiado. Elige otra uma y pulsa «Pegar deck».', deckPasted: 'Deck pegado.', emptyDeck: 'El deck está vacío.',
      skippedCards: l => `No se pegó ${l}: mismo personaje que la uma o repetido.`,
      deckName: 'Nombre del deck', save: 'Guardar', apply: 'Usar', rename: 'Renombrar', remove: 'Borrar', noDecks: 'Todavía no has guardado ningún deck.',
      deckSaved: n => `Deck «${n}» guardado.`, confirmDelete: n => `¿Borrar el deck «${n}»?`,
      use: 'Usar', wanted: 'Habilidades que quiero', addSkill: '+ Buscar habilidad', wantedEmpty: 'Añade habilidades desde las recomendadas o con el buscador.',
      spNote: 'SP base sin descuentos por nivel de hint; las doradas incluyen la blanca previa.', add: 'Añadir', removeShort: 'Quitar', auto: 'Automática',
      recommended: 'Recomendadas para comprar', recNote: 'Salen de las innatas, el potencial, los eventos, tu deck y el escenario; se ocultan las que nunca se activarían con la distancia, la superficie y el estilo de este puesto.',
      addTop: 'Añadir las 8 primeras', recEmpty: 'Completa el deck y elige un estilo.',
      inheritTitle: 'Herencia y faltantes', allCovered: 'Todo lo que quieres está cubierto por tu uma o tu deck.',
      coverCards: 'Cartas que cubrirían faltantes', youHave: lb => `tienes LB${lb}`,
      parents: 'Padres entre tus entrenadas', loadVets: 'Carga trained_chara_data.json en «Mis datos» y verás cuáles de tus umas tienen esas chispas.',
      noParents: 'Ninguna de tus entrenadas tiene esas chispas. Busca un padre prestado en uma.moe.',
      affinity: (a, c, t) => `Afinidad base ${a} · cubre ${c}/${t}`, parentWho: 'padre', grandWho: 'abuelo', pts: 'pts',
      sparkNote: 'La chispa blanca da la pista con probabilidad; no está garantizada. La afinidad no incluye el bono por G1 compartidas.',
      hasAlready: '✓ tu entrenada ya la tiene',
      st: { ok: 'Segura', chance: 'Por hint / evento', locked: 'Falta potencial', inherit: 'Llevar por HERENCIA', inheritWhite: 'Dorada: solo hereda la blanca', whiteOnly: 'Solo tienes la blanca', scenario: 'Solo por escenario', none: 'No disponible' },
      noteInheritUnique: l => `No está en tu uma ni en tu deck. Hereda la chispa verde de ${l}.`,
      noteInherit: 'No está en tu uma ni en tu deck. Necesitas padres/abuelos con su chispa blanca.',
      noteInheritWhite: w => `La dorada no se hereda. Por herencia solo llevas «${w}»; para la dorada usa una carta o uma que la dé.`,
      noteWhiteOnly: w => `Tu uma o tu deck dan «${w}», pero no la dorada. Cambia una carta para conseguirla.`,
      noteScenario: l => `Se consigue en: ${l}.`, noteNone: 'No la da tu uma ni tu deck, y no existe como chispa heredable.',
      src: { unique: 'Única propia', innate: 'Innata', umaEvent: 'Evento de la uma', awake: n => `Potencial ${n}`, awakeLocked: n => `Potencial ${n} (aún no)`, cardEvent: n => `Evento: ${n}`, cardHint: n => `Hint: ${n}`, scenario: n => `Escenario: ${n}`, via: n => ` vía ${n}` },
      why: { group: 'Grupo recomendado', gold: 'Dorada', style: 'Tu estilo', distance: 'Tu distancia', dirt: 'Dirt', accel: 'Aceleración', recovery: 'Recuperación', speed: 'Velocidad', passive: 'Pasiva', depends: 'Depende de la pista', evolves: 'Evoluciona', scenario: 'Del escenario' },
      noActivate: 'No activa en esta carrera', noActivateNeeds: l => `No activa: pide ${l}`, and: ' y ', needsBack: 'Pide ir en la mitad trasera (Late/End)', needsFront: 'Pide ir adelante (Front/Pace)',
      dupCard: (w, n) => `${w}: no puedes usar una carta de ${n} entrenando a ${n}.`, dupDeck: (w, n) => `${w}: el deck repite personaje (${n}).`, dupChar: l => `Personaje repetido: ${l}.`,
      onlyMine: 'Solo las mías', alreadyUsed: 'ya está en el equipo', charUsed: 'personaje ya usado', gives: (n, l) => `Da ${n}: ${l}`, searchSkillHint: 'Se puede buscar por nombre de habilidad.',
      noResults: 'Sin resultados.', owned: 'La tienes (clic para quitar)', markOwned: 'Marcar que la tienes', showing: (a, b) => `Mostrando ${a} de ${b}; escribe para filtrar.`,
      addSkills: 'Añadir habilidades', onlyActive: n => `Solo las que se pueden activar en ${n}`, onlyActiveHint: 'Oculta las que piden otra distancia, superficie o estilo: con este puesto nunca se activarían.', ownOf: n => `Exclusivas de ${n}`, offHere: 'No se activan en este grupo', added: 'Añadida', includedIn: n => `Incluida en ${n}`, inherited: 'heredada', addToUma: 'Añadir a la uma seleccionada',
      filterRarity: 'Rareza', filterType: 'Tipo',
      inhOwn: 'Es la única de su uma. Otra uma puede llevarla como habilidad heredada (búscala con la marca «heredada»).',
      inhNone: 'No se puede heredar.', inhGreen: l => `Chispa verde de ${l}.`, inhWhite: 'Se hereda como chispa blanca.', inhGold: w => `La dorada no se hereda; solo la blanca «${w}».`,
      inhEvo: n => `Es una evolución de «${n}»: no se compra ni se hereda.`,
      inheritance: 'Herencia', scenarios: 'Escenarios', conditions: 'Condiciones de activación', effects: 'Efectos', precondition: 'Condición previa', condition: 'Condición',
      alternative: n => `Alternativa ${n}`, duration: s => `Duración base ${s} s (escala con el largo de la carrera)`, rawCode: 'código',
      cardsGiving: n => `Cartas que la dan (${n})`, umasGiving: n => `Umas que la tienen (${n})`, none: 'Ninguna.', event: 'evento', youOwnIt: 'la tienes',
      scenarioSkills: (n, c) => `Habilidades de ${n} (${c})`, scenarioEmpty: 'Los datos no listan habilidades para este escenario.', scenarioHint: 'Clic en una habilidad para ver condiciones o añadirla.',
      dataIntro: 'Carga los archivos que genera umadump. Se procesan en tu navegador y no se envían a ningún sitio; solo se guardan cartas, umas, chispas y skills (no tu ID de entrenador).',
      drop: 'Arrastra aquí o elige archivos', dCards: 'cartas', dUmas: 'umas', dVets: 'entrenadas (equipos y padres)',
      deleteData: 'Borrar mis datos', confirmData: '¿Borrar las cartas, umas y entrenadas cargadas en este navegador?',
      loadedFiles: l => `Cargado: ${l}`, badFormat: n => `${n}: formato no reconocido`, badJson: n => `${n}: no es un JSON válido`, nCards: n => `${n} cartas`, nUmas: n => `${n} umas`, nVets: n => `${n} entrenadas`,
      storageFail: 'El navegador no dejó guardar; los cambios se perderán al cerrar.',
      backupTitle: 'Tus equipos, decks y listas', backupIntro: 'Se guardan en este navegador. Descarga un archivo para tener copia o llevarlos a otro, y cárgalo aquí.',
      gameTitle: 'Tu cuenta del juego (opcional)', download: 'Descargar copia (.json)', upload: 'Cargar copia', teamsLoaded: 'Copia cargada', notTeams: 'Ese archivo no es de esta herramienta',
      borrowedTag: 'prestada',
      foot: (d, v) => `Datos del ${d} (juego ${v})`, sources: 'Fuentes', fan: 'Proyecto de fans, sin relación con Cygames.',
    },
    en: {
      simTitle: 'Race simulation', simRaces: 'Races', simRivals: 'Rivals', simNormal: 'Normal', simStrong: 'Strong', simVeryStrong: 'Very strong',
      cmpStars: 'Stars', ratingParts: (stats, unique, skills) => `Calculated: stats ${stats} + unique ${unique} + skills ${skills}`,
      ratingReal: (real, calc) => `From the game: ${real} · calculated here: ${calc}`, ratingMissing: n => `${n} skills have no value yet`,
      teamTitle: 'My team in game', teamHint: 'Click a slot to choose who goes there. To compare or edit, drag it down or use ↓A / ↓B; to replace a slot, drag A or B onto it.',
      teamByHand: 'By hand', teamByHandHint: 'Pick an uma: it goes into the slot and down to A so you can enter its stats and skills.', teamFromSide: (side, name) => `Use the one in ${side}: ${name}`,
      teamManual: 'by hand', teamNoStats: 'by hand · stats missing', teamCreated: where => `Fill it in on A and press “Save to ${where}”.`,
      teamDragUp: 'Drag it onto a slot of your team to save it there', teamReplace: (name, where) => `${name} (${where}) was typed by hand and will be lost. Replace it?`,
      aceShort: 'scores the most on its track: worth making it your Ace',
      aceHint: 'Worth making it your Ace: it scores the most on this track in the simulation. The Ace earns 10% extra (per GameTora).',
      dTrials: 'one Team Trials race: fills your team in “Compare”',
      trialsLoad: 'Load from Team Trials', trialsLoadHint: 'Pick a umadump file from the race_replays/team_stadium folder (TT-….json). Winning or losing does not matter.',
      trialsWhich: 'Which team is yours?', trialsWhichHint: 'The file also includes your opponent. Pick yours: only that one is saved, without trainer names.',
      trialsNoName: n => `Team ${n}`, trialsReplace: 'Your “Compare” team will be replaced, including the umas you made by hand. Continue?',
      trialsLoaded: n => `Team loaded: ${n} umas.`, trialsEmpty: 'That file has no umas that can be read.',
      teamFromTrials: 'from Team Trials', cmpSrcTrials: 'From Team Trials',
      flagStep: 'Warn below this percentage', flagUnder: 'activates in under', flagOfRaces: 'of races',
      flagEstimate: 'Percentages estimated by the simulation.',
      flagDisclaimer: n => `Percentages are an estimate: they come from ${n} simulated races against made-up rivals and do not represent what will happen in the game.`,
      flagNever: 'Never activates on this track or style (worth changing):', flagRare: n => `Activates rarely (under ${n} % of races, or because of its position):`,
      flagNeverShort: 'never activates there', flagRareShort: 'activates rarely', flagHover: 'Hover to see which ones.',
      flagAnalyze: 'Percentages appear after “Analyse team”.', flagUnique: 'unique', flagWeather: 'depends on the weather (the simulation is always sunny)',
      teamSend: side => `Compare as ${side}`, teamRemove: 'Remove from team', teamTaken: where => `Already in ${where}`, teamHere: 'The one in this slot',
      teamLoad: 'My data', cmpDropHere: 'Drag an uma from your team here, or choose one.', teamNoData: 'Load your trained umas in “My data” to pick them. You can also create them by hand.',
      teamNoVet: 'no longer in your data', teamAnalyze: 'Analyse team', teamDone: 'Team analysed', teamPts: n => `${n} est. pts`,
      teamDetail: (skills, place, average, count) => `Skills ${skills} + place ${place}\nAverage place ${average} · ${count} skills per race`,
      teamShort: (average, count) => `place ${average} · ${count} skills`, teamTop: n => `See the ranking from 1 to ${n}`, teamPending: n => `${n} still to analyse.`,
      teamNote: n => `Ranked by estimated points: skills that activate plus finishing place, with your umas of each track racing together (${n} races per track). No team, time or ace bonuses, so it is not the Team Trials score. The lowest 3 are in red.`,
      simRivalsHelp: 'Changes the stats of the made-up skilled umas: the 3 opponents and any missing teammates (your own race as they are).\n• Normal: the baseline.\n• Strong: 8% more in all their stats.\n• Very strong: 15% more.\nTheir skills, the 6 filler runners and the courses stay the same. It matters most for finishing place and for skills that depend on position.',
      simRun: 'Simulate', simRunning: p => `Simulating… ${p}%`, simNeedStats: 'One of the builds is missing stats.',
      simBoth: 'In both', simOnly: side => `Only in ${side}`,
      simPlace: 'In place of', simEmpty: 'empty slot', simNoTeam: 'Without my team',
      simTeamPts: 'Estimated team points per race', simUmaPts: 'Estimated points per race',
      simWith: names => `They race with ${names}, from your team.`, simAlone: 'Without your team: teammates are made up and only the compared uma is counted.',
      simAvgPlace: 'Average place', simWins: 'Races won', simCount: 'Skills per race',
      simSkillPart: 'Points from skills', simPlacePart: 'Points from place', simOthers: 'Points of your other teammates',
      simStale: 'Something changed since this run: press Simulate again.', simUnknown: names => `The engine does not know: ${names}`,
      simMissing: 'The simulator could not be loaded (simulador/salida/motor.js). Reload the page and try again.', simFailed: e => `The simulation failed: ${e}`,
      simNote: (n, v) => `A and B run the same ${n} races, on varied courses of this distance, with the same teammates against made-up rivals. Points are the skills that activate plus the finishing place (GameTora's table), without team, time or ace bonuses. It is an estimate: it does not represent what will happen in the game and is not the official score. Engine: kachi-dev/uma-race-simulator (${v}).`,
      viewInherit: 'Inheritance', inhTitle: 'Inheritance tree', inhIntro: 'Pick the pink you want in each box and your matching trained umas show up on the side.',
      inhReset: 'Clear tree', inhConfirm: 'Clear the tree?', inhStart: 'Start with the target: the uma you want to train.',
      inhTarget: 'Target', inhParent: n => `Parent ${n}`, inhGrand: (p, n) => `Grandparent ${n} of parent ${p}`, inhGrandShort: n => `Grandparent ${n}`, inhGreat: 'Their parent',
      inhVet: 'your trained uma', inhPlanned: 'to be trained', inhWithVet: 'comes with the parent',
      inhChoose: 'Choose', inhWantPink: 'Pink', inhHave: n => `You have ${n} like this`, inhTrain: 'You have none: train it',
      inhNoneTrain: 'None of your trained umas matches: you will have to train one.', inhAskHint: 'To filter, pick a pink in the tree boxes.', inhNoPink: 'Remove wanted pinks',
      inhG1: (a, b) => `G1 it can run: ${a} of ${b}`, inhMinNote: '(with C or better on surface and distance)', inhWins: n => `${n} G1 won`, inhAffinity: n => `Affinity ${n}`,
      inhSummary: 'The target with this tree', inhLost: n => `G1 it cannot run (${n})`, inhAll: 'It can run them all.', inhSkills: n => `Skills it can inherit (${n}, from the list in use)`,
      inhFor: where => `Choose: ${where}`, inhLocked: 'This grandparent comes with the trained uma you set as parent. To change it, change that parent.',
      inhMyVets: 'My trained umas', inhPlanTab: 'Uma to train', inhSkillsOf: 'Skills you want',
      inhNoStyle: 'No style', inhNoTrack: 'No distance', inhFound: n => `${n} trained umas`, inhDeltaAff: n => `affinity ${n}`, inhDeltaParentAff: n => `training that parent ${n}`,
      inhHits: (n, s) => `${n} skills · ${s}★`, inhWithParents: n => `${n} counting their parents`,
      inhSort: { best: 'Best overall', skills: 'Skills', g1: 'G1 won', affinity: 'Affinity' },
      viewTeams: 'Teams', viewCompare: 'Compare', compareBtn: 'Compare',
      cmpTrack: 'Track', cmpChoose: 'Choose build', cmpChange: 'Change', cmpClear: 'Remove', cmpSearch: 'Search…', cmpStyle: 'Style',
      cmpFromTrained: 'My trained umas', cmpFromTeams: 'My teams (plan)', cmpFromUma: 'Any uma', cmpWanted: n => `${n} skills wanted`,
      cmpSrcVet: (id, pts) => `Trained #${id}${pts ? ` · ${pts} pts` : ''}`, cmpSrcEdited: id => `Theoretical, copied from trained #${id}`, cmpSrcPlan: 'Theoretical, from your plan', cmpSrcManual: 'Theoretical',
      cmpCopyAll: other => `Copy all to ${other}`, cmpCopyStats: other => `Copy stats and aptitudes to ${other}`, cmpPut: where => `Save to ${where}`, cmpPlaced: where => `Saved to ${where}.`,
      cmpAddSkill: '+ Skill', cmpNoSkills: 'No skills.', cmpLevel: 'Level', cmpNone: 'Choose both builds to compare them.',
      cmpExcluded: name => `Clashes with ${name}`, cmpIncluded: name => `Already in ${name}`,
      cmpDimSkills: 'skills', cmpDimStats: 'stats', cmpDimApt: 'aptitudes',
      cmpVerdictA: l => `A should be better: it loses nowhere and wins on ${l}.`, cmpVerdictB: l => `B should be better: it loses nowhere and wins on ${l}.`,
      cmpVerdictSame: 'No difference in what can be worked out without simulating.', cmpVerdictUnclear: 'Not clear without simulating the race.',
      cmpWins: (side, l) => `${side} wins on ${l}.`, cmpMixed: l => `Split on ${l}.`,
      cmpNoStats: 'Stats are missing, so there is no verdict.', cmpBySkills: (side, n) => `By skills alone, ${side} adds ${n} more points.`, cmpSkillsEqual: 'By skills they add up to about the same.',
      cmpUnique: 'Unique', cmpGold: n => `Golds (${n} each)`, cmpWhite: n => `Whites (${n} each)`,
      cmpSkillPoints: 'Skill points', cmpStatsTitle: 'Stats', cmpSkillsOf: n => `Skills (${n})`,
      cmpScoreExpected: 'Expected points from skills', cmpScoreMax: 'Skill points if everything activates', cmpTie: 'Tied',
      cmpUnder: (max, p) => `${max} if everything activates · Wit ${p}%`, cmpUnderNoWit: max => `${max} if everything activates`,
      cmpLegend: 'Coloured skills are only on that side; grey ones are on both; struck-through ones will not activate here.',
      cmpNote: 'This is a quick calculation, not a simulation: it ignores finishing place, whether the condition happens during the race, and team bonuses. Points per skill are the ones UMA Legacy uses, not official data. In races, whatever a stat has above 1200 counts half.',
      welcomeTitle: 'Welcome to Uma Team Builder',
      welcomeIntro: 'A planner for Uma Musume Team Trials: decide which umas you will bring to each track, with which cards, and which skills you can get.',
      welcomeSteps: [
        ['Teams:', 'pick 3 umas for each track: Sprint, Mile, Medium, Long and Dirt.'],
        ['Cards:', 'build a deck of 6 support cards for each uma.'],
        ['Skills:', 'choose the ones you want and see which ones the uma, its deck or the scenario give you.'],
        ['Inheritance:', 'see which ones you should get through parents, with suggestions among your trained umas.'],
      ],
      welcomeNote: 'Everything is saved in your browser. Loading your account data is optional (“My data” button). You can change the language at any time with ES / EN at the top.',
      welcomeStart: 'Start planning',
      welcomeNew: v => `New in version ${v}: the “Inheritance” tab, to plan parents and grandparents with your trained umas and the pinks you want.`,
      guideOpen: 'How does it work?', guideTitle: 'The Compare tab', guideClose: 'Got it',
      guideIntro: 'You planned, you trained, and now you want to know if the new one is better than the one you are using. That is what this is for.',
      guideSteps: [
        ['Your team:', 'at the top go the 15 umas you use in the game. The fastest way is “Load from Team Trials” with a umadump file from any race; you can also click each slot to pick them among your trained umas or create them by hand.'],
        ['Rating and warnings:', 'each slot shows its rank. ✕ marks skills that never activate there and ⚠ the ones likely to activate rarely.'],
        ['Compare two:', 'drag one uma to A and another to B (or use ↓A / ↓B) to see their skills, stats and aptitudes side by side.'],
        ['Save:', 'to put one in your team, drag A or B onto its slot (or click the slot and pick the one in A or B).'],
      ],
      guideSim: ['Simulate:', '“Analyse team” and “Simulate” run races to estimate activations and points, point out the weakest one and suggest the Ace.'],
      guideNote: 'Everything is calculated in your browser; your data is not sent anywhere.',
      teamsTitle: 'Teams', slotTitle: 'Selected uma', scenario: 'Scenario', noScenario: 'No scenario',
      showUpcomingCards: 'Show cards not released yet', showUpcomingUmas: 'Show umas not released yet',
      notYet: 'not out yet', expected: d => `Expected on ${d}`, buyWord: 'Buy', evoWord: 'Evo', goldWord: 'Gold', useEvo: 'Want the evo', keepGold: 'Keep only the gold',
      evoFit: 'Made for your style/distance', evoOk: 'Activates here', evoDepends: 'Track dependent', evoNo: 'Does not fit here',
      evoReqStyle: s => `One requirement asks to run as ${s}`, excludedBy: n => `Cannot be taken with ${n}`,
      missingRec: 'Recommended you are missing (inherit)', availableRec: 'Recommended you can get', others: 'Everything else',
      showAll: 'Also show golds you cannot get', hiddenCount: n => `${n} golds hidden`,
      cardsToAdd: 'Cards that could help', givesWanted: 'You want', givesRec: 'Recommended', whereCard: 'Which slot?', notOwnedBorrow: 'You do not own it: use it as borrowed.',
      goldSection: 'Gold skills', whiteSection: 'White skills', addCardLabel: 'Add card:', needDeck: 'Your deck does not give it', upgrades: '◎ upgrades', goldNeedDeck: n => `You need a source for ${n}`,
      seekS: 'Look for pinks even at A (for S)', blueFilter: 'Blues', blueAll: 'No filter', blueSame: '9★ in one stat', blueAny: '9★ across stats',
      noFilter: 'No trained uma passes the filters.', sortBy: 'Sort by', sortSkills: 'Skills and sparks', sortAffinity: 'Affinity',
      greenRequired: 'Required green', greenNone: 'None', greenWhere: 'On', greenAny: 'Parent or grandparent', greenMain: 'Main parent', greenGrand: 'Grandparent', withThis: 'With this one:', whiteCount: (a, b, c) => `Whites: ${a} missing · ${b} discounted · ${c} general`,
      aptNote: 'The aptitude shown is the career start (capped at A); S only comes from inspiration events.',
      lists: 'Recommended', listsTitle: 'My recommended skills', listDefault: 'From the project', listMine: 'My recommended', listMyRec: 'My recommended', listAsWhite: n => `saved as “${n}”`, listAutoCopy: n => `Your own copy “${n}” was created; the project list is unchanged.`, listActive: 'List in use',
      listIntro: 'Recommendations come from the list in use. Pick a group and search: click a skill to see its conditions, “+” to add it. Changes save on their own in this browser. You can also add them from the details of any skill.',
      listName: 'Name', listNew: 'New empty list', listDup: 'Duplicate', listRename: 'Rename', listDelete: 'Delete', listExport: 'Export .json', listImport: 'Import .json',
      listProject: 'You are using the project list. Your first change creates your own copy; or start from scratch with “New empty list”.', listSection: 'Group', listGeneral: 'General', listCombo: 'Style + track', coveredHidden: n => `Hidden because General, the style or the track already covers them: ${n}.`, inGeneral: 'Already in General: it counts for every group.',
      listInList: 'In this group', listSearch: 'Search a skill to add', listEmpty: 'Empty', listNoMatch: 'No results', listCount: n => `${n} in total`,
      listImported: n => `Lists imported: ${n}`, listBad: 'That file is not a valid list', listDeleted: name => `List “${name}” deleted`, listConfirmDelete: name => `Delete the list “${name}”?`,
      listNote: 'Only inheritable skills (with a white spark) can be added. Lists are saved in this browser; to take them elsewhere, export the file.',
      aptTitle: 'Aptitudes at career start', aptGold: 'In gold: already at A, could reach S through events', aptUsed: 'Dotted ones are the aptitudes this slot uses', chipHint: 'Double click: keep only that filter; again, all',
      stuckGold: 'You cannot get this gold with your uma, deck or scenario.', nStuck: n => `${n} impossible gold(s)`,
      countGeneral: 'Count general skills', yourPick: 'Your selection', parent1: 'Parent 1', parent2: 'Parent 2', choose: 'Choose', saveParents: 'Save parents',
      chooseFirst: 'Choose a trained uma from the list', chooseSecond: 'Choose the second, or borrow it on', bestPartners: n => `Best partners for ${n}`,
      removeOne: 'Remove one of the two to see other options.', pairApt: (a, b) => `Aptitudes ${a}/${b}`, pairGeneral: (a, b) => `General ${a}/${b}`, generalOf: n => `General: ${n}`,
      image: 'Image', imageTitle: 'Team image', imageCopy: 'Copy image', imageCopied: 'Image copied: paste it anywhere.', imageNoCopy: 'Could not copy. Right-click the image and choose “Copy image”.', imageDrawing: 'Drawing…', imageEmpty: 'There are no umas in the teams yet.',
      parentsTitle: 'Parents', findParents: 'Recommend parents', changeParents: 'Change parents', dropParents: 'Remove parents',
      targetNeed: 'Missing:', targetDiscount: 'Already available (a spark adds a discount):', targetPink: 'Aptitudes to raise:', blueStat: 'Prioritise blue spark',
      bestPairs: 'Best pairs among your trained umas', bestSingles: 'Best single parents', singlesNote: 'Useful if you borrow the other parent on',
      pin: 'Pin', unpin: 'Unpin', noPairs: 'There are not two compatible trained umas.', plannerNoSkills: 'Add the skills you want first: recommendations are based on them.',
      pairAffinity: n => `Affinity ${n}`, pairNeed: (a, b) => `Missing ${a}/${b}`, pairDiscount: (a, b) => `Discounts ${a}/${b}`, vetAffinity: n => `Affinity ${n}`, sharedG1: n => `${n} shared G1`,
      plannerNote: 'Affinity is the base value between characters; the shared G1 bonus is not added, so the real value may be higher. A spark gives the hint by chance, it is not guaranteed.',
      myData: 'My data', close: 'Close', back: '← Back', search: 'Search...',
      estimated: 'estimated', isNew: 'new',
      uma: 'Uma', umaN: n => `Uma ${n}`, noStyle: 'No style', pickUma: 'Choose uma', changeUma: 'Change uma', clear: 'Clear',
      potential: 'Potential', compare: 'Trained uma', trainedTitle: 'Trained uma',
      pickAll: 'All umas', pickVets: n => `My trained umas (${n})`, aptOnly: track => `Only suited (A or S) for ${track}`,
      rosterCount: (n, total) => `Trained umas on the board: ${n}/15 · total rating ${total}`, fillTeams: n => `Fill empty slots with my trained umas (${n})`,
      filled: n => (n === 1 ? '1 slot filled.' : `${n} slots filled.`), filledWeak: n => `${n} with some aptitude below A.`, filledNone: 'No trained umas left without repeating a character.',
      reloadVets: 'Load trained_chara_data.json again in "My data" to see the aptitudes and skill levels of your trained umas.', statBonus: 'Stat bonus', noBonus: 'no bonus',
      weakApt: l => `Low aptitude in ${l}: consider inheriting pink sparks.`,
      unique: 'Unique', innate: 'Innate', potentialSkills: 'Potential', evolutions: 'Evolutions',
      evolvesTo: 'Evolves into', evolveNeeds: 'Requirements', or: 'or',
      evoNote: n => `Evolved skills are already in the Global game file; they arrive with ${n}. Requirements are taken from the Japanese version.`,
      nSkills: n => `${n} skills`, nInherit: n => `${n} to inherit`, nBad: n => `${n} unsourced`, nNotOwned: n => `${n} not owned`, nNoActivate: n => `${n} won't activate`, moveWarn: (uma, track, n, names) => `${uma} in ${track}: ${n} ${n === 1 ? 'skill does not activate' : 'skills do not activate'} (${names})`,
      card: n => `Card ${n}`, borrowed: 'Borrowed', borrowedCard: 'Borrowed card', notOwned: 'not owned', removeCard: 'Remove card',
      copyDeck: 'Copy deck', pasteDeck: 'Paste deck', saveDeck: 'Save deck', myDecks: n => `My decks (${n})`, clearDeck: 'Clear deck',
      deckCopied: 'Deck copied. Select another uma and press "Paste deck".', deckPasted: 'Deck pasted.', emptyDeck: 'The deck is empty.',
      skippedCards: l => `Skipped ${l}: same character as the trainee or repeated.`,
      deckName: 'Deck name', save: 'Save', apply: 'Use', rename: 'Rename', remove: 'Delete', noDecks: 'You have not saved any deck yet.',
      deckSaved: n => `Deck "${n}" saved.`, confirmDelete: n => `Delete the deck "${n}"?`,
      use: 'Use', wanted: 'Skills I want', addSkill: '+ Find skill', wantedEmpty: 'Add skills from the recommendations or with the search.',
      spNote: 'Base SP without hint level discounts; gold skills include the white one.', add: 'Add', removeShort: 'Remove', auto: 'Automatic',
      recommended: 'Recommended to buy', recNote: 'Taken from innate, potential, events, your deck and the scenario; skills that would never trigger with this slot’s distance, surface and running style are hidden.',
      addTop: 'Add the top 8', recEmpty: 'Fill the deck and pick a style.',
      inheritTitle: 'Inheritance and gaps', allCovered: 'Everything you want is covered by your uma or your deck.',
      coverCards: 'Cards that would fill gaps', youHave: lb => `you have LB${lb}`,
      parents: 'Parents among your trained umas', loadVets: 'Load trained_chara_data.json in "My data" to see which of your umas have those sparks.',
      noParents: 'None of your trained umas has those sparks. Look for a borrowed parent on uma.moe.',
      affinity: (a, c, t) => `Base affinity ${a} · covers ${c}/${t}`, parentWho: 'parent', grandWho: 'grandparent', pts: 'pts',
      sparkNote: 'A white spark gives the hint by chance; it is not guaranteed. Affinity does not include the shared G1 bonus.',
      hasAlready: '✓ your trained uma already has it',
      st: { ok: 'Guaranteed', chance: 'Hint / event', locked: 'Needs potential', inherit: 'Needs INHERITANCE', inheritWhite: 'Gold: only the white inherits', whiteOnly: 'White only', scenario: 'Scenario only', none: 'Unavailable' },
      noteInheritUnique: l => `Not in your uma or deck. Inherit the green spark from ${l}.`,
      noteInherit: 'Not in your uma or deck. You need parents/grandparents with its white spark.',
      noteInheritWhite: w => `Gold skills do not inherit. By inheritance you only get "${w}"; for the gold use a card or uma that gives it.`,
      noteWhiteOnly: w => `Your uma or deck gives "${w}" but not the gold. Swap a card to get it.`,
      noteScenario: l => `Obtained in: ${l}.`, noteNone: 'Neither your uma nor your deck gives it, and it has no spark.',
      src: { unique: 'Own unique', innate: 'Innate', umaEvent: 'Uma event', awake: n => `Potential ${n}`, awakeLocked: n => `Potential ${n} (not yet)`, cardEvent: n => `Event: ${n}`, cardHint: n => `Hint: ${n}`, scenario: n => `Scenario: ${n}`, via: n => ` via ${n}` },
      why: { group: 'Recommended group', gold: 'Gold', style: 'Your style', distance: 'Your distance', dirt: 'Dirt', accel: 'Acceleration', recovery: 'Recovery', speed: 'Speed', passive: 'Passive', depends: 'Track dependent', evolves: 'Evolves', scenario: 'From scenario' },
      noActivate: 'Does not activate in this race', noActivateNeeds: l => `Does not activate: needs ${l}`, and: ' and ', needsBack: 'Needs to be in the back half (Late/End)', needsFront: 'Needs to be near the front (Front/Pace)',
      dupCard: (w, n) => `${w}: you cannot use a ${n} card while training ${n}.`, dupDeck: (w, n) => `${w}: the deck repeats a character (${n}).`, dupChar: l => `Repeated character: ${l}.`,
      onlyMine: 'Only mine', alreadyUsed: 'already in the team', charUsed: 'character already used', gives: (n, l) => `Gives ${n}: ${l}`, searchSkillHint: 'You can search by skill name.',
      noResults: 'No results.', owned: 'Owned (click to remove)', markOwned: 'Mark as owned', showing: (a, b) => `Showing ${a} of ${b}; type to filter.`,
      addSkills: 'Add skills', onlyActive: n => `Only skills that can activate in ${n}`, onlyActiveHint: 'Hides skills that require another distance, surface or running style: they would never trigger in this slot.', ownOf: n => `${n} only`, offHere: 'Never activate in this group', added: 'Added', includedIn: n => `Included in ${n}`, inherited: 'inherited', addToUma: 'Add to the selected uma',
      filterRarity: 'Rarity', filterType: 'Type',
      inhOwn: 'This is the unique of its uma. Another uma can carry it as an inherited skill (search for the "inherited" tag).',
      inhNone: 'Cannot be inherited.', inhGreen: l => `Green spark from ${l}.`, inhWhite: 'Inherited as a white spark.', inhGold: w => `Gold does not inherit; only the white "${w}".`,
      inhEvo: n => `Evolution of "${n}": it is neither bought nor inherited.`,
      inheritance: 'Inheritance', scenarios: 'Scenarios', conditions: 'Activation conditions', effects: 'Effects', precondition: 'Precondition', condition: 'Condition',
      alternative: n => `Alternative ${n}`, duration: s => `Base duration ${s} s (scales with race length)`, rawCode: 'code',
      cardsGiving: n => `Cards that give it (${n})`, umasGiving: n => `Umas that have it (${n})`, none: 'None.', event: 'event', youOwnIt: 'owned',
      scenarioSkills: (n, c) => `${n} skills (${c})`, scenarioEmpty: 'The data lists no skills for this scenario.', scenarioHint: 'Click a skill to see its conditions or add it.',
      dataIntro: 'Load the files produced by umadump. They are processed in your browser and sent nowhere; only cards, umas, sparks and skills are kept (not your trainer ID).',
      drop: 'Drop files here or choose them', dCards: 'cards', dUmas: 'umas', dVets: 'trained umas (teams and parents)',
      deleteData: 'Delete my data', confirmData: 'Delete the cards, umas and trained umas loaded in this browser?',
      loadedFiles: l => `Loaded: ${l}`, badFormat: n => `${n}: unknown format`, badJson: n => `${n}: not valid JSON`, nCards: n => `${n} cards`, nUmas: n => `${n} umas`, nVets: n => `${n} trained umas`,
      storageFail: 'The browser refused to save; changes will be lost when you close it.',
      backupTitle: 'Your teams, decks and lists', backupIntro: 'They are saved in this browser. Download a file to keep a copy or move them elsewhere, and load it here.',
      gameTitle: 'Your game account (optional)', download: 'Download backup (.json)', upload: 'Load backup', teamsLoaded: 'Backup loaded', notTeams: 'That file is not from this tool',
      borrowedTag: 'borrowed',
      foot: (d, v) => `Data from ${d} (game ${v})`, sources: 'Sources', fan: 'Fan project, not affiliated with Cygames.',
    },
  };

  const STAT = ['', 'Speed', 'Stamina', 'Power', 'Guts', 'Wit'];
  const STYLE = ['', 'Front Runner', 'Pace Chaser', 'Late Surger', 'End Closer'];
  const DIST = ['Sprint', 'Mile', 'Medium', 'Long'];
  const TRACK = { 10001: 'Sapporo', 10002: 'Hakodate', 10003: 'Niigata', 10004: 'Fukushima', 10005: 'Nakayama', 10006: 'Tokyo', 10007: 'Chukyo', 10008: 'Kyoto', 10009: 'Hanshin', 10010: 'Kokura', 10101: 'Ooi' };

  // [etiqueta es, etiqueta en, valores es, valores en]; los valores son opcionales
  const PHASE = [['inicio', 'media carrera', 'final', 'último sprint'], ['early-race', 'mid-race', 'late-race', 'last spurt']];
  const byIndex = list => Object.fromEntries(list.map((v, i) => [i, v]));
  const from1 = list => Object.fromEntries(list.map((v, i) => [i + 1, v]));
  const VARS = {
    running_style: ['Estilo', 'Style', from1(STYLE.slice(1)), from1(STYLE.slice(1))],
    distance_type: ['Distancia', 'Distance', from1(DIST), from1(DIST)],
    ground_type: ['Superficie', 'Surface', from1(['Turf', 'Dirt']), from1(['Turf', 'Dirt'])],
    rotation: ['Giro', 'Direction', from1(['derecha', 'izquierda']), from1(['clockwise', 'counter-clockwise'])],
    season: ['Estación', 'Season', from1(['primavera', 'verano', 'otoño', 'invierno', 'primavera (sakura)']), from1(['spring', 'summer', 'autumn', 'winter', 'spring (sakura)'])],
    weather: ['Clima', 'Weather', from1(['soleado', 'nublado', 'lluvia', 'nieve']), from1(['sunny', 'cloudy', 'rainy', 'snowy'])],
    ground_condition: ['Estado de la pista', 'Ground condition', from1(['firme', 'buena', 'blanda', 'pesada']), from1(['firm', 'good', 'soft', 'heavy'])],
    track_id: ['Hipódromo', 'Racecourse', TRACK, TRACK],
    phase: ['Fase', 'Phase', byIndex(PHASE[0]), byIndex(PHASE[1])],
    phase_random: ['Punto al azar de', 'Random point in', byIndex(PHASE[0]), byIndex(PHASE[1])],
    phase_firsthalf: ['Primera mitad de', 'First half of', byIndex(PHASE[0]), byIndex(PHASE[1])],
    phase_firsthalf_random: ['Punto al azar, primera mitad de', 'Random point, first half of', byIndex(PHASE[0]), byIndex(PHASE[1])],
    phase_laterhalf_random: ['Punto al azar, segunda mitad de', 'Random point, second half of', byIndex(PHASE[0]), byIndex(PHASE[1])],
    phase_firstquarter_random: ['Punto al azar, primer cuarto de', 'Random point, first quarter of', byIndex(PHASE[0]), byIndex(PHASE[1])],
    phase_corner_random: ['Curva al azar de', 'Random corner in', byIndex(PHASE[0]), byIndex(PHASE[1])],
    phase_straight_random: ['Recta al azar de', 'Random straight in', byIndex(PHASE[0]), byIndex(PHASE[1])],
    order: ['Puesto', 'Placement'],
    order_rate: ['Posición (% desde la cabeza)', 'Position (% from the front)'],
    corner: ['Número de curva (0 = fuera de curva)', 'Corner number (0 = not on a corner)'],
    all_corner_random: ['Curva al azar', 'Random corner'],
    corner_random: ['Curva al azar número', 'Random point on corner'],
    straight_random: ['Recta al azar', 'Random straight'],
    is_finalcorner: ['En la última curva o después (1 = sí)', 'Final corner or later (1 = yes)'],
    is_finalcorner_random: ['Punto al azar de la última curva', 'Random point of the final corner'],
    is_finalcorner_laterhalf: ['Segunda mitad de la última curva', 'Second half of the final corner'],
    is_last_straight: ['En la recta final (1 = sí)', 'On the final straight (1 = yes)'],
    is_last_straight_onetime: ['Al entrar en la recta final', 'Entering the final straight'],
    is_lastspurt: ['En el último sprint (1 = sí)', 'In the last spurt (1 = yes)'],
    lastspurt: ['Tipo de último sprint', 'Last spurt type'],
    distance_rate: ['% de carrera recorrido', '% of race covered'],
    distance_rate_after_random: ['Punto al azar tras el % de carrera', 'Random point after race %'],
    remain_distance: ['Metros restantes', 'Metres remaining'],
    course_distance: ['Largo de la pista (m)', 'Course length (m)'],
    is_basis_distance: ['Distancia múltiplo de 400 m (1 = sí)', 'Distance is a multiple of 400 m (1 = yes)'],
    accumulatetime: ['Segundos desde la salida', 'Seconds since the start'],
    slope: ['Pendiente', 'Slope', byIndex(['llano', 'subida', 'bajada']), byIndex(['flat', 'uphill', 'downhill'])],
    down_slope_random: ['Punto al azar en bajada', 'Random point on a downhill'],
    bashin_diff_behind: ['Cuerpos al rival de atrás', 'Lengths to the runner behind'],
    bashin_diff_infront: ['Cuerpos al rival de delante', 'Lengths to the runner ahead'],
    distance_diff_top: ['Metros hasta la cabeza', 'Metres behind the leader'],
    distance_diff_rate: ['Distancia relativa al grupo (%)', 'Relative distance in the pack (%)'],
    change_order_onetime: ['Cambio de puesto (negativo = adelantando)', 'Placement change (negative = overtaking)'],
    is_overtake: ['Adelantando (1 = sí)', 'Overtaking (1 = yes)'],
    overtake_target_time: ['Segundos persiguiendo a un rival', 'Seconds chasing a runner'],
    blocked_front: ['Bloqueada por delante (1 = sí)', 'Blocked in front (1 = yes)'],
    blocked_side_continuetime: ['Segundos bloqueada por un lado', 'Seconds blocked on a side'],
    near_count: ['Rivales cerca', 'Runners nearby'],
    popularity: ['Favoritismo', 'Favourite rank'],
    post_number: ['Cajón de salida', 'Post number'],
    hp_per: ['Resistencia restante (%)', 'Stamina left (%)'],
    is_badstart: ['Salida lenta (1 = sí)', 'Slow start (1 = yes)'],
    temptation_count: ['Veces «rushed»', 'Times rushed'],
    is_activate_other_skill_detail: ['Tras activar otro efecto de esta skill (1 = sí)', 'After another part of this skill (1 = yes)'],
    base_speed: ['Speed base', 'Base Speed'],
    base_power: ['Power base', 'Base Power'],
    base_wiz: ['Wit base', 'Base Wit'],
    motivation: ['Ánimo', 'Mood'],
    always: ['Siempre', 'Always'],
  };
  const SIGN = { '==': '=', '!=': '≠', '>=': '≥', '<=': '≤', '>': '>', '<': '<' };

  // efecto: [nombre es, nombre en, divisor, unidad]
  const FX = {
    1: ['Speed', 'Speed stat', 10000, ''], 2: ['Stamina', 'Stamina stat', 10000, ''], 3: ['Power', 'Power stat', 10000, ''], 4: ['Guts', 'Guts stat', 10000, ''], 5: ['Wit', 'Wit stat', 10000, ''],
    8: ['Visión', 'Vision', 10000, ''], 9: ['Recuperación de resistencia', 'Stamina recovery', 100, '%'], 10: ['Tiempo de reacción', 'Reaction time', 10000, '×'],
    13: ['Duración de «rushed»', 'Rushed duration', 10000, '×'], 14: ['Retraso de salida', 'Start delay', 10000, ' s'], 21: ['Velocidad actual', 'Current speed', 10000, ' m/s'], 22: ['Velocidad actual (con frenada)', 'Current speed (with decel)', 10000, ' m/s'],
    27: ['Velocidad objetivo', 'Target speed', 10000, ' m/s'], 28: ['Cambio de carril', 'Lane change speed', 10000, ' m/s'], 29: ['Probabilidad de «rushed»', 'Rushed chance', 10000, ''], 31: ['Aceleración', 'Acceleration', 10000, ' m/s²'],
  };

  const STATUS_NAMES = { 2: 'Slacker', 4: 'Gaining Weight', 7: 'Fast Learner', 8: 'Charming ○' };
  const SKILL_KIND = { speed: ['de velocidad', 'speed'], accel: ['de aceleración', 'acceleration'], reco: ['de recuperación', 'recovery'], lane: ['de carril', 'lane movement'], green: ['pasivas (verdes)', 'passive (green)'] };

  function create(D) {
    let lang = 'es';
    const t = (key, ...args) => {
      const v = UI[lang][key] ?? UI.en[key] ?? key;
      return typeof v === 'function' ? v(...args) : v;
    };
    const es = () => (lang === 'es' ? 0 : 1);

    function term(text) {
      const m = /^([a-z_0-9]+)(==|!=|>=|<=|>|<)(-?\d+)$/.exec(text);
      if (!m) return text;
      const [, name, op, raw] = m;
      const info = VARS[name];
      const value = Number(raw);
      if (!info) return `${D.glossary[name] || name} ${SIGN[op]} ${value}`;
      const label = info[es()];
      if (name === 'always') return label;
      const names = info[2 + es()];
      const shown = names && names[value] !== undefined ? names[value] : value;
      if (names && op === '==') return `${label}: ${shown}`;
      return `${label} ${SIGN[op]} ${shown}`;
    }

    // "a&b@c" -> [[a, b], [c]] ya traducido
    const condition = expr => (expr ? expr.split('@').map(alt => alt.split('&').map(term)) : []);

    // rivals: la habilidad es un debuff y el efecto negativo cae sobre las rivales
    function effect([type, value], rivals = false) {
      const to = rivals && value < 0 ? (lang === 'es' ? ' a las rivales' : ' to opponents') : '';
      const info = FX[type];
      if (!info) return `${lang === 'es' ? 'Efecto' : 'Effect'} ${type}: ${value}`;
      const n = Math.round((value / info[2]) * 1000) / 1000;
      const sign = info[3] === '×' || type === 14 ? '' : (n > 0 ? '+' : '');
      return `${info[es()]} ${sign}${n}${info[3]}${to}`;
    }

    // algunas carreras vienen como "101101|3": carrera y año (2 = Classic, 3 = Senior)
    const race = value => {
      const [id, year] = String(value).split('|').map(Number);
      const name = D.factors[String(100000 + (Math.floor(id / 100) - 1000) * 10)]?.n || D.factors[String(100000 + (id - 1000) * 10)]?.n || `#${id}`;
      return year ? `${name} (${year === 2 ? 'Classic' : 'Senior'})` : name;
    };
    const skillName = id => D.skills[id]?.n || `#${id}`;
    const eventName = id => D.events[id] || `#${id}`;
    const grade = g => (g === 100 ? 'G1' : g === 200 ? 'G2' : (lang === 'es' ? 'carreras graduadas (G1-G3)' : 'graded races (G1-G3)'));

    // una alternativa de un requisito de evolucion
    function evo([type, ...a]) {
      const S = lang === 'es';
      const kind = (k, n) => (k === 'dist' ? DIST[n] : k === 'trn' ? ['', 'Turf', 'Dirt'][n] : STYLE[n]);
      const win = (n, what) => (S ? `Ganar ${n} ${what}` : `Win ${n} ${what}`);
      const get = () => {
        switch (type) {
          case 'stat': return `${STAT[a[0]]} ≥ ${a[1]}`;
          case 'a_skill': return S ? `Tener ${a[2]}+ habilidades de ${kind(a[0], a[1])}` : `Own ${a[2]}+ ${kind(a[0], a[1])} skills`;
          case 'e_skill': return S ? `Tener ${a[1]}+ habilidades ${SKILL_KIND[a[0]]?.[0] || a[0]}` : `Own ${a[1]}+ ${SKILL_KIND[a[0]]?.[1] || a[0]} skills`;
          case 'skill': return S ? `Tener la habilidad ${skillName(a[0])}` : `Own the skill ${skillName(a[0])}`;
          case 'win': return S ? `Ganar ${race(a[0])}` : `Win the ${race(a[0])}`;
          case 'win_all': return (S ? 'Ganar ' : 'Win ') + a[0].map(race).join(S ? ' y ' : ' and ');
          case 'race_w2': return S ? `Ganar ${race(a[0])} dos veces seguidas` : `Win the ${race(a[0])} twice in a row`;
          case 'participate': return S ? `Correr ${race(a[0])}` : `Run in the ${race(a[0])}`;
          case 'race_place': return S ? `Quedar top ${Math.max(...a[1])} en ${race(a[0])}` : `Finish top ${Math.max(...a[1])} in the ${race(a[0])}`;
          case 'fan': return S ? `${a[0]}+ fans` : `${a[0]}+ fans`;
          case 'gn_race_w': return win(a[1], grade(a[0]));
          case 'dt_gn_race_w': return win(a[3], `${grade(a[2])} · ${kind(a[0], a[1])}`);
          case 'dt_race_w': return win(a[2], `${S ? 'carreras' : 'races'} · ${kind(a[0], a[1])}`);
          case 's_gn_race_w': return win(a[2], `${grade(a[1])} ${S ? 'con' : 'as'} ${STYLE[a[0]]}`);
          case 's_gn2_race_w': return win(a[3], `${grade(a[1])}/${grade(a[2])} ${S ? 'con' : 'as'} ${STYLE[a[0]]}`);
          case 's_fn_gn_race_w': return win(a[3], `${grade(a[2])} ${S ? 'con' : 'as'} ${STYLE[a[0]]}, ${S ? 'favorita n.º' : 'favourite #'}${a[1]}`);
          case 's_fn_dt_gn_race_w': return win(a[5], `${grade(a[4])} ${kind(a[2], a[3])} ${S ? 'con' : 'as'} ${STYLE[a[0]]}, ${S ? 'favorita n.º' : 'favourite #'}${a[1]}`);
          case 'y_gn_race_w': return win(a[2], `${grade(a[1])} ${S ? 'en el año' : 'in the'} ${a[0] === 2 ? 'Classic' : 'Senior'}`);
          case 'l_gn_race_w': return win(a[2], `${grade(a[1])} · ${a[0]} m`);
          case 'rt_race_w': return win(a[1], `${S ? 'carreras en' : 'races at'} ${TRACK[a[0]] || a[0]}`);
          case 'gn_race_pn': return S ? `Quedar top ${a[1]} en ${grade(a[0])} ${a[2]} veces` : `Finish top ${a[1]} in ${grade(a[0])} ${a[2]} times`;
          case 'any_race_pn': return S ? `Quedar ${a[0]}.º ${a[1]} vez/veces` : `Finish ${a[0]}rd ${a[1]} time(s)`;
          case 'out_c': return S ? `Salir con la uma ${a[0]}+ vez` : `Go on an outing with the trainee ${a[0]}+ time(s)`;
          case 'out_s': return S ? `Salir con carta friend o group ${a[0]}+ vez` : `Go on a friend/group outing ${a[0]}+ time(s)`;
          case 'sc_out': return S ? `Descanso y salida en el campamento ${a[0]}+ vez` : `Rest & Recreation at summer camp ${a[0]}+ time(s)`;
          case 'cond': return S ? `Recibir el estado ${STATUS_NAMES[a[0]] || a[0]} ${a[1]}+ vez` : `Get the ${STATUS_NAMES[a[0]] || a[0]} status ${a[1]}+ time(s)`;
          case 'cond_e': return S ? `Terminar con el estado ${STATUS_NAMES[a[0]] || a[0]}` : `Finish training with ${STATUS_NAMES[a[0]] || a[0]}`;
          case 'ev': case 'evn': case 'p_ev_s': return S ? `Ver el evento «${eventName(a[0])}»` : `See the event "${eventName(a[0])}"`;
          case 'ev_mo_up': return S ? `${a[0]}+ eventos que suban el ánimo` : `${a[0]}+ mood-raising events`;
          case 'mo_ev': return S ? `Ver «${eventName(a[1])}» con buen ánimo o mejor` : `See "${eventName(a[1])}" in good mood or better`;
          case 'ev_cn_on': case 'ev_trc_t': case 'ev_ac_on':
            return S ? `Elegir la opción requerida en «${eventName(a[0])}»` : `Make the required choice in "${eventName(a[0])}"`;
          default: return S ? 'Condición especial de escenario' : 'Special scenario condition';
        }
      };
      return get();
    }

    return {
      t, condition, effect, evo,
      get lang() { return lang; },
      set lang(v) { lang = v in UI ? v : 'es'; },
    };
  }

  const api = { create, UI };
  if (typeof module !== 'undefined') module.exports = api; else root.I18n = api;
})(typeof window !== 'undefined' ? window : globalThis);
