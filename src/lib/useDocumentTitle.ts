import { useEffect } from 'react';
import { formatDocumentTitle } from './document-title';

/** Đặt `document.title` theo trang hiện tại. */
export function useDocumentTitle(pageTitle: string): void {
  useEffect(() => {
    document.title = formatDocumentTitle(pageTitle);
  }, [pageTitle]);
}
