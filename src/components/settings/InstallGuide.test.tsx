import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { InstallGuide } from './InstallGuide';

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(window, 'matchMedia');
  Reflect.deleteProperty(navigator, 'standalone');
});

describe('Hướng dẫn cài app (T8, mục 4.7)', () => {
  it('trên web: có Android, iPhone và lưu ý kho dữ liệu riêng', () => {
    render(<InstallGuide />);
    expect(screen.getByText(/^Android/)).toBeTruthy();
    expect(screen.getByText(/^iPhone/)).toBeTruthy();
    expect(
      screen.getByText(
        'Trên iPhone, app cài ra có kho dữ liệu riêng với Safari. Hãy sao lưu trước, rồi khôi phục trong app vừa cài.',
      ),
    ).toBeTruthy();
  });

  it.each([
    [
      'display-mode: standalone',
      () =>
        Object.defineProperty(window, 'matchMedia', {
          value: (query: string) => ({ matches: query === '(display-mode: standalone)' }),
          configurable: true,
        }),
    ],
    [
      'navigator.standalone (iPhone)',
      () => Object.defineProperty(navigator, 'standalone', { value: true, configurable: true }),
    ],
  ])('đang chạy trong app đã cài (%s): ẩn', (_label, install) => {
    install();
    const { container } = render(<InstallGuide />);
    expect(container.innerHTML).toBe('');
  });
});
