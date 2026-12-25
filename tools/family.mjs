/* Reads a family folder and explains anything wrong with it in plain words. */
import fs from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "..");
export const TYPES = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml",
};
export const SAMPLE = path.join(ROOT, "sample-family");

/* Your own family if there is one, otherwise the sample. */
export function pickFolder(name) {
  if (name) return path.resolve(name);
  const mine = path.join(ROOT, "my-family");
  return fs.existsSync(mine) ? mine : SAMPLE;
}

export function filesUsed(family) {
  const files = new Set();
  for (const p of family.people) {
    if (p.photo) files.add(p.photo);
    for (const m of p.media || []) files.add(m.file);
  }
  for (const s of family.stories || []) if (s.image) files.add(s.image);
  return [...files];
}

export function findProblems(family, hasFile = () => true) {
  const problems = [], say = words => problems.push(words);
  if (!family.title) say("The family needs a title.");
  if (!Array.isArray(family.people) || !family.people.length) return [...problems, "There are no people yet."];
  const ids = new Set(), lines = new Set((family.lines || []).map(l => l.id));
  for (const l of family.lines || [])
    if (!/^#[0-9a-f]{6}$/i.test(l.color || "")) say(`Family line "${l.id}" needs a color like #2b5fa6.`);
  for (const p of family.people) {
    if (!/^[a-z0-9-]+$/.test(p.id || "")) say(`"${p.name || p.id}" needs an id made of small letters, numbers and dashes.`);
    if (ids.has(p.id)) say(`Two people share the id "${p.id}".`);
    ids.add(p.id);
    if (!p.name) say(`"${p.id}" has no name.`);
  }
  if (!ids.has(family.start)) say(`"start" must be the id of someone in the list, not "${family.start}".`);
  for (const p of family.people) {
    for (const id of [...(p.parents || []), ...(p.partners || [])])
      if (!ids.has(id)) say(`${p.name} is linked to "${id}", who is not in the list.`);
    if (p.line && !lines.has(p.line)) say(`${p.name} is in the family line "${p.line}", which does not exist.`);
    if (p.living && p.died) say(`${p.name} is marked as living but has a death date.`);
    if (p.status && !["documented", "family story", "unconfirmed"].includes(p.status))
      say(`${p.name} has the status "${p.status}". Use documented, family story or unconfirmed.`);
    if (p.film && (!/^[\w-]{11}$/.test(p.film.youtube || "") || !p.film.title))
      say(`${p.name}'s film needs a title and an 11-character YouTube id.`);
  }
  for (const s of family.stories || [])
    for (const id of s.people || []) if (!ids.has(id)) say(`The story "${s.title}" mentions "${id}", who is not in the list.`);

  const byId = new Map(family.people.map(p => [p.id, p])), done = new Set();
  const climb = (id, trail) => {
    if (trail.includes(id)) { say(`${byId.get(id).name} is listed as their own ancestor.`); return; }
    if (done.has(id)) return;
    for (const parent of byId.get(id)?.parents || []) if (byId.has(parent)) climb(parent, [...trail, id]);
    done.add(id);
  };
  for (const id of byId.keys()) climb(id, []);

  for (const file of filesUsed(family)) {
    if (path.isAbsolute(file) || file.split(/[\\/]/).includes("..")) say(`"${file}" must be inside the media folder.`);
    else if (!TYPES[path.extname(file).toLowerCase()]) say(`"${file}" is not a picture type this site can show (jpg, png, webp, gif or svg).`);
    else if (!hasFile(file)) say(`"${file}" is not in the media folder.`);
  }
  return problems;
}

/* What visitors receive. Living people keep only their birth year. */
export function forVisitors(family) {
  const copy = structuredClone(family);
  if (copy.hideLivingBirthDates !== false)
    for (const p of copy.people)
      if (p.living && p.born?.date) p.born.date = /\d{4}/.exec(p.born.date)?.[0] || "";
  return copy;
}

export function readFamily(folder) {
  const file = path.join(folder, "family.json");
  if (!fs.existsSync(file)) throw new Error(`There is no family.json in ${folder}.`);
  let family;
  try { family = JSON.parse(fs.readFileSync(file, "utf8")); }
  catch (error) { throw new Error(`family.json has a typing mistake: ${error.message}`); }
  const problems = findProblems(family, f => fs.existsSync(path.join(folder, "media", f)));
  if (problems.length) throw new Error(`Please fix these in family.json:\n  - ${problems.join("\n  - ")}`);
  return family;
}

export function readPassphrase(folder) {
  const file = path.join(folder, "passphrase.txt");
  const value = process.env.FAMILY_PASSPHRASE || (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "");
  if (!value.trim()) throw new Error("There is no passphrase yet. Run: npm run passphrase");
  return value;
}

/* For commands: a readable message instead of a stack trace. */
export const run = job => job().catch(error => { console.error(`\n${error.message}\n`); process.exitCode = 1; });
export const isMain = url => !!process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.dirname + path.sep + path.basename(new URL(url).pathname);
