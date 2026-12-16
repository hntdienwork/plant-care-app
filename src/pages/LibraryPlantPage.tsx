import { useParams } from 'react-router';
import { PlantDetail } from '../components/library/PlantDetail';
import { getPlant, getSourceMap } from '../content/library';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { NotFoundPage } from './NotFoundPage';
import type { Plant } from '../content/index.ts';

function PlantPage({ plant }: { plant: Plant }) {
  useDocumentTitle(plant.name);
  return <PlantDetail plant={plant} sourceMap={getSourceMap()} />;
}

/**
 * `/library/:slug`: slug khớp chính xác (phân biệt hoa thường) một cây đã phát hành thì hiện chi tiết.
 * Không khớp (chưa phát hành, sai hoa thường...) thì hiện đúng trang 404 của app, URL giữ nguyên (FR-20).
 */
export function LibraryPlantPage() {
  const { slug = '' } = useParams();
  const plant = getPlant(slug);
  if (!plant) return <NotFoundPage showLibraryLink />;
  return <PlantPage key={plant.slug} plant={plant} />;
}
