import type { TableName } from './schema';
import type { CareTask, JournalEntry, Photo, Settings, StageHistory, UserPlant } from './types';

/**
 * Lớp lưu trữ tối thiểu mà logic repository dùng chung (createRepositories) cần.
 * Mỗi implementation (IndexedDB, in-memory) chỉ viết lớp này, nên quy tắc kiểm tra,
 * tham chiếu, R8 và dọn ảnh giống hệt nhau giữa các implementation. Nội bộ, không export công khai.
 */

/** Settings lưu kèm khoá cố định của bản ghi đơn. */
export type StoredSettings = Settings & { id: typeof SETTINGS_KEY };
export const SETTINGS_KEY = 'settings';

export interface TableRecords {
  plants: UserPlant;
  stageHistory: StageHistory;
  careTasks: CareTask;
  journal: JournalEntry;
  photos: Photo;
  settings: StoredSettings;
}
export type RecordTable = keyof TableRecords;

/** Index có trên từng bảng (khai báo ở schema.ts). `photoIds` là multiEntry. */
export interface TableIndexes {
  plants: 'coverPhotoId';
  stageHistory: 'plantId';
  careTasks: 'plantId';
  journal: 'plantId' | 'photoIds';
  photos: never;
  settings: never;
}

export interface EngineOps {
  get<T extends RecordTable>(table: T, key: string): Promise<TableRecords[T] | undefined>;
  getMany<T extends RecordTable>(
    table: T,
    keys: readonly string[],
  ): Promise<(TableRecords[T] | undefined)[]>;
  put<T extends RecordTable>(table: T, record: TableRecords[T]): Promise<void>;
  putMany<T extends RecordTable>(table: T, records: readonly TableRecords[T][]): Promise<void>;
  delete(table: RecordTable, key: string): Promise<void>;
  all<T extends RecordTable>(table: T): Promise<TableRecords[T][]>;
  countAll(table: RecordTable): Promise<number>;
  /** Xoá mọi bản ghi của bảng (giữ bảng). */
  clear(table: RecordTable): Promise<void>;
  /** Bản ghi có index bằng `value` (với multiEntry: mảng chứa `value`). Dùng index, không quét bảng. */
  where<T extends RecordTable>(
    table: T,
    index: TableIndexes[T],
    value: string,
  ): Promise<TableRecords[T][]>;
  /** Như `where` nhưng với nhiều giá trị. */
  whereAnyOf<T extends RecordTable>(
    table: T,
    index: TableIndexes[T],
    values: readonly string[],
  ): Promise<TableRecords[T][]>;
  count<T extends RecordTable>(table: T, index: TableIndexes[T], value: string): Promise<number>;
  deleteWhere<T extends RecordTable>(
    table: T,
    index: TableIndexes[T],
    value: string,
  ): Promise<void>;
  /** CareTask có dueDate trong khoảng [from, to] (bao gồm, bỏ trống = không giới hạn). Dùng index dueDate. */
  careTasksByDueDate(from: string | undefined, to: string | undefined): Promise<CareTask[]>;
}

export interface StorageEngine {
  /** Chạy `fn` trong một transaction chỉ đọc trên các bảng liệt kê. */
  read<R>(tables: readonly TableName[], fn: (ops: EngineOps) => Promise<R>): Promise<R>;
  /**
   * Chạy `fn` trong MỘT transaction đọc-ghi trên các bảng liệt kê. `fn` lỗi thì không có gì được ghi.
   * Trong `fn` chỉ được await các thao tác của `ops` (yêu cầu của transaction IndexedDB).
   */
  write<R>(tables: readonly TableName[], fn: (ops: EngineOps) => Promise<R>): Promise<R>;
  getSchemaVersion(): Promise<number>;
  close(): Promise<void>;
}
