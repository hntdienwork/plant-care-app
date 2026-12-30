import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
import type { E2eWindow } from './data-helpers';
import { h1 } from './t5-helpers';

// Tiện ích chung cho các spec T8 (sao lưu, khôi phục, xoá toàn bộ).

/** Nội dung file sao lưu, đủ dùng cho test. */
export interface BackupJson {
  app: string;
  schemaVersion: number;
  exportedAt: string;
  data: {
    plants: Record<string, unknown>[];
    stageHistory: Record<string, unknown>[];
    careTasks: Record<string, unknown>[];
    journal: Record<string, unknown>[];
    photos: (Record<string, unknown> & {
      blob: { type: string; base64: string };
      thumbnail: { type: string; base64: string };
    })[];
    settings: Record<string, unknown> | null;
  };
}

/**
 * Mọi bảng đọc thẳng bằng IndexedDB (không qua mã của app), sắp theo id. Ảnh thành MIME, số byte và mã băm.
 */
export async function dumpStore(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('vuon-nha');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    const tables = ['plants', 'stageHistory', 'careTasks', 'journal', 'photos', 'settings'];
    const tx = db.transaction(tables);
    const rows = await Promise.all(
      tables.map(
        (table) =>
          new Promise<Record<string, unknown>[]>((resolve, reject) => {
            const request = tx.objectStore(table).getAll();
            request.onsuccess = () => resolve(request.result as Record<string, unknown>[]);
            request.onerror = () => reject(request.error);
          }),
      ),
    );
    db.close();
    const blobInfo = async (value: unknown) => {
      if (!(value instanceof Blob)) return value;
      const hash = await crypto.subtle.digest('SHA-256', await value.arrayBuffer());
      const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
      return { type: value.type, size: value.size, hash: hex };
    };
    const result: Record<string, Record<string, unknown>[]> = {};
    for (const [i, table] of tables.entries()) {
      result[table] = await Promise.all(
        rows[i]!.map(async (row) => ({
          ...row,
          ...(table === 'photos'
            ? { blob: await blobInfo(row['blob']), thumbnail: await blobInfo(row['thumbnail']) }
            : {}),
        })),
      );
    }
    return result;
  });
}

export const backupButton = (page: Page) => page.getByRole('button', { name: 'Sao lưu dữ liệu' });
export const fileInput = (page: Page) => page.getByLabel('Chọn file sao lưu');
export const restoreButton = (page: Page) =>
  page.getByRole('button', { name: 'Thay thế toàn bộ dữ liệu' });
export const clearButton = (page: Page) =>
  page.getByRole('button', { name: 'Xoá toàn bộ dữ liệu' });

export async function openSettings(page: Page) {
  await page.goto('/settings');
  await expect(h1(page)).toHaveText('Cài đặt');
}

/** Bấm sao lưu, chờ tải xong. Trả tên và nội dung file. */
export async function backUp(page: Page): Promise<{ name: string; text: string }> {
  const downloading = page.waitForEvent('download');
  await backupButton(page).click();
  const download = await downloading;
  return { name: download.suggestedFilename(), text: readFileSync(await download.path(), 'utf8') };
}

export const jsonFile = (content: string | object, name = 'sao-luu.json') => ({
  name,
  mimeType: 'application/json',
  buffer: Buffer.from(typeof content === 'string' ? content : JSON.stringify(content)),
});

/** Chọn file và xác nhận thay dữ liệu, chờ về trang Hôm nay. */
export async function restore(page: Page, content: string | object) {
  await fileInput(page).setInputFiles(jsonFile(content));
  await restoreButton(page).click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByText(/^Đã khôi phục/)).toBeVisible();
}

/** Mở hộp thoại, gõ chữ xác nhận và xoá, chờ màn chào mừng. */
export async function clearAll(page: Page) {
  await clearButton(page).click();
  await page.getByLabel('Gõ XOÁ để xác nhận').fill('XOÁ');
  await page.getByRole('button', { name: 'Xoá vĩnh viễn' }).click();
  await expect(page.getByRole('button', { name: 'Bắt đầu' })).toBeVisible();
}

const STAMP = '2026-12-01T00:00:00.000Z';
const base = () => ({ id: randomUUID(), createdAt: STAMP, updatedAt: STAMP });

/** Ảnh có byte ngẫu nhiên (không nén được), chỉ để kiểm dung lượng và byte. */
export function randomPhoto(bytes: number): BackupJson['data']['photos'][number] {
  const image = (size: number) => ({
    type: 'image/jpeg',
    base64: randomBytes(size).toString('base64'),
  });
  return {
    ...base(),
    blob: image(bytes),
    thumbnail: image(1000),
    mimeType: 'image/jpeg',
    width: 1600,
    height: 1200,
    sizeBytes: bytes + 1000,
  };
}

/** File sao lưu dựng tay: 1 cây đang trồng, 1 việc quá hạn, 1 mục nhật ký giữ mọi ảnh trong `photos`. */
export function makeBackup(
  options: { name?: string; note?: string; photos?: BackupJson['data']['photos'] } = {},
): { backup: BackupJson; plantId: string } {
  const { name = 'Cây trong file', note = 'Ghi chú trong file', photos = [] } = options;
  const plant = {
    ...base(),
    speciesSlug: 'rau-den',
    name,
    startDate: '2026-12-01',
    plantingMethod: 'gieo-uom-roi-cay',
    location: null,
    coverPhotoId: null,
    currentStageKey: 'gieo-uom',
    stageEnteredOn: '2026-12-01',
    status: 'active',
    endReason: null,
    endedOn: null,
  };
  const plantId = plant.id;
  const backup: BackupJson = {
    app: 'vuon-nha',
    schemaVersion: 2,
    exportedAt: '2026-12-05T03:04:00.000Z',
    data: {
      plants: [plant],
      stageHistory: [
        { ...base(), plantId, stageKey: 'gieo-uom', enteredOn: '2026-12-01', exitedOn: null },
      ],
      careTasks: [
        {
          ...base(),
          plantId,
          templateId: null,
          stageKey: null,
          type: 'other',
          title: 'Việc trong file',
          dueDate: '2026-12-02',
          status: 'pending',
          completedAt: null,
          origin: 'user',
          occurrenceDate: null,
          autoSkipped: false,
        },
      ],
      journal: [
        {
          ...base(),
          plantId,
          date: '2026-12-02',
          note,
          heightCm: 3.5,
          photoIds: photos.map((photo) => photo['id']),
          stageKey: 'gieo-uom',
        },
      ],
      photos,
      settings: {
        createdAt: STAMP,
        updatedAt: STAMP,
        welcomeSeenAt: STAMP,
        lastBackupAt: '2026-12-05T03:04:00.000Z',
      },
    },
  };
  return { backup, plantId };
}

export async function settingsOf(page: Page) {
  return page.evaluate(() => (window as E2eWindow).__PLANT_CARE_E2E__!.settings.get());
}
