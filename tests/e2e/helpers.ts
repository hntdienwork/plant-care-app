import type { Page } from '@playwright/test';

/**
 * Các route ở mục 5 của phân tích T1, kèm heading mong đợi.
 * T4: `/library/<slug>` dùng slug thật (heading là tên cây), thêm `/my-plants/new`.
 */
export const ROUTES: ReadonlyArray<{ path: string; heading: string }> = [
  { path: '/today', heading: 'Hôm nay' },
  { path: '/my-plants', heading: 'Cây của tôi' },
  // T5 (FR-26): `abc` không phải cây có thật nên là 404 của app. Deep link tới cây thật: routing.spec.ts.
  { path: '/my-plants/abc', heading: 'Không tìm thấy trang' },
  { path: '/library', heading: 'Thư viện cây' },
  { path: '/library/rau-den', heading: 'Rau dền' },
  { path: '/my-plants/new?species=ot', heading: 'Trồng cây mới' },
  { path: '/settings', heading: 'Cài đặt' },
  { path: '/khong-ton-tai', heading: 'Không tìm thấy trang' },
];

export const NAV_LABELS = ['Hôm nay', 'Cây của tôi', 'Thư viện', 'Cài đặt'] as const;
export const NAV_PATHS = ['/today', '/my-plants', '/library', '/settings'] as const;

export const APP_NAME = 'Vườn Nhà';

export function mainNav(page: Page) {
  return page.getByRole('navigation', { name: 'Điều hướng chính' });
}

/**
 * Ghi lại mọi lỗi/cảnh báo console, lỗi JS chưa bắt và request tải tài nguyên lỗi.
 * Gọi trước page.goto để không bỏ sót.
 */
export function collectProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      problems.push(`console.${msg.type()}: ${msg.text()}`);
    }
  });
  page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) =>
    problems.push(`requestfailed: ${req.url()} ${req.failure()?.errorText ?? ''}`),
  );
  page.on('response', (res) => {
    if (res.status() >= 400) {
      problems.push(`HTTP ${res.status()}: ${res.url()}`);
    }
  });
  return problems;
}
