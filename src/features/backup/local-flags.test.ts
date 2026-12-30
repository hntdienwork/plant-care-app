import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  changeDataMark,
  clearReminderDismissal,
  dismissReminder,
  readDataMark,
  readReminderDismissedOn,
} from './local-flags';

afterEach(() => {
  vi.unstubAllGlobals();
  clearReminderDismissal();
  localStorage.clear();
});

const broken = () => {
  const fail = () => {
    throw new DOMException('x', 'SecurityError');
  };
  vi.stubGlobal('localStorage', { getItem: fail, setItem: fail, removeItem: fail });
};

describe('AC-T8-7c: localStorage', () => {
  it('nhớ ngày tắt banner; giá trị lạ thì coi như chưa tắt; xoá được', () => {
    expect(readReminderDismissedOn()).toBeNull();
    dismissReminder('2026-12-20');
    expect(readReminderDismissedOn()).toBe('2026-12-20');
    localStorage.setItem('vuon-nha:backup-reminder-dismissed-on', 'hôm qua');
    expect(readReminderDismissedOn()).toBeNull();
    dismissReminder('2026-12-21');
    clearReminderDismissal();
    expect(readReminderDismissedOn()).toBeNull();
  });

  it('localStorage ném lỗi: không crash, vẫn nhớ trong phiên', () => {
    broken();
    dismissReminder('2026-12-20');
    expect(readReminderDismissedOn()).toBe('2026-12-20');
    expect(changeDataMark()).toBeNull();
    clearReminderDismissal();
    expect(readReminderDismissedOn()).toBeNull();
  });

  it('mỗi lần đổi dữ liệu có một dấu hiệu khác nhau', () => {
    const first = changeDataMark();
    expect(readDataMark()).toBe(first);
    expect(changeDataMark()).not.toBe(first);
  });
});
