// js/tongues.js: a visitor whose browser is set to one of the languages of the guide for parents gets the yellow button on the first page in that language, straight to
// the guide in it, and sees that language first in the guide. Nothing is saved or sent. window.TONGUES is written by tools/build.js: code: [the button, its direction].
(function () {
  'use strict';
  const T = window.TONGUES, wants = (navigator.languages || [navigator.language || '']).map(l => l.toLowerCase().split('-')[0]).map(l => l === 'prs' ? 'fa' : l), code = wants.find(l => T[l]); // prs is Dari
  if (!code) return;
  function draw() {
    const page = document.documentElement.dataset.page, to = '/en/parents/' + code, own = document.querySelector('.tongues a[href="' + to + '"]'); if (own) own.classList.add('mine');
    const lede = document.querySelector('#intro .lede'); if (page !== '/' && page !== '/en' || !lede) return;
    let a = lede.querySelector('a[href^="/en/parents"]'); if (!a) { a = document.createElement('a'); lede.append(' ', a); } // the Swedish page has no button for others
    a.setAttribute('href', to); a.lang = code; a.dir = T[code][1]; a.textContent = T[code][0];
  }
  document.addEventListener('page', draw); draw();
})();
