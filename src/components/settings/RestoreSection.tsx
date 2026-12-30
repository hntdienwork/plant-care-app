import { useId, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router';
import {
  isDataError,
  parseBackupFile,
  useRepositories,
  type DataCounts,
  type ParsedBackup,
} from '../../data';
import {
  backupCounts,
  backupFileErrorMessage,
  restoreBackup,
  restoredMessage,
} from '../../features/backup/backup-service';
import { useDataRefresh } from '../../features/backup/data-refresh-context';
import { useReturnFocus } from '../../features/backup/use-return-focus';
import { ErrorNote } from './ErrorNote';
import { RestoreDialog } from './RestoreDialog';

interface Candidate {
  fileName: string;
  backup: ParsedBackup;
  current: DataCounts;
}

/** FR-7: chọn file, kiểm toàn bộ, rồi mới hiện tóm tắt để xác nhận. */
export function RestoreSection() {
  const repos = useRepositories();
  const navigate = useNavigate();
  const { refresh, operation, run } = useDataRefresh();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const checking = operation === 'check';
  const [error, setError] = useState<string | null>(null);
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  // Ô chọn file bị vô hiệu lúc kiểm nên hộp thoại không biết ai đã mở nó.
  useReturnFocus(inputRef, checking || candidate !== null);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (file) void run('check', () => check(file, input));
  }

  async function check(file: File, input: HTMLInputElement) {
    setError(null);
    try {
      const backup = await parseBackupFile(file);
      setCandidate({ fileName: file.name, backup, current: await repos.backup.counts() });
    } catch (e) {
      setError(
        isDataError(e)
          ? 'Không đọc được dữ liệu trên máy. Hãy tải lại trang để thử lại.'
          : backupFileErrorMessage(e),
      );
    } finally {
      // Chọn lại đúng file vừa rồi cũng phải có tác dụng.
      input.value = '';
    }
  }

  async function confirm({ backup }: Candidate) {
    await restoreBackup(repos, backup);
    await navigate('/today');
    refresh(restoredMessage(backupCounts(backup)));
  }

  return (
    <section className="mt-6" data-section="restore">
      <h2 className="text-xl font-bold text-slate-900">Khôi phục</h2>
      <p className="mt-1 text-slate-700">
        Thay toàn bộ dữ liệu trên máy này bằng dữ liệu trong một file sao lưu.
      </p>
      <label htmlFor={inputId} className="mt-3 block w-fit text-sm font-semibold text-slate-900">
        Chọn file sao lưu
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept=".json,application/json"
        disabled={operation !== null}
        onChange={handleChange}
        className="mt-1 block min-h-11 w-full min-w-0 text-sm text-slate-700 file:mr-3 file:min-h-11 file:rounded-lg file:border file:border-green-800 file:bg-white file:px-4 file:font-semibold file:text-green-800"
      />
      <div role="status">
        {checking && <p className="mt-1 text-sm text-slate-600">Đang kiểm tra file...</p>}
      </div>
      <ErrorNote message={error} />
      {candidate && (
        <RestoreDialog
          {...candidate}
          blocked={operation !== null}
          onClose={() => setCandidate(null)}
          onConfirm={() => run('restore', () => confirm(candidate))}
        />
      )}
    </section>
  );
}
