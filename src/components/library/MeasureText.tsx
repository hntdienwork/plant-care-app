import { Fragment } from 'react';
import type { Measure } from '../../content/index.ts';
import { isConflicting } from '../../domain/measure';
import { formatValue } from '../../lib/library-format';
import { SourceRefs } from './SourceRefs';
import { useSourceNumbering } from './source-numbering';

interface MeasureTextProps {
  measure: Measure;
}

function conflicting(measure: Measure): boolean {
  try {
    return isConflicting(measure.values);
  } catch {
    // Dữ liệu đã validate lúc build. Nếu vẫn lỗi (trộn dimension) thì coi là khác nhau, không crash.
    return true;
  }
}

/**
 * FR-5/FR-7 (R11): 1 value thì hiện một khoảng. >= 2 value thì hiện ĐỦ mọi value theo thứ tự dữ liệu,
 * ngăn bằng "; ", mỗi value kèm tên nguồn và dấu [n]. Mâu thuẫn thì thêm nhãn "Các nguồn ghi khác nhau".
 * Không chọn hộ, không gộp khoảng, không tính trung bình.
 */
export function MeasureText({ measure }: MeasureTextProps) {
  const { byId } = useSourceNumbering();
  const values = measure.values;
  if (values.length === 1) return <span>{formatValue(values[0]!)}</span>;

  return (
    <span data-measure-multi>
      {values.map((value, i) => (
        <Fragment key={i}>
          {i > 0 && '; '}
          <span data-measure-value>
            {formatValue(value)} theo{' '}
            {value.sources.map((id, j) => (
              <Fragment key={id}>
                {j > 0 && ', '}
                {byId.get(id)?.source.publisher ?? id}
                <SourceRefs ids={[id]} />
              </Fragment>
            ))}
          </span>
        </Fragment>
      ))}
      {conflicting(measure) && (
        <span className="ml-2 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900">
          Các nguồn ghi khác nhau
        </span>
      )}
    </span>
  );
}
