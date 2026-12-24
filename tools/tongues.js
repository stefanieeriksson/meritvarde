// tools/tongues.js: the guide for parents in other languages. The markup is that of pages/en/parents.html; pages/parents/<code>.txt has the words, one line for each
// text in the same order. In a line *x* is bold, ^x^ a plain part, [x] the link in that place, and {x} a Swedish word kept as it is. Used by tools/build.js.
// Run: node tools/tongues.js, to see the English lines with their numbers.
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const BLOCK = /(<\/?(?:section|h[1-3]|p|div|small|details|summary|ul|ol|li|dl|dt|dd)\b[^>]*>)/;
function parts(html) { // the English page as markup and texts
  let sv = false; return html.replace(/<div class="nope">[\s\S]*?<\/div>\n?/, '').split(BLOCK).map((x, i) => {
    if (i % 2) { if (/^<dt/.test(x)) sv = true; if (x === '</dt>') sv = false; return { html: x }; }
    if (sv || !x.trim()) return { html: x };
    const links = [], words = {}, en = x.trim().replace(/<(\w+) lang="sv">(.*?)<\/\1>/g, (m, t, w) => { words[w] = m; return `{${w}}`; }).replace(/(<a [^>]*>)(.*?)<\/a>/g, (m, a, t) => { links.push(a); return `[${t}]`; }).replace(/<\/?b>/g, '*').replace(/<\/?span>/g, '^');
    if (/</.test(en)) throw new Error('tongues: markup without a sign in: ' + en);
    return { en, links, words };
  });
}
const count = (s, rx) => (s.match(rx) || []).sort().join(' ');
const same = s => [count(s, /{.*?}/g), count(s, /[*^[\]]/g), count(s, /\d+/g)].join(' / '); // Swedish words, signs and figures must be the same as in English
function translate(html, lines, code) {
  const P = parts(html), n = P.filter(x => x.en).length; if (n !== lines.length) throw new Error(`tongues: ${code} has ${lines.length} lines, English has ${n}`);
  let i = 0; return P.map(x => {
    if (!x.en) return x.html; const t = lines[i++]; let k = 0;
    if (same(t) !== same(x.en)) throw new Error(`tongues: ${code} line ${i} differs\n  ${x.en}\n  ${t}\n  ${same(x.en)}\n  ${same(t)}`);
    return t.replace(/\*(.*?)\*/g, '<b>$1</b>').replace(/\^(.*?)\^/g, '<span>$1</span>').replace(/\[(.*?)\]/g, (m, s) => x.links[k++] + s + '</a>').replace(/{(.*?)}/g, (m, w) => x.words[w]);
  }).join('');
}
const english = () => { const s = fs.readFileSync(path.join(root, 'pages/en/parents.html'), 'utf8'); return /(<h1>.*?<\/h1>)\n<!-- text -->\s*([\s\S]*)$/.exec(s).slice(1).join('\n').trim(); };
function all() { // code, the lines on top (key: value) and the page
  const dir = path.join(root, 'pages/parents'), en = english();
  return fs.readdirSync(dir).filter(f => f.endsWith('.txt')).map(f => {
    const [head, body] = fs.readFileSync(path.join(dir, f), 'utf8').trim().split(/\n---\n/), get = Object.fromEntries(head.split('\n').filter(l => !l.startsWith('#')).map(l => /^(\w+): (.*)$/.exec(l).slice(1)));
    for (const k of ['order', 'name', 'dir', 'button', 'read', 'title', 'description', 'enough', 'put', 'calc', 'check']) if (!get[k]) throw new Error(`tongues: ${f} has no "${k}"`);
    const page = translate(en, body.trim().split('\n'), f), at = page.indexOf('</h1>') + 5;
    return { ...get, code: f.slice(0, -4), top: page.slice(0, at), text: page.slice(at).trim() };
  }).sort((a, b) => a.order - b.order);
}
module.exports = all;
if (require.main === module) parts(english()).filter(x => x.en).forEach((x, i) => console.log(i + 1, x.en));
