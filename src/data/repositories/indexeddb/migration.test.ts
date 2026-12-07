import Dexie from 'dexie';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import {
  createTestClock,
  describePhoto,
  expectDataError,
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
 * version 1 thật + version 2 giả lập (thêm trường `priority` có mặc định vào CareTask và index mới).
 */

const V2_STEP: MigrationStep = {
  version: 2,
  stores: { careTasks: 'id, plantId, dueDate, priority' },
  transforms: { careTasks: (record) => ({ ...record, priority: 'normal' }) },
};
const CHAIN_V1 = MIGRATIONS;
const CHAIN_V2 = [...MIGRATIONS, V2_STEP];
const FAILING_V2: MigrationStep = {
  ...V2_STEP,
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

  it('v1 lên v2 giữ nguyên mọi bản ghi và trường cũ (kể cả Blob), trường mới có mặc định, index mới dùng được', async () => {
    const e = env();
    const v1 = await openIndexedDbRepositories({
      ...e,
      migrations: CHAIN_V1,
      now: createTestClock(),
    });
    expect(await v1.getSchemaVersion()).toBe(1);
    const { plantId, photoIds } = await seedAllEntities(v1);
    const before = await dumpAll(v1, plantId, photoIds);
    await v1.close();

    const v2 = await openIndexedDbRepositories({ ...e, migrations: CHAIN_V2 });
    expect(await v2.getSchemaVersion()).toBe(2);
    const after = await dumpAll(v2, plantId, photoIds);

    expect(after.tasks).toEqual(before.tasks.map((t) => ({ ...t, priority: 'normal' })));
    expect({ ...after, tasks: null }).toEqual({ ...before, tasks: null });
    expect(after.plants).toHaveLength(1);
    expect(after.photos).toHaveLength(2);
    expect(after.photos[0]!.blob.bytes).toHaveLength(4096);
    await v2.close();

    const raw = await inspect(e);
    expect(raw.verno).toBe(2);
    expect(raw.table('careTasks').schema.indexes.map((i) => i.name)).toContain('priority');
    expect(await raw.table('careTasks').where('priority').equals('normal').count()).toBe(2);
    expect(await raw.table('careTasks').where('priority').equals('high').count()).toBe(0);
    raw.close();
  });

  it('bước v2 throw thì mở DB lỗi MIGRATION_FAILED; mở lại bằng chuỗi v1 thì vẫn version 1, dữ liệu giữ nguyên', async () => {
    const e = env();
    const v1 = await openIndexedDbRepositories({
      ...e,
      migrations: CHAIN_V1,
      now: createTestClock(),
    });
    const { plantId, photoIds } = await seedAllEntities(v1);
    const before = await dumpAll(v1, plantId, photoIds);
    await v1.close();

    await expectDataError(
      openIndexedDbRepositories({ ...e, migrations: [...MIGRATIONS, FAILING_V2] }),
      'MIGRATION_FAILED',
    );

    const again = await openIndexedDbRepositories({ ...e, migrations: CHAIN_V1 });
    expect(await again.getSchemaVersion()).toBe(1);
    expect(await dumpAll(again, plantId, photoIds)).toEqual(before);
    await again.close();
    const raw = await inspect(e);
    expect(raw.verno).toBe(1);
    raw.close();
  });

  it('DB ở v2 mở bằng app chuỗi v1 thì SCHEMA_TOO_NEW, không sửa DB; mở lại bằng v2 dữ liệu còn nguyên', async () => {
    const e = env();
    const v2 = await openIndexedDbRepositories({
      ...e,
      migrations: CHAIN_V2,
      now: createTestClock(),
    });
    expect(await v2.getSchemaVersion()).toBe(2);
    const { plantId, photoIds } = await seedAllEntities(v2);
    const before = await dumpAll(v2, plantId, photoIds);
    await v2.close();

    await expectDataError(
      openIndexedDbRepositories({ ...e, migrations: CHAIN_V1 }),
      'SCHEMA_TOO_NEW',
    );

    const raw = await inspect(e);
    expect(raw.verno).toBe(2);
    raw.close();

    const reopened = await openIndexedDbRepositories({ ...e, migrations: CHAIN_V2 });
    expect(await reopened.getSchemaVersion()).toBe(2);
    expect(await dumpAll(reopened, plantId, photoIds)).toEqual(before);
    await reopened.close();
  });

  it('DB v2 đã bỏ một index của v1: app v1 vẫn báo SCHEMA_TOO_NEW và không "vá" lại schema', async () => {
    const e = env();
    const dropIndex: MigrationStep = { version: 2, stores: { careTasks: 'id, plantId' } };
    const v2 = await openIndexedDbRepositories({ ...e, migrations: [...MIGRATIONS, dropIndex] });
    await v2.close();

    await expectDataError(
      openIndexedDbRepositories({ ...e, migrations: CHAIN_V1 }),
      'SCHEMA_TOO_NEW',
    );

    const raw = await inspect(e);
    expect(raw.verno).toBe(2);
    expect(raw.table('careTasks').schema.indexes.map((i) => i.name)).not.toContain('dueDate');
    raw.close();
  });

  it('tab khác nâng cấp: kết nối v1 (A) tự đóng và gọi onVersionChange, kết nối v2 (B) mở được', async () => {
    const e = env();
    const onVersionChange = vi.fn();
    const a = await openIndexedDbRepositories({ ...e, migrations: CHAIN_V1, onVersionChange });
    const plant = await a.plants.create(newPlant());

    const b = await openIndexedDbRepositories({ ...e, migrations: CHAIN_V2, openTimeoutMs: 2000 });
    expect(await b.getSchemaVersion()).toBe(2);
    expect(onVersionChange).toHaveBeenCalledTimes(1);
    expect(await b.plants.getById(plant.id)).toEqual(plant);
    await expectDataError(a.plants.list(), 'STORAGE_UNAVAILABLE');
    await b.close();
  });
});
