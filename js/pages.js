// js/pages.js: one app, with an address for each part (/sa-raknas-det, /meritpoang, /fragor): the menu moves on the same page and changes the
// address and the tab title, with no reload. netlify.toml serves index.html at these addresses. Page views can be counted in go() later.
(function () {
  'use strict';
  const PAGES = { // address: [id of the part, tab title]
    '/': ['', document.title],
    '/sa-raknas-det': ['sa-raknas-det', 'Så räknas meritvärdet | Meritvärde.nu'],
    '/meritpoang': ['meritpoang', 'Meritpoäng: vilka kurser ger, och hur mycket | Meritvärde.nu'],
    '/fragor': ['fragor', 'Vanliga frågor om meritvärde | Meritvärde.nu']
  };
  const path = () => location.pathname.replace(/(.)\/$/, '$1'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let moved = false; // the visitor has scrolled: don't pull the page back when the calculator has loaded
  function mark(p) {
    document.title = PAGES[p][1];
    document.querySelectorAll('header nav a').forEach(a => { if (a.getAttribute('href') === p) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }
  function show(p, smooth) {
    const el = PAGES[p][0] && document.getElementById(PAGES[p][0]), behavior = smooth && !calm ? 'smooth' : 'instant';
    if (!el) { window.scrollTo({ top: 0, behavior }); return; }
    el.scrollIntoView({ block: 'start', behavior }); const h = el.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true });
  }
  function go(p) {
    if (path() !== '/design') { if (path() !== p) history.pushState(null, '', p); mark(p); } // at /design the address stays, so the circles do too
    show(p, true);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !PAGES[a.getAttribute('href')]) return;
    e.preventDefault(); go(a.getAttribute('href'));
  });
  history.scrollRestoration = 'manual'; window.addEventListener('pagehide', () => { history.scrollRestoration = 'auto'; }); // back and forward go to the right part; a reload keeps its place
  window.addEventListener('popstate', () => { const p = path(); if (PAGES[p]) { mark(p); show(p); } });
  ['wheel', 'touchmove', 'keydown'].forEach(t => window.addEventListener(t, () => { moved = true; }, { passive: true }));
  const start = path(); if (PAGES[start] && start !== '/') { mark(start); show(start); document.addEventListener('calculator-ready', () => { if (!moved && path() === start) show(start); }); }
})();
