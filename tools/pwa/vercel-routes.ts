/**
 * Đọc `rewrites` và `headers` của vercel.json cho test và cho server của bộ test PWA. Chỉ hỗ trợ mẫu đang dùng:
 * một nhóm regex sau dấu "/", vd "/((?!assets/).*)". Mẫu khác thì báo lỗi thay vì đoán.
 */
export interface VercelRoutes {
  rewrites: { source: string; destination: string }[];
  headers: { source: string; headers: { key: string; value: string }[] }[];
}

export function matchesSource(source: string, path: string): boolean {
  if (!/^\/\(.*\)$/.test(source) || /\/:/.test(source)) {
    throw new Error(`Chưa hỗ trợ mẫu ${source}`);
  }
  return new RegExp(`^${source}$`).test(path);
}

/** Đích của rewrite đầu tiên khớp, hoặc null (Vercel trả 404 khi cũng không có file). */
export function rewriteFor(config: VercelRoutes, path: string): string | null {
  return config.rewrites.find(({ source }) => matchesSource(source, path))?.destination ?? null;
}

/** Mọi nhóm header khớp với đường dẫn. */
export function headerRulesFor(config: VercelRoutes, path: string) {
  return config.headers.filter(({ source }) => matchesSource(source, path));
}
