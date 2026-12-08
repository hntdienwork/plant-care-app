import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/*
 * AC-T2-3 (mục 9 phân tích T2): chỉ thư mục implementation IndexedDB
 * (src/data/repositories/indexeddb/) và file test của tầng dữ liệu được dùng Dexie / API IndexedDB.
 * Mọi file khác trong src/ đi qua entry công khai src/data/index.ts.
 */
const STORAGE_LIB_MESSAGE =
  'Chỉ src/data/repositories/indexeddb/ được dùng Dexie/fake-indexeddb. Hãy dùng repository qua src/data (useRepositories).';
const IDB_DIR_MESSAGE =
  'Không import trực tiếp implementation IndexedDB. Hãy import từ entry công khai src/data.';
const IDB_GLOBAL_MESSAGE =
  'Không dùng API IndexedDB ngoài src/data/repositories/indexeddb/. Hãy dùng repository qua src/data.';

const STORAGE_LIB_IMPORT = '^(dexie|fake-indexeddb)(/.*)?$';
const IDB_DIR_IMPORT = '(^|/)repositories/indexeddb(/|$)';

/**
 * Import tĩnh và re-export (`export ... from`).
 * @param {boolean} includeIdbDir cấm cả import thẳng thư mục implementation IndexedDB
 * @returns {import('eslint').Linter.RuleEntry}
 */
function restrictedImports(includeIdbDir) {
  return /** @type {import('eslint').Linter.RuleEntry} */ ([
    'error',
    {
      patterns: [
        { regex: STORAGE_LIB_IMPORT, message: STORAGE_LIB_MESSAGE },
        ...(includeIdbDir ? [{ regex: IDB_DIR_IMPORT, message: IDB_DIR_MESSAGE }] : []),
      ],
    },
  ]);
}

/**
 * Import động `import('dexie')` (no-restricted-imports không bắt được).
 * @param {boolean} includeIdbDir cấm cả import động thư mục implementation IndexedDB
 * @returns {import('eslint').Linter.RuleEntry}
 */
function restrictedDynamicImports(includeIdbDir) {
  const selectors = [
    {
      selector: 'ImportExpression[source.value=/^(dexie|fake-indexeddb)(\\u002F|$)/]',
      message: STORAGE_LIB_MESSAGE,
    },
    {
      selector: 'ImportExpression[source.quasis.0.value.raw=/^(dexie|fake-indexeddb)(\\u002F|$)/]',
      message: STORAGE_LIB_MESSAGE,
    },
  ];
  if (includeIdbDir) {
    selectors.push(
      {
        selector: 'ImportExpression[source.value=/repositories\\u002Findexeddb(\\u002F|$)/]',
        message: IDB_DIR_MESSAGE,
      },
      {
        selector:
          'ImportExpression[source.quasis.0.value.raw=/repositories\\u002Findexeddb(\\u002F|$)/]',
        message: IDB_DIR_MESSAGE,
      },
    );
  }
  return /** @type {import('eslint').Linter.RuleEntry} */ (['error', ...selectors]);
}

const IDB_GLOBALS = [
  'indexedDB',
  'IDBFactory',
  'IDBDatabase',
  'IDBKeyRange',
  'IDBTransaction',
  'IDBObjectStore',
  'IDBRequest',
  'IDBOpenDBRequest',
  'IDBIndex',
  'IDBCursor',
  'IDBCursorWithValue',
  'IDBVersionChangeEvent',
].map((name) => ({ name, message: IDB_GLOBAL_MESSAGE }));

const IDB_PROPERTIES = ['window', 'globalThis', 'self'].map((object) => ({
  object,
  property: 'indexedDB',
  message: IDB_GLOBAL_MESSAGE,
}));

/**
 * @param {boolean} includeIdbDir
 * @returns {import('eslint').Linter.RulesRecord}
 */
function storageBoundaryRules(includeIdbDir) {
  return {
    'no-restricted-imports': restrictedImports(includeIdbDir),
    'no-restricted-syntax': restrictedDynamicImports(includeIdbDir),
    'no-restricted-globals': /** @type {import('eslint').Linter.RuleEntry} */ ([
      'error',
      ...IDB_GLOBALS,
    ]),
    'no-restricted-properties': /** @type {import('eslint').Linter.RuleEntry} */ ([
      'error',
      ...IDB_PROPERTIES,
    ]),
  };
}

export default tseslint.config(
  {
    ignores: ['dist', 'coverage', 'playwright-report', 'test-results', 'blob-report'],
  },
  {
    files: ['**/*.{js,ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2023,
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat['recommended-latest'], reactRefresh.configs.vite],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // File cấu hình router/entry không phải component, không cần Fast Refresh.
    files: ['src/main.tsx', 'src/app/routes.tsx'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
  {
    // AC-T2-3: ngoài tầng dữ liệu (UI, page, component, app...): cấm Dexie, API IndexedDB
    // và cấm import thẳng thư mục implementation IndexedDB.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/data/**'],
    rules: storageBoundaryRules(true),
  },
  {
    // AC-T2-3: trong tầng dữ liệu, chỉ thư mục indexeddb/ và file test được dùng Dexie / IndexedDB.
    files: ['src/data/**/*.{ts,tsx}'],
    ignores: ['src/data/repositories/indexeddb/**', 'src/data/**/*.test.{ts,tsx}'],
    rules: storageBoundaryRules(false),
  },
  {
    files: ['*.{js,ts}', 'tests/**/*.ts', 'tools/**/*.ts'],
    languageOptions: {
      globals: globals.node,
    },
  },
  prettier,
);
