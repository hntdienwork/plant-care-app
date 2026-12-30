import { mergeConfig } from 'vitest/config';
import baseConfig from '../../vite.config.ts';

/**
 * "Bản mới" cho bộ test PWA: build từ đúng mã nguồn hiện tại, chỉ thêm dấu `<html data-build>` trong JS. Biến
 * PWA_VARIANT=next-schema tăng thêm schema lên 3, giả một bản sau có đổi dữ liệu.
 */
const variant = process.env['PWA_VARIANT'];
if (variant !== 'next' && variant !== 'next-schema') throw new Error('Thiếu PWA_VARIANT');

function edit(code: string, search: string, replacement: string): string {
  if (code.split(search).length !== 2) throw new Error(`Không thấy đúng một "${search}"`);
  return code.replace(search, replacement);
}

export default mergeConfig(baseConfig, {
  plugins: [
    {
      name: 'pwa-test-variant',
      enforce: 'pre' as const,
      transform(code: string, id: string) {
        if (id.endsWith('/src/main.tsx')) {
          return `${code}\ndocument.documentElement.dataset.build = '${variant}';\n`;
        }
        if (variant === 'next-schema' && id.endsWith('/src/data/repositories/schema.ts')) {
          return edit(
            edit(code, 'CURRENT_SCHEMA_VERSION = 2;', 'CURRENT_SCHEMA_VERSION = 3;'),
            '    },\n  },\n];',
            '    },\n  },\n  { version: 3, stores: {} },\n];',
          );
        }
        return null;
      },
    },
  ],
});
