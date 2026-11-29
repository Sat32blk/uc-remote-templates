# Remote Self-Control templates

Ready-made activities, pages and Smart Controls for the **Unfolded Circle Remote 3 / Remote Two**, to import with [Remote Self-Control](https://github.com/Sat32blk/uc-remote-self-control).

A template never contains anyone's devices: every device is a **role** ("a TV", "a streamer", "a light") with the commands it's used for. When you import one, Remote Self-Control matches each role to one of your devices, shows what works the same (✓), what uses a close command instead (~) and what can't be done (✕, that button is left blank), and makes a **new** activity. Nothing you already have is changed.

> Not affiliated with Unfolded Circle.

## Using a template

In the Remote Self-Control builder, open the **Page Editor** → **Import…** → **Online: from the catalog**. Templates are grouped into **Entertainment activities** (they turn a group of devices on and off), **Device / special activities** (one device's controls, no power changes) and **Smart Controls**, each with pictures of its pages, a description, the devices it was made for and the sorts of devices it uses (filter by TV, receiver, streamer…). Each card shows how its devices fit yours. **Import…** checks the device matches and makes it. A file someone sent you goes through **Import…** → **Local: from a file**. A backup of your remote is made first.

## What's in here

| Path | What |
|---|---|
| `templates/<name>/template.rsc-template.json` | the template |
| `templates/<name>/page-1.png`… | pictures of its pages, drawn by Remote Self-Control when exporting (written automatically from the template) |
| `templates/<name>/preview.png` | optional: an extra picture |
| `templates/<name>/README.md` | optional: what it's for, the devices it was made with |
| `index.json` | the list Remote Self-Control reads (built automatically, don't edit it) |
| `scripts/catalog.mjs` | checks the templates and builds `index.json` |
| `scripts/check.mjs` | the checks every template must pass |
| `scripts/submission.mjs` | shared templates: checks the issue's file, adds it when approved |

## Sharing your own

1. In the Page Editor, **Export…** → **Online: share to the catalog**. Choose what to share, then add a description, the devices it was made for and any notes. Your device names are never included, and it's checked for anything personal before it goes anywhere.
2. **Download the file**, then **Open the share form on GitHub** (filled in for you; a free GitHub account is needed). Drag the file into "Template file", tick the sharing box and press Create.
3. The file is checked automatically: a comment says ✓ **checks passed** or what to change (edit the issue and it's checked again).
4. A maintainer reviews it and adds the **approved** label: it's added under `templates/`, the catalog is rebuilt, and the issue is closed. It's then in everyone's Import… › Online.

You can also open the [share form](../../issues/new?template=share-template.yml) yourself with a file from Export… › Local (exported with "Include my device names" switched off), or send a pull request adding `templates/<your-template-name>/`.

Every template is checked: the right format, at most 8 MB, a description, and nothing personal (device names, device ids, IP or MAC addresses, e-mail addresses, tokens or PINs). Please don't include pictures you may not share, such as app or channel logos: Remote Self-Control reuses pictures with the same name that are already on the importing remote.

### For maintainers: approving

Only people with write access can approve. Open the issue, look at the check comment and the template's pictures (download the file, or import it with Local: from a file), and add the label **approved**. To turn one down, close the issue with a comment. Labels used: `template` (set by the form), `checks passed`, `needs changes`, `approved`.

## License

Templates are shared under [CC0 1.0](LICENSE): anyone may use, change and share them, with no conditions.
