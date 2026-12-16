import type { SVGProps } from 'react';
import type { Illustration } from '../../content/index.ts';

type SvgProps = SVGProps<SVGSVGElement>;

/*
 * FR-30: minh hoạ tự vẽ (self-made), nhúng cùng app, không tải từ trang ngoài.
 * Chọn icon theo `illustration.ref`. Ref lạ hoặc `kind = "image"` (chưa hỗ trợ ảnh) thì dùng icon chung.
 */

function svgBase(props: SvgProps): SvgProps {
  return {
    xmlns: 'http://www.w3.org/2000/svg',
    viewBox: '0 0 48 48',
    focusable: false,
    ...props,
  };
}

/** Icon cho ref "rau-den": khóm lá to, gân đỏ tía. */
function LeafyRedIcon(props: SvgProps) {
  return (
    <svg {...svgBase(props)}>
      <path d="M14 44h20l-2 -6H16Z" fill="#a16207" />
      <path d="M24 38V18" stroke="#15803d" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M24 26c-9 1-14-4-14-12 8 0 14 4 14 12Z" fill="#16a34a" />
      <path d="M24 22c8 1 13-4 13-12-7 0-13 4-13 12Z" fill="#22c55e" />
      <path d="M24 32c-6 0-10-3-11-8 6-1 10 2 11 8Z" fill="#15803d" />
      <path d="M24 30c6 0 10-3 11-8-6-1-10 2-11 8Z" fill="#16a34a" />
      <path
        d="M24 26 14 15M24 22l11-10M24 32l-9-7M24 30l9-7"
        stroke="#be123c"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Icon cho ref "hung-que": cành nhiều cặp lá tròn. */
function HerbIcon(props: SvgProps) {
  return (
    <svg {...svgBase(props)}>
      <path d="M14 44h20l-2 -6H16Z" fill="#a16207" />
      <path d="M24 38V8" stroke="#166534" strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="17" cy="30" rx="7" ry="4.5" transform="rotate(-20 17 30)" fill="#16a34a" />
      <ellipse cx="31" cy="30" rx="7" ry="4.5" transform="rotate(20 31 30)" fill="#16a34a" />
      <ellipse cx="18" cy="20" rx="6" ry="4" transform="rotate(-25 18 20)" fill="#22c55e" />
      <ellipse cx="30" cy="20" rx="6" ry="4" transform="rotate(25 30 20)" fill="#22c55e" />
      <ellipse cx="20" cy="11" rx="4.5" ry="3" transform="rotate(-35 20 11)" fill="#4ade80" />
      <ellipse cx="28" cy="11" rx="4.5" ry="3" transform="rotate(35 28 11)" fill="#4ade80" />
    </svg>
  );
}

/** Icon cho ref "ot": quả dài đỏ cong, cuống xanh. */
function PodIcon(props: SvgProps) {
  return (
    <svg {...svgBase(props)}>
      <path d="M27 12c-2 0-4 2-4 5 0 9-3 17-12 24 12-1 21-11 21-24 0-3-2-5-5-5Z" fill="#dc2626" />
      <path d="M26 13c3 1 6 0 7-3" stroke="#15803d" strokeWidth="3" strokeLinecap="round" />
      <path d="M33 10c0-3 2-5 5-6" stroke="#15803d" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M25 19c-1 6-3 11-7 16" stroke="#fca5a5" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** Icon chung: mầm cây trong chậu (dùng khi không có icon riêng). */
export function GenericPlantIcon(props: SvgProps) {
  return (
    <svg {...svgBase(props)}>
      <path d="M14 44h20l-2 -8H16Z" fill="#a16207" />
      <path d="M24 36V20" stroke="#15803d" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M24 24c0-7 5-11 12-11 0 7-5 11-12 11Z" fill="#22c55e" />
      <path d="M24 27c0-6-4-9-10-9 0 6 4 9 10 9Z" fill="#16a34a" />
    </svg>
  );
}

type IconKey = 'rau-den' | 'hung-que' | 'ot' | 'generic';

const REFS_WITH_ICON: ReadonlySet<string> = new Set(['rau-den', 'hung-que', 'ot']);

/** Icon theo ref. Không có icon riêng (hoặc là ảnh) thì dùng icon chung. */
function iconKey(illustration: Illustration): IconKey {
  if (illustration.kind !== 'icon' || !REFS_WITH_ICON.has(illustration.ref)) return 'generic';
  return illustration.ref as IconKey;
}

function IconByKey({ iconKey: key, ...props }: SvgProps & { iconKey: IconKey }) {
  switch (key) {
    case 'rau-den':
      return <LeafyRedIcon {...props} />;
    case 'hung-que':
      return <HerbIcon {...props} />;
    case 'ot':
      return <PodIcon {...props} />;
    default:
      return <GenericPlantIcon {...props} />;
  }
}

interface PlantIllustrationProps {
  illustration: Illustration;
  /** Kích thước (px). */
  size?: number;
  /** true: chỉ là trang trí (aria-hidden), vd trên thẻ danh sách đã có tên cây bằng chữ. */
  decorative?: boolean;
  className?: string;
}

export function PlantIllustration({
  illustration,
  size = 64,
  decorative = false,
  className,
}: PlantIllustrationProps) {
  const key = iconKey(illustration);
  const a11y: SvgProps = decorative
    ? { 'aria-hidden': true }
    : { role: 'img', 'aria-label': illustration.alt };
  return (
    <IconByKey
      iconKey={key}
      width={size}
      height={size}
      data-illustration-ref={key}
      {...(className ? { className } : {})}
      {...a11y}
    />
  );
}
