import { useState } from 'react';
import type { JournalEntry, Photo } from '../../data';
import { formatDisplayDate } from '../../domain/local-date';
import { journalPhotoAlt } from '../../lib/journal-format';
import { Dialog } from '../my-plants/Dialog';
import { SECONDARY_BUTTON } from '../my-plants/buttons';
import { JournalImage } from './JournalImage';

interface PhotoViewerProps {
  entry: JournalEntry;
  photos: ReadonlyMap<string, Photo>;
  initialIndex: number;
  onClose: () => void;
}

const STEP_BUTTON = `${SECONDARY_BUTTON} aria-disabled:cursor-not-allowed aria-disabled:opacity-60`;

/** FR-25: xem bản ảnh lớn của một mục, có ảnh trước/sau. */
export function PhotoViewer({ entry, photos, initialIndex, onClose }: PhotoViewerProps) {
  const [index, setIndex] = useState(initialIndex);
  const total = entry.photoIds.length;
  const photo = photos.get(entry.photoIds[index] ?? '');

  // Hết ảnh thì dùng aria-disabled thay vì disabled: nút đang giữ focus không được làm rơi focus ra ngoài hộp thoại.
  const stepButton = (label: string, target: number) => {
    const available = target >= 0 && target < total;
    return (
      <button
        type="button"
        className={STEP_BUTTON}
        aria-disabled={available ? undefined : 'true'}
        onClick={() => {
          if (available) setIndex(target);
        }}
      >
        {label}
      </button>
    );
  };

  return (
    <Dialog
      title={`Ảnh nhật ký ngày ${formatDisplayDate(entry.date)}`}
      onClose={onClose}
      size="wide"
    >
      <div className="flex min-h-40 items-center justify-center" data-photo-viewer>
        <JournalImage
          key={entry.photoIds[index]}
          blob={photo?.blob ?? null}
          alt={journalPhotoAlt(entry.date, index, total)}
          className="block h-auto max-h-[calc(100dvh-14rem)] w-auto max-w-full rounded-lg"
          fallbackClassName="rounded-lg bg-slate-100 px-3 py-6 text-center"
          {...(photo ? { width: photo.width, height: photo.height } : {})}
        />
      </div>
      {total > 1 && (
        <p className="mt-2 text-center text-sm" aria-live="polite" data-photo-position>
          Ảnh {index + 1} trên {total}
        </p>
      )}
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {total > 1 && stepButton('Ảnh trước', index - 1)}
        {total > 1 && stepButton('Ảnh sau', index + 1)}
        <button type="button" className={SECONDARY_BUTTON} onClick={onClose}>
          Đóng
        </button>
      </div>
    </Dialog>
  );
}
