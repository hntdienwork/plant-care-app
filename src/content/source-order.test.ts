import { describe, expect, it } from 'vitest';
import { S1, S2, S3, S4, validBundle, type Draft } from './__fixtures__/validBundle.ts';
import { collectPlantSourceIds } from './source-order.ts';

const EXTRA = 'nguon-chi-trong-value';
const TASK_ONLY = 'nguon-chi-trong-task';

describe('AC-23 (T4): collectPlantSourceIds với fixture', () => {
  it('thứ tự theo lần xuất hiện đầu tiên, không trùng', () => {
    const plant = validBundle().plants[0]!;
    // overview [S1, S3], light [S2, S3], ..., soil [S1, S4].
    expect(collectPlantSourceIds(plant)).toEqual([S1, S3, S2, S4]);
  });

  it('nguồn chỉ xuất hiện trong value của Measure hoặc trong tasks vẫn được đánh số', () => {
    const bundle: Draft = validBundle();
    const plant = bundle.plants[0];
    plant.stages[1].duration.values.push({ min: 3, max: 3, unit: 'week', sources: [EXTRA] });
    plant.stages[2].tasks.push({
      id: 'viec-mau',
      type: 'other',
      title: 'Việc mẫu',
      instruction: 'Mẫu.',
      schedule: {
        type: 'once',
        offsetDays: { values: [{ min: 1, max: 1, unit: 'day', sources: [S1] }] },
      },
      sources: [TASK_ONLY],
    });
    const ids = collectPlantSourceIds(plant);
    expect(ids).toEqual([S1, S3, S2, S4, EXTRA, TASK_ONLY]);
  });

  it('attributionSourceId của minh hoạ được đánh số', () => {
    const bundle: Draft = validBundle();
    bundle.plants[0].illustration.attributionSourceId = 'nguon-anh';
    expect(collectPlantSourceIds(bundle.plants[0])).toContain('nguon-anh');
  });
});
