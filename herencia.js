/* Pestana «Herencia»: un arbol de objetivo, dos padres y cuatro abuelos, con tus entrenadas o umas que piensas
   entrenar, y un buscador de entrenadas para cada hueco. Las reglas estan en logica.js. */
(function (root) {
  'use strict';

  const SORTS = ['best', 'skills', 'g1', 'affinity'];

  function create(env) {
    const { D, L, G, t, esc, $, state, owned, save, umaImg, umaLabel, skillChip, PINK_KEY, groups, today } = env;
    let q = '';
    let drawnSpot = null;     // para volver la lista arriba al cambiar de casilla
    const races = D.races || [];

    // cada hueco: { vet } o { card } (quien va), y `pink`: la rosa que se quiere ahi
    const blank = () => ({ nodes: {}, spot: 'target', tab: 'vets', f: { general: true, style: 'pace', dist: '', sort: 'best' } });
    const cleanPink = p => (Array.isArray(p) && p[0] in PINK_KEY && [1, 2, 3].includes(p[1]) ? [p[0], p[1]] : null);
    function clean(x) {
      const out = blank();
      if (!x || typeof x !== 'object') return out;
      G.SPOTS.forEach(spot => {
        const n = x.nodes?.[spot];
        if (!n) return;
        const pink = spot === 'target' ? null : cleanPink(n.pink);
        if (Number.isInteger(n.vet) && spot !== 'target') out.nodes[spot] = { vet: n.vet, pink };
        else if (G.umaById.has(n.card)) out.nodes[spot] = { card: n.card, pink };
        else if (pink) out.nodes[spot] = { pink };
      });
      if (G.SPOTS.includes(x.spot)) out.spot = x.spot;
      if (x.tab === 'plan') out.tab = 'plan';
      const f = x.f || {};
      out.f.general = f.general !== false;
      if (f.style in L.STYLES || f.style === '') out.f.style = f.style;
      if (f.dist in L.DIST_NAMES) out.f.dist = f.dist;
      if (SORTS.includes(f.sort)) out.f.sort = f.sort;
      return out;
    }

    const model = () => state.inherit;
    const lineage = spot => G.lineage(model().nodes, spot, owned.vets);
    const parentOf = spot => (spot.startsWith('g1') ? 'p1' : spot.startsWith('g2') ? 'p2' : 'target');
    // los abuelos de una entrenada vienen con ella: no se pueden cambiar
    const locked = spot => spot.startsWith('g') && !!model().nodes[parentOf(spot)]?.vet;
    const pinkName = apt => D.factors[PINK_KEY[apt]].n;
    const spotName = spot => (spot === 'target' ? t('inhTarget') : spot.startsWith('p') ? t('inhParent', spot[1]) : t('inhGrand', spot[1], spot[2]));
    const option = (v, label, current) => `<option value="${esc(v)}" ${String(current) === String(v) ? 'selected' : ''}>${esc(label)}</option>`;

    // las habilidades que interesan, de la lista en uso: generales, estilo y pista elegidos
    function wanted() {
      const { f } = model();
      const list = groups();
      if (!list) return [];
      return [...G.groupSkillIds({ ...list, generica: f.general ? list.generica : [] }, f.dist || null, f.style || null)];
    }

    const hasUma = node => !!(node?.vet || node?.card);
    // lo que se pide al buscar en ese hueco: su rosa y, en un padre, las de sus dos abuelos
    const asked = spot => ({ own: model().nodes[spot]?.pink || null, grands: (G.TREE[spot] || []).map(s => model().nodes[s]?.pink || null) });
    const asksPink = spot => { const a = asked(spot); return !!a.own || a.grands.some(Boolean); };
    // entrenadas que pueden ir en el hueco y cumplen lo pedido
    function matching(spot) {
      const without = { ...model().nodes };
      delete without[spot];
      const { own, grands } = asked(spot);
      return owned.vets.filter(v => G.umaById.has(v.card) && G.matchesPink(v, own, grands) && G.fits(without, spot, v.card, owned.vets));
    }

    /* ---------- arbol ---------- */

    const aptGrid = list => `<span class="inh-apts">${list.map(a => `<span class="g${a.to}${a.to !== a.from ? ' up' : ''}" title="${esc(`${pinkName(a.apt)}: ${a.from}${a.to !== a.from ? ` → ${a.to}` : ''}${a.stars ? ` (${a.stars}★)` : ''}`)}"><i>${esc(pinkName(a.apt).split(' ')[0])}</i><b>${a.to}</b></span>`).join('')}</span>`;
    const staticApts = apt => (apt ? aptGrid(L.APT && Object.keys(PINK_KEY).sort((a, b) => L.APT[a] - L.APT[b]).map(k => ({ apt: k, from: apt[L.APT[k]], to: apt[L.APT[k]], stars: 0 }))) : '');

    // chispas azules, rosas y verdes que trae (solo las propias)
    const colors = (factors, types = [0, 1, 5]) => factors.map(f => ({ key: String(Math.floor(f / 10)), stars: f % 10 }))
      .map(x => ({ ...x, d: D.factors[x.key] }))
      .filter(x => x.d && types.includes(x.d.t))
      .map(x => `<span class="spark ${x.d.t === 0 ? 'blue' : x.d.t === 1 ? 'pink' : 'green'}">${esc(x.d.n)} ${x.stars}★</span>`).join('');

    // los dos padres de una entrenada, con su rosa
    const grandLines = (parents, label) => parents.map((p, i) => (p ? `<span class="inh-grand"><small>${esc(label(i + 1))}</small> ${esc(G.umaById.get(p.card)?.name || '?')} ${colors(p.factors, [1])} <small>${esc(t('inhWins', G.g1Wins(p.wins)))}</small></span>` : '')).join('');

    const pinkPicker = (spot, pink) => `<span class="inh-pink">${esc(t('inhWantPink'))}
      <select data-inh="pink" data-spot="${spot}" aria-label="${esc(t('inhWantPink'))}">${option('', '—', pink?.[0] || '')}${Object.keys(PINK_KEY).map(k => option(k, pinkName(k), pink?.[0])).join('')}</select>
      <select data-inh="pinkStars" data-spot="${spot}" aria-label="★" ${pink ? '' : 'disabled'}>${[1, 2, 3].map(n => option(n, `${n}★`, pink?.[1] ?? 3)).join('')}</select></span>`;

    function nodeHtml(spot) {
      const node = model().nodes[spot];
      const sel = model().spot === spot ? ' sel' : '';
      const fromVet = locked(spot);
      const line = fromVet ? lineage(parentOf(spot))?.parents[spot.endsWith('1') ? 0 : 1] : lineage(spot);
      const uma = line?.card ? G.umaById.get(line.card) : null;
      const kind = fromVet ? t('inhWithVet') : node?.vet ? t('inhVet') : node?.card ? t('inhPlanned') : '';
      const head = `<div class="inh-head" ${fromVet ? '' : `role="button" tabindex="0" data-action="inhSpot" data-spot="${spot}"`}>
        ${uma ? umaImg(uma) : '<span class="inh-hole">+</span>'}
        <span><small>${esc(spotName(spot))}${kind ? ` · ${esc(kind)}` : ''}</small><b>${esc(uma ? umaLabel(uma) : t('inhChoose'))}</b></span></div>`;
      let body = '';
      if (uma) {
        if (line.vet || fromVet) {
          body += `<span class="inh-sparks">${colors(line.factors)}</span><small>${esc(t('inhWins', G.g1Wins(line.wins)))}</small>${line.vet ? staticApts(G.vetApt(line.vet)) : ''}`;
          // los padres de un abuelo entrenado: cuentan para las aptitudes del padre que entrenes
          if (!fromVet && spot.startsWith('g')) body += `<span class="inh-greats">${grandLines(line.parents, () => t('inhGreat'))}</span>`;
        } else if (!spot.startsWith('g')) {
          const res = G.evaluateNode(line);
          body += `${aptGrid(res.apt)}<small>${esc(t('inhG1', res.g1.can.length, races.length))} · ${esc(t('inhAffinity', res.affinity.total))}</small>`;
        } else body += staticApts(uma.apt);
      }
      if (spot !== 'target' && !fromVet && !node?.vet) body += pinkPicker(spot, node?.pink);
      // sin nadie puesto: decir de una vez si ya se tiene algo asi
      if (spot !== 'target' && !fromVet && !hasUma(node) && asksPink(spot) && owned.vets.length) {
        const n = matching(spot).length;
        body += n ? `<button class="inh-have ok-text" data-action="inhSpot" data-spot="${spot}">${esc(t('inhHave', n))}</button>`
          : `<span class="inh-have warn-text">${esc(t('inhTrain'))}</span>`;
      }
      const clear = hasUma(node) && !fromVet ? `<button class="x" data-action="inhClear" data-spot="${spot}" aria-label="${esc(t('removeShort'))}">×</button>` : '';
      return `<div class="inh-node${sel}${fromVet ? ' locked' : ''}${hasUma(node) || fromVet ? '' : ' empty'}">${clear}${head}${body}</div>`;
    }

    function skillFilters() {
      const { f } = model();
      return `<div class="inh-want"><b>${esc(t('inhSkillsOf'))}</b>
        <label class="check"><input type="checkbox" data-inh="f.general" ${f.general ? 'checked' : ''}> ${esc(t('listGeneral'))}</label>
        <select data-inh="f.style" aria-label="${esc(t('inhNoStyle'))}">${option('', t('inhNoStyle'), f.style)}${Object.keys(L.STYLES).map(s => option(s, L.STYLE_NAMES[s], f.style)).join('')}</select>
        <select data-inh="f.dist" aria-label="${esc(t('inhNoTrack'))}">${option('', t('inhNoTrack'), f.dist)}${Object.keys(L.DIST_NAMES).map(k => option(k, L.DIST_NAMES[k], f.dist)).join('')}</select></div>`;
    }

    function summaryHtml() {
      const target = lineage('target');
      if (!target) return `<p class="hint">${esc(t('inhStart'))}</p>`;
      const res = G.evaluateNode(target, { wanted: wanted() });
      const lost = ['turf', 'dirt'].map(s => {
        const list = res.g1.lost.filter(r => r.s === s);
        return list.length ? `<p><b>${s === 'dirt' ? 'Dirt' : 'Turf'}:</b> ${list.map(r => `<span class="inh-race">${esc(r.n)} <i>${esc(L.DIST_NAMES[r.d])}</i></span>`).join('')}</p>` : '';
      }).join('');
      const skills = [...res.skills].sort((a, b) => b[1] - a[1]);
      return `<div class="inh-box"><h3>${esc(t('inhSummary'))}</h3>
        <p><b>${esc(t('inhG1', res.g1.can.length, races.length))}</b> · ${esc(t('inhAffinity', res.affinity.total))}${res.affinity.shared ? ` · ${esc(t('sharedG1', res.affinity.shared))}` : ''} <small class="hint">${esc(t('inhMinNote'))}</small></p>
        <details ${res.g1.lost.length <= 12 ? 'open' : ''}><summary>${esc(t('inhLost', res.g1.lost.length))}</summary>${lost || `<p class="ok-text">${esc(t('inhAll'))}</p>`}</details>
        <h4>${esc(t('inhSkills', skills.length))}</h4>
        <p class="chips">${skills.map(([id, n]) => skillChip(id, `<i>${n}★</i>`)).join('') || `<span class="hint">${esc(t('none'))}</span>`}</p></div>`;
    }

    /* ---------- buscador ---------- */

    // cada entrenada puesta en el hueco elegido: lo que aporta en habilidades, G1 y afinidad
    function candidates() {
      const m = model();
      const { spot, f } = m;
      const want = wanted();
      const grand = spot.startsWith('g');
      const parentSpot = parentOf(spot);
      const without = { ...m.nodes };
      delete without[spot];
      const score = nodes => {
        const target = G.lineage(nodes, 'target', owned.vets);
        const res = target ? G.evaluateNode(target) : null;
        const parent = grand && nodes[parentSpot]?.card ? G.evaluateNode(G.lineage(nodes, parentSpot, owned.vets)) : null;
        return { runs: (res?.g1.can.length ?? 0) * 3 + (parent?.g1.can.length ?? 0), affinity: res?.affinity.total ?? 0, parentAffinity: parent?.affinity.total ?? 0 };
      };
      // se compara contra el hueco vacio, sin la rosa supuesta
      const base = score(without);
      const needle = L.norm(q);
      return matching(spot).map(vet => {
        const uma = G.umaById.get(vet.card);
        if (needle && !L.norm(`${umaLabel(uma)} ${vet.memo || ''}`).includes(needle)) return null;
        const own = { factors: vet.factors };
        const line = [own, ...(vet.parents || [])];
        // un abuelo solo pasa al objetivo sus propias chispas; un padre, las suyas y las de sus padres
        const reach = grand ? [own] : line;
        const hits = want.map(id => [id, G.skillStars(reach, id)]).filter(([, n]) => n);
        const withParents = grand ? want.filter(id => G.skillStars(line, id)).length : hits.length;
        const nodes = { ...without, [spot]: { vet: vet.id } };
        const res = score(nodes);
        const stars = hits.reduce((a, [, n]) => a + n, 0);
        const affinity = res.affinity - base.affinity;
        const parentAffinity = res.parentAffinity - base.parentAffinity;
        const wins = G.g1Wins(vet.wins);
        // las aptitudes que levanta pesan mas que el resto
        const best = (res.runs - base.runs) * 15 + hits.length * 10 + stars * 3 + affinity + parentAffinity + wins * 3;
        const parents = G.lineage({ ...m.nodes, [spot]: { vet: vet.id } }, spot, owned.vets).parents;
        return { vet, uma, parents, hits, stars, withParents, wins, affinity, parentAffinity, best };
      }).filter(Boolean).sort((a, b) => ({
        best: b.best - a.best,
        skills: b.hits.length - a.hits.length || b.stars - a.stars,
        g1: b.wins - a.wins || b.affinity - a.affinity,
        affinity: (b.affinity + b.parentAffinity) - (a.affinity + a.parentAffinity) || b.best - a.best,
      }[f.sort]));
    }

    const plus = n => (n > 0 ? `+${n}` : String(n));
    function vetResults() {
      if (!owned.vets.length) return `<p class="hint">${esc(t('loadVets'))}</p><p><button data-action="data">${esc(t('myData'))}</button></p>`;
      const m = model();
      const { spot } = m;
      const grand = spot.startsWith('g');
      const hasTarget = !!m.nodes.target;
      // sin saber quien es el padre, la afinidad de un abuelo no se puede calcular
      const showAffinity = !grand || !!m.nodes[parentOf(spot)]?.card;
      const list = candidates();
      if (!list.length) {
        return asksPink(spot) && !q ? `<p class="warn-text">${esc(t('inhNoneTrain'))}</p><p><button data-action="inhTab" data-tab="plan">${esc(t('inhPlanTab'))}</button></p>`
          : `<p class="hint">${esc(t('noResults'))}</p>`;
      }
      return `<small>${esc(t('inhFound', list.length))}</small>${list.slice(0, 40).map(c => `<div class="inh-row">
        <div class="row">${umaImg(c.uma)}<span class="grow"><b>${esc(umaLabel(c.uma))}</b><br><small>${c.vet.rank} ${esc(t('pts'))}${c.vet.memo ? ` · ${esc(c.vet.memo)}` : ''}</small></span>
          <button class="primary" data-action="inhUse" data-id="${c.vet.id}">${esc(t('choose'))}</button></div>
        <span class="inh-sparks">${colors(c.vet.factors)}</span>
        ${grandLines(c.parents, n => (grand ? t('inhGreat') : t('inhGrandShort', n)))}
        <p><span class="tag ok">${esc(t('inhWins', c.wins))}</span>${hasTarget && showAffinity ? `<span class="tag">${esc(t('inhDeltaAff', plus(c.affinity)))}</span>` : ''}${grand && showAffinity ? `<span class="tag">${esc(t('inhDeltaParentAff', plus(c.parentAffinity)))}</span>` : ''}
          <span class="tag inherit" title="${esc(c.hits.map(([id, n]) => `${D.skills[id].n} ${n}★`).join('\n'))}">${esc(t('inhHits', c.hits.length, c.stars))}</span>
          ${grand && c.withParents > c.hits.length ? `<small>${esc(t('inhWithParents', c.withParents))}</small>` : ''}</p></div>`).join('')}`;
    }

    function planResults() {
      const spot = model().spot;
      const needle = L.norm(q);
      const rest = { ...model().nodes };
      delete rest[spot];
      const list = D.umas.filter(u => G.isReleased(u, today) && (!needle || L.norm(umaLabel(u)).includes(needle)) && G.fits(rest, spot, u.id, owned.vets))
        .sort((a, b) => umaLabel(a).localeCompare(umaLabel(b)));
      return `<div class="inh-umas">${list.map(u => `<button data-action="inhPlan" data-id="${u.id}">${umaImg(u)}<small>${esc(umaLabel(u))}</small></button>`).join('')}</div>`;
    }

    // lo que se esta buscando, segun las rosas de las casillas
    function askedHtml(spot) {
      const { own, grands } = asked(spot);
      const chip = (label, p) => (p ? `<span class="inh-grand"><small>${esc(label)}</small> <span class="spark pink">${esc(pinkName(p[0]))} ${p[1]}★</span></span>` : '');
      const parts = chip(spotName(spot), own) + grands.map((p, i) => chip(t('inhGrandShort', i + 1), p)).join('');
      return parts ? `<p class="inh-asked">${parts}<button data-action="inhNoPink">${esc(t('inhNoPink'))}</button></p>` : `<p class="hint">${esc(t('inhAskHint'))}</p>`;
    }

    function sideHtml() {
      const m = model();
      const { spot, f } = m;
      if (locked(spot)) return `<h3>${esc(spotName(spot))}</h3><p class="hint">${esc(t('inhLocked'))}</p>`;
      const tab = spot === 'target' ? 'plan' : m.tab;
      const tabs = spot === 'target' ? '' : `<p class="tools"><button class="seg${tab === 'vets' ? ' on' : ''}" data-action="inhTab" data-tab="vets">${esc(t('inhMyVets'))}</button><button class="seg${tab === 'plan' ? ' on' : ''}" data-action="inhTab" data-tab="plan">${esc(t('inhPlanTab'))}</button></p>`;
      const filters = tab !== 'vets' ? '' : `${askedHtml(spot)}
        <p class="tools"><label>${esc(t('sortBy'))} <select data-inh="f.sort">${SORTS.map(s => option(s, I18n.UI[env.lang()].inhSort[s], f.sort)).join('')}</select></label></p>`;
      return `<h3>${esc(t('inhFor', spotName(spot)))}</h3>${tabs}${filters}
        <input type="search" data-input="inhq" placeholder="${esc(t('search'))}" value="${esc(q)}" autocomplete="off">
        <div id="inhResults">${tab === 'vets' ? vetResults() : planResults()}</div>`;
    }

    function render() {
      // si se cargaron datos nuevos y una entrenada del arbol ya no esta, se libera su casilla
      if (owned.vets.length) {
        Object.entries(model().nodes).forEach(([spot, n]) => { if (n.vet && !owned.vets.some(v => v.id === n.vet)) empty(spot); });
      }
      const side = drawnSpot === model().spot ? $('.inh-side')?.scrollTop || 0 : 0;
      drawnSpot = model().spot;
      $('#inherit').innerHTML = `<p class="tools"><b>${esc(t('inhTitle'))}</b> <small class="grow">${esc(t('inhIntro'))}</small>
          <button data-action="inhReset">${esc(t('inhReset'))}</button></p>
        <div class="inh-layout">
          <div class="inh-main">
            <div class="inh-tree">
              <div class="inh-level l1">${nodeHtml('target')}${skillFilters()}</div>
              <div class="inh-level l2">${nodeHtml('p1')}${nodeHtml('p2')}</div>
              <div class="inh-level l3">${['g11', 'g12', 'g21', 'g22'].map(nodeHtml).join('')}</div>
            </div>
            ${summaryHtml()}
          </div>
          <aside class="inh-side">${sideHtml()}</aside>
        </div>`;
      $('.inh-side').scrollTop = side;
    }

    const redraw = () => { save(); render(); };
    const results = () => {
      const box = $('#inhResults');
      if (box) box.innerHTML = model().spot !== 'target' && model().tab === 'vets' ? vetResults() : planResults();
    };

    // quita a quien esta en el hueco, dejando la rosa pedida
    const empty = spot => {
      const pink = model().nodes[spot]?.pink;
      if (pink) model().nodes[spot] = { pink }; else delete model().nodes[spot];
    };

    const actions = {
      inhSpot: el => { model().spot = el.dataset.spot; q = ''; redraw(); },
      inhTab: el => { model().tab = el.dataset.tab; q = ''; redraw(); },
      inhClear: el => { empty(el.dataset.spot); model().spot = el.dataset.spot; redraw(); },
      inhReset: () => { if (!confirm(t('inhConfirm'))) return; const f = model().f; state.inherit = { ...blank(), f }; redraw(); },
      inhNoPink: () => {
        const m = model();
        [m.spot, ...(G.TREE[m.spot] || [])].forEach(s => {
          if (hasUma(m.nodes[s])) m.nodes[s].pink = null; else delete m.nodes[s];
        });
        redraw();
      },
      inhUse: el => {
        const m = model();
        m.nodes[m.spot] = { vet: Number(el.dataset.id), pink: m.nodes[m.spot]?.pink || null };
        redraw();
      },
      inhPlan: el => {
        const m = model();
        const card = Number(el.dataset.id);
        m.nodes[m.spot] = { card, pink: m.nodes[m.spot]?.pink || null };
        // si ahora choca con quien estaba debajo (padres del objetivo o abuelos de un padre), se quita
        (G.TREE[m.spot] || []).forEach(s => { const n = lineage(s); if (n?.card && G.charOfCard(n.card) === G.charOfCard(card)) empty(s); });
        q = '';
        if (m.spot === 'target') { m.spot = 'p1'; m.tab = 'vets'; }
        redraw();
      },
    };

    // al cambiar la rosa de una casilla, la lista se queda donde se estaba trabajando. Solo salta al padre cuando se
    // pide un abuelo desde arriba para un padre que aun no se esta armando
    function spotAfterPink(spot) {
      const m = model();
      const parent = parentOf(spot);
      if (!spot.startsWith('g')) return spot;
      if (m.spot === spot || m.spot === parent) return m.spot;
      const building = hasUma(m.nodes[parent]) || G.TREE[parent].some(s => hasUma(m.nodes[s]));
      return m.spot.startsWith('g') || building ? spot : parent;
    }

    function change(el) {
      const m = model();
      const name = el.dataset.inh;
      const spot = el.dataset.spot;
      if (name === 'pink' || name === 'pinkStars') {
        const node = m.nodes[spot] || (m.nodes[spot] = {});
        if (name === 'pinkStars') node.pink[1] = Number(el.value);
        else node.pink = el.value ? [el.value, node.pink?.[1] ?? 3] : null;
        if (!node.pink && !hasUma(node)) delete m.nodes[spot];
        const next = spotAfterPink(spot);
        if (next !== m.spot) q = '';
        m.spot = next;
        m.tab = 'vets';
        redraw();
        // se puede seguir probando 1★, 2★, 3★ sin volver a buscar el desplegable
        $(`[data-inh="${name}"][data-spot="${spot}"]`)?.focus({ preventScroll: true });
        return;
      } else if (name === 'f.general') m.f.general = el.checked;
      else if (name.startsWith('f.')) m.f[name.slice(2)] = el.value;
      redraw();
    }

    return { clean, render, actions, change, search: value => { q = value; results(); } };
  }

  root.Herencia = { create };
})(window);
