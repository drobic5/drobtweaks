/* Creator applications. The switch is promo.open in config.js.
   Closed: the home block stays faded ("Coming soon") and /promote shows a short notice.
   Open:   the block links to /promote and the form appears and sends to /api/apply. */
(function () {
  'use strict';
  var S = window.SITE || {};
  var open = !!(S.promo && S.promo.open);
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function $(s, r) { return (r || document).querySelector(s); }

  if (open) {
    $$('[data-promo-open]').forEach(function (e) { e.hidden = false; });
    $$('[data-promo-link]').forEach(function (e) { e.hidden = false; });
    $$('[data-promo-soon]').forEach(function (e) { e.hidden = true; });
    $$('[data-promo-card]').forEach(function (e) { e.classList.remove('soon'); });
    $$('[data-promo-tag]').forEach(function (e) { e.textContent = 'Creator program'; });
  }

  var form = $('#promo-form');
  if (!form || !open) return;

  var t0 = Date.now();
  var send = $('#promo-send'), banner = $('#promo-err'), done = $('#promo-done');
  var plan = $('#f-plan'), count = $('#c-plan');

  function val(n) { var el = form.elements[n]; return el ? String(el.value || '').trim() : ''; }
  function cleanTikTok(v) {
    v = String(v || '').trim().replace(/^https?:\/\/(www\.)?tiktok\.com\//i, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
    return v.replace(/^@+/, '');
  }
  function setErr(n, msg) {
    var box = $('[data-fld="' + n + '"]'), p = $('#e-' + n);
    if (box) box.classList.toggle('bad', !!msg);
    if (p) p.textContent = msg || '';
  }
  function check() {
    var bad = [], e;
    function need(n, msg) { if (msg) { setErr(n, msg); bad.push(n); } else setErr(n, ''); }
    var name = val('name'), email = val('email'), disc = val('discord'), tt = cleanTikTok(val('tiktok')), planV = val('plan'), best = val('best');
    need('name', name.length < 2 ? 'Enter your name.' : '');
    need('email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? '' : 'Enter a valid email address.');
    need('discord', disc.length < 2 ? 'Enter your Discord username.' : '');
    need('tiktok', /^[A-Za-z0-9._]{2,24}$/.test(tt) ? '' : 'Enter your TikTok username, for example drobtweaks.');
    need('followers', val('followers') ? '' : 'Choose a range.');
    need('views', val('views') ? '' : 'Choose a range.');
    need('best', !best || /^https?:\/\/\S+$/i.test(best) ? '' : 'Enter a full link starting with https://');
    need('niche', val('niche') ? '' : 'Choose one.');
    need('used', val('used') ? '' : 'Choose one.');
    need('plan', planV.length < 40 ? 'Write a few sentences (at least 40 characters).' : '');
    need('consent', form.elements.consent.checked ? '' : 'Please tick this box to continue.');
    return bad;
  }

  form.addEventListener('input', function (ev) {
    var f = ev.target && ev.target.closest && ev.target.closest('[data-fld]');
    if (f && f.classList.contains('bad')) { f.classList.remove('bad'); var p = $('.fe', f); if (p) p.textContent = ''; }
    if (ev.target === plan && count) count.textContent = plan.value.length + ' / 1200';
  });

  function fail(msg) {
    banner.innerHTML = msg;
    banner.hidden = false;
    send.disabled = false; send.textContent = 'Send application';
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    banner.hidden = true;
    var bad = check();
    if (bad.length) {
      var first = $('[data-fld="' + bad[0] + '"]');
      var ctl = first && $('input,select,textarea', first);
      if (ctl) { try { ctl.focus({ preventScroll: true }); } catch (e) { ctl.focus(); } }
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    send.disabled = true; send.textContent = 'Sending...';
    var data = {
      name: val('name'), email: val('email'), discord: val('discord'), tiktok: cleanTikTok(val('tiktok')),
      followers: val('followers'), views: val('views'), other: val('other'), best: val('best'),
      niche: val('niche'), used: val('used'), games: val('games'), plan: val('plan'),
      website: val('website'), t: Date.now() - t0
    };
    var discord = '<a data-discord href="' + (S.discord || '#') + '" target="_blank" rel="noopener">message us on Discord</a>';
    fetch('/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        if (x.s === 200 && x.j && x.j.ok) {
          form.hidden = true; done.hidden = false;
          try { done.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
          return;
        }
        if (x.s === 429) return fail('Too many attempts. Please wait a few minutes and try again.');
        if (x.s === 400 && x.j && x.j.field) { setErr(x.j.field, 'Please check this field.'); return fail('One of the fields needs another look.'); }
        if (x.s === 503) return fail('Applications are not open yet. Please ' + discord + ' for updates.');
        fail('Something went wrong and your application was not sent. Please try again, or ' + discord + '.');
      })
      .catch(function () { fail('No connection. Please try again, or ' + discord + '.'); });
  });
})();
