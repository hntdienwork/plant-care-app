import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { checkImageFile, IMAGE_PROBLEM_MESSAGES } from '../../domain/image-size';
import { JOURNAL_MAX_PHOTOS } from '../../domain/journal-entry';
import { ImageProcessingError, type ProcessedImage } from '../../lib/image-resize';
import type { ImageProcessor } from '../my-plants/CoverPhotoField';
import { SECONDARY_BUTTON } from '../my-plants/buttons';
import { JournalImage } from './JournalImage';

/** Ảnh trong form: ảnh đã lưu (giữ lại) hoặc ảnh mới đã xử lý, chưa ghi vào kho dữ liệu. */
export type JournalPhotoItem = {
  key: string;
  /** null khi bản ghi ảnh đã lưu không còn. */
  thumbnail: Blob | null;
} & ({ kind: 'saved'; id: string } | { kind: 'new'; image: ProcessedImage });

interface JournalPhotosFieldProps {
  items: readonly JournalPhotoItem[];
  /** Xử lý file (thật: processImageFile). Test tiêm hàm giả vì jsdom không có canvas. */
  processImage: ImageProcessor;
  onAdd: (item: JournalPhotoItem) => void;
  onRemove: (key: string) => void;
  /** Đang xử lý ảnh: form vô hiệu nút Lưu. */
  onBusyChange: (busy: boolean) => void;
  disabled: boolean;
}

interface PickResult {
  errors: { name: string; message: string }[];
  /** File không thêm vì đã đủ ảnh. */
  overLimit: string[];
}

const PICKER = [
  SECONDARY_BUTTON,
  'relative',
  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-green-800',
  'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60',
].join(' ');
/** Ô chọn file phủ kín nút kể cả viền (trong suốt), nên vùng chạm và focus là của chính ô đó. */
const PICKER_INPUT =
  'absolute -inset-px h-[calc(100%+2px)] w-[calc(100%+2px)] cursor-pointer opacity-0 disabled:cursor-not-allowed';

/** FR-9, FR-10, FR-14: chọn/chụp tối đa 5 ảnh, báo lỗi từng file, xem trước và bỏ ảnh. */
export function JournalPhotosField({
  items,
  processImage,
  onAdd,
  onRemove,
  onBusyChange,
  disabled,
}: JournalPhotosFieldProps) {
  const fullId = useId();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PickResult>({ errors: [], overLimit: [] });
  const groupRef = useRef<HTMLFieldSetElement>(null);
  const libraryRef = useRef<HTMLInputElement>(null);
  const removedIndexRef = useRef<number | null>(null);
  const pickerRef = useRef<HTMLInputElement | null>(null);
  const mountedRef = useRef(true);
  const keyRef = useRef(0);
  const full = items.length >= JOURNAL_MAX_PHOTOS;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Bỏ một ảnh thì focus sang ảnh kế bên, hết ảnh thì về ô chọn ảnh (NFR-3).
  useEffect(() => {
    if (removedIndexRef.current === null) return;
    const buttons = groupRef.current?.querySelectorAll<HTMLElement>('[data-remove-photo]') ?? [];
    const next = buttons[Math.min(removedIndexRef.current, buttons.length - 1)];
    removedIndexRef.current = null;
    (next ?? libraryRef.current)?.focus();
  }, [items]);

  // Ô chọn file bị vô hiệu lúc xử lý nên mất focus: xong thì trả lại (đã đủ ảnh thì về cả nhóm).
  useEffect(() => {
    if (busy || !pickerRef.current) return;
    const picker = pickerRef.current;
    pickerRef.current = null;
    if (document.activeElement !== null && document.activeElement !== document.body) return;
    (picker.disabled ? groupRef.current : picker)?.focus({ preventScroll: true });
  }, [busy]);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    // Chép danh sách trước khi xoá giá trị (để chọn lại được cùng một file).
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length === 0 || busy) return;
    pickerRef.current = input;
    setBusy(true);
    onBusyChange(true);
    setResult({ errors: [], overLimit: [] });
    const errors: PickResult['errors'] = [];
    const overLimit: string[] = [];
    let count = items.length;
    // FR-11: lần lượt từng file, để không giữ nhiều ảnh gốc đã giải mã trong bộ nhớ.
    for (const file of files) {
      if (count >= JOURNAL_MAX_PHOTOS) {
        // Đã đủ ảnh: chỉ kiểm nhanh, không giải mã file sẽ không dùng tới.
        const problem = checkImageFile(file);
        if (problem) errors.push({ name: file.name, message: IMAGE_PROBLEM_MESSAGES[problem] });
        else overLimit.push(file.name);
        continue;
      }
      try {
        const image = await processImage(file);
        if (!mountedRef.current) return;
        count += 1;
        keyRef.current += 1;
        onAdd({ kind: 'new', key: `new-${keyRef.current}`, thumbnail: image.thumbnail, image });
      } catch (error) {
        if (!mountedRef.current) return;
        const problem = error instanceof ImageProcessingError ? error.problem : 'unreadable';
        errors.push({ name: file.name, message: IMAGE_PROBLEM_MESSAGES[problem] });
      }
    }
    setResult({ errors, overLimit });
    setBusy(false);
    onBusyChange(false);
  }

  const inputProps = {
    type: 'file',
    accept: 'image/*',
    disabled: disabled || busy || full,
    'aria-describedby': full ? fullId : undefined,
    onChange: (event: ChangeEvent<HTMLInputElement>) => void handleChange(event),
    className: PICKER_INPUT,
  } as const;

  return (
    <fieldset
      ref={groupRef}
      tabIndex={-1}
      className="mt-5 min-w-0 focus:outline-none"
      data-field="photos"
    >
      <legend className="text-sm font-semibold text-slate-900">Ảnh (tuỳ chọn)</legend>
      {items.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-3" data-photo-previews>
          {items.map((item, index) => (
            <li key={item.key} className="flex w-24 flex-col gap-1" data-photo-preview={item.kind}>
              <JournalImage
                blob={item.thumbnail}
                alt={`Ảnh ${index + 1}`}
                className="h-24 w-24 rounded-lg bg-slate-100 object-cover"
                fallbackClassName="flex h-24 w-24 items-center rounded-lg bg-slate-100 p-2 text-xs text-slate-700"
              />
              <button
                type="button"
                className={SECONDARY_BUTTON}
                aria-label={`Bỏ ảnh ${index + 1}`}
                disabled={disabled || busy}
                data-remove-photo
                onClick={() => {
                  removedIndexRef.current = index;
                  onRemove(item.key);
                }}
              >
                Bỏ ảnh
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-wrap gap-3">
        <label className={PICKER}>
          Chụp ảnh
          <input {...inputProps} capture="environment" />
        </label>
        <label className={PICKER}>
          Chọn ảnh
          <input {...inputProps} ref={libraryRef} multiple />
        </label>
      </div>
      {full && (
        <p id={fullId} className="mt-1 text-sm text-slate-600" data-photos-full>
          Đã đủ {JOURNAL_MAX_PHOTOS} ảnh.
        </p>
      )}
      {/* Vùng live luôn có sẵn để trình đọc màn hình đọc được lỗi của từng file. */}
      <div role="status" data-photo-status>
        {busy && <p className="mt-1 text-sm text-slate-600">Đang xử lý ảnh...</p>}
        {(result.errors.length > 0 || result.overLimit.length > 0) && (
          <ul className="mt-1 space-y-1 text-sm font-medium wrap-anywhere text-red-700">
            {result.errors.map(({ name, message }, index) => (
              <li key={index} data-photo-error>
                {name}: {message}
              </li>
            ))}
            {result.overLimit.length > 0 && (
              <li data-photo-over-limit>
                Mỗi mục tối đa {JOURNAL_MAX_PHOTOS} ảnh. Chưa thêm: {result.overLimit.join(', ')}.
              </li>
            )}
          </ul>
        )}
      </div>
    </fieldset>
  );
}
