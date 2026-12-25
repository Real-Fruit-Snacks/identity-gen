# Identity Gen

Create fictional profiles and avatars offline

<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: light)" srcset="docs/assets/cover-light-still.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/cover-dark-still.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/cover-light.svg">
  <img src="docs/assets/cover-dark.svg" alt="Identity Gen. A pixel portrait on an orange lanyard sits between a line drawing and a flower made in the app." width="100%">
</picture>

[Open Identity Gen](https://real-fruit-snacks.github.io/identity-gen/) · [Read the guide](docs/USAGE.md)

## Try a profile

1. Choose **New identity** or press <kbd>N</kbd>.
2. Edit a value or use **Copy** beside the field you need.
3. Select the portrait or **Browse** to compare styles. Choose **Use avatar**, then **Save PNG**.

Use fictional examples for mockups, demos and form tests.
The app keeps your work in this browser profile.

## Take it offline

Choose **Save offline HTML** in the app footer, or download the same file with curl.

```sh
curl -fL https://real-fruit-snacks.github.io/identity-gen/download/index.html -o identity-gen.html
```

Open `identity-gen.html` in a browser. The file includes the app, fonts and illustrations.

- Preview 14 offline illustrations in a square or circle and save a 512 × 512 PNG.
- Restore a generated profile with its seed and matching settings. The password and PIN will be new.
- Revisit up to ten recent profiles on this device.
- Copy text, Markdown or JSON and save text or Markdown files.

Photo mode contacts the image provider when you select it.

## Project

[Usage and shortcuts](docs/USAGE.md) · [Changes](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

[Report a bug](https://github.com/Real-Fruit-Snacks/identity-gen/issues/new/choose) · [Security](SECURITY.md)

## License

[MIT](LICENSE) · [Font licenses](fonts/OFL.txt) · [Illustration credits](docs/USAGE.md#credits)
