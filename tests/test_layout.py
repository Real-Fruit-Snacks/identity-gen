"""Regression checks for the profile, avatar chooser and delayed copy feedback."""
import argparse
from pathlib import Path

from browsers import launch
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PAGE = (ROOT / "index.html").as_uri()
ap = argparse.ArgumentParser(description="Layout checks.")
ap.add_argument("--browser", default="chromium", choices=["chromium", "firefox", "webkit"])
BROWSER = ap.parse_args().browser
SIZES = [(1280, 860, 100), (810, 720, 100), (667, 375, 100), (640, 360, 200),
         (390, 780, 100), (390, 655, 150), (320, 560, 200)]

# Compare positions in their own scroll regions. Copy and advance may scroll the
# profile to expose the next row. Only the preview image changes shape.
MEASURE = """async () => {
    const $ = id => document.getElementById(id);
    const all = query => Array.from(document.querySelectorAll(query));
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const measure = (query, base) => {
        const root = $(base).getBoundingClientRect();
        return all(query).map(el => {
            const box = el.getBoundingClientRect();
            return [box.x - root.x, box.y - root.y, box.width, box.height, getComputedStyle(el).borderRadius];
        });
    };
    const profile = () => [
        ...measure("#themebtn,#new,#undo,#metertext", "meter"),
        ...measure(".r,.r .act,.cp,.jump,.seed,.restore,#copyseed,#loadseed,#export button,#avatar-tools,.avatar-heading,#newphoto", "main-content"),
        ...measure("#rules-password,#rules-avatar,#src,#reset", "rules"),
    ];
    const compare = (before, after, name) => {
        if (before.length !== after.length) throw Error(name + " changed the control count");
        before.forEach((box, i) => {
            if (box.some((v, j) => j === 4 ? after[i][j] !== v : Math.abs(v - after[i][j]) > 0.5))
                throw Error(name + " moved control " + i + " from " + box + " to " + after[i]);
        });
    };
    // Before the script fills them, the groups already hold about the space they need.
    if (parseFloat(getComputedStyle(document.documentElement).fontSize) === 16) for (const id of ["account", "core", "address", "profile"]) {
        const group = $(id), full = group.offsetHeight, rows = [...group.childNodes];
        group.replaceChildren();
        const held = group.offsetHeight;
        group.append(...rows);
        if (Math.abs(full - held) > 32) throw Error(id + " holds " + held + "px for " + full + "px of fields");
    }
    if ($("mobile-tools").getAttribute("aria-expanded") === "false") $("mobile-tools").click();
    await frame();
    const initial = profile();
    for (const id of ["new", "new", "undo", "copyseed", "copymd", "copyjson", "pwModeChars", "pwModePhrase"]) {
        $(id).click();
        compare(initial, profile(), id);
        await frame();
        compare(initial, profile(), id);
    }
    $("src").value = "url";
    $("src").dispatchEvent(new Event("change"));
    compare(initial, profile(), "custom provider");
    // The browser stays offline. Route the optional photo to a local fixture.
    $("url").value = "https://example.invalid/fixture.webp";
    $("url").dispatchEvent(new Event("change"));
    document.querySelector("[data-style=real]").click();
    compare(initial, profile(), "loading a photo");
    await document.querySelector("#photo img").decode();
    await frame();
    compare(initial, profile(), "displaying a photo");
    document.querySelector("[data-style=local]").click();
    compare(initial, profile(), "back to the illustration");
    $("src").value = "tpdne";
    $("src").dispatchEvent(new Event("change"));
    if ($("page-scroll").scrollWidth > $("page-scroll").clientWidth + 1) throw Error("Page is too wide");
    $("photo").click();
    const drawn = () => $("avatar-studio").hasAttribute("aria-busy") ? frame().then(drawn) : null;
    const waiting = measure(".proof-frame,.crop,.studio-library,.art-choice,#studio-reroll,#studio-use,#studio-cancel", "avatar-studio");
    await drawn();
    await Promise.all(all(".art-choice img").map(i => i.decode()));
    const chooser = () => measure(".proof-frame,.crop,.studio-library,.art-choice,#studio-reroll,#studio-use,#studio-cancel", "avatar-studio");
    const positions = chooser();
    compare(waiting, positions, "loading the character styles");
    for (const button of all(".art-choice,[data-round]")) {
        button.click();
        compare(positions, chooser(), button.textContent);
    }
    for (const button of all(".crop button")) {
        const range = document.createRange();
        range.selectNodeContents(button);
        if (range.getClientRects().length !== 1 || range.getBoundingClientRect().width > button.clientWidth)
            throw Error("Preview crop label does not fit " + button.textContent);
    }
    const dialog = $("avatar-studio");
    if (dialog.scrollWidth > dialog.clientWidth + 1) throw Error("Chooser is too wide");
    for (const b of all(".art-choice,#studio-reroll,.crop button,#studio-use,#studio-cancel")) {
        b.focus();
        b.scrollIntoView({block:"nearest", behavior:"instant"});
        const r = b.getBoundingClientRect();
        if (r.width < 43 || r.height < 43 || r.left < -1 || r.right > innerWidth + 1 ||
            document.elementFromPoint(r.left+r.width/2, r.top+r.height/2)?.closest("button") !== b)
            throw Error("Unreachable control " + b.textContent);
    }
    $("studio-cancel").click();
    await frame();
}"""


# A profile from an older version has a notice below the PIN.
OLDER = """async () => {
    const $ = id => document.getElementById(id), box = $("weak"), fix = $("weakfix");
    await document.fonts.ready;
    const rows = () => [...document.querySelectorAll("#account .r")].slice(0, 5).map(r => r.offsetTop + " " + r.offsetHeight).join();
    if (box.hidden) throw Error("No notice on an older profile");
    if (box.scrollWidth > box.clientWidth + 1 || $("page-scroll").scrollWidth > $("page-scroll").clientWidth + 1) throw Error("The notice is too wide");
    fix.scrollIntoView({block: "center", behavior: "instant"});
    const r = fix.getBoundingClientRect();
    if (r.width < 43 || r.height < 43 || document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) !== fix) throw Error("Unreachable control " + fix.textContent);
    const before = rows();
    document.querySelector("[aria-label='New pin']").click();
    if (rows() !== before) throw Error("A new PIN moved the rows");
    fix.click();
    if (rows() !== before || !box.hidden) throw Error("The new password moved the rows");
    const mark = [...document.querySelectorAll("#recent small")].find(e => e.textContent.includes("older"));
    if (!mark.clientWidth || mark.scrollWidth > mark.clientWidth) throw Error("Recent cuts off the mark on a copy with older values");
}"""


with sync_playwright() as pw:
    browser = launch(pw, BROWSER)
    try:
        page = browser.new_page(offline=True, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("""Object.defineProperty(navigator, "clipboard", {value: {
            writeText: async text => { window.copied = text; if (window.hold) await new Promise(r => window.resume = r); }
        }});""")
        page.route("https://example.invalid/fixture.webp*", lambda r: r.fulfill(
            path=ROOT / "assets/afterglow-light.webp", content_type="image/webp"))
        page.add_init_script('Object.defineProperty(navigator, "onLine", {value: true});')
        page.goto(PAGE)
        page.evaluate("document.fonts.ready")
        for width, height, size in SIZES:
            page.set_viewport_size({"width": width, "height": height})
            page.evaluate("size => document.documentElement.style.fontSize = size + '%'", size)
            page.evaluate(MEASURE)
            print("[ok] Controls and chooser at", width, height, str(size) + "%")
        for width, height, size in SIZES:
            page.set_viewport_size({"width": width, "height": height})
            page.evaluate("""() => { const s = JSON.parse(localStorage.currentIdentity);
                delete s.current._secure; localStorage.currentIdentity = JSON.stringify(s); }""")
            page.reload()
            page.evaluate("size => document.documentElement.style.fontSize = size + '%'", size)
            page.evaluate(OLDER)
        print("[ok] The notice on an older profile fits, and new values keep the password and PIN rows in place")
        page.evaluate("""async () => {
            window.hold = true;
            document.querySelector(".cp").click();
            document.getElementById("new").click();
            window.resume();
            await new Promise(resolve => requestAnimationFrame(resolve));
        }""")
        assert page.locator(".r[data-copied]").count() == 0
        assert page.locator(".r.next .n").text_content() == "01"
        print("[ok] A late copy cannot change the new profile")
        page.evaluate("localStorage.currentIdentity = 'Unreadable example'")
        page.reload()
        assert page.is_visible("#storage-warning")
        assert page.evaluate("localStorage.currentIdentity") == "Unreadable example"
        assert page.locator("#photo svg").count() == 1
        print("[ok] Unreadable storage stays intact while the app works in this tab")
        assert not errors, errors
    finally:
        browser.close()
