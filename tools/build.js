// tools/build.js: makes the site in dist/. One HTML file per address, from index.html (the frame) and pages/ (the texts), so that every address
// has its own title, text and language for search engines. In the browser it is still one app (js/pages.js). Run: node tools/build.js
'use strict';
const fs = require('fs'), path = require('path');
const LAUNCHED = false; // set to true at launch: until then every page tells search engines to stay away
const SITE = 'https://meritvarde.nu', root = path.join(__dirname, '..'), dist = path.join(root, 'dist'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const open = LAUNCHED && process.env.CONTEXT === 'production'; // Netlify says which build it is: previews are never for search engines
const P = JSON.parse(read('data/admissions.json')).p, fail = m => { console.error('build: ' + m); process.exit(1); };
const MENU = { sv: ['/', '/sa-raknas-det', '/meritpoang', '/fragor'], en: ['/en', '/en/parents', '/en/how-it-works', '/en/questions'] }, PHONE = ['/meritpoang']; // PHONE: in the menu on phones only
const T = {
  sv: { menu: 'Sidor', more: 'Läs mer', calc: 'Räkna ut ditt meritvärde', loading: 'Laddar räknaren...', noscript: 'Räknaren behöver JavaScript. <a href="/sa-raknas-det">Så räknar du själv</a>.' },
  en: { menu: 'Pages', more: 'Read more', calc: 'Calculate your meritvärde', loading: 'Loading the calculator...', noscript: 'The calculator needs JavaScript. <a href="/en/how-it-works">How to calculate it yourself</a>.' }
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
  const [, top, text, below] = /<!-- description: .*? -->\n([\s\S]*?)<!-- text -->([\s\S]*?)<!-- below -->([\s\S]*)/.exec(s) || fail(`${lang}/${f} has no text or below`);
  return { lang, address: get('address'), other: get('other'), short: get('short'), title: get('title'), description: get('description'), top, text: facts(text.trim()), below: below.trim() };
}));
const by = Object.fromEntries(pages.map(p => [p.address, p])), src = lang => /<p class="src">[\s\S]*?<\/p>/.exec(by[lang === 'sv' ? '/' : '/en'].below)[0];
const file = a => (a === '/' ? 'index' : a.slice(1).replace(/\//g, '-')) + '.html';
function html(p) {
  const t = T[p.lang], home = MENU[p.lang][0], sib = by[p.other] || fail(p.address + ' points to ' + p.other), pair = sib.other === p.address, abs = a => SITE + a;
  const nav = `<nav aria-label="${t.menu}">` + MENU[p.lang].map(a => `<a${PHONE.includes(a) ? ' class="ph"' : ''} href="${a}"${a === p.address ? ' aria-current="page"' : ''}>${a === '/en/parents' ? 'Parents' : by[a].short}</a>`).join('') + '</nav>';
  const more = `<nav class="readmore" aria-label="${t.more}"><h2>${t.more}</h2><ul>` + pages.filter(x => x.lang === p.lang && x !== p && x.address !== home).map(x => `<li><a href="${x.address}">${/<h1>(.*?)<\/h1>/.exec(x.top)[1]}</a></li>`).join('') + '</ul></nav>';
  const links = (open ? '' : '<meta name="robots" content="noindex">\n') + `<link rel="canonical" href="${abs(p.address)}">` + (pair ? `\n<link rel="alternate" hreflang="${p.lang}" href="${abs(p.address)}">\n<link rel="alternate" hreflang="${sib.lang}" href="${abs(sib.address)}">` : '');
  const intro = `<div class="hero">\n${p.top.trim()}\n${p.text ? `<button type="button" class="cta" data-calc>${t.calc}</button>\n` : ''}</div>` + (p.text ? `\n<article class="read">\n${p.text}\n</article>\n<h2 class="calc">${t.calc}</h2>` : '');
  const v = { lang: p.lang, address: p.address, title: attr(p.title) + ' | Meritvärde.nu', description: attr(p.description), links, home, nav, intro, loading: t.loading, noscript: t.noscript,
    switch: `<a class="lang" href="${p.other}" lang="${sib.lang}" hreflang="${sib.lang}">${sib.lang === 'en' ? 'English' : 'Svenska'}</a>`, below: p.below ? p.below + '\n' + more : more + `\n<div class="info">${src(p.lang)}</div>` };
  return read('index.html').replace(/{{(\w+)}}/g, (m, k) => k in v ? v[k] : m);
}
for (const p of pages) for (const [, a] of (p.top + p.text + p.below).matchAll(/href="(\/[^"]*)"/g)) if (!by[a]) fail(`${p.address} links to ${a}, which does not exist`);
fs.rmSync(dist, { recursive: true, force: true }); fs.mkdirSync(dist);
for (const f of ['icon.svg', 'icon-v4.svg', 'icon-180.png', 'css', 'js', 'data', 'fonts']) fs.cpSync(path.join(root, f), path.join(dist, f), { recursive: true });
for (const p of pages) fs.writeFileSync(path.join(dist, file(p.address)), html(p));
// The addresses: every page, and /design and /truten, which are the calculator with something extra (js/app.js, js/pages.js).
const extra = [['/design', '/index.html'], ['/truten', '/index.html']];
fs.writeFileSync(path.join(dist, '_redirects'), pages.filter(p => p.address !== '/').map(p => [p.address, '/' + file(p.address)]).concat(extra).map(x => x.join(' ') + ' 200').join('\n') + '\n');
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n${open ? 'Sitemap: ' + SITE + '/sitemap.xml\n' : ''}`);
if (open) fs.writeFileSync(path.join(dist, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + pages.map(p => `<url><loc>${SITE}${p.address}</loc></url>`).join('\n') + '\n</urlset>\n');
console.log(`build: ${pages.length} pages, ${open ? 'open to' : 'hidden from'} search engines`);
