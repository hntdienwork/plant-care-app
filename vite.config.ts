import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig({
  // Đường dẫn tuyệt đối từ gốc để URL sâu (vd /library/rau-muong) vẫn tải được JS/CSS.
  base: '/',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    // Unit test đặt cạnh mã nguồn trong src/. Không chạy file e2e trong tests/e2e.
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
});
