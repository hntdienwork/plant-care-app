import { describe, expect, it } from 'vitest';
import { APP_NAME } from './app-info';
import { formatDocumentTitle } from './document-title';

describe('formatDocumentTitle', () => {
  it('ghép tên trang với tên app', () => {
    expect(formatDocumentTitle('Hôm nay')).toBe(`Hôm nay - ${APP_NAME}`);
  });

  it('chỉ dùng tên app khi không có tên trang', () => {
    expect(formatDocumentTitle()).toBe(APP_NAME);
    expect(formatDocumentTitle('   ')).toBe(APP_NAME);
  });
});
