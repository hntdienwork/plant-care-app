import { z } from 'zod';
import { PlantSchema } from './plant.ts';
import { SourceSchema } from './source.ts';

/** Gói nội dung = meta.json + sources.json + plants/<slug>.json. */
export const ContentBundleSchema = z.strictObject({
  contentVersion: z.number().int().min(1),
  sources: z.array(SourceSchema),
  plants: z.array(PlantSchema),
});
