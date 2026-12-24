import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { validBundle, type Draft } from '../../content/__fixtures__/validBundle.ts';
import type { Plant } from '../../content/index.ts';
import {
  createInMemoryRepositories,
  DataError,
  type DataRepositories,
  type NewCareTask,
  type UserPlant,
} from '../../data';
import { dueCount } from '../../domain/care-schedule';
import { addDays } from '../../domain/local-date';
import { endPlant, transitionStage } from '../my-plants/plant-service';
import {
  addUserTask,
  completeTask,
  postponeTask,
  skipTask,
  syncAllSchedules,
  syncPlantSchedule,
} from './schedule-service';

const D0 = '2026-12-01';
const value = (min: number, unit: string) => ({ values: [{ min, max: min, unit, sources: [] }] });

/** Fixture: giai đoạn đầu có 1 mẫu lặp mỗi `days` ngày và 1 việc một lần, thời lượng 60 ngày. */
function species(days: number, withOnce = false): Plant {
  const plant: Draft = validBundle().plants[0];
  plant.stages[0].duration = value(60, 'day');
  const [repeat, once] = plant.stages[0].tasks;
  repeat.schedule = { type: 'repeat', interval: value(days, 'days-between') };
  plant.stages[0].tasks = withOnce ? [repeat, once] : [repeat];
  return plant as Plant;
}

async function addPlant(repos: DataRepositories, enteredOn = D0, name = 'A'): Promise<UserPlant> {
  return repos.plants.create({
    speciesSlug: 'mau',
    name,
    startDate: enteredOn,
    plantingMethod: 'm',
    location: null,
    coverPhotoId: null,
    currentStageKey: 'gieo-hat',
    stageEnteredOn: enteredOn,
    status: 'active',
    endReason: null,
    endedOn: null,
  });
}

let repos: DataRepositories;
let clock: number;
beforeEach(() => {
  clock = Date.UTC(2026, 11, 1);
  // Mỗi lần ghi có thời điểm khác nhau: updatedAt không đổi nghĩa là không ghi.
  repos = createInMemoryRepositories({ now: () => new Date((clock += 1000)) });
});
afterEach(() => vi.restoreAllMocks());

const all = (id: string) => repos.careTasks.listByPlant(id);
const repeats = async (id: string) => (await all(id)).filter((t) => t.type === 'water');

describe('đồng bộ lịch', () => {
  it('AC-T6-9c: lần 2, song song hay tuần tự, không ghi gì', async () => {
    const plant = await addPlant(repos);
    const s = species(2, true);
    await Promise.all([1, 2, 3].map(() => syncPlantSchedule(repos, plant, s, D0)));
    const before = await all(plant.id);
    // 8 lần lặp + 1 việc một lần + 1 việc R4.
    expect(before).toHaveLength(10);
    await syncPlantSchedule(repos, plant, s, D0);
    expect(await all(plant.id)).toEqual(before);
  });

  it('AC-T6-1i: 20 ngày không mở app', async () => {
    const plant = await addPlant(repos);
    const s = species(1);
    await syncPlantSchedule(repos, plant, s, D0);
    expect(await repeats(plant.id)).toHaveLength(15);

    const today = addDays(D0, 20);
    await syncPlantSchedule(repos, plant, s, today);
    const tasks = await repeats(plant.id);
    const skipped = tasks.filter((t) => t.status === 'skipped');
    expect(skipped.map((t) => t.occurrenceDate)).toEqual(
      Array.from({ length: 15 }, (_, i) => addDays(D0, i)),
    );
    for (const t of skipped) {
      expect(t.autoSkipped).toBe(true);
      expect(t.completedAt).not.toBeNull();
    }
    const pending = tasks.filter((t) => t.status === 'pending');
    expect(pending.map((t) => t.occurrenceDate)).toEqual(
      Array.from({ length: 16 }, (_, i) => addDays(D0, 19 + i)),
    );
    expect(pending.filter((t) => t.dueDate < today)).toHaveLength(1);
    expect(dueCount(await all(plant.id), today)).toBe(2);
  });

  it('AC-T6-1h: 3 lần quá hạn; việc một lần, R4 và việc người dùng quá hạn không bị tự bỏ qua', async () => {
    const plant = await addPlant(repos);
    const s = species(2, true);
    await syncPlantSchedule(repos, plant, s, D0);
    for (const title of ['U1', 'U2']) {
      await addUserTask(repos, { plantId: plant.id, title, dueDate: D0 });
    }
    // Hạn 01, 03, 05 quá hạn vào ngày 06.
    await syncPlantSchedule(repos, plant, s, '2026-12-06');
    expect((await repeats(plant.id)).slice(0, 4).map((t) => [t.status, t.autoSkipped])).toEqual([
      ['skipped', true],
      ['skipped', true],
      ['pending', false],
      ['pending', false],
    ]);
    const others = (await all(plant.id)).filter((t) => t.type !== 'water');
    expect(others).toHaveLength(4);
    expect(others.every((t) => t.status === 'pending')).toBe(true);
  });

  it('AC-T6-1j: dời không đổi ngày gốc, không kéo theo lần khác, không sinh lại', async () => {
    const plant = await addPlant(repos);
    const s = species(3);
    await syncPlantSchedule(repos, plant, s, D0);
    const before = await repeats(plant.id);
    const moved = await postponeTask(repos, before[0]!, D0);
    expect(moved).toMatchObject({ dueDate: '2026-12-02', occurrenceDate: D0, status: 'pending' });
    expect((await repeats(plant.id)).slice(1)).toEqual(before.slice(1));
    // Ngày 02 có thêm lần 2026-12-16 (H + 14).
    for (const [today, count] of [
      [D0, 5],
      ['2026-12-02', 6],
    ] as const) {
      await syncPlantSchedule(repos, plant, s, today);
      const tasks = await repeats(plant.id);
      expect(tasks.filter((t) => t.occurrenceDate === D0)).toHaveLength(1);
      expect(tasks).toHaveLength(count);
    }
  });

  it('AC-T6-1g: chuyển giai đoạn giữa chừng rồi đồng bộ lại không sinh lại việc giai đoạn cũ', async () => {
    const plant = await addPlant(repos);
    const s = species(5, true);
    await syncPlantSchedule(repos, plant, s, D0);
    const [first, second] = await repeats(plant.id);
    await completeTask(repos, first!);
    await skipTask(repos, second!);
    const user = await addUserTask(repos, { plantId: plant.id, title: 'U', dueDate: '2026-12-20' });
    const today = '2026-12-07';
    const moved = await transitionStage(repos, plant.id, s.stages, today, { species: s });
    await syncPlantSchedule(repos, moved, s, today);
    const tasks = await all(plant.id);
    const old = tasks.filter((t) => t.stageKey === 'gieo-hat');
    expect(old.filter((t) => t.status === 'pending')).toEqual([]);
    expect(old.find((t) => t.id === first!.id)!.status).toBe('done');
    expect(old.find((t) => t.id === second!.id)).toMatchObject({
      status: 'skipped',
      autoSkipped: false,
    });
    expect(await repos.careTasks.getById(user.id)).toEqual(user);
    // Giai đoạn 2: thời lượng 2-3 tuần, tính từ ngày chuyển.
    const fresh = tasks.filter((t) => t.stageKey === 'cay-con');
    expect(fresh.map((t) => [t.type, t.dueDate])).toEqual([['stage-check', '2026-12-21']]);
  });

  it('FR-10: việc của giai đoạn cũ còn pending do lần chuyển bị ngắt thì được huỷ', async () => {
    const plant = await addPlant(repos);
    const s = species(5);
    await syncPlantSchedule(repos, plant, s, D0);
    const moved = await repos.plants.update(plant.id, {
      currentStageKey: 'cay-con',
      stageEnteredOn: '2026-12-03',
    });
    await syncPlantSchedule(repos, moved, s, '2026-12-03');
    const pending = (await all(plant.id)).filter((t) => t.status === 'pending');
    expect(pending.map((t) => t.stageKey)).toEqual(['cay-con']);
  });

  it('bản ghi cây đã cũ (vừa chuyển giai đoạn ở nơi khác): không ghi, không huỷ việc giai đoạn mới', async () => {
    const stale = await addPlant(repos);
    const s = species(5);
    await syncPlantSchedule(repos, stale, s, D0);
    await transitionStage(repos, stale.id, s.stages, D0, { species: s });
    const before = await all(stale.id);
    await syncPlantSchedule(repos, stale, s, D0);
    expect(await all(stale.id)).toEqual(before);
  });

  it('AC-T6-1m: cây đã kết thúc không sinh việc; kết thúc huỷ cả R4 và việc người dùng', async () => {
    const plant = await addPlant(repos);
    const s = species(5);
    await syncPlantSchedule(repos, plant, s, D0);
    await addUserTask(repos, { plantId: plant.id, title: 'U', dueDate: D0 });
    const ended = await endPlant(repos, plant.id, 'dead', null, D0);
    const before = await all(plant.id);
    expect(before.every((t) => t.status === 'cancelled')).toBe(true);
    await syncPlantSchedule(repos, ended, s, '2026-12-20');
    expect(await syncAllSchedules(repos, () => s, '2026-12-20')).toBe(0);
    expect(await all(plant.id)).toEqual(before);
    await expect(
      addUserTask(repos, { plantId: plant.id, title: 'U', dueDate: D0 }),
    ).rejects.toBeInstanceOf(DataError);
  });

  it('AC-T6-1n: nội dung không còn: không sinh, không huỷ, R5 vẫn áp', async () => {
    const plant = await addPlant(repos);
    await syncPlantSchedule(repos, plant, species(1), D0);
    const count = (await all(plant.id)).length;
    await syncPlantSchedule(repos, plant, undefined, '2026-12-04');
    const tasks = await all(plant.id);
    expect(tasks).toHaveLength(count);
    expect(tasks.filter((t) => t.status === 'cancelled')).toEqual([]);
    expect(tasks.filter((t) => t.autoSkipped)).toHaveLength(2);
  });

  it('AC-T6-9f: lỗi ở một cây không chặn cây khác', async () => {
    const a = await addPlant(repos, D0, 'A');
    const b = await addPlant(repos, D0, 'B');
    vi.spyOn(repos.careTasks, 'applyGenerated').mockRejectedValueOnce(
      new DataError('QUOTA_EXCEEDED', 'x'),
    );
    const s = species(5);
    expect(await syncAllSchedules(repos, () => s, D0)).toBe(1);
    expect(await all(a.id)).toEqual([]);
    expect((await all(b.id)).length).toBeGreaterThan(0);
    expect(await syncAllSchedules(repos, () => s, D0)).toBe(0);
    expect((await all(a.id)).length).toBe((await all(b.id)).length);
  });
});

describe('thao tác trên việc', () => {
  it('AC-T6-3e: việc không còn pending hoặc đã dời ở nơi khác thì không ghi đè', async () => {
    const plant = await addPlant(repos);
    const input: Omit<NewCareTask, 'title'> = {
      plantId: plant.id,
      templateId: null,
      stageKey: null,
      type: 'other',
      dueDate: D0,
      status: 'pending',
      completedAt: null,
      origin: 'user',
    };
    const task = await repos.careTasks.create({ ...input, title: 'x' });
    const done = await completeTask(repos, task);
    expect(done).toMatchObject({ status: 'done', autoSkipped: false });
    expect(await skipTask(repos, task)).toBeNull();
    expect(await postponeTask(repos, task, D0)).toBeNull();
    expect(await repos.careTasks.getById(task.id)).toEqual(done);

    const other = await repos.careTasks.create({ ...input, title: 'y' });
    const moved = await postponeTask(repos, other, D0);
    expect(await completeTask(repos, other)).toBeNull();
    expect(await repos.careTasks.getById(other.id)).toEqual(moved);
  });
});
