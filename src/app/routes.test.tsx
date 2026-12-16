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
    ['/settings', 'Cài đặt'],
  ])('trang %s có tiêu đề "%s" và document.title tiếng Việt', (path, title) => {
    renderAt(path);
    expect(heading().textContent).toBe(title);
    expect(screen.getByText('Tính năng đang được xây dựng.')).toBeTruthy();
    expect(document.title).toBe(`${title} - ${APP_NAME}`);
  });

  it('trang /library (T4) có tiêu đề "Thư viện cây" và document.title tiếng Việt', () => {
    renderAt('/library');
    expect(heading().textContent).toBe('Thư viện cây');
    expect(document.title).toBe(`Thư viện cây - ${APP_NAME}`);
    expect(screen.getAllByTestId('plant-card').length).toBeGreaterThan(0);
  });

  it('chi tiết cây của tôi hiển thị id từ URL', () => {
    renderAt('/my-plants/abc');
    expect(screen.getByTestId('plant-id').textContent).toBe('abc');
  });

  it('chi tiết cây thư viện (slug thật) làm mục "Thư viện" active', () => {
    renderAt('/library/rau-den');
    expect(heading().textContent).toBe('Rau dền');
    expect(document.title).toBe(`Rau dền - ${APP_NAME}`);
    const active = within(nav()).getByRole('link', { current: 'page' });
    expect(active.textContent).toBe('Thư viện');
  });

  // AC-25 (T4): slug không tồn tại, chưa phát hành hoặc sai hoa thường là 404 của app.
  it.each(['/library/rau-muong', '/library/khong-co', '/library/RAU-DEN'])(
    'URL %s hiện trang 404 của app, URL giữ nguyên, vẫn có bottom nav',
    async (path) => {
      const router = renderAt(path);
      expect(heading().textContent).toBe('Không tìm thấy trang');
      expect(document.title).toBe(`Không tìm thấy trang - ${APP_NAME}`);
      expect(router.state.location.pathname).toBe(path);
      expect(within(nav()).getAllByRole('link')).toHaveLength(4);
      expect(screen.getByRole('link', { name: 'Xem thư viện cây' }).getAttribute('href')).toBe(
        '/library',
      );
      const backLink = screen.getByRole('link', { name: 'Về trang Hôm nay' });
      await act(async () => {
        backLink.click();
      });
      expect(router.state.location.pathname).toBe('/today');
    },
  );

  // AC-26/AC-27 (T4): route /my-plants/new nhận cây đã chọn, không làm hỏng /my-plants/:plantId.
  it('/my-plants/new?species=hung-que hiện cây đã chọn, mục "Cây của tôi" active', () => {
    renderAt('/my-plants/new?species=hung-que');
    expect(heading().textContent).toBe('Trồng cây mới');
    expect(document.title).toBe(`Trồng cây mới - ${APP_NAME}`);
    expect(screen.getByText(/Cây đã chọn:/).textContent).toBe('Cây đã chọn: Húng quế');
    expect(screen.getByText('Form tạo cây đang được xây dựng.')).toBeTruthy();
    expect(
      screen
        .getByRole('link', { name: 'Quay lại trang của cây trong thư viện' })
        .getAttribute('href'),
    ).toBe('/library/hung-que');
    const active = within(nav()).getByRole('link', { current: 'page' });
    expect(active.textContent).toBe('Cây của tôi');
  });

  it.each([
    '/my-plants/new',
    '/my-plants/new?species=',
    '/my-plants/new?species=rau-muong',
    '/my-plants/new?species=RAU-DEN',
  ])('%s: chưa chọn cây, có link "Xem thư viện cây", không phải 404', (path) => {
    renderAt(path);
    expect(heading().textContent).toBe('Trồng cây mới');
    expect(screen.getByText('Chưa chọn cây hoặc cây không có trong thư viện.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Xem thư viện cây' }).getAttribute('href')).toBe(
      '/library',
    );
    expect(screen.queryByText('Không tìm thấy trang')).toBeNull();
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
