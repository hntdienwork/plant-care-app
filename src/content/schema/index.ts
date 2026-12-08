import type { z } from 'zod';
import type { ContentBundleSchema } from './bundle.ts';
import type { MeasureSchema, MeasureValueSchema } from './measure.ts';
import type {
  CareTaskTemplateSchema,
  GrowthStageSchema,
  HarvestBlockSchema,
  IllustrationSchema,
  LightBlockSchema,
  PlantSchema,
  PlantingMethodSchema,
  StageGuideStepSchema,
  SuppliesBlockSchema,
  TextBlockSchema,
  WaterBlockSchema,
} from './plant.ts';
import type { SourceSchema } from './source.ts';

export type ContentBundle = z.infer<typeof ContentBundleSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type Measure = z.infer<typeof MeasureSchema>;
export type MeasureValue = z.infer<typeof MeasureValueSchema>;
export type Plant = z.infer<typeof PlantSchema>;
export type TextBlock = z.infer<typeof TextBlockSchema>;
export type LightBlock = z.infer<typeof LightBlockSchema>;
export type WaterBlock = z.infer<typeof WaterBlockSchema>;
export type HarvestBlock = z.infer<typeof HarvestBlockSchema>;
export type SuppliesBlock = z.infer<typeof SuppliesBlockSchema>;
export type PlantingMethod = z.infer<typeof PlantingMethodSchema>;
export type GrowthStage = z.infer<typeof GrowthStageSchema>;
export type StageGuideStep = z.infer<typeof StageGuideStepSchema>;
export type CareTaskTemplate = z.infer<typeof CareTaskTemplateSchema>;
export type Illustration = z.infer<typeof IllustrationSchema>;
