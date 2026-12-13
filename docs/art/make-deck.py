"""Draw the guide from six fictional profiles. Add --cover to render the README and link image."""
from pathlib import Path
import subprocess
import shutil
from tempfile import TemporaryDirectory
import os
import re
import sys
from collections import OrderedDict

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", ".."))
FONTS = os.path.join(ROOT, "fonts")
OUT = os.path.join(ROOT, "docs", "assets")
PAGE = "file:///" + os.path.join(ROOT, "index.html").replace("\\", "/").lstrip("/")
DATE = "2026-11-05T12:00:00Z"

# (avatar style, seed). The six profiles in the usage guide.
# Picked by browsing a few dozen seeds for avatars that show the range.
CARDS = [
    ("sunset", "e8e25d940ed90475-0cb1e29c658cda14"),
    ("badge", "1600a35a099950d8-9531985d5d9dc9f8"),
    ("pixel", "881ed162ae2eb154-c7a2ea20b2f14c94"),
    ("bloom", "8f6d05584ef8aa38-18f135d25f557203"),
    ("notionists", "b2715945795e8229-4f426dcbb394fb36"),
    ("house", "12bd4acefaecbd38-a170b33839263059"),
]

SANS = ("albert-sans-latin.woff2", 700)
MONO = ("azeret-mono-latin.woff2", 500)


def capture():
    """Read the visible fields and avatar, never the private export or clipboard."""
    cards = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(offline=True, reduced_motion="reduce")
        page.clock.set_fixed_time(DATE)
        page.goto(PAGE)
        page.wait_for_selector("#name:not(:empty)")
        for index, (style, seed) in enumerate(CARDS):
            page.select_option("#astyle", style)
            page.fill("#seedin", seed)
            page.click("#loadseed")
            if page.text_content("#seedview") != seed:
                sys.exit("The app did not load an example seed")
            box, svg = avatar(page.locator("#photo svg").evaluate("e => e.outerHTML"), f"av{index}")
            label = page.text_content("#astyle option:checked")
            cards.append((page.text_content("#name"), label, box, svg))
        browser.close()
    return cards


_fonts = {}
_glyphs = OrderedDict()   # (font, glyph name) -> (id, path in font units); drawn once in <defs>, reused by <use>


def font(spec):
    if spec not in _fonts:
        fname, wght = spec
        raw = TTFont(os.path.join(FONTS, fname))
        _fonts[spec] = instantiateVariableFont(raw, {"wght": wght}, inplace=True) if "fvar" in raw else raw
    return _fonts[spec]


def advance(s, size, fname, ls=0.0):
    f = font(fname)
    gs, cmap = f.getGlyphSet(), f.getBestCmap()
    return sum(gs[cmap[ord(ch)]].width for ch in s) * size / f["head"].unitsPerEm + ls * size * (len(s) - 1)


def fit(s, size, fname, width, ls=0.0):
    """The largest size up to `size` at which s fits in width."""
    w = advance(s, size, fname, ls)
    return size if w <= width else size * width / w


def text(s, x, y, size, fname, fill, ls=0.0, anchor="start"):
    """Path for s with its baseline at y. ls is letter spacing in em."""
    f = font(fname)
    gs, cmap, upm = f.getGlyphSet(), f.getBestCmap(), f["head"].unitsPerEm
    k = size / upm
    names = []
    for ch in s:
        if ord(ch) not in cmap:
            sys.exit(f"{fname} has no glyph for {ch!r}")
        names.append(cmap[ord(ch)])
    width = advance(s, size, fname, ls)
    x0 = {"start": x, "middle": x - width / 2, "end": x - width}[anchor]
    uses, pen_x = [], 0.0
    for n in names:
        key = (fname, n)
        if key not in _glyphs:
            pen = SVGPathPen(gs, ntos=lambda v: "%g" % round(v))
            gs[n].draw(pen)
            _glyphs[key] = (f"t{len(_glyphs)}", pen.getCommands())
        gid, d = _glyphs[key]
        if d:
            uses.append(f'<use href="#{gid}" x="{round(pen_x)}"/>' if round(pen_x) else f'<use href="#{gid}"/>')
        pen_x += gs[n].width + ls * upm
    return f'<g fill="{fill}" transform="matrix({k:.5f} 0 0 {-k:.5f} {x0:.2f} {y:.2f})">{"".join(uses)}</g>'


def glyph_defs():
    return "".join(f'<path id="{gid}" d="{d}"/>' for gid, d in _glyphs.values() if d)


# ---------- avatars ----------

def avatar(svg, prefix):
    """The page's avatar as (viewBox size, SVG content). Pixel-grid styles become one path per colour."""
    box = int(re.search(r'viewBox="0 0 (\d+) \d+"', svg).group(1))
    inner = re.search(r"<svg[^>]*>(.*)</svg>", svg, re.S).group(1)
    grid = re.fullmatch(r'<g shape-rendering="crispEdges">(.*)</g>', inner.strip(), re.S)
    if grid:
        runs = re.findall(r'<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="([^"]+)"></rect>', grid.group(1))
        if len(runs) != grid.group(1).count("<rect"):
            sys.exit("unexpected markup in a pixel avatar")
        by = OrderedDict()
        for x, y, w, h, fill in runs:
            by.setdefault(fill, []).append(f"M{x} {y}h{w}v{h}h-{w}z")
        return box, '<g shape-rendering="crispEdges">' + "".join(f'<path fill="{c}" d="{"".join(d)}"/>' for c, d in by.items()) + "</g>"
    # Vector styles: keep as drawn, with ids made unique so several avatars can share one file.
    ids = re.findall(r'id="([^"]+)"', inner)
    for i in ids:
        inner = inner.replace(f'id="{i}"', f'id="{prefix}{i}"').replace(f"url(#{i})", f"url(#{prefix}{i})").replace(f'href="#{i}"', f'href="#{prefix}{i}"')
    inner = re.sub(r">\s+<", "><", inner)
    return box, inner


def frame(card, x, y, size):
    _, _, box, svg = card
    return (f'<svg x="{x}" y="{y}" width="{size}" height="{size}" '
            f'viewBox="0 0 {box} {box}" fill="none" overflow="hidden">{svg}</svg>')


def palette(light):
    if light:
        return "#F5F7F9", "#fff", "#0D1016", "#164669", "#C1CED9"
    return "#050507", "#0C121C", "#F4F5F8", "#74B8E8", "#34485C"


def gallery(cards, light):
    _glyphs.clear()
    bg, paper, ink, blue, line = palette(light)
    parts = [f'<rect width="960" height="578" rx="16" fill="{bg}"/>']
    for i, card in enumerate(cards):
        name, style = card[:2]
        x, y = 18 + i % 3 * 312, 18 + i // 3 * 278
        parts.append(f'<g transform="translate({x} {y})">')
        parts.append(f'<rect width="298" height="264" rx="12" fill="{paper}" stroke="{line}"/>')
        parts.append(frame(card, 64, 18, 170))
        parts.append(text(name, 149, 220, fit(name, 23, SANS, 266), SANS, ink, anchor="middle"))
        parts.append(text(style.upper(), 149, 245, 15, MONO, blue, .05, anchor="middle"))
        parts.append('</g>')
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="960" height="578" viewBox="0 0 960 578" '
            'role="img" aria-label="Six fictional profiles with locally drawn avatars">'
            f'<defs>{glyph_defs()}</defs>{"".join(parts)}</svg>')


def artwork(cards, light):
    """Fan three actual profile cards across the foreground, leaving the sun clear."""
    _glyphs.clear()
    _, paper, ink, blue, line = palette(light)
    parts = []
    for i, x, y, angle in [(1, 44, 245, -10), (3, 344, 245, 10), (2, 194, 218, 0)]:
        card = cards[i]
        name = card[0]
        parts.append(f'<g transform="translate({x} {y}) scale(.84) rotate({angle} 81 100)">')
        parts.append('<rect y="8" width="162" height="200" rx="13" fill="#020913" opacity=".32"/>')
        parts.append(f'<rect width="162" height="200" rx="13" fill="{paper}" stroke="{line}" stroke-width="1.6"/>')
        parts.append(frame(card, 18, 13, 126))
        parts.append(text(name, 81, 165, fit(name, 18, SANS, 144), SANS, ink, anchor="middle"))
        parts.append(text(card[1].upper(), 81, 186, 12, MONO, blue, .045, anchor="middle"))
        parts.append('</g>')
    return f'<defs>{glyph_defs()}</defs>' + "".join(parts)


def covers(cards):
    kit = Path(os.environ.get("RFS_BRAND_ROOT", Path(ROOT).parent / "rfs-brand")).resolve()
    with TemporaryDirectory() as directory:
        work = Path(directory)
        shutil.copyfile(Path(OUT, "cover.toml"), work / "cover.toml")
        for theme in ("dark", "light"):
            suffix = "-light" if theme == "light" else ""
            sky = (kit / f"docs/assets/cover-art{suffix}.svg").read_text(encoding="utf8")
            (work / f"profiles-{theme}.svg").write_text(sky + artwork(cards, theme == "light"), encoding="utf8")
        subprocess.run([sys.executable, "-X", "utf8", str(kit / "tools/make-cover.py"),
                        str(work / "cover.toml"), "--out", str(work)], check=True)
        for name in ("cover-dark.svg", "cover-light.svg", "social-dark.png"):
            shutil.copyfile(work / name, Path(OUT, name))


def main():
    cards = capture()
    for theme in ("dark", "light"):
        output = Path(OUT, f"deck-{theme}.svg")
        output.write_text(gallery(cards, theme == "light") + "\n", encoding="utf8", newline="\n")
        print("[ok]", output.name)
    if "--cover" in sys.argv:
        covers(cards)
        print("[ok] Updated the two README covers and the social card")


if __name__ == "__main__":
    main()
