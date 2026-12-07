/* DROB assistant: scripted, no AI service, no cost.
   It "thinks" for a moment, types its answer, then offers buttons. Prices come from config.js.
   To change what it says: edit GOALS, INTENTS and ANSWERS below. */
(function () {
  'use strict';
  var S = window.SITE || { products: {} }, doc = document;
  var REDUCED = false;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || doc).querySelectorAll(s)); }
  function P(k) { return S.products[k]; }
  function money(n) { return (S.currency || '$') + n; }
  function hexRgb(h) { h = h.replace('#', ''); return parseInt(h.substr(0, 2), 16) + ',' + parseInt(h.substr(2, 2), 16) + ',' + parseInt(h.substr(4, 2), 16); }
  var PAGE = { tweaks: '/products/drobtweaks', tool: '/products/drob-tool', zd: '/products/drob-zd', debloat: '/products/drob-debloat', reg: '/products/drob-reg' };

  /* ---------- what to recommend ---------- */
  var WHY = {
    tweaks: 'Every tweak from every DROB app in one place, plus the latency lab, PC check and a before-and-after benchmark.',
    tool: 'Clean GPU driver installs, NVIDIA profiles, a live ping optimizer and a startup manager.',
    zd: 'A live delay dashboard with mouse, keyboard and latency tweaks, tuned by your GPU tier.',
    debloat: 'Removes preinstalled apps, telemetry and background services, with full undo.',
    reg: 'Registry-only tweaks. You can read the exact .reg text before anything is written.'
  };
  var GOALS = {
    delay: { app: 'zd', say: 'DROB ZD. It shows your delay live and tunes mouse, keyboard and latency settings for your GPU tier.', also: 'DROBTWEAKS includes all of this too, plus every other DROB tweak, if you want it in one app.' },
    fps: { app: 'tool', say: 'DROB TOOL. Clean GPU driver installs and NVIDIA profiles are where it helps most.', also: 'DROBTWEAKS covers GPU, CPU, memory, power and services together, if you want it all in one app.' },
    lows: { app: 'debloat', say: 'DROB DEBLOAT. It cuts the background apps, telemetry and services that cause spikes.', also: 'DROBTWEAKS includes debloat too, with timers, memory and power tweaks aimed at your 1% lows.' },
    ping: { app: 'tool', say: 'DROB TOOL. Its live ping optimizer tests routes on a world map and picks the best one.', also: 'DROBTWEAKS has the network tweaks and a latency lab that tests regions, in one app.' },
    aim: { app: 'zd', say: 'DROB ZD. Mouse and keyboard tweaks, with a live delay reading so you can see the change.', also: 'DROBTWEAKS has every mouse, keyboard and latency tweak too, plus the rest of Windows.' },
    clean: { app: 'debloat', say: 'DROB DEBLOAT. Removable apps, 81 services in five levels, privacy and cleanup, all undoable.', also: 'DROBTWEAKS includes debloat and cleanup too, plus every performance tweak, if you want one app for everything.' },
    know: { app: 'reg', say: 'DROB REG. Every tweak is a registry change, and you can view or save the exact .reg text it writes.' }
  };

  /* ---------- free-text answers ---------- */
  function pricesText() { return ['tweaks', 'tool', 'zd', 'debloat', 'reg'].map(function (k) { return P(k).name + ' ' + money(P(k).price); }).join(', ') + '. The trial is free.'; }
  var ANSWERS = {
    price: function () { return 'Right now: ' + pricesText(); },
    safe: function () { return 'Every DROB app can make a Windows restore point before you change anything, and every change is backed up and goes back exactly as it was in one click. DROB REG and DROB DEBLOAT make the restore point for you first. Results still vary per PC.'; },
    anticheat: function () { return 'The apps only change Windows settings. A few tweaks can upset games with anti-cheat, so they are labelled, and applying everything warns you first. If you play on an anti-cheat that is strict, ask in the Discord before you apply them.'; },
    av: function () { return 'Tweak tools change system settings, so some antivirus programs flag them as a false positive. Do not turn your antivirus off. Add the DROB folder to its exclusions instead, and the Discord team can walk you through it.'; },
    delivery: function () { return 'After checkout you get your key and download link. If anything is missing, open a ticket in the Discord and support will sort it.'; },
    support: function () { return 'Support runs through the Discord. Open a ticket and someone replies, usually quickly.'; },
    fpspromise: function () { return 'I will not promise a number. The apps remove what steals performance; they do not create FPS from nothing. Most buyers notice steadier 1% lows and lower input delay first, and DROBTWEAKS has a benchmark so you can measure it on your own PC.'; },
    os: function () { return 'They are Windows apps. Keep the whole folder together and run the included launcher as administrator, as the START_HERE file says.'; }
  };
  var INTENTS = [
    { re: /(price|cost|how much|cheap|\$|expens)/i, a: 'price', btns: ['Start over'], think: ['Checking prices'] },
    { re: /(safe|undo|revert|backup|restore|break|brick|risk)/i, a: 'safe', think: ['Checking the undo system'] },
    { re: /(anti.?cheat|faceit|valorant|vanguard|vac\b|ban|easy anti|eac|battleye)/i, a: 'anticheat', think: ['Checking tweak labels'] },
    { re: /(virus|antivirus|defender|flag|malware|trojan)/i, a: 'av', think: ['Reading the antivirus notes'] },
    { re: /(key|deliver|receive|download|after (i )?(buy|pay)|how do i get|how to get|where do i)/i, a: 'delivery', think: ['Checking delivery'] },
    { re: /(support|help|discord|ticket|contact|talk to)/i, a: 'support', think: ['Finding support'] },
    { re: /(guarantee|promise|how many fps|how much fps|will it (really )?(work|help|boost))/i, a: 'fpspromise', think: ['Thinking about that honestly'] },
    { re: /(windows|win ?1[01]|mac|linux|compat)/i, a: 'os', think: ['Checking requirements'] },
    { re: /(free|trial|demo|try)/i, goTrial: true, think: ['Checking the free trial'] },
    { re: /(delay|input lag|latency|response|react)/i, goal: 'delay' },
    { re: /(mouse|keyboard|aim|click|sens)/i, goal: 'aim' },
    { re: /(stutter|spike|1%|0\.1|lows|freez|hitch|smooth)/i, goal: 'lows' },
    { re: /(fps|frame|performance|faster|boost)/i, goal: 'fps' },
    { re: /(ping|packet|route|region|server|network)/i, goal: 'ping' },
    { re: /(debloat|bloat|clean|telemetry|privacy|services|background|apps)/i, goal: 'clean' },
    { re: /(registry|\.reg|regedit|exactly what)/i, goal: 'know' },
    { re: /(best|everything|all of them|which one|pick|recommend|biggest|full)/i, pick: true }
  ];

  /* ---------- UI ---------- */
  var fab, tip, panel, body, form, input, busy = false, started = false, tipShown = false, closedByUser = false;
  function build() {
    var h = '<div class="ch-tip" id="chTip">Need help picking an app?</div>' +
      '<button class="ch-fab" id="chFab" type="button" aria-label="Open chat" aria-expanded="false" aria-controls="chPanel"><span class="ch-ic2"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M10.500 3l1.900 5.600L18 10.500l-5.600 1.900L10.500 18l-1.900-5.600L3 10.500l5.600-1.900z"/><path d="M18.500 14l.9 2.600 2.600.9-2.600.9-.9 2.600-.9-2.600-2.600-.9 2.600-.9z"/></svg></span><span class="ch-lab">Ask DROB</span><span class="ch-dot"></span></button>' +
      '<div class="ch-panel" id="chPanel" role="dialog" aria-label="DROB assistant"><div class="ch-head"><span class="ch-orb"></span><b class="ch-title">DROB Assistant</b><span class="ch-badge">Online</span><div class="sp"></div><button class="ch-ic" id="chReset" type="button" aria-label="Start over" title="Start over">&#8635;</button><button class="ch-ic" id="chClose" type="button" aria-label="Close chat">&times;</button></div>' +
      '<div class="ch-body" id="chBody" aria-live="polite" data-lenis-prevent></div>' +
      '<form class="ch-form" id="chForm" autocomplete="off"><input id="chIn" type="text" placeholder="Ask about input delay, FPS, ping, prices" aria-label="Type your question" maxlength="140"><button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form></div>';
    var w = doc.createElement('div'); w.innerHTML = h; while (w.firstChild) doc.body.appendChild(w.firstChild);
    fab = $('#chFab'); tip = $('#chTip'); panel = $('#chPanel'); body = $('#chBody'); form = $('#chForm'); input = $('#chIn');
    fab.addEventListener('click', toggle);
    $('#chClose').addEventListener('click', function () { closedByUser = true; setOpen(false); });
    $('#chReset').addEventListener('click', reset);
    form.addEventListener('submit', function (e) { e.preventDefault(); var v = input.value.trim(); if (!v) return; input.value = ''; userSays(v); if (busy) { queue.push(v); return; } route(v); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) { closedByUser = true; setOpen(false); } });
    /* after 6 s the assistant pops up by itself (desktop, once per visit); on phones a small bubble nudges instead */
    setTimeout(function () {
      if (panel.classList.contains('open') || closedByUser || doc.querySelector('.ov.show')) return;
      var seen = null; try { seen = sessionStorage.getItem('drob_chat_auto'); } catch (e) {}
      if (seen) return;
      try { sessionStorage.setItem('drob_chat_auto', '1'); } catch (e) {}
      if (window.innerWidth >= 900) setOpen(true, true);
      else { tipShown = true; tip.classList.add('show'); setTimeout(function () { tip.classList.remove('show'); }, 7000); }
    }, 6000);
    window.drobChat = { open: function () { setOpen(true); }, ask: function (k) { setOpen(true); setTimeout(function () { goal(k); }, 400); } };
  }
  function toggle() { var o = !panel.classList.contains('open'); if (!o) closedByUser = true; setOpen(o); }
  function setOpen(o, auto) {
    panel.classList.toggle('open', o); fab.classList.toggle('open', o); fab.setAttribute('aria-expanded', o ? 'true' : 'false'); tip.classList.remove('show');
    if (o) { if (!started) { started = true; greet(); } if (!auto) setTimeout(function () { input.focus({ preventScroll: true }); }, 350); }
  }
  function scroll() { body.scrollTop = body.scrollHeight; }
  function el(cls, html) { var d = doc.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; body.appendChild(d); scroll(); return d; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function userSays(t) { lockOpts(); el('msg me', esc(t)); }
  function lockOpts() { $$('.opts', body).forEach(function (o) { o.classList.add('used'); }); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, REDUCED ? Math.min(ms, 120) : ms); }); }

  /* the thinking bubble: dots plus a changing status line */
  function thinking(steps) {
    var b = el('msg bot think', '<span class="dots"><i></i><i></i><i></i></span><span class="tt"></span>');
    var tt = $('.tt', b), i = 0; tt.textContent = steps[0] + '...';
    var iv = setInterval(function () { i = (i + 1) % steps.length; tt.textContent = steps[i] + '...'; }, 520);
    return { done: function () { clearInterval(iv); b.remove(); } };
  }
  /* type the answer a few characters at a time */
  function typeInto(node, text) {
    return new Promise(function (res) {
      if (REDUCED) { node.textContent = text; scroll(); return res(); }
      var i = 0, step = Math.max(1, Math.ceil(text.length / 150)); node.classList.add('caret');
      (function f() { i = Math.min(text.length, i + step); node.textContent = text.slice(0, i); scroll(); if (i < text.length) setTimeout(f, 17); else { node.classList.remove('caret'); res(); } })();
    });
  }
  function botSays(text, steps, think) {
    busy = true;
    var th = thinking(steps || ['Reading your message', 'Comparing the apps']);
    return wait(think || 1000 + Math.random() * 500).then(function () {
      th.done(); var m = el('msg bot', ''); return typeInto(m, text);
    }).then(function () { busy = false; if (queue.length) route(queue.shift()); });
  }
  var queue = [];
  function recCard(k) {
    var p = P(k), c = hexRgb(p.color);
    var d = el('rec', '<b>' + esc(p.name) + '</b><div class="pr">' + money(p.price) + '</div><p>' + esc(WHY[k]) + '</p><div class="acts"><a class="btn btn-c" href="' + PAGE[k] + '">See the app</a><a class="btn btn-line" href="' + esc(p.buy) + '" target="_blank" rel="noopener">Buy</a></div>');
    d.style.setProperty('--pr', c);
    scroll();
  }
  function trialCard() {
    var d = el('rec', '<b>DROB Trial</b><div class="pr">Free</div><p>16 safe tweaks, no key, no admin rights, every change undoes. Watch it first if you like.</p><div class="acts"><button class="btn btn-pink" type="button" data-t>Watch and download</button></div>');
    d.style.setProperty('--pr', '255,79,163');
    $('[data-t]', d).addEventListener('click', function () { if (window.drobSite) window.drobSite.openTrial(); });
    scroll();
  }
  function after() {}
  function intro() {
    var P5 = ['tweaks', 'tool', 'zd', 'debloat', 'reg'].map(function (k) { return P(k).price; });
    el('scan', '<p class="st"><i></i>Assistant ready</p><dl><div><dt>Apps</dt><dd>5 apps, from ' + money(Math.min.apply(null, P5)) + '</dd></div><div><dt>Free trial</dt><dd>16 safe tweaks, no key</dd></div><div><dt>Undo</dt><dd>Every change reverts</dd></div><div><dt>Support</dt><dd>Discord tickets</dd></div></dl>');
  }
  var PH = ['Ask about input delay, FPS, ping, prices', 'What should I get for more stable FPS?', 'Is it safe with games that have anti-cheat?', 'I get stutters in fights, what helps?'], phI = 0;
  setInterval(function () { if (input && !input.value && doc.activeElement !== input) { phI = (phI + 1) % PH.length; input.placeholder = PH[phI]; } }, 4200);
  function greet(again) {
    busy = true; if (!again) intro();
    botSays(again ? 'Sure. What do you want to fix?' : 'Hey, I am the DROB assistant. Tell me what you want to fix on your PC, like input delay, FPS, stutters or ping, and I will point you to the right app.', ['Getting ready'], 700);
  }
  function goal(k) {
    var g = GOALS[k]; if (!g) return greet();
    botSays(g.say, ['Reading your answer', 'Matching apps', 'Checking prices']).then(function () {
      recCard(g.app);
      if (!g.also) return;
      return botSays(g.also, ['Checking the bundle'], 700).then(function () { recCard('tweaks'); });
    }).then(after);
  }
  function pick() {
    botSays('I would go with DROBTWEAKS. It holds every tweak from every DROB app, so you never need a second one. If you want to start smaller, tell me your goal and I will point to one app.', ['Comparing all five apps', 'Checking prices']).then(function () { recCard('tweaks'); after(); });
  }
  function goTrial() {
    botSays('Good call. The free trial lets you feel it before you spend anything.', ['Checking the free trial']).then(function () { trialCard(); after(); });
  }
  function answer(key, steps) {
    botSays(ANSWERS[key](), steps).then(function () { after(); });
  }
  function route(text) {
    for (var i = 0; i < INTENTS.length; i++) {
      var it = INTENTS[i];
      if (!it.re.test(text)) continue;
      if (it.a) return answer(it.a, it.think);
      if (it.goTrial) return goTrial();
      if (it.goal) return goal(it.goal);
      if (it.pick) return pick();
    }
    botSays('I am not sure I got that. Try something like "less input delay", "more FPS", "fewer stutters", "lower ping", "prices" or "is it safe?". For anything else the Discord has real people.', ['Reading your message', 'Looking for a match']);
  }
  function reset() { if (busy && started) { /* let the current reply finish first */ } body.innerHTML = ''; busy = false; greet(); }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', build); else build();
  /* chips on the page ("Not sure which one?") */
  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ask]'); if (!b) return;
    e.preventDefault(); var k = b.getAttribute('data-ask'); if (!panel || busy) return;
    started = true; setOpen(true);
    body.innerHTML = ''; setTimeout(function () { el('msg me', esc(b.textContent)); if (k === 'pick') pick(); else goal(k); }, 380);
  });
})();
