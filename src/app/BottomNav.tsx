import { NavLink } from 'react-router';
import { NAV_ITEMS } from './nav-items';

/**
 * Thanh điều hướng dưới cùng. NavLink tự gắn aria-current="page" cho mục active,
 * kể cả khi đang ở trang con (vd /library/rau-muong làm "Thư viện" active).
 */
export function BottomNav() {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex h-(--bottom-nav-height) max-w-xl items-stretch">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex min-w-0 flex-1">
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
                      'flex h-7 w-12 items-center justify-center rounded-full',
                      isActive ? 'bg-green-100' : '',
                    ].join(' ')}
                  >
                    <Icon width={22} height={22} strokeWidth={isActive ? 2.5 : 2} />
                  </span>
                  <span data-nav-label>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
