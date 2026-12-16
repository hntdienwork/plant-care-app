/**
 * Thay đổi dữ liệu khi chuyển giai đoạn (R3) và kết thúc cây (R7).
 * Hàm thuần (A3): chỉ TÍNH thay đổi cần ghi, việc ghi do dịch vụ (src/features/my-plants) làm qua repository.
 * Không import React/Dexie/repository/accessor, không gọi `new Date()`/`Date.now()` ("hôm nay" là tham số).
 */
import { compareLocalDates } from './local-date';

export interface PlantStateLike {
  readonly id: string;
  readonly status: string;
  readonly currentStageKey: string;
  readonly stageEnteredOn: string;
}

export interface TaskLike {
  readonly id: string;
  readonly plantId: string;
  readonly stageKey: string | null;
  readonly status: string;
}

export interface HistoryLike {
  readonly id: string;
  readonly plantId: string;
  readonly exitedOn: string | null;
}

/** Lý do không chuyển được giai đoạn. */
export type TransitionRefusal =
  /** Cây đã kết thúc. */
  | 'not-active'
  /** Giai đoạn hiện tại không có trong nội dung. */
  | 'unknown-stage'
  /** Đang ở giai đoạn cuối. */
  | 'last-stage'
  /** Hôm nay trước ngày vào giai đoạn (cây chưa tới ngày bắt đầu). */
  | 'not-started';

/** FR-32/FR-36: lý do không chuyển được giai đoạn, hoặc null nếu chuyển được. */
export function transitionRefusal(
  plant: PlantStateLike,
  stages: readonly { readonly key: string }[],
  today: string,
): TransitionRefusal | null {
  if (plant.status !== 'active') return 'not-active';
  const position = stages.findIndex((stage) => stage.key === plant.currentStageKey);
  if (position < 0) return 'unknown-stage';
  if (position === stages.length - 1) return 'last-stage';
  if (compareLocalDates(today, plant.stageEnteredOn) < 0) return 'not-started';
  return null;
}

export type StageTransitionPlan =
  | { ok: false; reason: TransitionRefusal }
  | {
      ok: true;
      fromStageKey: string;
      toStageKey: string;
      plantPatch: { currentStageKey: string; stageEnteredOn: string };
      /** StageHistory đang mở của cây: đóng với exitedOn = hôm nay. */
      closeHistoryIds: string[];
      newHistory: { stageKey: string; enteredOn: string; exitedOn: null };
      /** CareTask pending của cây thuộc giai đoạn cũ: chuyển sang cancelled. */
      cancelTaskIds: string[];
    };

/**
 * R3 (FR-35, Q8): chỉ chuyển sang giai đoạn KẾ TIẾP, ngày chuyển = hôm nay.
 * Việc của cây khác, việc không gắn giai đoạn, việc của giai đoạn khác và việc đã xong/bỏ qua/huỷ giữ nguyên.
 */
export function planStageTransition(input: {
  plant: PlantStateLike;
  stages: readonly { readonly key: string }[];
  tasks: readonly TaskLike[];
  history: readonly HistoryLike[];
  today: string;
}): StageTransitionPlan {
  const { plant, stages, tasks, history, today } = input;
  const reason = transitionRefusal(plant, stages, today);
  if (reason) return { ok: false, reason };
  const position = stages.findIndex((stage) => stage.key === plant.currentStageKey);
  const toStageKey = stages[position + 1]!.key;
  return {
    ok: true,
    fromStageKey: plant.currentStageKey,
    toStageKey,
    plantPatch: { currentStageKey: toStageKey, stageEnteredOn: today },
    closeHistoryIds: openHistoryIds(plant.id, history),
    newHistory: { stageKey: toStageKey, enteredOn: today, exitedOn: null },
    cancelTaskIds: tasks
      .filter(
        (task) =>
          task.plantId === plant.id &&
          task.status === 'pending' &&
          task.stageKey === plant.currentStageKey,
      )
      .map((task) => task.id),
  };
}

function openHistoryIds(plantId: string, history: readonly HistoryLike[]): string[] {
  return history.filter((h) => h.plantId === plantId && h.exitedOn === null).map((h) => h.id);
}

/** Lý do kết thúc (luồng E, Q9). */
export const END_REASONS = ['harvested', 'dead', 'other'] as const;
export type EndReason = (typeof END_REASONS)[number];

export type EndPlantPlan =
  | { ok: false; reason: 'not-active' }
  | {
      ok: true;
      plantPatch: { status: EndReason; endedOn: string; endReason: string | null };
      closeHistoryIds: string[];
      /** MỌI CareTask pending của cây (mọi giai đoạn và việc không gắn giai đoạn). */
      cancelTaskIds: string[];
    };

/**
 * R7 (FR-39, Q9): kết thúc cây ngày hôm nay. `endReason` = ghi chú đã bỏ khoảng trắng nếu lý do là "Khác"
 * và ghi chú không rỗng, ngược lại null. Cây đã kết thúc thì bị từ chối.
 */
export function planEndPlant(input: {
  plant: PlantStateLike;
  reason: EndReason;
  note: string | null;
  tasks: readonly TaskLike[];
  history: readonly HistoryLike[];
  today: string;
}): EndPlantPlan {
  const { plant, reason, note, tasks, history, today } = input;
  if (plant.status !== 'active') return { ok: false, reason: 'not-active' };
  const trimmed = reason === 'other' && note !== null ? note.normalize('NFC').trim() : '';
  return {
    ok: true,
    plantPatch: { status: reason, endedOn: today, endReason: trimmed === '' ? null : trimmed },
    closeHistoryIds: openHistoryIds(plant.id, history),
    cancelTaskIds: tasks
      .filter((task) => task.plantId === plant.id && task.status === 'pending')
      .map((task) => task.id),
  };
}
