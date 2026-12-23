// js/app.js: the calculator on the page: what is saved, the designs (1-5, the circles in the header) and everything they share.
// Later, when it launches: Google Analytics (a property of its own, set up by Stefanie) and the noindex line in index.html.
// The rules are js/rules.js. The designs' looks are css/d1.css to css/d5.css, switched by data-d on <html>.
// Saved in this browser only (localStorage 'meritvarde.v1'): {y: '11' or '25', 11: {...}, 25: {prog, inr, rows, ma, sp}, step, brush}; the design in 'meritvarde.d'.
(function () {
  'use strict';
  const { V, G, LEVELS, LANGS, same, calc } = window.RULES;
  const TRUTEN = 'https://preview--vad-passar-mig.netlify.app/#familjer'; // where the last button goes; the live address when Truten is out
  const KEY = 'meritvarde.v1', DKEY = 'meritvarde.d', app = document.getElementById('app'), $$ = q => [...document.querySelectorAll(q)];
  const DESIGNS = { 1: 'En i taget', 2: 'Allt på en sida', 3: 'Var hamnar du?', 4: 'Räkneblad', 5: 'Som Truten' };
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private window: works, but isn't saved */ } };
  const blank = () => ({ prog: '', inr: '', rows: [], ma: 0, sp: 0 }), fresh = () => ({ y: '11', 11: blank(), 25: blank(), step: 0, brush: 'C' });
  let S = fresh(), D = null, lastTotal = 0;
  try { const o = JSON.parse(get(KEY)); if (o && o[11] && o[25]) S = Object.assign(fresh(), o); } catch (e) { /* unreadable: start fresh */ }
  let d = (new URLSearchParams(location.search).get('d') || get(DKEY) || '5'); if (!DESIGNS[d]) d = '5';

  const E = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v, n) => v.toFixed(n == null ? 2 : n).replace('.', ','), int = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  const st = () => S[S.y], prog = () => D.gy[S.y].programs.find(p => p.id === st().prog), ready = () => { const p = prog(); return !!p && (!p.inr || !!st().inr); };
  const now = () => calc(st().rows, S.y, st().ma, st().sp), word = () => S.y === '11' ? 'kurs' : 'ämne', words = () => S.y === '11' ? 'kurser' : 'ämnen';
  const opt = (v, cur, label) => '<option value="' + E(v) + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + E(label) + '</option>';

  function fillRows() { // the programme's courses; grades already set are kept
    const p = prog(), T = st(), old = {}, sum = {}; T.rows.forEach(r => { if (r.g) old[r.s] = r.g; });
    const i = p && p.inr && p.inr.find(x => x.n === T.inr);
    [p && p.s, i && i.s].filter(Boolean).forEach(o => Object.keys(o).forEach(k => { sum[k] = (sum[k] || 0) + o[k]; }));
    T.rows = Object.keys(sum).map(k => ({ s: k, p: sum[k], g: old[k] || '' }));
  }

  /* ---------- parts that every design uses ---------- */
  const YEARS = [['11', 'Hösten 2024 eller tidigare', 'Du har kursbetyg (Gy11)'], ['25', 'Hösten 2025 eller senare', 'Du har ämnesbetyg (Gy25)']];
  const when = () => '<fieldset class="when"><legend>När började du gymnasiet?</legend>' + YEARS.map(x => '<button type="button" data-y="' + x[0] + '" aria-pressed="' + (S.y === x[0]) + '"><b>' + x[1] + '</b><small>' + x[2] + '</small></button>').join('') + '</fieldset>';
  function pick() {
    const p = prog();
    return '<div class="pick">' + when() + '<label class="sel"><span>Program</span><select data-prog>' + opt('', st().prog, 'Välj program') + D.gy[S.y].programs.map(x => opt(x.id, st().prog, x.n)).join('') + '</select></label>' +
      (p && p.inr ? '<label class="sel"><span>Inriktning</span><select data-inr>' + opt('', st().inr, 'Välj inriktning') + p.inr.map(x => opt(x.n, st().inr, x.n)).join('') + '</select></label>' : '') + '</div>';
  }
  const grades = (r, i) => '<div class="g" role="group" aria-label="Betyg i ' + E(r.s) + '">' + G.map(g => '<button type="button" data-g="' + i + ':' + g + '" aria-pressed="' + (r.g === g) + '"><b>' + g + '</b></button>').join('') + '</div>';
  const points = (r, i) => { const P = []; for (let x = 50; x <= Math.max(400, r.p); x += 50) P.push(x); return '<select class="pts" data-p="' + i + '" aria-label="Poäng i ' + E(r.s) + '">' + P.map(x => opt(x, r.p, x + ' p')).join('') + '</select>'; };
  const name = (r, i) => LANGS[S.y].includes(r.s) ? '<select class="nm" data-lang="' + i + '" aria-label="Språk och steg">' + LANGS[S.y].map(x => opt(x, r.s, x)).join('') + '</select>' : '<span class="nm">' + E(r.s) + '</span>';
  const drop = (r, i) => '<button type="button" class="x" data-x="' + i + '" aria-label="Ta bort ' + E(r.s) + '">×</button>';
  function note() {
    const p = prog(); if (!p) return '';
    const t = (p.part ? 'Här är kurserna som alla på programmet läser. Lägg till resten själv. ' : '') + (p.voc ? (S.y === '11' ? 'Ta bort kurser du inte har läst. Började du 2022 eller tidigare gäller det ofta Engelska 6, Svenska 2 och Svenska 3.' : 'Har du valt bort svenska eller engelska? Ändra poängen eller ta bort raden.') : '');
    return t ? '<p class="hint">' + t + '</p>' : '';
  }
  function add() {
    const left = prog().total - st().rows.reduce((a, r) => a + r.p, 0), names = [...new Set(D.gy[S.y].add.concat(LEVELS[S.y].map(x => x[0]).filter(n => !/^Matematik [23]$/.test(n))))].sort((a, b) => a.localeCompare(b, 'sv'));
    return '<form class="add" data-add><h2>Lägg till ' + word() + '</h2><p class="hint">Fördjupning och individuellt val' + (left > 0 ? ', ' + int(left) + ' poäng kvar till ' + int(prog().total) : '') + '.</p><div><input name="s" list="names" aria-label="Namn på ' + (S.y === '11' ? 'kursen' : 'ämnet') + '" placeholder="Skriv eller välj ' + word() + '" autocomplete="off" required><datalist id="names">' + names.map(n => '<option value="' + E(n) + '">').join('') + '</datalist><select name="p" aria-label="Poäng">' + [50, 100, 150, 200, 300, 400].map(x => opt(x, 100, x + ' p')).join('') + '</select><button type="submit">Lägg till</button></div></form>';
  }
  function fine() { // what the programme you want requires, and which language level you read
    const a = S.y === '11', M = a ? ['Inget särskilt', 'Matematik 2', 'Matematik 3', 'Matematik 4'] : ['Inget särskilt', 'Matematik nivå 2', 'Matematik – fortsättning nivå 1', 'Matematik – fortsättning nivå 2'];
    return '<details class="fine" data-fold="fine"' + (S.fine ? ' open' : '') + '><summary>Vad kräver utbildningen du vill till?</summary><p class="hint">' + (a ? 'Kurser' : 'Nivåer') + ' som krävs ger inga meritpoäng. Vet du inte än kan du lämna det här.</p><label class="sel"><span>Matte</span><select data-req="ma">' + M.map((x, k) => opt(k, st().ma, x)).join('') + '</select></label><label class="sel"><span>Språk</span><select data-req="sp">' + ['Inget särskilt', a ? 'Moderna språk 3' : 'Moderna språk – fortsättning nivå 1'].map((x, k) => opt(k, st().sp, x)).join('') + '</select></label></details>';
  }
  const parts = c => '<dl class="parts"><div><dt>Jämförelsetal</dt><dd>' + num(c.avg) + '</dd></div><div><dt>Meritpoäng</dt><dd>+' + num(c.merit, 1) + '</dd></div></dl>';
  const count = c => c.pts ? '<p class="count">' + int(c.pts) + ' av ' + int(prog().total) + ' poäng har betyg' + (c.pts < prog().total ? ', så siffran kan ändras.' : '.') + '</p>' : '';
  // What the number would have meant last autumn. P rows: [name, school, town, lowest merit rating; 0 = every eligible applicant].
  const reach = mv => D.adm.p.filter(x => x[3] <= mv).length;
  function mean(c) {
    if (!c.pts) return '';
    const mv = c.total, seen = new Set(), pickOne = x => { const k = x[0].toLowerCase().split(/[ ,-]/)[0]; if (seen.has(k) || seen.has(x[1])) return false; seen.add(k); seen.add(x[1]); return true; };
    const under = D.adm.p.filter(x => x[3] && x[3] <= mv).sort((a, b) => b[3] - a[3]).filter(pickOne).slice(0, 3), over = D.adm.p.filter(x => x[3] > mv).sort((a, b) => a[3] - b[3])[0];
    const li = (x, up) => '<li' + (up ? ' class="over"' : '') + '><span><b>' + E(x[0]) + '</b><small>' + E(x[1]) + (x[2] && x[2] !== 'Distans' ? ', ' + E(x[2]) : x[2] ? ', distans' : '') + '</small></span><em>' + (up ? num(x[3] - mv) + ' till' : num(x[3])) + '</em></li>';
    return '<section class="mean"><h2>Med ' + num(mv) + ' hade du kommit in på ' + int(reach(mv)) + ' av ' + int(D.adm.p.length) + ' program förra hösten</h2><p class="hint">Om du är behörig, i urvalet på betyg.</p>' +
      (under.length ? '<h3>Några du hade klarat</h3><ul>' + under.map(x => li(x)).join('') + '</ul>' : '') + (over ? '<h3>Precis utom räckhåll</h3><ul>' + li(over, true) + '</ul>' : '') + '</section>';
  }
  function lift(c) { // what would raise the number most: try each change and compare
    if (!c.pts) return '';
    const T = st(), out = [], mid = G.find(g => g !== 'F' && V[g] <= c.avg) || 'E';
    const test = rows => calc(rows, S.y, T.ma, T.sp).total - c.total;
    LEVELS[S.y].forEach(([s, p, label]) => {
      if (/^Ett språk till/.test(s) || T.rows.filter(r => same(r.s, s)).reduce((a, r) => a + r.p, 0) >= p) return;
      const rows = T.rows.map(r => ({ ...r })), r = rows.find(x => x.s === s); if (r && r.g) r.p = p; else if (r) { r.p = p; r.g = mid; } else rows.push({ s, p, g: mid });
      out.push([test(rows), label + (r && r.g && T.rows.find(x => x.s === s).g ? '' : ' med ' + mid), s, p]);
    });
    const best = out.filter(x => x[0] > .02).sort((a, b) => b[0] - a[0]).slice(0, 3);
    const step = T.rows.map((r, i) => r.g && r.g !== 'A' ? [test(T.rows.map((q, k) => k === i ? { ...q, g: G[G.indexOf(q.g) - 1] } : q)), r.s + ' från ' + r.g + ' till ' + G[G.indexOf(r.g) - 1]] : null).filter(Boolean).sort((a, b) => b[0] - a[0])[0];
    if (!best.length && !step) return '';
    return '<section class="lift"><h2>Det här lyfter mest</h2><ul>' + best.map(x => '<li><span>' + E(x[1]) + '</span><em>+' + num(x[0]) + '</em></li>').join('') + (step ? '<li><span>' + E(step[1]) + '</span><em>+' + num(step[0]) + '</em></li>' : '') + '</ul></section>';
  }
  const truten = () => '<section class="truten"><h2>Vet du inte vad du vill bli?</h2><p>I Truten kan du prova en dag på jobbet i olika yrken, och se vilka utbildningar som leder dit.</p><a href="' + TRUTEN + '">Öppna Truten</a></section>';
  const saved = () => st().rows.some(r => r.g) ? '<p class="saved">Dina betyg sparas bara i den här webbläsaren. <button type="button" data-clear>Rensa allt</button></p>' : '';
  const after = c => mean(c) + lift(c) + (c.pts ? truten() : '');

  /* ---------- 1: one course at a time ---------- */
  function d1() {
    const T = st(), p = prog(), steps = ['y', 'prog'].concat(p && p.inr ? ['inr'] : [], ready() ? T.rows.map((r, i) => i).concat('more', 'end') : []);
    S.step = Math.max(0, Math.min(S.step, steps.length - 1)); const k = steps[S.step], c = now();
    const big = (list, key, cur) => '<div class="list">' + list.map(x => '<button type="button" data-' + key + 'b="' + E(x[0]) + '" aria-pressed="' + (cur === x[0]) + '">' + E(x[1]) + (x[2] ? '<small>' + E(x[2]) + '</small>' : '') + '</button>').join('') + '</div>';
    const n = T.rows.length, bar = ready() && k !== 'end' ? '<div class="bar" role="progressbar" aria-label="Hur långt du har kommit" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + T.rows.filter(r => r.g).length + '"><i style="width:' + (typeof k === 'number' ? k / n * 100 : k === 'more' ? 100 : 0) + '%"></i></div>' : '';
    const back = S.step ? '<button type="button" class="back" data-step="-1">Tillbaka</button>' : '';
    let q = '';
    if (k === 'y') q = '<h2>När började du gymnasiet?</h2>' + big(YEARS, 'y', '');
    else if (k === 'prog') q = '<h2>Vilket program går du?</h2>' + big(D.gy[S.y].programs.map(x => [x.id, x.n]), 'p', T.prog);
    else if (k === 'inr') q = '<h2>Vilken inriktning?</h2>' + big(p.inr.map(x => [x.n, x.n]), 'i', T.inr);
    else if (k === 'more') q = '<h2>Har du läst något mer?</h2>' + note() + add() + '<button type="button" class="next" data-step="1">Visa mitt meritvärde</button>';
    else if (k === 'end') q = c.pts ? '<p class="lead">Ditt meritvärde</p><b class="big">' + num(c.total) + '</b>' + parts(c) + count(c) : '<h2>Inga betyg än</h2><p>Gå tillbaka och välj betyg, så räknar vi.</p>';
    else { const r = T.rows[k]; q = '<p class="lead">' + (S.y === '11' ? 'Kurs ' : 'Ämne ') + (k + 1) + ' av ' + n + '</p><h2>' + name(r, k) + '</h2>' + points(r, k) + grades(r, k) + '<div class="row2"><button type="button" data-step="1">' + (r.g ? 'Nästa' : 'Inget betyg än') + '</button><button type="button" data-x="' + k + '">Har inte läst den</button></div>'; }
    const list = k === 'end' ? '<section class="edit"><h2>Dina betyg</h2><ul>' + T.rows.map((r, i) => '<li><button type="button" data-goto="' + steps.indexOf(i) + '"><span>' + E(r.s) + '</span><b>' + (r.g || '?') + '</b></button></li>').join('') + '</ul></section>' : '';
    return '<div class="card" data-k="' + (typeof k === 'number' ? 'g' : k) + '"><div class="top">' + back + bar + '</div>' + q + '</div>' + (k === 'end' ? '<div class="rest">' + after(c) + list + fine() + '</div>' : '') + saved();
  }

  /* ---------- 2: everything on one page ---------- */
  function d2() {
    const c = now(), T = st(), ok = ready();
    const rows = ok ? '<ul class="rows">' + T.rows.map((r, i) => '<li>' + name(r, i) + points(r, i) + grades(r, i) + drop(r, i) + '</li>').join('') + '</ul>' + add() + fine() : '<p class="hint">Välj program så fyller vi i ' + words() + 'na åt dig.</p>';
    return '<div class="two"><div>' + pick() + (ok ? note() : '') + rows + saved() + '</div><aside><div class="res' + (c.pts ? '' : ' empty') + '" id="res"><p>Ditt meritvärde</p><b class="big">' + (c.pts && ok ? num(c.total) : '0,00') + '</b>' + (ok ? parts(c) + count(c) : '') + '</div>' + (ok ? after(c) : '') + '</aside></div>' + (ok && c.pts ? '<a class="dock" href="#res" data-dock><span>Ditt meritvärde</span><b>' + num(c.total) + '</b></a>' : '');
  }

  /* ---------- 3: where do you land? ---------- */
  const BIN = .25, LO = 10, HI = 22.5;
  function land(mv) {
    const n = Math.round((HI - LO) / BIN), bins = Array(n).fill(0); D.adm.p.forEach(x => { if (x[3]) bins[Math.max(0, Math.min(n - 1, Math.floor((x[3] - LO) / BIN)))]++; });
    const top = Math.max(...bins), W = 1000, H = 260, w = W / n, x = Math.max(0, Math.min(W, (mv - LO) / (HI - LO) * W));
    const path = 'M0 ' + H + bins.map((b, i) => 'V' + (H - b / top * (H - 10)).toFixed(1) + 'H' + ((i + 1) * w).toFixed(1)).join('') + 'V' + H + 'Z';
    return '<figure class="land"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Hur många program som hade varje antagningspoäng förra hösten"><defs><clipPath id="me"><rect x="0" y="0" width="' + x.toFixed(1) + '" height="' + H + '"/></clipPath></defs><path class="all" d="' + path + '"/><path class="mine" clip-path="url(#me)" d="' + path + '"/></svg>' + (mv ? '<i style="left:' + (x / W * 100).toFixed(2) + '%"></i>' : '') + '<div class="axis">' + [10, 12.5, 15, 17.5, 20, 22.5].map(v => '<span style="left:' + (v - LO) / (HI - LO) * 100 + '%">' + String(v).replace('.', ',') + '</span>').join('') + '</div></figure>';
  }
  function d3() {
    const c = now(), T = st(), ok = ready(), on = ok && c.pts, all = D.adm.p.filter(x => !x[3]).length;
    let h = '<div class="hero"><div class="nr">' + (on ? '<b class="big" data-total="' + c.total + '">' + num(c.total) + '</b>' + parts(c) : '<p class="ask">Var hamnar du?</p>') + '</div>' + land(on ? c.total : 0) + '<p class="cap">' + (on ? 'Den mörka delen är program du hade kommit in på förra hösten, om du är behörig.' : 'Varje stapel är program på högskolan, efter hur höga betyg som krävdes förra hösten.') + ' På ' + all + ' program till kom alla behöriga in.</p></div>' + pick();
    if (ok) h += note() + '<section class="paint"><h2>Välj ett betyg och tryck på alla ' + words() + ' där du har det</h2><div class="canvas"><div class="tiles">' + T.rows.map((r, i) => '<button type="button" data-tile="' + i + '" class="' + (r.g ? 'on' : '') + '" style="--w:' + r.p + '" aria-label="' + E(r.s) + ', ' + r.p + ' poäng, ' + (r.g ? 'betyg ' + r.g : 'inget betyg') + '"><span>' + E(r.s) + '</span><b>' + (r.g || '') + '</b></button>').join('') + '</div><div class="brush" role="group" aria-label="Betyg att sätta">' + G.map(g => '<button type="button" data-brush="' + g + '" aria-pressed="' + (S.brush === g) + '">' + g + '</button>').join('') + '</div></div></section>' + change() + add() + '<div class="rest">' + after(c) + fine() + '</div>' + saved();
    return h;
  }
  const change = () => '<details class="fine change" data-fold="change"' + (S.change ? ' open' : '') + '><summary>Ändra poäng och språk, eller ta bort ' + words() + '</summary><p class="hint">Läser du språk på ett annat steg? Välj rätt, för steget avgör meritpoängen.</p><ul>' + st().rows.map((r, i) => '<li>' + name(r, i) + points(r, i) + drop(r, i) + '</li>').join('') + '</ul></details>';

  /* ---------- 4: the worksheet ---------- */
  function d4() {
    const c = now(), T = st(), ok = ready();
    let h = '<div class="sheet"><div class="head">' + pick() + '</div>';
    if (!ok) return h + '<p class="hint">Välj program så skriver vi upp ' + words() + 'na. Sen ringar du in dina betyg.</p></div>';
    h += note() + '<ol class="calc"><li class="th" aria-hidden="true"><span>' + (S.y === '11' ? 'Kurs' : 'Ämne') + '</span><span>Ringa in ditt betyg</span><span>Betyg × poäng</span></li>' + T.rows.map((r, i) => '<li>' + name(r, i) + grades(r, i) + '<span class="sum">' + (r.g ? num(V[r.g], 1) + ' × ' : '') + points(r, i) + (r.g ? '<b>' + int(V[r.g] * r.p) + '</b>' : '<b></b>') + '</span>' + drop(r, i) + '</li>').join('') + '</ol>' + add();
    if (c.pts) h += '<div class="work"><p><span>Summan av allt</span><b>' + int(c.sum) + '</b></p><p><span>Delat med poängen, ' + int(c.sum) + ' / ' + int(c.pts) + '</span><b>' + num(c.avg) + '</b></p><p><span>Meritpoäng' + ([['engelska', c.en], ['matte', c.m], ['språk', c.la]].filter(x => x[1]).map(x => x[0] + ' ' + num(x[1], 1)).join(', ').replace(/^(.)/, ': $1')) + '</span><b>+ ' + num(c.merit, 1) + '</b></p><p class="ans"><span>Ditt meritvärde</span><b class="big">' + num(c.total) + '</b></p>' + count(c) + '</div>';
    return h + fine() + '</div><div class="rest">' + after(c) + '</div>' + saved();
  }

  /* ---------- 5: Truten's look. No dropdowns: chips, and what you have chosen folds away ---------- */
  const chip = (attr, on, label) => '<button type="button" class="chip" ' + attr + ' aria-pressed="' + !!on + '">' + E(label) + '</button>';
  function sug(q) { // chips under the search field: what gives merit points, or what matches the typing
    const T = st(), low = q.trim().toLowerCase();
    if (!low) return LEVELS[S.y].map((x, i) => T.rows.filter(r => same(r.s, x[0])).reduce((a, r) => a + r.p, 0) >= x[1] ? '' : '<button type="button" class="chip" data-lev="' + i + '">' + E(x[2]) + '</button>').join('');
    const all = [...new Set(D.gy[S.y].add.concat(LANGS[S.y], LEVELS[S.y].map(x => x[0]).filter(n => !/^Matematik [23]$/.test(n))))].filter(n => n.toLowerCase().includes(low) && (S.y === '25' || !T.rows.some(r => r.s === n)));
    return all.sort((a, b) => a.toLowerCase().indexOf(low) - b.toLowerCase().indexOf(low) || a.localeCompare(b, 'sv')).slice(0, 10).map(n => '<button type="button" class="chip" data-addc="' + E(n) + '">' + E(n) + '</button>').join('') || '<p class="hint">Finns inte i vår lista. Tryck på Lägg till, så tar vi med den ändå.</p>';
  }
  function choose() {
    const T = st(), p = prog(), set = S.yset || T.prog, need = !set ? 'y' : !p ? 'prog' : p.inr && !T.inr ? 'inr' : '', ask = S.ask && (S.ask !== 'inr' || (p && p.inr)) ? S.ask : need;
    const done1 = [set && ['y', 'Började', S.y === '11' ? '2024 eller tidigare' : '2025 eller senare'], p && ['prog', 'Program', p.n], p && p.inr && T.inr && ['inr', 'Inriktning', T.inr]].filter(Boolean);
    let h = done1.length ? '<div class="chosen">' + done1.map(x => '<button type="button" data-ask="' + x[0] + '" aria-expanded="' + (ask === x[0]) + '"><small>' + x[1] + '</small><b>' + E(x[2]) + '</b><span>Ändra</span></button>').join('') + '</div>' : '';
    const list = (xs, key, cur) => '<div class="chips">' + xs.map(x => chip('data-' + key + '="' + E(x[0]) + '"', cur === x[0], x[1])).join('') + '</div>';
    if (ask === 'y') h += '<section class="panel q"><h2>När började du gymnasiet?</h2><div class="year">' + YEARS.map(x => '<button type="button" data-y="' + x[0] + '" aria-pressed="' + !!(set && S.y === x[0]) + '"><b>' + x[1] + '</b><small>' + x[2] + '</small></button>').join('') + '</div></section>';
    if (ask === 'prog') { const P = D.gy[S.y].programs; h += '<section class="panel q"><h2>Vilket program går du?</h2><h3>Högskoleförberedande</h3>' + list(P.filter(x => !x.voc).map(x => [x.id, x.n]), 'pb', T.prog) + '<h3>Yrkesprogram</h3>' + list(P.filter(x => x.voc).map(x => [x.id, x.n]), 'pb', T.prog) + '</section>'; }
    if (ask === 'inr') h += '<section class="panel q"><h2>Vilken inriktning?</h2>' + list(p.inr.map(x => [x.n, x.n]), 'ib', T.inr) + '</section>';
    return h;
  }
  function row5(r, i, c) {
    const open = S.ed === i, lang = LANGS[S.y].includes(r.s), k = G.indexOf(r.g), P = [50, 100, 150, 200, 300, 400].concat(r.p).filter((x, n, a) => a.indexOf(x) === n).sort((a, b) => a - b);
    const up = r.g && k > 0 ? calc(st().rows.map((q, n) => n === i ? { ...q, g: G[k - 1] } : q), S.y, st().ma, st().sp).total - c.total : 0;
    return '<li' + (open ? ' class="open"' : '') + '><div class="nm"><b>' + E(r.s) + '</b><small>' + r.p + ' poäng</small></div>' + grades(r, i) + '<small class="up">' + (up > 0 ? num(up).replace(/^/, '+') + ' med ' + G[k - 1] : '') + '</small><button type="button" class="edit" data-ed="' + i + '" aria-expanded="' + open + '" aria-label="Ändra ' + E(r.s) + '">Ändra</button>' +
      (open ? '<div class="more">' + (lang ? '<p>Vilket steg läser du?</p><div class="chips">' + LANGS[S.y].map(x => chip('data-setl="' + i + ':' + E(x) + '"', x === r.s, x.replace('Moderna språk – ', ''))).join('') + '</div>' : '') + '<p>Hur många poäng?</p><div class="chips">' + P.map(x => chip('data-setp="' + i + ':' + x + '"', x === r.p, x)).join('') + '<button type="button" class="rm" data-x="' + i + '">Ta bort ' + (S.y === '11' ? 'kursen' : 'ämnet') + '</button></div></div>' : '') + '</li>';
  }
  function d5() {
    const T = st(), ok = ready(), c = now(), on = ok && c.pts, a = S.y === '11', left = ok ? prog().total - T.rows.reduce((x, r) => x + r.p, 0) : 0;
    const fold = (key, title, inner) => '<details class="panel fold" data-fold="' + key + '"' + (S[key] ? ' open' : '') + '><summary>' + title + '</summary>' + inner + '</details>';
    const top = '<section class="panel top5"><div><h2>Ditt meritvärde</h2>' + (on ? '<b class="big">' + num(c.total) + '</b>' + parts(c) + count(c) : '<p class="wait">' + (ok ? 'Sätt ett betyg, så dyker siffran upp här.' : 'Svara på frågorna ovanför, så börjar vi räkna.') + '</p>') + '</div><div>' + land(on ? c.total : 0) + '<p class="hint">' + (on ? 'Blått är program du hade kommit in på förra hösten, om du är behörig.' : 'Så höga betyg krävdes förra hösten. Ju högre stapel, desto fler program.') + '</p></div></section>';
    if (!ok) return choose() + top;
    const M = a ? ['Inget särskilt', 'Matematik 2', 'Matematik 3', 'Matematik 4'] : ['Inget särskilt', 'Nivå 2', 'Fortsättning nivå 1', 'Fortsättning nivå 2'];
    const req = fold('fine', 'Vad kräver utbildningen du vill till?', '<p class="hint">' + (a ? 'Kurser' : 'Nivåer') + ' som krävs ger inga meritpoäng. Vet du inte än kan du hoppa över det här.</p><h3>Matte</h3><div class="chips">' + M.map((x, k) => chip('data-setr="ma:' + k + '"', T.ma === k, x)).join('') + '</div><h3>Språk</h3><div class="chips">' + ['Inget särskilt', a ? 'Moderna språk 3' : 'Fortsättning nivå 1'].map((x, k) => chip('data-setr="sp:' + k + '"', T.sp === k, x)).join('') + '</div>');
    const work = on ? fold('work', 'Visa uträkningen', '<table><tbody>' + T.rows.filter(r => r.g).map(r => '<tr><td>' + E(r.s) + '</td><td>' + num(V[r.g], 1) + ' × ' + r.p + '</td><td>' + int(V[r.g] * r.p) + '</td></tr>').join('') + '</tbody><tfoot><tr><td colspan="2">Summan av allt</td><td>' + int(c.sum) + '</td></tr><tr><td colspan="2">Delat med ' + int(c.pts) + ' poäng</td><td>' + num(c.avg) + '</td></tr><tr><td colspan="2">Meritpoäng</td><td>+' + num(c.merit, 1) + '</td></tr><tr><td colspan="2">Ditt meritvärde</td><td>' + num(c.total) + '</td></tr></tfoot></table>') : '';
    const empty = T.rows.some(r => !r.g);
    return choose() + top + '<div class="cols"><div><h2>Dina betyg</h2>' + note().replace('Ändra poängen eller ta bort raden.', 'Tryck på Ändra på raden.') + '<ul class="rows5">' + T.rows.map((r, i) => row5(r, i, c)).join('') + '</ul>' +
      (empty ? '<div class="chips fill"><span>Fyll resten med</span>' + ['A', 'B', 'C', 'D', 'E'].map(g => '<button type="button" class="chip" data-fill="' + g + '">' + g + '</button>').join('') + '</div>' : '') +
      '<section class="panel add5"><h2>Har du läst något mer?</h2><p class="hint">' + (left > 0 ? int(left) + ' poäng kvar till ' + int(prog().total) + '. ' : '') + 'De här kan ge meritpoäng. Sök efter andra ' + words() + '.</p><form data-addform><input name="s" data-more="1" aria-label="Sök ' + word() + '" placeholder="Sök ' + word() + '" autocomplete="off"><button type="submit">Lägg till</button></form><div class="chips" id="sug">' + sug('') + '</div></section>' + req + work + saved() + '</div><aside>' + after(c) + '</aside></div>';
  }

  /* ---------- drawing and events ---------- */
  function draw(focus) {
    document.documentElement.dataset.d = d;
    document.getElementById('dots').innerHTML = Object.keys(DESIGNS).map(k => '<button type="button" data-design="' + k + '" aria-pressed="' + (d === k) + '" aria-label="Design ' + k + ': ' + DESIGNS[k] + '" title="' + DESIGNS[k] + '">' + k + '</button>').join('');
    if (!D) return;
    const a = document.activeElement, key = !focus && a && app.contains(a) && [...a.attributes].find(x => x.name.startsWith('data-'));
    app.querySelectorAll('[data-fold]').forEach(x => { S[x.dataset.fold] = x.open ? 1 : 0; }); // keep what is unfolded
    app.innerHTML = { 1: d1, 2: d2, 3: d3, 4: d4, 5: d5 }[d]();
    const f = focus ? app.querySelector(focus) : key && [...app.querySelectorAll('[' + key.name + ']')].find(x => x.getAttribute(key.name) === key.value); if (f) f.focus({ preventScroll: !focus });
    const b = app.querySelector('[data-total]'); if (b) { const w = v => Math.max(50, Math.min(150, 50 + (v - 10) / 12.5 * 100)); b.style.fontStretch = w(lastTotal || +b.dataset.total) + '%'; const v = +b.dataset.total; requestAnimationFrame(() => requestAnimationFrame(() => { b.style.fontStretch = w(v) + '%'; })); lastTotal = v; }
  }
  const save = () => put(KEY, JSON.stringify(S)), done = focus => { save(); draw(focus); };
  const move = n => { S.step += n; done(); window.scrollTo(0, 0); const h = app.querySelector('.card h2, .card .lead'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };
  const next = () => { if (d === '1') return move(1); S.ask = ''; S.ed = -1; done(); };
  function addCourse(n, p) { // Gy25: one grade covers the whole subject, so more of a subject is more points in its row
    const T = st(), all = D.gy[S.y].add.concat(LEVELS[S.y].map(x => x[0]), LANGS[S.y]), s = all.find(x => x.toLowerCase() === n.toLowerCase()) || n, r = S.y === '25' && T.rows.find(x => x.s === s);
    if (r) r.p += p; else T.rows.push({ s, p, g: '' });
  }
  function setGrade(i, g, viaKey) {
    const r = st().rows[i]; if (!r) return; r.g = r.g === g && !viaKey ? '' : g;
    if (d === '1') { save(); draw(); if (r.g) setTimeout(() => { if (d === '1') move(1); }, 260); return; }
    done(viaKey ? '[data-g="' + Math.min(i + 1, st().rows.length - 1) + ':' + g + '"]' : null); // typing a letter goes on to the next row
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button, a'); if (!b) return; const q = b.dataset, T = st();
    if (q.design) { d = q.design; put(DKEY, d); draw(); window.scrollTo(0, 0); return; }
    if (!D || !app.contains(b)) return;
    if (q.y || q.yb) { S.y = q.y || q.yb; S.yset = 1; if (q.yb) return move(1); S.ask = ''; S.ed = -1; done(); }
    else if (q.pb) { T.prog = q.pb; T.inr = ''; fillRows(); next(); }
    else if (q.ib) { T.inr = q.ib; fillRows(); next(); }
    else if (q.ask) { S.ask = S.ask === q.ask ? '' : q.ask; done(); }
    else if (q.ed) { S.ed = S.ed === +q.ed ? -1 : +q.ed; done(); }
    else if (q.setp) { const [i, v] = q.setp.split(':'); T.rows[+i].p = +v; done(); }
    else if (q.setl) { const i = q.setl.indexOf(':'); T.rows[+q.setl.slice(0, i)].s = q.setl.slice(i + 1); done(); }
    else if (q.setr) { const [k, v] = q.setr.split(':'); T[k] = +v; done(); }
    else if (q.fill) { T.rows.forEach(r => { if (!r.g) r.g = q.fill; }); done(); }
    else if (q.lev) { const [s, p] = LEVELS[S.y][+q.lev], r = T.rows.find(x => x.s === s); if (r) r.p = Math.max(r.p, p); else T.rows.push({ s, p, g: '' }); done('[data-more]'); }
    else if (q.addc) { addCourse(q.addc, 100); done('[data-more]'); }
    else if (q.step) move(+q.step);
    else if (q.goto) { S.step = +q.goto; move(0); }
    else if (q.g) { const [i, g] = q.g.split(':'); setGrade(+i, g); }
    else if (q.tile) { const r = T.rows[+q.tile]; r.g = r.g === S.brush ? '' : S.brush; done(); }
    else if (q.brush) { S.brush = q.brush; done(); }
    else if (q.x) { T.rows.splice(+q.x, 1); S.ed = -1; done(); if (d === '1') move(0); }
    else if ('clear' in q) { app.innerHTML = ''; S = fresh(); lastTotal = 0; done(); window.scrollTo(0, 0); }
    else if ('dock' in q) { e.preventDefault(); document.getElementById('res').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
  });
  document.addEventListener('change', e => {
    if (!app.contains(e.target)) return; const q = e.target.dataset, v = e.target.value, T = st();
    if ('prog' in q) { T.prog = v; T.inr = ''; fillRows(); done(); }
    else if ('inr' in q) { T.inr = v; fillRows(); done(); }
    else if (q.p) { T.rows[+q.p].p = +v; done(); }
    else if (q.lang) { T.rows[+q.lang].s = v; done(); }
    else if (q.req) { T[q.req] = +v; done(); }
  });
  document.addEventListener('input', e => { if (e.target.matches('[data-more]')) document.getElementById('sug').innerHTML = sug(e.target.value); });
  app.addEventListener('toggle', e => { if (e.target.dataset.fold) { S[e.target.dataset.fold] = e.target.open ? 1 : 0; save(); } }, true);
  document.addEventListener('submit', e => {
    if (e.target.matches('[data-addform]')) { e.preventDefault(); const v = e.target.elements.s.value.trim().slice(0, 80); if (v) { addCourse(v, 100); done('[data-more]'); } return; }
    if (!e.target.matches('[data-add]')) return; e.preventDefault(); const f = e.target.elements, n = f.s.value.trim().slice(0, 80), p = +f.p.value; if (!n) return;
    const T = st(), all = D.gy[S.y].add.concat(LEVELS[S.y].map(x => x[0])), s = all.find(x => x.toLowerCase() === n.toLowerCase()) || n, r = S.y === '25' && T.rows.find(x => !x.g && x.s === s);
    if (r) r.p += p; else T.rows.push({ s, p, g: '' });
    if (d === '1') { done(); const i = T.rows.length - 1; if (!r) { S.step = 2 + (prog().inr ? 1 : 0) + i; move(0); } } else done('[data-add] input');
  });
  // Chromebook: with a course in focus, type A to F. In design 3 the letter picks the grade to paint with.
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !/^[a-f]$/i.test(e.key) || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || !D) return; const g = e.key.toUpperCase();
    if (d === '3') { S.brush = g; done(); return; }
    const b = d === '1' ? app.querySelector('.card [data-g]') : e.target.closest && e.target.closest('[data-g]'); if (b) { e.preventDefault(); setGrade(+b.dataset.g.split(':')[0], g, true); }
  });

  draw();
  const load = f => fetch('data/' + f + '.json').then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
  Promise.all([load('gy11'), load('gy25'), load('admissions')]).then(r => { D = { gy: { 11: r[0], 25: r[1] }, adm: r[2] }; draw(); })
    .catch(e => { console.error(e); app.innerHTML = '<p class="hint">Räknaren gick inte att ladda. Kontrollera nätet och ladda om sidan.</p>'; });
})();
