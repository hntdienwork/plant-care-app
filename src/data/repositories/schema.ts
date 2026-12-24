/**
 * schemaVersion và danh sách migration (mục 6 phân tích T2). File này KHÔNG phụ thuộc Dexie:
 * hàm biến đổi là hàm thuần trên object bản ghi, để T8 dùng lại khi nhập file sao lưu cũ.
 *
 * QUY TẮC (đọc thêm src/data/repositories/README.md):
 * - Mọi thay đổi với dữ liệu đã lưu (thêm/bớt/đổi tên/đổi kiểu/đổi nghĩa trường, thêm/bớt bảng
 *   hoặc index) phải tăng CURRENT_SCHEMA_VERSION đúng 1 và THÊM một bước vào cuối MIGRATIONS.
 * - Danh sách chỉ-thêm: đã phát hành thì không sửa, không xoá bước cũ.
 */

/** Tên DB cố định (K8). KHÔNG ĐƯỢC ĐỔI: đổi tên là mất toàn bộ dữ liệu người dùng. */
export const DB_NAME = 'vuon-nha';

/** Một con số duy nhất cho: version DB, Meta.schemaVersion, schemaVersion của file sao lưu (T8). */
export const CURRENT_SCHEMA_VERSION = 2;

/** Tên các bảng lưu dữ liệu người dùng. `meta` là bảng nội bộ. */
export const USER_TABLES = [
  'plants',
  'stageHistory',
  'careTasks',
  'journal',
  'photos',
  'settings',
] as const;
export type UserTableName = (typeof USER_TABLES)[number];
export type TableName = UserTableName | 'meta';

/** Bản ghi ở dạng object thuần (đầu vào/đầu ra của hàm biến đổi). */
export type PlainRecord = Record<string, unknown>;
export type RecordTransform = (record: PlainRecord) => PlainRecord;

export interface MigrationStep {
  /** Version đích của bước này. Bước đầu tiên là 1, mỗi bước tăng đúng 1. */
  version: number;
  /**
   * Khai báo bảng/index ở version này, theo cú pháp khai báo store của Dexie
   * (khoá chính đứng đầu, `*` = multiEntry). Chỉ cần ghi bảng thay đổi; `null` = xoá bảng.
   */
  stores: Readonly<Record<string, string | null>>;
  /** Hàm biến đổi bản ghi từ version trước (nếu cần), theo bảng. Phải là hàm thuần. */
  transforms?: Readonly<Partial<Record<string, RecordTransform>>>;
}

/** Chuỗi migration thật của app. CHỈ THÊM vào cuối. */
export const MIGRATIONS: readonly MigrationStep[] = [
  {
    version: 1,
    stores: {
      plants: 'id, createdAt, coverPhotoId',
      stageHistory: 'id, plantId',
      careTasks: 'id, plantId, dueDate',
      journal: 'id, plantId, *photoIds',
      photos: 'id',
      settings: 'id',
      meta: 'key',
    },
  },
  {
    // T6: ngày gốc theo lịch và cờ "app tự bỏ qua" của CareTask. Chỉ thêm trường, không đổi index.
    version: 2,
    stores: {},
    transforms: {
      careTasks: (record) => ({ ...record, occurrenceDate: null, autoSkipped: false }),
    },
  },
];

/**
 * Kiểm tra chuỗi migration hợp lệ: bắt đầu từ 1, liên tục, không trùng, không nhảy cóc.
 * Trả về version cuối cùng.
 */
export function assertMigrationChain(steps: readonly MigrationStep[]): number {
  if (steps.length === 0) throw new Error('Migration chain is empty');
  steps.forEach((step, index) => {
    if (step.version !== index + 1) {
      throw new Error(
        `Migration chain must be continuous from 1: step #${index} has version ${step.version}`,
      );
    }
  });
  return steps.length;
}

/**
 * Áp các hàm biến đổi của một bảng cho bản ghi từ `fromVersion` lên `toVersion`.
 * Hàm thuần: không đụng tới bộ lưu trữ (dùng được cho file sao lưu ở T8).
 */
export function migrateRecord(
  table: string,
  record: PlainRecord,
  fromVersion: number,
  toVersion: number,
  steps: readonly MigrationStep[] = MIGRATIONS,
): PlainRecord {
  let current = record;
  for (const step of steps) {
    if (step.version > fromVersion && step.version <= toVersion) {
      const transform = step.transforms?.[table];
      if (transform) current = transform(current);
    }
  }
  return current;
}
