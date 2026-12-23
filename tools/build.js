// tools/build.js: makes the site in dist/. One HTML file per address, from index.html (the frame) and pages/ (the texts), so that every address
// has its own title, text and language for search engines. In the browser it is still one app (js/pages.js). Run: node tools/build.js
'use strict';
const fs = require('fs'), path = require('path');
const LAUNCHED = false, N = ' | Meritvärde.nu'; // set to true at launch: until then every page tells search engines to stay away
const SITE = 'https://meritvarde.nu', root = path.join(__dirname, '..'), dist = path.join(root, 'dist'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const open = LAUNCHED && process.env.CONTEXT === 'production'; // Netlify says which build it is: previews are never for search engines
const P = JSON.parse(read('data/admissions.json')).p, fail = m => { console.error('build: ' + m); process.exit(1); };
const HOME = { sv: '/', en: '/en' }, SEC = JSON.parse(read('pages/sections.json')); // the parts of the calculator page: the menu scrolls to them, and each has an address
const T = {
  sv: { menu: 'Sidor', more: 'Läs mer', calc: 'Räkna ut ditt meritvärde', loading: 'Laddar räknaren...', noscript: 'Räknaren behöver JavaScript. <a href="/rakna-ut-sjalv">Så räknar du själv</a>.' },
  en: { menu: 'Pages', more: 'Read more', calc: 'Calculate your meritvärde', loading: 'Loading the calculator...', noscript: 'The calculator needs JavaScript. <a href="/en/swedish-gymnasium-points">How to calculate it yourself</a>.' }
};
const thousands = n => String(n).replace(/\B(?=(\d{3})+$)/g, ','), attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const facts = html => html // figures come from data/admissions.json, so they follow when it is updated
  .replace(/{{all}}/g, thousands(P.length)).replace(/{{zero}}/g, thousands(P.filter(p => !p[3]).length)).replace(/{{reach:([\d.]+)}}/g, (m, v) => thousands(P.filter(p => p[3] <= +v).length))
  .replace(/{{scores:(.*?)\|(.*?)\|(.*?)}}/g, (m, rx, name, sv) => {
    const x = P.filter(p => new RegExp(rx, 'i').test(p[0])).map(p => p[3]).sort((a, b) => a - b); if (!x.length) fail('no programme matches ' + rx);
    return `<tr><td>${name}<small lang="sv">${sv}</small></td><td>${x[0] ? x[0].toFixed(2) : 'Everyone'}</td><td>${x[x.length - 1].toFixed(2)}</td></tr>`;
  });
const pages = ['sv', 'en'].flatMap(lang => fs.readdirSync(path.join(root, 'pages', lang)).map(f => {
  const s = read(`pages/${lang}/${f}`), get = k => (new RegExp(`<!-- ${k}: (.*?) -->`).exec(s) || fail(`${lang}/${f} has no "${k}"`))[1];
  const [, top, text, below = ''] = /<!-- description: .*? -->\n([\s\S]*?)<!-- text -->([\s\S]*?)(?:<!-- below -->([\s\S]*))?$/.exec(s) || fail(`${lang}/${f} has no text`);
  return { lang, address: get('address'), other: get('other'), short: get('short'), title: get('title'), description: get('description'), top, text: facts(text.trim()), below: below.trim() };
}));
// The programme pages: words from pages/programs-text.json, figures from pages/programs.json (tools/build_programs.py).
const sv = v => v.toFixed(2).replace('.', ','), score = v => v === null ? 'saknas' : v ? sv(v) : 'Alla', PD = JSON.parse(read('pages/programs.json')), Y = '20' + PD.term.slice(4), was = String(Y - 1);
const change = (a, b) => b === null ? 'nytt' : !a && !b ? 'samma' : !a ? 'alla kom in nu' : !b ? 'alla kom in då' : Math.abs(a - b) < .005 ? 'samma' : (a > b ? '+' : '-') + sv(Math.abs(a - b));
const table = (head, rows) => '<div class="tbl"><table>\n<thead><tr>' + head.map(h => `<th scope="col">${h}</th>`).join('') + '</tr></thead>\n<tbody>\n' + rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('\n') + '\n</tbody></table></div>';
for (const x of JSON.parse(read('pages/programs-text.json'))) {
  const d = PD.p[x.address] || fail(x.address + ' has no figures: run tools/build_programs.py'), R = d.rows, hi = R[0][3], lo = R[R.length - 1][3], num = R.filter(r => r[3]), bottom = num.length ? num[num.length - 1][3] : 0, mixed = new Set(R.map(r => r[0])).size > 2, twice = r => R.filter(q => q[1] === r[1] && q[2] === r[2]).length > 1 && r[0].includes(' ');
  const line = r => [`${mixed ? r[0] + `<small>${r[1]}, ${r[2]}</small>` : r[1] + (twice(r) ? `<small>${r[0]}</small>` : r[1].includes(r[2]) ? '' : `<small>${r[2]}</small>`)}`, `<b>${score(r[3])}</b>`, change(r[3], r[4]), score(r[5])], head = ['Var', 'Betyg', 'Mot ' + was, 'Högskoleprov'], cut = R.length > 20 ? 12 : R.length;
  const spread = !hi ? `Hösten ${Y} kom alla behöriga in.` : R.length === 1 ? `Hösten ${Y} krävdes ${sv(hi)} i meritvärde.` : lo ? `Hösten ${Y} räckte ${sv(lo)} i meritvärde på det lättaste stället. På det svåraste krävdes ${sv(hi)}.` : `Hösten ${Y} kom alla behöriga in på ${R.length - num.length} av ${R.length} program. På det svåraste krävdes ${sv(hi)}.`;
  const years = Object.entries(d.hist), req = d.req.replace(/ eller D$/, '');
  pages.push({ lang: 'sv', kind: 'program', address: x.address, other: '/en/grades-needed', short: x.name, title: `Vad krävs för att komma in på ${x.name}? Antagningspoäng ${Y}`, below: '',
    description: `${spread} Se betyg och högskoleprov för varje skola, hur gränsen har ändrats och vilka kurser som krävs.`,
    top: `<h1>Vad krävs för att komma in på ${x.name}?</h1>\n<p class="lede">${spread}</p>`,
    text: `<p>${x.text}</p>\n<h2>Antagningspoäng hösten ${Y}</h2>\n` + table(head, R.slice(0, cut).map(line)) + (R.length > cut ? `\n<details class="rest"><summary>Visa alla ${R.length}, ner till de lättaste</summary>\n${table(head, R.slice(cut).map(line))}\n</details>` : '') +
      `\n<p class="hint">Betyg är det lägsta meritvärdet som kom in i gruppen för gymnasiebetyg utan komplettering (BI), urval 2. "Alla" betyder att alla behöriga kom in, "saknas" att UHR inte har någon siffra.</p>` +
      (bottom ? `\n<h2>Hur höga betyg är det?</h2>\n<p>Lägsta siffran ${R.length > 1 ? 'i listan ' : ''}är ${sv(bottom)}. ${bottom > 12.5 ? `Med fulla meritpoäng (2,5) räcker ${sv(bottom - 2.5)} i snitt på betygen, och utan meritpoäng behöver du ${bottom > 20 ? 'mer än A i allt' : sv(bottom)}. ` : ''}B i allt är 17,50 och C i allt är 15,00. <a href="/kurser-som-ger-meritpoang">Så får du meritpoäng.</a></p>` : '') +
      (years.length > 1 && hi ? `\n<h2>Har det blivit svårare?</h2>\n` + table(R.length > 1 ? ['Höst', 'Lättast', 'Svårast'] : ['Höst', 'Betyg'], years.reverse().map(([y, v]) => R.length > 1 ? [y, score(v[0]), score(v[1])] : [y, score(v[1])])) + '\n<p>Gränsen beror på vilka som söker just då, så den går upp och ner. Förra årets siffra är en ledtråd, inget löfte.</p>' : '') +
      (req ? `\n<h2>Vilka kurser måste man ha läst?</h2>\n<p>Utöver grundläggande behörighet är ${d.same ? 'kravet' : 'det vanligaste kravet'}: <b>${req}</b>. ${d.same ? '' : 'Det skiljer lite mellan skolorna. '}Med ämnesbetyg (Gy25) gäller motsvarande nivåer. Kolla alltid utbildningens sida på <a href="https://www.antagning.se/">antagning.se</a>.</p>\n<p>Kurser som krävs ger inga meritpoäng till den utbildningen.</p>` : '') });
}
const texts = pages.slice(); // a section is the calculator page with its own address and title
for (const x of SEC) pages.push({ ...pages.find(p => p.address === HOME[x.lang]), ...x, section: x.id });
const by = Object.fromEntries(pages.map(p => [p.address, p])), src = lang => /<p class="src">[\s\S]*?<\/p>/.exec(by[lang === 'sv' ? '/' : '/en'].below)[0];
const file = a => (a === '/' ? 'index' : a.slice(1).replace(/\//g, '-')) + '.html';
const app = p => p.section || p.address === HOME[p.lang]; // the calculator page; every other page is a text on its own, without the calculator
const MAP = JSON.stringify(Object.fromEntries(pages.map(p => [p.address, app(p) ? [p.title, HOME[p.lang], p.section || ''] : [p.title]]))).replace(/</g, '\\u003c');
function html(p) {
  const t = T[p.lang], home = HOME[p.lang], sib = by[p.other] || fail(p.address + ' points to ' + p.other), pair = sib.other === p.address && !p.section, abs = a => SITE + a, own = app(p);
  const menu = [{ address: home, menu: by[home].short }, ...SEC.filter(x => x.lang === p.lang && x.menu)];
  const nav = `<nav aria-label="${t.menu}">` + menu.map(x => `<a${x.phone ? ' class="ph"' : ''} href="${x.address}"${x.address === p.address ? ' aria-current="page"' : ''}>${x.menu}</a>`).join('') + '</nav>';
  const list = (xs, name, cls) => `<ul${cls || ''}>` + xs.filter(x => x.lang === p.lang && x.address !== p.address && x.address !== home).map(x => `<li><a href="${x.address}">${name(x)}</a></li>`).join('') + '</ul>';
  const more = `<nav class="readmore" aria-label="${t.more}"><h2>${t.more}</h2>` + list(texts.filter(x => !x.kind), x => /<h1>(.*?)<\/h1>/.exec(x.top)[1]) + (p.lang === 'sv' ? '<h2>Vad krävs för att komma in på</h2>' + list(texts.filter(x => x.kind), x => x.short, ' class="prog"') : '') + '</nav>';
  // a section is the same page as the calculator, so search engines are told that the calculator page is the one to show
  const links = (open ? '' : '<meta name="robots" content="noindex">\n') + `<link rel="canonical" href="${abs(own ? home : p.address)}">` + (pair ? `\n<link rel="alternate" hreflang="${p.lang}" href="${abs(p.address)}">\n<link rel="alternate" hreflang="${sib.lang}" href="${abs(sib.address)}">` : '');
  const cta = `<p><a class="cta" href="${home}">${t.calc}</a></p>`, intro = p.top.trim() + (own ? '' : `\n<article class="read">\n${p.text}\n${cta}\n</article>`);
  const v = { lang: p.lang, view: own ? home : p.address, title: attr(p.title) + N, description: attr(p.description), links, home, nav, intro, map: MAP, hidden: own ? '' : ' hidden', loading: t.loading, noscript: t.noscript,
    switch: `<a class="lang" href="${p.other}" lang="${sib.lang}" hreflang="${sib.lang}">${sib.lang === 'en' ? 'English' : 'Svenska'}</a>`, below: own ? p.below + '\n' + more : more + `\n<div class="info">${src(p.lang)}</div>` };
  return read('index.html').replace(/{{(\w+)}}/g, (m, k) => k in v ? v[k] : m);
}
for (const p of pages) for (const [, a] of (p.top + p.text + p.below).matchAll(/href="(\/[^"]*)"/g)) if (!by[a]) fail(`${p.address} links to ${a}, which does not exist`);
fs.rmSync(dist, { recursive: true, force: true }); fs.mkdirSync(dist);
for (const f of ['icon.svg', 'icon-v4.svg', 'icon-180.png', 'css', 'js', 'data', 'fonts']) fs.cpSync(path.join(root, f), path.join(dist, f), { recursive: true });
for (const p of pages) fs.writeFileSync(path.join(dist, file(p.address)), html(p));
// The addresses: every page, and /design, /truten and one for each design, which are the calculator with something extra (js/app.js, js/pages.js).
const designs = [...read('js/app.js').match(/const DESIGNS = {(.*?)};/)[1].matchAll(/(\d+):/g)].map(m => '/' + m[1]); // /11 is design 11 without the circles
const extra = ['/design', '/truten', ...designs].map(a => [a, '/index.html']);
fs.writeFileSync(path.join(dist, '_redirects'), pages.filter(p => p.address !== '/').map(p => [p.address, '/' + file(p.address)]).concat(extra).map(x => x.join(' ') + ' 200').join('\n') + '\n');
fs.writeFileSync(path.join(dist, '_headers'), extra.map(x => x[0] + '\n  X-Robots-Tag: noindex\n').join(''));
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n${open ? 'Sitemap: ' + SITE + '/sitemap.xml\n' : ''}`);
if (open) fs.writeFileSync(path.join(dist, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + texts.map(p => `<url><loc>${SITE}${p.address}</loc></url>`).join('\n') + '\n</urlset>\n');
console.log(`build: ${pages.length} pages, ${open ? 'open to' : 'hidden from'} search engines`);
