import { describe, expect, it } from 'vitest';
import { headerRulesFor, rewriteFor } from '../tools/pwa/vercel-routes';
import vercelConfig from '../vercel.json';

const APP_PATHS = [
  '/',
  '/today',
  '/library/rau-den',
  '/my-plants/0b6f1c1e-0000-4000-8000-000000000000/journal/new',
  '/khong-ton-tai',
  // Chỉ gần giống đường dẫn của file.
  '/assets',
  '/sw.json',
  '/library/sw.js',
];
const REVALIDATED_FILES = ['/index.html', '/sw.js', '/manifest.webmanifest'];
const OTHER_FILES = ['/assets/khong-co.js', '/icons/icon-192.png', '/favicon.svg'];
const REVALIDATE = [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }];

describe('AC-T8-8g: vercel.json', () => {
  it.each(APP_PATHS)('%s về /index.html (SPA fallback)', (path) => {
    expect(rewriteFor(vercelConfig, path)).toBe('/index.html');
  });

  it.each(['/sw.js', '/manifest.webmanifest', ...OTHER_FILES])(
    '%s không rewrite: thiếu file thì 404 thật',
    (path) => {
      expect(rewriteFor(vercelConfig, path)).toBeNull();
    },
  );

  it.each([...APP_PATHS, ...REVALIDATED_FILES])(
    '%s luôn được kiểm lại với server, đúng một luật header',
    (path) => {
      expect(headerRulesFor(vercelConfig, path).map((rule) => rule.headers)).toEqual([REVALIDATE]);
    },
  );

  it.each(OTHER_FILES)('%s không có luật header nào', (path) => {
    expect(headerRulesFor(vercelConfig, path)).toEqual([]);
  });

  it('không đặt immutable', () => {
    expect(JSON.stringify(vercelConfig)).not.toContain('immutable');
  });

  it('build bằng npm run build, output dist', () => {
    expect(vercelConfig.buildCommand).toBe('npm run build');
    expect(vercelConfig.outputDirectory).toBe('dist');
  });
});
