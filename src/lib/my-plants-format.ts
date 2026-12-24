/**
 * Chữ hiển thị của "Cây của tôi" (T5). Nhãn ở đây là nhãn của app (trạng thái, ngày), không phải thông tin cây.
 */
import type { PlantStatus } from '../data';
import { diffDays, formatDisplayDate } from '../domain/local-date';
import { dayCount, type ExpectedTransition } from '../domain/plant-progress';

export const STATUS_LABELS: Readonly<Record<PlantStatus, string>> = {
  active: 'Đang trồng',
  harvested: 'Đã thu hoạch',
  dead: 'Cây chết',
  other: 'Khác',
};

/** FR-23: "Ngày thứ N" hoặc "Bắt đầu sau X ngày (DD/MM/YYYY)". */
export function dayCountText(startDate: string, today: string): string {
  const count = dayCount(startDate, today);
  if (count.kind === 'started') return `Ngày thứ ${count.dayNumber}`;
  return `Bắt đầu sau ${count.daysUntil} ngày (${formatDisplayDate(startDate)})`;
}

/** FR-25: một ngày, hoặc "từ ... đến ...". */
export function expectedTransitionText(expected: ExpectedTransition): string {
  if (expected.earliest === expected.latest) {
    return `Dự kiến chuyển giai đoạn: ${formatDisplayDate(expected.earliest)}`;
  }
  return `Dự kiến chuyển giai đoạn: từ ${formatDisplayDate(expected.earliest)} đến ${formatDisplayDate(expected.latest)}`;
}

/** Ngày đến hạn của việc: "Hôm nay" hoặc DD/MM/YYYY (FR-31). */
export function dueDateText(dueDate: string, today: string): string {
  return dueDate === today ? 'Hôm nay' : formatDisplayDate(dueDate);
}

/** T6 (FR-20): "Quá hạn N ngày", "Hôm nay" hoặc DD/MM/YYYY. */
export function taskDueText(dueDate: string, today: string): string {
  const overdueDays = diffDays(dueDate, today);
  return overdueDays > 0 ? `Quá hạn ${overdueDays} ngày` : dueDateText(dueDate, today);
}

/** T6 (FR-29): chỉ là nhận xét về thời gian, không kèm lời khuyên chăm sóc. */
export const STAGE_SLOW_NOTE = 'Cây chậm hơn bình thường.';
export const GUIDE_MISSING_NOTE = 'Không tìm thấy hướng dẫn cho việc này trong thư viện.';
export const SPECIES_MISSING_NOTE = 'Không tìm thấy thông tin của loại cây này trong thư viện.';
export const STAGE_MISSING_NOTE = 'Không tìm thấy thông tin của giai đoạn này trong thư viện.';
