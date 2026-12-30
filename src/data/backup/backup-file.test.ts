import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  describePhoto,
  newJournal,
  newPhotoInput,
  newPlant,
  newStage,
  newTask,
} from '../repositories/contract/repositoryContract';
import { createInMemoryRepositories } from '../repositories/memory/createInMemoryRepositories';
import type { DataSnapshot } from '../repositories/types';
import {
  BackupFileError,
  createBackupFile,
  MAX_BACKUP_FILE_BYTES,
  parseBackupFile,
  type BackupFileProblem,
} from './backup-file';

const EXPORTED_AT = '2026-12-20T03:00:00.000Z';

async function sampleSnapshot(): Promise<DataSnapshot> {
  const repos = createInMemoryRepositories();
  const cover = await repos.photos.create(newPhotoInput(1));
  const inJournal = await repos.photos.create(newPhotoInput(2));
  const plant = await repos.plants.create(newPlant({ coverPhotoId: cover.id }));
  await repos.stageHistory.create(newStage(plant.id));
  await repos.careTasks.create(newTask(plant.id));
  await repos.journal.create(
    newJournal(plant.id, {
      note: 'Tiếng Việt\n"nháy" \\ 🌱 <img src=x onerror=alert(1)> \ud800',
      photoIds: [inJournal.id],
    }),
  );
  await repos.settings.update({ welcomeSeenAt: '2026-12-01T00:00:00.000Z' });
  return repos.backup.readAll();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- file nhập được sửa thành đủ kiểu sai
type Json = any;

async function sampleJson(): Promise<Json> {
  const { blob } = await createBackupFile(await sampleSnapshot(), EXPORTED_AT);
  return JSON.parse(await blob.text());
}
const parseJson = (json: unknown) => parseBackupFile(new Blob([JSON.stringify(json)]));

async function problemOf(promise: Promise<unknown>): Promise<BackupFileProblem | 'accepted'> {
  try {
    await promise;
    return 'accepted';
  } catch (error) {
    expect(error).toBeInstanceOf(BackupFileError);
    return (error as BackupFileError).problem;
  }
}

afterEach(() => {
  expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
});

describe('định dạng file (FR-2)', () => {
  it('đủ trường, chỉ có ký tự ASCII, base64 đúng byte ảnh', async () => {
    const snapshot = await sampleSnapshot();
    const { blob, unreadablePhotos } = await createBackupFile(snapshot, EXPORTED_AT);
    expect(unreadablePhotos).toBe(0);
    const text = await blob.text();
    // eslint-disable-next-line no-control-regex -- kiểm đúng khoảng ASCII
    expect(text).toMatch(/^[\x00-\x7e]*$/);
    const json = JSON.parse(text) as Json;
    expect(Object.keys(json)).toEqual(['app', 'schemaVersion', 'exportedAt', 'data']);
    expect(json).toMatchObject({ app: 'vuon-nha', schemaVersion: 2, exportedAt: EXPORTED_AT });
    expect(Object.keys(json.data).sort()).toEqual(
      ['careTasks', 'journal', 'photos', 'plants', 'settings', 'stageHistory'].sort(),
    );
    expect(json.data.settings.lastBackupAt).toBe(EXPORTED_AT);
    expect(json.data.journal).toEqual(snapshot.journal);
    const [photo] = json.data.photos;
    expect(photo.blob.type).toBe('image/jpeg');
    const bytes = Uint8Array.from(atob(photo.blob.base64), (c) => c.charCodeAt(0));
    expect(bytes).toEqual(new Uint8Array(await snapshot.photos[0]!.blob.arrayBuffer()));
  });

  it('đọc lại bằng đúng dữ liệu đã viết, kể cả byte ảnh', async () => {
    const snapshot = await sampleSnapshot();
    const { blob } = await createBackupFile(snapshot, EXPORTED_AT);
    const parsed = await parseBackupFile(blob);
    const comparable = async (s: DataSnapshot) => ({
      ...s,
      photos: await Promise.all(s.photos.map(describePhoto)),
    });
    expect(await comparable(parsed.snapshot)).toEqual(
      await comparable({
        ...snapshot,
        settings: { ...snapshot.settings!, lastBackupAt: EXPORTED_AT },
      }),
    );
    expect(parsed).toMatchObject({ exportedAt: EXPORTED_AT, missingPhotos: 0 });
  });

  it('kho trống, chưa có Settings', async () => {
    const { blob } = await createBackupFile(
      await createInMemoryRepositories().backup.readAll(),
      EXPORTED_AT,
    );
    expect((await parseBackupFile(blob)).snapshot).toEqual({
      plants: [],
      stageHistory: [],
      careTasks: [],
      journal: [],
      photos: [],
      settings: null,
    });
  });

  it('ảnh có MIME mà bước khôi phục sẽ từ chối thì không đưa vào file', async () => {
    const snapshot = await sampleSnapshot();
    const svg = new Blob(['<svg/>'], { type: 'image/svg+xml' });
    snapshot.photos[0] = { ...snapshot.photos[0]!, blob: svg };
    const { blob, unreadablePhotos } = await createBackupFile(snapshot, EXPORTED_AT);
    expect(unreadablePhotos).toBe(1);
    expect(await parseBackupFile(blob)).toMatchObject({ missingPhotos: 1 });
  });
});

describe('AC-T8-4b, AC-T8-4d: file sai bị từ chối', () => {
  it('file mẫu chưa sửa thì được nhận', async () => {
    expect(await problemOf(parseJson(await sampleJson()))).toBe('accepted');
  });

  it.each([
    ['rỗng', ''],
    ['không phải JSON', 'xin chào'],
    ['nhị phân', '\u0000\u0001\u0002'],
  ])('%s: unreadable', async (_label, text) => {
    expect(await problemOf(parseBackupFile(new Blob([text])))).toBe('unreadable');
  });

  it('cắt cụt ở giữa ảnh: unreadable', async () => {
    const text = JSON.stringify(await sampleJson());
    const cut = text.indexOf('"base64":"') + 200;
    expect(await problemOf(parseBackupFile(new Blob([text.slice(0, cut)])))).toBe('unreadable');
  });

  it('lớn hơn 300 MB: too-large khi chưa đọc nội dung', async () => {
    const text = vi.fn();
    const file = { size: MAX_BACKUP_FILE_BYTES + 1, text, arrayBuffer: text, stream: text };
    expect(await problemOf(parseBackupFile(file as unknown as Blob))).toBe('too-large');
    expect(text).not.toHaveBeenCalled();
  });

  const cases: Array<[string, BackupFileProblem, (json: Json) => unknown]> = [
    ['null', 'not-backup', () => null],
    ['mảng', 'not-backup', () => []],
    ['app khác', 'not-backup', (j) => ({ ...j, app: 'khac' })],
    ['thiếu app', 'not-backup', (j) => void delete j.app],
    ['thiếu schemaVersion', 'not-backup', (j) => void delete j.schemaVersion],
    ['thiếu exportedAt', 'not-backup', (j) => void delete j.exportedAt],
    ['thiếu data', 'not-backup', (j) => void delete j.data],
    ['schemaVersion mới hơn', 'too-new', (j) => ({ ...j, schemaVersion: 3 })],
    [
      'schemaVersion mới hơn, cấu trúc lạ',
      'too-new',
      () => ({ app: 'vuon-nha', schemaVersion: 9 }),
    ],
    ['schemaVersion 0', 'invalid', (j) => ({ ...j, schemaVersion: 0 })],
    ['schemaVersion 1.5', 'invalid', (j) => ({ ...j, schemaVersion: 1.5 })],
    ['schemaVersion "2"', 'invalid', (j) => ({ ...j, schemaVersion: '2' })],
    ['exportedAt sai', 'invalid', (j) => ({ ...j, exportedAt: '2026-12-20' })],
    ['key lạ ở gốc', 'invalid', (j) => ({ ...j, la: 1 })],
    ['data là mảng', 'invalid', (j) => ({ ...j, data: [] })],
    ['thiếu bảng', 'invalid', (j) => void delete j.data.careTasks],
    ['bảng lạ', 'invalid', (j) => void (j.data.meta = [])],
    ['bảng không phải mảng', 'invalid', (j) => void (j.data.plants = {})],
    ['bản ghi null', 'invalid', (j) => void j.data.plants.push(null)],
    ['key lạ ở bản ghi', 'invalid', (j) => void (j.data.plants[0].la = 1)],
    ['thiếu trường', 'invalid', (j) => void delete j.data.journal[0].note],
    ['sai kiểu', 'invalid', (j) => void (j.data.journal[0].heightCm = '4')],
    ['ngày không có thật', 'invalid', (j) => void (j.data.careTasks[0].dueDate = '2026-02-30')],
    ['id trùng', 'invalid', (j) => void j.data.plants.push({ ...j.data.plants[0] })],
    ['id ảnh trùng', 'invalid', (j) => void j.data.photos.push({ ...j.data.photos[0] })],
    [
      'updatedAt < createdAt',
      'invalid',
      (j) => void (j.data.plants[0].updatedAt = '2020-01-01T00:00:00.000Z'),
    ],
    ['settings sai', 'invalid', (j) => void (j.data.settings.welcomeSeenAt = 'hôm qua')],
    ...['stageHistory', 'careTasks', 'journal'].map(
      (table): [string, BackupFileProblem, (json: Json) => unknown] => [
        `${table} trỏ tới cây không có`,
        'invalid',
        (j) => void (j.data[table][0].plantId = '00000000-0000-4000-8000-000000000000'),
      ],
    ),
    ['base64 có ký tự lạ', 'invalid', (j) => void (j.data.photos[0].blob.base64 = 'QU*D')],
    ['base64 có xuống dòng', 'invalid', (j) => void (j.data.photos[0].blob.base64 = 'QU\nD')],
    ['base64 thiếu đệm', 'invalid', (j) => void (j.data.photos[0].blob.base64 = 'QQ')],
    ['base64 thừa bit', 'invalid', (j) => void (j.data.photos[0].blob.base64 = 'QR==')],
    ['base64 không phải chuỗi', 'invalid', (j) => void (j.data.photos[0].blob.base64 = 5)],
    ['ảnh là chuỗi', 'invalid', (j) => void (j.data.photos[0].thumbnail = 'QUJD')],
    ['key lạ trong ảnh', 'invalid', (j) => void (j.data.photos[0].blob.name = 'a')],
    ['blob là SVG', 'invalid', (j) => void (j.data.photos[0].blob.type = 'image/svg+xml')],
    ['thumbnail là HTML', 'invalid', (j) => void (j.data.photos[0].thumbnail.type = 'text/html')],
    ['mimeType là SVG', 'invalid', (j) => void (j.data.photos[0].mimeType = 'image/svg+xml')],
    [
      'ảnh lớn hơn 20 MB',
      'invalid',
      (j) => void (j.data.photos[0].blob.base64 = 'A'.repeat(28 * 1024 * 1024)),
    ],
  ];
  it.each(cases)('%s: %s', async (_label, problem, edit) => {
    const json = await sampleJson();
    const edited = edit(json);
    expect(await problemOf(parseJson(edited === undefined ? json : edited))).toBe(problem);
  });

  const places: Array<[string, string]> = [
    ['gốc', '"app":'],
    ['data', '"plants":'],
    ['bản ghi cây', '"speciesSlug":'],
    ['ảnh', '"base64":'],
    ['settings', '"welcomeSeenAt":'],
  ];
  it.each(
    places.flatMap(([place, anchor]) =>
      ['__proto__', 'constructor', 'prototype'].map((key) => [place, key, anchor] as const),
    ),
  )('%s có key %s: invalid, không làm đổi Object.prototype', async (_place, key, anchor) => {
    const text = JSON.stringify(await sampleJson());
    expect(text).toContain(anchor);
    // Chèn vào chuỗi JSON: viết `__proto__` trong object literal sẽ không tạo ra thuộc tính.
    const edited = text.replace(anchor, `"${key}":{"polluted":true},${anchor}`);
    expect(await problemOf(parseBackupFile(new Blob([edited])))).toBe('invalid');
  });

  it('trường bắt buộc chỉ có qua __proto__ thì không được tính', async () => {
    const json = await sampleJson();
    const text = JSON.stringify(json).replace('"app":"vuon-nha"', '"__proto__":{"app":"vuon-nha"}');
    expect(await problemOf(parseBackupFile(new Blob([text])))).toBe('not-backup');
  });
});

describe('file được nhận dù không giống file của bản hiện tại', () => {
  it('AC-T8-4c: schemaVersion 1, CareTask chưa có 2 trường của T6', async () => {
    const json = await sampleJson();
    json.schemaVersion = 1;
    for (const task of json.data.careTasks) {
      delete task.occurrenceDate;
      delete task.autoSkipped;
    }
    const { snapshot } = await parseJson(json);
    expect(snapshot.careTasks[0]).toMatchObject({ occurrenceDate: null, autoSkipped: false });
    json.schemaVersion = 2;
    expect(await problemOf(parseJson(json))).toBe('invalid');
  });

  it('AC-T8-4e: thiếu bản ghi ảnh được tham chiếu, ảnh tham chiếu 2 lần chỉ đếm 1', async () => {
    const json = await sampleJson();
    json.data.photos = [];
    json.data.journal[0].photoIds.push(json.data.plants[0].coverPhotoId);
    expect((await parseJson(json)).missingPhotos).toBe(2);
  });

  it('sizeBytes được tính lại từ byte thật', async () => {
    const json = await sampleJson();
    json.data.photos[0].sizeBytes = 1;
    expect((await parseJson(json)).snapshot.photos[0]!.sizeBytes).toBe(4096 + 512);
  });
});
