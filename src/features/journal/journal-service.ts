/**
 * Dịch vụ nhật ký (T7): tạo, sửa, xoá mục. Mỗi thao tác ghi là một transaction của repository, có kiểm tra cây còn
 * trồng (FR-15, FR-16), nên ở đây không cần dọn bù. Quy tắc tính nằm ở `src/domain/journal-entry.ts` (A3).
 */
import {
  DataError,
  isDataError,
  type DataRepositories,
  type JournalEntry,
  type NewPhoto,
} from '../../data';
import { stageKeyOnDate } from '../../domain/journal-entry';

/** Giá trị form đã kiểm và chuẩn hoá. */
export interface JournalValues {
  date: string;
  note: string;
  heightCm: number | null;
}

/** FR-17: nhãn giai đoạn theo ngày của mục, tính lúc ghi. */
async function resolveStageKey(
  repos: DataRepositories,
  plantId: string,
  date: string,
): Promise<string | null> {
  const [plant, history] = await Promise.all([
    repos.plants.getById(plantId),
    repos.stageHistory.listByPlant(plantId),
  ]);
  if (!plant) throw new DataError('MISSING_REFERENCE', `UserPlant ${plantId} does not exist`);
  return stageKeyOnDate(plant, history, date);
}

export async function createJournalEntry(
  repos: DataRepositories,
  plantId: string,
  values: JournalValues,
  newPhotos: NewPhoto[],
): Promise<JournalEntry> {
  const stageKey = await resolveStageKey(repos, plantId, values.date);
  return repos.journal.createWithPhotos({ entry: { ...values, plantId, stageKey }, newPhotos });
}

/** FR-18. Đổi ngày thì tính lại giai đoạn, không đổi ngày thì giữ nhãn đã lưu. */
export async function updateJournalEntry(
  repos: DataRepositories,
  entryId: string,
  values: JournalValues,
  photos: { keepPhotoIds: string[]; newPhotos: NewPhoto[] },
): Promise<JournalEntry> {
  const entry = await repos.journal.getById(entryId);
  if (!entry) throw new DataError('NOT_FOUND', `JournalEntry ${entryId} does not exist`);
  const stageKey =
    values.date === entry.date
      ? entry.stageKey
      : await resolveStageKey(repos, entry.plantId, values.date);
  return repos.journal.updateWithPhotos(entryId, { patch: { ...values, stageKey }, ...photos });
}

export async function deleteJournalEntry(repos: DataRepositories, entryId: string): Promise<void> {
  await repos.journal.deleteIfPlantActive(entryId);
}

export const PLANT_ENDED_MESSAGE = 'Cây đã kết thúc, nhật ký chỉ xem được.';
const GONE_MESSAGE = 'Mục nhật ký hoặc cây không còn nữa.';
const PHOTOS_GONE_MESSAGE =
  'Ảnh của mục này đã bị bỏ ở nơi khác. Hãy viết ghi chú hoặc thêm ít nhất một ảnh.';
const QUOTA_MESSAGE =
  'Bộ nhớ trình duyệt đã đầy nên chưa lưu được nhật ký. Hãy bỏ bớt ảnh ở mục này, hoặc xoá ảnh hay cây cũ rồi thử lại. App chưa có chức năng sao lưu, nên hãy giữ ảnh gốc trên máy trước khi xoá.';

/** Thông báo khi cây hoặc mục đã đổi ở nơi khác (FR-16), null nếu là lỗi khác. */
function changedElsewhereMessage(error: unknown): string | null {
  if (isDataError(error, 'PLANT_NOT_ACTIVE')) return PLANT_ENDED_MESSAGE;
  if (isDataError(error, 'PHOTOS_GONE')) return PHOTOS_GONE_MESSAGE;
  if (isDataError(error, 'NOT_FOUND') || isDataError(error, 'MISSING_REFERENCE')) {
    return GONE_MESSAGE;
  }
  return null;
}

/** FR-16, FR-27, FR-28. */
export function journalSaveErrorMessage(error: unknown): string {
  if (isDataError(error, 'QUOTA_EXCEEDED')) return QUOTA_MESSAGE;
  return changedElsewhereMessage(error) ?? 'Không lưu được nhật ký. Vui lòng thử lại.';
}

export function journalDeleteErrorMessage(error: unknown): string {
  return changedElsewhereMessage(error) ?? 'Không xoá được mục nhật ký. Vui lòng thử lại.';
}
