import { describe, expect, it } from 'vitest';
import { NAV_ITEMS } from './nav-items';

describe('NAV_ITEMS', () => {
  it('có đúng 4 mục theo thứ tự Hôm nay / Cây của tôi / Thư viện / Cài đặt', () => {
    expect(NAV_ITEMS.map(({ to, label }) => [to, label])).toEqual([
      ['/today', 'Hôm nay'],
      ['/my-plants', 'Cây của tôi'],
      ['/library', 'Thư viện'],
      ['/settings', 'Cài đặt'],
    ]);
  });

  it('mỗi mục đều có icon', () => {
    for (const item of NAV_ITEMS) {
      expect(item.icon).toBeTypeOf('function');
    }
  });
});
