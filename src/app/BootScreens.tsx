import { useSyncExternalStore, type ReactNode } from 'react';
import { appUpdater } from '../features/pwa/app-updater';
import { useDocumentTitle } from '../lib/useDocumentTitle';

/** Lỗi mở dữ liệu mà màn hình lỗi phân biệt (mục 8.2 phân tích T2). */
export type BootErrorCode = 'STORAGE_UNAVAILABLE' | 'SCHEMA_TOO_NEW' | 'MIGRATION_FAILED';

interface ScreenContent {
  heading: string;
  paragraphs: ReactNode[];
}

const ERROR_CONTENT: Record<BootErrorCode, ScreenContent> = {
  STORAGE_UNAVAILABLE: {
    heading: 'Không thể lưu dữ liệu trên trình duyệt này',
    paragraphs: [
      'Ứng dụng cần lưu danh sách cây, lịch chăm sóc và nhật ký ngay trên máy của bạn, nhưng trình duyệt đang không cho phép.',
      <>
        Bạn có thể thử:
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Tắt chế độ duyệt ẩn danh hoặc duyệt riêng tư.</li>
          <li>Cho phép trang web này lưu dữ liệu trong phần cài đặt của trình duyệt.</li>
          <li>Dùng Chrome hoặc Safari bản mới.</li>
        </ul>
      </>,
    ],
  },
  SCHEMA_TOO_NEW: {
    heading: 'Dữ liệu được tạo bởi phiên bản mới hơn',
    paragraphs: [
      'Dữ liệu trên máy này đã được một phiên bản mới hơn của ứng dụng cập nhật. Hãy tải lại trang để dùng phiên bản mới.',
      'Dữ liệu của bạn không bị xoá.',
    ],
  },
  MIGRATION_FAILED: {
    heading: 'Không thể cập nhật dữ liệu',
    paragraphs: [
      'Ứng dụng chưa cập nhật được dữ liệu sang phiên bản mới. Dữ liệu cũ của bạn vẫn còn nguyên.',
      'Hãy tải lại trang để thử lại.',
    ],
  },
};

interface FullScreenMessageProps {
  heading: string;
  paragraphs: ReactNode[];
  buttonLabel: string;
  role?: 'alert';
}

/** Khung chung cho màn hình thay cho toàn bộ app (không có bottom nav). */
function FullScreenMessage({ heading, paragraphs, buttonLabel, role }: FullScreenMessageProps) {
  useDocumentTitle(heading);
  const { reloading } = useSyncExternalStore(appUpdater.subscribe, appUpdater.getState);
  return (
    <div className="min-h-dvh bg-slate-50 font-sans text-slate-900">
      <main className="mx-auto max-w-xl px-4 py-10" role={role}>
        <h1 className="text-2xl font-bold break-words text-slate-900">{heading}</h1>
        {paragraphs.map((paragraph, index) => (
          <div key={index} className="mt-3 break-words text-slate-700">
            {paragraph}
          </div>
        ))}
        <button
          type="button"
          // FR-32: SW cũ còn trả app cũ thì tải lại không thoát được màn này, nên kích hoạt bản mới trước.
          onClick={() => void appUpdater.reloadToLatest()}
          disabled={reloading}
          className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-green-800 px-4 font-semibold text-white hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800 disabled:opacity-60"
        >
          {reloading ? 'Đang tải lại...' : buttonLabel}
        </button>
      </main>
    </div>
  );
}

/** Màn hình lỗi khi không mở được dữ liệu, thay cho toàn bộ app (K9). */
export function StorageErrorScreen({ code }: { code: BootErrorCode }) {
  const content = ERROR_CONTENT[code];
  return (
    <FullScreenMessage
      heading={content.heading}
      paragraphs={content.paragraphs}
      buttonLabel="Thử lại"
      role="alert"
    />
  );
}

/** Tab khác vừa nâng cấp dữ liệu: kết nối ở tab này đã đóng, cần tải lại. */
export function VersionChangedScreen() {
  return (
    <FullScreenMessage
      heading="Ứng dụng vừa được cập nhật"
      paragraphs={['Ứng dụng vừa được cập nhật. Hãy tải lại trang.']}
      buttonLabel="Tải lại trang"
      role="alert"
    />
  );
}

/** Trạng thái đang mở dữ liệu (không để trắng trang). */
export function LoadingScreen() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 font-sans text-slate-700">
      <p role="status">Đang tải dữ liệu...</p>
    </div>
  );
}
