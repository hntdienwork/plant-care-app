import Dexie, { type Transaction } from 'dexie';
import { createRepositories } from '../createRepositories';
import type { EngineOps, RecordTable, StorageEngine, TableRecords } from '../engine';
import { DataError, toStorageDataError } from '../errors';
import {
  assertMigrationChain,
  DB_NAME,
  MIGRATIONS,
  type MigrationStep,
  type PlainRecord,
  type TableName,
} from '../schema';
import type { CareTask, DataRepositories, RepositoryClockOptions } from '../types';

/**
 * Implementation IndexedDB qua Dexie. Thư mục này là NƠI DUY NHẤT trong src/ được import Dexie
 * hoặc dùng API IndexedDB (rule ESLint trong eslint.config.js).
 */

export interface OpenIndexedDbRepositoriesOptions extends RepositoryClockOptions {
  /** Mặc định 'vuon-nha' (K8). Test dùng tên riêng mỗi test. */
  dbName?: string;
  /** Mặc định globalThis.indexedDB. */
  indexedDB?: IDBFactory;
  /** Mặc định globalThis.IDBKeyRange. Test với fake-indexeddb truyền IDBKeyRange của nó. */
  IDBKeyRange?: typeof IDBKeyRange;
  /** Mặc định chuỗi migration thật (MIGRATIONS). */
  migrations?: readonly MigrationStep[];
  /** Mặc định 10000. Quá thời gian mà chưa mở xong thì lỗi STORAGE_UNAVAILABLE. */
  openTimeoutMs?: number;
  /** Tab khác nâng cấp DB: kết nối này đã đóng, app cần báo người dùng tải lại trang. */
  onVersionChange?: () => void;
}

const META_KEY = 'schemaVersion';

interface MetaRecord {
  key: string;
  value: number;
}

/** Thao tác trên các bảng trong một transaction Dexie cụ thể (gọi qua `tx.table`, không dựa vào zone). */
function createDexieOps(tx: Transaction): EngineOps {
  // Kiểu Table của Dexie là generic theo bảng. Ép kiểu một lần ở đây cho gọn.
  const t = (name: RecordTable) => tx.table<TableRecords[RecordTable], string>(name);
  return {
    get: async (table, key) => (await t(table).get(key)) as never,
    getMany: async (table, keys) => (await t(table).bulkGet([...keys])) as never,
    put: async (table, record) => {
      await t(table).put(record);
    },
    putMany: async (table, records) => {
      await t(table).bulkPut([...records]);
    },
    delete: async (table, key) => {
      await t(table).delete(key);
    },
    all: async (table) => (await t(table).toArray()) as never,
    countAll: async (table) => t(table).count(),
    clear: async (table) => {
      await t(table).clear();
    },
    where: async (table, index, value) =>
      (await t(table).where(index).equals(value).toArray()) as never,
    whereAnyOf: async (table, index, values) =>
      (await t(table)
        .where(index)
        .anyOf([...values])
        .toArray()) as never,
    count: async (table, index, value) => t(table).where(index).equals(value).count(),
    deleteWhere: async (table, index, value) => {
      await t(table).where(index).equals(value).delete();
    },
    careTasksByDueDate: async (from, to) => {
      const byDue = tx.table<CareTask, string>('careTasks');
      if (from !== undefined && to !== undefined) {
        return byDue.where('dueDate').between(from, to, true, true).toArray();
      }
      if (from !== undefined) return byDue.where('dueDate').aboveOrEqual(from).toArray();
      if (to !== undefined) return byDue.where('dueDate').belowOrEqual(to).toArray();
      return byDue.toArray();
    },
  };
}

class DexieEngine implements StorageEngine {
  constructor(private readonly db: Dexie) {}

  private async run<R>(
    mode: 'r' | 'rw',
    tables: readonly TableName[],
    fn: (ops: EngineOps) => Promise<R>,
  ): Promise<R> {
    try {
      return await this.db.transaction(mode, [...tables], (tx) => fn(createDexieOps(tx)));
    } catch (error) {
      throw toStorageDataError(error);
    }
  }

  read<R>(tables: readonly TableName[], fn: (ops: EngineOps) => Promise<R>): Promise<R> {
    return this.run('r', tables, fn);
  }

  write<R>(tables: readonly TableName[], fn: (ops: EngineOps) => Promise<R>): Promise<R> {
    return this.run('rw', tables, fn);
  }

  async getSchemaVersion(): Promise<number> {
    try {
      const meta = await this.db.table<MetaRecord, string>('meta').get(META_KEY);
      return meta?.value ?? this.db.verno;
    } catch (error) {
      throw toStorageDataError(error);
    }
  }

  async close(): Promise<void> {
    this.db.close();
  }
}

/**
 * Bọc IDBFactory để nhận ra khi DB trên máy có version cao hơn app.
 * Dexie 4 gặp VersionError sẽ tự mở lại không kèm version (và có thể tự "vá" schema),
 * như vậy là sửa DB của bản mới hơn. Bản bọc chặn lần mở không kèm version đó và báo lại.
 */
function guardFactory(factory: IDBFactory, onTooNew: () => void): IDBFactory {
  return new Proxy(factory, {
    get(target, prop) {
      if (prop === 'open') {
        return (name: string, version?: number) => {
          if (version === undefined) {
            onTooNew();
            throw new DataError('SCHEMA_TOO_NEW', 'Database version is newer than the app');
          }
          return target.open(name, version);
        };
      }
      const value: unknown = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number, onTimeout: () => void): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      onTimeout();
      reject(new DataError('STORAGE_UNAVAILABLE', `Opening the database took longer than ${ms}ms`));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * Mở DB IndexedDB (tạo mới hoặc chạy migration còn thiếu) rồi trả bộ repository.
 * Lỗi (Promise reject) là DataError với code: STORAGE_UNAVAILABLE, SCHEMA_TOO_NEW, MIGRATION_FAILED.
 * Không bao giờ tự xoá DB hay xoá bảng khi gặp lỗi.
 */
export async function openIndexedDbRepositories(
  options: OpenIndexedDbRepositoriesOptions = {},
): Promise<DataRepositories> {
  const steps = options.migrations ?? MIGRATIONS;
  const latestVersion = assertMigrationChain(steps);
  const dbName = options.dbName ?? DB_NAME;
  const openTimeoutMs = options.openTimeoutMs ?? 10_000;

  let factory: IDBFactory | undefined;
  try {
    factory = options.indexedDB ?? (globalThis as { indexedDB?: IDBFactory }).indexedDB;
  } catch (error) {
    throw new DataError('STORAGE_UNAVAILABLE', 'IndexedDB is not accessible', { cause: error });
  }
  if (!factory) throw new DataError('STORAGE_UNAVAILABLE', 'IndexedDB is not available');
  const keyRange =
    options.IDBKeyRange ?? (globalThis as { IDBKeyRange?: typeof IDBKeyRange }).IDBKeyRange;

  let schemaTooNew = false;
  let migrationFailed = false;

  const db = new Dexie(dbName, {
    indexedDB: guardFactory(factory, () => {
      schemaTooNew = true;
    }),
    ...(keyRange ? { IDBKeyRange: keyRange } : {}),
    autoOpen: false,
  });

  for (const step of steps) {
    db.version(step.version)
      .stores({ ...step.stores })
      .upgrade(async (tx) => {
        // Chỉ chạy khi nâng cấp DB đã có. Mọi bước còn thiếu chạy trong CÙNG một transaction nâng cấp.
        try {
          for (const [table, transform] of Object.entries(step.transforms ?? {})) {
            if (!transform) continue;
            const records = await tx.table<PlainRecord>(table).toArray();
            await tx.table<PlainRecord>(table).bulkPut(records.map((r) => transform(r)));
          }
          await tx.table<MetaRecord, string>('meta').put({ key: META_KEY, value: step.version });
        } catch (error) {
          migrationFailed = true;
          throw error;
        }
      });
  }

  // DB mới tạo: Dexie tạo thẳng ở version cuối, ghi Meta trong cùng transaction.
  db.on('populate', (tx) => {
    void tx.table<MetaRecord, string>('meta').put({ key: META_KEY, value: latestVersion });
  });

  // Tab khác cần nâng cấp: đóng kết nối để không chặn, báo cho app. Trả false để bỏ
  // handler mặc định của Dexie (handler đó chỉ đóng DB và ghi console.warn).
  db.on('versionchange', () => {
    db.close();
    options.onVersionChange?.();
    return false;
  });

  try {
    await withTimeout(db.open(), openTimeoutMs, () => db.close());
  } catch (error) {
    db.close();
    if (schemaTooNew) {
      throw new DataError('SCHEMA_TOO_NEW', 'Database was created by a newer app version', {
        cause: error,
      });
    }
    if (migrationFailed) {
      throw new DataError('MIGRATION_FAILED', 'Database migration failed', { cause: error });
    }
    if (error instanceof DataError) throw error;
    throw new DataError('STORAGE_UNAVAILABLE', 'Could not open IndexedDB', { cause: error });
  }

  const engine = new DexieEngine(db);
  let storedVersion: number;
  try {
    storedVersion = await engine.getSchemaVersion();
  } catch (error) {
    db.close();
    throw error;
  }
  if (storedVersion > latestVersion) {
    db.close();
    throw new DataError('SCHEMA_TOO_NEW', 'Database was created by a newer app version');
  }

  return createRepositories(engine, options);
}
