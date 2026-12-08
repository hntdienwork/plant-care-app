import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ContentError } from '../../src/content/validate/errors.ts';

export interface ContentPaths {
  /** Thư mục chứa meta.json, sources.json, plants/. */
  dataDir: string;
  /** File whitelist JSON. */
  whitelistPath: string;
}

export interface ContentFromDisk {
  /** Gói nội dung ghép từ meta.json + sources.json + plants/*.json (chưa kiểm cấu trúc). */
  bundle: unknown;
  whitelist: unknown;
  /** Lỗi đọc đĩa: FILE_PARSE_ERROR, FILE_NAME_MISMATCH, FILE_UNEXPECTED. Có lỗi thì không nên validate tiếp. */
  errors: ContentError[];
}

function fileError(code: ContentError['code'], file: string, message: string): ContentError {
  return { code, file, path: [], blockPath: '(file)', field: '', message };
}

function readJson(
  path: string,
  label: string,
  errors: ContentError[],
): { ok: true; value: unknown } | { ok: false } {
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch (cause) {
    errors.push(
      fileError('FILE_PARSE_ERROR', label, `không đọc được file: ${(cause as Error).message}`),
    );
    return { ok: false };
  }
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch (cause) {
    errors.push(
      fileError('FILE_PARSE_ERROR', label, `JSON không hợp lệ: ${(cause as Error).message}`),
    );
    return { ok: false };
  }
}

/** Đọc nội dung và whitelist từ đĩa. Dùng chung cho plugin build, `validate:content` và test dữ liệu thật. */
export function readContentFromDisk(paths: ContentPaths): ContentFromDisk {
  const errors: ContentError[] = [];
  const meta = readJson(join(paths.dataDir, 'meta.json'), 'meta.json', errors);
  const sources = readJson(join(paths.dataDir, 'sources.json'), 'sources.json', errors);
  const whitelist = readJson(paths.whitelistPath, 'source-whitelist.json', errors);

  const plants: unknown[] = [];
  const plantsDir = join(paths.dataDir, 'plants');
  if (!existsSync(plantsDir) || !statSync(plantsDir).isDirectory()) {
    errors.push(fileError('FILE_PARSE_ERROR', 'plants/', 'không tìm thấy thư mục plants/'));
  } else {
    for (const name of readdirSync(plantsDir).sort()) {
      if (name === '.gitkeep') continue;
      const label = `plants/${name}`;
      if (!name.endsWith('.json') || !statSync(join(plantsDir, name)).isFile()) {
        errors.push(
          fileError(
            'FILE_UNEXPECTED',
            label,
            'chỉ cho phép <slug>.json (và .gitkeep) trong plants/',
          ),
        );
        continue;
      }
      const plant = readJson(join(plantsDir, name), label, errors);
      if (!plant.ok) continue;
      const slug = (plant.value as { slug?: unknown } | null)?.slug;
      if (typeof slug === 'string' && `${slug}.json` !== name) {
        errors.push(
          fileError(
            'FILE_NAME_MISMATCH',
            label,
            `tên file phải là "${slug}.json" (trùng slug bên trong)`,
          ),
        );
      }
      plants.push(plant.value);
    }
  }

  const metaFields =
    meta.ok && typeof meta.value === 'object' && meta.value !== null && !Array.isArray(meta.value)
      ? (meta.value as Record<string, unknown>)
      : { contentVersion: meta.ok ? meta.value : undefined };
  return {
    bundle: { ...metaFields, sources: sources.ok ? sources.value : undefined, plants },
    whitelist: whitelist.ok ? whitelist.value : undefined,
    errors,
  };
}
