import { IDBFactory, IDBKeyRange, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectDataError, newPlant } from '../contract/repositoryContract';
import { DB_NAME } from '../schema';
import { openIndexedDbRepositories } from './openIndexedDbRepositories';

/** Các trường hợp IndexedDB không dùng được (mục 8.2) và lỗi hết dung lượng. */

afterEach(() => {
  vi.restoreAllMocks();
});

describe('mở IndexedDB thất bại -> STORAGE_UNAVAILABLE', () => {
  it('không có IndexedDB (môi trường không có biến toàn cục)', async () => {
    expect((globalThis as { indexedDB?: unknown }).indexedDB).toBeUndefined();
    await expectDataError(openIndexedDbRepositories(), 'STORAGE_UNAVAILABLE');
  });

  it('indexedDB.open throw SecurityError', async () => {
    const factory = new IDBFactory();
    factory.open = () => {
      throw new DOMException('Access denied', 'SecurityError');
    };
    await expectDataError(
      openIndexedDbRepositories({ indexedDB: factory, IDBKeyRange }),
      'STORAGE_UNAVAILABLE',
    );
  });

  it('request mở báo lỗi', async () => {
    const factory = new IDBFactory();
    factory.open = () => {
      const request = {
        error: new DOMException('Open failed', 'AbortError'),
        onerror: null as ((event: unknown) => void) | null,
      };
      setTimeout(() => {
        request.onerror?.({ target: request, preventDefault() {}, stopPropagation() {} });
      }, 0);
      return request as unknown as IDBOpenDBRequest;
    };
    await expectDataError(
      openIndexedDbRepositories({ indexedDB: factory, IDBKeyRange }),
      'STORAGE_UNAVAILABLE',
    );
  });

  it('request mở không bao giờ xong thì sau openTimeoutMs lỗi STORAGE_UNAVAILABLE', async () => {
    const factory = new IDBFactory();
    factory.open = () => ({}) as IDBOpenDBRequest;
    const started = Date.now();
    await expectDataError(
      openIndexedDbRepositories({ indexedDB: factory, IDBKeyRange, openTimeoutMs: 80 }),
      'STORAGE_UNAVAILABLE',
    );
    const elapsed = Date.now() - started;
    expect(elapsed).toBeGreaterThanOrEqual(75);
    expect(elapsed).toBeLessThan(2000);
  });

  it('tên DB mặc định là "vuon-nha" (K8)', async () => {
    expect(DB_NAME).toBe('vuon-nha');
    const factory = new IDBFactory();
    const repos = await openIndexedDbRepositories({ indexedDB: factory, IDBKeyRange });
    const names = (await factory.databases()).map((d) => d.name);
    expect(names).toEqual(['vuon-nha']);
    await repos.close();
  });
});

describe('hết dung lượng -> QUOTA_EXCEEDED', () => {
  it('QuotaExceededError khi ghi (bị Dexie bọc lại) trả lỗi QUOTA_EXCEEDED, không ghi gì', async () => {
    const repos = await openIndexedDbRepositories({ indexedDB: new IDBFactory(), IDBKeyRange });
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    await expectDataError(repos.plants.create(newPlant()), 'QUOTA_EXCEEDED');
    vi.restoreAllMocks();
    expect(await repos.plants.list()).toEqual([]);
    await repos.close();
  });
});
