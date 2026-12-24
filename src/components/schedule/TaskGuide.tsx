import { useMemo } from 'react';
import { Link } from 'react-router';
import type { Plant, Source } from '../../content/index.ts';
import { collectPlantSourceIds } from '../../content/source-order';
import type { CareTask } from '../../data';
import { isStageCheck } from '../../domain/care-schedule';
import { GUIDE_MISSING_NOTE } from '../../lib/my-plants-format';
import { MeasureText } from '../library/MeasureText';
import { SourceRefs } from '../library/SourceRefs';
import { buildNumbering, SourceNumberingContext } from '../library/source-numbering';

const LINK =
  'inline-flex min-h-11 items-center font-semibold text-green-800 underline underline-offset-2 hover:text-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800';

interface TaskGuideProps {
  task: CareTask;
  species: Plant | undefined;
  sourceMap: ReadonlyMap<string, Source>;
}

/** FR-21: hướng dẫn ngắn của một việc. Thông tin chăm sóc chỉ lấy từ nội dung có nguồn. */
export function TaskGuide({ task, species, sourceMap }: TaskGuideProps) {
  return (
    <div className="space-y-2 text-slate-700" data-task-guide>
      <GuideBody task={task} species={species} sourceMap={sourceMap} />
      <Link to={`/my-plants/${task.plantId}`} className={LINK}>
        Xem chi tiết cây
      </Link>
    </div>
  );
}

function GuideBody({ task, species, sourceMap }: TaskGuideProps) {
  const numbering = useMemo(
    () => ({
      ...buildNumbering(species ? collectPlantSourceIds(species) : [], sourceMap),
      basePath: species ? `/library/${species.slug}` : '',
    }),
    [species, sourceMap],
  );

  if (task.origin === 'user') return <p>Việc bạn tự thêm.</p>;

  const stage = species?.stages.find((s) => s.key === task.stageKey);
  if (isStageCheck(task) && stage) {
    return (
      <>
        <p>
          Giai đoạn hiện tại: <strong data-guide-stage>{stage.name}</strong>
        </p>
        <p className="font-semibold text-slate-900">Dấu hiệu chuyển giai đoạn:</p>
        <ul className="list-disc pl-5" data-completion-signs>
          {stage.completionSigns.map((sign, i) => (
            <li key={i}>{sign}</li>
          ))}
        </ul>
      </>
    );
  }

  const template = stage?.tasks.find((t) => t.id === task.templateId);
  if (!species || !template) return <p data-note>{GUIDE_MISSING_NOTE}</p>;
  return (
    <SourceNumberingContext.Provider value={numbering}>
      <p>
        {template.instruction}
        <SourceRefs ids={template.sources} />
      </p>
      {template.schedule.type === 'repeat' && (
        <p data-guide-frequency>
          <span className="font-semibold text-slate-900">Tần suất:</span>{' '}
          <MeasureText measure={template.schedule.interval} />
        </p>
      )}
      {template.dose && (
        <p data-guide-dose>
          <span className="font-semibold text-slate-900">Liều lượng:</span>{' '}
          <MeasureText measure={template.dose} />
        </p>
      )}
      <Link to={`/library/${species.slug}#nguon-tham-khao`} className={`mr-4 ${LINK}`}>
        Xem nguồn tham khảo
      </Link>
    </SourceNumberingContext.Provider>
  );
}
