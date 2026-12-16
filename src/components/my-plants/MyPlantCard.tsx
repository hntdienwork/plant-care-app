import { Link } from 'react-router';
import type { Plant } from '../../content/index.ts';
import type { UserPlant } from '../../data';
import { formatDisplayDate } from '../../domain/local-date';
import { stageProgress } from '../../domain/plant-progress';
import { dayCountText, SPECIES_MISSING_NOTE, STATUS_LABELS } from '../../lib/my-plants-format';
import { PlantThumb } from './PlantThumb';
import { ProgressBar } from './ProgressBar';

interface MyPlantCardProps {
  plant: UserPlant;
  /** Loại cây trong thư viện (undefined nếu không còn, FR-4). */
  species: Plant | undefined;
  /** Thumbnail ảnh đại diện, nếu có. */
  thumbnail: Blob | null;
  today: string;
}

/** FR-19/FR-20: thẻ một cây, cả thẻ là link tới trang chi tiết. */
export function MyPlantCard({ plant, species, thumbnail, today }: MyPlantCardProps) {
  const active = plant.status === 'active';
  const stage = species?.stages.find((s) => s.key === plant.currentStageKey);
  const progress = active && species ? stageProgress(species.stages, plant.currentStageKey) : null;

  return (
    <Link
      to={`/my-plants/${plant.id}`}
      data-testid="my-plant-card"
      data-plant-id={plant.id}
      className="flex min-h-11 gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-green-700 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
    >
      <PlantThumb photo={thumbnail} species={species} name={plant.name} size={64} />
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-bold break-words text-slate-900" data-plant-name>
          {plant.name}
        </h2>
        <p className="text-sm break-words text-slate-700" data-species-name>
          {species ? species.name : SPECIES_MISSING_NOTE}
        </p>
        {active ? (
          <>
            {stage && (
              <p className="mt-1 text-sm font-medium text-green-900" data-stage-name>
                {stage.name}
              </p>
            )}
            <p className="text-sm text-slate-700" data-day-count>
              {dayCountText(plant.startDate, today)}
            </p>
            {progress && <ProgressBar progress={progress} />}
          </>
        ) : (
          <>
            <p className="mt-1">
              <span
                className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-sm font-semibold text-slate-800"
                data-status-label
              >
                {STATUS_LABELS[plant.status]}
              </span>
            </p>
            {plant.endedOn && (
              <p className="text-sm text-slate-700" data-ended-on>
                Kết thúc ngày {formatDisplayDate(plant.endedOn)}
              </p>
            )}
          </>
        )}
      </div>
    </Link>
  );
}
