import { createRepositories } from '../createRepositories';
import type { EngineOps, RecordTable, StorageEngine, TableRecords } from '../engine';
import { DataError } from '../errors';
import { CURRENT_SCHEMA_VERSION, type TableName } from '../schema';
import type { CareTask, DataRepositories, RepositoryClockOptions } from '../types';

type AnyRecord = TableRecords[RecordTable];

/** Sao chép nông + mảng (Blob bất biến nên dùng lại được). */
function copy<T>(record: T): T {
  const result = { ...(record as object) } as Record<string, unknown>;
  for (const [key, value] of Object.entries(result)) {
    if (Array.isArray(value)) result[key] = [...(value as unknown[])];
  }
  return result as T;
}

function matchesIndex(record: object, index: string, value: string): boolean {
  const field = (record as Record<string, unknown>)[index];
  return Array.isArray(field) ? field.includes(value) : field === value;
}

/**
 * Engine lưu trong bộ nhớ. Mọi thao tác chạy tuần tự (hàng đợi), transaction ghi có
 * rollback: lỗi trong `fn` thì khôi phục trạng thái trước transaction.
 */
class MemoryEngine implements StorageEngine {
  private tables = new Map<RecordTable, Map<string, AnyRecord>>();
  private queue: Promise<unknown> = Promise.resolve();
  private closed = false;

  private table(name: RecordTable): Map<string, AnyRecord> {
    let t = this.tables.get(name);
    if (!t) {
      t = new Map();
      this.tables.set(name, t);
    }
    return t;
  }

  private ops: EngineOps = {
    get: async (table, key) => {
      const found = this.table(table).get(key);
      return found ? (copy(found) as never) : undefined;
    },
    getMany: async (table, keys) =>
      keys.map((key) => {
        const found = this.table(table).get(key);
        return found ? (copy(found) as never) : undefined;
      }),
    put: async (table, record) => {
      this.table(table).set(record.id, copy(record));
    },
    putMany: async (table, records) => {
      for (const record of records) this.table(table).set(record.id, copy(record));
    },
    delete: async (table, key) => {
      this.table(table).delete(key);
    },
    all: async (table) => [...this.table(table).values()].map((r) => copy(r) as never),
    countAll: async (table) => this.table(table).size,
    clear: async (table) => {
      this.table(table).clear();
    },
    where: async (table, index, value) =>
      [...this.table(table).values()]
        .filter((r) => matchesIndex(r, index, value))
        .map((r) => copy(r) as never),
    whereAnyOf: async (table, index, values) =>
      [...this.table(table).values()]
        .filter((r) => values.some((v) => matchesIndex(r, index, v)))
        .map((r) => copy(r) as never),
    count: async (table, index, value) =>
      [...this.table(table).values()].filter((r) => matchesIndex(r, index, value)).length,
    deleteWhere: async (table, index, value) => {
      const t = this.table(table);
      for (const [key, record] of [...t.entries()]) {
        if (matchesIndex(record, index, value)) t.delete(key);
      }
    },
    careTasksByDueDate: async (from, to) =>
      ([...this.table('careTasks').values()] as CareTask[])
        .filter(
          (t) => (from === undefined || t.dueDate >= from) && (to === undefined || t.dueDate <= to),
        )
        .map(copy),
  };

  private enqueue<R>(task: () => Promise<R>): Promise<R> {
    const run = this.queue.then(() => {
      if (this.closed) {
        throw new DataError('STORAGE_UNAVAILABLE', 'Repositories have been closed');
      }
      return task();
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  read<R>(_tables: readonly TableName[], fn: (ops: EngineOps) => Promise<R>): Promise<R> {
    return this.enqueue(() => fn(this.ops));
  }

  write<R>(_tables: readonly TableName[], fn: (ops: EngineOps) => Promise<R>): Promise<R> {
    return this.enqueue(async () => {
      const snapshot = new Map([...this.tables].map(([name, t]) => [name, new Map(t)]));
      try {
        return await fn(this.ops);
      } catch (error) {
        this.tables = snapshot;
        throw error;
      }
    });
  }

  async getSchemaVersion(): Promise<number> {
    return this.enqueue(async () => CURRENT_SCHEMA_VERSION);
  }

  async close(): Promise<void> {
    this.closed = true;
  }
}

/**
 * Implementation in-memory (dùng cho test, không dùng IndexedDB). Luôn ở CURRENT_SCHEMA_VERSION.
 * Hành xử giống implementation IndexedDB (cùng chạy bộ contract test).
 */
export function createInMemoryRepositories(options: RepositoryClockOptions = {}): DataRepositories {
  return createRepositories(new MemoryEngine(), options);
}
