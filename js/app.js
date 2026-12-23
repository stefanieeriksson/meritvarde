// js/app.js: the calculator on the page: what is saved, the designs (5 is the one visitors get; the circles with 1-5 only show at /design) and everything they share.
// Later, when it launches: Google Analytics (a property of its own, set up by Stefanie) and the noindex line in index.html.
// The rules are js/rules.js. The look is css/look.css; what is special to a design is css/d1.css to css/d4.css, switched by data-d on <html>.
// Saved in this browser only (localStorage 'meritvarde.v1'): {y: '11' or '25', 11: {...}, 25: {prog, inr, rows, ma, sp}, step, brush}; the design in 'meritvarde.d'.
(function () {
  'use strict';
  const { V, G, LEVELS, LANGS, same, split, calc } = window.RULES;
  const TRUTEN = 'https://preview--vad-passar-mig.netlify.app/#familjer'; // where the last button goes; the live address when Truten is out
  const KEY = 'meritvarde.v1', DKEY = 'meritvarde.d', app = document.getElementById('app');
  const DESIGNS = { 1: 'En i taget', 2: 'Allt på en sida', 3: 'Var hamnar du?', 4: 'Räkneblad', 5: 'Som Truten' };
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private window: works, but isn't saved */ } };
  const blank = () => ({ prog: '', inr: '', rows: [], ma: 0, sp: 0 }), fresh = () => ({ y: '11', 11: blank(), 25: blank(), step: 0, brush: 'C', fo: -1 });
  let S = fresh(), D = null, lastTotal = 0;
  try { const o = JSON.parse(get(KEY)); if (o && o[11] && o[25]) S = Object.assign(fresh(), o); } catch (e) { /* unreadable: start fresh */ }
  const TRY = /^\/design\/?$/.test(location.pathname); // the address where the designs can be compared
  let d = TRY && (new URLSearchParams(location.search).get('d') || get(DKEY)) || '5'; if (!DESIGNS[d]) d = '5';

  const E = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Two languages: /en is English (js/pages.js sets lang on <html>). Course and programme names stay Swedish, with English beside them (data/en.json).
  const en = () => document.documentElement.lang === 'en', L = (sv, e) => en() ? e : sv, dot = v => en() ? String(v) : String(v).replace('.', ',');
  const num = (v, n) => dot(v.toFixed(n == null ? 2 : n)), int = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, L('\u00a0', ','));
  function tr(n) { // a Swedish course name in English: the subject from the list, with its number or level
    if (D.en[n]) return D.en[n]; const x = /^Ett språk till[:,] (.*)$/.exec(n); if (x) return 'One more language: ' + tr(x[1].replace(/^grund/, 'Moderna språk – grund'));
    const m = /^(.*?)( \d[abc]?\d?| [A-C])?( nivå \d)?$/.exec(n); return (D.en[m[1]] || m[1]) + (m[2] || '') + (m[3] || '').replace('nivå', 'level');
  }
  const sub = n => { const t = en() ? tr(n) : n; return t === n ? '' : t; }, both = n => n + (sub(n) ? ' (' + sub(n) + ')' : ''); // the English beside a name, when it differs
  const st = () => S[S.y], prog = () => D.gy[S.y].programs.find(p => p.id === st().prog), ready = () => { const p = prog(); return !!p && (!p.inr || !!st().inr); };
  const now = () => calc(st().rows, S.y, st().ma, st().sp), word = () => S.y === '11' ? L('kurs', 'course') : L('ämne', 'subject'), words = () => S.y === '11' ? L('kurser', 'courses') : L('ämnen', 'subjects'), pt = p => p + L(' poäng', ' points');

  function fillRows() { // the programme's courses; grades already set are kept
    const p = prog(), T = st(), old = {}, sum = {}; T.rows.forEach(r => { if (r.g) old[r.s] = r; });
    const i = p && p.inr && p.inr.find(x => x.n === T.inr);
    [p && p.s, i && i.s].filter(Boolean).forEach(o => Object.keys(o).forEach(k => { sum[k] = (sum[k] || 0) + o[k]; }));
    T.rows = Object.keys(sum).map(k => ({ s: k, p: sum[k], g: '', ...(old[k] && { g: old[k].g, e: old[k].e, f: old[k].f }) }));
  }

  /* ---------- parts that every design uses ---------- */
  const YEARS = () => [['11', L('Hösten 2024 eller tidigare', 'Autumn 2024 or earlier'), L('Du har kursbetyg (Gy11)', 'You have course grades (Gy11)')], ['25', L('Hösten 2025 eller senare', 'Autumn 2025 or later'), L('Du har ämnesbetyg (Gy25)', 'You have subject grades (Gy25)')]];
  const grades = (r, i) => '<div class="g" role="group" aria-label="' + L('Betyg i ', 'Grade in ') + E(r.s) + '">' + G.map(g => '<button type="button" data-g="' + i + ':' + g + '" aria-pressed="' + (r.g === g) + '"><b>' + g + '</b><small>' + dot(V[g]) + '</small></button>').join('') + '</div>';
  function note() {
    const p = prog(); if (!p) return '';
    const t = (p.part ? L('Här är kurserna som alla på programmet läser. Lägg till resten själv. ', 'These are the courses everyone on the programme takes. Add the rest yourself. ') : '') + (p.voc ? (S.y === '11' ? L('Ta bort kurser du inte har läst. Började du 2022 eller tidigare gäller det ofta Engelska 6, Svenska 2 och Svenska 3.', 'Remove courses you have not taken. If you started in 2022 or earlier, that is often Engelska 6, Svenska 2 and Svenska 3.') : L('Har du valt bort svenska eller engelska? Ändra poängen på ämnet.', 'Have you opted out of Swedish or English? Change the points for the subject.')) : '');
    return t ? '<p class="hint">' + t + '</p>' : '';
  }
  const parts = c => '<dl class="parts"><div><dt>' + L('Jämförelsetal', 'Grade average') + '</dt><dd>' + num(c.avg) + '</dd></div><div><dt>' + L('Meritpoäng', 'Merit points') + '</dt><dd>+' + num(c.merit, 1) + '</dd></div></dl>';
  const count = c => c.pts ? '<p class="count">' + int(c.pts) + L(' av ', ' of ') + int(prog().total) + L(' poäng har betyg', ' points have a grade') + (c.pts < prog().total ? L(', så siffran kan ändras.', ', so the number can still change.') : '.') + '</p>' : '';
  // What the number would have meant last autumn. P rows: [name, school, town, lowest merit rating; 0 = every eligible applicant].
  const reach = mv => D.adm.p.filter(x => x[3] <= mv).length;
  function mean(c) {
    if (!c.pts) return '';
    const mv = c.total, seen = new Set(), pickOne = x => { const k = x[0].toLowerCase().split(/[ ,-]/)[0]; if (seen.has(k) || seen.has(x[1])) return false; seen.add(k); seen.add(x[1]); return true; };
    const under = D.adm.p.filter(x => x[3] && x[3] <= mv).sort((a, b) => b[3] - a[3]).filter(pickOne).slice(0, 3), over = D.adm.p.filter(x => x[3] > mv).sort((a, b) => a[3] - b[3])[0];
    const li = (x, up) => '<li' + (up ? ' class="over"' : '') + '><span><b>' + E(x[0]) + '</b><small>' + E(x[1]) + (x[2] && x[2] !== 'Distans' ? ', ' + E(x[2]) : x[2] ? L(', distans', ', distance') : '') + '</small></span><em>' + (up ? num(x[3] - mv) + L(' till', ' more') : num(x[3])) + '</em></li>';
    return '<section class="mean"><h2>' + L('Med ', 'With ') + num(mv) + L(' hade du kommit in på ', ' you would have got into ') + int(reach(mv)) + L(' av ', ' of ') + int(D.adm.p.length) + L(' program förra hösten', ' university programmes last autumn') + '</h2><p class="hint">' + L('Om du är behörig, i urvalet på betyg.', 'If you are eligible, and by grades. Programme names are in Swedish, as on antagning.se.') + '</p>' +
      (under.length ? '<h3>' + L('Några du hade klarat', 'Some you would have made') + '</h3><ul>' + under.map(x => li(x)).join('') + '</ul>' : '') + (over ? '<h3>' + L('Precis utom räckhåll', 'Just out of reach') + '</h3><ul>' + li(over, true) + '</ul>' : '') + '</section>';
  }
  function lift(c) { // what would raise the number most: try each change and compare
    if (!c.pts) return '';
    const T = st(), out = [], mid = G.find(g => g !== 'F' && V[g] <= c.avg) || 'E';
    const test = rows => calc(rows, S.y, T.ma, T.sp).total - c.total;
    LEVELS[S.y].forEach(([s, p, label]) => {
      if (/^Ett språk till/.test(s) || T.rows.filter(r => same(r.s, s)).reduce((a, r) => a + r.p, 0) >= p) return;
      const rows = T.rows.map(r => ({ ...r })), r = rows.find(x => x.s === s); if (r && r.g) r.p = p; else if (r) { r.p = p; r.g = mid; } else rows.push({ s, p, g: mid });
      out.push([test(rows), both(label) + (r && r.g && T.rows.find(x => x.s === s).g ? '' : L(' med ', ' with ') + mid), s, p]);
    });
    const best = out.filter(x => x[0] > .02).sort((a, b) => b[0] - a[0]).slice(0, 3);
    const step = T.rows.map((r, i) => r.g && r.g !== 'A' ? [test(T.rows.map((q, k) => k === i ? { ...q, g: G[G.indexOf(q.g) - 1] } : q)), both(r.s) + L(' från ', ' from ') + r.g + L(' till ', ' to ') + G[G.indexOf(r.g) - 1]] : null).filter(Boolean).sort((a, b) => b[0] - a[0])[0];
    if (!best.length && !step) return '';
    return '<section class="lift"><h2>' + L('Det här lyfter mest', 'What would raise it most') + '</h2><ul>' + best.map(x => '<li><span>' + E(x[1]) + '</span><em>+' + num(x[0]) + '</em></li>').join('') + (step ? '<li><span>' + E(step[1]) + '</span><em>+' + num(step[0]) + '</em></li>' : '') + '</ul></section>';
  }
  const truten = () => '<section class="truten"><h2>' + L('Vet du inte vad du vill bli?', 'Not sure what you want to be?') + '</h2><p>' + L('I Truten kan du prova en dag på jobbet i olika yrken, och se vilka utbildningar som leder dit.', 'In Truten you can try a day at work in different jobs, and see which programmes lead there.') + '</p><a href="' + TRUTEN + '">' + L('Öppna Truten', 'Open Truten') + '</a></section>';
  const saved = () => st().rows.some(r => r.g) ? '<p class="saved">' + L('Dina betyg sparas bara i den här webbläsaren.', 'Your grades are saved in this browser only.') + ' <button type="button" data-clear>' + L('Rensa allt', 'Clear everything') + '</button></p>' : '';
  const after = c => mean(c) + lift(c) + (c.pts ? truten() : '');

  /* ---------- the pieces: chips instead of dropdowns, and what you have chosen folds away ---------- */
  const duo = (n, label) => E(label || n) + (sub(n) ? '<small>' + E(sub(n)) + '</small>' : ''); // a Swedish name with the English under it
  const chip = (attr, on, label, name) => '<button type="button" class="chip" ' + attr + ' aria-pressed="' + !!on + '">' + (name ? duo(name, label) : E(label)) + '</button>';
  function sug(q) { // chips under the search field: what gives merit points, or what matches the typing
    const T = st(), low = q.trim().toLowerCase();
    if (!low) return LEVELS[S.y].map((x, i) => T.rows.filter(r => same(r.s, x[0])).reduce((a, r) => a + r.p, 0) >= x[1] ? '' : '<button type="button" class="chip" data-lev="' + i + '">' + duo(x[2]) + '</button>').join('');
    const all = [...new Set(D.gy[S.y].add.concat(LANGS[S.y], LEVELS[S.y].map(x => x[0]).filter(n => !/^Matematik [23]$/.test(n))))].filter(n => (n.toLowerCase().includes(low) || sub(n).toLowerCase().includes(low)) && (S.y === '25' || !T.rows.some(r => r.s === n)));
    const at = n => { const k = n.toLowerCase().indexOf(low); return k < 0 ? sub(n).toLowerCase().indexOf(low) : k; };
    return all.sort((a, b) => at(a) - at(b) || a.localeCompare(b, 'sv')).slice(0, 10).map(n => '<button type="button" class="chip" data-addc="' + E(n) + '">' + duo(n) + '</button>').join('') || '<p class="hint">' + L('Finns inte i vår lista. Tryck på Lägg till, så tar vi med den ändå.', 'Not in our list. Press Add and we will include it anyway.') + '</p>';
  }
  function choose() {
    const T = st(), p = prog(), set = S.yset || T.prog, need = !set ? 'y' : !p ? 'prog' : p.inr && !T.inr ? 'inr' : '', ask = S.ask && (S.ask !== 'inr' || (p && p.inr)) ? S.ask : need;
    const done1 = [set && ['y', L('Började', 'Started'), S.y === '11' ? L('2024 eller tidigare', '2024 or earlier') : L('2025 eller senare', '2025 or later')], p && ['prog', L('Program', 'Programme'), p.n], p && p.inr && T.inr && ['inr', L('Inriktning', 'Orientation'), T.inr]].filter(Boolean);
    let h = done1.length ? '<div class="chosen">' + done1.map(x => '<button type="button" data-ask="' + x[0] + '" aria-expanded="' + (ask === x[0]) + '"><small>' + x[1] + '</small><b>' + E(x[2]) + '</b><span>' + L('Ändra', 'Change') + '</span></button>').join('') + '</div>' : '';
    const list = (xs, key, cur) => '<div class="chips">' + xs.map(x => chip('data-' + key + '="' + E(x[0]) + '"', cur === x[0], x[1], x[1])).join('') + '</div>';
    if (ask === 'y') h += '<section class="panel q"><h2>' + L('När började du gymnasiet?', 'When did you start gymnasium (upper secondary school)?') + '</h2><div class="year">' + YEARS().map(x => '<button type="button" data-y="' + x[0] + '" aria-pressed="' + !!(set && S.y === x[0]) + '"><b>' + x[1] + '</b><small>' + x[2] + '</small></button>').join('') + '</div></section>';
    if (ask === 'prog') { const P = D.gy[S.y].programs; h += '<section class="panel q"><h2>' + L('Vilket program går du?', 'Which programme are you on?') + '</h2><h3>' + L('Högskoleförberedande', 'Preparing for university') + '</h3>' + list(P.filter(x => !x.voc).map(x => [x.id, x.n]), 'pb', T.prog) + '<h3>' + L('Yrkesprogram', 'Vocational') + '</h3>' + list(P.filter(x => x.voc).map(x => [x.id, x.n]), 'pb', T.prog) + '</section>'; }
    if (ask === 'inr') h += '<section class="panel q"><h2>' + L('Vilken inriktning?', 'Which orientation?') + '</h2>' + list(p.inr.map(x => [x.n, x.n]), 'ib', T.inr) + '</section>';
    return h;
  }
  function more(r, i) { // what opens under a course: language level, points, remove
    const P = [50, 100, 150, 200, 300, 400].concat(r.p).filter((x, n, a) => a.indexOf(x) === n).sort((a, b) => a - b);
    return '<div class="more">' + (LANGS[S.y].includes(r.s) ? '<p>' + L('Vilket steg läser du?', 'Which level are you taking?') + '</p><div class="chips">' + LANGS[S.y].map(x => chip('data-setl="' + i + ':' + E(x) + '"', x === r.s, x.replace('Moderna språk – ', ''), x)).join('') + '</div>' : '') + '<p>' + L('Hur många poäng?', 'How many points?') + '</p><div class="chips">' + P.map(x => chip('data-setp="' + i + ':' + x + '"', x === r.p, x)).join('') + '<button type="button" class="rm" data-x="' + i + '">' + (S.y === '11' ? L('Ta bort kursen', 'Remove course') : L('Ta bort ämnet', 'Remove subject')) + '</button></div></div>';
  }
  // Gy25: an F on the highest level counts for that level only. Asks what was passed before, then folds into one line.
  const canSplit = r => S.y === '25' && r.g === 'F' && r.p > 50;
  function before(r, i, name) {
    if (!canSplit(r)) return ''; const f = r.f || (r.p > 100 ? 100 : 50), who = name ? '<b>' + E(r.s) + ':</b> ' : '';
    if (r.e && S.fo !== i) return '<p class="split">' + who + (r.e === '-' ? L('F på alla ' + r.p + ' poäng', 'F for all ' + r.p + ' points') : L(r.e + ' på ' + (r.p - f) + ' poäng, F på ' + f, r.e + ' for ' + (r.p - f) + ' points, F for ' + f)) + ' <button type="button" class="edit" data-fo="' + i + '" aria-label="' + L('Ändra F i ', 'Change the F in ') + E(r.s) + '">' + L('Ändra', 'Change') + '</button></p>';
    const P = [50, 100, 150, 200].filter(x => x < r.p);
    return '<div class="more was"><p>' + who + L('Vad hade du för betyg på nivån innan?', 'What grade did you have on the level before?') + '</p><div class="chips">' + ['A', 'B', 'C', 'D', 'E'].map(g => chip('data-was="' + i + ':' + g + '"', r.e === g, g)).join('') + chip('data-was="' + i + ':-"', r.e === '-', L('Inget godkänt', 'Not passed')) + '</div><p class="hint">' + L('Det betyget gäller fortfarande. F räknas bara för nivån du fick det på.', 'That grade still counts. The F only counts for the level you got it on.') + '</p>' +
      (P.length > 1 ? '<p>' + L('Hur många poäng är nivån med F?', 'How many points is the level with the F?') + '</p><div class="chips">' + P.map(x => chip('data-fp="' + i + ':' + x + '"', x === f, x)).join('') + '</div>' : '') + '</div>';
  }
  const isOpen = i => S.ed === i, edit = (r, i, label) => '<button type="button" class="edit" data-ed="' + i + '" aria-expanded="' + isOpen(i) + '" aria-label="' + L('Ändra ', 'Change ') + E(r.s) + ', ' + pt(r.p) + '">' + (label || L('Ändra', 'Change')) + '</button>';
  const fold = (key, title, inner) => '<details class="panel fold" data-fold="' + key + '"' + (S[key] ? ' open' : '') + '><summary>' + title + '</summary>' + inner + '</details>';
  function addBox() {
    const left = prog().total - st().rows.reduce((x, r) => x + r.p, 0);
    return '<section class="panel add5"><h2>' + L('Har du läst något mer?', 'Have you taken anything more?') + '</h2><p class="hint">' + (left > 0 ? int(left) + L(' poäng kvar till ', ' points left to ') + int(prog().total) + '. ' : '') + L('De här kan ge meritpoäng. Sök efter andra ', 'These can give merit points. Search for other ') + words() + '.</p><form data-addform><input name="s" data-more="1" aria-label="' + L('Sök ', 'Search ') + word() + '" placeholder="' + L('Sök ', 'Search ') + word() + '" autocomplete="off"><button type="submit">' + L('Lägg till', 'Add') + '</button></form><div class="chips" id="sug">' + sug('') + '</div></section>';
  }
  function reqBox() {
    const a = S.y === '11', T = st(), no = L('Inget särskilt', 'Nothing special'), M = a ? [no, 'Matematik 2', 'Matematik 3', 'Matematik 4'] : [no, 'Nivå 2', 'Fortsättning nivå 1', 'Fortsättning nivå 2'];
    return fold('fine', L('Vad kräver utbildningen du vill till?', 'What does the programme you want require?'), '<p class="hint">' + (a ? L('Kurser', 'Courses') : L('Nivåer', 'Levels')) + L(' som krävs ger inga meritpoäng. Vet du inte än kan du hoppa över det här.', ' that are required give no merit points. If you do not know yet, skip this.') + '</p><h3>' + L('Matte', 'Maths') + '</h3><div class="chips">' + M.map((x, k) => chip('data-setr="ma:' + k + '"', T.ma === k, x, x)).join('') + '</div><h3>' + L('Språk', 'Languages') + '</h3><div class="chips">' + [no, a ? 'Moderna språk 3' : 'Fortsättning nivå 1'].map((x, k) => chip('data-setr="sp:' + k + '"', T.sp === k, x, x)).join('') + '</div>');
  }
  const workBox = c => c.pts ? fold('work', L('Visa uträkningen', 'Show the calculation'), '<table><tbody>' + split(st().rows, S.y).filter(r => r.g).map(r => '<tr><td>' + E(r.s) + (r.last ? L(', nivån med F', ', the level with the F') : '') + '</td><td>' + num(V[r.g], 1) + ' × ' + r.p + '</td><td>' + int(V[r.g] * r.p) + '</td></tr>').join('') + '</tbody><tfoot><tr><td colspan="2">' + L('Summan av allt', 'Everything added up') + '</td><td>' + int(c.sum) + '</td></tr><tr><td colspan="2">' + L('Delat med ', 'Divided by ') + int(c.pts) + L(' poäng', ' points') + '</td><td>' + num(c.avg) + '</td></tr><tr><td colspan="2">' + L('Meritpoäng', 'Merit points') + '</td><td>+' + num(c.merit, 1) + '</td></tr><tr><td colspan="2">' + L('Ditt meritvärde', 'Your meritvärde') + '</td><td>' + num(c.total) + '</td></tr></tfoot></table>') : '';
  const fillBox = () => st().rows.some(r => !r.g) ? '<div class="chips fill"><span>' + L('Fyll resten med', 'Fill the rest with') + '</span>' + ['A', 'B', 'C', 'D', 'E'].map(g => '<button type="button" class="chip" data-fill="' + g + '">' + g + '</button>').join('') + '</div>' : '';
  const BIN = .25, LO = 10, HI = 22.5;
  function land(mv) {
    const n = Math.round((HI - LO) / BIN), bins = Array(n).fill(0); D.adm.p.forEach(x => { if (x[3]) bins[Math.max(0, Math.min(n - 1, Math.floor((x[3] - LO) / BIN)))]++; });
    const top = Math.max(...bins), W = 1000, H = 260, w = W / n, x = Math.max(0, Math.min(W, (mv - LO) / (HI - LO) * W));
    const path = 'M0 ' + H + bins.map((b, i) => 'V' + (H - b / top * (H - 10)).toFixed(1) + 'H' + ((i + 1) * w).toFixed(1)).join('') + 'V' + H + 'Z';
    return '<figure class="land"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + L('Hur många program som hade varje antagningspoäng förra hösten', 'How many programmes had each admission score last autumn') + '"><defs><clipPath id="me"><rect x="0" y="0" width="' + x.toFixed(1) + '" height="' + H + '"/></clipPath></defs><path class="all" d="' + path + '"/><path class="mine" clip-path="url(#me)" d="' + path + '"/></svg>' + (mv ? '<i style="left:' + (x / W * 100).toFixed(2) + '%"></i>' : '') + '<div class="axis">' + [10, 12.5, 15, 17.5, 20, 22.5].map(v => '<span style="left:' + (v - LO) / (HI - LO) * 100 + '%">' + dot(v) + '</span>').join('') + '</div></figure>';
  }
  function top(c, on, ok) { // the number beside the landscape
    return '<section class="panel top5"><div><h2>' + L('Ditt meritvärde', 'Your meritvärde') + '</h2>' + (on ? '<b class="big">' + num(c.total) + '</b>' + parts(c) + count(c) : '<p class="wait">' + (ok ? L('Sätt ett betyg, så dyker siffran upp här.', 'Set a grade and the number appears here.') : L('Svara på frågorna ovanför, så börjar vi räkna.', 'Answer the questions above and we start counting.')) + '</p>') + '</div><div>' + land(on ? c.total : 0) + '<p class="hint">' + (on ? L('Blått är program du hade kommit in på förra hösten, om du är behörig.', 'Blue is programmes you would have got into last autumn, if you are eligible.') : L('Så höga betyg krävdes förra hösten. Ju högre stapel, desto fler program.', 'The grades it took last autumn. The taller the bar, the more programmes.')) + '</p></div></section>';
  }

  /* ---------- 1: one course at a time ---------- */
  function d1() {
    if (!ready() || S.ask) return choose() + (ready() ? '' : top(now(), false, false));
    const T = st(), n = T.rows.length, c = now(); S.step = Math.max(0, Math.min(S.step, n + 1)); const k = S.step, r = T.rows[k];
    const bar = '<div class="steps" aria-hidden="true">' + T.rows.map((x, i) => '<i class="' + (i === k ? 'me' : x.g ? 'ok' : '') + '"></i>').join('') + '</div>';
    const nav = next => '<div class="stepnav">' + (k ? '<button type="button" class="chip" data-step="-1">' + L('Tillbaka', 'Back') + '</button>' : '<span></span>') + next + '</div>';
    if (k > n) return choose() + top(c, c.pts, true) + '<div class="cols"><div>' + '<h2>' + L('Dina betyg', 'Your grades') + '</h2><div class="mini">' + T.rows.map((x, i) => '<button type="button" data-goto="' + i + '"><span>' + E(x.s) + '</span><b class="' + (x.g ? '' : 'no') + '">' + (x.g || '?') + '</b></button>').join('') + '</div>' + '<div class="chips again"><button type="button" class="chip" data-goto="' + n + '">' + L('Lägg till ', 'Add ') + word() + '</button></div>' + reqBox() + workBox(c) + saved() + '</div><aside>' + after(c) + '</aside></div>';
    if (k === n) return choose() + '<div class="card">' + bar + note() + addBox() + nav('<button type="button" class="go" data-step="1">' + L('Visa mitt meritvärde', 'Show my meritvärde') + '</button>') + '</div>';
    return choose() + '<div class="card panel">' + bar + '<p class="lead">' + (S.y === '11' ? L('Kurs ', 'Course ') : L('Ämne ', 'Subject ')) + (k + 1) + L(' av ', ' of ') + n + '</p><h2>' + E(r.s) + '</h2><p class="pt">' + (sub(r.s) ? E(sub(r.s)) + ', ' : '') + pt(r.p) + ' ' + edit(r, k) + '</p>' + (isOpen(k) ? more(r, k) : '') + grades(r, k) + before(r, k) +
      nav((c.pts ? '<p class="sofar">' + L('Hittills', 'So far') + ' <b>' + num(c.total) + '</b></p>' : '') + '<button type="button" class="chip" data-step="1">' + (r.g ? L('Nästa', 'Next') : L('Inget betyg än', 'No grade yet')) + '</button>') + '</div>' + saved();
  }

  /* ---------- 2: everything on one page, sorted into subject areas with a colour each ---------- */
  const AREAS = [['Språk', 'coral', /engelska|svenska|språk|modersmål|kinesiska|latin|retorik|skrivande|litteratur/i, 'Languages'], ['Matte', 'blue', /^matematik/i, 'Maths'], ['Natur och teknik', 'mint', /biologi|\bfysik|kemi|naturkunskap|naturvet|teknik|programmering|bioteknik|cad|konstruktion|webb|artificiell|energi/i, 'Science and technology'],
    ['Samhälle och ekonomi', 'yel', /historia|samhäll|religion|geografi|filosofi|psykologi|sociologi|juridik|rätten|ekonomi|entrepren|ledarskap|politik|internationell|marknad|redovisning/i, 'Society and business'], ['Resten', 'grape', /./, 'The rest']];
  function d2() {
    if (!ready()) return choose() + top(now(), false, false);
    const T = st(), c = now(), used = new Set();
    const boxes = AREAS.map(([n, col, re, e]) => {
      const xs = T.rows.map((r, i) => [r, i]).filter(x => !used.has(x[1]) && re.test(x[0].s)); xs.forEach(x => used.add(x[1])); if (!xs.length) return '';
      const a = calc(xs.map(x => x[0]), S.y, 9, 1);
      return '<section class="area ' + col + '"><h2>' + L(n, e) + '<b>' + (a.pts ? num(a.avg, 1) : '') + '</b></h2><ul>' + xs.map(([r, i]) => '<li><div class="nm"><b>' + E(r.s) + '</b>' + edit(r, i, (sub(r.s) ? E(sub(r.s)) + ', ' : '') + r.p + ' p') + '</div>' + grades(r, i) + before(r, i) + (isOpen(i) ? more(r, i) : '') + '</li>').join('') + '</ul></section>';
    }).join('');
    const sum = '<section class="sumup"><div><h2>' + L('Ditt meritvärde', 'Your meritvärde') + '</h2><b class="big">' + (c.pts ? num(c.total) : '?') + '</b></div><div>' + (c.pts ? parts(c) + count(c) : '<p class="wait">' + L('Sätt dina betyg i rutorna, så räknar vi direkt.', 'Set your grades and we count straight away.') + '</p>') + '</div>' + (c.pts ? '<div class="of"><b>' + int(reach(c.total)) + '</b><p>' + L('av ', 'of ') + int(D.adm.p.length) + L(' program hade du kommit in på förra hösten, om du är behörig', ' programmes would have let you in last autumn, if you are eligible') + '</p></div>' : '') + '</section>';
    return choose() + sum + note() + '<div class="areas">' + boxes + '</div>' + fillBox() + '<div class="cols"><div>' + addBox() + reqBox() + workBox(c) + saved() + '</div><aside>' + after(c) + '</aside></div>';
  }

  /* ---------- 3: where do you land? ---------- */
  function d3() {
    const c = now(), T = st(), ok = ready(), on = ok && c.pts, all = D.adm.p.filter(x => !x[3]).length;
    const hero = '<section class="hero"><div class="nr">' + (on ? '<b class="big" data-total="' + c.total + '">' + num(c.total) + '</b>' + parts(c) : '<p class="ask">' + L('Var hamnar du?', 'Where do you land?') + '</p>') + '</div>' + land(on ? c.total : 0) + '<p class="hint">' + (on ? L('Blått är program du hade kommit in på förra hösten, om du är behörig.', 'Blue is programmes you would have got into last autumn, if you are eligible.') : L('Varje stapel är program på högskolan, efter hur höga betyg som krävdes förra hösten.', 'Each bar is university programmes, by the grades it took last autumn.')) + L(' På ' + all + ' program till kom alla behöriga in.', ' Another ' + all + ' programmes took everyone who was eligible.') + '</p></section>';
    if (!ok) return choose() + hero;
    const o = T.rows[S.ed];
    return choose() + hero + '<section class="paint"><h2>' + L('Välj ett betyg och tryck på alla ', 'Pick a grade and tap all the ') + words() + L(' där du har det', ' where you have it') + '</h2>' + note() + '<div class="canvas"><div class="tiles">' + T.rows.map((r, i) => '<button type="button" data-tile="' + i + '" class="' + (r.g ? 'on' : '') + '" style="--w:' + r.p + '" aria-label="' + E(r.s) + ', ' + pt(r.p) + ', ' + (r.g ? L('betyg ', 'grade ') + r.g : L('inget betyg', 'no grade')) + '"><span>' + duo(r.s) + '</span><b>' + (r.g || '') + '</b></button>').join('') + '</div><div class="brush" role="group" aria-label="' + L('Betyg att sätta', 'Grade to set') + '">' + G.map(g => '<button type="button" data-brush="' + g + '" aria-pressed="' + (S.brush === g) + '">' + g + '</button>').join('') + '</div></div>' + (T.rows.some(canSplit) ? '<div class="panel">' + T.rows.map((r, i) => before(r, i, true)).join('') + '</div>' : '') + '</section>' +
      '<div class="cols"><div>' + fold('change', L('Ändra poäng och språk, eller ta bort ', 'Change points and languages, or remove ') + words(), '<p class="hint">' + L('Tryck på det du vill ändra.', 'Tap what you want to change.') + '</p><div class="chips">' + T.rows.map((r, i) => chip('data-ed="' + i + '"', isOpen(i), r.s + ', ' + r.p + ' p')).join('') + '</div>' + (o ? more(o, S.ed) : '')) + addBox() + reqBox() + workBox(c) + saved() + '</div><aside>' + after(c) + '</aside></div>';
  }

  /* ---------- 4: the worksheet: squared paper, ring your grades ---------- */
  function d4() {
    const c = now(), T = st();
    if (!ready()) return choose() + top(c, false, false);
    return choose() + top(c, c.pts, true) + note() + '<div class="sheet"><ol class="calc"><li class="th" aria-hidden="true"><span>' + (S.y === '11' ? L('Kurs', 'Course') : L('Ämne', 'Subject')) + '</span><span>' + L('Ringa in ditt betyg', 'Ring your grade') + '</span></li>' + T.rows.map((r, i) => '<li><div class="nm"><b>' + E(r.s) + '</b><small>' + (sub(r.s) ? E(sub(r.s)) + ', ' : '') + pt(r.p) + '</small></div>' + grades(r, i) + edit(r, i) + before(r, i) + (isOpen(i) ? more(r, i) : '') + '</li>').join('') + '</ol></div>' +
      fillBox() + '<div class="cols"><div>' + addBox() + reqBox() + workBox(c) + saved() + '</div><aside>' + after(c) + '</aside></div>';
  }

  /* ---------- 5: Truten's look ---------- */
  function d5() {
    const T = st(), ok = ready(), c = now(), on = ok && c.pts;
    if (!ok) return choose() + top(c, false, false);
    return choose() + top(c, on, true) + '<div class="cols"><div><h2>' + L('Dina betyg', 'Your grades') + '</h2>' + note() + '<ul class="rows5">' + T.rows.map((r, i) => '<li' + (isOpen(i) ? ' class="open"' : '') + '><div class="nm"><b>' + E(r.s) + '</b><small>' + (sub(r.s) ? E(sub(r.s)) + ', ' : '') + pt(r.p) + '</small></div>' + grades(r, i) + edit(r, i) + before(r, i) + (isOpen(i) ? more(r, i) : '') + '</li>').join('') + '</ul>' + fillBox() + addBox() + reqBox() + workBox(c) + saved() + '</div><aside>' + after(c) + '</aside></div>';
  }

  /* ---------- drawing and events ---------- */
  function draw(focus) {
    document.documentElement.dataset.d = d; if (TRY) document.querySelector('link[rel=icon]').href = document.querySelector('.mark img').src = d === '4' ? '/icon-v4.svg' : '/icon.svg';
    if (TRY) document.getElementById('dots').innerHTML = Object.keys(DESIGNS).map(k => '<button type="button" data-design="' + k + '" aria-pressed="' + (d === k) + '" aria-label="Design ' + k + ': ' + DESIGNS[k] + '" title="' + DESIGNS[k] + '">' + k + '</button>').join('');
    if (!D) return;
    const a = document.activeElement, key = !focus && a && app.contains(a) && [...a.attributes].find(x => x.name.startsWith('data-'));
    app.querySelectorAll('[data-fold]').forEach(x => { S[x.dataset.fold] = x.open ? 1 : 0; }); // keep what is unfolded
    app.innerHTML = { 1: d1, 2: d2, 3: d3, 4: d4, 5: d5 }[d]();
    const f = focus ? app.querySelector(focus) : key && [...app.querySelectorAll('[' + key.name + ']')].find(x => x.getAttribute(key.name) === key.value); if (f) f.focus({ preventScroll: !focus });
    const b = app.querySelector('[data-total]'); if (b) { const w = v => Math.max(50, Math.min(150, 50 + (v - 10) / 12.5 * 100)); b.style.fontStretch = w(lastTotal || +b.dataset.total) + '%'; const v = +b.dataset.total; requestAnimationFrame(() => requestAnimationFrame(() => { b.style.fontStretch = w(v) + '%'; })); lastTotal = v; }
  }
  const save = () => put(KEY, JSON.stringify(S)), done = focus => { save(); draw(focus); };
  const move = n => { S.step += n; done(); const card = app.querySelector('.card'); if (card) card.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0); const h = app.querySelector('.card h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };
  const next = () => { S.ask = ''; S.ed = -1; S.step = 0; done(); };
  function addCourse(n, p) { // Gy25: one grade covers the whole subject, so more of a subject is more points in its row
    const T = st(), all = D.gy[S.y].add.concat(LEVELS[S.y].map(x => x[0]), LANGS[S.y]), s = all.find(x => x.toLowerCase() === n.toLowerCase() || sub(x).toLowerCase() === n.toLowerCase()) || n, r = S.y === '25' && T.rows.find(x => x.s === s);
    if (r) r.p += p; else T.rows.push({ s, p, g: '' });
  }
  function added() { const R = st().rows, last = R.length - 1; if (d === '1' && !R[last].g) { S.step = last; move(0); } else done('[data-more]'); } // design 1 asks for the new course's grade right away
  function setTo(r, g) { r.g = g; if (g !== 'F') { delete r.e; delete r.f; } }
  function setGrade(i, g, viaKey) {
    const r = st().rows[i]; if (!r) return; setTo(r, r.g === g && !viaKey ? '' : g); if (canSplit(r)) S.fo = i;
    if (d === '1') { save(); draw(); if (r.g && !canSplit(r)) setTimeout(() => { if (d === '1') move(1); }, 260); return; }
    done(viaKey ? '[data-g="' + Math.min(i + 1, st().rows.length - 1) + ':' + g + '"]' : null); // typing a letter goes on to the next row
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button, a'); if (!b) return; const q = b.dataset, T = st();
    if (q.design) { d = q.design; put(DKEY, d); draw(); window.scrollTo(0, 0); return; }
    if (!D || !app.contains(b)) return;
    if (q.y) { S.y = q.y; S.yset = 1; S.ask = ''; S.step = 0; S.ed = -1; done(); }
    else if (q.pb) { T.prog = q.pb; T.inr = ''; fillRows(); next(); }
    else if (q.ib) { T.inr = q.ib; fillRows(); next(); }
    else if (q.ask) { S.ask = S.ask === q.ask ? '' : q.ask; done(); }
    else if (q.ed) { S.ed = S.ed === +q.ed ? -1 : +q.ed; done(); }
    else if (q.setp) { const [i, v] = q.setp.split(':'); T.rows[+i].p = +v; if (T.rows[+i].f >= +v) delete T.rows[+i].f; done(); }
    else if (q.setl) { const i = q.setl.indexOf(':'); T.rows[+q.setl.slice(0, i)].s = q.setl.slice(i + 1); done(); }
    else if (q.setr) { const [k, v] = q.setr.split(':'); T[k] = +v; done(); }
    else if (q.was) { const [i, g] = q.was.split(':'), r = T.rows[+i]; r.e = g; if (!r.f || r.f >= r.p) r.f = r.p > 100 ? 100 : 50; S.fo = -1; done(); }
    else if (q.fp) { const [i, v] = q.fp.split(':'); T.rows[+i].f = +v; S.fo = +i; done(); }
    else if (q.fo) { S.fo = +q.fo; done(); }
    else if (q.fill) { T.rows.forEach(r => { if (!r.g) r.g = q.fill; }); done(); }
    else if (q.lev) { const [s, p] = LEVELS[S.y][+q.lev], r = T.rows.find(x => x.s === s); if (r) r.p = Math.max(r.p, p); else T.rows.push({ s, p, g: '' }); added(); }
    else if (q.addc) { addCourse(q.addc, 100); added(); }
    else if (q.step) { S.ed = -1; move(+q.step); }
    else if (q.goto) { S.step = +q.goto; S.ed = -1; move(0); }
    else if (q.g) { const [i, g] = q.g.split(':'); setGrade(+i, g); }
    else if (q.tile) { const r = T.rows[+q.tile]; setTo(r, r.g === S.brush ? '' : S.brush); done(); }
    else if (q.brush) { S.brush = q.brush; done(); }
    else if (q.x) { T.rows.splice(+q.x, 1); S.ed = -1; done(); if (d === '1') move(0); }
    else if ('clear' in q) { app.innerHTML = ''; S = fresh(); lastTotal = 0; done(); window.scrollTo(0, 0); }
  });
  document.addEventListener('input', e => { if (e.target.matches('[data-more]')) document.getElementById('sug').innerHTML = sug(e.target.value); });
  app.addEventListener('toggle', e => { if (e.target.dataset.fold) { S[e.target.dataset.fold] = e.target.open ? 1 : 0; save(); } }, true);
  document.addEventListener('submit', e => {
    if (e.target.matches('[data-addform]')) { e.preventDefault(); const v = e.target.elements.s.value.trim().slice(0, 80); if (v) { addCourse(v, 100); added(); } }
  });
  // Chromebook: with a course in focus, type A to F. In design 3 the letter picks the grade to paint with.
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !/^[a-f]$/i.test(e.key) || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || !D) return; const g = e.key.toUpperCase();
    if (d === '3') { S.brush = g; done(); return; }
    const b = d === '1' ? app.querySelector('.card [data-g]') : e.target.closest && e.target.closest('[data-g]'); if (b) { e.preventDefault(); setGrade(+b.dataset.g.split(':')[0], g, true); }
  });

  document.addEventListener('language', () => draw());
  draw();
  const load = f => fetch('/data/' + f + '.json').then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
  Promise.all([load('gy11'), load('gy25'), load('admissions'), load('en')]).then(r => { D = { gy: { 11: r[0], 25: r[1] }, adm: r[2], en: r[3] }; draw(); document.dispatchEvent(new Event('calculator-ready')); })
    .catch(e => { console.error(e); app.innerHTML = '<p class="hint">' + L('Räknaren gick inte att ladda. Kontrollera nätet och ladda om sidan.', 'The calculator could not be loaded. Check your connection and reload the page.') + '</p>'; });
})();
