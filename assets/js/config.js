/* =====================================================================
   EDIT HERE. Prices, buy links, Discord, the free-trial file and the reviews.
   Every page and the chat read from this one file. Save it, upload it to GitHub, done.

   buy   = where the "Buy" button of that app goes (put your final link here)
   price = number shown on the site (the store itself must show the same price)
   ===================================================================== */
window.SITE = {
  currency: '$',
  discord: 'https://discord.gg/cnYkBG5Duy',
  /* Free trial. The trial installs through the DROB Launcher, so the trial page (/trial) shows a written guide and its
     download button unlocks only after every step was read. That button downloads launcherFile.
     Put DROBLauncher.exe in the site root (same folder as index.html), or paste any direct link here (for example a GitHub release file). */
  trialPage: '/trial',
    launcherFile: 'https://github.com/drobic5/drobtweaks/releases/download/V1/DROBLauncher.exe',
  trialReadFirst: true,   /* true = the download button on /trial unlocks only after every step was read. false = unlocked right away. */

  /* Creator applications ("Promote our tweaks").
     open: true  = the home block links to /promote and the application form appears (current setting).
     open: false = the home page shows a faded "Coming soon" block and /promote shows a short notice.
     The form also needs the Vercel variables listed in README.txt before it can send. */
  promo: { open: true },

  products: {
    tweaks:  { name: 'DROBTWEAKS',   price: 60, color: '#ff2d3d', buy: 'https://drobtweaks.sell.app/product/drob-tweaks?store=drobtweaks&locale=en&quantity=1' },
    tool:    { name: 'DROB TOOL',    price: 25, color: '#3d7bff', buy: 'https://drobtweaks.sell.app/product/drob-tool?store=drobtweaks&locale=en&quantity=1' },
    zd:      { name: 'DROB ZD',      price: 15, color: '#9a5bff', buy: 'https://drobtweaks.sell.app/product/drob-zd?store=drobtweaks&locale=en&quantity=1' },
    debloat: { name: 'DROB DEBLOAT', price: 15, color: '#22d36b', buy: 'https://drobtweaks.sell.app/product/drob-debloat?store=drobtweaks&locale=en&quantity=1' },
    reg:     { name: 'DROB REG',     price: 20, color: '#ff8a1f', buy: 'https://drobtweaks.sell.app/product/drob-registry?store=drobtweaks&locale=en&quantity=1' }
  },

  /* Reviews.
     ver:      optional label under the name (default: 'Verified buyer'). The two app testers use 'Early tester'.
     name:     shown on the card. Buyers who did not want their name shown use 'Private buyer' and private: true.
     pfp:      picture in /media/pfp/ (for example '/media/pfp/jake.jpg'). Leave '' and a clean default avatar is drawn.
               To add one: drop the image into the media/pfp folder, then write its path here.
     uses:     which apps the buyer used (coloured tag in the app's own colour, and the review shows on that app's page).
     tags:     the topics the buyer talks about (shown as small chips and counted in the strip above the reviews).
     stat:     optional big number on the card, for example { big: '500 \u2192 900-1000', small: 'FPS in Fortnite' }.
     long:     true makes it the wide featured card (use it for one long review). */
  reviews: [
    { name: 'popvlr', pfp: '/media/pfp/popvlr.jpg', platform: '', uses: ['tweaks'], long: true,
      tags: ['Input delay', 'FPS', '1% lows', 'Support'],
      text: 'Absolutely amazing service! The tweaks made a huge difference right away. My game honestly feels like it has almost zero input delay now, which makes everything feel so much more responsive. My FPS is way more stable and has increased a lot in-game, and both my 1% lows and 0.1% lows have improved dramatically. Everything feels much smoother with far fewer stutters than before. The support was just as impressive. They replied super fast, answered every question I had, and were always friendly and knowledgeable. You can tell they know exactly what they\'re doing. I couldn\'t be happier with the results and would 100% recommend this to anyone looking to get the best possible performance out of their PC!' },
    { name: 'Private buyer', private: true, pfp: '', platform: '', uses: [],
      tags: ['Support'],
      text: 'Thanks for always responding so fast. Gotta say, you guys have insane support!' },
    { name: 'Private buyer', private: true, pfp: '/media/pfp/buyer1.jpg', platform: '', uses: ['zd'],
      tags: ['Input delay'],
      text: 'DROB ZD is the best zero-delay tool I\'ve used. Got crazy lower delay, love the results!' },
    { name: 'manu', pfp: '/media/pfp/manu.jpg', platform: '', uses: ['tool', 'zd'],
      tags: ['1% lows', 'Input delay', 'Latency'],
      text: 'I\'ve been using this PC optimizer for a while now, and the difference is noticeable. My 1% and 0.1% lows are much better, which makes games feel a lot smoother overall. I also noticed less input delay and lower latency, making everything feel more responsive.' },
    { name: 'Private buyer', private: true, pfp: '/media/pfp/buyer3.jpg', platform: '', uses: ['tweaks'],
      tags: ['FPS', 'Input delay', 'Latency', 'Support'],
      text: 'DROB TWEAKS is one of, if not THE best tweaks I\'ve ever used. Better FPS, lower delay and better latency, wow. And great support!' },
    { name: 'Private reviewer', private: true, ver: 'Early tester \u00b7 name hidden', pfp: '', platform: '', uses: ['reg'],
      tags: ['Input delay', 'FPS', 'Smoother games'],
      text: 'First time trying new tweaks in a while\u2014especially reg tweaks\u2014and honestly, 100% worth it. My games feel way smoother with less input delay and an unexpected FPS boost. I\u2019d definitely grab higher-tier packages and come back again.' },
    { name: 'Private reviewer', private: true, ver: 'Early tester \u00b7 name hidden', pfp: '', platform: '', uses: ['debloat'],
      tags: ['Bloat removed', 'Fresh PC'],
      text: 'At first, my PC was loaded with bloat\u2014unused apps, extra services, and way more clutter than I realized. Drob Debloat cleared all of that out and made my PC feel brand new again. If you\u2019re dealing with a bloated PC, I definitely recommend checking Drob Debloat out.' },
    { name: 'Private buyer', private: true, pfp: '', platform: '', uses: [],
      tags: ['FPS', 'Support'], stat: { big: '500 \u2192 900-1000', small: 'FPS in Fortnite' },
      text: 'Crazy tweaks got me from 500 FPS to about 900-1000 in Fortnite. Love it, and amazing support!' }
  ]
};
