/* Reglas del juego: de donde sale cada habilidad, si activa, que recomendar y herencia.
   No toca el DOM: la interfaz esta en app.js. */
(function (root) {
  'use strict';

  const STYLES = { front: 1, pace: 2, late: 3, end: 4 };
  const DISTANCES = { sprint: 1, mile: 2, medium: 3, long: 4 };
  const STYLE_NAMES = { front: 'Front Runner', pace: 'Pace Chaser', late: 'Late Surger', end: 'End Closer' };
  const DIST_NAMES = { sprint: 'Sprint', mile: 'Mile', medium: 'Medium', long: 'Long', dirt: 'Dirt' };
  // posiciones dentro del texto de aptitudes de GameTora
  const APT = { turf: 0, dirt: 1, sprint: 2, mile: 3, medium: 4, long: 5, front: 6, pace: 7, late: 8, end: 9 };
  const PINK_FACTOR = { turf: '110', dirt: '120', front: '210', pace: '220', late: '230', end: '240', sprint: '310', mile: '320', medium: '330', long: '340' };
  const TRACKS = { Sapporo: 10001, Hakodate: 10002, Niigata: 10003, Fukushima: 10004, Nakayama: 10005, Tokyo: 10006, Chukyo: 10007, Kyoto: 10008, Hanshin: 10009, Kokura: 10010, Ooi: 10101, Oi: 10101 };
  const norm = t => String(t || '').replace(/☆/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

  function create(D) {
    const umaById = new Map(D.umas.map(u => [u.id, u]));
    const cardById = new Map(D.cards.map(c => [c.id, c]));
    const S = D.skills;
    const skill = id => S[id];
    const isNegative = s => !!s.neg || s.n.includes('×');
    const isUnique = s => s.r >= 3 && s.r <= 5;
    const isEvolved = s => s.r === 6;

    /* ---------- escenarios y contenido por llegar ---------- */

    const scenarioById = new Map(D.scenarios.map(s => [s.id, s]));
    const addDays = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);

    // el escenario en curso o inminente, y el que le sigue (marca donde termina)
    function scenarioWindow(today) {
      const soon = addDays(today, 30);
      let at = -1;
      D.scenarios.forEach((s, i) => { if (s.date <= soon) at = i; });
      return { target: D.scenarios[at] || null, next: D.scenarios[at + 1] || null };
    }

    // umas y cartas que ya salieron en Global; las demas solo se muestran si se piden
    const isReleased = (item, today) => !!item.rel && item.rel <= today;

    let scenario = null;             // escenario elegido
    let available = new Set();       // escenarios que se muestran
    function setScenario(id, ids) {
      scenario = scenarioById.has(id) ? id : null;
      available = new Set(ids || D.scenarios.map(s => s.id));
    }
    const scenarioSkills = id => Object.keys(S).map(Number).filter(k => S[k].sce?.includes(id) && !isNegative(S[k]));

    const byName = new Map();
    Object.keys(S).map(Number)
      .sort((a, b) => (!!S[a].orig - !!S[b].orig) || (!S[a].gl - !S[b].gl) || a - b)
      .forEach(id => { const k = norm(S[id].n); if (!byName.has(k)) byName.set(k, id); });

    /* ---------- versiones, costo y herencia ---------- */

    // habilidad que hay que comprar antes: blanca para una dorada, ○ para una ◎
    function prerequisite(id) {
      const s = skill(id);
      if (!s || !s.ver.length) return null;
      const whites = s.ver.filter(v => S[v] && S[v].r === 1 && !isNegative(S[v]));
      const base = whites.find(v => !S[v].n.includes('◎'));
      if (s.r === 2) return base ?? whites[0] ?? null;
      if (s.n.includes('◎')) return base ?? null;
      return null;
    }

    // la skill que realmente se compra: para una evolucion, su dorada
    const baseOf = id => (S[id] && isEvolved(S[id]) ? S[id].pre : id);

    function purchaseChain(skillId) {
      const id = baseOf(skillId);
      const out = [id];
      let p = prerequisite(id);
      while (p != null && !out.includes(p)) { out.push(p); p = prerequisite(p); }
      return out;
    }

    // SP base (sin descuentos por nivel de hint) sin contar dos veces los requisitos
    function totalCost(ids, uma) {
      const units = new Set();
      ids.forEach(id => {
        if (uma && uma.uniq.includes(id)) return;
        purchaseChain(id).forEach(x => units.add(x));
      });
      return [...units].reduce((sum, x) => sum + (S[x]?.cost || 0), 0);
    }

    // quitar o impedir lo que ya viene incluido (la blanca de una dorada, el ○ de un ◎, la dorada de una evo)
    const supersedes = (a, b) => {
      if (a === b) return false;
      const base = baseOf(a);
      return purchaseChain(a).includes(b) || (S[base].r === 2 && S[base].ver.includes(b));
    };
    const includedBy = (id, wanted) => wanted.find(w => supersedes(w, id)) ?? null;

    // doradas de las que solo se puede llevar una (las tres diosas de Grand Masters)
    const EXCLUSIVE = [[210261, 210271, 210281]];
    const excludedBy = (id, wanted) => wanted.find(w => w !== id && baseOf(w) !== baseOf(id)
      && EXCLUSIVE.some(group => group.includes(baseOf(id)) && group.includes(baseOf(w)))) ?? null;

    // por que no se puede anadir: {by, why: 'included' | 'excluded'}
    function blockedBy(id, wanted) {
      const holder = includedBy(id, wanted);
      if (holder != null) return { by: holder, why: 'included' };
      const rival = excludedBy(id, wanted);
      return rival != null ? { by: rival, why: 'excluded' } : null;
    }

    // una dorada (o su evo) solo se puede pedir si la dan la uma, el potencial, el deck o el escenario
    const isGold = id => S[baseOf(id)].r === 2;
    const canAdd = (id, slot, talent) => !isGold(id) || ['ok', 'chance', 'locked'].includes(status(id, slot, talent).code);

    const hasEvolution = (umaId, evoId) => evolutionsOf(umaId).some(e => e.to === evoId);
    function addWanted(wanted, id, umaId) {
      if (!S[id] || isNegative(S[id]) || wanted.includes(id) || blockedBy(id, wanted)) return wanted;
      if (isEvolved(S[id]) && !hasEvolution(umaId, id)) return wanted;
      return [...wanted.filter(w => !supersedes(id, w)), id];
    }
    // una evolucion de otra uma vuelve a ser su dorada
    const cleanWanted = (ids, umaId) => ids.reduce((out, id) => addWanted(out, S[id] && isEvolved(S[id]) && !hasEvolution(umaId, id) ? S[id].pre : id, umaId), []);

    /* ---------- evoluciones ---------- */

    function evolutionsOf(umaId, skillId) {
      return (umaById.get(umaId)?.evo || []).filter(([old]) => skillId === undefined || old === skillId)
        .map(([from, to, groups]) => ({ from, to, groups }));
    }

    /* ---------- decks ---------- */

    // al pegar un deck se omiten las cartas del mismo personaje que la uma o repetidas
    function pasteDeck(deck, umaId) {
      const own = umaById.get(umaId)?.cid;
      const used = new Set();
      const skipped = [];
      const out = [0, 1, 2, 3, 4, 5].map(i => {
        const card = cardById.get(deck?.[i]);
        if (!card) return null;
        if (card.cid === own || used.has(card.cid)) { skipped.push(card); return null; }
        used.add(card.cid);
        return card.id;
      });
      return { deck: out, skipped };
    }

    function inheritance(id) {
      const s = skill(id);
      if (!s || isEvolved(s)) return null;
      if (s.orig) return { type: 'unique', factorSkill: id, owners: D.umas.filter(u => u.uniq.includes(s.orig)) };
      if (s.factor) return { type: 'white', factor: s.factor, plus: s.plus || [], factorSkill: id };
      if (s.r === 2) {
        const p = prerequisite(id);
        if (p != null && S[p].factor) return { type: 'white-only', factor: S[p].factor, plus: S[p].plus || [], factorSkill: p };
      }
      return null;
    }

    /* ---------- fuentes ---------- */

    // ids cuyo hint tambien permite comprar `id` (su dorada, o la version ○ de una ◎)
    function giversOf(id) {
      const s = skill(id);
      if (!s || s.r >= 3 || isNegative(s)) return [id];
      const out = [id];
      s.ver.forEach(v => { if (S[v] && !isNegative(S[v]) && purchaseChain(v).includes(id)) out.push(v); });
      if (s.n.includes('◎')) { const p = prerequisite(id); if (p != null) out.push(p); }
      return out;
    }

    function sources(skillId, slot, talent) {
      const id = baseOf(skillId);
      const uma = umaById.get(slot.uma);
      const out = [];
      const wanted = giversOf(id);
      const push = (kind, extra, via) => out.push({ kind, ...extra, via: via === id ? null : via });
      for (const g of wanted) {
        if (uma) {
          if (uma.uniq.includes(g)) push('unique', {}, g);
          if (uma.innate.includes(g)) push('innate', {}, g);
          const lvl = uma.awake.indexOf(g);
          if (lvl >= 0) push('awake', { level: lvl + 2, locked: talent != null && talent < lvl + 2 }, g);
          if (uma.event.includes(g)) push('umaEvent', {}, g);
        }
        (slot.deck || []).forEach(cid => {
          const c = cardById.get(cid);
          if (!c) return;
          if (c.events.includes(g)) push('cardEvent', { card: c }, g);
          if (c.hints.includes(g)) push('cardHint', { card: c }, g);
        });
        if (scenario != null && skill(g)?.sce?.includes(scenario)) push('scenario', { scenario: scenarioById.get(scenario) }, g);
      }
      return out;
    }

    // estado final de una habilidad deseada
    function status(skillId, slot, talent) {
      const id = baseOf(skillId);
      const src = sources(id, slot, talent);
      const has = (...kinds) => src.some(x => kinds.includes(x.kind) && !x.locked);
      const inh = inheritance(id);
      const scen = (skill(id)?.sce || []).filter(n => available.has(n)).map(n => scenarioById.get(n)?.name).filter(Boolean);
      let code;
      if (has('unique', 'innate', 'awake', 'cardEvent')) code = 'ok';
      else if (has('umaEvent', 'cardHint', 'scenario')) code = 'chance';
      else if (src.some(x => x.locked)) code = 'locked';
      else if (inh && inh.type !== 'white-only') code = 'inherit';
      // la dorada no se hereda: distinguir si la blanca ya sale de la uma o el deck
      else if (inh) code = sources(inh.factorSkill, slot, talent).some(x => !x.locked) ? 'whiteOnly' : 'inheritWhite';
      else if (scen.length) code = 'scenario';
      else code = 'none';
      return { code, sources: src, inherit: inh, scenarios: scen };
    }

    function cardsGiving(id) {
      const wanted = giversOf(baseOf(id));
      return D.cards.map(c => {
        const event = wanted.some(g => c.events.includes(g));
        const hint = wanted.some(g => c.hints.includes(g));
        return event || hint ? { card: c, event, hint } : null;
      }).filter(Boolean);
    }

    /* ---------- condiciones de activacion ---------- */

    // `course`: pista de un Champions Meeting (cm.json). Sin ella, la distancia sale del equipo de Team Trials
    const distanceType = metres => (metres <= 1400 ? 1 : metres <= 1800 ? 2 : metres <= 2400 ? 3 : 4);
    function context(teamKey, style, course) {
      const c = {};
      if (style) c.running_style = STYLES[style];
      if (course) {
        const metres = Number(course.distance);
        c.distance_type = distanceType(metres);
        c.ground_type = course.surface === 'Dirt' ? 2 : 1;
        if (course.trackId) c.track_id = course.trackId;
        const rot = { Right: 1, Left: 2 }[course.direction]; if (rot) c.rotation = rot;
        const sea = { Spring: 1, Summer: 2, Autumn: 3, Winter: 4 }[course.season]; if (sea) c.season = sea;
        const wea = { Sunny: 1, Cloudy: 2, Rainy: 3, Snowy: 4 }[course.weather]; if (wea) c.weather = wea;
        const gc = { Firm: 1, Good: 2, Soft: 3, Heavy: 4 }[course.condition]; if (gc) c.ground_condition = gc;
        if (metres) { c.course_distance = metres; c.is_basis_distance = metres % 400 === 0 ? 1 : 0; }
      } else if (teamKey === 'dirt') {
        c.ground_type = 2; c.distance_type = DISTANCES.mile;
      } else if (teamKey) {
        c.ground_type = 1; c.distance_type = DISTANCES[teamKey];
      }
      return c;
    }

    const TERM = /^([a-z_0-9]+)(==|!=|>=|<=|>|<)(-?\d+)$/;
    const OPS = { '==': (a, b) => a === b, '!=': (a, b) => a !== b, '>=': (a, b) => a >= b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '<': (a, b) => a < b };

    function passes(expr, ctx) {
      if (!expr) return true;
      return expr.split('@').some(alt => alt.split('&').every(term => {
        const m = TERM.exec(term);
        if (!m || ctx[m[1]] === undefined) return true;
        return OPS[m[2]](ctx[m[1]], Number(m[3]));
      }));
    }

    const activates = (id, ctx) => {
      const s = skill(id);
      return !s.cond.length || s.cond.some(([pre, con]) => passes(pre, ctx) && passes(con, ctx));
    };

    const AXES = {
      running_style: { 1: 'Front', 2: 'Pace', 3: 'Late', 4: 'End' },
      distance_type: { 1: 'Sprint', 2: 'Mile', 3: 'Medium', 4: 'Long' },
      ground_type: { 1: 'Turf', 2: 'Dirt' },
    };

    // valores exigidos en un eje (vacio = sirve cualquiera)
    function requires(id, axis) {
      const values = new Set();
      let free = false;
      const re = new RegExp('(?:^|&)' + axis + '==(\\d+)');
      for (const [pre, con] of skill(id).cond) {
        for (const alt of (con || '').split('@')) {
          const m = re.exec(alt) || re.exec(pre || '');
          if (m) values.add(Number(m[1])); else free = true;
        }
      }
      return free ? [] : [...values].sort();
    }

    // solo activa en ciertas pistas o condiciones (importa en Team Trials, donde varian)
    const COURSE = /(^|&)(track_id|season|weather|ground_condition|rotation|course_distance|is_basis_distance|is_dirtgrade|post_number|popularity)[=<>!]/;
    function situational(id) {
      const alts = skill(id).cond.flatMap(([pre, con]) => (con || '').split('@').map(a => (pre || '') + '&' + a));
      return alts.length > 0 && alts.every(a => COURSE.test(a));
    }

    // 'back' si solo activa yendo atras, 'front' si solo adelante
    function position(id) {
      const found = new Set();
      for (const [pre, con] of skill(id).cond) {
        for (const alt of (con || '').split('@')) {
          const all = (pre ? pre.split('@')[0] + '&' : '') + alt;
          if (/(^|&)order_rate>=?([4-9]\d)/.test(all)) found.add('back');
          else if (/(^|&)order_rate<=?([1-4]?\d|50)(&|$)/.test(all) || /(^|&)order==1(&|$)/.test(all)) found.add('front');
          else found.add('any');
        }
      }
      return found.size === 1 ? [...found][0] : 'any';
    }

    function warnings(id, ctx) {
      const out = [];
      if (!activates(id, ctx)) {
        const bad = Object.keys(AXES).filter(a => {
          const r = requires(id, a);
          return r.length && ctx[a] !== undefined && !r.includes(ctx[a]);
        });
        out.push({ code: 'noActivate', needs: bad.map(a => requires(id, a).map(v => AXES[a][v]).join('/')) });
      }
      const pos = position(id);
      if (pos === 'back' && (ctx.running_style === 1 || ctx.running_style === 2)) out.push({ code: 'needsBack' });
      if (pos === 'front' && ctx.running_style === 4) out.push({ code: 'needsFront' });
      return out;
    }

    // que tan propia es de una pista y estilo: `score` ordena los buscadores (Dirt, distancia, estilo)
    // y `off` dice que ahi no sirve
    function fitFor(id, ctx) {
      const own = axis => ctx[axis] !== undefined && requires(id, axis).includes(ctx[axis]);
      const dirt = ctx.ground_type === 2 && own('ground_type');
      const distance = own('distance_type');
      const style = own('running_style');
      const off = warnings(id, ctx).length > 0;
      return { dirt, distance, style, off, score: off ? 0 : (dirt ? 4 : 0) + (distance ? 2 : 0) + (style ? 1 : 0) };
    }

    /* ---------- recomendaciones de compra ---------- */

    // grupos propios (uma_moe_grupos.json): ids de factor o nombres
    function groupSkillIds(groups, teamKey, style, course) {
      const out = new Set();
      if (!groups) return out;
      const dist = course ? ['', 'sprint', 'mile', 'medium', 'long'][distanceType(Number(course.distance))] : (teamKey === 'dirt' ? 'mile' : teamKey);
      const dirt = course ? course.surface === 'Dirt' : teamKey === 'dirt';
      let list = [].concat(groups.generica || [], groups.estilo?.[style] || [], groups.distancia?.[dist] || [], dirt ? groups.dirt || [] : []);
      const tracks = dirt ? [dist, 'dirt'] : [dist];          // Dirt suma las mezclas de Mile
      Object.entries(groups.combo || {}).forEach(([key, v]) => {
        const [s, track] = key.toLowerCase().split('+').map(x => x.trim());
        if (style && s === style && tracks.includes(track) && Array.isArray(v)) list = list.concat(v);
      });
      const byFactor = skillByFactor();
      list.forEach(x => {
        const name = groups.nombres?.[x];
        const id = byFactor.get(String(x)) ?? (name && byName.get(norm(name))) ?? byName.get(norm(x));
        if (id) out.add(id);
      });
      return out;
    }

    // factor (chispa blanca) -> habilidad que se hereda con ella
    let byFactorCache = null;
    function skillByFactor() {
      if (!byFactorCache) {
        byFactorCache = new Map();
        Object.entries(S).forEach(([id, s]) => {
          if (s.factor && !isNegative(s) && !s.n.includes('◎')) [s.factor, ...(s.plus || [])].forEach(k => byFactorCache.set(k, Number(id)));
        });
      }
      return byFactorCache;
    }

    // habilidades que se pueden meter en una lista: las que tienen chispa blanca y ya salieron en Global
    function heritablePool() {
      const map = skillByFactor();
      return Object.entries(D.factors).filter(([k, f]) => f.t === 3 && map.has(k) && S[map.get(k)].gl).map(([k, f]) => ({ key: Number(k), name: f.n, id: map.get(k) }));
    }
    const factorSkill = key => skillByFactor().get(String(key));

    // listas propias: mismo formato que uma_moe_grupos.json (ids de chispa + `nombres`)
    const LIST_STYLES = ['front', 'pace', 'late', 'end'];
    const LIST_DISTANCES = ['sprint', 'mile', 'medium', 'long'];
    const LIST_TRACKS = [...LIST_DISTANCES, 'dirt'];     // las mezclas van con estilo + pista
    function emptyGroups() {
      return { generica: [], estilo: Object.fromEntries(LIST_STYLES.map(k => [k, []])), distancia: Object.fromEntries(LIST_DISTANCES.map(k => [k, []])), dirt: [], combo: {}, nombres: {} };
    }
    // limpia una lista guardada o importada: solo chispas blancas que existen, sin repetidas
    function cleanGroups(raw) {
      const out = emptyGroups();
      if (!raw || typeof raw !== 'object') return out;
      const map = skillByFactor();
      const key = x => {
        const k = String(x).trim();
        if (D.factors[k]?.t === 3 && map.has(k)) return Number(k);
        const id = byName.get(norm(raw.nombres?.[k] ?? k));        // por nombre, si venia asi
        const f = id && S[id]?.factor;
        return f && D.factors[f]?.t === 3 && map.has(f) ? Number(f) : null;
      };
      const items = list => [...new Set((Array.isArray(list) ? list : []).slice(0, 400).map(key).filter(k => k !== null))];
      out.generica = items(raw.generica);
      LIST_STYLES.forEach(k => { out.estilo[k] = items(raw.estilo?.[k]); });
      LIST_DISTANCES.forEach(k => { out.distancia[k] = items(raw.distancia?.[k]); });
      out.dirt = items(raw.dirt);
      Object.entries(raw.combo && typeof raw.combo === 'object' ? raw.combo : {}).slice(0, 40).forEach(([name, list]) => {
        const parts = String(name).toLowerCase().split('+').map(x => x.trim());
        if (parts.length === 2 && LIST_STYLES.includes(parts[0]) && LIST_TRACKS.includes(parts[1])) {
          const ids = items(list);
          if (ids.length) out.combo[parts.join('+')] = ids;
        }
      });
      const used = new Set([...out.generica, ...Object.values(out.estilo).flat(), ...Object.values(out.distancia).flat(), ...out.dirt, ...Object.values(out.combo).flat()]);
      used.forEach(k => { out.nombres[k] = D.factors[String(k)].n; });
      return out;
    }

    function recommend(slot, { teamKey, course, groups, talent } = {}) {
      const uma = umaById.get(slot.uma);
      const pool = new Set();
      if (uma) [...uma.innate, ...uma.awake, ...uma.event].forEach(i => pool.add(i));
      (slot.deck || []).forEach(c => { const k = cardById.get(c); if (k) [...k.events, ...k.hints].forEach(i => pool.add(i)); });

      const ctx = context(teamKey, slot.style, course);
      const fromGroups = groupSkillIds(groups, teamKey, slot.style, course);
      if (scenario != null) scenarioSkills(scenario).forEach(i => pool.add(i));
      const wanted = slot.wanted || [];
      const covers = id => wanted.includes(id) || blockedBy(id, wanted) != null;
      const WEIGHT = { innate: 15, cardEvent: 14, awake: 12, umaEvent: 8, scenario: 6, cardHint: 4 };
      const out = [];

      for (const id of pool) {
        const s = skill(id);
        if (!s || isNegative(s) || isUnique(s) || s.r > 5 || covers(id) || !activates(id, ctx)) continue;
        const src = sources(id, slot, talent).filter(x => !x.locked);
        if (!src.length) continue;
        const reasons = [];
        let score = 0;
        const chain = purchaseChain(id);
        if (chain.some(x => fromGroups.has(x))) { score += 80; reasons.push('group'); }
        if (s.r === 2) { score += 30; reasons.push('gold'); }
        if (requires(id, 'running_style').includes(ctx.running_style)) { score += 20; reasons.push('style'); }
        if (requires(id, 'distance_type').includes(ctx.distance_type)) { score += 18; reasons.push('distance'); }
        if (requires(id, 'ground_type').includes(2) && ctx.ground_type === 2) { score += 18; reasons.push('dirt'); }
        if (s.fx.includes(31)) { score += 25; reasons.push('accel'); }
        if (s.fx.includes(9) && ctx.distance_type >= 3) { score += ctx.distance_type === 4 ? 30 : 15; reasons.push('recovery'); }
        if (s.fx.includes(27) || s.fx.includes(22)) { score += 15; reasons.push('speed'); }
        if (s.fx.length && s.fx.every(f => f <= 5)) { score += 8; reasons.push('passive'); }
        if (evolutionsOf(slot.uma, id).length) { score += 25; reasons.push('evolves'); }
        if (!course && s.n.includes('◎')) score -= 150;
        if (src.some(x => x.kind === 'scenario')) reasons.push('scenario');
        const warns = warnings(id, ctx);
        if (warns.length) score -= 500; // las que no encajan van al final
        const depends = !course && situational(id);
        if (depends) { score -= 200; reasons.push('depends'); }
        score += Math.max(...src.map(x => WEIGHT[x.kind] || 0)) + Math.min(src.length - 1, 3) * 2;
        out.push({ id, score, reasons, warnings: warns, depends, sources: src, cost: totalCost([id], uma) });
      }
      // si esta la mejora, no listar tambien su requisito
      out.sort((a, b) => b.score - a.score || a.id - b.id);
      const covered = new Set(out.filter(x => x.score > 0).flatMap(x => purchaseChain(x.id).slice(1)));
      return out.filter(x => !covered.has(x.id));
    }

    /* ---------- herencia con tus entrenadas ---------- */

    function affinityTables() {
      const m = new Map();
      D.relations.forEach(([points, chars], i) => chars.forEach(c => {
        if (!m.has(c)) m.set(c, new Map());
        m.get(c).set(i, points);
      }));
      return m;
    }
    let affinityMap;
    function affinity(...chars) {
      affinityMap ||= affinityTables();
      if (new Set(chars).size !== chars.length) return 0;
      const first = affinityMap.get(chars[0]);
      if (!first) return 0;
      let total = 0;
      for (const [type, points] of first) if (chars.every(c => affinityMap.get(c)?.has(type))) total += points;
      return total;
    }

    const charOfCard = cardId => umaById.get(cardId)?.cid ?? Math.floor(cardId / 100);

    // chispas del veterano y de sus padres (los abuelos de la nueva uma)
    function sparks(vet) {
      const out = new Map();
      const add = (list, who) => (list || []).forEach(fid => {
        const key = String(Math.floor(fid / 10));
        if (!out.has(key)) out.set(key, []);
        out.get(key).push({ stars: fid % 10, who });
      });
      add(vet.factors, 'parent');
      (vet.parents || []).forEach(p => add(p.factors, 'grand'));
      return out;
    }

    const uniqueFactorKey = id => {
      const orig = skill(id).orig;
      const owner = D.umas.find(u => u.uniq.includes(orig));
      return owner ? String(Math.floor(owner.id / 100) * 1000 + (owner.id % 100) * 10) : null;
    };

    function parentCandidates(slot, vets, neededSkills, pinkKeys = []) {
      const uma = umaById.get(slot.uma);
      if (!uma) return [];
      const needs = neededSkills.map(id => {
        const inh = inheritance(id);
        if (!inh) return null;
        return { id, factorSkill: inh.factorSkill, key: inh.type === 'unique' ? uniqueFactorKey(id) : inh.factor };
      }).filter(n => n && n.key);
      const out = [];
      for (const vet of vets || []) {
        const cid = charOfCard(vet.card);
        if (cid === uma.cid) continue;
        const sp = sparks(vet);
        const covers = needs.filter(n => sp.has(n.key)).map(n => ({ ...n, sparks: sp.get(n.key) }));
        const pink = pinkKeys.map(k => ({ apt: k, stars: (sp.get(PINK_FACTOR[k]) || []).reduce((a, x) => a + x.stars, 0) })).filter(x => x.stars);
        if (!covers.length && !pink.length) continue;
        let aff = affinity(uma.cid, cid);
        (vet.parents || []).forEach(p => { aff += affinity(uma.cid, cid, charOfCard(p.card)); });
        const stars = covers.reduce((a, c) => a + c.sparks.reduce((b, x) => b + x.stars, 0), 0);
        out.push({ vet, covers, pink, affinity: aff, stars });
      }
      return out.sort((a, b) => b.covers.length - a.covers.length || b.pink.length - a.pink.length || b.stars - a.stars || b.affinity - a.affinity);
    }

    // recomendadas (de tu lista) que ni la uma ni el deck dan: hay que heredarlas
    function recommendMissing(slot, { teamKey, course, groups, talent } = {}) {
      const ctx = context(teamKey, slot.style, course);
      const fromGroups = groupSkillIds(groups, teamKey, slot.style, course);
      const wanted = slot.wanted || [];
      const out = [];
      for (const id of fromGroups) {
        const s = skill(id);
        if (!s || isNegative(s) || s.n.includes('◎') || wanted.includes(id) || blockedBy(id, wanted)) continue;
        if (warnings(id, ctx).length || (!course && situational(id)) || status(id, slot, talent).code !== 'inherit') continue;
        const reasons = [];
        let score = 0;
        if (fromGroups.has(id)) { score += 20; reasons.push('group'); }
        if (requires(id, 'running_style').includes(ctx.running_style)) { score += 40; reasons.push('style'); }
        if (requires(id, 'distance_type').includes(ctx.distance_type)) { score += 36; reasons.push('distance'); }
        if (s.fx.includes(31)) { score += 25; reasons.push('accel'); }
        if (s.fx.includes(9) && ctx.distance_type >= 3) { score += 20; reasons.push('recovery'); }
        if (s.fx.includes(27) || s.fx.includes(22)) { score += 15; reasons.push('speed'); }
        out.push({ id, score, reasons });
      }
      return out.sort((a, b) => b.score - a.score || a.id - b.id);
    }

    // cartas que aportan lo que quieres o lo recomendado; sin huecos ya no hay nada que sugerir
    function recommendCards(slot, { teamKey, course, groups, talent, allowed = () => true, owned = {} } = {}) {
      const uma = umaById.get(slot.uma);
      if (!uma || slot.deck.every(Boolean)) return [];
      const ctx = context(teamKey, slot.style, course);
      const wanted = slot.wanted || [];
      const have = id => ['ok', 'chance', 'locked'].includes(status(id, slot, talent).code);
      const targets = new Map();        // id -> true si lo pediste, false si es recomendada
      wanted.map(baseOf).filter(id => !have(id)).forEach(id => targets.set(id, true));
      for (const id of groupSkillIds(groups, teamKey, slot.style, course)) {
        const s = skill(id);
        if (!s || targets.has(id) || isNegative(s) || (!course && s.n.includes('◎')) || wanted.includes(id) || blockedBy(id, wanted)) continue;
        if (!warnings(id, ctx).length && !sources(id, slot, talent).length) targets.set(id, false);
      }
      const busy = new Set([uma.cid, ...slot.deck.filter(Boolean).map(id => cardById.get(id).cid)]);
      const found = new Map();
      targets.forEach((mine, id) => cardsGiving(id).forEach(({ card, event }) => {
        if (busy.has(card.cid) || !allowed(card)) return;
        if (!found.has(card.id)) found.set(card.id, { card, wanted: [], recommended: [], score: 0 });
        const entry = found.get(card.id);
        entry[mine ? 'wanted' : 'recommended'].push(id);
        const weight = skill(id).r === 2 ? (event ? 5 : 0) : (event ? 3 : 2);
        entry.score += mine ? weight * 3 : weight;
      }));
      return [...found.values()].sort((a, b) => b.score - a.score || (!!owned[b.card.id] - !!owned[a.card.id]) || b.card.rar - a.card.rar).slice(0, 8);
    }

    // estilos que exige un requisito de evolucion (0 = no exige estilo)
    const styleOf = ([type, ...a]) => (type === 'a_skill' ? (a[0] === 'strat' ? a[1] : 0)
      : /^s_(gn|gn2|fn_gn|fn_dt_gn)_race_w$/.test(type) ? a[0] : 0);

    // cada evolucion de la uma juzgada para este puesto
    function evaluateEvolutions(slot, { teamKey, course, talent } = {}) {
      const ctx = context(teamKey, slot.style, course);
      return evolutionsOf(slot.uma).map(e => {
        const warns = warnings(e.to, ctx);
        const styleNeeds = e.groups.map(options => options.map(styleOf))
          .filter(styles => styles.every(Boolean) && ctx.running_style && !styles.includes(ctx.running_style));
        const fits = requires(e.to, 'distance_type').includes(ctx.distance_type) || requires(e.to, 'running_style').includes(ctx.running_style);
        const verdict = warns.length || styleNeeds.length ? 'no' : !course && situational(e.to) ? 'depends' : fits ? 'fit' : 'ok';
        return { ...e, verdict, warnings: warns, styleNeeds: [...new Set(styleNeeds.flat())], status: status(e.from, slot, talent) };
      }).sort((a, b) => ['fit', 'ok', 'depends', 'no'].indexOf(a.verdict) - ['fit', 'ok', 'depends', 'no'].indexOf(b.verdict));
    }

    /* ---------- recomendador de padres ---------- */

    const BLUE_FACTOR = { speed: '10', stamina: '20', power: '30', guts: '40', wit: '50' };
    const g1 = new Set(D.g1 || []);

    // que interesa heredar para esta uma: lo que falta, lo que ya tiene (descuento) y chispas rosas
    function parentTargets(slot, talent, pinkKeys = [], general = []) {
      const need = new Map();
      const discount = new Map();
      const keysOf = (id, inh) => (inh.type === 'unique' ? [uniqueFactorKey(id)] : [inh.factor, ...(inh.plus || [])]).filter(Boolean);
      for (const id of slot.wanted || []) {
        const st = status(id, slot, talent);
        const inh = st.inherit;
        if (!inh) continue;
        const missing = st.code === 'inherit' || st.code === 'inheritWhite';
        (missing ? need : discount).set(inh.factorSkill, keysOf(id, inh));
      }
      need.forEach((_, id) => discount.delete(id));
      const extra = new Map();          // recomendadas del grupo que aun no pediste
      for (const id of general) {
        if (!S[id] || isNegative(S[id]) || S[id].n.includes('◎')) continue;
        const inh = inheritance(id);
        if (inh && !need.has(inh.factorSkill) && !discount.has(inh.factorSkill)) extra.set(inh.factorSkill, keysOf(id, inh));
      }
      return { need, discount, general: extra, pink: pinkKeys };
    }

    // todas las chispas azules (0), rosas (1) y verdes (5) del padre y los abuelos
    function colorSparks(sp) {
      const out = { blue: [], pink: [], green: [] };
      for (const [key, list] of sp) {
        const type = D.factors[key]?.t;
        const color = type === 0 ? 'blue' : type === 1 ? 'pink' : type === 5 ? 'green' : null;
        if (!color) continue;
        out[color].push({
          key, name: D.factors[key].n,
          stars: list.reduce((a, x) => a + x.stars, 0),
          own: list.filter(x => x.who === 'parent').reduce((a, x) => a + x.stars, 0),
        });
      }
      Object.values(out).forEach(list => list.sort((a, b) => b.stars - a.stars));
      return out;
    }

    function parentProfile(uma, vet, targets, blue) {
      const sp = sparks(vet);
      const found = keys => keys.flatMap(k => sp.get(k) || []);
      const pick = map => [...map].map(([id, keys]) => ({ id, sparks: found(keys) })).filter(x => x.sparks.length);
      const total = key => (sp.get(key) || []).reduce((a, x) => a + x.stars, 0);
      const cid = charOfCard(vet.card);
      let aff = affinity(uma.cid, cid);
      let shared = 0;
      const wins = new Set((vet.wins || []).filter(w => g1.has(w)));
      (vet.parents || []).forEach(p => {
        aff += affinity(uma.cid, cid, charOfCard(p.card));
        shared += new Set((p.wins || []).filter(w => wins.has(w))).size;
      });
      return {
        vet, cid, affinity: aff, shared,
        need: pick(targets.need),
        discount: pick(targets.discount),
        general: pick(targets.general),
        colors: colorSparks(sp),
        pink: targets.pink.map(k => ({ apt: k, stars: total(PINK_FACTOR[k]) })).filter(x => x.stars),
        blue: blue ? total(BLUE_FACTOR[blue]) : 0,
      };
    }

    function scoreParents(list, extra = 0) {
      const ids = kind => new Set(list.flatMap(p => p[kind].map(x => x.id)));
      const stars = kind => list.reduce((a, p) => a + p[kind].reduce((b, x) => b + x.sparks.reduce((c, s) => c + s.stars, 0), 0), 0);
      const need = ids('need');
      const discount = ids('discount');
      const general = ids('general');
      const raised = new Set(list.flatMap(p => p.pink.map(x => x.apt)));
      const affinityTotal = list.reduce((a, p) => a + p.affinity, extra);
      const shared = list.reduce((a, p) => a + p.shared, 0);
      const pink = list.reduce((a, p) => a + p.pink.reduce((b, x) => b + x.stars, 0), 0);
      const blue = list.reduce((a, p) => a + p.blue, 0);
      // subir una aptitud baja pesa mas que cualquier otra cosa
      const score = raised.size * 150 + pink * 25 + need.size * 100 + stars('need') * 10 + discount.size * 25 + stars('discount') * 3
        + general.size * 12 + stars('general') * 2 + blue * 8 + affinityTotal + shared * 0.5;
      return { score, need, discount, general, raised, affinity: affinityTotal, shared, pink, blue };
    }

    // mejores parejas entre las entrenadas. `fixed` obliga a incluir esa entrenada
    // aptitud con la que arranca la carrera: +1/+2/+3/+4 con 1/4/7/10 estrellas rosas sumadas, tope A
    const LETTERS = 'GFEDCBAS';
    const APT_ORDER = ['turf', 'dirt', 'sprint', 'mile', 'medium', 'long', 'front', 'pace', 'late', 'end'];
    function aptitudeAfter(umaId, parents, keys = APT_ORDER) {
      const uma = umaById.get(umaId);
      return keys.map(apt => {
        const stars = parents.reduce((a, p) => a + (p.colors.pink.find(x => x.key === PINK_FACTOR[apt])?.stars || 0), 0);
        const from = uma.apt[APT[apt]];
        const steps = stars >= 10 ? 4 : stars >= 7 ? 3 : stars >= 4 ? 2 : stars >= 1 ? 1 : 0;
        const at = LETTERS.indexOf(from);
        return { apt, from, to: LETTERS[Math.max(at, Math.min(at + steps, LETTERS.indexOf('A')))], stars };
      });
    }

    // 'same': 9 estrellas azules de un mismo atributo (el priorizado, si hay); 'any': 9 sumando atributos
    const blueFull = (p, filter, blue) => (!filter ? true
      : filter === 'any' ? p.colors.blue.reduce((a, x) => a + x.stars, 0) >= 9
        : p.colors.blue.some(x => x.stars >= 9 && (!blue || x.key === BLUE_FACTOR[blue])));

    // `chosen`: entrenadas ya elegidas. Con una, `partners` ordena con quien juntarla
    // sort: 'skills' (chispas utiles) o 'affinity'. green = {key, where}: chispa verde obligatoria en alguno de
    // los dos padres; where 'main' (del propio padre), 'grand' (de un abuelo) o 'any'
    function recommendParents(slot, vets, { talent, pinkKeys = [], blue = '', general = [], chosen = [], blueFilter = '', sort = 'skills', green = null } = {}) {
      const uma = umaById.get(slot.uma);
      const targets = parentTargets(slot, talent, pinkKeys, general);
      if (!uma) return { targets, singles: [], pairs: [], selected: [], partners: [], pair: null };
      const profiles = (vets || []).filter(v => charOfCard(v.card) !== uma.cid).map(v => parentProfile(uma, v, targets, blue));
      // la uma que ya tiene esa unica no necesita heredarla
      const own = String(Math.floor(uma.id / 100) * 1000 + (uma.id % 100) * 10);
      const required = green?.key && green.key !== own ? green : null;
      const gives = p => (sparks(p.vet).get(required.key) || [])
        .some(x => required.where === 'main' ? x.who === 'parent' : required.where === 'grand' ? x.who === 'grand' : true);
      const order = (a, b) => (sort === 'affinity' ? b.affinity - a.affinity || b.shared - a.shared : 0);
      const ranked = profiles.map(p => ({ ...p, total: scoreParents([p]).score, gives: required ? gives(p) : false }))
        .sort((a, b) => b.gives - a.gives || order(a, b) || b.total - a.total);
      const singles = ranked.filter(p => blueFull(p, blueFilter, blue));
      const valid = parents => !required || parents.some(p => p.gives);
      const join = (a, b) => ({ parents: [a, b], ...scoreParents([a, b], affinity(a.cid, b.cid)) });
      const selected = [];
      chosen.forEach(id => {
        const p = ranked.find(x => x.vet.id === id);   // lo ya elegido no lo quita el filtro
        if (p && selected.length < 2 && !selected.some(x => x.cid === p.cid)) selected.push(p);
      });
      const pair = selected.length ? (selected.length === 2 ? join(...selected) : { parents: selected, ...scoreParents(selected) }) : null;
      if (selected.length) {
        const partners = selected.length === 2 ? []
          : singles.filter(p => p.cid !== selected[0].cid && valid([selected[0], p])).map(p => ({ p, pair: join(selected[0], p) }))
            .sort((a, b) => order(a.pair, b.pair) || b.pair.score - a.pair.score).slice(0, 12).map(x => x.p);
        return { targets, singles, pairs: [], selected, partners, pair };
      }
      const all = [];
      singles.forEach((a, i) => singles.slice(i + 1).forEach(b => { if (a.cid !== b.cid && valid([a, b])) all.push(join(a, b)); }));
      all.sort((a, b) => order(a, b) || b.score - a.score);
      // variedad: la misma entrenada aparece como mucho dos veces
      const seen = new Map();
      const pairs = [];
      for (const pair of all) {
        if (pairs.length >= 5) break;
        const ids = pair.parents.map(p => p.vet.id);
        if (ids.some(id => (seen.get(id) || 0) >= 2)) continue;
        ids.forEach(id => seen.set(id, (seen.get(id) || 0) + 1));
        pairs.push(pair);
      }
      return { targets, singles, pairs, selected, partners: [], pair: null };
    }

    // la pareja que ya elegiste, evaluada contra lo que quieres ahora
    function chosenParents(slot, vets, options = {}) {
      const uma = umaById.get(slot.uma);
      if (!uma) return null;
      const targets = parentTargets(slot, options.talent, options.pinkKeys, options.general);
      const list = (slot.parents || []).map(id => (vets || []).find(v => v.id === id)).filter(v => v && charOfCard(v.card) !== uma.cid)
        .map(v => parentProfile(uma, v, targets, ''));
      if (!list.length) return null;
      const extra = list.length === 2 ? affinity(list[0].cid, list[1].cid) : 0;
      return { parents: list, targets, ...scoreParents(list, extra) };
    }

    return {
      umaById, cardById, byName, skill, isNegative, isUnique, isEvolved, prerequisite, purchaseChain, totalCost,
      scenarioById, scenarioWindow, isReleased, setScenario, scenarioSkills, includedBy, blockedBy, baseOf, recommendMissing, recommendCards, aptitudeAfter, APT_ORDER, evaluateEvolutions, isGold, canAdd, addWanted, cleanWanted, evolutionsOf, pasteDeck,
      inheritance, sources, status, cardsGiving, context, activates, requires, position, situational, warnings,
      recommend, groupSkillIds, heritablePool, factorSkill, fitFor, emptyGroups, cleanGroups, LIST_STYLES, LIST_DISTANCES, LIST_TRACKS, affinity, sparks, parentCandidates, charOfCard, parentTargets, recommendParents, chosenParents,
    };
  }

  /* ---------- archivos de umadump ---------- */

  // Devuelve solo lo necesario; nunca se guarda viewer_id ni datos de otras personas.
  function readDump(json) {
    const rows = Array.isArray(json) ? json : Object.values(json || {});
    const first = rows.find(r => r && typeof r === 'object');
    if (!first) return null;
    const num = v => Number(v) || 0;
    if ('support_card_id' in first && 'limit_break_count' in first) {
      return { type: 'cards', data: Object.fromEntries(rows.map(r => [num(r.support_card_id), { lb: num(r.limit_break_count), level: num(r.extra_data?.level) }])) };
    }
    if ('trained_chara_id' in first) {
      const factors = list => (list || []).map(f => num(f.factor_id)).filter(Boolean);
      const wins = list => (list || []).map(num).filter(Boolean);
      return {
        type: 'vets',
        data: rows.filter(r => r.card_id).map(r => ({
          id: num(r.trained_chara_id), card: num(r.card_id), rank: num(r.rank_score), style: num(r.running_style),
          stats: [num(r.speed), num(r.stamina), num(r.power), num(r.guts), num(r.wiz)],
          memo: String(r.memo || '').slice(0, 40),
          skills: (r.skill_array || []).map(x => num(x.skill_id)),
          factors: factors(r.factor_info_array),
          wins: wins(r.win_saddle_id_array),
          parents: (r.succession_chara_array || []).filter(p => p.position_id === 10 || p.position_id === 20)
            .map(p => ({ card: num(p.card_id), factors: factors(p.factor_info_array), wins: wins(p.win_saddle_id_array) })),
        })),
      };
    }
    if ('card_id' in first && 'talent_level' in first) {
      return { type: 'umas', data: Object.fromEntries(rows.map(r => [num(r.card_id), { talent: num(r.talent_level), rarity: num(r.rarity) }])) };
    }
    return null;
  }

  const api = { create, readDump, STYLES, DISTANCES, STYLE_NAMES, DIST_NAMES, APT, norm };
  if (typeof module !== 'undefined') module.exports = api; else root.Logica = api;
})(typeof window !== 'undefined' ? window : globalThis);
