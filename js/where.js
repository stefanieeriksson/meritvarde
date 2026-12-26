// js/where.js: the map on a programme page (/lakarprogrammet): autumn or spring, and what it took at a university when you point at it or tap it.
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
  document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') over(e); });
  document.addEventListener('focusin', over);
  document.addEventListener('click', e => {
    const w = box(e), t = w && e.target.closest('[data-term]'); if (!t) { over(e); return; }
    clear(w); all('[data-term]', w).forEach(b => b.setAttribute('aria-pressed', b === t)); all('[data-for]', w).forEach(x => { x.hidden = x.dataset.for !== t.dataset.term; });
  });
})();
