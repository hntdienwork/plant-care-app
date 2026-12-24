import { createContext, useContext } from 'react';
import type { Source } from '../../content/index.ts';

/** Số thứ tự nguồn (FR-21) của cây đang hiển thị, dùng cho dấu tham chiếu [n]. */
export interface SourceNumbering {
  /** Nguồn theo số thứ tự: phần tử i là nguồn số i + 1. */
  readonly ordered: readonly Source[];
  /** Số thứ tự (1..N) và Source theo id. */
  readonly byId: ReadonlyMap<string, { readonly n: number; readonly source: Source }>;
  /** Trang có mục "Nguồn tham khảo" (vd "/library/<slug>"). Bỏ trống khi dấu [n] nằm ngay trên trang đó. */
  readonly basePath?: string;
}

export const EMPTY_NUMBERING: SourceNumbering = { ordered: [], byId: new Map() };

export const SourceNumberingContext = createContext<SourceNumbering>(EMPTY_NUMBERING);

export function useSourceNumbering(): SourceNumbering {
  return useContext(SourceNumberingContext);
}

/** Id anchor của mục nguồn số n trong "Nguồn tham khảo". */
export function sourceAnchorId(n: number): string {
  return `nguon-${n}`;
}

/** Ghép danh sách id đã đánh số (FR-21) với bảng Source. Id không có trong bảng bị bỏ qua. */
export function buildNumbering(
  orderedIds: readonly string[],
  sourceMap: ReadonlyMap<string, Source>,
): SourceNumbering {
  const ordered: Source[] = [];
  const byId = new Map<string, { n: number; source: Source }>();
  for (const id of orderedIds) {
    const source = sourceMap.get(id);
    if (!source || byId.has(id)) continue;
    ordered.push(source);
    byId.set(id, { n: ordered.length, source });
  }
  return { ordered, byId };
}
