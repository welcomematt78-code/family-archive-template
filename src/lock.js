/* The lock. The same file runs in the browser and in the build tools.

   passphrase --PBKDF2-SHA-256--> AES-256-GCM key
   sealed file = iv (12 bytes) | ciphertext | tag (16 bytes)

   Every sealed file is tied to its own name, so one sealed file cannot be
   swapped for another without the lock noticing.                          */

export const ITERATIONS = 2_000_000;
const text = new TextEncoder();

/* Capitals and extra spaces do not matter, so a phone cannot trip people up. */
export const tidyPassphrase = value =>
  String(value).normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();

export const toBase64 = bytes => btoa(String.fromCharCode(...bytes));
export const fromBase64 = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));

export async function makeKey(passphrase, salt, iterations = ITERATIONS) {
  const material = await crypto.subtle.importKey(
    "raw", text.encode(tidyPassphrase(passphrase)), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function seal(key, bytes, name) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: text.encode(name) }, key, bytes));
  const out = new Uint8Array(12 + body.length);
  out.set(iv);
  out.set(body, 12);
  return out;
}

/* Throws when the key, the name or a single byte is wrong. */
export async function unseal(key, sealed, name) {
  const bytes = new Uint8Array(sealed);
  return new Uint8Array(await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes.subarray(0, 12), additionalData: text.encode(name) },
    key, bytes.subarray(12)));
}
