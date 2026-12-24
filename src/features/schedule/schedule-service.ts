/**
 * Dịch vụ lịch việc (T6): đồng bộ lịch (FR-14, FR-15) và thao tác của người dùng trên việc (FR-24 đến FR-32).
 * Quy tắc tính nằm ở `src/domain/care-schedule.ts`. Chống trùng và điều kiện "còn pending" nằm trong transaction
 * của repository, nên chạy nhiều lần, song song hay ở nhiều tab đều cho cùng kết quả.
 */
import {
  DataError,
  type CareTask,
  type CareTaskPatch,
  type DataRepositories,
  type UserPlant,
} from '../../data';
import {
  hasStrayTasks,
  planMissingTasks,
  STAGE_CHECK_RETRY_DAYS,
  supersededTasks,
  type ScheduleSpeciesLike,
} from '../../domain/care-schedule';
import { addDays } from '../../domain/local-date';
import { nowIsoString } from '../../lib/today';

export type SpeciesLookup<T extends ScheduleSpeciesLike = ScheduleSpeciesLike> = (
  slug: string,
) => T | undefined;

/** FR-14: đồng bộ lịch một cây. Không có gì thay đổi thì không ghi gì (FR-15). */
export async function syncPlantSchedule(
  repos: DataRepositories,
  plant: UserPlant,
  species: ScheduleSpeciesLike | undefined,
  today: string,
): Promise<void> {
  if (plant.status !== 'active') return;
  let tasks = await repos.careTasks.listByPlant(plant.id);
  const missing = planMissingTasks({ plant, species, tasks, today });
  if (missing && (missing.length > 0 || hasStrayTasks(plant, tasks))) {
    await repos.careTasks.applyGenerated({
      plantId: plant.id,
      stageKey: plant.currentStageKey,
      tasks: missing,
    });
    // Đọc lại để R5 tính cả việc vừa sinh (ở đây hoặc ở tab khác).
    tasks = await repos.careTasks.listByPlant(plant.id);
  }
  const superseded = supersededTasks(tasks, today);
  if (superseded.length > 0) {
    const patch: CareTaskPatch = {
      status: 'skipped',
      autoSkipped: true,
      completedAt: nowIsoString(),
    };
    await repos.careTasks.updatePending(
      superseded.map((task) => ({ id: task.id, patch, expectedDueDate: task.dueDate })),
    );
  }
}

/**
 * Đồng bộ mọi cây đang trồng. Lỗi ở một cây không chặn cây khác (FR-16). Trả số cây bị lỗi.
 * Không đọc được danh sách cây thì ném lỗi.
 */
export async function syncAllSchedules(
  repos: DataRepositories,
  getSpecies: SpeciesLookup,
  today: string,
): Promise<number> {
  const plants = await repos.plants.list({ status: ['active'] });
  let failed = 0;
  for (const plant of plants) {
    try {
      await syncPlantSchedule(repos, plant, getSpecies(plant.speciesSlug), today);
    } catch {
      failed += 1;
    }
  }
  return failed;
}

/** FR-25: chỉ áp khi việc còn pending và hạn đúng như đang hiển thị. Trả null khi việc đã đổi ở nơi khác. */
async function changePending(
  repos: DataRepositories,
  task: CareTask,
  patch: CareTaskPatch,
): Promise<CareTask | null> {
  const [updated] = await repos.careTasks.updatePending([
    { id: task.id, patch, expectedDueDate: task.dueDate },
  ]);
  return updated ?? null;
}

export function completeTask(repos: DataRepositories, task: CareTask): Promise<CareTask | null> {
  return changePending(repos, task, { status: 'done', completedAt: nowIsoString() });
}

export function skipTask(repos: DataRepositories, task: CareTask): Promise<CareTask | null> {
  return changePending(repos, task, {
    status: 'skipped',
    completedAt: nowIsoString(),
    autoSkipped: false,
  });
}

/** R6: dời sang ngày mai. Ngày gốc và các việc khác không đổi. */
export function postponeTask(
  repos: DataRepositories,
  task: CareTask,
  today: string,
): Promise<CareTask | null> {
  return changePending(repos, task, { dueDate: addDays(today, 1) });
}

/** R4, nút [Chưa]: kiểm tra lại sau 3 ngày kể từ ngày bấm (Q4). */
export function deferStageCheck(
  repos: DataRepositories,
  task: CareTask,
  today: string,
): Promise<CareTask | null> {
  return changePending(repos, task, { dueDate: addDays(today, STAGE_CHECK_RETRY_DAYS) });
}

export interface AddTaskInput {
  plantId: string;
  title: string;
  dueDate: string;
}

/** FR-32: việc người dùng tự thêm. Không gắn giai đoạn nên chuyển giai đoạn không huỷ. */
export async function addUserTask(
  repos: DataRepositories,
  { plantId, title, dueDate }: AddTaskInput,
): Promise<CareTask> {
  const plant = await repos.plants.getById(plantId);
  if (plant?.status !== 'active') {
    throw new DataError('MISSING_REFERENCE', `UserPlant ${plantId} is not active`);
  }
  return repos.careTasks.create({
    plantId,
    templateId: null,
    stageKey: null,
    type: 'other',
    title,
    dueDate,
    status: 'pending',
    completedAt: null,
    origin: 'user',
  });
}
