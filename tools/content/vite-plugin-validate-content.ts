import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import type { ContentPaths } from './readContentFromDisk.ts';
import { todayInVietnam } from './today.ts';
import { validateFromDisk } from './validateFromDisk.ts';

export interface ValidateContentOptions {
  /** Mặc định `<root>/src/content/data`. */
  dataDir?: string;
  /** Mặc định `<root>/src/content/whitelist/source-whitelist.json`. */
  whitelistPath?: string;
  /** Ghi đè "hôm nay" (YYYY-MM-DD) cho test. Mặc định: ngày hiện tại theo giờ Việt Nam. */
  today?: () => string;
  /** Nơi in dòng "Hợp lệ". Mặc định console.log. */
  log?: (line: string) => void;
}

/**
 * K9: chỉ áp dụng khi `vite build`. Nội dung sai thì ném lỗi chứa TOÀN BỘ dòng lỗi (mục 9.1),
 * `vite build` thoát khác 0 trước khi ghi `dist/`.
 */
export function validateContentPlugin(options: ValidateContentOptions = {}): Plugin {
  let root = process.cwd();
  return {
    name: 'validate-content',
    apply: 'build',
    configResolved(config) {
      root = config.root;
    },
    buildStart() {
      const paths: ContentPaths = {
        dataDir: options.dataDir ?? resolve(root, 'src/content/data'),
        whitelistPath:
          options.whitelistPath ?? resolve(root, 'src/content/whitelist/source-whitelist.json'),
      };
      const result = validateFromDisk(paths, (options.today ?? todayInVietnam)());
      if (!result.ok) {
        throw new Error(
          `Nội dung thư viện không hợp lệ (${result.lines.length} lỗi):\n${result.lines.join('\n')}`,
        );
      }
      (options.log ?? console.log)(result.lines[0] ?? '');
    },
  };
}
