import type { ContentBundle } from '../schema/index.ts';
import type { ContentError } from './errors.ts';
import { checkRelations, countBlocks } from './relations.ts';
import { checkStructure } from './structure.ts';
import { validateWhitelist } from './whitelist.ts';

export interface ContentStats {
  plants: number;
  sources: number;
  /** Số khối có `sources` (12 loại ở mục 5.5). */
  blocks: number;
  contentVersion: number;
}

export type ContentValidation =
  { ok: true; stats: ContentStats } | { ok: false; errors: ContentError[] };

/**
 * Hàm thuần (K5): không đọc đĩa, không đọc đồng hồ. `today` (YYYY-MM-DD, giờ Việt Nam) do bên gọi truyền vào.
 *  Pha 0: whitelist. Pha 1: cấu trúc (Zod). Pha 2: kiểm chéo. Dừng ở pha đầu tiên có lỗi.
 */
export function validateContent(
  bundle: unknown,
  whitelist: unknown,
  ctx: { today: string },
): ContentValidation {
  const wl = validateWhitelist(whitelist, ctx.today);
  if (!wl.ok) return { ok: false, errors: wl.errors };

  const structure = checkStructure(bundle);
  if (!structure.ok) return { ok: false, errors: structure.errors };

  const data: ContentBundle = structure.data;
  const errors = checkRelations(data, wl.whitelist.entries, ctx.today);
  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    stats: {
      plants: data.plants.length,
      sources: data.sources.length,
      blocks: countBlocks(data),
      contentVersion: data.contentVersion,
    },
  };
}

export function formatStats(stats: ContentStats): string {
  return `[nội dung] Hợp lệ: ${stats.plants} cây, ${stats.sources} nguồn, ${stats.blocks} khối có nguồn, contentVersion ${stats.contentVersion}`;
}
