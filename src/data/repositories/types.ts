/**
 * Kiểu dữ liệu người dùng và interface repository (hợp đồng cho các task sau).
 * Chỉ được THÊM phương thức/kiểu, không được đổi nghĩa những gì đã có.
 * Xem mục 4, 5 của docs/pipeline/t2-tang-du-lieu/01-phan-tich.md.
 */

/** UUID v4 chữ thường, vd "3f1c2a4e-8b7d-4c1e-9a2b-0d4e5f6a7b8c". */
export type Uuid = string;
/** Kết quả `Date.prototype.toISOString()`, vd "2026-12-07T03:15:00.000Z". */
export type IsoDateTime = string;
/** Ngày theo lịch dạng "YYYY-MM-DD", là ngày có thật. */
export type LocalDate = string;

export interface BaseRecord {
  id: Uuid;
  createdAt: IsoDateTime;
  /** Luôn >= createdAt. */
  updatedAt: IsoDateTime;
}

export const PLANT_STATUSES = ['active', 'harvested', 'dead', 'other'] as const;
export type PlantStatus = (typeof PLANT_STATUSES)[number];

export const CARE_TASK_STATUSES = ['pending', 'done', 'skipped', 'cancelled'] as const;
export type CareTaskStatus = (typeof CARE_TASK_STATUSES)[number];

export const CARE_TASK_ORIGINS = ['auto', 'diagnosis', 'user'] as const;
export type CareTaskOrigin = (typeof CARE_TASK_ORIGINS)[number];

export interface UserPlant extends BaseRecord {
  speciesSlug: string;
  name: string;
  startDate: LocalDate;
  plantingMethod: string;
  location: string | null;
  coverPhotoId: Uuid | null;
  currentStageKey: string;
  stageEnteredOn: LocalDate;
  status: PlantStatus;
  endReason: string | null;
  endedOn: LocalDate | null;
}

export interface StageHistory extends BaseRecord {
  plantId: Uuid;
  stageKey: string;
  enteredOn: LocalDate;
  /** null = giai đoạn đang diễn ra. */
  exitedOn: LocalDate | null;
}

export interface CareTask extends BaseRecord {
  plantId: Uuid;
  /** null với việc người dùng tự thêm. */
  templateId: string | null;
  /** Giai đoạn sinh ra việc. null với việc không gắn giai đoạn. */
  stageKey: string | null;
  type: string;
  title: string;
  dueDate: LocalDate;
  status: CareTaskStatus;
  /** Khác null khi và chỉ khi status là 'done' hoặc 'skipped'. */
  completedAt: IsoDateTime | null;
  origin: CareTaskOrigin;
}

export interface JournalEntry extends BaseRecord {
  plantId: Uuid;
  date: LocalDate;
  note: string;
  heightCm: number | null;
  /** Không trùng lặp, giữ đúng thứ tự. */
  photoIds: Uuid[];
  stageKey: string | null;
}

export interface Photo extends BaseRecord {
  blob: Blob;
  thumbnail: Blob;
  mimeType: string;
  width: number;
  height: number;
  /** Repository tự tính = blob.size + thumbnail.size. */
  sizeBytes: number;
}

/** Bản ghi đơn (singleton), không có id. */
export interface Settings {
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  welcomeSeenAt: IsoDateTime | null;
  lastBackupAt: IsoDateTime | null;
}

type Immutable = 'id' | 'createdAt' | 'updatedAt';

export type NewUserPlant = Omit<UserPlant, Immutable>;
export type UserPlantPatch = Partial<NewUserPlant>;

export type NewStageHistory = Omit<StageHistory, Immutable>;
export type StageHistoryPatch = Partial<Omit<NewStageHistory, 'plantId'>>;

export type NewCareTask = Omit<CareTask, Immutable>;
export type CareTaskPatch = Partial<Omit<NewCareTask, 'plantId'>>;

export type NewJournalEntry = Omit<JournalEntry, Immutable>;
export type JournalEntryPatch = Partial<Omit<NewJournalEntry, 'plantId'>>;

export type NewPhoto = Pick<Photo, 'blob' | 'thumbnail' | 'mimeType' | 'width' | 'height'>;

export type SettingsPatch = Partial<Pick<Settings, 'welcomeSeenAt' | 'lastBackupAt'>>;

export interface PlantRepository {
  create(input: NewUserPlant): Promise<UserPlant>;
  getById(id: Uuid): Promise<UserPlant | null>;
  /** Thứ tự: createdAt tăng dần, rồi id. */
  list(filter?: { status?: PlantStatus[] }): Promise<UserPlant[]>;
  update(id: Uuid, patch: UserPlantPatch): Promise<UserPlant>;
  /** Xoá kèm dữ liệu con (R8) và ảnh không còn tham chiếu, trong một transaction. */
  delete(id: Uuid): Promise<void>;
}

export interface StageHistoryRepository {
  create(input: NewStageHistory): Promise<StageHistory>;
  getById(id: Uuid): Promise<StageHistory | null>;
  /** Thứ tự: enteredOn tăng dần, rồi createdAt, rồi id. */
  listByPlant(plantId: Uuid): Promise<StageHistory[]>;
  update(id: Uuid, patch: StageHistoryPatch): Promise<StageHistory>;
  delete(id: Uuid): Promise<void>;
}

export interface CareTaskDueDateQuery {
  /** Bao gồm. Bỏ trống = không giới hạn dưới. */
  from?: LocalDate;
  /** Bao gồm. Bỏ trống = không giới hạn trên. */
  to?: LocalDate;
  /** Bỏ trống = mọi trạng thái. */
  status?: CareTaskStatus[];
  /** Bỏ trống = mọi cây. */
  plantIds?: Uuid[];
}

/** Mọi danh sách CareTask: dueDate tăng dần, rồi createdAt, rồi id. */
export interface CareTaskRepository {
  create(input: NewCareTask): Promise<CareTask>;
  /** Nguyên tử. Kết quả cùng thứ tự đầu vào. */
  createMany(inputs: NewCareTask[]): Promise<CareTask[]>;
  getById(id: Uuid): Promise<CareTask | null>;
  update(id: Uuid, patch: CareTaskPatch): Promise<CareTask>;
  /** Nguyên tử. Kết quả cùng thứ tự đầu vào. */
  updateMany(changes: { id: Uuid; patch: CareTaskPatch }[]): Promise<CareTask[]>;
  delete(id: Uuid): Promise<void>;
  listByPlant(plantId: Uuid, filter?: { status?: CareTaskStatus[] }): Promise<CareTask[]>;
  listByDueDate(query: CareTaskDueDateQuery): Promise<CareTask[]>;
}

export interface JournalRepository {
  create(input: NewJournalEntry): Promise<JournalEntry>;
  getById(id: Uuid): Promise<JournalEntry | null>;
  /** Thứ tự: date giảm dần, rồi createdAt giảm dần, rồi id tăng dần. */
  listByPlant(plantId: Uuid): Promise<JournalEntry[]>;
  /** Ảnh bị bỏ khỏi photoIds mà không còn ai tham chiếu thì bị xoá. */
  update(id: Uuid, patch: JournalEntryPatch): Promise<JournalEntry>;
  /** Ảnh của mục nhật ký mà không còn ai tham chiếu thì bị xoá. */
  delete(id: Uuid): Promise<void>;
}

export interface PhotoRepository {
  create(input: NewPhoto): Promise<Photo>;
  getById(id: Uuid): Promise<Photo | null>;
  /** Theo thứ tự ids, bỏ qua id không tồn tại. */
  getMany(ids: Uuid[]): Promise<Photo[]>;
  /** Lỗi REFERENCED nếu ảnh còn được tham chiếu. Ảnh bất biến nên không có update. */
  delete(id: Uuid): Promise<void>;
}

export interface SettingsRepository {
  /** Chưa có bản ghi thì trả giá trị mặc định (welcomeSeenAt = null, lastBackupAt = null). */
  get(): Promise<Settings>;
  update(patch: SettingsPatch): Promise<Settings>;
}

export interface DataRepositories {
  plants: PlantRepository;
  stageHistory: StageHistoryRepository;
  careTasks: CareTaskRepository;
  journal: JournalRepository;
  photos: PhotoRepository;
  settings: SettingsRepository;
  getSchemaVersion(): Promise<number>;
  /** Đóng kết nối. Sau đó mọi thao tác lỗi STORAGE_UNAVAILABLE. */
  close(): Promise<void>;
}

/** Tuỳ chọn chung cho mọi implementation (tiêm đồng hồ và bộ tạo id khi test). */
export interface RepositoryClockOptions {
  now?: () => Date;
  newId?: () => Uuid;
}
