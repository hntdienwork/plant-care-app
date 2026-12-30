import { describe, expect, it } from 'vitest';
import type { DataRepositories } from '../types';
import {
  createTestClock,
  errorOf,
  expectDataError,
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
}
