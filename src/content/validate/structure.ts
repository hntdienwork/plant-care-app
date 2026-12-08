import type { z } from 'zod';
import { ContentBundleSchema } from '../schema/bundle.ts';
import type { ContentBundle } from '../schema/index.ts';
import { PLANT_LEVEL, formatPath, type ContentError, type ContentErrorCode } from './errors.ts';

/** Các tiền tố đường dẫn (trong một cây, không gồm `plants[i]`) là "khối có sources" (mục 5.5). */
export function blockPrefixLength(path: readonly (string | number)[]): number {
  const [first, second, third, fourth] = path;
  if (
    first === 'overview' ||
    first === 'light' ||
    first === 'water' ||
    first === 'harvestTime' ||
    first === 'soil' ||
    first === 'fertilizer' ||
    first === 'supplies'
  ) {
    return 1;
  }
  if (first === 'plantingMethods' && typeof second === 'number') return 2;
  if (first === 'stages' && typeof second === 'number') {
    if (third === 'steps' && typeof fourth === 'number') return 4;
    if (third === 'tasks' && typeof fourth === 'number') return 4;
    if (third === 'commonMistakes') return 3;
    return 2;
  }
  return 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getAt(
  raw: unknown,
  path: readonly (string | number)[],
): { exists: boolean; value: unknown } {
  let current: unknown = raw;
  for (const segment of path) {
    if (Array.isArray(current) && typeof segment === 'number') {
      if (segment >= current.length) return { exists: false, value: undefined };
      current = current[segment];
    } else if (isRecord(current) && typeof segment === 'string' && segment in current) {
      current = current[segment];
    } else {
      return { exists: false, value: undefined };
    }
  }
  return { exists: true, value: current };
}

/** Đổi chỉ số mảng thành tên định danh khi có: stages[gieo-hat], tasks[tuoi-nuoc], steps[1]. */
export function namePath(raw: unknown, path: readonly (string | number)[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < path.length; i++) {
    const segment = path[i];
    if (typeof segment === 'number') {
      const parentKey = path[i - 1];
      const element = getAt(raw, path.slice(0, i + 1)).value;
      let label = String(segment);
      if (isRecord(element)) {
        if (
          (parentKey === 'stages' || parentKey === 'plantingMethods') &&
          typeof element.key === 'string'
        ) {
          label = element.key;
        } else if (parentKey === 'tasks' && typeof element.id === 'string') {
          label = element.id;
        }
      }
      out.push(`[${label}]`);
    } else if (segment !== undefined) {
      out.push(String(segment));
    }
  }
  return out;
}

export function plantLabel(raw: unknown, plantIndex: number): string {
  const plant = getAt(raw, ['plants', plantIndex]).value;
  if (isRecord(plant) && typeof plant.slug === 'string' && plant.slug !== '') return plant.slug;
  return `#${plantIndex}`;
}

export type StructureResult =
  { ok: true; data: ContentBundle } | { ok: false; errors: ContentError[] };

/** Pha 1: Zod kiểm cấu trúc, gom TOÀN BỘ lỗi rồi ánh xạ sang mã lỗi của dự án. */
export function checkStructure(raw: unknown): StructureResult {
  const parsed = ContentBundleSchema.safeParse(raw);
  if (parsed.success) return { ok: true, data: parsed.data };

  const errors: ContentError[] = [];
  for (const issue of parsed.error.issues) {
    if (issue.code === 'unrecognized_keys') {
      for (const key of issue.keys) {
        errors.push(
          toError(
            raw,
            [...issue.path, key] as (string | number)[],
            'SCHEMA_INVALID',
            `key lạ "${key}"`,
          ),
        );
      }
      continue;
    }
    const path = issue.path as (string | number)[];
    const { code, message } = classify(raw, path, issue);
    errors.push(toError(raw, path, code, message));
  }
  return { ok: false, errors };
}

function classify(
  raw: unknown,
  path: readonly (string | number)[],
  issue: z.core.$ZodIssue,
): { code: ContentErrorCode; message: string } {
  const last = path[path.length - 1];
  const at = getAt(raw, path);
  const detail = `không hợp lệ: ${issue.message}`;

  // sources của khối / của giá trị số (nằm trong plants[...])
  if (last === 'sources' && path[0] === 'plants') {
    const isValue = typeof path[path.length - 2] === 'number' && path[path.length - 3] === 'values';
    const prefix = isValue ? 'VALUE_SOURCES' : 'SOURCES';
    if (!at.exists) {
      return {
        code: `${prefix}_MISSING` as ContentErrorCode,
        message: isValue
          ? 'giá trị số thiếu key sources (cần >= 1 id nguồn)'
          : 'khối thiếu key sources',
      };
    }
    if (Array.isArray(at.value) && at.value.length === 0) {
      return {
        code: `${prefix}_EMPTY` as ContentErrorCode,
        message: isValue
          ? 'sources của giá trị số đang rỗng'
          : 'sources đang rỗng (cần >= 1 id nguồn)',
      };
    }
    return { code: 'SCHEMA_INVALID', message: detail };
  }

  // Measure.values rỗng
  if (last === 'values' && Array.isArray(at.value) && at.value.length === 0) {
    return { code: 'MEASURE_EMPTY', message: 'values rỗng (cần >= 1 giá trị số)' };
  }

  // Source trong sources.json
  if (path[0] === 'sources' && path.length === 3) {
    if (last === 'publisher' || last === 'title' || last === 'accessedAt' || last === 'url') {
      const value = at.value;
      const blank = !at.exists || (typeof value === 'string' && value.trim() === '');
      if (blank)
        return { code: 'SOURCE_FIELD_MISSING', message: `thiếu hoặc rỗng "${String(last)}"` };
      if (last === 'accessedAt') {
        return {
          code: 'SOURCE_DATE_INVALID',
          message: 'accessedAt phải là ngày YYYY-MM-DD có thật',
        };
      }
    }
  }
  return { code: 'SCHEMA_INVALID', message: detail };
}

function toError(
  raw: unknown,
  path: readonly (string | number)[],
  code: ContentErrorCode,
  message: string,
): ContentError {
  if (path[0] === 'plants' && typeof path[1] === 'number') {
    const plantIndex = path[1];
    const inner = path.slice(2);
    const named = namePath(getAt(raw, ['plants', plantIndex]).value, inner);
    const blockLen = blockPrefixLength(inner);
    const blockPath = blockLen === 0 ? PLANT_LEVEL : formatPath(named.slice(0, blockLen));
    return {
      code,
      plant: plantLabel(raw, plantIndex),
      path: named,
      blockPath,
      field: formatPath(named.slice(blockLen)),
      message,
    };
  }
  const named = namePath(raw, path);
  if (path[0] === 'sources' && typeof path[1] === 'number') {
    const source = getAt(raw, ['sources', path[1]]).value;
    const id = isRecord(source) && typeof source.id === 'string' ? source.id : `#${path[1]}`;
    return {
      code,
      sourceId: id,
      path: named,
      blockPath: `sources[${id}]`,
      field: formatPath(named.slice(2)),
      message,
    };
  }
  return { code, path: named, blockPath: '(gói)', field: formatPath(named), message };
}
