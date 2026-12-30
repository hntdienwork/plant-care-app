// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BackupFileError,
  createInMemoryRepositories,
  DataError,
  parseBackupFile,
  type DataRepositories,
  type ParsedBackup,
} from '../../data';
import {
  backupFileErrorMessage,
  backupFileName,
  clearAllData,
  createBackup,
  isClearConfirmed,
  restoreBackup,
  restoreErrorMessage,
} from './backup-service';

const NOW = new Date('2026-12-20T03:00:00.000Z');

/** Promise mà test tự cho xong. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
}

async function seed(repos: DataRepositories) {
  const photo = (seed: number) =>
    repos.photos.create({
      blob: new Blob([new Uint8Array(300).fill(seed)], { type: 'image/jpeg' }),
      thumbnail: new Blob([new Uint8Array(30).fill(seed)], { type: 'image/jpeg' }),
      mimeType: 'image/jpeg',
      width: 4,
      height: 3,
    });
  const photos = [await photo(1), await photo(2)];
  const plant = await repos.plants.create({
    speciesSlug: 'ot',
    name: 'Ớt 🌶️',
    startDate: '2026-12-01',
    plantingMethod: 'm',
    location: null,
    coverPhotoId: photos[0]!.id,
    currentStageKey: 'a',
    stageEnteredOn: '2026-12-01',
    status: 'active',
    endReason: null,
    endedOn: null,
  });
  await repos.journal.create({
    plantId: plant.id,
    date: '2026-12-02',
    note: 'Dòng 1\nDòng 2',
    heightCm: null,
    photoIds: [photos[1]!.id],
    stageKey: 'a',
  });
  await repos.settings.update({ welcomeSeenAt: '2026-12-01T00:00:00.000Z' });
  return { plant, photos };
}

describe('AC-T8-1b: tên file theo giờ thiết bị', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ['Asia/Ho_Chi_Minh', 'plant-care-backup-2027-01-01.json'],
    ['America/Los_Angeles', 'plant-care-backup-2026-12-31.json'],
  ])('%s lúc 2026-12-31T17:30Z', (zone, name) => {
    vi.stubEnv('TZ', zone);
    expect(backupFileName(new Date('2026-12-31T17:30:00.000Z'))).toBe(name);
  });
});

describe('AC-T8-1c: tạo file', () => {
  it('ghi lastBackupAt = exportedAt; file đọc lại ra đúng dữ liệu lúc xuất', async () => {
    const repos = createInMemoryRepositories();
    await seed(repos);
    const before = await repos.backup.readAll();
    const { file, unreadablePhotos, tooLarge } = await createBackup(repos, { now: NOW });
    expect([unreadablePhotos, tooLarge]).toEqual([0, false]);
    expect((await repos.settings.get()).lastBackupAt).toBe(NOW.toISOString());
    const parsed = await parseBackupFile(file);
    expect(parsed.exportedAt).toBe(NOW.toISOString());
    expect(parsed.snapshot.plants).toEqual(before.plants);
    expect(parsed.snapshot.journal).toEqual(before.journal);
    expect(parsed.snapshot.settings!.lastBackupAt).toBe(NOW.toISOString());
  });

  it('ảnh không đọc được: vẫn có file, báo đúng số ảnh, file nhập lại được', async () => {
    const repos = createInMemoryRepositories();
    const { photos } = await seed(repos);
    const snapshot = await repos.backup.readAll();
    const broken = snapshot.photos.find((p) => p.id === photos[0]!.id)!;
    vi.spyOn(broken.blob, 'arrayBuffer').mockRejectedValue(
      new DOMException('x', 'NotReadableError'),
    );
    vi.spyOn(repos.backup, 'readAll').mockResolvedValue(snapshot);
    const { file, unreadablePhotos } = await createBackup(repos, { now: NOW });
    expect(unreadablePhotos).toBe(1);
    const parsed = await parseBackupFile(file);
    expect(parsed.snapshot.photos.map((p) => p.id)).toEqual([photos[1]!.id]);
    expect(parsed.missingPhotos).toBe(1);
    const target = createInMemoryRepositories();
    await restoreBackup(target, parsed, NOW);
    expect(await target.backup.counts()).toEqual({ plants: 1, journal: 1, photos: 1 });
  });

  it('đọc kho lỗi: ném lỗi, lastBackupAt không đổi', async () => {
    const repos = createInMemoryRepositories();
    await seed(repos);
    vi.spyOn(repos.backup, 'readAll').mockRejectedValue(new DataError('STORAGE_UNAVAILABLE', 'x'));
    await expect(createBackup(repos)).rejects.toBeInstanceOf(DataError);
    expect((await repos.settings.get()).lastBackupAt).toBeNull();
  });

  it('ghi lastBackupAt lỗi: vẫn trả file', async () => {
    const repos = createInMemoryRepositories();
    vi.spyOn(repos.settings, 'update').mockRejectedValue(new DataError('QUOTA_EXCEEDED', 'x'));
    expect((await createBackup(repos)).file.size).toBeGreaterThan(0);
  });

  it('FR-6: file vượt ngưỡng thì vẫn có file nhưng không ghi lastBackupAt', async () => {
    const repos = createInMemoryRepositories();
    await seed(repos);
    const { file, tooLarge } = await createBackup(repos, { maxBytes: 100 });
    expect(tooLarge).toBe(true);
    await expect(parseBackupFile(file)).resolves.toBeTruthy();
    expect((await repos.settings.get()).lastBackupAt).toBeNull();
  });
});

describe('kho bị thay hoặc xoá trong lúc đang tạo file: không ghi lastBackupAt vào kho mới', () => {
  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
      removeItem: (key: string) => void items.delete(key),
    });
    // Khoá giữa các tab: từng việc một, theo thứ tự xin.
    let last: Promise<unknown> = Promise.resolve();
    vi.stubGlobal('navigator', {
      locks: {
        request: (_name: string, task: () => Promise<unknown>) => {
          const result = last.then(task);
          last = result.catch(() => undefined);
          return result;
        },
      },
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  /** Bắt đầu sao lưu và dừng ở lúc đang đổi ảnh. `finish` cho chạy tiếp tới khi xong. */
  async function startSlowBackup(repos: DataRepositories) {
    const snapshot = await repos.backup.readAll();
    const gate = deferred<void>();
    const reading = deferred<void>();
    const { blob } = snapshot.photos[0]!;
    const bytes = await blob.arrayBuffer();
    vi.spyOn(blob, 'arrayBuffer').mockImplementation(async () => {
      reading.resolve();
      await gate.promise;
      return bytes;
    });
    vi.spyOn(repos.backup, 'readAll').mockResolvedValueOnce(snapshot);
    const backup = createBackup(repos, { now: NOW });
    await reading.promise;
    return { release: gate.resolve, backup };
  }

  it('xoá toàn bộ: settings vẫn null, file vẫn có', async () => {
    const repos = createInMemoryRepositories();
    await seed(repos);
    const { release, backup } = await startSlowBackup(repos);
    await clearAllData(repos);
    release();
    expect((await backup).file.size).toBeGreaterThan(0);
    expect((await repos.backup.readAll()).settings).toBeNull();
  });

  it('khôi phục: lastBackupAt giữ theo file vừa khôi phục', async () => {
    const repos = createInMemoryRepositories();
    await seed(repos);
    const exportedAt = '2026-12-10T00:00:00.000Z';
    const { file } = await createBackup(repos, { now: new Date(exportedAt) });
    const parsed = await parseBackupFile(file);
    const { release, backup } = await startSlowBackup(repos);
    await restoreBackup(repos, parsed, NOW);
    release();
    await backup;
    expect((await repos.settings.get()).lastBackupAt).toBe(exportedAt);
  });

  it('kho đã xoá xong nhưng dấu hiệu chưa kịp ghi: bước ghi lastBackupAt phải chờ', async () => {
    const repos = createInMemoryRepositories();
    await seed(repos);
    const { release, backup } = await startSlowBackup(repos);
    const clear = repos.backup.clearAll;
    const committed = deferred<void>();
    const resume = deferred<void>();
    vi.spyOn(repos.backup, 'clearAll').mockImplementation(async () => {
      await clear();
      committed.resolve();
      await resume.promise;
    });
    const clearing = clearAllData(repos);
    await committed.promise;
    release();
    await new Promise((done) => setTimeout(done, 30));
    resume.resolve();
    await Promise.all([clearing, backup]);
    expect((await repos.backup.readAll()).settings).toBeNull();
  });

  it('xoá lỗi thì kho không đổi, vẫn ghi lastBackupAt', async () => {
    const repos = createInMemoryRepositories();
    await seed(repos);
    const { release, backup } = await startSlowBackup(repos);
    vi.spyOn(repos.backup, 'clearAll').mockRejectedValue(new DataError('STORAGE_UNAVAILABLE', 'x'));
    await expect(clearAllData(repos)).rejects.toBeInstanceOf(DataError);
    release();
    await backup;
    expect((await repos.settings.get()).lastBackupAt).toBe(NOW.toISOString());
  });
});

describe('AC-T8-3d: Settings sau khôi phục (FR-15)', () => {
  const FILE_SETTINGS = {
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-02T00:00:00.000Z',
    welcomeSeenAt: '2026-11-01T00:00:00.000Z',
    lastBackupAt: '2026-11-02T00:00:00.000Z',
  };
  const file = (
    exportedAt: string,
    settings: ParsedBackup['snapshot']['settings'],
  ): ParsedBackup => ({
    exportedAt,
    missingPhotos: 0,
    snapshot: {
      plants: [],
      stageHistory: [],
      careTasks: [],
      journal: [],
      photos: [],
      settings,
    },
  });
  const MACHINE = '2026-12-01T00:00:00.000Z';
  const PAST = '2026-12-10T00:00:00.000Z';

  it.each([
    ['lấy theo file', PAST, FILE_SETTINGS, FILE_SETTINGS.welcomeSeenAt, PAST],
    ['welcomeSeenAt null', PAST, { ...FILE_SETTINGS, welcomeSeenAt: null }, MACHINE, PAST],
    ['file không có settings', PAST, null, MACHINE, PAST],
    [
      'exportedAt ở tương lai',
      '2030-01-01T00:00:00.000Z',
      FILE_SETTINGS,
      FILE_SETTINGS.welcomeSeenAt,
      NOW.toISOString(),
    ],
  ])('%s', async (_label, exportedAt, settings, welcomeSeenAt, lastBackupAt) => {
    const repos = createInMemoryRepositories();
    await repos.settings.update({ welcomeSeenAt: MACHINE });
    await restoreBackup(repos, file(exportedAt, settings), NOW);
    expect(await repos.settings.get()).toMatchObject({ welcomeSeenAt, lastBackupAt });
  });
});

describe('câu chữ và chữ xác nhận', () => {
  it.each([
    'XOÁ',
    'xoá',
    ' Xoá ',
    'XÓA',
    'xóa',
    'xoa',
    'XOA',
    'XOÁ'.normalize('NFD'),
    'xóa'.normalize('NFD'),
  ])('AC-T8-5a: nhận "%s"', (text) => expect(isClearConfirmed(text)).toBe(true));
  it.each(['', 'xo', 'xoà', 'xoá hết', 'x o a', 'delete'])('không nhận "%s"', (text) =>
    expect(isClearConfirmed(text)).toBe(false),
  );

  it('FR-9: mỗi loại lỗi một câu, luôn kèm "Dữ liệu hiện có không thay đổi."', () => {
    const message = (problem: BackupFileError['problem']) =>
      backupFileErrorMessage(new BackupFileError(problem));
    const suffix = ' Dữ liệu hiện có không thay đổi.';
    expect(message('too-large')).toBe(`File quá lớn (tối đa 300 MB).${suffix}`);
    expect(message('unreadable')).toBe(
      `Không đọc được file. File không phải bản sao lưu hoặc đã bị hỏng, tải thiếu.${suffix}`,
    );
    expect(message('not-backup')).toBe(`Đây không phải file sao lưu của Vườn Nhà.${suffix}`);
    expect(message('too-new')).toBe(
      `File được tạo bởi phiên bản mới hơn của app. Hãy cập nhật app rồi thử lại.${suffix}`,
    );
    expect(message('invalid')).toBe(
      `Dữ liệu trong file không hợp lệ nên không khôi phục được.${suffix}`,
    );
  });

  it('FR-14: hết bộ nhớ khi khôi phục', () => {
    expect(restoreErrorMessage(new DataError('QUOTA_EXCEEDED', 'x'))).toBe(
      'Không đủ bộ nhớ trên trình duyệt để khôi phục file này. Dữ liệu hiện có không thay đổi.',
    );
    expect(restoreErrorMessage(new Error('x'))).toContain('Dữ liệu hiện có không thay đổi.');
  });
});
