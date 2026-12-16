// Seals and opens the text of a case with a password, with Web Crypto, which Node and browsers share: no dependency.
// PBKDF2 (SHA-256) turns the password into a key, slowly on purpose, and AES-256-GCM seals the text with it: without
// the password the file says nothing, and with another one it fails to open. The sealed file is public, so anyone can
// try passwords against it offline: a longer password takes longer to guess.
// Used by `npm run case:lock` (scripts/case-lock.mjs), the page (CaseLock.astro) and the tests.

export const ITERATIONS = 600_000;

/**
 * A sealed case: src/encrypted/<slug>.<lang>.json. Salt, IV and data in base64.
 * @typedef {{ kdf: string, iterations: number, salt: string, cipher: string, iv: string, minutes: number, data: string }} SealedCase
 */

/** @param {Uint8Array} bytes */
export function toBase64(bytes) {
  let text = '';
  // In parts: a call takes a limited number of arguments.
  for (let index = 0; index < bytes.length; index += 0x8000) text += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(text);
}

/** @param {string} text */
export const fromBase64 = (text) => Uint8Array.from(atob(text), (character) => character.charCodeAt(0));

/**
 * The same password however it was typed or pasted: one form for accents, no spaces around, single spaces inside.
 * @param {string} password
 */
export const normalizePassword = (password) => password.normalize('NFKC').replace(/\s+/g, ' ').trim();

/** @param {number} length */
export const randomBytes = (length) => crypto.getRandomValues(new Uint8Array(length));

/**
 * The 256-bit key of a password, for one salt.
 * @param {string} password
 * @param {Uint8Array} salt
 * @param {number} [iterations]
 */
export async function deriveKey(password, salt, iterations = ITERATIONS) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(normalizePassword(password)), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, material, 256));
}

/** @param {Uint8Array} bytes @param {CompressionStream | DecompressionStream} stream */
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

/** @param {Uint8Array} key @param {'encrypt' | 'decrypt'} use */
const aesKey = (key, use) => crypto.subtle.importKey('raw', key, 'AES-GCM', false, [use]);

/**
 * Seals a text with a key, under a new random IV.
 * @param {string} text
 * @param {Uint8Array} key
 * @param {Uint8Array} salt The one the key came from, so the file says how to get the key again.
 * @param {number} minutes The reading time of the whole case, which the page shows before it opens.
 * @returns {Promise<SealedCase>}
 */
export async function seal(text, key, salt, minutes) {
  const iv = randomBytes(12);
  const bytes = await through(new TextEncoder().encode(text), new CompressionStream('gzip'));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(key, 'encrypt'), bytes);
  return {
    kdf: 'PBKDF2-SHA-256',
    iterations: ITERATIONS,
    salt: toBase64(salt),
    cipher: 'AES-256-GCM, gzip inside',
    iv: toBase64(iv),
    minutes,
    data: toBase64(new Uint8Array(data)),
  };
}

/**
 * The text of a sealed file. Rejects with an OperationError if the key is another one or the file was changed.
 * @param {SealedCase} sealed
 * @param {Uint8Array} key
 */
export async function open(sealed, key) {
  const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(sealed.iv) }, await aesKey(key, 'decrypt'), fromBase64(sealed.data));
  return new TextDecoder().decode(await through(new Uint8Array(data), new DecompressionStream('gzip')));
}
