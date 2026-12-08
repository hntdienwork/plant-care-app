import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT } from './testing.ts';

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

const rel = (file: string) => relative(REPO_ROOT, file).split('\\').join('/');
const read = (path: string) => readFileSync(join(REPO_ROOT, path), 'utf8');

describe('AC bổ sung B-3: fixture không lọt vào mã phát hành', () => {
  it('__fixtures__ chỉ được import từ *.test.ts, từ chính __fixtures__ hoặc từ tools/content/testing.ts', () => {
    const files = [
      ...listFiles(join(REPO_ROOT, 'src')),
      ...listFiles(join(REPO_ROOT, 'tools')),
      join(REPO_ROOT, 'vite.config.ts'),
    ].filter((file) => /\.(ts|tsx)$/.test(file));
    const offenders = files
      .map(rel)
      .filter((file) => !file.includes('/__fixtures__/'))
      .filter((file) => !file.endsWith('.test.ts') && !file.endsWith('.test.tsx'))
      .filter((file) => file !== 'tools/content/testing.ts')
      .filter((file) => read(file).includes('__fixtures__'));
    expect(offenders).toEqual([]);
  });

  it('có ít nhất một test import fixture (kiểm tra bộ quét hoạt động)', () => {
    const importing = listFiles(join(REPO_ROOT, 'src'))
      .map(rel)
      .filter((file) => file.endsWith('.test.ts') && read(file).includes('__fixtures__'));
    expect(importing.length).toBeGreaterThan(0);
  });
});

describe('AC bổ sung B-1: src/content/index.ts chỉ export kiểu', () => {
  const source = read('src/content/index.ts');
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

  it('không import zod', () => {
    expect(code).not.toMatch(/\bzod\b/);
  });

  it('mọi export đều là `export type`', () => {
    const statements = code
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    expect(statements.length).toBeGreaterThan(0);
    for (const statement of statements) expect(statement).toMatch(/^export type\b/);
    expect(code).not.toMatch(/^import\b/m);
  });
});

describe('AC-T3a-5: src/domain/measure.ts là hàm thuần (A3)', () => {
  const code = read('src/domain/measure.ts')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');

  it('không import React, Dexie, src/data, src/content', () => {
    expect(code).not.toMatch(/from\s+['"](react|dexie|fake-indexeddb)/);
    expect(code).not.toMatch(/from\s+['"][^'"]*\/(data|content)(\/|['"])/);
  });

  it('không gọi new Date() hay Date.now()', () => {
    expect(code).not.toMatch(/new\s+Date\s*\(/);
    expect(code).not.toMatch(/Date\.now\s*\(/);
  });
});

describe('src/content/validate và schema không phụ thuộc Node (K7)', () => {
  it('không import node:*', () => {
    const files = [
      ...listFiles(join(REPO_ROOT, 'src/content/schema')),
      ...listFiles(join(REPO_ROOT, 'src/content/validate')),
    ].filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) expect(readFileSync(file, 'utf8'), rel(file)).not.toMatch(/node:/);
  });
});

describe('AC bổ sung B-2/B-4: cấu hình', () => {
  it('zod được ghim chính xác 4.6.7 trong devDependencies và không phải dependency chạy', () => {
    const pkg = JSON.parse(read('package.json')) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    expect(pkg.devDependencies.zod).toBe('4.6.7');
    expect(pkg.dependencies.zod).toBeUndefined();
  });

  it('tsconfig.node.json nạp tools/**/*.ts', () => {
    expect(read('tsconfig.node.json')).toContain('tools/**/*.ts');
  });

  it('eslint.config.js cấp globals Node cho tools và vẫn giữ rule biên lưu trữ T2', () => {
    const config = read('eslint.config.js');
    expect(config).toContain("'tools/**/*.ts'");
    expect(config).toContain('storageBoundaryRules');
  });
});
