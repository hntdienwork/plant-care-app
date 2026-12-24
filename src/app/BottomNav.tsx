import { NavLink } from 'react-router';
import { dueCount } from '../domain/care-schedule';
import { useSchedule } from '../features/schedule/schedule-context';
import { NAV_ITEMS } from './nav-items';

/**
 * Thanh điều hướng dưới cùng. NavLink tự gắn aria-current="page" cho mục active,
 * kể cả khi đang ở trang con (vd /library/rau-den làm "Thư viện" active).
 */
export function BottomNav() {
  const { state } = useSchedule();
  const due = dueCount(state.tasks, state.today);
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex h-(--bottom-nav-height) max-w-xl items-stretch">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to} className="relative flex min-w-0 flex-1">
            <NavLink
              to={to}
              className={({ isActive }) =>
                [
                  'flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-xs whitespace-nowrap',
                  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-green-800',
                  isActive
                    ? 'font-bold text-green-800'
                    : 'font-medium text-slate-600 hover:text-slate-900',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={[
                      'relative flex h-7 w-12 items-center justify-center rounded-full',
                      isActive ? 'bg-green-100' : '',
                    ].join(' ')}
                  >
                    <Icon width={22} height={22} strokeWidth={isActive ? 2.5 : 2} />
                    {to === '/today' && due > 0 && (
                      <span
                        aria-hidden="true"
                        data-badge
                        className="absolute -top-0.5 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-700 px-1 text-xs font-bold text-white"
                      >
                        {due > 99 ? '99+' : due}
                      </span>
                    )}
                  </span>
                  <span data-nav-label>{label}</span>
                  {to === '/today' && due > 0 && (
                    <span className="sr-only" data-badge-text>
                      {due} việc cần làm
                    </span>
                  )}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
