import { Link, useSearchParams } from 'react-router';
import { NewPlantForm } from '../components/my-plants/NewPlantForm';
import { getPlant } from '../content/library';
import { useDocumentTitle } from '../lib/useDocumentTitle';

/**
 * `/my-plants/new?species=<slug>` (F04, FR-10): form tạo cây cho loại cây đã chọn trong thư viện.
 * `species` thiếu/rỗng/sai hoa thường/không có: giữ hành vi T4 (thông báo + link thư viện), không 404 (Q3).
 */
export function NewPlantPage() {
  useDocumentTitle('Trồng cây mới');
  const [searchParams] = useSearchParams();
  const plant = getPlant(searchParams.get('species') ?? '');

  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">Trồng cây mới</h1>
      {plant ? (
        <NewPlantForm key={plant.slug} plant={plant} />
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
