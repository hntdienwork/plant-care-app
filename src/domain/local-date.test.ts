import { describe, expect, it } from 'vitest';
import {
  addDays,
  compareLocalDates,
  diffDays,
  formatDisplayDate,
  isValidLocalDate,
  localDateFromParts,
  minLocalDate,
} from './local-date';

describe('local-date (FR-1, RR3)', () => {
  it('isValidLocalDate: chỉ nhận ngày có thật dạng YYYY-MM-DD', () => {
    for (const ok of ['2026-12-16', '2024-02-29', '2000-02-29', '1999-12-31']) {
      expect(isValidLocalDate(ok), ok).toBe(true);
    }
    for (const bad of [
      '',
      '2026-02-29',
      '1900-02-29',
      '2026-13-01',
      '2026-00-10',
      '2026-04-31',
      '2026-1-1',
      '16/12/2026',
      '2026-12-16T00:00',
    ]) {
      expect(isValidLocalDate(bad), bad).toBe(false);
    }
  });

  it('addDays qua ranh giới tháng, năm, năm nhuận; số âm thì lùi', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2024-02-29', 1)).toBe('2024-03-01');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2026-12-16', -365)).toBe('2025-12-16');
    expect(addDays('2024-12-31', -366)).toBe('2023-12-31');
    expect(addDays('2026-01-31', 30)).toBe('2026-03-02');
    expect(() => addDays('2026-02-30', 1)).toThrow(RangeError);
    expect(() => addDays('2026-01-01', 1.5)).toThrow(RangeError);
  });

  it('diffDays / compareLocalDates / minLocalDate', () => {
    expect(diffDays('2026-12-31', '2027-01-01')).toBe(1);
    expect(diffDays('2024-02-28', '2024-03-01')).toBe(2);
    expect(diffDays('2026-02-28', '2026-03-01')).toBe(1);
    expect(diffDays('2027-01-01', '2026-12-31')).toBe(-1);
    expect(compareLocalDates('2026-01-01', '2026-01-02')).toBeLessThan(0);
    expect(compareLocalDates('2026-01-02', '2026-01-02')).toBe(0);
    expect(minLocalDate('2026-03-01', '2026-02-28')).toBe('2026-02-28');
  });

  it('formatDisplayDate: DD/MM/YYYY, chuỗi sai trả nguyên văn', () => {
    expect(formatDisplayDate('2026-01-05')).toBe('05/01/2026');
    expect(formatDisplayDate('xyz')).toBe('xyz');
  });

  it('localDateFromParts kiểm ngày có thật', () => {
    expect(localDateFromParts(2026, 1, 5)).toBe('2026-01-05');
    expect(() => localDateFromParts(2026, 2, 30)).toThrow(RangeError);
  });

  it('khớp với lịch Gregory của Date (UTC) trên 3000 ngày liên tiếp', () => {
    let date = '2023-01-01';
    const start = Date.UTC(2023, 0, 1);
    for (let i = 0; i < 3000; i++) {
      expect(date).toBe(new Date(start + i * 86_400_000).toISOString().slice(0, 10));
      expect(diffDays('2023-01-01', date)).toBe(i);
      date = addDays(date, 1);
    }
  });
});
