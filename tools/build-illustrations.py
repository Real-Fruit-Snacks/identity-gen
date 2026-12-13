"""Rebuild the optional character library. Running Identity Gen requires no npm install."""
import argparse
import shutil
import subprocess
import tempfile
from pathlib import Path

TARGET = Path(__file__).resolve().parents[1] / "assets" / "illustrations.js"
VERSION = "9.4.3"
TOOLS = ["core", "lorelei", "notionists", "open-peeps"]
ENTRY = """import { createAvatar } from "@dicebear/core";
import * as lorelei from "@dicebear/lorelei";
import * as notionists from "@dicebear/notionists";
import * as openPeeps from "@dicebear/open-peeps";
window.identityArt = { core: { createAvatar }, coll: { lorelei, notionists, openPeeps } };
"""


def bundle(work):
    npm = shutil.which("npm.cmd") or shutil.which("npm")
    node = shutil.which("node")
    if not npm or not node:
        raise SystemExit("[x] Install Node.js and npm to rebuild the character library.")
    (work / "package.json").write_text('{"private":true}', encoding="utf8")
    (work / "art.js").write_text(ENTRY, encoding="utf8", newline="\n")
    modules = work / "node_modules"
    packages = [f"@dicebear/{name}@{VERSION}" for name in TOOLS]
    subprocess.run([npm, "install", "--no-audit", "--no-fund", "--ignore-scripts",
                    "--save-exact", *packages, "esbuild@0.27.3"], check=True, cwd=work)
    subprocess.run([node, str(modules / "esbuild/bin/esbuild"), "art.js", "--bundle",
                    "--platform=browser", "--minify", "--outfile=illustrations.js"], check=True, cwd=work)
    notice = [f"DiceBear {VERSION}. Local illustrations for Identity Gen.",
              "https://github.com/dicebear/dicebear", ""]
    for name in TOOLS:
        license_text = (modules / "@dicebear" / name / "LICENSE").read_text(encoding="utf8").strip()
        if "*/" in license_text:
            raise SystemExit("[x] Review the license before embedding it.")
        notice.extend(["@dicebear/" + name, "", license_text, ""])
    return "/*! " + "\n".join(notice) + "\n*/\n" + (work / "illustrations.js").read_text(encoding="utf8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare the installed library with a clean build")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as temp:
        output = bundle(Path(temp))
    if args.check:
        if TARGET.read_text(encoding="utf8") != output:
            raise SystemExit("[x] The character library differs. Run the builder without --check to refresh it.")
        print("[ok] Illustration library and license notices match.")
    else:
        TARGET.write_text(output, encoding="utf8", newline="\n")
        print("[ok] Wrote assets/illustrations.js")


if __name__ == "__main__":
    main()
