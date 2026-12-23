// js/pages.js: one app, with a page of its own for each address (made by tools/build.js). A link swaps the texts around the calculator and changes the
// address, the title and the language, with no reload; the calculator stays where it is. Page views can be counted in go() later.
(function () {
  'use strict';
  const root = document.documentElement, $ = (q, d) => (d || document).querySelector(q), docs = {};
  const path = () => location.pathname.replace(/(.)\/$/, '$1'), stay = /^\/(design|truten|\d+)$/.test(path()); // at these the address stays, and with it the circles, the design or Truten
  const isPage = a => /^\/[a-z0-9/-]*$/.test(a.getAttribute('href') || '') && !a.target;
  let turn = 0;
  function load(p) { return docs[p] || (docs[p] = fetch(p).then(r => { if (!r.ok) throw new Error(p); return r.text(); }).then(t => new DOMParser().parseFromString(t, 'text/html')).catch(e => { delete docs[p]; throw e; })); }
  function put(doc) {
    const was = root.lang; ['#intro', '#below'].forEach(q => { $(q).innerHTML = $(q, doc).innerHTML; });
    ['header nav', 'header .lang'].forEach(q => $(q).replaceWith(document.importNode($(q, doc), true)));
    $('header .mark').setAttribute('href', $('header .mark', doc).getAttribute('href')); $('meta[name=description]').content = $('meta[name=description]', doc).content;
    document.title = doc.title; root.lang = doc.documentElement.lang; root.dataset.page = doc.documentElement.dataset.page; foot();
    if (was !== root.lang) document.dispatchEvent(new Event('language'));
  }
  async function go(p, push, keep) {
    const mine = ++turn; let doc; try { doc = await load(p); } catch (e) { location.href = p; return; }
    if (mine !== turn) return; // another link was clicked meanwhile
    if (push && !stay && path() !== p) history.pushState(null, '', p);
    put(doc); if (keep) return;
    window.scrollTo({ top: 0, behavior: 'instant' }); const h = $('#intro h1'); h.tabIndex = -1; h.focus({ preventScroll: true });
  }
  function foot() { if (path() === '/truten') $('footer.site').innerHTML = '<p>' + (root.lang === 'en' ? 'A calculator from Truten.' : 'En räknare från Truten.') + '</p>'; }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-calc]')) { $('#intro .calc').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); return; }
    const a = e.target.closest('a[href]'); if (!a || !isPage(a) || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); const p = a.getAttribute('href'); if (p === root.dataset.page) window.scrollTo({ top: 0, behavior: 'smooth' }); else go(p, true, a.matches('.lang'));
  });
  document.addEventListener('pointerover', e => { const a = e.target.closest && e.target.closest('header a[href]'); if (a && isPage(a)) load(a.getAttribute('href')).catch(() => {}); }); // ready before the click
  history.scrollRestoration = 'manual'; window.addEventListener('pagehide', () => { history.scrollRestoration = 'auto'; }); // a reload keeps its place
  window.addEventListener('popstate', () => { if (!stay && path() !== root.dataset.page) go(path()); }); // back within the questions: js/app.js
  foot();
})();
