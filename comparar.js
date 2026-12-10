/* Pestana «Comparar»: las 15 del tablero arriba y dos builds lado a lado (entrenadas o teoricas).
   Las reglas de puntos y el veredicto estan en logica.js; las activaciones, en simulador.js (solo local). */
(function (root) {
  'use strict';

  const GRADES = ['S', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const SIDES = { a: 'A', b: 'B' };

  function create(env) {
    const { D, L, G, t, esc, $, state, owned, save, team, TT, vetOf, putVet, umaImg, umaLabel, skillChip, points, warnText, STAT_NAMES, STYLE_SHORT } = env;
    let ui = null;           // ventana abierta: { mode: 'source' | 'skill', side, tab, q }
    // simulacion de carreras: opciones, avance y ultimo resultado
    const sim = { races: 1000, teamRaces: 300, strength: 1, place: null, progress: null, error: null, result: null };
    const local = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    // analisis de las 15 del tablero: resultado de cada build ya simulada
    const squad = { progress: null, error: null, cache: new Map(), version: null, list: false };
    const busy = () => sim.progress != null || squad.progress != null;   // los hilos atienden una tanda a la vez

    // las simulaciones se quedan en el navegador al recargar; no van en la copia de seguridad (se pueden repetir)
    const SAVED = 3;          // subir si cambia el motor o sus rivales, para descartar lo guardado
    const KEEP = 60;          // cuantas pistas analizadas se recuerdan
    const RACES = [300, 1000, 3000];
    const cacheKey = job => `${sim.teamRaces}:${JSON.stringify(job)}`;
    const keep = () => env.store.set('utb.sim', {
      v: SAVED, races: sim.races, teamRaces: sim.teamRaces, strength: sim.strength, result: sim.result, version: squad.version, cache: [...squad.cache].slice(-KEEP),
    });
    function restore() {
      const kept = env.store.get('utb.sim', null);
      if (kept?.v !== SAVED) return;
      const runner = r => !!r?.hits && Array.isArray(r.places);
      const valid = r => r?.races > 0 && runner(r) && Array.isArray(r.unknown) && Array.isArray(r.mates) && r.mates.every(runner);
      if (RACES.includes(kept.races)) sim.races = kept.races;
      if (RACES.includes(kept.teamRaces)) sim.teamRaces = kept.teamRaces;
      if ([1, 1.08, 1.15].includes(kept.strength)) sim.strength = kept.strength;
      squad.version = kept.version;
      (Array.isArray(kept.cache) ? kept.cache : []).forEach(([job, res]) => { if (valid(res)) squad.cache.set(job, res); });
      const r = kept.result;
      if (!valid(r?.sides?.a) || !valid(r.sides.b) || !Array.isArray(r.mates)) return;
      const a = cleanBuild(r.builds?.a), b = cleanBuild(r.builds?.b), mates = r.mates.map(cleanBuild);
      if (a && b && mates.every(Boolean)) sim.result = { ...r, builds: { a, b }, mates };
    }

    const other = side => (side === 'a' ? 'b' : 'a');
    const model = () => state.compare;
    const trackName = key => L.DIST_NAMES[key];
    const aptKeys = (key, style) => [key === 'dirt' ? 'dirt' : 'turf', key === 'dirt' ? 'mile' : key, style];
    const ownUnique = uma => uma.uniq[uma.uniq.length - 1];
    const isOwnUnique = id => G.isUnique(D.skills[id]) && !D.skills[id].orig;

    /* ---------- builds ---------- */

    const emptyTeam = () => Object.fromEntries(TT.map(k => [k, [null, null, null]]));
    // bajo que porcentaje de activacion avisa el ⚠ (lo elige el usuario)
    const RARE_STEPS = [20, 30, 40, 50, 60, 70];
    const blank = () => ({ key: 'sprint', a: null, b: null, slot: null, team: emptyTeam(), rare: 40 });

    // el equipo que tienes puesto en el juego: entrenadas o hechas a mano, sin repetir personaje
    function cleanTeam(x) {
      const out = emptyTeam();
      const seen = new Set();
      TT.forEach(k => [0, 1, 2].forEach(i => {
        const e = x?.[k]?.[i];
        const own = e?.own ? cleanBuild(e.own) : null;
        const uma = e && (own?.uma === e.card || Number.isInteger(e.vet)) ? G.umaById.get(e.card) : null;
        if (!uma || seen.has(uma.cid)) return;
        seen.add(uma.cid);
        const style = e.style in L.STYLES ? e.style : 'pace';
        out[k][i] = own?.uma === e.card ? { card: e.card, style, own } : { vet: e.vet, card: e.card, style };
      }));
      return out;
    }

    function cleanBuild(x) {
      if (!x || !G.umaById.has(x.uma) || !/^[SA-G]{10}$/.test(x.apt)) return null;
      const num = (v, max) => Math.min(max, Math.max(0, Math.round(Number(v) || 0)));
      return {
        uma: x.uma, vet: Number.isInteger(x.vet) ? x.vet : null, source: ['vet', 'plan', 'trials'].includes(x.source) ? x.source : 'manual',
        edited: x.edited === true, style: x.style in L.STYLES ? x.style : 'pace', rarity: num(x.rarity, 5) || 3,
        stats: [0, 1, 2, 3, 4].map(i => num(x.stats?.[i], 3000)), apt: x.apt,
        skills: (Array.isArray(x.skills) ? x.skills : []).filter(s => Array.isArray(s) && D.skills[s[0]]).slice(0, 80).map(([id, level]) => [Number(id), num(level, 10) || 1]),
      };
    }
    function clean(x) {
      const out = blank();
      if (!x || typeof x !== 'object') return out;
      if (TT.includes(x.key)) out.key = x.key;
      out.a = cleanBuild(x.a);
      out.b = cleanBuild(x.b);
      if (TT.includes(x.slot?.key) && [0, 1, 2].includes(x.slot.i)) out.slot = { key: x.slot.key, i: x.slot.i, game: x.slot.game === true };
      out.team = cleanTeam(x.team);
      if (RARE_STEPS.includes(x.rare)) out.rare = x.rare;
      return out;
    }

    function fromVet(vet, style) {
      return cleanBuild({
        uma: vet.card, vet: vet.id, source: 'vet', style: style || G.vetStyle(vet), rarity: vet.rarity,
        stats: vet.stats, apt: G.vetApt(vet), skills: vet.skills.map((id, n) => [id, vet.levels?.[n] || 1]),
      });
    }
    // lo que estas armando: tu unica y las habilidades que quieres; los stats, los de la entrenada del puesto si hay
    function fromPlan(key, i) {
      const slot = team(key)[i];
      const uma = G.umaById.get(slot.uma);
      if (!uma) return null;
      const vet = vetOf(slot);
      return cleanBuild({
        uma: uma.id, source: 'plan', style: slot.style || 'pace', rarity: vet?.rarity || 3, stats: vet?.stats, apt: vet ? G.vetApt(vet) : uma.apt,
        skills: [ownUnique(uma), ...slot.wanted].map((id, n) => [id, n === 0 ? 4 : 1]),
      });
    }
    const fromUma = uma => cleanBuild({
      uma: uma.id, source: 'manual', apt: uma.apt, skills: [[ownUnique(uma), 4]],
      style: Object.keys(L.STYLES).sort((a, b) => GRADES.indexOf(uma.apt[L.APT[a]]) - GRADES.indexOf(uma.apt[L.APT[b]]))[0],
    });

    // desde un puesto del tablero: A es lo que corre ahi (la entrenada, o tu plan)
    function fromSlot(key, i) {
      const slot = team(key)[i];
      const vet = vetOf(slot);
      const m = model();
      m.key = key;
      m.slot = { key, i, game: false };
      m.a = vet ? fromVet(vet, slot.style) : fromPlan(key, i);
    }

    const gameVet = e => owned.vets.find(v => v.id === e.vet && v.card === e.card);
    // lo que corre en un puesto de «mi equipo»
    function entryBuild(e) {
      if (!e) return null;
      if (e.own) return { ...copyOf(e.own), style: e.style };
      const vet = gameVet(e);
      return vet ? fromVet(vet, e.style) : null;
    }
    // lo que se guarda en el puesto: la entrenada tal cual, o una copia a mano
    function entryOf(b) {
      const vet = b.source === 'vet' && !b.edited && owned.vets.find(v => v.id === b.vet);
      return vet ? { vet: vet.id, card: vet.card, style: b.style }
        : { card: b.uma, style: b.style, own: { ...copyOf(b), source: b.source === 'trials' && !b.edited ? 'trials' : 'manual', vet: null, edited: false } };
    }
    const bySkill = list => [...list].sort((a, b) => a[0] - b[0]);
    const sameBuild = (x, y) => !!x && !!y && JSON.stringify([x.uma, x.style, x.rarity, x.stats, x.apt, bySkill(x.skills)]) === JSON.stringify([y.uma, y.style, y.rarity, y.stats, y.apt, bySkill(y.skills)]);
    // donde esta ya ese personaje, fuera del puesto dado
    function usedAt(slots, cid, key, i) {
      for (const k of TT) {
        for (let n = 0; n < 3; n++) {
          if ((k !== key || n !== i) && slots(k, n) === cid) return { key: k, i: n };
        }
      }
      return null;
    }
    const gameCid = (k, n) => G.umaById.get(model().team[k][n]?.card)?.cid;
    const planCid = (k, n) => G.umaById.get(team(k)[n].uma)?.cid;
    const slotName = at => `${trackName(at.key)} ${at.i + 1}`;

    // un puesto de «mi equipo» baja a comparar; la pista la manda A
    function send(key, i, side) {
      const build = entryBuild(model().team[key][i]);
      if (!build) return;
      const m = model();
      if (side === 'a' || !m.a) m.key = key;
      m[side] = build;
      if (side === 'a') m.slot = null;
      redraw();
      $(`.cmp-side[data-side="${side}"]`).scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    const copyOf = b => ({ ...b, stats: [...b.stats], skills: b.skills.map(s => [...s]) });
    // al tocar una entrenada pasa a ser teorica
    const touch = b => { b.edited = true; };

    /* ---------- vista ---------- */

    const sourceText = b => {
      if (b.source === 'vet') return b.edited ? t('cmpSrcEdited', b.vet) : t('cmpSrcVet', b.vet);
      if (b.source === 'trials') return t(b.edited ? 'cmpSrcManual' : 'cmpSrcTrials');
      return t(b.source === 'plan' ? 'cmpSrcPlan' : 'cmpSrcManual');
    };
    const option = (v, label, on) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${esc(label)}</option>`;

    // donde se puede guardar este lado: al puesto del tablero de donde vino, o en «mi equipo» (el de su
    // personaje si cambio algo; si no esta, el primer hueco libre de la pista). Con el equipo completo, nada.
    function putTarget(b) {
      const m = model();
      const cid = G.umaById.get(b.uma).cid;
      const plan = m.slot;
      if (plan && !plan.game && planCid(plan.key, plan.i) === cid) {
        const vet = b.source === 'vet' && !b.edited && owned.vets.find(v => v.id === b.vet);
        if (vet && vetOf(team(plan.key)[plan.i])?.id !== vet.id) return plan;
      }
      const at = usedAt(gameCid, cid);
      if (at) return sameBuild(b, entryBuild(m.team[at.key][at.i])) ? null : { ...at, game: true };
      const i = m.team[m.key].findIndex(e => !e);
      return i < 0 ? null : { key: m.key, i, game: true };
    }
    function putHtml(side) {
      const b = model()[side];
      const put = b && putTarget(b);
      if (!put) return '';
      const where = `${slotName(put)}${put.game ? '' : ` (${t('viewTeams')})`}`;
      return `<button class="primary" data-action="cmpPut" data-side="${side}">${esc(t('cmpPut', where))}</button>`;
    }

    // las de una repeticion se pueden volver a cargar; las escritas a mano, no
    const handMade = e => !!e?.own && e.own.source !== 'trials';

    /* ---------- equipo desde una repeticion de Team Trials ---------- */

    const mineVet = u => owned.vets.find(v => v.id === u.vet && v.card === u.card);
    // cual de los equipos es el tuyo: el que tiene mas entrenadas tuyas; si no se sabe, se pregunta
    function importTrials(teams) {
      if (!teams.length) { env.toast(t('trialsEmpty')); return; }
      const hits = teams.map(x => x.umas.filter(mineVet).length);
      const best = Math.max(...hits);
      if (teams.length === 1) useTrials(teams[0]);
      else if (best > 0 && hits.filter(n => n === best).length === 1) useTrials(teams[hits.indexOf(best)]);
      else { ui = { mode: 'trials', teams }; openUi(); }
    }
    function useTrials({ umas }) {
      const m = model();
      if (TT.some(k => m.team[k].some(handMade)) && !root.confirm(t('trialsReplace'))) return;
      const next = emptyTeam();
      TT.forEach(key => umas.filter(u => u.key === key && G.umaById.has(u.card)).sort((a, b) => a.order - b.order).slice(0, 3).forEach((u, i) => {
        const style = Object.keys(L.STYLES)[u.style - 1] || 'pace';
        const vet = mineVet(u);
        // una entrenada tuya sin cambios queda enlazada; si no, se copia lo que corrio
        next[key][i] = vet && vet.stats.join() === u.stats.join() ? { vet: vet.id, card: u.card, style } : {
          card: u.card, style, own: cleanBuild({ uma: u.card, source: 'trials', style, rarity: u.rarity, stats: u.stats, apt: u.apt || G.umaById.get(u.card).apt, skills: u.skills }),
        };
      }));
      m.team = cleanTeam(next);
      env.closeDialog();
      env.showCompare();
      env.toast(t('trialsLoaded', TT.reduce((n, k) => n + m.team[k].filter(Boolean).length, 0)));
    }
    function openTrialsUi() {
      const team_ = ({ name, umas }, n) => `<button class="cmp-trial" data-action="cmpTrials" data-n="${n}">
          <b>${esc(name || t('trialsNoName', n + 1))}</b>
          <span>${TT.map(k => `<span>${esc(trackName(k))} ${umas.filter(u => u.key === k && G.umaById.has(u.card)).sort((a, b) => a.order - b.order).map(u => umaImg(G.umaById.get(u.card))).join('')}</span>`).join('')}</span></button>`;
      env.openDialog(t('trialsWhich'), `<p class="note">${esc(t('trialsWhichHint'))}</p>${ui.teams.map(team_).join('')}`);
    }

    // soltar A o B sobre un puesto de «mi equipo» lo guarda ahi, reemplazando a quien estuviera
    function replace(side, to) {
      const m = model();
      const b = m[side];
      if (!b) return;
      const uma = G.umaById.get(b.uma);
      const taken = usedAt(gameCid, uma.cid, to.key, to.i);
      if (taken) { env.toast(t('teamTaken', slotName(taken))); return; }
      const old = m.team[to.key][to.i];
      const before = old && G.umaById.get(old.card);
      // una hecha a mano no se puede recuperar de tus datos: se pregunta antes de perderla
      if (handMade(old) && before.cid !== uma.cid && !root.confirm(t('teamReplace', umaLabel(before), slotName(to)))) return;
      m.team[to.key][to.i] = entryOf(b);
      redraw();
      env.toast(t('cmpPlaced', slotName(to)));
    }

    // rating y nota: el del juego si es una entrenada sin tocar; si no, calculado aqui
    const badge = total => {
      const grade = G.ratingGrade(total);
      return grade ? `<span class="rank r-${grade[0]}">${grade}</span>` : '';
    };
    function ratingHtml(b, extra = '') {
      const vet = b.source === 'vet' && !b.edited ? owned.vets.find(v => v.id === b.vet) : null;
      const calc = G.rating(b);
      const total = vet ? vet.rank : calc?.total;
      if (!total) return extra ? esc(extra) : '';
      const missing = calc?.missing.length ? ` · ${t('ratingMissing', calc.missing.length)}` : '';
      const title = vet ? (calc ? t('ratingReal', points(vet.rank), points(calc.total)) : '') : t('ratingParts', points(calc.stats), points(calc.unique), points(calc.skills)) + missing;
      return `<span title="${esc(title)}">${badge(total)} ${esc(points(total))} ${esc(t('pts'))}${missing && !vet ? ' ⚠' : ''}</span>${extra ? ` · ${esc(extra)}` : ''}`;
    }

    // cada lado: quien es, stats, estilo, aptitudes y habilidades
    function sideHtml(side) {
      const m = model();
      const b = m[side];
      const label = SIDES[side];
      const mark = `<span class="cmp-mark ${side}"></span>`;
      if (!b) return `<div class="cmp-side" data-side="${side}"><h2>${mark}${label}</h2><p class="hint">${esc(t('cmpDropHere'))}</p><p><button class="primary" data-action="cmpPick" data-side="${side}">${esc(t('cmpChoose'))}</button></p></div>`;
      const uma = G.umaById.get(b.uma);
      const [surface, dist] = aptKeys(m.key, b.style);
      const apt = (k, name) => `<label>${esc(name)} <select data-cmp="apt" data-side="${side}" data-k="${k}">${GRADES.map(g => option(g, g, b.apt[L.APT[k]] === g)).join('')}</select></label>`;
      return `<div class="cmp-side" data-side="${side}">
        <div class="cmp-head" draggable="true" data-side="${side}">${umaImg(uma)}<div title="${esc(t('teamDragUp'))}">
          <h2>${mark}${label}: ${esc(umaLabel(uma))}</h2>
          <p class="note"><span class="cmp-rating">${ratingHtml(b)}</span> <span class="cmp-source">${esc(sourceText(b))}</span></p></div>
          <p class="tools">
            <button data-action="cmpPick" data-side="${side}">${esc(t('cmpChange'))}</button>
            <button data-action="cmpCopy" data-side="${side}">${esc(t('cmpCopyAll', SIDES[other(side)]))}</button>
            ${m[other(side)] ? `<button data-action="cmpCopyStats" data-side="${side}">${esc(t('cmpCopyStats', SIDES[other(side)]))}</button>` : ''}
            <span class="cmp-putbox">${putHtml(side)}</span>
            <button data-action="cmpRemove" data-side="${side}">${esc(t('cmpClear'))}</button>
          </p></div>
        <div class="cmp-fields">
          <div class="cmp-stats">${STAT_NAMES.map((name, i) => `<label>${esc(name)}<input type="number" min="0" max="3000" inputmode="numeric" data-cmp="stat" data-side="${side}" data-n="${i}" value="${b.stats[i] || ''}"></label>`).join('')}</div>
          <p class="tools">
            <label>${esc(t('cmpStars'))} <select data-cmp="rarity" data-side="${side}">${[1, 2, 3, 4, 5].map(n => option(n, `${n}★`, b.rarity === n)).join('')}</select></label>
            <label>${esc(t('cmpStyle'))} <select data-cmp="style" data-side="${side}">${Object.keys(L.STYLES).map(s => option(s, STYLE_SHORT[s], b.style === s)).join('')}</select></label>
            ${apt(surface, surface === 'dirt' ? 'Dirt' : 'Turf')}${apt(dist, L.DIST_NAMES[dist])}${apt(b.style, STYLE_SHORT[b.style])}
          </p>
        </div>
        ${skillsHtml(side)}
      </div>`;
    }

    // primero las que no tiene el otro lado (en su color), despues las compartidas (en gris)
    function skillsHtml(side) {
      const m = model();
      const b = m[side];
      const score = G.buildScore(b, m.key);
      const theirs = m[other(side)]?.skills.map(([id]) => id);
      const only = r => !!theirs && !theirs.includes(r.id);
      const chip = r => `<span class="cmp-chip${only(r) ? ` only ${side}` : ''}${r.warns.length ? ' off' : ''}"${r.warns.length ? ` title="${esc(r.warns.map(warnText).join(' · '))}"` : ''}>${skillChip(r.id)}
          ${r.own ? `<select data-cmp="level" data-side="${side}" data-id="${r.id}" aria-label="${esc(t('cmpLevel'))}">${[1, 2, 3, 4, 5, 6].map(n => option(n, `${t('cmpLevel')} ${n}`, r.level === n)).join('')}</select>` : ''}
          <button class="x" data-action="cmpDrop" data-side="${side}" data-id="${r.id}" aria-label="${esc(t('removeShort'))}">×</button></span>`;
      const rows = [...score.rows.filter(only), ...score.rows.filter(r => !only(r))];
      const dead = score.rows.filter(r => r.warns.length)
        .map(r => `<p class="note warn-text">⚠ ${esc(D.skills[r.id].n)}: ${esc(r.warns.map(warnText).join(' · '))}</p>`).join('');
      return `<div class="cmp-skills">
        <p class="tools"><b>${esc(t('cmpSkillsOf', rows.length))}</b> <button data-action="cmpSkills" data-side="${side}">${esc(t('cmpAddSkill'))}</button></p>
        ${rows.length ? `<div class="cmp-chips">${rows.map(chip).join('')}</div>` : `<p class="hint">${esc(t('cmpNoSkills'))}</p>`}${dead}
      </div>`;
    }

    function verdictHtml(r) {
      const names = k => t(k === 'skills' ? 'cmpDimSkills' : k === 'stats' ? 'cmpDimStats' : 'cmpDimApt');
      const of = value => Object.entries(r.parts).filter(([, v]) => v === value).map(([k]) => names(k)).join(', ');
      const lines = [];
      let head;
      if (r.verdict === 'a') head = t('cmpVerdictA', of('a'));
      else if (r.verdict === 'b') head = t('cmpVerdictB', of('b'));
      else if (r.verdict === 'same') head = t('cmpVerdictSame');
      else if (r.verdict === 'nostats') {
        head = t('cmpNoStats');
        lines.push(r.parts.skills === 'same' ? t('cmpSkillsEqual') : t('cmpBySkills', SIDES[r.parts.skills], points(Math.abs(r.diff))));
      } else {
        head = t('cmpVerdictUnclear');
        if (of('a')) lines.push(t('cmpWins', 'A', of('a')));
        if (of('b')) lines.push(t('cmpWins', 'B', of('b')));
        if (of('mixed')) lines.push(t('cmpMixed', of('mixed')));
      }
      return `<p class="cmp-verdict">${esc(head)} <small>${lines.map(esc).join(' ')}</small></p>`;
    }

    // barras enfrentadas: A crece hacia la izquierda y B hacia la derecha; solo se pinta la que gana
    function barRow(name, va, vb, max, show) {
      const bar = (side, v, wins) => `<span class="cmp-track ${side}"><span class="${wins ? `cmp-fill ${side}` : 'cmp-fill'}" style="width:${v ? Math.min(100, v / max * 100) : 0}%"></span></span>`;
      const value = (side, v, wins) => `<span class="cmp-value ${side}${wins ? ' wins' : ''}">${v == null ? '—' : show(v, side)}</span>`;
      const winsA = va != null && vb != null && va > vb, winsB = va != null && vb != null && vb > va;
      return `<div class="cmp-row">${value('a', va, winsA)}${bar('a', va, winsA)}<span class="cmp-name">${esc(name)}</span>${bar('b', vb, winsB)}${value('b', vb, winsB)}</div>`;
    }

    function resultHtml() {
      const m = model();
      if (!m.a || !m.b) return `<p class="hint">${esc(t('cmpNone'))}</p>`;
      const r = G.compareBuilds(m.a, m.b, m.key);

      // marcador: lo esperado segun el Wit; sin Wit en los dos lados, lo que darian si todo activa
      const total = side => (r.withWit ? r[side].expected : r[side].max);
      const lead = total('a') === total('b') ? t('cmpTie') : `${total('a') > total('b') ? 'A' : 'B'} +${points(Math.abs(total('a') - total('b')))}`;
      const under = side => (r[side].chance == null ? t('cmpUnderNoWit', points(r[side].max)) : t('cmpUnder', points(r[side].max), Math.round(r[side].chance * 100)));
      const big = side => `<div class="cmp-big ${side}"><p><span class="cmp-mark ${side}"></span><b>${esc(points(total(side)))}</b></p><small>${esc(under(side))}</small></div>`;
      const score = `<div class="cmp-score">${big('a')}<p>${esc(t(r.withWit ? 'cmpScoreExpected' : 'cmpScoreMax'))}<br><b>${esc(lead)}</b></p>${big('b')}</div>`;

      const kinds = [['unique', t('cmpUnique')], ['gold', t('cmpGold', points(1200))], ['white', t('cmpWhite', 500)]];
      const maxPts = Math.max(1, ...kinds.flatMap(([k]) => [r.a.by[k].pts, r.b.by[k].pts]));
      const pointRows = kinds.map(([k, name]) => barRow(name, r.a.by[k].pts, r.b.by[k].pts, maxPts,
        (v, side) => `<small>${r[side].by[k].n} ·</small> ${esc(points(v))}`)).join('');
      const maxStat = Math.max(1200, ...m.a.stats, ...m.b.stats);
      const statRows = STAT_NAMES.map((name, i) => barRow(name, m.a.stats[i] || null, m.b.stats[i] || null, maxStat, v => String(v))).join('');

      return `${verdictHtml(r)}<div class="cmp-bars">${score}
        <h4>${esc(t('cmpSkillPoints'))}</h4>${pointRows}
        <h4>${esc(t('cmpStatsTitle'))}</h4>${statRows}</div>
        <p class="note">${esc(t('cmpNote'))}</p>`;
    }

    /* ---------- simulacion ---------- */

    const simBuild = b => ({
      chara: G.umaById.get(b.uma).cid, card: b.uma, stats: b.stats, style: Object.keys(L.STYLES).indexOf(b.style) + 1,
      apt: [...b.apt].map(g => 'GFEDCBAS'.indexOf(g) + 1), rarity: b.rarity, skills: b.skills,
    });
    const byCard = (x, y) => x.uma - y.uma;
    const hasStats = b => !!b && b.stats.every(v => v > 0);
    const simJob = (b, track, mates) => ({ track, strength: sim.strength, build: simBuild(b), mates: mates.map(simBuild) });
    const ready = () => ['a', 'b'].every(side => hasStats(model()[side]));

    // en que puesto de la pista corren A y B, para que las otras dos de «mi equipo» las acompanen (-1: sin ellas)
    function simPlaces() {
      const m = model();
      const entries = m.team[m.key];
      if (!entries.some(Boolean)) return { options: [], at: -1 };
      const mine = ['a', 'b'].map(side => G.umaById.get(m[side]?.uma)?.cid);
      const cid = i => G.umaById.get(entries[i]?.card)?.cid;
      // no vale un puesto si A o B repetiria personaje con alguna de las otras dos
      const options = [0, 1, 2].map(i => ({ i, entry: entries[i], free: [0, 1, 2].every(n => n === i || !entries[n] || !mine.includes(cid(n))) }));
      const auto = [...mine.map(c => options.find(o => o.free && o.entry && cid(o.i) === c)), options.find(o => o.free && !o.entry), options.find(o => o.free)].find(Boolean);
      const chosen = sim.place?.key === m.key ? sim.place.i : null;
      const at = chosen === -1 || options[chosen]?.free ? chosen : auto ? auto.i : -1;
      return { options, at };
    }
    // ordenadas por carta, como las espera el resultado
    const matesAt = at => (at < 0 ? [] : model().team[model().key].filter((e, n) => n !== at).map(entryBuild).filter(hasStats).sort(byCard));
    const simSignature = () => {
      const mates = matesAt(simPlaces().at);
      return JSON.stringify([sim.races, ready() && ['a', 'b'].map(side => simJob(model()[side], model().key, mates))]);
    };

    // activaciones y puntos estimados de una corredora: habilidades + puesto de llegada
    function runnerScore(build, runner, races) {
      const rate = id => (runner.hits[id] || 0) / races;
      const count = build.skills.reduce((sum, [id]) => sum + rate(id), 0);
      const skills = Math.round(build.skills.reduce((sum, [id, level]) => sum + rate(id) * G.skillPoints(id, level, build.rarity), 0));
      const place = G.placeScore(runner.places, races);
      return { count, skills, place: place.points, average: place.average, wins: place.wins, points: skills + place.points };
    }
    const decimal = n => n.toLocaleString(state.lang === 'en' ? 'en-US' : 'es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

    // fila de la simulacion: porcentaje de carreras en que se activa, A a la izquierda y B a la derecha
    function simRow(id, va, vb) {
      const bar = (side, v) => `<span class="cmp-track ${side}"><span class="cmp-fill ${side}" style="width:${v == null ? 0 : v}%"></span></span>`;
      const value = (side, v, other_) => `<span class="cmp-value ${side}${v != null && other_ != null && v - other_ >= 5 ? ' wins' : ''}">${v == null ? '—' : `${Math.round(v)} %`}</span>`;
      return `<div class="cmp-row sim">${value('a', va, vb)}${bar('a', va)}<span class="cmp-name">${skillChip(id)}</span>${bar('b', vb)}${value('b', vb, va)}</div>`;
    }

    function simResults() {
      const { sides, builds, mates, version, races, signature } = sim.result;
      const score = side => {
        const me = runnerScore(builds[side], sides[side], sides[side].races);
        const others = mates.reduce((sum, b, i) => sum + runnerScore(b, sides[side].mates[i], sides[side].races).points, 0);
        return { ...me, others, total: me.points + others };
      };
      const sa = score('a'), sb = score('b');
      const big = (side, s) => `<div class="cmp-big ${side}"><p><span class="cmp-mark ${side}"></span><b>${esc(points(s.total))}</b></p></div>`;
      const diff = sb.total - sa.total;
      const verdict = diff === 0 ? '' : `<br><b>${diff > 0 ? 'B' : 'A'} +${esc(points(Math.abs(diff)))}</b>`;
      // una fila por dato; `lower` cuando es mejor el numero chico (el puesto)
      const row = (label, field, show, lower = false) => {
        const better = (x, y) => (show(x[field]) !== show(y[field]) && (lower ? x[field] < y[field] : x[field] > y[field]) ? ' class="wins"' : '');
        return `<p><span${better(sa, sb)}>${esc(show(sa[field]))}</span><small>${esc(label)}</small><span${better(sb, sa)}>${esc(show(sb[field]))}</span></p>`;
      };
      const rows = [
        row(t('simAvgPlace'), 'average', decimal, true),
        row(t('simWins'), 'wins', v => `${Math.round(v * 100)} %`),
        row(t('simCount'), 'count', decimal),
        row(t('simSkillPart'), 'skills', points),
        row(t('simPlacePart'), 'place', points),
        mates.length ? row(t('simOthers'), 'others', points) : '',
      ].join('');

      const rate = (side, id) => (builds[side].skills.some(([x]) => x === id) ? (sides[side].hits[id] || 0) * 100 / sides[side].races : null);
      const ids = side => builds[side].skills.map(([id]) => id);
      const top = id => Math.max(rate('a', id) ?? 0, rate('b', id) ?? 0);
      const group = (title, found) => (found.length ? `<h4>${esc(title)}</h4>${found.sort((x, y) => top(y) - top(x)).map(id => simRow(id, rate('a', id), rate('b', id))).join('')}` : '');
      const a = ids('a'), b = ids('b');
      const unknown = [...new Set([...sides.a.unknown, ...sides.b.unknown])].map(id => D.skills[id]?.n || id);
      const names = mates.map(x => umaLabel(G.umaById.get(x.uma))).join(t('and'));
      return `${signature !== simSignature() ? `<p class="warn-text">⚠ ${esc(t('simStale'))}</p>` : ''}
        <div class="cmp-bars">
          <div class="cmp-score">${big('a', sa)}<p>${esc(t(mates.length ? 'simTeamPts' : 'simUmaPts'))}${verdict}</p>${big('b', sb)}</div>
          <p class="note">${esc(mates.length ? t('simWith', names) : t('simAlone'))}</p>
          <div class="cmp-nums">${rows}</div>
          ${group(t('simBoth'), a.filter(id => b.includes(id)))}${group(t('simOnly', 'A'), a.filter(id => !b.includes(id)))}${group(t('simOnly', 'B'), b.filter(id => !a.includes(id)))}
        </div>
        ${unknown.length ? `<p class="note warn-text">⚠ ${esc(t('simUnknown', unknown.join(', ')))}</p>` : ''}
        <p class="note">${esc(t('simNote', points(races), version))}</p>`;
    }

    // a quien de «mi equipo» reemplazan A y B
    function placePick() {
      const { options, at } = simPlaces();
      if (!options.length) return '';
      const label = o => `${slotName({ key: model().key, i: o.i })}: ${o.entry ? umaLabel(G.umaById.get(o.entry.card)) : t('simEmpty')}`;
      return `<label>${esc(t('simPlace'))} <select data-cmp="simPlace" ${busy() ? 'disabled' : ''}>${options.map(o => `<option value="${o.i}" ${at === o.i ? 'selected' : ''} ${o.free ? '' : 'disabled'}>${esc(label(o))}</option>`).join('')}${option(-1, t('simNoTeam'), at === -1)}</select></label>`;
    }

    const OPTION_OF = { simRaces: 'races', teamRaces: 'teamRaces', simStrength: 'strength' };
    const pick = (name, values) => `<select data-cmp="${name}" ${busy() ? 'disabled' : ''}>${values.map(([v, label]) => option(v, label, sim[OPTION_OF[name]] === v)).join('')}</select>`;
    // la fuerza de los rivales vale para las dos simulaciones
    const rivalsPick = () => `<label title="${esc(t('simRivalsHelp'))}">${esc(t('simRivals'))} ⓘ ${pick('simStrength', [[1, t('simNormal')], [1.08, t('simStrong')], [1.15, t('simVeryStrong')]])}</label>`;

    function simHtml() {
      const m = model();
      if (!m.a || !m.b) return `<p class="hint">${esc(t('cmpNone'))}</p>`;
      const running = sim.progress != null;
      return `<p class="tools cmp-simbar"><b>${esc(t('simTitle'))}</b>
          <label>${esc(t('simRaces'))} ${pick('simRaces', RACES.map(n => [n, String(n)]))}</label>
          ${rivalsPick()}
          ${placePick()}
          <button class="primary" data-action="cmpSim" ${busy() || !ready() ? 'disabled' : ''}>${esc(running ? t('simRunning', Math.round(sim.progress * 100)) : t('simRun'))}</button></p>
        ${ready() ? '' : `<p class="hint">${esc(t('simNeedStats'))}</p>`}
        ${sim.error ? `<p class="warn-text">⚠ ${esc(sim.error === 'missing' ? t('simMissing') : t('simFailed', sim.error))}</p>` : ''}
        ${sim.result ? simResults() : ''}`;
    }
    const drawSim = () => { const box = $('#cmpSim'); if (box) box.innerHTML = simHtml(); };

    async function runSim() {
      if (busy() || !ready()) return;
      const builds = { a: copyOf(model().a), b: copyOf(model().b) };
      const mates = matesAt(simPlaces().at).map(copyOf);
      const key = model().key;
      const signature = simSignature();
      const races = sim.races;
      sim.progress = 0;
      sim.error = null;
      drawSim();
      drawTeam();
      try {
        const jobs = { a: simJob(builds.a, key, mates), b: simJob(builds.b, key, mates) };
        const res = await root.Simulador.run(jobs, races, p => { sim.progress = p; drawSim(); });
        sim.result = { ...res, builds, mates, races, signature };
        keep();
      } catch (error) {
        sim.error = error.message || String(error);
      }
      sim.progress = null;
      drawSim();
      drawTeam();
    }

    /* ---------- mi equipo ---------- */

    // los 15 puestos de «mi equipo en el juego»; las que tienen stats en una pista corren juntas
    const teamSlots = () => TT.flatMap(key => {
      const slots = model().team[key].map((entry, i) => {
        const uma = entry ? G.umaById.get(entry.card) : null;
        const vet = entry && !entry.own ? gameVet(entry) : null;
        return { key, i, entry, uma, vet, build: entryBuild(entry), id: `${key}-${i}`, job: null, res: null };
      });
      // el orden no depende del puesto, para reutilizar lo simulado al intercambiarlas
      const running = slots.filter(s => hasStats(s.build)).sort((a, b) => byCard(a.build, b.build));
      if (running.length) {
        const job = simJob(running[0].build, key, running.slice(1).map(s => s.build));
        const res = squad.cache.get(cacheKey(job));
        running.forEach((s, k) => {
          s.job = job;
          if (res) s.res = { races: res.races, unknown: res.unknown, ...(k ? res.mates[k - 1] : { hits: res.hits, places: res.places }) };
        });
      }
      return slots;
    });

    // avisos de un puesto: ✕ habilidades que ahi no se activan nunca, ⚠ las que se activan poco. Las que no
    // pueden activarse por distancia, superficie o estilo se saben sin simular; el porcentaje, tras analizar
    const needsRain = id => D.skills[id].cond.length > 0 && D.skills[id].cond.every(([pre, con]) => /weather==[234]/.test(`${pre}&${con}`));
    function skillFlags(s) {
      const never = [], rare = [];
      const estimate = s.res ? [t('flagEstimate')] : [];
      const ctx = G.context(s.key, s.build.style);
      s.build.skills.forEach(([id]) => {
        if (G.isNegative(D.skills[id])) return;
        const name = `${D.skills[id].n}${isOwnUnique(id) ? ` (${t('flagUnique')})` : ''}`;
        const warns = G.warnings(id, ctx);
        const off = warns.find(w => w.code === 'noActivate');
        if (off) { never.push(`${name}: ${warnText(off)}`); return; }
        if (s.res && !s.res.unknown.includes(id)) {
          const rate = (s.res.hits[id] || 0) / s.res.races;
          // la simulacion corre siempre con sol: de las de otro clima no sale un porcentaje fiable
          if (rate < model().rare / 100) rare.push(`${name}: ${needsRain(id) ? t('flagWeather') : `${Math.round(rate * 100)} %`}`);
        } else if (warns.length) rare.push(`${name}: ${warns.map(warnText).join(' · ')}`);
      });
      const flag = (kind, icon, title, list, after = []) => (list.length
        ? `<span class="cmp-flag ${kind}" title="${esc([title, ...list.map(x => `• ${x}`), ...after].join('\n'))}">${icon} ${list.length}</span>` : '');
      const both = flag('never', '✕', t('flagNever'), never) + flag('rare', '⚠', t('flagRare', model().rare), rare, estimate);
      return both && `<span class="cmp-flags">${both}</span>`;
    }

    function flagLegend(pending, analysed) {
      const steps = `<select data-cmp="rare" aria-label="${esc(t('flagStep'))}">${RARE_STEPS.map(n => option(n, `${n} %`, model().rare === n)).join('')}</select>`;
      // sin el motor local no hay porcentajes que ajustar
      const rare = local ? `${esc(t('flagUnder'))} ${steps} ${esc(t('flagOfRaces'))}` : esc(t('flagRareShort'));
      return `<p class="note"><span class="cmp-flag never">✕</span> ${esc(t('flagNeverShort'))} · <span class="cmp-flag rare">⚠</span> ${rare}. ${esc(t('flagHover'))}${local && pending ? ` ${esc(t('flagAnalyze'))}` : ''}</p>
        ${local && analysed ? `<p class="note"><span class="cmp-ace">★ Ace</span> ${esc(t('aceShort'))}. ${esc(t('flagDisclaimer', sim.teamRaces))}</p>` : ''}`;
    }

    function teamHtml() {
      const m = model();
      const slots = teamSlots();
      const ranked = slots.filter(s => s.res).map(s => ({ ...s, ...runnerScore(s.build, s.res, s.res.races) })).sort((a, b) => b.points - a.points);
      const place = new Map(ranked.map((s, n) => [s.id, { ...s, n: n + 1 }]));
      const low = n => ranked.length >= 6 && n > ranked.length - 3;
      const tagClass = n => (low(n) ? ' bad' : n <= 3 ? ' ok' : '');
      const pending = slots.filter(s => s.job && !s.res).length;
      // Ace sugerida: la que mas puntos hace en su pista (hace falta con quien compararla)
      const aces = new Set(TT.map(key => ranked.filter(s => s.key === key)).filter(list => list.length > 1).map(list => list[0].id));
      const attrs = s => `data-key="${s.key}" data-i="${s.i}"`;
      // los botones que bajan la uma a comparar (lo mismo que arrastrarla)
      const sendButtons = s => ['a', 'b'].map(side => `<button class="cmp-send ${side}" data-action="cmpSend" data-side="${side}" ${attrs(s)} title="${esc(t('teamSend', SIDES[side]))}" aria-label="${esc(t('teamSend', SIDES[side]))}">↓${SIDES[side]}</button>`).join('');

      const flags = new Map(slots.filter(s => s.build).map(s => [s.id, skillFlags(s)]));
      const flagged = [...flags.values()].some(Boolean);

      const tile = s => {
        const sel = s.uma && m.a && G.umaById.get(m.a.uma).cid === s.uma.cid ? ' sel' : '';
        const open = `class="tile cmp-tile${sel}" role="button" tabindex="0" data-action="cmpEdit" ${attrs(s)}`;
        if (!s.uma) return `<div ${open.replace('cmp-tile', 'cmp-tile empty')}><span class="portrait"></span><span class="tile-info"><b>+ ${esc(t('umaN', s.i + 1))}</b></span></div>`;
        const r = place.get(s.id);
        const score = r ? `<span title="${esc(t('teamDetail', points(r.skills), points(r.place), decimal(r.average), decimal(r.count)))}"><span class="tag${tagClass(r.n)}">#${r.n}</span> ${esc(t('teamPts', points(r.points)))}</span>` : '';
        const ace = aces.has(s.id) ? `<span class="cmp-ace" title="${esc(t('aceHint'))}">★ Ace</span>` : '';
        const rank = score || flags.get(s.id) ? `<span class="counts">${score}${ace}${flags.get(s.id) || ''}</span>` : '';
        const about = !s.build ? esc(t('teamNoVet')) : !s.job && !s.vet ? esc(t('teamNoStats')) : ratingHtml(s.build, s.vet ? '' : t(handMade(s.entry) ? 'teamManual' : 'teamFromTrials'));
        return `<div ${r && low(r.n) ? open.replace('cmp-tile', 'cmp-tile cmp-low') : open} ${s.build ? 'draggable="true"' : ''}>
          <span class="portrait">${umaImg(s.uma)}<span class="strat s-${s.entry.style}">${STYLE_SHORT[s.entry.style]}</span></span>
          <span class="tile-info"><b title="${esc(umaLabel(s.uma))}">${esc(umaLabel(s.uma))}</b>
            <small>${about}</small>${rank}</span>
          ${s.build ? `<span class="cmp-sends">${sendButtons(s)}</span>` : ''}</div>`;
      };
      const board = TT.map(key => `<div class="tt-col"><h2>${esc(trackName(key))}</h2>${slots.filter(s => s.key === key).map(tile).join('')}</div>`).join('');

      const label = squad.progress != null ? t('simRunning', Math.round(squad.progress * 100)) : t(!pending && ranked.length ? 'teamDone' : 'teamAnalyze');
      const tools = [
        `<label class="button" title="${esc(t('trialsLoadHint'))}">${esc(t('trialsLoad'))} <input type="file" id="trialsFile" accept=".json,application/json" hidden></label>`,
        local && `<label>${esc(t('simRaces'))} ${pick('teamRaces', RACES.map(n => [n, String(n)]))}</label>`,
        local && rivalsPick(),
        local && `<button class="primary" data-action="cmpTeam" ${busy() || !pending ? 'disabled' : ''}>${esc(label)}</button>`,
        `<button data-action="cmpGuide">${esc(t('guideOpen'))}</button>`,
      ].filter(Boolean).join('');

      const top = ranked.length ? `<details class="cmp-top" ${squad.list ? 'open' : ''}><summary data-action="cmpTop">${esc(t('teamTop', ranked.length))}</summary>
          <ol>${ranked.map((s, n) => `<li><span class="tag${tagClass(n + 1)}">#${n + 1}</span>
            <span class="cmp-who">${esc(umaLabel(s.uma))}</span><small>${esc(slotName(s))}</small>
            <b>${esc(points(s.points))}</b><small title="${esc(t('teamDetail', points(s.skills), points(s.place), decimal(s.average), decimal(s.count)))}">${esc(t('teamShort', decimal(s.average), decimal(s.count)))}</small><span class="cmp-sends">${sendButtons(s)}</span></li>`).join('')}</ol></details>` : '';

      return `<p class="tools"><b>${esc(t('teamTitle'))}</b> <small class="grow">${esc(t(owned.vets.length ? 'teamHint' : 'teamNoData'))}</small>${tools}</p>
        <div class="cmp-board">${board}</div>
        ${flagged || ranked.length ? flagLegend(pending, ranked.length) : ''}
        ${squad.error ? `<p class="warn-text">⚠ ${esc(squad.error === 'missing' ? t('simMissing') : t('simFailed', squad.error))}</p>` : ''}
        ${top}
        ${ranked.length ? `<p class="note">${pending ? `${esc(t('teamPending', pending))} ` : ''}${esc(t('teamNote', sim.teamRaces))}</p>` : ''}`;
    }
    const drawTeam = () => { const box = $('#cmpTeam'); if (box) box.innerHTML = teamHtml(); };

    // simula las pistas a las que les falte; las demas se reutilizan
    async function runTeam() {
      if (busy()) return;
      const todo = Object.fromEntries(teamSlots().filter(s => s.job && !s.res).map(s => [s.key, s.job]));
      const races = sim.teamRaces;
      if (!Object.keys(todo).length) return;
      squad.progress = 0;
      squad.error = null;
      drawTeam();
      drawSim();
      try {
        const { sides, version } = await root.Simulador.run(todo, races, p => {
          squad.progress = p;
          const button = $('[data-action="cmpTeam"]');
          if (button) button.textContent = t('simRunning', Math.round(p * 100));
        });
        if (squad.version !== version) squad.cache.clear();   // otro motor: lo anterior ya no vale
        squad.version = version;
        Object.entries(todo).forEach(([key, job]) => squad.cache.set(cacheKey(job), sides[key]));
        keep();
      } catch (error) {
        squad.error = error.message || String(error);
      }
      squad.progress = null;
      drawTeam();
      drawSim();
    }

    function render() {
      const m = model();
      $('#compare').innerHTML = `
        <div class="cmp-result cmp-team" id="cmpTeam">${teamHtml()}</div>
        <p class="tools"><b>${esc(t('cmpTrack'))}:</b> <span class="langs">${TT.map(k => `<button data-action="cmpKey" data-key="${k}" class="${m.key === k ? 'on' : ''}">${esc(trackName(k))}</button>`).join('')}</span></p>
        <div class="cmp-sides">${sideHtml('a')}${sideHtml('b')}</div>
        ${m.a && m.b ? `<p class="note">${esc(t('cmpLegend'))}</p>` : ''}
        <div class="cmp-result" id="cmpResult">${resultHtml()}</div>
        ${local ? `<div class="cmp-result cmp-sim" id="cmpSim">${simHtml()}</div>` : ''}`;
    }
    const redraw = () => { save(); render(); };

    // al escribir stats solo se rehace el resultado, para no perder el campo en el que estas
    function change(el) {
      const { cmp, side } = el.dataset;
      if (cmp in OPTION_OF) {
        sim[OPTION_OF[cmp]] = Number(el.value);
        keep();
        drawSim();
        drawTeam();
        return;
      }
      if (cmp === 'simPlace') {
        sim.place = { key: model().key, i: Number(el.value) };
        drawSim();
        return;
      }
      if (cmp === 'rare') {
        model().rare = Number(el.value);
        save();
        drawTeam();
        return;
      }
      if (cmp === 'gameStyle') {
        const entry = model().team[ui.key][ui.i];
        if (entry) { entry.style = el.value; redraw(); }
        return;
      }
      const b = model()[side];
      if (!b) return;
      if (cmp === 'stat') b.stats[Number(el.dataset.n)] = Math.min(3000, Math.max(0, Math.round(Number(el.value) || 0)));
      else if (cmp === 'apt') b.apt = b.apt.slice(0, L.APT[el.dataset.k]) + el.value + b.apt.slice(L.APT[el.dataset.k] + 1);
      else if (cmp === 'style') b.style = el.value;
      else if (cmp === 'rarity') b.rarity = Number(el.value);
      else if (cmp === 'level') b.skills.forEach(s => { if (s[0] === Number(el.dataset.id)) s[1] = Number(el.value); });
      // cambiar de estilo no convierte una entrenada en teorica: puede correr con otro
      if (cmp !== 'style') touch(b);
      if (cmp === 'style' || cmp === 'level' || cmp === 'rarity') { redraw(); return; }
      save();
      const box = $(`.cmp-side[data-side="${side}"]`);
      box.querySelector('.cmp-source').textContent = sourceText(b);
      box.querySelector('.cmp-rating').innerHTML = ratingHtml(b);
      box.querySelector('.cmp-putbox').innerHTML = putHtml(side);
      $('#cmpResult').innerHTML = resultHtml();
      drawSim();
    }

    /* ---------- ventanas ---------- */

    function openUi() {
      env.setPicker({ kind: 'compare' });
      if (ui.mode === 'trials') { openTrialsUi(); return; }
      if (ui.mode === 'team') { openTeamUi(); return; }
      const tab = (v, label) => `<button data-action="cmpTab" data-v="${v}" class="${ui.tab === v ? 'on' : ''}">${esc(label)}</button>`;
      const tabs = ui.mode === 'source' ? `<p><span class="langs">${owned.vets.length ? tab('vets', t('cmpFromTrained')) : ''}${tab('plan', t('cmpFromTeams'))}${tab('uma', t('cmpFromUma'))}</span></p>` : '';
      env.openDialog(`${t(ui.mode === 'source' ? 'cmpChoose' : 'cmpAddSkill')} · ${SIDES[ui.side]}`,
        `${tabs}<div class="filters"><input type="search" data-input="cmpq" placeholder="${esc(t('cmpSearch'))}" value="${esc(ui.q)}" autocomplete="off"></div><div id="cmpResults" class="results"></div>`);
      results();
    }

    function openTeamUi() {
      const entry = model().team[ui.key][ui.i];
      const head = entry ? `<p class="tools"><label>${esc(t('cmpStyle'))} <select data-cmp="gameStyle">${Object.keys(L.STYLES).map(s => option(s, STYLE_SHORT[s], entry.style === s)).join('')}</select></label>
          <button data-action="cmpEmpty">${esc(t('teamRemove'))}</button></p>` : '';
      if (!owned.vets.length) ui.tab = 'manual';
      const tab = (v, label) => `<button data-action="cmpTeamTab" data-v="${v}" class="${ui.tab === v ? 'on' : ''}">${esc(label)}</button>`;
      const tabs = owned.vets.length ? `<p><span class="langs">${tab('vets', t('cmpFromTrained'))}${tab('manual', t('teamByHand'))}</span></p>`
        : `<p class="hint">${esc(t('teamNoData'))} <button data-action="data">${esc(t('teamLoad'))}</button></p>`;
      // a mano: se puede traer lo que ya armaste abajo, o empezar con una uma en blanco
      const fromSides = ['a', 'b'].map(side => {
        const b = model()[side];
        return b && !usedAt(gameCid, G.umaById.get(b.uma).cid, ui.key, ui.i)
          ? `<button data-action="cmpFromSide" data-side="${side}">${esc(t('teamFromSide', SIDES[side], umaLabel(G.umaById.get(b.uma))))}</button>` : '';
      }).join('');
      const manual = `${fromSides ? `<p class="tools">${fromSides}</p>` : ''}${ui.tab === 'manual' ? `<p class="note">${esc(t('teamByHandHint'))}</p>` : ''}`;
      env.openDialog(slotName(ui), `${head}${tabs}${manual}<div class="filters"><input type="search" data-input="cmpq" placeholder="${esc(t('cmpSearch'))}" value="${esc(ui.q)}" autocomplete="off"></div><div id="cmpResults" class="results"></div>`);
      results();
    }

    function teamResults(box, q) {
      const entry = model().team[ui.key][ui.i];
      const surface = ui.key === 'dirt' ? 'dirt' : 'turf';
      const dist = ui.key === 'dirt' ? 'mile' : ui.key;
      box.className = 'results grid';
      if (ui.tab === 'manual') {
        const today = new Date().toISOString().slice(0, 10);
        return D.umas.filter(u => G.isReleased(u, today) && (!q || L.norm(umaLabel(u) + ' ' + u.title).includes(q)))
          .sort((a, b) => a.name.localeCompare(b.name)).map(u => {
            const taken = usedAt(gameCid, u.cid, ui.key, ui.i);
            return `<div class="pick-wrap"><button class="pick" data-action="cmpCreate" data-id="${u.id}" ${taken ? 'disabled' : ''}>${umaImg(u)}<span><b>${esc(umaLabel(u))}</b>
              <small>${esc(u.title || '')}</small>${taken ? `<small class="bad-text">${esc(t('teamTaken', slotName(taken)))}</small>` : ''}</span></button></div>`;
          }).join('');
      }
      return owned.vets.map(v => ({ v, u: G.umaById.get(v.card), fit: G.vetFit(v, ui.key) }))
        .filter(x => x.u && (!q || L.norm(umaLabel(x.u) + ' ' + x.v.memo).includes(q)))
        .sort((a, b) => b.fit - a.fit || b.v.rank - a.v.rank).slice(0, 200)
        .map(({ v, u }) => {
          const apt = G.vetApt(v), style = G.vetStyle(v);
          const taken = usedAt(gameCid, u.cid, ui.key, ui.i);
          const note = taken ? t('teamTaken', slotName(taken)) : entry?.vet === v.id ? t('teamHere') : '';
          return `<div class="pick-wrap"><button class="pick" data-action="cmpAssign" data-id="${v.id}" ${taken ? 'disabled' : ''}>${umaImg(u)}<span><b>${esc(umaLabel(u))}</b>
            <small>${badge(v.rank)} ${esc(`${points(v.rank)} ${t('pts')} · #${v.id}${v.memo ? ' · ' + v.memo : ''}`)}</small><small>${esc(v.stats.join(' / '))}</small>
            <small>${esc(`${surface === 'dirt' ? 'Dirt' : 'Turf'} ${apt[L.APT[surface]]} · ${L.DIST_NAMES[dist]} ${apt[L.APT[dist]]} · ${STYLE_SHORT[style]} ${apt[L.APT[style]]}`)}</small>
            ${note ? `<small class="bad-text">${esc(note)}</small>` : ''}</span></button></div>`;
        }).join('');
    }

    function sourceResults(box, q) {
      const m = model();
      box.className = 'results grid';
      const match = (uma, extra = '') => uma && (!q || L.norm(umaLabel(uma) + ' ' + extra).includes(q));
      const pick = (kind, id, uma, lines) => `<div class="pick-wrap"><button class="pick" data-action="cmpUse" data-kind="${kind}" data-id="${id}">${umaImg(uma)}<span><b>${esc(umaLabel(uma))}</b>${lines.map(x => `<small>${esc(x)}</small>`).join('')}</span></button></div>`;
      if (ui.tab === 'vets') {
        return owned.vets.map(v => ({ v, u: G.umaById.get(v.card) })).filter(x => match(x.u, x.v.memo))
          .sort((a, b) => G.vetFit(b.v, m.key) - G.vetFit(a.v, m.key) || b.v.rank - a.v.rank).slice(0, 200)
          .map(({ v, u }) => pick('vet', v.id, u, [`#${v.id} · ${points(v.rank)} ${t('pts')}${v.memo ? ' · ' + v.memo : ''}`, v.stats.join(' / ')])).join('');
      }
      if (ui.tab === 'plan') {
        return TT.flatMap(key => team(key).map((slot, i) => ({ key, i, slot, u: G.umaById.get(slot.uma) }))).filter(x => match(x.u))
          .map(x => pick('plan', `${x.key}-${x.i}`, x.u, [`${trackName(x.key)} ${x.i + 1}`, t('cmpWanted', x.slot.wanted.length)])).join('');
      }
      const today = new Date().toISOString().slice(0, 10);
      return D.umas.filter(u => G.isReleased(u, today) && match(u, u.title))
        .sort((a, b) => a.name.localeCompare(b.name)).map(u => pick('uma', u.id, u, [u.title || ''])).join('');
    }

    function skillResults(box, q) {
      const m = model();
      const build = m[ui.side];
      const uma = G.umaById.get(build.uma);
      const ctx = G.context(m.key, build.style);
      const have = build.skills.map(([id]) => id);
      const evos = new Set(G.evolutionsOf(uma.id).map(e => e.to));
      const pool = Object.keys(D.skills).map(Number).filter(id => {
        const s = D.skills[id];
        if (G.isNegative(s)) return false;
        if (G.isEvolved(s)) { if (!evos.has(id)) return false; } else if (isOwnUnique(id)) { if (!uma.uniq.includes(id)) return false; } else if (!s.gl) return false;
        if (s.orig && uma.uniq.includes(s.orig)) return false;
        return !q || L.norm(s.n).includes(q);
      }).map(id => ({ id, on: have.includes(id), fit: G.fitFor(id, ctx), gold: D.skills[id].r === 1 ? 0 : 1 }))
        .sort((a, b) => b.on - a.on || a.fit.off - b.fit.off || b.fit.score - a.fit.score || b.gold - a.gold || D.skills[a.id].n.localeCompare(D.skills[b.id].n));
      box.className = 'results';
      const rows = pool.slice(0, 80).map(({ id, on }) => {
        const block = on ? null : G.blockedBy(id, have);
        const button = block ? `<button disabled>${esc(t(block.why === 'excluded' ? 'cmpExcluded' : 'cmpIncluded', D.skills[block.by].n))}</button>`
          : `<button class="${on ? '' : 'primary'}" data-action="cmpToggle" data-id="${id}">${esc(t(on ? 'removeShort' : 'add'))}</button>`;
        return `<div class="skill-row${on || block ? ' done' : ''}">${skillChip(id)}<span class="grow"><small>${esc(D.skills[id].desc)}</small></span>${button}</div>`;
      }).join('');
      return rows && rows + (pool.length > 80 ? `<p class="hint">${esc(t('showing', 80, pool.length))}</p>` : '');
    }

    function results() {
      const box = $('#cmpResults');
      if (!box || !ui) return;
      const q = L.norm(ui.q);
      const html = ui.mode === 'team' ? teamResults(box, q) : ui.mode === 'source' ? sourceResults(box, q) : skillResults(box, q);
      box.innerHTML = html || `<p class="hint">${esc(t('noResults'))}</p>`;
    }

    const actions = {
      cmpSim: () => runSim(),
      cmpTeam: () => runTeam(),
      cmpTrials: el => useTrials(ui.teams[Number(el.dataset.n)]),
      cmpTop: () => { squad.list = !squad.list; },
      // pinchar un puesto de «mi equipo» solo sirve para elegir quien va ahi
      cmpEdit: el => {
        const key = el.dataset.key, i = Number(el.dataset.i);
        ui = { mode: 'team', tab: model().team[key][i]?.own ? 'manual' : 'vets', key, i, q: '' };
        openUi();
      },
      cmpTeamTab: el => { ui.tab = el.dataset.v; ui.q = ''; openUi(); },
      // uma en blanco: queda en el puesto y baja a A para completarla
      cmpCreate: el => {
        const uma = G.umaById.get(Number(el.dataset.id));
        const { key, i } = ui;
        if (!uma || usedAt(gameCid, uma.cid, key, i)) return;
        const build = fromUma(uma);
        model().team[key][i] = entryOf(build);
        env.closeDialog();
        send(key, i, 'a');
        env.toast(t('teamCreated', slotName({ key, i })));
      },
      cmpFromSide: el => {
        const b = model()[el.dataset.side];
        if (!b || usedAt(gameCid, G.umaById.get(b.uma).cid, ui.key, ui.i)) return;
        model().team[ui.key][ui.i] = entryOf(b);
        env.closeDialog(); redraw();
      },
      cmpSend: el => send(el.dataset.key, Number(el.dataset.i), el.dataset.side),
      cmpAssign: el => {
        const vet = owned.vets.find(v => v.id === Number(el.dataset.id));
        if (!vet || usedAt(gameCid, G.umaById.get(vet.card).cid, ui.key, ui.i)) return;
        model().team[ui.key][ui.i] = { vet: vet.id, card: vet.card, style: G.vetStyle(vet) };
        env.closeDialog(); redraw();
      },
      cmpEmpty: () => { model().team[ui.key][ui.i] = null; env.closeDialog(); redraw(); },
      cmpKey: el => { model().key = el.dataset.key; redraw(); },
      cmpPick: el => { ui = { mode: 'source', side: el.dataset.side, tab: owned.vets.length ? 'vets' : 'plan', q: '' }; openUi(); },
      cmpTab: el => { ui.tab = el.dataset.v; openUi(); },
      cmpSkills: el => { ui = { mode: 'skill', side: el.dataset.side, q: '' }; openUi(); },
      cmpUse: el => {
        const { kind, id } = el.dataset;
        let build = null;
        if (kind === 'vet') { const vet = owned.vets.find(v => v.id === Number(id)); if (vet) build = fromVet(vet); }
        else if (kind === 'plan') { const [key, i] = id.split('-'); build = fromPlan(key, Number(i)); }
        else build = fromUma(G.umaById.get(Number(id)));
        if (!build) return;
        model()[ui.side] = build;
        env.closeDialog(); redraw();
      },
      cmpToggle: el => {
        const b = model()[ui.side];
        const id = Number(el.dataset.id);
        const have = b.skills.map(([x]) => x);
        const levels = new Map(b.skills);
        const next = have.includes(id) ? have.filter(x => x !== id) : G.addWanted(have, id, b.uma);
        b.skills = next.map(x => [x, levels.get(x) || (isOwnUnique(x) ? 4 : 1)]);
        touch(b);
        const top = $('#cmpResults').scrollTop;
        redraw(); results();
        $('#cmpResults').scrollTop = top;
      },
      cmpDrop: el => { const b = model()[el.dataset.side]; b.skills = b.skills.filter(([id]) => id !== Number(el.dataset.id)); touch(b); redraw(); },
      cmpCopy: el => { const side = el.dataset.side; model()[other(side)] = copyOf(model()[side]); redraw(); },
      cmpCopyStats: el => {
        const from = model()[el.dataset.side], to = model()[other(el.dataset.side)];
        to.stats = [...from.stats];
        to.apt = from.apt;
        touch(to); redraw();
      },
      cmpRemove: el => { model()[el.dataset.side] = null; redraw(); },
      cmpPut: el => {
        const m = model();
        const b = m[el.dataset.side];
        const put = b && putTarget(b);
        if (!put) return;
        const { key, i, game } = put;
        if (!game && usedAt(planCid, G.umaById.get(b.uma).cid, key, i)) return;
        if (game) m.team[key][i] = entryOf(b);
        else {
          const vet = owned.vets.find(v => v.id === b.vet);
          if (!vet) return;
          putVet(key, i, vet, b.style);
        }
        env.render();
        env.toast(t('cmpPlaced', slotName(put)));
      },
    };

    // arrastrar: dentro de «mi equipo» se intercambian; soltadas en A o B se ponen a comparar, y soltar
    // A o B sobre un puesto las guarda ahi
    let grabbed = null;
    const zoneAt = e => (grabbed ? e.target.closest?.(grabbed.side ? '.cmp-tile' : '.cmp-tile, .cmp-side') : null);
    const unmark = () => document.querySelectorAll('.cmp-tile.drop, .cmp-side.drop').forEach(el => el.classList.remove('drop'));
    document.addEventListener('dragstart', e => {
      const el = e.target.closest?.('.cmp-tile[draggable="true"], .cmp-head[draggable="true"]');
      grabbed = !el ? null : el.dataset.side ? { side: el.dataset.side } : { key: el.dataset.key, i: Number(el.dataset.i) };
      if (!el) return;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', 'team');
    });
    document.addEventListener('dragend', () => { grabbed = null; unmark(); });
    document.addEventListener('dragover', e => {
      const zone = zoneAt(e);
      unmark();
      if (!zone) return;
      e.preventDefault();
      zone.classList.add('drop');
    });
    document.addEventListener('drop', e => {
      const zone = zoneAt(e);
      if (!zone) return;
      e.preventDefault();
      const from = grabbed;
      grabbed = null;
      unmark();
      if (zone.classList.contains('cmp-side')) { send(from.key, from.i, zone.dataset.side); return; }
      const to = { key: zone.dataset.key, i: Number(zone.dataset.i) };
      if (from.side) { replace(from.side, to); return; }
      const slots = model().team;
      [slots[from.key][from.i], slots[to.key][to.i]] = [slots[to.key][to.i], slots[from.key][from.i]];
      redraw();
    });

    restore();
    return { local, clean, render, actions, change, fromSlot, importTrials, reopen: openUi, search: value => { if (ui) { ui.q = value; results(); } } };
  }

  root.Comparar = { create };
})(window);
