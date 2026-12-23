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
console.log(bad ? bad + ' fel' : 'alla 18 stämmer'); process.exit(bad ? 1 : 0);
