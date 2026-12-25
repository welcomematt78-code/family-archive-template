/* npm run build [folder]  Seals a family folder into dist/, ready to publish. */
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { makeKey, seal, toBase64, tidyPassphrase, ITERATIONS } from "../src/lock.js";
import { ROOT, SAMPLE, TYPES, pickFolder, filesUsed, forVisitors, readFamily, readPassphrase, run, isMain } from "./family.mjs";

export const SITE_FILES = ["index.html", "style.css", "gate.js", "app.js", "lock.js", "lamp.svg", "_headers"];
const MOST_BYTES = 25 * 1024 * 1024;   // Cloudflare Pages refuses larger files

export async function build(folder, out = path.join(ROOT, "dist"), iterations = ITERATIONS) {
  const family = readFamily(folder), passphrase = readPassphrase(folder);
  if (tidyPassphrase(passphrase).length < 20)
    throw new Error("The passphrase is too short to protect a public website. Run: npm run passphrase");
  const samplePass = tidyPassphrase(fs.readFileSync(path.join(SAMPLE, "passphrase.txt"), "utf8"));
  if (path.resolve(folder) !== SAMPLE && tidyPassphrase(passphrase) === samplePass)
    throw new Error("That is the sample passphrase, which is public. Run: npm run passphrase");
  if (fs.existsSync(out) && fs.readdirSync(out).length && !fs.existsSync(path.join(out, "v", "manifest.json")))
    throw new Error(`${out} holds files this tool did not make, so it was left alone.`);

  /* A new salt and new random names every time: nothing outside hints at what changed. */
  const salt = new Uint8Array(randomBytes(16)), key = await makeKey(passphrase, salt, iterations);
  const newId = () => randomBytes(12).toString("hex"), sealed = new Map(), media = {};
  for (const file of filesUsed(family)) {
    const id = newId(), bytes = fs.readFileSync(path.join(folder, "media", file));
    if (bytes.length + 28 > MOST_BYTES) throw new Error(`"${file}" is over 25 MB. Please save a smaller copy.`);
    media[file] = { id, type: TYPES[path.extname(file).toLowerCase()] };
    sealed.set(id, await seal(key, bytes, id));
  }
  const data = newId();
  sealed.set(data, await seal(key, new TextEncoder().encode(JSON.stringify({ family: forVisitors(family), media })), data));
  const manifest = {
    format: 1, iterations, salt: toBase64(salt), data,
    check: toBase64(await seal(key, new TextEncoder().encode("open"), "check")),
  };

  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, "v"), { recursive: true });
  for (const file of SITE_FILES) fs.copyFileSync(path.join(ROOT, "src", file), path.join(out, file));
  for (const [id, bytes] of sealed) fs.writeFileSync(path.join(out, "v", `${id}.enc`), bytes);
  fs.writeFileSync(path.join(out, "v", "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  return { family, out, files: sealed.size };
}

if (isMain(import.meta.url)) run(async () => {
  const folder = pickFolder(process.argv[2]), { family, files } = await build(folder);
  const { check } = await import("./check.mjs");
  await check(folder);
  console.log(`Sealed "${family.title}": ${family.people.length} people, ${files} sealed files, checked and ready in dist/`);
  if (folder === SAMPLE) console.log("This is the made-up sample family. See docs/SETUP.md to add your own.");
});
