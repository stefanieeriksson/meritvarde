// tools/programs-v3.js: the three sections that are different in the third version of a programme page (/lakarprogrammet/v3), and in the fourth (four: /v4, css/program-v4.css) and fifth (five: /v5, css/program-v5.css). Called by tools/programs-v2.js, which makes the rest.
// The look is css/program-v3.css, the choices are js/where.js. The words are about medicine.
'use strict';
const fs = require('fs'), path = require('path'), GY = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/gy11.json'), 'utf8')).programs;
// The courses that come before a required one
const BEFORE = { 'Biologi 2': ['Biologi 1'], 'Fysik 2': ['Fysik 1'], 'Kemi 2': ['Kemi 1'], 'Matematik 4': ['Matematik 2', 'Matematik 3'] };
module.exports = ({ four, five, L, Y, R, place, dec, part, low, courses, points, int, sum, sw }) => {
  // How they were accepted, for all universities or one of them
  const schools = R.map(r => [r[1], r[2]]).sort((a, b) => a[1].localeCompare(b[1], 'sv')), figures = (i, of = place.split) => [Object.values(of).reduce((a, s) => a + s[i], 0), ...schools.map(s => of[s[0]][i])], order = R.map(r => r[1]);
  const ways = [
    ['w1', L('Gymnasiebetyg', 'Gymnasium grades'), L('Betygen från gymnasiet, utan att ha läst till något efteråt.', 'The grades from gymnasium, with nothing added later.')],
    ['w2', L('Högskoleprovet', 'The national test'), L('Ett frivilligt prov som du kan göra två gånger om året.', 'A voluntary test (<span lang="sv">högskoleprovet</span>), held twice a year.')],
    ['w3', L('Kompletterade betyg', 'Grades added later'), L('Du har läst till en kurs eller höjt ett betyg efter gymnasiet, till exempel på komvux.', 'You took a course or raised a grade after gymnasium, for example in adult education (<span lang="sv">komvux</span>).')],
    ['w4', L('Andra vägar', 'Other ways'), L('Till exempel folkhögskola eller skolans eget urval.', 'For example folk high school, or the university\'s own selection.')]];
  let all = ways.map((w, i) => figures(i)), later = five && ways.map((w, i) => figures(i, place.splitSpring)); // later: the spring figures, for the switch above the map
  if (four) { // the two groups with grades beside each other, in the same colour: both are compared by merit rating
    ways[0][2] = L('Du söker med dina betyg från gymnasiet.', 'You apply with your grades from gymnasium.');
    ways[2][2] = L('Också meritvärde, men i en egen grupp (BII). Du har läst till en kurs eller höjt ett betyg efter gymnasiet.', 'Also by merit rating, but in a separate group (BII). You took a course or raised a grade after gymnasium.');
    ways[1][2] = L('Du söker med ditt provresultat. Betygen räknas inte här.', 'You apply with your test result (<span lang="sv">högskoleprovet</span>). Grades are not used here.');
    const to = [0, 2, 1, 3], w = to.map(i => ways[i]); all = to.map(i => all[i]); if (five) later = to.map(i => later[i]); ways.splice(0, 4, ...w);
  }
  const how = `<section class="how-in"${five ? ' data-map' : ''}>
<h2>${L('Så kom de in', 'How they were accepted')}</h2>
<p>${five ? L('Vägen in ser olika ut på olika skolor. Välj en här eller på kartan, så ser du hur det var där.', 'It differs between the universities. Choose one here or on the map to see how it was there.') : L('Vägen in ser olika ut på olika skolor. Välj en, så ser du hur det var där.', 'It differs between the universities. Choose one to see how it was there.')}</p>
<div class="picks" role="group" aria-label="${L('Skola', 'University')}">${[[L('Alla', 'All')], ...schools].map((s, i) => `<button type="button" data-split="${i}"${five && i ? ` data-at="${order.indexOf(s[0])}"` : ''} aria-pressed="${!i}"${i ? sw : ''}>${i ? s[1] : s[0]}</button>`).join('')}</div>
<p class="sumup"><b class="total">${int(sum)}</b> ${five ? L(`fick en plats <span class="when">hösten ${Y}</span>.`, `were given a place in <span class="when">autumn ${Y}</span>.`) : L(`fick en plats hösten ${Y}.`, `were given a place in autumn ${Y}.`)}</p>
<ul class="routes">${ways.map(([k, n, s], i) => `<li class="${k}" data-n="${all[i].join()}"${five ? ` data-vt="${later[i].join()}"` : ''} style="--n:${(all[i][0] / sum * 200).toFixed(1)}%"><h3>${n}</h3><p>${s}</p><div class="line"><i></i><b>${Math.round(all[i][0] / sum * 100)}${L(' %', '%')}</b> <em>${all[i][0]}</em></div></li>`).join('')}</ul>
</section>`;
  // Do you need merit points? One answer instead of two boxes
  const grades = part(L('Behöver du meritpoäng?', 'Do you need merit points?'), `<p class="answer"><b>${L('Ja.', 'Yes.')}</b> ${L(`A i alla kurser ger 20,00, och den lägsta gränsen var ${dec(low)}.`, `A in every course gives 20.00, and the lowest limit was ${dec(low)}.`)}</p>
<p>${L('Du kan få högst 2,5. Till läkarprogrammet når du dit med de här tre kurserna:', 'The maximum is 2.5. For medicine, these three courses take you there:')}</p>
<div class="sums plus"><p><b>${L('1,0', '1.0')}</b><span lang="sv">Engelska 7</span></p><i>+</i><p><b>${L('0,5', '0.5')}</b><span lang="sv">Moderna språk 3</span></p><i>+</i><p><b>${L('1,0', '1.0')}</b><span lang="sv">Moderna språk 4</span></p><i>=</i><p><b>${L('2,5', '2.5')}</b><span>${L('Allt du kan få', 'The maximum')}</span></p></div>
<p>${L(`Då behöver betygen ge ${dec(low - 2.5)}. Det är ungefär hälften A och hälften B.`, `Then your grades need to give ${dec(low - 2.5)}. That is about half A's and half B's.`)}</p>
<p class="hint">${L('Matematik 2, 3 och 4 ger inga meritpoäng här, eftersom Matematik 4 krävs.', '<span lang="sv">Matematik 2</span>, <span lang="sv">3</span> and <span lang="sv">4</span> give no merit points here, because <span lang="sv">Matematik 4</span> is required.')} ${points}</p>`);
  // Which gymnasium programme fits: what is missing in each, with the courses that come before
  const lack = (p, i) => { const has = [...Object.keys(p.s), ...Object.keys((i && i.s) || {})]; return courses.map(q => [...BEFORE[q], q].filter(c => !has.some(h => h.startsWith(c)))); };
  const need = four ? `<div class="mp"><small>${L('Meritpoäng', 'Merit points')}</small><b>${low > 20 ? L('Behövs', 'Needed') : L('Behövs inte', 'Not needed')}</b><span>${low > 20 ? L('A i allt räcker bara till 20,00.', 'A in everything only gives 20.00.') : L('betygen kan räcka', 'grades can be sufficient')} ${points}</span></div>` : '';
  const kinds = new Map(); // programmes that lack the same courses are one choice
  for (const p of GY) for (const i of p.inr || [null]) { const miss = lack(p, i), key = p.id.length > 2 ? '' : JSON.stringify(miss); if (key) (kinds.get(key) || kinds.set(key, { miss, who: [] }).get(key)).who.push([p, i]); }
  const list = [...kinds.values()], best = list.find(k => !k.miss.flat().length).who[0], rows = [];
  const VOC = /^(BF|BA|EE|FT|FS|HA|HV|HT|IN|RL|VF|VO)$/;
  for (const k of list) {
    const n = k.miss.flat().length; if (!n) continue; const progs = [...new Set(k.who.map(w => w[0]))];
    for (const p of progs) { if (VOC.test(p.id)) continue; const mine = k.who.filter(w => w[0] === p), every = !p.inr || mine.length === p.inr.length; rows.push({ n, miss: k.miss, name: p.n, sub: every ? '' : mine.length > 1 ? L('Andra inriktningar', 'Other specializations') : mine[0][1].n, sv: every || mine.length === 1, on: every ? p.id : mine.map(w => p.id + '/' + w[1].n).join('|') }); }
    if (progs.some(p => VOC.test(p.id))) rows.push({ n, miss: k.miss, name: L('Andra yrkesprogram', 'Other vocational programs'), sub: '', sv: false, on: '' });
  }
  if (four) { // those that lack the same courses are one choice, with short names
    const short = n => n.replace(/s?programmet$/, '').trim(), by = new Map();
    for (const r of rows) { const k = JSON.stringify(r.miss), g = by.get(k) || by.set(k, { ...r, name: '', sub: '', sv: true, names: [], ons: [] }).get(k); g.names.push(!r.on ? [L('andra yrkesprogram', 'other vocational programs'), ''] : [short(r.name), r.sub]); if (r.on) g.ons.push(r.on); if (!r.on) g.rest = true; }
    const all = [...by.values()];
    rows.splice(0, rows.length, ...all.map(g => ({ ...g, on: g.ons.join('|'), last: g.rest, name: g.names.map(([n, s]) => s ? `${n} <i>${g.names.length > 1 ? '(' : ''}${s.toLowerCase() === s ? s : s[0] === 'A' && /^(Andra|Other)/.test(s) ? s.toLowerCase() : s}${g.names.length > 1 ? ')' : ''}</i>` : n).join(', ') })));
  }
  rows.sort((a, b) => a.n - b.n || (a.on ? 0 : 1) - (b.on ? 0 : 1));
  const and = xs => { const s = xs[0].replace(/ \d$/, ''), d = xs.map(x => x.slice(-1)); return `<span lang="sv">${s} ${d.length > 1 ? d.slice(0, -1).join(', ') + L(' och ', '</span> and <span lang="sv">') + d[d.length - 1] : d[0]}</span>`; };
  const lines = miss => `<ul>${courses.map((q, i) => `<li class="${miss[i].length ? 'no' : 'yes'}"><span lang="sv">${q}</span> <small>${miss[i].length ? L('läs till ', 'add ') + and(miss[i]) : L('ingår', 'included')}</small></li>`).join('')}</ul>`;
  const school = `<section class="fits">
<h2>${L('Passar ditt gymnasieprogram?', 'Does your gymnasium program fit?')}</h2>
<p>${L('Bara en inriktning har alla fyra kurserna. Välj ditt program, så ser du vad du behöver läsa till.', 'Only one specialization has all four courses. Choose your program to see what you need to add.')}</p>
<div class="duo"><div class="best" data-best="${best[0].id}/${best[1].n}"><p class="tag">${L('Passar bäst', 'Best fit')}<span class="mine" hidden>${L(', och det är ditt', ', and it is yours')}</span></p><h3 lang="sv">${best[0].n}</h3><small lang="sv">${best[1].n}</small>${lines(courses.map(() => []))}<p class="way">${L('Inget att läsa till', 'Nothing to add')}</p></div>
<div><div class="picks tall" role="group" aria-label="${L('Gymnasieprogram', 'Gymnasium program')}">${rows.map((r, i) => `<button type="button" data-pick="${i}"${r.on ? ` data-for="${r.on}"` : ''} aria-pressed="${!i}"><span${r.on ? ' lang="sv"' : ''}>${r.name}${r.sub ? `<small${r.sv ? ' lang="sv"' : ''}>${r.sub}</small>` : ''}</span><b>+${r.n}</b></button>`).join('')}</div></div>
<div class="shown">${rows.map((r, i) => `<div data-fit="${i}"${i ? ' hidden' : ''}><p class="tag no">${L(`${r.n} kurser att läsa till`, `${r.n} courses to add`)}</p><h3${r.on ? ' lang="sv"' : ''}>${r.name}</h3><small${r.sv ? ' lang="sv"' : ''}>${r.sub || '&nbsp;'}</small>${lines(r.miss)}<p class="way">${L('Som individuellt val, på komvux eller på ett basår', 'As electives, in adult education or in a preparatory year')}</p></div>`).join('')}</div></div>
</section>`;
  return { how, grades: four ? '' : grades, school, need };
};
