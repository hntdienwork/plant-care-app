import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { validateContentPlugin } from './tools/content/vite-plugin-validate-content.ts';

// Hook kiểm thử e2e (window.__PLANT_CARE_E2E__) chỉ được build vào khi VITE_E2E_HOOKS=true
// (playwright.config.ts đặt biến này). Build thường: hằng số là false, mã hook bị loại khỏi dist/.
const e2eHooks = process.env.VITE_E2E_HOOKS === 'true';

// https://vite.dev/config/
export default defineConfig({
  // Đường dẫn tuyệt đối từ gốc để URL sâu (vd /library/rau-muong) vẫn tải được JS/CSS.
  base: '/',
  plugins: [react(), tailwindcss(), validateContentPlugin()],
  define: {
    __E2E_HOOKS__: JSON.stringify(e2eHooks),
  },
  test: {
    restoreMocks: true,
    // Unit test đặt cạnh mã nguồn trong src/. Không chạy file e2e trong tests/e2e.
    projects: [
      {
        // Tầng dữ liệu chạy ở môi trường node để Blob lưu được qua structured clone của fake-indexeddb.
        extends: true,
        test: {
          name: 'data',
          environment: 'node',
          include: ['src/data/**/*.test.ts'],
        },
      },
      {
        // Nội dung tĩnh (schema/validate), logic thuần và công cụ build chạy ở môi trường node
        // để URL/fs giống lúc build thật (tránh khác biệt với URL của jsdom).
        extends: true,
        test: {
          name: 'content',
          environment: 'node',
          include: ['src/content/**/*.test.ts', 'src/domain/**/*.test.ts', 'tools/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'ui',
          environment: 'jsdom',
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: ['src/data/**/*.test.ts', 'src/content/**/*.test.ts', 'src/domain/**/*.test.ts'],
        },
      },
    ],
  },
});
