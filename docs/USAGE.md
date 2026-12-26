# Identity Gen guide

[Open the app](https://real-fruit-snacks.github.io/identity-gen/) · [Project overview](../README.md)

Use fictional data to lay out a profile page, populate a demo or check how a form handles long names. A generated address can coincide with a real one. Keep real account details and private notes out of the app.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/deck-dark.svg">
  <img src="assets/deck-light.svg" alt="Six fictional profiles show how different illustration styles look together" width="100%">
</picture>

## Make an example

1. Choose **New identity**. The profile card shows the name, occupation and avatar.
2. Enter an optional **Site or project** label. Choose a field to edit its value. Press Enter to finish or Escape to discard an edit to a value.
3. Use the circular arrow for a new value or **Reroll** to refresh a group. Related fields can change together. A new city can also update the bio.
4. Choose **Copy** next to a value. The progress indicator counts the fields you have copied for this profile.
5. Choose **Export** for the whole example. Review the site, notes and seed before sharing a file. These are included in exports.

For a long value, select its field and use the arrow keys to see the entire entry. **Copy** and the export actions include the complete value.

**Rules** opens the settings for a particular field. **Settings** opens all options. On narrow screens, **Avatar & seed** reveals the illustration and restore controls.

## Choose an avatar

The chooser keeps your current avatar until you apply another one. Select the picture on the profile card or choose **Browse** under **Avatar & seed**. Each preview uses the same profile and avatar seed.

| Style | What you’ll see |
| --- | --- |
| Monogram, Initials | The profile’s initials on a faceted badge or a two-tone print |
| Pixel, Duck, House | A character, a duck on the lake or a building in a seasonal landscape |
| Sunset, Terrain | Light reflected on the lake or a mountain skyline |
| Marble, Bauhaus | Flowing bands of color or overlapping geometric shapes |
| Rings, Bloom | A ringed planet or layers of petals |
| Lorelei, Notionists, Open Peeps | Three portrait styles with distinct lines, colors and backgrounds |

Choose **Circle** to check how the picture will look in a round frame. **New variations** redraws the collection without changing the profile. Use the arrow keys to compare styles. Choose **Use avatar** to apply the selection or **Cancel** to keep the original.

**New avatar** on the profile card immediately changes the picture. To compare variations before committing to one, use **Browse**. **Save PNG** always writes the full 512 × 512 square, even if you previewed a circle. If clipboard access is unavailable, use the download instead.

## Recreate a sample

Select **Illustrated**, choose **Pixel** and load this public example with the default settings.

```text
881ed162ae2eb154-c7a2ea20b2f14c94
```

The result is Wren Elliott. The two halves of the seed identify the generated fields and the illustration. To repeat a result, keep the same generation settings, illustration style and app version. A seed cannot recover the password, PIN, edits, added fields, notes or a remote photo. Export a copy when those details matter.

Every profile gets its password and PIN from the browser’s secure random source, so nobody can work them out from the other fields or the seed. Versions up to 1.14.2 drew them from the seed. Undo, Recent and a refresh keep the password saved with a profile, including one made by an older version. Such a profile shows a notice below the PIN. Its button makes a new password and PIN and leaves everything else as it is, and **Recent** keeps the old ones as a separate copy marked “older password and PIN”. **Undo** brings the old ones back too, but drops the new ones. If the app made the old ones and you use them anywhere, change them there too. If you only kept the seed of an older profile, open it in the version that created it to see its original password.

## Keyboard controls

With focus outside an editable field, use the following shortcuts. Buttons and links keep their usual Enter behavior.

| Key | Action |
| --- | --- |
| N | Create a profile |
| U | Restore the previous profile |
| P | Generate a new avatar |
| J or K | Move to the next or previous field |
| Enter | Copy the selected field and advance |
| E | Edit the selected value |
| R | Generate another value for the selected field |

## Storage and privacy

- **Recent** lists the profiles replaced in this browser. **New identity** keeps the last ten of them; restoring one never removes another. Copies of one profile with different passwords or PINs count as one. Restoring one puts the current profile back in the list. Recent and Undo restore a saved profile’s illustration style along with its seed.
- The app uses local browser storage for the current profile, recent profiles, used names and settings. Anyone with access to this browser profile can read them. So can the other Real-Fruit-Snacks apps on `real-fruit-snacks.github.io`, because a browser gives every page on one address the same storage. Browser cleanup or a private window can discard them.
- If the browser blocks storage or an earlier profile can’t be read, a warning appears. You can still work in the current tab. Save your example before leaving it. Identity Gen leaves an unreadable profile in place until you choose Reset.
- **Reset Identity Gen** asks for confirmation before it clears this app’s saved information. Other apps, the shared color theme and files you exported stay intact.
- All illustrated avatars work locally. **Photo · online** sends a request to the selected image provider. That provider sees your network address. Select the photo to inspect the crop. Right-click or touch and hold to save the original. Returning to **Illustrated** restores the local artwork.

## Offline options

Open the hosted app once while connected. Browsers that support service workers can reopen it from the local cache. If **Reload** appears, a newer version is available. **Later** keeps the current page open.

For a portable copy, choose **Save offline HTML** in the hosted app footer. Once the app has finished caching, you can save the file without a connection. Open the saved file directly without a server. It includes the program and illustration library. Your working profile stays in the browser. File storage and clipboard permissions vary by browser, so export your example before moving to another device.

## Credits

The app uses Big Shoulders Stencil, Albert Sans and Azeret Mono under the [SIL Open Font License](../fonts/OFL.txt). The [bundled illustration library](../assets/illustrations.js) includes the license notices for DiceBear Core, Lorelei, Notionists and Open Peeps. Artwork follows the [Real-Fruit-Snacks brand manual](https://real-fruit-snacks.github.io/rfs-brand/).

See [Contributing](../CONTRIBUTING.md) to build the download, run browser checks or redraw the gallery.
