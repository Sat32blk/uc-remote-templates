// Checks every template in templates/ and writes index.json (the list the Remote Self-Control builder reads).
//   node scripts/catalog.mjs           check + write index.json
//   node scripts/catalog.mjs --check   check only (pull requests)
// A template lives in templates/<folder>/ : template.rsc-template.json, optional preview.png and README.md.
// The pictures of its pages (drawn by Remote Self-Control when exporting) are written next to it as
// page-1.png, page-2.png… so the catalog can show them without downloading the template.
// No dependencies: runs with plain Node 18+.
import fs from "node:fs";
import path from "node:path";

import { checkText, typeOf } from "./check.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIR = path.join(ROOT, "templates");
const MAX_PREVIEW = 1024 * 1024;
const checkOnly = process.argv.includes("--check");

function checkOne(folder) {
  const errs = [], dir = path.join(DIR, folder);
  if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(folder)) errs.push("folder name: lower-case letters, digits and - only");
  const file = path.join(dir, "template.rsc-template.json");
  if (!fs.existsSync(file)) return { errs: [...errs, "template.rsc-template.json is missing"] };
  const raw = fs.readFileSync(file, "utf8");
  const r = checkText(raw);
  errs.push(...r.errs);
  if (!r.t) return { errs };
  const t = r.t;
  const previews = Array.isArray(t.previews) ? t.previews : [];
  const preview = fs.existsSync(path.join(dir, "preview.png"));
  if (preview && fs.statSync(path.join(dir, "preview.png")).size > MAX_PREVIEW) errs.push("preview.png bigger than 1 MB");
  const items = (t.pages || []).reduce((n, p) => n + (p.items || []).length, 0);
  // the sorts of devices it uses (for sorting the catalog); activities and macros it starts aren't devices
  const devs = (t.roles || []).filter((r) => !["activity", "macro"].includes(r.kind));
  const type = typeOf(t);
  const entry = {
    id: folder, name: t.name, kind: t.kind, type, devices: [...new Set(devs.map((r) => r.cat || r.kind))].sort(), description: t.description || "", made_for: t.made_for || "", notes: t.notes || "", made_with: t.made_with || "", from_model: t.from_model || "", created: t.created || "",
    roles: (t.roles || []).map((r) => ({ kind: r.kind, cat: r.cat || null, driver: r.driver || null, uses: (r.uses || []).length })),
    pages: (t.pages || []).map((p) => p.name || ""), items, keys: (t.activity?.options?.button_mapping || []).filter((b) => b.short_press || b.long_press).length,
    pictures: Object.keys(t.pictures || {}).length, smart: (t.smart?.buttons || []).length, triggers: (t.smart?.triggers || []).length,
    file: `templates/${folder}/template.rsc-template.json`, preview: preview ? `templates/${folder}/preview.png` : null, bytes: raw.length,
    page_pictures: previews.map((_, i) => `templates/${folder}/page-${i + 1}.png`)
  };
  return { errs, entry, previews, dir };
}

const folders = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => fs.statSync(path.join(DIR, f)).isDirectory()).sort() : [];
let bad = 0;
const entries = [];
for (const f of folders) {
  const { errs, entry } = checkOne(f);
  if (errs.length) { bad++; console.log(`✕ ${f}\n  - ${errs.join("\n  - ")}`); }
  else {
    console.log(`✓ ${f}: ${entry.name} (${entry.type}, devices: ${entry.devices.join(", ") || "none"}, ${entry.items} button(s) / widget(s), ${entry.page_pictures.length} page picture(s))`);
    entries.push(entry);
    if (!checkOnly) {
      const { previews, dir } = checkOne(f);
      for (const old of fs.readdirSync(dir).filter((x) => /^page-\d+\.png$/.test(x))) fs.rmSync(path.join(dir, old));
      previews.forEach((b64, i) => fs.writeFileSync(path.join(dir, `page-${i + 1}.png`), Buffer.from(b64, "base64")));
    }
  }
}
if (bad) { console.log(`\n${bad} template(s) need fixing.`); process.exit(1); }
if (!checkOnly) {
  const order = { entertainment: 0, device: 1, smart: 2 };
  entries.sort((a, b) => order[a.type] - order[b.type] || a.name.localeCompare(b.name));
  const index = { format: "remote-self-control.catalog", version: 1, templates: entries };
  fs.writeFileSync(path.join(ROOT, "index.json"), JSON.stringify(index, null, 1) + "\n");
  console.log(`\nindex.json: ${entries.length} template(s).`);
}
