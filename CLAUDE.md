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
En la primera visita sale una ventana de bienvenida (`welcomeDialog`, se recuerda en `state.welcomed`)
con el selector de idioma; después el idioma se cambia con ES / EN arriba.
El README (en inglés) es para el público general; estas notas son para trabajar en el proyecto.

## Archivos

- `index.html`, `estilos.css`, `app.js`: interfaz (`app.js` es una sola IIFE; render completo en `render()`).
- `logica.js`: reglas puras, expuestas como `window.Logica` (en `app.js`, `G`): fuentes de una habilidad (`status`),
  activación (`passes`, trata las claves desconocidas como cumplidas), recomendaciones, herencia,
  padres (`parentTargets`, `parentProfile`, `scoreParents`, `recommendParents`, `aptitudeAfter`),
  listas (`groupSkillIds`, `heritablePool`, `cleanGroups`), lectura de umadump (`readDump`).
- `i18n.js`: textos `es`/`en` y traductores de condiciones, efectos y evoluciones.
- `data.js`: **generado** (`window.UMA_DATA`: cards, cm, events, factors, g1, glossary, groups, meta,
  relations, scenarios, skills, umas). No editar a mano.
- `cm.json`: **generado**, Champions Meeting con su pista y las habilidades que dependen de ella. La
  página no lo usa (se pidió dejarlo solo como dato).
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
