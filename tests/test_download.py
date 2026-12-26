"""Checks the release's index.html opened straight from disk (file://) with the network blocked.

Build it first with python tools/build-standalone.py, then:

    python tests/test_download.py                         # dist/index.html in Chromium and Firefox
    python tests/test_download.py PATH --browsers chromium

Each browser gets a dead proxy, offline mode and a request log, and the check fails if the page asks for
anything that isn't file:, data: or blob:. It then checks the six Cyclorama Dawn font faces actually loaded
(not just that nothing errored), the icon decodes, the page makes and rerolls identities and avatars, the
service worker stays unregistered, and nothing errors or shows the update notice.
"""
import argparse
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOCAL = ("file:", "data:", "blob:", "about:")
FAMILIES = {"Big Shoulders Stencil", "Albert Sans", "Azeret Mono"}

ap = argparse.ArgumentParser(description="Check the standalone index.html from file:// with no network.")
ap.add_argument("path", nargs="?", default=os.path.join(ROOT, "dist", "index.html"))
ap.add_argument("--browsers", default="chromium,firefox", help="comma-separated: chromium, firefox")
ap.add_argument("--shots", help="folder to save a screenshot per browser into")
args = ap.parse_args()

path = Path(args.path).resolve()
if not path.is_file():
    sys.exit("no file at %s (run python tools/build-standalone.py first)" % path)
URL = path.as_uri()
failures = []


def check(name, ok):
    print(("PASS " if ok else "FAIL ") + name)
    if not ok:
        failures.append(name)


with sync_playwright() as p:
    for name in [b.strip() for b in args.browsers.split(",") if b.strip()]:
        browser = getattr(p, name).launch(proxy={"server": "http://127.0.0.1:9"})
        ctx = browser.new_context(offline=True, viewport={"width": 900, "height": 1200})
        remote, errors, console = [], [], []
        ctx.on("request", lambda r: None if r.url.startswith(LOCAL) else remote.append(r.url))
        ctx.route("**/*", lambda route: route.continue_() if route.request.url.startswith(LOCAL) else route.abort())
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: console.append(m.text) if m.type == "error" else None)
        page.goto(URL)
        page.wait_for_timeout(500)
        tag = "[%s] " % name

        faces = page.evaluate("""async () => {
            await document.fonts.ready;
            const want = new Set(["Big Shoulders Stencil", "Albert Sans", "Azeret Mono"]);
            const faces = [...document.fonts].filter(f => want.has(f.family.replace(/["']/g, "")));
            await Promise.allSettled(faces.map(f => f.load()));
            return faces.map(f => [f.family.replace(/["']/g, ""), f.status]);
        }""")
        loaded = [fam for fam, status in faces if status == "loaded"]
        check(tag + "all six Cyclorama Dawn faces load from the file",
              len(loaded) == 6 and set(loaded) == FAMILIES and all(loaded.count(f) == 2 for f in FAMILIES))
        check(tag + "display, body and mono render in Cyclorama Dawn fonts",
              page.evaluate("""() => document.fonts.check('700 20px "Big Shoulders Stencil"')
                  && document.fonts.check('400 15px "Albert Sans"')
                  && document.fonts.check('500 10.5px "Azeret Mono"')
                  && /^"?Albert Sans"?,/.test(getComputedStyle(document.body).fontFamily)"""))
        check(tag + "icon is built in and decodes", page.evaluate("""() => Promise.all([
            new Promise(done => {
                const link = document.querySelector('link[rel="apple-touch-icon"]');
                if (!link) return done(false);
                const img = new Image();
                img.onload = () => done(img.naturalWidth === 180);
                img.onerror = () => done(false);
                img.src = link.href;
            }),
            new Promise(done => {
                const link = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
                if (!link) return done(false);
                const img = new Image();
                img.onload = () => done(img.naturalWidth === 64);
                img.onerror = () => done(false);
                img.src = link.href;
            }),
        ]).then(([a, b]) => a && b)"""))

        first = (page.text_content("#name") or "").strip()
        check(tag + "identity renders", bool(first))
        names = set()
        for _ in range(5):
            page.click("#new")
            names.add((page.text_content("#name") or "").strip())
        check(tag + "New identity makes new people", len(names - {"", first}) >= 4)
        check(tag + "portable file has no link to a missing download", page.locator("#offline").count() == 0)
        styles = page.locator("#astyle option").evaluate_all("options => options.map(option => option.value)")
        page.click("#photo")
        tiles = page.locator(".art-choice")
        check(tag + "all illustration choices are bundled",
              len(styles) == 14 and sorted(styles) == sorted(tiles.evaluate_all("a => a.map(b => b.dataset.avatar)")))
        check(tag + "all local previews decode", tiles.evaluate_all("""async buttons => {
            const images = buttons.map(b => b.querySelector("img"));
            await Promise.all(images.map(i => i.decode()));
            return images.every(i => i.naturalWidth === 512 && i.naturalHeight === 512);
        }"""))
        page.keyboard.press("Escape")
        for style in styles:
            page.select_option("#astyle", style)
            page.click("#newphoto")
            page.wait_for_timeout(80)
            check(tag + "avatar renders: " + style, page.locator("#photo svg").count() == 1)
            if style in ["lorelei", "notionists", "openPeeps"]:
                title = {"openPeeps": "Open Peeps"}.get(style, style.title())
                check(tag + "local character artwork: " + style,
                      title in page.locator("#photo").get_attribute("aria-label") and
                      title in (page.locator("#photo svg metadata").text_content() or ""))
        page.set_viewport_size({"width": 320, "height": 720})
        page.click("#mobile-tools")
        check(tag + "avatar tools open on mobile", page.locator("#saveimg").is_visible())
        check(tag + "no sideways scrolling", page.evaluate("document.querySelector('#page-scroll').scrollWidth <= innerWidth"))
        page.set_viewport_size({"width": 900, "height": 1200})
        check(tag + "seed shown", bool((page.text_content("#seedview") or "").strip()))
        check(tag + "footer shows the version", (page.text_content("#ver") or "").startswith("v"))

        ran = page.evaluate("""async () => {
            const allowed = document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || "";
            const div = document.createElement("div");
            div.innerHTML = '<svg><image href="data:," onerror="window.injected = 1"/></svg><img src="data:," onerror="window.injected = 1">';
            document.body.append(div);
            await new Promise(done => setTimeout(done, 200));
            div.remove();
            return [window.injected ?? null, /script-src (?!.*'unsafe-inline')/.test(allowed.split("; ").find(p => p.startsWith("script-src")) || "")];
        }""")
        check(tag + "security policy stops injected scripts", ran == [None, True])

        check(tag + "no service worker", page.evaluate("() => !navigator.serviceWorker || !navigator.serviceWorker.controller"))
        check(tag + "no update notice", not page.locator("#update.show").count())
        check(tag + "no page errors", not errors)
        # The two handlers blocked above are reported here, in Firefox a little later.
        console = [line for line in console if "injected" not in line and "inline event handler" not in line and "script-src-attr" not in line]
        check(tag + "no console errors", not console)
        check(tag + "no requests beyond the file", not remote)
        for line in errors + console:
            print("    " + line)
        for url in sorted(set(remote)):
            print("    request: " + url)
        if args.shots:
            os.makedirs(args.shots, exist_ok=True)
            page.screenshot(path=os.path.join(args.shots, name + ".png"), full_page=True)
        browser.close()

if failures:
    print(f"\n{len(failures)} failure(s): " + ", ".join(failures))
    sys.exit(1)
print("\nall checks passed")
