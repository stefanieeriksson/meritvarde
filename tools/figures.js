// tools/figures.js: figures in the texts. A text says {{all}} or {{lo:^läkarprogram}}, and the build puts in the number from data/admissions.json, so the texts
// follow when the figures are updated. A name is a pattern for the programmes it is about. Used by tools/build.js.
'use strict';
const fs = require('fs'), path = require('path'), P = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/admissions.json'), 'utf8')).p, { WORDS, DATA } = require('./programs.js');
const fail = m => { console.error('build: ' + m); process.exit(1); };
const cap = s => s[0].toUpperCase() + s.slice(1), thousands = (n, lang) => String(n).replace(/\B(?=(\d{3})+$)/g, lang === 'sv' ? '\u00a0' : ','), points = (n, lang) => lang === 'sv' ? n.toFixed(2).replace('.', ',') : n.toFixed(2);
const ends = rx => { const x = P.filter(p => new RegExp(rx, 'i').test(p[0])).sort((a, b) => a[3] - b[3]); if (!x.length) fail('no programme matches ' + rx); return { x, lo: x[0], hi: x[x.length - 1], free: x.filter(p => !p[3]).length }; };
const spot = p => `<span lang="sv">${p[1]}</span>`; // the university
const facts = (html, lang) => html // figures come from data/admissions.json, so they follow when it is updated
  .replace(/{{all}}/g, thousands(P.length, lang)).replace(/{{zero}}/g, thousands(P.filter(p => !p[3]).length, lang)).replace(/{{reach:([\d.]+)}}/g, (m, v) => thousands(P.filter(p => p[3] <= +v).length, lang))
  .replace(/{{share:([\d.]+)}}/g, (m, v) => (P.filter(p => p[3] <= +v).length / P.length * 100).toFixed(1))
  .replace(/{{(lo|city|free|of):(.*?)}}/g, (m, k, rx) => { const { x, lo, free } = ends(rx); return { lo: () => points(lo[3], lang), city: () => `<span lang="sv">${lo[2]}</span>`, free: () => free, of: () => x.length }[k](); })
  .replace(/{{ends:(.*?)\|(.*?)\|(.*?)\|(.*?)}}/g, (m, rx, name, sv, to) => { // as range, with the place at both ends
    const { x, lo, hi, free } = ends(rx), at = n => ((Math.max(n, 10) - 10) / 12.5 * 100).toFixed(1);
    return `<li><span class="n"><b><a href="${to}">${name}</a></b>${sv ? `<small lang="sv">${sv}</small>` : ''}</span><span class="lo"><b>${free ? (lang === 'sv' ? 'Ingen gräns' : 'No minimum') : points(lo[3], lang)}</b><small>${free ? (lang === 'sv' ? `på ${free} av ${x.length} program` : `at ${free} of ${x.length} programmes`) : spot(lo)}</small></span><i${free ? ' class="all"' : ''} style="--f:${at(lo[3])}%;--p:${at(hi[3])}%"></i><span class="hi"><b>${points(hi[3], lang)}</b><small>${spot(hi)}</small></span></li>`;
  })
  .replace(/{{examples:(.*?):(.*?)}}/g, (m, a, b) => { // up to three programmes whose easiest place took more than a and at most b
    const xs = WORDS.filter(x => { const v = DATA.p[x.address].rows.map(r => r[3]).filter(n => n !== null), low = Math.min(...v); return low > +a && low <= +b; }).slice(0, 3); if (!xs.length) fail('no example for ' + m);
    return '<ul class="must">' + xs.map(x => { const w = lang === 'sv' ? x : x.en; return `<li><a href="${w.address}">${lang === 'en' && /ingenjor$/.test(x.address) ? 'Engineering, ' + (x.address === '/civilingenjor' ? 5 : 3) + ' years' : cap(w.name.replace(/ \(.*\)$/, ''))}</a></li>`; }).join('') + '</ul>';
  });
module.exports = { facts, cap };
