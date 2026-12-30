import { vi } from 'vitest';
import { runTransactionContract, type StorageFaults } from '../contract/transactionContract';
import { createInMemoryRepositories } from './createInMemoryRepositories';

/** Engine in-memory lưu mỗi bảng trong một Map, nên gây lỗi ở chính thao tác của Map. */
const faults: StorageFaults = {
  failPut(match) {
    let failed = false;
    const original = Map.prototype.set;
    vi.spyOn(Map.prototype, 'set').mockImplementation(function (
      this: Map<unknown, unknown>,
      key: unknown,
      value: unknown,
    ) {
      if (!failed && typeof value === 'object' && value !== null && match({ ...value })) {
        failed = true;
        throw new Error('Lỗi ghi giả lập');
      }
      return original.call(this, key, value);
    });
    return () => failed;
  },
  failClear(nth) {
    let count = 0;
    const original = Map.prototype.clear;
    vi.spyOn(Map.prototype, 'clear').mockImplementation(function (this: Map<unknown, unknown>) {
      const [first] = this.values();
      // Chỉ tính Map chứa bản ghi, không tính Map của công cụ test.
      if (typeof first === 'object' && first !== null && 'createdAt' in first) {
        count += 1;
        if (count === nth) throw new Error('Lỗi xoá giả lập');
      }
      original.call(this);
    });
    return () => count === nth;
  },
};

runTransactionContract('in-memory', async ({ now }) => createInMemoryRepositories({ now }), faults);
