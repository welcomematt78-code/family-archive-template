/* Asks for the passphrase, opens the sealed data and hands it to the site.
   Nothing in this file knows anything about the family.                   */
import { makeKey, unseal, fromBase64 } from "./lock.js";
import { startArchive } from "./app.js";

const $ = selector => document.querySelector(selector);
const form = $("#gate-form"), field = $("#passphrase"), button = $("#open"), message = $("#gate-message");

const say = (words, isError = false) => {
  message.textContent = words;
  message.classList.toggle("error", isError);
};

async function download(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) throw new Error("missing file");
  return response;
}

/* Opens photos and papers one at a time, only when the page needs them. */
function mediaOpener(key, media) {
  const opened = new Map();
  return file => {
    const item = media[file];
    if (!item) return Promise.reject(new Error("unknown file"));
    if (!opened.has(file)) {
      const job = download(`v/${item.id}.enc`)
        .then(r => r.arrayBuffer())
        .then(bytes => unseal(key, bytes, item.id))
        .then(bytes => URL.createObjectURL(new Blob([bytes], { type: item.type })));
      job.catch(() => opened.delete(file));
      opened.set(file, job);
    }
    return opened.get(file);
  };
}

async function open(passphrase) {
  field.disabled = button.disabled = true;
  try {
    say("Checking the passphrase…");
    const manifest = await (await download("v/manifest.json", { cache: "no-store" })).json();
    const key = await makeKey(passphrase, fromBase64(manifest.salt), manifest.iterations);
    try {
      await unseal(key, fromBase64(manifest.check), "check");
    } catch {
      say("That passphrase doesn’t open this archive. Check the spelling and try again.", true);
      return;
    }
    say("Opening the archive…");
    const sealed = await (await download(`v/${manifest.data}.enc`, { cache: "no-store" })).arrayBuffer();
    const { family, media } = JSON.parse(new TextDecoder().decode(await unseal(key, sealed, manifest.data)));
    startArchive(family, mediaOpener(key, media));
    field.value = "";
    $("#gate").remove();
  } catch {
    say("The archive couldn’t be loaded. Check your connection and reload the page.", true);
  } finally {
    field.disabled = button.disabled = false;
    if (field.isConnected) field.select();
  }
}

if (!globalThis.crypto?.subtle) {
  say("This page needs a secure (https) address to open the archive.", true);
  button.disabled = true;
} else {
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (field.value.trim()) open(field.value);
  });
}
