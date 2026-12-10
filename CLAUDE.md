# Uma Team Builder: notas para continuar el trabajo

Este archivo lo lee Claude Code al abrir el proyecto. Resume qué es, cómo está hecho, cómo probarlo,
las preferencias de Diego y lo que falta. Si algo aquí contradice el código, manda el código.

## Qué es

Página estática (JavaScript sin build, sin dependencias) para planear equipos de **Team Trials** de Uma
Musume: 5 categorías (Sprint, Mile, Medium, Long, Dirt) × 3 umas. Por uma: deck de 6 cartas (la 6.ª
prestada), habilidades que quiere, de dónde sale cada una (única, innata, potencial, evento de carta,
escenario, herencia), evoluciones, y un recomendador de padres con los datos de umadump del usuario.
El repositorio es **público** (`DiegoMSA/uma-team-builder`), publicado en GitHub Pages.

La interfaz abre en inglés, con opción en español; los nombres de habilidades se quedan en inglés.
En la primera visita sale una ventana de bienvenida (`welcomeDialog`, se recuerda en `state.welcomed` la versión vista,
`VERSION` en `app.js`; la versión también está en `index.html`) con el selector de idioma. La primera vez en «Comparar»
sale su guía (`compareGuide`, `state.compareSeen`). Al subir de versión, la bienvenida vuelve a salir una vez.
Con el selector de la bienvenida; después el idioma se cambia con ES / EN arriba.
El README (en inglés) es para el público general; estas notas son para trabajar en el proyecto.

## Archivos

- `index.html`, `estilos.css`, `app.js`: interfaz (`app.js` es una sola IIFE; render completo en `render()`).
- `logica.js`: reglas puras, expuestas como `window.Logica` (en `app.js`, `G`): fuentes de una habilidad (`status`),
  activación (`passes`, trata las claves desconocidas como cumplidas), recomendaciones, herencia,
  padres (`parentTargets`, `parentProfile`, `scoreParents`, `recommendParents`, `aptitudeAfter`),
  listas (`groupSkillIds`, `heritablePool`, `cleanGroups`), lectura de umadump (`readDump`).
- `simulador.js`, `simulador/`: simulación de activaciones (ver más abajo).
- `comparar.js`: pestaña «Comparar» (`window.Comparar.create`, `app.js` le pasa lo compartido).
- `i18n.js`: textos `es`/`en` y traductores de condiciones, efectos y evoluciones.
- `data.js`: **generado** (`window.UMA_DATA`: cards, cm, events, factors, g1, glossary, groups, meta,
  relations, scenarios, skills, umas). No editar a mano.
- `cm.json`: **generado**, Champions Meeting con su pista y las habilidades que dependen de ella. La
  página no lo usa (se pidió dejarlo solo como dato).
- `valores.js`: `window.UMA_VALORES`, valor de rating de cada habilidad (con sus etiquetas de aptitud) y mínimo de
  cada nota. Salió **una sola vez** de `master.mdb.gz` de uma.moe; el actualizador **no lo toca** (pendiente de
  decidir si se agrega). Las habilidades nuevas quedan sin valor y la página avisa con ⚠.
- `uma_moe_grupos.json`: lista de recomendaciones del proyecto (ids de chispa + `nombres`), sale de la
  lista que ajustó el usuario. Tras editarla hay que correr `actualizar_datos.py` (la copia en `data.js`).
- `actualizar_datos.py`: solo librería estándar; baja de GameTora y uma.moe, genera `data.js` y
  `cm.json`. `FORMATO` (ahora 9) fuerza una reconstrucción al cambiar. `--forzar` baja todo otra vez.
- `.github/workflows/actualizar-datos.yml`: cada lunes corre el actualizador y guarda `data.js` y
  `cm.json` si cambiaron.

Estado guardado en el navegador: `utb.state` (escenario, idioma, equipos, decks, filtros, listas
propias y la lista activa) y `utb.owned` (umas, cartas y entrenadas del usuario). Nada de eso va al repo.
La copia de seguridad («Mis datos») lleva equipos, decks y listas, y se carga en la misma ventana.

## Cómo probar

- Rápido: abrir `index.html` con doble clic (debe funcionar desde `file://`) y mirar la consola.
- Con navegador automatizado: `python -m http.server 8770` en la carpeta del proyecto y abrir
  `http://127.0.0.1:8770/`. No hay tests automáticos; se prueba manipulando el DOM con JavaScript
  (clic en `.tile[data-key][data-i]`, `[data-action=...]`, etc.).
- Para probar con entrenadas reales hace falta que el usuario te dé sus archivos de umadump
  (`support_card_data.json`, `card_data.json`, `trained_chara_data.json`). **Nunca** los copies al
  repositorio ni los subas a servicios externos (`.gitignore` ya los excluye).
- Al terminar: limpiar `localStorage` del navegador de pruebas y parar los servidores que hayas lanzado.

## Preferencias y reglas del usuario

- Responde en español, tuteando, de forma breve; enlaza los archivos con Markdown.
- **No hagas commit ni push si no te lo piden.** «Confirma los cambios con un mensaje razonable» =
  commit; «súbelo» = push. Trabaja en `main`.
- Mensajes de commit en español, terminando con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- El correo de los commits es el noreply de GitHub (`DiegoMSA@users.noreply.github.com`). **No pongas
  el correo personal ni datos personales** (viewer_id, rutas del PC, archivos de umadump) en el repo.
- Fuentes de datos: solo **GameTora** y **uma.moe**, con el actualizador cortés (índices primero,
  `robots.txt`, 2 s entre peticiones, parar ante 401/403/429). umacarat.wiki se quitó por completo y no
  debe volver. No cites de dónde salió el contenido de `cm.json`.
- El historial se reescribió una vez para dejarlo limpio antes de hacer público el repo; no restaures
  commits antiguos.

## Decisiones de dominio que no hay que redescubrir

- Habilidades GameTora: `rarity` 1 blanca, 2 dorada, 3–5 únicas, 6 evolucionada. Las doradas no se
  heredan, solo su blanca; la evolución cuenta como compra de la dorada. Las negativas (`neg`) nunca
  se heredan. Hay doradas exclusivas (Wisdom of Sun/Sea/Earth).
- Chispas (uma.moe `factors`): tipo 0 azul, 1 rosa, 2 carrera, 3 blanca, 4 escenario, 5 verde/única.
  Se indexan por `floor(factor_id / 10)`. La verde de una uma es
  `floor(cardId/100)*1000 + (cardId%100)*10`. Las blancas de escenario se emparejan por nombre.
- umadump `trained_chara_data`: `succession_chara_array` posiciones 10/20 son los padres (para la
  herencia, los «abuelos»); 11/12/21/22 son los padres de ellos (bisabuelos: **no dan chispas**).
- Aptitudes: las rosas suman estrellas entre todas las fuentes y dan +1/+2/+3/+4 escalones con 1/4/7/10★,
  con tope A al empezar; la S solo sale por eventos de inspiración. Por eso en el planificador las
  aptitudes que ya están en A se muestran en dorado.
- Afinidad = suma de puntos de los tipos de relación que contienen a los personajes; coincide con
  uma.moe. No incluye el bono por G1 compartidas.
- Contexto de activación: Team Trials usa solo superficie (turf/dirt) y distancia del equipo; Dirt usa
  Mile. El resto de claves de pista se consideran cumplidas.
- Ya no hay selector de contenido: las recomendaciones solo usan umas y cartas publicadas en Global
  (`isReleased`: `rel` ≤ hoy; sin `rel` cuenta como no publicada). En los buscadores, una casilla
  muestra las que aún no salen. El escenario por defecto es el último ya estrenado.
- Recomendadas para comprar: todas las doradas primero, luego las blancas.
- La lista del proyecto es solo el punto de partida: al editarla se crea sola una copia propia.
- En el editor de listas, clic en una habilidad abre su ficha; solo «+» la añade. El buscador solo
  ofrece habilidades ya en Global (`gl`).
- Los buscadores de habilidades ponen primero las exclusivas de Dirt, distancia y estilo (`fitFor`).
  Dirt suma las de Mile. En las listas, las que nunca se activarían en el grupo van al final.
- Grupos de las listas: las skills de pista que dependen de la **posición** no van en la distancia ni en
  `dirt`, sino en `combo` estilo+pista (incluido Dirt). Criterio usado: ir primero → Front; mitad
  delantera → Front y Pace; pelotón → Pace y Late; mitad trasera → Late y End.
- Las de Generales no se ofrecen en otros grupos; una mezcla no ofrece lo que ya tienen su estilo o su
  pista (`coveredBy`).
- El usuario no quiere resúmenes en texto: solo la imagen de las 15 umas, que **se copia al portapapeles
  y no se guarda como archivo**. Las imágenes para el `canvas` se cargan con CORS y `?canvas` en la URL
  (para no reutilizar la copia sin CORS de la página).

- Arrastrar y soltar: las fichas del tablero (`.tile`, `div role="button"`, no `<button>`: Firefox no
  arrastra botones) se mueven o intercambian, también hacia un hueco vacío; las cartas del deck
  (`.deck-slot[data-slot]`) se intercambian entre sí, incluida la prestada. Las imágenes llevan
  `draggable="false"`. Al mover una uma a otra pista, las habilidades pedidas que no activan ahí
  (`noActivate`, con `G.warnings`) se marcan en la ficha y salen en un aviso. Nada se borra y el formato de
  `utb.state` no cambió. Los navegadores táctiles no soportan este arrastre.

- Entrenadas en el tablero: `slot.vet` es la entrenada puesta en el hueco (`vetOf`, `putVet`). `readDump`
  guarda también `apt` (mismo orden que `APT`), `levels`, `rarity` y `talent`; los datos leídos antes no los
  tienen (`G.vetApt` cae en las aptitudes de base y se pide recargar el archivo). `G.fillTeams` rellena solo
  huecos vacíos, sin repetir personaje.

## Pestaña «Comparar»

Dos builds (A y B) en una pista: entrenada, plan del tablero (única + habilidades pedidas) o teórica con
stats a mano. Se guarda en `state.compare` (va en la copia de seguridad) y la vista en `state.view`.
`G.compareBuilds` **no simula**: puntos por habilidad según UMA Legacy (500 blanca, 1200 dorada, única por
nivel), por la tirada de Wit (`100 - 9000 / wit`, fórmula del motor de Kachi), a 0 si no activa en esa pista
o estilo. Solo declara «mejor» a una si no pierde en habilidades, stats ni aptitudes; si no, dice que no está
claro. No lo conviertas en una puntuación única sin simulador.

Arriba va **«Mi equipo en el juego»** (`state.compare.team`), aparte del tablero de Equipos: 15 puestos que el usuario
llena con sus entrenadas **o a mano** (sus datos de umadump pueden estar atrasados), sin repetir personaje. Un puesto es
`{ vet, card, style }` o `{ card, style, own }`. Nada del equipo cambia solo. «Guardar en …» (`putTarget`) sale
solo si el personaje ya está en el equipo y cambió algo, o si a la pista le queda un hueco; para reemplazar a otra uma
se arrastra A o B hasta su puesto (pregunta si la que se pierde era hecha a mano). **Pinchar un puesto solo elige quién va ahí**; para comparar se
arrastra a A o B (o botones ↓A / ↓B), y arrastrando entre puestos se intercambian. En Equipos tampoco se puede
elegir un personaje ya puesto.
«Cargar de Team Trials» (o «Mis datos») llena el equipo con una repetición (`L.readTrials`, `importTrials`):
`race_replays/team_stadium/TT-*.json` de umadump. **Hecho leyendo el código de umadump, sin un archivo real**: faltan por
confirmar `distance_type` (1–5 = Sprint…Dirt) y cómo salen rival y relleno. Si dos entrenadores empatan, pregunta cuál eres;
no se guardan nombres ni `viewer_id`. `own.source: 'trials'` = copiada de la repetición.
«Analizar equipo» (solo local) simula cada pista (300 carreras) y ordena las 15 del 1 al 15, con las 3 más bajas
en rojo (ver «Las 3 de cada pista corren juntas»). No es el puntaje de Team Trials.

**Las 3 de cada pista corren juntas** (`teamSlots`, `mates` en el motor; faltantes = inventadas). Puntos estimados =
habilidades activadas + puesto (`G.placeScore`, tabla de GameTora de 2021, sin verificar en Global); sin bonos de equipo,
tiempo ni Ace. El ranking y «★ Ace» (la mejor de cada pista) salen de ahí. En A contra B, «En el lugar de» elige a quién
reemplazan para que las otras dos las acompañen.

**Avisos en «mi equipo»** (`skillFlags`): ✕ = no puede activarse por distancia, superficie o estilo (sin simular);
⚠ = tras «Analizar equipo», menos del porcentaje que elija el usuario
(`state.compare.rare`, 40 por defecto); antes de analizar, las que dependen de ir en una posición
rara para su estilo. Las negativas no cuentan. La simulación corre siempre con sol, así que a las de otro clima no se
les muestra porcentaje.

**Rating y nota** (`G.rating`, `G.ratingGrade`): stats (tabla por tramos) + única (nivel × 170 con 3★ o más, × 120
si no) + habilidades (valor × aptitud: S/A 1,1; B/C 0,9; D–F 0,8; G 0,7). En una entrenada sin tocar se muestra
el rating del juego. Comprobado exacto con dos entrenadas reales de 3★ y aptitudes A; los factores de otras
aptitudes y de 1–2★ no están comprobados.

## Simulación de activaciones (solo local)

Los resultados (el de A contra B y los del equipo) y las opciones se guardan en `utb.sim` para que sobrevivan al
recargar; no van en la copia de seguridad. Si cambias el motor o sus rivales, sube `SAVED` en `comparar.js`.

En «Comparar», botón **Simular**: cada build corre las mismas carreras contra rivales inventados y se muestra en
qué porcentaje se activa cada habilidad, y en qué puesto llega. `simulador.js` carga `simulador/salida/motor.js`
(motor WebAssembly + datos del juego en un solo archivo, **ignorado por git**) y funciona también desde `file://`.
Fuera de `file://` o localhost la sección no se muestra. Para generarlo o actualizarlo (con Docker abierto):

```powershell
docker run --rm -v "${PWD}\simulador:/sim" -v utbsim-cargo:/usr/local/cargo/registry -v utbsim-target:/target rust:slim sh /sim/construir.sh
```

La capa propia está en `simulador/motor/`; el motor es `kachi-dev/uma-race-simulator` (MIT) con el parche y los
rivales de `pant4321/uma-legacy` (Apache 2.0). Los datos del juego son de Cygames: **no los subas al repositorio**
sin que Diego lo decida. La fuerza de los rivales cambia mucho las habilidades que dependen de la posición.

## Simulador (en marcha, una funcionalidad a la vez)

El usuario quiere comparar builds y simular puntaje de Team Trials (referencias: `kachi-dev/uma-race-simulator`,
MIT, y `pant4321/uma-legacy`, Apache 2.0). Pide proponer cada funcionalidad y **esperar su aprobación** antes de
cada cambio importante. Hecho: entrenadas en el tablero, pestaña
«Comparar» y simulación de activaciones (solo local). Pendiente de decidir: si los datos del juego van al
repositorio (choca con «solo GameTora y uma.moe»). La repetición de Team Trials ya se lee (ver «Pestaña Comparar»).

## Hecho hasta ahora

Tablero de 15 umas, deck con copiar/pegar y decks guardados, habilidades con condiciones, evoluciones
como objetivo, escenario (Grand Masters ya estrenado), imagen de las 15 umas (sustituye al antiguo
Resumen), recomendador de padres (con
verde obligatoria, filtro de azules 9★, orden por skills o afinidad, aptitudes antes → después con la
uma arriba), cartas sugeridas, listas de recomendaciones propias con exportar/importar `.json`,
datos de Champions Meeting en `cm.json`, README en inglés, repositorio público con Pages.

## Pendiente: página de planificación de herencias

**Aparcada por ahora.** Hay un primer diseño en la rama local `herencias` (sin subir); sus decisiones
están en el `CLAUDE.md` de esa rama. Lo de abajo es el planteamiento original.

Idea del usuario: una página (o vista) aparte para planear la herencia a fondo, centrada en las
**chispas rosas** para que la uma objetivo pueda correr más G1; con padres, abuelos y bisabuelos;
mostrando una sola uma aparte como un puesto del tablero; y que pudiera usarse con una uma de
Champions Meeting. Está sin diseñar. **Antes de construir nada, pregunta al usuario:**

1. **Profundidad del árbol.** Solo padres y abuelos dan chispas; los bisabuelos no. ¿Quieres verlos
   igualmente (por afinidad y para saber qué G1 hay en la línea) o la vista solo cuenta los dos niveles
   que dan chispas?
2. **Origen de los padres.** ¿Solo tus entrenadas reales de umadump, o también padres hipotéticos
   (elegir un personaje y suponer sus chispas) para planear lo que aún no tienes?
3. **Objetivo de «más G1».** ¿Se mide como número de G1 en las carreras compartidas (bono de
   afinidad), como chispas de carrera G1 (tipo 2), como las aptitudes rosas que se necesitan para
   correr esos G1, o varias cosas a la vez? ¿Qué lista de G1 es la objetivo (por distancia, por
   superficie, o la de una CM concreta)?
4. **Uma de CM.** ¿Cómo entra? Hay `cm.json` con la pista de cada CM (superficie, distancia, estación,
   clima…). ¿Elegir una CM y que la vista priorice las aptitudes y chispas de esa pista, y sus
   habilidades dependientes de pista?
5. **Alcance con el tablero.** ¿La uma sale del tablero de Team Trials (se elige un puesto) o es
   independiente y guarda su propio plan?
6. **Resultado esperado.** ¿Una pareja recomendada, un árbol completo editable (arrastrar entrenadas a
   cada hueco) o una comparación de opciones?

Piezas ya hechas que se pueden reutilizar: `aptitudeAfter`, `parentProfile`/`scoreParents`,
`chosenParents`, `aptPanel` (panel de aptitudes), `vetBlock` y `plannerDialog` en `app.js`, los datos
`D.g1` (lista de ids de los títulos de G1 que se ganan, `win_saddle`) y `D.relations` (afinidad).

## Otras ideas sueltas

- Mejorar la vista móvil del tablero y de los diálogos anchos.
- Comparar equipos con y sin una lista de recomendaciones distinta.
- Revisar de vez en cuando que GameTora/uma.moe sigan igual (si cambian los formatos, el actualizador
  se detiene; no lo fuerces).
- Pendiente de decidir: si seguir publicando `data.js` o generarlo solo en local, por la duda sobre las
  condiciones de uso de GameTora.
