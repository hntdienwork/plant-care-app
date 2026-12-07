import type { Page } from '@playwright/test';

/**
 * Tiện ích e2e cho tầng dữ liệu. Đọc/ghi qua hook `window.__PLANT_CARE_E2E__` (chỉ có ở bản build
 * e2e, VITE_E2E_HOOKS=true), tức là đi qua đúng implementation IndexedDB thật trong Chromium.
 */

type Rec = Record<string, unknown> & { id: string };
type PhotoRec = Rec & { blob: Blob; thumbnail: Blob };

/** Phần của DataRepositories mà test e2e dùng (khai báo lại để không kéo mã src/ vào tsconfig.node). */
interface E2eRepositories {
  plants: { create(input: object): Promise<Rec>; list(): Promise<Rec[]> };
  stageHistory: { create(input: object): Promise<Rec>; listByPlant(id: string): Promise<Rec[]> };
  careTasks: {
    createMany(inputs: object[]): Promise<Rec[]>;
    listByPlant(id: string): Promise<Rec[]>;
  };
  journal: { create(input: object): Promise<Rec>; listByPlant(id: string): Promise<Rec[]> };
  photos: { create(input: object): Promise<PhotoRec>; getMany(ids: string[]): Promise<PhotoRec[]> };
  settings: {
    update(patch: object): Promise<Record<string, unknown>>;
    get(): Promise<Record<string, unknown>>;
  };
  getSchemaVersion(): Promise<number>;
}

export interface E2eWindow {
  __PLANT_CARE_E2E__?: E2eRepositories;
  __persistCalls?: number;
  __persistedCalls?: number;
}

export interface SeededIds {
  plantId: string;
  photoIds: string[];
}

/** Chờ app mở DB xong và gắn hook. */
export async function waitForRepositories(page: Page): Promise<void> {
  await page.waitForFunction(() => (window as E2eWindow).__PLANT_CARE_E2E__ !== undefined);
}

/**
 * Ghi bộ dữ liệu mẫu (AC-T2-5): 1 cây có ảnh đại diện, 1 StageHistory, 2 CareTask khác trạng thái,
 * 1 JournalEntry có 1 ảnh (Blob vài KB), Settings có welcomeSeenAt. Chờ mọi transaction xong mới trả về.
 */
export async function seedSampleData(page: Page): Promise<SeededIds> {
  return page.evaluate(async () => {
    const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
    const bytes = (seed: number, length: number) => {
      const out = new Uint8Array(length);
      for (let i = 0; i < length; i++) out[i] = (i * 31 + seed * 17) % 256;
      return out;
    };
    const photo = (seed: number) =>
      repos.photos.create({
        blob: new Blob([bytes(seed, 6000)], { type: 'image/jpeg' }),
        thumbnail: new Blob([bytes(seed + 1, 900)], { type: 'image/webp' }),
        mimeType: 'image/jpeg',
        width: 800,
        height: 600,
      });
    const cover = await photo(1);
    const inJournal = await photo(2);
    const plant = await repos.plants.create({
      speciesSlug: 'rau-muong',
      name: 'Rau muống ban công',
      startDate: '2026-12-01',
      plantingMethod: 'gieo-hat',
      location: 'Ban công',
      coverPhotoId: cover.id,
      currentStageKey: 'nay-mam',
      stageEnteredOn: '2026-12-01',
      status: 'active',
      endReason: null,
      endedOn: null,
    });
    await repos.stageHistory.create({
      plantId: plant.id,
      stageKey: 'nay-mam',
      enteredOn: '2026-12-01',
      exitedOn: null,
    });
    const task = {
      plantId: plant.id,
      templateId: 'tuoi-nuoc',
      stageKey: 'nay-mam',
      type: 'tuoi',
      title: 'Tưới nước',
      origin: 'auto',
    };
    await repos.careTasks.createMany([
      { ...task, dueDate: '2026-12-08', status: 'pending', completedAt: null },
      { ...task, dueDate: '2026-12-07', status: 'done', completedAt: '2026-12-07T01:00:00.000Z' },
    ]);
    await repos.journal.create({
      plantId: plant.id,
      date: '2026-12-07',
      note: 'Cây nảy mầm đều',
      heightCm: 2.5,
      photoIds: [inJournal.id],
      stageKey: 'nay-mam',
    });
    await repos.settings.update({ welcomeSeenAt: '2026-12-07T00:30:00.000Z' });
    return { plantId: plant.id, photoIds: [cover.id, inJournal.id] };
  });
}

/** Đọc toàn bộ dữ liệu mẫu ở dạng so sánh được (Blob -> type, size, byte). */
export async function dumpData(page: Page, ids: SeededIds) {
  return page.evaluate(async ({ plantId, photoIds }) => {
    const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
    const blobInfo = async (blob: Blob) => ({
      type: blob.type,
      size: blob.size,
      bytes: Array.from(new Uint8Array(await blob.arrayBuffer())),
    });
    const photos = await repos.photos.getMany(photoIds);
    return {
      schemaVersion: await repos.getSchemaVersion(),
      plants: await repos.plants.list(),
      stages: await repos.stageHistory.listByPlant(plantId),
      tasks: await repos.careTasks.listByPlant(plantId),
      journal: await repos.journal.listByPlant(plantId),
      photos: await Promise.all(
        photos.map(async (p) => ({
          ...p,
          blob: await blobInfo(p.blob),
          thumbnail: await blobInfo(p.thumbnail),
        })),
      ),
      settings: await repos.settings.get(),
    };
  }, ids);
}

/**
 * Init script: đếm số lần gọi navigator.storage.persist() và ép kết quả persisted().
 * Không gọi persist() thật để kết quả không phụ thuộc trình duyệt.
 */
export function persistCounterScript(persisted: boolean) {
  const w = window as unknown as E2eWindow;
  w.__persistCalls = 0;
  w.__persistedCalls = 0;
  if (typeof StorageManager !== 'undefined') {
    StorageManager.prototype.persisted = () => {
      w.__persistedCalls = (w.__persistedCalls ?? 0) + 1;
      return Promise.resolve(persisted);
    };
    StorageManager.prototype.persist = () => {
      w.__persistCalls = (w.__persistCalls ?? 0) + 1;
      return Promise.resolve(false);
    };
  }
}
