import { useId, useState } from 'react';
import { validateEndNote } from '../../domain/plant-form';
import type { EndReason } from '../../domain/plant-lifecycle';
import { STATUS_LABELS } from '../../lib/my-plants-format';
import { Dialog } from './Dialog';
import { FieldError } from './FieldError';
import { DANGER_BUTTON, SECONDARY_BUTTON, inputClass } from './buttons';

const REASONS: readonly EndReason[] = ['harvested', 'dead', 'other'];

interface EndPlantDialogProps {
  onConfirm: (reason: EndReason, note: string | null) => Promise<void>;
  onClose: () => void;
  errorMessage: (error: unknown) => string;
}

/** FR-38 (Q9): chọn lý do kết thúc (bắt buộc), "Khác" có ghi chú tuỳ chọn tối đa 100 ký tự. */
export function EndPlantDialog({ onConfirm, onClose, errorMessage }: EndPlantDialogProps) {
  const nameId = useId();
  const noteId = useId();
  const reasonErrorId = useId();
  const [reason, setReason] = useState<EndReason | null>(null);
  const [note, setNote] = useState('');
  const [reasonError, setReasonError] = useState<string | undefined>(undefined);
  const [noteError, setNoteError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (busy) return;
    if (!reason) {
      setReasonError('Vui lòng chọn lý do kết thúc.');
      return;
    }
    let noteValue: string | null = null;
    if (reason === 'other') {
      const result = validateEndNote(note);
      if (!result.ok) {
        setNoteError(result.error);
        return;
      }
      noteValue = result.value;
    }
    setBusy(true);
    setError(null);
    try {
      await onConfirm(reason, noteValue);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Dialog title="Kết thúc theo dõi cây?" onClose={onClose} busy={busy}>
      <p>Cây sẽ chuyển sang tab Lịch sử và không thể tiếp tục theo dõi.</p>
      <fieldset
        className="mt-3 min-w-0"
        aria-invalid={reasonError ? 'true' : undefined}
        aria-describedby={reasonError ? reasonErrorId : undefined}
      >
        <legend className="font-semibold text-slate-900">Lý do kết thúc</legend>
        <div className="mt-1 space-y-2">
          {REASONS.map((value) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-slate-300 bg-white px-3 has-[:checked]:border-green-800 has-[:checked]:bg-green-50"
            >
              <input
                type="radio"
                name={nameId}
                value={value}
                checked={reason === value}
                disabled={busy}
                onChange={() => {
                  setReason(value);
                  setReasonError(undefined);
                }}
                className="h-5 w-5 shrink-0 accent-green-800"
              />
              <span>{STATUS_LABELS[value]}</span>
            </label>
          ))}
        </div>
        <FieldError id={reasonErrorId} message={reasonError} />
      </fieldset>
      {reason === 'other' && (
        <div className="mt-3">
          <label htmlFor={noteId} className="text-sm font-semibold text-slate-900">
            Ghi chú (tuỳ chọn)
          </label>
          <input
            id={noteId}
            type="text"
            autoComplete="off"
            value={note}
            disabled={busy}
            onChange={(event) => {
              setNote(event.target.value);
              setNoteError(undefined);
            }}
            aria-invalid={noteError ? 'true' : undefined}
            aria-describedby={noteError ? `${noteId}-error` : undefined}
            className={inputClass(Boolean(noteError))}
          />
          <FieldError id={`${noteId}-error`} message={noteError} />
        </div>
      )}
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
          Kết thúc cây
        </button>
        <button type="button" className={SECONDARY_BUTTON} disabled={busy} onClick={onClose}>
          Huỷ
        </button>
      </div>
    </Dialog>
  );
}
