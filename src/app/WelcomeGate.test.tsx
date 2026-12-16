import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createInMemoryRepositories,
  DataError,
  RepositoriesProvider,
  type DataRepositories,
} from '../data';
import { WelcomeGate } from './WelcomeGate';

afterEach(() => {
  cleanup();
});

function renderGate(repos: DataRepositories) {
  render(
    <RepositoriesProvider repositories={repos}>
      <WelcomeGate>
        <p data-testid="page">Nội dung trang</p>
      </WelcomeGate>
    </RepositoriesProvider>,
  );
}

describe('AC-T5-1c: màn chào mừng (F12)', () => {
  it('welcomeSeenAt = null: hiện màn chào mừng thay cho trang; bấm Bắt đầu thì ghi welcomeSeenAt rồi hiện trang', async () => {
    const repos = createInMemoryRepositories();
    renderGate(repos);
    // Trong lúc đọc Settings: màn tải, không hiện nội dung trang (FR-9).
    expect(screen.getByRole('status').textContent).toBe('Đang tải dữ liệu...');
    expect(screen.queryByTestId('page')).toBeNull();

    const h1 = await screen.findByRole('heading', { level: 1 });
    expect(h1.textContent).toContain('Vườn Nhà');
    expect(screen.getByText(/Dữ liệu chỉ lưu trên thiết bị này/)).toBeTruthy();
    expect(screen.getByText(/Hãy sao lưu định kỳ trong Cài đặt/)).toBeTruthy();
    expect(screen.queryByTestId('page')).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
    await waitFor(() => expect(document.title).toBe('Chào mừng - Vườn Nhà'));

    await act(async () => {
      screen.getByRole('button', { name: 'Bắt đầu' }).click();
    });
    expect(await screen.findByTestId('page')).toBeTruthy();
    expect((await repos.settings.get()).welcomeSeenAt).not.toBeNull();
  });

  it('welcomeSeenAt khác null: hiện trang, không có màn chào mừng', async () => {
    const repos = createInMemoryRepositories();
    await repos.settings.update({ welcomeSeenAt: '2026-12-01T00:00:00.000Z' });
    renderGate(repos);
    expect(await screen.findByTestId('page')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Bắt đầu' })).toBeNull();
  });

  it('ghi Settings lỗi: hiện lỗi tiếng Việt, nút Bắt đầu vẫn bấm được, không crash; bấm lại thì vào được', async () => {
    const repos = createInMemoryRepositories();
    const update = vi
      .spyOn(repos.settings, 'update')
      .mockRejectedValueOnce(new DataError('QUOTA_EXCEEDED', 'x'));
    renderGate(repos);
    const button = await screen.findByRole('button', { name: 'Bắt đầu' });
    await act(async () => {
      button.click();
    });
    expect(screen.getByRole('alert').textContent).toMatch(/Không lưu được/);
    const again = screen.getByRole('button', { name: 'Bắt đầu' }) as HTMLButtonElement;
    expect(again.disabled).toBe(false);
    expect(screen.queryByTestId('page')).toBeNull();

    await act(async () => {
      again.click();
    });
    expect(await screen.findByTestId('page')).toBeTruthy();
    expect(update).toHaveBeenCalledTimes(2);
  });
});
