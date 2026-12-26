// tools/build.js: makes the site in dist/. One HTML file per address, from index.html (the frame) and pages/ (the texts), so that every address
// has its own title, text and language for search engines. In the browser it is still one app (js/pages.js). Run: node tools/build.js
// The programme pages are made in tools/programs.js, the figures in the texts in tools/figures.js, the guide for parents in more languages in tools/tongues.js.
'use strict';
const fs = require('fs'), path = require('path');
const LAUNCHED = true; // since 24 Dec 2026. false: every page tells search engines to stay away
const LIVE = process.env.CONTEXT === 'production'; // Netlify says which build it is: meritvarde.nu, or the preview
const TRACK = process.env.TRACK_URL || 'https://meritvarde-tracking-jaembrmgcq-ew.a.run.app'; // the address of the endpoint for the statistics (tracking/). Empty: nothing is sent. js/track.js only sends from meritvarde.nu
const SITE = 'https://meritvarde.nu', NAME = ' | Meritvärde.nu', root = path.join(__dirname, '..'), dist = path.join(root, 'dist'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const open = LAUNCHED && LIVE; // previews are never for search engines
const { facts, cap } = require('./figures.js'), programs = require('./programs.js'), tongues = require('./tongues.js')();
const fail = m => { console.error('build: ' + m); process.exit(1); }, attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

const COMPANY = ['Build Measure Learn Sweden AB', '559265-4890', 'Fabriksgatan 38-42, 412 51 Göteborg']; // shown at the bottom of every page
const HOME = { sv: '/', en: '/en' }, GUIDE = '/en/parents'; // the calculator page, and the guide for parents
const T = { // the few words the build puts in itself
  sv: { menu: 'Sidor', more: 'Läs mer', into: 'Vad krävs för att komma in?', took: 'Det lägsta och det högsta meritvärdet som krävdes hösten 2026.', enough: 'Räcker dina betyg?', put: 'Fyll i dem i räknaren, så får du ditt meritvärde.', calc: 'Räkna ut ditt meritvärde', loading: 'Laddar räknaren...', noscript: 'Räknaren behöver JavaScript. <a href="/rakna-ut-sjalv">Så räknar du själv</a>.' },
  en: { menu: 'Pages', more: 'Read more', into: 'What does it take to be accepted?', took: 'The lowest and the highest meritvärde required in autumn 2026.', enough: 'Check your own grades', put: 'Fill in your grades and see which programs would have accepted you.', calc: 'Calculate your merit rating', loading: 'Loading the calculator...', noscript: 'The calculator needs JavaScript. <a href="/en/swedish-gymnasium-points">How to calculate it yourself</a>.' }
};
// The groups of programmes under the calculator: [Swedish, English, the Swedish addresses]
const AREAS = [
  ['Vård och hälsa', 'Health', ['/lakarprogrammet', '/tandlakarprogrammet', '/veterinarprogrammet', '/psykologprogrammet', '/fysioterapeutprogrammet', '/sjukskoterskeprogrammet']],
  ['Samhälle och ekonomi', 'Society and business', ['/juristprogrammet', '/socionomprogrammet', '/kriminologi', '/civilekonomprogrammet']],
  ['Teknik', 'Technology', ['/civilingenjor', '/hogskoleingenjor', '/arkitektprogrammet']],
  ['Lärare', 'Teaching', ['/forskollararprogrammet', '/grundlararprogrammet', '/amneslararprogrammet']]
];

/* ---------- the pages ---------- */
// {{give}}: the box with the courses that give merit points, from the calculator page
const give = lang => /<div class="give">[\s\S]*?<\/ul><\/div>\n<\/div>/.exec(read(`pages/${lang}/index.html`))[0];
function text(lang, f) { // a file in pages/sv or pages/en
  const s = read(`pages/${lang}/${f}`), maybe = k => (new RegExp(`<!-- ${k}: (.*?) -->`).exec(s) || [])[1], get = k => maybe(k) || fail(`${lang}/${f} has no "${k}"`);
  const [, top, body] = /-->\n(<h1>[\s\S]*?)<!-- text -->\n([\s\S]*)$/.exec(s) || fail(`${lang}/${f} has no text`);
  return { lang, address: get('address'), other: get('other'), short: get('short'), title: get('title'), description: get('description'), say: maybe('say'), look: maybe('look'), top: top.trim(), text: facts(body.trim().replace('{{give}}', () => give(lang)), lang) };
}
const pages = ['sv', 'en'].flatMap(lang => fs.readdirSync(path.join(root, 'pages', lang)).map(f => text(lang, f))).concat(programs.pages());
// The guide for parents in other languages belongs to the English page: English menu, and the calculator in English.
for (const x of tongues) {
  T[x.code] = { ...T.en, enough: x.enough, put: x.put, calc: x.calc }; HOME[x.code] = '/en';
  pages.push({ lang: x.code, tongue: x, address: GUIDE + '/' + x.code, other: GUIDE, short: x.name, title: x.title, description: x.description, look: 'parents', top: x.top, text: x.text });
}
const texts = pages.filter(p => !p.trial), SECTIONS = JSON.parse(read('pages/sections.json')); // the parts of the calculator page: the menu scrolls to them, and each has an address
for (const x of SECTIONS) pages.push({ ...pages.find(p => p.address === HOME[x.lang]), ...x, section: x.id });
const by = Object.fromEntries(pages.map(p => [p.address, p])), isHome = p => p.section || p.address === HOME[p.lang] && !p.tongue; // the calculator page; every other page is a text without the calculator

/* ---------- parts of a page ---------- */
const FAMILY = [['en', GUIDE, 'English', 'ltr'], ...tongues.map(x => [x.code, GUIDE + '/' + x.code, x.name, x.dir])];
const languages = p => `\n<nav class="tongues"><span>${p.tongue ? p.tongue.read : 'Read this in'}</span>${FAMILY.filter(x => x[1] !== p.address).map(([c, a, n, d]) => `<a href="${a}" lang="${c}" hreflang="${c}" dir="${d}">${n}</a>`).join('')}</nav>`;
function programmes(lang) { // what it takes to get in, right after the calculator. data-took and data-ma are for js/app.js, which says how far your number reaches
  const card = a => { const w = programs.WORDS.find(x => x.address === a) || fail('no page for ' + a), x = by[lang === 'sv' ? a : w.en.address]; return `<li><a href="${x.address}" data-took="${x.each}" data-ma="${x.ma}"><b>${cap(x.short)}</b><small>${x.took}</small></a></li>`; };
  return `<section class="links"><h2>${T[lang].into}</h2><p>${T[lang].took} <span class="yours"></span></p><div class="areas">` + AREAS.map(([sv, en, xs]) => `<div><h3>${lang === 'sv' ? sv : en}</h3><ul>${xs.map(card).join('')}</ul></div>`).join('') + '</div></section>';
}
// {{near:/a,/b}} on a programme page: links to similar programmes, with what they took
for (const p of pages) if (p.kind === 'program') p.text = p.text.replace(/{{near:(.*?)}}/g, (m, a) => '<ul class="near">' + a.split(',').map(s => { const w = programs.WORDS.find(x => x.address === s) || fail('no page for ' + s), x = by[p.lang === 'sv' ? s : w.en.address]; return `<li><a href="${x.address}"><b>${cap(x.short)}</b><small>${x.took}</small></a></li>`; }).join('') + '</ul>');
const cards = lang => `<section class="links"><h2>${T[lang].more}</h2><ul class="cards">${texts.filter(x => x.lang === lang && x.say).map(x => `<li><a href="${x.address}"><b>${/<h1>(.*?)<\/h1>/.exec(x.top)[1]}</b><small>${x.say}</small></a></li>`).join('')}</ul></section>`;
const sources = p => p.tongue ? `<p class="src">${p.tongue.check.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2">$1</a>')}</p>` : /<p class="src">[\s\S]*?<\/p>/.exec(by[HOME[p.lang]].text)[0];
function links(p, sib) { // for search engines. A section is the same page as the calculator, so they are told that the calculator page is the one to show
  const alt = (lang, a) => `\n<link rel="alternate" hreflang="${lang}" href="${SITE + a}">`;
  return (open ? '' : '<meta name="robots" content="noindex">\n') + `<link rel="canonical" href="${SITE + (isHome(p) ? HOME[p.lang] : p.address)}">` + (sib.other === p.address && !p.section ? alt(p.lang, p.address) + alt(sib.lang, sib.address) : '') +
    (p.tongue || p.address === GUIDE ? FAMILY.map(x => alt(x[0], x[1])).join('') + alt('x-default', GUIDE) : '');
}
const MAP = JSON.stringify(Object.fromEntries(pages.map(p => [p.address, isHome(p) ? [p.title, HOME[p.lang], p.section || ''] : [p.title]]))).replace(/</g, '\\u003c'); // for js/pages.js
const BUTTONS = JSON.stringify(Object.fromEntries(tongues.map(x => [x.code, [x.button, x.dir]]))); // for js/tongues.js

// What shows when someone shares the link (in WhatsApp, Messenger, Teams ...). The picture is made by tools/share.py. The preview points to its own address.
const HERE = LIVE ? SITE : process.env.DEPLOY_PRIME_URL || SITE;
// The site's name for Google, which only reads it on the front page
const NAMED = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Meritvärde.nu', alternateName: ['Meritvärde', 'meritvarde.nu'], url: SITE + '/' })}</script>`;
const share = p => [['title', p.title], ['description', p.description], ['url', HERE + p.address], ['image', `${HERE}/share/${p.lang === 'sv' ? 'sv' : 'en'}.png`], ['image:width', '1200'], ['image:height', '630'], ['image:alt', p.lang === 'sv' ? 'Meritvärde.nu: Räkna ut ditt meritvärde. Ett diagram över antagningspoängen, med ett streck vid ditt meritvärde.' : 'Meritvärde.nu: Calculate your meritvärde. A chart of the admission scores, with a line at your meritvärde.'], ['type', 'website'], ['site_name', 'Meritvärde.nu']]
  .map(([k, v]) => `<meta property="og:${k}" content="${attr(v)}">`).join('\n') + '\n<meta name="twitter:card" content="summary_large_image">';

// When the figures and the rules were last updated and checked: change it every time that is done. The dates per source are on the pages about sources (pages/sv/kallor.html, pages/en/sources.html)
const UPDATED = { sv: 'december 2026', en: 'December 2026' };
const updated = p => p.lang === 'sv' ? `<p>Uppgifterna uppdaterades i ${UPDATED.sv}. <a href="/kallor">Källor och hur vi räknar</a></p>` : `<p${p.tongue ? ' lang="en" dir="ltr"' : ''}>Data last updated in ${UPDATED.en}. <a href="/en/sources">Sources and how we calculate</a></p>`;
// The bottom of every page: who is behind the site. In English on the guide for parents in more languages
const maker = p => updated(p) + (p.lang === 'sv' ? `<p>Meritvärde.nu görs av ${COMPANY[0]}, org.nr ${COMPANY[1]}, ${COMPANY[2]}.</p>` : `<p${p.tongue ? ' lang="en" dir="ltr"' : ''}>Meritvärde.nu is made by ${COMPANY[0]}, org. no. ${COMPANY[1]}, ${COMPANY[2]}.</p>`);

// For speed: the styles are written into the page, and what the page needs is asked for at once. Comments and line breaks are for us, not for the visitor
const CSS = ['base', 'look', 'pages', 'v2', 'v3'].map(f => read(`css/${f}.css`)).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/url\(\.\.\//g, 'url(/');
const early = (href, as) => `<link rel="preload" href="${href}" as="${as}"${as === 'font' ? ' type="font/woff2"' : ''} crossorigin>`, FONTS = ['bricolage-grotesque-latin-opsz', 'figtree-latin-wght'].map(f => early(`/fonts/${f}-normal.woff2`, 'font')), DATA = ['gy11', 'gy25', 'admissions', 'en'].map(f => early(`/data/${f}.json`, 'fetch'));

function html(p) {
  const t = T[p.lang], home = HOME[p.lang], sib = by[p.other] || fail(p.address + ' points to ' + p.other), own = isHome(p), menuLang = p.tongue ? 'en' : p.lang;
  const menu = [{ address: home, menu: by[home].short }, ...SECTIONS.filter(x => x.lang === menuLang && x.menu)];
  const next = `<div class="next"><div><h2>${t.enough}</h2><p>${t.put}</p></div><a class="cta" href="${home}">${t.calc}</a></div>`;
  const values = {
    lang: p.lang, page: own ? home : p.address, dir: p.tongue && p.tongue.dir === 'rtl' ? ' dir="rtl"' : '', look: own ? '' : ` class="page${p.look ? ' ' + p.look : ''}"`,
    title: attr(p.title) + (p.address === '/' || p.address === '/en' ? '' : NAME), /* the front pages' titles are long enough without the name, and Google shows it anyway */ description: attr(p.description), share: share(p) + (p.address === '/' ? '\n' + NAMED : ''), early: FONTS.concat(own ? DATA : []).join('\n'), css: CSS, by: maker(p), links: links(p, sib), home, loading: t.loading, noscript: t.noscript, hidden: own ? '' : ' hidden', map: MAP, tongues: BUTTONS, track: JSON.stringify(TRACK),
    nav: `<nav aria-label="${t.menu}"${p.tongue ? ' lang="en"' : ''}>` + menu.map(x => `<a${x.phone ? ' class="ph"' : ''} href="${x.address}"${x.address === p.address ? ' aria-current="page"' : ''}>${x.menu}</a>`).join('') + '</nav>',
    switch: `<a class="lang" href="${p.other}" lang="${sib.lang}" hreflang="${sib.lang}">${sib.lang === 'en' ? 'English' : 'Svenska'}</a>`,
    intro: p.top + (p.tongue || p.address === GUIDE ? languages(p) : '') + (own ? '' : `\n<article class="prog21${p.kind ? '' : ' text'}">\n${p.text}\n${next}\n</article>`),
    below: own ? p.text.replace('{{programmes}}', () => programmes(p.lang)).replace('{{texts}}', () => cards(p.lang)) : `<div class="info">${sources(p)}</div>`
  };
  return read('index.html').replace(/{{(\w+)}}/g, (m, k) => k in values ? values[k] : m);
}

/* ---------- writing it ---------- */
const file = a => (a === '/' ? 'index' : a.slice(1).replace(/\//g, '-')) + '.html';
for (const w of programs.WORDS) if (!AREAS.some(x => x[2].includes(w.address))) fail(w.address + ' is in no group under AREAS');
for (const p of pages) for (const [, a] of (p.top + p.text).matchAll(/href="(\/[^"]*)"/g)) if (!by[a]) fail(`${p.address} links to ${a}, which does not exist`);
fs.rmSync(dist, { recursive: true, force: true }); fs.mkdirSync(dist);
for (const f of ['icon.svg', 'icon-96.png', 'icon-180.png', 'favicon.ico', 'css', 'js', 'data', 'fonts', 'share']) fs.cpSync(path.join(root, f), path.join(dist, f), { recursive: true });
for (const f of fs.readdirSync(path.join(dist, 'js'))) fs.writeFileSync(path.join(dist, 'js', f), read('js/' + f).replace(/^\s*\/\/.*\n/gm, '').replace(/^\s+/gm, ''));
// A trial (/lakarprogrammet/v2, /v3 and /v4) is not for search engines and has a style file of its own
const trial = (s, n) => s.replace(/<meta name="robots".*\n|<link rel="(canonical|alternate)".*\n/g, '').replace('</head>', '<meta name="robots" content="noindex">\n<link rel="stylesheet" href="/css/program-v2.css">\n' + [3, 4].filter(v => v <= n).map(v => `<link rel="stylesheet" href="/css/program-v${v}.css">\n`).join('') + '</head>');
for (const p of pages) fs.writeFileSync(path.join(dist, file(p.address)), p.trial ? trial(html(p), p.trial) : html(p));
// /truten and /subject are the calculator with something extra (js/app.js). Those in OWN are the whole site in another style, each with a file of its own in css/. /v3 is the usual look, /v2 is without css/v3.css, and /v1 without css/v2.css too: how it looked before 25 Dec 2026
const OWN = ['kawaii', 'raiders', 'jungle', 'havet', 'arcade', 'norrsken', 'tacos', 'himalaya', 'pappersarbete', 'gti', 'aventyr', 'aventyr2', 'polish'], SKINS = [...OWN, 'v1', 'v2', 'v3'], extra = ['/truten', '/subject', ...SKINS.map(s => '/' + s)];
for (const s of SKINS) fs.writeFileSync(path.join(dist, s + '.html'), html(by['/']).replace('data-skin="v3"', `data-skin="${s}"`).replace(/<meta name="robots".*\n|<link rel="(canonical|alternate)".*\n/g, '').replace('</head>', `<meta name="robots" content="noindex">\n${OWN.includes(s) ? `<link rel="stylesheet" href="/css/${s}.css">\n` : ''}</head>`));
fs.writeFileSync(path.join(dist, '_redirects'), pages.filter(p => p.address !== '/').map(p => `${p.address} /${file(p.address)} 200`).concat(extra.map(a => `${a} /${SKINS.includes(a.slice(1)) ? a.slice(1) : 'index'}.html 200`)).join('\n') + '\n');
// The page for an address that doesn't exist: Netlify shows 404.html by itself
const LOST = { lang: 'sv', address: '/404', other: '/en', title: 'Sidan finns inte', description: 'Sidan finns inte.', top: '<h1>Sidan finns inte</h1>\n<p class="lede">Adressen kan vara felskriven, eller så har sidan flyttat.</p>\n<p class="lost"><a class="cta" href="/">Räkna ut ditt meritvärde</a> <a href="/en" lang="en">In English</a></p>', text: '' };
fs.writeFileSync(path.join(dist, '404.html'), html(LOST).replace(/<article[\s\S]*?<\/article>/, '').replace(/<div class="info">[\s\S]*?<\/p><\/div>/, '').replace(/<link rel="(canonical|alternate)".*\n|<meta property="og:.*\n/g, '').replace(/<meta name="robots".*\n/, '').replace('</head>', '<meta name="robots" content="noindex">\n</head>'));
fs.writeFileSync(path.join(dist, '_headers'), extra.concat(pages.filter(p => p.trial).map(p => p.address)).map(a => a + '\n  X-Robots-Tag: noindex\n').join(''));
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n${open ? 'Sitemap: ' + SITE + '/sitemap.xml\n' : ''}`);
if (open) fs.writeFileSync(path.join(dist, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + texts.map(p => `<url><loc>${SITE}${p.address}</loc></url>`).join('\n') + '\n</urlset>\n');
console.log(`build: ${pages.length} pages, ${open ? 'open to' : 'hidden from'} search engines`);
