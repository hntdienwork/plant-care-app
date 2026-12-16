import { describe, expect, it } from 'vitest';
import { ContentBundleSchema } from './bundle.ts';
import { UNITS, UNIT_INFO } from './measure.ts';
import { isRealLocalDate } from './primitives.ts';
import { validBundle } from '../__fixtures__/validBundle.ts';

describe('schema nội dung (AC bổ sung B-1)', () => {
  it('validBundle() qua schema', () => {
    expect(ContentBundleSchema.safeParse(validBundle()).success).toBe(true);
  });

  it('object chặt: key lạ ở bundle bị từ chối', () => {
    expect(ContentBundleSchema.safeParse({ ...validBundle(), extra: 1 }).success).toBe(false);
  });

  it('Key: chỉ kebab-case ASCII, 2-60 ký tự', () => {
    const bad = [
      'Gieo-Hat',
      'gieo_hat',
      'gieo hat',
      'gieo--hat',
      '-gieo',
      'a',
      'x'.repeat(61),
      'gieo-hạt',
    ];
    for (const key of bad) {
      const bundle = validBundle();
      bundle.plants[0]!.stages[0]!.key = key;
      expect(ContentBundleSchema.safeParse(bundle).success, key).toBe(false);
    }
  });

  it('Text: không rỗng sau khi cắt, tối đa 1500, không chứa < hoặc >', () => {
    const set = (text: string) => {
      const bundle = validBundle();
      bundle.plants[0]!.overview.text = text;
      return ContentBundleSchema.safeParse(bundle).success;
    };
    expect(set('   ')).toBe(false);
    expect(set('x'.repeat(1501))).toBe(false);
    expect(set('x'.repeat(1500))).toBe(true);
    expect(set('a < b')).toBe(false);
    expect(set('a > b')).toBe(false);
  });

  it('stages >= 3 và plantingMethods >= 1', () => {
    const a = validBundle();
    a.plants[0]!.stages.length = 2;
    expect(ContentBundleSchema.safeParse(a).success).toBe(false);
    const b = validBundle();
    b.plants[0]!.plantingMethods.length = 0;
    expect(ContentBundleSchema.safeParse(b).success).toBe(false);
  });

  it('T3b: water.frequency, why, successSign tuỳ chọn; có mặt thì phải là Text/Measure hợp lệ', () => {
    const noFrequency = validBundle();
    delete (noFrequency.plants[0]!.water as unknown as Record<string, unknown>).frequency;
    expect(ContentBundleSchema.safeParse(noFrequency).success).toBe(true);

    const noWhy = validBundle();
    const step = noWhy.plants[0]!.stages[0]!.steps[0]! as unknown as Record<string, unknown>;
    delete step.why;
    delete step.successSign;
    expect(ContentBundleSchema.safeParse(noWhy).success).toBe(true);

    for (const field of ['why', 'successSign'] as const) {
      for (const text of ['', '   ', 'a < b', 'x'.repeat(1501)]) {
        const bundle = validBundle();
        bundle.plants[0]!.stages[0]!.steps[0]![field] = text;
        expect(ContentBundleSchema.safeParse(bundle).success, `${field}=${text}`).toBe(false);
      }
    }

    const emptyFrequency = validBundle();
    emptyFrequency.plants[0]!.water.frequency = { values: [] };
    expect(ContentBundleSchema.safeParse(emptyFrequency).success).toBe(false);
  });

  it('water (khối), harvestTime, light, overview, illustration là bắt buộc', () => {
    for (const key of ['water', 'light', 'harvestTime', 'overview', 'illustration'] as const) {
      const bundle = validBundle();
      delete (bundle.plants[0] as unknown as Record<string, unknown>)[key];
      expect(ContentBundleSchema.safeParse(bundle).success, key).toBe(false);
    }
  });

  it('contentVersion là số nguyên >= 1', () => {
    for (const v of [0, 1.5, -1, '1']) {
      expect(
        ContentBundleSchema.safeParse({ contentVersion: v, sources: [], plants: [] }).success,
      ).toBe(false);
    }
  });

  it('LocalDate: chỉ ngày có thật dạng YYYY-MM-DD', () => {
    expect(isRealLocalDate('2026-12-08')).toBe(true);
    expect(isRealLocalDate('2028-02-29')).toBe(true);
    for (const bad of [
      '2026-02-29',
      '2026-02-30',
      '2026-13-01',
      '2026-1-5',
      '08/12/2026',
      '2026-12-08T00:00',
      '',
    ]) {
      expect(isRealLocalDate(bad), bad).toBe(false);
    }
  });

  it('mọi unit có dimension và giới hạn hợp lý', () => {
    expect(UNITS.length).toBe(Object.keys(UNIT_INFO).length);
    for (const unit of UNITS) {
      expect(UNIT_INFO[unit].hi).toBeGreaterThan(UNIT_INFO[unit].lo);
    }
  });
});
