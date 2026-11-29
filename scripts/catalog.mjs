// Checks every template in templates/ and writes index.json (the list the Remote Self-Control builder reads).
//   node scripts/catalog.mjs           check + write index.json
//   node scripts/catalog.mjs --check   check only (pull requests)
// A template lives in templates/<folder>/ : template.rsc-template.json, optional preview.png and README.md.
// The pictures of its pages (drawn by Remote Self-Control when exporting) are written next to it as
// page-1.png, page-2.png… so the catalog can show them without downloading the template.
// No dependencies: runs with plain Node 18+.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIR = path.join(ROOT, "templates");
const FORMAT = "remote-self-control.template", VERSION = 1;
const MAX_BYTES = 8 * 1024 * 1024, MAX_PREVIEW = 1024 * 1024;
const checkOnly = process.argv.includes("--check");

// Things that would identify someone's remote or home: they must never be in a shared template.
const PERSONAL = [
  [/\b(?:\d{1,3}\.){3}\d{1,3}\b/, "an IP address"],
  [/\b(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b/, "a MAC address"],
  [/\b[0-9A-F]{12}\b/, "a device serial / MAC"],
  [/[a-z0-9_-]+\.main\.[A-Za-z0-9_.:-]+/, "a device id from a remote (devices must be roles like @r1)"],
  [/\buuid:[0-9a-f-]{8,}/i, "a device uuid"],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, "an e-mail address"],
  [/(api[_-]?key|token|password|passwd|secret|pin)"\s*:/i, "a key, token, password or PIN field"],
  [/X-Plex-Token|plex_token/i, "a Plex token"]
];

function checkOne(folder) {
  const errs = [], dir = path.join(DIR, folder);
  if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(folder)) errs.push("folder name: lower-case letters, digits and - only");
  const file = path.join(dir, "template.rsc-template.json");
  if (!fs.existsSync(file)) return { errs: [...errs, "template.rsc-template.json is missing"] };
  const raw = fs.readFileSync(file, "utf8");
  if (raw.length > MAX_BYTES) errs.push(`too big (${Math.round(raw.length / 1024)} KB, at most 8 MB)`);
  let t;
  try { t = JSON.parse(raw); } catch (e) { return { errs: [...errs, "not valid JSON: " + e.message] }; }
  if (t.format !== FORMAT) errs.push(`format must be "${FORMAT}"`);
  if (typeof t.version !== "number" || t.version > VERSION) errs.push(`template version ${t.version} is newer than this catalog knows (${VERSION})`);
  if (!["activity", "pages", "smart"].includes(t.kind)) errs.push("kind must be activity, pages or smart");
  if (!t.name || String(t.name).length > 60) errs.push("name required (up to 60 characters)");
  if (!Array.isArray(t.roles)) errs.push("roles must be a list");
  for (const r of t.roles || []) if (r.hint) errs.push(`role ${r.id} still has a device name ("${r.hint}"): export with "Include my device names" switched off`);
  // personal details anywhere except inside the pictures
  const text = JSON.stringify({ ...t, pictures: Object.keys(t.pictures || {}), previews: [] });
  if (!t.description || String(t.description).trim().length < 10) errs.push("add a description (what it's for, which kinds of devices)");
  if (t.type && !["entertainment", "device", "smart"].includes(t.type)) errs.push("type must be entertainment, device or smart");
  const previews = Array.isArray(t.previews) ? t.previews : [];
  for (const [i, b64] of previews.entries()) { const buf = Buffer.from(String(b64), "base64"); if (buf.length > 512 * 1024 || buf.readUInt32BE(0) !== 0x89504e47) { errs.push(`page picture ${i + 1}: not a PNG (or over 512 KB)`); break; } }
  for (const [re, what] of PERSONAL) {
    const all = text.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g")) || [];
    const hit = all.find((m) => !m.startsWith("self_control.main.")); // Remote Self-Control's own entities are the same everywhere
    if (hit) errs.push(`contains ${what}: "${hit.slice(0, 40)}"`);
  }
  const preview = fs.existsSync(path.join(dir, "preview.png"));
  if (preview && fs.statSync(path.join(dir, "preview.png")).size > MAX_PREVIEW) errs.push("preview.png bigger than 1 MB");
  const items = (t.pages || []).reduce((n, p) => n + (p.items || []).length, 0);
  // the sorts of devices it uses (for sorting the catalog); activities and macros it starts aren't devices
  const devs = (t.roles || []).filter((r) => !["activity", "macro"].includes(r.kind));
  const type = t.type || (t.kind === "smart" ? "smart" : (t.activity?.options?.sequences?.on || []).some((x) => /\.on$|POWER_ON/i.test(x.command?.cmd_id || "")) ? "entertainment" : "device");
  const entry = {
    id: folder, name: t.name, kind: t.kind, type, devices: [...new Set(devs.map((r) => r.cat || r.kind))].sort(), description: t.description || "", made_with: t.made_with || "", from_model: t.from_model || "", created: t.created || "",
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
