import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { expect, test } from './fixtures';
import { collectProblems } from './helpers';
import { dumpData, seedSampleData, waitForRepositories } from './data-helpers';

// AC-T2-5: dữ liệu còn nguyên sau khi tải lại trang và sau khi đóng/mở lại trình duyệt.

test.describe('Độ bền dữ liệu (AC-T2-5)', () => {
  test('tải lại trang: mọi bản ghi giống hệt lúc ghi, Blob cùng byte, schemaVersion không đổi', async ({
    page,
  }) => {
    const problems = collectProblems(page);
    await page.goto('/today');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hôm nay');
    await waitForRepositories(page);

    const ids = await seedSampleData(page);
    const before = await dumpData(page, ids);
    expect(before.schemaVersion).toBe(1);
    expect(before.plants).toHaveLength(1);
    expect(before.plants[0]!.coverPhotoId).toBe(ids.photoIds[0]);
    expect(before.stages).toHaveLength(1);
    expect(before.tasks.map((t) => t.status)).toEqual(['done', 'pending']);
    expect(before.journal).toHaveLength(1);
    expect(before.journal[0]!.photoIds).toEqual([ids.photoIds[1]]);
    expect(before.photos.map((p) => [p.blob.size, p.blob.type, p.thumbnail.size])).toEqual([
      [6000, 'image/jpeg', 900],
      [6000, 'image/jpeg', 900],
    ]);
    expect(before.settings.welcomeSeenAt).toBe('2026-12-07T00:30:00.000Z');

    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hôm nay');
    await waitForRepositories(page);
    expect(await dumpData(page, ids)).toEqual(before);

    expect(problems).toEqual([]);
  });

  test('đóng/mở lại trình duyệt (persistent context cùng thư mục user data): dữ liệu giống hệt', async ({
    baseURL,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-1024', 'Chỉ cần chạy ở 1 viewport');
    const userDataDir = await mkdtemp(join(tmpdir(), 'plant-care-e2e-'));
    try {
      const first = await chromium.launchPersistentContext(userDataDir, { baseURL: baseURL! });
      const page1 = first.pages()[0] ?? (await first.newPage());
      const problems1 = collectProblems(page1);
      await page1.goto('/today');
      await waitForRepositories(page1);
      const ids = await seedSampleData(page1);
      const before = await dumpData(page1, ids);
      expect(problems1).toEqual([]);
      // seedSampleData chỉ trả về sau khi mọi transaction đã commit. Đóng bình thường (không kill).
      await first.close();

      const second = await chromium.launchPersistentContext(userDataDir, { baseURL: baseURL! });
      const page2 = second.pages()[0] ?? (await second.newPage());
      const problems2 = collectProblems(page2);
      await page2.goto('/today');
      await expect(page2.getByRole('heading', { level: 1 })).toHaveText('Hôm nay');
      await waitForRepositories(page2);
      expect(await dumpData(page2, ids)).toEqual(before);
      expect(problems2).toEqual([]);
      await second.close();
    } finally {
      await rm(userDataDir, { recursive: true, force: true });
    }
  });
});
