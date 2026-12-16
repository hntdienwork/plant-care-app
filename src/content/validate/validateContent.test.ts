import { describe, expect, it } from 'vitest';
import realWhitelist from '../whitelist/source-whitelist.json';
import { whitelistWithGovWide } from '../__fixtures__/whitelistFixtures.ts';

// Fixture dùng whitelist thật + mục gov.vn giả lập (whitelist thật không có gov.vn).
const whitelist = whitelistWithGovWide(realWhitelist);
import { ALL_FAIL_FIXTURES, PASS_FIXTURES, type Fixture } from '../__fixtures__/fixtures.ts';
import {
  FIXTURE_SLUG,
  FIXTURE_TODAY,
  VALID_BUNDLE_BLOCKS,
  validBundle,
} from '../__fixtures__/validBundle.ts';
import { formatError, formatErrors, formatPath } from './errors.ts';
import { validateContent } from './validateContent.ts';

const ctx = { today: FIXTURE_TODAY };
const run = (bundle: unknown) => validateContent(bundle, whitelist, ctx);

describe('validateContent: đối chứng', () => {
  it('validBundle() hợp lệ và trả stats đúng', () => {
    const result = run(validBundle());
    expect(result).toEqual({
      ok: true,
      stats: { plants: 1, sources: 4, blocks: VALID_BUNDLE_BLOCKS, contentVersion: 1 },
    });
  });

  it('validBundle() trả bản sao mới mỗi lần gọi', () => {
    const a = validBundle();
    a.plants[0]!.name = 'đã sửa';
    expect(validBundle().plants[0]!.name).not.toBe('đã sửa');
  });

  it('dữ liệu hỏng kiểu "không phải object" vẫn trả lỗi có cấu trúc, không ném', () => {
    for (const input of [null, 42, 'x', [], undefined]) {
      const result = run(input);
      expect(result.ok).toBe(false);
    }
  });
});

describe('AC-T3a-3: fixture PASS', () => {
  it.each(PASS_FIXTURES.map((f) => [f.id, f] as const))('%s hợp lệ', (_id, fixture) => {
    const result = run(fixture.build());
    if (!result.ok) throw new Error(formatErrors(result.errors).join('\n'));
    expect(result.ok).toBe(true);
  });

  it('P1 đủ 12 loại khối: 1 cây, 4 nguồn, 19 khối', () => {
    const result = run(PASS_FIXTURES[0]!.build());
    expect(result).toMatchObject({ ok: true, stats: { plants: 1, sources: 4, blocks: 19 } });
  });

  it('P2 (tối thiểu) đếm ít khối hơn: bỏ soil, fertilizer, supplies, commonMistakes', () => {
    const result = run(PASS_FIXTURES.find((f) => f.id === 'P2')!.build());
    expect(result).toMatchObject({ ok: true, stats: { blocks: 15 } });
  });

  it('P10 (rỗng) trả stats 0 cây, 0 nguồn', () => {
    const result = run(PASS_FIXTURES.find((f) => f.id === 'P10')!.build());
    expect(result).toEqual({
      ok: true,
      stats: { plants: 0, sources: 0, blocks: 0, contentVersion: 1 },
    });
  });

  it('P11 (hai cây chung nguồn) đếm 2 cây, 4 nguồn, 38 khối', () => {
    const result = run(PASS_FIXTURES.find((f) => f.id === 'P11')!.build());
    expect(result).toMatchObject({ ok: true, stats: { plants: 2, sources: 4, blocks: 38 } });
  });

  it('whitelist thật từ chối nguồn sonnmt.hanoi.gov.vn (gov.vn không nằm trong whitelist)', () => {
    const result = validateContent(validBundle(), realWhitelist, ctx);
    if (result.ok) throw new Error('phải lỗi');
    expect(result.errors.map((e) => e.code)).toEqual(['DOMAIN_NOT_WHITELISTED']);
  });

  it('P7 dùng nguồn gov.vn có agricultureUnit', () => {
    const bundle = validBundle();
    const gov = bundle.sources.find((s) => new URL(s.url).hostname.endsWith('.gov.vn'));
    expect(gov?.agricultureUnit).toBeTruthy();
  });

  it('P12 dùng license CC-BY-4.0 kèm attributionSourceId', () => {
    const { illustration } = validBundle().plants[0]!;
    expect(illustration.license).toBe('CC-BY-4.0');
    expect(illustration.attributionSourceId).toBeTruthy();
  });

  it('P5 đồng thuận: một value có 2 id nguồn', () => {
    const { values } = validBundle().plants[0]!.water.frequency!;
    expect(values).toHaveLength(1);
    expect(values[0]!.sources).toHaveLength(2);
  });
});

describe('AC-T3a-2: fixture FAIL (mỗi fixture một test riêng)', () => {
  it('có đủ số fixture theo mục 12', () => {
    const count = (prefix: RegExp) => ALL_FAIL_FIXTURES.filter((f) => prefix.test(f.id)).length;
    expect(count(/^a-/)).toBe(24);
    expect(count(/^[bcde]\d+$/)).toBe(9 + 4 + 6 + 15);
    expect(count(/^f\d+$/)).toBe(7);
    expect(count(/^g\d+$/)).toBe(12);
    expect(count(/^(M\d+-|h\d+)/)).toBe(18);
    expect(count(/^x\d+/)).toBe(35);
  });

  it('id fixture không trùng nhau', () => {
    const ids = ALL_FAIL_FIXTURES.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(ALL_FAIL_FIXTURES.map((f) => [`${f.id} ${f.description}`, f] as [string, Fixture]))(
    '%s',
    (_name, fixture) => {
      const result = run(fixture.build());
      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect([...new Set(result.errors.map((e) => e.code))].sort()).toEqual(
        [...fixture.expectedCodes].sort(),
      );
      if (fixture.expectedPath !== undefined) {
        const first = result.errors[0]!;
        expect(formatPath(first.path)).toBe(fixture.expectedPath);
        if (first.plant !== undefined) expect(formatError(first)).toContain(`cây=${FIXTURE_SLUG}`);
      }
    },
  );
});

describe('nhóm (e): bao đủ các ca giả mạo ở bảng mục 8', () => {
  it('fixture (e) gồm fao.org.evil.com, evilfao.org, fao.org@evil.com, Cyrillic, dấu chấm cuối', () => {
    const urls = ALL_FAIL_FIXTURES.filter((f) => /^e\d+$/.test(f.id)).map(
      (f) => (f.build() as { sources: { url: string }[] }).sources[0]!.url,
    );
    for (const url of [
      'https://fao.org.evil.com/x',
      'https://evilfao.org/x',
      'https://fao.org@evil.com/x',
      'https://f\u0430o.org/x',
      'https://www.fao.org./x',
    ]) {
      expect(urls).toContain(url);
    }
  });
});

describe('thông báo lỗi (mục 9.1)', () => {
  it('có dạng cố định: cây, khối, trường', () => {
    const bundle = validBundle() as unknown as {
      plants: { stages: { steps: { sources: string[] }[] }[] }[];
    };
    bundle.plants[0]!.stages[0]!.steps[1]!.sources = ['fao-xyz'];
    const result = run(bundle);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const lines = formatErrors(result.errors);
    expect(lines).toContain(
      `[nội dung] SOURCE_REF_MISSING | cây=${FIXTURE_SLUG} | khối=stages[gieo-hat].steps[1] | trường=sources[0] | id nguồn "fao-xyz" không có trong sources.json`,
    );
  });

  it('lỗi ở nguồn dùng dạng nguồn=<id>', () => {
    const bundle = validBundle();
    bundle.sources[0]!.url = 'http://www.fao.org/x';
    const result = run(bundle);
    if (result.ok) throw new Error('phải lỗi');
    expect(formatError(result.errors[0]!)).toMatch(
      /^\[nội dung\] URL_NOT_HTTPS \| nguồn=fao-gieo-hat \| trường=url \| /,
    );
  });

  it('liệt kê TOÀN BỘ lỗi, kể cả ở hai cây khác nhau', () => {
    const bundle = validBundle();
    const second = structuredClone(bundle.plants[0]!);
    second.slug = 'cay-thu-hai';
    delete (second.overview as { sources?: string[] }).sources;
    delete (bundle.plants[0]!.light as { sources?: string[] }).sources;
    bundle.plants.push(second);
    const result = run(bundle);
    if (result.ok) throw new Error('phải lỗi');
    const text = formatErrors(result.errors).join('\n');
    expect(text).toContain(`cây=${FIXTURE_SLUG} | khối=light | trường=sources`);
    expect(text).toContain('cây=cay-thu-hai | khối=overview | trường=sources');
  });

  it('kết quả xác định: gọi hai lần cho cùng danh sách lỗi', () => {
    const build = ALL_FAIL_FIXTURES.find((f) => f.id === 'f5')!.build;
    expect(run(build())).toEqual(run(build()));
  });

  it('pha 1 lỗi thì không chạy pha 2 (không lỗi dây chuyền)', () => {
    const bundle = validBundle();
    (bundle.plants[0]!.stages[0] as Record<string, unknown>).extra = 1;
    bundle.sources.push({ ...bundle.sources[0]!, id: 'moi-co-nhi' });
    const result = run(bundle);
    if (result.ok) throw new Error('phải lỗi');
    expect(result.errors.map((e) => e.code)).toEqual(['SCHEMA_INVALID']);
  });
});

describe('whitelist hỏng chặn việc kiểm nội dung (pha 0)', () => {
  it('trả lỗi WL_* và không kiểm nội dung', () => {
    const result = validateContent(
      validBundle(),
      { schemaVersion: 1, updatedAt: '2026-12-01', entries: [{ domain: 'edu' }] },
      ctx,
    );
    if (result.ok) throw new Error('phải lỗi');
    expect(result.errors.every((e) => e.code.startsWith('WL_'))).toBe(true);
  });
});
