import { APP_NAME } from './app-info';

/** Tạo `document.title` dạng "<Tên trang> - <Tên app>". Không có tên trang thì chỉ dùng tên app. */
export function formatDocumentTitle(pageTitle?: string): string {
  const trimmed = pageTitle?.trim();
  return trimmed ? `${trimmed} - ${APP_NAME}` : APP_NAME;
}
