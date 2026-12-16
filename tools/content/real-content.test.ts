import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CANDIDATES, checkBetaThreshold, loadBetaContent } from './beta-checks.ts';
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

  it('T3b (K1): ngưỡng beta, có ít nhất 1 cây và báo cáo ghi đúng cụm bản beta, N cây', () => {
    const result = validateFromDisk({ dataDir: REAL_DATA_DIR, whitelistPath: REAL_WHITELIST });
    expect(result).toMatchObject({ ok: true, stats: { contentVersion: 1 } });
    const { plants, report } = loadBetaContent();
    expect(plants.length).toBeGreaterThanOrEqual(1);
    expect(checkBetaThreshold(plants, report)).toEqual([]);
  });

  it('T3b: plants/ chỉ có .gitkeep và <slug>.json của 12 ứng viên; không file nào chứa cây mẫu kiểm thử', () => {
    const allowed = new Set(CANDIDATES.map((c) => `${c.slug}.json`));
    const plantFiles = readdirSync(join(REAL_DATA_DIR, 'plants'));
    expect(plantFiles.filter((name) => name !== '.gitkeep' && !allowed.has(name))).toEqual([]);
    const files = [
      'meta.json',
      'sources.json',
      ...plantFiles.filter((name) => name.endsWith('.json')).map((name) => `plants/${name}`),
    ];
    for (const name of files) {
      expect(readFileSync(join(REAL_DATA_DIR, name), 'utf8'), name).not.toContain(
        'cay-mau-kiem-thu',
      );
    }
  });
});
