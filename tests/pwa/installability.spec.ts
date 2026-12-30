import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { DIST, expect, serviceWorkerReady, test } from './helpers';

/**
 * AC-T8-8b. Cần hồ sơ trên đĩa (context ẩn danh luôn báo lỗi) và `channel: 'chromium'` (Chromium đầy đủ, vẫn không
 * cửa sổ): bản headless shell mặc định của Playwright luôn trả danh sách rỗng, kể cả khi manifest hỏng.
 */
async function checkInstallability(page: Page) {
  await page.goto('/today');
  await serviceWorkerReady(page);
  const cdp = await page.context().newCDPSession(page);
  const manifest = await cdp.send('Page.getAppManifest');
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  return {
    url: manifest.url,
    manifestErrors: manifest.errors,
    installability: installabilityErrors.map(({ errorId }) => errorId),
  };
}

for (const withIcons of [true, false]) {
  test(`AC-T8-8b: ${withIcons ? 'cài đặt được' : 'đối chứng: manifest thiếu icon thì báo lỗi'}`, async ({
    playwright,
    server,
  }) => {
    if (!withIcons) {
      const manifest = JSON.parse(
        readFileSync(join(DIST, 'manifest.webmanifest'), 'utf8'),
      ) as Record<string, unknown>;
      delete manifest['icons'];
      server.override = (path) =>
        path === '/manifest.webmanifest'
          ? { type: 'application/manifest+json', body: JSON.stringify(manifest) }
          : null;
    }
    const profile = mkdtempSync(join(tmpdir(), 'vuon-nha-pwa-'));
    try {
      const context = await playwright.chromium.launchPersistentContext(profile, {
        channel: 'chromium',
        baseURL: server.url,
      });
      try {
        const result = await checkInstallability(context.pages()[0]!);
        expect(result.url).toBe(`${server.url}/manifest.webmanifest`);
        expect(result.manifestErrors).toEqual([]);
        if (withIcons) expect(result.installability).toEqual([]);
        else expect(result.installability).toContain('manifest-missing-suitable-icon');
      } finally {
        await context.close();
      }
    } finally {
      rmSync(profile, { recursive: true, force: true });
    }
  });
}
