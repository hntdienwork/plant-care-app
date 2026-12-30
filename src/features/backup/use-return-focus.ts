import { useEffect, useRef, type RefObject } from 'react';

/**
 * Nút hoặc ô bị vô hiệu lúc đang xử lý thì trình duyệt bỏ focus về `body`. Hết `active` mà focus vẫn ở đó thì trả
 * về `ref`. Người dùng đã chuyển sang chỗ khác thì để yên.
 */
export function useReturnFocus(ref: RefObject<HTMLElement | null>, active: boolean): void {
  const wasActive = useRef(false);
  useEffect(() => {
    if (!active && wasActive.current) {
      const focused = document.activeElement;
      if (focused === null || focused === document.body)
        ref.current?.focus({ preventScroll: true });
    }
    wasActive.current = active;
  }, [ref, active]);
}
