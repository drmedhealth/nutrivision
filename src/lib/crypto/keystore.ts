/**
 * Encrypted, browser-only storage for provider API keys.
 *
 * - A 256-bit AES-GCM "device key" is generated with Web Crypto as
 *   NON-EXTRACTABLE and persisted in IndexedDB (structured-clone of CryptoKey).
 *   Its raw bytes can never be read by JavaScript, including ours.
 * - Each API key is encrypted with a fresh 96-bit IV and stored as base64 in
 *   localStorage. Ciphertext alone is useless without the device key.
 *
 * Threat model: this protects against casual disclosure (shoulder-surfing
 * devtools, synced/backed-up localStorage, copied profiles). It does NOT protect
 * against malicious script running in this origin (XSS) or someone with full
 * access to the unlocked device. Keys never leave the browser except in direct
 * HTTPS requests to the selected provider.
 */
import { base64ToBytes, bytesToBase64 } from "@/lib/utils/base64";

const DB_NAME = "nutrivision-keystore";
const STORE = "keys";
const DEVICE_KEY_ID = "device-key-v1";
export const SECRETS_STORAGE_KEY = "nutrivision.secrets.v1";

interface EncryptedRecord {
  iv: string;
  ct: string;
}
type SecretsBlob = Record<string, EncryptedRecord>;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB unavailable"));
  });
}

function idbRequest<T>(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  run: (s: IDBObjectStore) => IDBRequest,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = run(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB request failed"));
  });
}

let deviceKeyPromise: Promise<CryptoKey> | null = null;

async function loadOrCreateDeviceKey(): Promise<CryptoKey> {
  const db = await openDb();
  try {
    const existing = await idbRequest<CryptoKey | undefined>(db, "readonly", (s) =>
      s.get(DEVICE_KEY_ID),
    );
    if (existing) return existing;
    const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
      "encrypt",
      "decrypt",
    ]);
    await idbRequest(db, "readwrite", (s) => s.put(key, DEVICE_KEY_ID));
    return key;
  } finally {
    db.close();
  }
}

function getDeviceKey(): Promise<CryptoKey> {
  deviceKeyPromise ??= loadOrCreateDeviceKey().catch((err: unknown) => {
    deviceKeyPromise = null;
    throw err;
  });
  return deviceKeyPromise;
}

function readBlob(): SecretsBlob {
  try {
    const raw = localStorage.getItem(SECRETS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as SecretsBlob) : {};
  } catch {
    return {};
  }
}

function writeBlob(blob: SecretsBlob) {
  localStorage.setItem(SECRETS_STORAGE_KEY, JSON.stringify(blob));
}

export async function encryptString(plain: string): Promise<EncryptedRecord> {
  const key = await getDeviceKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(plain),
  );
  return { iv: bytesToBase64(iv), ct: bytesToBase64(new Uint8Array(ct)) };
}

export async function decryptString(record: EncryptedRecord): Promise<string> {
  const key = await getDeviceKey();
  const pt = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64ToBytes(record.iv) },
    key,
    base64ToBytes(record.ct),
  );
  return new TextDecoder().decode(pt);
}

export async function saveSecret(id: string, value: string): Promise<void> {
  const blob = readBlob();
  if (value.trim() === "") {
    delete blob[id];
  } else {
    blob[id] = await encryptString(value.trim());
  }
  writeBlob(blob);
}

/** Returns the decrypted secret, or null if missing/undecryptable (e.g. device key was cleared). */
export async function loadSecret(id: string): Promise<string | null> {
  const record = readBlob()[id];
  if (!record) return null;
  try {
    return await decryptString(record);
  } catch {
    return null;
  }
}

export function hasSecret(id: string): boolean {
  return Boolean(readBlob()[id]);
}

/** Remove all stored ciphertext AND rotate the device key. */
export async function clearAllSecrets(): Promise<void> {
  localStorage.removeItem(SECRETS_STORAGE_KEY);
  deviceKeyPromise = null;
  const db = await openDb();
  try {
    await idbRequest(db, "readwrite", (s) => s.delete(DEVICE_KEY_ID));
  } finally {
    db.close();
  }
}

/** Test-only: forget the cached key handle. */
export function __resetKeystoreCache() {
  deviceKeyPromise = null;
}
