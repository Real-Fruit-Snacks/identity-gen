"""Publish only the Identity Gen web app and its portable download."""
import json
import re
import runpy
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "dist" / "pages"


def build(dest):
    text = (ROOT / "sw.js").read_text(encoding="utf-8")
    assets = json.loads(re.search(r"const ASSETS = (\[.*?\]);", text, re.S)[1])
    paths = {Path(name) for name in assets if name != "./"}
    # The portable page is generated below. It ships in the offline cache.
    paths.remove(Path("download/index.html"))
    paths.update(map(Path, ["sw.js", "fonts/OFL.txt", ".nojekyll", "docs/assets/social-dark.png"]))
    if any(name.is_absolute() or ".." in name.parts or name.name.lower().startswith("agents.") for name in paths):
        sys.exit("[x] Invalid public file list")
    if dest.exists():
        unexpected = {f.relative_to(dest) for f in dest.rglob("*") if f.is_file()} - paths - {Path("download/index.html")}
        if unexpected:
            sys.exit("[x] Unexpected files in dist/pages. Build from a clean checkout.")
    for path in sorted(paths):
        target = dest / path
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / path, target)
    add_policy = runpy.run_path(str(ROOT / "tools" / "build-standalone.py"))["add_policy"]
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    (dest / "index.html").write_text(add_policy(page, hosted=True), encoding="utf-8", newline="\n")
    subprocess.run([sys.executable, str(ROOT / "tools" / "build-standalone.py"),
                    "--out", str(dest / "download")], check=True)
    print(f"[ok] Staged {len(paths) + 1} files in {dest}")


if __name__ == "__main__":
    build(DEST)
