import { Link } from 'react-router';
import { useDocumentTitle } from '../lib/useDocumentTitle';

interface NotFoundPageProps {
  /** Thêm link phụ "Xem thư viện cây" (dùng cho slug thư viện không tồn tại, FR-20). */
  showLibraryLink?: boolean;
}

/** Trang 404 của app, hiển thị trong layout chung (bottom nav vẫn hiện). */
export function NotFoundPage({ showLibraryLink = false }: NotFoundPageProps) {
  useDocumentTitle('Không tìm thấy trang');

  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">Không tìm thấy trang</h1>
      <p className="mt-2 text-slate-700">
        Đường dẫn bạn mở không tồn tại hoặc đã được đổi. Hãy quay về trang chính để tiếp tục.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/today"
          className="inline-flex min-h-11 items-center rounded-lg bg-green-800 px-4 font-semibold text-white hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
        >
          Về trang Hôm nay
        </Link>
        {showLibraryLink && (
          <Link
            to="/library"
            className="inline-flex min-h-11 items-center rounded-lg border border-green-800 px-4 font-semibold text-green-800 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            Xem thư viện cây
          </Link>
        )}
      </div>
    </section>
  );
}
