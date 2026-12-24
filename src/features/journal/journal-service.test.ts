import { describe, expect, it } from 'vitest';
import { createInMemoryRepositories, DataError, type NewUserPlant } from '../../data';
import {
  createJournalEntry,
  deleteJournalEntry,
  journalDeleteErrorMessage,
  journalSaveErrorMessage,
  updateJournalEntry,
} from './journal-service';

const PLANT: NewUserPlant = {
  speciesSlug: 'rau-den',
  name: 'Cây A',
  startDate: '2026-12-01',
  plantingMethod: 'm',
  location: null,
  coverPhotoId: null,
  currentStageKey: 'B',
  stageEnteredOn: '2026-12-10',
  status: 'active',
  endReason: null,
  endedOn: null,
};
const VALUES = { date: '2026-12-05', note: 'Ghi chú', heightCm: null };

async function setup() {
  const repos = createInMemoryRepositories();
  const plant = await repos.plants.create(PLANT);
  await repos.stageHistory.create({
    plantId: plant.id,
    stageKey: 'A',
    enteredOn: '2026-12-01',
    exitedOn: '2026-12-10',
  });
  await repos.stageHistory.create({
    plantId: plant.id,
    stageKey: 'B',
    enteredOn: '2026-12-10',
    exitedOn: null,
  });
  return { repos, plant };
}

describe('nhãn giai đoạn lúc ghi (FR-17, AC-T7-4c)', () => {
  it('tính theo ngày của mục, không phải giai đoạn hiện tại', async () => {
    const { repos, plant } = await setup();
    const at = async (date: string) =>
      (await createJournalEntry(repos, plant.id, { ...VALUES, date }, [])).stageKey;
    expect(await at('2026-12-05')).toBe('A');
    expect(await at('2026-12-10')).toBe('B');
    expect(await at('2026-11-30')).toBeNull();
  });

  it('sửa ghi chú giữ stageKey cũ, đổi ngày thì tính lại', async () => {
    const { repos, plant } = await setup();
    const { id } = await repos.journal.create({
      ...VALUES,
      plantId: plant.id,
      photoIds: [],
      stageKey: 'nhan-cu',
    });
    const none = { keepPhotoIds: [], newPhotos: [] };
    const edited = await updateJournalEntry(repos, id, { ...VALUES, note: 'Khác' }, none);
    expect(edited).toMatchObject({ note: 'Khác', stageKey: 'nhan-cu' });
    const moved = await updateJournalEntry(repos, id, { ...VALUES, date: '2026-12-12' }, none);
    expect(moved).toMatchObject({ date: '2026-12-12', stageKey: 'B' });
  });
});

describe('cây hoặc mục đã đổi ở nơi khác (FR-16)', () => {
  it('mục đã bị xoá: sửa và xoá đều báo NOT_FOUND', async () => {
    const { repos, plant } = await setup();
    const { id } = await createJournalEntry(repos, plant.id, VALUES, []);
    await deleteJournalEntry(repos, id);
    const none = { keepPhotoIds: [], newPhotos: [] };
    await expect(updateJournalEntry(repos, id, VALUES, none)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(deleteJournalEntry(repos, id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('cây đã bị xoá: tạo báo MISSING_REFERENCE', async () => {
    const { repos, plant } = await setup();
    await repos.plants.delete(plant.id);
    await expect(createJournalEntry(repos, plant.id, VALUES, [])).rejects.toMatchObject({
      code: 'MISSING_REFERENCE',
    });
  });
});

describe('thông báo lỗi (FR-16, FR-27, FR-28)', () => {
  const ENDED = 'Cây đã kết thúc, nhật ký chỉ xem được.';
  const GONE = 'Mục nhật ký hoặc cây không còn nữa.';
  it.each([
    [
      'QUOTA_EXCEEDED',
      'Bộ nhớ trình duyệt đã đầy nên chưa lưu được nhật ký. Hãy bỏ bớt ảnh ở mục này, hoặc xoá ảnh hay cây cũ rồi thử lại. App chưa có chức năng sao lưu, nên hãy giữ ảnh gốc trên máy trước khi xoá.',
    ],
    ['PLANT_NOT_ACTIVE', ENDED],
    [
      'PHOTOS_GONE',
      'Ảnh của mục này đã bị bỏ ở nơi khác. Hãy viết ghi chú hoặc thêm ít nhất một ảnh.',
    ],
    ['NOT_FOUND', GONE],
    ['MISSING_REFERENCE', GONE],
    ['STORAGE_UNAVAILABLE', 'Không lưu được nhật ký. Vui lòng thử lại.'],
  ] as const)('lưu, %s', (code, message) => {
    expect(journalSaveErrorMessage(new DataError(code, 'x'))).toBe(message);
  });

  it('xoá: lỗi khác báo không xoá được', () => {
    expect(journalDeleteErrorMessage(new DataError('NOT_FOUND', 'x'))).toBe(GONE);
    expect(journalDeleteErrorMessage(new Error('x'))).toBe(
      'Không xoá được mục nhật ký. Vui lòng thử lại.',
    );
  });
});
