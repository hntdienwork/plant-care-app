import { describe, expect, it, vi } from 'vitest';
import { createUuidGenerator, type CryptoLike } from './ids';

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('bộ tạo UUID (K3)', () => {
  it('có crypto.randomUUID thì dùng nó', () => {
    const randomUUID = vi.fn(() => '3F1C2A4E-8B7D-4C1E-9A2B-0D4E5F6A7B8C');
    const crypto: CryptoLike = {
      randomUUID,
      getRandomValues: (a) => globalThis.crypto.getRandomValues(a),
    };
    expect(createUuidGenerator(crypto)()).toBe('3f1c2a4e-8b7d-4c1e-9a2b-0d4e5f6a7b8c');
    expect(randomUUID).toHaveBeenCalledTimes(1);
  });

  it('không có crypto.randomUUID (không phải secure context) vẫn ra UUID v4 hợp lệ, không trùng', () => {
    const crypto: CryptoLike = { getRandomValues: (a) => globalThis.crypto.getRandomValues(a) };
    const next = createUuidGenerator(crypto);
    const ids = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      const id = next();
      expect(id).toMatch(UUID_V4_RE);
      ids.add(id);
    }
    expect(ids.size).toBe(1000);
  });

  it('đường dự phòng đặt đúng bit version/variant kể cả khi byte ngẫu nhiên toàn 0 hoặc toàn 1', () => {
    for (const fill of [0x00, 0xff]) {
      const crypto: CryptoLike = { getRandomValues: (a) => a.fill(fill) };
      expect(createUuidGenerator(crypto)()).toMatch(UUID_V4_RE);
    }
  });

  it('mặc định dùng globalThis.crypto', () => {
    expect(createUuidGenerator()()).toMatch(UUID_V4_RE);
  });
});
