/** Mã lỗi chung của tầng dữ liệu (mục 5.4). UI và test phân biệt lỗi bằng `code`. */
export type DataErrorCode =
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'MISSING_REFERENCE'
  | 'REFERENCED'
  | 'QUOTA_EXCEEDED'
  | 'STORAGE_UNAVAILABLE'
  | 'SCHEMA_TOO_NEW'
  | 'MIGRATION_FAILED';

/** Lỗi của tầng dữ liệu. `message` dùng cho log (tiếng Anh), không hiển thị cho người dùng. */
export class DataError extends Error {
  readonly code: DataErrorCode;

  constructor(code: DataErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'DataError';
    this.code = code;
  }
}

export function isDataError(error: unknown, code?: DataErrorCode): error is DataError {
  return error instanceof DataError && (code === undefined || error.code === code);
}

/**
 * Tìm tên lỗi trong chuỗi lỗi lồng nhau (`inner` của Dexie, `cause` chuẩn).
 * Dùng để nhận ra QuotaExceededError kể cả khi bị bọc lại.
 */
export function hasErrorName(error: unknown, name: string, depth = 0): boolean {
  if (depth > 5 || typeof error !== 'object' || error === null) return false;
  const e = error as { name?: unknown; inner?: unknown; cause?: unknown };
  if (e.name === name) return true;
  return hasErrorName(e.inner, name, depth + 1) || hasErrorName(e.cause, name, depth + 1);
}

/**
 * Chuyển lỗi của bộ lưu trữ thành DataError. DataError giữ nguyên.
 * QuotaExceededError (kể cả bị bọc) -> QUOTA_EXCEEDED. Lỗi khác của bộ lưu trữ -> STORAGE_UNAVAILABLE.
 */
export function toStorageDataError(error: unknown): DataError {
  if (error instanceof DataError) return error;
  if (hasErrorName(error, 'QuotaExceededError')) {
    return new DataError('QUOTA_EXCEEDED', 'Storage quota exceeded', { cause: error });
  }
  return new DataError('STORAGE_UNAVAILABLE', 'Storage operation failed', { cause: error });
}
