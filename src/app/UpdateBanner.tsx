import { useSyncExternalStore } from 'react';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '../components/my-plants/buttons';
import { appUpdater, type AppUpdater } from '../features/pwa/app-updater';

const MESSAGE = {
  available: 'Có bản mới của app. Hãy lưu nội dung đang nhập trước khi cập nhật.',
  'updated-elsewhere':
    'App đã được cập nhật ở tab khác. Hãy lưu nội dung đang nhập rồi tải lại trang.',
} as const;

/**
 * FR-31: thông báo bản mới. Đặt ngoài AppRoot nên có ở mọi trang, kể cả màn chào mừng và màn lỗi, và không mất khi
 * giao diện dựng lại. Nằm trong luồng trang và dính ở đầu màn hình nên không che bottom nav hay nút cuối trang.
 */
export function UpdateBanner({ updater = appUpdater }: { updater?: AppUpdater }) {
  const { notice, reloading } = useSyncExternalStore(updater.subscribe, updater.getState);

  function dismiss() {
    updater.dismiss();
    // Nút đang giữ focus vừa mất. Màn không có vùng nội dung nhận focus thì thôi.
    document.querySelector('main')?.focus({ preventScroll: true });
  }

  return (
    <div className="sticky top-0 z-10 bg-green-50 font-sans text-green-950" data-update-banner>
      {/* Vùng live luôn có sẵn để trình đọc màn hình đọc được. Không dùng role="status": mỗi trang chỉ có một. */}
      <div aria-live="polite" className="mx-auto max-w-3xl px-4">
        {notice && <p className="pt-3 font-medium">{MESSAGE[notice]}</p>}
      </div>
      {notice && (
        <div className="border-b border-green-800">
          <div className="mx-auto flex max-w-3xl flex-wrap gap-3 px-4 pt-2 pb-3">
            {notice === 'available' ? (
              <>
                <button
                  type="button"
                  className={PRIMARY_BUTTON}
                  disabled={reloading}
                  onClick={() => void updater.reloadToLatest()}
                >
                  {reloading ? 'Đang cập nhật...' : 'Cập nhật'}
                </button>
                <button
                  type="button"
                  className={SECONDARY_BUTTON}
                  aria-label="Để sau, bản mới của app"
                  disabled={reloading}
                  onClick={dismiss}
                >
                  Để sau
                </button>
              </>
            ) : (
              <button type="button" className={PRIMARY_BUTTON} onClick={updater.reloadNow}>
                Tải lại
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
