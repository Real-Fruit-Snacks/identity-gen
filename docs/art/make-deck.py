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
            page.wait_for_selector("#photo:not([aria-busy]) svg")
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


def strap():
    """One folded, stitched lanyard, drawn behind the three prints."""
    return """
    <path d="M182 47Q262 6 358 53L336 79Q266 52 199 78Z"
          fill="#832C16" stroke="#441D1A" stroke-width="4"/>
    <path d="M183 46Q259 12 355 53Q262 29 196 63Z" fill="#EA571D"/>
    <path d="M180 48L214 37L291 117L263 145L177 67Z" fill="#B73817" stroke="#431619" stroke-width="3"/>
    <path d="M180 48L214 37L286 111L265 133Z" fill="url(#pass-tape)"/>
    <path d="M189 47L260 119M212 44L277 112" fill="none" stroke="#FFD481"
          stroke-width="2" stroke-dasharray="4 3"/>
    <path d="M321 42L357 51L358 64L278 147L239 128Z"
          fill="#AE3514" stroke="#371722" stroke-width="3"/>
    <path d="M322 43L355 52L276 138L241 127Z" fill="url(#pass-tape)"/>
    <path d="M346 55L275 131M323 50L254 124" fill="none" stroke="#FFDC95"
          stroke-width="2" stroke-dasharray="4 3"/>
    <path d="M253 118L274 122L305 89Z" fill="#FFDF8F" opacity=".48"/>
    <path d="M310 78L328 82M303 86L321 90M296 94L314 98" stroke="#A73017" stroke-width="3"/>"""


def fastener():
    """Brushed nickel clasp with a brass rivet."""
    return """
    <path d="M242 108H286V130L277 137V160H251V137L242 130Z"
          fill="url(#pass-nickel)" stroke="#0A192B" stroke-width="3"/>
    <path d="M247 113H281V123H247Z" fill="#0A192B"/>
    <path d="M249 114H279L275 119H252Z" fill="#FB8430"/>
    <path d="M247 129H282M255 136V157H273V136" stroke="#334F66" stroke-width="2" fill="none"/>
    <circle cx="264" cy="144" r="6" fill="#191F29"/>
    <circle cx="264" cy="144" r="4" fill="#F99842"/>
    <circle cx="263" cy="143" r="2" fill="#FFF0C0"/>
    <path class="pass-glint" d="M282 96Q282 110 296 112Q282 113 282 127Q280 113 268 112Q280 110 282 96Z"
          fill="#FFFCEC"/>"""


def badge(card, light, center=False):
    """A profile from the app in a raised holder, with the clip above the portrait."""
    _, paper, ink, blue, _ = palette(light)
    top = 39 if center else 15
    height = top + (208 if center else 163)
    accent = "#AA410D" if light else "#FF9A4E"
    edge = "#0C2840" if light else "#020E1F"
    parts = [
        f'<rect x="-7" y="9" width="190" height="{height + 9}" rx="18" fill="#040D1A" opacity=".55"/>',
        f'<rect x="-5" y="2" width="186" height="{height + 8}" rx="17" fill="#12324F" stroke="{edge}" stroke-width="3"/>',
        f'<rect x="-5" y="-5" width="186" height="{height + 8}" rx="16" fill="url(#pass-nickel)" stroke="{edge}" stroke-width="2"/>',
        f'<rect width="176" height="{height}" rx="12" fill="{paper}" stroke="#213E5B" stroke-width="2"/>',
        f'<rect x="13" y="{top - 2}" width="150" height="150" fill="none" stroke="{blue}" stroke-width="1.7"/>',
        frame(card, 15, top, 146),
        f'<path d="M15 {top}h79L15 {top + 81}Z" fill="#FFF" opacity=".09"/>',
    ]
    if center:
        parts.append('<rect x="59" y="10" width="58" height="15" rx="6" fill="#071423" stroke="url(#pass-nickel)" stroke-width="2"/>')
        for x in (15, 135):
            parts.append(f'<path d="M{x} 21l7-11h6l-7 11zm10 0 7-11h6l-7 11zm10 0 7-11h6l-7 11Z" fill="{accent}"/>')
    if not center:
        return "\n".join(parts)
    name = card[0]
    parts.append(text(name, 88, top + 174, fit(name, 21, SANS, 151), SANS, ink, anchor="middle"))
    parts.append(text(card[1].upper(), 88, top + 195, 13.5, MONO, blue, .05, anchor="middle"))
    return "\n".join(parts)


def artwork(cards, light):
    """Feature three actual examples from the guide, centred under the clasp."""
    _glyphs.clear()
    sides = [(4, "left", 116, -15), (3, "right", 412, 15)]
    parts = ['<g transform="translate(20 24) scale(.89)">', strap()]
    for i, side, cx, angle in sides:
        parts.extend([
            f'<g class="pass-{side}">',
            f'<g transform="translate({cx} 238) rotate({angle}) scale(.82) translate(-88 -89)">',
            badge(cards[i], light), '</g></g>'
        ])
    parts.extend([
        '<g transform="translate(176 133)">',
        badge(cards[2], light, center=True), '</g>', fastener(), '</g>'
    ])
    return """
    <defs>
      <linearGradient id="pass-nickel" x2=".95" y2=".26">
        <stop stop-color="#4E84A5"/><stop offset=".18" stop-color="#D3F4FF"/>
        <stop offset=".35" stop-color="#5581A1"/><stop offset=".68" stop-color="#FFFBF1"/>
        <stop offset=".9" stop-color="#E8A44F"/><stop offset="1" stop-color="#84411D"/>
      </linearGradient>
      <linearGradient id="pass-tape" x2=".16" y2="1">
        <stop stop-color="#FFB84A"/><stop offset=".36" stop-color="#F06E2B"/>
        <stop offset=".73" stop-color="#EE571E"/><stop offset="1" stop-color="#942411"/>
      </linearGradient>
    """ + glyph_defs() + """
    </defs>
    <style>
    @media (prefers-reduced-motion:no-preference){
      .pass-left,.pass-right{animation:pass-open 1370ms cubic-bezier(.16,1,.3,1) backwards}
      .pass-right{animation-delay:130ms;--pass-shift:-84px}
      .pass-glint{animation:pass-flash 2750ms ease-in-out 260ms backwards}
      @keyframes pass-open{from{opacity:0;transform:translate(var(--pass-shift,84px),-9px)}}
      @keyframes pass-flash{0%,56%{opacity:0}39%,100%{opacity:1}}
    }
    </style>
    """ + "\n".join(parts)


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
        for theme in ("dark", "light"):
            shutil.copyfile(work / f"cover-{theme}.png", Path(OUT, f"cover-{theme}-still.png"))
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
        print("[ok] Updated the README covers, stills and social card")


if __name__ == "__main__":
    main()
