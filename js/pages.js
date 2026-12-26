// js/pages.js: one app, no reloads. The calculator page has its parts under the calculator: the menu scrolls to them and changes the address and title.
// A link to a text page (/juristprogrammet ...) shows that text instead of the calculator, and back again. window.PAGES is written by tools/build.js:
// address: [title, and for the calculator page: its home address and the part's id]. Page views can be counted in set() later.
(function () {
  'use strict';
  const root = document.documentElement, PAGES = window.PAGES, $ = (q, d) => (d || document).querySelector(q), docs = {}, N = ' | Meritvärde.nu';
  const path = () => location.pathname.replace(/(.)\/$/, '$1'), stay = /^\/(truten|subject|kawaii|raiders|jungle|havet|arcade|norrsken|tacos|himalaya|pappersarbete|gti|aventyr|aventyr2|polish|v1|v2|v3)$/.test(path()); // at these the address stays, and with it Truten, the groups by subject or the other style
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, view = p => PAGES[p][1] || p; // the page an address belongs to
  let cur = stay ? '/' : path(), turn = 0, moved = false; // moved: the visitor has scrolled, so don't pull the page back when the calculator has loaded
  const load = p => docs[p] || (docs[p] = fetch(p).then(r => { if (!r.ok) throw new Error(p); return r.text(); }).then(t => new DOMParser().parseFromString(t, 'text/html')).catch(e => { delete docs[p]; throw e; }));
  function put(doc) {
    const was = root.lang; ['#intro', '#below', 'footer.site'].forEach(q => { $(q).innerHTML = $(q, doc).innerHTML; }); $('#app').hidden = $('#app', doc).hidden;
    $('header nav').replaceWith(document.importNode($('header nav', doc), true)); $('header .mark').setAttribute('href', $('header .mark', doc).getAttribute('href'));
    root.lang = doc.documentElement.lang; root.dir = doc.documentElement.dir; root.dataset.page = doc.documentElement.dataset.page; root.className = doc.documentElement.className; foot(); document.dispatchEvent(new Event('page'));
    if (was !== root.lang) document.dispatchEvent(new Event('language'));
  }
  function set(p, doc) { // address, title, menu and the language link
    cur = p; document.title = PAGES[p][0] + (p === '/' || p === '/en' ? '' : N); window.trackPage(p, PAGES[p][0]);
    document.querySelectorAll('header nav a').forEach(a => { if (a.getAttribute('href') === p) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (doc) { $('header .lang').replaceWith(document.importNode($('header .lang', doc), true)); $('meta[name=description]').content = $('meta[name=description]', doc).content; }
  }
  function show(p, smooth) {
    const el = PAGES[p][2] && document.getElementById(PAGES[p][2]), behavior = smooth && !calm ? 'smooth' : 'instant';
    if (!el) { window.scrollTo({ top: 0, behavior }); return; }
    el.scrollIntoView({ block: 'start', behavior }); const h = $('h2', el); h.tabIndex = -1; h.focus({ preventScroll: true });
  }
  // Every click is a step for the back button. A step remembers its page (p), how far down you were (y) and, in the calculator, the open question (q, js/app.js).
  function mark(p) { history.replaceState({ ...history.state, p: cur, y: Math.round(scrollY) }, ''); history.pushState({ p }, '', stay ? location.href : p); }
  async function go(p, push, keep, y) { // y: coming back, so go to where you were
    const mine = ++turn, same = view(p) === root.dataset.page;
    if (same) { if (push && p !== cur) mark(p); set(p); if (y == null) show(p, push); else window.scrollTo({ top: y, behavior: 'instant' }); }
    let doc; try { doc = await load(p); } catch (e) { if (!same) location.href = p; return; }
    if (mine !== turn) return; // another link was clicked meanwhile
    if (!same) { if (push) mark(p); put(doc); }
    set(p, doc); if (!same && y != null) window.scrollTo({ top: y, behavior: 'instant' }); else if (!same && !keep) show(p);
  }
  function foot() { if (path() === '/truten') $('footer.site').insertAdjacentHTML('beforeend', '<p>' + (root.lang === 'en' ? 'A calculator from Truten.' : 'En räknare från Truten.') + '</p>'); }
  function jump(id) { // a link to a part of the same text (#ranking): scroll there, and back returns to the link. a: such a step
    const el = document.getElementById(id); if (!el) return;
    history.replaceState({ ...history.state, p: cur, y: Math.round(scrollY), a: 1 }, ''); el.scrollIntoView({ block: 'start', behavior: 'instant' });
    history.pushState({ p: cur, y: Math.round(scrollY), a: 1 }, ''); const h = $('h2', el); h.tabIndex = -1; h.focus({ preventScroll: true });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'), p = a && a.getAttribute('href'); if (p && /^#./.test(p)) { e.preventDefault(); jump(p.slice(1)); return; }
    if (!PAGES[p] || !PAGES[cur] || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); go(p, true, a.matches('.lang') && !PAGES[p][2] && !PAGES[cur][2] && !PAGES[p][1] === !PAGES[cur][1]); // switching language keeps your place
  });
  document.addEventListener('pointerover', e => { const a = e.target.closest && e.target.closest('a[href]'), p = a && a.getAttribute('href'); if (PAGES[p]) load(p).catch(() => {}); }); // ready before the click
  history.scrollRestoration = 'manual'; window.addEventListener('pagehide', () => { history.scrollRestoration = 'auto'; }); // a reload keeps its place
  window.addEventListener('popstate', e => { const t = e.state || {}, p = t.p || (stay ? '/' : path()); if (PAGES[p] && p !== cur) go(p, false, false, t.y); else if (t.a) window.scrollTo({ top: t.y, behavior: 'instant' }); }); // back within the questions: js/app.js
  ['wheel', 'touchmove', 'keydown', 'click'].forEach(t => window.addEventListener(t, () => { moved = true; }, { passive: true }));
  if (PAGES[cur] && PAGES[cur][2]) { const start = cur; show(start); document.addEventListener('calculator-ready', () => { if (!moved && cur === start) show(start); }); }
  foot(); if (PAGES[cur]) window.trackPage(cur, PAGES[cur][0]);
})();
