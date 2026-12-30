/**
 * Persistent storage (mục 8.1 phân tích T2): xin trình duyệt không tự xoá dữ liệu của app.
 * Có thể tiêm `storage` giả để test. Mọi lỗi đều bị nuốt: không có persist thì app vẫn chạy.
 */

/** Phần của `navigator.storage` (StorageManager) mà module này dùng. */
export interface StorageManagerLike {
  persist?: () => Promise<boolean>;
  persisted?: () => Promise<boolean>;
  estimate?: () => Promise<{ usage?: number }>;
}

export type StoragePersistence = 'persisted' | 'not-persisted' | 'unsupported';

function defaultStorage(): StorageManagerLike | null {
  return typeof navigator !== 'undefined' && navigator.storage ? navigator.storage : null;
}

/**
 * Xin persistent storage. Không có `persist`: bỏ qua. Đã được cấp: không xin lại.
 * `persist()` trả false hoặc lỗi: bỏ qua, không báo gì. Không bao giờ reject.
 * `storage = null` nghĩa là trình duyệt không có `navigator.storage`.
 */
export async function requestPersistentStorage(
  storage: StorageManagerLike | null = defaultStorage(),
): Promise<void> {
  if (!storage || typeof storage.persist !== 'function') return;
  try {
    if (typeof storage.persisted === 'function' && (await storage.persisted())) return;
  } catch {
    // Không đọc được trạng thái: vẫn thử xin.
  }
  try {
    await storage.persist();
  } catch {
    // Trình duyệt từ chối: bỏ qua, không hiện gì cho người dùng.
  }
}

/** Trạng thái persistent hiện tại, cho T8 hiển thị. Không bao giờ reject. */
export async function getStoragePersistence(
  storage: StorageManagerLike | null = defaultStorage(),
): Promise<StoragePersistence> {
  if (
    !storage ||
    typeof storage.persist !== 'function' ||
    typeof storage.persisted !== 'function'
  ) {
    return 'unsupported';
  }
  try {
    return (await storage.persisted()) ? 'persisted' : 'not-persisted';
  } catch {
    return 'not-persisted';
  }
}

/** Dung lượng app đang dùng (byte), null khi trình duyệt không cho biết. Không bao giờ reject. */
export async function getStorageUsage(
  storage: StorageManagerLike | null = defaultStorage(),
): Promise<number | null> {
  if (!storage || typeof storage.estimate !== 'function') return null;
  try {
    return (await storage.estimate()).usage ?? null;
  } catch {
    return null;
  }
}
