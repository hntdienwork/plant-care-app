import { formatErrors } from '../../src/content/validate/errors.ts';
import {
  formatStats,
  validateContent,
  type ContentStats,
} from '../../src/content/validate/validateContent.ts';
import { readContentFromDisk, type ContentPaths } from './readContentFromDisk.ts';
import { todayInVietnam } from './today.ts';

export type DiskValidation =
  { ok: true; stats: ContentStats; lines: string[] } | { ok: false; lines: string[] };

/** Đọc đĩa rồi validate. `lines` là các dòng định dạng mục 9.1 (hợp lệ: một dòng thống kê). */
export function validateFromDisk(
  paths: ContentPaths,
  today: string = todayInVietnam(),
): DiskValidation {
  const disk = readContentFromDisk(paths);
  if (disk.errors.length > 0) return { ok: false, lines: formatErrors(disk.errors) };
  const result = validateContent(disk.bundle, disk.whitelist, { today });
  if (!result.ok) return { ok: false, lines: formatErrors(result.errors) };
  return { ok: true, stats: result.stats, lines: [formatStats(result.stats)] };
}
