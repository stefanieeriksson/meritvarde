// js/pages.js: one app, with an address for each part (/sa-raknas-det, /en/parents ...) and the two languages. The menu moves on the same page and
// changes the address and the tab title, with no reload. netlify.toml serves index.html at these addresses. Loaded before js/app.js, which
// reads the language from lang on <html>. Page views can be counted in go() later.
(function () {
  'use strict';
  const root = document.documentElement, N = ' | Meritvärde.nu';
  const PAGES = { // address: [language, id of the part, tab title, the same part in the other language]
    '/': ['sv', '', document.title, '/en'],
    '/sa-raknas-det': ['sv', 'sa-raknas-det', 'Så räknas meritvärdet' + N, '/en/how-it-works'],
    '/meritpoang': ['sv', 'meritpoang', 'Meritpoäng: vilka kurser ger, och hur mycket' + N, '/en/merit-points'],
    '/fragor': ['sv', 'fragor', 'Vanliga frågor om meritvärde' + N, '/en/questions'],
    '/en': ['en', '', 'Calculate your meritvärde for Swedish universities' + N, '/'],
    '/en/parents': ['en', 'parents', 'For parents: how Swedish university admission works' + N, '/'],
    '/en/how-it-works': ['en', 'how-it-works', 'How meritvärde is counted' + N, '/sa-raknas-det'],
    '/en/merit-points': ['en', 'merit-points', 'Merit points: which courses give them' + N, '/meritpoang'],
    '/en/questions': ['en', 'questions', 'Common questions about meritvärde' + N, '/fragor']
  };
  const path = () => location.pathname.replace(/(.)\/$/, '$1'), known = () => PAGES[path()] ? path() : /^\/en\//.test(path()) ? '/en' : '/';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, stay = ['/design', '/truten'].includes(path()); // at these the address stays, and with it the circles or Truten
  let cur = '', moved = false; // the visitor has scrolled: don't pull the page back when the calculator has loaded
  function mark(p) {
    const [lang, , title, other] = PAGES[p], b = document.querySelector('header .lang'), change = root.lang !== lang;
    cur = p; root.lang = lang; document.title = title; document.querySelector('header .mark').setAttribute('href', lang === 'en' ? '/en' : '/');
    b.textContent = lang === 'en' ? 'Svenska' : 'English'; b.lang = b.hreflang = lang === 'en' ? 'sv' : 'en'; b.setAttribute('href', other);
    document.querySelectorAll('header nav a').forEach(a => { if (a.getAttribute('href') === p) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (change) document.dispatchEvent(new Event('language'));
  }
  function show(p, smooth) {
    const el = PAGES[p][1] && document.getElementById(PAGES[p][1]), behavior = smooth && !calm ? 'smooth' : 'instant';
    if (!el) { window.scrollTo({ top: 0, behavior }); return; }
    el.scrollIntoView({ block: 'start', behavior }); const h = el.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true });
  }
  function go(p, smooth) {
    if (!stay && path() !== p) history.pushState(null, '', p);
    mark(p); show(p, smooth);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !PAGES[a.getAttribute('href')]) return;
    e.preventDefault(); go(a.getAttribute('href'), !a.matches('.lang'));
  });
  history.scrollRestoration = 'manual'; window.addEventListener('pagehide', () => { history.scrollRestoration = 'auto'; }); // back and forward go to the right part (within the questions: js/app.js); a reload keeps its place
  window.addEventListener('popstate', () => { if (!stay && known() !== cur) { mark(known()); show(known()); } });
  ['wheel', 'touchmove', 'keydown'].forEach(t => window.addEventListener(t, () => { moved = true; }, { passive: true }));
  if (path() === '/truten') document.querySelector('footer.site').innerHTML = '<p class="in-sv">En räknare från Truten.</p><p class="in-en">A calculator from Truten.</p>';
  const start = known(); mark(start);
  if (PAGES[start][1]) { show(start); document.addEventListener('calculator-ready', () => { if (!moved && known() === start) show(start); }); }
})();
