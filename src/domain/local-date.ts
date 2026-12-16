/**
 * Ngày theo lịch dạng "YYYY-MM-DD" (FR-1, RR3 của T5).
 * Hàm thuần (A3): tính bằng số nguyên trên năm/tháng/ngày, không qua `Date`, nên kết quả không phụ thuộc
 * múi giờ của máy. Không gọi `new Date()`/`Date.now()`: "hôm nay" luôn được truyền vào.
 */

const LOCAL_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

interface DateParts {
  year: number;
  month: number;
  day: number;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function parse(value: string): DateParts | null {
  if (typeof value !== 'string') return null;
  const match = LOCAL_DATE_RE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return null;
  }
  return { year, month, day };
}

/** Số ngày kể từ 1970-01-01 (thuật toán "days from civil", lịch Gregory). */
function toDayNumber({ year, month, day }: DateParts): number {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const mp = (month + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function fromDayNumber(dayNumber: number): DateParts {
  const z = dayNumber + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365,
  );
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  const year = yoe + era * 400 + (month <= 2 ? 1 : 0);
  return { year, month, day };
}

const pad = (n: number, width: number) => String(n).padStart(width, '0');

function format({ year, month, day }: DateParts): string {
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

function parseOrThrow(value: string): DateParts {
  const parts = parse(value);
  if (!parts) throw new RangeError(`Ngày không hợp lệ: "${String(value)}"`);
  return parts;
}

/** Chuỗi "YYYY-MM-DD" là ngày có thật (vd "2026-02-30" là sai). */
export function isValidLocalDate(value: string): boolean {
  return parse(value) !== null;
}

/** Cộng `days` ngày (âm thì lùi). @throws RangeError khi ngày không hợp lệ. */
export function addDays(date: string, days: number): string {
  if (!Number.isInteger(days)) throw new RangeError('Số ngày phải là số nguyên');
  return format(fromDayNumber(toDayNumber(parseOrThrow(date)) + days));
}

/** Số ngày từ `from` tới `to` (`to` - `from`). @throws RangeError khi ngày không hợp lệ. */
export function diffDays(from: string, to: string): number {
  return toDayNumber(parseOrThrow(to)) - toDayNumber(parseOrThrow(from));
}

/** So sánh hai ngày hợp lệ: âm nếu a trước b, 0 nếu bằng, dương nếu a sau b. */
export function compareLocalDates(a: string, b: string): number {
  return diffDays(b, a);
}

/** Ngày sớm hơn trong hai ngày. */
export function minLocalDate(a: string, b: string): string {
  return compareLocalDates(a, b) <= 0 ? a : b;
}

/** "YYYY-MM-DD" thành "DD/MM/YYYY". Chuỗi không hợp lệ thì trả nguyên văn. */
export function formatDisplayDate(date: string): string {
  const parts = parse(date);
  if (!parts) return date;
  return `${pad(parts.day, 2)}/${pad(parts.month, 2)}/${pad(parts.year, 4)}`;
}

/** Ghép năm/tháng/ngày (theo lịch, vd từ getFullYear/getMonth()+1/getDate()) thành "YYYY-MM-DD". */
export function localDateFromParts(year: number, month: number, day: number): string {
  const value = format({ year, month, day });
  parseOrThrow(value);
  return value;
}
