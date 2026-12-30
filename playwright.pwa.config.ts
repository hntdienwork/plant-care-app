import { defineConfig } from '@playwright/test';

/**
 * Bộ test PWA (T8, mục 7.2): chạy trên `dist/` của `npm run build` thường, có service worker, không có hook e2e.
 * Mỗi test tự mở server tĩnh riêng (tests/pwa/server.ts) nên không cần `webServer`.
 * Chạy: `npm run test:pwa` (tự build trước).
 */
export default defineConfig({
  testDir: './tests/pwa',
  testMatch: '**/*.spec.ts',
  globalSetup: './tests/pwa/global-setup.ts',
  outputDir: './test-results/pwa',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: 0,
  reporter: [['list']],
  use: {
    browserName: 'chromium',
    trace: 'retain-on-failure',
    viewport: { width: 360, height: 640 },
    isMobile: true,
    hasTouch: true,
  },
});
