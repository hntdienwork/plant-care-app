import { useParams } from 'react-router';
import { PagePlaceholder } from '../components/PagePlaceholder';

/** Giữ chỗ chi tiết cây trong thư viện. Chấp nhận mọi slug (T4 sẽ trả 404 cho slug không tồn tại). */
export function LibraryPlantPage() {
  const { slug = '' } = useParams();

  return (
    <PagePlaceholder title="Chi tiết cây trong thư viện">
      <p className="mt-4 text-slate-700">
        Mã cây trong thư viện:{' '}
        <code data-testid="library-slug" className="rounded bg-slate-200 px-1.5 py-0.5 break-all">
          {slug}
        </code>
      </p>
    </PagePlaceholder>
  );
}
