/**
 * T4: kiểm tự động ranh giới mã của thư viện cây (cùng kiểu B-1 ở repo-hygiene.test.ts).
 * - AC-3: không kéo Zod / giá trị runtime của schema vào UI; UI không import thẳng dữ liệu JSON.
 * - AC-17: không viết cứng tên cây trong page/component/app.
 * - AC-32: không dùng dangerouslySetInnerHTML.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT } from './testing.ts';

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

const rel = (file: string) => relative(REPO_ROOT, file).split('\\').join('/');
const isTest = (file: string) => /\.test\.tsx?$/.test(file);

/** File mã nguồn (không phải test) trong các thư mục `src/<dir>`. */
function sourceFiles(...dirs: string[]): string[] {
  return dirs
    .flatMap((dir) => listFiles(join(REPO_ROOT, 'src', dir)))
    .filter((file) => /\.(ts|tsx)$/.test(file) && !isTest(file))
    .map(rel);
}

const read = (path: string) => readFileSync(join(REPO_ROOT, path), 'utf8');
const stripComments = (code: string) =>
  code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** Mọi câu import/export-from: [toàn câu, đường dẫn]. */
function importStatements(code: string): Array<{ statement: string; specifier: string }> {
  const result: Array<{ statement: string; specifier: string }> = [];
  const re =
    /(?:^|\n)\s*((?:import|export)\b[^;]*?\bfrom\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"])/g;
  for (const match of code.matchAll(re)) {
    result.push({ statement: match[1]!, specifier: (match[2] ?? match[3])! });
  }
  for (const match of code.matchAll(/import\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    result.push({ statement: match[0], specifier: match[1]! });
  }
  return result;
}

const ACCESSOR_FILES = ['src/content/library.ts', 'src/content/source-order.ts'];
const UI_FILES = sourceFiles('pages', 'components', 'app', 'lib');

function violations(
  files: string[],
  check: (s: { statement: string; specifier: string }) => boolean,
) {
  return files.flatMap((file) =>
    importStatements(stripComments(read(file)))
      .filter(check)
      .map(({ statement }) => `${file}: ${statement.replace(/\s+/g, ' ')}`),
  );
}

const isZod = ({ specifier }: { specifier: string }) => /^zod(\/|$)/.test(specifier);
const isSchema = ({ specifier }: { specifier: string }) =>
  /(^|\/)content\/schema(\/|$)|^\.\/schema(\/|$)|^\.\.?\/schema(\/|$)/.test(specifier);
const isTypeOnly = ({ statement }: { statement: string }) =>
  /^(import|export)\s+type\b/.test(statement.trim());
const isData = ({ specifier }: { specifier: string }) =>
  /(^|\/)content\/data(\/|$)/.test(specifier);

describe('bộ quét import hoạt động', () => {
  it('nhận ra import zod, import schema runtime và import type', () => {
    const sample = [
      "import { z } from 'zod';",
      "import { PlantSchema } from '../content/schema/plant.ts';",
      "import type { Plant } from '../content/schema/index.ts';",
      "import raw from '../content/data/plants/ot.json';",
    ].join('\n');
    const found = importStatements(sample);
    expect(found.filter(isZod)).toHaveLength(1);
    expect(found.filter((s) => isSchema(s) && !isTypeOnly(s))).toHaveLength(1);
    expect(found.filter(isData)).toHaveLength(1);
  });

  it('có quét đủ file accessor và UI', () => {
    for (const file of ACCESSOR_FILES) expect(existsSync(join(REPO_ROOT, file)), file).toBe(true);
    expect(UI_FILES).toContain('src/pages/LibraryPage.tsx');
    expect(UI_FILES).toContain('src/pages/LibraryPlantPage.tsx');
    expect(UI_FILES).toContain('src/components/library/PlantDetail.tsx');
  });
});

describe('AC-3 (T4): Zod và schema runtime không vào bundle app', () => {
  const files = [...ACCESSOR_FILES, ...UI_FILES];

  it('accessor, page, component, app, lib không import zod', () => {
    expect(violations(files, isZod)).toEqual([]);
  });

  it('chỉ `import type` từ src/content/schema', () => {
    expect(violations(files, (s) => isSchema(s) && !isTypeOnly(s))).toEqual([]);
  });

  it('accessor không import validate (kéo Zod) và chỉ import type từ index.ts', () => {
    expect(violations(ACCESSOR_FILES, (s) => /validate/.test(s.specifier))).toEqual([]);
    expect(
      violations(ACCESSOR_FILES, (s) => /(^|\/)index(\.ts)?$/.test(s.specifier) && !isTypeOnly(s)),
    ).toEqual([]);
  });

  it('page/component/app không import trực tiếp src/content/data/', () => {
    const files = sourceFiles('pages', 'components', 'app');
    expect(violations(files, isData)).toEqual([]);
    for (const file of files) expect(read(file), file).not.toMatch(/content\/data\//);
  });
});

describe('AC-17 (T4): không viết cứng tên cây trong page/component/app', () => {
  const NAMES = ['Rau dền', 'Húng quế', 'Ớt', 'Rau muống'];

  // So khớp phân biệt hoa thường: "Ớt" viết hoa là tên cây, còn "ớt" thường có trong từ như "bớt".
  it.each(NAMES)('không file nào chứa "%s"', (name) => {
    const offenders = sourceFiles('pages', 'components', 'app').filter((file) =>
      read(file).normalize('NFC').includes(name.normalize('NFC')),
    );
    expect(offenders).toEqual([]);
  });
});

describe('AC-32 (T4): không dùng dangerouslySetInnerHTML', () => {
  it('toàn bộ src (trừ test)', () => {
    const offenders = listFiles(join(REPO_ROOT, 'src'))
      .filter((file) => /\.(ts|tsx)$/.test(file) && !isTest(file))
      .map(rel)
      .filter((file) => read(file).includes('dangerouslySetInnerHTML'));
    expect(offenders).toEqual([]);
  });
});
