import { describe, expect, it } from 'vitest';
import { todayInVietnam } from './today.ts';

describe('todayInVietnam (K6)', () => {
  it('17:00 UTC đã sang ngày hôm sau theo giờ Việt Nam', () => {
    expect(todayInVietnam(new Date('2026-12-08T16:59:59Z'))).toBe('2026-12-08');
    expect(todayInVietnam(new Date('2026-12-08T17:00:00Z'))).toBe('2026-12-09');
  });

  it('qua năm', () => {
    expect(todayInVietnam(new Date('2026-12-31T18:00:00Z'))).toBe('2027-01-01');
  });

  it('định dạng YYYY-MM-DD', () => {
    expect(todayInVietnam()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
