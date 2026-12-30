/** Chữ hiển thị của phần sao lưu (T8). */
import { localDateFromParts, formatDisplayDate } from '../domain/local-date';

const pad = (n: number) => String(n).padStart(2, '0');

/** "DD/MM/YYYY HH:mm" theo giờ thiết bị. Năm ngoài 1-9999 (file lạ) thì trả nguyên chuỗi. */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  try {
    const date = localDateFromParts(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return `${formatDisplayDate(date)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return iso;
  }
}

/** Số MB có tối đa 1 chữ số thập phân, dấu phẩy kiểu Việt Nam. Ít hơn thì làm tròn lên 0,1. */
export function formatMegabytes(bytes: number): string {
  const megabytes = Math.max(0.1, Math.round((bytes / (1024 * 1024)) * 10) / 10);
  return String(megabytes).replace('.', ',');
}
