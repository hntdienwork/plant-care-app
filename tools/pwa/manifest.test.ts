import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '../..');
const read = (path: string) => readFileSync(join(ROOT, path));

interface Manifest {
  icons: { src: string; sizes: string; type: string; purpose: string }[];
  [key: string]: unknown;
}

/** Kích thước, kiểu màu ở khối IHDR, và có khối trong suốt tRNS hay không. */
function readPng(path: string) {
  const data = read(path);
  expect(data.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(data.subarray(12, 16).toString('latin1')).toBe('IHDR');
  return {
    size: `${data.readUInt32BE(16)}x${data.readUInt32BE(20)}`,
    colorType: data[25],
    hasTransparencyChunk: data.includes('tRNS'),
  };
}
/** RGB không có kênh alpha: không điểm nào trong suốt, kể cả ở góc. */
const OPAQUE = { colorType: 2, hasTransparencyChunk: false };

describe('AC-T8-8a: manifest và icon', () => {
  const manifest = JSON.parse(read('public/manifest.webmanifest').toString('utf8')) as Manifest;
  const html = read('index.html').toString('utf8');

  it('đủ các trường FR-25', () => {
    expect(manifest).toMatchObject({
      id: '/',
      name: 'Vườn Nhà',
      short_name: 'Vườn Nhà',
      lang: 'vi',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      theme_color: '#166534',
    });
    expect(manifest['background_color']).toMatch(/^#[0-9a-f]{6}$/);
    expect(manifest.icons.map(({ sizes, purpose, type }) => [sizes, purpose, type])).toEqual([
      ['192x192', 'any', 'image/png'],
      ['512x512', 'any', 'image/png'],
      ['512x512', 'maskable', 'image/png'],
    ]);
  });

  it.each(manifest.icons)('$src là PNG đúng $sizes, bản maskable nền kín', (icon) => {
    const png = readPng(join('public', icon.src));
    expect(png.size).toBe(icon.sizes);
    if (icon.purpose === 'maskable') expect(png).toMatchObject(OPAQUE);
  });

  it('index.html có link manifest và apple-touch-icon 180, nền kín', () => {
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
    expect(html).toContain('<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />');
    expect(readPng('public/icons/apple-touch-icon.png')).toMatchObject({
      size: '180x180',
      ...OPAQUE,
    });
  });
});
