// js/versions.js: versions of a single page while we are choosing. Circles at the top right of that page, for that page only.
// On <html>: data-pick is the version picked, data-pv the layout (css/parents.css, css/grades.css, css/fail.css) and data-style the styling (css/styles.css).
// An element with class v0, v1 or v2 shows in that layout only. The programme pages have one look.
(function () {
  'use strict';
  const PAGES = { // versions, and for some of them the layout and the styling
    '/en/parents': { key: 'meritvarde.p', v: ['0', '1', '2', '5', '6', '7', '8', '9', '10', '11', '12'], as: { 7: ['6', 'strip'], 8: ['6', 'score'], 9: ['6', 'band'], 10: ['6', 'mix'], 11: ['6', 'mix'], 12: ['6', 'mix'] } },
    '/en/grades-needed': { key: 'meritvarde.p2', v: ['2', '4'], as: { 2: ['1'], 4: ['1', 'mix'] } },
    '/en/failed-course': { key: 'meritvarde.p3', v: ['0', '1', '2', '3'], as: { 3: ['2', 'mix'] } },
    programme: { v: ['3'], as: { 3: ['0', 'mix'] } } // decided: 3 is the only one, so there are no circles
  };
  const root = document.documentElement, page = () => PAGES[root.dataset.page] || (document.querySelector('main .prog21:not(.text)') ? PAGES.programme : null);
  for (const p of Object.values(PAGES)) { try { p.now = p.key && localStorage.getItem(p.key); } catch (e) {} if (!p.v.includes(p.now)) p.now = p.v[0]; }
  function draw() {
    const p = page(); if (!p) { ['pv', 'pick', 'style'].forEach(k => { delete root.dataset[k]; }); return; }
    const [layout, style] = p.as[p.now] || [p.now]; root.dataset.pick = p.now; root.dataset.pv = layout; if (style) root.dataset.style = style; else delete root.dataset.style;
    let box = document.querySelector('.pv'); if (p.v.length < 2) return;
    if (!box) { box = document.createElement('div'); box.className = 'pv'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Version of this page'); document.querySelector('h1').before(box); }
    box.innerHTML = p.v.map(k => '<button type="button" data-pv="' + k + '" aria-pressed="' + (k === p.now) + '">' + k + '</button>').join('');
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.pv button'), p = page(); if (!b || !p) return;
    p.now = b.dataset.pv; try { localStorage.setItem(p.key, p.now); } catch (err) {} draw(); document.querySelector('.pv [aria-pressed=true]').focus();
  });
  document.addEventListener('page', draw); draw();
})();
