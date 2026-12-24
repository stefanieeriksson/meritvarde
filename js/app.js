// js/app.js: the calculator on the page: what is saved, the designs (5 is the one visitors get; the circles only show at /design) and everything they share.
// Later, when it launches: Google Analytics (a property of its own, set up by Stefanie) and the noindex line in index.html.
// The rules are js/rules.js. The look is css/look.css; what is special to a design is css/d4.css, d7.css and d22.css to d29.css, switched by data-d on <html>.
// Saved in this browser only (localStorage 'meritvarde.v1'): {y: '11' or '25', 11: {...}, 25: {prog, inr, rows, ma, sp}}; the design in 'meritvarde.d'.
(function () {
  'use strict';
  const { V, G, LEVELS, LANGS, same, split, calc } = window.RULES;
  const TRUTEN = 'https://preview--vad-passar-mig.netlify.app/#familjer'; // where the last button goes; the live address when Truten is out
  const KEY = 'meritvarde.v1', DKEY = 'meritvarde.d', app = document.getElementById('app');
  const DESIGNS = { 4: 'Räkneblad', 5: 'Listan', 7: 'Stegen', 22: 'Vit bakgrund', 25: 'Vit med understrukna grupper', 26: 'Vit med skuggade och understrukna grupper', 27: 'Lite av varje', 28: 'Utbildningarna först', 29: 'Öppen rad i gult' };
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private window: works, but isn't saved */ } };
  const blank = () => ({ prog: '', inr: '', rows: [], ma: 0, sp: 0 }), fresh = () => ({ y: '11', 11: blank(), 25: blank(), fo: -1 });
  let S = fresh(), D = null;
  try { const o = JSON.parse(get(KEY)); if (o && o[11] && o[25]) S = Object.assign(fresh(), o); } catch (e) { /* unreadable: start fresh */ }
  const TRY = /^\/design\/?$/.test(location.pathname); // the address where the designs can be compared
  let d = (/^\/(\d+)\/?$/.exec(location.pathname) || [])[1] || TRY && (new URLSearchParams(location.search).get('d') || get(DKEY)) || '29'; if (!DESIGNS[d]) d = '29'; // 29 is what the site shows (Stefanie, 24 Dec 2026)

  const E = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Two languages: /en is English (js/pages.js sets lang on <html>). Course and programme names stay Swedish, with English beside them (data/en.json).
  const en = () => document.documentElement.lang !== 'sv', L = (sv, e) => en() ? e : sv, dot = v => en() ? String(v) : String(v).replace('.', ',');
  const num = (v, n) => dot(v.toFixed(n == null ? 2 : n)), int = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, L('\u00a0', ','));
  function tr(n) { // a Swedish course name in English: the subject from the list, with its number or level
    if (D.en[n]) return D.en[n]; const x = /^Ett språk till[:,] (.*)$/.exec(n); if (x) return 'One more language: ' + tr(x[1].replace(/^grund/, 'Moderna språk – grund'));
    const m = /^(.*?)( \d[abc]?\d?| [A-C])?( nivå \d)?$/.exec(n); return (D.en[m[1]] || m[1]) + (m[2] || '') + (m[3] || '').replace('nivå', 'level');
  }
  const sub = n => { const t = en() ? tr(n) : n; return t === n ? '' : t; }, both = n => n + (sub(n) ? ' (' + sub(n) + ')' : ''); // the English beside a name, when it differs
  const st = () => S[S.y], prog = () => D.gy[S.y].programs.find(p => p.id === st().prog), ready = () => { const p = prog(); return !!p && (!p.inr || !!st().inr); };
  const now = () => calc(st().rows, S.y, st().ma, st().sp), word = () => S.y === '11' ? L('kurs', 'course') : L('ämne', 'subject'), words = () => S.y === '11' ? L('kurser', 'courses') : L('ämnen', 'subjects'), pt = p => p + L(' poäng', ' points');

  // How many of the programme's courses are the ones everyone in gymnasium takes: they come first in the data, and Swedish is the last of them.
  const shared = p => Object.keys(p.s).reduce((n, k, i) => k.startsWith('Svenska') ? i + 1 : n, 0);
  function fillRows() { // the programme's courses; grades already set are kept
    const p = prog(), T = st(), old = {}, sum = {}, common = p ? shared(p) : 0; T.rows.forEach(r => { if (r.g) old[r.s] = r; });
    const i = p && p.inr && p.inr.find(x => x.n === T.inr);
    [p && p.s, i && i.s].filter(Boolean).forEach(o => Object.keys(o).forEach(k => { sum[k] = (sum[k] || 0) + o[k]; }));
    T.rows = Object.keys(sum).map((k, n) => ({ s: k, p: sum[k], g: '', k: n < common ? 0 : p.s[k] ? 1 : 2, ...(old[k] && { g: old[k].g, e: old[k].e, f: old[k].f }) }));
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
  function picks(c, nu, no) { // programmes just under and just over the number, from different schools and of different kinds
    const mixed = () => { const seen = new Set(); return x => { const k = x[0].toLowerCase().split(/[ ,-]/)[0]; if (seen.has(k) || seen.has(x[1])) return false; seen.add(k); seen.add(x[1]); return true; }; }, P = D.adm.p, mv = c.total;
    return { under: P.filter(x => x[3] && x[3] <= mv).sort((a, b) => b[3] - a[3]).filter(mixed()).slice(0, nu), over: P.filter(x => x[3] > mv).sort((a, b) => a[3] - b[3]).filter(mixed()).slice(0, no) };
  }
  const place = x => E(x[1]) + (x[2] && x[2] !== 'Distans' ? (x[1].includes(x[2]) ? '' : ', ' + E(x[2])) : x[2] ? L(', distans', ', distance') : '');
  const ofAll = c => int(reach(c.total)) + L(' av ', ' of ') + int(D.adm.p.length), iffy = () => L('Om du är behörig, i urvalet på betyg.', 'If you have passed the courses they require, and by grades. Programme names are in Swedish, as on antagning.se.');
  function mean(c) {
    if (!c.pts) return ''; const { under, over } = picks(c, 3, 1);
    const li = (x, up) => '<li' + (up ? ' class="over"' : '') + '><span><b>' + (d >= 22 ? soft : E)(x[0]) + '</b><small>' + place(x) + '</small></span><em>' + (up ? num(x[3] - c.total) + L(' till', ' more') : num(x[3])) + '</em></li>';
    const head = d >= 22 ? L('Vad siffran räcker till', 'What the number is enough for') : L('Med ', 'With ') + num(c.total) + L(' hade du kommit in på ', ' you would have got into ') + ofAll(c) + L(' program förra hösten', ' university programmes last autumn');
    const got = d >= 22 ? '<p class="got"><b>' + ofAll(c) + '</b> ' + L('program hade släppt in dig förra hösten.', 'programmes would have let you in last autumn.') + '</p>' : '';
    return '<section class="mean"><h2>' + head + '</h2>' + got + '<p class="hint">' + iffy() + '</p>' +
      (under.length ? '<h3>' + L('Några du hade klarat', 'Some you would have made') + '</h3><ul>' + under.map(x => li(x)).join('') + '</ul>' : '') + (over.length ? '<h3>' + L('Precis utom räckhåll', 'Just out of reach') + '</h3><ul>' + li(over[0], true) + '</ul>' : '') + '</section>';
  }
  // What has to be read before a level: nobody can take Matematik 5 without Matematik 4. A number is points: fortsättning nivå 2 is 200 points of fortsättning.
  const FIRST = { 11: { 'Matematik 3': 'Matematik 2', 'Matematik 4': 'Matematik 3', 'Matematik 5': 'Matematik 4', 'Matematik – specialisering': 'Matematik 4', 'Moderna språk 4': 'Moderna språk 3', 'Moderna språk 5': 'Moderna språk 4' }, 25: { 'Matematik – specialisering B': ['Matematik – fortsättning', 100], 'Matematik – specialisering C': ['Matematik – fortsättning', 100], 'Matematik – fördjupning': ['Matematik – fortsättning', 200], 'Moderna språk – fördjupning': ['Moderna språk – fortsättning', 200] } };
  function lifts(c) { // what would raise the number most: try each change and compare. [[text, gain]]
    if (!c.pts) return [];
    const { ma, sp } = asks(), out = [], mid = G.find(g => g !== 'F' && V[g] <= c.avg) || 'E';
    // courses in the list without a grade yet are counted as taken, with an average grade: the merit points they give are on their way already
    const T = { rows: st().rows.map(r => r.g ? r : { ...r, g: mid }) }, base = calc(T.rows, S.y, ma, sp).total, test = rows => calc(rows, S.y, ma, sp).total - base;
    const has = (n, p) => T.rows.filter(r => r.g !== 'F' && same(r.s, n)).reduce((a, r) => a + r.p, 0) >= p, ready4 = (s, p) => {
      if (S.y === '25' && p === 200 && /fortsättning$/.test(s)) return has(s, 100); const f = FIRST[S.y][s]; return !f || (Array.isArray(f) ? has(f[0], f[1]) : has(f, 100));
    };
    LEVELS[S.y].forEach(([s, p, label]) => {
      if (/^Ett språk till/.test(s) || T.rows.filter(r => same(r.s, s)).reduce((a, r) => a + r.p, 0) >= p || !ready4(s, p)) return;
      const rows = T.rows.map(r => ({ ...r })), r = rows.find(x => x.s === s); if (r && r.g) r.p = p; else if (r) { r.p = p; r.g = mid; } else rows.push({ s, p, g: mid });
      out.push([test(rows), both(label) + (r && r.g && T.rows.find(x => x.s === s).g ? '' : L(' med ', ' with ') + mid), s, p]);
    });
    const best = out.filter(x => x[0] > .02).sort((a, b) => b[0] - a[0]).slice(0, 3);
    const step = T.rows.map((r, i) => st().rows[i].g && r.g !== 'A' ? [test(T.rows.map((q, k) => k === i ? { ...q, g: G[G.indexOf(q.g) - 1] } : q)), both(r.s) + L(' från ', ' from ') + r.g + L(' till ', ' to ') + G[G.indexOf(r.g) - 1]] : null).filter(Boolean).sort((a, b) => b[0] - a[0])[0];
    return best.map(x => [x[1], x[0]]).concat(step && step[0] > 0 ? [[step[1], step[0]]] : []);
  }
  function lift(c) {
    const xs = lifts(c); if (!xs.length) return '';
    return '<section class="lift"><h2>' + L('Det här lyfter mest', 'What would raise it most') + '</h2><ul>' + xs.map(x => '<li><span>' + E(x[0]) + '</span><em>+' + num(x[1]) + '</em></li>').join('') + '</ul></section>';
  }
  // Truten is only shown at /truten until it is out (js/pages.js adds the line in the footer).
  const truten = () => location.pathname.replace(/\/$/, '') !== '/truten' ? '' : '<section class="truten"><h2>' + L('Vet du inte vad du vill bli?', 'Not sure what you want to be?') + '</h2><p>' + L('I Truten kan du prova en dag på jobbet i olika yrken, och se vilka utbildningar som leder dit.', 'In Truten you can try a day at work in different jobs, and see which programmes lead there.') + '</p><a href="' + TRUTEN + '">' + L('Öppna Truten', 'Open Truten') + '</a></section>';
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
    return all.sort((a, b) => at(a) - at(b) || a.localeCompare(b, 'sv')).slice(0, 10).map(n => '<button type="button" class="chip" data-addc="' + E(n) + '">' + duo(n) + '</button>').join('') || '<p class="hint">' + L('Finns inte i vår lista, men du kan ta med den ändå:', 'Not in our list, but you can include it anyway:') + '</p><button type="button" class="chip" data-addc="' + E(q.trim().slice(0, 80)) + '">' + L('Lägg till ', 'Add ') + E(q.trim().slice(0, 80)) + '</button>';
  }
  const isSet = () => S.yset || st().prog;
  function asking() { // the question that is open: the one asked for, or the first without an answer
    const T = st(), p = prog(); if (S.ask && (S.ask !== 'inr' || (p && p.inr))) return S.ask;
    return !isSet() ? 'y' : !p ? 'prog' : p.inr && !T.inr ? 'inr' : '';
  }
  function choose() {
    const T = st(), p = prog(), set = isSet(), ask = asking();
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
  const PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5l1-4L16 5l3 3L8.5 18.5zM13.5 7.5l3 3"/></svg>';
  const isOpen = i => S.ed === i, edit = (r, i, label) => '<button type="button" class="edit" data-ed="' + i + '" aria-expanded="' + isOpen(i) + '" aria-label="' + L('Ändra ', 'Change ') + E(r.s) + ', ' + pt(r.p) + '">' + (label || (d >= 28 ? PEN : L('Ändra', 'Change'))) + '</button>';
  const fold = (key, title, inner) => '<details class="panel fold" data-fold="' + key + '"' + (S[key] ? ' open' : '') + '><summary>' + title + '</summary>' + inner + '</details>';
  // 29: what is left to do: a pill for courses that are missing (or too many) and one for grades not set. When nothing is left, one green pill.
  const missing = () => prog().total - st().rows.reduce((x, r) => x + r.p, 0);
  function pill() {
    if (d !== '29' || !ready()) return ''; const n = missing(), g = st().rows.reduce((x, r) => x + (r.g ? 0 : r.p), 0), one = (c, t) => '<span class="pts ' + c + '">' + t + '</span>', pts = x => int(x) + L(' poäng', ' points');
    return '<div class="todo">' + ((n > 0 ? one('less', L('Kurser saknas: ', 'Courses missing: ') + pts(n)) : n ? one('over', L('Kurser för mycket: ', 'Too many courses: ') + pts(-n)) : '') + (g ? one('less', L('Betyg saknas: ', 'Grades missing: ') + pts(g)) : '') || one('all', L('Alla kurser och betyg är med', 'All courses and grades are in'))) + '</div>';
  }
  function addBox() {
    const left = missing(), whole = d === '29' ? L('Programmet är på ', 'The programme is ') + int(prog().total) + L(' poäng. ', ' points. ') + (left < 0 ? L('Kurser utöver det räknas bara om de krävs eller ger meritpoäng, så ta bort de andra. ', 'Courses on top of that only count if they are required or give merit points, so remove the others. ') : '') : '';
    return '<section class="panel add5"><h2>' + L('Har du läst något mer?', 'Have you taken anything more?') + '</h2>' + pill() + '<p class="hint">' + whole + (left > 0 && !whole ? int(left) + L(' poäng kvar till ', ' points left to ') + int(prog().total) + '. ' : '') + L('De här kan ge meritpoäng. Sök efter andra ', 'These can give merit points. Search for other ') + words() + '.</p><form data-addform><input name="s" data-more="1" aria-label="' + L('Sök ', 'Search ') + word() + '" placeholder="' + L('Sök ', 'Search ') + word() + '" autocomplete="off"></form><p class="added" role="status">' + (S.added ? E(S.added) + L(' finns nu i listan ovanför. Sätt betyget där.', ' is in the list above now. Set the grade there.') : '') + '</p><div class="chips" id="sug">' + sug('') + '</div></section>';
  }
  // A course that a programme requires gives no merit points there. A line by the number, shown only when it would change the number.
  // What the programme requires, as far as it matters here: maths and languages count only when the student has merit points from them to lose.
  const matters = () => { const T = st(), t = (ma, sp) => calc(T.rows, S.y, ma, sp).total, m = [0, 1].some(sp => t(0, sp) !== t(3, sp)); return { ma: m, sp: (m ? [0, 1, 2, 3] : [0]).some(ma => t(ma, 0) !== t(ma, 1)) }; };
  const asks = () => { const x = matters(); return { ma: x.ma ? st().ma : 0, sp: x.sp ? st().sp : 0 }; };
  function need(c) {
    const can = matters(), T = asks(), a = S.y === '11', plain = calc(st().rows, S.y, 0, 0); if (!c.pts || !can.ma && !can.sp) return '';
    const M = a ? ['', 'Matematik 2', 'Matematik 3', 'Matematik 4'] : ['', 'Matematik nivå 2', 'Matematik – fortsättning nivå 1', 'Matematik – fortsättning nivå 2'], sp = a ? 'Moderna språk 3' : 'Moderna språk – fortsättning nivå 1';
    if (!S.nd) {
      const what = [M[T.ma], T.sp && sp].filter(Boolean).map(both).join(L(' och ', ' and ')), btn = '<button type="button" class="edit" data-nd="1">' + (what ? L('Ändra', 'Change') : L('Räkna om', 'Recalculate')) + '</button>';
      return '<div class="need"><p>' + (what ? (plain.total === c.total ? '<b>' + L('Samma siffra', 'The same number') + '</b>' : '<b>' + num(c.total) + L(' i stället för ', ' instead of ') + num(plain.total) + '</b>') + L(' när utbildningen kräver ', ' when the programme requires ') + E(what) + '.'
        : '<b>' + L('Kräver utbildningen du vill till matte eller språk?', 'Does the programme you want require maths or languages?') + '</b> ' + L('Då ger de kurserna inga meritpoäng dit, och din siffra blir lägre.', 'Then those courses give no merit points there, and your number is lower.')) + ' ' + btn + '</p></div>';
    }
    const J = [L('Inget av det här', 'None of these'), L('Sjuksköterska, fysioterapeut', 'Nurse, physiotherapist'), L('Civilekonom, högskoleingenjör', 'Business (civilekonom), engineer (3 years)'), L('Civilingenjör, läkare', 'Engineer (5 years), doctor')];
    return '<div class="need open"><h3>' + L('Vad vill du läsa?', 'What do you want to study?') + '</h3><div class="chips">' + (can.ma ? J : []).map((x, k) => '<button type="button" class="chip" data-setr="ma:' + k + '" aria-pressed="' + (T.ma === k) + '">' + x + '<small>' + (k ? L('kräver ', 'requires ') + E(both(M[k])) : L('ingen särskild matte', 'no special maths')) + '</small></button>').join('') + '</div>' +
      (can.sp ? '<div class="chips"><button type="button" class="chip" data-setr="sp:' + (T.sp ? 0 : 1) + '" aria-pressed="' + !!T.sp + '">' + (can.ma ? L('Kräver språk också', 'Requires a language too') : L('Kräver språk', 'Requires a language')) + '<small>' + E(both(sp)) + '</small></button></div>' : '') + '<p class="hint">' + L('Så brukar det se ut. Står det något annat på utbildningens sida är det det som gäller.', 'This is how it usually is. If the programme\'s own page says something else, go by that.') + '</p><button type="button" class="done" data-nd="0">' + L('Klar', 'Done') + '</button></div>';
  }
  const workBox = c => c.pts ? fold('work', L('Visa uträkningen', 'Show the calculation'), '<table><tbody>' + split(st().rows, S.y).filter(r => r.g).map(r => '<tr><td>' + E(r.s) + (r.last ? L(', nivån med F', ', the level with the F') : '') + '</td><td>' + num(V[r.g], 1) + ' × ' + r.p + '</td><td>' + int(V[r.g] * r.p) + '</td></tr>').join('') + '</tbody><tfoot><tr><td colspan="2">' + L('Summan av allt', 'Everything added up') + '</td><td>' + int(c.sum) + '</td></tr><tr><td colspan="2">' + L('Delat med ', 'Divided by ') + int(c.pts) + L(' poäng', ' points') + '</td><td>' + num(c.avg) + '</td></tr><tr><td colspan="2">' + L('Meritpoäng', 'Merit points') + '</td><td>+' + num(c.merit, 1) + '</td></tr><tr><td colspan="2">' + L('Ditt meritvärde', 'Your meritvärde') + '</td><td>' + num(c.total) + '</td></tr></tfoot></table>') : '';
  const fillBox = () => st().rows.some(r => !r.g) ? '<div class="chips fill"><span>' + L('Fyll resten med', 'Fill the rest with') + '</span>' + ['A', 'B', 'C', 'D', 'E'].map(g => '<button type="button" class="chip" data-fill="' + g + '">' + g + '</button>').join('') + '</div>' : '';
  const BIN = .25, LO = 10, HI = 22.5;
  function land(mv) {
    const n = Math.round((HI - LO) / BIN), bins = Array(n).fill(0); D.adm.p.forEach(x => { if (x[3]) bins[Math.max(0, Math.min(n - 1, Math.floor((x[3] - LO) / BIN)))]++; });
    const top = Math.max(...bins), W = 1000, H = 260, w = W / n, x = Math.max(0, Math.min(W, (mv - LO) / (HI - LO) * W));
    const path = 'M0 ' + H + bins.map((b, i) => 'V' + (H - b / top * (H - 10)).toFixed(1) + 'H' + ((i + 1) * w).toFixed(1)).join('') + 'V' + H + 'Z';
    return '<figure class="land"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + L('Hur många program som hade varje antagningspoäng förra hösten', 'How many programmes had each admission score last autumn') + '"><defs><clipPath id="me"><rect x="0" y="0" width="' + x.toFixed(1) + '" height="' + H + '"/></clipPath></defs><path class="all" d="' + path + '"/><path class="mine" clip-path="url(#me)" d="' + path + '"/></svg>' + (mv ? '<i style="left:' + (x / W * 100).toFixed(2) + '%;--x:' + (x / W * 100).toFixed(1) + '%" data-n="' + num(mv) + '"></i>' : '') + '<div class="axis">' + [10, 12.5, 15, 17.5, 20, 22.5].map(v => '<span style="left:' + (v - LO) / (HI - LO) * 100 + '%">' + dot(v) + '</span>').join('') + '</div></figure>';
  }
  function top(c, on, ok) { // the number beside the landscape
    return '<section class="panel top5"><div><h2>' + L('Ditt meritvärde', 'Your meritvärde') + '</h2>' + (on ? '<b class="big">' + num(c.total) + '</b>' + parts(c) + (pill() || count(c)) : '<p class="wait">' + (ok ? L('Sätt ett betyg, så dyker siffran upp här.', 'Set a grade and the number appears here.') : L('Svara på frågorna ovanför, så börjar vi räkna.', 'Answer the questions above and we start counting.')) + '</p>') + '</div><div>' + land(on ? c.total : 0) + '<p class="hint">' + (on ? L('Blått är program du hade kommit in på förra hösten, om du är behörig.', 'Blue is programmes you would have got into last autumn, if you have passed the courses they require.') : L('Så höga betyg krävdes förra hösten. Ju högre stapel, desto fler program.', 'The grades it took last autumn. The taller the bar, the more programmes.')) + '</p></div>' + (on ? need(c) : '') + '</section>';
  }

  /* ---------- 4: the worksheet: squared paper, ring your grades ---------- */
  function d4() {
    const c = now(), T = st();
    if (!ready()) return choose() + top(c, false, false);
    return choose() + top(c, c.pts, true) + note() + '<div class="sheet"><ol class="calc"><li class="th" aria-hidden="true"><span>' + (S.y === '11' ? L('Kurs', 'Course') : L('Ämne', 'Subject')) + '</span><span>' + L('Ringa in ditt betyg', 'Ring your grade') + '</span></li>' + T.rows.map((r, i) => '<li><div class="nm"><b>' + E(r.s) + '</b><small>' + (sub(r.s) ? E(sub(r.s)) + ', ' : '') + pt(r.p) + '</small></div>' + grades(r, i) + edit(r, i) + before(r, i) + (isOpen(i) ? more(r, i) : '') + '</li>').join('') + '</ol></div>' +
      fillBox() + '<div class="cols"><div>' + addBox() + workBox(c) + saved() + '</div><aside>' + after(c) + '</aside></div>';
  }

  /* ---------- 5: the list (22 and 25 to 29 are the same with their own css) ---------- */
  function d5() {
    const T = st(), ok = ready(), c = now(), on = ok && c.pts;
    if (!ok) return choose() + top(c, false, false);
    return choose() + top(c, on, true) + '<div class="cols"><div><h2>' + L('Dina betyg', 'Your grades') + '</h2>' + note() + (d >= 22 ? grouped(T) : '<ul class="rows5">' + T.rows.map(row).join('') + '</ul>') + fillBox() + addBox() + workBox(c) + saved() + '</div><aside>' + after(c) + '</aside></div>';
  }

  /* ---------- 7: the same questions and facts as 5, drawn with less of the form and the dashboard ---------- */
  function options() { // the open question: [title, [[heading, [[attribute, value, text, chosen]]]]]
    const ask = asking(), T = st(), p = prog(), P = D.gy[S.y].programs, one = x => ['pb', x.id, x.n, T.prog === x.id];
    if (ask === 'y') return [L('När började du?', 'When did you start?'), [['', YEARS().map(x => ['y', x[0], x[1], !!(isSet() && S.y === x[0])])]]];
    if (ask === 'prog') return [L('Vad går du?', 'What are you taking?'), [[L('Mot högskolan', 'Towards university'), P.filter(x => !x.voc).map(one)], [L('Mot ett yrke', 'Towards a trade'), P.filter(x => x.voc).map(one)]]];
    if (ask === 'inr') return [L('Vilken inriktning?', 'Which orientation?'), [['', p.inr.map(x => ['ib', x.n, x.n, T.inr === x.n])]]];
    return null;
  }
  const soft = n => E(n).replace(/(\S)program/g, '$1&shy;program'); // long names break before "programmet"
  const row = (r, i) => '<li' + (isOpen(i) ? ' class="open"' : '') + '><div class="nm"><b>' + E(r.s) + '</b><small>' + (sub(r.s) ? E(sub(r.s)) + ', ' : '') + pt(r.p) + '</small></div>' + grades(r, i) + edit(r, i) + before(r, i) + (isOpen(i) ? more(r, i) : '') + '</li>';

  /* 7: tiles with the programme codes, shelves with a colour for each area, and a ladder that shows which programmes you stand between */
  const AREAS = [['Språk', 'coral', /engelska|svenska|språk|modersmål|kinesiska|latin|retorik|skrivande|litteratur/i, 'Languages'], ['Matte', 'blue', /^matematik/i, 'Maths'], ['Natur och teknik', 'mint', /biologi|\bfysik|kemi|naturkunskap|naturvet|teknik|programmering|bioteknik|cad|konstruktion|webb|artificiell|energi/i, 'Science and technology'],
    ['Samhälle och ekonomi', 'yel', /historia|samhäll|religion|geografi|filosofi|psykologi|sociologi|juridik|rätten|ekonomi|entrepren|ledarskap|politik|internationell|marknad|redovisning/i, 'Society and business'], ['Resten', 'grape', /./, 'The rest']];
  const COLS = ['blue', 'coral', 'mint', 'yel', 'grape'], code = p => /^[A-Z]{2}$/.test(p.id) ? p.id : '+', colOf = id => COLS[Math.max(0, D.gy[S.y].programs.findIndex(x => x.id === id)) % 5];
  function d7() {
    const T = st(), p = prog(), c = now(), ok = ready(), on = ok && c.pts, o = options(), used = new Set();
    const tile = x => { const P = x[0] === 'pb' && D.gy[S.y].programs.find(q => q.id === x[1]), big = P ? code(P) : x[0] === 'y' ? (x[1] === '11' ? '2024' : '2025') : '', txt = x[0] === 'y' ? (x[1] === '11' ? L('eller tidigare. Du har kursbetyg.', 'or earlier. You have course grades.') : L('eller senare. Du har ämnesbetyg.', 'or later. You have subject grades.')) : soft(x[2]);
      return '<button type="button" class="tile ' + (P ? colOf(P.id) : 'blue') + '" data-' + x[0] + '="' + E(x[1]) + '" aria-pressed="' + x[3] + '">' + (big ? '<b>' + big + '</b>' : '') + '<span>' + txt + (x[0] !== 'y' && sub(x[2]) ? '<small>' + E(sub(x[2])) + '</small>' : '') + '</span></button>'; };
    const me = isSet() ? '<div class="me">' + (p ? '<b class="badge ' + colOf(p.id) + '">' + code(p) + '</b>' : '') + '<ul>' + [p && ['prog', p.n], p && p.inr && T.inr && ['inr', T.inr], ['y', L('Började ', 'Started ') + (S.y === '11' ? L('2024 eller tidigare', '2024 or earlier') : L('2025 eller senare', '2025 or later'))]].filter(Boolean).map(x => '<li><button type="button" data-ask="' + x[0] + '" aria-expanded="' + (asking() === x[0]) + '">' + soft(x[1]) + '</button></li>').join('') + '</ul></div>' : '';
    const pick = o ? '<section class="pick"><h2>' + o[0] + '</h2>' + o[1].map(g => (g[0] ? '<h3>' + g[0] + '</h3>' : '') + '<div class="tiles7' + (asking() === 'prog' ? '' : ' few') + '">' + g[1].map(tile).join('') + '</div>').join('') + '</section>' : '';
    if (!ok) return me + pick;
    const f = on && picks(c, 4, 3), rung = (x, up) => '<li class="' + (up ? 'over' : '') + '"><em>' + num(x[3]) + '</em><span><b>' + soft(x[0]) + '</b><small>' + place(x) + '</small></span>' + (up ? '<i>+' + num(x[3] - c.total) + '</i>' : '') + '</li>';
    const score = '<section class="score"><div class="num">' + (on ? '<h2>' + L('Du är här', 'You are here') + '</h2><b class="big">' + num(c.total) + '</b><p class="sum"><span><b>' + num(c.avg) + '</b> ' + L('betyg', 'grades') + '</span><span><b>+' + num(c.merit, 1) + '</b> ' + L('meritpoäng', 'merit points') + '</span></p>' + count(c) + '<p class="all"><b>' + ofAll(c) + '</b> ' + L('program hade släppt in dig förra hösten.', 'programmes would have let you in last autumn.') + '</p>' + need(c) : '<h2>' + L('Var hamnar du?', 'Where do you land?') + '</h2><p class="from">' + L('Sätt ditt första betyg, så ställer vi dig på stegen.', 'Set your first grade and we put you on the ladder.') + '</p>') + '</div>' +
      (on ? '<div><ol class="ladder">' + f.over.slice().reverse().map(x => rung(x, true)).join('') + '<li class="you"><em>' + num(c.total) + '</em><b>' + L('Du', 'You') + '</b></li>' + f.under.map(x => rung(x)).join('') + '</ol><p class="hint">' + iffy() + '</p></div>' : land(0)) + '</section>';
    const shelves = AREAS.map(([n, col, re, e], k) => {
      const xs = T.rows.map((r, i) => [r, i]).filter(x => !used.has(x[1]) && re.test(x[0].s)); xs.forEach(x => used.add(x[1])); if (!xs.length) return '';
      const a = calc(xs.map(x => x[0]), S.y, 9, 1); return '<details class="shelf ' + col + '" data-fold="s' + k + '"' + (S['s' + k] === 0 ? '' : ' open') + '><summary><span>' + L(n, e) + '</span>' + (a.pts ? '<b>' + num(a.avg, 1) + '</b>' : '') + '</summary><ul>' + xs.map(x => row(x[0], x[1])).join('') + '</ul></details>';
    }).join('');
    const up = lifts(c), quests = up.length ? '<section class="quests"><h2>' + L('Nästa steg upp', 'Next step up') + '</h2><ul>' + up.map(x => '<li><b>+' + num(x[1]) + '</b><span>' + E(x[0]) + '</span></li>').join('') + '</ul></section>' : '';
    return me + pick + score + '<h2 class="hd">' + L('Dina betyg', 'Your grades') + '</h2>' + note() + '<div class="shelves">' + shelves + '</div>' + fillBox() + '<div class="pair">' + addBox() + '<div>' + quests + (on && truten() ? '<aside>' + truten() + '</aside>' : '') + '</div></div>' + workBox(c) + saved();
  }

  /* ---------- drawing and events ---------- */
  const shown = () => document.documentElement.dataset.look || d;
  // Texts that belong to some designs only: a <template data-new> holds them, each with data-for="24 25", to show there instead of the element after it.
  // A page with data-look on <html> (the guide for parents) is always shown in that design.
  function dress() {
    const d = shown(); document.documentElement.dataset.d = d;
    document.querySelectorAll('template[data-new]').forEach(t => {
      const cur = t.nextElementSibling; if (!t.old) { t.old = cur; t.fresh = [...document.importNode(t.content, true).children]; }
      const want = t.fresh.find(x => x.dataset.for.split(' ').includes(d)) || t.old; if (cur !== want) cur.replaceWith(want);
      if (d >= 27) want.querySelectorAll('details[name]').forEach(x => x.removeAttribute('name')); // several questions can be open
    });
  }
  document.addEventListener('page', () => { dress(); mine(); badge(); });
  // 21: the grades in groups, in one box: [name, which subjects, English]. Each group shows its own average.
  const GROUPS = () => AREAS.map(([n, , re, e]) => n === 'Resten' ? ['Övrigt', re, 'Other'] : [n, re, e]);
  // 29: as on the school's study plan. A row's k is set by fillRows; a course the student has added has none and comes last. At /subject the groups are by subject.
  const PLAN = () => [L('Gymnasiegemensamma ämnen', 'Courses everyone takes'), L('Programgemensamma ämnen', 'Programme courses'), L('Inriktning', 'Orientation'), L('Fördjupning och individuellt val', 'Specialisation and own choices')], BYSUBJECT = /^\/subject\/?$/.test(location.pathname);
  function planOf(r) {
    if (r.k != null) return r.k; const p = prog(), k = p ? Object.keys(p.s).indexOf(r.s) : -1, i = p && (p.inr || []).find(x => x.n === st().inr);
    return k >= 0 ? (k < shared(p) ? 0 : 1) : i && i.s[r.s] ? 2 : 3;
  }
  function grouped(T) {
    const used = new Set(), box = (n, xs) => { const a = calc(xs.map(x => x[0]), S.y, 9, 1); return '<section><h3>' + n + (a.pts ? '<small>' + L('Snitt ', 'Average ') + '<b>' + num(a.avg) + '</b></small>' : '') + '</h3><ul class="rows5">' + xs.map(x => row(x[0], x[1])).join('') + '</ul></section>'; };
    if (d === '29' && !BYSUBJECT && prog()) return '<div class="groups">' + PLAN().map((n, k) => { const xs = T.rows.map((r, i) => [r, i]).filter(x => planOf(x[0]) === k); return xs.length ? box(n, xs) : ''; }).join('') + '</div>';
    return '<div class="groups">' + GROUPS().map(([n, re, e]) => {
      const xs = T.rows.map((r, i) => [r, i]).filter(x => !used.has(x[1]) && re.test(x[0].s)); xs.forEach(x => used.add(x[1])); if (!xs.length) return '';
      const a = calc(xs.map(x => x[0]), S.y, 9, 1); return '<section><h3>' + L(n, e) + (a.pts ? '<small>' + L('Snitt ', 'Average ') + '<b>' + num(a.avg) + '</b></small>' : '') + '</h3><ul class="rows5">' + xs.map(x => row(x[0], x[1])).join('') + '</ul></section>';
    }).join('') + '</div>';
  }
  // 28 and 29: what your number would have reached in every programme in the list under the calculator. data-took has last autumn's limits, 0 where everyone got in.
  function mine() {
    if (d < 28 || !D) return;
    const c = ready() ? now() : null, mv = c && c.pts ? c.total : 0, say = document.querySelector('.yours'); if (say) say.textContent = mv ? L('Med ' + num(mv) + ' ser det ut så här, om du är behörig.', 'With ' + num(mv) + ' it looks like this, if you have passed the courses they require.') : '';
    document.querySelectorAll('[data-took]').forEach(a => {
      const t = a.dataset.took.split(',').map(Number), n = t.filter(x => x <= mv).length, gap = Math.min(...t) - mv; let e = a.querySelector('em'); if (!mv) { if (e) e.remove(); return; }
      if (!e) { e = document.createElement('em'); a.append(e); }
      e.className = n === t.length ? 'all' : n ? 'some' : gap <= 1 ? 'near' : 'far';
      e.textContent = !n ? num(gap) + L(' till', ' to go') : t.length === 1 ? L('du når den', 'you reach it') : n === t.length ? L('du når alla ', 'you reach all ') + n : L('du når ', 'you reach ') + n + L(' av ', ' of ') + t.length;
    });
  }
  // Your number in the header, on every page, once there is a grade. Not at /design, where the circles are.
  function badge() {
    const c = !TRY && D && ready() ? now() : null, old = document.querySelector('header .my'); if (!c || !c.pts) { if (old) old.remove(); return; }
    const a = old || document.createElement('a'), en = document.documentElement.lang !== 'sv'; a.className = 'my'; a.href = en ? '/en' : '/';
    a.innerHTML = '<span>' + L('Ditt meritvärde', 'Your meritvärde') + '</span> <b>' + num(c.total) + '</b>'; if (!old) document.querySelector('header .lang').before(a);
  }
  function draw(focus) {
    if (TRY || d === '4') document.querySelector('link[rel=icon]').href = document.querySelector('.mark img').src = d === '4' ? '/icon-v4.svg' : '/icon.svg';
    if (TRY) document.getElementById('dots').innerHTML = Object.keys(DESIGNS).map(k => '<button type="button" data-design="' + k + '" aria-pressed="' + (d === k) + '" aria-label="Design ' + k + ': ' + DESIGNS[k] + '" title="' + DESIGNS[k] + '">' + k + '</button>').join('');
    dress(); if (!D) return;
    const a = document.activeElement, key = !focus && a && app.contains(a) && [...a.attributes].find(x => x.name.startsWith('data-'));
    app.querySelectorAll('[data-fold]').forEach(x => { S[x.dataset.fold] = x.open ? 1 : 0; }); // keep what is unfolded
    app.innerHTML = { 4: d4, 5: d5, 7: d7, 22: d5, 25: d5, 26: d5, 27: d5, 28: d5, 29: d5 }[d](); mine(); badge();
    const f = focus ? app.querySelector(focus) : key && [...app.querySelectorAll('[' + key.name + ']')].find(x => x.getAttribute(key.name) === key.value); if (f) f.focus({ preventScroll: !focus });
  }
  const save = () => put(KEY, JSON.stringify(S)), done = focus => { save(); draw(focus); };
  // The browser's back button: every answered question is a step back to, with the question open again and your answer marked.
  function step(change) { history.replaceState({ ...history.state, q: asking() }, ''); change(); S.ed = -1; history.pushState({ p: (history.state || {}).p, q: asking() }, ''); done(); }
  window.addEventListener('popstate', e => {
    if (!D || !e.state || e.state.q == null || e.state.q === asking()) return; S.ask = e.state.q; S.ed = -1; done();
    if (app.getBoundingClientRect().top < 0) app.scrollIntoView({ block: 'start' });
  });
  function addCourse(n, p) { // Gy25: one grade covers the whole subject, so more of a subject is more points in its row
    const T = st(), all = D.gy[S.y].add.concat(LEVELS[S.y].map(x => x[0]), LANGS[S.y]), s = all.find(x => x.toLowerCase() === n.toLowerCase() || sub(x).toLowerCase() === n.toLowerCase()) || n, r = S.y === '25' && T.rows.find(x => x.s === s);
    if (r) r.p += p; else T.rows.push({ s, p, g: '' });
  }
  function added(name, e) { // the box stays where it is on the screen. The search field gets the focus back only after Enter in it: on a phone it opens the keyboard
    const at = () => app.querySelector('.add5').getBoundingClientRect().top, was = at(), typed = !e.isTrusted; if (!typed) document.activeElement.blur();
    S.added = name; done(typed ? '[data-more]' : null); delete S.added; save(); window.scrollBy({ top: at() - was, behavior: 'instant' });
  }
  function setTo(r, g) { r.g = g; if (g !== 'F') { delete r.e; delete r.f; } }
  function setGrade(i, g, viaKey) {
    const r = st().rows[i]; if (!r) return; setTo(r, r.g === g && !viaKey ? '' : g); if (canSplit(r)) S.fo = i;
    done(viaKey ? '[data-g="' + Math.min(i + 1, st().rows.length - 1) + ':' + g + '"]' : null); // typing a letter goes on to the next row
  }
  document.addEventListener('click', e => { // 29: "Clear everything" in the answer to "Do you save the grades?"
    const b = e.target.closest('[data-wipe]'); if (!b) return;
    S = fresh(); save(); draw(); b.nextElementSibling.textContent = L('Klart, allt är borta.', 'Done, everything is gone.');
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('button, a'); if (!b) return; const q = b.dataset, T = st();
    if (q.design) { d = q.design; put(DKEY, d); draw(); window.scrollTo(0, 0); return; }
    if (!D || !app.contains(b)) return;
    if (q.y) step(() => { S.y = q.y; S.yset = 1; S.ask = ''; });
    else if (q.pb) step(() => { if (T.prog !== q.pb) { T.prog = q.pb; T.inr = ''; fillRows(); } S.ask = ''; });
    else if (q.ib) step(() => { if (T.inr !== q.ib) { T.inr = q.ib; fillRows(); } S.ask = ''; });
    else if (q.ask) step(() => { S.ask = asking() === q.ask ? '' : q.ask; });
    else if (q.nd) { S.nd = +q.nd; done(); }
    else if (q.ed) { S.ed = S.ed === +q.ed ? -1 : +q.ed; done(); }
    else if (q.setp) { const [i, v] = q.setp.split(':'); T.rows[+i].p = +v; if (T.rows[+i].f >= +v) delete T.rows[+i].f; done(); }
    else if (q.setl) { const i = q.setl.indexOf(':'); T.rows[+q.setl.slice(0, i)].s = q.setl.slice(i + 1); done(); }
    else if (q.setr) { const [k, v] = q.setr.split(':'); T[k] = +v; done(); }
    else if (q.was) { const [i, g] = q.was.split(':'), r = T.rows[+i]; r.e = g; if (!r.f || r.f >= r.p) r.f = r.p > 100 ? 100 : 50; S.fo = -1; done(); }
    else if (q.fp) { const [i, v] = q.fp.split(':'); T.rows[+i].f = +v; S.fo = +i; done(); }
    else if (q.fo) { S.fo = +q.fo; done(); }
    else if (q.fill) { T.rows.forEach(r => { if (!r.g) r.g = q.fill; }); done(); }
    else if (q.lev) { const [s, p] = LEVELS[S.y][+q.lev], r = T.rows.find(x => x.s === s); if (r) r.p = Math.max(r.p, p); else T.rows.push({ s, p, g: '' }); added(both(LEVELS[S.y][+q.lev][2]), e); }
    else if (q.addc) { addCourse(q.addc, 100); added(both(q.addc), e); }
    else if (q.g) { const [i, g] = q.g.split(':'); setGrade(+i, g); }
    else if (q.x) { T.rows.splice(+q.x, 1); S.ed = -1; done(); }
    else if ('clear' in q) { app.innerHTML = ''; S = fresh(); done(); window.scrollTo(0, 0); }
  });
  document.addEventListener('input', e => { if (e.target.matches('[data-more]')) document.getElementById('sug').innerHTML = sug(e.target.value); });
  app.addEventListener('toggle', e => { if (e.target.dataset.fold) { S[e.target.dataset.fold] = e.target.open ? 1 : 0; save(); } }, true);
  document.addEventListener('submit', e => {
    if (e.target.matches('[data-addform]')) { e.preventDefault(); const b = e.target.elements.s.value.trim() && document.querySelector('#sug .chip'); if (b) b.click(); }
  });
  // Chromebook: with a course in focus, type A to F.
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !/^[a-f]$/i.test(e.key) || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || !D) return; const g = e.key.toUpperCase();
    const b = e.target.closest && e.target.closest('[data-g]'); if (b) { e.preventDefault(); setGrade(+b.dataset.g.split(':')[0], g, true); }
  });

  document.addEventListener('language', () => draw());
  draw();
  const load = f => fetch('/data/' + f + '.json').then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
  Promise.all([load('gy11'), load('gy25'), load('admissions'), load('en')]).then(r => { D = { gy: { 11: r[0], 25: r[1] }, adm: r[2], en: r[3] }; draw(); document.dispatchEvent(new Event('calculator-ready')); })
    .catch(e => { console.error(e); app.innerHTML = '<p class="hint">' + L('Räknaren gick inte att ladda. Kontrollera nätet och ladda om sidan.', 'The calculator could not be loaded. Check your connection and reload the page.') + '</p>'; });
})();
