// js/where.js: what can be chosen on a programme page (/lakarprogrammet): how people were accepted at each university, which gymnasium programme you compare with, and the map: autumn or spring, and what it took at a university when you point at it or tap it.
// The figures are read from the table beside the map, so there is one copy of them. Made by tools/programs.js from pages/places.json.
(function () {
  'use strict';
  const all = (q, d) => [...d.querySelectorAll(q)], box = e => e.target.closest && e.target.closest('.where');
  function clear(w) { all('.on', w).forEach(x => x.classList.remove('on')); w.querySelector('.said').hidden = true; }
  function light(w, s) {
    clear(w); const row = all('tr[data-s="' + s + '"]', w).find(r => !r.closest('[hidden]')), dot = w.querySelector('.spot[data-s="' + s + '"]'), tip = w.querySelector('.said'); if (!row || !dot) return;
    row.classList.add('on'); dot.classList.add('on');
    const heads = all('th', row.closest('table')).map(x => x.textContent), cells = [...row.cells]; tip.textContent = '';
    const name = document.createElement('b'); name.textContent = cells[0].firstChild.textContent; name.lang = 'sv'; tip.append(name);
    cells.slice(1).forEach((c, i) => { const s = document.createElement('span'); s.textContent = heads[i + 1] + ' ' + c.textContent; tip.append(s); });
    tip.hidden = false;
  }
  const over = e => { const w = box(e); if (!w) { all('.where', document).forEach(clear); return; } const x = e.target.closest('[data-s]'); if (x) light(w, x.dataset.s); else clear(w); };
  // Your own number (from js/app.js, when there are grades): which towns you reach in the term that is shown, and a sentence about it
  function own(w) {
    const you = w.querySelector('.you'), mv = +w.dataset.own; if (!you || !mv) return;
    const en = document.documentElement.lang !== 'sv', L = (s, e) => en ? e : s, num = n => L(n.toFixed(2).replace('.', ','), n.toFixed(2)), rows = all('tr[data-took]', w).filter(r => !r.closest('[hidden]')), reach = r => +r.dataset.took <= mv;
    w.classList.add('own'); w.querySelector('.key').hidden = false;
    rows.forEach(r => { r.classList.toggle('in', reach(r)); w.querySelector('.spot[data-s="' + r.dataset.s + '"]').classList.toggle('in', reach(r)); });
    const n = rows.filter(reach).length, next = rows.filter(r => !reach(r)).sort((a, b) => a.dataset.took - b.dataset.took)[0], term = w.querySelector('[data-term][aria-pressed=true]').textContent.toLowerCase(), name = w.dataset.name;
    const line = !n ? L('Det hade inte räckt ' + term + '. ', 'It would not have been sufficient in ' + term + '. ') : n === rows.length ? L('Du hade kommit in på alla ' + n + ' ' + term + ', om du har kurserna som krävs.', 'All ' + n + ' would have accepted you in ' + term + ', if you have passed the required courses.') : L('Du hade kommit in på ' + n + ' av ' + rows.length + ' ' + term + ', om du har kurserna som krävs. ', n + ' of ' + rows.length + ' would have accepted you in ' + term + ', if you have passed the required courses. ');
    const more = next ? L('Det fattas ' + num(next.dataset.took - mv) + ' till ' + next.dataset.town + '.', 'You need ' + num(next.dataset.took - mv) + ' more for ' + next.dataset.town + '.') : '';
    you.classList.add('mine'); you.innerHTML = '<b></b><p><strong></strong><span></span> <a></a></p>'; const q = s => you.querySelector(s);
    q('b').textContent = num(mv); q('strong').textContent = L('Ditt meritvärde till ', 'Your merit rating for ') + name; q('span').textContent = line + more; q('a').textContent = L('Ändra dina betyg', 'Change your grades'); q('a').href = L('/', '/en');
  }
  document.addEventListener('own', e => { own(e.target); fits(e.target.dataset.prog); });
  const press = b => all('button', b.parentElement).forEach(x => x.setAttribute('aria-pressed', x === b));
  // How they were accepted: a button per university. data-n has the four figures for each, all of them first. The bars have the same scale everywhere: half of those admitted is a full bar
  function split(b) {
    press(b); const box = b.closest('.how-in'), i = +b.dataset.split, items = all('[data-n]', box), t = box.hasAttribute('data-map') && document.querySelector('.where [data-term][aria-pressed=true]'), spring = t && t.dataset.term === 'vt', n = items.map(x => +(spring ? x.dataset.vt : x.dataset.n).split(',')[i]), sum = n.reduce((a, c) => a + c, 0), sv = document.documentElement.lang === 'sv';
    items.forEach((x, k) => { x.style.setProperty('--n', (n[k] / sum * 200).toFixed(1) + '%'); x.querySelector('b').textContent = Math.round(n[k] / sum * 100) + (sv ? ' %' : '%'); x.querySelector('em').textContent = n[k]; });
    box.querySelector('.total').textContent = String(sum).replace(/(\d)(?=\d{3}$)/, sv ? '$1\u00a0' : '$1,');
    if (t) { box.querySelector('.when').textContent = t.textContent.toLowerCase(); all('.where [data-s]', document).forEach(x => x.classList.toggle('chosen', x.dataset.s === b.dataset.at)); }
  }
  // Version 5: a university on the map or in the table is chosen there too, and the split follows autumn or spring
  function fromMap(e) {
    const box = document.querySelector('.how-in[data-map]'), x = e.target.closest('.where [data-s]'); if (!box) return;
    if (e.target.closest('.where [data-term]')) { split(box.querySelector('[data-split][aria-pressed=true]')); return; }
    const b = x && box.querySelector('[data-at="' + x.dataset.s + '"]'); if (!b) return;
    split(b); box.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }
  // Which gymnasium programme you compare with. Yours is chosen when the calculator knows it
  function pick(b) { press(b); all('[data-fit]', b.closest('.fits')).forEach(x => { x.hidden = x.dataset.fit !== b.dataset.pick; }); }
  function fits(prog) {
    const f = document.querySelector('.fits'); if (!f || !prog || prog[0] === '/') return;
    const best = f.querySelector('[data-best]'), mine = best.dataset.best === prog; best.querySelector('.mine').hidden = !mine; if (mine) return;
    const has = b => b.dataset.for ? b.dataset.for.split('|').some(p => p === prog || p === prog.split('/')[0]) : false, b = all('[data-pick]', f).find(has) || all('[data-pick]', f).pop(); pick(b);
  }
  document.addEventListener('click', e => { const s = e.target.closest('[data-split]'), p = e.target.closest('[data-pick]'); if (s) split(s); if (p) pick(p); });
  document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') over(e); });
  document.addEventListener('focusin', over);
  document.addEventListener('click', e => {
    const w = box(e), t = w && e.target.closest('[data-term]'); if (!t) { over(e); return; }
    clear(w); all('[data-term]', w).forEach(b => b.setAttribute('aria-pressed', b === t)); all('[data-for]', w).forEach(x => { x.hidden = x.dataset.for !== t.dataset.term; }); own(w);
  });
  document.addEventListener('click', fromMap); // after the one above, so that the term has changed
})();
