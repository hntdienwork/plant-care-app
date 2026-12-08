import { describe, expect, it } from 'vitest';
import realWhitelist from '../whitelist/source-whitelist.json';
import { whitelistWithGovWide } from '../__fixtures__/whitelistFixtures.ts';
import type { WhitelistEntry } from '../schema/whitelist.ts';
import { checkSourceUrl, hostMatchesDomain, matchWhitelist } from './urls.ts';

// Whitelist thật + mục gov.vn gov-wide giả lập (whitelist thật không có gov.vn).
const entries = whitelistWithGovWide(realWhitelist).entries as WhitelistEntry[];
const check = (url: string, tier = 2, agricultureUnit?: string) =>
  checkSourceUrl({ url, tier, agricultureUnit }, entries);

/** [URL, mã lỗi kỳ vọng hoặc 'ok', ghi chú]. Tier 2 cho các domain tier 2. */
const CASES: [string, string, string][] = [
  ['https://www.fao.org/x', 'ok', 'subdomain www'],
  ['https://openknowledge.fao.org/x', 'ok', 'subdomain khác'],
  ['https://FAO.ORG/x', 'ok', 'chữ hoa được chuẩn hoá'],
  ['https://fao.org/', 'ok', 'trùng domain'],
  ['https://www.fao.org:443/x', 'ok', 'cổng mặc định 443 bị bỏ'],
  ['https://www.rhs.org.uk/x', 'ok', 'rhs.org.uk'],
  ['https://extension.umn.edu/x', 'ok', 'extension cụ thể'],
  ['https://edis.ifas.ufl.edu/x', 'ok', 'subdomain của ifas.ufl.edu'],
  ['https://fao.org.evil.com/x', 'DOMAIN_NOT_WHITELISTED', 'domain giả đứng sau'],
  ['https://evilfao.org/x', 'DOMAIN_NOT_WHITELISTED', 'không có ranh giới dấu chấm'],
  ['https://fao.org@evil.com/x', 'URL_HAS_CREDENTIALS', 'userinfo'],
  ['https://user:pw@www.fao.org/x', 'URL_HAS_CREDENTIALS', 'user:pass'],
  ['https://evil.com/?u=https://www.fao.org', 'DOMAIN_NOT_WHITELISTED', 'domain ở query'],
  ['https://evil.com/www.fao.org/x', 'DOMAIN_NOT_WHITELISTED', 'domain ở path'],
  ['https://fao.org./x', 'DOMAIN_NOT_WHITELISTED', 'dấu chấm cuối'],
  ['https://www.fao.org./x', 'DOMAIN_NOT_WHITELISTED', 'dấu chấm cuối (www)'],
  ['https://fаo.org/x', 'DOMAIN_NOT_WHITELISTED', 'homograph Cyrillic'],
  ['https://www.fao.org.vn/x', 'DOMAIN_NOT_WHITELISTED', 'domain khác'],
  ['https://evil.com\\.fao.org/x', 'URL_INVALID_CHARS', 'dấu \\'],
  ['https://www.fao.org:8443/x', 'URL_BAD_PORT', 'cổng lạ'],
  ['https://www.fao.org:80/x', 'URL_BAD_PORT', 'cổng 80 không phải mặc định của https'],
  ['https://evilgov.vn/', 'DOMAIN_NOT_WHITELISTED', 'giả mạo gov.vn'],
  ['https://gov.vn.evil.com/', 'DOMAIN_NOT_WHITELISTED', 'giả mạo gov.vn (đứng sau)'],
  ['https://www.umn.edu/', 'DOMAIN_NOT_WHITELISTED', 'cả trường'],
  ['https://ctu.edu.vn/', 'DOMAIN_NOT_WHITELISTED', 'cả trường CTU'],
  ['https://127.0.0.1/x', 'DOMAIN_NOT_WHITELISTED', 'IP'],
  ['https://[::1]/x', 'DOMAIN_NOT_WHITELISTED', 'IPv6'],
  ['/abc', 'URL_NOT_ABSOLUTE', 'đường dẫn tương đối'],
  ['www.x.com/abc', 'URL_NOT_ABSOLUTE', 'thiếu scheme'],
  ['www.fao.org/x', 'URL_NOT_ABSOLUTE', 'thiếu scheme, domain hợp lệ'],
  ['//www.fao.org/x', 'URL_NOT_ABSOLUTE', 'scheme-relative'],
  ['https:www.fao.org/x', 'URL_NOT_ABSOLUTE', 'thiếu //'],
  ['', 'URL_NOT_ABSOLUTE', 'rỗng'],
  ['javascript:alert(1)', 'URL_NOT_ABSOLUTE', 'javascript:'],
  ['x.com:8080/abc', 'URL_NOT_ABSOLUTE', 'host:port không scheme'],
  ['http://www.fao.org/x', 'URL_NOT_HTTPS', 'http'],
  ['HTTP://www.fao.org/x', 'URL_NOT_HTTPS', 'HTTP hoa'],
  ['HTTPS://www.fao.org/x', 'URL_NOT_HTTPS', 'HTTPS hoa'],
  ['ftp://www.fao.org/x', 'URL_NOT_HTTPS', 'ftp'],
  ['https://www.fao.org/x y', 'URL_INVALID_CHARS', 'khoảng trắng'],
  ['https://www.fao.org/x\ny', 'URL_INVALID_CHARS', 'ký tự điều khiển'],
  ['https://www.fao.org/<x>', 'URL_INVALID_CHARS', '< >'],
  ['https://en.wikipedia.org/wiki/Basil', 'DOMAIN_NOT_WHITELISTED', 'Wikipedia'],
  ['https://shopee.vn/x', 'DOMAIN_NOT_WHITELISTED', 'trang bán hàng'],
];

describe('checkSourceUrl: bảng ca mục 8', () => {
  it('có từ 30 ca trở lên', () => {
    expect(CASES.length).toBeGreaterThanOrEqual(30);
  });

  it.each(CASES)('%s -> %s (%s)', (url, expected) => {
    const result = check(url);
    if (expected === 'ok') expect(result.ok).toBe(true);
    else expect(result).toMatchObject({ ok: false, code: expected });
  });
});

describe('checkSourceUrl: thứ tự bước và tier/gov-wide', () => {
  it('http + domain sai: dừng ở bước https trước bước domain', () => {
    expect(check('http://example.com/x')).toMatchObject({ code: 'URL_NOT_HTTPS' });
  });

  it('credentials được báo trước domain không whitelist', () => {
    expect(check('https://a@example.com/x')).toMatchObject({ code: 'URL_HAS_CREDENTIALS' });
  });

  it('tier khác tier của mục khớp: TIER_MISMATCH', () => {
    expect(check('https://www.fao.org/x', 1)).toMatchObject({ code: 'TIER_MISMATCH' });
    expect(check('https://vaas.vn/x', 2)).toMatchObject({ code: 'TIER_MISMATCH' });
  });

  it('gov.vn bắt buộc agricultureUnit, không có thì GOV_UNIT_MISSING', () => {
    expect(check('https://sonnmt.hanoi.gov.vn/x', 1)).toMatchObject({ code: 'GOV_UNIT_MISSING' });
    expect(check('https://sonnmt.hanoi.gov.vn/x', 1, '   ')).toMatchObject({
      code: 'GOV_UNIT_MISSING',
    });
    expect(check('https://sonnmt.hanoi.gov.vn/x', 1, 'Sở NN&MT Hà Nội').ok).toBe(true);
  });

  it('mục không phải gov-wide không đòi agricultureUnit', () => {
    expect(check('https://mae.gov.vn/x', 1).ok).toBe(true);
    expect(check('https://vaas.vn/x', 1).ok).toBe(true);
  });

  it('trả href đã chuẩn hoá (dùng để phát hiện URL trùng)', () => {
    const result = check('https://FAO.ORG:443/x');
    expect(result).toMatchObject({ ok: true, href: 'https://fao.org/x', hostname: 'fao.org' });
  });
});

describe('matchWhitelist: ranh giới nhãn và mục dài nhất', () => {
  it('hostMatchesDomain theo ranh giới nhãn', () => {
    expect(hostMatchesDomain('fao.org', 'fao.org')).toBe(true);
    expect(hostMatchesDomain('www.fao.org', 'fao.org')).toBe(true);
    expect(hostMatchesDomain('evilfao.org', 'fao.org')).toBe(false);
    expect(hostMatchesDomain('fao.org.', 'fao.org')).toBe(false);
    expect(hostMatchesDomain('fao.org.evil.com', 'fao.org')).toBe(false);
  });

  it('nhiều mục cùng khớp thì chọn mục có domain dài nhất', () => {
    const list: WhitelistEntry[] = [
      { ...entries[0]!, domain: 'gov.vn', tier: 1, scope: 'gov-wide' },
      { ...entries[0]!, domain: 'mae.gov.vn', tier: 1, scope: 'organization' },
    ];
    expect(matchWhitelist('dwrm.mae.gov.vn', list)?.domain).toBe('mae.gov.vn');
    expect(matchWhitelist('sonnmt.hanoi.gov.vn', list)?.domain).toBe('gov.vn');
    // Thứ tự khai báo không đổi kết quả.
    expect(matchWhitelist('dwrm.mae.gov.vn', [...list].reverse())?.domain).toBe('mae.gov.vn');
  });

  it('whitelist thật không chứa gov.vn: sonnmt.hanoi.gov.vn bị từ chối', () => {
    const real = realWhitelist.entries as WhitelistEntry[];
    expect(matchWhitelist('sonnmt.hanoi.gov.vn', real)).toBeUndefined();
    expect(
      checkSourceUrl(
        { url: 'https://sonnmt.hanoi.gov.vn/x', tier: 1, agricultureUnit: 'Sở' },
        real,
      ),
    ).toMatchObject({
      code: 'DOMAIN_NOT_WHITELISTED',
    });
  });

  it('không khớp mục nào thì trả undefined', () => {
    expect(matchWhitelist('example.com', entries)).toBeUndefined();
  });

  it('mae.gov.vn khớp mục riêng (không phải gov-wide) nên không cần agricultureUnit', () => {
    expect(matchWhitelist('mae.gov.vn', entries)?.scope).toBe('organization');
  });
});
