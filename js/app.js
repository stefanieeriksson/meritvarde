// js/app.js: the calculator: what is saved, what is drawn, and what happens on a click. The rules are js/rules.js, the look is css/look.css.
// Saved in this browser only (localStorage 'meritvarde.v1'): {y: '11' or '25', 11: {...}, 25: {prog, inr, rows, ma, sp}}.
(function () {
  'use strict';
  const { V, G, LEVELS, LANGS, same, split, calc, has, meets } = window.RULES;
  const TRUTEN = 'https://preview--vad-passar-mig.netlify.app/#familjer'; // where the last button goes; the live address when Truten is out
  const KEY = 'meritvarde.v1', app = document.getElementById('app');
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private window: works, but isn't saved */ } };
  const blank = () => ({ prog: '', inr: '', rows: [], ma: 0, sp: 0 }), fresh = () => ({ y: '11', 11: blank(), 25: blank(), fo: -1 });
  let S = fresh(), D = null;
  try { const o = JSON.parse(get(KEY)); if (o && o[11] && o[25]) S = Object.assign(fresh(), o); } catch (e) { /* unreadable: start fresh */ }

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
    T.rows = Object.keys(sum).map((k, n) => ({ s: k, p: sum[k], g: '', k: n < common ? 0 : p.s[k] ? 1 : 2, ...(old[k] && { g: old[k].g, e: old[k].e, f: old[k].f, m: old[k].m }) }));
    if (T.most) most(T.most); // another programme: its courses get the most common grade too
  }

  /* ---------- the results ---------- */
  const YEARS = () => [['11', L('Hösten 2024 eller tidigare', 'Autumn 2024 or earlier'), L('Du har kursbetyg (Gy11)', 'You have course grades (Gy11)')], ['25', L('Hösten 2025 eller senare', 'Autumn 2025 or later'), L('Du har ämnesbetyg (Gy25)', 'You have subject grades (Gy25)')]];
  const grades = (r, i) => '<div class="g" role="group" aria-label="' + L('Betyg i ', 'Grade in ') + E(r.s) + '">' + G.map(g => '<button type="button" data-g="' + i + ':' + g + '" aria-pressed="' + (r.g === g) + '"><b>' + g + '</b><small>' + dot(V[g]) + '</small></button>').join('') + '</div>';
  function note() {
    const p = prog(); if (!p) return '';
    const t = (p.part ? L('Här är kurserna som alla på programmet läser. Lägg till resten själv. ', 'These are the courses everyone in the program takes. Add the rest yourself. ') : '') + (p.voc ? (S.y === '11' ? L('Ta bort kurser du inte har läst. Började du 2022 eller tidigare gäller det ofta Engelska 6, Svenska 2 och Svenska 3.', 'Remove courses you have not taken. If you started in 2022 or earlier, that is often Engelska 6, Svenska 2 and Svenska 3.') : L('Har du valt bort svenska eller engelska? Ändra poängen på ämnet.', 'Have you opted out of Swedish or English? Change the points for the subject.')) : '');
    return t ? '<p class="hint">' + t + '</p>' : '';
  }
  const parts = c => '<dl class="parts"><div><dt>' + L('Jämförelsetal', 'Grade average') + '</dt><dd>' + num(c.avg) + '</dd></div><div><dt>' + L('Meritpoäng', 'Merit points') + '</dt><dd>+' + num(c.merit, 1) + '</dd></div></dl>';
  // What the grades would have meant last autumn. P rows: [name, school, town, lowest merit rating (0 = every eligible applicant), which of D.adm.need it asks for].
  // Every programme gets its own number, since the courses it requires give no merit points there. When we don't know what it requires, it gets the big number.
  function chances(c) {
    const T = st(), h = has(T.rows, S.y, /^(NA|TE)$/.test(T.prog)), own = {}, needs = D.adm.need.map(x => { const m = meets(x, h, S.y), k = m.ma + '' + m.sp; m.mv = m.known || m.sp ? own[k] = own[k] || calc(T.rows, S.y, m.ma, m.sp).total : c.total; return m; });
    return D.adm.p.map(x => ({ x, m: needs[x[4]], gap: x[3] - needs[x[4]].mv }));
  }
  const mixed = by => { const seen = new Set(); return o => { const k = by(o); if (k.some(v => seen.has(v))) return false; k.forEach(v => seen.add(v)); return true; }; }; // examples of different kinds, from different schools
  const kind = o => [o.x[0].toLowerCase().split(/[ ,-]/)[0], o.x[1]];
  const place = x => E(x[1]) + (x[2] && x[2] !== 'Distans' ? (x[1].includes(x[2]) ? '' : ', ' + E(x[2])) : x[2] ? L(', distans', ', distance') : '');
  function mean(c) {
    if (!c.pts) return ''; const all = chances(c), made = all.filter(o => o.gap <= 0), can = made.filter(o => o.m.known && !o.m.miss.length), blank = made.filter(o => !o.m.known).length;
    const hard = xs => xs.filter(o => o.x[3] && !o.m.more).sort((a, b) => b.x[3] - a.x[3]), under = hard(can).filter(mixed(kind)).slice(0, 3), one = hard(made.filter(o => o.m.known && o.m.miss.length === 1)).filter(mixed(kind)).slice(0, 3);
    const over = all.filter(o => o.gap > 0 && o.m.known && !o.m.miss.length && !o.m.more).sort((a, b) => a.gap - b.gap).slice(0, 1);
    const lacks = o => { const n = o.m.miss[0]; return '<small class="lack">' + (/^[CD] i /.test(n) ? L('Kräver minst ' + n, 'Requires at least ' + n.replace(' i ', ' in ')) : L('Saknar ', 'Missing ') + both(n)) + '</small>'; };
    const li = (o, how) => '<li' + (how ? ' class="' + how + '"' : '') + '><span><b>' + soft(o.x[0]) + '</b><small>' + place(o.x) + '</small>' + (how === 'one' ? lacks(o) : '') + '</span><em>' + (how === 'over' ? num(o.gap) + L(' till', ' more') : num(o.x[3])) + '</em></li>', list = (n, xs, how) => xs.length ? '<h3>' + n + '</h3><ul>' + xs.map(o => li(o, how)).join('') + '</ul>' : '';
    return '<section class="mean"><h2>' + L('Vad siffran räcker till', 'Where you would have been accepted') + '</h2><p class="got"><b>' + int(made.length) + L(' av ', ' of ') + int(all.length) + '</b> ' + L('program hade släppt in dig på betygen förra hösten.', 'university programs would have accepted your grades last autumn.') + '</p>' +
      '<p class="have">' + L('Du har kurserna till <b>' + int(can.length) + '</b> av dem.', 'You meet the course requirements for <b>' + int(can.length) + '</b> of them.') + '</p><p class="hint">' + (blank ? L('För ' + blank + ' kan vi inte säga säkert. ', 'For ' + blank + ' we can\'t tell for certain. ') : '') + L('Kolla mot antagning.se innan du söker, för kraven kan ändras.', 'Check with antagning.se before you apply, since requirements can change. Program names are in Swedish, as they are there.') + '</p>' +
      list(L('Några du hade klarat', 'Programs that would have accepted you'), under) + list(L('En kurs ifrån', 'One course away'), one, 'one') + list(L('Precis utom räckhåll', 'Just out of reach'), over, 'over') + '</section>';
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
    return '<section class="lift"><h2>' + L('Det här lyfter mest', 'The best ways to raise your merit rating') + '</h2><ul>' + xs.map(x => '<li><span>' + E(x[0]) + '</span><em>+' + num(x[1]) + '</em></li>').join('') + '</ul></section>';
  }
  // Truten is only shown at /truten until it is out (js/pages.js adds the line in the footer).
  const truten = () => location.pathname.replace(/\/$/, '') !== '/truten' ? '' : '<section class="truten"><h2>' + L('Vet du inte vad du vill bli?', 'Not sure what you want to be?') + '</h2><p>' + L('I Truten kan du prova en dag på jobbet i olika yrken, och se vilka utbildningar som leder dit.', 'In Truten you can try a day at work in different jobs, and see which programs lead there.') + '</p><a href="' + TRUTEN + '">' + L('Öppna Truten', 'Open Truten') + '</a></section>';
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
    const done1 = [set && ['y', L('Började', 'Started'), S.y === '11' ? L('2024 eller tidigare', '2024 or earlier') : L('2025 eller senare', '2025 or later')], p && ['prog', L('Program', 'Program'), p.n], p && p.inr && T.inr && ['inr', L('Inriktning', 'Specialization'), T.inr]].filter(Boolean);
    let h = done1.length ? '<div class="chosen">' + done1.map(x => '<button type="button" data-ask="' + x[0] + '" aria-expanded="' + (ask === x[0]) + '"><small>' + x[1] + '</small><b>' + E(x[2]) + '</b><span>' + L('Ändra', 'Change') + '</span></button>').join('') + '</div>' : '';
    const list = (xs, key, cur) => '<div class="chips">' + xs.map(x => chip('data-' + key + '="' + E(x[0]) + '"', cur === x[0], x[1], x[1])).join('') + '</div>';
    if (ask === 'y') h += '<section class="panel q"><h2>' + L('När började du gymnasiet?', 'When did you start gymnasium (upper secondary school)?') + '</h2><div class="year">' + YEARS().map(x => '<button type="button" data-y="' + x[0] + '" aria-pressed="' + !!(set && S.y === x[0]) + '"><b>' + x[1] + '</b><small>' + x[2] + '</small></button>').join('') + '</div></section>';
    if (ask === 'prog') { const P = D.gy[S.y].programs; h += '<section class="panel q"><h2>' + L('Vilket program går du?', 'Which gymnasium program are you in?') + '</h2><h3>' + L('Högskoleförberedande', 'Preparing for university') + '</h3>' + list(P.filter(x => !x.voc).map(x => [x.id, x.n]), 'pb', T.prog) + '<h3>' + L('Yrkesprogram', 'Vocational') + '</h3>' + list(P.filter(x => x.voc && !x.old).map(x => [x.id, x.n]), 'pb', T.prog) + '</section>'; }
    if (ask === 'inr') h += '<section class="panel q"><h2>' + L('Vilken inriktning?', 'Which specialization?') + '</h2>' + list(p.inr.map(x => [x.n, x.n]), 'ib', T.inr) + '</section>';
    return h;
  }
  function more(r, i) { // what opens under a course: language level, points, remove
    const P = [50, 100, 150, 200, 300, 400].concat(r.p).filter((x, n, a) => a.indexOf(x) === n).sort((a, b) => a - b);
    return '<div class="more">' + (LANGS[S.y].includes(r.s) ? '<p>' + L('Vilket steg läser du?', 'Which level are you taking?') + '</p><div class="chips">' + LANGS[S.y].map(x => chip('data-setl="' + i + ':' + E(x) + '"', x === r.s, x.replace('Moderna språk – ', ''), x)).join('') + '</div>' : '') + '<p>' + L('Hur många poäng?', 'How many points?') + '</p><div class="chips">' + P.map(x => chip('data-setp="' + i + ':' + x + '"', x === r.p, x)).join('') + '<button type="button" class="rm" data-x="' + i + '">' + (S.y === '11' ? L('Ta bort kursen', 'Remove course') : L('Ta bort ämnet', 'Remove subject')) + '</button></div></div>';
  }
  // Gy25: an F on the highest level counts for that level only. Asks what was passed before, then folds into one line.
  const canSplit = r => S.y === '25' && r.g === 'F' && r.p > 50;
  function before(r, i) {
    if (!canSplit(r)) return ''; const f = r.f || (r.p > 100 ? 100 : 50);
    if (r.e && S.fo !== i) return '<p class="split">' + (r.e === '-' ? L('F på alla ' + r.p + ' poäng', 'F for all ' + r.p + ' points') : L(r.e + ' på ' + (r.p - f) + ' poäng, F på ' + f, r.e + ' for ' + (r.p - f) + ' points, F for ' + f)) + ' <button type="button" class="edit" data-fo="' + i + '" aria-label="' + L('Ändra F i ', 'Change the F in ') + E(r.s) + '">' + L('Ändra', 'Change') + '</button></p>';
    const P = [50, 100, 150, 200].filter(x => x < r.p);
    return '<div class="more was"><p>' + L('Vad hade du för betyg på nivån innan?', 'What grade did you have on the level before?') + '</p><div class="chips">' + ['A', 'B', 'C', 'D', 'E'].map(g => chip('data-was="' + i + ':' + g + '"', r.e === g, g)).join('') + chip('data-was="' + i + ':-"', r.e === '-', L('Inget godkänt', 'Not passed')) + '</div><p class="hint">' + L('Det betyget gäller fortfarande. F räknas bara för nivån du fick det på.', 'That grade still counts. The F only counts for the level you got it on.') + '</p>' +
      (P.length > 1 ? '<p>' + L('Hur många poäng är nivån med F?', 'How many points is the level with the F?') + '</p><div class="chips">' + P.map(x => chip('data-fp="' + i + ':' + x + '"', x === f, x)).join('') + '</div>' : '') + '</div>';
  }
  const PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5l1-4L16 5l3 3L8.5 18.5zM13.5 7.5l3 3"/></svg>';
  const isOpen = i => S.ed === i, edit = (r, i) => '<button type="button" class="edit" data-ed="' + i + '" aria-expanded="' + isOpen(i) + '" aria-label="' + L('Ändra ', 'Change ') + E(r.s) + ', ' + pt(r.p) + '">' + PEN + '</button>';
  const fold = (key, title, inner) => '<details class="panel fold" data-fold="' + key + '"' + (S[key] ? ' open' : '') + '><summary>' + title + '</summary>' + inner + '</details>';
  // What is left to do: a pill for courses that are missing (or too many) and one for grades not set. When nothing is left, one green pill.
  const missing = () => prog().total - st().rows.reduce((x, r) => x + r.p, 0);
  function pill() {
    const n = missing(), g = st().rows.reduce((x, r) => x + (r.g ? 0 : r.p), 0), one = (c, t) => '<span class="pts ' + c + '">' + t + '</span>', pts = x => int(x) + L(' poäng', ' points');
    return '<div class="todo">' + ((n > 0 ? one('less', L('Kurser saknas: ' + pts(n), 'Add ' + int(n) + ' more points of courses')) : n ? one('over', L('Kurser för mycket: ', 'Too many courses: ') + pts(-n)) : '') + (g ? one('less', L('Betyg saknas: ', 'Grades missing: ') + pts(g)) : '') || one('all', L('Alla kurser och betyg är med', 'All courses and grades are in'))) + '</div>';
  }
  function addBox() {
    const whole = L('Programmet är på ', 'The program is ') + int(prog().total) + L(' poäng. ', ' points. ') + (missing() < 0 ? L('Kurser utöver det räknas bara om de krävs eller ger meritpoäng, så ta bort de andra. ', 'Courses on top of that only count if they are required or give merit points, so remove the others. ') : '');
    return '<section class="panel add5"><h2>' + L('Har du läst något mer?', 'Have you taken any extra courses?') + '</h2>' + pill() + '<p class="hint">' + whole + L('De här kan ge meritpoäng. Sök efter andra ', 'These can give merit points. Search for other ') + words() + '.</p><form data-addform><input name="s" data-more="1" aria-label="' + L('Sök ', 'Search ') + word() + '" placeholder="' + L('Sök ', 'Search ') + word() + '" autocomplete="off"></form><p class="added" role="status">' + (S.added ? E(S.added) + L(' finns nu i listan ovanför. Fyll i betyget där.', ' is in the list above now. Fill in the grade there.') : '') + '</p><div class="chips" id="sug">' + sug('') + '</div></section>';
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
      return '<div class="need"><p>' + (what ? (plain.total === c.total ? '<b>' + L('Samma siffra', 'The same merit rating') + '</b>' : '<b>' + num(c.total) + L(' i stället för ', ' instead of ') + num(plain.total) + '</b>') + L(' när utbildningen kräver ', ' when the program requires ') + E(what) + '.'
        : '<b>' + L('Kräver utbildningen du vill till matte eller språk?', 'Does the program you want require math or languages?') + '</b> ' + L('Då ger de kurserna inga meritpoäng dit, och din siffra blir lägre.', 'Then those courses give no merit points there, and your merit rating is lower.')) + ' ' + btn + '</p></div>';
    }
    const J = [L('Inget av det här', 'None of these'), L('Sjuksköterska, fysioterapeut', 'Nurse, physiotherapist'), L('Civilekonom, högskoleingenjör', 'Business (civilekonom), engineer (3 years)'), L('Civilingenjör, läkare', 'Engineer (5 years), doctor')];
    return '<div class="need open"><h3>' + L('Vad vill du läsa?', 'What do you want to study?') + '</h3><div class="chips">' + (can.ma ? J : []).map((x, k) => '<button type="button" class="chip" data-setr="ma:' + k + '" aria-pressed="' + (T.ma === k) + '">' + x + '<small>' + (k ? L('kräver ', 'requires ') + E(both(M[k])) : L('ingen särskild matte', 'no special math')) + '</small></button>').join('') + '</div>' +
      (can.sp ? '<div class="chips"><button type="button" class="chip" data-setr="sp:' + (T.sp ? 0 : 1) + '" aria-pressed="' + !!T.sp + '">' + (can.ma ? L('Kräver språk också', 'Requires a language too') : L('Kräver språk', 'Requires a language')) + '<small>' + E(both(sp)) + '</small></button></div>' : '') + '<p class="hint">' + L('Så brukar det se ut. Står det något annat på utbildningens sida är det det som gäller.', 'This is how it usually is. If the program\'s own page says something else, go by that.') + '</p><button type="button" class="done" data-nd="0">' + L('Klar', 'Done') + '</button></div>';
  }
  const workBox = c => c.pts ? fold('work', L('Visa uträkningen', 'Show the calculation'), '<table><tbody>' + split(st().rows, S.y).filter(r => r.g).map(r => '<tr><td>' + E(r.s) + (r.last ? L(', nivån med F', ', the level with the F') : '') + '</td><td>' + num(V[r.g], 1) + ' × ' + r.p + '</td><td>' + int(V[r.g] * r.p) + '</td></tr>').join('') + '</tbody><tfoot><tr><td colspan="2">' + L('Summan av allt', 'Everything added up') + '</td><td>' + int(c.sum) + '</td></tr><tr><td colspan="2">' + L('Delat med ', 'Divided by ') + int(c.pts) + L(' poäng', ' points') + '</td><td>' + num(c.avg) + '</td></tr><tr><td colspan="2">' + L('Meritpoäng', 'Merit points') + '</td><td>+' + num(c.merit, 1) + '</td></tr><tr><td colspan="2">' + L('Ditt meritvärde', 'Your meritvärde') + '</td><td>' + num(c.total) + '</td></tr></tfoot></table>') : '';
// The most common grade goes on every course in one click (r.m), and the student changes the ones that differ. A grade set by hand is never touched.
  const mostBox = () => '<ul class="rows5 most"><li><div class="nm"><b>' + L('I de flesta ' + words() + ' har jag', 'In most ' + words() + ' I have') + '</b></div><div class="g" role="group" aria-label="' + L('Vanligaste betyget', 'Most common grade') + '">' + G.map(g => '<button type="button" data-most="' + g + '" aria-pressed="' + (st().most === g) + '"><b>' + g + '</b></button>').join('') + '</div></li></ul>';
  function most(g) { const T = st(); T.most = g; T.rows.forEach(r => { if (!r.g || r.m) { r.g = g; r.m = 1; delete r.e; delete r.f; } }); }
  const BIN = .25, LO = 10, HI = 22.5;
  function land(mv) {
    const n = Math.round((HI - LO) / BIN), bins = Array(n).fill(0); D.adm.p.forEach(x => { if (x[3]) bins[Math.max(0, Math.min(n - 1, Math.floor((x[3] - LO) / BIN)))]++; });
    const top = Math.max(...bins), W = 1000, H = 260, w = W / n, x = Math.max(0, Math.min(W, (mv - LO) / (HI - LO) * W));
    const path = 'M0 ' + H + bins.map((b, i) => 'V' + (H - b / top * (H - 10)).toFixed(1) + 'H' + ((i + 1) * w).toFixed(1)).join('') + 'V' + H + 'Z';
    return '<figure class="land"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + L('Hur många program som hade varje antagningspoäng förra hösten', 'How many programs had each admission score last autumn') + '"><defs><clipPath id="me"><rect x="0" y="0" width="' + x.toFixed(1) + '" height="' + H + '"/></clipPath></defs><path class="all" d="' + path + '"/><path class="mine" clip-path="url(#me)" d="' + path + '"/></svg>' + (mv ? '<i style="left:' + (x / W * 100).toFixed(2) + '%;--x:' + (x / W * 100).toFixed(1) + '%" data-n="' + num(mv) + '"></i>' : '') + '<div class="axis">' + [10, 12.5, 15, 17.5, 20, 22.5].map(v => '<span style="left:' + (v - LO) / (HI - LO) * 100 + '%">' + dot(v) + '</span>').join('') + '</div></figure>';
  }
  function top(c, on, ok) { // the number beside the landscape
    return '<section class="panel top5"><div><h2>' + L('Ditt meritvärde', 'Your meritvärde') + '</h2>' + (on ? '<b class="big">' + num(c.total) + '</b>' + parts(c) + pill() : '<p class="wait">' + (ok ? L('Fyll i ett betyg, så dyker siffran upp här.', 'Fill in a grade and the number appears here.') : L('Svara på frågorna ovanför, så börjar vi räkna.', 'Answer the questions above and we start counting.')) + '</p>') + '</div><div>' + land(on ? c.total : 0) + '<p class="hint">' + (on ? ({ jungle: L('Grönt', 'Green'), norrsken: L('Grönt', 'Green'), tacos: L('Grönt', 'Green'), havet: L('Rosa', 'Pink'), pappersarbete: 'Orange', gti: L('Grönt', 'Green') }[document.documentElement.dataset.skin] || L('Blått', 'Blue')) + L(' är program du hade kommit in på förra hösten, om du är behörig.', ' programs would have accepted you last autumn, if you have passed the required courses.') : L('Så höga betyg krävdes förra hösten. Ju högre stapel, desto fler program.', 'The grades it took last autumn. The taller the bar, the more programs.')) + '</p></div>' + (on ? need(c) : '') + '</section>';
  }

  /* ---------- your grades ---------- */
  function view() {
    const T = st(), ok = ready(), c = now(), on = ok && c.pts;
    if (!ok) return choose() + top(c, false, false);
    return choose() + top(c, on, true) + '<div class="cols"><div><h2>' + L('Dina betyg', 'Your grades') + '</h2>' + note() + mostBox() + grouped(T) + addBox() + workBox(c) + saved() + '</div><aside>' + after(c) + '</aside></div>';
  }

  const soft = n => E(n).replace(/(\S)program/g, '$1&shy;program'); // long names break before "programmet"
  const row = (r, i) => '<li' + (isOpen(i) ? ' class="open"' : '') + '><div class="nm"><b>' + E(r.s) + '</b><small>' + (sub(r.s) ? E(sub(r.s)) + ', ' : '') + pt(r.p) + '</small></div>' + grades(r, i) + edit(r, i) + before(r, i) + (isOpen(i) ? more(r, i) : '') + '</li>';

  // The groups at /subject: [Swedish, which subjects, English]
  const AREAS = [['Språk', /engelska|svenska|språk|modersmål|kinesiska|latin|retorik|skrivande|litteratur/i, 'Languages'], ['Matte', /^matematik/i, 'Math'], ['Natur och teknik', /biologi|\bfysik|kemi|naturkunskap|naturvet|teknik|programmering|bioteknik|cad|konstruktion|webb|artificiell|energi/i, 'Science and technology'],
    ['Samhälle och ekonomi', /historia|samhäll|religion|geografi|filosofi|psykologi|sociologi|juridik|rätten|ekonomi|entrepren|ledarskap|politik|internationell|marknad|redovisning/i, 'Society and business'], ['Övrigt', /./, 'Other']];
  /* ---------- drawing and events ---------- */
  document.addEventListener('page', () => { mine(); badge(); });
  // The groups are those on the school's study plan. A row's k is set by fillRows; a course the student has added has none and comes last. At /subject the groups are by subject.
  const PLAN = () => [L('Gymnasiegemensamma ämnen', 'Courses everyone takes'), L('Programgemensamma ämnen', 'Program courses'), L('Inriktning', 'Specialization'), L('Fördjupning och individuellt val', 'Specialization and electives')], BYSUBJECT = /^\/subject\/?$/.test(location.pathname);
  function planOf(r) {
    if (r.k != null) return r.k; const p = prog(), k = p ? Object.keys(p.s).indexOf(r.s) : -1, i = p && (p.inr || []).find(x => x.n === st().inr);
    return k >= 0 ? (k < shared(p) ? 0 : 1) : i && i.s[r.s] ? 2 : 3;
  }
  function grouped(T) {
    const used = new Set(), box = (n, xs) => '<section><h3>' + n + '</h3><ul class="rows5">' + xs.map(x => row(x[0], x[1])).join('') + '</ul></section>';
    if (!BYSUBJECT) return '<div class="groups">' + PLAN().map((n, k) => { const xs = T.rows.map((r, i) => [r, i]).filter(x => planOf(x[0]) === k); return xs.length ? box(n, xs) : ''; }).join('') + '</div>';
    return '<div class="groups">' + AREAS.map(([n, re, e]) => { const xs = T.rows.map((r, i) => [r, i]).filter(x => !used.has(x[1]) && re.test(x[0].s)); xs.forEach(x => used.add(x[1])); return xs.length ? box(L(n, e), xs) : ''; }).join('') + '</div>';
  }
  // What your number would have reached in every programme in the list under the calculator. data-took has last autumn's limits, 0 where everyone got in; data-ma the maths it requires, which gives no merit points there.
  function mine() {
    if (!D) return;
    const c = ready() ? now() : null, mv = c && c.pts ? c.total : 0, say = document.querySelector('.yours'); if (say) say.textContent = mv ? L('Med dina betyg ser det ut så här, om du är behörig.', 'With your grades it looks like this, if you have passed the courses they require.') : '';
    const w = document.querySelector('.where[data-ma]'); if (w) { w.dataset.prog = st().prog + '/' + st().inr; w.dataset.own = mv ? calc(st().rows, S.y, +w.dataset.ma, 0).total : ''; w.dispatchEvent(new Event('own', { bubbles: true })); } // the map on a programme page: js/where.js
    document.querySelectorAll('a[data-took]').forEach(a => {
      const own = mv ? calc(st().rows, S.y, +a.dataset.ma, 0).total : 0, t = a.dataset.took.split(',').map(Number), n = t.filter(x => x <= own).length, gap = Math.min(...t) - own; let e = a.querySelector('em'); if (!mv) { if (e) e.remove(); return; }
      if (!e) { e = document.createElement('em'); a.append(e); }
      e.className = n === t.length ? 'all' : n ? 'some' : gap <= 1 ? 'near' : 'far';
      e.textContent = !n ? num(gap) + L(' till', ' to go') : t.length === 1 ? L('du når den', 'you reach it') : n === t.length ? L('du når alla ', 'you reach all ') + n : L('du når ', 'you reach ') + n + L(' av ', ' of ') + t.length;
    });
  }
  // Your number in the header, on every page, once there is a grade.
  function badge() {
    const c = D && ready() ? now() : null, old = document.querySelector('header .my'); if (!c || !c.pts) { if (old) old.remove(); return; }
    const a = old || document.createElement('a'), en = document.documentElement.lang !== 'sv'; a.className = 'my'; a.href = en ? '/en' : '/';
    a.innerHTML = '<span>' + L('Ditt meritvärde', 'Your meritvärde') + '</span> <b>' + num(c.total) + '</b>'; if (!old) document.querySelector('header .lang').before(a);
  }
  function draw(focus) {
    if (!D) return;
    const a = document.activeElement, key = !focus && a && app.contains(a) && [...a.attributes].find(x => x.name.startsWith('data-'));
    app.querySelectorAll('[data-fold]').forEach(x => { S[x.dataset.fold] = x.open ? 1 : 0; }); // keep what is unfolded
    app.innerHTML = view(); mine(); badge();
    const f = focus ? app.querySelector(focus) : key && [...app.querySelectorAll('[' + key.name + ']')].find(x => x.getAttribute(key.name) === key.value); if (f) f.focus({ preventScroll: !focus });
  }
  const save = () => put(KEY, JSON.stringify(S)), done = focus => { save(); draw(focus); progress(); };
  // For the statistics (js/track.js): which programme, and that grades are set, never which grades.
  const which = () => { const p = prog(); return { system: S.y === '11' ? 'Gy11' : 'Gy25', programme: p ? p.n : '', orientation: st().inr }; }, set = () => { const r = st().rows, n = r.filter(x => x.g).length; return !n ? 0 : n < r.length ? 1 : 2; };
  let far = null, filled = false; // how far: no grades, some, all
  function progress() { const f = set(), was = far; far = f; if (was === null || f <= was) return; if (!was) window.track('grades_started', which()); if (f === 2) window.track('grades_done', { ...which(), courses: st().rows.length, filled }); }
  // The browser's back button: every answered question is a step back to, with the question open again and your answer marked.
  function step(change) { filled = false; history.replaceState({ ...history.state, q: asking() }, ''); change(); S.ed = -1; history.pushState({ p: (history.state || {}).p, q: asking() }, ''); done(); }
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
  function setTo(r, g) { r.g = g; delete r.m; if (g !== 'F') { delete r.e; delete r.f; } }
  function setGrade(i, g, viaKey) {
    const r = st().rows[i]; if (!r) return; setTo(r, r.g === g && !viaKey ? '' : g); if (canSplit(r)) S.fo = i;
    done(viaKey ? '[data-g="' + Math.min(i + 1, st().rows.length - 1) + ':' + g + '"]' : null); // typing a letter goes on to the next row
  }
  document.addEventListener('click', e => { // "Clear everything" in the answer to "Do you save the grades?"
    const b = e.target.closest('[data-wipe]'); if (!b) return;
    S = fresh(); far = 0; save(); draw(); window.track('cleared'); b.nextElementSibling.textContent = L('Klart, allt är borta.', 'Done, everything is gone.');
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('button, a'); if (!b) return; const q = b.dataset, T = st();
    if (!D || !app.contains(b)) return;
    if (q.y) step(() => { S.y = q.y; S.yset = 1; S.ask = ''; far = set(); window.track('year_picked', { system: which().system }); });
    else if (q.pb) step(() => { if (T.prog !== q.pb) { T.prog = q.pb; T.inr = ''; fillRows(); far = set(); } S.ask = ''; window.track('programme_picked', which()); });
    else if (q.ib) step(() => { if (T.inr !== q.ib) { T.inr = q.ib; fillRows(); far = set(); } S.ask = ''; window.track('orientation_picked', which()); });
    else if (q.ask) step(() => { S.ask = asking() === q.ask ? '' : q.ask; });
    else if (q.nd) { S.nd = +q.nd; done(); if (S.nd) window.track('requirement_opened', which()); }
    else if (q.ed) { S.ed = S.ed === +q.ed ? -1 : +q.ed; done(); }
    else if (q.setp) { const [i, v] = q.setp.split(':'); T.rows[+i].p = +v; if (T.rows[+i].f >= +v) delete T.rows[+i].f; done(); }
    else if (q.setl) { const i = q.setl.indexOf(':'); T.rows[+q.setl.slice(0, i)].s = q.setl.slice(i + 1); done(); }
    else if (q.setr) { const [k, v] = q.setr.split(':'); T[k] = +v; done(); }
    else if (q.was) { const [i, g] = q.was.split(':'), r = T.rows[+i]; r.e = g; delete r.m; if (!r.f || r.f >= r.p) r.f = r.p > 100 ? 100 : 50; S.fo = -1; done(); }
    else if (q.fp) { const [i, v] = q.fp.split(':'); T.rows[+i].f = +v; S.fo = +i; done(); }
    else if (q.fo) { S.fo = +q.fo; done(); }
    else if (q.most) { const at = () => app.querySelector('.most').getBoundingClientRect().top, was = at(); most(q.most); filled = true; done(); window.scrollBy({ top: at() - was, behavior: 'instant' }); } // the number above grows: keep the buttons under the finger
    else if (q.lev) { const [s, p] = LEVELS[S.y][+q.lev], r = T.rows.find(x => x.s === s); if (r) r.p = Math.max(r.p, p); else T.rows.push({ s, p, g: '' }); added(both(LEVELS[S.y][+q.lev][2]), e); window.track('course_added', { ...which(), course: LEVELS[S.y][+q.lev][2], how: 'suggestion' }); }
    else if (q.addc) { const known = D.gy[S.y].add.concat(LANGS[S.y], LEVELS[S.y].map(x => x[0])).includes(q.addc); window.track('course_added', { ...which(), course: known ? q.addc : '(not in our list)', how: 'search' }); addCourse(q.addc, 100); added(both(q.addc), e); }
    else if (q.g) { const [i, g] = q.g.split(':'); setGrade(+i, g); }
    else if (q.x) { T.rows.splice(+q.x, 1); S.ed = -1; done(); }
    else if ('clear' in q) { app.innerHTML = ''; S = fresh(); far = 0; done(); window.track('cleared'); window.scrollTo(0, 0); }
  });
  document.addEventListener('input', e => { if (e.target.matches('[data-more]')) document.getElementById('sug').innerHTML = sug(e.target.value); });
  app.addEventListener('click', e => { const s = e.target.closest('[data-fold] summary'); if (s && !s.parentElement.open) window.track('calculation_opened', which()); });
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
  Promise.all([load('gy11'), load('gy25'), load('admissions'), load('en')]).then(r => { D = { gy: { 11: r[0], 25: r[1] }, adm: r[2], en: r[3] }; far = ready() ? set() : 0; draw(); document.dispatchEvent(new Event('calculator-ready')); })
    .catch(e => { console.error(e); app.innerHTML = '<p class="hint">' + L('Räknaren gick inte att ladda. Kontrollera nätet och ladda om sidan.', 'The calculator could not be loaded. Check your connection and reload the page.') + '</p>'; });
})();
