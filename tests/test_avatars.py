"""Check the 14 illustrated avatars and their exported PNGs using only local files."""
import argparse
from base64 import b64encode
from pathlib import Path

from browsers import launch
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser(description="Avatar checks.")
ap.add_argument("path", nargs="?", default=ROOT / "index.html", type=Path)
ap.add_argument("--browser", default="chromium", choices=["chromium", "firefox", "webkit"])
args = ap.parse_args()
PAGE = args.path.resolve()
STYLES = ("badge", "initials", "pixel", "duck", "lorelei", "notionists", "openPeeps",
          "sunset", "terrain", "house", "marble", "bauhaus", "rings", "bloom")
SEED = "881ed162ae2eb154-c7a2ea20b2f14c94"


def verify_avatar(page, style):
    page.locator("#photo").click()
    page.wait_for_selector("#avatar-studio:not([aria-busy])")
    button = page.locator(f'[data-avatar="{style}"]')
    button.click()
    preview = page.locator("#studio-preview")
    preview.evaluate("img => img.decode()")
    assert button.get_attribute("aria-pressed") == "true", style
    assert button.inner_text() == page.locator("#studio-name").inner_text(), style
    assert preview.get_attribute("src") == button.locator("img").get_attribute("src"), style
    for shape, expected in (("false", False), ("true", True)):
        page.locator(f'[data-round="{shape}"]').click()
        assert preview.evaluate("img => img.classList.contains('round')") is expected
        assert preview.evaluate("img => img.clientWidth === img.clientHeight && img.clientWidth > 0")
    # The crop is only a preview. Compare all four channels of the full square.
    expected = preview.get_attribute("src")
    page.locator("#studio-use").click()
    assert page.input_value("#astyle") == style
    assert page.locator("#seedview").text_content() == SEED
    assert page.evaluate("JSON.parse(localStorage.currentIdentity).avatarStyle") == style
    with page.expect_download() as received:
        page.locator("#saveimg").click()
    file = received.value
    assert file.suggested_filename.endswith(".png")
    png = file.path().read_bytes()
    assert png.startswith(b"\x89PNG\r\n\x1a\n")
    result = page.evaluate("""async sources => {
        const pixels = async source => {
            const img = new Image();
            img.src = source;
            await img.decode();
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = 512;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, 512, 512);
            return [img.naturalWidth, img.naturalHeight, ctx.getImageData(0, 0, 512, 512).data];
        };
        const [[w,h,actual],[,,expected]] = await Promise.all(sources.map(pixels));
        const colors = new Set(new Uint32Array(actual.buffer));
        const opaque = actual.every((v,i) => i % 4 !== 3 || v === 255);
        return [w, h, colors.size > 3, opaque, actual.every((v,i) => v === expected[i])];
    }""", ["data:image/png;base64," + b64encode(png).decode(), expected])
    assert result == [512, 512, True, True, True], (style, result)
    page.reload()
    assert page.input_value("#astyle") == style
    assert page.locator("#seedview").text_content() == SEED
    print("[ok]", style, "square, circle, PNG and reload")


with sync_playwright() as pw:
    browser = launch(pw, args.browser)
    try:
        page = browser.new_page(viewport={"width": 1280, "height": 840}, offline=True,
                                reduced_motion="reduce", accept_downloads=True)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
        page.goto(PAGE.as_uri())
        page.fill("#seedin", SEED)
        page.click("#loadseed")
        options = page.locator("#astyle option").evaluate_all("opts => opts.map(o => o.value)")
        assert tuple(options) == STYLES, options
        for style in STYLES:
            verify_avatar(page, style)
        assert not errors, errors
    finally:
        browser.close()
