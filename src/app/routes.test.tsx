import { act, cleanup, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { APP_NAME } from '../lib/app-info';
import { routes } from './routes';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

function heading() {
  return screen.getByRole('heading', { level: 1 });
}

function nav() {
  return screen.getByRole('navigation', { name: 'Điều hướng chính' });
}

afterEach(() => {
  cleanup();
});

describe('routes', () => {
  it('chuyển hướng "/" sang "/today"', () => {
    const router = renderAt('/');
    expect(router.state.location.pathname).toBe('/today');
    expect(heading().textContent).toBe('Hôm nay');
  });

  it.each([
    ['/today', 'Hôm nay'],
    ['/my-plants', 'Cây của tôi'],
    ['/library', 'Thư viện cây'],
    ['/settings', 'Cài đặt'],
  ])('trang %s có tiêu đề "%s" và document.title tiếng Việt', (path, title) => {
    renderAt(path);
    expect(heading().textContent).toBe(title);
    expect(screen.getByText('Tính năng đang được xây dựng.')).toBeTruthy();
    expect(document.title).toBe(`${title} - ${APP_NAME}`);
  });

  it('chi tiết cây của tôi hiển thị id từ URL', () => {
    renderAt('/my-plants/abc');
    expect(screen.getByTestId('plant-id').textContent).toBe('abc');
  });

  it('chi tiết cây thư viện chấp nhận mọi slug và làm mục "Thư viện" active', () => {
    renderAt('/library/rau-muong');
    expect(screen.getByTestId('library-slug').textContent).toBe('rau-muong');
    const active = within(nav()).getByRole('link', { current: 'page' });
    expect(active.textContent).toBe('Thư viện');
  });

  it.each(['/khong-ton-tai', '/abc/xyz', '/today/abc', '/my-plants/a/b'])(
    'URL %s hiện trang 404 của app, vẫn có bottom nav',
    async (path) => {
      const router = renderAt(path);
      expect(heading().textContent).toBe('Không tìm thấy trang');
      expect(document.title).toBe(`Không tìm thấy trang - ${APP_NAME}`);
      expect(within(nav()).getAllByRole('link')).toHaveLength(4);

      const backLink = screen.getByRole('link', { name: 'Về trang Hôm nay' });
      await act(async () => {
        backLink.click();
      });
      expect(router.state.location.pathname).toBe('/today');
    },
  );
});
