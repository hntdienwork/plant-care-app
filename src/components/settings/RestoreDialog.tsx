import { useRef, useState } from 'react';
import type { DataCounts, ParsedBackup } from '../../data';
import { backupCounts, restoreErrorMessage } from '../../features/backup/backup-service';
import { formatDateTime } from '../../lib/backup-format';
import { DANGER_BUTTON, SECONDARY_BUTTON } from '../my-plants/buttons';
import { Dialog } from '../my-plants/Dialog';
import { ErrorNote } from './ErrorNote';

interface RestoreDialogProps {
  fileName: string;
  backup: ParsedBackup;
  /** Dữ liệu đang có trên máy. */
  current: DataCounts;
  /** Đang có việc khác chạy trên kho, chưa khôi phục được. */
  blocked: boolean;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

const ROWS: ReadonlyArray<[keyof DataCounts, string]> = [
  ['plants', 'Cây'],
  ['journal', 'Mục nhật ký'],
  ['photos', 'Ảnh'],
];

/** FR-8: tóm tắt file cạnh dữ liệu đang có, xác nhận trước khi thay. */
export function RestoreDialog(props: RestoreDialogProps) {
  const { fileName, backup, current, blocked, onConfirm, onClose } = props;
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFile = backupCounts(backup);

  async function confirm() {
    if (busy || blocked) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (e) {
      setError(restoreErrorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Dialog
      title="Khôi phục từ file sao lưu?"
      onClose={onClose}
      busy={busy}
      role="alertdialog"
      initialFocus={cancelRef}
    >
      <p className="line-clamp-2 wrap-anywhere" data-restore-file>
        File: {fileName}
      </p>
      <p data-restore-date>Ngày xuất: {formatDateTime(backup.exportedAt)}</p>
      <table className="mt-3 w-full text-left">
        <thead className="text-sm text-slate-900">
          <tr>
            <td />
            <th scope="col" className="px-2 text-right">
              Trong file
            </th>
            <th scope="col" className="text-right">
              Trên máy
            </th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([key, label]) => (
            <tr key={key} data-restore-row={key}>
              <th scope="row" className="font-normal">
                {label}
              </th>
              <td className="px-2 text-right font-semibold text-slate-900">{inFile[key]}</td>
              <td className="text-right">{current[key]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {backup.missingPhotos > 0 && (
        <p className="mt-2" data-restore-missing>
          Thiếu {backup.missingPhotos} ảnh
        </p>
      )}
      <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 font-medium text-amber-950">
        Toàn bộ dữ liệu hiện có trên máy này sẽ bị thay bằng dữ liệu trong file. Không hoàn tác
        được.
      </p>
      {current.plants > 0 && (
        <p className="mt-2">Bạn nên bấm Huỷ và sao lưu dữ liệu hiện có trước khi thay.</p>
      )}
      <ErrorNote message={error} />
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className={DANGER_BUTTON}
          disabled={busy || blocked}
          onClick={() => void confirm()}
        >
          {busy ? 'Đang khôi phục...' : 'Thay thế toàn bộ dữ liệu'}
        </button>
        <button
          ref={cancelRef}
          type="button"
          className={SECONDARY_BUTTON}
          disabled={busy}
          onClick={onClose}
        >
          Huỷ
        </button>
      </div>
    </Dialog>
  );
}
