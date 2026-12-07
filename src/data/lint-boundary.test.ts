import { ESLint } from 'eslint';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * AC-T2-3 (mục 9.3): kiểm chính rule lint bằng API ESLint với config thật của repo.
 * Nếu ai đó lỡ xoá hay làm hỏng rule trong eslint.config.js thì test này fail.
 */

const BOUNDARY_RULES = new Set([
  'no-restricted-imports',
  'no-restricted-syntax',
  'no-restricted-globals',
  'no-restricted-properties',
]);

let eslint: ESLint;

beforeAll(() => {
  // cwd mặc định là thư mục gốc repo (nơi chạy npm test), dùng eslint.config.js thật.
  eslint = new ESLint();
});

async function boundaryErrors(code: string, filePath: string) {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).filter(
    (m) => m.severity === 2 && m.ruleId !== null && BOUNDARY_RULES.has(m.ruleId),
  );
}

const VIOLATIONS: ReadonlyArray<[string, string]> = [
  ['import tĩnh dexie', "import Dexie from 'dexie';\nexport const x = Dexie;\n"],
  ['import type từ dexie', "import type { Table } from 'dexie';\nexport type T = Table;\n"],
  ['import dexie/*', "import 'dexie/dist/dexie.mjs';\n"],
  [
    'import fake-indexeddb',
    "import { IDBFactory as F } from 'fake-indexeddb';\nexport const f = F;\n",
  ],
  ['import fake-indexeddb/auto', "import 'fake-indexeddb/auto';\n"],
  ['re-export từ dexie', "export { default } from 'dexie';\n"],
  ['export * từ dexie', "export * from 'dexie';\n"],
  [
    'import động dexie',
    "export async function f() {\n  const m = await import('dexie');\n  return m;\n}\n",
  ],
  ['import động dexie (template)', 'export async function f() {\n  return import(`dexie`);\n}\n'],
  [
    'import thẳng thư mục indexeddb',
    "import { openIndexedDbRepositories } from '../data/repositories/indexeddb/openIndexedDbRepositories';\nexport const o = openIndexedDbRepositories;\n",
  ],
  [
    'import động thư mục indexeddb',
    "export const load = () => import('../data/repositories/indexeddb/openIndexedDbRepositories');\n",
  ],
  ['gọi indexedDB toàn cục', "export const r = indexedDB.open('x');\n"],
  ['window.indexedDB', "export const r = window.indexedDB.open('x');\n"],
  ['globalThis.indexedDB', 'export const f = globalThis.indexedDB;\n'],
  ['self.indexedDB', 'export const f = self.indexedDB;\n'],
  ['IDBKeyRange toàn cục', "export const k = IDBKeyRange.only('x');\n"],
  ['IDBDatabase toàn cục', 'export const ok = (x: unknown) => x instanceof IDBDatabase;\n'],
  ['IDBFactory toàn cục', 'export const ok = (x: unknown) => x instanceof IDBFactory;\n'],
  ['IDBTransaction toàn cục', 'export const ok = (x: unknown) => x instanceof IDBTransaction;\n'],
  ['IDBObjectStore toàn cục', 'export const ok = (x: unknown) => x instanceof IDBObjectStore;\n'],
  ['IDBRequest toàn cục', 'export const ok = (x: unknown) => x instanceof IDBRequest;\n'],
  ['IDBIndex toàn cục', 'export const ok = (x: unknown) => x instanceof IDBIndex;\n'],
  ['IDBCursor toàn cục', 'export const ok = (x: unknown) => x instanceof IDBCursor;\n'],
];

describe('rule lint cấm Dexie / IndexedDB ngoài tầng dữ liệu (AC-T2-3)', () => {
  for (const filePath of ['src/pages/X.tsx', 'src/components/X.tsx', 'src/app/X.ts']) {
    for (const [label, code] of VIOLATIONS) {
      it(`${filePath}: ${label} bị báo lỗi`, async () => {
        expect((await boundaryErrors(code, filePath)).length).toBeGreaterThanOrEqual(1);
      });
    }
  }

  it('file trong tầng dữ liệu (ngoài indexeddb/) vẫn bị cấm Dexie và API IndexedDB', async () => {
    const filePath = 'src/data/repositories/memory/X.ts';
    expect(
      await boundaryErrors("import Dexie from 'dexie';\nexport const x = Dexie;\n", filePath),
    ).not.toEqual([]);
    expect(await boundaryErrors("export const r = indexedDB.open('x');\n", filePath)).not.toEqual(
      [],
    );
  });

  it('thư mục implementation IndexedDB được import Dexie và dùng API IndexedDB', async () => {
    const filePath = 'src/data/repositories/indexeddb/X.ts';
    expect(
      await boundaryErrors("import Dexie from 'dexie';\nexport const x = Dexie;\n", filePath),
    ).toEqual([]);
    expect(await boundaryErrors('export const f = globalThis.indexedDB;\n', filePath)).toEqual([]);
  });

  it('entry công khai src/data và import thông thường không bị báo lỗi', async () => {
    const code =
      "import { useRepositories } from '../data';\nimport { useState } from 'react';\nexport const x = [useRepositories, useState];\n";
    expect(await boundaryErrors(code, 'src/pages/X.tsx')).toEqual([]);
    // Tên có chữ "dexie" nhưng không phải package dexie thì không bị chặn nhầm.
    expect(
      await boundaryErrors(
        "import a from './dexie-notes';\nexport const y = a;\n",
        'src/pages/X.tsx',
      ),
    ).toEqual([]);
  });
});
