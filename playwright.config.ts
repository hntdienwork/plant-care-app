import { defineConfig } from '@playwright/test';

const PORT = 4173;
const BASE_URL = `http://localhost:${PORT}`;

/**
 * E2E chạy trên bản build production: Playwright tự `build` rồi tự mở `preview`.
 * Bản build cho e2e có VITE_E2E_HOOKS=true để gắn hook `window.__PLANT_CARE_E2E__` (tầng dữ liệu).
 * Vì vậy sau `npm run test:e2e`, `dist/` là bản có hook: chạy lại `npm run build` trước khi deploy.
 * Chỉ dùng Chromium. Trên máy mới cần cài trình duyệt: `npx playwright install chromium`.
 */
export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    browserName: 'chromium',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'mobile-360',
      use: { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true },
    },
    {
      name: 'desktop-1024',
      use: { viewport: { width: 1024, height: 768 } },
    },
    {
      name: 'desktop-1440',
      use: { viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview',
    env: { VITE_E2E_HOOKS: 'true' },
    url: BASE_URL,
    // Luôn build + preview mới để chắc chắn test trên bản build hiện tại.
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
