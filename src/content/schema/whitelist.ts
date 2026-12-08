/** Mục 7.1: định dạng file whitelist. Kiểm tra bằng code thuần ở validate/whitelist.ts (mã WL_*). */
export interface WhitelistEntry {
  domain: string;
  organization: string;
  tier: 1 | 2;
  scope?: 'organization' | 'gov-wide';
  reason: string;
  verification: string;
  evidenceUrl: string;
  verifiedAt: string;
}

export interface SourceWhitelist {
  schemaVersion: 1;
  updatedAt: string;
  entries: WhitelistEntry[];
}
