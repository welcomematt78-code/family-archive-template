/* npm run check [folder]  Proves dist/ is safe to publish: nothing in it is
   readable except the site's own files, and every sealed file opens.       */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { makeKey, unseal, fromBase64 } from "../src/lock.js";
import { ROOT, SAMPLE, pickFolder, readPassphrase, run, isMain } from "./family.mjs";
import { SITE_FILES } from "./build.mjs";

export async function check(folder, out = path.join(ROOT, "dist")) {
  const stop = words => { throw new Error(`Do not publish yet. ${words}`); };
  if (!fs.existsSync(path.join(out, "v", "manifest.json"))) stop("Run npm run build first.");
  const manifest = JSON.parse(fs.readFileSync(path.join(out, "v", "manifest.json"), "utf8"));
  if (Object.keys(manifest).sort().join() !== "check,data,format,iterations,salt") stop("The manifest holds something unexpected.");

  const key = await makeKey(readPassphrase(folder), fromBase64(manifest.salt), manifest.iterations);
  const files = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => !f.isDirectory())
    .map(f => path.relative(out, path.join(f.parentPath, f.name)).split(path.sep).join("/"));
  let opened = 0;
  for (const file of files) {
    const bytes = fs.readFileSync(path.join(out, file)), id = /^v\/([0-9a-f]{24})\.enc$/.exec(file)?.[1];
    if (id) {
      await unseal(key, bytes, id).catch(() => stop(`${file} does not open with this passphrase.`));
      opened++;
    } else if (SITE_FILES.includes(file)) {
      if (!bytes.equals(fs.readFileSync(path.join(ROOT, "src", file)))) stop(`${file} differs from src/${file}.`);
    } else if (file !== "v/manifest.json") stop(`${file} should not be there.`);
  }
  const { family, media } = JSON.parse(new TextDecoder().decode(
    await unseal(key, fs.readFileSync(path.join(out, "v", `${manifest.data}.enc`)), manifest.data)));
  for (const [file, { id }] of Object.entries(media)) if (!files.includes(`v/${id}.enc`)) stop(`The sealed copy of ${file} is missing.`);

  /* Someone may have typed a real name into the site's own files. */
  const names = family.people.map(p => p.name).filter(n => n.includes(" ")).concat(family.title);
  for (const file of SITE_FILES) {
    const words = fs.readFileSync(path.join(ROOT, "src", file), "utf8").toLowerCase();
    const found = names.find(n => words.includes(n.toLowerCase()));
    if (found) stop(`src/${file} contains "${found}" where anyone could read it.`);
  }

  /* A private folder must never be tracked by git. */
  if (path.resolve(folder) !== SAMPLE) {
    let tracked = "";
    try { tracked = execFileSync("git", ["ls-files", "--", folder], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); }
    catch { /* no git here, so nothing is tracked */ }
    if (tracked) stop("Your family folder has been added to git. Remove it from the project's history before sharing the project.");
  }
  return opened;
}

if (isMain(import.meta.url)) run(async () =>
  console.log(`dist/ is safe to publish: ${await check(pickFolder(process.argv[2]))} sealed files opened, nothing private is readable.`));
