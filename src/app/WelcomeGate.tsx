import { useEffect, useState, type ReactNode } from 'react';
import { useRepositories } from '../data';
import { useDataRefresh } from '../features/backup/data-refresh-context';
import { APP_NAME } from '../lib/app-info';
import { nowIsoString } from '../lib/today';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { LoadingScreen } from './BootScreens';

type GateState = 'loading' | 'welcome' | 'ready';

/**
 * F12 (FR-5 đến FR-9): sau khi mở dữ liệu, nếu chưa xem màn chào mừng (`welcomeSeenAt = null`) thì hiện màn
 * chào mừng thay cho nội dung, ở bất kỳ URL nào. Trong lúc đọc Settings hiện màn tải (không nhấp nháy trang).
 * Đọc Settings lỗi thì cho vào app luôn (không chặn người dùng vì một màn giới thiệu).
 */
export function WelcomeGate({ children }: { children: ReactNode }) {
  const { settings } = useRepositories();
  const [state, setState] = useState<GateState>('loading');

  useEffect(() => {
    let cancelled = false;
    settings.get().then(
      (value) => {
        if (!cancelled) setState(value.welcomeSeenAt === null ? 'welcome' : 'ready');
      },
      () => {
        if (!cancelled) setState('ready');
      },
    );
    return () => {
      cancelled = true;
    };
  }, [settings]);

  if (state === 'loading') return <LoadingScreen />;
  if (state === 'welcome') return <WelcomeScreen onDone={() => setState('ready')} />;
  return <>{children}</>;
}

/** Màn chào mừng lần đầu, không có bottom nav (FR-6). */
export function WelcomeScreen({ onDone }: { onDone: () => void }) {
  useDocumentTitle('Chào mừng');
  const { settings } = useRepositories();
  // Tab khác vừa xoá toàn bộ dữ liệu: nói rõ vì sao app quay về màn này (FR-19 của T8).
  const { notice, clearNotice } = useDataRefresh();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await settings.update({ welcomeSeenAt: nowIsoString() });
      clearNotice();
      onDone();
    } catch {
      setError('Không lưu được lựa chọn của bạn. Vui lòng bấm "Bắt đầu" lại.');
      setSaving(false);
    }
  }

  return (
    <div className="min-h-dvh bg-slate-50 font-sans text-slate-900">
      <main className="mx-auto max-w-xl px-4 py-10" data-welcome>
        {notice !== null && (
          <p role="status" className="mb-4 rounded-lg bg-slate-100 px-3 py-2 text-slate-900">
            {notice}
          </p>
        )}
        <h1 className="text-2xl font-bold break-words text-green-900">
          Chào mừng bạn đến với {APP_NAME}
        </h1>
        <p className="mt-3 text-slate-700">
          {APP_NAME} giúp bạn theo dõi cây trồng ở nhà: cây đang ở giai đoạn nào, đã trồng được bao
          nhiêu ngày và cần làm gì tiếp theo, kèm hướng dẫn có nguồn tham khảo.
        </p>
        <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-3 text-amber-950">
          <p className="font-semibold">Dữ liệu chỉ lưu trên thiết bị này.</p>
          <p className="mt-1">
            Cây và nhật ký của bạn nằm trong trình duyệt đang dùng, không gửi lên máy chủ nào. Hãy
            sao lưu định kỳ trong Cài đặt để không mất dữ liệu.
          </p>
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 font-medium text-red-800">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={() => void start()}
          disabled={saving}
          className="mt-6 inline-flex min-h-11 min-w-11 items-center rounded-lg bg-green-800 px-6 font-semibold text-white hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800 disabled:opacity-60"
        >
          Bắt đầu
        </button>
      </main>
    </div>
  );
}
