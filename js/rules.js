// js/rules.js: the rules for the merit rating, with nothing about the page in them. This repo holds the original; Truten has a copy.
// Sources: högskoleförordningen bilaga 3 (Gy25), UHR's fact sheet for gymnasieexamen Gy11, antagning.se. Tests: node tools/test_rules.js
// rows: [{s: subject or course, p: points, g: 'A'-'F' or ''}]. ma: maths the programme requires (0 none, 1 = Matematik 2, 2 = 3, 3 = 4;
// Gy25: nivå 2, fortsättning nivå 1, fortsättning nivå 2). Gy25, F on the highest level but passed before: g 'F', e = the grade passed with,
// f = the points the F covers (100 if missing); the F counts for its own level only (Skolverket, antagning.se). sp: 1 when Moderna språk 3 (fortsättning nivå 1) is required.
(function (root) {
  const V = { A: 20, B: 17.5, C: 15, D: 12.5, E: 10, F: 0 };
  const MF = 'Matematik – fortsättning', MD = 'Matematik – fördjupning', LF = 'Moderna språk – fortsättning', LD = 'Moderna språk – fördjupning';
  const L25 = 'Ett språk till: Moderna språk – grund', L11 = 'Ett språk till: Moderna språk 2';
  // Everything that can give merit points: [subject, points read when you reach it, text]
  const LEVELS = {
    25: [['Engelska', 300, 'Engelska nivå 3'], ['Matematik', 200, 'Matematik nivå 2'], [MF, 100, MF + ' nivå 1'], [MF, 200, MF + ' nivå 2'], [MD, 100, MD + ' nivå 1'], ['Matematik – specialisering B', 100, 'Matematik – specialisering B'],
      ['Matematik – specialisering C', 100, 'Matematik – specialisering C'], [LF, 100, LF + ' nivå 1'], [LF, 200, LF + ' nivå 2'], [LD, 100, LD + ' nivå 1'], [L25, 100, 'Ett språk till, grund nivå 1']],
    11: ['Engelska 7', 'Matematik 2', 'Matematik 3', 'Matematik 4', 'Matematik 5', 'Matematik – specialisering', 'Moderna språk 3', 'Moderna språk 4', 'Moderna språk 5', L11].map(n => [n, 100, n])
  };
  const LANGS = { 11: [1, 2, 3, 4, 5, 6, 7].map(n => 'Moderna språk ' + n), 25: ['Moderna språk – nybörjare', 'Moderna språk – grund', LF, LD] };
  const same = (a, b) => a === b || (/^Matematik [23]$/.test(b) && a.replace(/[abc]$/, '') === b); // 2a, 2b and 2c are all Matematik 2
  const round2 = v => Math.round((v + 1e-9) * 100) / 100;
  const split = (rows, y) => rows.flatMap(r => { // an F on the highest level becomes two rows: what was passed, and the F
    const f = r.f || 100; return y === '25' && r.g === 'F' && V[r.e] && r.p > f ? [{ s: r.s, p: r.p - f, g: r.e }, { s: r.s, p: f, g: 'F', last: 1 }] : [r];
  });
  function calc(rows, y, ma, sp) {
    const on = split(rows, y).filter(r => r.g), pts = on.reduce((a, r) => a + r.p, 0), sum = on.reduce((a, r) => a + V[r.g] * r.p, 0);
    const ok = n => on.filter(r => r.g !== 'F' && same(r.s, n)).reduce((a, r) => a + r.p, 0);
    let en, m, la;
    if (y === '11') {
      const l4 = ok('Moderna språk 4'), l5 = ok('Moderna språk 5');
      en = ok('Engelska 7') ? 1 : 0;
      m = (ok('Matematik 2') && ma < 1 ? .5 : 0) + (ok('Matematik 3') && ma < 2 ? .5 : 0) + (ok('Matematik 4') && ma < 3 ? .5 : 0) + (ok('Matematik 5') ? 1 : 0) + ok('Matematik – specialisering') / 200;
      la = (ok('Moderna språk 3') && !sp ? .5 : 0) + (l4 ? 1 : 0) + (l5 ? .5 : 0) + (l4 && !l5 && ok(L11) ? .5 : 0);
    } else {
      const f = ok(MF), l = ok(LF);
      en = ok('Engelska') >= 300 ? 1 : 0;
      m = (ok('Matematik') >= 200 && ma < 1 ? .5 : 0) + (f >= 200 ? (ma < 2 ? 1 : ma < 3 ? .5 : 0) : f >= 100 && ma < 2 ? .5 : 0) + (ok(MD) >= 100 ? 1 : 0) + (ok('Matematik – specialisering B') >= 100 && ma < 3 ? .5 : 0) + (ok('Matematik – specialisering C') >= 100 ? .5 : 0);
      la = (l >= 200 ? (sp ? 1 : 1.5) : l >= 100 && !sp ? .5 : 0) + (ok(LD) >= 100 ? .5 : 0) + (ok(L25) >= 100 && l >= 200 ? .5 : 0);
    }
    m = Math.min(1.5, m); la = Math.min(1.5, la);
    const avg = pts ? round2(sum / pts) : 0, merit = Math.min(2.5, en + m + la);
    return { pts, sum, avg, en, m, la, merit, total: round2(avg + merit) };
  }
  /* ---------- entry requirements ----------
     has: how far a student has come in each subject, in Gy11's steps (.5 = the first half, 1a1). A course without a grade counts as passed, an F doesn't.
     Sources: UHRFS 2024:5 and antagning.se's tables of what Gy25's levels correspond to. c: the programme's maths is the c track (NA, TE), which only Gy25 needs told. */
  const SUB = [['Ma', /^Matematik (\d)/], ['En', /^Engelska (\d)/], ['Sv', /^Svenska.* (\d)$/], ['Bi', /^Biologi (\d)$/], ['Ke', /^Kemi (\d)$/], ['Fy', /^Fysik (\d)/], ['Nk', /^Naturkunskap (\d)/], ['Sh', /^Samhällskunskap (\d)/], ['Hi', /^Historia (\d)/], ['Id', /^Idrott och hälsa (\d)$/], ['La', /^Moderna språk (\d)$/]];
  const HALF = { Fy: ['1b1', '1b2'], Nk: ['1a1', '1a2'], Sh: ['1a1', '1a2'], Hi: ['1a1', '1a2'] };
  const P25 = { Biologi: 'Bi', Kemi: 'Ke', Naturkunskap: 'Nk', Samhällskunskap: 'Sh', Historia: 'Hi', 'Idrott och hälsa': 'Id' };
  function has(rows, y, c) {
    const h = { Ma: 0, En: 0, Sv: 0, Bi: 0, Ke: 0, Fy: 0, Nk: 0, Sh: 0, Hi: 0, Id: 0, La: 0, c: false, sv: '' }, up = (k, n) => { h[k] = Math.max(h[k], n); }, on = split(rows, y).filter(r => r.g !== 'F');
    if (y === '11') {
      for (const r of on) for (const [k, rx] of SUB) {
        const m = rx.exec(r.s); if (!m) continue; const n = +m[1], half = HALF[k] && HALF[k].findIndex(x => r.s.includes(' ' + x));
        if (half === 0) { up(k, .5); if (on.some(o => o.s === r.s.replace(HALF[k][0], HALF[k][1]))) up(k, 1); } else if (half !== 1) up(k, n);
        if (r.s === 'Matematik 3c') h.c = true; if (k === 'Sv' && n === 3) h.sv = r.g;
      }
    } else {
      const p = n => on.filter(r => r.s === n).reduce((a, r) => a + r.p, 0), f = p(MF), fy = p('Fysik'), sv = rows.find(r => /^Svenska/.test(r.s));
      up('Ma', Math.min(2, Math.floor(p('Matematik') / 100))); if (f >= 100) { up('Ma', f >= 200 ? 4 : 3); h.c = !!c; } if (p(MD) >= 100) up('Ma', 5);
      up('En', p('Engelska') >= 100 ? 4 + Math.floor(p('Engelska') / 100) : 0); if (sv) { up('Sv', Math.floor(p(sv.s) / 100)); h.sv = sv.g; }
      up('Fy', fy >= 250 ? 2 : fy >= 150 ? 1 : fy >= 100 ? .5 : 0); for (const k in P25) up(P25[k], p(k) >= 100 ? Math.floor(p(k) / 100) : HALF[P25[k]] && p(k) >= 50 ? .5 : 0);
      up('La', p(LD) >= 100 ? 5 : p(LF) >= 200 ? 4 : p(LF) >= 100 ? 3 : 0);
    }
    if (h.Ma >= 4) h.c = true; return h;
  }
  const FULL = { Ma: 'Matematik', En: 'Engelska', Sv: 'Svenska', Bi: 'Biologi', Ke: 'Kemi', Fy: 'Fysik', Nk: 'Naturkunskap', Sh: 'Samhällskunskap', Hi: 'Historia', Id: 'Idrott och hälsa' };
  function step(k, n, y, from) { // what the course that takes you to level n is called
    if (y === '11') return FULL[k] + ' ' + (k === 'Fy' && n === 1 ? (from ? '1b2' : '1a') : HALF[k] && n <= 1 ? (n < 1 ? '1a1' : from ? '1a2' : '1b') : k === 'Ma' && n === 3.1 ? '3c' : n);
    if (k === 'Ma' && n > 2) return n === 5 ? MD + ' nivå 1' : MF + ' nivå ' + (n === 4 ? 2 : n === 3.1 ? '1c' : 1);
    return FULL[k] + ' nivå ' + (k === 'En' ? n - 4 : HALF[k] && n <= 1 ? (n < 1 ? '1a1' : from ? '1a2' : '1b') : n);
  }
  function lack(code, h, y) { // the courses between the student and one requirement
    const m = /^([A-Z][a-z])(\.5|\d)(c?)([CD]?)$/.exec(code), k = m[1], n = +m[2], out = []; let at = h[k];
    if (k === 'Ma' && m[3] && n === 3 && at === 3 && !h.c) return [step('Ma', 3.1, y)];
    while (at < n) { const next = at < 1 && n >= 1 && HALF[k] ? 1 : at < 1 && HALF[k] ? n : k === 'En' && at < 5 ? 5 : at + 1; out.push(step(k, k === 'Ma' && next === 3 && m[3] ? 3.1 : next, y, at === .5)); at = next; }
    if (!out.length && m[4] && h.sv && V[h.sv] < V[m[4]]) out.push(m[4] + ' i Svenska' + (y === '11' ? ' 3' : ''));
    return out;
  }
  // What a programme's codes (tools/requirements.py) mean for a student. miss: the courses that are missing. known: false when we can't tell. more: it also wants something
  // that is not a course. ma, sp: for calc, since a course that is required gives no merit points.
  function meets(codes, h, y) {
    if (codes === '?') return { known: false, miss: [], more: false, ma: 0, sp: 0 };
    const all = codes.split(' ').filter(x => x && x !== '*'), miss = [], short = (a, b) => a.length <= b.length ? a : b; let known = true, ma = 0, sp = 0;
    for (const x of ['Ma1', 'En6', 'Sv3'].concat(all)) { // the first three are in every gymnasieexamen that opens for higher education
      if (/^(Sp|Fr|Ty|La)3$/.test(x)) { sp = 1; if (h.La < 3) miss.push(...['', '', ''].map(() => 'Moderna språk')); else if (x !== 'La3') known = false; continue; } // which language it is we don't ask
      if (/^Ma[234]/.test(x)) ma = Math.max(ma, +x[2] - 1);
      const ways = x.split('|').map(w => [].concat(...w.split('+').map(c => lack(c, h, y)))); if (/(^|\|)Nk[12]/.test(x)) ways.push([].concat(...['Bi1', 'Fy1', 'Ke1'].map(c => lack(c, h, y)))); // together they replace naturkunskap
      ways.reduce(short).forEach(c => { if (!miss.includes(c)) miss.push(c); });
    }
    return { known, miss, more: codes.includes('*'), ma, sp };
  }
  root.RULES = { V, G: Object.keys(V), LEVELS, LANGS, same, split, calc, round2, has, meets };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.RULES;
})(typeof window !== 'undefined' ? window : globalThis);
