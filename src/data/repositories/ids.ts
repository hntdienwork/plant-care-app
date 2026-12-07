import type { Uuid } from './types';

/** Phần của Web Crypto mà bộ tạo id cần. `randomUUID` chỉ có trong secure context. */
export interface CryptoLike {
  randomUUID?: () => string;
  getRandomValues(array: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer>;
}

/** Tạo UUID v4 từ 16 byte ngẫu nhiên (đường dự phòng khi không có `randomUUID`). */
export function uuidV4FromRandomBytes(crypto: CryptoLike): Uuid {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40; // version 4
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80; // variant 10xx
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Bộ tạo UUID v4 chữ thường (K3): dùng `crypto.randomUUID()` nếu có (secure context),
 * nếu không thì tự tạo từ `crypto.getRandomValues()` (vd mở app qua http://<IP-LAN>).
 */
export function createUuidGenerator(crypto: CryptoLike = globalThis.crypto): () => Uuid {
  if (typeof crypto.randomUUID === 'function') {
    return () => crypto.randomUUID!().toLowerCase();
  }
  return () => uuidV4FromRandomBytes(crypto);
}
