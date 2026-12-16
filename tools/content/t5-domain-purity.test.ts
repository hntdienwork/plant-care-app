/**
 * AC-T5-14: logic thuần nằm trong src/domain (T5), không import React/Dexie/repository/accessor nội dung,
 * không tự đọc đồng hồ (`new Date()`/`Date.now()`).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT } from './testing.ts';

const DIR = join(REPO_ROOT, 'src/domain');
const FILES = readdirSync(DIR).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));
const stripComments = (code: string) =>
  code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\s\/\/.*$/gm, '');

describe('AC-T5-14: module domain thuần', () => {
  it('có quét đủ module mới của T5', () => {
    for (const f of [
      'local-date.ts',
      'plant-progress.ts',
      'plant-lifecycle.ts',
      'plant-form.ts',
      'image-size.ts',
    ]) {
      expect(FILES).toContain(f);
    }
  });

  it.each(FILES)(
    '%s không import React/Dexie/repository/accessor, không gọi new Date()/Date.now()',
    (file) => {
      const code = stripComments(readFileSync(join(DIR, file), 'utf8'));
      const specifiers = [...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]!);
      for (const s of specifiers) {
        expect(s, `${file}: ${s}`).toMatch(/^\.\/[\w-]+$/);
      }
      expect(code).not.toMatch(/new\s+Date\s*\(/);
      expect(code).not.toMatch(/Date\.now\s*\(/);
    },
  );
});
