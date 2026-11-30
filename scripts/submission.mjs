// A template shared through the "Share a template" issue form.
//   node scripts/submission.mjs check   on a new / edited issue: check the attached file, comment, label "checks passed" / "needs changes"
//   node scripts/submission.mjs add     when a maintainer labels it "approved": check again, add it under templates/<folder>/,
//                                       rebuild index.json and the page pictures (the workflow commits and pushes)
//   node scripts/submission.mjs done    after the push: comment and close the issue
// Runs in GitHub Actions: GITHUB_EVENT_PATH, GITHUB_REPOSITORY, GITHUB_TOKEN. The issue text is only ever read as data.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { checkText, typeOf, TYPE_NAME, MAX_BYTES } from "./check.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const mode = process.argv[2];
const ev = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
const issue = ev.issue, repo = process.env.GITHUB_REPOSITORY;
const MARK = "<!-- rsc-template-check -->";

async function api(method, p, body) {
  const r = await fetch(`https://api.github.com/repos/${repo}${p}`, { method, headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "rsc-templates" }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok && r.status !== 404) throw new Error(`GitHub ${method} ${p}: HTTP ${r.status} ${await r.text()}`);
  return r.status === 204 || r.status === 404 ? null : r.json();
}
/** One comment from this check, edited in place on later runs. */
async function say(text) {
  const all = (await api("GET", `/issues/${issue.number}/comments?per_page=100`)) || [];
  const mine = all.find((c) => c.user?.type === "Bot" && c.body?.includes(MARK));
  if (mine) await api("PATCH", `/issues/comments/${mine.id}`, { body: MARK + "\n" + text });
  else await api("POST", `/issues/${issue.number}/comments`, { body: MARK + "\n" + text });
}
async function label(add, remove) {
  if (add) await api("POST", `/issues/${issue.number}/labels`, { labels: [add] });
  for (const r of remove) await api("DELETE", `/issues/${issue.number}/labels/${encodeURIComponent(r)}`);
}
/** The form's fields: "### Label\n\nvalue" sections. */
function fields(body) {
  const out = {};
  for (const part of String(body || "").split(/^### /m).slice(1)) {
    const [head, ...rest] = part.split("\n");
    const v = rest.join("\n").trim();
    out[head.trim()] = v === "_No response_" ? "" : v;
  }
  return out;
}
/** The attached template: only files GitHub stored for this issue (github.com/user-attachments/files/…). */
async function attachment(body) {
  const urls = [...String(body || "").matchAll(/https:\/\/github\.com\/user-attachments\/files\/\d+\/[A-Za-z0-9._-]+\.(?:json|zip)\b/g)].map((m) => m[0]);
  if (!urls.length) return { err: "No template file is attached: drag the .rsc-template.json file (or a .zip of it) into \"Template file\" and save the issue." };
  const r = await fetch(urls[0], { redirect: "follow", headers: { "User-Agent": "rsc-templates" } });
  if (!r.ok) return { err: `The attached file can't be downloaded (HTTP ${r.status}).` };
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > MAX_BYTES + 1024 * 1024) return { err: "The attached file is over 8 MB." };
  if (!/\.zip$/.test(urls[0])) return { raw: buf.toString("utf8"), url: urls[0] };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rsc-zip-")), zip = path.join(dir, "t.zip");
  fs.writeFileSync(zip, buf);
  const names = execFileSync("unzip", ["-Z1", zip]).toString().split("\n").filter((n) => /\.json$/i.test(n) && !n.startsWith("__MACOSX"));
  if (names.length !== 1) return { err: "The .zip must hold exactly one .rsc-template.json file." };
  const raw = execFileSync("unzip", ["-p", zip, names[0]], { maxBuffer: MAX_BYTES + 1024 * 1024 }).toString("utf8");
  return { raw, url: urls[0] };
}
const slug = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50).replace(/-+$/, "") || "template";

const f = fields(issue.body);
const got = mode === "done" ? { raw: "{}" } : await attachment(issue.body);
// what the form says fills in what the file doesn't have (a file from Export… › Local has no description, for example)
if (!got.err && mode !== "done") {
  try {
    const t = JSON.parse(got.raw), form = { description: f["What it's for"], made_for: f["Made for"], notes: f["Notes"] };
    let changed = false;
    for (const [k, v] of Object.entries(form)) if (!String(t[k] || "").trim() && v && v.length <= 1000) { t[k] = v; changed = true; }
    if (changed) got.raw = JSON.stringify(t);
  } catch { /* checkText says it isn't JSON */ }
}
const res = got.err ? { errs: [got.err], t: null } : checkText(got.raw);
if (mode !== "done" && !res.errs.length && !/\[x\]/i.test(f["Sharing"] || "")) res.errs.push("Tick the sharing box (CC0) in the form.");

if (mode === "check") {
  if (res.errs.length) {
    await say(`### ✕ Needs changes\n\n${res.errs.map((e) => "- " + e).join("\n")}\n\nEdit the issue (attach a new file if needed) and it's checked again.`);
    await label("needs changes", ["checks passed"]);
  } else {
    const t = res.t;
    await say(`### ✓ Checks passed\n\n**${t.name}** · ${TYPE_NAME[typeOf(t)]} · ${(t.pages || []).length} page(s) · ${(t.roles || []).length} device role(s) · ${(t.smart?.buttons || []).length} Smart Control(s) · ${(t.previews || []).length} page picture(s)\n\nNothing personal found. A maintainer adds the **approved** label to put it in the catalog.`);
    await label("checks passed", ["needs changes"]);
  }
} else if (mode === "add") {
  // only someone who may change the catalog can approve (labels need triage rights, this checks write rights too)
  const who = ev.sender?.login;
  const perm = (await api("GET", `/collaborators/${encodeURIComponent(who)}/permission`))?.permission;
  if (!["admin", "maintain", "write"].includes(perm)) { await say(`@${who} can't approve templates (needs write access). Label removed.`); await label(null, ["approved"]); process.exit(0); }
  if (res.errs.length) { await say(`### ✕ Not added: it doesn't pass the checks\n\n${res.errs.map((e) => "- " + e).join("\n")}`); await label("needs changes", ["approved", "checks passed"]); process.exit(0); }
  const t = res.t;
  let folder = slug(t.name), n = 2;
  while (fs.existsSync(path.join(ROOT, "templates", folder))) folder = `${slug(t.name).slice(0, 46)}-${n++}`;
  const dir = path.join(ROOT, "templates", folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "template.rsc-template.json"), JSON.stringify(t, null, 1) + "\n");
  const md = [`# ${t.name}`, "", `**${TYPE_NAME[typeOf(t)]}**${t.from_model ? ` · made on a ${/ucr2/.test(t.from_model) ? "Remote Two" : "Remote 3"}` : ""}${t.made_with ? ` · ${t.made_with}` : ""}`, "", t.description || "",
    ...(t.made_for ? ["", `**Made for:** ${t.made_for}`] : []), ...(t.notes ? ["", "## Notes", "", t.notes] : []),
    "", `Shared by @${issue.user.login} in #${issue.number}, under CC0.`, ""].join("\n");
  fs.writeFileSync(path.join(dir, "README.md"), md);
  execFileSync(process.execPath, [path.join(ROOT, "scripts/catalog.mjs")], { stdio: "inherit" });
  fs.appendFileSync(process.env.GITHUB_OUTPUT || "/dev/null", `folder=${folder}\n`);
} else if (mode === "done") {
  // after the workflow pushed the commit
  const folder = String(process.env.FOLDER || "").replace(/[^a-z0-9-]/g, "");
  await say(`### ✓ Added to the catalog\n\nIt's in [templates/${folder}](https://github.com/${repo}/tree/main/templates/${folder}) and shows in Remote Self-Control under Import… › Online (↻ Reload). Thanks for sharing!`);
  await api("PATCH", `/issues/${issue.number}`, { state: "closed", state_reason: "completed" });
} else { console.error("usage: submission.mjs check|add"); process.exit(2); }
