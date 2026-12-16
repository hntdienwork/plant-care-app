import { useId, useState } from 'react';
import type { GrowthStage } from '../../content/index.ts';
import { GuideStep } from './GuideStep';
import { MeasureText } from './MeasureText';
import { SourceRefs } from './SourceRefs';

interface StageItemProps {
  stage: GrowthStage;
  /** Số thứ tự giai đoạn (1..n). */
  index: number;
}

/**
 * FR-25/FR-26: một giai đoạn. Khi thu gọn vẫn hiện "Giai đoạn k", tên, thời lượng, mô tả.
 * Nút "Xem các bước" (aria-expanded) mở phần dấu hiệu chuyển giai đoạn, lỗi thường gặp và các bước.
 * Mặc định thu gọn, mỗi giai đoạn mở/đóng độc lập.
 */
export function StageItem({ stage, index }: StageItemProps) {
  const [expanded, setExpanded] = useState(false);
  const headingId = useId();
  const panelId = useId();

  return (
    <li
      data-block="stage"
      data-stage-key={stage.key}
      aria-labelledby={headingId}
      className="rounded-xl border border-slate-200 bg-white p-4"
    >
      <p className="text-sm font-semibold text-green-800">Giai đoạn {index}</p>
      <h3 id={headingId} className="text-lg font-bold text-slate-900">
        {stage.name}
      </h3>
      <p className="mt-1 text-slate-700" data-stage-duration>
        <span className="font-semibold text-slate-900">Thời lượng:</span>{' '}
        <MeasureText measure={stage.duration} />
      </p>
      <p className="mt-2 text-slate-700">
        {stage.description}
        <SourceRefs ids={stage.sources} />
      </p>

      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded((value) => !value)}
        className="mt-3 inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg border border-green-800 px-4 font-semibold text-green-800 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
      >
        Xem các bước
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={expanded ? 'rotate-180' : ''}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <div id={panelId} hidden={!expanded}>
        {expanded && (
          <div className="mt-4 space-y-4">
            <div>
              <h4 className="font-semibold text-slate-900">Dấu hiệu chuyển giai đoạn</h4>
              <ul className="mt-1 list-disc pl-5 text-slate-700">
                {stage.completionSigns.map((sign, i) => (
                  <li key={i}>{sign}</li>
                ))}
              </ul>
            </div>

            {stage.commonMistakes && (
              <div data-block="mistakes">
                <h4 className="font-semibold text-slate-900">Lỗi thường gặp</h4>
                <ul className="mt-1 list-disc pl-5 text-slate-700">
                  {stage.commonMistakes.items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
                <p className="mt-1 text-sm text-slate-600">
                  Nguồn:
                  <SourceRefs ids={stage.commonMistakes.sources} />
                </p>
              </div>
            )}

            <div>
              <h4 className="font-semibold text-slate-900">Các bước</h4>
              <ol className="mt-2 space-y-2" data-stage-steps>
                {stage.steps.map((step, i) => (
                  <GuideStep key={i} step={step} index={i + 1} />
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}
