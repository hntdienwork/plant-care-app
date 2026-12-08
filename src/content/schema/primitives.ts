import { z } from 'zod';

/** Mục 5.1: kiểu nguyên thuỷ dùng chung. */
export const KEY_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** K13: văn bản thuần, không chứa `<` hoặc `>`. */
export const hasNoMarkup = (value: string): boolean => !/[<>]/.test(value);

/** `YYYY-MM-DD` và là ngày có thật theo lịch (`2026-02-30` sai). */
export function isRealLocalDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return false;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= daysInMonth;
}

const markupMessage = 'không được chứa ký tự < hoặc >';

export const KeySchema = z.string().min(2).max(60).regex(KEY_PATTERN);
export const SourceIdSchema = z.string().min(3).max(60).regex(KEY_PATTERN);
export const LocalDateSchema = z
  .string()
  .refine(isRealLocalDate, 'phải là ngày YYYY-MM-DD có thật');
export const TextSchema = z.string().trim().min(1).max(1500).refine(hasNoMarkup, markupMessage);
export const ShortTextSchema = z.string().trim().min(1).max(200).refine(hasNoMarkup, markupMessage);
/** Mảng id nguồn, ít nhất 1 phần tử. Trùng id trong một mảng được kiểm ở pha 2 (SOURCE_REF_DUPLICATE). */
export const SourceIdsSchema = z.array(SourceIdSchema).min(1);
