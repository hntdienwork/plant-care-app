import { describe, expect, it, vi } from 'vitest';
import { DataError, type DataErrorCode } from '../errors';
import { CURRENT_SCHEMA_VERSION } from '../schema';
import type {
  CareTaskStatus,
  GeneratedCareTask,
  DataRepositories,
  NewCareTask,
  NewJournalEntry,
  NewPhoto,
  NewStageHistory,
  NewUserPlant,
  Photo,
  Uuid,
} from '../types';

/**
 * Bộ contract test chung (AC-T2-2, AC-T2-4). Viết MỘT lần, chạy cho mọi implementation.
 * Mỗi test tạo instance mới qua `factory`, không phụ thuộc thứ tự.
 */

export interface ContractFactoryOptions {
  now: () => Date;
}
export type RepositoryFactory = (options: ContractFactoryOptions) => Promise<DataRepositories>;

export const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MISSING_ID = '00000000-0000-4000-8000-000000000000';

/** Đồng hồ tiêm vào: mỗi lần gọi tăng 1 giây, bắt đầu 2026-12-07T00:00:00.000Z. */
export function createTestClock(start = Date.UTC(2026, 11, 7)): () => Date {
  let t = start;
  return () => {
    const d = new Date(t);
    t += 1000;
    return d;
  };
}

export function newPlant(overrides: Partial<NewUserPlant> = {}): NewUserPlant {
  return {
    speciesSlug: 'rau-muong',
    name: 'Rau muống ban công',
    startDate: '2026-12-01',
    plantingMethod: 'gieo-hat',
    location: 'Ban công',
    coverPhotoId: null,
    currentStageKey: 'nay-mam',
    stageEnteredOn: '2026-12-01',
    status: 'active',
    endReason: null,
    endedOn: null,
    ...overrides,
  };
}

export function newStage(plantId: Uuid, overrides: Partial<NewStageHistory> = {}): NewStageHistory {
  return { plantId, stageKey: 'nay-mam', enteredOn: '2026-12-01', exitedOn: null, ...overrides };
}

export function newTask(plantId: Uuid, overrides: Partial<NewCareTask> = {}): NewCareTask {
  return {
    plantId,
    templateId: 'tuoi-nuoc',
    stageKey: 'nay-mam',
    type: 'tuoi',
    title: 'Tưới nước',
    dueDate: '2026-12-10',
    status: 'pending',
    completedAt: null,
    origin: 'auto',
    occurrenceDate: null,
    autoSkipped: false,
    ...overrides,
  };
}

/** Việc do engine lịch sinh (T6): mặc định là việc lặp, khoá theo ngày gốc. */
export function newGenerated(overrides: Partial<GeneratedCareTask> = {}): GeneratedCareTask {
  const date = overrides.occurrenceDate ?? '2026-12-10';
  return {
    templateId: 'mau-lap',
    type: 'other',
    title: 'Việc mẫu',
    dueDate: date,
    occurrenceDate: date,
    uniqueBy: 'occurrence',
    ...overrides,
  };
}

export function newJournal(
  plantId: Uuid,
  overrides: Partial<NewJournalEntry> = {},
): NewJournalEntry {
  return {
    plantId,
    date: '2026-12-05',
    note: 'Cây lên đều',
    heightCm: 4.5,
    photoIds: [],
    stageKey: 'nay-mam',
    ...overrides,
  };
}

export function bytes(seed: number, length = 2048): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(length);
  for (let i = 0; i < length; i++) out[i] = (i * 31 + seed * 17) % 256;
  return out;
}

export function newPhotoInput(seed = 1): NewPhoto {
  return {
    blob: new Blob([bytes(seed, 4096)], { type: 'image/jpeg' }),
    thumbnail: new Blob([bytes(seed + 100, 512)], { type: 'image/webp' }),
    mimeType: 'image/jpeg',
    width: 1280,
    height: 960,
  };
}

export async function blobInfo(blob: Blob): Promise<{ type: string; bytes: number[] }> {
  return { type: blob.type, bytes: Array.from(new Uint8Array(await blob.arrayBuffer())) };
}

/** Ảnh ở dạng so sánh được (Blob -> type + byte). */
export async function describePhoto(photo: Photo | null) {
  if (!photo) return null;
  return {
    ...photo,
    blob: await blobInfo(photo.blob),
    thumbnail: await blobInfo(photo.thumbnail),
  };
}

export async function errorOf(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => {
      throw new Error('Expected promise to reject, but it resolved');
    },
    (error: unknown) => error,
  );
}

export async function expectDataError(promise: Promise<unknown>, code: DataErrorCode) {
  const error = await errorOf(promise);
  expect(error).toBeInstanceOf(DataError);
  expect((error as DataError).code).toBe(code);
}

function isoOf(value: string) {
  return new Date(value).toISOString();
}

function expectBaseRecord(record: { id: string; createdAt: string; updatedAt: string }) {
  expect(record.id).toMatch(UUID_V4_RE);
  expect(record.createdAt).toBe(isoOf(record.createdAt));
  expect(record.updatedAt).toBe(record.createdAt);
}

export function runRepositoryContract(name: string, factory: RepositoryFactory): void {
  async function setup() {
    const now = createTestClock();
    const repos = await factory({ now });
    return repos;
  }

  async function withPlant(repos: DataRepositories, overrides: Partial<NewUserPlant> = {}) {
    return repos.plants.create(newPlant(overrides));
  }

  describe(`${name}: id, thời gian, schemaVersion (AC-T2-4)`, () => {
    it(`${name}: mọi entity có id là UUID v4, createdAt/updatedAt là ISO, mới tạo thì bằng nhau`, async () => {
      const repos = await setup();
      const photo = await repos.photos.create(newPhotoInput());
      const plant = await withPlant(repos, { coverPhotoId: photo.id });
      const stage = await repos.stageHistory.create(newStage(plant.id));
      const task = await repos.careTasks.create(newTask(plant.id));
      const entry = await repos.journal.create(newJournal(plant.id, { photoIds: [photo.id] }));
      for (const record of [photo, plant, stage, task, entry]) expectBaseRecord(record);
      const settings = await repos.settings.update({ welcomeSeenAt: '2026-12-07T01:00:00.000Z' });
      expect(settings.createdAt).toBe(isoOf(settings.createdAt));
      expect(settings.updatedAt).toBe(settings.createdAt);
    });

    it(`${name}: 1000 lần create cho 1000 id khác nhau`, async () => {
      const repos = await setup();
      const ids = new Set<string>();
      for (let i = 0; i < 1000; i++) {
        const plant = await repos.plants.create(newPlant({ name: `Cây ${i}` }));
        expect(plant.id).toMatch(UUID_V4_RE);
        ids.add(plant.id);
      }
      expect(ids.size).toBe(1000);
    }, 30_000);

    it(`${name}: getSchemaVersion() trả CURRENT_SCHEMA_VERSION`, async () => {
      const repos = await setup();
      expect(CURRENT_SCHEMA_VERSION).toBe(2);
      expect(await repos.getSchemaVersion()).toBe(CURRENT_SCHEMA_VERSION);
    });

    it(`${name}: sau close() mọi thao tác lỗi STORAGE_UNAVAILABLE`, async () => {
      const repos = await setup();
      await repos.close();
      await expectDataError(repos.plants.list(), 'STORAGE_UNAVAILABLE');
      await expectDataError(repos.plants.create(newPlant()), 'STORAGE_UNAVAILABLE');
    });
  });

  describe(`${name}: CRUD UserPlant`, () => {
    it(`${name}: create trả bản ghi đủ trường, getById trả đúng bản ghi`, async () => {
      const repos = await setup();
      const input = newPlant();
      const plant = await repos.plants.create(input);
      expect(plant).toEqual({
        ...input,
        id: plant.id,
        createdAt: plant.createdAt,
        updatedAt: plant.createdAt,
      });
      expect(await repos.plants.getById(plant.id)).toEqual(plant);
      expect(await repos.plants.getById(MISSING_ID)).toBeNull();
    });

    it(`${name}: update chỉ đổi trường trong patch, giữ id/createdAt, updatedAt mới hơn`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const updated = await repos.plants.update(plant.id, {
        name: 'Tên mới',
        status: 'harvested',
        endedOn: '2026-12-20',
        endReason: 'Thu hoạch xong',
      });
      expect(updated).toEqual({
        ...plant,
        name: 'Tên mới',
        status: 'harvested',
        endedOn: '2026-12-20',
        endReason: 'Thu hoạch xong',
        updatedAt: updated.updatedAt,
      });
      expect(updated.updatedAt > plant.createdAt).toBe(true);
      expect(updated.updatedAt).toBe(isoOf(updated.updatedAt));
      expect(await repos.plants.getById(plant.id)).toEqual(updated);
    });

    it(`${name}: update id không tồn tại thì NOT_FOUND`, async () => {
      const repos = await setup();
      await expectDataError(repos.plants.update(MISSING_ID, { name: 'X' }), 'NOT_FOUND');
    });

    it(`${name}: delete xong getById trả null, delete lần 2 không lỗi`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      await repos.plants.delete(plant.id);
      expect(await repos.plants.getById(plant.id)).toBeNull();
      await expect(repos.plants.delete(plant.id)).resolves.toBeUndefined();
    });

    it(`${name}: list theo createdAt tăng dần rồi id, lọc status đúng`, async () => {
      const repos = await setup();
      const a = await withPlant(repos, { name: 'A' });
      const b = await withPlant(repos, { name: 'B', status: 'dead', endedOn: '2026-12-09' });
      const c = await withPlant(repos, { name: 'C' });
      expect((await repos.plants.list()).map((p) => p.id)).toEqual([a.id, b.id, c.id]);
      expect((await repos.plants.list({ status: ['active'] })).map((p) => p.id)).toEqual([
        a.id,
        c.id,
      ]);
      expect((await repos.plants.list({ status: ['dead', 'other'] })).map((p) => p.id)).toEqual([
        b.id,
      ]);
    });
  });

  describe(`${name}: CRUD StageHistory`, () => {
    it(`${name}: create, getById, update, delete (2 lần)`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const input = newStage(plant.id);
      const stage = await repos.stageHistory.create(input);
      expect(stage).toEqual({
        ...input,
        id: stage.id,
        createdAt: stage.createdAt,
        updatedAt: stage.createdAt,
      });
      expect(await repos.stageHistory.getById(stage.id)).toEqual(stage);
      expect(await repos.stageHistory.getById(MISSING_ID)).toBeNull();

      const updated = await repos.stageHistory.update(stage.id, { exitedOn: '2026-12-08' });
      expect(updated).toEqual({ ...stage, exitedOn: '2026-12-08', updatedAt: updated.updatedAt });
      expect(updated.updatedAt > stage.createdAt).toBe(true);
      expect(await repos.stageHistory.getById(stage.id)).toEqual(updated);

      await repos.stageHistory.delete(stage.id);
      expect(await repos.stageHistory.getById(stage.id)).toBeNull();
      await expect(repos.stageHistory.delete(stage.id)).resolves.toBeUndefined();
    });

    it(`${name}: update id không tồn tại thì NOT_FOUND`, async () => {
      const repos = await setup();
      await expectDataError(repos.stageHistory.update(MISSING_ID, { exitedOn: null }), 'NOT_FOUND');
    });

    it(`${name}: listByPlant theo enteredOn, rồi createdAt; cây không tồn tại trả []`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const other = await withPlant(repos);
      const s2 = await repos.stageHistory.create(
        newStage(plant.id, { enteredOn: '2026-12-05', stageKey: 'b' }),
      );
      const s1 = await repos.stageHistory.create(
        newStage(plant.id, { enteredOn: '2026-12-01', stageKey: 'a' }),
      );
      const s3 = await repos.stageHistory.create(
        newStage(plant.id, { enteredOn: '2026-12-05', stageKey: 'c' }),
      );
      await repos.stageHistory.create(newStage(other.id));
      expect((await repos.stageHistory.listByPlant(plant.id)).map((s) => s.id)).toEqual([
        s1.id,
        s2.id,
        s3.id,
      ]);
      expect(await repos.stageHistory.listByPlant(MISSING_ID)).toEqual([]);
    });
  });

  describe(`${name}: CRUD CareTask`, () => {
    it(`${name}: create, getById, update, delete (2 lần)`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const input = newTask(plant.id);
      const task = await repos.careTasks.create(input);
      expect(task).toEqual({
        ...input,
        id: task.id,
        createdAt: task.createdAt,
        updatedAt: task.createdAt,
      });
      expect(await repos.careTasks.getById(task.id)).toEqual(task);
      expect(await repos.careTasks.getById(MISSING_ID)).toBeNull();

      const done = await repos.careTasks.update(task.id, {
        status: 'done',
        completedAt: '2026-12-10T08:00:00.000Z',
      });
      expect(done).toEqual({
        ...task,
        status: 'done',
        completedAt: '2026-12-10T08:00:00.000Z',
        updatedAt: done.updatedAt,
      });
      expect(done.updatedAt > task.createdAt).toBe(true);

      await repos.careTasks.delete(task.id);
      expect(await repos.careTasks.getById(task.id)).toBeNull();
      await expect(repos.careTasks.delete(task.id)).resolves.toBeUndefined();
    });

    it(`${name}: update id không tồn tại thì NOT_FOUND`, async () => {
      const repos = await setup();
      await expectDataError(repos.careTasks.update(MISSING_ID, { title: 'X' }), 'NOT_FOUND');
    });

    it(`${name}: listByPlant lọc status đúng và đúng thứ tự`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const other = await withPlant(repos);
      const t3 = await repos.careTasks.create(newTask(plant.id, { dueDate: '2026-12-12' }));
      const t1 = await repos.careTasks.create(newTask(plant.id, { dueDate: '2026-12-10' }));
      const t2 = await repos.careTasks.create(
        newTask(plant.id, {
          dueDate: '2026-12-11',
          status: 'skipped',
          completedAt: '2026-12-11T00:00:00.000Z',
        }),
      );
      await repos.careTasks.create(newTask(other.id));
      expect((await repos.careTasks.listByPlant(plant.id)).map((t) => t.id)).toEqual([
        t1.id,
        t2.id,
        t3.id,
      ]);
      expect(
        (await repos.careTasks.listByPlant(plant.id, { status: ['pending'] })).map((t) => t.id),
      ).toEqual([t1.id, t3.id]);
      expect(
        (await repos.careTasks.listByPlant(plant.id, { status: ['skipped', 'done'] })).map(
          (t) => t.id,
        ),
      ).toEqual([t2.id]);
      expect(await repos.careTasks.listByPlant(MISSING_ID)).toEqual([]);
    });

    it(`${name}: createMany trả kết quả cùng thứ tự đầu vào`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const inputs = [
        newTask(plant.id, { title: 'Một', dueDate: '2026-12-20' }),
        newTask(plant.id, { title: 'Hai', dueDate: '2026-12-10' }),
        newTask(plant.id, { title: 'Ba', dueDate: '2026-12-15' }),
      ];
      const created = await repos.careTasks.createMany(inputs);
      expect(created.map((t) => t.title)).toEqual(['Một', 'Hai', 'Ba']);
      for (const task of created) {
        expectBaseRecord(task);
        expect(await repos.careTasks.getById(task.id)).toEqual(task);
      }
      expect(new Set(created.map((t) => t.id)).size).toBe(3);
      expect(await repos.careTasks.createMany([])).toEqual([]);
    });

    it(`${name}: createMany nguyên tử - 1 phần tử sai thì không ghi phần tử nào`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      await expectDataError(
        repos.careTasks.createMany([
          newTask(plant.id),
          newTask(plant.id, { dueDate: '2026-13-01' }),
        ]),
        'VALIDATION',
      );
      await expectDataError(
        repos.careTasks.createMany([newTask(plant.id), newTask(MISSING_ID)]),
        'MISSING_REFERENCE',
      );
      expect(await repos.careTasks.listByPlant(plant.id)).toEqual([]);
      expect(await repos.careTasks.listByDueDate({})).toEqual([]);
    });

    it(`${name}: updateMany đổi đúng và nguyên tử - 1 phần tử lỗi thì không đổi phần tử nào`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const [a, b] = await repos.careTasks.createMany([newTask(plant.id), newTask(plant.id)]);
      const before = await repos.careTasks.listByPlant(plant.id);

      await expectDataError(
        repos.careTasks.updateMany([
          { id: a!.id, patch: { status: 'cancelled' } },
          { id: MISSING_ID, patch: { status: 'cancelled' } },
        ]),
        'NOT_FOUND',
      );
      await expectDataError(
        repos.careTasks.updateMany([
          { id: a!.id, patch: { status: 'cancelled' } },
          { id: b!.id, patch: { status: 'done' } }, // thiếu completedAt
        ]),
        'VALIDATION',
      );
      expect(await repos.careTasks.listByPlant(plant.id)).toEqual(before);

      const updated = await repos.careTasks.updateMany([
        { id: b!.id, patch: { status: 'cancelled' } },
        { id: a!.id, patch: { dueDate: '2026-12-31' } },
      ]);
      expect(updated.map((t) => [t.id, t.status, t.dueDate])).toEqual([
        [b!.id, 'cancelled', b!.dueDate],
        [a!.id, 'pending', '2026-12-31'],
      ]);
      expect(await repos.careTasks.getById(a!.id)).toEqual(updated[1]);
      expect(await repos.careTasks.getById(b!.id)).toEqual(updated[0]);
    });
  });

  describe(`${name}: lịch việc (T6, AC-T6-9a/9b)`, () => {
    const STAGE = 'nay-mam';
    const HANDLED_AT = '2026-12-10T08:00:00.000Z';
    const batch = () => [
      newGenerated({ occurrenceDate: '2026-12-10' }),
      newGenerated({ occurrenceDate: '2026-12-12' }),
      newGenerated({ templateId: 'mot-lan', uniqueBy: 'template', occurrenceDate: '2026-12-11' }),
    ];

    it(`${name}: create bỏ trống occurrenceDate/autoSkipped thì mặc định null/false`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const input = newTask(plant.id);
      delete input.occurrenceDate;
      delete input.autoSkipped;
      const task = await repos.careTasks.create(input);
      expect(task).toMatchObject({ occurrenceDate: null, autoSkipped: false });
    });

    it(`${name}: autoSkipped = true chỉ hợp lệ với status 'skipped'; occurrenceDate không cập nhật được`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      for (const status of ['pending', 'done', 'cancelled'] as const) {
        const completedAt = status === 'done' ? HANDLED_AT : null;
        await expectDataError(
          repos.careTasks.create(newTask(plant.id, { status, completedAt, autoSkipped: true })),
          'VALIDATION',
        );
      }
      const task = await repos.careTasks.create(
        newTask(plant.id, { status: 'skipped', completedAt: HANDLED_AT, autoSkipped: true }),
      );
      expect(task.autoSkipped).toBe(true);
      await expectDataError(repos.careTasks.update(task.id, { status: 'done' }), 'VALIDATION');
      await expectDataError(
        repos.careTasks.update(task.id, { occurrenceDate: '2026-12-01' } as never),
        'VALIDATION',
      );
    });

    it(`${name}: applyGenerated gọi song song cùng đầu vào chỉ có 1 bộ việc`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const input = { plantId: plant.id, stageKey: STAGE, tasks: batch() };
      const results = await Promise.all([
        repos.careTasks.applyGenerated(input),
        repos.careTasks.applyGenerated(input),
      ]);
      expect(results.map((r) => r.applied)).toEqual([true, true]);
      expect(results.reduce((n, r) => n + r.created.length, 0)).toBe(3);
      const tasks = await repos.careTasks.listByPlant(plant.id);
      expect(tasks.map((t) => [t.templateId, t.occurrenceDate, t.dueDate])).toEqual([
        ['mau-lap', '2026-12-10', '2026-12-10'],
        ['mot-lan', '2026-12-11', '2026-12-11'],
        ['mau-lap', '2026-12-12', '2026-12-12'],
      ]);
      for (const t of tasks) {
        expect(t).toMatchObject({ status: 'pending', origin: 'auto', stageKey: STAGE });
      }
    });

    it(`${name}: applyGenerated không sinh lại việc đã xong/bỏ qua/huỷ/dời, lần 2 không ghi gì`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const dates = ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'];
      const tasks = [
        ...dates.map((occurrenceDate) => newGenerated({ occurrenceDate })),
        // Khoá theo mẫu: ngày gốc khác vẫn là trùng.
        newGenerated({ templateId: 'mot-lan', uniqueBy: 'template' }),
      ];
      const input = { plantId: plant.id, stageKey: STAGE, tasks };
      const { created } = await repos.careTasks.applyGenerated(input);
      await repos.careTasks.updateMany([
        { id: created[0]!.id, patch: { status: 'done', completedAt: HANDLED_AT } },
        { id: created[1]!.id, patch: { status: 'skipped', completedAt: HANDLED_AT } },
        { id: created[2]!.id, patch: { status: 'cancelled' } },
        { id: created[3]!.id, patch: { dueDate: '2026-12-20' } },
      ]);
      const before = await repos.careTasks.listByPlant(plant.id);
      tasks[4] = { ...tasks[4]!, occurrenceDate: '2026-12-30', dueDate: '2026-12-30' };
      expect(await repos.careTasks.applyGenerated(input)).toEqual({
        applied: true,
        created: [],
        cancelled: [],
      });
      expect(await repos.careTasks.listByPlant(plant.id)).toEqual(before);
    });

    it(`${name}: applyGenerated không tính việc người dùng và bản ghi cũ (occurrenceDate null) vào khoá`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      await repos.careTasks.create(newTask(plant.id, { templateId: 'mau-lap' }));
      const { created } = await repos.careTasks.applyGenerated({
        plantId: plant.id,
        stageKey: STAGE,
        tasks: [newGenerated()],
      });
      expect(created).toHaveLength(1);
    });

    it(`${name}: applyGenerated không ghi khi cây đã kết thúc, sang giai đoạn khác hoặc không tồn tại`, async () => {
      const repos = await setup();
      const ended = await withPlant(repos, { status: 'dead', endedOn: '2026-12-05' });
      const moved = await withPlant(repos, { currentStageKey: 'cay-con' });
      for (const plantId of [ended.id, moved.id, MISSING_ID]) {
        expect(
          await repos.careTasks.applyGenerated({ plantId, stageKey: STAGE, tasks: batch() }),
        ).toEqual({ applied: false, created: [], cancelled: [] });
      }
      expect(await repos.careTasks.listByDueDate({})).toEqual([]);
    });

    it(`${name}: applyGenerated huỷ việc engine pending của giai đoạn khác, giữ việc khác`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const { created } = await repos.careTasks.applyGenerated({
        plantId: plant.id,
        stageKey: STAGE,
        tasks: batch(),
      });
      await repos.careTasks.update(created[0]!.id, { status: 'done', completedAt: HANDLED_AT });
      const legacy = await repos.careTasks.create(newTask(plant.id));
      const user = await repos.careTasks.create(
        newTask(plant.id, { origin: 'user', templateId: null, stageKey: null }),
      );
      await repos.plants.update(plant.id, { currentStageKey: 'cay-con' });
      const result = await repos.careTasks.applyGenerated({
        plantId: plant.id,
        stageKey: 'cay-con',
        tasks: [],
      });
      expect(result.cancelled.map((t) => t.id).sort()).toEqual(
        [created[1]!.id, created[2]!.id].sort(),
      );
      expect((await repos.careTasks.getById(created[1]!.id))!.status).toBe('cancelled');
      expect((await repos.careTasks.getById(created[0]!.id))!.status).toBe('done');
      expect(await repos.careTasks.getById(legacy.id)).toEqual(legacy);
      expect(await repos.careTasks.getById(user.id)).toEqual(user);
    });

    it(`${name}: updatePending chỉ đổi việc còn pending và đúng hạn mong đợi`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const [open, done, moved] = await repos.careTasks.createMany([
        newTask(plant.id),
        newTask(plant.id, { status: 'done', completedAt: HANDLED_AT }),
        newTask(plant.id, { dueDate: '2026-12-15' }),
      ]);
      const patch = { status: 'skipped', completedAt: HANDLED_AT } as const;
      const changed = await repos.careTasks.updatePending([
        { id: done!.id, patch },
        { id: moved!.id, patch, expectedDueDate: '2026-12-10' },
        { id: MISSING_ID, patch },
        { id: open!.id, patch, expectedDueDate: '2026-12-10' },
      ]);
      expect(changed.map((t) => [t.id, t.status])).toEqual([[open!.id, 'skipped']]);
      expect(await repos.careTasks.getById(done!.id)).toEqual(done);
      expect(await repos.careTasks.getById(moved!.id)).toEqual(moved);
    });

    it(`${name}: restorePending trả việc về pending; từ chối khi cây đã kết thúc/xoá/chuyển giai đoạn`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const handled = { status: 'done', completedAt: HANDLED_AT } as const;
      const [staged, free, cancelled] = await repos.careTasks.createMany([
        newTask(plant.id, handled),
        newTask(plant.id, { ...handled, stageKey: null, origin: 'user', templateId: null }),
        newTask(plant.id, { status: 'cancelled' }),
      ]);
      const restored = await repos.careTasks.restorePending(staged!.id);
      expect(restored).toEqual({
        ...staged,
        status: 'pending',
        completedAt: null,
        updatedAt: restored!.updatedAt,
      });
      expect(await repos.careTasks.restorePending(staged!.id)).toEqual(restored);
      expect(await repos.careTasks.restorePending(cancelled!.id)).toBeNull();
      expect(await repos.careTasks.restorePending(MISSING_ID)).toBeNull();

      const again = await repos.careTasks.update(staged!.id, handled);
      await repos.plants.update(plant.id, { currentStageKey: 'cay-con' });
      expect(await repos.careTasks.restorePending(staged!.id)).toBeNull();
      expect(await repos.careTasks.getById(staged!.id)).toEqual(again);
      expect((await repos.careTasks.restorePending(free!.id))!.status).toBe('pending');

      const freeDone = await repos.careTasks.update(free!.id, handled);
      await repos.plants.update(plant.id, { status: 'dead', endedOn: '2026-12-12' });
      expect(await repos.careTasks.restorePending(free!.id)).toBeNull();
      expect(await repos.careTasks.getById(free!.id)).toEqual(freeDone);
    });
  });

  describe(`${name}: truy vấn việc theo khoảng ngày (listByDueDate)`, () => {
    async function seed(repos: DataRepositories) {
      const plant = await withPlant(repos);
      const other = await withPlant(repos);
      const dates = ['2026-12-09', '2026-12-10', '2026-12-15', '2026-12-20', '2026-12-21'];
      const tasks = await repos.careTasks.createMany(
        dates.map((dueDate) => newTask(plant.id, { dueDate, title: dueDate })),
      );
      return { plant, other, tasks };
    }

    it(`${name}: from/to bao gồm hai đầu, from-1 và to+1 không có`, async () => {
      const repos = await setup();
      await seed(repos);
      const result = await repos.careTasks.listByDueDate({ from: '2026-12-10', to: '2026-12-20' });
      expect(result.map((t) => t.dueDate)).toEqual(['2026-12-10', '2026-12-15', '2026-12-20']);
    });

    it(`${name}: khoảng qua ranh giới tháng và năm`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const dates = [
        '2026-11-30',
        '2026-12-29',
        '2026-12-30',
        '2026-12-31',
        '2027-01-01',
        '2027-01-02',
        '2027-01-03',
        '2027-02-01',
      ];
      await repos.careTasks.createMany(dates.map((dueDate) => newTask(plant.id, { dueDate })));
      const result = await repos.careTasks.listByDueDate({ from: '2026-12-30', to: '2027-01-02' });
      expect(result.map((t) => t.dueDate)).toEqual([
        '2026-12-30',
        '2026-12-31',
        '2027-01-01',
        '2027-01-02',
      ]);
    });

    it(`${name}: chỉ to thì mọi việc <= to; chỉ from thì mọi việc >= from; không có gì thì tất cả`, async () => {
      const repos = await setup();
      await seed(repos);
      expect(
        (await repos.careTasks.listByDueDate({ to: '2026-12-15' })).map((t) => t.dueDate),
      ).toEqual(['2026-12-09', '2026-12-10', '2026-12-15']);
      expect(
        (await repos.careTasks.listByDueDate({ from: '2026-12-15' })).map((t) => t.dueDate),
      ).toEqual(['2026-12-15', '2026-12-20', '2026-12-21']);
      expect(await repos.careTasks.listByDueDate({})).toHaveLength(5);
    });

    it(`${name}: lọc status và plantIds, kết hợp với khoảng ngày`, async () => {
      const repos = await setup();
      const { plant, other, tasks } = await seed(repos);
      await repos.careTasks.update(tasks[2]!.id, {
        status: 'done',
        completedAt: '2026-12-15T09:00:00.000Z',
      });
      const otherTask = await repos.careTasks.create(newTask(other.id, { dueDate: '2026-12-15' }));

      const pendingInRange = await repos.careTasks.listByDueDate({
        from: '2026-12-10',
        to: '2026-12-20',
        status: ['pending'],
      });
      expect(pendingInRange.map((t) => [t.plantId, t.dueDate])).toEqual([
        [plant.id, '2026-12-10'],
        [other.id, '2026-12-15'],
        [plant.id, '2026-12-20'],
      ]);

      const onlyOther = await repos.careTasks.listByDueDate({ plantIds: [other.id] });
      expect(onlyOther.map((t) => t.id)).toEqual([otherTask.id]);

      const combined = await repos.careTasks.listByDueDate({
        from: '2026-12-15',
        to: '2026-12-15',
        status: ['done', 'pending'],
        plantIds: [plant.id],
      });
      expect(combined.map((t) => [t.dueDate, t.status])).toEqual([['2026-12-15', 'done']]);
      expect(await repos.careTasks.listByDueDate({ plantIds: [] })).toEqual([]);
    });

    it(`${name}: thứ tự dueDate tăng dần, rồi createdAt, rồi id`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const late = await repos.careTasks.create(newTask(plant.id, { dueDate: '2026-12-11' }));
      const first = await repos.careTasks.create(newTask(plant.id, { dueDate: '2026-12-10' }));
      const second = await repos.careTasks.create(newTask(plant.id, { dueDate: '2026-12-10' }));
      // createMany dùng chung createdAt nên thứ tự quyết định bởi id.
      const batch = await repos.careTasks.createMany([
        newTask(plant.id, { dueDate: '2026-12-12' }),
        newTask(plant.id, { dueDate: '2026-12-12' }),
        newTask(plant.id, { dueDate: '2026-12-12' }),
      ]);
      const batchIds = batch.map((t) => t.id).sort();
      const result = await repos.careTasks.listByDueDate({});
      expect(result.map((t) => t.id)).toEqual([first.id, second.id, late.id, ...batchIds]);
    });

    it(`${name}: tham số sai (ngày sai định dạng, status lạ) thì VALIDATION`, async () => {
      const repos = await setup();
      await expectDataError(repos.careTasks.listByDueDate({ from: '2026-1-5' }), 'VALIDATION');
      await expectDataError(
        repos.careTasks.listByDueDate({ status: ['xong' as CareTaskStatus] }),
        'VALIDATION',
      );
    });
  });

  describe(`${name}: CRUD JournalEntry`, () => {
    it(`${name}: create, getById, update, delete (2 lần), giữ thứ tự photoIds`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const p1 = await repos.photos.create(newPhotoInput(1));
      const p2 = await repos.photos.create(newPhotoInput(2));
      const input = newJournal(plant.id, { photoIds: [p2.id, p1.id] });
      const entry = await repos.journal.create(input);
      expect(entry).toEqual({
        ...input,
        id: entry.id,
        createdAt: entry.createdAt,
        updatedAt: entry.createdAt,
      });
      expect((await repos.journal.getById(entry.id))?.photoIds).toEqual([p2.id, p1.id]);
      expect(await repos.journal.getById(MISSING_ID)).toBeNull();

      const updated = await repos.journal.update(entry.id, {
        note: 'Đã ra lá thật',
        heightCm: null,
      });
      expect(updated).toEqual({
        ...entry,
        note: 'Đã ra lá thật',
        heightCm: null,
        updatedAt: updated.updatedAt,
      });
      expect(updated.updatedAt > entry.createdAt).toBe(true);

      await repos.journal.delete(entry.id);
      expect(await repos.journal.getById(entry.id)).toBeNull();
      await expect(repos.journal.delete(entry.id)).resolves.toBeUndefined();
    });

    it(`${name}: update id không tồn tại thì NOT_FOUND`, async () => {
      const repos = await setup();
      await expectDataError(repos.journal.update(MISSING_ID, { note: 'x' }), 'NOT_FOUND');
    });

    it(`${name}: listByPlant theo date giảm dần, rồi createdAt giảm dần`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const old = await repos.journal.create(newJournal(plant.id, { date: '2026-12-01' }));
      const newer1 = await repos.journal.create(newJournal(plant.id, { date: '2026-12-05' }));
      const newer2 = await repos.journal.create(newJournal(plant.id, { date: '2026-12-05' }));
      const newest = await repos.journal.create(newJournal(plant.id, { date: '2027-01-02' }));
      expect((await repos.journal.listByPlant(plant.id)).map((e) => e.id)).toEqual([
        newest.id,
        newer2.id,
        newer1.id,
        old.id,
      ]);
      expect(await repos.journal.listByPlant(MISSING_ID)).toEqual([]);
    });
  });

  describe(`${name}: Photo`, () => {
    it(`${name}: đọc lại blob/thumbnail cùng byte và type, sizeBytes đúng`, async () => {
      const repos = await setup();
      const input = newPhotoInput(7);
      const photo = await repos.photos.create(input);
      expect(photo.sizeBytes).toBe(4096 + 512);
      expect(photo.mimeType).toBe('image/jpeg');
      expect([photo.width, photo.height]).toEqual([1280, 960]);
      const loaded = await repos.photos.getById(photo.id);
      expect(loaded).not.toBeNull();
      expect(loaded!.blob).toBeInstanceOf(Blob);
      expect(await blobInfo(loaded!.blob)).toEqual(await blobInfo(input.blob));
      expect(await blobInfo(loaded!.thumbnail)).toEqual(await blobInfo(input.thumbnail));
      expect(loaded!.blob.type).toBe('image/jpeg');
      expect(loaded!.thumbnail.type).toBe('image/webp');
      expect({ ...loaded, blob: null, thumbnail: null }).toEqual({
        ...photo,
        blob: null,
        thumbnail: null,
      });
    });

    it(`${name}: getMany theo thứ tự ids, bỏ qua id không tồn tại; getById không có trả null`, async () => {
      const repos = await setup();
      const a = await repos.photos.create(newPhotoInput(1));
      const b = await repos.photos.create(newPhotoInput(2));
      const list = await repos.photos.getMany([b.id, MISSING_ID, a.id]);
      expect(list.map((p) => p.id)).toEqual([b.id, a.id]);
      expect(await repos.photos.getById(MISSING_ID)).toBeNull();
    });

    it(`${name}: delete ảnh không ai tham chiếu, delete lần 2 không lỗi, không có update`, async () => {
      const repos = await setup();
      const photo = await repos.photos.create(newPhotoInput());
      await repos.photos.delete(photo.id);
      expect(await repos.photos.getById(photo.id)).toBeNull();
      await expect(repos.photos.delete(photo.id)).resolves.toBeUndefined();
      expect('update' in repos.photos).toBe(false);
    });

    it(`${name}: dữ liệu ảnh sai (blob không phải Blob, width <= 0, mimeType rỗng) thì VALIDATION`, async () => {
      const repos = await setup();
      await expectDataError(
        repos.photos.create({ ...newPhotoInput(), blob: 'abc' as unknown as Blob }),
        'VALIDATION',
      );
      await expectDataError(repos.photos.create({ ...newPhotoInput(), width: 0 }), 'VALIDATION');
      await expectDataError(
        repos.photos.create({ ...newPhotoInput(), mimeType: '' }),
        'VALIDATION',
      );
    });
  });

  describe(`${name}: Settings`, () => {
    it(`${name}: get() lần đầu trả mặc định; update rồi get trả giá trị mới`, async () => {
      const repos = await setup();
      const initial = await repos.settings.get();
      expect(initial.welcomeSeenAt).toBeNull();
      expect(initial.lastBackupAt).toBeNull();
      expect(initial.createdAt).toBe(isoOf(initial.createdAt));

      const first = await repos.settings.update({ welcomeSeenAt: '2026-12-07T05:00:00.000Z' });
      expect(first.welcomeSeenAt).toBe('2026-12-07T05:00:00.000Z');
      expect(await repos.settings.get()).toEqual(first);

      const second = await repos.settings.update({ lastBackupAt: '2026-12-08T05:00:00.000Z' });
      expect(second).toEqual({
        ...first,
        lastBackupAt: '2026-12-08T05:00:00.000Z',
        updatedAt: second.updatedAt,
      });
      expect(second.updatedAt > first.createdAt).toBe(true);
      expect(await repos.settings.get()).toEqual(second);
    });

    it(`${name}: patch sai (key lạ, ngày giờ sai) thì VALIDATION`, async () => {
      const repos = await setup();
      await expectDataError(
        repos.settings.update({ theme: 'dark' } as unknown as { welcomeSeenAt: null }),
        'VALIDATION',
      );
      await expectDataError(repos.settings.update({ welcomeSeenAt: '2026-12-07' }), 'VALIDATION');
      expect((await repos.settings.get()).welcomeSeenAt).toBeNull();
    });
  });

  describe(`${name}: bản sao`, () => {
    it(`${name}: sửa object trả về hoặc object đầu vào không làm đổi dữ liệu đã lưu`, async () => {
      const repos = await setup();
      const photo = await repos.photos.create(newPhotoInput());
      const plantInput = newPlant();
      const plant = await repos.plants.create(plantInput);
      plantInput.name = 'Sửa đầu vào';
      plant.name = 'Sửa kết quả';
      const journalInput = newJournal(plant.id, { photoIds: [photo.id] });
      const entry = await repos.journal.create(journalInput);
      journalInput.photoIds.push('x');
      entry.photoIds.push('y');
      entry.note = 'đổi';

      const loadedPlant = await repos.plants.getById(plant.id);
      expect(loadedPlant!.name).toBe('Rau muống ban công');
      loadedPlant!.name = 'Sửa bản đọc';
      expect((await repos.plants.list())[0]!.name).toBe('Rau muống ban công');

      const loadedEntry = await repos.journal.getById(entry.id);
      expect(loadedEntry!.photoIds).toEqual([photo.id]);
      expect(loadedEntry!.note).toBe('Cây lên đều');
      loadedEntry!.photoIds.length = 0;
      expect((await repos.journal.listByPlant(plant.id))[0]!.photoIds).toEqual([photo.id]);

      const settings = await repos.settings.get();
      settings.welcomeSeenAt = '2026-12-07T05:00:00.000Z';
      expect((await repos.settings.get()).welcomeSeenAt).toBeNull();
    });
  });

  describe(`${name}: kiểm tra cấu trúc (VALIDATION, không ghi gì)`, () => {
    it(`${name}: LocalDate sai định dạng (2026-1-5)`, async () => {
      const repos = await setup();
      await expectDataError(repos.plants.create(newPlant({ startDate: '2026-1-5' })), 'VALIDATION');
      const plant = await withPlant(repos);
      await expectDataError(
        repos.careTasks.create(newTask(plant.id, { dueDate: '2026-1-5' })),
        'VALIDATION',
      );
      await expectDataError(
        repos.journal.create(newJournal(plant.id, { date: '2026-01-5' })),
        'VALIDATION',
      );
      await expectDataError(
        repos.plants.update(plant.id, { stageEnteredOn: '5/1/2026' }),
        'VALIDATION',
      );
      expect(await repos.plants.list()).toEqual([plant]);
      expect(await repos.careTasks.listByPlant(plant.id)).toEqual([]);
      expect(await repos.journal.listByPlant(plant.id)).toEqual([]);
    });

    it(`${name}: ngày không có thật (2026-02-30)`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      await expectDataError(
        repos.stageHistory.create(newStage(plant.id, { enteredOn: '2026-02-30' })),
        'VALIDATION',
      );
      await expectDataError(
        repos.careTasks.create(newTask(plant.id, { dueDate: '2026-02-29' })),
        'VALIDATION',
      );
      // 2028 là năm nhuận nên 2028-02-29 hợp lệ.
      await expect(
        repos.careTasks.create(newTask(plant.id, { dueDate: '2028-02-29' })),
      ).resolves.toBeTruthy();
      expect(await repos.stageHistory.listByPlant(plant.id)).toEqual([]);
      expect(await repos.careTasks.listByPlant(plant.id)).toHaveLength(1);
    });

    it(`${name}: enum lạ ở status/origin`, async () => {
      const repos = await setup();
      await expectDataError(
        repos.plants.create(newPlant({ status: 'growing' as 'active' })),
        'VALIDATION',
      );
      const plant = await withPlant(repos);
      await expectDataError(
        repos.careTasks.create(newTask(plant.id, { status: 'todo' as 'pending' })),
        'VALIDATION',
      );
      await expectDataError(
        repos.careTasks.create(newTask(plant.id, { origin: 'import' as 'user' })),
        'VALIDATION',
      );
      expect(await repos.plants.list()).toHaveLength(1);
      expect(await repos.careTasks.listByPlant(plant.id)).toEqual([]);
    });

    it(`${name}: chuỗi bắt buộc rỗng`, async () => {
      const repos = await setup();
      await expectDataError(repos.plants.create(newPlant({ name: '' })), 'VALIDATION');
      await expectDataError(repos.plants.create(newPlant({ speciesSlug: '' })), 'VALIDATION');
      const plant = await withPlant(repos);
      await expectDataError(repos.careTasks.create(newTask(plant.id, { title: '' })), 'VALIDATION');
      await expectDataError(
        repos.stageHistory.create(newStage(plant.id, { stageKey: '' })),
        'VALIDATION',
      );
      await expectDataError(repos.plants.update(plant.id, { currentStageKey: '' }), 'VALIDATION');
      expect(await repos.plants.list()).toEqual([plant]);
    });

    it(`${name}: CareTask status 'done' mà completedAt null (và ngược lại)`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      await expectDataError(
        repos.careTasks.create(newTask(plant.id, { status: 'done', completedAt: null })),
        'VALIDATION',
      );
      await expectDataError(
        repos.careTasks.create(
          newTask(plant.id, { status: 'pending', completedAt: '2026-12-10T00:00:00.000Z' }),
        ),
        'VALIDATION',
      );
      const task = await repos.careTasks.create(newTask(plant.id));
      await expectDataError(repos.careTasks.update(task.id, { status: 'done' }), 'VALIDATION');
      expect(await repos.careTasks.listByPlant(plant.id)).toEqual([task]);
    });

    it(`${name}: UserPlant status 'harvested' mà endedOn null (và active có endedOn)`, async () => {
      const repos = await setup();
      await expectDataError(
        repos.plants.create(newPlant({ status: 'harvested', endedOn: null })),
        'VALIDATION',
      );
      await expectDataError(
        repos.plants.create(newPlant({ status: 'active', endedOn: '2026-12-10' })),
        'VALIDATION',
      );
      const plant = await withPlant(repos);
      await expectDataError(repos.plants.update(plant.id, { status: 'dead' }), 'VALIDATION');
      expect(await repos.plants.list()).toEqual([plant]);
    });

    it(`${name}: patch có id, plantId, createdAt hoặc key lạ`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const other = await withPlant(repos);
      const task = await repos.careTasks.create(newTask(plant.id));
      const stage = await repos.stageHistory.create(newStage(plant.id));
      const entry = await repos.journal.create(newJournal(plant.id));
      const asPatch = <T>(value: object) => value as T;

      await expectDataError(repos.plants.update(plant.id, asPatch({ id: other.id })), 'VALIDATION');
      await expectDataError(
        repos.plants.update(plant.id, asPatch({ createdAt: plant.createdAt })),
        'VALIDATION',
      );
      await expectDataError(
        repos.plants.update(plant.id, asPatch({ updatedAt: plant.createdAt })),
        'VALIDATION',
      );
      await expectDataError(
        repos.plants.update(plant.id, asPatch({ color: 'xanh' })),
        'VALIDATION',
      );
      await expectDataError(
        repos.careTasks.update(task.id, asPatch({ plantId: other.id })),
        'VALIDATION',
      );
      await expectDataError(
        repos.stageHistory.update(stage.id, asPatch({ plantId: other.id })),
        'VALIDATION',
      );
      await expectDataError(
        repos.journal.update(entry.id, asPatch({ plantId: other.id })),
        'VALIDATION',
      );
      await expectDataError(
        repos.careTasks.updateMany([{ id: task.id, patch: asPatch({ id: other.id }) }]),
        'VALIDATION',
      );

      expect(await repos.plants.getById(plant.id)).toEqual(plant);
      expect(await repos.careTasks.getById(task.id)).toEqual(task);
      expect(await repos.stageHistory.getById(stage.id)).toEqual(stage);
      expect(await repos.journal.getById(entry.id)).toEqual(entry);
    });

    it(`${name}: đầu vào create có id hoặc key lạ, thiếu trường bắt buộc`, async () => {
      const repos = await setup();
      await expectDataError(
        repos.plants.create({ ...newPlant(), id: MISSING_ID } as unknown as NewUserPlant),
        'VALIDATION',
      );
      const { location: _omit, ...withoutLocation } = newPlant();
      void _omit;
      await expectDataError(
        repos.plants.create(withoutLocation as unknown as NewUserPlant),
        'VALIDATION',
      );
      const plant = await withPlant(repos);
      await expectDataError(
        repos.journal.create(newJournal(plant.id, { heightCm: -1 })),
        'VALIDATION',
      );
      await expectDataError(
        repos.journal.create(newJournal(plant.id, { photoIds: ['khong-phai-uuid'] })),
        'VALIDATION',
      );
      expect(await repos.plants.list()).toEqual([plant]);
      expect(await repos.journal.listByPlant(plant.id)).toEqual([]);
    });
  });

  describe(`${name}: tham chiếu (MISSING_REFERENCE, không ghi gì)`, () => {
    it(`${name}: CareTask/JournalEntry/StageHistory với plantId không tồn tại`, async () => {
      const repos = await setup();
      await expectDataError(repos.careTasks.create(newTask(MISSING_ID)), 'MISSING_REFERENCE');
      await expectDataError(repos.journal.create(newJournal(MISSING_ID)), 'MISSING_REFERENCE');
      await expectDataError(repos.stageHistory.create(newStage(MISSING_ID)), 'MISSING_REFERENCE');
      expect(await repos.careTasks.listByPlant(MISSING_ID)).toEqual([]);
      expect(await repos.journal.listByPlant(MISSING_ID)).toEqual([]);
      expect(await repos.stageHistory.listByPlant(MISSING_ID)).toEqual([]);
      expect(await repos.careTasks.listByDueDate({})).toEqual([]);
    });

    it(`${name}: JournalEntry có photoIds chứa id không tồn tại (create và update)`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const photo = await repos.photos.create(newPhotoInput());
      await expectDataError(
        repos.journal.create(newJournal(plant.id, { photoIds: [photo.id, MISSING_ID] })),
        'MISSING_REFERENCE',
      );
      expect(await repos.journal.listByPlant(plant.id)).toEqual([]);
      const entry = await repos.journal.create(newJournal(plant.id, { photoIds: [photo.id] }));
      await expectDataError(
        repos.journal.update(entry.id, { photoIds: [MISSING_ID] }),
        'MISSING_REFERENCE',
      );
      expect(await repos.journal.getById(entry.id)).toEqual(entry);
      expect(await repos.photos.getById(photo.id)).not.toBeNull();
    });

    it(`${name}: UserPlant có coverPhotoId không tồn tại (create và update)`, async () => {
      const repos = await setup();
      await expectDataError(
        repos.plants.create(newPlant({ coverPhotoId: MISSING_ID })),
        'MISSING_REFERENCE',
      );
      expect(await repos.plants.list()).toEqual([]);
      const plant = await withPlant(repos);
      await expectDataError(
        repos.plants.update(plant.id, { coverPhotoId: MISSING_ID }),
        'MISSING_REFERENCE',
      );
      expect(await repos.plants.getById(plant.id)).toEqual(plant);
    });
  });

  describe(`${name}: xoá cây theo R8`, () => {
    it(`${name}: xoá A kéo theo dữ liệu con và ảnh chỉ A dùng; B, ảnh dùng chung và ảnh mồ côi giữ nguyên`, async () => {
      const repos = await setup();
      const orphan = await repos.photos.create(newPhotoInput(1));
      const shared = await repos.photos.create(newPhotoInput(2));
      const coverA = await repos.photos.create(newPhotoInput(3));
      const coverB = await repos.photos.create(newPhotoInput(4));
      const journalA = await repos.photos.create(newPhotoInput(5));
      const journalB = await repos.photos.create(newPhotoInput(6));

      async function seedPlant(name: string, cover: Photo, own: Photo) {
        const plant = await repos.plants.create(newPlant({ name, coverPhotoId: cover.id }));
        const stages = [
          await repos.stageHistory.create(
            newStage(plant.id, { enteredOn: '2026-12-01', exitedOn: '2026-12-05' }),
          ),
          await repos.stageHistory.create(
            newStage(plant.id, { stageKey: 'cay-con', enteredOn: '2026-12-05' }),
          ),
        ];
        const tasks = await repos.careTasks.createMany([
          newTask(plant.id, { status: 'pending' }),
          newTask(plant.id, { status: 'done', completedAt: '2026-12-10T01:00:00.000Z' }),
          newTask(plant.id, { status: 'skipped', completedAt: '2026-12-10T02:00:00.000Z' }),
          newTask(plant.id, { status: 'cancelled' }),
        ]);
        const entries = [
          await repos.journal.create(newJournal(plant.id, { photoIds: [own.id, shared.id] })),
          await repos.journal.create(newJournal(plant.id, { date: '2026-12-06', photoIds: [] })),
        ];
        return { plant, stages, tasks, entries };
      }

      const a = await seedPlant('Cây A', coverA, journalA);
      const b = await seedPlant('Cây B', coverB, journalB);

      async function snapshotB() {
        const photos = await repos.photos.getMany([coverB.id, journalB.id, shared.id]);
        return {
          plant: await repos.plants.getById(b.plant.id),
          stages: await repos.stageHistory.listByPlant(b.plant.id),
          tasks: await repos.careTasks.listByPlant(b.plant.id),
          entries: await repos.journal.listByPlant(b.plant.id),
          photos: await Promise.all(photos.map(describePhoto)),
        };
      }
      const beforeB = await snapshotB();
      expect(beforeB.stages).toHaveLength(2);
      expect(beforeB.tasks).toHaveLength(4);
      expect(beforeB.entries).toHaveLength(2);
      expect(beforeB.photos).toHaveLength(3);

      await repos.plants.delete(a.plant.id);

      expect(await repos.plants.getById(a.plant.id)).toBeNull();
      expect(await repos.stageHistory.listByPlant(a.plant.id)).toEqual([]);
      expect(await repos.careTasks.listByPlant(a.plant.id)).toEqual([]);
      expect(await repos.journal.listByPlant(a.plant.id)).toEqual([]);
      for (const s of a.stages) expect(await repos.stageHistory.getById(s.id)).toBeNull();
      for (const t of a.tasks) expect(await repos.careTasks.getById(t.id)).toBeNull();
      for (const e of a.entries) expect(await repos.journal.getById(e.id)).toBeNull();
      expect((await repos.careTasks.listByDueDate({})).every((t) => t.plantId === b.plant.id)).toBe(
        true,
      );

      expect(await repos.photos.getById(coverA.id)).toBeNull();
      expect(await repos.photos.getById(journalA.id)).toBeNull();
      expect(await repos.photos.getById(shared.id)).not.toBeNull();
      expect(await repos.photos.getById(orphan.id)).not.toBeNull();

      expect(await snapshotB()).toEqual(beforeB);
      expect((await repos.plants.list()).map((p) => p.id)).toEqual([b.plant.id]);
    });
  });

  describe(`${name}: dọn ảnh mất tham chiếu`, () => {
    it(`${name}: journal.delete xoá ảnh mồ côi, giữ ảnh còn được tham chiếu nơi khác`, async () => {
      const repos = await setup();
      const own = await repos.photos.create(newPhotoInput(1));
      const usedByOtherEntry = await repos.photos.create(newPhotoInput(2));
      const usedAsCover = await repos.photos.create(newPhotoInput(3));
      const plant = await withPlant(repos, { coverPhotoId: usedAsCover.id });
      const entry = await repos.journal.create(
        newJournal(plant.id, { photoIds: [own.id, usedByOtherEntry.id, usedAsCover.id] }),
      );
      await repos.journal.create(newJournal(plant.id, { photoIds: [usedByOtherEntry.id] }));

      await repos.journal.delete(entry.id);
      expect(await repos.photos.getById(own.id)).toBeNull();
      expect(await repos.photos.getById(usedByOtherEntry.id)).not.toBeNull();
      expect(await repos.photos.getById(usedAsCover.id)).not.toBeNull();
    });

    it(`${name}: journal.update bỏ ảnh thì ảnh mồ côi bị xoá, ảnh còn tham chiếu thì giữ`, async () => {
      const repos = await setup();
      const keep = await repos.photos.create(newPhotoInput(1));
      const drop = await repos.photos.create(newPhotoInput(2));
      const shared = await repos.photos.create(newPhotoInput(3));
      const plant = await withPlant(repos);
      const entry = await repos.journal.create(
        newJournal(plant.id, { photoIds: [keep.id, drop.id, shared.id] }),
      );
      await repos.journal.create(newJournal(plant.id, { photoIds: [shared.id] }));

      const updated = await repos.journal.update(entry.id, { photoIds: [keep.id] });
      expect(updated.photoIds).toEqual([keep.id]);
      expect(await repos.photos.getById(keep.id)).not.toBeNull();
      expect(await repos.photos.getById(drop.id)).toBeNull();
      expect(await repos.photos.getById(shared.id)).not.toBeNull();
    });

    it(`${name}: plants.update đổi/bỏ coverPhotoId xoá ảnh cũ nếu mồ côi`, async () => {
      const repos = await setup();
      const first = await repos.photos.create(newPhotoInput(1));
      const second = await repos.photos.create(newPhotoInput(2));
      const plant = await withPlant(repos, { coverPhotoId: first.id });
      await repos.journal.create(newJournal(plant.id, { photoIds: [second.id] }));

      await repos.plants.update(plant.id, { coverPhotoId: second.id });
      expect(await repos.photos.getById(first.id)).toBeNull();

      // second còn được mục nhật ký tham chiếu nên bỏ ảnh đại diện vẫn giữ ảnh.
      await repos.plants.update(plant.id, { coverPhotoId: null });
      expect(await repos.photos.getById(second.id)).not.toBeNull();

      const third = await repos.photos.create(newPhotoInput(3));
      await repos.plants.update(plant.id, { coverPhotoId: third.id });
      await repos.plants.update(plant.id, { coverPhotoId: null });
      expect(await repos.photos.getById(third.id)).toBeNull();
    });

    it(`${name}: photos.delete ảnh đang được tham chiếu thì REFERENCED và ảnh vẫn còn`, async () => {
      const repos = await setup();
      const cover = await repos.photos.create(newPhotoInput(1));
      const inJournal = await repos.photos.create(newPhotoInput(2));
      const plant = await withPlant(repos, { coverPhotoId: cover.id });
      await repos.journal.create(newJournal(plant.id, { photoIds: [inJournal.id] }));

      await expectDataError(repos.photos.delete(cover.id), 'REFERENCED');
      await expectDataError(repos.photos.delete(inJournal.id), 'REFERENCED');
      expect(await repos.photos.getById(cover.id)).not.toBeNull();
      expect(await repos.photos.getById(inJournal.id)).not.toBeNull();
    });

    it(`${name}: ảnh vừa tạo chưa ai tham chiếu thì không bị xoá tự động`, async () => {
      const repos = await setup();
      const fresh = await repos.photos.create(newPhotoInput(1));
      const plant = await withPlant(repos);
      const entry = await repos.journal.create(newJournal(plant.id));
      await repos.journal.update(entry.id, { note: 'không đụng ảnh' });
      await repos.journal.delete(entry.id);
      await repos.plants.delete(plant.id);
      expect(await repos.photos.getById(fresh.id)).not.toBeNull();
    });
  });

  describe(`${name}: nhật ký kèm ảnh (T7, AC-T7-7b/7c)`, () => {
    /** Mọi thứ T7 có thể đụng tới. Ảnh lấy theo id đã biết vì repository không có hàm liệt kê ảnh. */
    async function snapshot(repos: DataRepositories, plantId: Uuid, photoIds: Uuid[]) {
      return {
        plant: await repos.plants.getById(plantId),
        entries: await repos.journal.listByPlant(plantId),
        photos: await Promise.all((await repos.photos.getMany(photoIds)).map(describePhoto)),
      };
    }

    /**
     * Repository có đồng hồ hỏng ở lần gọi thứ `failAt` (đếm từ lúc `arm`): mỗi ảnh và mỗi mục đọc đồng hồ
     * một lần ngay trước khi ghi, nên lỗi rơi vào giữa transaction, sau khi các bản ghi trước đã được ghi.
     */
    async function setupFailing() {
      const clock = createTestClock();
      let remaining = Infinity;
      let failed = false;
      const repos = await factory({
        now: () => {
          remaining -= 1;
          if (remaining === 0) {
            failed = true;
            return new Date(NaN);
          }
          return clock();
        },
      });
      return {
        repos,
        arm: (failAt: number) => {
          remaining = failAt;
          failed = false;
        },
        wasTriggered: () => failed,
      };
    }

    const ENTRY = { date: '2026-12-05', note: 'Cây lên đều', heightCm: 12.5, stageKey: 'nay-mam' };

    it(`${name}: createWithPhotos ghi mục và ảnh, photoIds đúng thứ tự`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const entry = await repos.journal.createWithPhotos({
        entry: { ...ENTRY, plantId: plant.id },
        newPhotos: [newPhotoInput(1), newPhotoInput(2)],
      });
      expectBaseRecord(entry);
      expect(entry).toMatchObject({ ...ENTRY, plantId: plant.id });
      expect(await repos.journal.getById(entry.id)).toEqual(entry);
      const photos = await repos.photos.getMany(entry.photoIds);
      expect(photos).toHaveLength(2);
      for (const [i, photo] of photos.entries()) {
        const input = newPhotoInput(i + 1);
        expect(await blobInfo(photo.blob)).toEqual(await blobInfo(input.blob));
        expect(photo.sizeBytes).toBe(input.blob.size + input.thumbnail.size);
      }
      const plain = await repos.journal.createWithPhotos({
        entry: { ...ENTRY, plantId: plant.id },
        newPhotos: [],
      });
      expect(plain.photoIds).toEqual([]);
    });

    it(`${name}: updateWithPhotos giữ ảnh cũ đứng trước, thêm ảnh mới, xoá ảnh bị bỏ nếu không còn ai dùng`, async () => {
      const repos = await setup();
      const cover = await repos.photos.create(newPhotoInput(9));
      const plant = await withPlant(repos, { coverPhotoId: cover.id });
      const own = [];
      for (const seed of [1, 2, 3]) own.push(await repos.photos.create(newPhotoInput(seed)));
      const [a, b, c] = own.map((p) => p.id) as [Uuid, Uuid, Uuid];
      const entry = await repos.journal.create(
        newJournal(plant.id, { photoIds: [a, b, cover.id, c] }),
      );
      const updated = await repos.journal.updateWithPhotos(entry.id, {
        patch: { note: 'Đã sửa', heightCm: null },
        // Id không thuộc mục thì bỏ qua.
        keepPhotoIds: [a, MISSING_ID, c],
        newPhotos: [newPhotoInput(4)],
      });
      expect(updated.photoIds.slice(0, 2)).toEqual([a, c]);
      expect(updated.photoIds).toHaveLength(3);
      expect(updated).toMatchObject({ note: 'Đã sửa', heightCm: null, date: entry.date });
      expect(updated.updatedAt > entry.updatedAt).toBe(true);
      expect(await repos.journal.getById(entry.id)).toEqual(updated);
      expect(await repos.photos.getMany(updated.photoIds)).toHaveLength(3);
      expect(await repos.photos.getById(b)).toBeNull();
      expect(await repos.photos.getById(cover.id)).not.toBeNull();
    });

    it(`${name}: deleteIfPlantActive xoá mục và ảnh riêng, giữ ảnh mục khác hoặc ảnh đại diện còn dùng`, async () => {
      const repos = await setup();
      const own = await repos.photos.create(newPhotoInput(1));
      const shared = await repos.photos.create(newPhotoInput(2));
      const cover = await repos.photos.create(newPhotoInput(3));
      const plant = await withPlant(repos, { coverPhotoId: cover.id });
      const entry = await repos.journal.create(
        newJournal(plant.id, { photoIds: [own.id, shared.id, cover.id] }),
      );
      const other = await repos.journal.create(newJournal(plant.id, { photoIds: [shared.id] }));
      await repos.journal.deleteIfPlantActive(entry.id);
      expect(await repos.journal.listByPlant(plant.id)).toEqual([other]);
      expect(await repos.photos.getById(own.id)).toBeNull();
      expect(await repos.photos.getById(shared.id)).not.toBeNull();
      expect(await repos.photos.getById(cover.id)).not.toBeNull();
    });

    // Lần đọc đồng hồ 1, 2 là hai ảnh, lần 3 là mục.
    it.each([
      ['ảnh thứ 2', 2],
      ['bước ghi mục', 3],
    ])(`${name}: lỗi ở %s thì tạo và sửa không ghi gì`, async (_label, failAt) => {
      const ids: Uuid[] = [];
      const { repos, arm, wasTriggered } = await setupFailing();
      const plant = await withPlant(repos);
      const kept = await repos.photos.create(newPhotoInput(1));
      const dropped = await repos.photos.create(newPhotoInput(2));
      ids.push(kept.id, dropped.id);
      const entry = await repos.journal.create(newJournal(plant.id, { photoIds: ids }));
      const before = await snapshot(repos, plant.id, ids);
      const newPhotos = [newPhotoInput(3), newPhotoInput(4)];

      const attempts = [
        () => repos.journal.createWithPhotos({ entry: { ...ENTRY, plantId: plant.id }, newPhotos }),
        () =>
          repos.journal.updateWithPhotos(entry.id, {
            patch: { note: 'Không được lưu' },
            keepPhotoIds: [kept.id],
            newPhotos,
          }),
      ];
      for (const attempt of attempts) {
        // Ghi lại id của các ảnh đã tạo trong transaction, để chứng minh chúng không nằm lại trong kho.
        const uuid = vi.spyOn(crypto, 'randomUUID');
        arm(failAt);
        await errorOf(attempt());
        const written = uuid.mock.results.map((r) => r.value as Uuid);
        uuid.mockRestore();
        expect(wasTriggered()).toBe(true);
        expect(written).toHaveLength(failAt - 1);
        expect(await repos.photos.getMany(written)).toEqual([]);
        expect(await snapshot(repos, plant.id, ids)).toEqual(before);
      }
    });

    it(`${name}: ảnh giữ lại đã bị tab khác thay: không lưu thành mục trống, mục và ảnh tab kia không đổi`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const entry = await repos.journal.createWithPhotos({
        entry: { ...ENTRY, note: '', plantId: plant.id },
        newPhotos: [newPhotoInput(1)],
      });
      // Tab A thay ảnh P bằng Q, tab B vẫn đang giữ P.
      const other = await repos.journal.updateWithPhotos(entry.id, {
        patch: {},
        keepPhotoIds: [],
        newPhotos: [newPhotoInput(2)],
      });
      const before = await snapshot(repos, plant.id, other.photoIds);
      expect(before.photos).toHaveLength(1);
      const stale = { keepPhotoIds: entry.photoIds, newPhotos: [] };
      for (const patch of [{ heightCm: 5 }, { note: ' \n ', heightCm: 5 }]) {
        await expectDataError(
          repos.journal.updateWithPhotos(entry.id, { patch, ...stale }),
          'PHOTOS_GONE',
        );
        expect(await snapshot(repos, plant.id, other.photoIds)).toEqual(before);
      }
      // Có ghi chú hoặc ảnh mới thì lần lưu sau thắng (G1).
      const noted = await repos.journal.updateWithPhotos(entry.id, {
        patch: { note: 'Có chữ' },
        ...stale,
      });
      expect(noted).toMatchObject({ note: 'Có chữ', photoIds: [] });
      const withPhoto = await repos.journal.updateWithPhotos(entry.id, {
        patch: { note: '' },
        keepPhotoIds: entry.photoIds,
        newPhotos: [newPhotoInput(3)],
      });
      expect(withPhoto.photoIds).toHaveLength(1);
    });

    it(`${name}: ảnh mới sai cấu trúc thì VALIDATION, không ghi gì`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      await expectDataError(
        repos.journal.createWithPhotos({
          entry: { ...ENTRY, plantId: plant.id },
          newPhotos: [newPhotoInput(1), { ...newPhotoInput(2), width: 0 }],
        }),
        'VALIDATION',
      );
      expect(await repos.journal.listByPlant(plant.id)).toEqual([]);
    });

    it(`${name}: cây đã kết thúc thì PLANT_NOT_ACTIVE, tạo/sửa/xoá không ghi gì`, async () => {
      const repos = await setup();
      const plant = await withPlant(repos);
      const photo = await repos.photos.create(newPhotoInput(1));
      const entry = await repos.journal.create(newJournal(plant.id, { photoIds: [photo.id] }));
      await repos.plants.update(plant.id, { status: 'harvested', endedOn: '2026-12-20' });
      const before = await snapshot(repos, plant.id, [photo.id]);
      const newPhotos = [newPhotoInput(2)];
      await expectDataError(
        repos.journal.createWithPhotos({ entry: { ...ENTRY, plantId: plant.id }, newPhotos }),
        'PLANT_NOT_ACTIVE',
      );
      await expectDataError(
        repos.journal.updateWithPhotos(entry.id, {
          patch: { note: 'x' },
          keepPhotoIds: [],
          newPhotos,
        }),
        'PLANT_NOT_ACTIVE',
      );
      await expectDataError(repos.journal.deleteIfPlantActive(entry.id), 'PLANT_NOT_ACTIVE');
      expect(await snapshot(repos, plant.id, [photo.id])).toEqual(before);
    });

    it(`${name}: cây hoặc mục không tồn tại thì MISSING_REFERENCE / NOT_FOUND`, async () => {
      const repos = await setup();
      await expectDataError(
        repos.journal.createWithPhotos({
          entry: { ...ENTRY, plantId: MISSING_ID },
          newPhotos: [newPhotoInput(1)],
        }),
        'MISSING_REFERENCE',
      );
      expect(await repos.journal.listByPlant(MISSING_ID)).toEqual([]);
      await expectDataError(
        repos.journal.updateWithPhotos(MISSING_ID, {
          patch: { note: 'x' },
          keepPhotoIds: [],
          newPhotos: [newPhotoInput(1)],
        }),
        'NOT_FOUND',
      );
      await expectDataError(repos.journal.deleteIfPlantActive(MISSING_ID), 'NOT_FOUND');
    });
  });
}
