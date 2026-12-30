/**
 * Dịch vụ sao lưu, khôi phục, xoá toàn bộ (T8, F10). Định dạng file và việc thay kho trong một transaction nằm ở
 * `src/data`. Ở đây ghép các bước, quy tắc Settings (FR-15) và câu chữ báo cho người dùng.
 */
import {
  BackupFileError,
  createBackupFile,
  isDataError,
  MAX_BACKUP_FILE_BYTES,
  type BackupFileProblem,
  type DataCounts,
  type DataRepositories,
  type ParsedBackup,
  type Settings,
} from '../../data';
import { nowIsoString, todayLocalDate } from '../../lib/today';
import { changeDataMark, clearReminderDismissal, readDataMark, withDataLock } from './local-flags';

/** FR-1: ngày theo giờ thiết bị. */
export function backupFileName(now: Date): string {
  return `plant-care-backup-${todayLocalDate(now)}.json`;
}

export interface BackupResult {
  file: File;
  unreadablePhotos: number;
  /** FR-6: lớn hơn mức app khôi phục được, không tính là đã sao lưu. */
  tooLarge: boolean;
}

/** FR-3 đến FR-6. Lỗi thì ném ra và không đổi `lastBackupAt`. */
export async function createBackup(
  repos: DataRepositories,
  { now = new Date(), maxBytes = MAX_BACKUP_FILE_BYTES }: { now?: Date; maxBytes?: number } = {},
): Promise<BackupResult> {
  const exportedAt = nowIsoString(now);
  const { mark, snapshot } = await withDataLock(async () => ({
    mark: readDataMark(),
    snapshot: await repos.backup.readAll(),
  }));
  const { blob, unreadablePhotos } = await createBackupFile(snapshot, exportedAt);
  const file = new File([blob], backupFileName(now), { type: blob.type });
  const tooLarge = file.size > maxBytes;
  if (!tooLarge) {
    try {
      await withDataLock(async () => {
        // Kho đã bị thay hoặc xoá trong lúc tạo file: file này không chứa dữ liệu đang có.
        if (readDataMark() !== mark) return;
        await repos.settings.update({ lastBackupAt: exportedAt });
      });
    } catch {
      // File vẫn dùng được, chỉ là app còn nhắc sao lưu (FR-5).
    }
  }
  return { file, unreadablePhotos, tooLarge };
}

export function backupCounts({ snapshot }: ParsedBackup): DataCounts {
  return {
    plants: snapshot.plants.length,
    journal: snapshot.journal.length,
    photos: snapshot.photos.length,
  };
}

/** FR-13, FR-15, FR-19: thay toàn bộ dữ liệu bằng nội dung file đã kiểm, rồi báo các tab khác. */
export async function restoreBackup(
  repos: DataRepositories,
  { exportedAt, snapshot }: ParsedBackup,
  now: Date = new Date(),
): Promise<void> {
  const nowIso = nowIsoString(now);
  const current = await repos.settings.get();
  const base = snapshot.settings ?? { createdAt: nowIso, updatedAt: nowIso, welcomeSeenAt: null };
  const settings: Settings = {
    ...base,
    welcomeSeenAt: base.welcomeSeenAt ?? current.welcomeSeenAt,
    lastBackupAt: Date.parse(exportedAt) < now.getTime() ? exportedAt : nowIso,
  };
  await withDataLock(async () => {
    await repos.backup.replaceAll({ ...snapshot, settings });
    changeDataMark();
  });
}

/** FR-18: xoá mọi dữ liệu người dùng (giữ DB) và trạng thái tắt banner nhắc sao lưu, rồi báo các tab khác. */
export async function clearAllData(repos: DataRepositories): Promise<void> {
  await withDataLock(async () => {
    await repos.backup.clearAll();
    clearReminderDismissal();
    changeDataMark();
  });
}

const CLEAR_WORDS: readonly string[] = ['XOÁ', 'XÓA', 'XOA'];

/** FR-17: gõ đúng chữ xác nhận, không phân biệt hoa thường, dạng Unicode và cách đặt dấu. */
export function isClearConfirmed(text: string): boolean {
  return CLEAR_WORDS.includes(text.normalize('NFC').trim().toUpperCase());
}

export const UNCHANGED_MESSAGE = 'Dữ liệu hiện có không thay đổi.';

const FILE_MESSAGES: Readonly<Record<BackupFileProblem, string>> = {
  'too-large': 'File quá lớn (tối đa 300 MB).',
  unreadable: 'Không đọc được file. File không phải bản sao lưu hoặc đã bị hỏng, tải thiếu.',
  'not-backup': 'Đây không phải file sao lưu của Vườn Nhà.',
  'too-new': 'File được tạo bởi phiên bản mới hơn của app. Hãy cập nhật app rồi thử lại.',
  invalid: 'Dữ liệu trong file không hợp lệ nên không khôi phục được.',
};

/** FR-9. */
export function backupFileErrorMessage(error: unknown): string {
  const problem = error instanceof BackupFileError ? error.problem : 'unreadable';
  return `${FILE_MESSAGES[problem]} ${UNCHANGED_MESSAGE}`;
}

/** FR-14. */
export function restoreErrorMessage(error: unknown): string {
  if (isDataError(error, 'QUOTA_EXCEEDED')) {
    return `Không đủ bộ nhớ trên trình duyệt để khôi phục file này. ${UNCHANGED_MESSAGE}`;
  }
  return `Không khôi phục được dữ liệu. ${UNCHANGED_MESSAGE} Vui lòng thử lại.`;
}

/** FR-16. */
export function restoredMessage({ plants, journal, photos }: DataCounts): string {
  return `Đã khôi phục ${plants} cây, ${journal} mục nhật ký, ${photos} ảnh.`;
}
