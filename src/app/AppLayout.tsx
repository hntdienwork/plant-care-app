import { Outlet } from 'react-router';
import { NoticeBar } from '../components/schedule/NoticeBar';
import { ScheduleProvider } from '../features/schedule/ScheduleProvider';
import { APP_NAME } from '../lib/app-info';
import { BottomNav } from './BottomNav';
import { RefreshNotice } from './RefreshNotice';

/**
 * Khung chung: tên app, vùng nội dung và bottom nav. Lịch việc (badge, thông báo hoàn tác) nằm ở đây nên giữ
 * nguyên khi chuyển trang.
 */
export function AppLayout() {
  return (
    <ScheduleProvider>
      <div className="min-h-dvh bg-slate-50 font-sans text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-3xl px-4 py-3">
            <span className="text-base font-bold text-green-800">{APP_NAME}</span>
          </div>
        </header>
        {/* Đệm dưới bằng chiều cao nav + safe-area để nội dung cuối trang không bị nav che. */}
        <main
          tabIndex={-1}
          className="focus:outline-none mx-auto max-w-3xl px-4 pt-6 pb-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom)+1.5rem)]"
        >
          <Outlet />
        </main>
        <NoticeBar />
        <RefreshNotice />
        <BottomNav />
      </div>
    </ScheduleProvider>
  );
}
