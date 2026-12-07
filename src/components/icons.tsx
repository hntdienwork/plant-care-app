import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

/** Thuộc tính chung: icon trang trí, ẩn với trình đọc màn hình (nhãn chữ đi kèm). */
function baseProps(props: IconProps): IconProps {
  return {
    xmlns: 'http://www.w3.org/2000/svg',
    viewBox: '0 0 24 24',
    width: 24,
    height: 24,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: false,
    ...props,
  };
}

/** Hôm nay: lịch có dấu tích. */
export function TodayIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path d="M8 2v4M16 2v4M3 9h18" />
      <path d="m9 15 2 2 4-4" />
    </svg>
  );
}

/** Cây của tôi: chậu cây. */
export function MyPlantsIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M6 14h12l-1.5 7h-9Z" />
      <path d="M12 14V9" />
      <path d="M12 10c0-3 2-5 5-5 0 3-2 5-5 5Z" />
      <path d="M12 11c0-2.5-1.7-4-4-4 0 2.5 1.7 4 4 4Z" />
    </svg>
  );
}

/** Thư viện: quyển sách mở. */
export function LibraryIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M2 5h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2Z" />
      <path d="M22 5h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7Z" />
    </svg>
  );
}

/** Cài đặt: bánh răng đơn giản. */
export function SettingsIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" />
    </svg>
  );
}
