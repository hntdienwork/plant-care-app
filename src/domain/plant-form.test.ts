import { describe, expect, it } from 'vitest';
import { addDays } from './local-date';
import {
  validateEndNote,
  validateLocation,
  validatePlantName,
  validateStartDate,
} from './plant-form';

/** 50 ký tự tiếng Việt có dấu (NFC). */
const VI_50 = 'Rau thơm ở góc ban công nhà bà nội, tưới mỗi sáng!'.normalize('NFC');

describe('AC-T5-2c: tên cây', () => {
  it('chuỗi mẫu dài đúng 50 ký tự', () => {
    expect([...VI_50]).toHaveLength(50);
  });

  it.each(['', '   ', '\n\t '])('"%s" lỗi', (raw) => {
    expect(validatePlantName(raw)).toEqual({ ok: false, error: 'Tên cây cần từ 1 đến 50 ký tự.' });
  });

  it('1 ký tự và 50 ký tự hợp lệ, 51 ký tự lỗi', () => {
    expect(validatePlantName('A')).toEqual({ ok: true, value: 'A' });
    expect(validatePlantName('a'.repeat(50))).toEqual({ ok: true, value: 'a'.repeat(50) });
    expect(validatePlantName('a'.repeat(51)).ok).toBe(false);
  });

  it('"  Ớt  " lưu "Ớt"', () => {
    expect(validatePlantName('  Ớt  ')).toEqual({ ok: true, value: 'Ớt' });
  });

  it('tên tiếng Việt 50 ký tự hợp lệ ở dạng NFC và dạng tổ hợp NFD, lưu dạng NFC', () => {
    const nfd = VI_50.normalize('NFD');
    expect(nfd.length).toBeGreaterThan(50);
    expect(validatePlantName(VI_50)).toEqual({ ok: true, value: VI_50 });
    expect(validatePlantName(nfd)).toEqual({ ok: true, value: VI_50 });
    expect(validatePlantName(`${VI_50}a`).ok).toBe(false);
  });
});

describe('AC-T5-2d: ngày bắt đầu và vị trí', () => {
  it.each([
    ['2026-12-16', '2025-12-16', '2027-01-15'],
    // Qua ranh giới năm và năm nhuận (2024-02-29 nằm trong khoảng 365 ngày).
    ['2025-01-10', '2024-01-11', '2025-02-09'],
    ['2024-03-01', '2023-03-02', '2024-03-31'],
    ['2024-12-31', '2024-01-01', '2025-01-30'],
  ])('hôm nay %s: biên dưới %s, biên trên %s', (today, min, max) => {
    expect(addDays(today, -365)).toBe(min);
    expect(addDays(today, 30)).toBe(max);
    expect(validateStartDate(min, today)).toEqual({ ok: true, value: min });
    expect(validateStartDate(addDays(today, -366), today).ok).toBe(false);
    expect(validateStartDate(max, today)).toEqual({ ok: true, value: max });
    expect(validateStartDate(addDays(today, 31), today).ok).toBe(false);
    expect(validateStartDate(today, today).ok).toBe(true);
  });

  it('thông báo lỗi nêu ngày biên dạng DD/MM/YYYY', () => {
    expect(validateStartDate('2025-12-15', '2026-12-16')).toEqual({
      ok: false,
      error: 'Ngày bắt đầu không được trước 16/12/2025.',
    });
    expect(validateStartDate('2027-01-16', '2026-12-16')).toEqual({
      ok: false,
      error: 'Ngày bắt đầu không được sau 15/01/2027.',
    });
  });

  it.each(['', '  ', '2026-02-30', '2026-13-01', 'abc'])('"%s" (rỗng/không có thật) lỗi', (raw) => {
    expect(validateStartDate(raw, '2026-12-16')).toEqual({
      ok: false,
      error: 'Vui lòng chọn ngày bắt đầu.',
    });
  });

  it('vị trí: 50 ký tự hợp lệ, 51 lỗi, toàn khoảng trắng -> null', () => {
    expect(validateLocation('b'.repeat(50))).toEqual({ ok: true, value: 'b'.repeat(50) });
    expect(validateLocation('b'.repeat(51))).toEqual({
      ok: false,
      error: 'Vị trí tối đa 50 ký tự.',
    });
    expect(validateLocation('   ')).toEqual({ ok: true, value: null });
    expect(validateLocation('')).toEqual({ ok: true, value: null });
    expect(validateLocation('  Ban công  ')).toEqual({ ok: true, value: 'Ban công' });
  });

  it('ghi chú kết thúc: 100 ký tự hợp lệ, 101 lỗi, rỗng -> null', () => {
    expect(validateEndNote('c'.repeat(100)).ok).toBe(true);
    expect(validateEndNote('c'.repeat(101)).ok).toBe(false);
    expect(validateEndNote('  ')).toEqual({ ok: true, value: null });
  });
});
