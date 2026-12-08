import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { build } from 'vite';
import { validBundle } from '../../src/content/__fixtures__/validBundle.ts';
import { REAL_WHITELIST, TEST_TODAY, writeTempContent, type TempContent } from './testing.ts';
import { validateContentPlugin } from './vite-plugin-validate-content.ts';

let temp: TempContent | undefined;
afterEach(() => temp?.cleanup());

/** Chạy `build()` thật của Vite với plugin trỏ vào thư mục nội dung tạm. */
async function runBuild(dataDir: string, logs: string[] = []) {
  const entry = join(temp!.dir, 'entry.js');
  writeFileSync(entry, 'console.log("entry");');
  return build({
    configFile: false,
    root: temp!.dir,
    logLevel: 'silent',
    plugins: [
      validateContentPlugin({
        dataDir,
        whitelistPath: REAL_WHITELIST,
        today: () => TEST_TODAY,
        log: (line) => logs.push(line),
      }),
    ],
    build: { write: false, rollupOptions: { input: entry } },
  });
}

describe('plugin validate-content: build() thật của Vite', () => {
  it('thư mục hợp lệ: build thành công và in dòng "Hợp lệ"', async () => {
    temp = writeTempContent();
    const logs: string[] = [];
    await expect(runBuild(temp.dataDir, logs)).resolves.toBeDefined();
    expect(logs).toEqual(['[nội dung] Hợp lệ: 1 cây, 4 nguồn, 19 khối có nguồn, contentVersion 1']);
  });

  it('cây lỗi: build bị reject, thông báo chứa mã, cây, khối, trường', async () => {
    const bundle = validBundle();
    delete (bundle.plants[0]!.stages[0]!.steps[0] as { sources?: string[] }).sources;
    temp = writeTempContent(bundle);
    const failure = await runBuild(temp.dataDir).then(
      () => undefined,
      (error: Error) => error,
    );
    expect(failure).toBeInstanceOf(Error);
    expect(failure!.message).toContain('SOURCES_MISSING');
    expect(failure!.message).toContain('cây=cay-mau-kiem-thu');
    expect(failure!.message).toContain('khối=stages[gieo-hat].steps[0]');
    expect(failure!.message).toContain('trường=sources');
  });

  it('liệt kê TOÀN BỘ lỗi ở hai cây khác nhau', async () => {
    const bundle = validBundle();
    const second = structuredClone(bundle.plants[0]!);
    second.slug = 'cay-thu-hai';
    delete (second.light as { sources?: string[] }).sources;
    delete (bundle.plants[0]!.overview as { sources?: string[] }).sources;
    bundle.plants.push(second);
    temp = writeTempContent(bundle);
    const failure = await runBuild(temp.dataDir).catch((error: Error) => error);
    expect(failure).toBeInstanceOf(Error);
    const message = (failure as Error).message;
    expect(message).toContain('cây=cay-mau-kiem-thu | khối=overview');
    expect(message).toContain('cây=cay-thu-hai | khối=light');
  });

  it('JSON hỏng cú pháp: reject với FILE_PARSE_ERROR và tên file', async () => {
    temp = writeTempContent();
    mkdirSync(join(temp.dataDir, 'plants'), { recursive: true });
    writeFileSync(join(temp.dataDir, 'plants', 'hong.json'), '{ khong phai json');
    const failure = await runBuild(temp.dataDir).catch((error: Error) => error);
    expect(failure).toBeInstanceOf(Error);
    expect((failure as Error).message).toContain('FILE_PARSE_ERROR');
    expect((failure as Error).message).toContain('plants/hong.json');
  });

  it('plugin chỉ áp dụng khi build (K9)', () => {
    expect(validateContentPlugin().apply).toBe('build');
  });
});
