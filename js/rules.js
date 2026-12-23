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
  root.RULES = { V, G: Object.keys(V), LEVELS, LANGS, same, split, calc, round2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.RULES;
})(typeof window !== 'undefined' ? window : globalThis);
