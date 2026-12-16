import { Link, useSearchParams } from 'react-router';
import { getPlant } from '../content/library';
import { useDocumentTitle } from '../lib/useDocumentTitle';

/**
 * `/my-plants/new?species=<slug>` (T4, quyết định Q1): trang giữ chỗ nhận cây đã chọn từ thư viện.
 * T5 thay bằng form tạo cây thật, giữ hợp đồng URL `?species=<slug>`.
 * Trang này không ghi gì vào repository/IndexedDB (FR-33).
 */
export function NewPlantPage() {
  useDocumentTitle('Trồng cây mới');
  const [searchParams] = useSearchParams();
  const plant = getPlant(searchParams.get('species') ?? '');

  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">Trồng cây mới</h1>
      {plant ? (
        <>
          <p className="mt-2 text-slate-900">
            Cây đã chọn: <strong>{plant.name}</strong>
          </p>
          <p className="mt-2 text-slate-700">Form tạo cây đang được xây dựng.</p>
          <Link
            to={`/library/${plant.slug}`}
            className="mt-4 inline-flex min-h-11 items-center rounded-lg border border-green-800 px-4 font-semibold text-green-800 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            Quay lại trang của cây trong thư viện
          </Link>
        </>
      ) : (
        <>
          <p className="mt-2 text-slate-700">Chưa chọn cây hoặc cây không có trong thư viện.</p>
          <Link
            to="/library"
            className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-green-800 px-4 font-semibold text-white hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            Xem thư viện cây
          </Link>
        </>
      )}
    </section>
  );
}
