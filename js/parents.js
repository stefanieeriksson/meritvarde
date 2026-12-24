// js/parents.js: the versions of the guide for parents while we are choosing. Circles at the top right of that page, for that page only (css/parents.css).
(function () {
  'use strict';
  const root = document.documentElement, V = ['0', '1'], KEY = 'meritvarde.p';
  let v = '0'; try { v = localStorage.getItem(KEY) || v; } catch (e) {} if (!V.includes(v)) v = '0';
  function draw() {
    if (root.dataset.page !== '/en/parents') { delete root.dataset.pv; return; }
    root.dataset.pv = v; let box = document.querySelector('.pv');
    if (!box) { box = document.createElement('div'); box.className = 'pv'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Version of this page'); document.querySelector('h1').before(box); }
    box.innerHTML = V.map(k => '<button type="button" data-pv="' + k + '" aria-pressed="' + (k === v) + '">' + k + '</button>').join('');
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.pv button'); if (!b) return;
    v = b.dataset.pv; try { localStorage.setItem(KEY, v); } catch (err) {} draw(); document.querySelector('.pv [aria-pressed=true]').focus();
  });
  document.addEventListener('page', draw); draw();
})();
