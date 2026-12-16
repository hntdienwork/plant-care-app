import { Link } from 'react-router';
import type { Measure, Plant } from '../../content/index.ts';
import {
  formatDifficulty,
  formatValue,
  GROUP_LABELS,
  LIGHT_LEVEL_LABELS,
} from '../../lib/library-format';
import { PlantIllustration } from './PlantIllustration';

/** Thẻ danh sách: >= 2 value thì liệt kê đủ, ngăn bằng " hoặc " (tên nguồn có ở trang chi tiết). */
function valuesText(measure: Measure): string {
  return measure.values.map(formatValue).join(' hoặc ');
}

interface PlantCardProps {
  plant: Plant;
}

/** FR-13: một thẻ cây, cả thẻ là link tới trang chi tiết. */
export function PlantCard({ plant }: PlantCardProps) {
  const light = LIGHT_LEVEL_LABELS[plant.light.level];
  return (
    <Link
      to={`/library/${plant.slug}`}
      data-testid="plant-card"
      data-slug={plant.slug}
      className="flex min-h-11 gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-green-700 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
    >
      <PlantIllustration
        illustration={plant.illustration}
        size={56}
        decorative
        className="shrink-0"
      />
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-bold text-slate-900">{plant.name}</h2>
        <p className="mt-1 flex flex-wrap gap-1.5 text-sm">
          <span className="rounded-full bg-green-100 px-2 py-0.5 font-medium text-green-900">
            {GROUP_LABELS[plant.group]}
          </span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-800">
            Độ khó: {formatDifficulty(plant.difficulty)}
          </span>
        </p>
        <p className="mt-2 text-sm text-slate-700">
          Thu hoạch sau {valuesText(plant.harvestTime.daysToHarvest)}
        </p>
        <p className="text-sm text-slate-700">
          {plant.light.sunHours ? `${light}, ${valuesText(plant.light.sunHours)}` : light}
        </p>
      </div>
    </Link>
  );
}
