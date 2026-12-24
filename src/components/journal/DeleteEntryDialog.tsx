import { useState } from 'react';
import { formatDisplayDate } from '../../domain/local-date';
import { Dialog } from '../my-plants/Dialog';
import { DANGER_BUTTON, SECONDARY_BUTTON } from '../my-plants/buttons';

interface DeleteEntryDialogProps {
  /** Ngày đang lưu của mục (không phải ngày đang sửa dở). */
  date: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  errorMessage: (error: unknown) => string;
}

/** FR-19: xác nhận trước khi xoá mục nhật ký. */
export function DeleteEntryDialog(props: DeleteEntryDialogProps) {
  const { date, onConfirm, onClose, errorMessage } = props;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Dialog
      title={`Xoá mục nhật ký ngày ${formatDisplayDate(date)}?`}
      onClose={onClose}
      busy={busy}
      role="alertdialog"
    >
      <p>Ghi chú và ảnh của mục này sẽ bị xoá và không khôi phục được.</p>
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 font-medium text-red-800">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className={DANGER_BUTTON}
          disabled={busy}
          onClick={() => void confirm()}
        >
          Xoá mục
        </button>
        <button type="button" className={SECONDARY_BUTTON} disabled={busy} onClick={onClose}>
          Huỷ
        </button>
      </div>
    </Dialog>
  );
}
