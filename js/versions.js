// js/versions.js: versions of a single page while we are choosing. Circles at the top right of that page, for that page only (css/parents.css, css/grades.css, css/fail.css).
// The page gets data-pv on <html>. An element with class v0, v1 or v2 shows in that version only. The grades page always has the layout of version 1 (0 and 1 are dropped): data-pick says which scorecards, 2 or 3.
(function () {
  'use strict';
  const root = document.documentElement, V = { '/en/parents': ['0', '1', '2', '5', '6'], '/en/grades-needed': ['2', '3'], '/en/failed-course': ['0', '1', '2'] }, KEYS = { '/en/parents': 'meritvarde.p', '/en/grades-needed': 'meritvarde.p2', '/en/failed-course': 'meritvarde.p3' };
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const now = {}; for (const p in KEYS) now[p] = V[p].includes(get(KEYS[p])) ? get(KEYS[p]) : V[p][0];
  function draw() {
    const p = root.dataset.page, v = now[p]; if (!v) { delete root.dataset.pv; delete root.dataset.pick; return; }
    root.dataset.pv = p === '/en/grades-needed' ? '1' : v; root.dataset.pick = v; let box = document.querySelector('.pv');
    if (!box) { box = document.createElement('div'); box.className = 'pv'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Version of this page'); document.querySelector('h1').before(box); }
    box.innerHTML = V[p].map(k => '<button type="button" data-pv="' + k + '" aria-pressed="' + (k === v) + '">' + k + '</button>').join('');
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.pv button'), p = root.dataset.page; if (!b) return;
    now[p] = b.dataset.pv; try { localStorage.setItem(KEYS[p], now[p]); } catch (err) {} draw(); document.querySelector('.pv [aria-pressed=true]').focus();
  });
  document.addEventListener('page', draw); draw();
})();
