// js/versions.js: versions of a single page while we are choosing. At /design each such page has circles at the top right, for that page only.
// Everywhere else the page shows its last version, or the one named in show. On <html>: data-pick is the version, data-pv the layout and data-style the look (css/parents.css, css/grades.css,
// css/fail.css, css/styles.css). tools/build.js writes the same into the pages. An element with class v0, v1 or v2 shows in that layout only.
(function () {
  'use strict';
  const PAGES = { // the versions, and for each the layout and the look
    '/en/parents': { key: 'meritvarde.p', show: '12', v: ['6', '9', '10', '11', '12', '13'], as: { 6: ['6'], 9: ['6', 'band'], 10: ['6', 'mix'], 11: ['6', 'mix'], 12: ['6', 'mix'], 13: ['6', 'mix'] } },
    '/en/grades-needed': { key: 'meritvarde.p2', v: ['2', '4'], as: { 2: ['1'], 4: ['1', 'mix'] } },
    '/en/failed-course': { key: 'meritvarde.p3', v: ['0', '1', '2', '3'], as: { 0: ['0'], 1: ['1'], 2: ['2'], 3: ['2', 'mix'] } }
  };
  PAGES['/vilka-betyg-kravs'] = PAGES['/en/grades-needed']; // the same page in Swedish
  const root = document.documentElement, TRY = /^\/design\/?$/.test(location.pathname), last = p => p.show || p.v[p.v.length - 1];
  for (const p of Object.values(PAGES)) { try { p.now = TRY && localStorage.getItem(p.key); } catch (e) {} if (!p.v.includes(p.now)) p.now = last(p); }
  function draw() {
    const p = PAGES[root.dataset.page.replace(/^(\/en\/parents)\/.*/, '$1')], [layout, look] = p ? p.as[p.now] : document.querySelector('main .prog21') ? ['0', root.dataset.d === '29' || document.querySelector('main .prog21:not(.text)') ? 'mix' : ''] : [];
    Object.entries({ pick: p && p.now, pv: layout, style: look }).forEach(([k, v]) => { if (v) root.dataset[k] = v; else delete root.dataset[k]; });
    if (!p || !TRY) return; let box = document.querySelector('.pv');
    if (!box) { box = document.createElement('div'); box.className = 'pv'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Version of this page'); document.querySelector('h1').before(box); }
    box.innerHTML = p.v.map(k => '<button type="button" data-pv="' + k + '" aria-pressed="' + (k === p.now) + '">' + k + '</button>').join('');
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.pv button'), p = PAGES[root.dataset.page.replace(/^(\/en\/parents)\/.*/, '$1')]; if (!b || !p) return;
    p.now = b.dataset.pv; try { localStorage.setItem(p.key, p.now); } catch (err) {} draw(); document.querySelector('.pv [aria-pressed=true]').focus();
  });
  document.addEventListener('page', draw); draw();
})();
