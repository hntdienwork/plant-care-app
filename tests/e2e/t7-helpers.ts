import { expect, type Locator, type Page } from '@playwright/test';
import type { E2eWindow } from './data-helpers';
import { h1 } from './t5-helpers';

// Tiện ích chung cho các spec T7 (nhật ký và ảnh).

export interface EntryRecord {
  id: string;
  plantId: string;
  date: string;
  note: string;
  heightCm: number | null;
  photoIds: string[];
  stageKey: string | null;
}

export interface SeedEntry {
  date: string;
  note?: string;
  heightCm?: number | null;
  photoIds?: string[];
  stageKey?: string | null;
}

/** Thêm các mục nhật ký qua hook, lần lượt nên mục sau có `createdAt` không sớm hơn mục trước. */
export async function seedEntries(
  page: Page,
  plantId: string,
  entries: SeedEntry[],
): Promise<string[]> {
  return page.evaluate(
    async ({ plantId, entries }) => {
      const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
      const ids: string[] = [];
      for (const entry of entries) {
        const created = await repos.journal.create({
          note: '',
          heightCm: null,
          photoIds: [],
          stageKey: null,
          ...entry,
          plantId,
        });
        ids.push(created.id);
        // Hai mục cùng ngày sắp theo createdAt (độ phân giải mili giây).
        const t = Date.now();
        while (Date.now() === t) await new Promise((r) => setTimeout(r, 1));
      }
      return ids;
    },
    { plantId, entries },
  );
}

export async function entriesOf(page: Page, plantId: string): Promise<EntryRecord[]> {
  return page.evaluate(
    async (id) => (window as E2eWindow).__PLANT_CARE_E2E__!.journal.listByPlant(id),
    plantId,
  ) as Promise<unknown> as Promise<EntryRecord[]>;
}

/** Id mọi ảnh trong kho, đọc thẳng IndexedDB vì repository không có hàm liệt kê ảnh (để tìm ảnh mồ côi). */
export async function allPhotoIds(page: Page): Promise<string[]> {
  return page.evaluate(
    () =>
      new Promise<string[]>((resolve, reject) => {
        const open = indexedDB.open('vuon-nha');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const keys = db.transaction('photos').objectStore('photos').getAllKeys();
          keys.onerror = () => reject(keys.error);
          keys.onsuccess = () => {
            db.close();
            resolve((keys.result as string[]).sort());
          };
        };
      }),
  );
}

export interface StoredImage {
  width: number;
  height: number;
  blob: { width: number; height: number; corners: string[]; hasExif: boolean; type: string };
  thumbnail: { width: number; height: number; corners: string[]; hasExif: boolean; type: string };
}

/**
 * Giải mã lại ảnh đã lưu: kích thước thật, màu 4 góc (trên trái, trên phải, dưới trái, dưới phải) quy về
 * R/G/B/W, và có đoạn EXIF hay không.
 */
export async function inspectPhoto(page: Page, id: string): Promise<StoredImage> {
  return page.evaluate(async (id) => {
    const photo = (await (window as E2eWindow).__PLANT_CARE_E2E__!.photos.getById(id))!;
    const inspect = async (blob: Blob) => {
      const bitmap = await createImageBitmap(blob);
      const { width, height } = bitmap;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(bitmap, 0, 0);
      const colour = (x: number, y: number) => {
        const [r, g, b] = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
        const on = [r!, g!, b!].map((v) => v > 128);
        return on.every(Boolean) ? 'W' : on[0] ? 'R' : on[1] ? 'G' : on[2] ? 'B' : '-';
      };
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const text = new TextDecoder('latin1').decode(bytes);
      return {
        width,
        height,
        corners: [
          colour(width / 8, height / 8),
          colour((width * 7) / 8, height / 8),
          colour(width / 8, (height * 7) / 8),
          colour((width * 7) / 8, (height * 7) / 8),
        ],
        hasExif: text.includes('Exif\0\0'),
        type: blob.type,
      };
    };
    return {
      width: photo['width'] as number,
      height: photo['height'] as number,
      blob: await inspect(photo.blob),
      thumbnail: await inspect(photo.thumbnail),
    };
  }, id);
}

/** JPEG 4 góc 4 màu: trên trái đỏ, trên phải lục, dưới trái lam, dưới phải trắng. */
export async function makeCornerJpeg(page: Page, width: number, height: number): Promise<Buffer> {
  const base64 = await page.evaluate(
    ({ width, height }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      const [w, h] = [width / 2, height / 2];
      (
        [
          ['#ff0000', 0, 0],
          ['#00ff00', w, 0],
          ['#0000ff', 0, h],
          ['#ffffff', w, h],
        ] as const
      ).forEach(([colour, x, y]) => {
        ctx.fillStyle = colour;
        ctx.fillRect(x, y, w, h);
      });
      return canvas.toDataURL('image/jpeg', 0.95).split(',')[1]!;
    },
    { width, height },
  );
  return Buffer.from(base64, 'base64');
}

/** Chèn đoạn EXIF chỉ có thẻ Orientation ngay sau SOI. */
export function withExifOrientation(jpeg: Buffer, orientation: number): Buffer {
  const tiff = Buffer.from([
    ...[0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08], // "MM", 42, IFD0 ở byte 8
    ...[0x00, 0x01], // 1 thẻ
    ...[0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, orientation, 0x00, 0x00],
    ...[0x00, 0x00, 0x00, 0x00], // không có IFD kế tiếp
  ]);
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const header = Buffer.from([0xff, 0xe1, 0x00, body.length + 2]);
  return Buffer.concat([jpeg.subarray(0, 2), header, body, jpeg.subarray(2)]);
}

/** Ảnh nhiễu: JPEG nén kém nên dung lượng lớn (dùng cho hết bộ nhớ). */
export async function makeNoisePng(page: Page, width: number, height: number): Promise<Buffer> {
  const base64 = await page.evaluate(
    ({ width, height }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      const data = ctx.createImageData(width, height);
      let seed = 1;
      for (let i = 0; i < data.data.length; i++) {
        seed = (seed * 16807) % 2147483647;
        data.data[i] = i % 4 === 3 ? 255 : seed % 256;
      }
      ctx.putImageData(data, 0, 0);
      return canvas.toDataURL('image/png').split(',')[1]!;
    },
    { width, height },
  );
  return Buffer.from(base64, 'base64');
}

export const png = (name: string, buffer: Buffer) => ({ name, mimeType: 'image/png', buffer });
export const jpg = (name: string, buffer: Buffer) => ({ name, mimeType: 'image/jpeg', buffer });
export const brokenJpg = (name: string) => jpg(name, Buffer.from('day khong phai anh'));

export const UNREADABLE = 'Không đọc được ảnh này. Hãy chọn ảnh JPEG, PNG hoặc WebP.';
export const TOO_LARGE = 'Ảnh quá lớn (tối đa 10MB).';

export const journal = (page: Page) => page.locator('[data-section="journal"]');
export const entryItems = (page: Page) => page.locator('[data-journal-entry]');
export const thumbs = (scope: Page | Locator) =>
  scope.getByRole('button', { name: /^Ảnh nhật ký ngày/ });
export const camera = (page: Page) => page.getByLabel('Chụp ảnh', { exact: true });
export const library = (page: Page) => page.getByLabel('Chọn ảnh', { exact: true });
export const previews = (page: Page) => page.locator('[data-photo-preview]');
export const noteField = (page: Page) => page.getByLabel('Ghi chú', { exact: true });
export const dateField = (page: Page) => page.getByLabel('Ngày', { exact: true });
export const heightField = (page: Page) => page.getByLabel(/^Chiều cao/);
export const saveButton = (page: Page) => page.getByRole('button', { name: 'Lưu', exact: true });
export const savedNotice = (page: Page) =>
  page.getByRole('status').filter({ hasText: 'Đã lưu nhật ký.' });

export async function openNewEntry(page: Page, plantId: string): Promise<void> {
  await page.goto(`/my-plants/${plantId}/journal/new`);
  await expect(h1(page)).toHaveText('Ghi nhật ký');
}

/** Bấm Lưu và chờ về trang chi tiết. */
export async function saveEntry(page: Page, plantId: string): Promise<void> {
  await saveButton(page).click();
  await expect(page).toHaveURL(new RegExp(`/my-plants/${plantId}$`));
  await expect(savedNotice(page)).toBeVisible();
}
