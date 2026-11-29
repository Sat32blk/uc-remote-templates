# Remote Self-Control templates

Ready-made activities, pages and Smart Controls for the **Unfolded Circle Remote 3 / Remote Two**, to import with [Remote Self-Control](https://github.com/Sat32blk/uc-remote-self-control).

A template never contains anyone's devices: every device is a **role** ("a TV", "a streamer", "a light") with the commands it's used for. When you import one, Remote Self-Control matches each role to one of your devices, shows what works the same (✓), what uses a close command instead (~) and what can't be done (✕, that button is left blank), and makes a **new** activity. Nothing you already have is changed.

> Not affiliated with Unfolded Circle.

## Using a template

In the Remote Self-Control builder, open the **Page Editor** → **Templates…** to browse this catalog: templates are grouped into **Entertainment activities** (they turn a group of devices on and off), **Device / special activities** (one device's controls, no power changes) and **Smart Controls**, each with pictures of its pages, a description and the sorts of devices it uses (filter by TV, receiver, streamer…). Each card shows how its devices fit yours. **Import…** checks the device matches and makes it. A file someone sent you goes through **Import…** instead. A backup of your remote is made first.

While this catalog is private, Remote Self-Control needs a read-only GitHub token to read it (Templates… → "Set a read-only GitHub token"; a fine-grained token for this repository only, Contents: Read-only).

## What's in here

| Path | What |
|---|---|
| `templates/<name>/template.rsc-template.json` | the template |
| `templates/<name>/page-1.png`… | pictures of its pages, drawn by Remote Self-Control when exporting (written automatically from the template) |
| `templates/<name>/preview.png` | optional: an extra picture |
| `templates/<name>/README.md` | optional: what it's for, the devices it was made with |
| `index.json` | the list Remote Self-Control reads (built automatically, don't edit it) |
| `scripts/catalog.mjs` | checks the templates and builds `index.json` |

## Sharing your own

1. In the Page Editor, **Export…** your activity, some pages, or Smart Controls, with **"Include my device names" switched off** (then the page pictures show "TV", "Streamer"… instead of your names). Choose Entertainment or Device / special, and write a short description: what it's for and which kinds of devices it needs (required).
2. [Open a "Share a template" issue](../../issues/new?template=share-template.yml) and attach the file, or send a pull request adding `templates/<your-template-name>/` (lower-case letters, digits and `-`).

Every template is checked automatically: the right format, at most 8 MB, and nothing personal (device names, device ids, IP or MAC addresses, e-mail addresses, tokens or PINs). Please don't include pictures you may not share, such as app or channel logos: Remote Self-Control reuses pictures with the same name that are already on the importing remote.

## License

Templates are shared under [CC0 1.0](LICENSE): anyone may use, change and share them, with no conditions.
