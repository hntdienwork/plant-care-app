import { describe, expect, it } from 'vitest';
import { DataError, isDataError, toStorageDataError } from './errors';

describe('DataError và ánh xạ lỗi bộ lưu trữ', () => {
  it('DataError có code, isDataError phân biệt theo code', () => {
    const error = new DataError('NOT_FOUND', 'x');
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe('NOT_FOUND');
    expect(isDataError(error)).toBe(true);
    expect(isDataError(error, 'NOT_FOUND')).toBe(true);
    expect(isDataError(error, 'VALIDATION')).toBe(false);
    expect(isDataError(new Error('x'))).toBe(false);
  });

  it('QuotaExceededError trực tiếp hoặc bị bọc (inner/cause) -> QUOTA_EXCEEDED', () => {
    const quota = new DOMException('full', 'QuotaExceededError');
    expect(toStorageDataError(quota).code).toBe('QUOTA_EXCEEDED');
    expect(toStorageDataError({ name: 'AbortError', inner: quota }).code).toBe('QUOTA_EXCEEDED');
    expect(toStorageDataError(new Error('wrap', { cause: quota })).code).toBe('QUOTA_EXCEEDED');
  });

  it('DataError (kể cả bị bọc) giữ nguyên; lỗi khác -> STORAGE_UNAVAILABLE', () => {
    const own = new DataError('VALIDATION', 'x');
    expect(toStorageDataError(own)).toBe(own);
    expect(toStorageDataError({ name: 'DataError', inner: own })).toBe(own);
    const other = toStorageDataError(new DOMException('closed', 'InvalidStateError'));
    expect(other.code).toBe('STORAGE_UNAVAILABLE');
  });
});
