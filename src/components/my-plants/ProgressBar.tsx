import type { StageProgress } from '../../domain/plant-progress';

/** FR-24: thanh tiến độ theo thứ tự giai đoạn, có giá trị ARIA và nhãn "Giai đoạn k/n". */
export function ProgressBar({ progress }: { progress: StageProgress }) {
  const label = `Giai đoạn ${progress.index}/${progress.total}`;
  return (
    <div className="mt-2">
      <p className="text-sm font-semibold text-slate-800" data-progress-label>
        {label}
      </p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
        aria-label={label}
        className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
      >
        <div
          className="h-full rounded-full bg-green-700"
          style={{ width: `${progress.percent}%` }}
        />
      </div>
    </div>
  );
}
