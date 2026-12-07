import { useParams } from 'react-router';
import { PagePlaceholder } from '../components/PagePlaceholder';

/** Giữ chỗ chi tiết "cây của tôi". T5 thay bằng trang thật. */
export function PlantDetailPage() {
  const { plantId = '' } = useParams();

  return (
    <PagePlaceholder title="Chi tiết cây của tôi">
      <p className="mt-4 text-slate-700">
        Mã cây:{' '}
        <code data-testid="plant-id" className="rounded bg-slate-200 px-1.5 py-0.5 break-all">
          {plantId}
        </code>
      </p>
    </PagePlaceholder>
  );
}
