import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange, IDBObjectStore } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import { createTestClock, newPlant, newStage, newTask } from '../contract/repositoryContract';
import { runTransactionContract, type StorageFaults } from '../contract/transactionContract';
import { toStorageDataError } from '../errors';
import { openIndexedDbRepositories } from './openIndexedDbRepositories';

/** Gây lỗi ở chính lệnh của object store, sau khi các lệnh trước trong transaction đã chạy. */
const faults: StorageFaults = {
  failPut(match) {
    let failed = false;
    const original = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (
      this: IDBObjectStore,
      value: Record<string, unknown>,
      key?: IDBValidKey,
    ) {
      if (!failed && match(value)) {
        failed = true;
        throw new DOMException('Lỗi ghi giả lập', 'UnknownError');
      }
      return key === undefined ? original.call(this, value) : original.call(this, value, key);
    });
    return () => failed;
  },
  failClear(nth) {
    let count = 0;
    const original = IDBObjectStore.prototype.clear;
    vi.spyOn(IDBObjectStore.prototype, 'clear').mockImplementation(function (this: IDBObjectStore) {
      count += 1;
      if (count === nth) throw new DOMException('Lỗi xoá giả lập', 'UnknownError');
      return original.call(this);
    });
    return () => count === nth;
  },
};

// Mỗi test một IDBFactory mới (DB trống, độc lập), chạy qua Dexie thật trên fake-indexeddb.
runTransactionContract(
  'indexeddb',
  async ({ now }) => openIndexedDbRepositories({ indexedDB: new IDBFactory(), IDBKeyRange, now }),
  faults,
);

describe('AC-T8-10a: chuyển giai đoạn đồng thời trên 2 kết nối cùng một DB (như 2 tab)', () => {
  it('lặp 25 lần: luôn một thành công, một STAGE_CHANGED, 1 dòng đang mở, tiến đúng 1 giai đoạn', async () => {
    const options = { indexedDB: new IDBFactory(), IDBKeyRange, now: createTestClock() };
    const a = await openIndexedDbRepositories(options);
    const b = await openIndexedDbRepositories(options);
    const move = { fromStageKey: 'nay-mam', toStageKey: 'cay-con', date: '2026-12-16' };
    for (let i = 0; i < 25; i++) {
      const plant = await a.plants.create(newPlant({ name: `Cây ${i}` }));
      await a.stageHistory.create(newStage(plant.id));
      await a.careTasks.create(newTask(plant.id));
      const [first, second] = i % 2 === 0 ? [a, b] : [b, a];
      const results = await Promise.allSettled([
        first.plants.transitionStage(plant.id, move),
        second.plants.transitionStage(plant.id, move),
      ]);
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expect(results.find((r) => r.status === 'rejected')!.reason).toMatchObject({
        code: 'STAGE_CHANGED',
      });
      expect((await b.plants.getById(plant.id))!.currentStageKey).toBe('cay-con');
      const history = await b.stageHistory.listByPlant(plant.id);
      expect(history.map((h) => [h.stageKey, h.exitedOn])).toEqual([
        ['nay-mam', '2026-12-16'],
        ['cay-con', null],
      ]);
      const tasks = await b.careTasks.listByPlant(plant.id);
      expect(tasks.map((t) => t.status)).toEqual(['cancelled']);
    }
    await a.close();
    await b.close();
  });
});

describe('AC-T8-3c: hết bộ nhớ khi ghi hàng loạt', () => {
  it('QuotaExceededError trong BulkError.failures của Dexie thành QUOTA_EXCEEDED', () => {
    const quota = new DOMException('full', 'QuotaExceededError');
    const bulk = new Dexie.BulkError('photos.bulkPut(): 1 of 2 operations failed', { 1: quota });
    expect(toStorageDataError(bulk).code).toBe('QUOTA_EXCEEDED');
    const other = new Dexie.BulkError('x', { 0: new DOMException('x', 'DataError') });
    expect(toStorageDataError(other).code).toBe('STORAGE_UNAVAILABLE');
  });
});
