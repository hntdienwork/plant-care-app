/** Hàm dùng chung cho test trong tools/ (không phải mã phát hành). */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { ContentBundle } from '../../src/content/index.ts';
import { validBundle } from '../../src/content/__fixtures__/validBundle.ts';
import realWhitelist from '../../src/content/whitelist/source-whitelist.json' with { type: 'json' };
import { whitelistWithGovWide } from '../../src/content/__fixtures__/whitelistFixtures.ts';

export const REPO_ROOT = resolve(import.meta.dirname, '../..');
export const REAL_DATA_DIR = join(REPO_ROOT, 'src/content/data');
export const REAL_WHITELIST = join(REPO_ROOT, 'src/content/whitelist/source-whitelist.json');
export const TEST_TODAY = '2026-12-08';

export interface TempContent {
  dir: string;
  dataDir: string;
  /** Whitelist thật + mục gov.vn gov-wide giả lập (fixture dùng nguồn sonnmt.hanoi.gov.vn). */
  whitelistPath: string;
  cleanup: () => void;
}

/** Tạo thư mục nội dung tạm từ một bundle: meta.json, sources.json, plants/<slug>.json. */
export function writeTempContent(bundle: ContentBundle = validBundle()): TempContent {
  const dir = mkdtempSync(join(tmpdir(), 'plant-content-'));
  const dataDir = join(dir, 'data');
  mkdirSync(join(dataDir, 'plants'), { recursive: true });
  writeFileSync(
    join(dataDir, 'meta.json'),
    JSON.stringify({ contentVersion: bundle.contentVersion }),
  );
  writeFileSync(join(dataDir, 'sources.json'), JSON.stringify(bundle.sources));
  for (const plant of bundle.plants) {
    writeFileSync(join(dataDir, 'plants', `${plant.slug}.json`), JSON.stringify(plant));
  }
  const whitelistPath = join(dir, 'whitelist.json');
  writeFileSync(whitelistPath, JSON.stringify(whitelistWithGovWide(realWhitelist)));
  return {
    dir,
    dataDir,
    whitelistPath,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}
