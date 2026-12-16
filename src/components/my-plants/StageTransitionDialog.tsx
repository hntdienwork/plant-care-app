import { useState } from 'react';
import type { GrowthStage } from '../../content/index.ts';
import { Dialog } from './Dialog';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from './buttons';

interface StageTransitionDialogProps {
  current: GrowthStage;
  next: GrowthStage;
  /** Ghi thay đổi. Ném lỗi thì hộp thoại hiện thông báo, dữ liệu hiển thị giữ như trước. */
  onConfirm: () => Promise<void>;
  onClose: () => void;
  errorMessage: (error: unknown) => string;
}

/** FR-34 (Q8): xác nhận chuyển sang giai đoạn kế tiếp, kèm dấu hiệu chuyển giai đoạn của giai đoạn hiện tại. */
export function StageTransitionDialog({
  current,
  next,
  onConfirm,
  onClose,
  errorMessage,
}: StageTransitionDialogProps) {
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
    <Dialog title={`Chuyển sang giai đoạn ${next.name}?`} onClose={onClose} busy={busy}>
      <p className="font-semibold text-slate-900">Dấu hiệu chuyển giai đoạn:</p>
      <ul className="mt-1 list-disc pl-5" data-completion-signs>
        {current.completionSigns.map((sign, i) => (
          <li key={i}>{sign}</li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 font-medium text-red-800">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className={PRIMARY_BUTTON}
          disabled={busy}
          onClick={() => void confirm()}
        >
          Chuyển
        </button>
        <button type="button" className={SECONDARY_BUTTON} disabled={busy} onClick={onClose}>
          Huỷ
        </button>
      </div>
    </Dialog>
  );
}
