import { describe, expect, it } from 'vitest';
import {
  hasJournalContent,
  noteLength,
  stageKeyOnDate,
  validateHeight,
  validateJournalDate,
  validateNote,
} from './journal-entry';

const NOTE_ERROR = 'Ghi chú tối đa 2000 ký tự.';
const HEIGHT_ERROR = 'Chiều cao cần từ 0 đến 1000 cm, tối đa 1 chữ số thập phân.';

describe('AC-T7-1b: ghi chú', () => {
  it('2000 ký tự hợp lệ, 2001 lỗi', () => {
    expect(validateNote('a'.repeat(2000))).toEqual({ ok: true, value: 'a'.repeat(2000) });
    expect(validateNote('a'.repeat(2001))).toEqual({ ok: false, error: NOTE_ERROR });
  });

  it('2000 ký tự có dấu dạng NFD và 2000 emoji hợp lệ, NFD lưu thành NFC', () => {
    const nfd = 'ế'.normalize('NFD');
    expect(nfd.length).toBeGreaterThan(1);
    expect(validateNote(nfd.repeat(2000))).toEqual({ ok: true, value: 'ế'.repeat(2000) });
    expect(validateNote('🌱'.repeat(2000)).ok).toBe(true);
    expect(validateNote('🌱'.repeat(2001)).ok).toBe(false);
  });

  it('CRLF đếm và lưu là một ký tự, bỏ khoảng trắng đầu/cuối, giữ xuống dòng ở giữa', () => {
    expect(noteLength('a\r\nb')).toBe(3);
    expect(validateNote('a\r\n'.repeat(999) + 'bc')).toMatchObject({ ok: true });
    expect(validateNote('  dòng 1\r\n\r\ndòng 2 \n')).toEqual({
      ok: true,
      value: 'dòng 1\n\ndòng 2',
    });
  });
});

describe('AC-T7-1c: chiều cao', () => {
  it.each([
    ['', null],
    ['  ', null],
    ['0', 0],
    ['1000', 1000],
    ['1000,0', 1000],
    ['12,5', 12.5],
    ['12.5', 12.5],
  ])('"%s" hợp lệ, lưu %s', (raw, value) => {
    expect(validateHeight(raw)).toEqual({ ok: true, value });
  });

  it.each(['-1', '1000,1', '1001', '12,55', 'abc', '1e2', '1.000,5', '12,', 'Infinity', '0x10'])(
    '"%s" lỗi',
    (raw) => {
      expect(validateHeight(raw)).toEqual({ ok: false, error: HEIGHT_ERROR });
    },
  );
});

describe('AC-T7-1d: ngày', () => {
  const TODAY = '2026-12-24';
  it.each(['2026-12-24', '2026-12-23', '2000-01-01'])('%s hợp lệ', (raw) => {
    expect(validateJournalDate(raw, TODAY)).toEqual({ ok: true, value: raw });
  });

  it.each([
    ['2026-12-25', 'Ngày không được ở tương lai.'],
    ['1999-12-31', 'Ngày không được trước 01/01/2000.'],
    ['', 'Vui lòng chọn ngày.'],
    ['2026-02-30', 'Vui lòng chọn ngày.'],
  ])('"%s" lỗi: %s', (raw, error) => {
    expect(validateJournalDate(raw, TODAY)).toEqual({ ok: false, error });
  });

  it('sửa: giữ nguyên ngày cũ ở tương lai thì hợp lệ, đổi sang ngày tương lai khác thì lỗi', () => {
    expect(validateJournalDate('2026-12-25', TODAY, '2026-12-25').ok).toBe(true);
    expect(validateJournalDate('2026-12-26', TODAY, '2026-12-25').ok).toBe(false);
  });
});

describe('AC-T7-1e: phải có ghi chú hoặc ảnh', () => {
  it.each([
    ['', 0, false],
    [' \r\n\t ', 0, false],
    ['a', 0, true],
    ['', 1, true],
  ])('ghi chú %j, %i ảnh: %s', (note, photos, expected) => {
    expect(hasJournalContent(note, photos)).toBe(expected);
  });
});

describe('AC-T7-4b: giai đoạn theo ngày', () => {
  const plant = { currentStageKey: 'C', stageEnteredOn: '2026-12-20' };
  const row = (stageKey: string, enteredOn: string, second = 0) => ({
    stageKey,
    enteredOn,
    createdAt: `${enteredOn}T01:00:0${second}.000Z`,
  });
  const A = row('A', '2026-12-01');
  const B = row('B', '2026-12-10');
  const C = row('C', '2026-12-20');
  const CASES = [
    ['2026-12-05', 'A'],
    ['2026-12-10', 'B'],
    ['2026-12-19', 'B'],
    ['2026-12-20', 'C'],
    ['2026-12-24', 'C'],
    ['2026-12-01', 'A'],
    ['2026-11-30', null],
  ] as const;

  it.each(CASES)('%s là %s, không phụ thuộc thứ tự và dòng trùng', (date, expected) => {
    expect(stageKeyOnDate(plant, [A, B, C], date)).toBe(expected);
    expect(stageKeyOnDate(plant, [C, B, A], date)).toBe(expected);
    expect(stageKeyOnDate(plant, [A, B, row('B', '2026-12-10', 1), C], date)).toBe(expected);
  });

  it('hai lần chuyển trong một ngày: lấy giai đoạn sau', () => {
    const early = row('B1', '2026-12-10', 1);
    const late = row('B2', '2026-12-10', 2);
    expect(stageKeyOnDate(plant, [A, early, late, C], '2026-12-15')).toBe('B2');
    expect(stageKeyOnDate(plant, [late, early, A, C], '2026-12-15')).toBe('B2');
  });

  it('không có StageHistory: ngày từ lúc vào giai đoạn hiện tại vẫn có nhãn, trước đó là null', () => {
    expect(stageKeyOnDate(plant, [], '2026-12-21')).toBe('C');
    expect(stageKeyOnDate(plant, [], '2026-12-19')).toBeNull();
  });
});
