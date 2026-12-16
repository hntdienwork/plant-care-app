/**
 * Giới hạn và kích thước ảnh (mục 9 kế hoạch gốc, FR-30 của T5). Hàm thuần (A3), dùng lại cho T7.
 * Phần giải mã/vẽ ảnh thật nằm ở `src/lib/image-resize.ts` (cần trình duyệt).
 */

/** 10 MB = 10 × 1024 × 1024 byte. File lớn hơn bị từ chối. */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
/** Cạnh dài tối đa của bản lưu chính. */
export const RESIZED_MAX_EDGE = 1600;
/** Cạnh dài tối đa của thumbnail. */
export const THUMBNAIL_MAX_EDGE = 400;

export interface Size {
  width: number;
  height: number;
}

/** Thu nhỏ giữ tỉ lệ để cạnh dài <= maxEdge. Không phóng to ảnh nhỏ hơn. */
export function fitWithin(size: Size, maxEdge: number): Size {
  const { width, height } = size;
  if (!(width > 0) || !(height > 0)) throw new RangeError('Kích thước ảnh phải lớn hơn 0');
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { width, height };
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Kích thước bản lưu chính (<= 1600) và thumbnail (<= 400) từ kích thước ảnh gốc. */
export function photoTargetSizes(original: Size): { resized: Size; thumbnail: Size } {
  return {
    resized: fitWithin(original, RESIZED_MAX_EDGE),
    thumbnail: fitWithin(original, THUMBNAIL_MAX_EDGE),
  };
}

export type ImageProblem = 'too-large' | 'not-image' | 'unreadable';

export const IMAGE_PROBLEM_MESSAGES: Readonly<Record<ImageProblem, string>> = {
  'too-large': 'Ảnh quá lớn (tối đa 10MB).',
  'not-image': 'Không đọc được ảnh này. Hãy chọn ảnh JPEG, PNG hoặc WebP.',
  unreadable: 'Không đọc được ảnh này. Hãy chọn ảnh JPEG, PNG hoặc WebP.',
};

/**
 * Kiểm file trước khi giải mã: quá 10 MB, hoặc MIME khai báo không phải ảnh. MIME rỗng (một số trình duyệt với
 * HEIC) vẫn cho thử giải mã. Trả null nếu được thử giải mã.
 */
export function checkImageFile(file: { size: number; type: string }): ImageProblem | null {
  if (file.size > MAX_IMAGE_BYTES) return 'too-large';
  if (file.type !== '' && !file.type.toLowerCase().startsWith('image/')) return 'not-image';
  return null;
}
