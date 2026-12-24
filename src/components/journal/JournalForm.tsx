import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useRepositories, type JournalEntry, type UserPlant } from '../../data';
import {
  hasJournalContent,
  JOURNAL_CONTENT_REQUIRED,
  JOURNAL_MIN_DATE,
  JOURNAL_NOTE_MAX_LENGTH,
  noteLength,
  validateHeight,
  validateJournalDate,
  validateNote,
} from '../../domain/journal-entry';
import { compareLocalDates } from '../../domain/local-date';
import {
  createJournalEntry,
  deleteJournalEntry,
  journalDeleteErrorMessage,
  journalSaveErrorMessage,
  updateJournalEntry,
} from '../../features/journal/journal-service';
import { useSchedule } from '../../features/schedule/schedule-context';
import { processImageFile } from '../../lib/image-resize';
import { heightNumberText } from '../../lib/journal-format';
import { todayLocalDate } from '../../lib/today';
import type { ImageProcessor } from '../my-plants/CoverPhotoField';
import { FieldError } from '../my-plants/FieldError';
import {
  DANGER_OUTLINE_BUTTON,
  inputClass,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from '../my-plants/buttons';
import { DeleteEntryDialog } from './DeleteEntryDialog';
import { JournalPhotosField, type JournalPhotoItem } from './JournalPhotosField';

type Field = 'date' | 'note' | 'height';
type Errors = { [K in Field]?: string | undefined };

interface JournalFormProps {
  plant: UserPlant;
  /** Mục đang sửa, null khi ghi mới. */
  entry: JournalEntry | null;
  /** Ảnh đang có của mục, đúng thứ tự. */
  savedPhotos: JournalPhotoItem[];
  processImage?: ImageProcessor;
}

/** FR-4 đến FR-20: form ghi và sửa nhật ký. Chưa bấm Lưu thì không ghi gì vào kho dữ liệu. */
export function JournalForm({
  plant,
  entry,
  savedPhotos,
  processImage = processImageFile,
}: JournalFormProps) {
  const repos = useRepositories();
  const navigate = useNavigate();
  const { store, state } = useSchedule();
  const dateId = useId();
  const noteId = useId();
  const heightId = useId();
  const dateRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const heightRef = useRef<HTMLInputElement>(null);

  // Q18: ngày mặc định lấy một lần lúc mở form, qua nửa đêm không tự đổi.
  const [date, setDate] = useState(() => entry?.date ?? todayLocalDate());
  const [note, setNote] = useState(entry?.note ?? '');
  const [height, setHeight] = useState(
    entry?.heightCm == null ? '' : heightNumberText(entry.heightCm),
  );
  const [photos, setPhotos] = useState<readonly JournalPhotoItem[]>(savedPhotos);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const savingRef = useRef(false);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const detailPath = `/my-plants/${plant.id}`;
  const maxDate =
    entry && compareLocalDates(entry.date, state.today) > 0 ? entry.date : state.today;

  // "Hôm nay" luôn đọc lại lúc kiểm (FR-7).
  const checks = {
    date: () => validateJournalDate(date, todayLocalDate(), entry?.date),
    note: () => validateNote(note),
    height: () => validateHeight(height),
  };
  const errorOf = (field: Field): string | undefined => {
    const result = checks[field]();
    return result.ok ? undefined : result.error;
  };
  const revalidate = (field: Field) =>
    setErrors((current) => ({ ...current, [field]: errorOf(field) }));

  const hasContent = hasJournalContent(note, photos.length);
  const contentError = (current: string | undefined) =>
    current === JOURNAL_CONTENT_REQUIRED ? current : undefined;

  /** Về trang chi tiết, thay form trong lịch sử, đưa phần Nhật ký vào vùng nhìn thấy (FR-20). */
  function finish(message: string) {
    store.notify(message);
    if (!mountedRef.current) {
      // Người dùng đã sang trang khác trong lúc chờ: không kéo họ về, chỉ cho trang đang mở đọc lại dữ liệu.
      void store.refresh();
      return;
    }
    void navigate(detailPath, { replace: true, state: { showJournal: true } });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current || photoBusy) return;
    const dateResult = checks.date();
    const noteResult = checks.note();
    const heightResult = checks.height();
    const next: Errors = {
      date: errorOf('date'),
      note: errorOf('note') ?? (hasContent ? undefined : JOURNAL_CONTENT_REQUIRED),
      height: errorOf('height'),
    };
    setErrors(next);
    const firstInvalid = next.date ? dateRef : next.note ? noteRef : next.height ? heightRef : null;
    if (firstInvalid || !dateResult.ok || !noteResult.ok || !heightResult.ok) {
      firstInvalid?.current?.focus();
      return;
    }

    const values = {
      date: dateResult.value,
      note: noteResult.value,
      heightCm: heightResult.value,
    };
    const keepPhotoIds = photos.flatMap((p) => (p.kind === 'saved' ? [p.id] : []));
    const newPhotos = photos.flatMap((p) => (p.kind === 'new' ? [p.image] : []));
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      if (entry) {
        await updateJournalEntry(repos, entry.id, values, { keepPhotoIds, newPhotos });
      } else {
        await createJournalEntry(repos, plant.id, values, newPhotos);
      }
      finish('Đã lưu nhật ký.');
    } catch (error) {
      savingRef.current = false;
      setSaving(false);
      setSaveError(journalSaveErrorMessage(error));
    }
  }

  return (
    <>
      <form noValidate onSubmit={(event) => void handleSubmit(event)} data-journal-form>
        <div className="mt-5" data-field="date">
          <label htmlFor={dateId} className="text-sm font-semibold text-slate-900">
            Ngày
          </label>
          <input
            ref={dateRef}
            id={dateId}
            type="date"
            value={date}
            min={JOURNAL_MIN_DATE}
            max={maxDate}
            onChange={(event) => setDate(event.target.value)}
            onBlur={() => revalidate('date')}
            aria-invalid={errors.date ? 'true' : undefined}
            aria-describedby={errors.date ? `${dateId}-error` : undefined}
            className={inputClass(Boolean(errors.date))}
          />
          <FieldError id={`${dateId}-error`} message={errors.date} />
        </div>

        <div className="mt-5" data-field="note">
          <label htmlFor={noteId} className="text-sm font-semibold text-slate-900">
            Ghi chú
          </label>
          <textarea
            ref={noteRef}
            id={noteId}
            rows={5}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setErrors((current) => ({ ...current, note: undefined }));
            }}
            onBlur={() =>
              // Lỗi "phải có nội dung" chỉ báo khi bấm Lưu, và còn đó tới khi có nội dung.
              setErrors((current) => ({
                ...current,
                note: errorOf('note') ?? (hasContent ? undefined : contentError(current.note)),
              }))
            }
            aria-invalid={errors.note ? 'true' : undefined}
            aria-describedby={[errors.note ? `${noteId}-error` : '', `${noteId}-count`]
              .filter(Boolean)
              .join(' ')}
            className={`${inputClass(Boolean(errors.note))} py-2`}
          />
          <p id={`${noteId}-count`} className="mt-1 text-sm text-slate-600" data-note-count>
            {noteLength(note)}/{JOURNAL_NOTE_MAX_LENGTH}
          </p>
          <FieldError id={`${noteId}-error`} message={errors.note} />
        </div>

        <div className="mt-5" data-field="height">
          <label htmlFor={heightId} className="text-sm font-semibold text-slate-900">
            Chiều cao (cm) (tuỳ chọn)
          </label>
          <input
            ref={heightRef}
            id={heightId}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={height}
            onChange={(event) => setHeight(event.target.value)}
            onBlur={() => revalidate('height')}
            aria-invalid={errors.height ? 'true' : undefined}
            aria-describedby={errors.height ? `${heightId}-error` : undefined}
            className={inputClass(Boolean(errors.height))}
          />
          <FieldError id={`${heightId}-error`} message={errors.height} />
        </div>

        <JournalPhotosField
          items={photos}
          processImage={processImage}
          onAdd={(item) => {
            setPhotos((current) => [...current, item]);
            // Có ảnh rồi thì lỗi "phải có nội dung" hết đúng.
            setErrors((current) =>
              current.note === JOURNAL_CONTENT_REQUIRED ? { ...current, note: undefined } : current,
            );
          }}
          onRemove={(key) => setPhotos((current) => current.filter((p) => p.key !== key))}
          onBusyChange={setPhotoBusy}
          disabled={saving}
        />

        {saveError && (
          <p role="alert" className="mt-5 rounded-lg bg-red-50 px-3 py-2 font-medium text-red-800">
            {saveError}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="submit"
            className={PRIMARY_BUTTON}
            disabled={saving || photoBusy}
            // Giữ focus ở trường đang nhập khi nhấn nút (như form Sửa cây): lỗi kiểm-khi-rời-trường hiện ra
            // sẽ đẩy nút xuống và cú bấm trượt khỏi nút.
            onMouseDown={(event) => event.preventDefault()}
          >
            {saving ? 'Đang lưu...' : 'Lưu'}
          </button>
          {saving ? (
            <button type="button" className={SECONDARY_BUTTON} disabled>
              Huỷ
            </button>
          ) : (
            <Link to={detailPath} className={SECONDARY_BUTTON}>
              Huỷ
            </Link>
          )}
        </div>
      </form>

      {entry && (
        <div className="mt-8 border-t border-slate-200 pt-5">
          <button
            type="button"
            className={DANGER_OUTLINE_BUTTON}
            disabled={saving}
            onClick={() => setConfirmDelete(true)}
          >
            Xoá mục này
          </button>
        </div>
      )}
      {entry && confirmDelete && (
        <DeleteEntryDialog
          date={entry.date}
          onClose={() => setConfirmDelete(false)}
          errorMessage={journalDeleteErrorMessage}
          onConfirm={async () => {
            await deleteJournalEntry(repos, entry.id);
            finish('Đã xoá mục nhật ký.');
          }}
        />
      )}
    </>
  );
}
