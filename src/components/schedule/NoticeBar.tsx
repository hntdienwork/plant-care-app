import { useEffect, useRef } from 'react';
import { useSchedule } from '../../features/schedule/schedule-context';

/**
 * FR-26: thông báo sau thao tác, có nút "Hoàn tác". Nằm trên bottom nav, dùng được ở mọi trang.
 * Thông báo đang giữ focus mà biến mất thì chuyển focus về vùng nội dung (NFR-3).
 */
export function NoticeBar() {
  const { state, store } = useSchedule();
  const { notices } = state;
  const focusedId = useRef<number | null>(null);

  useEffect(() => {
    const id = focusedId.current;
    if (id === null || notices.some((notice) => notice.id === id)) return;
    focusedId.current = null;
    if (document.activeElement === null || document.activeElement === document.body) {
      document.querySelector('main')?.focus({ preventScroll: true });
    }
  }, [notices]);

  if (notices.length === 0) return null;
  return (
    <div
      data-notices
      className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom)+0.5rem)] z-10 mx-auto flex max-h-[45dvh] max-w-xl flex-col gap-2 overflow-y-auto px-3"
    >
      {notices.map((notice) => (
        <div
          key={notice.id}
          role="status"
          data-notice={notice.tone}
          className={[
            'pointer-events-auto flex shrink-0 items-center gap-3 rounded-lg px-3 py-1 text-white shadow-lg',
            notice.tone === 'error' ? 'bg-red-800' : 'bg-slate-800',
          ].join(' ')}
        >
          <p className="line-clamp-3 min-w-0 flex-1 py-2 break-words">{notice.message}</p>
          {notice.undoTaskId !== null && (
            <button
              type="button"
              onFocus={() => {
                focusedId.current = notice.id;
              }}
              onBlur={(event) => {
                if (event.relatedTarget) focusedId.current = null;
              }}
              onClick={() => {
                focusedId.current = notice.id;
                void store.undo(notice.id);
              }}
              className="min-h-11 min-w-11 shrink-0 rounded-lg px-3 font-semibold text-green-200 underline underline-offset-2 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
            >
              Hoàn tác
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
