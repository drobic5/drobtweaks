// Vercel serverless function: POST /api/apply
// Receives a creator application ("Promote our tweaks"), saves it to your database (so the Creators tab in the
// admin panel can list it) and emails it to you through Resend.
// Your inbox address is never in the website files. It only lives in the Vercel variable APPLY_TO.
//
// Env vars (Vercel -> Settings -> Environment Variables):
//   APPLY_TO         (required)  where applications are delivered. Several addresses: separate with commas.
//                                Leave it unset and this endpoint answers "closed" (nothing is sent).
//   RESEND_API_KEY   (required)  the same Resend key api/subscribe.js already uses
//   FROM_EMAIL       (optional)  default: DROB TWEAKS <hello@drobtweaks.com> (must be a sender Resend has verified)
//   FIREBASE_SECRET  (needed to SAVE applications) the database secret, same variable api/launcher.js uses.
//                    Without it the application is only emailed, as before.
//   FIREBASE_URL     (optional)  default: https://drobtweaks-default-rtdb.firebaseio.com

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TIKTOK_RE = /^[A-Za-z0-9._]{2,24}$/;
const RANGES = ['Under 1K', '1K to 5K', '5K to 20K', '20K to 100K', '100K or more'];
const NICHES = ['Gaming clips', 'PC tech and optimization', 'Setups and builds', 'Something else'];
const USED = ['I own one or more', 'I tried the free trial', 'Not yet'];

// Light per-instance rate limit (a serverless instance forgets this when it restarts, so it only stops casual spam).
const hits = new Map();
const WINDOW = 10 * 60 * 1000, MAX_HITS = 3;
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW);
  if (list.length >= MAX_HITS) { hits.set(ip, list); return true; }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 500) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW)) hits.delete(k);
  return false;
}

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function row(label, valueHtml) {
  return `<tr><td style="padding:10px 14px;border-bottom:1px solid #2a2320;color:#9d9a92;font-size:13px;width:170px;vertical-align:top">${esc(label)}</td>` +
         `<td style="padding:10px 14px;border-bottom:1px solid #2a2320;color:#f6f5ef;font-size:14px;line-height:1.5">${valueHtml}</td></tr>`;
}

function buildEmail(a) {
  const tt = `https://www.tiktok.com/@${a.tiktok}`;
  const link = (u) => `<a href="${esc(u)}" style="color:#ff6a3d">${esc(u)}</a>`;
  const rows = [
    row('Name', esc(a.name)),
    row('Email', `<a href="mailto:${esc(a.email)}" style="color:#ff6a3d">${esc(a.email)}</a>`),
    row('Discord', esc(a.discord)),
    row('TikTok', link(tt) + ` &nbsp;(@${esc(a.tiktok)})`),
    row('Followers', esc(a.followers)),
    row('Avg views / video', esc(a.views)),
    row('Best video', a.best ? link(a.best) : '<span style="color:#6f6c66">not given</span>'),
    row('Other channels', a.other ? esc(a.other) : '<span style="color:#6f6c66">not given</span>'),
    row('Posts mostly', esc(a.niche)),
    row('Uses DROB apps', esc(a.used)),
    row('Main games', a.games ? esc(a.games) : '<span style="color:#6f6c66">not given</span>'),
    row('Promotion plan', esc(a.plan).replace(/\n/g, '<br>')),
  ].join('');
  const html = `<!doctype html><html><body style="margin:0;background:#0b0907;padding:28px 12px;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#14100d;border:1px solid #2a2320;border-radius:14px;overflow:hidden">
<tr><td style="padding:22px 14px 6px 14px;color:#ff6a3d;font-size:12px;letter-spacing:3px">DROBTWEAKS CREATOR APPLICATION</td></tr>
<tr><td style="padding:0 14px 14px 14px;color:#ffffff;font-size:22px;font-weight:700">@${esc(a.tiktok)} &middot; ${esc(a.followers)} followers</td></tr>
<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr>
<tr><td style="padding:14px;color:#6f6c66;font-size:12px">Reply to this email to answer the applicant directly.</td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    'DROBTWEAKS creator application', '',
    `Name: ${a.name}`, `Email: ${a.email}`, `Discord: ${a.discord}`, `TikTok: ${tt}`,
    `Followers: ${a.followers}`, `Avg views per video: ${a.views}`,
    `Best video: ${a.best || '-'}`, `Other channels: ${a.other || '-'}`,
    `Posts mostly: ${a.niche}`, `Uses DROB apps: ${a.used}`, `Main games: ${a.games || '-'}`, '',
    'Promotion plan:', a.plan,
  ].join('\n');
  return { html, text };
}

// Saves the application under promo_apps/<id> with the database secret (the database is closed to everyone else).
// Best effort: a database problem must never lose the application, the email still goes out.
async function save(a) {
  const secret = process.env.FIREBASE_SECRET;
  if (!secret) return false;
  const base = (process.env.FIREBASE_URL || 'https://drobtweaks-default-rtdb.firebaseio.com').replace(/\/$/, '');
  const id = Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  const rec = { ...a, created: new Date().toISOString(), status: 'new', note: '' };
  try {
    const r = await fetch(`${base}/promo_apps/${id}.json?auth=${encodeURIComponent(secret)}`, {
      method: 'PUT', body: JSON.stringify(rec), signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) { console.error('save failed', r.status); return false; }
    return true;
  } catch (e) { console.error('save error', e && e.name); return false; }
}

async function mail(a, to, key) {
  const { html, text } = buildEmail(a);
  const from = process.env.FROM_EMAIL || 'DROB TWEAKS <hello@drobtweaks.com>';
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to,
        reply_to: a.email,
        subject: `Creator application: @${a.tiktok} (${a.followers} followers)`,
        html,
        text,
      }),
    });
    if (!r.ok) { console.error('resend send failed', r.status, await r.text()); return false; }
    return true;
  } catch (e) { console.error('resend error', e); return false; }
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method' });
  }

  const to = String(process.env.APPLY_TO || '').split(',').map((s) => s.trim()).filter(Boolean);
  const key = process.env.RESEND_API_KEY;
  if (!to.length) return res.status(503).json({ ok: false, error: 'closed' });
  if (!key) return res.status(500).json({ ok: false, error: 'not_configured' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};

  // honeypot (hidden field) and a "filled in too fast to be a person" check: answer ok, send nothing
  if (body.website) return res.status(200).json({ ok: true });
  if (Number(body.t) < 3000) return res.status(200).json({ ok: true });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  if (limited(ip)) return res.status(429).json({ ok: false, error: 'rate' });

  const a = {
    name: clean(body.name, 60),
    email: clean(body.email, 120).toLowerCase(),
    discord: clean(body.discord, 40),
    tiktok: clean(body.tiktok, 60).replace(/^https?:\/\/(www\.)?tiktok\.com\//i, '').replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/^@+/, ''),
    followers: clean(body.followers, 20),
    views: clean(body.views, 20),
    other: clean(body.other, 300),
    best: clean(body.best, 300),
    niche: clean(body.niche, 40),
    used: clean(body.used, 40),
    games: clean(body.games, 120),
    plan: clean(body.plan, 1200),
  };

  const bad = (field) => res.status(400).json({ ok: false, error: 'invalid', field });
  if (a.name.length < 2) return bad('name');
  if (!EMAIL_RE.test(a.email)) return bad('email');
  if (a.discord.length < 2) return bad('discord');
  if (!TIKTOK_RE.test(a.tiktok)) return bad('tiktok');
  if (!RANGES.includes(a.followers)) return bad('followers');
  if (!RANGES.includes(a.views)) return bad('views');
  if (a.best && !/^https?:\/\/[^\s"'<>]+$/i.test(a.best)) return bad('best');
  if (!NICHES.includes(a.niche)) return bad('niche');
  if (!USED.includes(a.used)) return bad('used');
  if (a.plan.length < 40) return bad('plan');

  // the application counts as received when it was saved OR emailed (both failing is the only error)
  const [saved, sent] = await Promise.all([save(a), mail(a, to, key)]);
  if (!saved && !sent) return res.status(502).json({ ok: false, error: 'send_failed' });
  return res.status(200).json({ ok: true });
};
