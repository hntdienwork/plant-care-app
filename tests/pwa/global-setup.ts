import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '../..');
export const VARIANTS = ['next', 'next-schema'] as const;

/** Kiểm `dist/` đúng là bản phát hành, rồi build các "bản mới" vào thư mục tạm. */
export default function globalSetup() {
  const dist = join(ROOT, 'dist');
  if (!existsSync(join(dist, 'sw.js'))) throw new Error('Chưa có dist/. Chạy `npm run build`.');
  const assets = join(dist, 'assets');
  if (
    readdirSync(assets).some((name) =>
      readFileSync(join(assets, name), 'utf8').includes('__PLANT_CARE_E2E__'),
    )
  ) {
    throw new Error('dist/ có hook e2e, không phải bản phát hành. Chạy `npm run build`.');
  }

  const builds = mkdtempSync(join(tmpdir(), 'vuon-nha-pwa-builds-'));
  // Playwright đặt NODE_ENV=test, để vậy thì Vite không build bản production.
  const env = { ...process.env };
  delete env['NODE_ENV'];
  delete env['VITE_E2E_HOOKS'];
  for (const variant of VARIANTS) {
    execFileSync(
      process.execPath,
      [
        join(ROOT, 'node_modules/vite/bin/vite.js'),
        ...['build', '--config', 'tests/pwa/vite.variant.config.ts'],
        ...['--outDir', join(builds, variant), '--emptyOutDir', '--logLevel', 'warn'],
      ],
      { cwd: ROOT, env: { ...env, PWA_VARIANT: variant }, stdio: ['ignore', 'ignore', 'inherit'] },
    );
  }
  process.env['PWA_BUILDS'] = builds;
  return () => rmSync(builds, { recursive: true, force: true });
}
