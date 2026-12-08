import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { validBundle } from '../../src/content/__fixtures__/validBundle.ts';
import { readContentFromDisk } from './readContentFromDisk.ts';
import { REAL_WHITELIST, TEST_TODAY, writeTempContent, type TempContent } from './testing.ts';
import { validateFromDisk } from './validateFromDisk.ts';

let temp: TempContent | undefined;
afterEach(() => temp?.cleanup());

const paths = (dataDir: string) => ({ dataDir, whitelistPath: REAL_WHITELIST });

describe('readContentFromDisk', () => {
  it('đọc thư mục hợp lệ và ghép thành gói', () => {
    temp = writeTempContent();
    const disk = readContentFromDisk(paths(temp.dataDir));
    expect(disk.errors).toEqual([]);
    expect(disk.bundle).toMatchObject({ contentVersion: 1 });
    const result = validateFromDisk(paths(temp.dataDir), TEST_TODAY);
    expect(result.ok).toBe(true);
    expect(result.lines).toEqual([
      '[nội dung] Hợp lệ: 1 cây, 4 nguồn, 19 khối có nguồn, contentVersion 1',
    ]);
  });

  it('plants/a.json có JSON hỏng: FILE_PARSE_ERROR kèm tên file', () => {
    temp = writeTempContent();
    writeFileSync(join(temp.dataDir, 'plants', 'a.json'), '{ "slug": "a", ');
    const disk = readContentFromDisk(paths(temp.dataDir));
    expect(disk.errors.map((e) => [e.code, e.file])).toEqual([
      ['FILE_PARSE_ERROR', 'plants/a.json'],
    ]);
    const result = validateFromDisk(paths(temp.dataDir), TEST_TODAY);
    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain('FILE_PARSE_ERROR | file=plants/a.json');
  });

  it('plants/foo.json có slug "bar": FILE_NAME_MISMATCH', () => {
    temp = writeTempContent();
    const plant = { ...validBundle().plants[0]!, slug: 'bar' };
    writeFileSync(join(temp.dataDir, 'plants', 'foo.json'), JSON.stringify(plant));
    const disk = readContentFromDisk(paths(temp.dataDir));
    expect(disk.errors.map((e) => [e.code, e.file])).toEqual([
      ['FILE_NAME_MISMATCH', 'plants/foo.json'],
    ]);
  });

  it('meta.json thiếu contentVersion: SCHEMA_INVALID', () => {
    temp = writeTempContent();
    writeFileSync(join(temp.dataDir, 'meta.json'), '{}');
    const result = validateFromDisk(paths(temp.dataDir), TEST_TODAY);
    expect(result.ok).toBe(false);
    expect(result.lines.join('\n')).toContain('SCHEMA_INVALID');
    expect(result.lines.join('\n')).toContain('contentVersion');
  });

  it('file lạ không phải .json trong plants/ (trừ .gitkeep): FILE_UNEXPECTED', () => {
    temp = writeTempContent();
    writeFileSync(join(temp.dataDir, 'plants', '.gitkeep'), '');
    writeFileSync(join(temp.dataDir, 'plants', 'ghi-chu.txt'), 'x');
    mkdirSync(join(temp.dataDir, 'plants', 'thu-muc'));
    const disk = readContentFromDisk(paths(temp.dataDir));
    expect(disk.errors.map((e) => [e.code, e.file])).toEqual([
      ['FILE_UNEXPECTED', 'plants/ghi-chu.txt'],
      ['FILE_UNEXPECTED', 'plants/thu-muc'],
    ]);
  });

  it('thiếu sources.json hoặc thư mục plants/: lỗi đọc file', () => {
    temp = writeTempContent();
    const missing = join(temp.dir, 'khong-co');
    const disk = readContentFromDisk(paths(missing));
    expect(disk.errors.map((e) => e.file)).toEqual(['meta.json', 'sources.json', 'plants/']);
  });

  it('cây lỗi: thông báo có cây=, khối=, trường= đúng', () => {
    const bundle = validBundle();
    delete (bundle.plants[0]!.overview as { sources?: string[] }).sources;
    temp = writeTempContent(bundle);
    const result = validateFromDisk(paths(temp.dataDir), TEST_TODAY);
    expect(result.ok).toBe(false);
    expect(result.lines).toEqual([
      '[nội dung] SOURCES_MISSING | cây=cay-mau-kiem-thu | khối=overview | trường=sources | khối thiếu key sources',
    ]);
  });
});
