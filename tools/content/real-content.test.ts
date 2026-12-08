import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REAL_DATA_DIR, REAL_WHITELIST } from './testing.ts';
import { validateFromDisk } from './validateFromDisk.ts';

/**
 * Test dữ liệu thật (`npm test` và `npm run validate:content`): cùng hàm đọc đĩa và validate với plugin build.
 * Có lỗi thì fail với đúng các dòng định dạng mục 9.1.
 */
describe('nội dung thật trong src/content/data', () => {
  it('hợp lệ (hoặc fail kèm dòng lỗi cây/khối/trường)', () => {
    const result = validateFromDisk({ dataDir: REAL_DATA_DIR, whitelistPath: REAL_WHITELIST });
    if (!result.ok) {
      throw new Error(`Nội dung không hợp lệ:\n${result.lines.join('\n')}`);
    }
    // In ra để `npm run validate:content` hiển thị dòng thống kê.
    console.log(result.lines[0]);
    expect(result.ok).toBe(true);
  });

  it('T3a: dữ liệu khởi đầu rỗng nhưng hợp lệ (contentVersion 1, 0 nguồn, 0 cây)', () => {
    const result = validateFromDisk({ dataDir: REAL_DATA_DIR, whitelistPath: REAL_WHITELIST });
    expect(result).toMatchObject({ ok: true, stats: { plants: 0, sources: 0, contentVersion: 1 } });
  });

  it('cây mẫu kiểm thử không nằm trong dữ liệu phát hành', () => {
    const files = readdirSync(join(REAL_DATA_DIR, 'plants'));
    expect(files.filter((name) => name !== '.gitkeep')).toEqual([]);
    for (const name of ['meta.json', 'sources.json']) {
      expect(readFileSync(join(REAL_DATA_DIR, name), 'utf8')).not.toContain('cay-mau-kiem-thu');
    }
  });
});
