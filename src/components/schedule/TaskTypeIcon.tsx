import type { ReactNode } from 'react';
import { STAGE_CHECK_TYPE } from '../../domain/care-schedule';

interface TypeInfo {
  label: string;
  shape: ReactNode;
}

/** Biểu tượng và nhãn loại việc (nhãn của app). Loại lạ dùng biểu tượng chung. */
const TYPES: Readonly<Record<string, TypeInfo>> = {
  water: {
    label: 'Tưới nước',
    shape: <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" />,
  },
  fertilize: {
    label: 'Bón phân',
    shape: (
      <path d="M7 3h10l-1.5 4h-7ZM8.5 7C6 10 5 13 5 16a5 5 0 0 0 5 5h4a5 5 0 0 0 5-5c0-3-1-6-3.5-9" />
    ),
  },
  prune: {
    label: 'Cắt tỉa',
    shape: (
      <>
        <circle cx="6" cy="6" r="3" />
        <circle cx="6" cy="18" r="3" />
        <path d="M8.5 8 20 19M8.5 16 20 5" />
      </>
    ),
  },
  thin: { label: 'Tỉa thưa', shape: <path d="M5 21v-8M12 21V9M19 21v-8M9 5l6 0" /> },
  weed: {
    label: 'Làm cỏ',
    shape: <path d="M4 21h16M12 21V8M12 14 6 9M12 12l6-5M8 21l-3-6M16 21l3-6" />,
  },
  'pest-check': {
    label: 'Kiểm tra sâu bệnh',
    shape: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 5 5M11 8v6M8 11h6" />
      </>
    ),
  },
  transplant: {
    label: 'Chuyển chậu',
    shape: <path d="M6 13h12l-1.5 8h-9ZM12 13V4M8.5 7.5 12 4l3.5 3.5" />,
  },
  harvest: { label: 'Thu hoạch', shape: <path d="M3 11h18l-2 10H5ZM7 11a5 5 0 0 1 10 0" /> },
  [STAGE_CHECK_TYPE]: {
    label: 'Kiểm tra giai đoạn',
    shape: <path d="M12 21v-9M12 13C8 13 6 11 6 7c4 0 6 2 6 6ZM12 11c0-4 2-6 6-6 0 4-2 6-6 6Z" />,
  },
};

const GENERIC: TypeInfo = {
  label: 'Việc khác',
  shape: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
};

export function TaskTypeIcon({ type }: { type: string }) {
  const { label, shape } = Object.hasOwn(TYPES, type) ? TYPES[type]! : GENERIC;
  return (
    <svg
      role="img"
      aria-label={label}
      data-task-icon={type}
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-green-800"
    >
      {shape}
    </svg>
  );
}
