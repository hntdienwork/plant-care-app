import { z } from 'zod';
import { MeasureSchema } from './measure.ts';
import {
  KeySchema,
  ShortTextSchema,
  SourceIdSchema,
  SourceIdsSchema,
  TextSchema,
} from './primitives.ts';

/** K11: loại việc chốt ở T3a. */
export const TASK_TYPES = [
  'water',
  'fertilize',
  'prune',
  'thin',
  'weed',
  'pest-check',
  'transplant',
  'harvest',
  'other',
] as const;

export const IMAGE_LICENSES = ['self-made', 'CC0-1.0', 'CC-BY-4.0', 'CC-BY-SA-4.0'] as const;

const FiguresSchema = z.array(z.strictObject({ label: ShortTextSchema, measure: MeasureSchema }));

export const IllustrationSchema = z.strictObject({
  kind: z.enum(['icon', 'image']),
  ref: ShortTextSchema,
  alt: ShortTextSchema,
  license: z.enum(IMAGE_LICENSES),
  attributionSourceId: SourceIdSchema.optional(),
});

export const TextBlockSchema = z.strictObject({
  text: TextSchema,
  figures: FiguresSchema.optional(),
  sources: SourceIdsSchema,
});

export const LightBlockSchema = z.strictObject({
  text: TextSchema,
  level: z.enum(['full-sun', 'part-shade', 'shade']),
  sunHours: MeasureSchema.optional(),
  figures: FiguresSchema.optional(),
  sources: SourceIdsSchema,
});

/** T3b (quyết định 4): `frequency` tuỳ chọn. Vắng thì app không tạo lịch tưới tự động. */
export const WaterBlockSchema = z.strictObject({
  text: TextSchema,
  frequency: MeasureSchema.optional(),
  figures: FiguresSchema.optional(),
  sources: SourceIdsSchema,
});

export const HarvestBlockSchema = z.strictObject({
  text: TextSchema.optional(),
  daysToHarvest: MeasureSchema,
  figures: FiguresSchema.optional(),
  sources: SourceIdsSchema,
});

export const SuppliesBlockSchema = z.strictObject({
  items: z
    .array(z.strictObject({ name: ShortTextSchema, note: ShortTextSchema.optional() }))
    .min(1),
  sources: SourceIdsSchema,
});

export const PlantingMethodSchema = z.strictObject({
  key: KeySchema,
  label: ShortTextSchema,
  description: TextSchema.optional(),
  startStageKey: KeySchema,
  sources: SourceIdsSchema,
});

/** T3b (quyết định 3): `why`, `successSign` tuỳ chọn, chỉ điền khi có nguồn. Có mặt thì vẫn là Text hợp lệ. */
export const StageGuideStepSchema = z.strictObject({
  title: ShortTextSchema,
  whatToDo: TextSchema,
  why: TextSchema.optional(),
  successSign: TextSchema.optional(),
  image: IllustrationSchema.optional(),
  figures: FiguresSchema.optional(),
  sources: SourceIdsSchema,
});

const ScheduleSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('once'), offsetDays: MeasureSchema }),
  z.strictObject({
    type: z.literal('repeat'),
    interval: MeasureSchema,
    startOffsetDays: MeasureSchema.optional(),
  }),
]);

export const CareTaskTemplateSchema = z.strictObject({
  id: KeySchema,
  type: z.enum(TASK_TYPES),
  title: ShortTextSchema,
  instruction: TextSchema,
  schedule: ScheduleSchema,
  dose: MeasureSchema.optional(),
  sources: SourceIdsSchema,
});

export const GrowthStageSchema = z.strictObject({
  key: KeySchema,
  name: ShortTextSchema,
  description: TextSchema,
  completionSigns: z.array(ShortTextSchema).min(1),
  duration: MeasureSchema,
  commonMistakes: z
    .strictObject({ items: z.array(ShortTextSchema).min(1), sources: SourceIdsSchema })
    .optional(),
  figures: FiguresSchema.optional(),
  steps: z.array(StageGuideStepSchema).min(1),
  tasks: z.array(CareTaskTemplateSchema),
  sources: SourceIdsSchema,
});

export const PlantSchema = z.strictObject({
  slug: KeySchema,
  name: ShortTextSchema,
  aliases: z.array(ShortTextSchema),
  group: z.enum(['leafy', 'herb', 'fruiting']),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  illustration: IllustrationSchema,
  overview: TextBlockSchema,
  light: LightBlockSchema,
  water: WaterBlockSchema,
  soil: TextBlockSchema.optional(),
  fertilizer: TextBlockSchema.optional(),
  harvestTime: HarvestBlockSchema,
  supplies: SuppliesBlockSchema.optional(),
  plantingMethods: z.array(PlantingMethodSchema).min(1),
  stages: z.array(GrowthStageSchema).min(3),
});
