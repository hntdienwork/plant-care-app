/**
 * Dịch vụ "cây của tôi" (T5): tạo, chuyển giai đoạn (R3), kết thúc (R7), xoá (R8), sửa.
 * Chỉ dùng repository qua entry công khai `src/data` (A1). Quy tắc tính nằm ở `src/domain` (A3).
 *
 * Repository không có transaction nhiều bảng (RR2), nên thao tác nhiều bước ghi theo thứ tự an toàn và khi lỗi
 * thì tự dọn/hoàn tác phần đã ghi (best effort), rồi ném lại lỗi gốc để UI báo.
 *
 * Điểm móc cho T6 (lịch việc): sau `createPlant` và sau `transitionStage` (xem chú thích "T6").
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

/** Thao tác bị từ chối theo quy tắc (không đổi dữ liệu nào). */
export class PlantActionRefusedError extends Error {
  readonly reason: TransitionRefusal | 'not-active';

  constructor(reason: TransitionRefusal | 'not-active') {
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
 * FR-14/FR-15: tạo 1 Photo (nếu có), 1 UserPlant đang trồng, 1 StageHistory đang mở. Không tạo CareTask (Q1).
 * Lỗi ở bất kỳ bước nào thì dọn mọi bản ghi của lần lưu này rồi ném lại lỗi gốc.
 */
export async function createPlant(
  repos: DataRepositories,
  input: CreatePlantInput,
): Promise<UserPlant> {
  const cleanup: Array<() => Promise<unknown>> = [];
  try {
    let coverPhotoId: string | null = null;
    if (input.photo) {
      const photo = await repos.photos.create(input.photo);
      coverPhotoId = photo.id;
      cleanup.push(() => repos.photos.delete(photo.id));
    }
    const plant = await repos.plants.create({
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
    cleanup.push(() => repos.plants.delete(plant.id));
    await repos.stageHistory.create({
      plantId: plant.id,
      stageKey: input.currentStageKey,
      enteredOn: input.stageEnteredOn,
      exitedOn: null,
    });
    // T6: tạo lịch việc cho cây mới ở đây.
    return plant;
  } catch (error) {
    await runCompensations(cleanup);
    throw error;
  }
}

async function getPlantOrThrow(repos: DataRepositories, plantId: string): Promise<UserPlant> {
  const plant = await repos.plants.getById(plantId);
  if (!plant) throw new DataError('NOT_FOUND', `UserPlant ${plantId} does not exist`);
  return plant;
}

/** Huỷ việc, đóng StageHistory, có hoàn tác khi bước sau lỗi. */
async function applyCancelAndClose(
  repos: DataRepositories,
  cancelTaskIds: readonly string[],
  closeHistory: readonly StageHistory[],
  today: string,
  compensations: Array<() => Promise<unknown>>,
): Promise<void> {
  if (cancelTaskIds.length > 0) {
    const cancelled: CareTaskPatch = { status: 'cancelled', completedAt: null };
    await repos.careTasks.updateMany(cancelTaskIds.map((id) => ({ id, patch: cancelled })));
    compensations.push(() =>
      repos.careTasks.updateMany(
        cancelTaskIds.map((id) => ({ id, patch: { status: 'pending', completedAt: null } })),
      ),
    );
  }
  for (const history of closeHistory) {
    await repos.stageHistory.update(history.id, { exitedOn: today });
    compensations.push(() => repos.stageHistory.update(history.id, { exitedOn: null }));
  }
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
): Promise<UserPlant> {
  const plant = await getPlantOrThrow(repos, plantId);
  const [tasks, history] = await Promise.all([
    repos.careTasks.listByPlant(plantId),
    repos.stageHistory.listByPlant(plantId),
  ]);
  const plan = planStageTransition({ plant, stages, tasks, history, today });
  if (!plan.ok) throw new PlantActionRefusedError(plan.reason);

  const compensations: Array<() => Promise<unknown>> = [];
  try {
    const toClose = history.filter((h) => plan.closeHistoryIds.includes(h.id));
    await applyCancelAndClose(repos, plan.cancelTaskIds, toClose, today, compensations);
    const created = await repos.stageHistory.create({ plantId, ...plan.newHistory });
    compensations.push(() => repos.stageHistory.delete(created.id));
    const updated = await repos.plants.update(plantId, plan.plantPatch);
    // T6: tạo lịch việc của giai đoạn mới ở đây.
    return updated;
  } catch (error) {
    await runCompensations(compensations);
    throw error;
  }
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
    await applyCancelAndClose(repos, plan.cancelTaskIds, toClose, today, compensations);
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
  return fallback;
}
