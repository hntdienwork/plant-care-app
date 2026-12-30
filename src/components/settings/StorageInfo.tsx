import { useEffect, useState } from 'react';
import {
  getStoragePersistence,
  getStorageUsage,
  useRepositories,
  type StoragePersistence,
} from '../../data';
import { formatDateTime, formatMegabytes } from '../../lib/backup-format';

const UNKNOWN = 'Trình duyệt không cho biết.';

const PERSISTENCE_TEXT: Readonly<Record<StoragePersistence, string>> = {
  persisted: 'Trình duyệt sẽ không tự xoá dữ liệu này.',
  'not-persisted':
    'Trình duyệt có thể tự xoá khi máy thiếu bộ nhớ hoặc lâu không mở app. Hãy sao lưu định kỳ.',
  unsupported: UNKNOWN,
};

interface Info {
  usage: string;
  lastBackup: string;
  persistence: string;
}

/** FR-20: dung lượng, lần sao lưu gần nhất, trạng thái bảo vệ dữ liệu. Chỉ đọc. */
export function StorageInfo({ version }: { version: string }) {
  const { settings } = useRepositories();
  const [info, setInfo] = useState<Info | null>(null);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      getStorageUsage(),
      settings.get().then(
        ({ lastBackupAt }) =>
          lastBackupAt === null ? 'Chưa sao lưu lần nào.' : formatDateTime(lastBackupAt),
        () => 'Không đọc được.',
      ),
      getStoragePersistence(),
    ]).then(([usage, lastBackup, persistence]) => {
      if (cancelled) return;
      setInfo({
        usage:
          usage === null
            ? UNKNOWN
            : `Khoảng ${formatMegabytes(usage)} MB (gồm cả phần lưu để mở app khi mất mạng)`,
        lastBackup,
        persistence: PERSISTENCE_TEXT[persistence],
      });
    });
    return () => {
      cancelled = true;
    };
  }, [settings, version]);

  const rows = [
    ['Dung lượng đang dùng', info?.usage, 'usage'],
    ['Lần sao lưu gần nhất', info?.lastBackup, 'last-backup'],
    ['Bảo vệ dữ liệu', info?.persistence, 'persistence'],
  ] as const;

  return (
    <section className="mt-6">
      <h2 className="text-xl font-bold text-slate-900">Dữ liệu</h2>
      <p className="mt-1 text-slate-700">Cây, nhật ký và ảnh chỉ lưu trên trình duyệt này.</p>
      <dl className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        {rows.map(([label, value, key]) => (
          <div key={key}>
            <dt className="text-sm font-semibold text-slate-900">{label}</dt>
            <dd className="text-slate-700" data-info={key}>
              {value ?? 'Đang đọc...'}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
