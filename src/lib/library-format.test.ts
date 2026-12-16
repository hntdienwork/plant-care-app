import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  formatAccessDate,
  formatDifficulty,
  formatValue,
  GROUP_LABELS,
  LIGHT_LEVEL_LABELS,
} from './library-format';

describe('AC-6 (T4): formatValue', () => {
  it.each([
    [{ min: 25, max: 30, unit: 'day' }, '25–30 ngày'],
    [{ min: 30, max: 30, unit: 'day' }, '30 ngày'],
    [{ min: 2, max: 2, unit: 'week' }, '2 tuần'],
    [{ min: 2.5, max: 2.5, unit: 'cm' }, '2,5 cm'],
    [{ min: 1, max: 2, unit: 'times-per-day' }, '1–2 lần/ngày'],
    [{ min: 2, max: 3, unit: 'days-between' }, 'cách 2–3 ngày một lần'],
    [{ min: 2, max: 2, unit: 'days-between' }, 'cách 2 ngày một lần'],
    [{ min: 6, max: 8, unit: 'hours-per-day' }, '6–8 giờ/ngày'],
    [{ min: 3, max: 4, unit: 'times-per-week' }, '3–4 lần/tuần'],
    [{ min: 5, max: 5, unit: 'g' }, '5 g'],
    [{ min: 100, max: 200, unit: 'ml' }, '100–200 ml'],
    [{ min: 1.5, max: 2, unit: 'g-per-l' }, '1,5–2 g/lít'],
    [{ min: 1, max: 1, unit: 'ml-per-l' }, '1 ml/lít'],
    [{ min: 3, max: 4, unit: 'count' }, '3–4'],
    [{ min: 20, max: 30, unit: 'celsius' }, '20–30 °C'],
  ])('%j → %s', (value, expected) => {
    expect(formatValue(value)).toBe(expected);
  });

  it('gạch nối là U+2013, không có khoảng trắng hai bên', () => {
    expect(formatValue({ min: 25, max: 30, unit: 'day' })).toBe('25–30 ngày');
  });

  it('unit lạ không ném lỗi, hiện số kèm mã unit gốc', () => {
    expect(() => formatValue({ min: 1, max: 2, unit: 'la-lam' })).not.toThrow();
    expect(formatValue({ min: 1, max: 2, unit: 'la-lam' })).toBe('1–2 la-lam');
  });
});

describe('FR-8 (T4): nhãn phân loại', () => {
  it('độ khó kèm số', () => {
    expect(formatDifficulty(1)).toBe('Dễ (1/3)');
    expect(formatDifficulty(2)).toBe('Trung bình (2/3)');
    expect(formatDifficulty(3)).toBe('Khó (3/3)');
  });

  it('nhóm và nhu cầu nắng', () => {
    expect(GROUP_LABELS).toEqual({ leafy: 'Rau ăn lá', herb: 'Gia vị', fruiting: 'Rau ăn quả' });
    expect(LIGHT_LEVEL_LABELS).toEqual({
      'full-sun': 'Nắng đầy đủ',
      'part-shade': 'Nắng một phần',
      shade: 'Ưa bóng râm',
    });
  });
});

describe('AC-24 (T4): formatAccessDate đúng ở mọi múi giờ', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['UTC', 16],
    ['America/Los_Angeles', 15],
    ['Pacific/Kiritimati', 16],
    ['Asia/Ho_Chi_Minh', 16],
  ])('TZ=%s', (tz, localDayOfUtcMidnight) => {
    vi.stubEnv('TZ', tz);
    // Múi giờ đã có hiệu lực: nửa đêm UTC ngày 16 là ngày 15 ở múi giờ âm.
    expect(new Date('2026-12-16T00:00:00Z').getDate()).toBe(localDayOfUtcMidnight);
    expect(formatAccessDate('2026-12-16')).toBe('16/12/2026');
    expect(formatAccessDate('2026-01-01')).toBe('01/01/2026');
  });

  it('chuỗi sai dạng trả nguyên văn, không ném lỗi', () => {
    expect(formatAccessDate('16-12-2026')).toBe('16-12-2026');
  });
});
