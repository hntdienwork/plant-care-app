import type { WhitelistEntry } from '../schema/whitelist.ts';
import type { ContentErrorCode } from './errors.ts';

/**
 * Mục 8: khớp domain chống giả mạo. `hostname` đã được trình phân tích WHATWG chuẩn hoá
 * (chữ thường, punycode). Khớp theo RANH GIỚI NHÃN, không dùng includes/startsWith/endsWith(d).
 * Nhiều mục cùng khớp thì chọn mục có `domain` dài nhất.
 */
export function hostMatchesDomain(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

export function matchWhitelist(
  hostname: string,
  entries: readonly WhitelistEntry[],
): WhitelistEntry | undefined {
  let best: WhitelistEntry | undefined;
  for (const entry of entries) {
    if (!hostMatchesDomain(hostname, entry.domain)) continue;
    if (best === undefined || entry.domain.length > best.domain.length) best = entry;
  }
  return best;
}

export type UrlCheckCode = Extract<
  ContentErrorCode,
  | 'URL_INVALID_CHARS'
  | 'URL_NOT_ABSOLUTE'
  | 'URL_NOT_HTTPS'
  | 'URL_HAS_CREDENTIALS'
  | 'URL_BAD_PORT'
  | 'DOMAIN_NOT_WHITELISTED'
  | 'TIER_MISMATCH'
  | 'GOV_UNIT_MISSING'
>;

export type UrlCheckResult =
  | { ok: true; entry: WhitelistEntry; href: string; hostname: string }
  | { ok: false; code: UrlCheckCode; message: string };

export interface UrlCheckInput {
  url: string;
  tier: number;
  agricultureUnit?: string | undefined;
}

// eslint-disable-next-line no-control-regex
const BAD_CHARS = /[\s\u0000-\u001f\u007f\\<>"]/;
const SCHEME = /^([A-Za-z][A-Za-z0-9+.-]*):\/\//;

/** Kiểm URL theo đúng thứ tự 9 bước của mục 8, dừng ở lỗi đầu tiên. Không truy cập mạng. */
export function checkSourceUrl(
  input: UrlCheckInput,
  entries: readonly WhitelistEntry[],
): UrlCheckResult {
  const { url } = input;
  const fail = (code: UrlCheckCode, message: string): UrlCheckResult => ({
    ok: false,
    code,
    message,
  });

  if (BAD_CHARS.test(url)) {
    return fail(
      'URL_INVALID_CHARS',
      'URL chứa khoảng trắng, ký tự điều khiển, dấu \\, <, > hoặc "',
    );
  }
  const scheme = SCHEME.exec(url);
  if (!scheme) {
    return fail('URL_NOT_ABSOLUTE', 'URL phải tuyệt đối, dạng <scheme>://<host>/...');
  }
  if (scheme[1] !== 'https') {
    return fail('URL_NOT_HTTPS', `URL phải dùng https:// (chữ thường), đang là "${scheme[1]}://"`);
  }
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return fail('URL_NOT_ABSOLUTE', 'URL không phân tích được');
  }
  if (parsed.username !== '' || parsed.password !== '') {
    return fail('URL_HAS_CREDENTIALS', 'URL không được chứa user/mật khẩu (kiểu https://a@b/)');
  }
  if (parsed.port !== '') {
    return fail('URL_BAD_PORT', `URL không được chỉ định cổng (đang là :${parsed.port})`);
  }
  const entry = matchWhitelist(parsed.hostname, entries);
  if (!entry) {
    return fail(
      'DOMAIN_NOT_WHITELISTED',
      `domain "${parsed.hostname}" không có trong whitelist (trùng hoặc là subdomain của một mục)`,
    );
  }
  if (input.tier !== entry.tier) {
    return fail(
      'TIER_MISMATCH',
      `tier=${input.tier} nhưng mục whitelist "${entry.domain}" có tier=${entry.tier}`,
    );
  }
  if (entry.scope === 'gov-wide' && (input.agricultureUnit ?? '').trim() === '') {
    return fail(
      'GOV_UNIT_MISSING',
      `nguồn thuộc "${entry.domain}" phải có agricultureUnit (đơn vị nông nghiệp ban hành)`,
    );
  }
  return { ok: true, entry, href: parsed.href, hostname: parsed.hostname };
}
