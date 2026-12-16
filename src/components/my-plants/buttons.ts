/** Lớp CSS dùng chung cho nút/link hành động (vùng chạm >= 44px, NFR-2). */
export const PRIMARY_BUTTON =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-green-800 px-4 font-semibold text-white hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800 disabled:cursor-not-allowed disabled:opacity-60';

export const SECONDARY_BUTTON =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-green-800 bg-white px-4 font-semibold text-green-800 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800 disabled:cursor-not-allowed disabled:opacity-60';

export const DANGER_BUTTON =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-red-700 px-4 font-semibold text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-60';

export const DANGER_OUTLINE_BUTTON =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-red-700 bg-white px-4 font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-60';

export const INPUT_CLASS =
  'mt-1 block min-h-11 w-full min-w-0 rounded-lg border bg-white px-3 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-green-800';

export function inputClass(invalid: boolean): string {
  return `${INPUT_CLASS} ${invalid ? 'border-red-700' : 'border-slate-300'}`;
}
