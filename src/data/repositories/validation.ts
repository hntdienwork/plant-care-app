import { DataError } from './errors';
import {
  CARE_TASK_ORIGINS,
  CARE_TASK_STATUSES,
  PLANT_STATUSES,
  type CareTask,
  type DataSnapshot,
  type JournalEntry,
  type Photo,
  type Settings,
  type StageHistory,
  type UserPlant,
} from './types';

/**
 * Kiểm tra dữ liệu ở mức cấu trúc (mục 5.3 phân tích T2). Dùng chung cho mọi implementation
 * để hành xử giống nhau. Không kiểm quy tắc nghiệp vụ của form (độ dài tên...) và không kiểm
 * id nội dung tĩnh (speciesSlug, stageKey...) có tồn tại hay không.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const LOCAL_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

/** "YYYY-MM-DD" và là ngày có thật theo lịch (2026-02-30 sai). */
export function isLocalDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const m = LOCAL_DATE_RE.exec(value);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1) return false;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= daysInMonth;
}

/** Chuỗi đúng bằng kết quả `toISOString()` của chính nó. */
export function isIsoDateTime(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const time = Date.parse(value);
  return !Number.isNaN(time) && new Date(time).toISOString() === value;
}

type Check = (value: unknown) => boolean;

const isString: Check = (v) => typeof v === 'string';
const isNonEmptyString: Check = (v) => typeof v === 'string' && v.length > 0;
const isBoolean: Check = (v) => typeof v === 'boolean';
const isBlob: Check = (v) => typeof Blob !== 'undefined' && v instanceof Blob;
const isPositiveInt: Check = (v) => Number.isInteger(v) && (v as number) > 0;
const isNonNegativeInt: Check = (v) => Number.isInteger(v) && (v as number) >= 0;
const isNonNegativeFinite: Check = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const nullable =
  (check: Check): Check =>
  (v) =>
    v === null || check(v);
const oneOf =
  (values: readonly string[]): Check =>
  (v) =>
    typeof v === 'string' && values.includes(v);
const isUuidList: Check = (v) =>
  Array.isArray(v) && v.every((x) => isUuid(x)) && new Set(v).size === v.length;

const BASE_FIELDS: Record<'id' | 'createdAt' | 'updatedAt', Check> = {
  id: isUuid,
  createdAt: isIsoDateTime,
  updatedAt: isIsoDateTime,
};

interface EntitySpec<T> {
  name: string;
  /** Các trường người dùng nhập được (không gồm id, createdAt, updatedAt). */
  fields: Record<string, Check>;
  /** Trường không được đổi qua update (ngoài id/createdAt/updatedAt). */
  fixedOnUpdate: readonly string[];
  /** Ràng buộc liên trường. Trả về thông báo lỗi nếu vi phạm. */
  cross?: (record: T) => string | null;
  hasId: boolean;
}

export const PLANT_SPEC: EntitySpec<UserPlant> = {
  name: 'UserPlant',
  hasId: true,
  fields: {
    speciesSlug: isNonEmptyString,
    name: isNonEmptyString,
    startDate: isLocalDate,
    plantingMethod: isNonEmptyString,
    location: nullable(isString),
    coverPhotoId: nullable(isUuid),
    currentStageKey: isNonEmptyString,
    stageEnteredOn: isLocalDate,
    status: oneOf(PLANT_STATUSES),
    endReason: nullable(isString),
    endedOn: nullable(isLocalDate),
  },
  fixedOnUpdate: [],
  cross: (r) => {
    if ((r.status === 'active') !== (r.endedOn === null)) {
      return 'status must be "active" exactly when endedOn is null';
    }
    if (r.status === 'active' && r.endReason !== null) {
      return 'endReason must be null when status is "active"';
    }
    return null;
  },
};

export const STAGE_HISTORY_SPEC: EntitySpec<StageHistory> = {
  name: 'StageHistory',
  hasId: true,
  fields: {
    plantId: isUuid,
    stageKey: isNonEmptyString,
    enteredOn: isLocalDate,
    exitedOn: nullable(isLocalDate),
  },
  fixedOnUpdate: ['plantId'],
  cross: (r) =>
    r.exitedOn !== null && r.exitedOn < r.enteredOn ? 'exitedOn must be >= enteredOn' : null,
};

export const CARE_TASK_SPEC: EntitySpec<CareTask> = {
  name: 'CareTask',
  hasId: true,
  fields: {
    plantId: isUuid,
    templateId: nullable(isNonEmptyString),
    stageKey: nullable(isNonEmptyString),
    type: isNonEmptyString,
    title: isNonEmptyString,
    dueDate: isLocalDate,
    status: oneOf(CARE_TASK_STATUSES),
    completedAt: nullable(isIsoDateTime),
    origin: oneOf(CARE_TASK_ORIGINS),
    occurrenceDate: nullable(isLocalDate),
    autoSkipped: isBoolean,
  },
  fixedOnUpdate: ['plantId', 'occurrenceDate'],
  cross: (r) => {
    const handled = r.status === 'done' || r.status === 'skipped';
    if (handled !== (r.completedAt !== null)) {
      return 'completedAt must be set exactly when status is "done" or "skipped"';
    }
    if (r.autoSkipped && r.status !== 'skipped') {
      return 'autoSkipped can only be true when status is "skipped"';
    }
    return null;
  },
};

export const JOURNAL_SPEC: EntitySpec<JournalEntry> = {
  name: 'JournalEntry',
  hasId: true,
  fields: {
    plantId: isUuid,
    date: isLocalDate,
    note: isString,
    heightCm: nullable(isNonNegativeFinite),
    photoIds: isUuidList,
    stageKey: nullable(isNonEmptyString),
  },
  fixedOnUpdate: ['plantId'],
};

/** Trường nhập của Photo. `sizeBytes` do repository tự tính nên kiểm riêng. */
export const PHOTO_SPEC: EntitySpec<Photo> = {
  name: 'Photo',
  hasId: true,
  fields: {
    blob: isBlob,
    thumbnail: isBlob,
    mimeType: isNonEmptyString,
    width: isPositiveInt,
    height: isPositiveInt,
  },
  fixedOnUpdate: [],
};

export const SETTINGS_SPEC: EntitySpec<Settings> = {
  name: 'Settings',
  hasId: false,
  fields: {
    welcomeSeenAt: nullable(isIsoDateTime),
    lastBackupAt: nullable(isIsoDateTime),
  },
  fixedOnUpdate: [],
};

function validationError(entity: string, detail: string): DataError {
  return new DataError('VALIDATION', `${entity}: ${detail}`);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Đầu vào của create: object thuần, chỉ chứa trường nhập được của entity. */
export function assertCreateInput<T>(spec: EntitySpec<T>, input: unknown): void {
  if (!isPlainObject(input)) throw validationError(spec.name, 'input must be an object');
  for (const key of Object.keys(input)) {
    if (!Object.hasOwn(spec.fields, key))
      throw validationError(spec.name, `unknown or read-only key "${key}"`);
  }
}

/** Patch của update: không chứa id/createdAt/updatedAt, trường cố định (plantId) hay key lạ. */
export function assertPatch<T>(spec: EntitySpec<T>, patch: unknown): void {
  if (!isPlainObject(patch)) throw validationError(spec.name, 'patch must be an object');
  for (const key of Object.keys(patch)) {
    if (!Object.hasOwn(spec.fields, key) || spec.fixedOnUpdate.includes(key)) {
      throw validationError(spec.name, `key "${key}" cannot be changed`);
    }
  }
}

/** Kiểm tra bản ghi đầy đủ (sau khi tạo hoặc áp patch). */
export function assertRecord<T>(
  spec: EntitySpec<T>,
  record: T,
  extraFields?: Record<string, Check>,
): void {
  const rec = record as Record<string, unknown>;
  const checks: Record<string, Check> = {
    ...(spec.hasId ? BASE_FIELDS : { createdAt: isIsoDateTime, updatedAt: isIsoDateTime }),
    ...spec.fields,
    ...extraFields,
  };
  for (const key of Object.keys(rec)) {
    if (!Object.hasOwn(checks, key)) throw validationError(spec.name, `unknown key "${key}"`);
  }
  for (const [key, check] of Object.entries(checks)) {
    if (!Object.hasOwn(rec, key) || !check(rec[key])) {
      throw validationError(spec.name, `invalid value for "${key}"`);
    }
  }
  if ((rec.updatedAt as string) < (rec.createdAt as string)) {
    throw validationError(spec.name, 'updatedAt must be >= createdAt');
  }
  const crossError = spec.cross?.(record);
  if (crossError) throw validationError(spec.name, crossError);
}

export const PHOTO_EXTRA_FIELDS: Record<string, Check> = { sizeBytes: isNonNegativeInt };

/** T8 (FR-12): ảnh trong bản sao lưu. Danh sách MIME đóng, không có SVG hay HTML. */
const BACKUP_IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_BACKUP_PHOTO_BYTES = 20 * 1024 * 1024;

export function isBackupImageType(type: unknown): type is string {
  return typeof type === 'string' && BACKUP_IMAGE_TYPES.includes(type);
}

/** Ảnh có đưa vào được bản sao lưu không (và khôi phục lại được từ đó). */
export function isBackupPhoto(photo: Photo): boolean {
  return (
    [photo.mimeType, photo.blob.type, photo.thumbnail.type].every(isBackupImageType) &&
    photo.blob.size + photo.thumbnail.size <= MAX_BACKUP_PHOTO_BYTES
  );
}

function assertRecords<T extends { id: string }>(
  spec: EntitySpec<T>,
  records: unknown,
  extraFields?: Record<string, Check>,
): Set<string> {
  if (!Array.isArray(records)) throw validationError(spec.name, 'records must be an array');
  const ids = new Set<string>();
  for (const record of records as unknown[]) {
    if (!isPlainObject(record)) throw validationError(spec.name, 'record must be an object');
    assertRecord(spec, record as unknown as T, extraFields);
    const { id } = record as unknown as T;
    if (ids.has(id)) throw validationError(spec.name, `duplicate id ${id}`);
    ids.add(id);
  }
  return ids;
}

/**
 * T8: kiểm toàn bộ dữ liệu trước khi thay kho: từng bản ghi, id trùng, bản ghi con phải thuộc một cây có trong dữ liệu.
 * Tham chiếu tới ảnh không có thì chấp nhận (FR-10).
 */
export function assertSnapshot(snapshot: DataSnapshot): void {
  if (!isPlainObject(snapshot)) throw validationError('Snapshot', 'must be an object');
  const plantIds = assertRecords(PLANT_SPEC, snapshot.plants);
  assertRecords(STAGE_HISTORY_SPEC, snapshot.stageHistory);
  assertRecords(CARE_TASK_SPEC, snapshot.careTasks);
  assertRecords(JOURNAL_SPEC, snapshot.journal);
  assertRecords(PHOTO_SPEC, snapshot.photos, PHOTO_EXTRA_FIELDS);
  if (snapshot.settings !== null) {
    if (!isPlainObject(snapshot.settings)) throw validationError('Settings', 'must be an object');
    assertRecord(SETTINGS_SPEC, snapshot.settings);
  }
  if (!snapshot.photos.every(isBackupPhoto)) {
    throw validationError('Photo', 'unsupported image type or too large');
  }
  for (const { plantId } of [
    ...snapshot.stageHistory,
    ...snapshot.careTasks,
    ...snapshot.journal,
  ]) {
    if (!plantIds.has(plantId)) {
      throw new DataError('MISSING_REFERENCE', `UserPlant ${plantId} does not exist`);
    }
  }
}

/** Kiểm tra tham số id / danh sách id truyền vào phương thức. */
export function assertIdArg(entity: string, id: unknown): asserts id is string {
  if (typeof id !== 'string') throw validationError(entity, 'id must be a string');
}

export function assertIdListArg(entity: string, ids: unknown): asserts ids is string[] {
  if (!Array.isArray(ids) || !ids.every((x) => typeof x === 'string')) {
    throw validationError(entity, 'ids must be an array of strings');
  }
}

export function assertEnumListArg(
  entity: string,
  values: unknown,
  allowed: readonly string[],
): asserts values is string[] {
  if (
    !Array.isArray(values) ||
    !values.every((v) => typeof v === 'string' && allowed.includes(v))
  ) {
    throw validationError(entity, 'invalid status filter');
  }
}

export function assertOptionalLocalDateArg(entity: string, name: string, value: unknown): void {
  if (value !== undefined && !isLocalDate(value)) {
    throw validationError(entity, `"${name}" must be a LocalDate (YYYY-MM-DD)`);
  }
}

export function assertFilterObject(entity: string, value: unknown): void {
  if (value !== undefined && !isPlainObject(value)) {
    throw validationError(entity, 'filter must be an object');
  }
}
