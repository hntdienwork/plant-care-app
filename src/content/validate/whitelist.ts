import { isRealLocalDate } from '../schema/primitives.ts';
import type { SourceWhitelist, WhitelistEntry } from '../schema/whitelist.ts';
import type { ContentError, ContentErrorCode } from './errors.ts';
import { hostMatchesDomain } from './urls.ts';

/** Mục 7.1: suffix chung bị từ chối (gov.vn được plan cho phép nên không nằm trong danh sách). */
export const GENERIC_SUFFIXES: readonly string[] = [
  'edu.vn',
  'com.vn',
  'org.vn',
  'net.vn',
  'ac.vn',
  'vn',
  'com',
  'org',
  'net',
  'edu',
  'gov',
  'uk',
  'co.uk',
  'org.uk',
  'ac.uk',
  'gov.uk',
];

const ENTRY_KEYS = [
  'domain',
  'organization',
  'tier',
  'scope',
  'reason',
  'verification',
  'evidenceUrl',
  'verifiedAt',
] as const;
const FILE_KEYS = ['schemaVersion', 'updatedAt', 'entries'];
const DOMAIN_LABEL = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

export type WhitelistValidation =
  { ok: true; whitelist: SourceWhitelist } | { ok: false; errors: ContentError[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Pha 0: kiểm file whitelist. `today` là ngày VN dạng YYYY-MM-DD (không đọc đồng hồ). */
export function validateWhitelist(raw: unknown, today: string): WhitelistValidation {
  const errors: ContentError[] = [];
  const add = (
    code: ContentErrorCode,
    domain: string | undefined,
    field: string,
    message: string,
  ): void => {
    errors.push({
      code,
      ...(domain !== undefined ? { domain } : {}),
      path: [field],
      blockPath: '(whitelist)',
      field,
      message,
    });
  };

  if (!isRecord(raw)) {
    add('WL_SCHEMA_INVALID', undefined, '(file)', 'file whitelist phải là một object');
    return { ok: false, errors };
  }
  for (const key of Object.keys(raw)) {
    if (!FILE_KEYS.includes(key)) add('WL_SCHEMA_INVALID', undefined, key, 'key lạ ở cấp file');
  }
  if (raw.schemaVersion !== 1) add('WL_SCHEMA_INVALID', undefined, 'schemaVersion', 'phải bằng 1');
  if (typeof raw.updatedAt !== 'string' || !isRealLocalDate(raw.updatedAt)) {
    add('WL_SCHEMA_INVALID', undefined, 'updatedAt', 'phải là ngày YYYY-MM-DD có thật');
  }
  const entries = raw.entries;
  if (!Array.isArray(entries)) {
    add('WL_SCHEMA_INVALID', undefined, 'entries', 'phải là mảng');
    return { ok: false, errors };
  }

  const seen = new Map<string, WhitelistEntry>();
  entries.forEach((item: unknown, index) => {
    const label = `entries[${index}]`;
    if (!isRecord(item)) {
      add('WL_SCHEMA_INVALID', undefined, label, 'mục whitelist phải là object');
      return;
    }
    const domain = typeof item.domain === 'string' ? item.domain : undefined;
    const id = domain ?? label;
    for (const key of Object.keys(item)) {
      if (!(ENTRY_KEYS as readonly string[]).includes(key)) {
        add('WL_SCHEMA_INVALID', id, key, 'key lạ trong mục whitelist');
      }
    }

    // domain
    let domainOk = true;
    if (item.domain === undefined || (domain !== undefined && domain.trim() === '')) {
      add('WL_FIELD_MISSING', id, 'domain', 'thiếu domain');
    } else if (domain === undefined) {
      add('WL_DOMAIN_INVALID', id, 'domain', 'domain phải là chuỗi');
    } else {
      checkDomain(domain, (code, message) => {
        domainOk = false;
        add(code, id, 'domain', message);
      });
    }

    // trường chữ bắt buộc
    for (const field of ['organization', 'reason', 'verification'] as const) {
      const value = item[field];
      if (value === undefined || (typeof value === 'string' && value.trim() === '')) {
        add('WL_FIELD_MISSING', id, field, `thiếu ${field}`);
      } else if (typeof value !== 'string') {
        add('WL_SCHEMA_INVALID', id, field, `${field} phải là chuỗi`);
      } else if (field === 'verification' && value.trim().length < 20) {
        add('WL_FIELD_MISSING', id, field, 'verification phải >= 20 ký tự (ghi cách đã xác minh)');
      }
    }

    if (item.tier !== 1 && item.tier !== 2) {
      add('WL_SCHEMA_INVALID', id, 'tier', 'tier phải là 1 hoặc 2');
    }

    // scope
    const scope = item.scope ?? 'organization';
    if (scope !== 'organization' && scope !== 'gov-wide') {
      add('WL_SCOPE_INVALID', id, 'scope', 'scope phải là "organization" hoặc "gov-wide"');
    } else if (scope === 'gov-wide' && domain !== 'gov.vn') {
      add('WL_SCOPE_INVALID', id, 'scope', '"gov-wide" chỉ được dùng cho domain gov.vn');
    }

    // evidenceUrl
    if (item.evidenceUrl === undefined || item.evidenceUrl === '') {
      add('WL_FIELD_MISSING', id, 'evidenceUrl', 'thiếu evidenceUrl');
    } else if (typeof item.evidenceUrl !== 'string') {
      add('WL_SCHEMA_INVALID', id, 'evidenceUrl', 'evidenceUrl phải là chuỗi');
    } else {
      let host: string | undefined;
      try {
        const url = new URL(item.evidenceUrl);
        if (url.protocol === 'https:') host = url.hostname;
      } catch {
        host = undefined;
      }
      if (host === undefined) {
        add('WL_EVIDENCE_MISMATCH', id, 'evidenceUrl', 'evidenceUrl phải là URL https:// hợp lệ');
      } else if (domain !== undefined && domainOk && !hostMatchesDomain(host, domain)) {
        add(
          'WL_EVIDENCE_MISMATCH',
          id,
          'evidenceUrl',
          `hostname "${host}" của evidenceUrl không thuộc domain "${domain}"`,
        );
      }
    }

    // verifiedAt
    if (typeof item.verifiedAt !== 'string' || !isRealLocalDate(item.verifiedAt)) {
      add('WL_SCHEMA_INVALID', id, 'verifiedAt', 'phải là ngày YYYY-MM-DD có thật');
    } else if (item.verifiedAt > today) {
      add('WL_SCHEMA_INVALID', id, 'verifiedAt', `không được ở tương lai (hôm nay ${today})`);
    }

    // trùng
    if (domain !== undefined) {
      if (seen.has(domain)) {
        add('WL_DOMAIN_DUPLICATE', id, 'domain', 'domain bị khai báo hai lần');
      } else {
        seen.set(domain, item as unknown as WhitelistEntry);
      }
    }
  });

  // Mục này là subdomain của mục kia với tier khác nhau: mơ hồ khi chọn mục khớp.
  for (const [a, entryA] of seen) {
    for (const [b, entryB] of seen) {
      if (a !== b && a.endsWith(`.${b}`) && entryA.tier !== entryB.tier) {
        add('WL_DOMAIN_DUPLICATE', a, 'tier', `"${a}" là subdomain của "${b}" nhưng khác tier`);
      }
    }
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, whitelist: raw as unknown as SourceWhitelist };
}

function checkDomain(
  domain: string,
  report: (code: ContentErrorCode, message: string) => void,
): void {
  const labels = domain.split('.');
  if (domain.startsWith('*')) {
    report('WL_DOMAIN_TOO_GENERIC', 'không được dùng ký tự đại diện (*.xxx)');
    return;
  }
  if (GENERIC_SUFFIXES.includes(domain)) {
    report('WL_DOMAIN_TOO_GENERIC', `"${domain}" là suffix chung, không phải một tổ chức cụ thể`);
    return;
  }
  if (domain.endsWith('.edu') && labels.length < 3) {
    report(
      'WL_DOMAIN_TOO_GENERIC',
      `"${domain}" là domain .edu chung chung, phải là subdomain cụ thể (>= 3 nhãn)`,
    );
    return;
  }
  if (labels.length < 2 || !labels.every((label) => DOMAIN_LABEL.test(label))) {
    report(
      'WL_DOMAIN_INVALID',
      'domain phải gồm >= 2 nhãn [a-z0-9-] chữ thường, không scheme/đường dẫn/cổng/dấu chấm đầu cuối/khoảng trắng',
    );
  }
}
