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
  /**
   * Ngày gốc theo lịch của lần việc (T6), đặt lúc tạo và không đổi khi dời hạn.
   * Khác null với việc do engine lịch sinh. null với việc người dùng thêm và bản ghi trước version 2.
   */
  occurrenceDate: LocalDate | null;
  /** true khi app tự bỏ qua lần quá hạn cũ (R5). Chỉ true khi status là 'skipped'. */
  autoSkipped: boolean;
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

/** Chuyển giai đoạn (T8). */
export interface PlantStageTransition {
  /** Giai đoạn nơi gọi đã thấy. Cây không còn ở giai đoạn này thì lỗi STAGE_CHANGED. */
  fromStageKey: string;
  toStageKey: string;
  /** Ngày chuyển. */
  date: LocalDate;
  /** Việc pending của giai đoạn cũ được trả lời xong (R4): thành 'done' thay vì 'cancelled'. */
  completeTaskId?: Uuid;
}

export type NewStageHistory = Omit<StageHistory, Immutable>;
export type StageHistoryPatch = Partial<Omit<NewStageHistory, 'plantId'>>;

/** `occurrenceDate` và `autoSkipped` bỏ trống thì là null và false. */
export type NewCareTask = Omit<CareTask, Immutable | 'occurrenceDate' | 'autoSkipped'> &
  Partial<Pick<CareTask, 'occurrenceDate' | 'autoSkipped'>>;
export type CareTaskPatch = Partial<Omit<CareTask, Immutable | 'plantId' | 'occurrenceDate'>>;

/** Một việc do engine lịch sinh. Repository tự điền cây, giai đoạn, origin 'auto', status 'pending'. */
export interface GeneratedCareTask {
  templateId: string;
  type: string;
  title: string;
  dueDate: LocalDate;
  occurrenceDate: LocalDate;
  /**
   * Khoá chống trùng trong (cây, giai đoạn), tính trên mọi trạng thái:
   * 'occurrence' = (templateId, occurrenceDate) cho việc lặp; 'template' = templateId cho việc chỉ có một lần.
   */
  uniqueBy: 'occurrence' | 'template';
}

export interface ApplyGeneratedInput {
  plantId: Uuid;
  /** Giai đoạn mà lịch được tính cho. Cây không còn ở giai đoạn này thì không ghi gì. */
  stageKey: string;
  tasks: GeneratedCareTask[];
}

export interface ApplyGeneratedResult {
  /** false khi cây không tồn tại, đã kết thúc hoặc đã sang giai đoạn khác (không ghi gì). */
  applied: boolean;
  created: CareTask[];
  /** Việc do engine sinh còn pending của giai đoạn khác, vừa chuyển sang cancelled. */
  cancelled: CareTask[];
}

export interface PendingCareTaskChange {
  id: Uuid;
  patch: CareTaskPatch;
  /** Có giá trị thì chỉ áp khi dueDate đang lưu đúng bằng giá trị này. */
  expectedDueDate?: LocalDate;
}

export type NewJournalEntry = Omit<JournalEntry, Immutable>;
export type JournalEntryPatch = Partial<Omit<NewJournalEntry, 'plantId'>>;

export type NewPhoto = Pick<Photo, 'blob' | 'thumbnail' | 'mimeType' | 'width' | 'height'>;

/** Mục nhật ký mới kèm ảnh mới (T7). Repository tự tạo ảnh và điền `photoIds` theo thứ tự `newPhotos`. */
export interface JournalCreateWithPhotos {
  entry: Omit<NewJournalEntry, 'photoIds'>;
  newPhotos: NewPhoto[];
}

export interface JournalUpdateWithPhotos {
  patch: Omit<JournalEntryPatch, 'photoIds'>;
  /**
   * Ảnh cũ giữ lại, đứng trước theo thứ tự này. Id không còn trong mục (vd vừa bị bỏ ở tab khác) thì bỏ qua,
   * trừ khi vì thế mà mục không còn ghi chú lẫn ảnh: lỗi PHOTOS_GONE, không ghi gì.
   */
  keepPhotoIds: Uuid[];
  /** Ảnh mới, thêm vào sau ảnh giữ lại. */
  newPhotos: NewPhoto[];
}

export type SettingsPatch = Partial<Pick<Settings, 'welcomeSeenAt' | 'lastBackupAt'>>;

export interface PlantRepository {
  create(input: NewUserPlant): Promise<UserPlant>;
  getById(id: Uuid): Promise<UserPlant | null>;
  /** Thứ tự: createdAt tăng dần, rồi id. */
  list(filter?: { status?: PlantStatus[] }): Promise<UserPlant[]>;
  update(id: Uuid, patch: UserPlantPatch): Promise<UserPlant>;
  /**
   * T8: chuyển giai đoạn trong MỘT transaction, chỉ khi cây còn active và còn ở `fromStageKey`. Đóng MỌI
   * StageHistory đang mở (`exitedOn` = `date`, không trước `enteredOn`), thêm dòng mới, đổi việc pending của giai đoạn
   * cũ thành cancelled. Lỗi thì không ghi gì: NOT_FOUND, PLANT_NOT_ACTIVE, STAGE_CHANGED.
   */
  transitionStage(id: Uuid, transition: PlantStageTransition): Promise<UserPlant>;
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
  /**
   * Ghi việc do engine lịch sinh, chống trùng (T6). Trong MỘT transaction: kiểm tra cây còn active và đang ở
   * `stageKey`, huỷ việc engine còn pending của giai đoạn khác, rồi thêm các việc chưa có khoá.
   * Không có gì để đổi thì không ghi gì.
   */
  applyGenerated(input: ApplyGeneratedInput): Promise<ApplyGeneratedResult>;
  /**
   * Nguyên tử: chỉ áp patch cho việc CÒN pending lúc ghi (việc khác hoặc không tồn tại thì bỏ qua, không lỗi).
   * Trả các việc đã đổi, theo thứ tự đầu vào.
   */
  updatePending(changes: PendingCareTaskChange[]): Promise<CareTask[]>;
  /**
   * Hoàn tác việc done/skipped về pending (giữ dueDate), trong một transaction. Trả null và không đổi gì khi việc
   * hoặc cây không còn, cây đã kết thúc, cây đã rời giai đoạn của việc, hoặc việc đã huỷ. Đang pending thì trả nguyên.
   */
  restorePending(id: Uuid): Promise<CareTask | null>;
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
  /**
   * T7: ghi mục và mọi ảnh mới trong MỘT transaction, chỉ khi cây còn active. Lỗi thì không ghi gì.
   * Cây không tồn tại: MISSING_REFERENCE. Cây đã kết thúc: PLANT_NOT_ACTIVE.
   */
  createWithPhotos(input: JournalCreateWithPhotos): Promise<JournalEntry>;
  /** T7: như trên cho sửa mục. Mục không tồn tại: NOT_FOUND. Ảnh bị bỏ mà không còn ai tham chiếu thì bị xoá. */
  updateWithPhotos(id: Uuid, input: JournalUpdateWithPhotos): Promise<JournalEntry>;
  /** T7: như `delete` nhưng chỉ khi mục còn tồn tại (NOT_FOUND) và cây còn active, trong cùng transaction. */
  deleteIfPlantActive(id: Uuid): Promise<void>;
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

/** Toàn bộ dữ liệu người dùng (T8). Thứ tự bản ghi trong mỗi bảng không có ý nghĩa. */
export interface DataSnapshot {
  plants: UserPlant[];
  stageHistory: StageHistory[];
  careTasks: CareTask[];
  journal: JournalEntry[];
  photos: Photo[];
  /** null khi chưa có bản ghi Settings. */
  settings: Settings | null;
}

export interface DataCounts {
  plants: number;
  journal: number;
  photos: number;
}

/** T8: thao tác trên toàn bộ kho. Mỗi phương thức là MỘT transaction trên mọi bảng dữ liệu. */
export interface BackupRepository {
  readAll(): Promise<DataSnapshot>;
  counts(): Promise<DataCounts>;
  /**
   * Xoá hết rồi ghi `snapshot`, giữ nguyên id và thời gian của bản ghi. Kiểm lại toàn bộ đầu vào trước khi ghi
   * (VALIDATION, MISSING_REFERENCE). Lỗi ở bất kỳ bước nào thì dữ liệu cũ còn nguyên.
   * Chấp nhận tham chiếu tới ảnh không có trong `snapshot`. `sizeBytes` của ảnh được tính lại.
   */
  replaceAll(snapshot: DataSnapshot): Promise<void>;
  /** Xoá mọi bản ghi, giữ DB và `getSchemaVersion()`. */
  clearAll(): Promise<void>;
}

export interface DataRepositories {
  plants: PlantRepository;
  stageHistory: StageHistoryRepository;
  careTasks: CareTaskRepository;
  journal: JournalRepository;
  photos: PhotoRepository;
  settings: SettingsRepository;
  backup: BackupRepository;
  getSchemaVersion(): Promise<number>;
  /** Đóng kết nối. Sau đó mọi thao tác lỗi STORAGE_UNAVAILABLE. */
  close(): Promise<void>;
}

/** Tuỳ chọn chung cho mọi implementation (tiêm đồng hồ và bộ tạo id khi test). */
export interface RepositoryClockOptions {
  now?: () => Date;
  newId?: () => Uuid;
}
