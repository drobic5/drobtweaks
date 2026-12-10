/* /trial page: the download button unlocks only after every step was on screen long enough to read.
   A step counts as read when at least 55% of it is visible for a reading time based on its word count (1.6 s to 5.5 s).
   The read steps are kept for this browser tab, so a refresh does not start over. */
(function () {
  'use strict';
  var doc = document, S = window.SITE || {};
  var steps = [].slice.call(doc.querySelectorAll('[data-tstep]'));
  if (!steps.length) return;
  var total = steps.length, KEY = 'drob_trial_read_v1';
  var btns = [].slice.call(doc.querySelectorAll('[data-dl]'));
  var countEl = doc.querySelector('[data-count]'), fillEl = doc.querySelector('[data-fill]'), stateEl = doc.querySelector('[data-state]');
  var barEl = doc.querySelector('[data-bar]'), liveEl = doc.querySelector('[data-live]');
  var read = steps.map(function () { return false; }), seen = steps.map(function () { return 0; }), vis = steps.map(function () { return false; });
  var need = steps.map(function (s) {
    var words = (s.textContent || '').trim().split(/\s+/).length;
    return Math.max(1600, Math.min(5500, words * 90));
  });
  var unlocked = false, TICK = 200;

  function store(v) { try { if (v === undefined) return sessionStorage.getItem(KEY); sessionStorage.setItem(KEY, v); } catch (e) {} return null; }
  try { var saved = JSON.parse(store() || '[]'); if (saved.length === total) saved.forEach(function (v, i) { read[i] = !!v; }); } catch (e) {}

  function done() { return read.filter(Boolean).length; }
  function paint() {
    var n = done();
    steps.forEach(function (s, i) { s.classList.toggle('is-read', read[i]); });
    if (countEl) countEl.textContent = n;
    if (fillEl) fillEl.style.transform = 'scaleX(' + (n / total) + ')';
    if (barEl) barEl.setAttribute('aria-valuenow', n);
    if (n === total && !unlocked) unlock();
  }
  function firstUnread() { for (var i = 0; i < total; i++) if (!read[i]) return i; return -1; }

  function unlock() {
    unlocked = true;
    var file = S.launcherFile || '';
    btns.forEach(function (b) {
      b.classList.add('ready'); b.removeAttribute('aria-disabled');
      if (file) { b.href = file; b.setAttribute('download', ''); } else { b.href = S.discord || '#'; b.target = '_blank'; b.rel = 'noopener'; }
      var t = b.querySelector('[data-dl-t]'); if (t) t.textContent = file ? 'Download free' : 'Ask for the launcher in the Discord';
    });
    if (stateEl) { stateEl.textContent = 'Unlocked'; stateEl.classList.add('ok'); }
    var box = doc.querySelector('[data-tprog]'); if (box) box.classList.add('ready');
    if (liveEl) liveEl.textContent = 'All steps read. The download is unlocked.';
  }

  btns.forEach(function (b) {
    b.addEventListener('click', function (e) {
      if (unlocked) return;
      e.preventDefault();
      var i = firstUnread(); if (i < 0) return;
      b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge');
      if (liveEl) liveEl.textContent = 'Read step ' + (i + 1) + ' first.';
      var t = b.querySelector('[data-dl-t]'); if (t) { t.textContent = 'Read step ' + (i + 1) + ' first'; clearTimeout(b._rt); b._rt = setTimeout(function () { if (!unlocked) t.textContent = 'Read all ' + total + ' steps to download'; }, 1800); }
      steps[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    b.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !unlocked) { e.preventDefault(); b.click(); } });
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var i = steps.indexOf(en.target);
      vis[i] = en.isIntersecting && (en.intersectionRatio >= 0.55 || en.intersectionRect.height >= innerHeight * 0.5);
    });
  }, { threshold: [0, 0.25, 0.55, 0.8, 1] });
  steps.forEach(function (s) { io.observe(s); });

  setInterval(function () {
    if (doc.hidden || unlocked) return;
    var changed = false;
    for (var i = 0; i < total; i++) {
      if (read[i] || !vis[i]) continue;
      seen[i] += TICK;
      if (seen[i] >= need[i]) { read[i] = true; changed = true; }
    }
    if (changed) { store(JSON.stringify(read)); paint(); }
  }, TICK);

  if (S.trialReadFirst === false) { read = read.map(function () { return true; }); }   /* config switch: no reading needed */
  paint();
  if (!unlocked && stateEl) stateEl.textContent = 'Locked';
  window.drobTrial = { read: function () { return read.slice(); }, need: need };   /* for tests */
})();
