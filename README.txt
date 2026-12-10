DROBtweaks site v17
Upload the contents of this folder to the GitHub repo (drobic5/drobtweaks), Vercel deploys it.

Prices, buy links, Discord link, launcher file, reviews: assets/js/config.js
  - Buyer profile pictures: drop the image into media/pfp/ and write its path in the review's pfp field (for example '/media/pfp/jake.jpg').
    Leave pfp empty and a clean default avatar is drawn. Buyers who do not want their name shown: name 'Private buyer', private: true.
Hero video: media/reel.mp4 (and media/reel.jpg as its poster). Replace both files to change it.
Page text (descriptions, features, FAQ): edit _source/build.py, then run: python _source/build.py

Free trial now goes through the launcher (new in v17)
  "Download free" (home card, popup, chat) no longer downloads a zip. It opens /trial (trial.html), a page with a 6-step written guide
  and one download button that downloads the DROB Launcher (DROBLauncher.exe). The launcher installs DROB Trial.
  1. Put DROBLauncher.exe in the ROOT of the repo (next to index.html). GitHub's web upload limit is 25 MB per file.
     If it is bigger, make a GitHub release, attach the exe, and put that direct link in assets/js/config.js -> launcherFile.
  2. Delete the old DROB-Trial.zip from the repo, nothing points at it any more.
  3. The download button stays locked until every step was read (scrolled into view and given time). trialReadFirst: false in config.js unlocks it at once.
     This is a soft gate in the browser only. Anyone who types the exe URL can still download it.
  4. Page text for the steps: TRIAL_STEPS in _source/build.py (then run python _source/build.py). Script: assets/js/trial.js.
  The top bar now has a Promote link to /promote (shown on desktop; the top pill is hidden on narrow phone screens, the footer still has Promote).

Creator applications ("Promote our tweaks")
  It is OPEN: the home page block links to /promote, which has the application form and says the creator program is paid and in the making.
  The form can only send once Vercel has the variable  APPLY_TO  (the inbox that should get applications, several allowed, separated by commas).
    Vercel -> Settings -> Environment Variables -> add APPLY_TO, then redeploy (variables only apply to a new deployment).
    It must live in Vercel only, never in a site file. RESEND_API_KEY (and FROM_EMAIL if you set one) are the same ones api/subscribe.js uses.
  Until APPLY_TO is set, people who press Send see a message pointing them to the Discord and nothing is lost on your side.
  Each application arrives as one email with the TikTok profile link, the ranges, their plan and a Reply-To of the applicant.
  Upload api/apply.js to the api folder of the repo next to subscribe.js and launcher.js.
  To close it again: in assets/js/config.js set  promo: { open: false }  (faded "Coming soon" block, no form).
