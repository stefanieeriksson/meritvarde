// js/track.js: counts what happens on the site, without cookies: nothing is saved on the visitor's device. Notes are sent to our own endpoint (tracking/server.js),
// which passes them on to BigQuery and Google Analytics. window.TRACK is the endpoint's address (tools/build.js); while it is empty nothing is sent.
// Only visits to meritvarde.nu are counted: not the preview, not Netlify's own addresses, not a computer at home.
// A new event is one line: track('name', { detail: 'value' }). Never send grades, meritvärde or anything a visitor has typed. The events: tracking/README.md.
(function () {
  'use strict';
  const URL_ = window.TRACK, IDLE = 30 * 60e3; window.track = () => {}; window.trackPage = () => {};
  if (!URL_ || !navigator.sendBeacon || !/^(www\.)?meritvarde\.nu$/.test(location.hostname)) return;
  const host = location.hostname, now = () => Date.now(), nav = (performance.getEntriesByType('navigation')[0] || {}).type;
  let from = {}; try { const r = new URL(document.referrer); from = { host: r.hostname, url: r.origin + r.pathname }; } catch (e) { /* no referrer */ }
  const own = from.host === host, utm = {}; new URLSearchParams(location.search).forEach((v, k) => { const m = /^utm_(source|medium|campaign|term|content)$/.exec(k); if (m) utm[m[1]] = v.slice(0, 100); });
  // The visit is a number that lives as long as the page is open. joined: this page was reloaded or opened from another page of ours, so the endpoint can join the two.
  let visit = now(), joined = own || nav === 'reload' || nav === 'back_forward', n = 0, last = now(), queue = [], timer = 0;
  let page = '', title = '', active = 0, since = document.hidden ? 0 : now(), seen = 0, deep = 0; // active: ms in view since the last event. seen: the same for the page
  function tick() { if (since) { const t = now(); active += t - since; seen += t - since; since = t; } }
  function flush() {
    clearTimeout(timer); timer = 0; if (!queue.length) return;
    const body = { v: visit, joined, host, lang: document.documentElement.lang, ref: own ? '' : from.url || '', utm, now: now(), events: queue }; queue = [];
    navigator.sendBeacon(URL_, JSON.stringify(body)); // as plain text, so the browser asks nothing first
  }
  window.track = function (name, details) {
    tick(); if (now() - last > IDLE) { flush(); visit = now(); joined = false; n = 0; active = 0; }
    last = now(); queue.push({ name, n: ++n, t: last, page, title, active, details: details || {} }); active = 0;
    if (queue.length >= 20) flush(); else if (!timer) timer = setTimeout(flush, 1500);
  };
  function leave() { tick(); if (page && seen > 0) window.track('page_leave', { seconds: Math.round(seen / 1000), scrolled: deep }); seen = 0; }
  window.trackPage = function (p, t) { // called by js/pages.js for every page that is shown
    if (p === page) return; leave(); page = p; title = t; deep = 0; window.track('page_view');
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { leave(); since = 0; flush(); } else since = now(); });
  window.addEventListener('pagehide', () => { leave(); since = 0; flush(); });
  window.addEventListener('scroll', () => { const h = document.documentElement.scrollHeight - innerHeight; if (h > 0) deep = Math.max(deep, Math.min(100, Math.round(scrollY / h * 10) * 10)); }, { passive: true });

  // Clicks. In the capture phase, so that the page is still the one that was clicked on.
  const words = e => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 100);
  const BUTTONS = [['.lede a[href^="/en/parents"]', 'parents'], ['.areas a', 'programme card'], ['.cards a', 'text card'], ['.go a', 'under an answer'], ['.next .cta', 'bottom of the page'], ['header nav a', 'menu'], ['header .mark', 'logo'], ['header .my', 'your number'], ['main a', 'in the text']];
  document.addEventListener('click', e => {
    const s = e.target.closest('.faq summary'); if (s && !s.parentElement.open) window.track('question_opened', { question: words(s) });
    const a = e.target.closest('a[href]'); if (!a) return; const to = a.getAttribute('href');
    if (a.matches('.lang, .tongues a')) window.track('language_switch', { from: document.documentElement.lang, to: a.hreflang, where: a.matches('.lang') ? 'header' : 'parents page' });
    else if (a.hostname !== host) { window.track('link_out', { to: a.hostname }); flush(); }
    else { const b = BUTTONS.find(x => a.matches(x[0])); if (b) window.track('button_clicked', { button: b[1], to, ...(b[1] === 'parents' && { button_language: a.lang || document.documentElement.lang }) }); }
  }, true);
  // Errors in our own scripts, at most five for each visit
  let errors = 0; const broke = (m, f, l) => { if (errors++ < 5) window.track('site_error', { message: String(m).slice(0, 100), where: (f || '').replace(location.origin, '') + (l ? ':' + l : '') }); };
  window.addEventListener('error', e => { if (e.filename && e.filename.startsWith(location.origin)) broke(e.message, e.filename, e.lineno); });
  window.addEventListener('unhandledrejection', e => broke(e.reason && e.reason.message || e.reason));
})();
