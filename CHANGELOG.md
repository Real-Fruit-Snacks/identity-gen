# Changelog

## Unreleased

- **Recent** no longer loses a saved copy of a profile in two rare cases: when you restore the newer copy of a profile and then choose **New identity**, and when another tab has filled the list. Only **New identity** makes room now, and it removes the profile you left alone the longest together with its copies.
- After a forced reload (<kbd>Shift</kbd> and Reload), the tab offers a new version again.

## 1.15.0

- **Security:** Passwords and PINs now come from the browser’s secure random source. Earlier versions drew them from the profile’s seed, so someone who saw a profile’s name and username could work them out. If you used one of those passwords or PINs anywhere, change it. A saved profile keeps its password and PIN, and now shows a notice with a button that replaces both and nothing else. The old ones stay in **Recent**.
- Loading a seed restores a profile’s fields and avatar with a new password and PIN. Export a profile to keep its password.
- Phone numbers use 555-0100 to 555-0199, the block kept for fiction, with a real area code, so more forms accept them. A seed from an earlier version gives a different phone number than before. Its other fields are unchanged.
- Opening the app offline after a new version appears no longer combines the new page with the old scripts. The installed version opens until you choose **Reload**.
- The page opens after about half the download. The Lorelei, Notionists and Open Peeps drawings load when you open **Browse** or use one of those styles. The profile no longer jumps while the page starts.
- The hosted app and the offline HTML only run their own scripts.

## 1.14.2

- Keep the profile, avatar chooser, settings and copy controls steady as their contents change.
- Keep every illustration and crop control reachable with large text on a phone.
- Preserve a field edit when you move to the next action, and ignore late copy feedback for a previous profile.
- Update the flight of geese in Sunset, Terrain and the profile landscape.

## 1.14.1

- Keep New identity, Use avatar and the confirmation buttons readable in Windows contrast themes, including on hover and in the offline copy.
- Show the selected avatar source and crop with the system highlight color.

## 1.14.0

### Avatar gallery

- Choose the portrait or **Browse** to compare all 14 styles offline. Check a circular crop, try variations and save a 512 × 512 PNG.
- Every style has new artwork. Existing seeds reproduce the same profile fields with matching settings. For an exact copy of an older picture, open the seed in the version that created it.
- Photo mode only contacts the provider after you choose it. Preview a crop without requesting the image again. A failed request brings back the illustration.

### Profiles and exports

- The card, fields, history and export controls adapt to small screens. A new icon identifies Identity Gen in tabs and installed shortcuts.
- Undo and Recent restore the profile’s illustration style and seed. Clearing Full name no longer replaces the profile on refresh. Two open tabs keep recent profiles and used names in sync.
- New profiles avoid reusing names, usernames and email handles on this device. Rerolling a field works on the first click. Changes to a city keep addresses, ZIP codes and generated bios consistent.
- The JSON export includes the full seed. Markdown tables preserve fields containing pipes or line breaks. Loading a seed and refreshing keeps the correct picture.
- Invalid seeds get an inline explanation. There is always at least one character type enabled for random passwords. Removing a field or clearing the app asks for confirmation with Cancel selected first.

### Offline use

- Choose **Save offline HTML** in the app footer, even after disconnecting. The download includes the program, fonts and all illustration styles.
- Failed server responses no longer replace the cached page. Updates preserve other apps’ data, and Reload works on the first visit without interrupting other tabs.
- Windows builds and browser tests now read the app and examples as UTF-8 regardless of the system text encoding.

## 1.13.0

This version was not released on its own. Its changes came out with 1.14.0.

- New page layout built around filling in a sign-up form. The fields are listed in the order forms usually ask for them (account, basics, address, profile, extra fields, security questions), one row is marked as next, and <kbd>Enter</kbd> copies it and moves to the next one. Copied rows say "ok · copied" until their value changes, and the bar at the top counts them ("6 of 21 copied", with the site if you entered one).
- New keys: <kbd>J</kbd> and <kbd>K</kbd> move the marked row, <kbd>R</kbd> gives it a new value, <kbd>E</kbd> edits it. Tabbing to a row's Copy button and pressing Enter copies it and moves focus to the next row's button.
- The portrait, name and seed stay in view on wide screens. Username, password and avatar rules, Recent identities and Stored on this device are in one Rules section below the list; the Rules link on the username, email handle and password rows jumps to theirs.
- Basics and Address now have their own Reroll.
- Colours match the RFS brand values exactly (Dayshift Ember, control borders, Raspberry for errors).
- No change to what a seed produces or to the exports: every seed gives the same identity and avatar as in 1.12.0, and the text, Markdown and JSON keep their order.

## 1.12.0
- The `index.html` attached to each release now has the IBM Plex fonts and the icon built in, so the one file opened from disk looks like the website, with no network. Before, it fell back to system fonts and had no icon. The repo's `index.html` is unchanged.
- Each release also has `identity-gen-1.12.0-dev-windows-x64.zip`, a dev kit for working on the page with no network on Windows x64: the source, the Python packages and the Chromium the checks use, and `offline/setup.ps1`. It needs Python 3.12; see "Developing offline" in `CONTRIBUTING.md`.
- `SHA256SUMS.txt` on each release lists a SHA-256 for every file.
- No change to how the page works: every seed gives the same identity and avatar as in 1.11.1.

## 1.11.1
- No change to how the page works: every seed gives the same identity and avatar as in 1.11.0.
- New README, led by a deck of six identities the page drew from the seeds printed on them, with a worked example of restoring one.
- The README now spells out two limits: a seed's birth year counts back from today, so it comes out a year later after each 1 January; and the used-name memory only applies when you reroll a single name, username or email handle, not to New identity or a restored seed.

## 1.11.0
- RFS look: Nightshift (dark) and Dayshift (light) colours with the Ember accent, IBM Plex Sans and IBM Plex Mono (bundled, so it still works offline). The theme button names them: Auto, Dayshift, Nightshift. Your saved theme choice carries over.
- New app icon and favicon.

## 1.10.2
- House doors always end level with the bottom of the wall (beach huts on stilts, treehouses, lighthouses).

## 1.10.1
- House windows are always placed on a wall, clear of edges, roof and door; doors are centred with a window either side.

## 1.10.0
- Removed the white sticker outline from the Pixel, Duck and House styles; parts keep their own dark outlines.

## 1.9.1
- Pixel people: astronaut visors now show the face; long hair under hats no longer drapes as side locks; natural hair colours are weighted higher and always contrast with skin; aliens and robots never get glasses.
- Ducks: wizard beard; bolder mummy wrapping; cloud duck on a blue body; ice-cream cone the right way up; football face guard clears the beak; accessories no longer stack on hats or on themed heads.

## 1.9.0
- New House avatar style under a Places group: fifteen building types with materials, seasons, day and night, and garden details.

## 1.8.0
- New Duck avatar style: front-facing rubber ducks with 57 designs across eight themed collections, body colours, patterns, expressions and accessories.
- The character-kit slider also controls how often ducks belong to a collection.

## 1.7.0
- Version number shown in the footer.
- Installed copies show an "update available" notice with a Reload button when a new version is ready.

## 1.6.3
- Fixed the character-kit slider not responding.
- Tests now cover the kit slider and password mode switch.

## 1.6.2
- Ninja kit now wears a full hood instead of showing hair.
- Backdrops are chosen at random for every avatar rather than matched to kits.

## 1.6.1
- Fixed the sticker halo being drawn inside characters on the new backdrops.

## 1.6.0
- Ten designed pixel-art backdrops, some matched to character kits (stars for astronauts and wizards, sea for pirates, night for vampires).

## 1.5.1
- Removed the braids hair style.

## 1.5.0
- Removed the pigtails hair style.
- Recent identities are ordered by creation time.

## 1.4.0
- Installable as an app: web manifest, icons and a service worker for offline use.
- Recent identities panel with one-click restore.
- Passphrases are the default password style, with word count, separator, capitalisation and number options; random characters remain available.
- Theme toggle in the header: automatic, light or dark.
- Five new pixel character kits (pirate, ninja, chef, alien, cat) and a slider for how often kits appear.
- Browser test script (tests/test_page.py) and a GitHub Actions workflow that runs it on every push.

## 1.3.1
- Email is now a plain handle with no trailing @ in the display or exports.

## 1.3.0
- "Stored on this device" panel with a visible reset button and a themed confirmation dialog.
- Pixel avatars rebuilt at 48x48: egg-shaped heads, curved shading, big eyes, strand-cut hair, rounded shoulders and a sticker halo.
- Nine character kits: knight, wizard, robot, astronaut, elf, vampire, royal, detective, punk.
- Hats now replace hair: hair is clipped under any headwear and limited to styles that read clearly beneath a brim.
- Clothing colours are chosen to contrast with hair colours.
- Illustrated styles (DiceBear Lorelei, Notionists, Open Peeps) restored as an opt-in group that loads only when selected, with an offline fallback to Initials.
- README cover images for dark and light mode.

## 1.2.0
- Pixel style upgraded to 32x32 shaded busts with per-part outlines and sloped shoulders.
- Avatar stays square on narrow screens.

## 1.1.0
- New Pixel avatar style: an offline pixel-art person generator.

## 1.0.1
- Seed restore now reproduces an identity exactly regardless of the used-names memory.
- Fixed editing in Firefox versions without plaintext-only contenteditable support.
- Identities saved by earlier builds no longer break "+ Add" for custom fields and security questions.
- Initials avatar escapes and upper-cases its text.

## 1.0.0
- First release.
