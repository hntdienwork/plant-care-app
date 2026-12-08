/**
 * Entry công khai của nội dung (A4). T3a chỉ export KIỂU (`export type`) để Zod không vào bundle của app.
 * Accessor runtime (listPlants, getPlant...) thuộc T4.
 */
export type {
  CareTaskTemplate,
  ContentBundle,
  GrowthStage,
  HarvestBlock,
  Illustration,
  LightBlock,
  Measure,
  MeasureValue,
  Plant,
  PlantingMethod,
  Source,
  StageGuideStep,
  SuppliesBlock,
  TextBlock,
  WaterBlock,
} from './schema/index.ts';
export type { SourceWhitelist, WhitelistEntry } from './schema/whitelist.ts';
