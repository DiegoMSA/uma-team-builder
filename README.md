# Uma Team Builder

A planner for Uma Musume **Team Trials** teams (5 categories × 3 umas). For each uma you choose a support
deck and the skills you want; the tool tells you which ones you already get, which ones you must bring
through inheritance, and which parents to use. The interface is in Spanish and English (ES / EN button in
the header); skill names and descriptions are always in English.

## Run it

Double-click `index.html`. No server and nothing to install; you only need an internet connection for the
images. It also works when hosted as a static site (for example GitHub Pages).

Everything you enter stays in your browser (`localStorage`). To move your teams to another browser or
folder, use **Save / share** → download the teams file, then load it in the other one.

## What you see

- **Board**: the 15 Team Trials umas at once, one column per category (Sprint, Mile, Medium, Long,
  Dirt), each with portrait, running style, number of wanted skills, deck cards and warnings. Click one to
  edit it; drag them to swap places.
- **Scenario / Content**: shows the skills of the selected scenario and counts them as one more source.
  The content filter shows what is available today, today plus what is coming with the next scenario, or
  only the new content. Future dates are estimates.
- **Deck**: copy and paste between umas, and save named decks. Pasting skips cards of the same character
  as the uma.
- **Skills**: click one to see its activation conditions, effects and where it comes from. Golds can only
  be requested if the uma, its potential, the deck or the scenario gives them; the white of an added gold
  cannot be added on its own. Evolved skills can be wanted directly; the SP of the gold is counted and the
  evolution conditions are checked against the slot.
- **Statuses**: *Sure* (unique, innate, unlocked potential or a deck card event), *By hint / event*
  (luck), *Needs potential*, *Bring by INHERITANCE* (the uma and deck do not give it, so you need a spark
  in a parent or grandparent), *Gold: only the white inherits*, *Only the white* (you have the white but
  not the gold), *Scenario only*, *Not available*.
- **Cards you could use**: while the deck has a free slot, with an Add button. If a borrowed card is
  already chosen, only your own cards are suggested.
- **Summary**: all slots in one view, with the inheritance, potential and missing cards.
- **Recommend parents**: with `trained_chara_data.json` loaded, it proposes pairs of your trained umas
  according to low aptitudes, sparks for the skills you are missing, discounts for skills you already
  have, the general recommended skills, the blue stat you pick and affinity. Pick one and its best
  partners are listed. The uma is shown on top with its 10 aptitudes: the ones raised by pink sparks
  change, and the ones already at A are shown in gold because they could reach S through events. You can
  look for pink sparks for S, filter 9★ blue sparks, sort by skills or affinity, and require a green spark
  (for example 564 Escapades) in a parent or a grandparent.
- **Recommendation lists** (button *Lists*): the list in use decides which skills are recommended. A
  default list is included (`uma_moe_grupos.json`). You can create an empty one, duplicate, rename and
  delete lists, edit their groups (general, per style, per distance, dirt and style + distance combos) by
  searching among inheritable skills, and **export / import** a list as a `.json` file. That file contains
  only the list: no teams, decks or chosen skills. Your lists are saved in your browser; the default one is
  read-only (duplicate it to change it).

## Load your own data (umadump)

Button **My data**, then drag the files exported by
[umadump](https://github.com/Werseter/umadump):

| File | Used for |
|---|---|
| `support_card_data.json` | which support cards you own and their limit break |
| `card_data.json` | which umas you own and their potential |
| `trained_chara_data.json` | your trained umas: used as parents and to compare skills |

Files are read in your browser and never uploaded. The trainer ID is not stored. If you do not use
umadump you can mark what you own with ☆ in the search windows. Without `card_data.json`, trained umas
are treated as owned with potential 5.

## Update the data

```powershell
python actualizar_datos.py
```

Only the Python standard library is needed; it takes under a minute.

| Option | Effect |
|---|---|
| (none) | downloads only what changed |
| `--forzar` | downloads everything again; use it only if something looks wrong |

It generates `data.js` (everything the page needs) and `cm.json` (see below). The GitHub workflow
*Actualizar datos* does the same once a week and commits both files if they changed; it can also be started
by hand from the **Actions** tab. Pull before editing locally so you do not collide with it.

How it behaves with the sources:

- It looks at the indexes first. If nothing changed, it downloads nothing.
- It respects `robots.txt`, identifies itself as `uma-team-builder`, waits 2 seconds between requests and
  stops if a site answers 401, 403 or 429.

### Champions Meeting data (not shown on the page)

`cm.json` lists the Japanese Champions Meetings with their course (racecourse, surface, distance,
direction, season, weather, ground condition) and the skills that depend on that course, the distance or
the surface, plus useful green skills. It is built from GameTora data by evaluating each skill's
conditions against the course. The page does not use it.

## Known limits

- SP is the base cost, without hint-level discounts.
- Recommendations are a simple score of my own (your list, gold, style, distance, acceleration, recovery,
  source). They are a help, not a race simulator. In Team Trials, skills that only trigger on certain
  courses or conditions go last.
- Activation warnings look at style, distance, surface and course data; the race is not simulated.
- Parent affinity does not include the bonus for shared G1 races.
- Skills granted by race or scenario sparks are not considered.
- The reworked scenarios' skills (Racing Spirit in URA, Ignited/Burning Spirit in Unity Cup) are not
  flagged in the sources; they are annotated by hand in `actualizar_datos.py`.

## Files

- `index.html`, `estilos.css`, `app.js`: the interface
- `logica.js`: rules (sources, activation, recommendations, inheritance, umadump reading)
- `i18n.js`: Spanish and English texts, and condition translation
- `uma_moe_grupos.json`: default recommendation list
- `actualizar_datos.py`: generates `data.js` and `cm.json`
- `data.js`, `cm.json`: generated data, do not edit by hand

## Sources and credits

Game data from [GameTora](https://gametora.com/umamusume) and [uma.moe](https://uma.moe). Images are loaded
from GameTora, so they do not show without internet. Original idea:
[uma-tt-team-builder](https://ekzb001.github.io/uma-tt-team-builder/). Data export:
[umadump](https://github.com/Werseter/umadump).

This is a fan project, unaffiliated with Cygames. Uma Musume Pretty Derby, its images and its game data
belong to Cygames. This repository is not affiliated with GameTora or uma.moe, and the data it contains
was collected from their public pages; if you own any of these sources and want something removed, open
an issue.

The site includes `noindex` and a `robots.txt` that disallows crawlers, which only asks search engines not
to list it.
