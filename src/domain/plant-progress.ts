/**
 * Tiến trình của "cây của tôi" (F05) và đề xuất giai đoạn ban đầu (R1).
 * Hàm thuần (A3): nhận giai đoạn (từ nội dung) và "hôm nay" qua tham số, không import React/Dexie/
 * repository/accessor nội dung, không gọi `new Date()`/`Date.now()`.
 * Các con số ở đây là quy tắc tính của app trên dữ liệu có nguồn (FR-3), không phải thông tin cây mới.
 */
import { addDays, compareLocalDates, diffDays, isValidLocalDate, minLocalDate } from './local-date';
import { resolveDurationBounds, type MeasureValueLike } from './measure';

/** Phần của GrowthStage mà các hàm ở đây cần (GrowthStage của nội dung gán thẳng được). */
export interface StageLike {
  readonly key: string;
  readonly duration: { readonly values: readonly MeasureValueLike[] };
}

export type DayCount =
  /** Ngày bắt đầu là ngày thứ 1. */
  | { kind: 'started'; dayNumber: number }
  /** Ngày bắt đầu ở tương lai: còn `daysUntil` ngày (>= 1). */
  | { kind: 'upcoming'; daysUntil: number };

/** FR-23: "Ngày thứ N" = (hôm nay - ngày bắt đầu) + 1. Ngày bắt đầu ở tương lai thì trả số ngày còn lại. */
export function dayCount(startDate: string, today: string): DayCount {
  const elapsed = diffDays(startDate, today);
  if (elapsed < 0) return { kind: 'upcoming', daysUntil: -elapsed };
  return { kind: 'started', dayNumber: elapsed + 1 };
}

export interface StageProgress {
  /** Vị trí 1-based của giai đoạn hiện tại. */
  index: number;
  /** Tổng số giai đoạn của loại cây. */
  total: number;
  /** round(index / total * 100). */
  percent: number;
}

/** FR-24 (Q5): tiến độ theo thứ tự giai đoạn. Giai đoạn không có trong nội dung thì trả null. */
export function stageProgress(
  stages: readonly { readonly key: string }[],
  stageKey: string,
): StageProgress | null {
  const position = stages.findIndex((stage) => stage.key === stageKey);
  if (position < 0 || stages.length === 0) return null;
  const index = position + 1;
  return { index, total: stages.length, percent: Math.round((index / stages.length) * 100) };
}

/** Thời lượng tối thiểu/tối đa (R11). Dữ liệu hỏng thì null, không ném lỗi ra UI. */
function durationBounds(stage: StageLike): { minDays: number; maxDays: number } | null {
  try {
    return resolveDurationBounds(stage.duration.values);
  } catch {
    return null;
  }
}

export interface ExpectedTransition {
  earliest: string;
  latest: string;
}

/**
 * FR-25 (Q7): khoảng ngày dự kiến chuyển sang giai đoạn kế tiếp = [ngày vào + minDays, ngày vào + maxDays].
 * Giai đoạn cuối, giai đoạn không có trong nội dung hoặc ngày vào không hợp lệ thì null.
 */
export function expectedTransition(
  stages: readonly StageLike[],
  stageKey: string,
  enteredOn: string,
): ExpectedTransition | null {
  const position = stages.findIndex((stage) => stage.key === stageKey);
  if (position < 0 || position === stages.length - 1) return null;
  if (!isValidLocalDate(enteredOn)) return null;
  const bounds = durationBounds(stages[position]!);
  if (!bounds) return null;
  return {
    earliest: addDays(enteredOn, bounds.minDays),
    latest: addDays(enteredOn, bounds.maxDays),
  };
}

export interface StageOption {
  key: string;
  /** Mốc vào giai đoạn = ngày bắt đầu + tổng minDays của các giai đoạn đứng trước (tính từ giai đoạn bắt đầu). */
  milestone: string;
}

export interface InitialStagePlan {
  /**
   * `fixed`: ngày bắt đầu là hôm nay hoặc tương lai, cây ở giai đoạn bắt đầu, không có ô chọn.
   * `choose`: ngày bắt đầu ở quá khứ, người dùng chọn trong `options` (đã có giá trị đề xuất).
   */
  mode: 'fixed' | 'choose';
  /** Các giai đoạn từ giai đoạn bắt đầu tới giai đoạn cuối (mode `fixed`: chỉ giai đoạn bắt đầu). */
  options: StageOption[];
  /** Giai đoạn đề xuất (R1, Q4). */
  suggestedKey: string;
}

/**
 * FR-13 / R1 (Q4): giai đoạn ban đầu khi tạo cây.
 * Ngày bắt đầu ở quá khứ: cộng dồn minDays (R11) từ giai đoạn bắt đầu; giai đoạn đề xuất là giai đoạn có mốc
 * vào muộn nhất mà vẫn <= hôm nay, không vượt giai đoạn cuối, không đứng trước giai đoạn bắt đầu.
 * Trả null khi giai đoạn bắt đầu không có trong danh sách hoặc ngày không hợp lệ.
 */
export function planInitialStage(
  stages: readonly StageLike[],
  startStageKey: string,
  startDate: string,
  today: string,
): InitialStagePlan | null {
  const startIndex = stages.findIndex((stage) => stage.key === startStageKey);
  if (startIndex < 0 || !isValidLocalDate(startDate) || !isValidLocalDate(today)) return null;

  if (compareLocalDates(startDate, today) >= 0) {
    return {
      mode: 'fixed',
      options: [{ key: startStageKey, milestone: startDate }],
      suggestedKey: startStageKey,
    };
  }

  const options: StageOption[] = [];
  let offset = 0;
  let suggestedKey = startStageKey;
  for (let i = startIndex; i < stages.length; i++) {
    const stage = stages[i]!;
    const milestone = addDays(startDate, offset);
    options.push({ key: stage.key, milestone });
    if (compareLocalDates(milestone, today) <= 0) suggestedKey = stage.key;
    const bounds = durationBounds(stage);
    if (!bounds) {
      // Dữ liệu hỏng (validate lúc build đã chặn): không tính được mốc tiếp, các giai đoạn sau vẫn chọn
      // được nhưng không được đề xuất, ngày vào = hôm nay.
      for (let j = i + 1; j < stages.length; j++) {
        options.push({ key: stages[j]!.key, milestone: today });
      }
      break;
    }
    offset += bounds.minDays;
  }
  return { mode: 'choose', options, suggestedKey };
}

/**
 * Ngày vào của giai đoạn được chọn trong kế hoạch: min(mốc vào, hôm nay) (FR-13).
 * Mode `fixed` thì là ngày bắt đầu. Giai đoạn không có trong kế hoạch thì null.
 */
export function initialStageEnteredOn(
  plan: InitialStagePlan,
  stageKey: string,
  today: string,
): string | null {
  const option = plan.options.find((o) => o.key === stageKey);
  if (!option) return null;
  if (plan.mode === 'fixed') return option.milestone;
  return minLocalDate(option.milestone, today);
}
