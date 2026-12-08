/** CHỈ DÙNG TRONG TEST. Mục 12.8: mỗi fixture whitelist lỗi ra đúng mã WL_*. */
import type { Draft } from './validBundle.ts';

export function validEntry(domain: string, tier: 1 | 2 = 2): Draft {
  return {
    domain,
    organization: `Tổ chức mẫu của ${domain}`,
    tier,
    scope: 'organization',
    reason: 'Lý do mẫu cho kiểm thử.',
    verification: 'Đã xác minh mẫu bằng cách giả định cho kiểm thử.',
    evidenceUrl: `https://www.${domain}/about`,
    verifiedAt: '2026-12-01',
  };
}

/** Whitelist tối thiểu 2 mục hợp lệ (fixture PASS). */
export function validWhitelist(): Draft {
  return {
    schemaVersion: 1,
    updatedAt: '2026-12-01',
    entries: [validEntry('fao.org'), validEntry('vaas.vn', 1)],
  };
}

export interface WhitelistFixture {
  id: string;
  description: string;
  build: () => unknown;
  expectedCodes: string[];
}

function entryFail(
  id: string,
  description: string,
  code: string,
  change: (entry: Draft, list: Draft) => void,
): WhitelistFixture {
  return {
    id,
    description,
    expectedCodes: [code],
    build: () => {
      const wl = validWhitelist();
      change(wl.entries[0], wl);
      return wl;
    },
  };
}

const domainCase = (id: string, domain: string, code: string): WhitelistFixture =>
  entryFail(id, `domain = ${JSON.stringify(domain)}`, code, (e) => {
    e.domain = domain;
  });

export const WHITELIST_FAIL_FIXTURES: WhitelistFixture[] = [
  domainCase('w1', 'edu', 'WL_DOMAIN_TOO_GENERIC'),
  domainCase('w2', '*.edu', 'WL_DOMAIN_TOO_GENERIC'),
  domainCase('w3', 'umn.edu', 'WL_DOMAIN_TOO_GENERIC'),
  domainCase('w4', 'edu.vn', 'WL_DOMAIN_TOO_GENERIC'),
  domainCase('w5', 'com', 'WL_DOMAIN_TOO_GENERIC'),
  domainCase('w6', 'https://fao.org', 'WL_DOMAIN_INVALID'),
  domainCase('w7', 'fao.org/path', 'WL_DOMAIN_INVALID'),
  domainCase('w8', 'FAO.org', 'WL_DOMAIN_INVALID'),
  domainCase('w9', 'fao.org.', 'WL_DOMAIN_INVALID'),
  {
    id: 'w10',
    description: 'hai mục trùng domain',
    expectedCodes: ['WL_DOMAIN_DUPLICATE'],
    build: () => {
      const wl = validWhitelist();
      wl.entries.push(validEntry('fao.org'));
      return wl;
    },
  },
  entryFail('w11', 'tier: 3', 'WL_SCHEMA_INVALID', (e) => {
    e.tier = 3;
  }),
  entryFail('w12', 'thiếu organization', 'WL_FIELD_MISSING', (e) => {
    delete e.organization;
  }),
  entryFail('w13', 'thiếu verification', 'WL_FIELD_MISSING', (e) => {
    delete e.verification;
  }),
  entryFail('w14', 'thiếu reason', 'WL_FIELD_MISSING', (e) => {
    delete e.reason;
  }),
  entryFail('w15', 'verification ngắn hơn 20 ký tự', 'WL_FIELD_MISSING', (e) => {
    e.verification = 'ngắn quá';
  }),
  entryFail('w16', 'evidenceUrl khác domain', 'WL_EVIDENCE_MISMATCH', (e) => {
    e.evidenceUrl = 'https://www.example.com/about';
  }),
  entryFail('w17', 'evidenceUrl dùng http', 'WL_EVIDENCE_MISMATCH', (e) => {
    e.evidenceUrl = 'http://www.fao.org/about';
  }),
  entryFail('w18', 'evidenceUrl giả mạo fao.org.evil.com', 'WL_EVIDENCE_MISMATCH', (e) => {
    e.evidenceUrl = 'https://fao.org.evil.com/about';
  }),
  entryFail('w19', 'scope gov-wide cho domain khác gov.vn', 'WL_SCOPE_INVALID', (e) => {
    e.scope = 'gov-wide';
  }),
  entryFail('w20', 'verifiedAt ở tương lai', 'WL_SCHEMA_INVALID', (e) => {
    e.verifiedAt = '2026-12-09';
  }),
  entryFail('w21', 'thiếu evidenceUrl', 'WL_FIELD_MISSING', (e) => {
    delete e.evidenceUrl;
  }),
  entryFail('w22', 'key lạ trong mục', 'WL_SCHEMA_INVALID', (e) => {
    e.note = 'x';
  }),
  {
    id: 'w23',
    description: 'subdomain khác tier với mục cha',
    expectedCodes: ['WL_DOMAIN_DUPLICATE'],
    build: () => {
      const wl = validWhitelist();
      wl.entries.push(validEntry('www.fao.org', 1));
      return wl;
    },
  },
];

/**
 * Whitelist cho test fixture: whitelist thật + một mục `gov.vn` gov-wide GIẢ LẬP, để kiểm đường mã
 * `scope: "gov-wide"` / GOV_UNIT_MISSING. Whitelist thật hiện KHÔNG chứa `gov.vn` (đã bỏ vì quá rộng).
 */
export function whitelistWithGovWide(
  real: { entries: unknown[] } & Record<string, unknown>,
): Draft {
  return {
    ...real,
    entries: [
      ...real.entries,
      {
        ...validEntry('gov.vn', 1),
        scope: 'gov-wide',
        evidenceUrl: 'https://sonnmt.hanoi.gov.vn/fixture',
      },
    ],
  };
}
