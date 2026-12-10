"""
Builds index.html and products/*.html for the DROBTWEAKS site.
You do NOT need this for normal changes: prices, links and reviews live in assets/js/config.js.
Run it only if you want to change the TEXT of a page (descriptions, features, FAQ):
    python _source/build.py
It rewrites index.html and products/*.html next to this folder.
"""
import os, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://drobtweaks.com"

# ------------------------------------------------------------------ icons (24x24, stroke)
IC = {
 "bolt": '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
 "shield": '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
 "undo": '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
 "gauge": '<path d="M4 18a9 9 0 1 1 16 0"/><path d="M12 14l4-5"/>',
 "cpu": '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
 "chart": '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
 "search": '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
 "list": '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
 "mouse": '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/>',
 "globe": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
 "trash": '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
 "file": '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
 "eye": '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 "layers": '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
 "download": '<path d="M12 3v12M6 11l6 6 6-6M4 21h16"/>',
 "key": '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
 "win": '<path d="M3 5l8-1v8H3zM13 4l8-1v9h-8zM3 13h8v7l-8-1zM13 13h8v8l-8-1z"/>',
 "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 "arrow": '<path d="M5 12h14M13 6l6 6-6 6"/>',
 "back": '<path d="M19 12H5M11 6l-6 6 6 6"/>',
 "pause": '<path d="M8 5v14M16 5v14"/>',
}
def svg(n, extra=""):
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"%s>%s</svg>' % (extra, IC[n])
PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l14 8-14 8z"/></svg>'

# ------------------------------------------------------------------ products
FLAME = "--c:#ff4a1f;--cr:255,74,31;--on:#fff"
def pv(k):
    c = P[k]["color"]; return f"{FLAME};--p:{c};--pr:{rgb(c)}"

def rgb(h):
    h = h.lstrip("#"); return "%d,%d,%d" % (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))

P = {
 "tweaks": dict(slug="drobtweaks", name="DROBTWEAKS", color="#ff2d3d", on="#fff", price=60,
   role="Every tweak from every DROB app, in one app",
   short="Every tweak, one app",
   desc="The biggest DROB app. 114 tweaks and services sorted by category, a latency lab, a PC check and a benchmark. Every change undoes in one click.",
   meta="DROBTWEAKS: 114 Windows tweaks, a latency lab, PC check and benchmark in one app. Backed up first, undo in one click.",
   support="Priority support in the Discord",
   feats=[
    ("layers", "114 tweaks, sorted", "Gaming, mouse and keyboard, CPU, graphics, latency, memory, power, network, privacy, services, startup and storage. Find any tweak in seconds."),
    ("bolt", "Drob's Pick", "Switches on everything safe in one click. You can still open every tweak and see what it does."),
    ("gauge", "Latency lab", "Measure before and after, and test which region gives you the lowest delay."),
    ("search", "PC check", "Reads your hardware and tells you what is holding the PC back, like RAM running below its rated speed or a 144 Hz monitor left on 60 Hz, with a plain Big, Medium or Small impact label."),
    ("cpu", "Fits your PC", "Tweaks that do not suit your hardware or Windows build are marked Not needed on this PC or Careful on this PC before you apply them."),
    ("shield", "Still-applied check", "Windows updates can quietly undo tweaks. The app checks that yours still hold and re-applies the ones that changed, in one click."),
    ("chart", "Benchmark", "Capture a before and after of your game: average FPS, 1% lows and 0.1% lows, then see if it got better."),
    ("undo", "Undo on everything", "Every change is recorded and goes back exactly as it was. Nothing is a one-way door."),
    ("eye", "Anti-cheat labels", "Tweaks that can upset games with anti-cheat are labelled, and applying everything warns you first."),
   ],
   cats=["Gaming", "Mouse and keyboard", "CPU", "Graphics", "Latency", "Memory and boot", "Power", "Network", "Privacy", "Windows and look", "System and security", "Services", "Apps", "Startup", "Storage", "Per-game tuning", "Latency lab", "PC check", "Benchmark"],
   inside_lead="Everything the other DROB apps do, grouped so you never hunt for a setting.",
   honest="DROBTWEAKS removes what steals performance. It does not create FPS from nothing, and results depend on your PC and your game.",
   faq=[("What is the difference between DROBTWEAKS and the other apps?", "DROBTWEAKS holds every tweak from the other DROB apps in one app, plus the latency lab, PC check and benchmark. If you only need one thing, a single app costs less."),
        ("Does it come with support?", "Yes. Support runs through the Discord, with priority support for DROBTWEAKS buyers.")]),
 "tool": dict(slug="drob-tool", name="DROB TOOL", color="#3d7bff", on="#fff", price=25,
   role="The original suite",
   short="The original suite",
   desc="Clean GPU driver installs and NVIDIA profiles, a live ping optimizer with a world map, and a startup manager.",
   meta="DROB TOOL: clean GPU driver installs, NVIDIA profiles, a live ping optimizer and a startup manager for Windows.",
   support=None,
   feats=[
    ("gauge", "Clean GPU driver installs", "Strip the extras out of NVIDIA driver installs and apply tuned NVIDIA profiles."),
    ("globe", "Live ping optimizer", "Tests routes on a world map and picks the best one for your game."),
    ("list", "Startup manager", "See what launches with Windows and turn off what you do not need."),
    ("cpu", "Tuning pages", "CPU, GPU, gaming, system, power and network tweaks, grouped so you find them fast."),
    ("search", "PC check", "Reads your hardware and tells you what is holding the PC back, with a plain Big, Medium or Small impact label."),
    ("shield", "Still-applied check", "Checks that your tweaks still hold after a Windows update and re-applies the ones that changed."),
    ("chart", "Benchmark", "Capture a before and after of your game: average FPS, 1% lows and 0.1% lows."),
    ("undo", "Undo on everything", "Every change is recorded and goes back exactly as it was."),
    ("cpu", "Fits your PC", "Tweaks that do not suit your hardware are marked Not needed on this PC or Careful on this PC."),
   ],
   cats=["Home", "CPU", "GPU", "Tuning", "Gaming", "System", "Power", "Network", "PC check", "Benchmark"],
   inside_lead="The suite that started it all, now with the PC check and benchmark.",
   honest="Results depend on your PC and your game. DROB TOOL removes what steals performance; it does not create FPS from nothing.",
   faq=[("What does the live ping optimizer do?", "It tests routes to game regions and shows them on a world map, so you can pick the lowest-ping option."),
        ("Is it the same as DROBTWEAKS?", "DROBTWEAKS holds every tweak from the other DROB apps in one app. DROB TOOL is the smaller suite focused on GPU drivers, ping and tuning.")]),
 "zd": dict(slug="drob-zd", name="DROB ZD", color="#9a5bff", on="#fff", price=15,
   role="Zero delay, measured live",
   short="Zero delay, measured live",
   desc="A live delay dashboard with mouse, keyboard and latency tweaks, tuned per game by your GPU tier. 35 tweaks in five categories.",
   meta="DROB ZD: a live delay dashboard with 35 mouse, keyboard and latency tweaks for Windows.",
   support=None,
   feats=[
    ("gauge", "Live delay dashboard", "See your delay in milliseconds while you tune, instead of guessing."),
    ("mouse", "Mouse tweaks", "Pointer curve and response settings, one switch each, each one undoable."),
    ("list", "Keyboard tweaks", "Key response, repeat and layout hotkey settings."),
    ("globe", "Region test", "Tests Cloudflare and Google routes and finds the region that suits you best."),
    ("bolt", "Gaming and latency", "Settings that cut the delay between your input and the game."),
    ("cpu", "Memory and boot", "Trim memory use and what loads at boot."),
    ("trash", "Cleanup", "Clear temp files and caches."),
    ("undo", "Undo", "Everything DROB ZD changes is listed and goes back exactly as it was."),
   ],
   cats=["Dashboard", "Mouse", "Keyboard", "Gaming", "Latency", "Memory and boot", "Cleanup", "Undo"],
   inside_lead="Built around one number: how long your input takes to show up.",
   honest="The delay reading is measured on your own PC so you can see whether a change helped. It is not a promise of a number.",
   faq=[("What does the delay reading mean?", "It is the delay measured on your own PC while you tune, so you can see whether a change helped. It is not a promise of a number."),
        ("Do I need DROB TOOL too?", "No. Each app works on its own.")]),
 "debloat": dict(slug="drob-debloat", name="DROB DEBLOAT", color="#22d36b", on="#fff", price=15,
   role="A lighter, quieter Windows",
   short="A lighter, quieter Windows",
   desc="Removes preinstalled apps, telemetry and background noise, and puts it all back if you change your mind.",
   meta="DROB DEBLOAT: remove preinstalled apps, telemetry and background services from Windows, with full undo.",
   support=None,
   feats=[
    ("trash", "Safe debloat, one click", "Makes a restore point, then turns on the recommended privacy and Windows tweaks, turns down the safe services and removes the recommended apps. It asks first and tells you how many."),
    ("layers", "Apps", "Every removable Store app on your PC. The Store, Photos, Calculator, Terminal and drivers are never offered."),
    ("list", "81 services, five levels", "Safe, Drob's Pick, Standard, Extreme and Custom, with a search box. Every row says what you lose."),
    ("eye", "Privacy", "Telemetry, scheduled telemetry tasks, activity history, advertising ID and Bing in Start."),
    ("win", "Windows", "Suggested apps, lock screen and Settings ads, Copilot, Recall, Widgets and Edge nags."),
    ("chart", "Before and after", "Save your numbers, restart, and compare on your own PC."),
    ("trash", "Cleanup", "Temp files, prefetch, DNS cache, Recycle Bin and Windows Update downloads."),
    ("undo", "Full undo", "Tweaks and services go back exactly as they were. Removed apps can be restored."),
   ],
   cats=["Dashboard", "Apps", "Services", "Privacy", "Windows", "Cleanup", "Undo"],
   inside_lead="Less running in the background, and a list of exactly what changed.",
   honest="Removing an app is not always 100% reversible: Restore uses the files Windows kept, and if those are gone you reinstall from the Store. Turning off services frees a little RAM and a few processes. It does not promise FPS.",
   faq=[("Will it remove the Microsoft Store?", "No. The Store, Photos, Calculator, Terminal and drivers are never offered for removal."),
        ("Can I get the apps back?", "Restore re-registers an app from the files Windows kept. If those files are gone, reinstall it from the Store.")]),
 "reg": dict(slug="drob-reg", name="DROB REG", color="#ff8a1f", on="#fff", price=20,
   role="Registry tweaks you can read first",
   short="Registry tweaks you can read first",
   desc="A hand-built registry pack: 44 tweaks, each one showing the exact registry text it writes. Restore point first, every tweak revertible.",
   meta="DROB REG: 44 Windows registry tweaks with a restore point first, readable .reg text and exact undo.",
   support=None,
   feats=[
    ("file", "Read the exact .reg", "Every card says what it changes and shows the .reg text it writes. View it, or save it as a file."),
    ("bolt", "One-click sets", "Safe, Drob's Pick, Privacy and Input. Drob's Pick applies every tweak, after a confirmation."),
    ("layers", "44 tweaks", "Power, network, delay, privacy, input and system, each with an ON and OFF switch."),
    ("download", "Import any .reg", "Open any .reg file and see what it writes before anything happens. Risky keys are refused and listed."),
    ("shield", "Restore point first", "A restore point and a registry backup before anything changes."),
    ("undo", "Undo without the app", "Save one undo .reg that puts every old value back, even if DROB REG is not installed."),
   ],
   cats=["Power", "Network", "Delay", "Privacy", "Input", "System", "Import .reg"],
   inside_lead="Every tweak is a registry change, and nothing is hidden from you.",
   honest="Everything is a registry change. Two tweaks also run one Windows command, and their cards say so.",
   faq=[("Is this the same as running .reg files?", "It writes the same kind of registry values, with ON and OFF switches, a restore point first and an exact restore of the old values."),
        ("Can it import my own .reg files?", "Yes, after showing you what they write. Dangerous keys such as start-up keys, Winlogon and Defender are refused and listed.")]),
}
ORDER = ["tweaks", "tool", "zd", "debloat", "reg"]

COMMON_FAQ = [
 ("Is it safe?", "Every tweak is backed up before it is applied and can be reverted in one click, and every app can make a Windows restore point first. Results vary per system, since every PC is different."),
 ("Will I really get more FPS?", "It depends on your PC. The apps remove what steals performance; they do not create FPS from nothing. Most buyers notice smoother 1% lows and lower input delay first."),
 ("Is it safe with games that have anti-cheat?", "The apps change Windows settings only. A few tweaks can upset games with anti-cheat, so they are labelled in the app and applying everything warns you first. If your game's anti-cheat is strict, ask in the Discord before you apply those."),
 ("My antivirus flagged it", "Tweak tools change system settings, so some antivirus programs flag them as a false positive. Don't turn your antivirus off. Add the DROB folder to its exclusions instead, and the Discord team can walk you through it."),
 ("Where do I get my key after buying?", "Your key and download arrive after checkout. If anything is missing, open a ticket in the Discord and support will sort it."),
]
HOME_FAQ = [
 COMMON_FAQ[0], COMMON_FAQ[1], COMMON_FAQ[2], COMMON_FAQ[3],
 ("What does the free trial include?", "16 safe tweaks for mouse, keyboard, privacy and Windows speed, plus a temp-file cleaner. It needs no key and no admin rights, and it shows promos for the full apps. You install it with the free DROB Launcher, and the trial page shows every step."),
 COMMON_FAQ[4],
 ("Which app should I buy?", "Not sure? Use the chat button at the bottom right. In short: DROBTWEAKS has everything, DROB ZD is for input delay, DROB TOOL for GPU and ping, DROB DEBLOAT for background noise, and DROB REG if you want to read every registry change."),
 ("Can I talk to someone before I buy?", "Yes. Ask in the Discord, or use the chat button to find the right app."),
]

# ------------------------------------------------------------------ card bullets
BUL = {
 "tweaks": ["114 tweaks, sorted by category", "Latency lab and region test", "PC check and benchmark", "Still-applied check after updates", "Anti-cheat labels on risky tweaks", "Undo on everything"],
 "tool": ["Clean GPU driver installs", "Live ping optimizer", "Startup manager", "PC check and benchmark"],
 "zd": ["Live delay dashboard", "Mouse and keyboard tweaks", "Region test", "Undo on everything"],
 "debloat": ["81 services in five levels", "Removable apps list", "Privacy and cleanup", "Before and after, full undo"],
 "reg": ["44 registry tweaks", "Read the exact .reg first", "Import any .reg file", "Restore point first"],
}
TAG = {"tweaks": "All-in-one", "tool": "GPU and ping", "zd": "Input delay", "debloat": "Lighter Windows", "reg": "Registry"}
LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#ff4a1f"/><path d="M18 14h16c11 0 17 7 17 18s-6 18-17 18H18z M27 23v18h6c5 0 8-3 8-9s-3-9-8-9z" fill="#fff" fill-rule="evenodd"/></svg>'

# ------------------------------------------------------------------ shared pieces
def e(s): return html.escape(s, quote=True)

def head(title, desc, path, og="/media/tweaks.jpg"):
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="theme-color" content="#070709">
<link rel="canonical" href="{SITE}{path}">
<meta property="og:type" content="website"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="{SITE}{og}"><meta property="og:url" content="{SITE}{path}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23ff4a1f'/%3E%3Cpath d='M18 14h16c11 0 17 7 17 18s-6 18-17 18H18z M27 23v18h6c5 0 8-3 8-9s-3-9-8-9z' fill='%23fff' fill-rule='evenodd'/%3E%3C/svg%3E">
<link rel="stylesheet" href="/assets/css/site.css">
<script>document.documentElement.classList.add('js')</script>
</head>
"""

def footer():
    apps = "".join(f'<a class="l" href="/products/{P[k]["slug"]}">{P[k]["name"]}</a>' for k in ORDER)
    return f"""<footer><div class="wrap">
  <div class="foot">
    <div class="about"><a class="logo" href="/"><span class="wm"><b>DROB</b><i>tweaks</i></span></a><p>Windows tweaking apps for competitive players. Every change backed up, every change undoable.</p></div>
    <div class="cols">
      <div><h4>Apps</h4>{apps}</div>
      <div><h4>Get started</h4><a class="l" data-open-trial href="#">Free trial</a><a class="l" href="/#reviews">Reviews</a><a class="l" href="/#faq">FAQ</a><a class="l" data-discord href="#">Discord</a><a class="l" href="/promote" data-promo-link hidden>Promote our tweaks</a></div>
    </div>
  </div>
  <div class="disc"><p>Results vary per system. DROB apps remove what steals performance; they do not create FPS from nothing. Not affiliated with Microsoft, NVIDIA, AMD, Riot or Epic Games. Windows is a trademark of Microsoft Corporation.</p><p>&copy; 2026 DROBTWEAKS</p></div>
</div></footer>
"""

def scripts():
    return """<script src="/assets/vendor/lenis.min.js"></script>
<script src="/assets/js/config.js"></script>
<script src="/assets/js/site.js"></script>
<script src="/assets/js/promo.js"></script>
<script src="/assets/js/chat.js"></script>
</body>
</html>
"""

def checks(items):
    return '<ul class="check">' + "".join(f"<li>{e(i)}</li>" for i in items) + "</ul>"

def pn(k):
    p = P[k]
    return f"""<article class="pn{' on' if k=='tweaks' else ''}" data-key="{k}" style="{pv(k)}">
  <div class="pn-bg"><img src="/media/{k}.webp" alt="" loading="lazy" width="1600" height="900"></div>
  <div class="pn-side" aria-hidden="true"><span class="pp" data-price="{k}">${p['price']}</span><b>{p['name']}</b><i>+</i></div>
  <div class="pn-main">
    <a class="pn-media" href="/products/{p['slug']}" tabindex="-1" aria-hidden="true">
      <img src="/media/{k}.webp" alt="" loading="lazy" width="1600" height="900">
      <video data-src="/media/{k}.mp4" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
    </a>
    <div class="pn-info">
      <div class="pn-top"><h3><a href="/products/{p['slug']}">{p['name']}</a></h3><div class="pn-price"><b data-price="{k}">${p['price']}</b><small>ONE-TIME</small></div></div>
      <p>{e(p['desc'])}</p>
      {checks(BUL[k][:4])}
      <div class="pn-act"><a class="btn btn-c" data-buy="{k}" href="#">Purchase now</a><a class="btn btn-ghost" href="/products/{p['slug']}">Details</a></div>
    </div>
  </div>
</article>"""

def pn_trial():
    return f"""<article class="pn" data-key="trial" style="--c:#ff4a1f;--cr:255,74,31;--on:#fff;--p:#ff4fa3;--pr:255,79,163">
  <div class="pn-bg"><img src="/media/trial.webp" alt="" loading="lazy" width="1600" height="900"></div>
  <div class="pn-side" aria-hidden="true"><span class="pp">FREE</span><b>DROB Trial</b><i>+</i></div>
  <div class="pn-main">
    <a class="pn-media" href="#" data-open-trial tabindex="-1" aria-hidden="true">
      <img src="/media/trial.webp" alt="" loading="lazy" width="1600" height="900">
      <video data-src="/media/trial.mp4" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
    </a>
    <div class="pn-info">
      <div class="pn-top"><h3>DROB Trial</h3><div class="pn-price"><b>FREE</b><small>NO KEY NEEDED</small></div></div>
      <p>16 safe tweaks for mouse, keyboard, privacy and Windows speed. It shows promos for the full apps, which keeps it free.</p>
      {checks(["No key, no login, no admin rights", "Every change can be undone"])}
      <div class="pn-act"><a class="btn btn-pink" data-open-trial href="#">Try it free</a></div>
    </div>
  </div>
</article>"""

def fan_card(i, k):
    p = P[k]
    return f"""<a class="fc" href="/products/{p['slug']}" data-key="{k}" style="--i:{i};{pv(k)}" aria-label="{p['name']}, ${p['price']}">
  <img src="/media/{k}.webp" alt="" width="1600" height="900"{' loading="lazy"' if i else ''}>
  <video data-src="/media/{k}.mp4" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
  <span class="fl">{p['name']} <small data-price="{k}">${p['price']}</small></span>
</a>"""

def faq_cat(q):
    t = q.lower()
    if any(w in t for w in ("safe", "anti-cheat", "antivirus", "flagged", "remove the", "apps back")): return "safety"
    if any(w in t for w in ("fps", "delay reading", "ping optimizer", "really get")): return "results"
    return "buying"
FAQ_IC = {"safety": "shield", "results": "gauge", "buying": "key"}

def faq_html(items, first_open=False):
    out = []
    for n, (q, a) in enumerate(items):
        c = faq_cat(q)
        out.append(f'<details data-cat="{c}"{" open" if first_open and n == 0 else ""}><summary><span class="fq-ic">{svg(FAQ_IC[c])}</span><span class="fq-q">{e(q)}</span><i class="fq-pm" aria-hidden="true"></i></summary><div class="ans"><p>{e(a)}</p></div></details>')
    return "\n".join(out)

def sec_head(tag, title, lead=None):
    l = f'<p class="lead" data-rv style="--d:.08s">{lead}</p>' if lead else ""
    return f'<div class="sec-head"><span class="tag" data-rv><i></i>{tag}</span><h2 class="h2" data-rv style="--d:.04s">{title}</h2>{l}</div>'

CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'

# ------------------------------------------------------------------ home
def nav(home, cur_page=""):
    a = "" if home else "/"
    cur = ' class="on" aria-current="page"' if cur_page == "promote" else ""
    return f"""<header id="nav"><div class="nav-in">
  <a class="logo" href="/" aria-label="DROBtweaks home"><span class="wm"><b>DROB</b><i>tweaks</i></span></a>
  <nav class="pill" aria-label="Main">
    <i class="cap" aria-hidden="true"></i>
    <a href="{a}#apps" data-sec="apps"><i class="ni"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6h15l-1.6 9H8z"/><path d="M6 6L5 3H2"/><circle cx="9" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/></svg></i><span>Apps</span></a>
    <a href="{a}#lab" data-sec="lab"><i class="ni"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg></i><span>Frame time</span></a>
    <a href="{a}#reviews" data-sec="reviews"><i class="ni"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z"/></svg></i><span>Reviews</span></a>
    <a href="{a}#faq" data-sec="faq"><i class="ni"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 015 .9c0 1.7-2.5 2.2-2.5 3.6M12 17.2v.1"/></svg></i><span>FAQ</span></a>
    <a href="/promote"{cur}><i class="ni"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11v2a1 1 0 001 1h2l5 4V6L6 10H4a1 1 0 00-1 1z"/><path d="M15 9a4 4 0 010 6M18 6.5a8 8 0 010 11"/></svg></i><span>Promote</span></a>
    <a data-discord href="#"><i class="ni"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L4 20.5l1.4-4.5A8 8 0 1121 12z"/></svg></i><span>Discord</span></a>
  </nav>
  <div class="nav-r"><a class="btn btn-ghost" data-open-trial href="#">Try free</a><a class="btn btn-w" href="{a}#apps">Get DROBTWEAKS</a></div>
</div></header>"""

def pc_vis(k):
    p = P[k]
    return (f'<div class="pc-vis"><img src="/media/{k}.webp" alt="{p["name"]} app preview" width="1600" height="900" loading="lazy">'
            f'<video data-src="/media/{k}.mp4" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video></div>')

def cvars(k):
    return pv(k)

def pc_body(k, n):
    p = P[k]
    items = "".join(f"<li>{e(b)}</li>" for b in BUL[k][:n])
    return (f'<div class="pc-body"><span class="tagc"><i></i>{TAG[k]}</span>'
            f'<h3><a href="/products/{p["slug"]}">{p["name"]}</a></h3>'
            f'<div class="price"><b data-price="{k}">${p["price"]}</b><small>One-time</small></div>'
            f'<p>{e(p["desc"])}</p><ul class="check2">{items}</ul>'
            f'<div class="pc-act"><button class="btn btn-ghost" type="button" data-preview="{k}">Preview</button>'
            f'<a class="btn btn-solid" data-buy="{k}" href="#">Purchase now</a></div></div>')

def home():
    h = head("DROBTWEAKS | Windows tweaking apps for lower input delay and steadier frames",
             "Windows tweaking apps for competitive players. Lower input delay, steadier frames, every change backed up and one click to undo. Try the free trial.", "/")
    feat = (f'<article class="pc-feat" data-rv style="{cvars("tweaks")}"><span class="pc-badge">Most popular</span>'
            f'<a class="pc-link" href="/products/{P["tweaks"]["slug"]}" aria-label="DROBTWEAKS details">{pc_vis("tweaks")}</a>{pc_body("tweaks", 4)}</article>')
    cards = "".join(f'<article class="pc-card" data-rv style="--d:{(i % 2) * .08:.2f}s;{cvars(k)}"><a class="pc-link" href="/products/{P[k]["slug"]}" aria-label="{P[k]["name"]} details">{pc_vis(k)}</a>{pc_body(k, 4)}</article>' for i, k in enumerate(["tool", "zd", "debloat", "reg"]))
    trial = (f'<article class="pc-trial" data-rv><div class="vframe"><img src="/media/trial.webp" alt="DROB Trial app preview" loading="lazy" width="1600" height="900"><video data-src="/media/trial.mp4" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>'
             f'<button class="vplay" type="button" data-open-trial aria-label="Watch the free trial video"><i>{PLAY}</i></button></div>'
             f'<div class="pc-body"><span class="tagc"><i></i>Free</span><h3>DROB Trial</h3><div class="price"><b>$0</b><small>No key needed</small></div>'
             f'<p>16 safe tweaks for mouse, keyboard, privacy and Windows speed, in the same look as the paid apps. It shows promos for the full apps, which keeps it free.</p>'
             f'<ul class="check2"><li>No key, no login</li><li>No admin rights</li><li>Every change undoable</li><li>Temp-file cleaner</li></ul>'
             f'<div class="pc-act"><button class="btn btn-ghost" type="button" data-open-trial>Watch it</button><a class="btn btn-solid" href="/trial">Download free</a></div></div></article>')
    dots = "".join(f'<i style="background:{P[k]["color"]}"></i>' for k in ORDER)
    steps = [("layers", "Choose your app", "Pick the level of tuning that fits your PC. Not sure which? The chat button helps.", f'<span class="mini"><span class="dd">{dots}</span>5 apps</span>'),
             ("download", "Download and activate", "Your key and download arrive after checkout. Anything missing, open a ticket in the Discord.", f'<span class="mini">{svg("key")}Key and download</span>'),
             ("shield", "Apply with a safety net", "Changes are backed up first and every one undoes in a click, exactly as it was.", f'<span class="mini">{svg("undo")}Restore point first</span>'),
             ("gauge", "Measure the result", "Compare before and after on your own PC, so you see what actually changed.", f'<span class="mini">{svg("chart")}Before and after</span>')]
    steps_html = "".join(f'<div class="fs" data-rv style="--d:{i*.1:.2f}s;--i:{i}"><div class="fn"><i>{svg(ic)}</i><b>{i+1}</b></div><div class="ft"><h3>{e(t)}</h3><p>{e(d)}</p>{m}</div></div>' for i, (ic, t, d, m) in enumerate(steps))
    h += f"""<body>
{nav(True)}
<div class="amb" aria-hidden="true"></div>
<main>
<section class="hero" id="top">
  <div class="wrap">
    <span class="tag hero-pill" data-rv style="--c:#ff4a1f;--cr:255,74,31"><i></i>Free trial: 16 safe tweaks</span>
    <h1 data-rv style="--d:.06s">Lower <em>input delay.</em><br>Steadier frames.</h1>
    <p class="sub" data-rv style="--d:.14s">Windows tuning for competitive players. Every change is backed up first and one click to undo.</p>
    <div class="cta" data-rv style="--d:.22s"><a class="btn btn-c" href="#apps">{svg("layers")} View all apps</a><a class="btn btn-ghost" data-open-trial href="#">{svg("download")} Try for free</a></div>
  </div>
  <div class="reel" data-rv="pop" style="--d:.3s"><div class="reel-in" id="reel">
    <video id="reelv" muted loop playsinline preload="none" poster="/media/reel.jpg" data-src="/media/reel.mp4" aria-label="DROBtweaks apps showreel"></video>
  </div></div>
</section>

<section class="sect first" id="apps">
  <div class="wrap">
    <div class="sec-head"><h2 class="h2" data-rv>Pick your upgrade.</h2><p class="lead" data-rv style="--d:.06s">Optimize your setup. Play at your best.</p></div>
    <div class="segwrap" data-rv style="--d:.1s"><div class="seg" id="seg" role="tablist"><i class="thumb"></i><button class="on" type="button" role="tab" data-seg="apps">Apps</button><button type="button" role="tab" data-seg="trial">Free trial</button></div></div>
    <div class="ppanel on" id="p-apps">
      {feat}
      <div class="pc-grid">{cards}</div>
    </div>
    <div class="ppanel" id="p-trial">{trial}</div>
  </div>
</section>

<section class="sect lab" id="lab">
  <div class="wrap split">
    <div>
      <span class="tag" data-rv><i></i>Frame time</span>
      <h2 class="h2" data-rv style="--d:.04s">Feel the spikes go away.</h2>
      <p class="lead" data-rv style="--d:.08s">Average FPS hides the part you feel. Drag across: the left is a stock Windows session with background spikes, the right is the same game after tuning.</p>
      <div class="quote" data-rv style="--d:.12s"><small>Why it matters</small><b>Steady frames beat high ones.</b> A smooth 1% low is what makes aim and movement feel consistent in a fight.</div>
      <div class="chiprow" data-rv style="--d:.16s"><span>{svg("chart")} 1% lows</span><span>{svg("gauge")} Input delay</span><span>{svg("clock")} Frame pacing</span><span>{svg("undo")} Fully undoable</span></div>
      <p class="note" data-rv>{svg("undo")}<span>Illustration made for this page to show the idea. Your numbers depend on your PC and your game.</span></p>
    </div>
    <div class="panel" data-rv="pop">
      <div class="panel-h"><span><i></i>Frame time, stock vs tuned</span><em>Demo</em></div>
      <div class="panel-b">
        <div class="wipe" id="wipe">
          <canvas id="ftc" width="1280" height="640" aria-label="Frame time graph comparing a stock session with a tuned one"></canvas>
          <span class="tg l">Stock</span><span class="tg r">Tuned</span>
          <input id="ftr" type="range" min="6" max="94" value="50" aria-label="Drag to compare stock and tuned frame times">
          <div class="handle" id="fth"><i>&lt;&gt;</i></div>
        </div>
        <div class="reads"><div class="read stock"><b id="rS1">--</b><span>1% low FPS, stock</span></div><div class="read tuned"><b id="rT1">--</b><span>1% low FPS, tuned</span></div></div>
      </div>
    </div>
  </div>
</section>

<section class="sect how" id="how">
  <div class="wrap">
    <div class="sec-head"><span class="tag" data-rv><i></i>How it works</span><h2 class="h2" data-rv style="--d:.04s">From purchase to tuned in four steps.</h2><p class="lead" data-rv style="--d:.08s">A clear process, safe controls, and no mystery switches.</p></div>
    <div class="flow" id="flow"><div class="flow-line" aria-hidden="true"><i></i></div>{steps_html}</div>
  </div>
</section>

<section class="sect reviews" id="reviews">
  <div class="wrap">
    <div class="sec-head"><span class="tag" data-rv><i></i>Reviews</span><h2 class="h2" data-rv style="--d:.04s">What players say.</h2><p class="lead" data-rv style="--d:.08s">Real messages from people who run the apps.</p></div>
    <div class="rgrid" data-reviews="all"></div>
  </div>
</section>

<section class="sect faq" id="faq">
  <div class="wrap fq">
    <aside class="fq-side">
      <span class="tag" data-rv><i></i>FAQ</span>
      <h2 class="h2" data-rv style="--d:.04s">Questions, answered straight.</h2>
      <p class="lead" data-rv style="--d:.08s">Short answers on safety, results and buying.</p>
      <div class="fq-filters" data-rv style="--d:.12s" role="group" aria-label="Filter questions"><button class="on" type="button" data-f="all">All</button><button type="button" data-f="safety">Safety</button><button type="button" data-f="results">Results</button><button type="button" data-f="buying">Buying</button></div>
      <div class="fq-help" data-rv style="--d:.16s"><b>Still unsure?</b><p>Ask the assistant, or talk to a real person in the Discord.</p><div class="acts"><button class="btn btn-c btn-sm" type="button" data-open-chat>Ask the assistant</button><a class="btn btn-ghost btn-sm" data-discord href="#">Discord</a></div></div>
    </aside>
    <div class="faq-list fq-list" data-rv="pop">
      {faq_html(HOME_FAQ, True)}
    </div>
  </div>
</section>

{promo_teaser()}

<section class="discord" style="padding:0"><div class="wrap"><div class="cta-card" data-rv="pop">
  <div><span class="tag"><i></i>Community</span><h2 class="h2">Join the DROBTWEAKS Discord</h2><p>Updates, giveaways and hands-on support from people who tune their rigs for fun.</p></div>
  {checks(["Support tickets", "Product updates", "Giveaways", "Tweak talk"])}
  <a class="btn btn-c" data-discord href="#">Join the Discord</a>
</div></div></section>
</main>
"""
    h += footer() + scripts()
    return h


# ------------------------------------------------------------------ promote (creator applications)
def ghost():
    """Faded, unreadable preview of the application form. Pure decoration."""
    f = '<div class="gh-f"><i></i><b></b></div>'
    return ('<div class="ghost" aria-hidden="true">' + f + '<div class="gh-2">' + f + f + '</div>' + f +
            '<div class="gh-f"><i></i><b class="tall"></b></div><div class="gh-btn"></div></div>')

def promo_teaser():
    return f"""<section class="sect promo" id="promote"><div class="wrap">
  <div class="promo-card soon" data-promo-card data-rv="pop">
    <div class="pm-txt">
      <span class="tag"><i></i><span data-promo-tag>Coming soon</span></span>
      <h2 class="h2">Promote our tweaks.</h2>
      <p class="lead">Make content with the DROB apps. Our creator program is paid and still in the making.</p>
      <p class="pm-note" data-promo-open hidden>We are collecting creators now. The ones we accept get all the details.</p>
      <p class="pm-note" data-promo-soon>Applications are not open yet. Watch the <a data-discord href="#">Discord</a> for the announcement.</p>
      <div class="pm-act"><a class="btn btn-c" data-promo-open href="/promote" hidden>Apply to be a creator</a></div>
    </div>
    {ghost()}
  </div>
</div></section>"""

def fld(name, label, ctl, hint="", opt=False, wide=False):
    o = '<em class="opt">Optional</em>' if opt else ""
    hn = f'<small class="hint">{hint}</small>' if hint else ""
    return (f'<div class="fld{" w" if wide else ""}" data-fld="{name}"><label for="f-{name}"><span>{label}</span>{o}</label>'
            f'{ctl}{hn}<p class="fe" id="e-{name}" role="alert"></p></div>')

def inp(name, typ="text", maxlen=100, ac="off", ph="", extra=""):
    return (f'<input id="f-{name}" name="{name}" type="{typ}" maxlength="{maxlen}" autocomplete="{ac}" '
            f'autocapitalize="off" spellcheck="false" placeholder="{ph}" {extra}>')

def sel(name, options):
    opts = '<option value="">Choose one</option>' + "".join(f'<option value="{e(o)}">{e(o)}</option>' for o in options)
    return f'<select id="f-{name}" name="{name}">{opts}</select>'

RANGES = ["Under 1K", "1K to 5K", "5K to 20K", "20K to 100K", "100K or more"]

def promo_form():
    about = (fld("name", "Your name", inp("name", ac="name", maxlen=60)) +
             fld("email", "Email", inp("email", "email", 120, "email")) +
             fld("discord", "Discord username", inp("discord", maxlen=40), "So we can reach you quickly.", wide=True))
    chan = (fld("tiktok", "TikTok username", '<div class="at"><span aria-hidden="true">@</span>' + inp("tiktok", maxlen=60, ph="username") + '</div>', "Just the username, not the link.", wide=True) +
            fld("followers", "TikTok followers", sel("followers", RANGES)) +
            fld("views", "Average views per video", sel("views", RANGES)) +
            fld("other", "Other channels", inp("other", maxlen=300, ph="YouTube, Instagram, Twitch..."), "Links or usernames.", opt=True, wide=True) +
            fld("best", "Your best video", inp("best", "url", 300, ph="https://"), "A link to the video you are proudest of.", opt=True, wide=True))
    plan = (fld("niche", "What you mostly post", sel("niche", ["Gaming clips", "PC tech and optimization", "Setups and builds", "Something else"])) +
            fld("used", "Have you used DROB apps?", sel("used", ["I own one or more", "I tried the free trial", "Not yet"])) +
            fld("games", "Games you mainly play", inp("games", maxlen=120), opt=True, wide=True) +
            fld("plan", "How would you promote DROB?", '<div class="ta"><textarea id="f-plan" name="plan" rows="6" maxlength="1200"></textarea><span class="count" id="c-plan" aria-hidden="true">0 / 1200</span></div>',
                "What videos you would make and how often you would post.", wide=True))
    return f"""<form id="promo-form" class="apply" novalidate>
  <fieldset><legend>About you</legend><div class="fgrid">{about}</div></fieldset>
  <fieldset><legend>Your channels</legend><div class="fgrid">{chan}</div></fieldset>
  <fieldset><legend>Your plan</legend><div class="fgrid">{plan}</div></fieldset>
  <div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
  <div class="fld w chkrow" data-fld="consent"><label class="chk"><input type="checkbox" id="f-consent" name="consent"><span>I agree to be contacted about this application.</span></label><p class="fe" id="e-consent" role="alert"></p></div>
  <p class="fbanner" id="promo-err" role="alert" hidden></p>
  <div class="fsub"><button class="btn btn-c" id="promo-send" type="submit">Send application</button><p>We read every application and reply if it looks like a fit.</p></div>
</form>
<div class="done" id="promo-done" hidden>
  <i>{CHECK_SVG}</i><h3>Application received</h3>
  <p>Thanks for applying. If it looks like a fit, we will message you on Discord or by email.</p>
  <a class="btn btn-ghost" href="/">Back to the site</a>
</div>"""

def promote():
    h = head("Promote our tweaks | DROBTWEAKS creator program",
             "Apply to the paid DROBTWEAKS creator program and make content with the DROB Windows tweaking apps.", "/promote")
    look = checks(["Original gaming or PC content", "A real, active audience", "Honest results from your own PC", "You post regularly"])
    h += f"""<body>
{nav(False, "promote")}
<div class="amb" aria-hidden="true"></div>
<main>
<section class="sect first promo-page"><div class="wrap pg">
  <aside class="pg-side">
    <span class="tag" data-rv><i></i><span data-promo-tag>Coming soon</span></span>
    <h1 data-rv style="--d:.05s">Promote our tweaks.</h1>
    <p class="lead" data-rv style="--d:.1s">Make content with the DROB apps. Our creator program is paid and still in the making.</p>
    <div class="look" data-rv style="--d:.14s"><h2>What we look for</h2>{look}</div>
  </aside>
  <div class="pg-main" data-rv="pop" style="--d:.1s">
    <div class="apply-card" data-promo-soon>
      <div class="apply-soon"><b>Applications are not open yet.</b><p>The form will appear on this page when the program opens. Watch the <a data-discord href="#">Discord</a> for the announcement.</p></div>
      {ghost()}
    </div>
    <div class="apply-card" data-promo-open hidden>
      <p class="apply-intro">We are collecting creators now. Tell us about your channel and how you would promote DROB. The creators we accept get all the details, including how payment works.</p>
      {promo_form()}
    </div>
  </div>
</div></section>
</main>
"""
    h += footer() + scripts()
    return h


# ------------------------------------------------------------------ free trial page (written guide, download unlocks after every step is read)
TRIAL_STEPS = [
 ("What you are downloading",
  "You download the <b>DROB Launcher</b>, not the trial itself. The launcher installs DROB Trial for you and keeps it up to date. The launcher is free and the trial needs no key."),
 ("If Chrome or Windows shows a warning",
  "The launcher is new, so Chrome may say the file is <b>not commonly downloaded</b> and Windows may show <b>Windows protected your PC</b>. That usually means few people have downloaded it yet. In Chrome, open your downloads and choose <b>Keep</b>. In Windows, press <b>More info</b>, then <b>Run anyway</b>. Keep your antivirus on, and only download from this page. If your antivirus blocks the file, open a ticket in the Discord."),
 ("Open the launcher",
  "Double-click <b>DROBLauncher.exe</b>. When it asks you to activate a license, press <b>Continue without a key</b>. The trial is free, so you do not need one."),
 ("Install DROB Trial",
  "In the list on the left, pick <b>DROB TRIAL</b>, then press <b>Install</b>. The launcher downloads it, checks that the file is intact and unpacks it. This takes about a minute."),
 ("Launch it",
  "Press <b>Launch</b>. Press <b>Free pack</b> to turn on all 16 safe tweaks, or switch them on one at a time. Every switch can be turned off again, and <b>Applied and Undo</b> puts everything back exactly as it was."),
 ("About the promos",
  "The trial shows promos for the full apps. That is what keeps it free. Every promo opens drobtweaks.com. If you want more tweaks later, the full apps are on the home page, and you can ask anything in the Discord."),
]

def trial():
    h = head("Download the free trial | DROBTWEAKS",
             "Install the free DROB Trial in a few steps: download the DROB Launcher, open it and install DROB Trial. No key, no login.", "/trial", "/media/trial.jpg")
    n = len(TRIAL_STEPS)
    lock = '<svg class="ic-lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.2"/><path d="M8.5 11V8a3.5 3.5 0 017 0v3"/></svg>'
    dl = svg("download").replace('<svg ', '<svg class="ic-dl" ', 1)
    def btn(extra=""):
        return (f'<a class="btn btn-pink dl" data-dl role="button" aria-disabled="true" tabindex="0"{extra}>'
                f'{lock}{dl}<span data-dl-t>Read all {n} steps to download</span></a>')
    steps = "".join(
        f'<li data-rv style="--d:{0.04 * i:.2f}s"><article class="tstep" data-tstep><span class="tn" aria-hidden="true"><i>{i + 1}</i>{CHECK_SVG}</span>'
        f'<div class="tb"><h2>{t}</h2><p>{p}</p></div></article></li>'
        for i, (t, p) in enumerate(TRIAL_STEPS))
    h += f"""<body class="trial-page">
{nav(False)}
<div class="amb" aria-hidden="true"></div>
<main>
<section class="sect first promo-page"><div class="wrap pg">
  <aside class="pg-side">
    <span class="tag" data-rv style="--pr:255,79,163"><i></i>Free trial</span>
    <h1 data-rv style="--d:.05s">Download the free trial.</h1>
    <p class="lead" data-rv style="--d:.1s">The trial installs through the DROB Launcher. Read the {n} steps. The download unlocks when you have read them all.</p>
    <div class="tprog" data-rv style="--d:.14s" data-tprog>
      <div class="tprog-top"><span><b data-count>0</b> of {n} steps read</span><span class="tprog-state" data-state>Locked</span></div>
      <div class="tprog-bar" role="progressbar" aria-valuemin="0" aria-valuemax="{n}" aria-valuenow="0" data-bar><i data-fill></i></div>
      {btn()}
      <p class="tprog-note">Downloads DROBLauncher.exe, the app that installs the trial. Windows only, no key, no login. <span class="sr" aria-live="polite" data-live></span></p>
    </div>
  </aside>
  <div class="pg-main">
    <ol class="tsteps">{steps}</ol>
    <div class="tend" data-rv="pop">
      <h2>That is everything.</h2>
      <p>Ready? Download the launcher, then follow the steps you just read. Stuck anywhere? Open a ticket in the <a data-discord href="#">Discord</a>.</p>
      {btn()}
      <noscript><p class="tnojs">Your browser has scripts turned off, so the button stays locked. <a href="/DROBLauncher.exe">Download the launcher</a> after you read the steps above.</p></noscript>
    </div>
  </div>
</div></section>
</main>
"""
    h += footer() + scripts().replace("</body>", '<script src="/assets/js/trial.js"></script>\n</body>')
    return h


# ------------------------------------------------------------------ product page
def product(k):
    p = P[k]
    title = f"{p['name']} | {p['role']}"
    h = head(title, p["meta"], "/products/" + p["slug"], f"/media/{k}.jpg")
    others = [o for o in ORDER if o != k]
    sub = "".join([
        f'<span>{svg("win")} Windows</span>',
        f'<span>{svg("key")} Key and download after checkout</span>',
        (f'<span>{svg("shield")} {p["support"]}</span>' if p["support"] else "")])
    feats = "\n".join(f'<div class="feat" data-rv style="--d:{(i % 3) * .07:.2f}s"><div class="ic">{svg(ic)}</div><h3>{e(t)}</h3><p>{e(d)}</p></div>' for i, (ic, t, d) in enumerate(p["feats"]))
    cats = "".join(f"<span>{e(c)}</span>" for c in p["cats"])
    faq = list(p["faq"]) + COMMON_FAQ[:2] + [COMMON_FAQ[2], COMMON_FAQ[4]]
    oth = "".join(f'<a class="oc" href="/products/{P[o]["slug"]}" style="{pv(o)}" data-rv><div class="im"><img src="/media/{o}.webp" alt="" loading="lazy" width="1600" height="900"></div><b>{P[o]["name"]}</b><span>{e(P[o]["short"])}</span></a>' for o in others)
    h += f"""<body style="{pv(k)}">
{nav(False)}
<main>
<header class="ph">
  <div class="wrap">
    <a class="back" href="/#apps">{svg("back")} All apps</a>
    <div class="ph-grid">
      <div>
        <span class="tag" data-rv><i></i>{TAG[k]}</span>
        <h1 data-rv style="--d:.05s">{p['name']}</h1>
        <p class="role" data-rv style="--d:.1s">{e(p['role'])}</p>
        <p class="desc" data-rv style="--d:.14s">{e(p['desc'])}</p>
        <div class="buybox" data-rv style="--d:.18s">
          <div class="pricebig" data-price="{k}">${p['price']}<small>One-time price</small></div>
          <a class="btn btn-c" data-buy="{k}" href="#">Buy {p['name']}</a>
          <a class="btn btn-ghost" data-open-trial href="#">Try the free trial</a>
        </div>
        <div class="subline" data-rv style="--d:.24s">{sub}</div>
      </div>
      <div class="win" data-player data-rv="pop">
        <div class="stage">
          <img src="/media/{k}.webp" alt="{p['name']} app preview" width="1600" height="900">
          <video data-src="/media/{k}.mp4" muted loop playsinline preload="none" aria-label="{p['name']} app preview"></video>
          <button class="vbtn pp" type="button" aria-label="Pause preview">{svg("pause")}</button>
        </div>
      </div>
    </div>
  </div>
</header>

<section class="sect" style="padding-top:clamp(30px,4vw,60px)"><div class="wrap">
  {sec_head("What you get", "Everything inside " + p["name"] + ".")}
  <div class="feats">{feats}</div>
</div></section>

<section class="sect" style="padding-top:0;border-top:0"><div class="wrap inside">
  <div><span class="tag" data-rv><i></i>Inside</span><h2 class="h2" data-rv style="--d:.04s">What is inside.</h2><p class="lead" data-rv style="--d:.08s">{e(p['inside_lead'])}</p></div>
  <div><div class="cats" data-rv>{cats}</div><p class="honest" data-rv><b>Good to know.</b> {e(p['honest'])}</p></div>
</div></section>

<section class="sect reviews" id="reviews" style="padding-top:clamp(30px,4vw,60px)"><div class="wrap">
  {sec_head("Reviews", "What buyers say.")}
  <div class="rgrid" data-reviews="{k}"></div>
</div></section>

<section class="sect faq" id="faq" style="padding-top:0"><div class="wrap">
  {sec_head("FAQ", "Questions, answered straight.")}
  <div class="faq-list" data-rv>{faq_html(faq)}</div>
</div></section>

<section class="sect" style="padding-top:0"><div class="wrap">
  {sec_head("More apps", "Other DROB apps.")}
  <div class="others">{oth}</div>
</div></section>
</main>
<div class="stick" role="region" aria-label="Buy {p['name']}"><b>{p['name']}</b><span class="pr" data-price="{k}">${p['price']}</span><a class="btn btn-c" data-buy="{k}" href="#">Buy now</a></div>
"""
    h += footer() + scripts()
    return h

if __name__ == "__main__":
    os.makedirs(os.path.join(ROOT, "products"), exist_ok=True)
    open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8").write(home())
    for k in ORDER:
        open(os.path.join(ROOT, "products", P[k]["slug"] + ".html"), "w", encoding="utf-8").write(product(k))
    open(os.path.join(ROOT, "promote.html"), "w", encoding="utf-8").write(promote())
    open(os.path.join(ROOT, "trial.html"), "w", encoding="utf-8").write(trial())
    print("built index.html, promote.html, trial.html and", len(ORDER), "product pages")
