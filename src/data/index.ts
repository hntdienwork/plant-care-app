/**
 * Entry công khai của tầng dữ liệu. UI và logic nghiệp vụ CHỈ import từ đây
 * (`import { useRepositories } from '../data'`), không import thư mục implementation.
 * Không export instance/class Dexie hay kiểu Table của Dexie.
 */
export type * from './repositories/types';
export { CARE_TASK_ORIGINS, CARE_TASK_STATUSES, PLANT_STATUSES } from './repositories/types';
export { DataError, isDataError, type DataErrorCode } from './repositories/errors';
export {
  CURRENT_SCHEMA_VERSION,
  DB_NAME,
  MIGRATIONS,
  migrateRecord,
  type MigrationStep,
  type PlainRecord,
  type RecordTransform,
} from './repositories/schema';
export { isIsoDateTime, isLocalDate, isUuid } from './repositories/validation';
export {
  BackupFileError,
  createBackupFile,
  MAX_BACKUP_FILE_BYTES,
  parseBackupFile,
  type BackupFile,
  type BackupFileProblem,
  type ParsedBackup,
} from './backup/backup-file';
export { createUuidGenerator } from './repositories/ids';
export { createInMemoryRepositories } from './repositories/memory/createInMemoryRepositories';
export {
  openIndexedDbRepositories,
  type OpenIndexedDbRepositoriesOptions,
} from './repositories/indexeddb/openIndexedDbRepositories';
export {
  getStoragePersistence,
  getStorageUsage,
  requestPersistentStorage,
  type StorageManagerLike,
  type StoragePersistence,
} from './storage-persistence';
export { RepositoriesProvider } from './RepositoriesProvider';
export { useRepositories } from './repositories-context';
