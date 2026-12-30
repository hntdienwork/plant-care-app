import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';

const TEMPLATE_DIR = import.meta.dirname;
const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');

/** Mọi file trong thư mục build, trừ sw.js, dạng đường dẫn URL, thứ tự cố định. */
export function listBuildFiles(outDir: string): string[] {
  return readdirSync(outDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(outDir.length).split('\\').join('/'))
    .filter((path) => path !== '/sw.js')
    .sort();
}

/**
 * Nội dung `sw.js` cho một thư mục build (FR-27). Cùng nội dung thì giống từng byte; đổi bất kỳ file nào (kể cả
 * file không có mã băm trong tên) thì VERSION đổi, nên trình duyệt thấy bản mới.
 */
export function renderServiceWorker(outDir: string): string {
  const dir = resolve(outDir);
  const template = readFileSync(join(TEMPLATE_DIR, 'sw.js'), 'utf8');
  const files = listBuildFiles(dir);
  const hashes = files.map((path) => `${path} ${sha256(readFileSync(join(dir, path)))}`);
  const version = sha256([template, ...hashes].join('\n')).slice(0, 16);
  return replaceOnce(
    replaceOnce(template, `'__VERSION__'`, JSON.stringify(version)),
    `['__FILES__']`,
    JSON.stringify(files, null, 2),
  );
}

function replaceOnce(source: string, search: string, value: string): string {
  const parts = source.split(search);
  if (parts.length !== 2) throw new Error(`tools/pwa/sw.js phải có đúng một ${search}`);
  return parts.join(value);
}

export interface ServiceWorkerOptions {
  /** true: phát hành bản tự gỡ thay cho service worker (README, "Gỡ service worker khi có sự cố"). */
  remove?: boolean;
}

/** Ghi `sw.js` vào thư mục build, sau khi mọi file khác đã có (kể cả file chép từ public/). */
export function serviceWorkerPlugin({ remove = false }: ServiceWorkerOptions = {}): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    writeBundle: {
      order: 'post',
      sequential: true,
      handler({ dir }) {
        if (dir === undefined) throw new Error('Thiếu thư mục build');
        const source = remove
          ? readFileSync(join(TEMPLATE_DIR, 'sw-remove.js'), 'utf8')
          : renderServiceWorker(dir);
        writeFileSync(join(dir, 'sw.js'), source);
      },
    },
  };
}
