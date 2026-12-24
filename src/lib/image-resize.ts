/**
 * Xử lý ảnh người dùng chọn (FR-30 của T5): kiểm file, giải mã, thu nhỏ, tạo thumbnail.
 * Dùng chung cho ảnh đại diện và ảnh nhật ký (T7), không gắn vào component nào. Cần trình duyệt (canvas); unit test chỉ kiểm
 * phần tính kích thước ở `src/domain/image-size.ts`, phần này kiểm bằng e2e Chromium (RR4).
 */
import {
  checkImageFile,
  photoTargetSizes,
  type ImageProblem,
  type Size,
} from '../domain/image-size';

export class ImageProcessingError extends Error {
  readonly problem: ImageProblem;

  constructor(problem: ImageProblem, options?: { cause?: unknown }) {
    super(`Image processing failed: ${problem}`, options);
    this.name = 'ImageProcessingError';
    this.problem = problem;
  }
}

/** Kết quả gán thẳng được vào `photos.create` (NewPhoto). */
export interface ProcessedImage {
  blob: Blob;
  thumbnail: Blob;
  mimeType: string;
  /** Kích thước của `blob` (bản đã thu nhỏ). */
  width: number;
  height: number;
}

const OUTPUT_TYPE = 'image/jpeg';
const OUTPUT_QUALITY = 0.85;

interface DecodedImage {
  source: CanvasImageSource;
  size: Size;
  release: () => void;
}

/**
 * Giải mã bằng createImageBitmap; trình duyệt không hỗ trợ định dạng đó thì thử qua <img> (vd HEIC trên Safari).
 * T7 (FR-12): nêu rõ hướng theo EXIF, vì mặc định của trình duyệt cũ là bỏ qua. Trình duyệt không nhận tuỳ chọn này
 * thì ném lỗi và rơi về <img>, vốn đã xoay theo EXIF.
 */
async function decode(file: Blob): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        size: { width: bitmap.width, height: bitmap.height },
        release: () => bitmap.close(),
      };
    } catch {
      // Thử cách dưới.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (!(img.naturalWidth > 0) || !(img.naturalHeight > 0)) throw new Error('empty image');
    return {
      source: img,
      size: { width: img.naturalWidth, height: img.naturalHeight },
      release: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw new ImageProcessingError('unreadable', { cause: error });
  }
}

function render(source: CanvasImageSource, size: Size): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (!context) return Promise.reject(new ImageProcessingError('unreadable'));
  // JPEG không có kênh trong suốt: nền trắng để ảnh PNG trong suốt không thành nền đen.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, size.width, size.height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, size.width, size.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new ImageProcessingError('unreadable'))),
      OUTPUT_TYPE,
      OUTPUT_QUALITY,
    );
  });
}

/**
 * Kiểm (<= 10 MB, là ảnh), giải mã, lưu bản cạnh dài <= 1600px và thumbnail cạnh dài <= 400px, giữ tỉ lệ,
 * không phóng to. @throws ImageProcessingError
 */
export async function processImageFile(file: Blob): Promise<ProcessedImage> {
  const problem = checkImageFile(file);
  if (problem) throw new ImageProcessingError(problem);
  const decoded = await decode(file);
  try {
    const { resized, thumbnail } = photoTargetSizes(decoded.size);
    const blob = await render(decoded.source, resized);
    const thumb = await render(decoded.source, thumbnail);
    return {
      blob,
      thumbnail: thumb,
      mimeType: blob.type || OUTPUT_TYPE,
      width: resized.width,
      height: resized.height,
    };
  } catch (error) {
    if (error instanceof ImageProcessingError) throw error;
    throw new ImageProcessingError('unreadable', { cause: error });
  } finally {
    decoded.release();
  }
}
