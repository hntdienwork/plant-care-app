/* eslint-disable @typescript-eslint/no-explicit-any, no-empty-pattern -- spec QC độc lập, dùng hook không có kiểu */
import { chromium, expect, test, type Page } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// QC độc lập T2 (vòng 1). Không dùng helper của develop. Đi qua hook window.__PLANT_CARE_E2E__.
const SHOTS = '/tmp/qc-t2-shots';
type W = { __PLANT_CARE_E2E__?: any };

const ready = (page: Page) =>
  page.waitForFunction(() => (window as unknown as W).__PLANT_CARE_E2E__ !== undefined);

/** Ghi dữ liệu mẫu, trả về ảnh chụp (snapshot) toàn bộ dữ liệu đọc lại, Blob quy thành hex. */
async function seed(page: Page) {
  return page.evaluate(async () => {
    const r = (window as unknown as W).__PLANT_CARE_E2E__;
    const mk = (n: number, len: number, type: string) =>
      new Blob([Uint8Array.from({ length: len }, (_, i) => (i * 7 + n) % 256)], { type });
    const cover = await r.photos.create({
      blob: mk(1, 5000, 'image/jpeg'),
      thumbnail: mk(2, 800, 'image/webp'),
      mimeType: 'image/jpeg',
      width: 640,
      height: 480,
    });
    const jp = await r.photos.create({
      blob: mk(3, 7000, 'image/png'),
      thumbnail: mk(4, 900, 'image/png'),
      mimeType: 'image/png',
      width: 100,
      height: 100,
    });
    const plant = await r.plants.create({
      speciesSlug: 'cai-xanh',
      name: 'Cải QC',
      startDate: '2026-12-01',
      plantingMethod: 'gieo-hat',
      location: null,
      coverPhotoId: cover.id,
      currentStageKey: 'nay-mam',
      stageEnteredOn: '2026-12-01',
      status: 'active',
      endReason: null,
      endedOn: null,
    });
    await r.stageHistory.create({
      plantId: plant.id,
      stageKey: 'nay-mam',
      enteredOn: '2026-12-01',
      exitedOn: null,
    });
    await r.careTasks.createMany([
      {
        plantId: plant.id,
        templateId: null,
        stageKey: 'nay-mam',
        type: 'tuoi',
        title: 'Tưới',
        dueDate: '2026-12-08',
        status: 'pending',
        completedAt: null,
        origin: 'auto',
      },
      {
        plantId: plant.id,
        templateId: null,
        stageKey: null,
        type: 'bon',
        title: 'Bón',
        dueDate: '2026-12-09',
        status: 'done',
        completedAt: '2026-12-09T01:00:00.000Z',
        origin: 'user',
      },
    ]);
    await r.journal.create({
      plantId: plant.id,
      date: '2026-12-05',
      note: 'Ghi chú',
      heightCm: 3.5,
      photoIds: [jp.id],
      stageKey: 'nay-mam',
    });
    await r.settings.update({ welcomeSeenAt: '2026-12-01T00:00:00.000Z' });
    return plant.id as string;
  });
}

async function snapshot(page: Page, plantId: string) {
  return page.evaluate(async (pid) => {
    const r = (window as unknown as W).__PLANT_CARE_E2E__;
    const hex = async (b: Blob) => Array.from(new Uint8Array(await b.arrayBuffer())).join(',');
    const plants = await r.plants.list();
    const journal = await r.journal.listByPlant(pid);
    const ids = [plants[0].coverPhotoId, ...journal.flatMap((j: any) => j.photoIds)];
    const photos = [];
    for (const p of await r.photos.getMany(ids)) {
      photos.push({
        id: p.id,
        mimeType: p.mimeType,
        w: p.width,
        h: p.height,
        size: p.sizeBytes,
        bt: p.blob.type,
        tt: p.thumbnail.type,
        b: await hex(p.blob),
        t: await hex(p.thumbnail),
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      });
    }
    return JSON.stringify({
      plants,
      sh: await r.stageHistory.listByPlant(pid),
      tasks: await r.careTasks.listByPlant(pid),
      journal,
      photos,
      settings: await r.settings.get(),
      v: await r.getSchemaVersion(),
    });
  }, plantId);
}

test.describe('QC T2 độc lập', () => {
  test('AC-T2-5: tải lại trang, rồi đóng context mở lại (persistent) - dữ liệu giống hệt', async ({}, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-1024');
    const dir = mkdtempSync(join(tmpdir(), 'qc-t2-'));
    const base = testInfo.project.use.baseURL as string;
    try {
      let ctx = await chromium.launchPersistentContext(dir, {});
      let page = await ctx.newPage();
      const errs: string[] = [];
      page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(base + '/today');
      await ready(page);
      const pid = await seed(page);
      const before = await snapshot(page, pid);
      expect(JSON.parse(before).photos).toHaveLength(2);
      await page.reload();
      await ready(page);
      expect(await snapshot(page, pid)).toBe(before);
      await ctx.close();
      ctx = await chromium.launchPersistentContext(dir, {});
      page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(base + '/today');
      await ready(page);
      expect(await snapshot(page, pid)).toBe(before);
      expect(errs).toEqual([]);
      await ctx.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  for (const [name, script] of [
    [
      'không có indexedDB',
      () => {
        Reflect.deleteProperty(window, 'indexedDB');
      },
    ],
    [
      'open throw SecurityError',
      () => {
        IDBFactory.prototype.open = () => {
          throw new DOMException('x', 'SecurityError');
        };
      },
    ],
  ] as const) {
    test(`AC-T2-6: ${name} -> màn lỗi tiếng Việt, có Thử lại, chụp 360px`, async ({
      page,
    }, testInfo) => {
      test.skip(testInfo.project.name !== 'mobile-360');
      const errs: string[] = [];
      page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
      await page.addInitScript(script);
      await page.goto('/library');
      await expect(
        page.getByRole('heading', { level: 1, name: 'Không thể lưu dữ liệu trên trình duyệt này' }),
      ).toBeVisible({ timeout: 5000 });
      await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
      expect((await page.locator('body').innerText()).length).toBeGreaterThan(80);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      ).toBe(true);
      expect(await page.evaluate(() => document.documentElement.lang)).toBe('vi');
      await page.screenshot({
        path: `${SHOTS}/error-unavailable-${name.replace(/\W+/g, '-')}-360.png`,
        fullPage: true,
      });
      expect(errs).toEqual([]);
    });
  }

  test('AC-T2-6: mở DB treo quá 10 giây -> màn lỗi, trong lúc chờ có trạng thái tải', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-360');
    test.setTimeout(40_000);
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => ({}) as IDBOpenDBRequest;
    });
    const t0 = Date.now();
    await page.goto('/today');
    await expect(page.getByText('Đang tải dữ liệu')).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/loading-360.png` });
    await expect(
      page.getByRole('heading', { level: 1, name: 'Không thể lưu dữ liệu trên trình duyệt này' }),
    ).toBeVisible({ timeout: 20_000 });
    const dt = Date.now() - t0;
    expect(dt).toBeGreaterThanOrEqual(9500);
    expect(dt).toBeLessThan(13_000);
    await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/error-timeout-360.png`, fullPage: true });
  });

  test('DB version cao hơn app: dữ liệu không bị sửa/xoá, màn lỗi SCHEMA_TOO_NEW 360px', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-360');
    await page.goto('/today');
    await ready(page);
    const pid = await seed(page);
    const dumpRaw = () =>
      page.evaluate(async () => {
        const db: IDBDatabase = await new Promise((res, rej) => {
          const q = indexedDB.open('vuon-nha');
          q.onsuccess = () => res(q.result);
          q.onerror = () => rej(q.error);
        });
        const out: Record<string, unknown> = { version: db.version, stores: {} };
        for (const name of Array.from(db.objectStoreNames)) {
          const rows: any[] = await new Promise((res, rej) => {
            const q = db.transaction(name).objectStore(name).getAll();
            q.onsuccess = () => res(q.result);
            q.onerror = () => rej(q.error);
          });
          const norm = [];
          for (const row of rows) {
            const o: Record<string, unknown> = {};
            for (const [k, v] of Object.entries(row))
              o[k] =
                v instanceof Blob
                  ? `blob:${v.type}:${Array.from(new Uint8Array(await v.arrayBuffer())).join(',')}`
                  : v;
            norm.push(o);
          }
          (out.stores as any)[name] = norm;
        }
        db.close();
        return JSON.stringify(out);
      });
    // Đóng kết nối của app, rồi nâng DB lên version 990 (cao hơn app) bằng upgrade rỗng.
    await page.evaluate(async () => {
      await (window as unknown as W).__PLANT_CARE_E2E__.close();
      await new Promise<void>((res, rej) => {
        const q = indexedDB.open('vuon-nha', 990);
        q.onsuccess = () => {
          q.result.close();
          res();
        };
        q.onerror = () => rej(q.error);
      });
    });
    const before = await dumpRaw();
    expect(JSON.parse(before).version).toBe(990);
    expect(Object.keys(JSON.parse(before).stores).length).toBeGreaterThan(0);
    const errs: string[] = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.reload();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Dữ liệu được tạo bởi phiên bản mới hơn' }),
    ).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: `${SHOTS}/error-schema-too-new-360.png`, fullPage: true });
    await page.getByRole('button', { name: 'Thử lại' }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Dữ liệu được tạo bởi phiên bản mới hơn' }),
    ).toBeVisible({ timeout: 5000 });
    expect(await dumpRaw()).toBe(before);
    expect(errs).toEqual([]);
    void pid;
  });

  test('R8: xoá cây A - dữ liệu con và ảnh mồ côi bị xoá, ảnh dùng chung và cây B còn', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-1024');
    await page.goto('/today');
    await ready(page);
    const res = await page.evaluate(async () => {
      const r = (window as unknown as W).__PLANT_CARE_E2E__;
      const ph = (n: number) =>
        r.photos.create({
          blob: new Blob([new Uint8Array(100).fill(n)], { type: 'image/jpeg' }),
          thumbnail: new Blob([new Uint8Array(10).fill(n)], { type: 'image/jpeg' }),
          mimeType: 'image/jpeg',
          width: 10,
          height: 10,
        });
      const [coverA, jA, shared, coverB, jB, orphan] = [
        await ph(1),
        await ph(2),
        await ph(3),
        await ph(4),
        await ph(5),
        await ph(6),
      ];
      const plant = (name: string, cover: string) =>
        r.plants.create({
          speciesSlug: 's',
          name,
          startDate: '2026-12-01',
          plantingMethod: 'm',
          location: null,
          coverPhotoId: cover,
          currentStageKey: 'k',
          stageEnteredOn: '2026-12-01',
          status: 'active',
          endReason: null,
          endedOn: null,
        });
      const A = await plant('A', coverA.id);
      const B = await plant('B', coverB.id);
      for (const p of [A, B]) {
        await r.stageHistory.create({
          plantId: p.id,
          stageKey: 'k',
          enteredOn: '2026-12-01',
          exitedOn: null,
        });
        const mkT = (status: string, completedAt: string | null) => ({
          plantId: p.id,
          templateId: null,
          stageKey: null,
          type: 't',
          title: status,
          dueDate: '2026-12-10',
          status,
          completedAt,
          origin: 'user',
        });
        await r.careTasks.createMany([
          mkT('pending', null),
          mkT('done', '2026-12-10T00:00:00.000Z'),
          mkT('skipped', '2026-12-10T00:00:00.000Z'),
          mkT('cancelled', null),
        ]);
      }
      await r.journal.create({
        plantId: A.id,
        date: '2026-12-02',
        note: 'a',
        heightCm: null,
        photoIds: [jA.id, shared.id],
        stageKey: null,
      });
      await r.journal.create({
        plantId: B.id,
        date: '2026-12-02',
        note: 'b',
        heightCm: null,
        photoIds: [jB.id, shared.id],
        stageKey: null,
      });
      const snapB = async () =>
        JSON.stringify({
          p: await r.plants.getById(B.id),
          sh: await r.stageHistory.listByPlant(B.id),
          t: await r.careTasks.listByPlant(B.id),
          j: await r.journal.listByPlant(B.id),
        });
      const bBefore = await snapB();
      await r.plants.delete(A.id);
      const alive = async (ids: string[]) => (await r.photos.getMany(ids)).map((p: any) => p.id);
      const left = await alive([coverA.id, jA.id, shared.id, coverB.id, jB.id, orphan.id]);
      return {
        aGone: (await r.plants.getById(A.id)) === null,
        aChildren: [
          (await r.stageHistory.listByPlant(A.id)).length,
          (await r.careTasks.listByPlant(A.id)).length,
          (await r.journal.listByPlant(A.id)).length,
        ],
        photosLeft: left.map((id: string) =>
          [coverA, jA, shared, coverB, jB, orphan].findIndex((p) => p.id === id),
        ),
        bSame: (await snapB()) === bBefore,
      };
    });
    expect(res.aGone).toBe(true);
    expect(res.aChildren).toEqual([0, 0, 0]);
    // 0=coverA,1=jA bị xoá; 2=shared,3=coverB,4=jB còn; 5=orphan (tạo trước, chưa ai tham chiếu) còn
    expect(res.photosLeft).toEqual([2, 3, 4, 5]);
    expect(res.bSame).toBe(true);
  });

  test('tên DB cố định là vuon-nha', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-1024');
    await page.goto('/today');
    await ready(page);
    const names = await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));
    expect(names).toEqual(['vuon-nha']);
  });
});
