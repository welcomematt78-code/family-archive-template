import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { makeKey, seal, unseal, fromBase64, tidyPassphrase } from "../src/lock.js";
import { niceDate, ancestorWord } from "../src/app.js";
import { SAMPLE, findProblems, forVisitors, readFamily } from "../tools/family.mjs";
import { build } from "../tools/build.mjs";
import { check } from "../tools/check.mjs";
import { WORDS, makePassphrase } from "../tools/passphrase.mjs";

const FAST = 1000, salt = new Uint8Array(16), bytes = new TextEncoder().encode("a letter");
const temp = t => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "archive-")); t.after(() => fs.rmSync(d, { recursive: true })); return d; };
const copySample = (dir, pass = makePassphrase()) => {
  const folder = path.join(dir, "family");
  fs.cpSync(SAMPLE, folder, { recursive: true });
  fs.writeFileSync(path.join(folder, "passphrase.txt"), pass);
  return folder;
};
const small = () => ({ title: "T", start: "a", people: [{ id: "a", name: "A", parents: ["b"] }, { id: "b", name: "B" }] });

test("the lock opens only with the right passphrase, name and bytes", async () => {
  const key = await makeKey("seven otters", salt, FAST), sealed = await seal(key, bytes, "one");
  assert.deepEqual(await unseal(key, sealed, "one"), bytes);
  await assert.rejects(unseal(await makeKey("six otters", salt, FAST), sealed, "one"));
  await assert.rejects(unseal(key, sealed, "two"));
  const changed = sealed.slice(); changed[20] ^= 1;
  await assert.rejects(unseal(key, changed, "one"));
});

test("sealing the same file twice looks different", async () => {
  const key = await makeKey("seven otters", salt, FAST);
  assert.notDeepEqual(await seal(key, bytes, "one"), await seal(key, bytes, "one"));
});

test("capitals and stray spaces do not matter", () => assert.equal(tidyPassphrase("  Paper\n LANTERN "), "paper lantern"));

test("generated passphrases are long and the word list has no repeats", () => {
  assert.ok(WORDS.length >= 256);
  assert.equal(new Set(WORDS).size, WORDS.length);
  assert.equal(makePassphrase().split(" ").length, 8);
});

test("the sample family is valid", () => assert.ok(readFamily(SAMPLE).people.length > 10));

test("mistakes are explained", () => {
  const expect = (change, words) => { const f = small(); change(f); assert.match(findProblems(f, () => false).join("\n"), words); };
  assert.deepEqual(findProblems(small()), []);
  expect(f => { f.start = "x"; }, /"start" must be/);
  expect(f => { f.people[0].parents = ["x"]; }, /not in the list/);
  expect(f => { f.people[1].parents = ["a"]; }, /own ancestor/);
  expect(f => { f.people[1].id = "a"; }, /share the id/);
  expect(f => { f.people[0].photo = "../secret.jpg"; }, /inside the media folder/);
  expect(f => { f.people[0].photo = "gone.jpg"; }, /not in the media folder/);
  expect(f => { f.people[0].photo = "notes.txt"; }, /not a picture type/);
  expect(f => { f.people[0].film = { youtube: "\"><script>", title: "x" }; }, /YouTube id/);
});

test("living people keep only a birth year unless you say otherwise", () => {
  const f = small(); Object.assign(f.people[0], { living: true, born: { date: "1990-04-05" } });
  assert.equal(forVisitors(f).people[0].born.date, "1990");
  assert.equal(f.people[0].born.date, "1990-04-05");
  f.hideLivingBirthDates = false;
  assert.equal(forVisitors(f).people[0].born.date, "1990-04-05");
});

test("a build hides every name and passes its own check", async t => {
  const dir = temp(t), out = path.join(dir, "dist"), folder = copySample(dir);
  await build(folder, out, FAST);
  assert.ok(await check(folder, out) > 10);
  const everything = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
    .map(f => f.name + fs.readFileSync(path.join(f.parentPath, f.name), "latin1")).join("\n");
  for (const p of readFamily(folder).people) assert.ok(!everything.includes(p.name), p.name);
  assert.ok(!everything.includes(fs.readFileSync(path.join(folder, "passphrase.txt"), "utf8")));
});

test("the check stops a stray file and a damaged one", async t => {
  const dir = temp(t), out = path.join(dir, "dist"), folder = copySample(dir);
  await build(folder, out, FAST);
  fs.writeFileSync(path.join(out, "notes.txt"), "x");
  await assert.rejects(check(folder, out), /notes\.txt should not be there/);
  fs.rmSync(path.join(out, "notes.txt"));
  const { data, salt: s } = JSON.parse(fs.readFileSync(path.join(out, "v/manifest.json")));
  assert.equal(fromBase64(s).length, 16);
  fs.appendFileSync(path.join(out, `v/${data}.enc`), "x");
  await assert.rejects(check(folder, out), /does not open/);
});

test("weak and public passphrases are refused", async t => {
  const dir = temp(t), out = path.join(dir, "dist");
  await assert.rejects(build(copySample(dir, "short"), out, FAST), /too short/);
  await assert.rejects(build(copySample(dir, fs.readFileSync(path.join(SAMPLE, "passphrase.txt"), "utf8")), out, FAST), /sample passphrase/);
});

test("a folder with someone else's files is left alone", async t => {
  const dir = temp(t), out = path.join(dir, "photos"); fs.mkdirSync(out); fs.writeFileSync(path.join(out, "a.txt"), "keep");
  await assert.rejects(build(copySample(dir), out, FAST), /left alone/);
  assert.equal(fs.readFileSync(path.join(out, "a.txt"), "utf8"), "keep");
});

test("dates and relationships read naturally", () => {
  assert.equal(niceDate("1943-11-08"), "November 8, 1943");
  assert.equal(niceDate("about 1888"), "about 1888");
  assert.deepEqual([1, 2, 3, 4].map(ancestorWord), ["parent", "grandparent", "great-grandparent", "great-great-grandparent"]);
});
