(function () {
  'use strict';

  const D = window.UMA_DATA;
  if (!D) {
    document.body.innerHTML = '<p class="fatal">Falta data.js / Missing data.js: <code>python actualizar_datos.py</code></p>';
    return;
  }
  const L = window.Logica;
  const G = L.create(D);
  const I = window.I18n.create(D);
  const t = I.t;
  const $ = sel => document.querySelector(sel);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TODAY = new Date().toISOString().slice(0, 10);
  const TT = ['sprint', 'mile', 'medium', 'long', 'dirt'];
  const TYPES = ['speed', 'stamina', 'power', 'guts', 'wit', 'friend', 'group'];
  const TYPE_NAMES = { speed: 'Speed', stamina: 'Stamina', power: 'Power', guts: 'Guts', wit: 'Wit', friend: 'Friend', group: 'Group' };
  const STAT_NAMES = ['Speed', 'Stamina', 'Power', 'Guts', 'Wit'];
  const RARITY = { 1: 'R', 2: 'SR', 3: 'SSR' };
  const GRADE = { S: 8, A: 7, B: 6, C: 5, D: 4, E: 3, F: 2, G: 1 };
  const WINDOW = G.scenarioWindow(TODAY);

  /* ---------- estado ---------- */

  const store = {
    get(k, fallback) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  };

  const noDeck = () => [null, null, null, null, null, null];
  const emptySlot = () => ({ uma: null, style: null, talent: null, deck: noDeck(), wanted: [], vet: null, parents: [] });
  const three = () => [emptySlot(), emptySlot(), emptySlot()];
  const cleanDeck = d => noDeck().map((_, i) => (G.cardById.has(d?.[i]) ? d[i] : null));

  // limpia equipos y decks guardados o importados
  function cleanSlot(s) {
    const e = emptySlot();
    if (!s || typeof s !== 'object') return e;
    if (G.umaById.has(s.uma)) e.uma = s.uma;
    if (s.style in L.STYLES) e.style = s.style;
    if (Number.isInteger(s.talent) && s.talent >= 1 && s.talent <= 5) e.talent = s.talent;
    e.deck = cleanDeck(s.deck);
    e.wanted = G.cleanWanted((Array.isArray(s.wanted) ? s.wanted : []).filter(id => Number.isInteger(id) && D.skills[id]), e.uma);
    if (Number.isInteger(s.vet)) e.vet = s.vet;
    e.parents = (Array.isArray(s.parents) ? s.parents : []).filter(Number.isInteger).slice(0, 2);
    return e;
  }
  const cleanThree = list => [0, 1, 2].map(i => cleanSlot(list?.[i]));
  const cleanTeams = x => ({ tt: Object.fromEntries(TT.map(k => [k, cleanThree(x?.tt?.[k])])) });
  const cleanDecks = list => (Array.isArray(list) ? list : [])
    .map(d => ({ name: String(d?.name || '').slice(0, 40), deck: cleanDeck(d?.deck) }))
    .filter(d => d.name && d.deck.some(Boolean));

  const saved = store.get('utb.state', {});
  const state = {
    // v2: el contenido del escenario que viene se ve por defecto
    view: saved.v === 2 && ['now', 'with', 'only'].includes(saved.view) ? saved.view : 'with',
    v: 2,
    scenario: saved.scenario === null || G.scenarioById.has(saved.scenario) ? saved.scenario : (WINDOW.target?.id ?? null),
    lang: saved.lang === 'es' || saved.lang === 'en' ? saved.lang : (navigator.language?.startsWith('es') ? 'es' : 'en'),
    teams: cleanTeams(saved.teams),
    sel: saved.sel || { key: 'sprint', i: 0 },
    decks: cleanDecks(saved.decks),
    clip: saved.clip ? cleanDeck(saved.clip) : null,
    rarities: Array.isArray(saved.rarities) ? saved.rarities.filter(r => RARITY[r]) : [3, 2, 1],
    types: Array.isArray(saved.types) ? saved.types.filter(x => TYPES.includes(x)) : [...TYPES],
    mine: { cards: saved.mine?.cards !== false, borrowed: saved.mine?.borrowed === true, umas: saved.mine?.umas !== false },
    general: saved.general !== false,
    seekS: saved.seekS === true,
    blueFilter: ['same', 'any'].includes(saved.blueFilter) ? saved.blueFilter : '',
    parentSort: saved.parentSort === 'affinity' ? 'affinity' : 'skills',
    greenKey: D.factors[saved.greenKey]?.t === 5 ? saved.greenKey : '',
    greenWhere: ['main', 'grand'].includes(saved.greenWhere) ? saved.greenWhere : 'any',
    lists: cleanLists(saved.lists),
    listActive: typeof saved.listActive === 'string' ? saved.listActive : 'default',
  };
  const owned = Object.assign({ umas: {}, cards: {}, vets: [] }, store.get('utb.owned', {}));

  /* ---------- listas de recomendaciones ---------- */

  function cleanLists(list) {
    const seen = new Set();
    return (Array.isArray(list) ? list : []).slice(0, 30).map(l => ({ id: String(l?.id || ''), name: String(l?.name || '').trim().slice(0, 40), groups: G.cleanGroups(l?.groups) }))
      .filter(l => l.id && l.id !== 'default' && l.name && !seen.has(l.id) && seen.add(l.id));
  }
  const defaultList = () => ({ id: 'default', name: I18n.UI[I.lang].listDefault, groups: D.groups || G.emptyGroups(), fixed: true });
  const allLists = () => [defaultList(), ...state.lists];
  const activeList = () => allLists().find(l => l.id === state.listActive) || defaultList();
  let groups = D.groups || null;       // la lista en uso; por defecto la que viene con el proyecto
  try { localStorage.removeItem('utb.groups'); } catch { /* sin almacenamiento */ }

  const save = () => store.set('utb.state', state);
  const saveOwned = () => { if (!store.set('utb.owned', owned)) toast(t('storageFail')); };

  const team = key => state.teams.tt[key];
  function selected() {
    if (!TT.includes(state.sel.key)) state.sel = { key: TT[0], i: 0 };
    return { key: state.sel.key, i: state.sel.i, slot: team(state.sel.key)[state.sel.i] };
  }
  const talentOf = slot => slot.talent ?? owned.umas[slot.uma]?.talent ?? null;
  const ctxOf = (slot, key) => G.context(key, slot.style);
  const has = kind => Object.keys(owned[kind]).length > 0;
  // una carta que no tienes solo cabe como prestada: si ese hueco ya esta ocupado, no se sugiere
  const suggestable = (slot, card) => !has('cards') || !slot.deck[5] || !!owned.cards[card.id];

  /* ---------- contenido visible ---------- */

  // en los buscadores se aplica la vista elegida; en listas de ayuda, todo lo alcanzable
  const inView = item => G.isVisible(item, state.view, TODAY);
  const reachable = item => G.isVisible(item, state.view === 'now' ? 'now' : 'with', TODAY);
  const isNew = item => !!WINDOW.target && (item.rel || item.pred || '') >= WINDOW.target.date;
  let reachableSkills = null;
  function skillVisible(id) {
    if (D.skills[id].gl) return true;
    if (state.scenario != null && D.skills[id].sce?.includes(state.scenario)) return true;
    if (state.view === 'now') return false;
    if (!reachableSkills) {
      reachableSkills = new Set();
      D.umas.filter(reachable).forEach(u => [...u.uniq, ...u.innate, ...u.awake, ...u.event].forEach(x => reachableSkills.add(x)));
      D.cards.filter(reachable).forEach(c => [...c.events, ...c.hints].forEach(x => reachableSkills.add(x)));
    }
    return reachableSkills.has(id);
  }
  const shownScenarios = () => D.scenarios.filter(s => !WINDOW.next || s.date < WINDOW.next.date);

  /* ---------- piezas ---------- */

  const IMG = 'https://gametora.com/images/umamusume';
  const umaImg = (u, cls = '') => `<img class="uma-img ${cls}" loading="lazy" alt="" src="${IMG}/characters/thumb/chara_stand_${u.cid}_${u.id}.png">`;
  const cardImg = (c, cls = '') => `<img class="card-img ${cls}" loading="lazy" alt="" src="${IMG}/supports/support_card_s_${c.id}.png">`;
  const skillImg = s => (s.icon ? `<img class="sk-img" loading="lazy" alt="" src="${IMG}/skill_icons/utx_ico_skill_${Number(s.icon)}.png">` : '<span class="sk-img"></span>');
  const typeImg = type => `<img class="type-img" alt="${esc(TYPE_NAMES[type])}" src="${IMG}/icons/utx_ico_obtain_0${TYPES.indexOf(type)}.png">`;
  const umaLabel = u => u.name + (u.var ? ` (${u.var})` : '');
  const cardLabel = c => `${c.name} [${c.title || RARITY[c.rar]}]`;
  const cardShort = c => `${RARITY[c.rar]} ${TYPE_NAMES[c.type] || c.type} ${c.name}`;
  const grade = (u, k) => u.apt[L.APT[k]] || '?';
  const aptChip = (u, k, label) => `<span class="apt g${esc(grade(u, k))}">${esc(label)} <b>${esc(grade(u, k))}</b></span>`;
  const bonusText = u => u.bonus.map((v, i) => (v ? `${STAT_NAMES[i]} +${v}%` : '')).filter(Boolean).join(' · ') || t('noBonus');
  const newTag = item => {
    if (item.rel && item.rel <= TODAY) return '';
    const date = item.rel || item.pred;
    return `<small class="soon" ${date ? `title="${esc(t('expected', date))}"` : ''}>${esc(t('notYet'))}</small>`;
  };
  const skillClass = s => (s.r === 6 ? 'evo' : s.r === 2 ? 'gold' : s.r >= 3 && s.r <= 5 ? 'uniq' : 'white');
  const skillChip = (id, extra = '') => {
    const s = D.skills[id];
    return `<button class="sk r${skillClass(s)}" data-action="info" data-id="${id}" title="${esc(s.desc)}">${skillImg(s)}<span>${esc(s.n)}${s.orig ? ` <i>(${esc(t('inherited'))})</i>` : ''}</span>${extra}</button>`;
  };
  const evoNeeds = groups_ => groups_.map(options => options.map(I.evo).join(` ${t('or')} `));
  const skillName = id => (G.isEvolved(D.skills[id]) ? `${D.skills[id].n} (${t('buyWord')} ${D.skills[D.skills[id].pre].n})` : D.skills[id].n);
  const blockText = block => t(block.why === 'excluded' ? 'excludedBy' : 'includedIn', D.skills[block.by].n);
  const warnText = w => (w.code === 'noActivate'
    ? (w.needs.length ? t('noActivateNeeds', w.needs.join(t('and'))) : t('noActivate'))
    : t(w.code));

  function sourceChips(list) {
    const src = I18n.UI[I.lang].src;
    const seen = new Set();
    return list.map(x => {
      const via = x.via ? src.via(D.skills[x.via].n) : '';
      const base = x.kind === 'awake' ? (x.locked ? src.awakeLocked(x.level) : src.awake(x.level))
        : x.kind === 'cardEvent' ? src.cardEvent(x.card.name)
          : x.kind === 'cardHint' ? src.cardHint(x.card.name)
            : x.kind === 'scenario' ? src.scenario(x.scenario.name)
              : src[x.kind];
      const text = base + via;
      if (seen.has(text)) return '';
      seen.add(text);
      return `<span class="src ${x.kind}${x.locked ? ' locked' : ''}" ${x.card ? `title="${esc(cardLabel(x.card))}"` : ''}>${esc(text)}</span>`;
    }).join('');
  }

  const STATUS_CLASS = { ok: 'ok', chance: 'chance', locked: 'warn', inherit: 'inherit', inheritWhite: 'inherit', whiteOnly: 'warn', scenario: 'warn', none: 'bad' };
  const statusLabel = code => I18n.UI[I.lang].st[code];

  function statusNote(st) {
    const white = () => D.skills[st.inherit.factorSkill].n;
    if (st.code === 'inherit') return st.inherit.type === 'unique' ? t('noteInheritUnique', st.inherit.owners.map(umaLabel).join(' / ')) : t('noteInherit');
    if (st.code === 'inheritWhite') return t('noteInheritWhite', white());
    if (st.code === 'whiteOnly') return t('noteWhiteOnly', white());
    if (st.code === 'scenario') return t('noteScenario', st.scenarios.join(', '));
    if (st.code === 'none') return t('noteNone');
    return '';
  }

  /* ---------- cabecera y escenario ---------- */

  function renderHeader() {
    document.documentElement.lang = I.lang;
    document.querySelectorAll('[data-action="lang"]').forEach(b => b.classList.toggle('on', b.dataset.lang === I.lang));
    $('#scenarioLabel').textContent = t('scenario');
    $('#scenarioSelect').innerHTML = `<option value="">${esc(t('noScenario'))}</option>` + shownScenarios()
      .map(s => `<option value="${s.id}" ${s.id === state.scenario ? 'selected' : ''}>${esc(s.name)}${s.date > TODAY || s.est ? ` · ${esc(s.date)} ${esc(t('estimated'))}` : ''}</option>`).join('');
    const name = WINDOW.target?.name;
    $('#viewLabel').textContent = t('view');
    $('#viewSelect').innerHTML = [['now', t('viewNow')], ['with', name && t('viewWith', name)], ['only', name && t('viewOnly', name)]]
      .filter(([, label]) => label).map(([v, label]) => `<option value="${v}" ${v === state.view ? 'selected' : ''}>${esc(label)}</option>`).join('');
    $('#btnData').textContent = t('myData');
    $('#btnOverview').textContent = t('overview');
    $('#btnLists').textContent = `${t('lists')}: ${activeList().name}`;
    $('#btnLists').title = t('listsTitle');
    $('#btnShare').textContent = t('share');
    $('#board').setAttribute('aria-label', t('teamsTitle'));
    $('#editor').setAttribute('aria-label', t('slotTitle'));
  }

  let scenarioOpen = false;
  function renderScenario() {
    const s = G.scenarioById.get(state.scenario);
    const notes = [];
    if (state.view !== 'now' && WINDOW.next) notes.push(`<p class="note">${esc(t('viewNote', WINDOW.target.name, WINDOW.next.date))}</p>`);
    if (!s) { $('#scenarioInfo').innerHTML = notes.length ? `<div class="strip">${notes.join('')}</div>` : ''; return; }
    const ids = G.scenarioSkills(s.id).sort((a, b) => D.skills[b].r - D.skills[a].r || D.skills[a].n.localeCompare(D.skills[b].n));
    $('#scenarioInfo').innerHTML = `<div class="strip">
      <details ${scenarioOpen ? 'open' : ''} id="scenarioDetails"><summary>${esc(t('scenarioSkills', s.name, ids.length))}</summary>
        ${ids.length ? `<div class="chips">${ids.map(id => skillChip(id)).join('')}</div><p class="note">${esc(t('scenarioHint'))}</p>` : `<p class="note">${esc(t('scenarioEmpty'))}</p>`}
      </details>${notes.join('')}</div>`;
    $('#scenarioDetails').addEventListener('toggle', e => { scenarioOpen = e.target.open; });
  }

  /* ---------- tablero ---------- */

  const STYLE_SHORT = { front: 'Front', pace: 'Pace', late: 'Late', end: 'End' };

  // una uma del tablero: retrato redondo, estilo, skills, deck y lo que falta
  function slotCard(key, i) {
    const slot = team(key)[i];
    const sel = state.sel.key === key && state.sel.i === i;
    const u = G.umaById.get(slot.uma);
    const attrs = `data-action="select" data-key="${esc(key)}" data-i="${i}"`;
    if (!u) return `<button class="tile empty${sel ? ' sel' : ''}" ${attrs}><span class="portrait"></span><span class="tile-info"><b>+ ${esc(t('umaN', i + 1))}</b></span></button>`;
    const talent = talentOf(slot);
    const codes = slot.wanted.map(id => G.status(id, slot, talent).code);
    const inherit = codes.filter(c => c === 'inherit' || c === 'inheritWhite').length;
    const stuckIds = slot.wanted.filter(id => G.isGold(id) && !G.canAdd(id, slot, talent));
    const bad = codes.filter(c => ['none', 'locked', 'scenario', 'whiteOnly'].includes(c)).length - stuckIds.filter(id => ['none', 'scenario', 'whiteOnly'].includes(G.status(id, slot, talent).code)).length;
    const missing = has('cards') ? slot.deck.filter((id, n) => id && n !== 5 && !owned.cards[id]).length : 0;
    const deck = slot.deck.map(id => (id ? cardImg(G.cardById.get(id)) : '<span class="card-img none"></span>')).join('');
    return `<button class="tile${sel ? ' sel' : ''}" draggable="true" ${attrs}>
      <span class="portrait">${umaImg(u)}${slot.style ? `<span class="strat s-${slot.style}">${STYLE_SHORT[slot.style]}</span>` : ''}</span>
      <span class="tile-info">
        <b title="${esc(umaLabel(u))}">${esc(umaLabel(u))}</b>
        <small>${esc(t('nSkills', slot.wanted.length))}${slot.parents.length ? ` · ${esc(t('parentsTitle'))} ✓` : ''}</small>
        <span class="mini-deck">${deck}</span>
        <span class="counts">
          ${stuckIds.length ? `<span class="tag alert">⚠ ${stuckIds.length}</span>` : ''}
          ${inherit ? `<span class="tag inherit">${esc(t('nInherit', inherit))}</span>` : ''}
          ${bad > 0 ? `<span class="tag bad">${esc(t('nBad', bad))}</span>` : ''}
          ${missing ? `<span class="tag bad">${esc(t('nNotOwned', missing))}</span>` : ''}
        </span>
      </span>
    </button>`;
  }

  function renderBoard() {
    $('#board').innerHTML = TT.map(key => `<div class="tt-col"><h2>${esc(L.DIST_NAMES[key])}</h2>
      ${[0, 1, 2].map(i => slotCard(key, i)).join('<span class="arrow">▼</span>')}</div>`).join('');
  }

  function renderWarnings() {
    const out = [];
    const chars = new Map();
    TT.forEach(key => team(key).forEach((slot, i) => {
      const u = G.umaById.get(slot.uma);
      if (!u) return;
      const where = `${L.DIST_NAMES[key]} ${i + 1}`;
      if (!chars.has(u.cid)) chars.set(u.cid, []);
      chars.get(u.cid).push(`${u.name} (${where})`);
      const cards = slot.deck.filter(Boolean).map(id => G.cardById.get(id));
      cards.forEach(c => { if (c.cid === u.cid) out.push(t('dupCard', where, u.name)); });
      cards.filter((c, n) => cards.findIndex(x => x.cid === c.cid) !== n).forEach(c => out.push(t('dupDeck', where, c.name)));
    }));
    chars.forEach(list => { if (list.length > 1) out.push(t('dupChar', list.join(t('and')))); });
    $('#warnings').innerHTML = out.map(w => `<p>⚠ ${esc(w)}</p>`).join('');
  }

  /* ---------- editor ---------- */

  function evolutionBlock(u) {
    const list = G.evolutionsOf(u.id);
    if (!list.length) return '';
    const arrives = WINDOW.target ? `<p class="note">${esc(t('evoNote', WINDOW.target.name))}</p>` : '';
    return `<details class="evos"><summary>${esc(t('evolutions'))} (${list.length})</summary>
      ${list.map(e => `<div class="evo-row">${skillChip(e.from)}<span>→</span>${skillChip(e.to)}
        <ul>${evoNeeds(e.groups).map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>`).join('')}
      ${arrives}</details>`;
  }

  // cada evolucion de la uma, juzgada para este puesto
  function evolutionAdvice(slot, key, talent) {
    const list = G.evaluateEvolutions(slot, { teamKey: key, talent });
    if (!list.length) return '';
    const effects = id => (D.skills[id].cond[0]?.[2] || []).map(e => I.effect(e, D.skills[id].deb)).join(' · ');
    const VERDICT = { fit: ['ok', 'evoFit'], ok: ['chance', 'evoOk'], depends: ['warn', 'evoDepends'], no: ['bad', 'evoNo'] };
    return `<h3>${esc(t('evolutions'))}</h3><ul class="list">${list.map(e => {
      const [cls, label] = VERDICT[e.verdict];
      const on = slot.wanted.includes(e.to);
      const block = on ? null : G.blockedBy(e.to, slot.wanted);
      const button = on ? `<span class="badge ok">${esc(t('added'))}</span>`
        : block ? `<span class="note">${esc(blockText(block))}</span>`
          : !G.canAdd(e.to, slot, talent) ? `<span class="note">${esc(t('goldNeedDeck', D.skills[e.from].n))}</span>`
            : `<button class="add" data-action="addSkill" data-id="${e.to}" aria-label="${esc(t('add'))}">+</button>`;
      return `<li class="${cls}">
        <div class="row">${skillChip(e.to)}<span class="badge ${cls}">${esc(t(label))}</span>${button}</div>
        <p class="note">${esc(t('buyWord'))} <b>${esc(D.skills[e.from].n)}</b> (${esc(statusLabel(e.status.code))})</p>
        <p class="note">${esc(t('evoWord'))}: ${esc(effects(e.to))}<br>${esc(t('goldWord'))}: ${esc(effects(e.from))}</p>
        <p class="note">${esc(t('evolveNeeds'))}: ${evoNeeds(e.groups).map(esc).join(' · ')}</p>
        ${e.warnings.map(w => `<p class="note warn-text">⚠ ${esc(warnText(w))}</p>`).join('')}
        ${e.styleNeeds.length ? `<p class="note warn-text">⚠ ${esc(t('evoReqStyle', e.styleNeeds.map(n => L.STYLE_NAMES[Object.keys(L.STYLES)[n - 1]]).join(' / ')))}</p>` : ''}
      </li>`;
    }).join('')}</ul>`;
  }

  function renderEditor() {
    const { key, i, slot } = selected();
    const u = G.umaById.get(slot.uma);
    const title = `${L.DIST_NAMES[key]} · ${t('umaN', i + 1)}`;
    if (!u) {
      $('#editor').innerHTML = `<h2>${esc(title)}</h2><button class="primary" data-action="pickUma">${esc(t('pickUma'))}</button>`;
      return;
    }
    const talent = talentOf(slot);
    const dist = key === 'dirt' ? 'mile' : key;
    const surface = key === 'dirt' ? 'dirt' : 'turf';
    const ownVet = owned.vets.filter(v => G.charOfCard(v.card) === u.cid);
    const vet = ownVet.find(v => v.id === slot.vet);

    const styles = Object.keys(L.STYLES).map(s => `<button class="seg${slot.style === s ? ' on' : ''}" data-action="style" data-style="${s}">${esc(L.STYLE_NAMES[s])} <b class="g${esc(grade(u, s))}">${esc(grade(u, s))}</b></button>`).join('');
    const weak = [surface, dist, slot.style].filter(k => k && GRADE[grade(u, k)] < 7);

    const deck = slot.deck.map((id, n) => {
      const c = G.cardById.get(id);
      const label = n === 5 ? t('borrowed') : t('card', n + 1);
      if (!c) return `<button class="deck-slot" data-action="pickCard" data-n="${n}"><span>+</span><small>${esc(label)}</small></button>`;
      const notOwned = n !== 5 && has('cards') && !owned.cards[c.id];
      const lb = owned.cards[c.id] && n !== 5 ? ` · LB${owned.cards[c.id].lb}` : '';
      return `<div class="deck-slot filled">
        <button data-action="pickCard" data-n="${n}" title="${esc(cardLabel(c))}">${cardImg(c, 'big')}</button>
        <small>${esc(RARITY[c.rar])} ${esc(TYPE_NAMES[c.type])}${lb}</small>
        <small class="name">${esc(c.name)}</small>
        ${notOwned ? `<small class="bad-text">${esc(t('notOwned'))}</small>` : ''}
        ${n === 5 ? `<small>${esc(t('borrowedTag'))}</small>` : ''}
        ${newTag(c)}
        <button class="x" data-action="dropCard" data-n="${n}" aria-label="${esc(t('removeCard'))}">×</button>
      </div>`;
    }).join('');

    const filled = slot.deck.some(Boolean);
    const deckTools = `<div class="deck-tools">
      <button data-action="copyDeck" ${filled ? '' : 'disabled'}>${esc(t('copyDeck'))}</button>
      <button data-action="pasteDeck" ${state.clip ? '' : 'disabled'}>${esc(t('pasteDeck'))}</button>
      <button data-action="saveDeck" ${filled ? '' : 'disabled'}>${esc(t('saveDeck'))}</button>
      <button data-action="myDecks">${esc(t('myDecks', state.decks.length))}</button>
      <button data-action="clearDeck" ${filled ? '' : 'disabled'}>${esc(t('clearDeck'))}</button>
    </div>`;

    const stuck = id => G.isGold(id) && !G.canAdd(id, slot, talent);
    const states = slot.wanted.map(id => ({ id, st: G.status(id, slot, talent) })).sort((a, b) => stuck(b.id) - stuck(a.id));
    const ctx = ctxOf(slot, key);
    const wantedRows = states.map(({ id, st }) => {
      const cls = STATUS_CLASS[st.code];
      const note = statusNote(st);
      const isEvo = G.isEvolved(D.skills[id]);
      // una evo pide comprar su dorada y cumplir requisitos; la dorada ofrece cambiarse por la evo
      const evolved = isEvo
        ? G.evolutionsOf(u.id).filter(e => e.to === id).map(e => `<div class="evo-line">${esc(t('buyWord'))} ${skillChip(e.from)}<small>${esc(t('evolveNeeds'))}: ${evoNeeds(e.groups).map(esc).join(' · ')}</small>
            <button data-action="unEvolve" data-id="${id}">${esc(t('keepGold'))}</button></div>`).join('')
        : G.evolutionsOf(u.id, id).map(e => `<div class="evo-line">⬆ ${esc(t('evolvesTo'))} ${skillChip(e.to)}${G.canAdd(e.to, slot, talent) ? `<button data-action="addSkill" data-id="${e.to}">${esc(t('useEvo'))}</button>` : ''}<small>${evoNeeds(e.groups).map(esc).join(' · ')}</small></div>`).join('');
      const alert = stuck(id) ? `<p class="stuck-note">⚠ ${esc(t('stuckGold'))} <button data-action="dropSkill" data-id="${id}">${esc(t('removeShort'))}</button></p>` : '';
      return `<li class="${stuck(id) ? 'stuck' : cls}">
        ${alert}<div class="row">${skillChip(id)}<span class="badge ${cls}">${esc(statusLabel(st.code))}</span><button class="x" data-action="dropSkill" data-id="${id}" aria-label="${esc(t('removeShort'))}">×</button></div>
        <div class="srcs">${sourceChips(st.sources)}${vet?.skills.includes(id) ? `<span class="src innate">${esc(t('hasAlready'))}</span>` : ''}</div>
        ${note ? `<p class="note">${esc(note)}</p>` : ''}
        ${G.warnings(id, ctx).map(w => `<p class="note warn-text">⚠ ${esc(warnText(w))}</p>`).join('')}
        ${evolved}
      </li>`;
    }).join('');

    const recs = G.recommend(slot, { teamKey: key, groups, talent }).filter(r => skillVisible(r.id));
    const why = I18n.UI[I.lang].why;
    const recRows = recs.slice(0, 18).map(r => `<li>
        <div class="row">${skillChip(r.id)}<span class="cost">${r.cost || '?'} SP</span><button class="add" data-action="addSkill" data-id="${r.id}" aria-label="${esc(t('add'))}">+</button></div>
        <div class="srcs">${r.reasons.map(x => `<span class="why">${esc(why[x])}</span>`).join('')}${sourceChips(r.sources)}</div>
        ${r.warnings.map(w => `<p class="note warn-text">⚠ ${esc(warnText(w))}</p>`).join('')}
      </li>`).join('');

    const missing = G.recommendMissing(slot, { teamKey: key, groups, talent }).filter(r => skillVisible(r.id));
    const missingRows = missing.slice(0, 10).map(r => `<li class="inherit">
        <div class="row">${skillChip(r.id)}<span class="cost">${D.skills[r.id].cost || '?'} SP</span><button class="add" data-action="addSkill" data-id="${r.id}" aria-label="${esc(t('add'))}">+</button></div>
        <div class="srcs">${r.reasons.map(x => `<span class="why">${esc(why[x])}</span>`).join('')}</div></li>`).join('');

    $('#editor').innerHTML = `
      <div class="head">
        ${umaImg(u, 'big')}
        <div>
          <h2>${esc(title)}: ${esc(umaLabel(u))} ${newTag(u)}</h2>
          <p class="apts">${aptChip(u, 'turf', 'Turf')}${aptChip(u, 'dirt', 'Dirt')}${['sprint', 'mile', 'medium', 'long'].map(k => aptChip(u, k, L.DIST_NAMES[k])).join('')}</p>
          <p class="bonus"><b>${esc(t('statBonus'))}:</b> ${esc(bonusText(u))}</p>
          <p>${styles}</p>
          <p class="tools">
            <button data-action="pickUma">${esc(t('changeUma'))}</button>
            <button data-action="clearSlot">${esc(t('clear'))}</button>
            <label>${esc(t('potential'))} <select data-change="talent">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${(talent ?? 5) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            ${ownVet.length ? `<label>${esc(t('compare'))} <select data-change="vet"><option value="">—</option>${ownVet.map(v => `<option value="${v.id}" ${v.id === slot.vet ? 'selected' : ''}>#${v.id} · ${v.rank} ${esc(t('pts'))} · ${v.stats.join('/')}${v.memo ? ' · ' + esc(v.memo) : ''}</option>`).join('')}</select></label>` : ''}
          </p>
          ${weak.length ? `<p class="note warn-text">⚠ ${esc(t('weakApt', weak.map(k => `${k} (${grade(u, k)})`).join(', ')))}</p>` : ''}
        </div>
      </div>
      <p class="own-skills">${esc(t('unique'))}: ${u.uniq.map(id => skillChip(id, u.uniq.length > 1 ? `<i>${D.skills[id].r === 3 ? '1-2★' : '3★+'}</i>` : '')).join('')} ${esc(t('innate'))}: ${u.innate.map(id => skillChip(id)).join('')} ${esc(t('potentialSkills'))}: ${u.awake.map((id, n) => skillChip(id, `<i>Lv${n + 2}</i>`)).join('')}</p>
      ${evolutionBlock(u)}

      <div class="deck-head"><h3>Deck</h3>${deckTools}</div>
      <div class="deck">${deck}</div>

      <div class="columns">
        <div>
          <h3>${esc(t('wanted'))} <span class="cost">${G.totalCost(slot.wanted, u)} SP</span></h3>
          <button class="primary" data-action="pickSkill">${esc(t('addSkill'))}</button>
          <ul class="list">${wantedRows || `<li class="hint">${esc(t('wantedEmpty'))}</li>`}</ul>
          <small>${esc(t('spNote'))}</small>
        </div>
        <div>
          ${evolutionAdvice(slot, key, talent)}
          <h3>${esc(t('recommended'))}</h3>
          <p class="note">${esc(t('recNote'))}</p>
          ${recs.length ? `<button data-action="addTop">${esc(t('addTop'))}</button>` : ''}
          <ul class="list">${recRows || `<li class="hint">${esc(t('recEmpty'))}</li>`}</ul>
          ${missingRows ? `<h4>${esc(t('missingRec'))}</h4><ul class="list">${missingRows}</ul>` : ''}
        </div>
        <div>${renderInheritance(slot, states, weak)}</div>
      </div>`;
  }

  function renderInheritance(slot, states, weak) {
    const { key } = selected();
    const missing = states.filter(x => ['inherit', 'inheritWhite', 'whiteOnly', 'scenario', 'none', 'locked'].includes(x.st.code));
    let out = `<h3>${esc(t('inheritTitle'))}</h3>`;
    // solo mientras quede hueco en el deck
    const cards = G.recommendCards(slot, { teamKey: key, groups, talent: talentOf(slot), allowed: card => reachable(card) && suggestable(slot, card), owned: owned.cards });
    const names = ids => ids.map(id => `<span class="${D.skills[id].r === 2 ? 'gold-text' : ''}">${esc(D.skills[id].n)}</span>`).join(', ');
    if (cards.length) {
      out += `<h4>${esc(t('cardsToAdd'))}</h4><ul class="list">` + cards.map(({ card, wanted, recommended }) => `<li><div class="row">${cardImg(card)}<span class="grow">
          <b>${esc(cardShort(card))}</b> ${owned.cards[card.id] ? `<span class="tag ok">${esc(t('youHave', owned.cards[card.id].lb))}</span>` : ''} ${newTag(card)}<br>
          ${wanted.length ? `<small><b>${esc(t('givesWanted'))}:</b> ${names(wanted)}</small><br>` : ''}
          ${recommended.length ? `<small>${esc(t('givesRec'))}: ${names(recommended)}</small>` : ''}</span>
          <button class="add" data-action="offerCard" data-id="${card.id}">${esc(t('add'))}</button></div></li>`).join('') + '</ul>';
    } else if (!missing.length && !weak.length) {
      out += `<p class="hint">${esc(t('allCovered'))}</p>`;
    }
    return out + parentsPanel(slot);
  }

  // ventana para elegir en que hueco libre entra una carta
  let returnTo = null;
  function offerCard(cardId, skillId) {
    const { slot } = selected();
    const c = G.cardById.get(cardId);
    returnTo = picker.kind === 'skill' ? picker : null;
    picker = {};
    const free = [0, 1, 2, 3, 4, 5].filter(n => !slot.deck[n]);
    openDialog(t('whereCard'), `
      <div class="row">${cardImg(c, 'big')}<span><b>${esc(cardShort(c))}</b> ${newTag(c)}
        ${has('cards') && !owned.cards[c.id] ? `<br><small class="warn-text">${esc(t('notOwnedBorrow'))}</small>` : ''}</span></div>
      <p class="tools">${free.map(n => `<button class="primary" data-action="placeCard" data-id="${c.id}" data-n="${n}" data-skill="${skillId || ''}">${esc(n === 5 ? t('borrowed') : t('card', n + 1))}</button>`).join('')}</p>`);
  }

  /* ---------- padres ---------- */

  const weakAptitudes = (slot, key) => {
    const u = G.umaById.get(slot.uma);
    if (!u) return [];
    const dist = key === 'dirt' ? 'mile' : key;
    const surface = key === 'dirt' ? 'dirt' : 'turf';
    return [surface, dist, slot.style].filter(k => k && GRADE[grade(u, k)] < 7);
  };

  const PINK_KEY = { turf: '110', dirt: '120', front: '210', pace: '220', late: '230', end: '240', sprint: '310', mile: '320', medium: '330', long: '340' };
  // habilidades recomendadas para el puesto que aun no pediste
  const generalIds = (slot, key) => (state.general
    ? [...G.groupSkillIds(groups, key, slot.style)].filter(id => !slot.wanted.includes(id) && !G.blockedBy(id, slot.wanted))
    : []);

  const sparkWho = s => t(s === 'parent' ? 'parentWho' : 'grandWho');
  // solo nombre y estrellas; el reparto queda al pasar el raton
  const skillSparks = (list, cls) => list.map(x => `<span class="src ${cls}" title="${esc(x.sparks.map(s => `${s.stars}★ ${sparkWho(s.who)}`).join(', '))}">${esc(D.skills[x.id].n)} ${x.sparks.reduce((a, s) => a + s.stars, 0)}★</span>`).join('');

  const colorChips = (p, wanted) => {
    const needed = new Set([...wanted.map(k => PINK_KEY[k]), state.greenKey]);
    return ['blue', 'pink', 'green'].map(color => p.colors[color].map(x =>
      `<span class="spark ${color}${needed.has(x.key) ? ' needed' : ''}" title="${x.own}★ ${esc(t('parentWho'))}">${esc(x.name)} ${x.stars}★</span>`).join('')).join('');
  };

  const relevantAptitudes = (slot, key) => {
    const dist = key === 'dirt' ? 'mile' : key;
    const surface = key === 'dirt' ? 'dirt' : 'turf';
    return [surface, dist, slot.style].filter(Boolean);
  };
  // las que importan al buscar chispa rosa: las bajas, o todas si se persigue una S
  const pinkWanted = (slot, key) => (state.seekS ? relevantAptitudes(slot, key) : weakAptitudes(slot, key));

  // como queda la uma al empezar con esos padres
  const aptAfter = parents => {
    const { key, slot } = selected();
    return `<span class="apt-line">${G.aptitudeAfter(slot.uma, parents, relevantAptitudes(slot, key)).map(a =>
      `<span class="apt-after${a.to !== a.from ? ' up' : ''}">${esc(D.factors[PINK_KEY[a.apt]].n)} <b>${a.from}${a.to !== a.from ? `→${a.to}` : ''}</b> <small>${a.stars}★</small></span>`).join('')}</span>`;
  };

  // la uma arriba con sus 10 aptitudes: como sube cada una con los padres elegidos; en dorado las que ya estan en A
  function aptPanel(slot, key, parents) {
    const u = G.umaById.get(slot.uma);
    const used = new Set(relevantAptitudes(slot, key));
    const cells = G.aptitudeAfter(slot.uma, parents).map(a => {
      const up = a.to !== a.from;
      const cls = ['apt-cell', used.has(a.apt) && 'used', up && 'up', GRADE[a.to] >= 7 && 'gold', GRADE[a.to] < 6 && 'low'].filter(Boolean).join(' ');
      return `<div class="${cls}" title="${a.stars}★"><span class="n">${esc(D.factors[PINK_KEY[a.apt]].n)}</span><span class="g">${a.to}</span><span class="was">${up ? `${a.from} → ${a.to} · ${a.stars}★` : (a.stars ? `${a.stars}★` : '')}</span></div>`;
    }).join('');
    return `<div class="apt-panel"><div class="who">${umaImg(u, 'big')}<b>${esc(umaLabel(u))}</b></div>
      <div class="apt-grid" role="group" aria-label="${esc(t('aptTitle'))}">${cells}</div></div>
      <p class="note">${esc(t('aptTitle'))}. ${esc(t('aptGold'))}. ${esc(t('aptUsed'))}.</p>`;
  }

  function vetBlock(p, wanted, extra = '', { compact = false, single = true } = {}) {
    const u = G.umaById.get(p.vet.card);
    return `<div class="vet"><div class="row">${u ? umaImg(u) : ''}<span class="grow"><b>${esc(u ? umaLabel(u) : p.vet.card)}</b><br>
      <small>${p.vet.rank} ${esc(t('pts'))}${p.vet.memo ? ' · ' + esc(p.vet.memo) : ''} · ${esc(t('vetAffinity', p.affinity))}${p.shared ? ` · ${esc(t('sharedG1', p.shared))}` : ''}</small></span>${extra}</div>
      <div class="srcs">${colorChips(p, wanted)}</div>
      ${single ? `<div class="srcs"><small>${esc(t('withThis'))}</small> ${aptAfter([p])}</div>` : ''}
      ${compact ? `<p class="note">${esc(t('whiteCount', p.need.length, p.discount.length, p.general.length))}</p>`
        : `<div class="srcs">${skillSparks(p.need, 'inherit')}${skillSparks(p.discount, 'discount')}${skillSparks(p.general, 'general')}</div>`}</div>`;
  }

  const affinityMark = n => (n >= 151 ? '◎' : n >= 51 ? '○' : '△');
  const pairHead = (pair, targets) => `<b>${affinityMark(pair.affinity)} ${esc(t('pairAffinity', pair.affinity))}</b>
    ${aptAfter(pair.parents)}
    <span>${esc(t('pairNeed', pair.need.size, targets.need.size))}</span>
    <span>${esc(t('pairDiscount', pair.discount.size, targets.discount.size))}</span>
    ${targets.general.size ? `<span>${esc(t('pairGeneral', pair.general.size, targets.general.size))}</span>` : ''}`;

  function parentsPanel(slot) {
    const { key } = selected();
    let out = `<h4>${esc(t('parentsTitle'))}</h4>`;
    if (!owned.vets.length) return out + `<p class="hint">${esc(t('loadVets'))}</p>`;
    const wanted = pinkWanted(slot, key);
    const chosen = G.chosenParents(slot, owned.vets, { talent: talentOf(slot), pinkKeys: wanted, general: generalIds(slot, key) });
    if (chosen) {
      out += `<div class="pair-head">${pairHead(chosen, chosen.targets)}</div>${chosen.parents.map(p => vetBlock(p, wanted, '', { single: false })).join('')}
        <p class="tools"><button data-action="dropParents">${esc(t('dropParents'))}</button></p>`;
    }
    return out + `<button class="primary" data-action="planner">${esc(t(chosen ? 'changeParents' : 'findParents'))}</button>`;
  }

  const BLUE = ['speed', 'stamina', 'power', 'guts', 'wit'];
  const planner = { blue: '', sel: [] };

  // sin elegir: parejas. Con uno: el elegido resumido a un lado y con quien juntarlo. Con dos: ambos en detalle
  function plannerDialog() {
    const { key, slot } = selected();
    const u = G.umaById.get(slot.uma);
    picker = { kind: 'planner' };
    previous = null;
    if (!owned.vets.length) { openDialog(t('findParents'), `<p class="hint">${esc(t('loadVets'))}</p><p><button data-action="data">${esc(t('myData'))}</button></p>`); return; }
    const wanted = pinkWanted(slot, key);
    const { targets, singles, pairs, selected: chosen, partners, pair } = G.recommendParents(slot, owned.vets,
      { talent: talentOf(slot), pinkKeys: wanted, blue: planner.blue, blueFilter: state.blueFilter, general: generalIds(slot, key), chosen: planner.sel,
        sort: state.parentSort, green: { key: state.greenKey, where: state.greenWhere } });
    // las unicas heredables que hay entre tus entrenadas; 564 Escapades primero
    const greens = [...new Set(owned.vets.flatMap(v => [v.factors, ...(v.parents || []).map(p => p.factors)].flat().map(f => String(Math.floor(f / 10)))))]
      .filter(k => D.factors[k]?.t === 5)
      .sort((a, b) => (D.factors[b].n === '564 Escapades') - (D.factors[a].n === '564 Escapades') || D.factors[a].n.localeCompare(D.factors[b].n));
    const option = (value, label, current) => `<option value="${value}" ${current === value ? 'selected' : ''}>${esc(label)}</option>`;
    planner.sel = chosen.map(p => p.vet.id);
    const chips = map => [...map.keys()].map(id => skillChip(id)).join('') || `<span class="hint">${esc(t('none'))}</span>`;
    const choose = p => `<button class="primary" data-action="chooseParent" data-id="${p.vet.id}">${esc(t('choose'))}</button>`;
    const drop = p => `<button class="x" data-action="unchooseParent" data-id="${p.vet.id}" aria-label="${esc(t('removeShort'))}">×</button>`;
    const nameOf = p => G.umaById.get(p.vet.card)?.name || p.vet.card;
    const both = chosen.length === 2;
    const picked = [0, 1].map(n => `<div><h4>${esc(t(n ? 'parent2' : 'parent1'))}</h4>${chosen[n]
      ? vetBlock(chosen[n], wanted, drop(chosen[n]), { compact: !both })
      : `<div class="vet empty">${esc(t(chosen.length ? 'chooseSecond' : 'chooseFirst'))}${chosen.length ? ' <a href="https://uma.moe" target="_blank" rel="noopener">uma.moe</a>' : ''}</div>`}</div>`).join('');
    const nothing = `<p class="hint">${esc(t(state.blueFilter || state.greenKey ? 'noFilter' : 'noPairs'))}</p>`;
    const list = both ? ''
      : chosen.length === 1 ? `<h3>${esc(t('bestPartners', nameOf(chosen[0])))}</h3>
          <div class="pair-body">${partners.map(p => vetBlock(p, wanted, choose(p))).join('') || nothing}</div>`
        : `<h3>${esc(t('bestPairs'))}</h3>
          ${pairs.map(x => `<div class="pair">
            <div class="pair-head">${pairHead(x, targets)}<button class="primary" data-action="useParents" data-ids="${x.parents.map(p => p.vet.id).join(',')}">${esc(t('use'))}</button></div>
            <div class="pair-body">${x.parents.map(p => vetBlock(p, wanted, choose(p), { single: false })).join('')}</div></div>`).join('') || nothing}
          <h3>${esc(t('bestSingles'))}</h3>
          <div class="pair-body">${singles.slice(0, 9).map(p => vetBlock(p, wanted, choose(p))).join('') || nothing}</div>`;
    openDialog(`${t('findParents')}: ${umaLabel(u)}`, `
      ${aptPanel(slot, key, chosen)}
      ${slot.wanted.length || state.general ? '' : `<p class="note warn-text">${esc(t('plannerNoSkills'))}</p>`}
      <p class="targets"><b>${esc(t('targetNeed'))}</b> ${chips(targets.need)}</p>
      <p class="targets"><b>${esc(t('targetDiscount'))}</b> ${chips(targets.discount)}</p>
      <p class="targets"><b>${esc(t('targetPink'))}</b> ${wanted.map(k => `<span class="spark pink needed">${esc(D.factors[PINK_KEY[k]].n)}</span>`).join('') || `<span class="hint">${esc(t('none'))}</span>`}</p>
      <p class="tools">
        <label class="check"><input type="checkbox" data-change="general" ${state.general ? 'checked' : ''}> ${esc(t('countGeneral'))}${state.general ? ` (${targets.general.size})` : ''}</label>
        <label class="check"><input type="checkbox" data-change="seekS" ${state.seekS ? 'checked' : ''}> ${esc(t('seekS'))}</label>
        <label>${esc(t('blueStat'))} <select data-change="blue"><option value="">—</option>${BLUE.map((k, n) => `<option value="${k}" ${planner.blue === k ? 'selected' : ''}>${STAT_NAMES[n]}</option>`).join('')}</select></label>
        <label>${esc(t('blueFilter'))} <select data-change="blueFilter">${[['', 'blueAll'], ['same', 'blueSame'], ['any', 'blueAny']].map(([v, k]) => `<option value="${v}" ${state.blueFilter === v ? 'selected' : ''}>${esc(t(k))}</option>`).join('')}</select></label></p>
      <p class="tools">
        <label>${esc(t('sortBy'))} <select data-change="parentSort">${option('skills', t('sortSkills'), state.parentSort)}${option('affinity', t('sortAffinity'), state.parentSort)}</select></label>
        <label>${esc(t('greenRequired'))} <select data-change="greenKey">${option('', t('greenNone'), state.greenKey)}${greens.map(k => option(k, D.factors[k].n, state.greenKey)).join('')}</select></label>
        ${state.greenKey ? `<label>${esc(t('greenWhere'))} <select data-change="greenWhere">${option('any', t('greenAny'), state.greenWhere)}${option('main', t('greenMain'), state.greenWhere)}${option('grand', t('greenGrand'), state.greenWhere)}</select></label>` : ''}</p>
      <div class="planner${both ? ' two' : ''}">
        <aside><h3>${esc(t('yourPick'))}</h3>
          ${both && pair ? `<div class="pair-head">${pairHead(pair, targets)}</div>` : ''}
          <div class="picked">${picked}</div>
          <p class="tools"><button class="primary" data-action="saveParents" ${chosen.length ? '' : 'disabled'}>${esc(t('saveParents'))}</button>${both ? ` <small>${esc(t('removeOne'))}</small>` : ''}</p>
        </aside>
        ${both ? '' : `<div>${list}</div>`}
      </div>
      <p class="note">${esc(t('plannerNote'))} ${esc(t('aptNote'))}</p>`, 'wide');
  }

  /* ---------- resumen ---------- */

  function overviewDialog() {
    picker = {};
    const missingCards = new Map();
    const sparksNeeded = new Map();
    const rows = [];
    const note = (map, k, v) => { if (!map.has(k)) map.set(k, []); map.get(k).push(v); };
    TT.forEach(key => team(key).forEach((slot, i) => {
      const u = G.umaById.get(slot.uma);
      if (!u) return;
      const where = `${L.DIST_NAMES[key]} ${i + 1}`;
      const parts = { inherit: [], potential: [], gold: [], scenario: [], none: [] };
      slot.wanted.forEach(id => {
        const st = G.status(id, slot, talentOf(slot));
        const name = skillName(id);
        if (st.code === 'inherit' || st.code === 'inheritWhite') {
          const s = D.skills[st.inherit.factorSkill].n;
          parts.inherit.push(s); note(sparksNeeded, s, where);
        }
        if (st.code === 'inheritWhite' || st.code === 'whiteOnly') parts.gold.push(name);
        if (st.code === 'locked') parts.potential.push(`${name} (Lv${Math.min(...st.sources.filter(x => x.level).map(x => x.level))})`);
        if (st.code === 'scenario') parts.scenario.push(name);
        if (st.code === 'none') parts.none.push(name);
      });
      const cards = slot.deck.map((id, n) => (id ? { c: G.cardById.get(id), borrowed: n === 5 } : null)).filter(Boolean);
      if (has('cards')) cards.filter(x => !x.borrowed && !owned.cards[x.c.id]).forEach(x => note(missingCards, cardShort(x.c), where));
      const parents = slot.parents.map(id => owned.vets.find(v => v.id === id)).filter(Boolean).map(v => G.umaById.get(v.card)).filter(Boolean);
      const sum = I18n.UI[I.lang].sum;
      const lines = Object.entries(parts).filter(([, l]) => l.length).map(([k, l]) => `<small class="${k === 'gold' ? 'bad-text' : ''}"><b>${esc(sum[k])}:</b> ${esc([...new Set(l)].join(', '))}</small>`).join('');
      const empty = 6 - cards.length;
      rows.push(`<button class="over-row" data-action="goSlot" data-key="${esc(key)}" data-i="${i}">
        ${umaImg(u)}<span class="over-who"><b>${esc(umaLabel(u))}</b><small>${esc(where)} · ${esc(slot.style ? L.STYLE_NAMES[slot.style] : t('noStyle'))}</small>
          <small>${esc(t('nSkills', slot.wanted.length))} · ${G.totalCost(slot.wanted, u)} SP</small></span>
        <span class="over-deck">${miniDeck(slot.deck)}${empty ? `<small class="warn-text">${esc(t('emptyCards', empty))}</small>` : ''}
          ${parents.length ? `<small>${esc(t('parentsTitle'))}: ${parents.map(p => esc(p.name)).join(' + ')}</small>` : ''}</span>
        <span class="over-notes">${lines || `<small class="ok-text">${esc(t('slotReady'))}</small>`}</span></button>`);
    }));
    const total = map => [...map].sort((a, b) => b[1].length - a[1].length).map(([k, v]) => `<li><b>${esc(k)}</b> <small>${esc(v.join(', '))}</small></li>`).join('');
    openDialog(t('overview'), rows.length ? `${rows.join('')}
      ${sparksNeeded.size ? `<h3>${esc(t('overSparks'))}</h3><ul>${total(sparksNeeded)}</ul>` : ''}
      ${missingCards.size ? `<h3>${esc(t('overCards'))}</h3><ul>${total(missingCards)}</ul>` : ''}` : `<p class="hint">${esc(t('overEmpty'))}</p>`);
  }

  function render() {
    I.lang = state.lang;
    if (!allLists().some(l => l.id === state.listActive)) state.listActive = 'default';
    groups = activeList().groups;
    reachableSkills = null;
    G.setScenario(state.scenario, shownScenarios().map(s => s.id));
    selected();
    renderHeader();
    renderScenario();
    renderWarnings();
    renderBoard();
    renderEditor();
    $('#foot').innerHTML = `${esc(t('foot', D.meta.generated.replace('T', ' '), D.meta.game))} · ${esc(t('sources'))}: <a href="https://gametora.com/umamusume" target="_blank" rel="noopener">GameTora</a>, <a href="https://uma.moe" target="_blank" rel="noopener">uma.moe</a> · ${esc(t('fan'))}`;
    save();
  }

  /* ---------- dialogos ---------- */

  const dialog = $('#dialog');
  let picker = {};
  let previous = null;     // buscador al que volver desde la ficha de una habilidad

  function openDialog(title, body, size = '') {
    dialog.className = size;
    $('#dialogBody').innerHTML = `<div class="dhead"><h2>${esc(title)}</h2><button class="x" data-action="close" aria-label="${esc(t('close'))}">×</button></div>${body}`;
    if (!dialog.open) dialog.showModal();
  }
  const closeDialog = () => { if (dialog.open) dialog.close(); previous = null; };

  const check = (name, label, on) => `<label class="check"><input type="checkbox" data-input="${name}" ${on ? 'checked' : ''}> ${esc(label)}</label>`;
  function filterBar(extra, below = '') {
    return `<div class="filters"><input type="search" data-input="q" placeholder="${esc(t('search'))}" value="${esc(picker.q)}" autocomplete="off">${extra}</div>${below}<div id="results" class="results"></div>`;
  }

  function cardFilters() {
    return `<div class="chip-filters" id="cardFilters">
      <span role="group" aria-label="${esc(t('filterRarity'))}" title="${esc(t('chipHint'))}">${[3, 2, 1].map(r => `<button class="pill${state.rarities.includes(r) ? ' on' : ''}" aria-pressed="${state.rarities.includes(r)}" data-action="fRar" data-v="${r}">${RARITY[r]}</button>`).join('')}</span>
      <span role="group" aria-label="${esc(t('filterType'))}" title="${esc(t('chipHint'))}">${TYPES.map(x => `<button class="type${state.types.includes(x) ? ' on' : ''}" aria-pressed="${state.types.includes(x)}" title="${esc(TYPE_NAMES[x])}" data-action="fType" data-v="${x}">${typeImg(x)}</button>`).join('')}</span>
    </div>`;
  }

  // dibuja el buscador descrito en `picker`
  function showPicker() {
    const { kind } = picker;
    if (kind === 'planner') { plannerDialog(); return; }
    if (kind === 'uma') {
      openDialog(t('pickUma'), filterBar(has('umas') ? check('mine', t('onlyMine'), picker.mine) : ''));
    } else if (kind === 'card') {
      openDialog(picker.n === 5 ? t('borrowedCard') : t('card', picker.n + 1),
        filterBar(`${has('cards') ? check('mine', t('onlyMine'), picker.mine) : ''}<small>${esc(t('searchSkillHint'))}</small>`, cardFilters()));
    } else {
      openDialog(t('addSkills'), filterBar(check('fit', t('onlyActive'), picker.fit)));
    }
    renderResults();
  }

  const onlyMine = kind => state.view !== 'only' && has(kind);
  function pickUma() { picker = { kind: 'uma', q: '', mine: onlyMine('umas') && state.mine.umas }; showPicker(); }
  function pickCard(n) { picker = { kind: 'card', n, q: '', mine: onlyMine('cards') && state.mine[n === 5 ? 'borrowed' : 'cards'] }; showPicker(); }
  function pickSkill() { picker = { kind: 'skill', q: '', fit: true, all: false }; showPicker(); }

  const ownButton = (kind, id) => {
    const on = !!owned[kind][id];
    return `<button class="own${on ? ' on' : ''}" data-action="own" data-kind="${kind}" data-id="${id}" aria-pressed="${on}" title="${esc(t(on ? 'owned' : 'markOwned'))}">${on ? '★' : '☆'}</button>`;
  };

  // condiciones en una linea, para las listas
  function shortCondition(id) {
    const g = D.skills[id].cond[0];
    if (!g) return '';
    const pre = I.condition(g[0]).map(a => a.join(' + ')).join(` ${t('or')} `);
    const con = I.condition(g[1]).map(a => a.join(' + ')).join(` ${t('or')} `);
    return [pre, con].filter(Boolean).join(' → ');
  }

  function renderResults() {
    const box = $('#results');
    if (!box) return;
    const { key, slot } = selected();
    const q = L.norm(picker.q);
    const none = `<p class="hint">${esc(t('noResults'))}</p>`;

    if (picker.kind === 'uma') {
      const dist = key === 'dirt' ? 'mile' : key;
      const surface = key === 'dirt' ? 'dirt' : 'turf';
      const used = new Set(TT.flatMap(k => team(k)).filter(s => s !== slot).map(s => G.umaById.get(s.uma)?.cid).filter(Boolean));
      const score = u => GRADE[grade(u, dist)] * 2 + GRADE[grade(u, surface)] * 2 + (slot.style ? GRADE[grade(u, slot.style)] : 0);
      const list = D.umas.filter(u => inView(u) && (!picker.mine || owned.umas[u.id]) && (!q || L.norm(umaLabel(u) + ' ' + u.title).includes(q)))
        .sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
      box.className = 'results grid';
      box.innerHTML = list.map(u => `<div class="pick-wrap">${ownButton('umas', u.id)}<button class="pick${used.has(u.cid) ? ' used' : ''}" data-action="setUma" data-id="${u.id}">
        ${umaImg(u)}<span><b>${esc(umaLabel(u))}</b> ${newTag(u)}
        <span class="apts">${aptChip(u, surface, surface === 'dirt' ? 'Dirt' : 'Turf')}${aptChip(u, dist, L.DIST_NAMES[dist])}</span>
        <span class="apts">${Object.keys(L.STYLES).map(s => aptChip(u, s, s)).join('')}</span>
        <small>${esc(bonusText(u))}</small>
        ${used.has(u.cid) ? `<small class="bad-text">${esc(t('alreadyUsed'))}</small>` : ''}</span></button></div>`).join('') || none;
      return;
    }

    if (picker.kind === 'card') {
      const u = G.umaById.get(slot.uma);
      const others = slot.deck.filter((id, n) => id && n !== picker.n).map(id => G.cardById.get(id).cid);
      const gives = c => slot.wanted.filter(w => [...c.hints, ...c.events].some(x => x === w || G.purchaseChain(x).includes(w)));
      const matchSkill = c => q.length > 2 && [...c.hints, ...c.events].some(id => D.skills[id] && L.norm(D.skills[id].n).includes(q));
      const list = D.cards.filter(c => inView(c) && (!picker.mine || owned.cards[c.id]) && state.types.includes(c.type)
          && state.rarities.includes(c.rar) && (!q || L.norm(c.name + ' ' + c.title).includes(q) || matchSkill(c)))
        .map(c => ({ c, g: gives(c) }))
        .sort((a, b) => b.g.length - a.g.length || b.c.rar - a.c.rar || (owned.cards[b.c.id]?.lb ?? -1) - (owned.cards[a.c.id]?.lb ?? -1));
      box.className = 'results grid';
      box.innerHTML = list.slice(0, 150).map(({ c, g }) => {
        const blocked = (u && c.cid === u.cid) || others.includes(c.cid);
        const skills = [...new Set([...c.events, ...c.hints])].filter(id => D.skills[id]);
        return `<div class="pick-wrap">${ownButton('cards', c.id)}<button class="pick" data-action="setCard" data-id="${c.id}" ${blocked ? 'disabled' : ''}>
          ${cardImg(c, 'big')}<span><b>${esc(c.name)}</b> <small>${esc(RARITY[c.rar])} ${esc(TYPE_NAMES[c.type])}${owned.cards[c.id] ? ` · LB${owned.cards[c.id].lb}` : ''}</small> ${newTag(c)}
          <small>${esc(c.title)}</small>
          ${g.length ? `<small class="ok-text">${esc(t('gives', g.length, g.map(id => D.skills[id].n).join(', ')))}</small>` : ''}
          <small class="skills">${skills.map(id => `<span class="${D.skills[id].r === 2 ? 'gold-text' : ''}">${esc(D.skills[id].n)}</span>`).join(' · ')}</small>
          ${blocked ? `<small class="bad-text">${esc(t('charUsed'))}</small>` : ''}</span></button></div>`;
      }).join('') || none;
      return;
    }

    const ctx = ctxOf(slot, key);
    const u = G.umaById.get(slot.uma);
    const talent = talentOf(slot);
    const matches = id => !q || L.norm(D.skills[id].n).includes(q) || L.norm(D.skills[id].desc).includes(q);
    const pool = Object.keys(D.skills).map(Number).filter(id => {
      const s = D.skills[id];
      if (!skillVisible(id) || G.isNegative(s) || s.r > 5 || (G.isUnique(s) && !s.orig)) return false;
      if (u && s.orig && u.uniq.includes(s.orig)) return false;
      return matches(id);
    });
    const inUse = id => slot.wanted.includes(id) || G.blockedBy(id, slot.wanted) != null;
    const rank = { ok: 0, chance: 1, locked: 2, whiteOnly: 3, inherit: 4, inheritWhite: 5, scenario: 6, none: 7 };
    const deckFull = slot.deck.every(Boolean);
    // cartas libres de conflicto que dan la dorada por evento, primero las tuyas
    const busy = new Set([u?.cid, ...slot.deck.filter(Boolean).map(c => G.cardById.get(c).cid)]);
    const giversFor = id => (deckFull || !u ? [] : G.cardsGiving(id)
      .filter(x => x.event && reachable(x.card) && suggestable(slot, x.card) && !busy.has(x.card.cid))
      .map(x => x.card).sort((a, b) => (!!owned.cards[b.id] - !!owned.cards[a.id]) || b.rar - a.rar).slice(0, 4));
    const row = id => {
      const st = G.status(id, slot, talent);
      const on = slot.wanted.includes(id);
      const block = on ? null : G.blockedBy(id, slot.wanted);
      let button = `<button class="primary" data-action="toggleSkill" data-id="${id}">${esc(t('add'))}</button>`;
      let cardsRow = '';
      if (on) button = `<button data-action="toggleSkill" data-id="${id}">${esc(t('removeShort'))}</button>`;
      else if (block) button = `<button disabled>${esc(blockText(block))}</button>`;
      else if (!G.canAdd(id, slot, talent)) {
        const cards = giversFor(G.baseOf(id));
        button = cards.length ? '' : `<button disabled>${esc(t('needDeck'))}</button>`;
        cardsRow = cards.length ? `<span class="givers">${esc(t('addCardLabel'))} ${cards.map(c => `<button data-action="offerCard" data-id="${c.id}" data-skill="${id}" title="${esc(cardShort(c))}${owned.cards[c.id] ? ` · LB${owned.cards[c.id].lb}` : ''}">${cardImg(c)}</button>`).join('')}</span>` : '';
      }
      const evo = G.isEvolved(D.skills[id]) ? `<small class="ok-text">${esc(t('buyWord'))} ${esc(D.skills[D.skills[id].pre].n)}</small>` : '';
      return `<div class="skill-row${on || block ? ' done' : ''}">${skillChip(id)}
        <span class="grow"><small>${esc(D.skills[id].desc)}</small><small class="cond">${esc(shortCondition(id))}</small>${evo}${cardsRow}</span>
        <span class="badge ${STATUS_CLASS[st.code]}">${esc(statusLabel(st.code))}</span>${button}</div>`;
    };
    const isGoldRow = id => D.skills[id].r === 2;
    const isCircle = id => D.skills[id].n.includes('◎');
    const shown = id => !picker.fit || G.activates(id, ctx);
    const open = pool.filter(id => !inUse(id) && shown(id));
    const options = { teamKey: key, groups, talent };
    const preferred = new Set(G.groupSkillIds(groups, key, slot.style));

    const evos = u ? G.evaluateEvolutions(slot, { teamKey: key, talent })
      .filter(e => !inUse(e.to) && matches(e.to) && shown(e.to)).map(e => e.to) : [];
    // doradas: con hueco en el deck van primero (se consiguen ya, o anadiendo una carta)
    const golds = open.filter(id => isGoldRow(id) && (G.canAdd(id, slot, talent) || giversFor(id).length))
      .map(id => ({ id, pref: preferred.has(id), can: G.canAdd(id, slot, talent) }))
      .sort((a, b) => (b.can - a.can) || (b.pref - a.pref) || D.skills[a.id].n.localeCompare(D.skills[b.id].n)).map(x => x.id);
    const hidden = open.filter(id => isGoldRow(id) && !golds.includes(id));
    const goldTop = deckFull ? [] : golds.slice(0, q ? 80 : 15);

    const eligible = new Set(open.filter(id => !isCircle(id) && !goldTop.includes(id)
      && (!isGoldRow(id) || golds.includes(id) || picker.all || q)));
    const missing = G.recommendMissing(slot, options).map(r => r.id).filter(id => eligible.has(id));
    const available = G.recommend(slot, options).filter(r => !r.warnings.length && !r.depends && eligible.has(r.id) && !missing.includes(r.id)).slice(0, 12).map(r => r.id);
    const first = new Set([...missing, ...available]);
    const others = [...eligible].filter(id => !first.has(id))
      .map(id => ({ id, rank: rank[G.status(id, slot, talent).code] }))
      .sort((a, b) => (q ? 0 : a.rank - b.rank) || D.skills[a.id].n.localeCompare(D.skills[b.id].n)).map(x => x.id);
    // las mejoras ◎ aparte: en Team Trials no dan mas puntos
    const upgrades = open.filter(isCircle).map(id => ({ id, rank: rank[G.status(id, slot, talent).code] }))
      .sort((a, b) => a.rank - b.rank || D.skills[a.id].n.localeCompare(D.skills[b.id].n)).map(x => x.id);
    const done = [...pool.filter(inUse), ...(u ? G.evolutionsOf(u.id).map(e => e.to).filter(id => slot.wanted.includes(id) && matches(id)) : [])]
      .sort((a, b) => D.skills[a].n.localeCompare(D.skills[b].n));

    const section = (title, ids) => (ids.length ? `<h4>${esc(title)}</h4>${ids.map(row).join('')}` : '');
    const toggleAll = hidden.length ? `<div class="hidden-note">${check('all', t('showAll'), picker.all)} <small>${esc(t('hiddenCount', hidden.length))}</small></div>` : '';
    const body = section(t('evolutions'), evos)
      + section(t('goldSection'), goldTop)
      + section(t('missingRec'), missing)
      + section(t('availableRec'), available)
      + section(t('others'), others.slice(0, 80))
      + (others.length > 80 ? `<p class="hint">${esc(t('showing', 80, others.length))}</p>` : '')
      + section(t('upgrades'), upgrades.slice(0, 40))
      + section(t('added'), done);
    box.className = 'results';
    box.innerHTML = toggleAll + (body || none);
  }

  /* ---------- ficha de habilidad ---------- */

  function conditionBlock(s) {
    const lines = expr => I.condition(expr).map(alt => `<ul>${alt.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join(`<p class="note">${esc(t('or'))}</p>`);
    return s.cond.map(([pre, con, fx, time], i) => `<div class="cond-group">
      ${s.cond.length > 1 ? `<h4>${esc(t('alternative', i + 1))}</h4>` : ''}
      ${pre ? `<p><b>${esc(t('precondition'))}</b></p>${lines(pre)}` : ''}
      ${con ? `<p><b>${esc(t('condition'))}</b></p>${lines(con)}` : ''}
      <p><b>${esc(t('effects'))}:</b> ${(fx || []).map(e => esc(I.effect(e, s.deb))).join(' · ')}</p>
      ${time > 0 ? `<p class="note">${esc(t('duration', (time / 10000).toFixed(1)))}</p>` : ''}
      <p class="raw">${esc(t('rawCode'))}: ${esc([pre, con].filter(Boolean).join(' → '))}</p>
    </div>`).join('');
  }

  function skillInfo(id) {
    const s = D.skills[id];
    const { slot } = selected();
    const u = G.umaById.get(slot.uma);
    if (dialog.open && picker.kind) previous = picker;
    picker = {};
    const inh = G.inheritance(id);
    const own = G.isUnique(s) && !s.orig;
    const evolved = G.isEvolved(s);
    const cards = evolved ? [] : G.cardsGiving(id).filter(x => reachable(x.card)).sort((a, b) => (!!owned.cards[b.card.id] - !!owned.cards[a.card.id]) || (b.event - a.event) || b.card.rar - a.card.rar);
    const umas = D.umas.filter(x => reachable(x) && (evolved ? x.evo.some(e => e[1] === id)
      : [...x.innate, ...x.awake, ...x.event, ...x.uniq].some(y => y === id || G.purchaseChain(y).includes(id))));
    const how = own ? t('inhOwn') : evolved ? t('inhEvo', D.skills[s.pre]?.n || '?') : !inh ? t('inhNone')
      : inh.type === 'unique' ? t('inhGreen', inh.owners.map(umaLabel).join(' / '))
        : inh.type === 'white' ? t('inhWhite') : t('inhGold', D.skills[inh.factorSkill].n);
    // requisitos: de esta evolucion, o de lo que se convierte esta habilidad en la uma elegida
    const evos = evolved ? D.umas.flatMap(x => G.evolutionsOf(x.id).filter(e => e.to === id)).slice(0, 1) : (u ? G.evolutionsOf(u.id, id) : []);
    const block = G.blockedBy(id, slot.wanted);
    const scen = (s.sce || []).map(n => G.scenarioById.get(n)).filter(x => x && shownScenarios().includes(x));
    const action = !u || own || (evolved && !G.evolutionsOf(u.id).some(e => e.to === id)) ? ''
      : slot.wanted.includes(id) ? `<button disabled>${esc(t('added'))}</button>`
        : block ? `<button disabled>${esc(blockText(block))}</button>`
          : !G.canAdd(id, slot, talentOf(slot)) ? `<button disabled>${esc(t('needDeck'))}</button>`
          : `<button class="primary" data-action="addFromInfo" data-id="${id}">${esc(t('addToUma'))}</button>`;
    openDialog(s.n, `
      <p class="tools">${previous ? `<button data-action="back">${esc(t('back'))}</button>` : ''}${action}</p>
      <p>${esc(s.desc)}</p>
      <p><b>${own || evolved ? esc(t('auto')) : esc(s.cost ?? '?') + ' SP'}</b> · <b>${esc(t('inheritance'))}:</b> ${esc(how)}</p>
      ${scen.length ? `<p><b>${esc(t('scenarios'))}:</b> ${scen.map(x => esc(x.name)).join(', ')}</p>` : ''}
      ${evos.map(e => `<div class="evo-row">${skillChip(e.from)}<span>→</span>${skillChip(e.to)}<p><b>${esc(t('evolveNeeds'))}</b></p><ul>${evoNeeds(e.groups).map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>`).join('')}
      <h3>${esc(t('conditions'))}</h3>
      ${conditionBlock(s) || `<p class="hint">${esc(t('none'))}</p>`}
      ${evolved ? '' : `<h3>${esc(t('cardsGiving', cards.length))}</h3>
      <div class="info-grid">${cards.map(({ card, event }) => `<span class="info-item">${cardImg(card)}<small>${esc(cardShort(card))}<br>${event ? esc(t('event')) : 'hint'}${owned.cards[card.id] ? ` · ${esc(t('youHave', owned.cards[card.id].lb))}` : ''} ${newTag(card)}</small></span>`).join('') || `<p class="hint">${esc(t('none'))}</p>`}</div>`}
      <h3>${esc(t('umasGiving', umas.length))}</h3>
      <div class="info-grid">${umas.map(x => `<span class="info-item">${umaImg(x)}<small>${esc(umaLabel(x))}${owned.umas[x.id] ? ` · ${esc(t('youOwnIt'))}` : ''} ${newTag(x)}</small></span>`).join('') || `<p class="hint">${esc(t('none'))}</p>`}</div>`);
    dialog.scrollTop = 0;
  }

  /* ---------- decks guardados ---------- */

  const miniDeck = deck => `<span class="mini-deck">${deck.map(id => (id ? `<span title="${esc(cardLabel(G.cardById.get(id)))}">${cardImg(G.cardById.get(id))}</span>` : '<span class="card-img none"></span>')).join('')}</span>`;

  function putDeck(source) {
    const { slot } = selected();
    const { deck, skipped } = G.pasteDeck(source, slot.uma);
    slot.deck = deck;
    closeDialog();
    render();
    toast(skipped.length ? t('skippedCards', skipped.map(cardShort).join(', ')) : t('deckPasted'));
  }

  function saveDeckDialog() {
    const { slot } = selected();
    picker = {};
    const u = G.umaById.get(slot.uma);
    openDialog(t('saveDeck'), `${miniDeck(slot.deck)}
      <form id="deckForm" class="tools"><label>${esc(t('deckName'))} <input id="deckName" maxlength="40" required value="${esc(u ? `${u.name} ${slot.style ? L.STYLE_NAMES[slot.style] : ''}`.trim() : '')}"></label>
      <button class="primary">${esc(t('save'))}</button></form>`);
    $('#deckName').select();
  }

  function decksDialog() {
    picker = {};
    openDialog(t('myDecks', state.decks.length), state.decks.map((d, n) => `<div class="saved-deck">
      <input data-rename="${n}" value="${esc(d.name)}" maxlength="40" aria-label="${esc(t('rename'))}">
      ${miniDeck(d.deck)}
      <button class="primary" data-action="applyDeck" data-n="${n}">${esc(t('apply'))}</button>
      <button data-action="deleteDeck" data-n="${n}">${esc(t('remove'))}</button>
    </div>`).join('') || `<p class="hint">${esc(t('noDecks'))}</p>`);
  }

  /* ---------- mis datos y compartir ---------- */

  function dataDialog() {
    picker = {};
    openDialog(t('myData'), `
      <p>${esc(t('dataIntro'))} <a href="https://github.com/Werseter/umadump" target="_blank" rel="noopener">umadump</a></p>
      <label class="drop" id="drop">${esc(t('drop'))}
        <input type="file" id="files" accept=".json,application/json" multiple></label>
      <ul>
        <li><code>support_card_data.json</code> — ${esc(t('dCards'))}: <b>${Object.keys(owned.cards).length}</b></li>
        <li><code>card_data.json</code> — ${esc(t('dUmas'))}: <b>${Object.keys(owned.umas).length}</b></li>
        <li><code>trained_chara_data.json</code> — ${esc(t('dVets'))}: <b>${owned.vets.length}</b></li>
      </ul>
      <p class="tools"><button data-action="clearOwned">${esc(t('deleteData'))}</button></p>`);
  }

  async function loadFiles(files) {
    const done = [];
    for (const file of files) {
      try {
        const json = JSON.parse((await file.text()).replace(/^﻿/, ''));
        const r = L.readDump(json);
        if (!r) { done.push(t('badFormat', file.name)); continue; }
        owned[r.type] = r.data;
        done.push(t({ cards: 'nCards', umas: 'nUmas', vets: 'nVets' }[r.type], Object.keys(r.data).length));
      } catch {
        done.push(t('badJson', file.name));
      }
    }
    // sin card_data, las umas entrenadas sirven para saber cuales tienes
    if (!Object.keys(owned.umas).length) owned.vets.forEach(v => { owned.umas[v.card] = { talent: 5, assumed: true }; });
    saveOwned();
    render();
    dataDialog();
    toast(t('loadedFiles', done.join(' · ')));
  }

  function summary() {
    const sum = I18n.UI[I.lang].sum;
    const lines = ['**Team Trials**'];
    const scenario = G.scenarioById.get(state.scenario);
    if (scenario) lines[0] += ` · ${scenario.name}`;
    TT.forEach(key => {
      if (!team(key).some(s => s.uma)) return;
      lines.push(`\n__${L.DIST_NAMES[key]}__`);
      team(key).forEach(slot => {
        const u = G.umaById.get(slot.uma);
        if (!u) return;
        lines.push(`• **${umaLabel(u)}**${slot.style ? ' — ' + L.STYLE_NAMES[slot.style] : ''}`);
        const deck = slot.deck.map((id, n) => id && cardShort(G.cardById.get(id)) + (n === 5 ? ` (${t('borrowedTag')})` : '')).filter(Boolean);
        if (deck.length) lines.push(`  Deck: ${deck.join(' | ')}`);
        const parts = { buy: [], inherit: [], potential: [], scenario: [], gold: [], none: [], evo: [] };
        slot.wanted.forEach(id => {
          const st = G.status(id, slot, talentOf(slot));
          const name = skillName(id);
          const white = st.inherit ? D.skills[st.inherit.factorSkill].n : '';
          if (st.code === 'ok' || st.code === 'chance') parts.buy.push(name);
          else if (st.code === 'inherit') parts.inherit.push(name);
          else if (st.code === 'inheritWhite') { parts.inherit.push(white); parts.gold.push(name); }
          else if (st.code === 'whiteOnly') { parts.buy.push(white); parts.gold.push(name); }
          else if (st.code === 'locked') parts.potential.push(name);
          else if (st.code === 'scenario') parts.scenario.push(name);
          else parts.none.push(name);
          G.evolutionsOf(u.id, id).forEach(e => parts.evo.push(`${name} → ${D.skills[e.to].n}`));
        });
        Object.entries(parts).forEach(([k, list]) => { if (list.length) lines.push(`  ${sum[k]}: ${[...new Set(list)].join(', ')}`); });
      });
    });
    return lines.join('\n');
  }

  /* ---------- editor de listas ---------- */

  const listUi = { section: 'generica', q: '' };
  const SECTIONS = () => [
    ['generica', t('listGeneral')],
    ...G.LIST_STYLES.map(k => [`estilo.${k}`, L.STYLE_NAMES[k]]),
    ...G.LIST_DISTANCES.map(k => [`distancia.${k}`, L.DIST_NAMES[k]]),
    ['dirt', 'Dirt'],
  ];
  const COMBOS = () => G.LIST_STYLES.flatMap(s => G.LIST_DISTANCES.map(d => [`combo.${s}+${d}`, `${L.STYLE_NAMES[s]} + ${L.DIST_NAMES[d]}`]));
  // la lista de claves de chispa de un grupo; con `make`, se crea si no existe
  function sectionList(g, section, make = false) {
    const [a, b] = [section.slice(0, section.indexOf('.')), section.slice(section.indexOf('.') + 1)];
    if (section === 'generica' || section === 'dirt') return g[section];
    if (a === 'combo' && make && !g.combo[b]) g.combo[b] = [];
    return g[a]?.[b] || [];
  }
  const uniqueName = (base, skipId) => {
    const names = new Set(allLists().filter(l => l.id !== skipId).map(l => l.name.toLowerCase()));
    let name = (base || t('lists')).trim().slice(0, 40), n = 2;
    while (names.has(name.toLowerCase())) name = `${(base || t('lists')).trim().slice(0, 34)} (${n++})`;
    return name;
  };
  const newListId = () => `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  function listParts() {
    const list = activeList();
    const key = listUi.section;
    const items = sectionList(list.groups, key);
    const count = k => sectionList(list.groups, k).length;
    $('#listSection').innerHTML = `<optgroup label="${esc(t('listSection'))}">${SECTIONS().map(([v, label]) => `<option value="${v}" ${v === key ? 'selected' : ''}>${esc(label)} (${count(v)})</option>`).join('')}</optgroup>
      <optgroup label="${esc(t('listCombo'))}">${COMBOS().map(([v, label]) => `<option value="${v}" ${v === key ? 'selected' : ''}>${esc(label)}${count(v) ? ` (${count(v)})` : ''}</option>`).join('')}</optgroup>`;
    const byName = (a, b) => D.factors[a].n.localeCompare(D.factors[b].n);
    $('#listChips').innerHTML = [...items].sort(byName).map(k => `<span class="chip-x">${esc(D.factors[k].n)}${list.fixed ? '' : `<button data-action="listRemove" data-key="${k}" aria-label="${esc(t('removeShort'))}">×</button>`}</span>`).join('')
      || `<span class="hint">${esc(t('listEmpty'))}</span>`;
    const pool = $('#listPool');
    if (!pool) return;
    const q = L.norm(listUi.q);
    const have = new Set(items);
    const found = G.heritablePool().filter(x => !have.has(x.key) && (!q || L.norm(x.name).includes(q))).sort((a, b) => a.name.localeCompare(b.name));
    pool.innerHTML = found.slice(0, 60).map(x => `<button class="pool-row" data-action="listAdd" data-key="${x.key}">${skillImg(D.skills[x.id])}<span>${esc(x.name)}</span><b>+</b></button>`).join('')
      || `<p class="hint">${esc(t('listNoMatch'))}</p>`;
  }

  function listsDialog() {
    picker = {};
    const list = activeList();
    const total = new Set([...list.groups.generica, ...Object.values(list.groups.estilo).flat(), ...Object.values(list.groups.distancia).flat(), ...list.groups.dirt, ...Object.values(list.groups.combo).flat()]).size;
    openDialog(t('listsTitle'), `
      <p class="note">${esc(t('listIntro'))}</p>
      <p class="tools">
        <label>${esc(t('listActive'))} <select data-change="listActive">${allLists().map(l => `<option value="${esc(l.id)}" ${l.id === list.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
        <small>${esc(t('listCount', total))}</small></p>
      <p class="tools">
        <label>${esc(t('listName'))} <input id="listName" maxlength="40" value="${list.fixed ? '' : esc(list.name)}" autocomplete="off"></label>
        <button data-action="listNew">${esc(t('listNew'))}</button>
        <button data-action="listDup">${esc(t('listDup'))}</button>
        <button data-action="listRename" ${list.fixed ? 'disabled' : ''}>${esc(t('listRename'))}</button>
        <button data-action="listDelete" ${list.fixed ? 'disabled' : ''}>${esc(t('listDelete'))}</button>
        <button data-action="listExport">${esc(t('listExport'))}</button>
        <label class="button">${esc(t('listImport'))} <input type="file" id="listFile" accept=".json,application/json" multiple hidden></label></p>
      ${list.fixed ? `<p class="note warn-text">${esc(t('listReadOnly'))}</p>` : ''}
      <p class="tools"><label>${esc(t('listSection'))} <select id="listSection" data-change="listSection"></select></label></p>
      <div class="list-edit">
        <div><h4>${esc(t('listInList'))}</h4><div id="listChips" class="chips-x"></div></div>
        ${list.fixed ? '' : `<div><h4>${esc(t('listSearch'))}</h4><input type="search" data-input="listq" value="${esc(listUi.q)}" placeholder="${esc(t('search'))}" autocomplete="off"><div id="listPool" class="pool"></div></div>`}
      </div>
      <p class="note">${esc(t('listNote'))}</p>`, 'wide');
    listParts();
  }

  // cambios sobre la lista en uso (la predeterminada no se toca)
  function editList(change) {
    const list = activeList();
    if (list.fixed) return;
    change(list);
    list.groups = G.cleanGroups(list.groups);
    render();
    listParts();
  }
  const slug = name => name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'lista';

  function addLists(files) {
    return Promise.all(files.map(async file => {
      try {
        const json = JSON.parse(await file.text());
        const groupsIn = G.cleanGroups(json);
        const any = [groupsIn.generica, ...Object.values(groupsIn.estilo), ...Object.values(groupsIn.distancia), groupsIn.dirt, ...Object.values(groupsIn.combo)].some(l => l.length);
        if (!any) return null;
        const name = uniqueName(String(json.nombre || json.name || file.name.replace(/\.json$/i, '')).trim() || t('lists'));
        const list = { id: newListId(), name, groups: groupsIn };
        state.lists.push(list);
        return list;
      } catch { return null; }
    })).then(done => done.filter(Boolean));
  }

  function shareDialog() {
    picker = {};
    openDialog(t('share'), `
      <p class="tools">
        <button data-action="download">${esc(t('download'))}</button>
        <label class="button">${esc(t('upload'))} <input type="file" id="teamFile" accept=".json" hidden></label>
        <button data-action="copy">${esc(t('copySummary'))}</button>
      </p>
      <textarea id="summary" rows="16" readonly>${esc(summary())}</textarea>`);
  }

  let toastTimer;
  function toast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.className = 'show';
    // dentro del dialogo abierto el aviso quedaria tapado
    (dialog.open ? dialog : document.body).appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.className = ''; }, 4000);
  }

  /* ---------- eventos ---------- */

  // doble clic: dejar solo ese filtro, o volver a todos si ya era el unico.
  // Los botones se redibujan entre ambos clics, por eso no sirve el evento dblclick
  let lastChip = { key: '', at: 0, before: [] };
  const chipClick = (el, list, value, all) => {
    const key = el.dataset.action + el.dataset.v;
    if (key === lastChip.key && Date.now() - lastChip.at < 450) {
      const wasOnly = lastChip.before.length === 1 && lastChip.before[0] === value;
      lastChip = { key: '', at: 0, before: [] };
      return wasOnly ? [...all] : [value];
    }
    lastChip = { key, at: Date.now(), before: list };
    return toggle(list, value);
  };
  const toggle = (list, v) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v]);
  const addSkill = id => {
    const { slot } = selected();
    if (!G.canAdd(id, slot, talentOf(slot))) return;
    slot.wanted = G.addWanted(slot.wanted, id, slot.uma);
  };

  function refreshCardFilters() {
    $('#cardFilters').outerHTML = cardFilters();
    renderResults();
    save();
  }

  const actions = {
    lang: el => { state.lang = el.dataset.lang; render(); },
    select: el => { state.sel = { key: el.dataset.key, i: Number(el.dataset.i) }; render(); if (!selected().slot.uma) pickUma(); else if (window.innerWidth < 900) $('#editor').scrollIntoView({ behavior: 'smooth' }); },
    close: closeDialog,
    back: () => { picker = previous; previous = null; showPicker(); },
    pickUma, pickSkill,
    pickCard: el => pickCard(Number(el.dataset.n)),
    fRar: el => { state.rarities = chipClick(el, state.rarities, Number(el.dataset.v), [3, 2, 1]); refreshCardFilters(); },
    fType: el => { state.types = chipClick(el, state.types, el.dataset.v, TYPES); refreshCardFilters(); },
    setUma: el => {
      const { key, i, slot } = selected();
      const u = G.umaById.get(Number(el.dataset.id));
      const next = emptySlot();
      next.uma = u.id;
      next.deck = slot.deck;
      next.wanted = G.cleanWanted(slot.wanted, u.id);
      next.style = slot.style || Object.keys(L.STYLES).sort((a, b) => GRADE[grade(u, b)] - GRADE[grade(u, a)])[0];
      team(key)[i] = next;
      closeDialog(); render();
    },
    clearSlot: () => { const { key, i } = selected(); team(key)[i] = emptySlot(); render(); },
    style: el => { selected().slot.style = el.dataset.style; render(); },
    setCard: el => { selected().slot.deck[picker.n] = Number(el.dataset.id); closeDialog(); render(); },
    dropCard: el => { selected().slot.deck[Number(el.dataset.n)] = null; render(); },
    copyDeck: () => { state.clip = [...selected().slot.deck]; render(); toast(t('deckCopied')); },
    pasteDeck: () => { if (state.clip) putDeck(state.clip); },
    clearDeck: () => { selected().slot.deck = noDeck(); render(); },
    saveDeck: saveDeckDialog,
    myDecks: decksDialog,
    applyDeck: el => putDeck(state.decks[Number(el.dataset.n)].deck),
    deleteDeck: el => {
      const n = Number(el.dataset.n);
      if (!confirm(t('confirmDelete', state.decks[n].name))) return;
      state.decks.splice(n, 1); render(); decksDialog();
    },
    toggleSkill: el => {
      const { slot } = selected();
      const id = Number(el.dataset.id);
      if (slot.wanted.includes(id)) slot.wanted = slot.wanted.filter(x => x !== id);
      else addSkill(id);
      const top = $('#results').scrollTop;
      render(); renderResults();
      $('#results').scrollTop = top;
    },
    addSkill: el => { addSkill(Number(el.dataset.id)); render(); },
    addFromInfo: el => { const id = Number(el.dataset.id); addSkill(id); render(); skillInfo(id); },
    addTop: () => {
      const { key, slot } = selected();
      const top = G.recommend(slot, { teamKey: key, groups, talent: talentOf(slot) }).filter(r => skillVisible(r.id) && !r.warnings.length && !r.depends && !D.skills[r.id].n.includes('◎')).slice(0, 8);
      top.forEach(r => addSkill(r.id));   // las excluyentes se descartan solas
      render();
    },
    unEvolve: el => {
      const { slot } = selected();
      const id = Number(el.dataset.id);
      slot.wanted = slot.wanted.map(x => (x === id ? D.skills[id].pre : x));
      render();
    },
    dropSkill: el => { const { slot } = selected(); slot.wanted = slot.wanted.filter(x => x !== Number(el.dataset.id)); render(); },
    info: el => skillInfo(Number(el.dataset.id)),
    planner: () => { planner.sel = [...selected().slot.parents]; plannerDialog(); },
    chooseParent: el => { planner.sel = [...planner.sel, Number(el.dataset.id)].slice(0, 2); plannerDialog(); dialog.scrollTop = 0; },
    unchooseParent: el => { planner.sel = planner.sel.filter(id => id !== Number(el.dataset.id)); plannerDialog(); },
    saveParents: () => { selected().slot.parents = [...planner.sel]; closeDialog(); render(); },
    offerCard: el => offerCard(Number(el.dataset.id), Number(el.dataset.skill) || null),
    placeCard: el => {
      const { slot } = selected();
      slot.deck[Number(el.dataset.n)] = Number(el.dataset.id);
      if (el.dataset.skill) addSkill(Number(el.dataset.skill));
      const back = returnTo;
      returnTo = null;
      render();
      if (back) { picker = back; showPicker(); } else closeDialog();
    },
    useParents: el => { selected().slot.parents = el.dataset.ids.split(',').map(Number); closeDialog(); render(); },
    dropParents: () => { selected().slot.parents = []; render(); },
    overview: overviewDialog,
    lists: listsDialog,
    listAdd: el => editList(l => { const k = Number(el.dataset.key); const arr = sectionList(l.groups, listUi.section, true); if (!arr.includes(k)) arr.push(k); }),
    listRemove: el => editList(l => {
      const k = Number(el.dataset.key);
      const arr = sectionList(l.groups, listUi.section);
      const at = arr.indexOf(k);
      if (at >= 0) arr.splice(at, 1);
    }),
    listNew: () => {
      const list = { id: newListId(), name: uniqueName($('#listName').value), groups: G.emptyGroups() };
      state.lists.push(list); state.listActive = list.id; render(); listsDialog();
    },
    listDup: () => {
      const from = activeList();
      const list = { id: newListId(), name: uniqueName($('#listName').value.trim() || `${from.name} (${t('listDup').toLowerCase()})`), groups: G.cleanGroups(JSON.parse(JSON.stringify(from.groups))) };
      state.lists.push(list); state.listActive = list.id; render(); listsDialog();
    },
    listRename: () => {
      const list = activeList();
      if (list.fixed) return;
      list.name = uniqueName($('#listName').value, list.id);
      render(); listsDialog();
    },
    listDelete: () => {
      const list = activeList();
      if (list.fixed || !confirm(t('listConfirmDelete', list.name))) return;
      state.lists = state.lists.filter(l => l.id !== list.id);
      state.listActive = 'default';
      render(); listsDialog(); toast(t('listDeleted', list.name));
    },
    listExport: () => {
      const list = activeList();
      const body = { app: 'uma-team-builder-lista', nombre: list.fixed ? 'Predeterminada' : list.name, ...G.cleanGroups(list.groups) };
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(body, null, 1)], { type: 'application/json' }));
      a.download = `lista-${slug(body.nombre)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
    goSlot: el => { state.sel = { key: el.dataset.key, i: Number(el.dataset.i) }; closeDialog(); render(); $('#editor').scrollIntoView({ behavior: 'smooth' }); },
    own: el => {
      const { kind } = el.dataset;
      const id = Number(el.dataset.id);
      if (owned[kind][id]) delete owned[kind][id];
      else owned[kind][id] = kind === 'cards' ? { lb: 4, level: 0, manual: true } : { talent: 5, manual: true };
      saveOwned();
      const top = $('#results').scrollTop;
      render(); renderResults();
      $('#results').scrollTop = top;
    },
    data: dataDialog,
    share: shareDialog,
    clearOwned: () => {
      if (!confirm(t('confirmData'))) return;
      Object.assign(owned, { umas: {}, cards: {}, vets: [] }); saveOwned(); render(); dataDialog();
    },
    download: () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'uma-team-builder', teams: state.teams, decks: state.decks }, null, 1)], { type: 'application/json' }));
      a.download = 'equipos-uma.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
    copy: async () => {
      const area = $('#summary');
      try { await navigator.clipboard.writeText(area.value); } catch { area.select(); document.execCommand('copy'); }
      toast(t('summaryCopied'));
    },
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (el && !el.disabled) actions[el.dataset.action]?.(el);
    else if (e.target === dialog) closeDialog();
  });
  dialog.addEventListener('close', () => { previous = null; });

  document.addEventListener('input', e => {
    const name = e.target.dataset.input;
    if (!name) return;
    if (name === 'listq') { listUi.q = e.target.value; listParts(); return; }
    picker[name] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (name === 'mine') {
      state.mine[picker.kind === 'uma' ? 'umas' : picker.n === 5 ? 'borrowed' : 'cards'] = picker.mine;
      save();
    }
    renderResults();
  });

  document.addEventListener('submit', e => {
    if (e.target.id !== 'deckForm') return;
    e.preventDefault();
    const name = $('#deckName').value.trim().slice(0, 40);
    if (!name) return;
    // mismo nombre: se reemplaza
    state.decks = [...state.decks.filter(d => d.name !== name), { name, deck: [...selected().slot.deck] }];
    closeDialog(); render(); toast(t('deckSaved', name));
  });

  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.id === 'viewSelect') { state.view = el.value; render(); }
    else if (el.id === 'scenarioSelect') { state.scenario = el.value ? Number(el.value) : null; render(); }
    else if (el.dataset.rename !== undefined) {
      const d = state.decks[Number(el.dataset.rename)];
      if (el.value.trim()) d.name = el.value.trim().slice(0, 40); else el.value = d.name;
      save();
    }
    else if (el.dataset.change === 'talent') { selected().slot.talent = Number(el.value); render(); }
    else if (el.dataset.change === 'vet') { selected().slot.vet = Number(el.value) || null; render(); }
    else if (el.dataset.change === 'listActive') { state.listActive = el.value; render(); listsDialog(); }
    else if (el.dataset.change === 'listSection') { listUi.section = el.value; listUi.q = ''; listsDialog(); }
    else if (el.id === 'listFile') {
      const added = await addLists([...el.files]);
      if (added.length) { state.listActive = added[added.length - 1].id; render(); listsDialog(); toast(t('listImported', added.length)); } else toast(t('listBad'));
    }
    else if (el.dataset.change === 'blue') { planner.blue = el.value; plannerDialog(); }
    else if (el.dataset.change === 'general') { state.general = el.checked; render(); plannerDialog(); }
    else if (el.dataset.change === 'seekS') { state.seekS = el.checked; render(); plannerDialog(); }
    else if (el.dataset.change === 'blueFilter') { state.blueFilter = el.value; save(); plannerDialog(); }
    else if (['parentSort', 'greenKey', 'greenWhere'].includes(el.dataset.change)) { state[el.dataset.change] = el.value; save(); plannerDialog(); }
    else if (el.id === 'files') loadFiles([...el.files]);
    else if (el.id === 'teamFile' && el.files[0]) {
      try {
        const json = JSON.parse(await el.files[0].text());
        if (json.app !== 'uma-team-builder') throw new Error('formato');
        state.teams = cleanTeams(json.teams);
        const incoming = cleanDecks(json.decks);
        state.decks = [...state.decks.filter(d => !incoming.some(x => x.name === d.name)), ...incoming];
        closeDialog(); render(); toast(t('teamsLoaded'));
      } catch { toast(t('notTeams')); }
    }
  });

  let dragged = null;
  const slotAt = e => e.target.closest?.('.tile');
  document.addEventListener('dragstart', e => {
    const el = slotAt(e);
    if (!el) return;
    dragged = { key: el.dataset.key, i: Number(el.dataset.i) };
    e.dataTransfer.setData('text/plain', 'slot');
  });
  document.addEventListener('dragend', () => { dragged = null; });
  document.addEventListener('dragover', e => { if ((dragged && slotAt(e)) || e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', e => {
    const target = slotAt(e);
    if (dragged && target) {
      e.preventDefault();
      const to = { key: target.dataset.key, i: Number(target.dataset.i) };
      const a = team(dragged.key), b = team(to.key);
      [a[dragged.i], b[to.i]] = [b[to.i], a[dragged.i]];
      state.sel = to;
      dragged = null;
      render();
      return;
    }
    if (!e.dataTransfer?.files.length) return;
    e.preventDefault();
    loadFiles([...e.dataTransfer.files]);
  });
  document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.classList.add('broken'); }, true);

  render();
})();
