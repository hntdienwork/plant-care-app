import { describe, expect, it } from 'vitest';
import { validateTaskDate, validateTaskTitle } from './task-form';

describe('AC-T6-7b: tên việc', () => {
  const error = { ok: false, error: 'Tên việc cần từ 1 đến 100 ký tự.' };
  it.each(['', '   ', 'x'.repeat(101)])('%j lỗi', (raw) => {
    expect(validateTaskTitle(raw)).toEqual(error);
  });
  it('1 và 100 ký tự hợp lệ, bỏ khoảng trắng, đếm theo ký tự sau NFC', () => {
    expect(validateTaskTitle(' a ')).toEqual({ ok: true, value: 'a' });
    const decomposed = 'ớ'.normalize('NFD').repeat(100);
    expect(validateTaskTitle(decomposed)).toEqual({ ok: true, value: 'ớ'.repeat(100) });
  });
});

describe('AC-T6-7b: ngày của việc', () => {
  const today = '2026-12-24';
  const error = { ok: false, error: 'Ngày cần từ 24/12/2026 đến 24/12/2027.' };
  it.each(['2026-12-23', '2027-12-25', '', '2026-02-30'])('%j lỗi', (raw) => {
    expect(validateTaskDate(raw, today)).toEqual(error);
  });
  it.each(['2026-12-24', '2027-12-24'])('%s hợp lệ', (raw) => {
    expect(validateTaskDate(raw, today)).toEqual({ ok: true, value: raw });
  });
});
