import type { ReactNode } from 'react';
import type { StageGuideStep } from '../../content/index.ts';
import { PlantIllustration } from './PlantIllustration';
import { SourceRefs } from './SourceRefs';

interface GuideStepProps {
  step: StageGuideStep;
  /** Số thứ tự bước trong giai đoạn (1..n). */
  index: number;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mt-1">
      <dt className="text-sm font-semibold text-slate-900">{label}</dt>
      <dd className="text-slate-700">{children}</dd>
    </div>
  );
}

/**
 * FR-27: một bước hướng dẫn. "Vì sao" và "Dấu hiệu làm đúng" chỉ hiện khi dữ liệu có,
 * thiếu thì không hiện nhãn, không ô trống, không chữ thay thế.
 */
export function GuideStep({ step, index }: GuideStepProps) {
  return (
    <li data-block="step" className="rounded-lg border border-slate-200 bg-white p-3">
      <h5 className="font-semibold text-slate-900">
        <span className="text-slate-600">{index}. </span>
        {step.title}
      </h5>
      {step.image && <PlantIllustration illustration={step.image} size={48} className="mt-2" />}
      <dl>
        <Field label="Làm gì">
          {step.whatToDo}
          <SourceRefs ids={step.sources} />
        </Field>
        {step.why !== undefined && <Field label="Vì sao">{step.why}</Field>}
        {step.successSign !== undefined && (
          <Field label="Dấu hiệu làm đúng">{step.successSign}</Field>
        )}
      </dl>
    </li>
  );
}
