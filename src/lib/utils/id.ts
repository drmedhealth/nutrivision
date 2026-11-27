/** RFC 4122 v4 id from Web Crypto. */
export function createId(): string {
  return crypto.randomUUID();
}
