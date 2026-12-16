import { describe, expect, it } from 'vitest';
import realWhitelist from '../whitelist/source-whitelist.json';
import {
  WHITELIST_FAIL_FIXTURES,
  validEntry,
  validWhitelist,
} from '../__fixtures__/whitelistFixtures.ts';
import { FIXTURE_TODAY, validBundle } from '../__fixtures__/validBundle.ts';
import { GENERIC_SUFFIXES, validateWhitelist } from './whitelist.ts';
import { hostMatchesDomain } from './urls.ts';

const run = (raw: unknown) => validateWhitelist(raw, FIXTURE_TODAY);

describe('fixture whitelist (mục 12.8)', () => {
  it('PASS: whitelist tối thiểu 2 mục hợp lệ', () => {
    expect(run(validWhitelist()).ok).toBe(true);
  });

  it('PASS: scope gov-wide chỉ cho gov.vn', () => {
    const wl = validWhitelist();
    wl.entries.push({
      ...validEntry('gov.vn', 1),
      scope: 'gov-wide',
      evidenceUrl: 'https://sonnmt.hanoi.gov.vn/x',
    });
    expect(run(wl).ok).toBe(true);
  });

  it.each(WHITELIST_FAIL_FIXTURES.map((f) => [`${f.id} ${f.description}`, f] as const))(
    '%s',
    (_name, fixture) => {
      const result = run(fixture.build());
      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect([...new Set(result.errors.map((e) => e.code))].sort()).toEqual(
        [...fixture.expectedCodes].sort(),
      );
    },
  );

  it('file không phải object / entries không phải mảng', () => {
    expect(run(null).ok).toBe(false);
    expect(run({ schemaVersion: 1, updatedAt: '2026-12-01', entries: 'x' }).ok).toBe(false);
    expect(run({ schemaVersion: 2, updatedAt: '2026-12-01', entries: [] }).ok).toBe(false);
  });
});

describe('AC-T3a-1: file whitelist thật', () => {
  const entries = realWhitelist.entries;

  it('qua bộ kiểm whitelist (pha 0)', () => {
    const result = run(realWhitelist);
    if (!result.ok)
      throw new Error(result.errors.map((e) => `${e.code} ${e.domain} ${e.field}`).join('\n'));
    expect(result.ok).toBe(true);
  });

  const SECTION_7_2 = [
    'mae.gov.vn',
    'khuyennongvn.gov.vn',
    'gov.vn',
    'vaas.vn',
    'favri.org.vn',
    'vnua.edu.vn',
    'hcmuaf.edu.vn',
    'huaf.edu.vn',
    'coa.ctu.edu.vn',
    // T3b: domain thứ 20, người dùng đã duyệt (quyết định 8).
    'khuyennong.danang.gov.vn',
    'fao.org',
    'rhs.org.uk',
    'worldveg.org',
    'extension.umn.edu',
    'extension.psu.edu',
    'extension.umd.edu',
    'extension.oregonstate.edu',
    'extension.illinois.edu',
    'ifas.ufl.edu',
    'ctahr.hawaii.edu',
    'agrilifeextension.tamu.edu',
  ];

  it('mọi domain thuộc danh sách mục 7.2 và không trùng nhau', () => {
    const domains = entries.map((e) => e.domain);
    for (const domain of domains) expect(SECTION_7_2, domain).toContain(domain);
    expect(new Set(domains).size).toBe(domains.length);
    expect(domains.length).toBeGreaterThan(0);
  });

  it('gov.vn (bare) KHÔNG có trong whitelist: quá rộng, chưa có bằng chứng xác minh', () => {
    expect(entries.map((e) => e.domain)).not.toContain('gov.vn');
  });

  it('mỗi mục có đủ trường, tier 1 hoặc 2, verification >= 20 ký tự', () => {
    for (const entry of entries) {
      for (const field of [
        'domain',
        'organization',
        'reason',
        'verification',
        'evidenceUrl',
        'verifiedAt',
      ] as const) {
        expect(entry[field].trim().length, `${entry.domain}.${field}`).toBeGreaterThan(0);
      }
      expect([1, 2]).toContain(entry.tier);
      expect(entry.verification.length).toBeGreaterThanOrEqual(20);
    }
  });

  it('evidenceUrl là https và hostname thuộc chính domain của mục', () => {
    for (const entry of entries) {
      const url = new URL(entry.evidenceUrl);
      expect(url.protocol, entry.domain).toBe('https:');
      expect(hostMatchesDomain(url.hostname, entry.domain), entry.domain).toBe(true);
    }
  });

  it('không có mục *.edu chung chung; mục .edu có >= 3 nhãn; không suffix chung ngoài gov.vn', () => {
    for (const { domain } of entries) {
      expect(domain).not.toBe('edu');
      expect(domain.startsWith('*')).toBe(false);
      if (domain.endsWith('.edu')) expect(domain.split('.').length).toBeGreaterThanOrEqual(3);
      expect(GENERIC_SUFFIXES).not.toContain(domain);
    }
  });

  it('không có mục gov-wide nào (gov.vn đã bỏ); validator vẫn hỗ trợ scope gov-wide cho gov.vn', () => {
    expect(entries.filter((e) => e.scope === 'gov-wide')).toEqual([]);
  });

  it('mỗi mục ghi nguồn xác minh web-search; verifiedAt 2026-12-08 (T3a) hoặc 2026-12-16 (mục T3b)', () => {
    for (const entry of entries) {
      expect(entry.verification, entry.domain).toContain('web-search');
      const expected = entry.domain === 'khuyennong.danang.gov.vn' ? '2026-12-16' : '2026-12-08';
      expect(entry.verifiedAt, entry.domain).toBe(expected);
    }
  });

  it('không có domain thuộc mục 7.3 (đã cân nhắc nhưng không đưa vào)', () => {
    const banned = [
      'tuaf.edu.vn',
      'ctu.edu.vn',
      'avrdc.org',
      'vjol.info.vn',
      'agro.gov.vn',
      'ppd.gov.vn',
      'usda.gov',
      'nal.usda.gov',
      'wikipedia.org',
    ];
    for (const domain of banned) expect(entries.map((e) => e.domain)).not.toContain(domain);
  });

  it('mọi domain dùng trong fixture nội dung có trong whitelist thật (trừ gov.vn giả lập)', () => {
    const domains = entries.map((e) => e.domain);
    for (const source of validBundle().sources) {
      const host = new URL(source.url).hostname;
      if (host.endsWith('.gov.vn')) continue;
      expect(
        domains.some((d) => hostMatchesDomain(host, d)),
        host,
      ).toBe(true);
    }
  });
});
