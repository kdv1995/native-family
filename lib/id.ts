// Lightweight UUIDv4 generator that does not rely on Web Crypto (works in bare RN runtimes).
export function generateId() {
  const bytes = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  // Set UUID version and variant bits.
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  const hex = bytes.map(toHex).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
