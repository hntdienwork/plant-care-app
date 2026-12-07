import type { ReactNode } from 'react';
import { useDocumentTitle } from '../lib/useDocumentTitle';

interface PagePlaceholderProps {
  /** Tiêu đề trang (h1), đồng thời dùng cho document.title. */
  title: string;
  /** Nội dung phụ (vd mã cây lấy từ URL). */
  children?: ReactNode;
}

/** Trang giữ chỗ cho tính năng chưa làm. */
export function PagePlaceholder({ title, children }: PagePlaceholderProps) {
  useDocumentTitle(title);

  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-2 text-slate-700">Tính năng đang được xây dựng.</p>
      {children}
    </section>
  );
}
