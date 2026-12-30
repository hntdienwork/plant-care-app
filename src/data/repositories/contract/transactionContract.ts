import { describe, expect, it } from 'vitest';
import type { DataErrorCode } from '../errors';
import type { DataRepositories, DataSnapshot } from '../types';
import {
  createTestClock,
  describePhoto,
  errorOf,
  expectDataError,
  newJournal,
  newPhotoInput,
  newPlant,
  newStage,
  newTask,
  type RepositoryFactory,
} from './repositoryContract';

/**
 * Contract test của các thao tác nhiều bảng trong MỘT transaction (T8), chạy cho mọi implementation.
 * Tách khỏi repositoryContract.ts vì cần gây lỗi ở tầng lưu trữ, mỗi implementation gây lỗi một cách.
 */

const MISSING_ID = '00000000-0000-4000-8000-000000000000';

/** Gây lỗi ở tầng lưu trữ, giữa transaction. `restoreMocks` gỡ sau mỗi test. */
export interface StorageFaults {
  /** Lần ghi bản ghi đầu tiên thoả `match` bị lỗi. Trả hàm cho biết lỗi đã xảy ra chưa. */
  failPut(match: (record: Record<string, unknown>) => boolean): () => boolean;
  /** Lần thứ `nth` (từ 1) xoá cả bảng có dữ liệu bị lỗi. */
  failClear(nth: number): () => boolean;
}

export function runTransactionContract(
  name: string,
  factory: RepositoryFactory,
  faults: StorageFaults,
): void {
  const setup = () => factory({ now: createTestClock() });

  describe(`${name}: chuyển giai đoạn trong một transaction (T8, AC-T8-10)`, () => {
    const DATE = '2026-12-16';
    const MOVE = { fromStageKey: 'nay-mam', toStageKey: 'cay-con', date: DATE };

    async function seedStage(repos: DataRepositories) {
      const plant = await repos.plants.create(newPlant());
      const other = await repos.plants.create(newPlant({ name: 'Cây khác' }));
      await repos.stageHistory.create(newStage(plant.id));
      await repos.stageHistory.create(newStage(other.id));
      const [first, second, done, nextStage, free] = await repos.careTasks.createMany([
        newTask(plant.id),
        newTask(plant.id, { dueDate: '2026-12-20' }),
        newTask(plant.id, { status: 'done', completedAt: '2026-12-10T00:00:00.000Z' }),
        newTask(plant.id, { stageKey: 'cay-con' }),
        newTask(plant.id, { stageKey: null, origin: 'user' }),
        newTask(other.id),
      ]);
      return { plant, other, first, second, done, nextStage, free };
    }
    const dump = async (repos: DataRepositories, plantId: string) => ({
      plant: await repos.plants.getById(plantId),
      history: await repos.stageHistory.listByPlant(plantId),
      tasks: await repos.careTasks.listByPlant(plantId),
    });
    const openRows = async (repos: DataRepositories, plantId: string) =>
      (await repos.stageHistory.listByPlant(plantId)).filter((h) => h.exitedOn === null);

    it(`${name}: đóng dòng cũ, mở dòng mới, việc R4 thành done, việc pending khác của giai đoạn cũ bị huỷ`, async () => {
      const repos = await setup();
      const { plant, other, first, second, done, nextStage, free } = await seedStage(repos);
      const otherBefore = await dump(repos, other.id);
      const moved = await repos.plants.transitionStage(plant.id, {
        ...MOVE,
        completeTaskId: first!.id,
      });
      expect(moved).toEqual({
        ...plant,
        currentStageKey: 'cay-con',
        stageEnteredOn: DATE,
        updatedAt: moved.updatedAt,
      });
      const after = await dump(repos, plant.id);
      expect(after.plant).toEqual(moved);
      expect(after.history.map((h) => [h.stageKey, h.enteredOn, h.exitedOn])).toEqual([
        ['nay-mam', '2026-12-01', DATE],
        ['cay-con', DATE, null],
      ]);
      const task = (id: string) => after.tasks.find((t) => t.id === id)!;
      expect(task(first!.id).status).toBe('done');
      expect(task(first!.id).completedAt).not.toBeNull();
      expect(task(second!.id)).toMatchObject({ status: 'cancelled', completedAt: null });
      for (const kept of [done, nextStage, free]) expect(task(kept!.id)).toEqual(kept);
      expect(await dump(repos, other.id)).toEqual(otherBefore);
    });

    it(`${name}: hai lần gọi đồng thời từ cùng giai đoạn: một thành công, một STAGE_CHANGED`, async () => {
      const repos = await setup();
      const { plant } = await seedStage(repos);
      const results = await Promise.allSettled([
        repos.plants.transitionStage(plant.id, MOVE),
        repos.plants.transitionStage(plant.id, MOVE),
      ]);
      expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
      const lost = results.find((r) => r.status === 'rejected')!;
      expect(lost.reason).toMatchObject({ code: 'STAGE_CHANGED' });
      expect((await repos.plants.getById(plant.id))!.currentStageKey).toBe('cay-con');
      expect(await openRows(repos, plant.id)).toHaveLength(1);
      expect(await repos.stageHistory.listByPlant(plant.id)).toHaveLength(2);
    });

    it(`${name}: cây đã kết thúc, đã sang giai đoạn khác hoặc không tồn tại thì từ chối, không đổi gì`, async () => {
      const repos = await setup();
      const { plant } = await seedStage(repos);
      const before = await dump(repos, plant.id);
      await expectDataError(
        repos.plants.transitionStage(plant.id, { ...MOVE, fromStageKey: 'khac' }),
        'STAGE_CHANGED',
      );
      expect(await dump(repos, plant.id)).toEqual(before);
      await repos.plants.update(plant.id, { status: 'dead', endedOn: DATE });
      const ended = await dump(repos, plant.id);
      await expectDataError(repos.plants.transitionStage(plant.id, MOVE), 'PLANT_NOT_ACTIVE');
      expect(await dump(repos, plant.id)).toEqual(ended);
      await expectDataError(repos.plants.transitionStage(MISSING_ID, MOVE), 'NOT_FOUND');
    });

    it(`${name}: có sẵn 2 dòng đang mở, một dòng vào sau ngày chuyển: đóng cả hai, còn đúng 1 dòng mở`, async () => {
      const repos = await setup();
      const { plant } = await seedStage(repos);
      await repos.stageHistory.create(newStage(plant.id, { enteredOn: '2026-12-25' }));
      await repos.plants.transitionStage(plant.id, MOVE);
      const history = await repos.stageHistory.listByPlant(plant.id);
      expect(history.map((h) => [h.stageKey, h.enteredOn, h.exitedOn])).toEqual([
        ['nay-mam', '2026-12-01', DATE],
        ['cay-con', DATE, null],
        ['nay-mam', '2026-12-25', '2026-12-25'],
      ]);
    });

    it.each([
      ['đóng dòng lịch sử', (r: Record<string, unknown>) => r['exitedOn'] === DATE],
      ['cập nhật cây', (r: Record<string, unknown>) => r['currentStageKey'] === 'cay-con'],
    ])(`${name}: lỗi ở bước %s: cây, việc, lịch sử giữ nguyên`, async (_step, match) => {
      const repos = await setup();
      const { plant } = await seedStage(repos);
      const before = await dump(repos, plant.id);
      const failed = faults.failPut(match);
      await errorOf(repos.plants.transitionStage(plant.id, MOVE));
      expect(failed()).toBe(true);
      expect(await dump(repos, plant.id)).toEqual(before);
    });
  });

  describe(`${name}: đọc, thay, xoá toàn bộ dữ liệu (T8)`, () => {
    async function seedAll(repos: DataRepositories, seed: number) {
      const cover = await repos.photos.create(newPhotoInput(seed));
      const inJournal = await repos.photos.create(newPhotoInput(seed + 1));
      const plant = await repos.plants.create(
        newPlant({ name: `Cây ${seed} 🌱`, coverPhotoId: cover.id }),
      );
      await repos.plants.create(newPlant({ status: 'dead', endedOn: '2026-12-09' }));
      // 2 dòng đang mở của một cây: giữ nguyên (FR-36).
      await repos.stageHistory.create(newStage(plant.id));
      await repos.stageHistory.create(newStage(plant.id, { enteredOn: '2026-12-03' }));
      const completedAt = '2026-12-10T00:00:00.000Z';
      await repos.careTasks.createMany([
        newTask(plant.id),
        newTask(plant.id, { status: 'done', completedAt }),
        newTask(plant.id, { status: 'skipped', completedAt, autoSkipped: true }),
        newTask(plant.id, { status: 'cancelled', occurrenceDate: '2026-12-10' }),
      ]);
      await repos.journal.create(newJournal(plant.id, { photoIds: [inJournal.id, cover.id] }));
      await repos.settings.update({
        welcomeSeenAt: '2026-12-01T00:00:00.000Z',
        lastBackupAt: `2026-12-0${seed}T00:00:00.000Z`,
      });
      return repos.backup.readAll();
    }
    const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : 1);
    const comparable = async (snapshot: DataSnapshot) => ({
      plants: [...snapshot.plants].sort(byId),
      stageHistory: [...snapshot.stageHistory].sort(byId),
      careTasks: [...snapshot.careTasks].sort(byId),
      journal: [...snapshot.journal].sort(byId),
      photos: await Promise.all([...snapshot.photos].sort(byId).map(describePhoto)),
      settings: snapshot.settings,
    });
    const dump = async (repos: DataRepositories) => comparable(await repos.backup.readAll());

    /** Kho có dữ liệu cũ, và một bộ dữ liệu khác (id khác) để thay vào. */
    async function seedReplace() {
      const next = await seedAll(await setup(), 5);
      const repos = await setup();
      await seedAll(repos, 1);
      const before = await dump(repos);
      expect(before.plants).toHaveLength(2);
      return { repos, next, before };
    }

    it(`${name}: AC-T8-2b: thay toàn bộ rồi đọc lại bằng nhau sâu, không còn dữ liệu cũ`, async () => {
      const { repos, next } = await seedReplace();
      await repos.backup.replaceAll(next);
      expect(await dump(repos)).toEqual(await comparable(next));
      expect(next.stageHistory.filter((h) => h.exitedOn === null)).toHaveLength(2);
      expect(await repos.backup.counts()).toEqual({ plants: 2, journal: 1, photos: 2 });
      // Đường đọc bình thường (index) cũng thấy dữ liệu mới.
      const plant = next.plants.find((p) => p.status === 'active')!;
      expect(await repos.careTasks.listByPlant(plant.id)).toHaveLength(4);
      expect(await repos.settings.get()).toEqual(next.settings);
    });

    it(`${name}: đọc kho trống; thay bằng dữ liệu không có Settings`, async () => {
      const empty = await (await setup()).backup.readAll();
      expect(empty).toEqual({
        plants: [],
        stageHistory: [],
        careTasks: [],
        journal: [],
        photos: [],
        settings: null,
      });
      const { repos } = await seedReplace();
      await repos.backup.replaceAll(empty);
      expect(await repos.backup.readAll()).toEqual(empty);
    });

    it.each([
      ['bản ghi ảnh thứ 2', (next: DataSnapshot) => next.photos[1]!.id],
      ['bảng cuối (settings)', () => 'settings'],
    ])(`${name}: AC-T8-3b: lỗi ghi ở %s: dữ liệu cũ còn nguyên, kể cả ảnh`, async (_step, idOf) => {
      const { repos, next, before } = await seedReplace();
      const id = idOf(next);
      const failed = faults.failPut(
        (r) =>
          r['id'] === id &&
          (id !== 'settings' || r['lastBackupAt'] === next.settings!.lastBackupAt),
      );
      await errorOf(repos.backup.replaceAll(next));
      expect(failed()).toBe(true);
      expect(await dump(repos)).toEqual(before);
      // Hết lỗi thì cùng dữ liệu đó thay được.
      await repos.backup.replaceAll(next);
      expect(await dump(repos)).toEqual(await comparable(next));
    });

    it.each<[string, (next: DataSnapshot) => DataSnapshot, DataErrorCode]>([
      ['id trùng', (n) => ({ ...n, plants: [...n.plants, n.plants[0]!] }), 'VALIDATION'],
      ['việc của cây không có', (n) => ({ ...n, plants: [n.plants[1]!] }), 'MISSING_REFERENCE'],
      [
        'key lạ',
        (n) => ({ ...n, settings: { ...n.settings!, la: 1 } as DataSnapshot['settings'] }),
        'VALIDATION',
      ],
      [
        'ảnh SVG',
        (n) => ({ ...n, photos: [{ ...n.photos[0]!, mimeType: 'image/svg+xml' }] }),
        'VALIDATION',
      ],
    ])(`${name}: đầu vào sai (%s) thì từ chối, không đổi gì`, async (_label, edit, code) => {
      const { repos, next, before } = await seedReplace();
      // Cây còn hoạt động phải đứng đầu để ca "cây không có" bỏ đúng cây có dữ liệu con.
      next.plants.sort((a) => (a.status === 'active' ? -1 : 1));
      await expectDataError(repos.backup.replaceAll(edit(next)), code);
      expect(await dump(repos)).toEqual(before);
    });

    it(`${name}: AC-T8-5b: xoá toàn bộ, giữ schemaVersion, ghi tiếp được`, async () => {
      const { repos } = await seedReplace();
      await repos.backup.clearAll();
      expect(await repos.backup.readAll()).toEqual(await (await setup()).backup.readAll());
      expect(await repos.getSchemaVersion()).toBe(2);
      await repos.plants.create(newPlant());
      expect((await repos.backup.counts()).plants).toBe(1);
    });

    it.each([1, 2, 6])(
      `${name}: AC-T8-5b: xoá lỗi ở bảng thứ %i: dữ liệu còn nguyên`,
      async (nth) => {
        const { repos, before } = await seedReplace();
        const failed = faults.failClear(nth);
        await errorOf(repos.backup.clearAll());
        expect(failed()).toBe(true);
        expect(await dump(repos)).toEqual(before);
      },
    );
  });
}
