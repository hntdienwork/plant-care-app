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
};

runTransactionContract('in-memory', async ({ now }) => createInMemoryRepositories({ now }), faults);
