import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';

interface DialogProps {
  title: string;
  /** Đóng hộp thoại (Esc, nút Huỷ). Không gọi khi `busy`. */
  onClose: () => void;
  /** Đang xử lý: Esc không đóng (các nút do nơi dùng tự vô hiệu). */
  busy?: boolean;
  children: ReactNode;
  /** `alertdialog` cho hộp thoại xác nhận thao tác nguy hiểm. */
  role?: 'dialog' | 'alertdialog';
  /** `wide`: rộng theo khung nhìn (xem ảnh phóng to). */
  size?: 'normal' | 'wide';
  /** Phần tử nhận focus khi mở. Mặc định là phần tử đầu tiên nhận được focus. */
  initialFocus?: RefObject<HTMLElement | null>;
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * FR-43: hộp thoại modal dùng chung. role dialog/alertdialog, aria-modal, có tiêu đề; focus vào trong khi mở,
 * giữ focus trong hộp thoại (Tab), Esc đóng, trả focus về phần tử đã mở khi đóng.
 */
export function Dialog({
  title,
  onClose,
  busy = false,
  children,
  role = 'dialog',
  size = 'normal',
  initialFocus,
}: DialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);
  const initialFocusRef = useRef(initialFocus);

  useEffect(() => {
    onCloseRef.current = onClose;
    busyRef.current = busy;
  });

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const first = initialFocusRef.current?.current ?? panel?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel)?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!busyRef.current) onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const firstItem = items[0]!;
      const lastItem = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
      if (opener && opener.isConnected) opener.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-slate-900/50 p-3 sm:items-center">
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={[
          'max-h-[calc(100dvh-1.5rem)] w-full overflow-y-auto rounded-2xl bg-white p-4 shadow-xl focus:outline-none',
          size === 'wide' ? 'max-w-5xl' : 'max-w-md',
        ].join(' ')}
      >
        <h2 id={titleId} className="text-lg font-bold break-words text-slate-900">
          {title}
        </h2>
        <div className="mt-2 text-slate-700">{children}</div>
      </div>
    </div>
  );
}
