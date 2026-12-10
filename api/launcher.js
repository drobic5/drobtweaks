// Vercel serverless function: POST /api/launcher
// The DROB Launcher talks to this instead of to the database and GitHub directly, so:
//   - the app zips live in a PRIVATE GitHub repo that nobody else can open,
//   - a download link is only handed out after the license key is checked, and it expires within minutes,
//   - the key is locked to the first PC that uses it (the same "hwid" rule the apps use).
//
// Body (JSON): { action: "activate" | "check" | "download" | "login" | "session", key, pc, app?, version? }
//   activate  checks the key and locks it to this PC the first time
//   check     checks the key quietly, never writes (used when the launcher starts)
//   download  same checks, then returns { ok: true, url } for app + version (needs app and version)
//   login     used by the APPS when you type your key: same checks, needs app, locks the PC, counts the login,
//             marks a one-time key as used, returns { name }
//   session   used by the APPS every 30 s while they run: same checks, needs app, never writes
// Answer (JSON): { ok, reason, app, owner, url?, name? }.  reason: invalid | banned | expired | other_pc | used | unavailable | network
//
// Env vars (Vercel -> Settings -> Environment Variables):
//   GITHUB_TOKEN     (required for downloads) fine-grained token, ONLY the releases repo, "Contents: Read-only"
//   GITHUB_REPO      (required for downloads) for example drobic5/drob-releases  (must be a private repo)
//   GITHUB_TAG       (optional) release tag that holds the zips, default: apps
//   KEY_SECRET       (optional) the secret your admin panel uses to make keys. When set, a key only counts if its
//                    record really matches that secret, so a key someone typed straight into the database is refused.
//   FIREBASE_URL     (optional) default: https://drobtweaks-default-rtdb.firebaseio.com
//   FIREBASE_SECRET  (optional) real database secret, so this function still works after you close the database
//   GITHUB_API       (optional, tests only) default: https://api.github.com

const crypto = require('crypto');

// Keep this table in step with the launcher's config.py and the admin panel.
const PRODUCTS = {
  tweaks:  { prefix: 'DTW',  path: 'keys_tweaks',  salt: 'tw', asset: 'DROBTWEAKS' },
  tool:    { prefix: 'DROB', path: 'keys',         salt: '',   asset: 'DROB-TOOL', legacy: true },
  zd:      { prefix: 'DZD',  path: 'keys_zd',      salt: 'zd', asset: 'DROB-ZD' },
  debloat: { prefix: 'DDB',  path: 'keys_debloat', salt: 'db', asset: 'DROB-DEBLOAT' },
  reg:     { prefix: 'DRG',  path: 'keys_reg',     salt: 'rg', asset: 'DROB-REG' },
  boost:   { prefix: 'DBS',  path: 'keys_boost',   salt: 'bs', asset: 'DROB-BOOST' },   // Discord server boosters; the key runs out (admin panel: months)
};
const OWNER = { prefix: 'OWNER', path: 'keys_owner', salt: 'ow' };

// [prefix, app, path, salt], longest prefix first
const TABLE = [...Object.entries(PRODUCTS).map(([app, p]) => [p.prefix, app, p.path, p.salt]),
               [OWNER.prefix, 'owner', OWNER.path, OWNER.salt]].sort((a, b) => b[0].length - a[0].length);

const VERSION_RE = /^\d+(\.\d+){0,3}$/;
const LEGACY_RE = /^[A-Z0-9-]{6,64}$/;

function match(flat) {
  for (const [prefix, app, path, salt] of TABLE) {
    if (flat.startsWith(prefix) && flat.length === prefix.length + 12 && /^[A-Z0-9]+$/.test(flat)) return { prefix, app, path, salt };
  }
  return null;
}

// 'dzd abcd_ef01-2345' -> 'DZD-ABCD-EF01-2345'; '' when it cannot be a key. Same rules as the launcher.
function normalize(key) {
  const raw = String(key == null ? '' : key);
  if (raw.length > 80) return '';
  const flat = raw.replace(/[\s_-]+/g, '').toUpperCase();
  const m = match(flat);
  if (m) { const b = flat.slice(m.prefix.length); return [m.prefix, b.slice(0, 4), b.slice(4, 8), b.slice(8, 12)].join('-'); }
  if (TABLE.some(([p]) => flat.startsWith(p)) && !flat.startsWith(PRODUCTS.tool.prefix)) return '';
  const k = raw.replace(/\s+/g, '').toUpperCase().replace(/_/g, '-');
  return LEGACY_RE.test(k) ? k : '';
}

function derive(username, prefix, salt) {
  const h = crypto.createHash('sha256').update(String(username).toLowerCase().trim() + process.env.KEY_SECRET + salt).digest('hex').toUpperCase();
  return `${prefix}-${h.slice(0, 4)}-${h.slice(4, 8)}-${h.slice(8, 12)}`;
}

const fb = () => (process.env.FIREBASE_URL || 'https://drobtweaks-default-rtdb.firebaseio.com').replace(/\/$/, '');
const fbAuth = () => (process.env.FIREBASE_SECRET ? `?auth=${encodeURIComponent(process.env.FIREBASE_SECRET)}` : '');

async function timed(url, opts = {}, ms = 8000) {
  return fetch(url, { ...opts, signal: AbortSignal.timeout(ms) });
}

// Returns { ok, reason, app, owner }. Writes the PC lock only when bind is true.
async function verify(key, pc, bind, want) {
  const k = normalize(key);
  if (!k || !/^[a-f0-9]{32}$/.test(String(pc || ''))) return { ok: false, reason: 'invalid' };
  const flat = k.replace(/-/g, '');
  const m = match(flat);
  const path = m ? m.path : PRODUCTS.tool.path;           // an old free-form key lives with DROB TOOL
  let app = m ? m.app : 'tool';
  const url = `${fb()}/${path}/${k.replace(/-/g, '_')}.json${fbAuth()}`;
  let rec;
  try {
    const r = await timed(url);
    if (r.status >= 500) return { ok: false, reason: 'network' };
    if (r.status !== 200) return { ok: false, reason: 'invalid' };
    rec = await r.json();
  } catch (e) { return { ok: false, reason: 'network' }; }
  if (!rec || typeof rec !== 'object' || rec.error) return { ok: false, reason: 'invalid' };
  if (process.env.KEY_SECRET) {                            // refuse records that were typed into the database by hand
    const seed = String(rec.seed || rec.username || '');   // sell.app stock keys keep the name they were made from in "seed"
    if (!m || !seed || derive(seed, m.prefix, m.salt) !== k) return { ok: false, reason: 'invalid' };
  }
  const owner = app === 'owner';
  if (!owner) {
    const prod = String(rec.product || '').toLowerCase();
    if (PRODUCTS[prod]) app = prod;
  }
  if (want && !owner && app !== want) return { ok: false, reason: 'invalid', app, owner };   // a ZD key never opens another app, and never gets its PC locked by trying
  if (rec.banned) return { ok: false, reason: 'banned' };
  if (rec.expires) {
    const t = Date.parse(rec.expires);
    if (Number.isNaN(t)) return { ok: false, reason: 'invalid' };
    if (Date.now() > t) return { ok: false, reason: 'expired' };
  }
  if (owner) return { ok: true, app: 'owner', owner: true, rec, url };   // owner key: any PC, never locked
  const bound = String(rec.hwid || '');
  if (bound && bound !== pc) return { ok: false, reason: 'other_pc' };
  if (!bound && bind) {
    try {
      const r = await timed(url, { method: 'PATCH', body: JSON.stringify({ hwid: pc, bound_at: new Date().toISOString() }) });
      if (!r.ok) return { ok: false, reason: 'network' };   // never unlock without having written the lock
    } catch (e) { return { ok: false, reason: 'network' }; }
  }
  return { ok: true, app, owner: false, rec, url };
}

// What an app shows after you log in. Stock keys made for Sell.app carry the name "sellapp", which is not a person.
function displayName(rec) {
  const n = String((rec && (rec.username || rec.name || rec.buyer)) || '').trim();
  return n.toLowerCase() === 'sellapp' ? '' : n.slice(0, 60);
}

// The bookkeeping the apps used to write into the database themselves (they no longer can).
async function recordLogin(v) {
  const rec = v.rec || {};
  if (v.owner) return { ok: true };
  if (rec.one_time && rec.used) return { ok: false, reason: 'used' };
  const upd = { last_seen: new Date().toISOString(), use_count: (Number(rec.use_count) || 0) + 1 };
  if (rec.one_time) upd.used = true;
  try { await timed(v.url, { method: 'PATCH', body: JSON.stringify(upd) }); } catch (e) { /* a valid key stays valid if the counter could not be written */ }
  return { ok: true };
}

// A short-lived link to one zip in the private repo. The token never leaves this function.
async function downloadLink(app, version) {
  const repo = process.env.GITHUB_REPO, token = process.env.GITHUB_TOKEN;
  if (!repo || !token) return { ok: false, reason: 'unavailable', detail: `server is missing ${[!repo && 'GITHUB_REPO', !token && 'GITHUB_TOKEN'].filter(Boolean).join(' and ')}` };
  if (!PRODUCTS[app] || !VERSION_RE.test(String(version))) return { ok: false, reason: 'unavailable', detail: `bad app or version (${app} ${version})` };
  const api = (process.env.GITHUB_API || 'https://api.github.com').replace(/\/$/, '');
  const tag = process.env.GITHUB_TAG || 'apps';
  const head = { Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'drob-launcher-api' };
  try {
    const rel = await timed(`${api}/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`, { headers: { ...head, Accept: 'application/vnd.github+json' } });
    if (rel.status !== 200) return { ok: false, reason: 'unavailable', detail: `GitHub answered ${rel.status} for release "${tag}" in ${/^[\w.-]+\/[\w.-]+$/.test(repo) ? repo : "(GITHUB_REPO is not written as owner/repo)"}` };
    const name = `${PRODUCTS[app].asset}-${version}.zip`;
    const asset = ((await rel.json()).assets || []).find((a) => a.name === name);
    if (!asset) return { ok: false, reason: 'unavailable', detail: `${name} is not attached to release "${tag}"` };
    const a = await timed(`${api}/repos/${repo}/releases/assets/${asset.id}`, { headers: { ...head, Accept: 'application/octet-stream' }, redirect: 'manual' });
    const loc = a.headers.get('location');
    if (a.status >= 300 && a.status < 400 && loc) return { ok: true, url: loc };
    try { await a.body?.cancel(); } catch (e) { /* ignore */ }
    return { ok: false, reason: 'unavailable', detail: `GitHub answered ${a.status} for the file ${name}` };
  } catch (e) { return { ok: false, reason: 'network', detail: `could not reach GitHub (${e && e.name})` }; }
}

// best-effort limiter (each serverless instance keeps its own count)
const hits = new Map();
function limited(ip) {
  const now = Date.now(), win = hits.get(ip) || [];
  const recent = win.filter((t) => now - t < 60000);
  recent.push(now); hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > (Number(process.env.RATE_LIMIT) || 40);
}

// When the key runs out (ISO text) or null. Owner keys and keys with no end date answer null. Apps show "days left" from it.
const endOf = (v) => (v && !v.owner && v.rec && v.rec.expires ? String(v.rec.expires) : null);

async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false, reason: 'method' }); }
  const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0] || req.socket?.remoteAddress || 'x').trim();
  if (limited(ip)) return res.status(429).json({ ok: false, reason: 'network' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (!b || typeof b !== 'object') return res.status(400).json({ ok: false, reason: 'invalid' });
  const action = String(b.action || '');
  if (!['activate', 'check', 'download', 'login', 'session'].includes(action)) return res.status(400).json({ ok: false, reason: 'invalid' });

  const forApp = action === 'login' || action === 'session';
  const want = forApp ? String(b.app || '') : '';
  if (forApp && !PRODUCTS[want]) return res.status(200).json({ ok: false, reason: 'invalid', app: null, owner: false });
  const v = await verify(b.key, b.pc, action !== 'check' && action !== 'session', want);
  if (!v.ok) return res.status(200).json({ ok: false, reason: v.reason, app: null, owner: false });
  if (forApp) {
    if (action === 'session') return res.status(200).json({ ok: true, reason: null, app: v.app, owner: v.owner, expires: endOf(v) });
    const l = await recordLogin(v);
    if (!l.ok) return res.status(200).json({ ok: false, reason: l.reason, app: v.app, owner: v.owner });
    return res.status(200).json({ ok: true, reason: null, app: v.app, owner: v.owner, name: displayName(v.rec), expires: endOf(v) });
  }
  if (action !== 'download') return res.status(200).json({ ok: true, reason: null, app: v.app, owner: v.owner, expires: endOf(v) });

  const app = String(b.app || '');
  if (!PRODUCTS[app] || !(v.owner || v.app === app)) return res.status(200).json({ ok: false, reason: 'invalid', app: v.app, owner: v.owner });
  const d = await downloadLink(app, b.version);
  if (!d.ok) return res.status(200).json({ ok: false, reason: d.reason, app: v.app, owner: v.owner, ...(v.owner && d.detail ? { detail: d.detail } : {}) });   // the reason is shown to owner keys only
  return res.status(200).json({ ok: true, reason: null, app: v.app, owner: v.owner, url: d.url, expires: endOf(v) });
}

module.exports = handler;
module.exports._test = { normalize, derive, verify, downloadLink };
