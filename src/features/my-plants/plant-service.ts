/**
 * Dịch vụ "cây của tôi" (T5): tạo, chuyển giai đoạn (R3), kết thúc (R7), xoá (R8), sửa.
 * Chỉ dùng repository qua entry công khai `src/data` (A1). Quy tắc tính nằm ở `src/domain` (A3).
 *
 * Repository không có transaction nhiều bảng (RR2), nên thao tác nhiều bước ghi theo thứ tự an toàn và khi lỗi
 * thì tự dọn/hoàn tác phần đã ghi (best effort), rồi ném lại lỗi gốc để UI báo.
 *
 * T6: nơi gọi truyền loại cây thì `createPlant` và `transitionStage` tạo luôn lịch việc. Tạo lịch lỗi không làm
 * hỏng thao tác chính, lần đồng bộ sau tự bù (Q12).
 */
import {
  DataError,
  isDataError,
  type CareTaskPatch,
  type DataRepositories,
  type NewPhoto,
  type StageHistory,
  type UserPlant,
} from '../../data';
import {
  planEndPlant,
  planStageTransition,
  type EndReason,
  type TransitionRefusal,
} from '../../domain/plant-lifecycle';
import type { ScheduleSpeciesLike } from '../../domain/care-schedule';
import { nowIsoString } from '../../lib/today';
import { syncPlantSchedule } from '../schedule/schedule-service';

type RefusalReason =
  | TransitionRefusal
  | 'not-active'
  /** Cây đã sang giai đoạn khác ở nơi khác (vd tab khác) kể từ lúc hiển thị. */
  | 'stale';

/** Thao tác bị từ chối theo quy tắc (không đổi dữ liệu nào). */
export class PlantActionRefusedError extends Error {
  readonly reason: RefusalReason;

  constructor(reason: RefusalReason) {
    super(`Plant action refused: ${reason}`);
    this.name = 'PlantActionRefusedError';
    this.reason = reason;
  }
}

/** Chạy lần lượt các bước dọn/hoàn tác, bỏ qua lỗi của từng bước (lỗi gốc mới là lỗi cần báo). */
async function runCompensations(steps: Array<() => Promise<unknown>>): Promise<void> {
  for (const step of steps.reverse()) {
    try {
      await step();
    } catch {
      // Bỏ qua: đã cố hết sức, lỗi gốc vẫn được ném ra.
    }
  }
}

/** FR-16: tạo lịch ngay sau khi đã lưu cây. Lỗi thì bỏ qua, lần đồng bộ sau tự bù. */
async function createScheduleBestEffort(
  repos: DataRepositories,
  plant: UserPlant,
  species: ScheduleSpeciesLike | undefined,
  today: string,
): Promise<void> {
  if (!species) return;
  try {
    await syncPlantSchedule(repos, plant, species, today);
  } catch {
    // Đã lưu xong thao tác chính. Lịch được tạo bù ở lần đồng bộ kế tiếp.
  }
}

export interface CreatePlantInput {
  speciesSlug: string;
  name: string;
  startDate: string;
  plantingMethod: string;
  location: string | null;
  currentStageKey: string;
  stageEnteredOn: string;
  /** Ảnh đại diện đã xử lý (tuỳ chọn). */
  photo: NewPhoto | null;
}

/**
 * FR-14/FR-15: tạo 1 Photo (nếu có), 1 UserPlant đang trồng, 1 StageHistory đang mở.
 * T6: có `schedule` thì tạo lịch việc của giai đoạn đầu.
 * Lỗi ở bất kỳ bước nào thì dọn mọi bản ghi của lần lưu này rồi ném lại lỗi gốc.
 */
export async function createPlant(
  repos: DataRepositories,
  input: CreatePlantInput,
  schedule?: { species: ScheduleSpeciesLike; today: string },
): Promise<UserPlant> {
  const cleanup: Array<() => Promise<unknown>> = [];
  let plant: UserPlant;
  try {
    let coverPhotoId: string | null = null;
    if (input.photo) {
      const photo = await repos.photos.create(input.photo);
      coverPhotoId = photo.id;
      cleanup.push(() => repos.photos.delete(photo.id));
    }
    plant = await repos.plants.create({
      speciesSlug: input.speciesSlug,
      name: input.name,
      startDate: input.startDate,
      plantingMethod: input.plantingMethod,
      location: input.location,
      coverPhotoId,
      currentStageKey: input.currentStageKey,
      stageEnteredOn: input.stageEnteredOn,
      status: 'active',
      endReason: null,
      endedOn: null,
    });
    // plants.delete xoá kèm dữ liệu con và ảnh đại diện không còn tham chiếu (R8).
    const plantId = plant.id;
    cleanup.push(() => repos.plants.delete(plantId));
    await repos.stageHistory.create({
      plantId: plant.id,
      stageKey: input.currentStageKey,
      enteredOn: input.stageEnteredOn,
      exitedOn: null,
    });
  } catch (error) {
    await runCompensations(cleanup);
    throw error;
  }
  if (schedule) await createScheduleBestEffort(repos, plant, schedule.species, schedule.today);
  return plant;
}

async function getPlantOrThrow(repos: DataRepositories, plantId: string): Promise<UserPlant> {
  const plant = await repos.plants.getById(plantId);
  if (!plant) throw new DataError('NOT_FOUND', `UserPlant ${plantId} does not exist`);
  return plant;
}

/** Huỷ (hoặc hoàn thành) việc còn pending, đóng StageHistory, có hoàn tác khi bước sau lỗi. */
async function applyCancelAndClose(
  repos: DataRepositories,
  taskChanges: ReadonlyArray<{ id: string; patch: CareTaskPatch }>,
  closeHistory: readonly StageHistory[],
  today: string,
  compensations: Array<() => Promise<unknown>>,
): Promise<void> {
  if (taskChanges.length > 0) {
    // Chỉ đổi việc còn pending lúc ghi: việc vừa được xử lý ở tab khác giữ nguyên.
    const changed = await repos.careTasks.updatePending([...taskChanges]);
    compensations.push(() =>
      repos.careTasks.updateMany(
        changed.map(({ id }) => ({ id, patch: { status: 'pending', completedAt: null } })),
      ),
    );
  }
  for (const history of closeHistory) {
    await repos.stageHistory.update(history.id, { exitedOn: today });
    compensations.push(() => repos.stageHistory.update(history.id, { exitedOn: null }));
  }
}

const CANCELLED: CareTaskPatch = { status: 'cancelled', completedAt: null };

export interface TransitionOptions {
  /** Giai đoạn đang hiển thị khi người dùng xác nhận. Cây đã ở giai đoạn khác thì từ chối ('stale'). */
  expectedStageKey?: string;
  /** Việc kiểm tra chuyển giai đoạn (R4) được trả lời [Đã có]: thành 'done' thay vì 'cancelled' (FR-27). */
  completeTaskId?: string;
  /** Loại cây, để tạo lịch của giai đoạn mới. */
  species?: ScheduleSpeciesLike;
}

/**
 * R3 (FR-34 đến FR-37): chuyển sang giai đoạn kế tiếp ngày `today`.
 * Bị từ chối (giai đoạn cuối, cây đã kết thúc, chưa tới ngày bắt đầu...) thì ném PlantActionRefusedError,
 * không đổi dữ liệu.
 */
export async function transitionStage(
  repos: DataRepositories,
  plantId: string,
  stages: readonly { readonly key: string }[],
  today: string,
  options: TransitionOptions = {},
): Promise<UserPlant> {
  const plant = await getPlantOrThrow(repos, plantId);
  if (
    options.expectedStageKey !== undefined &&
    plant.status === 'active' &&
    plant.currentStageKey !== options.expectedStageKey
  ) {
    throw new PlantActionRefusedError('stale');
  }
  const [tasks, history] = await Promise.all([
    repos.careTasks.listByPlant(plantId),
    repos.stageHistory.listByPlant(plantId),
  ]);
  const plan = planStageTransition({ plant, stages, tasks, history, today });
  if (!plan.ok) throw new PlantActionRefusedError(plan.reason);

  const taskChanges = plan.cancelTaskIds.map((id) => ({
    id,
    patch:
      id === options.completeTaskId
        ? ({ status: 'done', completedAt: nowIsoString() } satisfies CareTaskPatch)
        : CANCELLED,
  }));
  const compensations: Array<() => Promise<unknown>> = [];
  let updated: UserPlant;
  try {
    const toClose = history.filter((h) => plan.closeHistoryIds.includes(h.id));
    await applyCancelAndClose(repos, taskChanges, toClose, today, compensations);
    const created = await repos.stageHistory.create({ plantId, ...plan.newHistory });
    compensations.push(() => repos.stageHistory.delete(created.id));
    updated = await repos.plants.update(plantId, plan.plantPatch);
  } catch (error) {
    await runCompensations(compensations);
    throw error;
  }
  await createScheduleBestEffort(repos, updated, options.species, today);
  return updated;
}

/**
 * R7 (FR-38, FR-39): kết thúc cây ngày `today`. Huỷ MỌI việc pending của cây, đóng StageHistory đang mở.
 * Cây đã kết thúc thì ném PlantActionRefusedError('not-active'), không đổi dữ liệu.
 */
export async function endPlant(
  repos: DataRepositories,
  plantId: string,
  reason: EndReason,
  note: string | null,
  today: string,
): Promise<UserPlant> {
  const plant = await getPlantOrThrow(repos, plantId);
  const [tasks, history] = await Promise.all([
    repos.careTasks.listByPlant(plantId),
    repos.stageHistory.listByPlant(plantId),
  ]);
  const plan = planEndPlant({ plant, reason, note, tasks, history, today });
  if (!plan.ok) throw new PlantActionRefusedError(plan.reason);

  const compensations: Array<() => Promise<unknown>> = [];
  try {
    const toClose = history.filter((h) => plan.closeHistoryIds.includes(h.id));
    const taskChanges = plan.cancelTaskIds.map((id) => ({ id, patch: CANCELLED }));
    await applyCancelAndClose(repos, taskChanges, toClose, today, compensations);
    return await repos.plants.update(plantId, plan.plantPatch);
  } catch (error) {
    await runCompensations(compensations);
    throw error;
  }
}

/** R8 (FR-41): xoá cây kèm dữ liệu con và ảnh không còn tham chiếu, trong một transaction của repository. */
export async function deletePlant(repos: DataRepositories, plantId: string): Promise<void> {
  await repos.plants.delete(plantId);
}

export type CoverChange =
  { kind: 'keep' } | { kind: 'remove' } | { kind: 'replace'; photo: NewPhoto };

export interface EditPlantInput {
  name: string;
  location: string | null;
  cover: CoverChange;
}

/**
 * FR-46: chỉ cập nhật `name`, `location`, `coverPhotoId`. Ảnh cũ bị repository xoá nếu không còn tham chiếu.
 * Cập nhật lỗi sau khi đã tạo ảnh mới thì dọn ảnh mới, cây giữ ảnh cũ.
 */
export async function editPlant(
  repos: DataRepositories,
  plantId: string,
  input: EditPlantInput,
): Promise<UserPlant> {
  const plant = await getPlantOrThrow(repos, plantId);
  if (plant.status !== 'active') throw new PlantActionRefusedError('not-active');

  let coverPhotoId = plant.coverPhotoId;
  let newPhotoId: string | null = null;
  if (input.cover.kind === 'remove') coverPhotoId = null;
  try {
    if (input.cover.kind === 'replace') {
      const photo = await repos.photos.create(input.cover.photo);
      newPhotoId = photo.id;
      coverPhotoId = photo.id;
    }
    return await repos.plants.update(plantId, {
      name: input.name,
      location: input.location,
      coverPhotoId,
    });
  } catch (error) {
    if (newPhotoId !== null) {
      const id = newPhotoId;
      await runCompensations([() => repos.photos.delete(id)]);
    }
    throw error;
  }
}

/** Thông báo lỗi lưu cho người dùng (FR-15). */
export function saveErrorMessage(error: unknown, fallback: string): string {
  if (isDataError(error, 'QUOTA_EXCEEDED')) {
    return 'Bộ nhớ trình duyệt đã đầy. Hãy xoá bớt ảnh hoặc cây cũ rồi thử lại.';
  }
  if (error instanceof PlantActionRefusedError && error.reason === 'stale') {
    return 'Cây đã được chuyển giai đoạn ở nơi khác. Hãy đóng hộp thoại và xem lại.';
  }
  return fallback;
}
