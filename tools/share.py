# tools/share.py: makes the picture that shows when someone shares a link (share/sv.png, share/en.png), from the site's own headline, logo and chart.
# Run it when the headline or the admission figures change: python3 tools/serve.py in one window, python3 tools/share.py in another. Needs playwright and Chrome.
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAKE = '''() => {
  const logo = getComputedStyle(document.querySelector('.mark img')).backgroundImage; // the logo as in the header, without a square around it
  const h1 = document.querySelector('h1').textContent, bars = document.querySelector('.land .all').getAttribute('d'), box = document.querySelector('.land svg').getAttribute('viewBox'), W = +box.split(' ')[2], H = +box.split(' ')[3], x = W * .72;
  document.body.innerHTML = `<div class="share"><div class="bar"><b class="logo"></b>Meritvärde.nu</div><p>${h1}</p>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><clipPath id="c"><rect width="${x}" height="${H}"/></clipPath><path d="${bars}" fill="var(--rest)"/><path d="${bars}" fill="var(--acc)" clip-path="url(#c)"/></svg><i></i></div>`;
  Object.assign(document.querySelector('.logo').style, { backgroundImage: logo, backgroundSize: '100% 100%' });
  const s = document.createElement('style');
  s.textContent = `body{margin:0;background:#fff}.share{position:relative;width:1200px;height:630px;overflow:hidden;background:#fff}
    .bar{display:flex;align-items:center;gap:14px;height:112px;padding:0 64px;background:var(--bar);border-bottom:6px solid var(--yel);color:var(--yel);font:800 56px/1 var(--head);letter-spacing:-.025em}.logo{width:80px;height:80px;margin-left:-12px}
    .share p{margin:44px 64px 0;max-width:none;color:var(--ink);font:700 88px/1 var(--head);letter-spacing:-.035em}
    .share svg{position:absolute;left:0;bottom:0;width:1200px;height:310px}.share i{position:absolute;left:859px;bottom:0;width:10px;height:330px;border-radius:10px 10px 0 0;background:var(--yel)}`;
  document.head.append(s);
}'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); g = b.new_page(viewport={'width': 1200, 'height': 630})
    for lang, address in (('sv', '/'), ('en', '/en')):
        g.goto('http://localhost:8130' + address); g.wait_for_selector('.land .all', state='attached'); g.evaluate(MAKE); g.wait_for_timeout(600)
        g.screenshot(path=os.path.join(ROOT, 'share', lang + '.png'))
    b.close()
