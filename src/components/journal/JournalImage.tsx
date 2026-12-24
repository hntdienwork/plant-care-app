import { useState } from 'react';
import { PHOTO_BROKEN_NOTE } from '../../lib/journal-format';
import { BlobImage } from '../my-plants/BlobImage';

interface JournalImageProps {
  /** null khi bản ghi ảnh không còn. */
  blob: Blob | null;
  alt: string;
  className: string;
  /** Lớp của khung thay thế khi không hiện được ảnh. */
  fallbackClassName: string;
  width?: number;
  height?: number;
}

/** Ảnh nhật ký. Thiếu bản ghi hoặc không giải mã được thì hiện chữ thay thế (FR-26). */
export function JournalImage(props: JournalImageProps) {
  const { blob, alt, className, fallbackClassName, width, height } = props;
  const [failed, setFailed] = useState<Blob | null>(null);
  if (!blob || failed === blob) {
    return (
      <span className={fallbackClassName} data-photo-broken>
        {PHOTO_BROKEN_NOTE}
      </span>
    );
  }
  return (
    <BlobImage
      blob={blob}
      alt={alt}
      className={className}
      onError={() => setFailed(blob)}
      {...(width ? { width } : {})}
      {...(height ? { height } : {})}
    />
  );
}
