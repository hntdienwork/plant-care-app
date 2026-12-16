import { useState } from 'react';
import { Dialog } from './Dialog';
import { DANGER_BUTTON, SECONDARY_BUTTON } from './buttons';

interface DeletePlantDialogProps {
  plantName: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** FR-40a/FR-42 (Q10): xác nhận một bước trước khi xoá vĩnh viễn. */
export function DeletePlantDialog({ plantName, onConfirm, onClose }: DeletePlantDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch {
      setError('Không xoá được cây. Dữ liệu của cây vẫn còn nguyên. Vui lòng thử lại.');
      setBusy(false);
    }
  }

  return (
    <Dialog title={`Xoá vĩnh viễn ${plantName}?`} onClose={onClose} busy={busy} role="alertdialog">
      <p>
        Toàn bộ lịch sử giai đoạn, việc chăm sóc, nhật ký và ảnh của cây sẽ bị xoá và không khôi
        phục được.
      </p>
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
          Xoá vĩnh viễn
        </button>
        <button type="button" className={SECONDARY_BUTTON} disabled={busy} onClick={onClose}>
          Huỷ
        </button>
      </div>
    </Dialog>
  );
}
