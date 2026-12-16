import { useId, useRef, useState, type ChangeEvent } from 'react';
import { IMAGE_PROBLEM_MESSAGES } from '../../domain/image-size';
import { ImageProcessingError, type ProcessedImage } from '../../lib/image-resize';
import { BlobImage } from './BlobImage';
import { SECONDARY_BUTTON } from './buttons';

export type ImageProcessor = (file: Blob) => Promise<ProcessedImage>;

interface CoverPhotoFieldProps {
  /** Ảnh đang hiển thị xem trước (ảnh mới chọn hoặc ảnh hiện tại), null nếu không có. */
  preview: Blob | null;
  /** Dùng cho alt "Ảnh của <tên cây>". */
  plantName: string;
  /** Xử lý file (mặc định: processImageFile). Test tiêm hàm giả vì jsdom không có canvas. */
  processImage: ImageProcessor;
  /** Đã chọn và xử lý xong ảnh mới. */
  onSelect: (image: ProcessedImage) => void;
  /** Bấm "Bỏ ảnh". */
  onRemove: () => void;
  /** Báo trạng thái đang xử lý ảnh (form vô hiệu nút Lưu trong lúc này). */
  onBusyChange: (busy: boolean) => void;
  disabled?: boolean;
}

/** FR-30: chọn 1 ảnh (camera hoặc thư viện ảnh), xem trước, "Bỏ ảnh", báo lỗi tiếng Việt. */
export function CoverPhotoField({
  preview,
  plantName,
  processImage,
  onSelect,
  onRemove,
  onBusyChange,
  disabled = false,
}: CoverPhotoFieldProps) {
  const inputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const requestRef = useRef(0);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Cho phép chọn lại cùng một file sau khi bỏ ảnh.
    event.target.value = '';
    if (!file) return;
    const request = ++requestRef.current;
    setError(null);
    setBusy(true);
    onBusyChange(true);
    try {
      const image = await processImage(file);
      if (request === requestRef.current) onSelect(image);
    } catch (e) {
      if (request === requestRef.current) {
        const problem = e instanceof ImageProcessingError ? e.problem : 'unreadable';
        setError(IMAGE_PROBLEM_MESSAGES[problem]);
      }
    } finally {
      if (request === requestRef.current) {
        setBusy(false);
        onBusyChange(false);
      }
    }
  }

  return (
    <div className="mt-5" data-field="photo">
      <label htmlFor={inputId} className="text-sm font-semibold text-slate-900">
        Ảnh đại diện (tuỳ chọn)
      </label>
      {preview && (
        <div className="mt-2 flex flex-wrap items-end gap-3">
          <BlobImage
            blob={preview}
            alt={`Ảnh của ${plantName}`}
            className="h-32 w-32 rounded-lg bg-slate-100 object-cover"
          />
          <button
            type="button"
            className={SECONDARY_BUTTON}
            disabled={disabled || busy}
            onClick={() => {
              setError(null);
              onRemove();
            }}
          >
            Bỏ ảnh
          </button>
        </div>
      )}
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/*"
        disabled={disabled || busy}
        onChange={(event) => void handleChange(event)}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        className="mt-2 block w-full min-w-0 text-sm text-slate-700 file:mr-3 file:min-h-11 file:rounded-lg file:border file:border-green-800 file:bg-white file:px-4 file:font-semibold file:text-green-800"
      />
      {busy && (
        <p className="mt-1 text-sm text-slate-600" role="status">
          Đang xử lý ảnh...
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1 text-sm font-medium text-red-700" data-field-error>
          {error}
        </p>
      )}
    </div>
  );
}
