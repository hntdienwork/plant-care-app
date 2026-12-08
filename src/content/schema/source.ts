import { z } from 'zod';
import { LocalDateSchema, ShortTextSchema, SourceIdSchema } from './primitives.ts';

/** Mục 5.2. Mọi kiểm tra URL/whitelist/tier nằm ở pha 2 để mỗi lỗi có mã riêng. */
export const SourceSchema = z.strictObject({
  id: SourceIdSchema,
  url: z.string(),
  publisher: ShortTextSchema,
  title: z.string().trim().min(1).max(300),
  accessedAt: LocalDateSchema,
  tier: z.union([z.literal(1), z.literal(2)]),
  language: z.enum(['vi', 'en']),
  agricultureUnit: ShortTextSchema.optional(),
});
