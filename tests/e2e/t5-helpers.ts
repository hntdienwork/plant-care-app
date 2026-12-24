import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';
import type { E2eWindow } from './data-helpers';

// Tiện ích chung cho các spec T5. Dữ liệu kỳ vọng đọc thẳng từ src/content/data (không viết cứng).

const DATA_DIR = join(import.meta.dirname, '../../src/content/data');

export interface StageJson {
  key: string;
  name: string;
  completionSigns: string[];
  steps: { title: string }[];
  duration: { values: { min: number; max: number; unit: string }[] };
}

export interface PlantJson {
  slug: string;
  name: string;
  plantingMethods: { key: string; label: string; startStageKey: string }[];
  stages: StageJson[];
  water: { frequency?: unknown };
}

export function readPlant(slug: string): PlantJson {
  return JSON.parse(readFileSync(join(DATA_DIR, 'plants', `${slug}.json`), 'utf8')) as PlantJson;
}

export const SLUGS = ['rau-den', 'hung-que', 'ot'] as const;

export function stage(slug: string, key: string): StageJson {
  const found = readPlant(slug).stages.find((s) => s.key === key);
  if (!found) throw new Error(`thiếu giai đoạn ${slug}/${key}`);
  return found;
}

/** R11: số ngày nhỏ nhất của giai đoạn qua mọi nguồn (1 tuần = 7 ngày). */
export function minDays({ duration }: StageJson): number {
  return Math.min(...duration.values.map((v) => (v.unit === 'week' ? v.min * 7 : v.min)));
}

/** Cộng ngày trên chuỗi YYYY-MM-DD (UTC, không lệch múi giờ). */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d) + days * 86_400_000).toISOString().slice(0, 10);
}

/** YYYY-MM-DD -> DD/MM/YYYY. */
export function vnDate(date: string): string {
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}

export async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

export async function expectTouchTarget(locator: Locator, label: string) {
  const box = await locator.boundingBox();
  expect(box, label).not.toBeNull();
  expect(box!.width, `${label} rộng`).toBeGreaterThanOrEqual(44);
  expect(box!.height, `${label} cao`).toBeGreaterThanOrEqual(44);
}

export const h1 = (page: Page) => page.getByRole('heading', { level: 1 });
export const cards = (page: Page) => page.getByTestId('my-plant-card');
export const dialog = (page: Page) => page.locator('[role="dialog"], [role="alertdialog"]');

/** Số bản ghi của người dùng qua hook (để kiểm "không tạo cây nào"...). */
export async function countRecords(page: Page) {
  return page.evaluate(async () => {
    const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
    const plants = await repos.plants.list();
    const tasks = await repos.careTasks.listByDueDate({});
    let history = 0;
    for (const p of plants) history += (await repos.stageHistory.listByPlant(p.id)).length;
    return { plants: plants.length, tasks: tasks.length, history };
  });
}

/** Ảnh PNG kích thước tuỳ ý, tạo bằng canvas trong trình duyệt, trả buffer để setInputFiles. */
export async function makePng(page: Page, width: number, height: number): Promise<Buffer> {
  const base64 = await page.evaluate(
    async ({ width, height }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(width / 4, height / 4, width / 2, height / 2);
      const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/png'));
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) {
        s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      return btoa(s);
    },
    { width, height },
  );
  return Buffer.from(base64, 'base64');
}

/** Tạo cây qua form với ngày bắt đầu `startDate` (mặc định giữ hôm nay). Trả id cây mới. */
export async function createViaForm(
  page: Page,
  slug: string,
  options: { startDate?: string; stageLabel?: string; name?: string } = {},
): Promise<string> {
  await page.goto(`/my-plants/new?species=${slug}`);
  await expect(h1(page)).toHaveText('Trồng cây mới');
  if (options.name !== undefined) await page.getByLabel('Tên cây').fill(options.name);
  if (options.startDate) await page.getByLabel('Ngày bắt đầu').fill(options.startDate);
  if (options.stageLabel) {
    await page.getByLabel('Giai đoạn hiện tại của cây').selectOption({ label: options.stageLabel });
  }
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);
  return new URL(page.url()).pathname.split('/').pop()!;
}
