import { describe, expect, it, vi } from 'vitest';
import {
  getStoragePersistence,
  requestPersistentStorage,
  type StorageManagerLike,
} from './storage-persistence';

/** AC-T2-6: persistent storage với navigator.storage giả. */

function fakeStorage(options: { persisted: boolean | Error; persist: boolean | Error }) {
  const result = (value: boolean | Error) =>
    value instanceof Error ? Promise.reject(value) : Promise.resolve(value);
  const storage = {
    persisted: vi.fn(() => result(options.persisted)),
    persist: vi.fn(() => result(options.persist)),
  };
  return storage satisfies StorageManagerLike;
}

describe('persistent storage', () => {
  it('(a) không có storage hoặc không có persist: không gọi gì, không lỗi, trạng thái unsupported', async () => {
    await expect(requestPersistentStorage(null)).resolves.toBeUndefined();
    expect(await getStoragePersistence(null)).toBe('unsupported');

    const persisted = vi.fn(() => Promise.resolve(false));
    const withoutPersist: StorageManagerLike = { persisted };
    await expect(requestPersistentStorage(withoutPersist)).resolves.toBeUndefined();
    expect(persisted).not.toHaveBeenCalled();
    expect(await getStoragePersistence(withoutPersist)).toBe('unsupported');
    expect(await getStoragePersistence({})).toBe('unsupported');
  });

  it('(a) môi trường không có navigator.storage (mặc định): không lỗi, unsupported', async () => {
    await expect(requestPersistentStorage()).resolves.toBeUndefined();
    expect(await getStoragePersistence()).toBe('unsupported');
  });

  it('(b) persisted() trả true: không gọi persist(), trạng thái persisted', async () => {
    const storage = fakeStorage({ persisted: true, persist: true });
    await requestPersistentStorage(storage);
    expect(storage.persisted).toHaveBeenCalledTimes(1);
    expect(storage.persist).not.toHaveBeenCalled();
    expect(await getStoragePersistence(storage)).toBe('persisted');
  });

  it('(c) persisted() trả false: gọi persist() đúng 1 lần', async () => {
    const storage = fakeStorage({ persisted: false, persist: true });
    await requestPersistentStorage(storage);
    expect(storage.persist).toHaveBeenCalledTimes(1);
  });

  it('(d) persist() trả false: không lỗi, trạng thái not-persisted', async () => {
    const storage = fakeStorage({ persisted: false, persist: false });
    await expect(requestPersistentStorage(storage)).resolves.toBeUndefined();
    expect(storage.persist).toHaveBeenCalledTimes(1);
    expect(await getStoragePersistence(storage)).toBe('not-persisted');
  });

  it('(d) persist() reject: không lỗi, trạng thái not-persisted', async () => {
    const storage = fakeStorage({ persisted: false, persist: new Error('denied') });
    await expect(requestPersistentStorage(storage)).resolves.toBeUndefined();
    expect(storage.persist).toHaveBeenCalledTimes(1);
    expect(await getStoragePersistence(storage)).toBe('not-persisted');
  });

  it('persisted() reject: vẫn thử persist(), getStoragePersistence trả not-persisted', async () => {
    const storage = fakeStorage({ persisted: new Error('x'), persist: false });
    await expect(requestPersistentStorage(storage)).resolves.toBeUndefined();
    expect(storage.persist).toHaveBeenCalledTimes(1);
    expect(await getStoragePersistence(storage)).toBe('not-persisted');
  });
});
