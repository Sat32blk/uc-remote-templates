// The checks every template must pass (used by catalog.mjs for the catalog and by submission.mjs for shared ones).
// No dependencies: plain Node 18+.
export const FORMAT = "remote-self-control.template", VERSION = 1;
export const MAX_BYTES = 8 * 1024 * 1024, MAX_PICTURE = 512 * 1024;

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

/** Checks a template file's text: { errs: [...], t } (t is null when it isn't JSON). */
export function checkText(raw) {
  const errs = [];
  if (raw.length > MAX_BYTES) errs.push(`too big (${Math.round(raw.length / 1024)} KB, at most 8 MB)`);
  let t;
  try { t = JSON.parse(raw); } catch (e) { return { errs: [...errs, "not valid JSON: " + e.message], t: null }; }
  if (!t || typeof t !== "object") return { errs: [...errs, "not a template"], t: null };
  if (t.format !== FORMAT) errs.push(`format must be "${FORMAT}" (is it a Remote Self-Control template?)`);
  if (typeof t.version !== "number" || t.version > VERSION) errs.push(`template version ${t.version} is newer than this catalog knows (${VERSION})`);
  if (!["activity", "pages", "smart"].includes(t.kind)) errs.push("kind must be activity, pages or smart");
  if (!t.name || String(t.name).length > 60) errs.push("name required (up to 60 characters)");
  if (!Array.isArray(t.roles)) errs.push("roles must be a list");
  for (const r of t.roles || []) if (r.hint) { errs.push(`role ${r.id} still has a device name ("${r.hint}"): export with "Include my device names" switched off`); break; }
  if (!t.description || String(t.description).trim().length < 10) errs.push("add a description (what it's for, which kinds of devices)");
  if (t.type && !["entertainment", "device", "smart"].includes(t.type)) errs.push("type must be entertainment, device or smart");
  for (const k of ["made_for", "notes"]) if (t[k] !== undefined && (typeof t[k] !== "string" || t[k].length > 1000)) errs.push(`${k}: text up to 1000 characters`);
  const previews = Array.isArray(t.previews) ? t.previews : [];
  for (const [i, b64] of previews.entries()) { const buf = Buffer.from(String(b64), "base64"); if (buf.length < 8 || buf.length > MAX_PICTURE || buf.readUInt32BE(0) !== 0x89504e47) { errs.push(`page picture ${i + 1}: not a PNG (or over 512 KB)`); break; } }
  // personal details anywhere except inside the pictures
  const text = JSON.stringify({ ...t, pictures: Object.keys(t.pictures || {}), previews: [] });
  for (const [re, what] of PERSONAL) {
    const all = text.match(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g")) || [];
    const hit = all.find((m) => !m.startsWith("self_control.main.")); // Remote Self-Control's own entities are the same everywhere
    if (hit) errs.push(`contains ${what}: "${hit.slice(0, 40)}"`);
  }
  return { errs, t };
}

/** entertainment / device / smart */
export const typeOf = (t) => t.type || (t.kind === "smart" ? "smart" : (t.activity?.options?.sequences?.on || []).some((x) => /\.on$|POWER_ON/i.test(x.command?.cmd_id || "")) ? "entertainment" : "device");
export const TYPE_NAME = { entertainment: "Entertainment activity", device: "Device / special activity", smart: "Smart Controls" };
