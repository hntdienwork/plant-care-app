import { useId, useState } from 'react';
import { useNavigate } from 'react-router';
import { useRepositories, type DataCounts } from '../../data';
import {
  clearAllData,
  isClearConfirmed,
  UNCHANGED_MESSAGE,
} from '../../features/backup/backup-service';
import { useDataRefresh } from '../../features/backup/data-refresh-context';
import {
  DANGER_BUTTON,
  DANGER_OUTLINE_BUTTON,
  inputClass,
  SECONDARY_BUTTON,
} from '../my-plants/buttons';
import { Dialog } from '../my-plants/Dialog';
import { ErrorNote } from './ErrorNote';

/** FR-17, FR-18: xoá toàn bộ dữ liệu, có hai bước xác nhận. */
export function ClearDataSection() {
  const repos = useRepositories();
  const navigate = useNavigate();
  const { refresh, operation, run } = useDataRefresh();
  const [counts, setCounts] = useState<DataCounts | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function open() {
    setError(null);
    try {
      setCounts(await repos.backup.counts());
    } catch {
      setError('Không đọc được dữ liệu. Hãy tải lại trang để thử lại.');
    }
  }

  async function confirm() {
    await clearAllData(repos);
    await navigate('/today');
    refresh(null);
  }

  return (
    <section className="mt-6" data-section="clear">
      <h2 className="text-xl font-bold text-slate-900">Xoá dữ liệu</h2>
      <p className="mt-1 text-slate-700">
        Xoá mọi cây, việc, nhật ký, ảnh và cài đặt trên máy này.
      </p>
      <button
        type="button"
        className={`mt-3 ${DANGER_OUTLINE_BUTTON}`}
        disabled={operation !== null}
        onClick={() => void open()}
      >
        Xoá toàn bộ dữ liệu
      </button>
      <ErrorNote message={error} />
      {counts && (
        <ClearDataDialog
          counts={counts}
          blocked={operation !== null}
          onClose={() => setCounts(null)}
          onConfirm={() => run('clear', confirm)}
        />
      )}
    </section>
  );
}

interface ClearDataDialogProps {
  counts: DataCounts;
  /** Đang có việc khác chạy trên kho, chưa xoá được. */
  blocked: boolean;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

function ClearDataDialog({ counts, blocked, onConfirm, onClose }: ClearDataDialogProps) {
  const inputId = useId();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (busy || blocked || !isClearConfirmed(text)) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch {
      setError(`Không xoá được dữ liệu. ${UNCHANGED_MESSAGE} Vui lòng thử lại.`);
      setBusy(false);
    }
  }

  return (
    <Dialog title="Xoá toàn bộ dữ liệu?" onClose={onClose} busy={busy} role="alertdialog">
      <p data-clear-counts>
        Bạn sẽ mất {counts.plants} cây, {counts.journal} mục nhật ký, {counts.photos} ảnh. Không
        khôi phục được nếu chưa có file sao lưu.
      </p>
      <label htmlFor={inputId} className="mt-3 block font-semibold text-slate-900">
        Gõ XOÁ để xác nhận
      </label>
      <input
        id={inputId}
        type="text"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        value={text}
        disabled={busy}
        onChange={(event) => setText(event.target.value)}
        className={inputClass(false)}
      />
      <ErrorNote message={error} />
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className={DANGER_BUTTON}
          disabled={busy || blocked || !isClearConfirmed(text)}
          onClick={() => void confirm()}
        >
          {busy ? 'Đang xoá...' : 'Xoá vĩnh viễn'}
        </button>
        <button type="button" className={SECONDARY_BUTTON} disabled={busy} onClick={onClose}>
          Huỷ
        </button>
      </div>
    </Dialog>
  );
}
