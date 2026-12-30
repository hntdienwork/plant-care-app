/**
 * Đọc và viết file sao lưu (T8, FR-2 đến FR-6, FR-9 đến FR-12). Chỉ xử lý định dạng, không đụng tới kho dữ liệu.
 * File nhập vào là dữ liệu KHÔNG tin cậy: mọi phần đều được kiểm trước khi trả về.
 */
import { CURRENT_SCHEMA_VERSION, migrateRecord, USER_TABLES } from '../repositories/schema';
import type { PlainRecord } from '../repositories/schema';
import type { DataSnapshot, IsoDateTime, Photo } from '../repositories/types';
import {
  assertRecord,
  assertSnapshot,
  isBackupImageType,
  isBackupPhoto,
  isIsoDateTime,
  MAX_BACKUP_PHOTO_BYTES,
  PHOTO_EXTRA_FIELDS,
  PHOTO_SPEC,
} from '../repositories/validation';

const BACKUP_APP = 'vuon-nha';
/** Q10: giới hạn file khôi phục được. */
export const MAX_BACKUP_FILE_BYTES = 300 * 1024 * 1024;

const ENVELOPE_KEYS: readonly string[] = ['app', 'schemaVersion', 'exportedAt', 'data'];

export interface BackupFile {
  blob: Blob;
  /** Ảnh không đọc được nên không có trong file (FR-4). */
  unreadablePhotos: number;
}

export type BackupFileProblem = 'too-large' | 'unreadable' | 'not-backup' | 'too-new' | 'invalid';

/** File sao lưu bị từ chối (FR-9). */
export class BackupFileError extends Error {
  readonly problem: BackupFileProblem;

  constructor(problem: BackupFileProblem, options?: { cause?: unknown }) {
    super(`Backup file rejected: ${problem}`, options);
    this.name = 'BackupFileError';
    this.problem = problem;
  }
}

export interface ParsedBackup {
  exportedAt: IsoDateTime;
  snapshot: DataSnapshot;
  /** Số ảnh được cây hoặc nhật ký tham chiếu mà không có trong file. */
  missingPhotos: number;
}

/** JSON chỉ có ký tự ASCII, để chuỗi lúc đọc lại tốn 1 byte mỗi ký tự. */
function toAsciiJson(value: unknown): string {
  return JSON.stringify(value).replace(
    /[\u007f-\uffff]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

/** Chia hết cho 3 để các đoạn base64 ghép lại được. */
const ENCODE_CHUNK = 0x8000 - (0x8000 % 3);

async function encodeBlob(blob: Blob): Promise<{ type: string; base64: string }> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += ENCODE_CHUNK) {
    parts.push(btoa(String.fromCharCode(...bytes.subarray(i, i + ENCODE_CHUNK))));
  }
  return { type: blob.type, base64: parts.join('') };
}

/** Tạo file sao lưu. Từng ảnh được đổi thành một Blob riêng nên cả file không nằm trong một chuỗi. */
export async function createBackupFile(
  snapshot: DataSnapshot,
  exportedAt: IsoDateTime,
): Promise<BackupFile> {
  const { plants, stageHistory, careTasks, journal, photos } = snapshot;
  const settings = snapshot.settings && { ...snapshot.settings, lastBackupAt: exportedAt };
  const envelope = { app: BACKUP_APP, schemaVersion: CURRENT_SCHEMA_VERSION, exportedAt };
  const tables = { plants, stageHistory, careTasks, journal, settings };
  const parts: BlobPart[] = [
    `${toAsciiJson(envelope).slice(0, -1)},"data":${toAsciiJson(tables).slice(0, -1)},"photos":[`,
  ];
  let written = 0;
  for (const photo of photos) {
    let json: string;
    try {
      // Ảnh mà bước khôi phục sẽ từ chối thì không đưa vào: file app tự tạo phải luôn nhập lại được.
      if (!isBackupPhoto(photo)) continue;
      json = toAsciiJson({
        ...photo,
        blob: await encodeBlob(photo.blob),
        thumbnail: await encodeBlob(photo.thumbnail),
      });
    } catch {
      continue;
    }
    parts.push(new Blob([written === 0 ? json : `,${json}`]));
    written += 1;
  }
  parts.push(']}}');
  return {
    blob: new Blob(parts, { type: 'application/json' }),
    unreadablePhotos: photos.length - written,
  };
}

function isObject(value: unknown): value is PlainRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Lỗi dữ liệu của file. Nơi gọi đổi thành BackupFileError('invalid'). */
function invalid(detail: string): never {
  throw new Error(detail);
}

/** Đúng các khoá đã nêu, không thừa không thiếu, tính trên thuộc tính của chính object. */
function hasExactKeys(value: PlainRecord, keys: readonly string[]): boolean {
  const own = Object.keys(value);
  return own.length === keys.length && own.every((key) => keys.includes(key));
}

/** `atob` bỏ qua khoảng trắng và thiếu `=`, nên kiểm chặt trước khi giải mã. */
function decodeBase64(base64: string): Uint8Array<ArrayBuffer> {
  if (base64.length % 4 !== 0) invalid('base64 length');
  const body = base64.endsWith('==') ? base64.slice(0, -2) : base64.replace(/=$/, '');
  if (/[^A-Za-z0-9+/]/.test(body)) invalid('base64 characters');
  const binary = atob(base64);
  const tail = binary.length % 3;
  if (tail > 0 && btoa(binary.slice(-tail)) !== base64.slice(-4)) invalid('base64 padding bits');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function decodeBlob(value: unknown): Blob {
  if (!isObject(value) || !hasExactKeys(value, ['type', 'base64'])) invalid('image shape');
  const { type, base64 } = value;
  if (!isBackupImageType(type) || typeof base64 !== 'string') invalid('image type');
  if (base64.length > Math.ceil(MAX_BACKUP_PHOTO_BYTES / 3) * 4) invalid('image too large');
  return new Blob([decodeBase64(base64)], { type });
}

function decodePhoto(record: PlainRecord): Photo {
  const photo = {
    ...record,
    blob: decodeBlob(record['blob']),
    thumbnail: decodeBlob(record['thumbnail']),
  } as unknown as Photo;
  assertRecord(PHOTO_SPEC, photo, PHOTO_EXTRA_FIELDS);
  return { ...photo, sizeBytes: photo.blob.size + photo.thumbnail.size };
}

/** Nhường luồng chính để giao diện vẽ được trạng thái đang xử lý. */
const yieldToUi = () => new Promise<void>((resolve) => setTimeout(resolve));
const MAX_BLOCK_MS = 50;

async function parseData(data: unknown, version: number): Promise<DataSnapshot> {
  if (!isObject(data) || !hasExactKeys(data, USER_TABLES)) invalid('tables');
  const migrated = (table: string, record: unknown): PlainRecord => {
    if (!isObject(record)) invalid(`${table} record`);
    return migrateRecord(table, record, version, CURRENT_SCHEMA_VERSION);
  };
  const table = (name: string): unknown[] => {
    const records = data[name];
    if (!Array.isArray(records)) invalid(`${name} must be an array`);
    return records as unknown[];
  };
  const records = (name: string) => table(name).map((r) => migrated(name, r)) as unknown;
  const settings = data['settings'];
  const snapshot = {
    plants: records('plants'),
    stageHistory: records('stageHistory'),
    careTasks: records('careTasks'),
    journal: records('journal'),
    photos: [],
    settings: settings === null ? null : migrated('settings', settings),
  } as unknown as DataSnapshot;
  // Kiểm các bảng nhỏ trước, sai thì khỏi giải mã ảnh.
  assertSnapshot(snapshot);

  const rawPhotos = table('photos');
  let resumedAt = performance.now();
  for (let i = 0; i < rawPhotos.length; i++) {
    snapshot.photos.push(decodePhoto(migrated('photos', rawPhotos[i])));
    // Bỏ chuỗi base64 đã dùng để giải phóng bộ nhớ (NFR-1).
    rawPhotos[i] = null;
    if (performance.now() - resumedAt > MAX_BLOCK_MS) {
      await yieldToUi();
      resumedAt = performance.now();
    }
  }
  assertSnapshot(snapshot);
  return snapshot;
}

function countMissingPhotos({ plants, journal, photos }: DataSnapshot): number {
  const referenced = new Set(journal.flatMap((entry) => entry.photoIds));
  for (const { coverPhotoId } of plants) if (coverPhotoId !== null) referenced.add(coverPhotoId);
  for (const { id } of photos) referenced.delete(id);
  return referenced.size;
}

async function readJson(file: Blob): Promise<unknown> {
  try {
    return JSON.parse(await file.text()) as unknown;
  } catch (error) {
    throw new BackupFileError('unreadable', { cause: error });
  }
}

/** Đọc và kiểm toàn bộ file, kể cả ảnh. Từ chối thì ném BackupFileError. Không ghi gì. */
export async function parseBackupFile(file: Blob): Promise<ParsedBackup> {
  if (file.size > MAX_BACKUP_FILE_BYTES) throw new BackupFileError('too-large');
  const root = await readJson(file);
  if (!isObject(root) || !Object.hasOwn(root, 'app') || root['app'] !== BACKUP_APP) {
    throw new BackupFileError('not-backup');
  }
  // Kiểm version trước các phần khác: bản mới hơn có thể có cấu trúc khác.
  const version = root['schemaVersion'];
  if (Number.isInteger(version) && (version as number) > CURRENT_SCHEMA_VERSION) {
    throw new BackupFileError('too-new');
  }
  if (!ENVELOPE_KEYS.every((key) => Object.hasOwn(root, key))) {
    throw new BackupFileError('not-backup');
  }
  const exportedAt = root['exportedAt'];
  try {
    if (!hasExactKeys(root, ENVELOPE_KEYS)) invalid('unknown key');
    if (!Number.isInteger(version) || (version as number) < 1) invalid('schemaVersion');
    if (!isIsoDateTime(exportedAt)) invalid('exportedAt');
    const snapshot = await parseData(root['data'], version as number);
    return { exportedAt, snapshot, missingPhotos: countMissingPhotos(snapshot) };
  } catch (error) {
    throw new BackupFileError('invalid', { cause: error });
  }
}
