import { describe, expect, it } from 'vitest';
import { backupReminder } from './backup-reminder';
import { addDays } from './local-date';

const TODAY = '2027-01-05';
const ago = (days: number) => addDays(TODAY, -days);
const check = (input: Partial<Parameters<typeof backupReminder>[0]>) =>
  backupReminder({ plantCount: 1, lastBackupOn: null, dismissedOn: null, today: TODAY, ...input });

describe('AC-T8-7a: điều kiện nhắc sao lưu', () => {
  it('chưa có cây thì không nhắc, kể cả khi chưa sao lưu hoặc đã lâu', () => {
    expect(check({ plantCount: 0 })).toBeNull();
    expect(check({ plantCount: 0, lastBackupOn: ago(100) })).toBeNull();
  });

  it('có cây mà chưa sao lưu lần nào thì nhắc', () => {
    expect(check({})).toEqual({ kind: 'never' });
  });

  it.each([
    [0, null],
    [14, null],
    [15, { kind: 'old', days: 15 }],
    [400, { kind: 'old', days: 400 }],
  ])('sao lưu %i ngày trước (qua ranh giới năm)', (days, expected) => {
    expect(check({ lastBackupOn: ago(days) })).toEqual(expected);
  });

  it.each([
    [0, false],
    [6, false],
    [7, true],
  ])('tắt %i ngày trước: nhắc lại = %s', (days, shown) => {
    expect(check({ dismissedOn: ago(days) }) !== null).toBe(shown);
    expect(check({ dismissedOn: ago(days), lastBackupOn: ago(30) }) !== null).toBe(shown);
  });

  it('FR-22: mốc ở tương lai quá 1 ngày thì coi như không có; đúng 1 ngày thì vẫn tính', () => {
    expect(check({ lastBackupOn: ago(-1) })).toBeNull();
    expect(check({ lastBackupOn: ago(-2) })).toEqual({ kind: 'never' });
    expect(check({ dismissedOn: ago(-1) })).toBeNull();
    expect(check({ dismissedOn: ago(-2) })).toEqual({ kind: 'never' });
  });
});
