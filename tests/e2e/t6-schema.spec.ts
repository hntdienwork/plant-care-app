import { expect, test } from '@playwright/test';

// T6 nâng schema lên version 2 (version gốc IndexedDB = 20). DB ở version kế tiếp vẫn phải bị từ chối và giữ nguyên.
// Không dùng ./fixtures: fixture mở app trước nên sẽ tạo DB ở version hiện tại.

const NATIVE_VERSION_NEWER = 30;

test('DB ở version 3 (mới hơn app): báo "phiên bản mới hơn", không sửa DB', async ({ page }) => {
  await page.addInitScript((version) => {
    const request = indexedDB.open('vuon-nha', version);
    request.onsuccess = () => request.result.close();
  }, NATIVE_VERSION_NEWER);
  await page.goto('/today');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Dữ liệu được tạo bởi phiên bản mới hơn',
  );
  await expect(page.getByRole('navigation')).toHaveCount(0);
  const version = await page.evaluate(
    async () => (await indexedDB.databases()).find((d) => d.name === 'vuon-nha')?.version,
  );
  expect(version).toBe(NATIVE_VERSION_NEWER);
});
