# Uma Team Builder

**Open it here: <https://diegomsa.github.io/uma-team-builder/>**

A free planner for **Uma Musume Team Trials**. Build your 5 teams of 3 umas (Sprint, Mile, Medium, Long,
Dirt), pick a support deck and the skills you want for each one, and the tool tells you:

- which skills you will get on your own (unique, innate, potential, deck events);
- which ones you must **bring through inheritance**, and which of your trained umas make the best parents;
- which cards are worth adding to the deck, and which evolved skills you can reach.

It runs entirely in your browser. There is nothing to install and no account. The interface is in
**English and Spanish**: it opens in English, and you can switch in the welcome window shown on your first
visit or later with the ES / EN button in the header. Skill names are always in English.

## Quick start

1. Open the page and close the welcome window. You will see the 15 slots of Team Trials on one board.
2. Click an empty slot, choose an uma, then add support cards to its deck and skills under *Skills I want*.
3. Each skill shows where it comes from. Anything marked **Bring by INHERITANCE** needs a spark in a parent.
4. Optional: load your own account data (see below) to get recommendations based on the umas, cards and
   trained umas you actually own.

Your teams are saved in your browser. To move them to another browser or device, press **My data →
Download backup** (teams, saved decks and your skill lists) and use **Load backup** on the other side.

## Use your own data (optional)

Export your account with [umadump](https://github.com/Werseter/umadump), then press **My data** and drag
these files in:

| File | What it gives you |
|---|---|
| `support_card_data.json` | which support cards you own and their limit break |
| `card_data.json` | which umas you own and their potential |
| `trained_chara_data.json` | your trained umas, used as parents and to compare skills |

The files are read in your browser and are **never uploaded**. Your trainer ID is not stored. If you do not
use umadump, you can mark what you own with ☆ in the search windows.

## Features

- **Board**: all 15 umas at a glance with portrait, running style, number of skills, deck and warnings.
  Click to edit, drag to swap.
- **Your trained umas on the board** (needs `trained_chara_data.json`): in *Choose uma*, switch to *My trained
  umas* to place them one by one, or press *Fill empty slots with my trained umas*, which prefers A aptitudes
  and higher rating and never repeats a character. The slot shows its rating, stats, aptitudes and skills,
  and the board shows the total rating.
- **Compare**: put two builds side by side on a track, either your trained umas, your plan or a made-up one
  with stats typed by hand (you can copy a trained uma and change it). It shows which skills differ and what
  they should be worth, and only calls one better when it loses nowhere. The **Simulate** button also runs
  races in your browser and shows how often each skill activates. The engine (a few MB) is downloaded the
  first time you simulate.
- **Your team from Team Trials**: load any Team Trials race file that umadump writes
  (`race_replays/team_stadium/TT-….json`) and your 15 umas appear with their stats, skills and aptitudes. Only your
  team is kept; no trainer names or account ids are saved.
- **Skill warnings**: each slot of your team is marked with ✕ for skills that can never activate on that track or
  style, and ⚠ for the ones that activate rarely; hover to see which. Percentages (and the ⚠ threshold you choose)
  come from the simulation and are estimates.
- **Team analysis**: your umas of each track race together; each gets estimated points (skills plus finishing
  place), the three lowest are marked and the best of each track is suggested as Ace. Comparing A and B shows your
  team's estimated points with one or the other. Rivals are made up: it is not the official score.
- **Rating and rank**: umas show their evaluation score and rank (A, SS, UG, UF1…). Trained umas use the
  value from your data; the ones typed by hand are calculated from stats, unique level and skills.
- **Deck**: six cards (the last one borrowed), copy and paste between umas, named saved decks.
- **Skills**: click a skill for its activation conditions, effects and where it comes from. Golds are only
  available if the uma, its potential, the deck or the scenario gives them; otherwise only the white
  version can be inherited. Evolved skills can be targeted directly.
- **Released content only**: recommendations use what is already out on Global. To plan ahead, tick
  *Show cards / umas not released yet* in the search window (their dates are estimates).
- **What to buy**: every gold you can get is listed first, then the whites. Evolved skills sit in a compact
  list and leave it once you add them.
- **Recommend parents**: proposes pairs from your trained umas by low aptitudes, the sparks you are
  missing, discounts on skills you already have, affinity and the blue stat you pick. It shows the uma on
  top with its 10 aptitudes: the ones raised by pink sparks change, and the ones already at A appear in
  gold because they could reach S through events. You can also require a green spark such as
  *564 Escapades* in a parent or grandparent.
- **Inheritance tree**: a separate tab for a target uma, its two parents and four grandparents, whether you are
  building an uma to race or a future parent. Choose the pink spark you want in each box and your trained umas
  that match show up beside it (for a parent, their own parents have to match too); if none does, the box tells
  you to train it. Mix trained umas with umas still to be trained and their assumed pinks. It shows the
  aptitudes each one starts with, how many G1 races it can run (C or better on surface and distance) and which
  it cannot, the G1 each trained uma has won, affinity, and the skills from your list that can be inherited.
- **Cards you could use**: suggestions while the deck still has a free slot.
- **Team image**: the *Image* button draws your 15 umas (portrait, running style and six cards each) in one
  picture and copies it to the clipboard, ready to paste into a chat. No file is saved.
- **Your recommended skills**: the *Recommended* button in the header chooses which skills get
  recommended. The project list is the starting point: editing it creates your own copy. Click a skill to
  read its conditions and press **+** to add it; skills exclusive to the group's distance, surface or
  running style come first, and only skills already out on Global are offered. Groups mix **style + track**
  (Sprint to Long, plus Dirt) for skills that depend on position; a group does not offer again what
  General, its style or its track already covers. You can also add or remove
  skills from the details of any skill; create, rename, duplicate or delete lists, and
  **export / import** them as small `.json` files to share (they contain no teams or personal data).

## Status labels

| Label | Meaning |
|---|---|
| Sure | unique, innate, unlocked potential, or an event of a card in your deck |
| By hint / event | can happen, depends on luck |
| Needs potential | the uma gives it at a higher potential level |
| Bring by INHERITANCE | not given by the uma or deck; you need a spark in a parent or grandparent |
| Gold: only the white inherits | golds cannot be inherited |
| Only the white | the uma or deck gives the white version, not the gold |
| Scenario only | obtained in certain scenarios |
| Not available | none of the above |

## Known limits

- SP costs are the base cost, without hint-level discounts.
- Recommendations come from a simple scoring system. It is a helper, not a race simulator.
- Activation warnings check style, distance, surface and course data; the race itself is not simulated.
- Parent affinity does not include the bonus for shared G1 races.
- The inheritance tree does not check calendar clashes between races, and only your own trained umas are searched
  (no borrowed parents).
- Skills granted by race or scenario sparks are not considered.
- The game data is updated weekly from public sources; brand-new content can take a few days to appear.

## Run it offline or host it yourself

It is a static site: download the repository (**Code → Download ZIP**), extract it and double-click
`index.html`, or serve the folder with any static host. Images are loaded from GameTora, so they need an
internet connection.

## For contributors

- `index.html`, `estilos.css`, `app.js`: interface · `logica.js`: game rules · `comparar.js`: compare tab · `herencia.js`: inheritance tab · `i18n.js`: texts
- `data.js` and `cm.json` are **generated** by `python actualizar_datos.py` (standard library only; use
  `--forzar` to download everything again). A GitHub workflow runs it every Monday and commits the result.
- The updater is polite: it checks indexes first, respects `robots.txt`, waits 2 seconds between requests
  and stops if a site answers 401, 403 or 429.
- `valores.js` holds the rating value of each skill and the rank thresholds, taken once from the game
  database published by uma.moe. The updater does not refresh it yet.
- `simulador/` holds the race simulator. `simulador/salida/` is its compiled output (engine and game data),
  built by the *Construir simulador* workflow (run it by hand from **Actions** after a game update). The engine is
  [kachi-dev/uma-race-simulator](https://github.com/kachi-dev/uma-race-simulator) (MIT); the build patch, the filler
  rivals and the skill point values follow [pant4321/uma-legacy](https://github.com/pant4321/uma-legacy) (Apache 2.0).
  Both licenses are copied next to the compiled engine.
- `uma_moe_grupos.json` is the default recommendation list.
- `cm.json` lists the Japanese Champions Meetings with their course and the skills that depend on it,
  built from GameTora data. The page does not use it yet.
- Issues and pull requests are welcome. Please do not commit personal data (umadump exports, trainer IDs).

## Credits and disclaimer

Game data from [GameTora](https://gametora.com/umamusume) and [uma.moe](https://uma.moe); images are loaded
from GameTora. Original idea: [uma-tt-team-builder](https://ekzb001.github.io/uma-tt-team-builder/). Data
export: [umadump](https://github.com/Werseter/umadump).

This is a fan project, not affiliated with Cygames, GameTora or uma.moe. *Uma Musume Pretty Derby*, its
images and its game data belong to Cygames. The data here was collected from public pages; if you own any
of these sources and want something removed, please open an issue.
