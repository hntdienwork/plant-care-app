/**
 * Engine lịch chăm sóc (T6: R2, R4, R5, R6, R10, R11).
 * Hàm thuần (A3): nhận nội dung, việc đã có và "hôm nay" qua tham số, chỉ TÍNH thay đổi cần ghi.
 * Mọi số ngày lấy từ nội dung có nguồn. Engine không tự suy ra tần suất từ văn bản hay `figures`.
 */
import { addDays, compareLocalDates, diffDays } from './local-date';
import { resolveDurationBounds, resolveScheduleInterval, type MeasureValueLike } from './measure';

/** Sinh việc lặp tới hết ngày hôm nay + 14 (R2). */
export const SCHEDULE_HORIZON_DAYS = 14;
/** Nhóm "Sắp tới" của trang Hôm nay: từ ngày mai tới hôm nay + 3. */
export const UPCOMING_DAYS = 3;
/** R4: nút [Chưa] hẹn lại sau 3 ngày kể từ ngày bấm. */
export const STAGE_CHECK_RETRY_DAYS = 3;
/** R4: quá maxDays thêm 7 ngày thì gợi ý cây chậm hơn bình thường. */
export const STAGE_SLOW_GRACE_DAYS = 7;

/** Khoá riêng của app, chứa ":" nên không thể trùng id mẫu việc trong nội dung (KeySchema). */
export const STAGE_CHECK_TEMPLATE_ID = 'system:stage-check';
export const STAGE_CHECK_TYPE = 'stage-check';
export const STAGE_CHECK_TITLE = 'Kiểm tra chuyển giai đoạn';

interface MeasureLike {
  readonly values: readonly MeasureValueLike[];
}

/** Phần của CareTaskTemplate mà engine cần (kiểu của nội dung gán thẳng được). */
export interface TaskTemplateLike {
  readonly id: string;
  readonly type: string;
  readonly title: string;
  readonly schedule:
    | { readonly type: 'once'; readonly offsetDays: MeasureLike }
    | {
        readonly type: 'repeat';
        readonly interval: MeasureLike;
        readonly startOffsetDays?: MeasureLike | undefined;
      };
}

export interface ScheduleStageLike {
  readonly key: string;
  readonly duration: MeasureLike;
  readonly tasks: readonly TaskTemplateLike[];
}

export interface ScheduleSpeciesLike {
  readonly water: { readonly frequency?: MeasureLike | undefined };
  readonly stages: readonly ScheduleStageLike[];
}

export interface SchedulePlantLike {
  readonly id: string;
  readonly status: string;
  readonly currentStageKey: string;
  readonly stageEnteredOn: string;
}

export interface ScheduledTaskLike {
  readonly id: string;
  readonly plantId: string;
  readonly templateId: string | null;
  readonly stageKey: string | null;
  readonly status: string;
  readonly origin: string;
  readonly dueDate: string;
  readonly occurrenceDate: string | null;
}

export interface PlannedTask {
  templateId: string;
  type: string;
  title: string;
  dueDate: string;
  occurrenceDate: string;
  uniqueBy: 'occurrence' | 'template';
}

/** Dữ liệu hỏng (validate lúc build đã chặn) thì bỏ qua mẫu việc đó, không làm hỏng cả lịch. */
function attempt<T>(compute: () => T): T | null {
  try {
    return compute();
  } catch {
    return null;
  }
}

/** Việc do engine sinh (FR-3). Bản ghi trước T6 có `occurrenceDate` null nên không tính. */
export function isGeneratedTask(task: ScheduledTaskLike): boolean {
  return task.origin === 'auto' && task.templateId !== null && task.occurrenceDate !== null;
}

export function isStageCheck(task: { readonly templateId: string | null }): boolean {
  return task.templateId === STAGE_CHECK_TEMPLATE_ID;
}

function planRepeat(
  template: TaskTemplateLike & { schedule: { type: 'repeat' } },
  enteredOn: string,
  today: string,
  existingDates: readonly string[],
): PlannedTask[] {
  const { interval, startOffsetDays } = template.schedule;
  const step = resolveScheduleInterval(interval.values).scheduleDays;
  const offset = startOffsetDays ? resolveDurationBounds(startOffsetDays.values).minDays : 0;
  const first = addDays(enteredOn, offset);

  const lastIndex = Math.floor((diffDays(first, today) + SCHEDULE_HORIZON_DAYS) / step);
  /** Lần đầu tiên từ hôm nay trở đi. Trước nó chỉ sinh lần lỡ gần nhất (Q8). */
  const fromToday = Math.max(0, Math.ceil(diffDays(first, today) / step));
  let index = Math.max(0, fromToday - 1);
  if (existingDates.length > 0) {
    // Chỉ sinh SAU ngày gốc lớn nhất đã có (Q13), kể cả khi nội dung đổi tần suất làm lưới lệch.
    const latest = existingDates.reduce((a, b) => (compareLocalDates(a, b) >= 0 ? a : b));
    index = Math.max(index, Math.floor(diffDays(first, latest) / step) + 1);
  }

  const planned: PlannedTask[] = [];
  for (; index <= lastIndex; index++) {
    const date = addDays(first, index * step);
    planned.push({
      templateId: template.id,
      type: template.type,
      title: template.title,
      dueDate: date,
      occurrenceDate: date,
      uniqueBy: 'occurrence',
    });
  }
  return planned;
}

/**
 * FR-4 đến FR-13: các việc còn thiếu của giai đoạn hiện tại. Trả null khi không sinh lịch được
 * (cây đã kết thúc, loại cây hoặc giai đoạn không còn trong nội dung): nơi gọi không sinh và không huỷ gì.
 */
export function planMissingTasks(input: {
  plant: SchedulePlantLike;
  species: ScheduleSpeciesLike | undefined;
  /** Mọi việc của cây, đủ mọi trạng thái. */
  tasks: readonly ScheduledTaskLike[];
  today: string;
}): PlannedTask[] | null {
  const { plant, species, tasks, today } = input;
  if (plant.status !== 'active' || !species) return null;
  const position = species.stages.findIndex((s) => s.key === plant.currentStageKey);
  const stage = species.stages[position];
  if (!stage) return null;

  const datesByTemplate = new Map<string, string[]>();
  for (const task of tasks) {
    if (task.plantId !== plant.id || task.stageKey !== stage.key || !isGeneratedTask(task)) {
      continue;
    }
    const dates = datesByTemplate.get(task.templateId!) ?? [];
    dates.push(task.occurrenceDate!);
    datesByTemplate.set(task.templateId!, dates);
  }

  const planned: PlannedTask[] = [];
  const planOnce = (id: string, type: string, title: string, offset: MeasureLike) => {
    if (datesByTemplate.has(id)) return;
    const bounds = attempt(() => resolveDurationBounds(offset.values));
    if (!bounds) return;
    const date = addDays(plant.stageEnteredOn, bounds.minDays);
    planned.push({
      templateId: id,
      type,
      title,
      dueDate: date,
      occurrenceDate: date,
      uniqueBy: 'template',
    });
  };

  // R4: giai đoạn cuối không có giai đoạn kế tiếp để chuyển nên không có việc kiểm tra (Q1).
  if (position < species.stages.length - 1) {
    planOnce(STAGE_CHECK_TEMPLATE_ID, STAGE_CHECK_TYPE, STAGE_CHECK_TITLE, stage.duration);
  }
  for (const template of stage.tasks) {
    const { schedule } = template;
    if (schedule.type === 'once') {
      planOnce(template.id, template.type, template.title, schedule.offsetDays);
      continue;
    }
    // FR-6: không có nguồn về tần suất tưới thì không có lịch tưới tự động.
    if (template.type === 'water' && !species.water.frequency) continue;
    const repeated = attempt(() =>
      planRepeat(
        { ...template, schedule },
        plant.stageEnteredOn,
        today,
        datesByTemplate.get(template.id) ?? [],
      ),
    );
    if (repeated) planned.push(...repeated);
  }
  return planned;
}

/** Có việc engine còn pending của giai đoạn khác giai đoạn hiện tại (FR-10). */
export function hasStrayTasks(
  plant: SchedulePlantLike,
  tasks: readonly ScheduledTaskLike[],
): boolean {
  return tasks.some(
    (task) =>
      task.plantId === plant.id &&
      task.status === 'pending' &&
      isGeneratedTask(task) &&
      task.stageKey !== plant.currentStageKey,
  );
}

/**
 * FR-9 (R5): trong các lần quá hạn còn pending của cùng (cây, giai đoạn, mẫu), giữ lần có hạn muộn nhất
 * (bằng nhau thì ngày gốc muộn nhất), trả các lần còn lại để app tự bỏ qua.
 * Việc một lần và R4 chỉ có tối đa một bản ghi mỗi khoá nên không bao giờ nằm trong kết quả.
 */
export function supersededTasks<T extends ScheduledTaskLike>(
  tasks: readonly T[],
  today: string,
): T[] {
  const kept = new Map<string, T>();
  const superseded: T[] = [];
  for (const task of tasks) {
    if (task.status !== 'pending' || !isGeneratedTask(task) || isStageCheck(task)) continue;
    if (compareLocalDates(task.dueDate, today) >= 0) continue;
    const key = JSON.stringify([task.plantId, task.stageKey, task.templateId]);
    const current = kept.get(key);
    if (!current) {
      kept.set(key, task);
      continue;
    }
    const newer =
      compareLocalDates(task.dueDate, current.dueDate) ||
      compareLocalDates(task.occurrenceDate!, current.occurrenceDate!);
    superseded.push(newer > 0 ? current : task);
    if (newer > 0) kept.set(key, task);
  }
  return superseded;
}

export interface TaskGroups<T> {
  overdue: T[];
  today: T[];
  upcoming: T[];
}

/**
 * FR-19: chia việc pending theo hạn, giữ thứ tự đầu vào (repository đã sắp theo hạn rồi ngày tạo).
 * Đã áp R5, nên số đếm vẫn đúng cả khi lần đồng bộ gần nhất lỗi.
 */
export function groupTasks<T extends ScheduledTaskLike>(
  tasks: readonly T[],
  today: string,
): TaskGroups<T> {
  const hidden = new Set(supersededTasks(tasks, today).map((task) => task.id));
  const groups: TaskGroups<T> = { overdue: [], today: [], upcoming: [] };
  for (const task of tasks) {
    if (task.status !== 'pending' || hidden.has(task.id)) continue;
    const days = diffDays(today, task.dueDate);
    if (days < 0) groups.overdue.push(task);
    else if (days === 0) groups.today.push(task);
    else if (days <= UPCOMING_DAYS) groups.upcoming.push(task);
  }
  return groups;
}

/** FR-31 (R10): số trên badge = quá hạn + hôm nay. */
export function dueCount(tasks: readonly ScheduledTaskLike[], today: string): number {
  const groups = groupTasks(tasks, today);
  return groups.overdue.length + groups.today.length;
}

/** FR-29: hôm nay đã quá ngày vào + maxDays + 7, giai đoạn không phải cuối. */
export function isStageSlow(
  stages: readonly { readonly key: string; readonly duration: MeasureLike }[],
  plant: Pick<SchedulePlantLike, 'currentStageKey' | 'stageEnteredOn'>,
  today: string,
): boolean {
  const position = stages.findIndex((s) => s.key === plant.currentStageKey);
  if (position < 0 || position === stages.length - 1) return false;
  const bounds = attempt(() => resolveDurationBounds(stages[position]!.duration.values));
  if (!bounds) return false;
  return diffDays(plant.stageEnteredOn, today) > bounds.maxDays + STAGE_SLOW_GRACE_DAYS;
}
