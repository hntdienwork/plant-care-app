import type { ComponentType, SVGProps } from 'react';
import { LibraryIcon, MyPlantsIcon, SettingsIcon, TodayIcon } from '../components/icons';

export interface NavItem {
  /** Đường dẫn gốc của mục. Trang con (vd /library/:slug) cũng làm mục này active. */
  to: string;
  /** Nhãn hiển thị tiếng Việt. */
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

/** 4 mục bottom nav, đúng thứ tự hiển thị. */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/today', label: 'Hôm nay', icon: TodayIcon },
  { to: '/my-plants', label: 'Cây của tôi', icon: MyPlantsIcon },
  { to: '/library', label: 'Thư viện', icon: LibraryIcon },
  { to: '/settings', label: 'Cài đặt', icon: SettingsIcon },
];
