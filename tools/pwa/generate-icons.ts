/**
 * Vẽ icon PNG từ public/favicon.svg (FR-26). Chỉ chạy tay khi đổi favicon: `npm run pwa:icons`, rồi commit file PNG.
 * Build và Vercel không chạy script này.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const PUBLIC_DIR = resolve(import.meta.dirname, '../../public');
const rounded = readFileSync(resolve(PUBLIC_DIR, 'favicon.svg'), 'utf8');
// Bản nền kín: bỏ bo góc. Hình lá trong favicon đã nằm gọn trong 80% giữa (vùng an toàn của icon maskable).
const full = rounded.replace(' rx="14"', '');
if (full === rounded) throw new Error('favicon.svg không còn rx="14": xem lại cách bỏ bo góc.');

const ICONS = [
  { name: 'icon-192.png', size: 192, svg: rounded, transparent: true },
  { name: 'icon-512.png', size: 512, svg: rounded, transparent: true },
  { name: 'icon-maskable-512.png', size: 512, svg: full, transparent: false },
  { name: 'apple-touch-icon.png', size: 180, svg: full, transparent: false },
];

const browser = await chromium.launch();
try {
  for (const { name, size, svg, transparent } of ICONS) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(
      `<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
    );
    await page.screenshot({
      path: resolve(PUBLIC_DIR, 'icons', name),
      omitBackground: transparent,
    });
    await page.close();
    console.log(`public/icons/${name}`);
  }
} finally {
  await browser.close();
}
