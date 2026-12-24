// tools/test_rules.js: checks js/rules.js against the official rules and antagning.se's own example. Run: node tools/test_rules.js
const { calc } = require('../js/rules.js'), r = (s, p = 100, g = 'A') => ({ s, p, g }); let bad = 0;
const t = (n, a, b) => { if (a !== b) { bad++; console.log('FEL', n, a, 'borde vara', b); } };
const MF = 'Matematik – fortsättning', LF = 'Moderna språk – fortsättning', all = ['Engelska 7', 'Matematik 2c', 'Matematik 3c', 'Matematik 4', 'Moderna språk 3', 'Moderna språk 4'].map(x => r(x));
t('34 000 / 2 400', calc([r('x', 1200, 'C'), r('y', 800, 'D'), r('z', 400, 'C')], '11', 0, 0).avg, 14.17);
t('11 max', calc(all, '11', 0, 0).total, 22.5); t('11 ma4 krävs', calc(all, '11', 3, 0).m, 0); t('11 ma4 krävs, ma5', calc(all.concat(r('Matematik 5')), '11', 3, 0).m, 1); t('11 ma3 krävs', calc(all, '11', 2, 0).m, .5);
t('11 språk 3 krävs', calc(all, '11', 0, 1).la, 1); t('11 språk 3 krävs, 4+5', calc(all.concat(r('Moderna språk 5')), '11', 0, 1).la, 1.5); t('11 F ger inget', calc([r('Engelska 7', 100, 'F')], '11', 0, 0).en, 0); t('11 spec x2', calc([r('Matematik – specialisering', 200)], '11', 0, 0).m, 1);
t('25 max', calc([r('Engelska', 300), r('Matematik', 200), r(MF, 200), r(LF, 200)], '25', 0, 0).total, 22.5); t('25 forts 1 krävs', calc([r('Matematik', 200), r(MF, 200)], '25', 2, 0).m, .5); t('25 språk krävs', calc([r(LF, 200)], '25', 0, 1).la, 1);
t('25 spec B vid forts 2', calc([r('Matematik – specialisering B')], '25', 3, 0).m, 0);
const eng = (p, x) => [{ s: 'Engelska', p, g: 'F', ...x }]; // F on level 3, passed before
t('25 E på 200, F på 100', calc(eng(300, { e: 'E' }), '25', 0, 0).avg, 6.67); t('25 F på nivå 3 ger ingen meritpoäng', calc(eng(300, { e: 'C' }), '25', 0, 0).en, 0); t('25 F på allt', calc(eng(300, {}), '25', 0, 0).avg, 0);
t('25 F på 150 av 250', calc(eng(250, { e: 'A', f: 150 }), '25', 0, 0).avg, 8); t('11 delas inte', calc(eng(300, { e: 'C' }), '11', 0, 0).avg, 0);
// Entry requirements: the courses of a whole programme from data/, and what is missing for some well-known ones
const { has, meets } = require('../js/rules.js'), GY = { 11: require('../data/gy11.json'), 25: require('../data/gy25.json') }, need = require('../data/admissions.json').need;
const student = (y, id, inr, more = []) => { const p = GY[y].programs.find(x => x.id === id), i = (p.inr || []).find(x => x.n === inr), sum = {}; if (inr && !i) throw new Error(id + ' ' + inr); [p.s, i && i.s].filter(Boolean).forEach(o => Object.keys(o).forEach(k => { sum[k] = (sum[k] || 0) + o[k]; })); return has(Object.keys(sum).map(k => r(k, sum[k], '')).concat(more), y, /^(NA|TE)$/.test(id)); };
const miss = (n, code, h, y, want) => t(n + ', ' + code, meets(code, h, y).miss.join(', '), want), LAK = 'Ma4 Bi2 Fy2 Ke2', CIV = 'Ma4 Fy2 Ke1', EKO = 'En6 Ma3 Sh1', SSK = 'Ma2 Sh1 Nk2';
for (const y of ['11', '25']) {
  const N = (a, b) => y === '11' ? a : b, na = student(y, 'NA', 'Naturvetenskap'), ek = student(y, 'EK', 'Ekonomi'), sa = student(y, 'SA', 'Samhällsvetenskap'), te = student(y, 'TE', 'Teknikvetenskap'), ba = student(y, 'BA', 'Husbyggnad');
  miss(y + ' NA', LAK, na, y, ''); miss(y + ' NA', CIV, na, y, ''); miss(y + ' NA', SSK, na, y, ''); miss(y + ' NA', EKO, na, y, ''); miss(y + ' TE', CIV, te, y, ''); miss(y + ' TE', LAK, te, y, N('Biologi 1, Biologi 2, Kemi 2', 'Biologi nivå 1, Biologi nivå 2, Kemi nivå 2'));
  miss(y + ' EK', EKO, ek, y, ''); miss(y + ' EK', SSK, ek, y, N('Naturkunskap 2', 'Naturkunskap nivå 2')); miss(y + ' EK', 'Ma3c', ek, y, N('Matematik 3c', 'Matematik – fortsättning nivå 1c')); miss(y + ' SA', EKO, sa, y, N('Matematik 3', 'Matematik – fortsättning nivå 1'));
  miss(y + ' EK', CIV, ek, y, N('Matematik 4, Fysik 1a, Fysik 2, Kemi 1', 'Matematik – fortsättning nivå 2, Fysik nivå 1b, Fysik nivå 2, Kemi nivå 1')); miss(y + ' BA', '', ba, y, ''); miss(y + ' BA', 'Sh1', ba, y, N('Samhällskunskap 1a2', 'Samhällskunskap nivå 1a2'));
}
miss('11 HA utan Svenska 3', '', student('11', 'HA', 'Handel och service'), '11', 'Engelska 6, Svenska 2, Svenska 3'); miss('11 D i svenska', 'Sv3C', has([r('Matematik 1b'), r('Engelska 6'), r('Svenska eller svenska som andraspråk 3', 100, 'D')], '11'), '11', 'C i Svenska 3');
miss('11 F i Fysik 2', 'Fy2', has([r('Matematik 4'), r('Engelska 6'), r('Svenska eller svenska som andraspråk 3'), r('Fysik 1a', 150), r('Fysik 2', 100, 'F')], '11'), '11', 'Fysik 2');
t('Matematik 4 krävs', meets(CIV, student('11', 'NA', 'Naturvetenskap'), '11').ma, 3); t('okänt', meets('?', student('11', 'NA', 'Naturvetenskap'), '11').known, false); t('språk: vet inte vilket', meets('Sp3', has([r('Moderna språk 3')], '11'), '11').known, false);
need.forEach(c => { for (const y of ['11', '25']) meets(c, student(y, 'NA', 'Naturvetenskap'), y); }); // every code can be read
console.log(bad ? bad + ' fel' : 'alla 50 stämmer'); process.exit(bad ? 1 : 0);
