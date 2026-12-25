"""Build a single Identity Gen HTML file with local styles, scripts, illustrations, icons and fonts.

The install manifest is for the hosted app. Its portable copy carries the font and artwork
licences inline and needs no other files.

    python tools/build-standalone.py            # writes dist/index.html
    python tools/build-standalone.py --out DIR  # writes DIR/index.html

tests/test_download.py checks the result opened from file:// with the network blocked.
"""
import argparse
import base64
import hashlib
import os
import re
import sys
from pathlib import Path

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def data_url(path, mime):
    with open(path, "rb") as f:
        return "data:%s;base64,%s" % (mime, base64.b64encode(f.read()).decode("ascii"))


def add_policy(html, hosted):
    """Name the page's own inline scripts by hash, so anything else that slips into it can't run.

    The builds add this, because the hashes change with every edit and a checkout opens index.html as it is.
    Styles stay open: some illustrations carry style attributes. Images stay open for the online photo, whose
    address the user picks.
    """
    scripts = re.findall(r"<script>(.*?)</script>", html, re.S)
    hashes = " ".join("'sha256-%s'" % base64.b64encode(hashlib.sha256(s.encode("utf-8")).digest()).decode("ascii")
                      for s in scripts)
    own = "'self' " if hosted else ""
    rules = ["default-src 'none'", "script-src " + own + hashes, "style-src " + own + "'unsafe-inline'",
             "img-src " + own + "data: blob: https: http:", "font-src " + (own.strip() or "data:"),
             "base-uri 'none'", "form-action 'none'"]
    if hosted:
        rules += ["connect-src 'self'", "manifest-src 'self'", "worker-src 'self'"]
    charset = '<meta charset="utf-8">\n'
    if html.count(charset) != 1 or not scripts:
        sys.exit("index.html has no place for the security policy")
    return html.replace(charset, charset + '<meta http-equiv="Content-Security-Policy" content="%s">\n' % "; ".join(rules))


def build(src):
    # Cache keys are only needed by the hosted app.
    src = re.sub(r'("assets/[\w.-]+\.(?:css|js))\?v=[\d.]+(?=")', r'\1', src)
    out, fonts = re.subn(
        r'url\("fonts/([A-Za-z0-9-]+\.woff2)"\)',
        lambda m: 'url("%s")' % data_url(os.path.join(ROOT, "fonts", m.group(1)), "font/woff2"),
        src)
    if fonts != 6:
        sys.exit("expected 6 font URLs in index.html, found %d" % fonts)

    svg_icon = '<link rel="icon" href="icon.svg" type="image/svg+xml">'
    if out.count(svg_icon) != 1:
        sys.exit("expected one icon.svg link in index.html")
    out = out.replace(svg_icon, '<link rel="icon" href="%s" type="image/svg+xml">'
                      % data_url(os.path.join(ROOT, "icon.svg"), "image/svg+xml"))

    ico_icon = '<link rel="icon" href="favicon.ico" sizes="32x32">\n'
    if out.count(ico_icon) != 1:
        sys.exit("expected one favicon.ico link in index.html")
    out = out.replace(ico_icon, "")

    icon = '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">'
    if out.count(icon) != 1:
        sys.exit("expected one apple-touch-icon link in index.html")
    out = out.replace(icon, '<link rel="apple-touch-icon" href="%s">'
                      % data_url(os.path.join(ROOT, "icons", "apple-touch-icon.png"), "image/png"))

    manifest = '<link rel="manifest" href="manifest.json">\n'
    if out.count(manifest) != 1:
        sys.exit("expected one manifest link in index.html")
    out = out.replace(manifest, "")

    # The tab loads the same SVG as the product header. The ICO and PNG fallbacks
    # are for the hosted version. The portable copy needs no download of itself.
    out = re.sub(r'<link rel="icon" type="image/png" [^>]+>\n', "", out)
    out = out.replace('src="icon.svg"', 'src="' + data_url(os.path.join(ROOT, "icon.svg"), "image/svg+xml") + '"')
    out = re.sub(r'\s*<a href="download/index.html".*?</a>', "", out)
    assets = Path(ROOT, "assets")
    for name in ("rfs.css", "rfs-components.css", "identity.css"):
        tag = '<link rel="stylesheet" href="assets/%s">' % name
        if out.count(tag) != 1:
            sys.exit("Missing stylesheet " + name)
        css = (assets / name).read_text(encoding="utf-8")
        for theme in ("dark", "light"):
            image = "afterglow-%s.webp" % theme
            marker = 'url("' + image
            if marker in css:
                css = re.sub(re.escape(marker) + r'(?:\?v=[\d.]+)?"\)', 'url("' + data_url(assets / image, "image/webp") + '")', css)
        out = out.replace(tag, "<style>\n" + css + "</style>")
    # The hosted page loads the character library when a style needs it. The portable copy has nowhere to load it from.
    first = '<script src="assets/avatars.js"></script>'
    if out.count(first) != 1:
        sys.exit("Missing script avatars.js")
    out = out.replace(first, '<script src="assets/illustrations.js"></script>\n' + first)
    for name in ("illustrations.js", "avatars.js", "rfs-motion.js"):
        script = (assets / name).read_text(encoding="utf-8")
        if "</script" in script.lower():
            sys.exit("Unexpected script end in " + name)
        pattern = r'<script src="assets/' + re.escape(name) + r'"(?: defer)?></script>'
        inline = "<script>\n" + script + "\n</script>"
        out, count = re.subn(pattern, lambda _, inline=inline: inline, out)
        if count != 1:
            sys.exit("Missing script " + name)

    with open(os.path.join(ROOT, "fonts", "OFL.txt"), encoding="utf-8") as f:
        ofl = f.read().strip()
    if "*/" in ofl:
        sys.exit("fonts/OFL.txt can't go in a CSS comment")
    first = out.index("  @font-face")
    out = (out[:first] + "  /* The six @font-face rules below carry the Cyclorama Dawn fonts (Big Shoulders Stencil, Albert Sans, Azeret Mono) from fonts/ as data: URLs.\n\n"
           + ofl + "\n  */\n" + out[first:])

    left = re.findall(r'(?:src|href)="(?!data:|https?:|#|mailto:)[^"]+"|url\("(?!data:|#)[^"]+"\)', out)
    if left:
        sys.exit("index.html still loads files by relative path: %s" % ", ".join(sorted(set(left))))
    return add_policy(out, hosted=False)


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--out", default=os.path.join(ROOT, "dist"), help="folder to write index.html into")
    args = ap.parse_args()
    with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as f:
        src = f.read()
    os.makedirs(args.out, exist_ok=True)
    path = os.path.join(args.out, "index.html")
    with open(path, "w", encoding="utf-8", newline="\n") as f:   # LF, as committed, whatever the checkout did
        f.write(build(src))
    print("[ok] Wrote %s (%d bytes)" % (path, os.path.getsize(path)))


if __name__ == "__main__":
    main()
