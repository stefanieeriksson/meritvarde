// tracking/server.js: the endpoint that js/track.js sends to. It runs on Google Cloud Run in Belgium. It is simple on purpose: it takes any event name with any
// details, adds what the browser sends by itself (browser, system, kind of device), makes a visitor code, and passes everything on to BigQuery and Google Analytics.
// The IP address is used for the code and the limit on how much one address may send. It is sent on to Google Analytics, which makes it into a country and a city
// (Stefanie, 25 Dec 2026), but never saved in BigQuery. No packages. How to set it up: tracking/README.md.
'use strict';
const http = require('http'), { createHmac } = require('crypto'), env = process.env;
const ORIGINS = new RegExp(env.ORIGINS || '^https://((www\\.)?meritvarde\\.nu|(preview--)?meritvardenu\\.netlify\\.app)$'), LIVE = /(^|\.)meritvarde\.nu$|^meritvardenu\.netlify\.app$/;
const IDLE = 30 * 60e3, PER_MINUTE = 1200, MAX = 40000, str = (v, n) => String(v == null ? '' : v).slice(0, n);

/* ---------- who ---------- */
// The same IP address, browser and language give the same code, for a month. Without the key (TRACK_KEY, a secret) it can't be counted backwards.
const visitorOf = (ip, h) => createHmac('sha256', (env.TRACK_KEY || 'test') + new Date().toISOString().slice(0, 7)).update([ip, h['user-agent'], h['accept-language']].join('|')).digest('hex').slice(0, 16);
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|curl|python|monitor/i;
const pick = (ua, xs) => { for (const [name, rx] of xs) { const m = rx.exec(ua); if (m) return [name, (m[1] || '').replace(/_/g, '.')]; } return ['', '']; };
function deviceOf(ua) {
  const [browser, browser_version] = pick(ua, [['Samsung Internet', /SamsungBrowser\/([\d]+)/], ['Edge', /Edg\w*\/(\d+)/], ['Opera', /OPR\/(\d+)/], ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Snapchat', /Snapchat\/(\d+)/], ['Instagram', /Instagram (\d+)/], ['TikTok', /musical_ly|BytedanceWebview|TikTok/], ['Facebook', /FBA[NV]/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Safari', /Version\/([\d.]+).*Safari/], ['Safari', /Safari/]]);
  const [os, os_version] = pick(ua, [['Chrome OS', /CrOS/], ['iOS', /(?:iPhone|CPU) OS ([\d_]+)/], ['Android', /Android ([\d.]+)/], ['Windows', /Windows NT ([\d.]+)/], ['macOS', /Mac OS X ([\d_.]+)/], ['Linux', /Linux/]]);
  return { browser, browser_version, os, os_version, device: /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? 'tablet' : /Mobi|iPhone/.test(ua) ? 'mobile' : 'desktop' };
}

/* ---------- which session ---------- */
// A visit is one session. A page that was reloaded, or opened from another page of ours, goes on with the session the same visitor just had.
const visits = new Map(), latest = new Map(), sent = new Map();
function sessionOf(v, joined, visitor, t) {
  const old = latest.get(visitor); let s = visits.get(v);
  if (!s) { s = joined && old && t - old.t < IDLE ? old : { id: v, n: 0, t }; visits.set(v, s); }
  s.t = t; latest.set(visitor, s); return s;
}
const sweep = setInterval(() => { const t = Date.now(); for (const m of [visits, latest]) for (const [k, s] of m) if (t - s.t > IDLE) m.delete(k); sent.clear(); }, 60e3); sweep.unref();
const tooMany = (ip, k) => { const x = (sent.get(ip) || 0) + k; sent.set(ip, x); return x > PER_MINUTE; }; // a whole school can share one address

/* ---------- where it came from ---------- */
function sourceOf(utm, ref) {
  if (utm.source) return { source: utm.source, medium: utm.medium || '(none)', campaign: utm.campaign || '', term: utm.term || '', content: utm.content || '' };
  let h = ''; try { h = new URL(ref).hostname.replace(/^www\./, ''); } catch (e) { return { source: '', medium: '', campaign: '', term: '', content: '' }; }
  const s = /(^|\.)(google|bing|duckduckgo|ecosia|yahoo|qwant|startpage)\./.exec(h), so = /(^|\.)(facebook|instagram|tiktok|reddit|linkedin|snapchat|youtube|t)\.(com|co)$/.exec(h);
  return { source: s ? s[2] : h, medium: s ? 'organic' : so ? 'social' : 'referral', campaign: '', term: '', content: '' };
}

/* ---------- a note becomes rows ---------- */
function rowsOf(b, ip, h) {
  const t0 = Date.now(), ua = str(h['user-agent'], 400), v = Number(b.v), host = str(b.host, 80); if (!Number.isSafeInteger(v) || v <= 0 || !Array.isArray(b.events)) return null;
  const visitor = visitorOf(ip, h), s = sessionOf(v, !!b.joined, visitor, t0), utm = {}, from = b.utm && typeof b.utm === 'object' ? b.utm : {}; for (const k of ['source', 'medium', 'campaign', 'term', 'content']) if (from[k]) utm[k] = str(from[k], 100);
  const late = Math.max(-864e5, Math.min(864e5, t0 - (Number(b.now) || t0))), same = { env: LIVE.test(host) ? 'live' : 'preview', visitor, session: s.id, ...sourceOf(utm, str(b.ref, 300)), referrer: str(b.ref, 300), ...deviceOf(ua), browser_language: str(h['accept-language'], 35).split(',')[0] }; // late: the visitor's clock is wrong
  return b.events.slice(0, 50).filter(e => e && /^[a-z][a-z0-9_]{0,39}$/.test(e.name)).map(e => {
    const d = {}; Object.entries(e.details && typeof e.details === 'object' ? e.details : {}).slice(0, 15).forEach(([k, x]) => { if (/^[a-z][a-z0-9_]{0,39}$/.test(k) && x !== '' && x != null) d[k] = typeof x === 'number' || typeof x === 'boolean' ? x : str(x, 100); });
    return { time: new Date(Math.min(t0, (Number(e.t) || t0) + late)).toISOString(), ...same, n: ++s.n, event: e.name, page: str(e.page, 200), title: str(e.title, 200), language: str(b.lang, 10), active_ms: Math.max(0, Math.min(36e5, Math.round(Number(e.active)) || 0)), details: d };
  });
}

/* ---------- passing it on ---------- */
let token = { t: 0 };
async function access() { // Cloud Run gives the program its own key to BigQuery, so there is none to keep
  if (Date.now() > token.t) { const r = await (await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', { headers: { 'Metadata-Flavor': 'Google' } })).json(); token = { v: r.access_token, t: Date.now() + (r.expires_in - 120) * 1000 }; }
  return token.v;
}
async function toBigQuery(rows) {
  if (!env.TABLE) return; const [p, d, t] = env.TABLE.split('.');
  const r = await fetch(`https://bigquery.googleapis.com/bigquery/v2/projects/${p}/datasets/${d}/tables/${t}/insertAll`, { method: 'POST', headers: { Authorization: 'Bearer ' + await access(), 'Content-Type': 'application/json' }, body: JSON.stringify({ rows: rows.map(x => ({ insertId: `${x.session}-${x.n}-${x.time}`, json: { ...x, details: JSON.stringify(x.details) } })) }) });
  const x = await r.json(); if (!r.ok || x.insertErrors) throw new Error('BigQuery: ' + JSON.stringify(x.error || x.insertErrors).slice(0, 400));
}
function gaBody(rows, ip) { // one note is one visitor. An event may have 25 details in Google Analytics, each up to 100 characters
  const f = rows[0], id = parseInt(f.visitor.slice(0, 8), 16) + '.' + parseInt(f.visitor.slice(8), 16), common = r => ({ session_id: String(r.session), engagement_time_msec: Math.max(1, r.active_ms), env: r.env, ...(r.env === 'preview' && { traffic_type: 'internal' }) }); // internal: a filter in Google Analytics can leave the preview out
  const events = rows.map(r => ({ name: r.event, timestamp_micros: Date.parse(r.time) * 1000, params: { ...common(r), page_location: ('https://meritvarde.nu' + r.page).slice(0, 100), page_title: r.title.slice(0, 100), page_language: r.language, ...(r.n === 1 && r.referrer && { page_referrer: r.referrer.slice(0, 100) }), ...r.details } }));
  if (f.n === 1 && f.source) { const c = { source: f.source, medium: f.medium }; for (const k of ['campaign', 'term', 'content']) if (f[k]) c[k] = f[k]; events.unshift({ name: 'campaign_details', timestamp_micros: Date.parse(f.time) * 1000, params: { ...common(f), ...c } }); }
  const device = { category: f.device, language: f.browser_language, operating_system: f.os, operating_system_version: f.os_version, browser: f.browser, browser_version: f.browser_version }; for (const k in device) if (!device[k]) delete device[k];
  return { client_id: id, ...(ip && { ip_override: ip }), consent: { ad_user_data: 'DENIED', ad_personalization: 'DENIED' }, device, events };
}
async function toGoogleAnalytics(rows, ip) {
  const ids = { live: env.GA_ID, preview: env.GA_ID_PREVIEW }, id = ids[rows[0].env]; if (!id || !env.GA_SECRET) return; const b = gaBody(rows, ip);
  for (let i = 0; i < b.events.length; i += 25) { const r = await fetch(`${env.GA_URL || 'https://region1.google-analytics.com/mp/collect'}?measurement_id=${id}&api_secret=${env.GA_SECRET}`, { method: 'POST', body: JSON.stringify({ ...b, events: b.events.slice(i, i + 25) }) }); if (!r.ok) throw new Error('Google Analytics: ' + r.status); }
}

/* ---------- the server ---------- */
const server = http.createServer((q, a) => {
  const origin = q.headers.origin || '', end = c => { a.writeHead(c, { 'Access-Control-Allow-Origin': ORIGINS.test(origin) ? origin : 'null', Vary: 'Origin' }); a.end(); };
  if (q.method === 'GET') { a.writeHead(200, { 'Content-Type': 'text/plain' }); a.end('ok'); return; }
  if (q.method !== 'POST' || !ORIGINS.test(origin)) return end(403); if (BOT.test(q.headers['user-agent'] || 'bot')) return end(204);
  let body = ''; q.on('data', x => { body += x; if (body.length > MAX) { end(413); q.destroy(); } });
  q.on('end', async () => {
    let rows; const ip = (q.headers['x-forwarded-for'] || q.socket.remoteAddress || '').split(',').pop().trim(); try { const b = JSON.parse(body); if (tooMany(ip, (b.events || []).length || 1)) return end(429); rows = rowsOf(b, ip, q.headers); } catch (e) { return end(400); }
    if (!rows) return end(400); if (rows.length) for (const r of await Promise.allSettled([toBigQuery(rows), toGoogleAnalytics(rows, ip)])) if (r.status === 'rejected') console.error(r.reason.message);
    if (env.SHOW) console.log(JSON.stringify(rows)); end(204); // answered last: Cloud Run may put the program to sleep after the answer
  });
});
if (require.main === module) server.listen(env.PORT || 8080); else module.exports = { rowsOf, gaBody, deviceOf, sourceOf };
