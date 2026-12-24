import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import {
  createTestClock,
  describePhoto,
  expectDataError,
  newGenerated,
  newJournal,
  newPhotoInput,
  newPlant,
  newStage,
  newTask,
} from '../contract/repositoryContract';
import { CURRENT_SCHEMA_VERSION, MIGRATIONS, type MigrationStep } from '../schema';
import type { DataRepositories } from '../types';
import { openIndexedDbRepositories } from './openIndexedDbRepositories';

/**
 * Test migration (AC-T2-4) trên fake-indexeddb, với chuỗi migration riêng cho test:
 * chuỗi thật + một version giả lập kế tiếp (thêm trường `priority` có mặc định vào CareTask và index mới).
 */

/** Version hiện tại của chuỗi thật và version giả lập ngay sau nó. */
const CURRENT = CURRENT_SCHEMA_VERSION;
const NEXT = CURRENT_SCHEMA_VERSION + 1;

const NEXT_STEP: MigrationStep = {
  version: NEXT,
  stores: { careTasks: 'id, plantId, dueDate, priority' },
  transforms: { careTasks: (record) => ({ ...record, priority: 'normal' }) },
};
const CHAIN_CURRENT = MIGRATIONS;
const CHAIN_NEXT = [...MIGRATIONS, NEXT_STEP];
const FAILING_NEXT: MigrationStep = {
  ...NEXT_STEP,
  transforms: {
    careTasks: () => {
      throw new Error('Lỗi giả lập trong migration');
    },
  },
};

function env() {
  return { indexedDB: new IDBFactory(), IDBKeyRange, dbName: 'test-migration' };
}

async function seedAllEntities(repos: DataRepositories) {
  const cover = await repos.photos.create(newPhotoInput(1));
  const inJournal = await repos.photos.create(newPhotoInput(2));
  const plant = await repos.plants.create(newPlant({ coverPhotoId: cover.id }));
  await repos.stageHistory.create(newStage(plant.id));
  await repos.careTasks.createMany([
    newTask(plant.id, { dueDate: '2026-12-10' }),
    newTask(plant.id, {
      dueDate: '2026-12-11',
      status: 'done',
      completedAt: '2026-12-11T01:00:00.000Z',
    }),
  ]);
  await repos.journal.create(newJournal(plant.id, { photoIds: [inJournal.id] }));
  await repos.settings.update({ welcomeSeenAt: '2026-12-07T02:00:00.000Z' });
  return { plantId: plant.id, photoIds: [cover.id, inJournal.id] };
}

/** Toàn bộ dữ liệu ở dạng so sánh được (Blob -> type + byte). */
async function dumpAll(repos: DataRepositories, plantId: string, photoIds: string[]) {
  return {
    plants: await repos.plants.list(),
    stages: await repos.stageHistory.listByPlant(plantId),
    tasks: await repos.careTasks.listByPlant(plantId),
    journal: await repos.journal.listByPlant(plantId),
    photos: await Promise.all((await repos.photos.getMany(photoIds)).map(describePhoto)),
    settings: await repos.settings.get(),
  };
}

/** Mở DB ở chế độ đọc schema có sẵn (không khai báo version) để kiểm tra trực tiếp. */
async function inspect(e: ReturnType<typeof env>) {
  const raw = new Dexie(e.dbName, { indexedDB: e.indexedDB, IDBKeyRange: e.IDBKeyRange });
  await raw.open();
  return raw;
}

describe('migration (AC-T2-4)', () => {
  it('chuỗi migration thật kết thúc ở CURRENT_SCHEMA_VERSION; DB mới tạo có schemaVersion đúng', async () => {
    const e = env();
    const repos = await openIndexedDbRepositories({ ...e });
    expect(await repos.getSchemaVersion()).toBe(CURRENT_SCHEMA_VERSION);
    await repos.close();
    const raw = await inspect(e);
    expect(raw.verno).toBe(CURRENT_SCHEMA_VERSION);
    expect(await raw.table('meta').get('schemaVersion')).toEqual({
      key: 'schemaVersion',
      value: CURRENT_SCHEMA_VERSION,
    });
    raw.close();
  });

  it('version hiện tại lên version kế tiếp giữ nguyên mọi bản ghi và trường cũ (kể cả Blob), trường mới có mặc định, index mới dùng được', async () => {
    const e = env();
    const current = await openIndexedDbRepositories({
      ...e,
      migrations: CHAIN_CURRENT,
      now: createTestClock(),
    });
    expect(await current.getSchemaVersion()).toBe(CURRENT);
    const { plantId, photoIds } = await seedAllEntities(current);
    const before = await dumpAll(current, plantId, photoIds);
    await current.close();

    const next = await openIndexedDbRepositories({ ...e, migrations: CHAIN_NEXT });
    expect(await next.getSchemaVersion()).toBe(NEXT);
    const after = await dumpAll(next, plantId, photoIds);

    expect(after.tasks).toEqual(before.tasks.map((t) => ({ ...t, priority: 'normal' })));
    expect({ ...after, tasks: null }).toEqual({ ...before, tasks: null });
    expect(after.plants).toHaveLength(1);
    expect(after.photos).toHaveLength(2);
    expect(after.photos[0]!.blob.bytes).toHaveLength(4096);
    await next.close();

    const raw = await inspect(e);
    expect(raw.verno).toBe(NEXT);
    expect(raw.table('careTasks').schema.indexes.map((i) => i.name)).toContain('priority');
    expect(await raw.table('careTasks').where('priority').equals('normal').count()).toBe(2);
    expect(await raw.table('careTasks').where('priority').equals('high').count()).toBe(0);
    raw.close();
  });

  it('bước version kế tiếp throw thì mở DB lỗi MIGRATION_FAILED; mở lại bằng chuỗi version hiện tại thì version không đổi, dữ liệu giữ nguyên', async () => {
    const e = env();
    const current = await openIndexedDbRepositories({
      ...e,
      migrations: CHAIN_CURRENT,
      now: createTestClock(),
    });
    const { plantId, photoIds } = await seedAllEntities(current);
    const before = await dumpAll(current, plantId, photoIds);
    await current.close();

    await expectDataError(
      openIndexedDbRepositories({ ...e, migrations: [...MIGRATIONS, FAILING_NEXT] }),
      'MIGRATION_FAILED',
    );

    const again = await openIndexedDbRepositories({ ...e, migrations: CHAIN_CURRENT });
    expect(await again.getSchemaVersion()).toBe(CURRENT);
    expect(await dumpAll(again, plantId, photoIds)).toEqual(before);
    await again.close();
    const raw = await inspect(e);
    expect(raw.verno).toBe(CURRENT);
    raw.close();
  });

  it('DB ở version kế tiếp mở bằng app chuỗi version hiện tại thì SCHEMA_TOO_NEW, không sửa DB; mở lại bằng version kế tiếp dữ liệu còn nguyên', async () => {
    const e = env();
    const next = await openIndexedDbRepositories({
      ...e,
      migrations: CHAIN_NEXT,
      now: createTestClock(),
    });
    expect(await next.getSchemaVersion()).toBe(NEXT);
    const { plantId, photoIds } = await seedAllEntities(next);
    const before = await dumpAll(next, plantId, photoIds);
    await next.close();

    await expectDataError(
      openIndexedDbRepositories({ ...e, migrations: CHAIN_CURRENT }),
      'SCHEMA_TOO_NEW',
    );

    const raw = await inspect(e);
    expect(raw.verno).toBe(NEXT);
    raw.close();

    const reopened = await openIndexedDbRepositories({ ...e, migrations: CHAIN_NEXT });
    expect(await reopened.getSchemaVersion()).toBe(NEXT);
    expect(await dumpAll(reopened, plantId, photoIds)).toEqual(before);
    await reopened.close();
  });

  it('DB version kế tiếp đã bỏ một index của version hiện tại: app version hiện tại vẫn báo SCHEMA_TOO_NEW và không "vá" lại schema', async () => {
    const e = env();
    const dropIndex: MigrationStep = { version: NEXT, stores: { careTasks: 'id, plantId' } };
    const next = await openIndexedDbRepositories({ ...e, migrations: [...MIGRATIONS, dropIndex] });
    await next.close();

    await expectDataError(
      openIndexedDbRepositories({ ...e, migrations: CHAIN_CURRENT }),
      'SCHEMA_TOO_NEW',
    );

    const raw = await inspect(e);
    expect(raw.verno).toBe(NEXT);
    expect(raw.table('careTasks').schema.indexes.map((i) => i.name)).not.toContain('dueDate');
    raw.close();
  });

  it('tab khác nâng cấp: kết nối version hiện tại (A) tự đóng và gọi onVersionChange, kết nối version kế tiếp (B) mở được', async () => {
    const e = env();
    const onVersionChange = vi.fn();
    const a = await openIndexedDbRepositories({ ...e, migrations: CHAIN_CURRENT, onVersionChange });
    const plant = await a.plants.create(newPlant());

    const b = await openIndexedDbRepositories({
      ...e,
      migrations: CHAIN_NEXT,
      openTimeoutMs: 2000,
    });
    expect(await b.getSchemaVersion()).toBe(NEXT);
    expect(onVersionChange).toHaveBeenCalledTimes(1);
    expect(await b.plants.getById(plant.id)).toEqual(plant);
    await expectDataError(a.plants.list(), 'STORAGE_UNAVAILABLE');
    await b.close();
  });
});

describe('migration thật version 1 lên 2 (AC-T6-9a)', () => {
  it('CareTask cũ có thêm occurrenceDate = null, autoSkipped = false; mọi dữ liệu khác giữ nguyên', async () => {
    const e = env();
    const v1 = await openIndexedDbRepositories({
      ...e,
      migrations: MIGRATIONS.slice(0, 1),
      now: createTestClock(),
    });
    const { plantId, photoIds } = await seedAllEntities(v1);
    expect(await v1.getSchemaVersion()).toBe(1);
    await v1.close();

    // Bản ghi đúng như app version 1 đã lưu: chưa có 2 trường mới.
    const raw = await inspect(e);
    const oldTasks = (await raw.table('careTasks').toArray()).map((task) => {
      const old = { ...task };
      delete old.occurrenceDate;
      delete old.autoSkipped;
      return old;
    });
    await raw.table('careTasks').bulkPut(oldTasks);
    expect(Object.keys((await raw.table('careTasks').toArray())[0])).not.toContain('autoSkipped');
    const readRaw = async (db: Dexie) => ({
      plants: await db.table('plants').toArray(),
      stageHistory: await db.table('stageHistory').toArray(),
      journal: await db.table('journal').toArray(),
      settings: await db.table('settings').toArray(),
      photos: await Promise.all((await db.table('photos').toArray()).map(describePhoto)),
    });
    const before = await readRaw(raw);
    raw.close();

    const v2 = await openIndexedDbRepositories({ ...e, migrations: MIGRATIONS.slice(0, 2) });
    expect(await v2.getSchemaVersion()).toBe(2);
    const after = await dumpAll(v2, plantId, photoIds);
    await v2.close();

    expect(after.tasks).toHaveLength(2);
    const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : 1);
    expect([...after.tasks].sort(byId)).toEqual(
      oldTasks.map((t) => ({ ...t, occurrenceDate: null, autoSkipped: false })).sort(byId),
    );
    const migrated = await inspect(e);
    expect(await readRaw(migrated)).toEqual(before);
    migrated.close();
  });
});

describe('ghi lịch từ 2 kết nối cùng một DB (AC-T6-9b)', () => {
  it('hai kết nối gọi applyGenerated song song: chỉ có 1 bộ việc', async () => {
    const e = env();
    const a = await openIndexedDbRepositories(e);
    const b = await openIndexedDbRepositories(e);
    const plant = await a.plants.create(newPlant());
    const input = {
      plantId: plant.id,
      stageKey: plant.currentStageKey,
      tasks: [
        newGenerated({ occurrenceDate: '2026-12-10' }),
        newGenerated({ occurrenceDate: '2026-12-11' }),
        newGenerated({ templateId: 'mot-lan', uniqueBy: 'template' }),
      ],
    };
    await Promise.all([a, b, a, b].map((repos) => repos.careTasks.applyGenerated(input)));
    expect(await a.careTasks.listByPlant(plant.id)).toHaveLength(3);
    expect(await b.careTasks.listByPlant(plant.id)).toHaveLength(3);
    await a.close();
    await b.close();
  });
});
