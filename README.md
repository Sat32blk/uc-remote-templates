# Remote Self-Control templates

Ready-made activities, pages and Smart Controls for the **Unfolded Circle Remote 3 / Remote Two**, to import with [Remote Self-Control](https://github.com/Sat32blk/uc-remote-self-control).

A template never contains anyone's devices: every device is a **role** ("a TV", "a streamer", "a light") with the commands it's used for. When you import one, Remote Self-Control matches each role to one of your devices, shows what works the same (✓), what uses a close command instead (~) and what can't be done (✕, that button is left blank), and makes a **new** activity. Nothing you already have is changed.

> Not affiliated with Unfolded Circle.

## Using a template

In the Remote Self-Control builder, open the **Page Editor** → **Import…**, choose a template file (from this catalog, or one someone sent you), check the device matches, and import. A backup of your remote is made first.

## What's in here

| Path | What |
|---|---|
| `templates/<name>/template.rsc-template.json` | the template |
| `templates/<name>/preview.png` | optional: a picture of its pages |
| `templates/<name>/README.md` | optional: what it's for, the devices it was made with |
| `index.json` | the list Remote Self-Control reads (built automatically, don't edit it) |
| `scripts/catalog.mjs` | checks the templates and builds `index.json` |

## Sharing your own

1. In the Page Editor, **Export…** your activity, some pages, or Smart Controls, with **"Include my device names" switched off**.
2. [Open a "Share a template" issue](../../issues/new?template=share-template.yml) and attach the file, or send a pull request adding `templates/<your-template-name>/` (lower-case letters, digits and `-`).

Every template is checked automatically: the right format, at most 8 MB, and nothing personal (device names, device ids, IP or MAC addresses, e-mail addresses, tokens or PINs). Please don't include pictures you may not share, such as app or channel logos: Remote Self-Control reuses pictures with the same name that are already on the importing remote.

## License

Templates are shared under [CC0 1.0](LICENSE): anyone may use, change and share them, with no conditions.
