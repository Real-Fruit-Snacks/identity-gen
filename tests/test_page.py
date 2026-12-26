"""Browser checks for identity-gen. Run: pip install playwright && playwright install chromium && python tests/test_page.py

--browser webkit or --browser firefox runs them in that browser instead of Chromium.
"""
import argparse, json, re, sys, time
from pathlib import Path
from browsers import launch
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / "index.html").as_uri()
ap = argparse.ArgumentParser(description="Browser checks for identity-gen.")
ap.add_argument("--browser", default="chromium", choices=["chromium", "firefox", "webkit"])
BROWSER = ap.parse_args().browser
failures = []

def check(name, ok):
    print(("PASS " if ok else "FAIL ") + name)
    if not ok:
        failures.append(name)

def until(pg, true):
    """Wait for something the page does on its own, however busy the computer is, and say whether it happened."""
    end = time.monotonic() + 15
    while not true() and time.monotonic() < end:
        pg.wait_for_timeout(50)
    return true()

with sync_playwright() as p:
    browser = launch(p, BROWSER)
    ctx = browser.new_context(accept_downloads=True, viewport={"width": 900, "height": 1200})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL)
    page.wait_for_timeout(300)

    name = page.text_content("#name")
    check("identity renders", bool(name and name.strip()))
    check("password defaults to a passphrase", "-" in page.locator("#account .field-value").nth(3).text_content())

    seed = page.text_content("#seedview")
    for _ in range(5):
        page.click("#new")
    page.fill("#seedin", seed)
    page.click("#loadseed")
    page.wait_for_timeout(200)
    check("seed restores the same identity", page.text_content("#name") == name)

    page.click("#new")
    check("undo enabled after new identity", not page.is_disabled("#undo"))
    page.click("h1")
    page.keyboard.press("u")
    page.wait_for_timeout(200)
    check("undo shortcut restores previous identity", page.text_content("#name") == name)

    page.click("#addsec")
    page.keyboard.type("What was your first car?")
    page.keyboard.press("Enter")
    check("security question added", page.locator("#security .field-name").count() == 1)
    page.click("#addcustom")
    page.keyboard.type("Referral code · café")
    page.keyboard.press("Enter")
    check("custom field added", page.locator("#custom .field-name").count() == 1)

    with page.expect_download() as d:
        page.click("#dltext")
    text = Path(d.value.path()).read_text(encoding="utf-8")
    check("text export includes security question", "What was your first car?" in text)
    check("text export preserves non-ASCII custom fields", "Referral code · café" in text)
    check("email handle has no trailing @", "@" not in [l for l in text.splitlines() if "Email handle" in l][0])

    styles = page.locator("#astyle option").evaluate_all("items => items.map(item => item.value)")
    check("all 14 illustration choices are available", len(set(styles)) == 14)
    original_seed = page.text_content("#seedview")
    page.click("#browse")
    check("the quick selector and gallery have the same choices in the same order",
          page.locator("[data-avatar]:enabled").evaluate_all("tiles => tiles.map(tile => tile.dataset.avatar)") == styles)
    page.click("#studio-reroll")
    page.click("[data-avatar=bloom]")
    page.click("[data-round=true]")
    check("circle previews retain the square artwork",
          page.locator("#studio-preview.round").count() == 1 and
          page.locator("#studio-preview").get_attribute("src") == page.locator("[data-avatar=bloom] img").get_attribute("src"))
    page.keyboard.press("Escape")
    check("dismissing avatar previews preserves the seed and focus",
          page.text_content("#seedview") == original_seed and page.evaluate("document.activeElement.id") == "browse")
    page.click("#photo")
    page.click("[data-avatar=sunset]")
    page.click("#studio-use")
    check("choose a style without changing the seed", page.input_value("#astyle") == "sunset" and
          page.text_content("#seedview") == original_seed)
    page.click("#new")
    page.select_option("#astyle", "initials")
    page.click("#undo")
    check("undo restores the style with the profile", page.input_value("#astyle") == "sunset" and
          page.text_content("#seedview") == original_seed)
    for style in styles:
        page.select_option("#astyle", style)
        page.click("#newphoto")
        page.wait_for_timeout(80)
        check(f"offline style renders: {style}", page.locator("#photo svg").count() == 1)

    page.select_option("#astyle", "pixel")
    for _ in range(100):
        page.click("#newphoto")
    check("100 pixel renders without errors", not errors)
    page.select_option("#astyle", "duck")
    for _ in range(100):
        page.click("#newphoto")
    check("100 duck renders without errors", not errors)
    page.select_option("#astyle", "house")
    for _ in range(100):
        page.click("#newphoto")
    check("100 house renders without errors", not errors)

    with page.expect_download() as d:
        page.click("#saveimg")
    check("avatar PNG download", d.value.suggested_filename.endswith(".png"))

    page.reload()
    page.wait_for_timeout(300)
    check("identity survives reload", page.text_content("#name") == name)
    check("recent list populated", page.locator("#recent li").count() >= 1)

    page.evaluate("() => { const r = document.getElementById('kitrate'); r.value = 80; r.dispatchEvent(new Event('input', { bubbles: true })); }")
    check("kit slider updates its label", page.text_content("#kitratev") == "80%")
    page.click("#pwModeChars")
    check("random-character mode changes the password", len(page.locator("#account .field-value").nth(3).text_content()) == 20)

    page.click("#themebtn")
    try:   # the switch runs inside a view transition, so it can land a frame after the click
        page.wait_for_function("() => document.documentElement.getAttribute('data-theme') === 'light'", timeout=2000)
    except Exception:
        pass
    check("theme toggle sets data-theme", page.evaluate("document.documentElement.getAttribute('data-theme')") == "light")

    page.evaluate("localStorage.setItem('another-app:progress', 'keep')")
    page.click("#reset")
    check("reset focuses Cancel", page.locator('#confirm [value=cancel]').evaluate("e => e === document.activeElement"))
    page.keyboard.press("Escape")
    check("cancelling reset keeps the profile", page.text_content("#name") == name)
    page.click("#reset")
    page.click("#confirm button[value=ok]")
    check("reset produces a fresh identity", until(page, lambda: page.text_content("#name") not in ("", name)))
    check("reset only clears this app", page.evaluate("localStorage.getItem('another-app:progress') === 'keep' && localStorage.getItem('rfs-theme') === 'light'"))
    page.click("#addcustom")
    page.keyboard.type("Sample field")
    page.keyboard.press("Enter")
    page.click("#custom .remove")
    check("remove focuses Cancel", page.locator('#remove-row [value=cancel]').evaluate("e => e === document.activeElement"))
    page.keyboard.press("n")
    page.keyboard.press("Escape")
    check("cancel preserves the field and modal blocks shortcuts", page.locator("#custom .field-name").text_content() == "Sample field")
    page.click("#custom .remove")
    page.click('#remove-row [value=ok]')
    page.locator("#custom .field-name").wait_for(state="detached")
    check("confirmed field removal", not page.locator("#custom .field-name").count())

    def read_text(name):
        return (ROOT / name).read_text(encoding="utf-8")

    v_page = re.search(r'const VERSION = "([^"]+)"', read_text("index.html")).group(1)
    v_sw = re.search(r'const VERSION = "([^"]+)"', read_text("sw.js")).group(1)
    v_log = re.search(r"## ([0-9.]+)", read_text("CHANGELOG.md")).group(1)
    check("version matches between page, service worker and changelog", v_page == v_sw == v_log)
    check("footer shows the version", page.text_content("#ver") == "v" + v_page)

    # Each check below starts from an empty browser profile.
    def fresh(c=None):
        pg = (c or browser.new_context(accept_downloads=True, viewport={"width": 900, "height": 1200})).new_page()
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto(URL)
        pg.wait_for_timeout(300)
        return pg

    # Windows draws a backplate behind text in contrast themes. Solid controls must
    # pair the user's selection colors across the whole button and its children.
    # Safari doesn't run on Windows, and WebKit has no forced-color-adjust.
    for scheme in ("light", "dark") if BROWSER != "webkit" else ():
        contrast = browser.new_context(forced_colors="active", color_scheme=scheme,
                                       reduced_motion="reduce", viewport={"width": 1250, "height": 860})
        pg = fresh(contrast)
        for control, opener in (("#new", None), ("#studio-use", "#browse"),
                                ("#confirm [value=ok]", "#reset")):
            if opener:
                pg.click(opener)
            button = pg.locator(control)
            button.hover()
            check(f"{scheme} contrast theme keeps a visible label on {control}", button.evaluate("""btn => {
                const style = getComputedStyle(btn);
                return matchMedia('(forced-colors: active)').matches &&
                    style.forcedColorAdjust === 'none' && style.color !== style.backgroundColor &&
                    [...btn.querySelectorAll('kbd')].every(k => getComputedStyle(k).color === style.color);
            }"""))
            if opener:
                pg.keyboard.press("Escape")
        contrast.close()

    def val(pg, label):   # the value shown on the row with this label
        return pg.evaluate("""l => { const r = [...document.querySelectorAll('.r')].find(r => r.querySelector('.field-name').textContent === l);
            return r ? [...r.querySelector('.field-value').childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('') : null; }""", label)

    def edit(pg, label, text):
        pg.locator(".r", has=pg.locator(f'.field-name:text-is("{label}")')).locator(".field-value").click()
        pg.keyboard.press("ControlOrMeta+A")
        if text:
            pg.keyboard.type(text)
        else:
            pg.keyboard.press("Delete")
        pg.keyboard.press("Enter")

    pg = fresh()
    pg.fill("#notes", "keep these notes")
    pw = val(pg, "Password")
    edit(pg, "Full name", "")
    pg.reload()
    pg.wait_for_timeout(300)
    check("identity with an empty name survives reload", val(pg, "Password") == pw and pg.input_value("#notes") == "keep these notes")
    pg.context.close()

    def clip(pg, button):   # what an export button puts on the clipboard
        pg.evaluate("navigator.clipboard.writeText = async t => { window.__clip = t; }")
        pg.click(button)
        pg.wait_for_function("() => window.__clip !== undefined")
        return pg.evaluate("window.__clip")

    pg = fresh()
    exported = json.loads(clip(pg, "#copyjson"))
    check("JSON export carries the full seed", exported["seed"] == pg.text_content("#seedview"))
    check("JSON export keeps site, notes and seed first", list(exported)[:3] == ["site", "notes", "seed"])
    pg.click("#new")
    pg.fill("#seedin", exported["seed"])
    pg.click("#loadseed")
    check("a seed from the JSON export loads", pg.text_content("#seedview") == exported["seed"])
    pg.context.close()

    pg = fresh()
    pg.fill("#seedin", "0123456789abcdef-fedcba9876543210")
    pg.click("#loadseed")
    avatar = pg.inner_html("#photo svg")
    pg.reload()
    pg.wait_for_timeout(300)
    check("a loaded seed survives reload", pg.text_content("#seedview") == "0123456789abcdef-fedcba9876543210")
    check("a loaded seed's avatar survives reload", pg.inner_html("#photo svg") == avatar)
    pg.context.close()

    # Anyone who sees a name and username can work out the seed of the visible fields. Even the seed itself must not
    # lead to the password or PIN, in either password mode.
    def shown(pg):
        return dict(pg.evaluate("""() => [...document.querySelectorAll('.r')].map(r => [r.querySelector('.field-name').textContent,
            [...r.querySelector('.field-value').childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('')])"""))

    def load(pg, seed):
        pg.fill("#seedin", seed)
        pg.click("#loadseed")
        return shown(pg)

    for mode in ("#pwModePhrase", "#pwModeChars"):
        pg = fresh()
        pg.click(mode)
        pg.click("#new")
        made, seed = shown(pg), pg.text_content("#seedview")
        runs = [made] + [load(pg, seed) for _ in range(4)]
        secrets = [(r.pop("Password"), r.pop("PIN")) for r in runs]
        check(f"a seed repeats every visible field ({mode})", len(made) == 19 and all(r == made for r in runs))
        check(f"a password can't be reproduced from the visible fields or the seed ({mode})", len({pw for pw, _ in secrets}) == 5)
        check(f"a PIN can't be reproduced from the visible fields or the seed ({mode})", len({pin for _, pin in secrets}) > 1)
        pg.click("#undo")
        check(f"undo keeps the saved password and PIN ({mode})", (val(pg, "Password"), val(pg, "PIN")) == secrets[3])
        pg.reload()
        pg.wait_for_timeout(300)
        check(f"reload keeps the saved password and PIN ({mode})", (val(pg, "Password"), val(pg, "PIN")) == secrets[3])
        pg.context.close()

    pg = fresh()
    load(pg, "0123456789abcdef-fedcba9876543210")
    kept = [val(pg, k) for k in ("Full name", "Username", "Email handle", "City", "ZIP", "Street", "Occupation", "Company", "Hobby")]
    check("a seed from an earlier version still gives the same fields after the phone number", kept ==
          ["Morgan Thornton", "pinemoon", "sunny.spruce74", "Charlotte", "28213", "4586 Clover Ter", "Chef", "Evergreen Industries Inc.", "antiques"])
    phones = {val(pg, "Phone")}
    for _ in range(40):
        pg.locator('[aria-label="New phone"]').dispatch_event("click")
        phones.add(val(pg, "Phone"))
    check("phone numbers use the 555-0100 to 555-0199 block kept for fiction",
          len(phones) > 20 and all(re.fullmatch(r"\([2-9]\d\d\) 555-01\d\d", n) and n[1:4] != "555" for n in phones))
    pg.context.close()

    stored = lambda pg, key, empty: json.loads(pg.evaluate(f"localStorage.getItem('{key}') || '{empty}'"))
    pg = fresh()
    tab = fresh(pg.context)
    made = [pg.text_content("#name")]
    for _ in range(3):
        pg.click("#new")
        made.append(pg.text_content("#name"))
    tab.click("#new")
    kept = {s["current"]["fullName"] for s in stored(pg, "identityHistory", "[]")}
    check("a second tab keeps the first tab's Recent identities", set(made[:-1]) <= kept)
    check("Recent identities in the other tab follow along",
          until(pg, lambda: pg.locator("#recent li").count() == len(stored(pg, "identityHistory", "[]"))))
    names = []
    for _ in range(3):
        pg.locator('[aria-label="New full name"]').dispatch_event("click")
        names.append(pg.text_content("#name"))
    tab.locator('[aria-label="New full name"]').dispatch_event("click")
    check("a second tab keeps the first tab's used names", set(names) <= set(stored(pg, "usedValues", "{}").get("name", [])))
    pg.locator("#recent button", has_text="Restore").first.click()
    check("Restore brings back a Recent identity", pg.text_content("#name") in made[:-1])
    pg.context.close()

    pg = fresh()
    made = [(pg.text_content("#name"), val(pg, "Username"), val(pg, "Email handle"))]
    for _ in range(5):
        pg.click("#new")
        made.append((pg.text_content("#name"), val(pg, "Username"), val(pg, "Email handle")))
    used = stored(pg, "usedValues", "{}")
    check("new identities go in the used-names memory",
          all(n in used.get("name", []) and u in used.get("username", []) and e in used.get("email", []) for n, u, e in made))
    pg.context.close()

    # Serve the complete Pages build, then disconnect before the first download.
    import runpy, tempfile, threading
    from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
    stage = tempfile.TemporaryDirectory()
    public = Path(stage.name)
    runpy.run_path(str(ROOT / "tools" / "build-pages.py"))["build"](public)
    failing = {"page": False}
    asked = []
    class Server(ThreadingHTTPServer):
        # A new worker asks for 27 files at once. Python lets five connections wait and Windows refuses the rest.
        # One refused file fails the install, and the page then has no update to offer.
        request_queue_size = 128
    class Site(SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=str(public), **k)
        def log_message(self, *a):
            pass
        def end_headers(self):
            # Without this a slow run may reuse the page it already has instead of seeing the later release.
            self.send_header("Cache-Control", "no-cache")
            super().end_headers()
        def do_GET(self):
            asked.append(self.path.split("?")[0])
            # The test replaces the worker within a single HTTP date tick.
            if self.path == "/sw.js" and "If-Modified-Since" in self.headers:
                del self.headers["If-Modified-Since"]
            if failing["page"] and self.path.split("?")[0] in ("/", "/index.html"):
                self.send_response(503)
                self.send_header("Content-Type", "text/html")
                self.end_headers()
                self.wfile.write(b"<h1>Service Unavailable</h1>")
                return
            super().do_GET()
    site = Server(("127.0.0.1", 0), Site)
    threading.Thread(target=site.serve_forever, daemon=True).start()

    # The three character styles share a library that is over half of the page. It loads when one is first shown.
    library = "/assets/illustrations.js"
    home = f"http://127.0.0.1:{site.server_address[1]}/index.html"
    ctx = browser.new_context(service_workers="block", viewport={"width": 1280, "height": 900})
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errors.append(str(e)))
    blocked = []
    pg.on("console", lambda m: blocked.append(m.text) if "Content Security Policy" in m.text else None)
    drawn = lambda: pg.locator("#photo svg metadata", has_text="Lorelei").count() == 1
    pg.goto(home)
    pg.wait_for_selector("#photo svg")
    check("the first load leaves the character library alone", library not in asked)
    pg.click("#browse")
    pg.wait_for_selector("#avatar-studio:not([aria-busy])")
    check("Browse loads the character library once and fills every tile", asked.count(library) == 1 and
          pg.locator(".art-choice:enabled img[src^='data:image/svg+xml']").count() == 14)
    pg.click("[data-avatar=lorelei]")
    pg.click("#studio-use")
    check("a character style is applied from the gallery", drawn())
    pg.reload()
    pg.wait_for_selector("#photo svg")
    check("a saved character style is drawn after a refresh", drawn() and pg.input_value("#astyle") == "lorelei")
    pg.select_option("#astyle", "badge")
    pg.reload()
    pg.wait_for_selector("#photo svg")
    with pg.expect_download() as saved:   # straight away, before the library has arrived
        pg.evaluate("""() => { const s = document.getElementById('astyle'); s.value = 'lorelei';
            s.dispatchEvent(new Event('change')); document.getElementById('saveimg').click(); }""")
    early = saved.value.path().read_bytes()
    pg.wait_for_selector("#photo:not([aria-busy])")
    with pg.expect_download() as saved:
        pg.click("#saveimg")
    check("saving while the library loads gives the chosen style", drawn() and saved.value.path().read_bytes() == early)
    pg.select_option("#astyle", "badge")
    pg.reload()
    pg.route("**/illustrations.js*", lambda route: route.abort())
    pg.select_option("#astyle", "lorelei")
    pg.wait_for_selector("#photo:not([aria-busy]) svg")
    check("without the library the avatar falls back to initials", "Initials" in pg.get_attribute("#photo", "aria-label"))
    pg.click("#browse")
    pg.wait_for_selector("#avatar-studio:not([aria-busy])")
    check("without the library the other 11 styles still work", pg.locator(".art-choice:enabled").count() == 11)
    pg.keyboard.press("Escape")
    pg.unroute("**/illustrations.js*")
    pg.click("#newphoto")
    pg.wait_for_selector("#photo:not([aria-busy]) svg")
    check("the library is asked for again after a failure", drawn())

    # The published page names its own scripts, so markup that slips into it can't run or send anything.
    pg.route("https://thispersondoesnotexist.com/**", lambda route: route.fulfill(
        path=ROOT / "assets/afterglow-light.webp", content_type="image/webp"))
    pg.click("[data-style=real]")
    pg.wait_for_function("() => document.querySelector('#photo img')?.naturalWidth > 0")
    check("the security policy allows the online photo", True)
    pg.click("[data-style=local]")
    pg.click("#reset")
    pg.click("#confirm [value=cancel]")
    pg.click("#dlmd")
    check("the security policy allows everything the page does", not blocked)
    ran = pg.evaluate("""async () => {
        const div = document.createElement("div");
        div.innerHTML = '<img src="data:," onerror="window.injected = 1"><a href="javascript:window.injected = 2">x</a>';
        document.body.append(div);
        div.querySelector("a").click();
        const script = document.createElement("script");
        script.textContent = "window.injected = 3";
        document.body.append(script);
        const sent = await fetch("https://example.invalid/").then(() => true, () => false);
        await new Promise(done => setTimeout(done, 200));
        div.remove();
        return [window.injected ?? null, sent];
    }""")
    check("the security policy stops injected scripts and requests", ran == [None, False] and until(pg, lambda: len(blocked) >= 4))
    ctx.close()
    pg = browser.new_context().new_page()
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(f"http://127.0.0.1:{site.server_address[1]}/manifest.json")
    pg.evaluate("""async () => {
        await caches.open('another-app-v1');
        await caches.open('identity-gen-v2.1.1-1.12.0');
    }""")
    pg.goto(f"http://127.0.0.1:{site.server_address[1]}/index.html")
    for _ in range(100):
        try:
            if pg.evaluate("navigator.serviceWorker.controller !== null"):
                break
        except Exception:
            pass
        time.sleep(0.1)
    pg.wait_for_timeout(500)
    check("worker preserves other apps' caches", pg.evaluate("caches.has('another-app-v1')"))
    check("worker retires old Identity Gen caches", not pg.evaluate("caches.has('identity-gen-v2.1.1-1.12.0')"))
    check("the first visit offers no update", not pg.is_visible("#reloadbtn"))
    # The first open tab starts without a controller. Its Reload button must
    # still work when a new worker arrives later in the session.
    before_update = pg.text_content("#seedview")
    worker = public / "sw.js"
    worker.write_text(worker.read_text(encoding="utf-8") + "\n// New build\n", encoding="utf-8")
    pg.evaluate("async () => { const r = await navigator.serviceWorker.ready; await r.update(); }")
    pg.wait_for_selector("#reloadbtn", state="visible", timeout=15000)
    with pg.expect_event("domcontentloaded", timeout=15000):
        pg.click("#reloadbtn")
    pg.wait_for_selector("#name:not(:empty)")
    check("an update on the first visit reloads and keeps the profile",
          pg.text_content("#seedview") == before_update and not pg.is_visible("#reloadbtn"))
    # A forced reload (Shift + Reload) leaves the tab without a worker. Only Chromium lets a test do one.
    if BROWSER == "chromium":
        def forced_reload():
            with tab.expect_event("load"):
                pg.context.new_cdp_session(tab).send("Page.reload", {"ignoreCache": True})
            return tab.evaluate("navigator.serviceWorker.controller === null")
        tab = pg.context.new_page()
        tab.on("pageerror", lambda e: errors.append(str(e)))
        tab.goto(home)
        check("a forced reload leaves the tab without a worker", forced_reload())
        worker.write_text(worker.read_text(encoding="utf-8") + "\n// Next build\n", encoding="utf-8")
        tab.evaluate("async () => { const r = await navigator.serviceWorker.ready; await r.update(); }")
        check("after a forced reload the tab still offers a new version", until(tab, lambda: tab.is_visible("#reloadbtn")))
        check("a forced reload while a new version waits offers it again", forced_reload() and until(tab, lambda: tab.is_visible("#reloadbtn")))
        with tab.expect_event("domcontentloaded", timeout=15000):
            tab.click("#reloadbtn")
        tab.wait_for_selector("#name:not(:empty)")
        check("Reload then installs it", tab.evaluate("navigator.serviceWorker.ready.then(r => !r.waiting && navigator.serviceWorker.controller === r.active)")
              and not tab.is_visible("#reloadbtn"))
        tab.close()
    # A later release is seen online but not accepted. Offline, the page must still match the scripts saved with it.
    # Each file carries its release in a comment, so one built for another release shows up in the page that runs it.
    originals = {name: (public / name).read_bytes() for name in ("index.html", "assets/avatars.js")}
    def publish(release):
        for name, note in (("index.html", b"\n<!-- release %s -->"), ("assets/avatars.js", b"\nwindow.assetRelease = '%s';")):
            (public / name).write_bytes(originals[name].replace(b"?v=" + v_page.encode(), b"?v=" + release) + note % release)
    ran = """() => [document.lastChild.textContent.match(/release ([\\d.]+)/)?.[1] || document.body.lastChild?.textContent.match(/release ([\\d.]+)/)?.[1],
        window.assetRelease]"""
    publish(b"9.9.9")
    pg.wait_for_timeout(1100)   # a new file date, or the browser is told nothing changed
    pg.goto(pg.url.split("#")[0])
    pg.wait_for_selector("#name:not(:empty)")
    check("a later release loads whole while online", pg.evaluate(ran) == ["9.9.9", "9.9.9"])
    failing["page"] = True
    pg.reload()
    pg.wait_for_timeout(500)
    site.shutdown()
    site.server_close()
    pg.reload()
    pg.wait_for_timeout(300)
    check("offline after a server error, the service worker still has the page", pg.locator("#name").count() == 1)
    check("offline, the page and its scripts come from the same release", pg.evaluate(ran) == [None, None])
    for name, data in originals.items():
        (public / name).write_bytes(data)
    with pg.expect_download(timeout=10000) as saved:
        pg.click("#offline")
    check("offline download uses the packaged HTML",
          saved.value.suggested_filename == "identity-gen.html" and
          saved.value.path().read_bytes() == (public / "download/index.html").read_bytes())
    pg.context.close()
    stage.cleanup()

    # A seed is typed or pasted by hand: a wrong one is refused with a reason and changes nothing.
    pg = fresh()
    seed, name = pg.text_content("#seedview"), pg.text_content("#name")
    for wrong in ("", "0123456789abcdef", "0123456789abcdef-fedcba987654321", "0123456789abcdeg-fedcba9876543210"):
        pg.fill("#seedin", wrong)
        pg.keyboard.press("Enter")
        check(f"a wrong seed is refused: {wrong or 'empty'}", pg.is_visible("#seed-error") and pg.text_content("#seedview") == seed
              and pg.get_attribute("#seedin", "aria-invalid") == "true" and pg.text_content("#name") == name)
    pg.fill("#seedin", "  0123456789ABCDEF-FEDCBA9876543210 ")
    check("typing again clears the message about the seed", not pg.is_visible("#seed-error"))
    pg.keyboard.press("Enter")
    check("a seed loads with capitals and spaces around it", pg.text_content("#seedview") == "0123456789abcdef-fedcba9876543210")
    pg.context.close()

    # Saved profiles the page can't read may be all the user has of a password: they are left as they are.
    for what, key, value in (("Recent list", "identityHistory", "[{\"current\": {}}]"), ("Recent list", "identityHistory", "{oops"),
                             ("profile", "currentIdentity", "{\"current\": 5}")):
        pg = fresh()
        pg.click("#new")
        pg.evaluate("([key, value]) => localStorage.setItem(key, value)", [key, value])
        pg.reload()
        pg.wait_for_selector("#name:not(:empty)")
        pg.click("#new")
        pg.fill("#notes", "typed later")
        check(f"an unreadable {what} is kept, with a warning: {value}", pg.is_visible("#storage-warning")
              and pg.evaluate("key => localStorage.getItem(key)", key) == value)
        pg.context.close()

    # Storage can also fill up while the page is open.
    pg = fresh()
    pg.click("#new")
    kept = pg.evaluate("localStorage.getItem('identityHistory')")
    pg.evaluate("() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; }")
    pg.click("#new")
    name = pg.text_content("#name")
    check("full storage gives a warning and keeps what was saved", pg.is_visible("#storage-warning")
          and pg.evaluate("localStorage.getItem('identityHistory')") == kept)
    pg.click("#new")
    pg.click("#undo")
    check("Undo still works in the tab with full storage", pg.text_content("#name") == name)
    with pg.expect_download() as saved:
        pg.click("#dltext")
    check("a text file can still be saved with full storage", name in saved.value.path().read_text(encoding="utf-8"))
    pg.evaluate("() => { Storage.prototype.removeItem = () => { throw new DOMException('blocked', 'SecurityError'); }; }")
    pg.click("#reset")
    pg.click("#confirm [value=ok]")
    pg.wait_for_selector("#rfs-toast.is-fail")
    check("clearing says so when storage refuses, and keeps the profile", "clear" in pg.inner_text("#rfs-toast") and pg.text_content("#name") == name)
    pg.context.close()

    # A copy the browser refuses must not look like a copy that worked.
    pg = fresh()
    pg.evaluate("""() => { navigator.clipboard.writeText = navigator.clipboard.write = async () => { throw new DOMException('no', 'NotAllowedError'); }; }""")
    row = pg.locator(".r.next")
    row.locator(".cp").click()
    pg.wait_for_selector(".cp.fail")
    check("a refused copy offers Retry and doesn't move on", pg.locator(".r[data-copied]").count() == 0
          and pg.locator(".r.next .cp").inner_text() == "Retry" and pg.inner_text("#metertext").startswith("0 of"))
    for button in ("#copytext", "#copyimg"):
        pg.evaluate("document.getElementById('rfs-toast').className = ''")
        pg.click(button)
        pg.wait_for_selector("#rfs-toast.is-fail")
        check(f"a refused copy is reported by {button}", "Copied" not in pg.inner_text(button))
    pg.context.close()

    # Everything the user put in is in all three exports.
    pg = fresh()
    pg.fill("#site", "example.test")
    pg.fill("#notes", "First line\nSecond line")
    for button, text in (("#addcustom", "Referral code"), ("#addsec", "First pet?")):
        pg.click(button)
        pg.keyboard.type(text)
        pg.keyboard.press("Enter")
    edit(pg, "Password", 'a"b<c>&d')
    shown_now = {k: val(pg, k) for k in ("Full name", "Username", "Password", "PIN", "Phone", "Street", "ZIP", "Referral code", "First pet?")}
    text, markdown, data = (clip(pg, b) for b in ("#copytext", "#copymd", "#copyjson"))
    data = json.loads(data)
    check("the text export has every value", all(f"{k}: {v}" in text for k, v in shown_now.items())
          and "Site: example.test" in text and "First line\n  Second line" in text)
    check("the Markdown export has every value", all(f"| {k} | {v} |" in markdown for k, v in shown_now.items())
          and "**Site:** example.test" in markdown and "First line\nSecond line" in markdown)
    check("the JSON export has every value", set(shown_now.values()) <= {*map(str, data.values()), data["custom"][0]["value"], data["security"][0]["answer"]}
          and data["custom"][0]["label"] == "Referral code" and data["security"][0]["question"] == "First pet?"
          and data["site"] == "example.test" and data["notes"] == "First line\nSecond line")
    for button, wanted, ending in (("#dltext", text, ".txt"), ("#dlmd", markdown, ".md")):
        with pg.expect_download() as saved:
            pg.click(button)
        check(f"the saved {ending} file is what Copy gives", saved.value.path().read_bytes() == wanted.encode()
              and saved.value.suggested_filename == re.sub(r"(?i)[^a-z0-9_-]", "", shown_now["Username"]) + ending)
    pg.context.close()

    pg = fresh()
    pg.click("#addcustom")
    pg.keyboard.type("Code | PIN")
    pg.keyboard.press("Enter")
    pg.click("#addsec")
    pg.keyboard.type("Pet | first name?")
    pg.keyboard.press("Enter")
    pg.evaluate("""() => { const dd = [...document.querySelectorAll('#custom .field-value')].pop(); dd.focus(); dd.textContent = 'two\\nlines'; dd.blur(); }""")
    rows = [l for l in clip(pg, "#copymd").splitlines() if l.startswith("|")]
    check("a | in a label or question stays inside its Markdown table cell",
          all(len(re.split(r"(?<!\\)\|", l)) == 4 for l in rows) and any("Code \\| PIN" in l for l in rows))
    pg.context.close()

    pg = fresh()
    pg.click("#pwModeChars")
    classes = {"#pwUpper": "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "#pwLower": "abcdefghijklmnopqrstuvwxyz", "#pwDigits": "0123456789", "#pwSymbols": "!?#$%&*-_+=@"}
    for box in classes:
        pg.click(box)
    ticked = "".join(chars for box, chars in classes.items() if pg.is_checked(box))
    pw = val(pg, "Password")
    check("the last character type can't be unticked, and the password uses only ticked types", ticked != "" and all(c in ticked for c in pw))
    pg.reload()
    pg.wait_for_timeout(300)
    check("the character type kept ticked is saved", any(pg.is_checked(box) for box in classes))
    pg.evaluate("""() => { const s = JSON.parse(localStorage.getItem('pwSettings'));
        Object.assign(s, { upper: false, lower: false, digits: false, symbols: false }); localStorage.setItem('pwSettings', JSON.stringify(s)); }""")
    pg.reload()
    pg.wait_for_timeout(300)
    check("settings saved with no character type show Lowercase ticked", pg.is_checked("#pwLower"))
    pg.context.close()

    # A profile saved by 1.14.2 or earlier has no mark on its password and PIN, which could be worked out from the seed.
    def stored(pg):
        return pg.evaluate("() => JSON.parse(localStorage.getItem('currentIdentity'))")

    def make_old(pg):
        pg.evaluate("""() => { const s = JSON.parse(localStorage.getItem('currentIdentity'));
            delete s.current._secure; localStorage.setItem('currentIdentity', JSON.stringify(s)); }""")
        pg.reload()
        pg.wait_for_timeout(300)

    def secrets(pg):
        return val(pg, "Password"), val(pg, "PIN")

    pg = fresh()
    noticed = [step for step, act in {
        "first visit": lambda: None,
        "New identity": lambda: pg.click("#new"),
        "seed": lambda: (pg.fill("#seedin", "881ed162ae2eb154-c7a2ea20b2f14c94"), pg.click("#loadseed")),
        "account reroll": lambda: pg.click("[data-section=account]"),
        "password reroll": lambda: pg.click("[aria-label='New password']"),
        "password settings": lambda: pg.click("#pwModeChars"),
        "Undo": lambda: pg.click("#undo"),
        "Restore": lambda: pg.click("#recent button >> nth=0"),
        "reload": lambda: pg.reload(),
    }.items() if (act(), pg.wait_for_timeout(100), pg.is_visible("#weak"))[2]]
    check("a profile made by this version never shows the older version's notice", noticed == [])
    check("exports leave the app's own marks out", not [k for k in json.loads(clip(pg, "#copyjson")) if k.startswith("_")])
    pg.context.close()

    pg = fresh()
    pg.fill("#site", "example.test")
    pg.fill("#notes", "Kept")
    pg.click("#addcustom")
    old, before = secrets(pg), stored(pg)
    make_old(pg)
    check("an older profile keeps its password and PIN", secrets(pg) == old)
    check("an older profile shows a notice about both", pg.is_visible("#weak") and "password and PIN" in pg.inner_text("#weaktext"))
    check("the notice does not claim the app made a password that may have been typed", "If the app made them" in pg.inner_text("#weaktext"))
    check("Copy on both rows is described by the notice", pg.locator("#account .cp[aria-describedby=weaktext]").evaluate_all(
        "all => all.map(b => b.getAttribute('aria-label'))") == ["Copy password", "Copy pin"])
    pg.focus("#weakfix")
    pg.keyboard.press("Enter")
    after = stored(pg)
    check("the notice's button makes a new password and PIN", secrets(pg)[0] != old[0] and secrets(pg)[1] != old[1])
    drop = lambda s: {**s, "at": 0, "current": {k: v for k, v in s["current"].items() if k not in ("password", "pin", "_secure")}}   # noqa: E731
    check("the rest of the profile stays as it is", drop(after) == drop(before))
    check("the notice goes and focus moves to the new password", not pg.is_visible("#weak") and pg.evaluate(
        "() => document.activeElement.getAttribute('aria-label')") == "Copy password")
    pg.reload()
    pg.wait_for_timeout(300)
    check("the notice stays away after a reload", not pg.is_visible("#weak"))
    pg.click("#undo")
    check("Undo brings back the old password and PIN with the notice", secrets(pg) == old and pg.is_visible("#weak"))
    pg.click("[aria-label='New password']")
    check("with a new password the notice is about the PIN alone", pg.is_visible("#weak") and "password" not in pg.inner_text("#weak").lower()
          and pg.inner_text("#weakfix") == "New PIN" and val(pg, "PIN") == old[1])
    pin = pg.locator("#account .r").nth(4)
    pin.locator(".field-value").fill("2468")
    phone = pg.locator("#account .r").nth(5)
    pg.evaluate("navigator.clipboard.writeText = async () => {}")
    top = phone.bounding_box()["y"]
    phone.locator(".cp").click()
    check("a PIN typed by hand ends the notice without moving the next button", phone.bounding_box()["y"] == top
          and not pg.is_visible("#weak") and phone.get_attribute("data-copied") is not None)
    pg.click("[aria-label='New phone']")
    check("the notice's space closes with the next change", phone.bounding_box()["y"] < top)
    make_old(pg)
    pg.click("#new")
    check("a new profile after an older one shows no notice", not pg.is_visible("#weak"))
    pg.click("#recent button >> nth=0")
    check("an older profile restored from Recent shows the notice", pg.is_visible("#weak"))
    pg.context.close()

    # The old values and every new pair are different copies of one profile: none may replace another.
    def history(pg):
        return json.loads(pg.evaluate("localStorage.getItem('identityHistory') || '[]'"))

    def recent(pg):
        return [(s["current"]["password"], s["current"]["pin"]) for s in history(pg)]

    def seeds(pg):
        return {s["current"]["seed"] for s in history(pg)}

    def shown_seed(pg):
        return pg.text_content("#seedview").split("-")[0]

    pg = fresh()
    old = secrets(pg)
    make_old(pg)
    pg.click("#weakfix")
    first = secrets(pg)
    check("Recent tells the copy with the older values from the rest",
          pg.locator("#recent small", has_text="older password and PIN").count() == 1)
    pg.click("#recent button")
    check("Restore brings back the copy with the older values", secrets(pg) == old and recent(pg) == [first])
    pg.click("#weakfix")
    second = secrets(pg)
    pg.click("#new")
    check("New identity keeps the older values and every new pair", sorted(recent(pg)) == sorted([old, first, second]))
    pg.context.close()

    pg = fresh()
    for _ in range(10):
        pg.click("#new")
    others = recent(pg)
    make_old(pg)
    pg.click("#weakfix")
    check("the notice's button drops no profile from a full Recent list", len(others) == 10 and recent(pg)[:10] == others)
    pg.click("#undo")
    check("Undo then leaves Recent as it was", recent(pg) == others)
    pg.click("#weakfix")
    copy = pg.locator("#recent li", has_text="older password and PIN").locator("button")
    check("Restore names the copy with the older values", copy.get_attribute("aria-label").endswith(", older password and PIN"))
    copy.click()
    check("Restore of that copy drops no other profile", recent(pg)[:10] == others)
    pg.click("#new")
    check("Recent still ends at ten profiles", len(recent(pg)) == 11 and recent(pg)[:9] == others[1:])
    pg.context.close()

    # Copies of one profile leave a full list together, with the newest of them.
    pg = fresh()
    make_old(pg)
    old = secrets(pg)
    pg.click("#weakfix")
    newer = secrets(pg)
    for _ in range(10):
        pg.click("#new")
    pg.locator("#recent button").last.click()
    check("Restore brings back the copy with the newer values", secrets(pg) == newer)
    pg.click("#new")
    check("New identity from a full Recent list keeps both copies of the open profile", {old, newer} <= set(recent(pg)))
    check("New identity still ends at ten profiles", len(seeds(pg)) == 10)
    pg.context.close()

    # A second tab can bring the list to eleven profiles, with two copies of one. Restore is still a swap.
    pg = fresh()
    for _ in range(10):
        pg.click("#new")
    tab = fresh(pg.context)
    tab.click("#new")
    make_old(tab)
    pg.click("#new")
    older = "#recent li:has-text('older password and PIN') button"
    for step in ("#weakfix", older, "#weakfix"):
        tab.click(step)
    pg.wait_for_selector(older)
    kept = seeds(pg) | {shown_seed(pg)}
    pg.click(older)
    check("Restore drops no profile when another tab has filled Recent",
          len(kept) == 12 and seeds(pg) | {shown_seed(pg)} == kept)
    pg.context.close()

    pg = fresh()
    for _ in range(100):   # two bios in ten name the city
        if val(pg, "City") in val(pg, "Bio"):
            break
        pg.click("#new")
    old_city, seed = val(pg, "City"), pg.text_content("#seedview")
    while val(pg, "City") == old_city:
        pg.locator('[aria-label="New city"]').dispatch_event("click")
    check("rerolling City updates the bio", val(pg, "City") in val(pg, "Bio") and old_city not in val(pg, "Bio"))
    pg.click("#new")
    pg.fill("#seedin", seed)
    pg.click("#loadseed")
    check("the seed still gives the bio as first made", old_city in val(pg, "Bio"))
    for _ in range(100):
        if val(pg, "City") not in val(pg, "Bio"):
            break
        pg.click("#new")
    edit(pg, "Bio", "My own words.")
    pg.locator('[aria-label="New city"]').dispatch_event("click")
    check("rerolling City leaves a bio that doesn't name the city alone", val(pg, "Bio") == "My own words.")
    for _ in range(200):
        if val(pg, "City") in val(pg, "Bio"):
            break
        pg.locator('[aria-label="New bio"]').dispatch_event("click")
    old_city = val(pg, "City")
    while val(pg, "City") == old_city:
        pg.locator('[aria-label="New city"]').dispatch_event("click")
    check("rerolling City after rerolling Bio updates the new bio", val(pg, "City") in val(pg, "Bio"))
    pg.context.close()

    pg = fresh()
    pw = val(pg, "Password")
    pg.click('[aria-label="New password"]')   # a real mouse click, on a row that isn't marked as next
    check("one click rerolls a row that isn't marked as next", val(pg, "Password") != pw)
    pg.evaluate("navigator.clipboard.writeText = async t => { window.__clip = t; }")
    pg.fill("#notes", "notes")
    pg.locator(".r.next .cp").click()
    pg.keyboard.press("Enter")
    check("after typing notes, clicking Copy then Enter copies the next row", until(pg, lambda: pg.locator(".r[data-copied]").count() == 2) and pg.input_value("#notes") == "notes")
    edit(pg, "Location", "Portland, ME")
    pg.locator('[aria-label="New zip"]').dispatch_event("click")
    check("ZIP reroll uses the state's prefix for a city name two states share", val(pg, "ZIP").startswith("041"))
    pg.context.close()

    check("no page errors overall", not errors)
    browser.close()

if failures:
    print(f"\n{len(failures)} failure(s): " + ", ".join(failures))
    sys.exit(1)
print("\nall checks passed")
