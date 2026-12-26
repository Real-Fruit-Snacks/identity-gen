# Contributing to Identity Gen

Open `index.html` from a checkout to work on the app. Keep the adjacent assets in place. For service worker testing, run `python tools/build-pages.py` and serve `dist/pages` on localhost. Use fictional data in tests and bug reports.

Preserve existing seeds whenever possible. Explain any change to the results in the [changelog](CHANGELOG.md). Keep illustrations local, and show the user when an option needs a network request.

## Browser checks

Use Python 3.12 in a virtual environment. The exact CI version is in [.python-version](.python-version). From the repository root, run these commands.

```sh
python -m pip install -r tests/requirements.txt -r docs/art/requirements.txt
python -m playwright install chromium firefox
python tests/test_page.py
python tests/test_layout.py
python tests/test_avatars.py
python tools/build-standalone.py
python tests/test_download.py
python tests/test_avatars.py dist/index.html
python tools/build-pages.py
python docs/art/make-deck.py
git diff --exit-code -- docs/assets/deck-dark.svg docs/assets/deck-light.svg
```

The page, layout and avatar tests take `--browser firefox` or `--browser webkit` to run in another browser. Install it first with `python -m playwright install webkit`. WebKit is the engine of Safari and of every browser on an iPhone.

The requirement files name every package with its SHA-256 hashes, so pip refuses a changed download. Each file starts with the command that writes it again after a version change.

Two linters look for mistakes such as unused or undeclared names. [ruff.toml](ruff.toml) and [biome.json](biome.json) list their rules. The second needs Node.js.

```sh
python -m pip install -r tests/requirements-lint.txt
ruff check .
npx --yes @biomejs/biome@2.6.12 lint
```

The layout check exercises both small and large screens, text up to 200%, delayed copy and unreadable storage. The avatar check selects all 14 illustrations, tries both preview crops, compares every PNG pixel with its preview and verifies the saved style after reload.

The download test opens the portable HTML from disk with network access blocked. The Pages builder copies a fixed list of app resources and puts the same portable file in `dist/pages/download/`. Only `dist/pages/` is deployed. Both builds add a content security policy that names the page’s inline scripts by hash. Test script changes in a build as well as in the checkout.

## Artwork

The gallery renders six sample seeds using the app itself. If a change affects those profiles, review both images and commit any intended changes. To render the README covers and social image, install `resvg-py`, set `RFS_BRAND_ROOT` to a local [brand kit v3.3.2](https://github.com/Real-Fruit-Snacks/rfs-brand/tree/v3.3.2) checkout, and run `python docs/art/make-deck.py --cover`.

The profile card uses the two static Afterglow illustrations from the same kit. The following commands reproduce the 900 × 450 WebP images from its PNGs. Run them in PowerShell with FFmpeg on your path.

```powershell
foreach ($mode in 'dark', 'light') {
  ffmpeg -i "$env:RFS_BRAND_ROOT/docs/assets/afterglow-$mode-static.png" -vf scale=900:450:flags=lanczos -codec:v libwebp -quality 93 -compression_level 6 -frames:v 1 "assets/afterglow-$mode.webp"
}
```

The profile, gallery and PNG export share [one drawing function](assets/avatars.js). When changing a style, compare the square and circular views, check a saved PNG and load the same seed again. Keep the full square opaque.

The three bundled character styles need no network at runtime. With Node.js and npm installed, `python tools/build-illustrations.py --check` downloads the pinned packages into a temporary directory, rebuilds the bundle and checks it against the copy in `assets/`. Omit `--check` to update the file and its embedded licenses.

## Offline Windows development

Use the Windows x64 developer kit from [Releases](https://github.com/Real-Fruit-Snacks/identity-gen/releases). Install [64-bit Python 3.12.10](https://www.python.org/ftp/python/3.12.10/python-3.12.10-amd64.exe) first. Extract the ZIP to a fresh directory. From the extracted folder, run the setup script with Windows PowerShell 5.1 or PowerShell 7.

```powershell
powershell -ExecutionPolicy Bypass -File offline\setup.ps1
```

The script installs wheels into a local virtual environment and checks the included Chromium headless shell. Follow the printed commands. The kit includes the gallery tools and the prebuilt illustration bundle. Firefox, Node.js and the separate brand kit are optional for other tasks.

## Releases

Keep the app version, resource cache keys, service worker and newest changelog heading in sync. A manual **Release** workflow run checks the portable file and Windows kit without publishing. A matching version tag on the reviewed main commit runs the checks and publishes the HTML, ZIP and SHA-256 checksums if no maintainer release already exists.
