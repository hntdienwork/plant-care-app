import { z } from 'zod';
import { SourceIdsSchema } from './primitives.ts';

/** Mục 5.3.1: đơn vị, dimension và giới hạn hợp lý (chỉ để bắt lỗi gõ nhầm). */
export interface UnitInfo {
  readonly dimension: Dimension;
  readonly lo: number;
  /** true: giá trị phải lớn hơn `lo` hẳn (> lo). false: >= lo. */
  readonly loExclusive: boolean;
  readonly hi: number;
}

export const DIMENSIONS = [
  'duration',
  'frequency',
  'length',
  'sunlight',
  'mass',
  'volume',
  'mass-concentration',
  'volume-concentration',
  'count',
  'temperature',
] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export const UNIT_INFO = {
  day: { dimension: 'duration', lo: 0, loExclusive: false, hi: 3650 },
  week: { dimension: 'duration', lo: 0, loExclusive: false, hi: 520 },
  'times-per-day': { dimension: 'frequency', lo: 0, loExclusive: true, hi: 24 },
  'times-per-week': { dimension: 'frequency', lo: 0, loExclusive: true, hi: 168 },
  'days-between': { dimension: 'frequency', lo: 0, loExclusive: true, hi: 365 },
  cm: { dimension: 'length', lo: 0, loExclusive: false, hi: 1000 },
  'hours-per-day': { dimension: 'sunlight', lo: 0, loExclusive: true, hi: 24 },
  g: { dimension: 'mass', lo: 0, loExclusive: false, hi: 100000 },
  ml: { dimension: 'volume', lo: 0, loExclusive: false, hi: 100000 },
  'g-per-l': { dimension: 'mass-concentration', lo: 0, loExclusive: false, hi: 1000 },
  'ml-per-l': { dimension: 'volume-concentration', lo: 0, loExclusive: false, hi: 1000 },
  count: { dimension: 'count', lo: 0, loExclusive: false, hi: 10000 },
  celsius: { dimension: 'temperature', lo: -50, loExclusive: false, hi: 80 },
} as const satisfies Record<string, UnitInfo>;

export type Unit = keyof typeof UNIT_INFO;
export const UNITS = Object.keys(UNIT_INFO) as [Unit, ...Unit[]];

/** Mục 5.3.2: trường nào dùng nhóm đơn vị nào. */
export interface MeasureFieldRule {
  /** Nhóm đơn vị cho phép. `'any'`: bất kỳ một dimension (figures). */
  readonly dimensions: readonly Dimension[] | 'any';
  /** Mọi giá trị phải có min > 0. */
  readonly positiveMin?: boolean;
}

export const MEASURE_FIELD_RULES = {
  duration: { dimensions: ['duration'], positiveMin: true },
  offset: { dimensions: ['duration'] },
  frequency: { dimensions: ['frequency'] },
  sunHours: { dimensions: ['sunlight'] },
  dose: { dimensions: ['mass', 'volume', 'mass-concentration', 'volume-concentration'] },
  figure: { dimensions: 'any' },
} as const satisfies Record<string, MeasureFieldRule>;

export const MeasureValueSchema = z.strictObject({
  min: z.number(),
  max: z.number(),
  unit: z.enum(UNITS),
  sources: SourceIdsSchema,
});

/** Mục 5.3/5.4: một Measure có >= 2 values khác nhau là mâu thuẫn giữa các nguồn. */
export const MeasureSchema = z.strictObject({
  values: z.array(MeasureValueSchema).min(1),
});
