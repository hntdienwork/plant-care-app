import { useEffect, useRef } from 'react';

interface BlobImageProps {
  blob: Blob;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  /** Trình duyệt không giải mã được ảnh. */
  onError?: () => void;
}

/**
 * Ảnh từ Blob (ảnh người dùng lưu trong IndexedDB). Object URL tạo khi gắn ảnh và được giải phóng khi
 * đổi Blob hoặc gỡ component (NFR-5), nên không rò rỉ URL.
 */
export function BlobImage({ blob, alt, className, width, height, onError }: BlobImageProps) {
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    if (!img) return;
    const url = URL.createObjectURL(blob);
    img.src = url;
    return () => {
      img.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
  }, [blob]);

  return (
    <img
      ref={ref}
      alt={alt}
      data-blob-image
      {...(onError ? { onError } : {})}
      {...(className ? { className } : {})}
      {...(width ? { width } : {})}
      {...(height ? { height } : {})}
    />
  );
}
