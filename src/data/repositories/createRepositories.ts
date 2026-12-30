import { SETTINGS_KEY, type EngineOps, type StorageEngine, type StoredSettings } from './engine';
import { DataError } from './errors';
import { createUuidGenerator } from './ids';
import { USER_TABLES, type TableName } from './schema';
import {
  CARE_TASK_STATUSES,
  PLANT_STATUSES,
  type CareTask,
  type CareTaskDueDateQuery,
  type CareTaskPatch,
  type DataRepositories,
  type JournalEntry,
  type NewCareTask,
  type NewPhoto,
  type Photo,
  type RepositoryClockOptions,
  type Settings,
  type StageHistory,
  type UserPlant,
} from './types';
import {
  assertCreateInput,
  assertEnumListArg,
  assertFilterObject,
  assertIdArg,
  assertIdListArg,
  assertOptionalLocalDateArg,
  assertPatch,
  assertRecord,
  assertSnapshot,
  CARE_TASK_SPEC,
  JOURNAL_SPEC,
  PHOTO_EXTRA_FIELDS,
  PHOTO_SPEC,
  PLANT_SPEC,
  SETTINGS_SPEC,
  STAGE_HISTORY_SPEC,
} from './validation';

/** Sao chép bản ghi: object mới, mảng mới. Blob bất biến nên dùng lại được. */
function cloneRecord<T extends object>(record: T): T {
  const copy = { ...record } as Record<string, unknown>;
  for (const [key, value] of Object.entries(copy)) {
    if (Array.isArray(value)) copy[key] = [...(value as unknown[])];
  }
  return copy as T;
}

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

const byPlantOrder = (a: UserPlant, b: UserPlant) =>
  compareStrings(a.createdAt, b.createdAt) || compareStrings(a.id, b.id);
const byStageOrder = (a: StageHistory, b: StageHistory) =>
  compareStrings(a.enteredOn, b.enteredOn) ||
  compareStrings(a.createdAt, b.createdAt) ||
  compareStrings(a.id, b.id);
const byTaskOrder = (a: CareTask, b: CareTask) =>
  compareStrings(a.dueDate, b.dueDate) ||
  compareStrings(a.createdAt, b.createdAt) ||
  compareStrings(a.id, b.id);
const byJournalOrder = (a: JournalEntry, b: JournalEntry) =>
  compareStrings(b.date, a.date) ||
  compareStrings(b.createdAt, a.createdAt) ||
  compareStrings(a.id, b.id);

/** Các bảng cần khi kiểm tra/dọn tham chiếu ảnh. */
const PHOTO_REF_TABLES: readonly TableName[] = ['plants', 'journal', 'photos'];

/**
 * Tạo bộ repository từ một StorageEngine. Mọi quy tắc (kiểm tra cấu trúc, tham chiếu,
 * R8, dọn ảnh, thứ tự danh sách) nằm ở đây nên mọi implementation hành xử giống nhau.
 */
export function createRepositories(
  engine: StorageEngine,
  options: RepositoryClockOptions = {},
): DataRepositories {
  const now = options.now ?? (() => new Date());
  const newId = options.newId ?? createUuidGenerator();

  const nowIso = (): string => now().toISOString();
  /** updatedAt mới không bao giờ lùi so với giá trị cũ (đồng hồ máy có thể bị chỉnh lùi). */
  const nextUpdatedAt = (previous: string): string => {
    const t = nowIso();
    return t > previous ? t : previous;
  };

  async function assertPlantExists(ops: EngineOps, plantId: string): Promise<void> {
    if (!(await ops.get('plants', plantId))) {
      throw new DataError('MISSING_REFERENCE', `UserPlant ${plantId} does not exist`);
    }
  }

  async function assertPhotosExist(ops: EngineOps, ids: readonly string[]): Promise<void> {
    if (ids.length === 0) return;
    const found = await ops.getMany('photos', ids);
    const missing = ids.filter((_, i) => found[i] === undefined);
    if (missing.length > 0) {
      throw new DataError('MISSING_REFERENCE', `Photo ${missing.join(', ')} does not exist`);
    }
  }

  async function isPhotoReferenced(ops: EngineOps, photoId: string): Promise<boolean> {
    const asCover = await ops.count('plants', 'coverPhotoId', photoId);
    if (asCover > 0) return true;
    return (await ops.count('journal', 'photoIds', photoId)) > 0;
  }

  /** Xoá các ảnh trong danh sách ứng viên mà không còn UserPlant hay JournalEntry nào tham chiếu. */
  async function removeOrphanPhotos(
    ops: EngineOps,
    candidates: Iterable<string | null>,
  ): Promise<void> {
    for (const photoId of new Set(candidates)) {
      if (photoId === null) continue;
      if (!(await isPhotoReferenced(ops, photoId))) {
        await ops.delete('photos', photoId);
      }
    }
  }

  function notFound(entity: string, id: string): DataError {
    return new DataError('NOT_FOUND', `${entity} ${id} does not exist`);
  }

  /** T7 (R7): cây phải còn và đang trồng, kiểm trong cùng transaction với thao tác ghi. */
  async function assertPlantActive(ops: EngineOps, plantId: string): Promise<void> {
    const plant = await ops.get('plants', plantId);
    if (!plant) throw new DataError('MISSING_REFERENCE', `UserPlant ${plantId} does not exist`);
    if (plant.status !== 'active') {
      throw new DataError('PLANT_NOT_ACTIVE', `UserPlant ${plantId} is not active`);
    }
  }

  /** Xây bản ghi Photo mới (đã kiểm tra cấu trúc). */
  function buildPhoto(input: NewPhoto): Photo {
    assertCreateInput(PHOTO_SPEC, input);
    const t = nowIso();
    const blob: unknown = input.blob;
    const thumbnail: unknown = input.thumbnail;
    const sizeBytes =
      blob instanceof Blob && thumbnail instanceof Blob ? blob.size + thumbnail.size : -1;
    const record: Photo = { id: newId(), createdAt: t, updatedAt: t, ...input, sizeBytes };
    assertRecord(PHOTO_SPEC, record, PHOTO_EXTRA_FIELDS);
    return record;
  }

  /** Ghi các ảnh mới trong transaction đang mở, trả id theo thứ tự đầu vào. */
  async function putNewPhotos(ops: EngineOps, inputs: readonly NewPhoto[]): Promise<string[]> {
    const ids: string[] = [];
    for (const input of inputs) {
      const photo = buildPhoto(input);
      await ops.put('photos', photo);
      ids.push(photo.id);
    }
    return ids;
  }

  function assertNewPhotosArg(newPhotos: unknown): void {
    if (!Array.isArray(newPhotos)) {
      throw new DataError('VALIDATION', 'JournalEntry: newPhotos must be an array');
    }
  }

  /** Xây bản ghi CareTask mới (đã kiểm tra cấu trúc, chưa kiểm tham chiếu). */
  function buildCareTask(input: NewCareTask, timestamp: string): CareTask {
    assertCreateInput(CARE_TASK_SPEC, input);
    const record = cloneRecord({
      id: newId(),
      createdAt: timestamp,
      updatedAt: timestamp,
      occurrenceDate: null,
      autoSkipped: false,
      ...input,
    }) as CareTask;
    assertRecord(CARE_TASK_SPEC, record);
    return record;
  }

  function applyCareTaskPatch(existing: CareTask, patch: CareTaskPatch): CareTask {
    const next = cloneRecord({
      ...existing,
      ...patch,
      updatedAt: nextUpdatedAt(existing.updatedAt),
    }) as CareTask;
    assertRecord(CARE_TASK_SPEC, next);
    return next;
  }

  /** Việc do engine lịch sinh (T6). Bản ghi trước version 2 có occurrenceDate null nên không tính. */
  const isGenerated = (t: CareTask): boolean =>
    t.origin === 'auto' && t.templateId !== null && t.occurrenceDate !== null;

  const repositories: DataRepositories = {
    plants: {
      async create(input) {
        assertCreateInput(PLANT_SPEC, input);
        const t = nowIso();
        const record = cloneRecord({ id: newId(), createdAt: t, updatedAt: t, ...input });
        assertRecord(PLANT_SPEC, record);
        return engine.write(['plants', 'photos'], async (ops) => {
          if (record.coverPhotoId !== null) await assertPhotosExist(ops, [record.coverPhotoId]);
          await ops.put('plants', record);
          return cloneRecord(record);
        });
      },

      async getById(id) {
        assertIdArg('UserPlant', id);
        const found = await engine.read(['plants'], (ops) => ops.get('plants', id));
        return found ? cloneRecord(found) : null;
      },

      async list(filter) {
        assertFilterObject('UserPlant', filter);
        const statuses = filter?.status;
        if (statuses !== undefined) assertEnumListArg('UserPlant', statuses, PLANT_STATUSES);
        const all = await engine.read(['plants'], (ops) => ops.all('plants'));
        return all
          .filter((p) => statuses === undefined || statuses.includes(p.status))
          .sort(byPlantOrder)
          .map(cloneRecord);
      },

      async update(id, patch) {
        assertIdArg('UserPlant', id);
        assertPatch(PLANT_SPEC, patch);
        return engine.write(PHOTO_REF_TABLES, async (ops) => {
          const existing = await ops.get('plants', id);
          if (!existing) throw notFound('UserPlant', id);
          const next = cloneRecord({
            ...existing,
            ...patch,
            updatedAt: nextUpdatedAt(existing.updatedAt),
          });
          assertRecord(PLANT_SPEC, next);
          if (next.coverPhotoId !== null && next.coverPhotoId !== existing.coverPhotoId) {
            await assertPhotosExist(ops, [next.coverPhotoId]);
          }
          await ops.put('plants', next);
          if (existing.coverPhotoId !== next.coverPhotoId) {
            await removeOrphanPhotos(ops, [existing.coverPhotoId]);
          }
          return cloneRecord(next);
        });
      },

      async transitionStage(id, { fromStageKey, toStageKey, date, completeTaskId }) {
        assertIdArg('UserPlant', id);
        return engine.write(['plants', 'stageHistory', 'careTasks'], async (ops) => {
          const plant = await ops.get('plants', id);
          if (!plant) throw notFound('UserPlant', id);
          if (plant.status !== 'active') {
            throw new DataError('PLANT_NOT_ACTIVE', `UserPlant ${id} is not active`);
          }
          if (plant.currentStageKey !== fromStageKey) {
            throw new DataError('STAGE_CHANGED', `UserPlant ${id} is no longer in the given stage`);
          }
          const tasks = (await ops.where('careTasks', 'plantId', id))
            .filter((task) => task.status === 'pending' && task.stageKey === fromStageKey)
            .map((task) =>
              applyCareTaskPatch(
                task,
                task.id === completeTaskId
                  ? { status: 'done', completedAt: nowIso() }
                  : { status: 'cancelled' },
              ),
            );
          if (tasks.length > 0) await ops.putMany('careTasks', tasks);

          const open = (await ops.where('stageHistory', 'plantId', id)).filter(
            (row) => row.exitedOn === null,
          );
          for (const row of open) {
            const closed: StageHistory = {
              ...row,
              exitedOn: date > row.enteredOn ? date : row.enteredOn,
              updatedAt: nextUpdatedAt(row.updatedAt),
            };
            assertRecord(STAGE_HISTORY_SPEC, closed);
            await ops.put('stageHistory', closed);
          }
          const t = nowIso();
          const entered: StageHistory = {
            id: newId(),
            createdAt: t,
            updatedAt: t,
            plantId: id,
            stageKey: toStageKey,
            enteredOn: date,
            exitedOn: null,
          };
          assertRecord(STAGE_HISTORY_SPEC, entered);
          await ops.put('stageHistory', entered);

          const next: UserPlant = {
            ...plant,
            currentStageKey: toStageKey,
            stageEnteredOn: date,
            updatedAt: nextUpdatedAt(plant.updatedAt),
          };
          assertRecord(PLANT_SPEC, next);
          await ops.put('plants', next);
          return cloneRecord(next);
        });
      },

      async delete(id) {
        assertIdArg('UserPlant', id);
        // R8: một transaction bao mọi bảng liên quan. Lỗi ở bất kỳ bước nào thì không xoá gì.
        await engine.write(
          ['plants', 'stageHistory', 'careTasks', 'journal', 'photos'],
          async (ops) => {
            const plant = await ops.get('plants', id);
            const entries = await ops.where('journal', 'plantId', id);
            await ops.deleteWhere('careTasks', 'plantId', id);
            await ops.deleteWhere('journal', 'plantId', id);
            await ops.deleteWhere('stageHistory', 'plantId', id);
            if (plant) await ops.delete('plants', id);
            await removeOrphanPhotos(ops, [
              plant?.coverPhotoId ?? null,
              ...entries.flatMap((e) => e.photoIds),
            ]);
          },
        );
      },
    },

    stageHistory: {
      async create(input) {
        assertCreateInput(STAGE_HISTORY_SPEC, input);
        const t = nowIso();
        const record = cloneRecord({ id: newId(), createdAt: t, updatedAt: t, ...input });
        assertRecord(STAGE_HISTORY_SPEC, record);
        return engine.write(['plants', 'stageHistory'], async (ops) => {
          await assertPlantExists(ops, record.plantId);
          await ops.put('stageHistory', record);
          return cloneRecord(record);
        });
      },

      async getById(id) {
        assertIdArg('StageHistory', id);
        const found = await engine.read(['stageHistory'], (ops) => ops.get('stageHistory', id));
        return found ? cloneRecord(found) : null;
      },

      async listByPlant(plantId) {
        assertIdArg('StageHistory', plantId);
        const rows = await engine.read(['stageHistory'], (ops) =>
          ops.where('stageHistory', 'plantId', plantId),
        );
        return rows.sort(byStageOrder).map(cloneRecord);
      },

      async update(id, patch) {
        assertIdArg('StageHistory', id);
        assertPatch(STAGE_HISTORY_SPEC, patch);
        return engine.write(['stageHistory'], async (ops) => {
          const existing = await ops.get('stageHistory', id);
          if (!existing) throw notFound('StageHistory', id);
          const next = cloneRecord({
            ...existing,
            ...patch,
            updatedAt: nextUpdatedAt(existing.updatedAt),
          });
          assertRecord(STAGE_HISTORY_SPEC, next);
          await ops.put('stageHistory', next);
          return cloneRecord(next);
        });
      },

      async delete(id) {
        assertIdArg('StageHistory', id);
        await engine.write(['stageHistory'], (ops) => ops.delete('stageHistory', id));
      },
    },

    careTasks: {
      async create(input) {
        const record = buildCareTask(input, nowIso());
        return engine.write(['plants', 'careTasks'], async (ops) => {
          await assertPlantExists(ops, record.plantId);
          await ops.put('careTasks', record);
          return cloneRecord(record);
        });
      },

      async createMany(inputs) {
        if (!Array.isArray(inputs)) {
          throw new DataError('VALIDATION', 'CareTask: inputs must be an array');
        }
        const t = nowIso();
        const records = inputs.map((input) => buildCareTask(input, t));
        if (records.length === 0) return [];
        return engine.write(['plants', 'careTasks'], async (ops) => {
          for (const plantId of new Set(records.map((r) => r.plantId))) {
            await assertPlantExists(ops, plantId);
          }
          await ops.putMany('careTasks', records);
          return records.map(cloneRecord);
        });
      },

      async getById(id) {
        assertIdArg('CareTask', id);
        const found = await engine.read(['careTasks'], (ops) => ops.get('careTasks', id));
        return found ? cloneRecord(found) : null;
      },

      async update(id, patch) {
        assertIdArg('CareTask', id);
        assertPatch(CARE_TASK_SPEC, patch);
        return engine.write(['careTasks'], async (ops) => {
          const existing = await ops.get('careTasks', id);
          if (!existing) throw notFound('CareTask', id);
          const next = applyCareTaskPatch(existing, patch);
          await ops.put('careTasks', next);
          return cloneRecord(next);
        });
      },

      async updateMany(changes) {
        if (!Array.isArray(changes)) {
          throw new DataError('VALIDATION', 'CareTask: changes must be an array');
        }
        for (const change of changes) {
          if (typeof change !== 'object' || change === null) {
            throw new DataError('VALIDATION', 'CareTask: each change must be an object');
          }
          assertIdArg('CareTask', change.id);
          assertPatch(CARE_TASK_SPEC, change.patch);
        }
        if (changes.length === 0) return [];
        return engine.write(['careTasks'], async (ops) => {
          // Áp lần lượt, id lặp lại thì áp tiếp lên kết quả trước. Lỗi bất kỳ thì cả lô không ghi.
          const working = new Map<string, CareTask>();
          const results: CareTask[] = [];
          for (const { id, patch } of changes) {
            const existing = working.get(id) ?? (await ops.get('careTasks', id));
            if (!existing) throw notFound('CareTask', id);
            const next = applyCareTaskPatch(existing, patch);
            working.set(id, next);
            results.push(cloneRecord(next));
          }
          await ops.putMany('careTasks', [...working.values()]);
          return results;
        });
      },

      async applyGenerated({ plantId, stageKey, tasks }) {
        assertIdArg('CareTask', plantId);
        if (!Array.isArray(tasks)) {
          throw new DataError('VALIDATION', 'CareTask: tasks must be an array');
        }
        const t = nowIso();
        const candidates = tasks.map(({ uniqueBy, ...task }) => ({
          uniqueBy,
          record: buildCareTask(
            { ...task, plantId, stageKey, status: 'pending', completedAt: null, origin: 'auto' },
            t,
          ),
        }));
        return engine.write(['plants', 'careTasks'], async (ops) => {
          const plant = await ops.get('plants', plantId);
          if (!plant || plant.status !== 'active' || plant.currentStageKey !== stageKey) {
            return { applied: false, created: [], cancelled: [] };
          }
          const generated = (await ops.where('careTasks', 'plantId', plantId)).filter(isGenerated);
          const cancelled = generated
            .filter((task) => task.status === 'pending' && task.stageKey !== stageKey)
            .map((task) => applyCareTaskPatch(task, { status: 'cancelled' }));

          const known = generated.filter((task) => task.stageKey === stageKey);
          const created: CareTask[] = [];
          for (const { uniqueBy, record } of candidates) {
            const duplicate = known.some(
              (task) =>
                task.templateId === record.templateId &&
                (uniqueBy === 'template' || task.occurrenceDate === record.occurrenceDate),
            );
            if (duplicate) continue;
            known.push(record);
            created.push(record);
          }
          if (cancelled.length + created.length > 0) {
            await ops.putMany('careTasks', [...cancelled, ...created]);
          }
          return {
            applied: true,
            created: created.map(cloneRecord),
            cancelled: cancelled.map(cloneRecord),
          };
        });
      },

      async updatePending(changes) {
        if (!Array.isArray(changes)) {
          throw new DataError('VALIDATION', 'CareTask: changes must be an array');
        }
        for (const change of changes) {
          assertIdArg('CareTask', change.id);
          assertPatch(CARE_TASK_SPEC, change.patch);
          assertOptionalLocalDateArg('CareTask', 'expectedDueDate', change.expectedDueDate);
        }
        if (changes.length === 0) return [];
        return engine.write(['careTasks'], async (ops) => {
          const existing = await ops.getMany(
            'careTasks',
            changes.map((change) => change.id),
          );
          const updated = new Map<string, CareTask>();
          changes.forEach(({ id, patch, expectedDueDate }, i) => {
            const task = existing[i];
            if (!task || task.status !== 'pending' || updated.has(id)) return;
            if (expectedDueDate !== undefined && task.dueDate !== expectedDueDate) return;
            updated.set(id, applyCareTaskPatch(task, patch));
          });
          if (updated.size > 0) await ops.putMany('careTasks', [...updated.values()]);
          return [...updated.values()].map(cloneRecord);
        });
      },

      async restorePending(id) {
        assertIdArg('CareTask', id);
        return engine.write(['plants', 'careTasks'], async (ops) => {
          const task = await ops.get('careTasks', id);
          if (!task || task.status === 'cancelled') return null;
          const plant = await ops.get('plants', task.plantId);
          if (!plant || plant.status !== 'active') return null;
          if (task.stageKey !== null && task.stageKey !== plant.currentStageKey) return null;
          if (task.status === 'pending') return cloneRecord(task);
          const next = applyCareTaskPatch(task, {
            status: 'pending',
            completedAt: null,
            autoSkipped: false,
          });
          await ops.put('careTasks', next);
          return cloneRecord(next);
        });
      },

      async delete(id) {
        assertIdArg('CareTask', id);
        await engine.write(['careTasks'], (ops) => ops.delete('careTasks', id));
      },

      async listByPlant(plantId, filter) {
        assertIdArg('CareTask', plantId);
        assertFilterObject('CareTask', filter);
        const statuses = filter?.status;
        if (statuses !== undefined) assertEnumListArg('CareTask', statuses, CARE_TASK_STATUSES);
        const rows = await engine.read(['careTasks'], (ops) =>
          ops.where('careTasks', 'plantId', plantId),
        );
        return rows
          .filter((t) => statuses === undefined || statuses.includes(t.status))
          .sort(byTaskOrder)
          .map(cloneRecord);
      },

      async listByDueDate(query: CareTaskDueDateQuery) {
        if (typeof query !== 'object' || query === null) {
          throw new DataError('VALIDATION', 'CareTask: query must be an object');
        }
        const { from, to, status, plantIds } = query;
        assertOptionalLocalDateArg('CareTask', 'from', from);
        assertOptionalLocalDateArg('CareTask', 'to', to);
        if (status !== undefined) assertEnumListArg('CareTask', status, CARE_TASK_STATUSES);
        if (plantIds !== undefined) assertIdListArg('CareTask', plantIds);
        const rows = await engine.read(['careTasks'], (ops) =>
          from === undefined && to === undefined && plantIds !== undefined
            ? ops.whereAnyOf('careTasks', 'plantId', plantIds)
            : ops.careTasksByDueDate(from, to),
        );
        const plantSet = plantIds === undefined ? null : new Set(plantIds);
        return rows
          .filter((t) => status === undefined || status.includes(t.status))
          .filter((t) => plantSet === null || plantSet.has(t.plantId))
          .sort(byTaskOrder)
          .map(cloneRecord);
      },
    },

    journal: {
      async create(input) {
        assertCreateInput(JOURNAL_SPEC, input);
        const t = nowIso();
        const record = cloneRecord({ id: newId(), createdAt: t, updatedAt: t, ...input });
        assertRecord(JOURNAL_SPEC, record);
        return engine.write(['plants', 'journal', 'photos'], async (ops) => {
          await assertPlantExists(ops, record.plantId);
          await assertPhotosExist(ops, record.photoIds);
          await ops.put('journal', record);
          return cloneRecord(record);
        });
      },

      async getById(id) {
        assertIdArg('JournalEntry', id);
        const found = await engine.read(['journal'], (ops) => ops.get('journal', id));
        return found ? cloneRecord(found) : null;
      },

      async listByPlant(plantId) {
        assertIdArg('JournalEntry', plantId);
        const rows = await engine.read(['journal'], (ops) =>
          ops.where('journal', 'plantId', plantId),
        );
        return rows.sort(byJournalOrder).map(cloneRecord);
      },

      async update(id, patch) {
        assertIdArg('JournalEntry', id);
        assertPatch(JOURNAL_SPEC, patch);
        return engine.write(PHOTO_REF_TABLES, async (ops) => {
          const existing = await ops.get('journal', id);
          if (!existing) throw notFound('JournalEntry', id);
          const next = cloneRecord({
            ...existing,
            ...patch,
            updatedAt: nextUpdatedAt(existing.updatedAt),
          });
          assertRecord(JOURNAL_SPEC, next);
          const added = next.photoIds.filter((p) => !existing.photoIds.includes(p));
          await assertPhotosExist(ops, added);
          await ops.put('journal', next);
          const removed = existing.photoIds.filter((p) => !next.photoIds.includes(p));
          await removeOrphanPhotos(ops, removed);
          return cloneRecord(next);
        });
      },

      async delete(id) {
        assertIdArg('JournalEntry', id);
        await engine.write(PHOTO_REF_TABLES, async (ops) => {
          const existing = await ops.get('journal', id);
          if (!existing) return;
          await ops.delete('journal', id);
          await removeOrphanPhotos(ops, existing.photoIds);
        });
      },

      async createWithPhotos({ entry, newPhotos }) {
        assertCreateInput(JOURNAL_SPEC, entry);
        assertNewPhotosArg(newPhotos);
        return engine.write(PHOTO_REF_TABLES, async (ops) => {
          await assertPlantActive(ops, entry.plantId);
          const photoIds = await putNewPhotos(ops, newPhotos);
          const t = nowIso();
          const record: JournalEntry = {
            id: newId(),
            createdAt: t,
            updatedAt: t,
            ...entry,
            photoIds,
          };
          assertRecord(JOURNAL_SPEC, record);
          await ops.put('journal', record);
          return cloneRecord(record);
        });
      },

      async updateWithPhotos(id, { patch, keepPhotoIds, newPhotos }) {
        assertIdArg('JournalEntry', id);
        assertPatch(JOURNAL_SPEC, patch);
        assertIdListArg('JournalEntry', keepPhotoIds);
        assertNewPhotosArg(newPhotos);
        return engine.write(PHOTO_REF_TABLES, async (ops) => {
          const existing = await ops.get('journal', id);
          if (!existing) throw notFound('JournalEntry', id);
          await assertPlantActive(ops, existing.plantId);
          const kept = keepPhotoIds.filter((p) => existing.photoIds.includes(p));
          // Nơi gọi tưởng mục còn ảnh nhưng tab khác đã bỏ: không được lưu thành mục trống.
          if (
            kept.length < keepPhotoIds.length &&
            kept.length + newPhotos.length === 0 &&
            (patch.note ?? existing.note).trim() === ''
          ) {
            throw new DataError('PHOTOS_GONE', `Kept photos of JournalEntry ${id} are gone`);
          }
          const added = await putNewPhotos(ops, newPhotos);
          const next: JournalEntry = {
            ...existing,
            ...patch,
            photoIds: [...kept, ...added],
            updatedAt: nextUpdatedAt(existing.updatedAt),
          };
          assertRecord(JOURNAL_SPEC, next);
          await ops.put('journal', next);
          await removeOrphanPhotos(
            ops,
            existing.photoIds.filter((p) => !kept.includes(p)),
          );
          return cloneRecord(next);
        });
      },

      async deleteIfPlantActive(id) {
        assertIdArg('JournalEntry', id);
        await engine.write(PHOTO_REF_TABLES, async (ops) => {
          const existing = await ops.get('journal', id);
          if (!existing) throw notFound('JournalEntry', id);
          await assertPlantActive(ops, existing.plantId);
          await ops.delete('journal', id);
          await removeOrphanPhotos(ops, existing.photoIds);
        });
      },
    },

    photos: {
      async create(input) {
        const record = buildPhoto(input);
        return engine.write(['photos'], async (ops) => {
          await ops.put('photos', record);
          return cloneRecord(record);
        });
      },

      async getById(id) {
        assertIdArg('Photo', id);
        const found = await engine.read(['photos'], (ops) => ops.get('photos', id));
        return found ? cloneRecord(found) : null;
      },

      async getMany(ids) {
        assertIdListArg('Photo', ids);
        const found = await engine.read(['photos'], (ops) => ops.getMany('photos', ids));
        return found.filter((p): p is Photo => p !== undefined).map(cloneRecord);
      },

      async delete(id) {
        assertIdArg('Photo', id);
        await engine.write(PHOTO_REF_TABLES, async (ops) => {
          if (!(await ops.get('photos', id))) return;
          if (await isPhotoReferenced(ops, id)) {
            throw new DataError('REFERENCED', `Photo ${id} is still referenced`);
          }
          await ops.delete('photos', id);
        });
      },
    },

    settings: {
      async get() {
        const stored = await engine.read(['settings'], (ops) => ops.get('settings', SETTINGS_KEY));
        if (stored) return toSettings(stored);
        const t = nowIso();
        return { createdAt: t, updatedAt: t, welcomeSeenAt: null, lastBackupAt: null };
      },

      async update(patch) {
        assertPatch(SETTINGS_SPEC, patch);
        return engine.write(['settings'], async (ops) => {
          const existing = await ops.get('settings', SETTINGS_KEY);
          const base: Settings = existing
            ? toSettings(existing)
            : { createdAt: nowIso(), updatedAt: '', welcomeSeenAt: null, lastBackupAt: null };
          const next: Settings = {
            ...base,
            ...patch,
            updatedAt: existing ? nextUpdatedAt(base.updatedAt) : base.createdAt,
          };
          assertRecord(SETTINGS_SPEC, next);
          const stored: StoredSettings = { ...next, id: SETTINGS_KEY };
          await ops.put('settings', stored);
          return { ...next };
        });
      },
    },

    backup: {
      async readAll() {
        return engine.read(USER_TABLES, async (ops) => {
          const settings = await ops.get('settings', SETTINGS_KEY);
          return {
            plants: await ops.all('plants'),
            stageHistory: await ops.all('stageHistory'),
            careTasks: await ops.all('careTasks'),
            journal: await ops.all('journal'),
            photos: await ops.all('photos'),
            settings: settings ? toSettings(settings) : null,
          };
        });
      },

      async counts() {
        return engine.read(['plants', 'journal', 'photos'], async (ops) => ({
          plants: await ops.countAll('plants'),
          journal: await ops.countAll('journal'),
          photos: await ops.countAll('photos'),
        }));
      },

      async replaceAll(snapshot) {
        assertSnapshot(snapshot);
        const { plants, stageHistory, careTasks, journal, settings } = snapshot;
        const photos = snapshot.photos.map((photo) => ({
          ...photo,
          sizeBytes: photo.blob.size + photo.thumbnail.size,
        }));
        await engine.write(USER_TABLES, async (ops) => {
          for (const table of USER_TABLES) await ops.clear(table);
          await ops.putMany('plants', plants);
          await ops.putMany('stageHistory', stageHistory);
          await ops.putMany('careTasks', careTasks);
          await ops.putMany('journal', journal);
          await ops.putMany('photos', photos);
          if (settings) await ops.put('settings', { ...settings, id: SETTINGS_KEY });
        });
      },

      async clearAll() {
        await engine.write(USER_TABLES, async (ops) => {
          for (const table of USER_TABLES) await ops.clear(table);
        });
      },
    },

    getSchemaVersion: () => engine.getSchemaVersion(),
    close: () => engine.close(),
  };

  return repositories;
}

function toSettings(stored: StoredSettings): Settings {
  return {
    createdAt: stored.createdAt,
    updatedAt: stored.updatedAt,
    welcomeSeenAt: stored.welcomeSeenAt,
    lastBackupAt: stored.lastBackupAt,
  };
}
