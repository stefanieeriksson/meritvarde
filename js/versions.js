// js/versions.js: versions of a single page while we are choosing. Circles at the top right of that page, for that page only (css/parents.css, css/grades.css).
// The page gets data-pv on <html>. An element with class v0 or v1 shows in that version only, and data-h1 on it is the title there.
(function () {
  'use strict';
  const root = document.documentElement, V = ['0', '1'], KEYS = { '/en/parents': 'meritvarde.p', '/en/grades-needed': 'meritvarde.p2' };
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const now = {}; for (const p in KEYS) now[p] = V.includes(get(KEYS[p])) ? get(KEYS[p]) : '0';
  function draw() {
    const p = root.dataset.page, v = now[p]; if (!v) { delete root.dataset.pv; return; }
    root.dataset.pv = v; let box = document.querySelector('.pv'); const h1 = document.querySelector('h1'), own = document.querySelector('.v' + v + '[data-h1]');
    if (!h1.dataset.long) h1.dataset.long = h1.textContent; h1.textContent = own ? own.dataset.h1 : h1.dataset.long;
    if (!box) { box = document.createElement('div'); box.className = 'pv'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Version of this page'); h1.before(box); }
    box.innerHTML = V.map(k => '<button type="button" data-pv="' + k + '" aria-pressed="' + (k === v) + '">' + k + '</button>').join('');
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.pv button'), p = root.dataset.page; if (!b) return;
    now[p] = b.dataset.pv; try { localStorage.setItem(KEYS[p], now[p]); } catch (err) {} draw(); document.querySelector('.pv [aria-pressed=true]').focus();
  });
  document.addEventListener('page', draw); draw();
})();
