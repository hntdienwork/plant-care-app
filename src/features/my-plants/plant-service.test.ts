import { describe, expect, it, vi } from 'vitest';
import { listPlants } from '../../content/library';
import {
  createInMemoryRepositories,
  DataError,
  type DataRepositories,
  type NewCareTask,
  type NewUserPlant,
} from '../../data';
import { syncPlantSchedule } from '../schedule/schedule-service';
import {
  createPlant,
  deletePlant,
  editPlant,
  endPlant,
  PlantActionRefusedError,
  saveErrorMessage,
  transitionStage,
} from './plant-service';

const STAGES = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
const D = '2026-12-16';

const PLANT: NewUserPlant = {
  speciesSlug: 'rau-den',
  name: 'Cây A',
  startDate: '2026-12-01',
  plantingMethod: 'm',
  location: null,
  coverPhotoId: null,
  currentStageKey: 'a',
  stageEnteredOn: '2026-12-01',
  status: 'active',
  endReason: null,
  endedOn: null,
};

const photoInput = (seed = 1) => ({
  blob: new Blob([new Uint8Array(50).fill(seed)], { type: 'image/jpeg' }),
  thumbnail: new Blob([new Uint8Array(10).fill(seed)], { type: 'image/jpeg' }),
  mimeType: 'image/jpeg',
  width: 40,
  height: 30,
});

function task(
  plantId: string,
  stageKey: string | null,
  status: NewCareTask['status'],
  dueDate = D,
): NewCareTask {
  return {
    plantId,
    templateId: null,
    stageKey,
    type: 'water',
    title: `Việc ${stageKey ?? 'tự do'} ${status}`,
    dueDate,
    status,
    completedAt: status === 'done' || status === 'skipped' ? '2026-12-10T00:00:00.000Z' : null,
    origin: 'auto',
  };
}

async function snapshot(repos: DataRepositories, plantId: string) {
  return {
    plant: await repos.plants.getById(plantId),
    tasks: await repos.careTasks.listByPlant(plantId),
    history: await repos.stageHistory.listByPlant(plantId),
  };
}

/** Cây ở giai đoạn A với đủ loại việc (AC-T5-6a), kèm 1 cây khác cùng giai đoạn A. */
async function seedTransitionCase() {
  const repos = createInMemoryRepositories();
  const plant = await repos.plants.create(PLANT);
  const other = await repos.plants.create({ ...PLANT, name: 'Cây khác' });
  await repos.stageHistory.create({
    plantId: plant.id,
    stageKey: 'a',
    enteredOn: '2026-12-01',
    exitedOn: null,
  });
  await repos.careTasks.createMany([
    task(plant.id, 'a', 'pending'),
    task(plant.id, 'a', 'pending', '2026-12-20'),
    task(plant.id, 'a', 'done'),
    task(plant.id, 'a', 'skipped'),
    task(plant.id, 'b', 'pending'),
    task(plant.id, null, 'pending'),
    task(other.id, 'a', 'pending'),
  ]);
  return { repos, plant, other };
}

describe('AC-T5-6a/6c: transitionStage (R3)', () => {
  it('chuyển sang giai đoạn kế tiếp, chỉ huỷ 2 việc pending của A, đóng/mở lịch sử, không tạo việc mới', async () => {
    const { repos, plant, other } = await seedTransitionCase();
    const before = await snapshot(repos, plant.id);
    const otherBefore = await snapshot(repos, other.id);

    const updated = await transitionStage(repos, plant.id, STAGES, D);
    expect(updated.currentStageKey).toBe('b');
    expect(updated.stageEnteredOn).toBe(D);

    const after = await snapshot(repos, plant.id);
    expect(after.tasks).toHaveLength(before.tasks.length);
    const cancelled = after.tasks.filter((t) => t.status === 'cancelled');
    expect(cancelled).toHaveLength(2);
    for (const t of cancelled) {
      expect(t.stageKey).toBe('a');
      expect(t.completedAt).toBeNull();
    }
    const untouchedBefore = before.tasks.filter((t) => !cancelled.some((c) => c.id === t.id));
    const untouchedAfter = after.tasks.filter((t) => !cancelled.some((c) => c.id === t.id));
    expect(untouchedAfter).toEqual(untouchedBefore);
    expect(await snapshot(repos, other.id)).toEqual(otherBefore);

    expect(after.history.map((h) => [h.stageKey, h.enteredOn, h.exitedOn])).toEqual([
      ['a', '2026-12-01', D],
      ['b', D, null],
    ]);
  });

  it('không có StageHistory đang mở: vẫn chuyển được, tạo bản ghi mới', async () => {
    const repos = createInMemoryRepositories();
    const plant = await repos.plants.create(PLANT);
    await transitionStage(repos, plant.id, STAGES, D);
    const history = await repos.stageHistory.listByPlant(plant.id);
    expect(history.map((h) => [h.stageKey, h.enteredOn, h.exitedOn])).toEqual([['b', D, null]]);
  });

  it('lỗi lưu: ném lại lỗi gốc, dữ liệu như trước', async () => {
    const { repos, plant } = await seedTransitionCase();
    const before = await snapshot(repos, plant.id);
    vi.spyOn(repos.plants, 'transitionStage').mockRejectedValueOnce(
      new DataError('QUOTA_EXCEEDED', 'x'),
    );
    await expect(transitionStage(repos, plant.id, STAGES, D)).rejects.toMatchObject({
      code: 'QUOTA_EXCEEDED',
    });
    const after = await snapshot(repos, plant.id);
    expect(after.plant).toEqual(before.plant);
    expect(after.history.map((h) => [h.id, h.exitedOn])).toEqual(
      before.history.map((h) => [h.id, h.exitedOn]),
    );
    expect(after.tasks.map((t) => [t.id, t.status])).toEqual(
      before.tasks.map((t) => [t.id, t.status]),
    );
  });
});

describe('T6: createPlant và transitionStage tạo lịch khi biết loại cây (AC-T6-1g, 9f, FR-27, FR-28)', () => {
  const ot = listPlants().find((p) => p.slug === 'ot')!;
  const [first, second] = ot.stages;
  const input = {
    speciesSlug: 'ot',
    name: 'Cây',
    startDate: D,
    plantingMethod: ot.plantingMethods[0]!.key,
    location: null,
    currentStageKey: first!.key,
    stageEnteredOn: D,
    photo: null,
  };
  const checks = async (repos: DataRepositories, plantId: string) =>
    (await repos.careTasks.listByPlant(plantId)).map((t) => [t.stageKey, t.type, t.status]);

  it('tạo cây: đúng 1 việc R4; chuyển chủ động: việc cũ cancelled, có 1 việc mới; đồng bộ lại không đổi', async () => {
    const repos = createInMemoryRepositories();
    const plant = await createPlant(repos, input, { species: ot, today: D });
    expect(await checks(repos, plant.id)).toEqual([[first!.key, 'stage-check', 'pending']]);
    const moved = await transitionStage(repos, plant.id, ot.stages, '2026-12-20', { species: ot });
    const tasks = await repos.careTasks.listByPlant(plant.id);
    expect(tasks.map((t) => [t.stageKey, t.status, t.dueDate]).sort()).toEqual(
      [
        [first!.key, 'cancelled', '2027-01-15'],
        [second!.key, 'pending', '2026-12-25'],
      ].sort(),
    );
    await syncPlantSchedule(repos, moved, ot, '2026-12-20');
    expect(await repos.careTasks.listByPlant(plant.id)).toEqual(tasks);
  });

  it('[Đã có]: việc R4 được trả lời thành done, việc khác của giai đoạn cũ cancelled, việc người dùng giữ nguyên', async () => {
    const repos = createInMemoryRepositories();
    const plant = await createPlant(repos, input, { species: ot, today: D });
    const [check] = await repos.careTasks.listByPlant(plant.id);
    const [old, user] = await repos.careTasks.createMany([
      task(plant.id, first!.key, 'pending'),
      { ...task(plant.id, null, 'pending'), origin: 'user' },
    ]);
    await transitionStage(repos, plant.id, ot.stages, D, {
      species: ot,
      expectedStageKey: first!.key,
      completeTaskId: check!.id,
    });
    const done = await repos.careTasks.getById(check!.id);
    expect(done!.status).toBe('done');
    expect(done!.completedAt).not.toBeNull();
    expect((await repos.careTasks.getById(old!.id))!.status).toBe('cancelled');
    expect(await repos.careTasks.getById(user!.id)).toEqual(user);
  });

  it('xác nhận hai lần từ cùng một giai đoạn (vd 2 tab): lần sau bị từ chối, không nhảy thêm giai đoạn', async () => {
    const repos = createInMemoryRepositories();
    const plant = await createPlant(repos, input, { species: ot, today: D });
    const options = { species: ot, expectedStageKey: first!.key };
    await transitionStage(repos, plant.id, ot.stages, D, options);
    const before = await snapshot(repos, plant.id);
    const error = await transitionStage(repos, plant.id, ot.stages, D, options).catch(
      (e: unknown) => e,
    );
    expect((error as PlantActionRefusedError).reason).toBe('stale');
    expect(saveErrorMessage(error, 'x')).toMatch(/đã được chuyển giai đoạn/);
    expect(await snapshot(repos, plant.id)).toEqual(before);
  });

  it('AC-T6-9f: bước tạo lịch lỗi thì cây vẫn được tạo/chuyển, lần đồng bộ sau bù đủ', async () => {
    const repos = createInMemoryRepositories();
    const apply = vi
      .spyOn(repos.careTasks, 'applyGenerated')
      .mockRejectedValueOnce(new DataError('QUOTA_EXCEEDED', 'x'));
    const plant = await createPlant(repos, input, { species: ot, today: D });
    expect(await repos.plants.getById(plant.id)).toEqual(plant);
    expect(await checks(repos, plant.id)).toEqual([]);
    await syncPlantSchedule(repos, plant, ot, D);
    expect(await checks(repos, plant.id)).toHaveLength(1);

    apply.mockRejectedValueOnce(new DataError('QUOTA_EXCEEDED', 'x'));
    const moved = await transitionStage(repos, plant.id, ot.stages, D, { species: ot });
    expect(moved.currentStageKey).toBe(second!.key);
    expect(await checks(repos, plant.id)).toEqual([[first!.key, 'stage-check', 'cancelled']]);
    await syncPlantSchedule(repos, moved, ot, D);
    expect(await checks(repos, plant.id)).toContainEqual([second!.key, 'stage-check', 'pending']);
  });
});

describe('T8 (AC-T8-10b, AC-T8-10c): hai tab bấm trùng và dòng lịch sử lạ', () => {
  const ot = listPlants().find((p) => p.slug === 'ot')!;
  const [first, second] = ot.stages;

  it.each([
    ['có expectedStageKey', { species: ot, expectedStageKey: first!.key }],
    ['không có expectedStageKey', { species: ot }],
  ])(
    'hai lần chuyển đồng thời, %s: bên thua nhận stale, không có việc trùng',
    async (_l, options) => {
      const repos = createInMemoryRepositories();
      const plant = await createPlant(
        repos,
        {
          speciesSlug: 'ot',
          name: 'Cây',
          startDate: D,
          plantingMethod: ot.plantingMethods[0]!.key,
          location: null,
          currentStageKey: first!.key,
          stageEnteredOn: D,
          photo: null,
        },
        { species: ot, today: D },
      );
      const results = await Promise.allSettled([
        transitionStage(repos, plant.id, ot.stages, D, options),
        transitionStage(repos, plant.id, ot.stages, D, options),
      ]);
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      const lost = results.find((r) => r.status === 'rejected')!.reason as unknown;
      expect(lost).toBeInstanceOf(PlantActionRefusedError);
      expect((lost as PlantActionRefusedError).reason).toBe('stale');
      const after = await snapshot(repos, plant.id);
      expect(after.plant!.currentStageKey).toBe(second!.key);
      expect(after.history.filter((h) => h.exitedOn === null)).toHaveLength(1);
      expect(after.tasks.map((t) => [t.stageKey, t.status]).sort()).toEqual(
        [
          [first!.key, 'cancelled'],
          [second!.key, 'pending'],
        ].sort(),
      );
    },
  );

  it('cây có 2 dòng đang mở, một dòng vào sau hôm nay: chuyển còn 1 dòng mở, kết thúc còn 0', async () => {
    const { repos, plant } = await seedTransitionCase();
    const odd = { plantId: plant.id, stageKey: 'a', enteredOn: '2026-12-30', exitedOn: null };
    const open = async () =>
      (await repos.stageHistory.listByPlant(plant.id)).filter((h) => h.exitedOn === null);
    await repos.stageHistory.create(odd);
    expect(await open()).toHaveLength(2);
    await transitionStage(repos, plant.id, STAGES, D);
    expect((await open()).map((h) => h.stageKey)).toEqual(['b']);

    const extra = await repos.stageHistory.create(odd);
    await endPlant(repos, plant.id, 'dead', null, D);
    expect(await open()).toEqual([]);
    expect((await repos.stageHistory.getById(extra.id))!.exitedOn).toBe('2026-12-30');
  });
});

describe('AC-T5-6b: transitionStage bị từ chối thì không đổi dữ liệu', () => {
  it.each([
    ['giai đoạn cuối', { currentStageKey: 'c' }, 'last-stage'],
    ['cây đã kết thúc', { status: 'harvested' as const, endedOn: D }, 'not-active'],
    [
      'chưa tới ngày bắt đầu',
      { stageEnteredOn: '2026-12-20', startDate: '2026-12-20' },
      'not-started',
    ],
  ])('%s', async (_label, patch, reason) => {
    const { repos, plant } = await seedTransitionCase();
    await repos.plants.update(plant.id, patch);
    const before = await snapshot(repos, plant.id);
    const error = await transitionStage(repos, plant.id, STAGES, D).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(PlantActionRefusedError);
    expect((error as PlantActionRefusedError).reason).toBe(reason);
    expect(await snapshot(repos, plant.id)).toEqual(before);
  });
});

describe('AC-T5-7a: endPlant (R7)', () => {
  it('"Khác" + "  Chuyển nhà  ": huỷ mọi việc pending của cây, giữ done/skipped, đóng lịch sử, nhật ký/ảnh không đổi', async () => {
    const { repos, plant, other } = await seedTransitionCase();
    const photo = await repos.photos.create(photoInput());
    await repos.plants.update(plant.id, { coverPhotoId: photo.id });
    const journalPhoto = await repos.photos.create(photoInput(2));
    await repos.journal.create({
      plantId: plant.id,
      date: D,
      note: 'n',
      heightCm: null,
      photoIds: [journalPhoto.id],
      stageKey: 'a',
    });
    const journalBefore = await repos.journal.listByPlant(plant.id);
    const otherBefore = await snapshot(repos, other.id);
    const before = await snapshot(repos, plant.id);

    const ended = await endPlant(repos, plant.id, 'other', '  Chuyển nhà  ', D);
    expect(ended).toMatchObject({ status: 'other', endReason: 'Chuyển nhà', endedOn: D });

    const after = await snapshot(repos, plant.id);
    for (const t of after.tasks) {
      const old = before.tasks.find((b) => b.id === t.id)!;
      if (old.status === 'pending') {
        expect(t.status).toBe('cancelled');
        expect(t.completedAt).toBeNull();
      } else {
        expect(t).toEqual(old);
      }
    }
    expect(after.history.every((h) => h.exitedOn !== null)).toBe(true);
    expect(after.history.find((h) => h.stageKey === 'a')!.exitedOn).toBe(D);
    expect(await snapshot(repos, other.id)).toEqual(otherBefore);
    expect(await repos.journal.listByPlant(plant.id)).toEqual(journalBefore);
    expect((await repos.photos.getMany([photo.id, journalPhoto.id])).map((p) => p.id)).toEqual([
      photo.id,
      journalPhoto.id,
    ]);
  });

  it.each([
    ['harvested', 'harvested'],
    ['dead', 'dead'],
  ] as const)('lý do %s -> status %s, endReason null', async (reason, status) => {
    const repos = createInMemoryRepositories();
    const plant = await repos.plants.create(PLANT);
    expect(await endPlant(repos, plant.id, reason, null, D)).toMatchObject({
      status,
      endReason: null,
      endedOn: D,
    });
  });

  it('kết thúc lần hai bị từ chối, không đổi dữ liệu', async () => {
    const { repos, plant } = await seedTransitionCase();
    await endPlant(repos, plant.id, 'harvested', null, D);
    const before = await snapshot(repos, plant.id);
    await expect(endPlant(repos, plant.id, 'dead', null, '2026-12-17')).rejects.toBeInstanceOf(
      PlantActionRefusedError,
    );
    expect(await snapshot(repos, plant.id)).toEqual(before);
  });
});

describe('AC-T5-7d: deletePlant (R8)', () => {
  it('gọi đúng plants.delete; sau xoá không còn dữ liệu con hay ảnh không còn tham chiếu', async () => {
    const { repos, plant, other } = await seedTransitionCase();
    const cover = await repos.photos.create(photoInput());
    await repos.plants.update(plant.id, { coverPhotoId: cover.id });
    const otherPhoto = await repos.photos.create(photoInput(3));
    await repos.plants.update(other.id, { coverPhotoId: otherPhoto.id });
    const spy = vi.spyOn(repos.plants, 'delete');
    await deletePlant(repos, plant.id);
    expect(spy).toHaveBeenCalledWith(plant.id);
    expect(await repos.plants.getById(plant.id)).toBeNull();
    expect(await repos.careTasks.listByPlant(plant.id)).toEqual([]);
    expect(await repos.stageHistory.listByPlant(plant.id)).toEqual([]);
    expect(await repos.photos.getById(cover.id)).toBeNull();
    expect(await repos.photos.getById(otherPhoto.id)).not.toBeNull();
    expect(await repos.plants.getById(other.id)).not.toBeNull();
  });

  it('xoá lỗi thì ném lỗi, dữ liệu giữ nguyên', async () => {
    const { repos, plant } = await seedTransitionCase();
    const before = await snapshot(repos, plant.id);
    vi.spyOn(repos.plants, 'delete').mockRejectedValueOnce(
      new DataError('STORAGE_UNAVAILABLE', 'x'),
    );
    await expect(deletePlant(repos, plant.id)).rejects.toBeInstanceOf(DataError);
    expect(await snapshot(repos, plant.id)).toEqual(before);
  });
});

describe('AC-T5-2i (dịch vụ): createPlant dọn sạch khi lỗi', () => {
  const input = {
    speciesSlug: 'ot',
    name: 'Ớt của tôi',
    startDate: D,
    plantingMethod: 'gieo-uom-roi-trong',
    location: null,
    currentStageKey: 'gieo-uom',
    stageEnteredOn: D,
  };

  it('thành công: 1 cây active, 1 StageHistory đang mở, 1 Photo, 0 CareTask', async () => {
    const repos = createInMemoryRepositories();
    const plant = await createPlant(repos, { ...input, photo: photoInput() });
    expect(plant).toMatchObject({ status: 'active', endReason: null, endedOn: null });
    expect(await repos.stageHistory.listByPlant(plant.id)).toMatchObject([
      { stageKey: 'gieo-uom', enteredOn: D, exitedOn: null },
    ]);
    expect(await repos.photos.getById(plant.coverPhotoId!)).not.toBeNull();
    expect(await repos.careTasks.listByDueDate({})).toEqual([]);
  });

  it.each(['stageHistory', 'photos', 'plants'] as const)(
    'lỗi QUOTA_EXCEEDED ở bước %s: không còn bản ghi nào',
    async (step) => {
      const repos = createInMemoryRepositories();
      const photoCreate = vi.spyOn(repos.photos, 'create');
      vi.spyOn(repos[step], 'create').mockRejectedValueOnce(new DataError('QUOTA_EXCEEDED', 'x'));
      const error = await createPlant(repos, { ...input, photo: photoInput() }).catch(
        (e: unknown) => e,
      );
      expect(saveErrorMessage(error, 'khác')).toBe(
        'Bộ nhớ trình duyệt đã đầy. Hãy xoá bớt ảnh hoặc cây cũ rồi thử lại.',
      );
      expect(await repos.plants.list()).toEqual([]);
      const createdPhotoIds = (
        await Promise.all(photoCreate.mock.results.map((r) => r.value.catch(() => null)))
      )
        .filter(Boolean)
        .map((p) => (p as { id: string }).id);
      expect(await repos.photos.getMany(createdPhotoIds)).toEqual([]);
    },
  );

  it('lỗi khác -> thông báo chung', () => {
    expect(saveErrorMessage(new Error('x'), 'Không lưu được cây. Vui lòng thử lại.')).toBe(
      'Không lưu được cây. Vui lòng thử lại.',
    );
  });
});

describe('AC-T5-8b/8c: editPlant', () => {
  async function seedEdit() {
    const { repos, plant } = await seedTransitionCase();
    const cover = await repos.photos.create(photoInput());
    await repos.plants.update(plant.id, { coverPhotoId: cover.id, location: 'Ban công' });
    return { repos, plant: (await repos.plants.getById(plant.id))!, cover };
  }

  const FIXED = [
    'startDate',
    'plantingMethod',
    'currentStageKey',
    'stageEnteredOn',
    'status',
  ] as const;

  it.each([
    ['đổi tên + vị trí, giữ ảnh', { kind: 'keep' as const }],
    ['thay ảnh', { kind: 'replace' as const, photo: photoInput(9) }],
    ['bỏ ảnh', { kind: 'remove' as const }],
  ])('%s: CareTask/StageHistory bằng nhau sâu, các trường cố định không đổi', async (_l, cover) => {
    const { repos, plant, cover: oldCover } = await seedEdit();
    const before = await snapshot(repos, plant.id);
    const updated = await editPlant(repos, plant.id, { name: 'Tên mới', location: null, cover });
    const after = await snapshot(repos, plant.id);
    expect(after.tasks).toEqual(before.tasks);
    expect(after.history).toEqual(before.history);
    for (const f of FIXED) expect(updated[f]).toBe(plant[f]);
    expect(updated.name).toBe('Tên mới');
    expect(updated.location).toBeNull();
    if (cover.kind === 'keep') {
      expect(updated.coverPhotoId).toBe(oldCover.id);
    } else {
      // Ảnh cũ không còn tham chiếu thì bị xoá.
      expect(await repos.photos.getById(oldCover.id)).toBeNull();
      expect(updated.coverPhotoId === null).toBe(cover.kind === 'remove');
    }
  });

  it('cập nhật lỗi sau khi đã tạo ảnh mới: ảnh mới bị dọn, cây giữ ảnh cũ', async () => {
    const { repos, plant, cover } = await seedEdit();
    const created = vi.spyOn(repos.photos, 'create');
    vi.spyOn(repos.plants, 'update').mockRejectedValueOnce(new DataError('QUOTA_EXCEEDED', 'x'));
    await expect(
      editPlant(repos, plant.id, {
        name: 'X',
        location: null,
        cover: { kind: 'replace', photo: photoInput(5) },
      }),
    ).rejects.toBeInstanceOf(DataError);
    const newPhoto = await created.mock.results[0]!.value;
    expect(await repos.photos.getById(newPhoto.id)).toBeNull();
    expect((await repos.plants.getById(plant.id))!.coverPhotoId).toBe(cover.id);
    expect(await repos.photos.getById(cover.id)).not.toBeNull();
  });

  it('cây đã kết thúc không sửa được', async () => {
    const { repos, plant } = await seedEdit();
    await endPlant(repos, plant.id, 'dead', null, D);
    await expect(
      editPlant(repos, plant.id, { name: 'X', location: null, cover: { kind: 'keep' } }),
    ).rejects.toBeInstanceOf(PlantActionRefusedError);
  });
});
