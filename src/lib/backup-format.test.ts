import { describe, expect, it } from 'vitest';
import { formatDateTime, formatMegabytes } from './backup-format';

describe('chữ hiển thị của phần sao lưu', () => {
  it('ngày giờ theo giờ thiết bị; năm lạ trong file không làm lỗi', () => {
    expect(formatDateTime(new Date(2027, 0, 2, 3, 4).toISOString())).toBe('02/01/2027 03:04');
    expect(formatDateTime('+012026-01-01T00:00:00.000Z')).toBe('+012026-01-01T00:00:00.000Z');
  });
  it.each([
    [0, '0,1'],
    [1024 * 1024, '1'],
    [12.34 * 1024 * 1024, '12,3'],
  ])('%i byte: %s MB', (bytes, text) => expect(formatMegabytes(bytes)).toBe(text));
});
