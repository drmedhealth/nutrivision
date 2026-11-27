# Security Policy

## Supported versions

Only the latest `main` branch and the most recent release receive security fixes.

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private vulnerability reporting instead (**Security → Report a vulnerability**). We aim to acknowledge reports within 3 business days.

## How API keys are handled (BYOK)

NutriVision is a static, client-only app. There is **no NutriVision server**, so no key, photo or health record is ever sent to us.

1. **Entry.** You paste a key into the Settings drawer. It lives briefly in React state.
2. **Encryption at rest.** On save, the key is encrypted with **AES-GCM (256-bit)** and a fresh random 96-bit IV per encryption.
   - The encryption key is a **device key** generated with `crypto.subtle.generateKey(..., extractable: false)`. It is stored in **IndexedDB** as a `CryptoKey` object, and its raw bytes can never be exported by JavaScript.
   - Only `{ iv, ciphertext }` (base64) is written to `localStorage` under `nutrivision.secrets.v1`.
   - GCM authentication means tampered ciphertext fails to decrypt and is treated as "no key".
3. **Use.** The key is decrypted in memory just before a request and sent **only** to the provider's official API over HTTPS (or to your local Ollama). Anthropic calls use the official SDK with `dangerouslyAllowBrowser: true`, which is appropriate here because the key belongs to the person using the browser.
4. **Removal.** **Clear keys** deletes all ciphertext _and_ deletes the device key, so previously copied ciphertext becomes permanently undecryptable.

### Threat model

| Threat                                                           | Mitigated?                                                                                                                                                                                                                                              |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server breach or operator snooping                               | ✅ No server exists                                                                                                                                                                                                                                     |
| Key visible in plain text in storage, backups or synced profiles | ✅ Only ciphertext is stored; the device key is non-extractable                                                                                                                                                                                         |
| Shoulder-surfing in devtools                                     | ✅ Key is never stored or displayed in plain text after saving                                                                                                                                                                                          |
| XSS / malicious script in this origin                            | ⚠️ Not fully: a script running in the page could call the decrypt path. Mitigated by a strict CSP, no third-party scripts, and React escaping (the only `dangerouslySetInnerHTML` renders QR-code SVGs generated at build time from constant addresses) |
| Malicious browser extension or compromised device                | ❌ Out of scope                                                                                                                                                                                                                                         |

### Recommendations for users

- Create a **dedicated, spend-limited key** for NutriVision in your provider's console.
- Use **Clear keys** on shared devices.
- Prefer **Ollama** if you want zero third-party data flow.

## Health data

The meal log, favorites, water and weight logs, the latest plan and chat history are stored in IndexedDB, and the profile and settings in `localStorage`, on your device. Prompts include your profile and (for chat) today's log and recent messages, and are sent only to the provider you selected. Review that provider's data-retention policy.

- **Open Food Facts:** food search text and barcode numbers are sent to `world.openfoodfacts.org` only when you search or look one up. No profile or log data is included.
- **Backups:** Settings → Your data exports a JSON file with everything **except API keys** (enforced in code and by a unit test). Treat the file as health data.
- **Delete all my data** wipes IndexedDB (records and keystore), `localStorage`, Cache Storage and the service worker.
- **Service worker:** only same-origin GET requests without credentials are cached. Provider and Open Food Facts requests are cross-origin and are never intercepted or cached.

## Donation addresses

The official BTC and ETH addresses live in `src/lib/support.ts` and are pinned by a unit test. Only trust addresses shown on https://getnutrivision.com or in https://github.com/drmedhealth/nutrivision; forks may change them.
