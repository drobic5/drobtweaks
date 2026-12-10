(function () {
  'use strict';
  var S = window.SITE || { products: {}, reviews: [] };
  var doc = document, root = doc.documentElement;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || doc).querySelectorAll(s)); }
  var REDUCED = false;   /* effects ignore the OS reduce-motion flag on purpose (xtweaks does the same); ?lite=1 turns them down */
  var FINE = window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches;
  function wide() { return window.innerWidth >= 900; }
  function money(n) { return (S.currency || '$') + n; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }

  /* ---------------- prices and links from config ---------------- */
  $$('[data-price]').forEach(function (e) { var p = S.products[e.getAttribute('data-price')]; if (p) e.textContent = money(p.price); });
  $$('[data-buy]').forEach(function (e) { var p = S.products[e.getAttribute('data-buy')]; if (p) { e.href = p.buy; e.target = '_blank'; e.rel = 'noopener'; } });
  $$('[data-discord]').forEach(function (e) { e.href = S.discord; e.target = '_blank'; e.rel = 'noopener'; });
  $$('[data-trial]').forEach(function (e) { e.href = S.trialPage || '/trial'; e.removeAttribute('download'); });

  /* ---------------- effects stay on for everyone (only ?lite=1 turns them down) ---------------- */
  var q = location.search;
  var lite = /[?&]lite=1/.test(q);
  if (lite) root.classList.add('lite');

  /* ---------------- smooth scroll (Lenis) ---------------- */
  var lenis = null, scrollY = window.pageYOffset, vel = 0;
  function startSmooth() {
    if (lite || lenis || typeof Lenis === 'undefined') return;
    lenis = new Lenis({ lerp: .15, wheelMultiplier: .85, touchMultiplier: 1.5, smoothTouch: false });
    lenis.on('scroll', function (e) { scrollY = e.scroll; vel = e.velocity || 0; dirty = true; });
    (function raf(t) { if (!lenis) return; lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  }
  function stopSmooth() { if (lenis) { lenis.destroy(); lenis = null; } }
  window.addEventListener('scroll', function () { if (!lenis) { var y = window.pageYOffset; vel = y - scrollY; scrollY = y; dirty = true; } }, { passive: true });
  function scrollToEl(el, off) {
    var y = el.getBoundingClientRect().top + window.pageYOffset - (off || 0);
    if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: REDUCED ? 'auto' : 'smooth' });
  }
  function lockScroll(on) { if (lenis) { on ? lenis.stop() : lenis.start(); } doc.body.style.overflow = on ? 'hidden' : ''; }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var t = $(id); if (!t) return; e.preventDefault(); scrollToEl(t, 64);
      if (history.replaceState) history.replaceState(null, '', id);
    });
  });
  startSmooth();
  if (location.hash && $(location.hash)) window.addEventListener('load', function () { setTimeout(function () { scrollToEl($(location.hash), 64); }, 250); });

  /* ---------------- scroll state, nav highlight ---------------- */
  var dirty = false;
  var navEl = $('#nav');
  function navState() { if (!navEl) return; var c = Math.min(1, Math.max(0, window.pageYOffset / 170)); navEl.style.setProperty('--np', (c * c * (3 - 2 * c)).toFixed(3)); }
  window.addEventListener('scroll', navState, { passive: true }); navState();
  var navLinks = $$('.pill a[data-sec]');
  if ('IntersectionObserver' in window && navLinks.length) {
    var secIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { var id = e.target.id; navLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-sec') === id); }); } });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (a) { var s = $('#' + a.getAttribute('data-sec')); if (s) secIO.observe(s); });
    var topIO = new IntersectionObserver(function (es) { if (es[0].isIntersecting) navLinks.forEach(function (a) { a.classList.remove('on'); }); }, { threshold: 0.4 });
    var hs = $('.hero'); if (hs) topIO.observe(hs);
  }

  /* ---------------- nav capsule: glides to the hovered link, rests on the current section ---------------- */
  (function () {
    var pill = $('.pill'); if (!pill) return;
    var cap = $('.cap', pill), links = $$('a', pill), first = true;
    function to(a) {
      if (!a) { cap.classList.remove('show'); return; }
      pill.style.setProperty('--x0', a.offsetLeft + 'px'); pill.style.setProperty('--w0', a.offsetWidth + 'px');
      if (first) { cap.classList.add('snap'); void cap.offsetWidth; first = false; cap.classList.add('show'); requestAnimationFrame(function () { cap.classList.remove('snap'); }); } else cap.classList.add('show');
    }
    function rest() { to($('a.on', pill)); }
        var mo = new MutationObserver(function () { rest(); });
    links.forEach(function (a) { mo.observe(a, { attributes: true, attributeFilter: ['class'] }); });
    window.addEventListener('resize', rest);
  })();

  /* ---------------- video helpers ---------------- */
  function load(v) { if (!v.getAttribute('src') && v.dataset.src) { v.src = v.dataset.src; v.preload = 'metadata'; } }
  function play(v) {
    load(v);
    var st = parseFloat(v.dataset.start || 0);
    if (st && !v._loopBound) { v._loopBound = true; v.loop = false; v.addEventListener('ended', function () { v.currentTime = st; var q = v.play(); if (q && q.catch) q.catch(function () {}); }); }
    function go() { if (st && !v._st) { v._st = 1; try { v.currentTime = st; } catch (e) {} } var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    if (v.readyState >= 1) go(); else v.addEventListener('loadedmetadata', go, { once: true });
  }
  function bindPlaying(v) { v.addEventListener('playing', function () { v.classList.add('on'); }); }
  var saveData = navigator.connection && navigator.connection.saveData;

  /* ---------------- product cards: hover plays the preview, phones play it when it is on screen ---------------- */
  (function () {
    var boxes = $$('.pc-vis, .pc-trial .vframe'), touch = [];
    boxes.forEach(function (box) {
      var v = $('video', box); if (!v) return;
      bindPlaying(v);
      var card = box.closest('.pc-feat,.pc-card,.pc-trial') || box, t = 0;
      function on() { clearTimeout(t); if (FINE && wide()) play(v); }
      function off() { v.classList.remove('on'); clearTimeout(t); t = setTimeout(function () { v.pause(); }, 500); }
      card.addEventListener('pointerenter', on); card.addEventListener('pointerleave', off);
      card.addEventListener('focusin', on); card.addEventListener('focusout', off);
      touch.push(v);
    });
    if (!(FINE && wide()) && 'IntersectionObserver' in window) {
      var phone = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target; if (e.isIntersecting && !lite) play(v); else { v.classList.remove('on'); v.pause(); } }); }, { threshold: .6 });
      var pre = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { load(e.target); pre.unobserve(e.target); } }); }, { rootMargin: '500px' });
      touch.forEach(function (v) { phone.observe(v); pre.observe(v); });
    } else if (FINE && wide() && !saveData) {
      window.addEventListener('load', function () { setTimeout(function () { touch.slice(0, 5).forEach(load); }, 1800); });
    }
  })();

  /* ---------------- Apps / Free trial switcher with a sliding thumb ---------------- */
  (function () {
    var seg = $('#seg'); if (!seg) return;
    var btns = $$('button', seg);
    function place() { var b = $('button.on', seg); if (!b) return; seg.style.setProperty('--tx', (b.offsetLeft - 5) + 'px'); seg.style.setProperty('--tw', b.offsetWidth + 'px'); }
    function show(k) {
      btns.forEach(function (b) { var on = b.getAttribute('data-seg') === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      $$('.ppanel').forEach(function (p) { p.classList.toggle('on', p.id === 'p-' + k); });
      place();
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-seg')); }); });
    place(); window.addEventListener('resize', place); if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  })();

  /* ---------------- showreel video in the hero: plays while on screen ---------------- */
  (function () {
    var v = $('#reelv'); if (!v) return;
    bindPlaying(v);
    function go() { if (!v.getAttribute('src')) v.src = v.dataset.src; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    if (saveData || lite) return;   /* poster only on data saver */
    function arm() {
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) go(); else v.pause(); }); }, { threshold: .25 }).observe(v);
      else go();
    }
    if (doc.readyState === 'complete') arm(); else window.addEventListener('load', function () { setTimeout(arm, 150); });
  })();

  /* ---------------- Preview button: the app video in a lightbox ---------------- */
  (function () {
    var btns = $$('[data-preview]'); if (!btns.length) return;
    var ov = null, vid = null, ttl = null, buy = null;
    function make() {
      ov = doc.createElement('div'); ov.className = 'ov pvov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      ov.innerHTML = '<div class="pv"><button class="mx" type="button" aria-label="Close">&times;</button><video muted playsinline loop controls></video><div class="bar"><b></b><a class="btn btn-solid btn-sm" target="_blank" rel="noopener" href="#">Purchase now</a></div></div>';
      doc.body.appendChild(ov); vid = $('video', ov); ttl = $('.bar b', ov); buy = $('.bar a', ov);
      ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('.mx')) close(); });
      doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('show')) close(); });
    }
    function open(k) {
      if (!ov) make(); var p = S.products[k] || {};
      var src = typeof __m === 'function' ? __m(k + '.mp4') : '/media/' + k + '.mp4';
      vid.src = src; vid.currentTime = 0; var q = vid.play(); if (q && q.catch) q.catch(function () {});
      ttl.textContent = (p.name || '') + (p.price ? '  ·  ' + money(p.price) : ''); buy.href = p.buy || '#';
      ov.style.setProperty('--pr', hexRgb(p.color || '#ff4a1f')); ov.classList.add('show'); lockScroll(true);
    }
    function close() { ov.classList.remove('show'); vid.pause(); lockScroll(false); }
    btns.forEach(function (b) { b.addEventListener('click', function () { open(b.getAttribute('data-preview')); }); });
  })();

  /* product page player: plays while on screen */
  $$('.win[data-player]').forEach(function (fr) {
    var v = $('video', fr), pb = $('.pp', fr), paused = false;
    if (!v) return;
    bindPlaying(v); load(v); v.preload = 'auto';
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && !paused && !(lite && !v._asked)) play(v); else v.pause(); }); }, { threshold: .35 }).observe(fr);
    else play(v);
    if (pb) pb.addEventListener('click', function () { v._asked = true; paused = !paused; if (paused) v.pause(); else play(v); pb.setAttribute('aria-label', paused ? 'Play preview' : 'Pause preview'); });
  });

  /* ---------------- reviews (from config.js) ---------------- */
  var ANON = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8.5" r="4.2"/><path d="M3.800 22c0-4.800 3.700-8 8.200-8s8.200 3.200 8.200 8z"/></svg>';
  var TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
  var QUOTE = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 18v-5.500C4 8.600 6 6.200 9.600 5.500l.5 1.600C8.300 7.700 7.400 9 7.300 10.700H10V18zm9 0v-5.500c0-3.900 2-6.300 5.600-7l.5 1.600c-1.800.6-2.700 1.900-2.800 3.600H19V18z"/></svg>';
  var GRAD = [['#ff8a3d', '#b8280a'], ['#ffb35c', '#d9501a'], ['#ff6a3d', '#5e1507'], ['#f5a65b', '#9c3b14']];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function hexRgb(h) { h = h.replace('#', ''); return parseInt(h.substr(0, 2), 16) + ',' + parseInt(h.substr(2, 2), 16) + ',' + parseInt(h.substr(4, 2), 16); }
  var anonN = 0;
  function revCard(r, cls) {
    var first = r.uses && r.uses[0] ? S.products[r.uses[0]] : null;
    var size = cls === 'big' ? 168 : cls === 'full' ? 120 : 92;
    var av;
    if (r.pfp) av = '<img class="av" src="' + r.pfp + '" alt="" width="' + size + '" height="' + size + '" loading="lazy">';
    else { var g = GRAD[anonN++ % GRAD.length]; av = '<span class="av anon" style="--g1:' + g[0] + ';--g2:' + g[1] + '">' + ANON + '</span>'; }
    var avw = '<div class="avw">' + av + '<span class="vb">' + TICK + '</span></div>';
    var head = '<div class="nmrow"><span class="nm">' + esc(r.name) + '</span><span class="ver">' + (r.ver || (r.private ? 'Verified buyer · name hidden' : 'Verified buyer')) + '</span></div>';
    var chips = (r.uses || []).map(function (k) { var p = S.products[k]; return p ? '<span class="chip" style="--pr:' + hexRgb(p.color) + '"><i class="mk"></i>' + esc(p.name) + '</span>' : ''; }).join('');
    var tags = (r.tags || []).length ? '<div class="tgs">' + r.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '';
    var stat = r.stat ? '<div class="stat"><b>' + esc(r.stat.big) + '</b><span>' + esc(r.stat.small) + '</span></div>' : '';
    var quote = '<p>“' + esc(r.text) + '”</p>';
    var pr = first ? hexRgb(first.color) : '255,74,31';
    var st = ' style="--pr:' + pr + '"';
    var q = '<i class="qm" aria-hidden="true">' + QUOTE + '</i>';
    if (cls === 'big' || cls === 'full') return '<article class="rv big sp' + (cls === 'full' ? ' full' : '') + '"' + st + '>' + q + avw + '<div class="bigtxt">' + head + stat + quote + tags + '</div>' + (chips ? '<div class="runcol"><small>Runs</small>' + chips + '</div>' : '') + '</article>';
    var runsH = chips ? '<div class="runs"><small>Runs</small><hr>' + chips + '</div>' : '';
    return '<article class="rv sp' + (cls ? ' ' + cls : '') + '"' + st + '>' + q + '<div class="who">' + avw + head + '</div>' + stat + quote + tags + runsH + '</article>';
  }
  $$('[data-reviews]').forEach(function (box) {
    var key = box.getAttribute('data-reviews'), list = S.reviews.slice();
    if (key && key !== 'all') {
      var mine = list.filter(function (r) { return (r.uses || []).indexOf(key) > -1; });
      var general = list.filter(function (r) { return !(r.uses || []).length; });
      list = mine.concat(general);
    }
    var fi = -1; list.forEach(function (r, i) { if (fi < 0 && r.long) fi = i; });
    var out = [];
    if (fi >= 0) { out.push(revCard(list[fi], 'big')); list.splice(fi, 1); }
    var own = (key && key !== 'all') ? list.filter(function (r) { return (r.uses || []).indexOf(key) > -1; }).length : 99;
    var cta = (key && key !== 'all' && own < 2 && S.products[key]) ? S.products[key] : null;
    var n = list.length + (cta ? 1 : 0);
    list.forEach(function (r, i) { out.push(revCard(r, (n % 2 === 1 && !cta && i === list.length - 1) ? 'full' : 'w')); });
    if (cta) out.push('<article class="rv rv-cta sp' + (n % 2 === 1 ? ' wide' : '') + '" style="--pr:' + hexRgb(cta.color) + '"><i class="qm" aria-hidden="true">' + QUOTE + '</i><div class="ctx"><b>Bought ' + esc(cta.name) + '?</b><p>Tell everyone how it went. Post your review in the Discord and it shows up here.</p></div><a class="btn btn-c" target="_blank" rel="noopener" href="' + esc(S.discord) + '">Leave a review</a></article>');
    box.innerHTML = out.join('');
    /* strip above the grid: what buyers talk about (counted from the tags in config.js) */
    if (key === 'all') {
      var cnt = {}; S.reviews.forEach(function (r) { (r.tags || []).forEach(function (t) { cnt[t] = (cnt[t] || 0) + 1; }); });
      var top = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }).slice(0, 6);
      if (top.length) {
        var strip = doc.createElement('div'); strip.className = 'mentions';
        strip.innerHTML = '<div class="mt"><b>' + S.reviews.length + '</b><span>reviews</span></div><div class="mc"><small>Reviewers mention</small><div>' + top.map(function (t) { return '<span>' + esc(t) + '<em>' + cnt[t] + '</em></span>'; }).join('') + '</div></div>';
        box.parentNode.insertBefore(strip, box);
      }
    }
  });

  /* ---------------- FAQ: smooth open and close ---------------- */
  $$('details').forEach(function (d) {
    var sm = $('summary', d), ans = $('.ans', d), anim = null;
    if (!sm || !ans) return;
    sm.addEventListener('click', function (e) {
      e.preventDefault();
      if (anim) anim.cancel();
      if (d.open) {
        var h = ans.offsetHeight;
        anim = ans.animate({ height: [h + 'px', '0px'] }, { duration: REDUCED ? 0 : 380, easing: 'cubic-bezier(.16,1,.3,1)' });
        anim.onfinish = function () { d.open = false; ans.style.height = ''; anim = null; };
      } else {
        d.open = true; var h2 = ans.scrollHeight;
        anim = ans.animate({ height: ['0px', h2 + 'px'] }, { duration: REDUCED ? 0 : 480, easing: 'cubic-bezier(.16,1,.3,1)' });
        anim.onfinish = function () { ans.style.height = ''; anim = null; };
      }
    });
  });

  /* ---------------- frame-time lab ---------------- */
  (function () {
    var cv = $('#ftc'); if (!cv) return;
    var cx = cv.getContext('2d'), rng = $('#ftr'), hd = $('#fth'), wrap = $('#wipe');
    var W = cv.width, H = cv.height, N = 3000, MAXMS = 24, pos = .5, shift = 0, vis = false, raf = 0;
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var stock = [], tuned = [], i, spike = 0;
    for (i = 0; i < N; i++) {
      var s = 8.3 + (rnd() - .5) * 1.6; if (spike > 0) { s += spike; spike *= .45; if (spike < 1) spike = 0; } else if (rnd() < .035) { spike = 5 + rnd() * 11; s += spike; }
      stock.push(s); tuned.push(6.9 + (rnd() - .5) * .5 + (rnd() < .004 ? 2 : 0));
    }
    function pct(a) { var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.floor(b.length * .99)]; }
    $('#rS1').textContent = Math.round(1000 / pct(stock)); $('#rT1').textContent = Math.round(1000 / pct(tuned));
    function y(ms) { return H - 36 - (ms / MAXMS) * (H - 56); }
    function draw() {
      cx.clearRect(0, 0, W, H); cx.fillStyle = '#0d0a08'; cx.fillRect(0, 0, W, H);
      cx.font = '600 20px Geist, sans-serif'; cx.textBaseline = 'bottom';
      for (var g = 5; g <= 20; g += 5) { cx.strokeStyle = 'rgba(255,255,255,.07)'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(0, y(g)); cx.lineTo(W, y(g)); cx.stroke(); }
      var split = Math.round(W * pos), step = 4, n = Math.ceil(W / step);
      function series(arr, from, to, col, glow, fill) {
        cx.save(); cx.beginPath(); cx.rect(from, 0, to - from, H); cx.clip(); cx.beginPath();
        for (var k = 0; k <= n; k++) { var v = arr[(k + shift) % N], x = k * step; if (k === 0) cx.moveTo(x, y(v)); else cx.lineTo(x, y(v)); }
        cx.lineJoin = 'round'; cx.lineWidth = 3; cx.strokeStyle = col; if (glow && !lite) { cx.shadowColor = glow; cx.shadowBlur = 16; } cx.stroke(); cx.shadowBlur = 0;
        cx.lineTo(W, H); cx.lineTo(0, H); cx.closePath(); cx.fillStyle = fill; cx.fill(); cx.restore();
      }
      series(stock, 0, split, '#c9c3bb', 'rgba(201,195,187,.45)', 'rgba(201,195,187,.08)');
      series(tuned, split, W, '#ff4a1f', 'rgba(255,74,31,.6)', 'rgba(255,74,31,.14)');
      for (var q2 = 5; q2 <= 20; q2 += 5) { var t = q2 + ' ms', tw = cx.measureText(t).width; cx.fillStyle = 'rgba(12,12,16,.88)'; cx.fillRect(8, y(q2) - 24, tw + 12, 24); cx.fillStyle = 'rgba(255,255,255,.55)'; cx.fillText(t, 14, y(q2) - 3); }
      hd.style.left = (pos * 100) + '%';
    }
    function loop() { shift = (shift + 1) % N; draw(); raf = requestAnimationFrame(loop); }
    function start() { if (!raf && !REDUCED) raf = requestAnimationFrame(loop); }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    rng.addEventListener('input', function () { pos = rng.value / 100; if (!raf) draw(); });
    draw();
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { start(); if (!vis) { vis = true; if (!REDUCED) intro(); } } else stop(); }); }, { threshold: .3 }).observe(wrap);
    function intro() {
      var t0 = performance.now(), touched = false;
      rng.addEventListener('pointerdown', function () { touched = true; }, { once: true });
      (function f(t) { if (touched) return; var p = (t - t0) / 2600; if (p >= 1) { pos = .5; rng.value = 50; return; } pos = .5 + Math.sin(p * Math.PI * 2) * .34 * (1 - p * .4); rng.value = Math.round(pos * 100); requestAnimationFrame(f); })(t0);
    }
  })();

  /* ---------------- sticky buy bar (product pages) ---------------- */
  (function () {
    var bar = $('.stick'), box = $('.buybox'); if (!bar || !box || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) { var show = !es[0].isIntersecting && es[0].boundingClientRect.top < 0; bar.classList.toggle('show', show); var fab = $('.ch-fab'); if (fab) fab.classList.toggle('has-stick', show); }, { threshold: 0 }).observe(box);
  })();

  /* ---------------- trial video popup ---------------- */
  var ov = null, ovVideo = null, lastFocus = null, pageStart = Date.now(), trialShown = false;
  function buildTrial() {
    if (ov) return;
    ov = doc.createElement('div'); ov.className = 'ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'trTitle');
    ov.innerHTML = '<div class="modal"><button class="mx" type="button" aria-label="Close">&times;</button>' +
      '<div class="vframe"><img src="/media/trial.webp" alt="" width="1600" height="900"><video muted loop playsinline preload="none" aria-label="DROB Trial preview"></video></div>' +
      '<div class="mbody"><div><h3 id="trTitle">Free. Free. Free.</h3><p>DROB Trial turns on 16 safe tweaks for mouse, keyboard, privacy and Windows speed. No key, no login, no admin rights, and every change undoes.</p></div>' +
      '<div class="mcta"><a class="btn btn-pink" data-trial href="/trial">Download free</a><a class="btn btn-line" href="/#apps" data-close>See the full apps</a></div>' +
      '<div class="mfine">Windows. You install it with the free DROB Launcher, and the next page shows every step. The trial shows promos for the full apps, which is what keeps it free.</div></div></div>';
    doc.body.appendChild(ov);
    ovVideo = $('video', ov); bindPlaying(ovVideo);
    $('[data-trial]', ov).href = S.trialPage || '/trial';
    $('.mx', ov).addEventListener('click', closeTrial);
    ov.addEventListener('click', function (e) { if (e.target === ov) closeTrial(); });
    $$('[data-close]', ov).forEach(function (a) { a.addEventListener('click', function () { closeTrial(); }); });
    ov.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = $$('button,a[href]', ov); if (!f.length) return;
      var a = f[0], b = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === a) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && doc.activeElement === b) { e.preventDefault(); a.focus(); }
    });
  }
  function openTrial(auto) {
    buildTrial(); if (ov.classList.contains('show')) return; trialShown = true;
    lastFocus = doc.activeElement; ov.classList.add('show'); lockScroll(true);
    ovVideo.src = '/media/trial.mp4'; play(ovVideo);
    setTimeout(function () { var x = $('.mx', ov); if (x) x.focus(); }, 60);
    ls('drob_trial_pop', String(Date.now()));
  }
  function closeTrial() {
    if (!ov) return; ov.classList.remove('show'); lockScroll(false); ovVideo.pause(); ovVideo.classList.remove('on');
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeTrial(); });
  $$('[data-open-trial]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); openTrial(); }); });
  window.drobSite = { openTrial: openTrial, closeTrial: closeTrial, scrollTo: scrollToEl, products: S.products, money: money, discord: S.discord };

  /* once per visitor per week, never on scroll: after 22 s, or when the mouse leaves through the top after 8 s */
  (function () {
    var last = +(ls('drob_trial_pop') || 0);
    if (last && Date.now() - last < 7 * 864e5) return;
    var fired = false;
    function auto() {
      if (fired || trialShown) return; var panel = $('.ch-panel.open'); if (panel) { setTimeout(auto, 8000); return; }
      fired = true; openTrial(true);
    }
    setTimeout(auto, 22000);
    doc.addEventListener('mouseout', function (e) { if (!e.relatedTarget && e.clientY <= 0 && Date.now() - pageStart > 8000) auto(); });
  })();

  /* ---------------- hero headline: words rise in one by one ---------------- */
  (function () {
    var h = $('.hero h1'); if (!h || lite) return;
    var i = 0;
    (function walk(n) {
      [].slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) frag.appendChild(doc.createTextNode(' '));
            else { var w = doc.createElement('span'); w.className = 'w'; w.style.setProperty('--wi', i++); w.textContent = t; frag.appendChild(w); }
          });
          n.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
      });
    })(h);
    h.removeAttribute('data-rv'); h.classList.add('wsplit');
  })();

  /* ---------------- reveal on scroll: blur, rise and scale, staggered (same recipe as xtweaks) ---------------- */
  (function () {
    [['.pc-grid', 2], ['.feats', 3], ['.others', 4], ['.rgrid', 2], ['.chiprow', 9], ['.cats', 9], ['.mentions .mc div', 9]].forEach(function (g) {
      $$(g[0]).forEach(function (grp) {
        [].slice.call(grp.children).forEach(function (c, i) {
          if (!c.hasAttribute('data-rv')) c.setAttribute('data-rv', '');
          if (!c.style.getPropertyValue('--d')) c.style.setProperty('--d', ((i % g[1]) * (g[1] > 4 ? .045 : .09)).toFixed(3) + 's');
        });
      });
    });
    $$('.mentions').forEach(function (m) { m.setAttribute('data-rv', ''); });
    var els = $$('[data-rv]');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) {
      var k = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target; io.unobserve(t);
        if (!t.style.getPropertyValue('--d')) t.style.setProperty('--d', (k++ * .07).toFixed(2) + 's');
        t.classList.add('in');
        var d = parseFloat(t.style.getPropertyValue('--d')) || 0;
        setTimeout(function () { t.removeAttribute('data-rv'); }, 1300 + d * 1000);
      });
    }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (e) { io.observe(e); });
  })();

  /* ---------------- buttons: a shine passes over every main button now and then, sparks fly on hover and click ---------------- */
  (function () {
    var SEL = '.btn-c,.btn-solid,.btn-w,.btn-pink';
    $$(SEL).forEach(function (b, i) { b.style.setProperty('--sweep-delay', ((i * 1.3) % 6).toFixed(1) + 's'); });
    if (lite) return;
    var layer = doc.createElement('div'); layer.className = 'sparks'; layer.setAttribute('aria-hidden', 'true'); doc.body.appendChild(layer);
    var COL = ['#ff4a1f', '#ff7a3d', '#ffb35c', '#ffe3b8'], last = new WeakMap();
    function burst(btn, n, power) {
      var r = btn.getBoundingClientRect(); if (!r.width) return;
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      for (var i = 0; i < n; i++) {
        var d = doc.createElement('i'), col = COL[(Math.random() * COL.length) | 0], sz = 3.5 + Math.random() * 4.5;
        var px = r.left + Math.random() * r.width, py = Math.random() < .5 ? r.top : r.bottom;
        if (Math.random() < .25) { px = Math.random() < .5 ? r.left : r.right; py = r.top + Math.random() * r.height; }
        var ax = px - cx, ay = py - cy, len = Math.hypot(ax, ay) || 1, dist = (22 + Math.random() * 46) * power;
        var dx = ax / len * dist + (Math.random() - .5) * 26, dy = ay / len * dist + (Math.random() - .5) * 18 + 10 * power;
        d.style.cssText = 'left:' + px + 'px;top:' + py + 'px;width:' + sz + 'px;height:' + sz + 'px;background:' + col + ';box-shadow:0 0 ' + (sz * 2.4) + 'px ' + col;
        layer.appendChild(d);
        var a = d.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + dx.toFixed(1) + 'px),calc(-50% + ' + dy.toFixed(1) + 'px)) scale(.15)', opacity: 0 }], { duration: 520 + Math.random() * 480, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
        a.onfinish = (function (el) { return function () { el.remove(); }; })(d);
      }
    }
    doc.addEventListener('pointerover', function (e) {
      if (!FINE) return;
      var b = e.target.closest && e.target.closest(SEL); if (!b || (e.relatedTarget && b.contains(e.relatedTarget))) return;
      var t = Date.now(); if (t - (last.get(b) || 0) < 650) return; last.set(b, t); burst(b, 16, 1.15);
    });
    doc.addEventListener('pointerdown', function (e) { var b = e.target.closest && e.target.closest(SEL); if (b) burst(b, 26, 1.7); });
  })();

  /* ---------------- cards: a soft light follows the pointer ---------------- */
  (function () {
    if (lite || !FINE) return;
    var SEL = '.pc-feat,.pc-card,.pc-trial,.rv,.feat,.oc,.cta-card,.step', cur = null;
    doc.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest(SEL); if (!c) return;
      var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px'); c.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
    }, { passive: true });
  })();

  /* ---------------- buttons that open the assistant ---------------- */
  $$('[data-open-chat]').forEach(function (b) { b.addEventListener('click', function () { if (window.drobChat) window.drobChat.open(); }); });

  /* ---------------- FAQ filter chips ---------------- */
  (function () {
    var box = $('.fq-filters'); if (!box) return;
    var btns = $$('button', box), items = $$('.fq-list details');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-f'), k = 0;
        btns.forEach(function (x) { x.classList.toggle('on', x === b); });
        items.forEach(function (d) {
          var show = f === 'all' || d.getAttribute('data-cat') === f;
          d.hidden = !show;
          if (show) { d.style.animation = 'none'; void d.offsetWidth; d.style.animation = 'reveal-in .7s var(--out) ' + (k++ * .06).toFixed(2) + 's backwards'; }
        });
      });
    });
  })();

  /* ---------------- how it works: the line fills as you scroll, steps light up one by one ---------------- */
  (function () {
    var flow = $('#flow'); if (!flow) return;
    var steps = $$('.fs', flow), tick = false;
    function upd() {
      tick = false;
      var r = flow.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.max(0, Math.min(1, (vh * .78 - r.top) / (vh * .42 + r.height * .3)));
      flow.style.setProperty('--fp', p.toFixed(3));
      steps.forEach(function (st, i) { st.classList.toggle('lit', p >= i / (steps.length - 1) - .02); });
    }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
    window.addEventListener('resize', upd); upd();
  })();
})();
