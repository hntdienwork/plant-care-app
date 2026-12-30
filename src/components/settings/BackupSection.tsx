import { useEffect, useRef, useState } from 'react';
import { useRepositories } from '../../data';
import { createBackup, type BackupResult } from '../../features/backup/backup-service';
import { useDataRefresh } from '../../features/backup/data-refresh-context';
import { useReturnFocus } from '../../features/backup/use-return-focus';
import { canShareFile, downloadFile, shareFile } from '../../lib/share-file';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '../my-plants/buttons';
import { ErrorNote } from './ErrorNote';

const CREATED = 'Đã tạo file sao lưu. Hãy kiểm tra file trong mục Tải xuống và cất ở nơi an toàn.';
const TOO_LARGE =
  'File lớn hơn mức app khôi phục được (300 MB). Hãy xoá bớt ảnh cũ rồi sao lưu lại.';

/** FR-1 đến FR-6: tạo file sao lưu, tự tải xuống, tải lại hoặc chia sẻ. */
export function BackupSection() {
  const repos = useRepositories();
  const { operation, run } = useDataRefresh();
  const busy = operation === 'backup';
  const buttonRef = useRef<HTMLButtonElement>(null);
  useReturnFocus(buttonRef, busy);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BackupResult | null>(null);

  async function create() {
    setError(null);
    setResult(null);
    try {
      const created = await createBackup(repos);
      // Tải ngay cả khi người dùng đã sang trang khác: app đã tính lần này là đã sao lưu.
      downloadFile(created.file);
      setResult(created);
    } catch {
      setError('Không tạo được file sao lưu. Vui lòng thử lại.');
    }
  }

  async function share(file: File) {
    setError(null);
    try {
      await shareFile(file);
    } catch {
      setError('Không chia sẻ được file. Hãy dùng "Tải lại file".');
    }
  }

  return (
    <section className="mt-6" data-section="backup">
      <h2 className="text-xl font-bold text-slate-900">Sao lưu</h2>
      <p className="mt-1 text-slate-700">
        Tạo một file chứa toàn bộ cây, việc, nhật ký và ảnh để khôi phục khi đổi máy hoặc mất dữ
        liệu. File chứa ghi chú và ảnh của bạn, hãy cất ở nơi riêng tư.
      </p>
      <button
        ref={buttonRef}
        type="button"
        className={`mt-3 ${PRIMARY_BUTTON}`}
        disabled={operation !== null}
        onClick={() => void run('backup', create)}
      >
        {busy ? 'Đang tạo file sao lưu...' : 'Sao lưu dữ liệu'}
      </button>
      <ErrorNote message={error} />
      {/* Vùng live luôn có sẵn để trình đọc màn hình đọc được kết quả. */}
      <div role="status" data-backup-status>
        {result && (
          <div className="mt-3 space-y-1">
            {result.tooLarge ? (
              <p className="rounded-lg bg-amber-50 px-3 py-2 font-medium text-amber-950">
                {TOO_LARGE}
              </p>
            ) : (
              <p className="rounded-lg bg-green-50 px-3 py-2 text-green-900">{CREATED}</p>
            )}
            {result.unreadablePhotos > 0 && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-950">
                Có {result.unreadablePhotos} ảnh không đọc được nên không có trong file.
              </p>
            )}
          </div>
        )}
      </div>
      {result && (
        <div className="mt-3 flex flex-wrap gap-3">
          <FileLink file={result.file} />
          {canShareFile(result.file) && (
            <button
              type="button"
              className={SECONDARY_BUTTON}
              onClick={() => void share(result.file)}
            >
              Chia sẻ file
            </button>
          )}
        </div>
      )}
    </section>
  );
}

/** Link tải lại, dùng được tới khi rời trang (FR-5). */
function FileLink({ file }: { file: File }) {
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const link = ref.current;
    if (!link) return;
    const url = URL.createObjectURL(file);
    link.href = url;
    return () => {
      link.removeAttribute('href');
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return (
    <a ref={ref} download={file.name} className={SECONDARY_BUTTON}>
      Tải lại file
    </a>
  );
}
