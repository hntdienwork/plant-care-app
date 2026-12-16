import { describe, expect, it } from 'vitest';
import {
  checkImageFile,
  fitWithin,
  IMAGE_PROBLEM_MESSAGES,
  MAX_IMAGE_BYTES,
  photoTargetSizes,
} from './image-size';

describe('AC-T5-9a: kích thước ảnh và kiểm file', () => {
  it.each([
    [4000, 3000, { width: 1600, height: 1200 }, { width: 400, height: 300 }],
    [3000, 4000, { width: 1200, height: 1600 }, { width: 300, height: 400 }],
    [800, 600, { width: 800, height: 600 }, { width: 400, height: 300 }],
    [300, 200, { width: 300, height: 200 }, { width: 300, height: 200 }],
    [3000, 2000, { width: 1600, height: 1067 }, { width: 400, height: 267 }],
    [1600, 1600, { width: 1600, height: 1600 }, { width: 400, height: 400 }],
  ])('%ix%i', (width, height, resized, thumbnail) => {
    expect(photoTargetSizes({ width, height })).toEqual({ resized, thumbnail });
  });

  it('không phóng to, cạnh rất mỏng vẫn >= 1px, kích thước sai thì ném lỗi', () => {
    expect(fitWithin({ width: 10, height: 10 }, 400)).toEqual({ width: 10, height: 10 });
    expect(fitWithin({ width: 10000, height: 1 }, 400)).toEqual({ width: 400, height: 1 });
    expect(() => fitWithin({ width: 0, height: 10 }, 400)).toThrow(RangeError);
  });

  it('10 MB đúng biên hợp lệ, 10 MB + 1 byte lỗi', () => {
    expect(MAX_IMAGE_BYTES).toBe(10 * 1024 * 1024);
    expect(checkImageFile({ size: MAX_IMAGE_BYTES, type: 'image/jpeg' })).toBeNull();
    expect(checkImageFile({ size: MAX_IMAGE_BYTES + 1, type: 'image/jpeg' })).toBe('too-large');
    expect(IMAGE_PROBLEM_MESSAGES['too-large']).toBe('Ảnh quá lớn (tối đa 10MB).');
  });

  it('MIME text/plain lỗi; ảnh JPEG/PNG/WebP/HEIC và MIME rỗng được thử giải mã', () => {
    expect(checkImageFile({ size: 10, type: 'text/plain' })).toBe('not-image');
    expect(IMAGE_PROBLEM_MESSAGES['not-image']).toBe(
      'Không đọc được ảnh này. Hãy chọn ảnh JPEG, PNG hoặc WebP.',
    );
    for (const type of ['image/jpeg', 'image/png', 'image/webp', 'image/heic', '']) {
      expect(checkImageFile({ size: 10, type }), type).toBeNull();
    }
  });
});
