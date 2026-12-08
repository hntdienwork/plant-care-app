/** Mục 9.2: mã lỗi ổn định, test bám vào mã (không bám vào message). */
export const CONTENT_ERROR_CODES = [
  // Cấu trúc (pha 1)
  'SCHEMA_INVALID',
  'SOURCES_MISSING',
  'SOURCES_EMPTY',
  'VALUE_SOURCES_MISSING',
  'VALUE_SOURCES_EMPTY',
  'MEASURE_EMPTY',
  'SOURCE_FIELD_MISSING',
  'SOURCE_DATE_INVALID',
  // Measure (pha 2)
  'MEASURE_RANGE_INVALID',
  'MEASURE_OUT_OF_BOUNDS',
  'MEASURE_UNIT_MISMATCH',
  // URL / nguồn (pha 2)
  'URL_INVALID_CHARS',
  'URL_NOT_ABSOLUTE',
  'URL_NOT_HTTPS',
  'URL_HAS_CREDENTIALS',
  'URL_BAD_PORT',
  'DOMAIN_NOT_WHITELISTED',
  'TIER_MISMATCH',
  'GOV_UNIT_MISSING',
  'SOURCE_DATE_FUTURE',
  'SOURCE_DUPLICATE_ID',
  'SOURCE_DUPLICATE_URL',
  'SOURCE_UNUSED',
  // Tham chiếu / toàn vẹn (pha 2)
  'SOURCE_REF_MISSING',
  'SOURCE_REF_DUPLICATE',
  'MEASURE_SOURCE_NOT_IN_BLOCK',
  'MEASURE_SOURCE_REPEATED',
  'MEASURE_VALUE_DUPLICATE',
  'KEY_DUPLICATE',
  'PLANTING_START_STAGE_MISSING',
  'IMAGE_ATTRIBUTION_MISSING',
  // Whitelist (pha 0)
  'WL_DOMAIN_INVALID',
  'WL_DOMAIN_DUPLICATE',
  'WL_DOMAIN_TOO_GENERIC',
  'WL_SCOPE_INVALID',
  'WL_EVIDENCE_MISMATCH',
  'WL_FIELD_MISSING',
  'WL_SCHEMA_INVALID',
  // Đọc đĩa (tools)
  'FILE_PARSE_ERROR',
  'FILE_NAME_MISMATCH',
  'FILE_UNEXPECTED',
] as const;

export type ContentErrorCode = (typeof CONTENT_ERROR_CODES)[number];

/** Nơi hiển thị khi lỗi không thuộc khối nào của cây (vd `slug`, `illustration`). */
export const PLANT_LEVEL = '(cây)';

export interface ContentError {
  code: ContentErrorCode;
  /** Slug cây (hoặc `#<chỉ số>` nếu cây chưa có slug hợp lệ). */
  plant?: string;
  sourceId?: string;
  /** Domain của mục whitelist lỗi. */
  domain?: string;
  /** Tên file khi lỗi đến từ việc đọc đĩa. */
  file?: string;
  /** Đường dẫn đầy đủ, dùng tên định danh thay chỉ số khi có: `['stages','[gieo-hat]','steps','[1]','sources','[0]']`. */
  path: string[];
  blockPath: string;
  field: string;
  message: string;
}

/** Tách `stages[gieo-hat].steps[1].sources[0]` thành các đoạn (đoạn chỉ số giữ nguyên dấu ngoặc). */
export function splitPath(text: string): string[] {
  return text.match(/[^.[\]]+|\[[^\]]*\]/g) ?? [];
}

/** Ghép đường dẫn: đoạn bắt đầu bằng `[` nối thẳng, đoạn khác ngăn bằng dấu chấm. */
export function formatPath(path: readonly string[]): string {
  let out = '';
  for (const segment of path) {
    if (segment.startsWith('[') || out === '') out += segment;
    else out += `.${segment}`;
  }
  return out;
}

/** Mục 9.1: một dòng cho mỗi lỗi, cấu trúc cố định. */
export function formatError(error: ContentError): string {
  const field = error.field === '' ? '-' : error.field;
  if (error.code.startsWith('WL_')) {
    return `[whitelist] ${error.code} | domain=${error.domain ?? '-'} | trường=${field} | ${error.message}`;
  }
  if (error.file !== undefined) {
    return `[nội dung] ${error.code} | file=${error.file} | ${error.message}`;
  }
  if (error.plant !== undefined) {
    return `[nội dung] ${error.code} | cây=${error.plant} | khối=${error.blockPath} | trường=${field} | ${error.message}`;
  }
  if (error.sourceId !== undefined) {
    return `[nội dung] ${error.code} | nguồn=${error.sourceId} | trường=${field} | ${error.message}`;
  }
  return `[nội dung] ${error.code} | trường=${field} | ${error.message}`;
}

export function formatErrors(errors: readonly ContentError[]): string[] {
  return errors.map(formatError);
}
