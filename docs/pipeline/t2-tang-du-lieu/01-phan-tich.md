# Phân tích T2 - Tầng dữ liệu cục bộ & repository (M1) - F01

> Plan gốc: `docs/pipeline/plant-care-mvp/01-phan-tich.md` (mục 0, 7.2, 7.3, 8 A1-A5, 9, 10, task T2 ở mục 11). Tài liệu này chỉ áp dụng cho T2.
> Nền: T1 đã xong (Vite + React + TS strict + Tailwind, ESLint, Vitest jsdom, Playwright 1.63 chạy trên bản build preview, React Router, thư mục giữ chỗ `src/data/repositories/`).
> Trạng thái: **ĐỦ THÔNG TIN**. Các lựa chọn kỹ thuật dưới đây do BA tự quyết, có ghi lý do. Không có câu hỏi mở cho người dùng.

## 1. Mục tiêu

Xây tầng lưu trữ dữ liệu người dùng trên trình duyệt (IndexedDB) cho toàn bộ MVP, sau một **interface repository** bất đồng bộ, để:
- T5, T6, T7, T8 đọc/ghi cây, lịch việc, nhật ký, ảnh, cài đặt mà không đụng tới IndexedDB (A1).
- Giai đoạn 2 thay bằng Supabase chỉ bằng cách viết thêm một implementation chạy qua cùng bộ contract test (A2, mục 12 plan gốc).
- Dữ liệu không mất khi tải lại trang, đóng/mở trình duyệt, hoặc khi app nâng cấp cấu trúc dữ liệu (schemaVersion + migration).

Người dùng của task: các agent develop của T5-T8 và T11+ (dùng interface), và người dùng cuối (dữ liệu bền, có thông báo rõ khi trình duyệt không cho lưu).

## 2. Phạm vi

### 2.1. Trong phạm vi T2
1. Kiểu dữ liệu (TypeScript) cho 6 nhóm dữ liệu người dùng ở mục 7.2: UserPlant, StageHistory, CareTask, JournalEntry, Photo, Settings (kèm schemaVersion).
2. Interface repository (mục 5) và 2 implementation: **IndexedDB qua Dexie** và **in-memory**.
3. Kiểm tra dữ liệu ở mức cấu trúc trong repository (kiểu, enum, định dạng ngày, tham chiếu tồn tại). Lỗi trả về theo bộ mã lỗi chung (mục 5.4).
4. Xoá cây kéo theo dữ liệu con theo R8 (mục 7) và quy tắc dọn ảnh không còn tham chiếu.
5. Cơ chế schemaVersion và migration (mục 6), kể cả xử lý khi dữ liệu trên máy mới hơn app và khi tab khác nâng cấp DB.
6. Khởi động app: mở DB trước khi render các trang. Có trạng thái "đang tải", màn hình lỗi khi IndexedDB không dùng được (mục 8.2). Cung cấp cách để UI lấy repository mà không import Dexie (provider/hook hoặc tương đương).
7. Xin persistent storage (mục 8.1) và hàm đọc trạng thái persistent để T8 hiển thị.
8. Rule lint + test tự động cấm import Dexie / gọi IndexedDB ngoài implementation IndexedDB (mục 9).
9. Bộ contract test chung, test migration, unit test persistent storage, e2e độ bền dữ liệu và e2e lỗi IndexedDB.
10. Hook kiểm thử e2e chỉ có trong bản build dành cho e2e (mục 10.2).
11. Cập nhật `src/data/repositories/README.md` (cách dùng, quy tắc migration) và `README.md` gốc (cấu trúc thư mục, nếu thêm lệnh hay biến môi trường).
12. Thêm dependency: `dexie` (dependencies) và `fake-indexeddb` (devDependencies), **ghim phiên bản chính xác** như quy ước T1, commit `package-lock.json`.

### 2.2. Ngoài phạm vi T2
| Không làm | Task |
|---|---|
| Mọi UI nghiệp vụ: form tạo/sửa cây, danh sách cây, trang "Hôm nay", nhật ký, hộp thoại xác nhận xoá | T5, T6, T7 |
| Logic lịch: tạo việc từ mẫu (R2), chuyển giai đoạn (R3), việc kiểm tra (R4), quá hạn/gộp (R5), dời việc (R6), kết thúc cây (R7), badge (R10), R11. T2 chỉ cung cấp thao tác đọc/ghi để T6 dùng | T3a, T6 |
| Nội dung tĩnh, schema nội dung, Zod, whitelist nguồn. T2 **không** kiểm tra `speciesSlug`, `stageKey`, `templateId`, `plantingMethod` có tồn tại trong nội dung hay không | T3a, T3b |
| Xuất/nhập JSON, `replaceAll`/xoá toàn bộ dữ liệu, ước tính dung lượng, UI trạng thái persistent, nhắc sao lưu | T8 |
| Resize ảnh, tạo thumbnail, kiểm tra định dạng/kích thước file ảnh, UI báo hết quota | T7 |
| Quy tắc nghiệp vụ của form (tên 1-50 ký tự, ngày bắt đầu trong khoảng -365..+30 ngày, chiều cao 0-1000 cm, ghi chú ≤ 2000 ký tự, ≤ 5 ảnh) | T5, T7 |
| Cơ chế "live query"/tự cập nhật UI khi dữ liệu đổi | Task UI cần thì tự bổ sung |
| PWA, service worker | T8 |
| Supabase, đồng bộ, xử lý xung đột | T11+ |

Không thêm dependency nào khác ngoài `dexie` và `fake-indexeddb` (không thêm `uuid`, `zod`...). Lý do: T3a chạy song song và sẽ thêm Zod, tránh xung đột `package-lock.json` và tránh hai task cùng quyết định một thư viện.

## 3. Quyết định kỹ thuật (BA tự quyết)

| # | Quyết định | Lý do |
|---|---|---|
| K1 | Dùng **Dexie** (không dùng idb) | Có sẵn khai báo version/stores/index và hàm upgrade theo từng version, transaction nhiều bảng, index multiEntry (cần cho `photoIds`). Chạy được với fake-indexeddb |
| K2 | Mọi ngày "chỉ ngày" lưu dạng chuỗi `YYYY-MM-DD` (gọi là `LocalDate`), mọi thời điểm lưu dạng chuỗi ISO 8601 UTC từ `toISOString()` (gọi là `IsoDateTime`). Không lưu đối tượng `Date` | So sánh chuỗi `LocalDate` đúng thứ tự thời gian nên truy vấn khoảng ngày dùng được index. Không lệch múi giờ (AC-T6-4). Dữ liệu dạng JSON thuần, thuận cho T8 và Supabase |
| K3 | Id là UUID v4 chữ thường do client tạo. Dùng `crypto.randomUUID()` nếu có, nếu không thì tự tạo UUID v4 từ `crypto.getRandomValues()` | `randomUUID` chỉ có trong secure context. Khi thử app trên điện thoại qua `http://<IP-LAN>:5173` thì không có, app vẫn phải chạy |
| K4 | Định danh giai đoạn, mẫu việc, cách trồng (thuộc nội dung tĩnh) lưu dưới dạng **chuỗi không rỗng, không diễn giải** (`stageKey`, `templateId`, `plantingMethod`) | Schema nội dung do T3a định nghĩa song song. T2 không phụ thuộc vào nó (A4) |
| K5 | Repository có kiểm tra cấu trúc (mục 5.3) và kiểm tra tham chiếu tồn tại | Hai implementation phải hành xử giống nhau, và giống Supabase sau này (khoá ngoại) |
| K6 | Xoá bản ghi không tồn tại là no-op (không lỗi). Cập nhật bản ghi không tồn tại thì lỗi `NOT_FOUND` | Xoá lặp (bấm 2 lần) không gây lỗi. Cập nhật nhầm id thì phải biết |
| K7 | Settings là bản ghi đơn (singleton), không có `id` trong interface | Chỉ có một bộ cài đặt mỗi máy. Sang giai đoạn 2 khoá theo user id. Đây là ngoại lệ duy nhất với quy tắc "mọi bản ghi có id" ở 7.3, vẫn có `createdAt`/`updatedAt` |
| K8 | Tên DB cố định: `vuon-nha`. **Không được đổi** ở các task sau | Đổi tên DB là mất toàn bộ dữ liệu người dùng |
| K9 | Khi IndexedDB không dùng được: màn hình lỗi thay cho toàn bộ app (không hiện bottom nav, không render route) | Gần như mọi màn đều cần dữ liệu. Một màn lỗi duy nhất rõ ràng hơn lỗi rải rác ở từng trang. Có thể nới ở task sau (vd cho xem thư viện) nếu người dùng muốn |
| K10 | E2E ghi/đọc dữ liệu qua một hook kiểm thử trên `window`, chỉ được build vào khi có biến môi trường riêng cho e2e (mục 10.2) | T2 chưa có UI nghiệp vụ để tạo dữ liệu. Hook đi qua đúng implementation IndexedDB thật trong Chromium, nên kiểm được cả việc đóng gói Dexie và độ bền thật |

## 4. Mô hình dữ liệu người dùng (từ mục 7.2 plan gốc)

### 4.1. Kiểu dùng chung
```ts
type Uuid = string;          // UUID v4, chữ thường, khớp /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
type IsoDateTime = string;   // kết quả Date.prototype.toISOString(), vd "2026-12-07T03:15:00.000Z"
type LocalDate = string;     // "YYYY-MM-DD", là ngày có thật theo lịch (2026-02-30 không hợp lệ)

interface BaseRecord {
  id: Uuid;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;    // >= createdAt
}
```
Quy tắc chung:
- Bản ghi là object thuần (chỉ chuỗi, số, boolean, null, mảng; riêng Photo có `Blob`). Không lồng object của bản ghi khác. Quan hệ qua id (7.3).
- `id`, `createdAt` do repository tạo khi `create`, không bao giờ đổi. `updatedAt` do repository đặt khi `create` và mỗi lần `update`.
- Trường "tuỳ chọn" luôn có mặt với giá trị `null` (không dùng `undefined`/thiếu key), để xuất JSON và đối chiếu dễ.

### 4.2. Các entity

| Entity | Trường | Kiểu | Ghi chú |
|---|---|---|---|
| **UserPlant** | `id`, `createdAt`, `updatedAt` | BaseRecord | |
| | `speciesSlug` | string không rỗng | Slug cây trong thư viện. Không kiểm tra với nội dung |
| | `name` | string không rỗng | Giới hạn độ dài do T5 kiểm |
| | `startDate` | LocalDate | Ngày bắt đầu |
| | `plantingMethod` | string không rỗng | Cách trồng (id trong nội dung, K4) |
| | `location` | string \| null | Vị trí. Giá trị cụ thể (tự do hay danh sách chọn) do T5 quyết |
| | `coverPhotoId` | Uuid \| null | Ảnh đại diện. Nếu khác null phải trỏ tới Photo tồn tại |
| | `currentStageKey` | string không rỗng | Giai đoạn hiện tại (K4) |
| | `stageEnteredOn` | LocalDate | Ngày vào giai đoạn hiện tại |
| | `status` | `'active' \| 'harvested' \| 'dead' \| 'other'` | Đang trồng / Đã thu hoạch / Đã chết / Khác |
| | `endReason` | string \| null | Ghi chú lý do kết thúc (vd khi chọn "Khác") |
| | `endedOn` | LocalDate \| null | Ngày kết thúc |
| **StageHistory** | `id`, `createdAt`, `updatedAt` | BaseRecord | |
| | `plantId` | Uuid | Trỏ tới UserPlant tồn tại |
| | `stageKey` | string không rỗng | |
| | `enteredOn` | LocalDate | Ngày vào |
| | `exitedOn` | LocalDate \| null | Ngày ra. null = giai đoạn đang diễn ra |
| **CareTask** | `id`, `createdAt`, `updatedAt` | BaseRecord | |
| | `plantId` | Uuid | Trỏ tới UserPlant tồn tại |
| | `templateId` | string \| null | Id mẫu việc trong nội dung (K4). null với việc người dùng tự thêm |
| | `stageKey` | string \| null | **Bổ sung so với 7.2**: giai đoạn sinh ra việc. Cần cho R3 (huỷ việc "chờ" của giai đoạn cũ) và R4. null với việc không gắn giai đoạn |
| | `type` | string không rỗng | Loại việc (tưới, bón, kiểm tra giai đoạn...). Danh sách giá trị do T3a/T6 chốt |
| | `title` | string không rỗng | |
| | `dueDate` | LocalDate | Ngày đến hạn, chỉ ngày |
| | `status` | `'pending' \| 'done' \| 'skipped' \| 'cancelled'` | Chờ / Xong / Bỏ qua / Đã huỷ |
| | `completedAt` | IsoDateTime \| null | Thời điểm xử lý. **Khác null khi và chỉ khi** `status` là `done` hoặc `skipped` |
| | `origin` | `'auto' \| 'diagnosis' \| 'user'` | Tự tạo / Từ chẩn đoán / Người dùng thêm |
| **JournalEntry** | `id`, `createdAt`, `updatedAt` | BaseRecord | |
| | `plantId` | Uuid | Trỏ tới UserPlant tồn tại |
| | `date` | LocalDate | Ngày ghi |
| | `note` | string | Có thể rỗng. Quy tắc "phải có ghi chú hoặc ảnh" do T7 kiểm |
| | `heightCm` | number \| null | Số hữu hạn ≥ 0. Giới hạn 0-1000 do T7 kiểm |
| | `photoIds` | Uuid[] | Không trùng lặp, mỗi id trỏ tới Photo tồn tại. Giữ đúng thứ tự |
| | `stageKey` | string \| null | Giai đoạn tại thời điểm ghi |
| **Photo** | `id`, `createdAt`, `updatedAt` | BaseRecord | `createdAt` = thời điểm tạo ở 7.2 |
| | `blob` | Blob | Ảnh đã resize (resize là việc của T7) |
| | `thumbnail` | Blob | Ảnh thu nhỏ |
| | `mimeType` | string không rỗng | |
| | `width`, `height` | số nguyên > 0 | Kích thước (px) của `blob` |
| | `sizeBytes` | số nguyên ≥ 0 | Repository tự tính = `blob.size + thumbnail.size` |
| **Settings** (singleton, K7) | `createdAt`, `updatedAt` | IsoDateTime | |
| | `welcomeSeenAt` | IsoDateTime \| null | Thời điểm đã xem màn chào mừng. null = chưa xem |
| | `lastBackupAt` | IsoDateTime \| null | Thời điểm sao lưu gần nhất |
| **Meta** (nội bộ) | `schemaVersion` | số nguyên ≥ 1 | Đọc qua `getSchemaVersion()`. Không sửa được qua interface |

Ràng buộc liên trường (repository kiểm, vi phạm thì lỗi `VALIDATION`):
- UserPlant: `status === 'active'` khi và chỉ khi `endedOn === null`. Khi `status === 'active'` thì `endReason === null`.
- CareTask: quy tắc `completedAt` ở bảng trên.
- StageHistory: nếu `exitedOn` khác null thì `exitedOn >= enteredOn`.

Bảng quan hệ (theo 7.4): UserPlant 1-n StageHistory, 1-n CareTask, 1-n JournalEntry. Photo được tham chiếu bởi `UserPlant.coverPhotoId` và `JournalEntry.photoIds` (n-n). Photo không có `plantId`.

## 5. Interface repository

Tên file/thư mục do develop chọn. Chữ ký dưới đây là **hợp đồng** cho các task sau, chỉ được thêm phương thức, không được đổi nghĩa các phương thức đã có.

### 5.1. Kiểu đầu vào
```ts
type Immutable = 'id' | 'createdAt' | 'updatedAt';

type NewUserPlant     = Omit<UserPlant, Immutable>;
type UserPlantPatch   = Partial<NewUserPlant>;

type NewStageHistory  = Omit<StageHistory, Immutable>;
type StageHistoryPatch = Partial<Omit<NewStageHistory, 'plantId'>>;   // không đổi plantId

type NewCareTask      = Omit<CareTask, Immutable>;
type CareTaskPatch    = Partial<Omit<NewCareTask, 'plantId'>>;

type NewJournalEntry  = Omit<JournalEntry, Immutable>;
type JournalEntryPatch = Partial<Omit<NewJournalEntry, 'plantId'>>;

type NewPhoto = Pick<Photo, 'blob' | 'thumbnail' | 'mimeType' | 'width' | 'height'>;

type SettingsPatch = Partial<Pick<Settings, 'welcomeSeenAt' | 'lastBackupAt'>>;
```

### 5.2. Các repository
```ts
interface PlantRepository {
  create(input: NewUserPlant): Promise<UserPlant>;
  getById(id: Uuid): Promise<UserPlant | null>;
  list(filter?: { status?: PlantStatus[] }): Promise<UserPlant[]>;            // createdAt tăng dần, rồi id
  update(id: Uuid, patch: UserPlantPatch): Promise<UserPlant>;
  delete(id: Uuid): Promise<void>;                                           // xoá kèm dữ liệu con theo R8 (mục 7)
}

interface StageHistoryRepository {
  create(input: NewStageHistory): Promise<StageHistory>;
  getById(id: Uuid): Promise<StageHistory | null>;
  listByPlant(plantId: Uuid): Promise<StageHistory[]>;                        // enteredOn tăng dần, rồi createdAt, rồi id
  update(id: Uuid, patch: StageHistoryPatch): Promise<StageHistory>;
  delete(id: Uuid): Promise<void>;
}

interface CareTaskRepository {
  create(input: NewCareTask): Promise<CareTask>;
  createMany(inputs: NewCareTask[]): Promise<CareTask[]>;                     // nguyên tử, kết quả cùng thứ tự đầu vào
  getById(id: Uuid): Promise<CareTask | null>;
  update(id: Uuid, patch: CareTaskPatch): Promise<CareTask>;
  updateMany(changes: { id: Uuid; patch: CareTaskPatch }[]): Promise<CareTask[]>; // nguyên tử
  delete(id: Uuid): Promise<void>;
  listByPlant(plantId: Uuid, filter?: { status?: CareTaskStatus[] }): Promise<CareTask[]>;
  listByDueDate(query: {
    from?: LocalDate;          // bao gồm. Bỏ trống = không giới hạn dưới
    to?: LocalDate;            // bao gồm. Bỏ trống = không giới hạn trên
    status?: CareTaskStatus[]; // bỏ trống = mọi trạng thái
    plantIds?: Uuid[];         // bỏ trống = mọi cây
  }): Promise<CareTask[]>;
  // Mọi danh sách CareTask: dueDate tăng dần, rồi createdAt, rồi id
}

interface JournalRepository {
  create(input: NewJournalEntry): Promise<JournalEntry>;
  getById(id: Uuid): Promise<JournalEntry | null>;
  listByPlant(plantId: Uuid): Promise<JournalEntry[]>;                        // date GIẢM dần, rồi createdAt giảm dần, rồi id
  update(id: Uuid, patch: JournalEntryPatch): Promise<JournalEntry>;          // dọn ảnh mất tham chiếu (mục 7.2)
  delete(id: Uuid): Promise<void>;                                           // dọn ảnh mất tham chiếu (mục 7.2)
}

interface PhotoRepository {
  create(input: NewPhoto): Promise<Photo>;
  getById(id: Uuid): Promise<Photo | null>;
  getMany(ids: Uuid[]): Promise<Photo[]>;    // theo thứ tự ids, bỏ qua id không tồn tại
  delete(id: Uuid): Promise<void>;           // lỗi REFERENCED nếu ảnh còn được tham chiếu
  // Không có update: ảnh là bất biến, đổi ảnh = tạo ảnh mới
}

interface SettingsRepository {
  get(): Promise<Settings>;                  // chưa có bản ghi thì trả giá trị mặc định (welcomeSeenAt = null, lastBackupAt = null)
  update(patch: SettingsPatch): Promise<Settings>;
}

interface DataRepositories {
  plants: PlantRepository;
  stageHistory: StageHistoryRepository;
  careTasks: CareTaskRepository;
  journal: JournalRepository;
  photos: PhotoRepository;
  settings: SettingsRepository;
  getSchemaVersion(): Promise<number>;
  close(): Promise<void>;
}
```

Hàm tạo (nhận tuỳ chọn để test tiêm vào; app thật dùng mặc định):
```ts
openIndexedDbRepositories(options?: {
  dbName?: string;                 // mặc định 'vuon-nha' (K8). Test dùng tên riêng mỗi test
  indexedDB?: IDBFactory;          // mặc định globalThis.indexedDB
  migrations?: MigrationStep[];    // mặc định chuỗi migration thật. Test migration tiêm chuỗi riêng
  now?: () => Date;                // đồng hồ, để test updatedAt
  newId?: () => Uuid;
  openTimeoutMs?: number;          // mặc định 10000
  onVersionChange?: () => void;    // tab khác nâng cấp DB (mục 6)
}): Promise<DataRepositories>;

createInMemoryRepositories(options?: { now?: () => Date; newId?: () => Uuid }): DataRepositories;
```

### 5.3. Hành vi chung (cả 2 implementation phải giống nhau)
1. Mọi phương thức trả `Promise`. Lỗi trả về bằng Promise bị reject, không throw đồng bộ.
2. Object trả về là **bản sao**: sửa object trả về hoặc sửa object đầu vào sau khi gọi không làm đổi dữ liệu đã lưu.
3. `update` chỉ đổi các trường có trong patch, đặt lại `updatedAt`, giữ nguyên `id`, `createdAt`. Patch chứa `id`, `createdAt`, `updatedAt`, `plantId` (với entity con) hoặc key lạ không có trong entity thì lỗi `VALIDATION`.
4. Kiểm tra cấu trúc khi `create`/`update` (kết quả sau khi áp patch): kiểu từng trường như bảng 4.2, enum hợp lệ, `LocalDate` đúng định dạng và là ngày có thật, chuỗi bắt buộc không rỗng, ràng buộc liên trường. Sai thì lỗi `VALIDATION` và không ghi gì.
5. Kiểm tra tham chiếu: `plantId`, `coverPhotoId`, `photoIds` phải trỏ tới bản ghi tồn tại, nếu không thì lỗi `MISSING_REFERENCE` và không ghi gì.
6. `getById` id không tồn tại trả `null`. `listByPlant` với cây không tồn tại trả `[]`. `update` id không tồn tại thì lỗi `NOT_FOUND`. `delete` id không tồn tại là no-op (K6).
7. `createMany`/`updateMany`: một phần tử lỗi thì cả lô không ghi gì.

### 5.4. Lỗi
Một lớp lỗi chung (vd `DataError`) có trường `code`, UI và test phân biệt bằng `code`, không dựa vào message:

| code | Khi nào |
|---|---|
| `NOT_FOUND` | Cập nhật bản ghi không tồn tại |
| `VALIDATION` | Dữ liệu sai cấu trúc (5.3 mục 3, 4) |
| `MISSING_REFERENCE` | Tham chiếu tới bản ghi không tồn tại |
| `REFERENCED` | Xoá Photo đang được tham chiếu |
| `QUOTA_EXCEEDED` | Trình duyệt báo hết dung lượng (`QuotaExceededError`, kể cả khi bị Dexie bọc lại) |
| `STORAGE_UNAVAILABLE` | Không mở được IndexedDB (không có, bị chặn, lỗi khi mở, quá thời gian) |
| `SCHEMA_TOO_NEW` | DB trên máy có version cao hơn app |
| `MIGRATION_FAILED` | Migration lỗi khi mở DB |

## 6. schemaVersion và migration

1. `CURRENT_SCHEMA_VERSION` là số nguyên, bắt đầu bằng **1** ở T2, mỗi lần tăng đúng 1. Một con số duy nhất dùng cho: version của DB, giá trị `schemaVersion` trong Meta, và (T8) trường `schemaVersion` của file sao lưu.
2. **Quy tắc tăng version:** mọi thay đổi với dữ liệu đã lưu (thêm/bớt/đổi tên/đổi kiểu/đổi nghĩa trường, thêm/bớt bảng hoặc index) phải tăng version và có bước migration. Không có ngoại lệ "chỉ thêm trường tuỳ chọn".
3. **Danh sách migration là chỉ-thêm (append-only):** mỗi bước gồm version đích, khai báo bảng/index ở version đó, và hàm biến đổi bản ghi từ version trước (nếu cần). Hàm biến đổi là **hàm thuần trên object bản ghi** (không phụ thuộc Dexie), để T8 dùng lại khi nhập file sao lưu cũ (AC-T8-4). Đã phát hành thì không sửa bước cũ.
4. Khi mở DB (IndexedDB):
   - DB chưa có: tạo ở `CURRENT_SCHEMA_VERSION`, ghi Meta `schemaVersion`.
   - DB ở version cũ hơn: chạy lần lượt mọi bước còn thiếu trong **một** transaction nâng cấp, cập nhật Meta `schemaVersion` trong cùng transaction. Một bước lỗi thì cả nâng cấp bị huỷ, DB giữ nguyên version và dữ liệu cũ, mở DB lỗi `MIGRATION_FAILED`.
   - DB ở version mới hơn app (vd người dùng mở tab cũ còn cache): lỗi `SCHEMA_TOO_NEW`, **không** xoá hay sửa dữ liệu.
   - Tab khác đang mở DB bản cũ khi tab mới nâng cấp: tab cũ đóng kết nối để không chặn nâng cấp và gọi `onVersionChange`. App hiện thông báo "Ứng dụng vừa được cập nhật. Hãy tải lại trang." kèm nút tải lại.
5. In-memory luôn ở `CURRENT_SCHEMA_VERSION`, không cần migration.
6. Có test kiểm tra danh sách migration thật liên tục từ 1 đến `CURRENT_SCHEMA_VERSION`, không trùng, không nhảy cóc.

## 7. Xoá cây và dọn ảnh (R8)

### 7.1. `plants.delete(plantId)`
Trong **một transaction**, xoá:
1. Mọi CareTask có `plantId` đó (mọi trạng thái).
2. Mọi JournalEntry có `plantId` đó.
3. Mọi StageHistory có `plantId` đó.
4. Chính UserPlant.
5. Các Photo từng được tham chiếu bởi cây này (`coverPhotoId`) hoặc các JournalEntry vừa xoá, **mà sau khi xoá không còn** UserPlant hay JournalEntry nào khác tham chiếu.

Lỗi ở bất kỳ bước nào thì không có gì bị xoá. Dữ liệu của cây khác (kể cả ảnh dùng chung) giữ nguyên. Hộp thoại xác nhận xoá là việc của T5.

### 7.2. Dọn ảnh mất tham chiếu ở các thao tác khác
Khi một thao tác qua repository làm một Photo mất tham chiếu cuối cùng, Photo đó bị xoá trong cùng transaction. Áp dụng cho: `plants.update` đổi/bỏ `coverPhotoId`, `journal.update` bỏ id khỏi `photoIds`, `journal.delete`.
Photo vừa tạo mà chưa ai tham chiếu thì **không** bị xoá tự động (T7 tạo ảnh trước rồi mới lưu mục nhật ký).
Lý do đưa vào T2: đây là quy tắc toàn vẹn dữ liệu, cần nhất quán giữa các implementation. AC-T7-4 dựa vào hành vi này.

## 8. Persistent storage và khi IndexedDB không dùng được

### 8.1. Xin persistent storage
- Sau khi mở DB thành công, app gọi xin persistent storage **một lần mỗi lần tải app**, không chặn việc hiển thị:
  - Trình duyệt không có `navigator.storage.persist`: bỏ qua, không lỗi.
  - `navigator.storage.persisted()` trả `true`: không gọi `persist()` nữa.
  - Ngược lại: gọi `navigator.storage.persist()`. Kết quả `false` hoặc Promise bị reject: bỏ qua, không lỗi, không hiện gì cho người dùng.
- Không xin khi mở DB thất bại.
- Có hàm `getStoragePersistence(): Promise<'persisted' | 'not-persisted' | 'unsupported'>` cho T8 (AC-T8-6). Không làm UI ở T2.
- Code này nằm trong tầng dữ liệu, có thể tiêm `navigator.storage` giả để unit test.

### 8.2. IndexedDB không dùng được
- Trong lúc mở DB: hiện trạng thái đang tải (tiếng Việt, vd "Đang tải dữ liệu..."), không trắng trang.
- Các trường hợp coi là `STORAGE_UNAVAILABLE`:
  - `indexedDB` không tồn tại.
  - `indexedDB.open` throw (vd `SecurityError`).
  - Request mở báo lỗi.
  - Mở DB chưa xong sau `openTimeoutMs` (mặc định 10 giây).
- Khi mở DB lỗi, app hiện **màn hình lỗi thay cho toàn bộ app** (K9):

| Lỗi | Heading (cố định, test dựa vào) | Nội dung |
|---|---|---|
| `STORAGE_UNAVAILABLE` | "Không thể lưu dữ liệu trên trình duyệt này" | Giải thích app cần lưu dữ liệu trên máy. Gợi ý: tắt chế độ duyệt ẩn danh/riêng tư, cho phép trang web lưu dữ liệu, dùng Chrome hoặc Safari bản mới |
| `SCHEMA_TOO_NEW` | "Dữ liệu được tạo bởi phiên bản mới hơn" | Hướng dẫn tải lại trang để dùng bản mới. Dữ liệu không bị xoá |
| `MIGRATION_FAILED` | "Không thể cập nhật dữ liệu" | Nói rõ dữ liệu cũ vẫn còn, gợi ý tải lại. Không kèm chi tiết kỹ thuật |

- Màn hình lỗi: tiếng Việt, có heading cấp 1, có nút **"Thử lại"** (tải lại trang), dùng tốt ở 360px, không có lỗi JS chưa bắt (uncaught) trong console.

## 9. Kiểm tra tự động AC-T2-3 (cấm import Dexie / gọi IndexedDB ngoài tầng dữ liệu)

Quy tắc áp dụng cho **mọi file trong `src/`** (rộng hơn "UI/component/page", không nới AC gốc), **trừ** thư mục implementation IndexedDB (đề xuất `src/data/repositories/indexeddb/`) và các file test của tầng dữ liệu.

1. ESLint, chạy trong `npm run lint`, báo **error** khi:
   - Import tĩnh hoặc re-export (`export ... from`) module `dexie`, `dexie/*`, `fake-indexeddb`, `fake-indexeddb/*`.
   - Import động `import('dexie')` (dùng `no-restricted-syntax` vì `no-restricted-imports` không bắt import động).
   - Import trực tiếp thư mục implementation IndexedDB (vd `**/repositories/indexeddb/**`) từ ngoài `src/data/`. UI chỉ được import từ entry công khai của tầng dữ liệu.
   - Dùng biến toàn cục `indexedDB`, `IDBFactory`, `IDBDatabase`, `IDBKeyRange`, `IDBTransaction`, `IDBObjectStore`, `IDBRequest`, `IDBIndex`, `IDBCursor`, và truy cập thuộc tính `window.indexedDB`, `globalThis.indexedDB`, `self.indexedDB`.
2. Entry công khai của tầng dữ liệu không export instance Dexie, class Dexie hay kiểu `Table` của Dexie.
3. **Unit test kiểm chính rule lint** (dùng API `ESLint` với config thật của repo, `lintText` kèm `filePath` giả):
   - Với `filePath` là `src/pages/X.tsx` và `src/components/X.tsx`: mỗi mẫu vi phạm ở mục 1 cho ít nhất 1 error.
   - Với `filePath` thuộc thư mục implementation IndexedDB: `import Dexie from 'dexie'` không bị rule này báo lỗi.

   Mục đích: nếu ai đó lỡ xoá hay làm hỏng rule thì `npm test` fail.

## 10. Kiểm thử

### 10.1. Unit/contract test (Vitest)
- Contract test viết **một lần** dưới dạng hàm nhận factory, chạy cho cả `in-memory` và `indexeddb` (qua `fake-indexeddb`). Tên test có tiền tố tên implementation để thấy rõ trong output. Mỗi test dùng instance mới (IndexedDB: tên DB riêng hoặc `IDBFactory` mới), không phụ thuộc thứ tự.
- Test của tầng dữ liệu chạy ở môi trường Vitest `node` (không phải `jsdom`), để `Blob` lưu được qua structured clone của fake-indexeddb. Test UI vẫn chạy `jsdom`.
- Danh mục test tối thiểu ở mục 11 (AC-T2-2, AC-T2-4, AC-T2-6).

### 10.2. E2E (Playwright, Chromium, bản build preview)
- Bản build cho e2e được build với biến môi trường `VITE_E2E_HOOKS=true` (đặt trong `webServer` của `playwright.config.ts`). Khi có biến này, sau khi mở DB thành công app gắn `window.__PLANT_CARE_E2E__`, trỏ tới `DataRepositories` đang dùng. Khi không có biến (`npm run build` thường), mã hook **không có trong `dist/`**.
- Test e2e của T1 vẫn phải pass.
- Test "đóng/mở lại trình duyệt" dùng `chromium.launchPersistentContext` với cùng thư mục user data tạm: ghi dữ liệu, đóng context, mở lại context mới với cùng thư mục, đọc lại. Test này chỉ cần chạy ở 1 project viewport.

### 10.3. Lệnh test
```bash
npm ci
npm run lint            # gồm rule AC-T2-3
npm run format:check
npm run typecheck
npm test                # contract test x2 implementation, migration, rule lint, persistent storage
npm run test:e2e        # tự build (có VITE_E2E_HOOKS) + preview; độ bền dữ liệu, màn lỗi IndexedDB
npm run build           # build thường, chạy SAU test:e2e
grep -rl "__PLANT_CARE_E2E__" dist/ ; echo "exit=$?"   # phải không có file nào (exit=1)
```
Thứ tự quan trọng: `test:e2e` build ra `dist/` có hook, nên phải chạy `npm run build` sau cùng rồi mới grep.

## 11. Tiêu chí nghiệm thu

Giữ nguyên AC-T2-1 đến AC-T2-6 của plan. Các gạch đầu dòng là cách kiểm tra cụ thể, không thay thế và không nới AC gốc.

- [ ] **AC-T2-1:** Có interface repository cho dữ liệu ở mục 7.2, mọi phương thức trả Promise. Có 2 implementation: IndexedDB và in-memory.
  - Interface có đủ các repository và phương thức ở mục 5.2, với kiểu entity đúng mục 4.2 (tên trường có thể khác nếu ghi rõ bảng đối chiếu trong README của tầng dữ liệu, nhưng đủ nghĩa).
  - Mọi phương thức trong interface có kiểu trả về `Promise<...>` (kiểm bằng `typecheck`: cả 2 implementation được khai báo là `DataRepositories`).
  - Có `openIndexedDbRepositories` dùng Dexie và `createInMemoryRepositories` không dùng IndexedDB. App thật dùng IndexedDB.
  - Phụ thuộc mới chỉ gồm `dexie` (dependencies) và `fake-indexeddb` (devDependencies), ghim phiên bản chính xác, có trong `package-lock.json`.

- [ ] **AC-T2-2:** Bộ contract test chạy chung cho cả 2 implementation và pass (CRUD, truy vấn việc theo khoảng ngày, xoá cây kéo theo dữ liệu con theo R8).
  - Cùng một bộ test chạy cho cả 2 implementation. Output `npm test` cho thấy số test bằng nhau cho mỗi implementation, tất cả pass. Mỗi implementation chạy ≥ 30 test.
  - **CRUD** cho từng entity (UserPlant, StageHistory, CareTask, JournalEntry, Photo, Settings):
    - create trả bản ghi đủ trường, có id/createdAt/updatedAt.
    - getById trả đúng bản ghi, id không tồn tại trả `null`.
    - update đổi đúng trường trong patch, giữ `id`/`createdAt`, `updatedAt` mới hơn (dùng đồng hồ tiêm vào).
    - update id không tồn tại thì lỗi `NOT_FOUND`.
    - delete xong thì getById trả `null`, delete lần 2 không lỗi.
    - Photo: không có update. Đọc lại thì `blob` và `thumbnail` có **cùng nội dung byte và `type`** như lúc ghi. `sizeBytes` đúng.
    - Settings: `get()` lần đầu trả mặc định. `update` rồi `get` trả giá trị mới.
  - **Bản sao:** sửa object trả về hoặc object đầu vào sau khi gọi không làm đổi dữ liệu đọc lại.
  - **Kiểm tra cấu trúc** (`VALIDATION`, không ghi gì), có ít nhất các ca:
    - `LocalDate` sai định dạng (`2026-1-5`)
    - ngày không có thật (`2026-02-30`)
    - enum lạ ở `status`/`origin`
    - chuỗi bắt buộc rỗng
    - CareTask `status: 'done'` mà `completedAt: null`
    - UserPlant `status: 'harvested'` mà `endedOn: null`
    - patch có `id` hoặc `plantId`
  - **Tham chiếu** (`MISSING_REFERENCE`, không ghi gì): CareTask/JournalEntry/StageHistory với `plantId` không tồn tại. JournalEntry có `photoIds` chứa id không tồn tại. UserPlant có `coverPhotoId` không tồn tại.
  - **`createMany`/`updateMany` nguyên tử:** lô có 1 phần tử sai thì không phần tử nào được ghi/đổi.
  - **Truy vấn việc theo khoảng ngày** (`listByDueDate`):
    - `from`, `to` đều bao gồm hai đầu.
    - Việc đúng ngày `from` và đúng ngày `to` có trong kết quả. Việc ngày `from - 1` và `to + 1` không có.
    - Khoảng qua ranh giới tháng và năm (vd `2026-12-30` đến `2027-01-02`) cho kết quả đúng.
    - Chỉ `to` (không `from`) trả mọi việc có hạn ≤ `to`. Chỉ `from` trả mọi việc có hạn ≥ `from`.
    - Lọc `status` và `plantIds` đúng, kết hợp được với khoảng ngày.
    - Thứ tự: `dueDate` tăng dần, rồi `createdAt`, rồi `id`.
    - `listByPlant` có lọc `status` đúng.
  - **Thứ tự danh sách** khác đúng mục 5.2 (`plants.list`, `stageHistory.listByPlant`, `journal.listByPlant` giảm dần theo `date`).
  - **Xoá cây theo R8**, dữ liệu mẫu gồm 2 cây A và B:
    - Mỗi cây có StageHistory, CareTask ở cả 4 trạng thái, JournalEntry có ảnh, ảnh đại diện.
    - Có 1 ảnh dùng chung giữa A và B. Có 1 ảnh mồ côi tạo trước, chưa ai tham chiếu.
    - Sau `plants.delete(A)`: không còn UserPlant, StageHistory, CareTask, JournalEntry nào của A.
    - Các ảnh chỉ A dùng đã bị xoá. Ảnh dùng chung còn. Toàn bộ dữ liệu của B (đếm số bản ghi, so sánh nội dung) giữ nguyên.
  - **Dọn ảnh ở mục 7.2:**
    - `journal.delete` và `journal.update` bỏ ảnh thì ảnh mồ côi bị xoá, ảnh còn tham chiếu nơi khác thì giữ.
    - `plants.update` đổi `coverPhotoId` xoá ảnh cũ nếu mồ côi.
    - `photos.delete` ảnh đang được tham chiếu thì lỗi `REFERENCED` và ảnh vẫn còn.
  - Review kiểm (đọc code): implementation IndexedDB thực hiện `plants.delete`, `createMany`, `updateMany`, dọn ảnh trong một transaction Dexie bao các bảng liên quan. Truy vấn theo `plantId`, `dueDate`, `photoIds` dùng index, không quét toàn bảng.

- [ ] **AC-T2-3:** Có lint rule hoặc test tự động đảm bảo không file UI/component/page nào import trực tiếp Dexie hoặc API IndexedDB.
  - Có đủ rule ở mục 9.1 trong `eslint.config.js`. `npm run lint` exit 0 trên code hiện tại.
  - Có unit test ở mục 9.3 và pass.
  - Kiểm tra ngược (QC làm tay rồi hoàn tác): thêm `import Dexie from 'dexie';` vào một file trong `src/pages/` thì `npm run lint` fail. Thêm `indexedDB.open('x')` vào một file trong `src/components/` thì `npm run lint` fail. Thêm `const m = await import('dexie')` vào một file trong `src/app/` thì `npm run lint` fail.
  - Tìm trong `src/` (ngoài thư mục implementation IndexedDB và file test tầng dữ liệu) không có chuỗi `from 'dexie'`, `import('dexie')`, `indexedDB`.

- [ ] **AC-T2-4:** Id là UUID chuỗi. Bản ghi có `createdAt`/`updatedAt`. Có `schemaVersion` và cơ chế migration. Có test migration N lên N+1 giữ nguyên dữ liệu.
  - **Id:** contract test với mỗi entity có id: id là chuỗi khớp regex UUID v4 ở mục 4.1. 1000 lần `create` cho 1000 id khác nhau. Có unit test cho đường dự phòng khi không có `crypto.randomUUID` (K3): vẫn ra UUID v4 hợp lệ.
  - **Thời gian:** `createdAt`/`updatedAt` là chuỗi bằng đúng `new Date(x).toISOString()`. Mới tạo thì `updatedAt === createdAt`. Sau update thì `updatedAt` > `createdAt` (đồng hồ tiêm vào).
  - **schemaVersion:** mở DB mới thì `getSchemaVersion()` trả `CURRENT_SCHEMA_VERSION` (= 1 ở T2), cả với in-memory. Có test danh sách migration liên tục (mục 6.6).
  - **Test migration N lên N+1** (fake-indexeddb, chuỗi migration riêng cho test gồm version 1 thật và một version 2 giả lập: thêm 1 trường có giá trị mặc định vào CareTask và thêm 1 index):
    - Tạo DB ở v1 và ghi dữ liệu đủ mọi entity (kể cả Photo có Blob, Settings).
    - Đóng DB, mở lại với chuỗi v2.
    - Kết quả: `getSchemaVersion()` = 2. Mọi bản ghi còn đủ, mọi trường cũ giữ nguyên giá trị (kể cả `id`, `createdAt`, `updatedAt`, nội dung Blob). Trường mới có giá trị mặc định. Truy vấn dùng index mới chạy đúng.
  - **Migration lỗi:** bước v2 giả lập throw thì mở DB lỗi `MIGRATION_FAILED`. Mở lại bằng chuỗi v1 thì version vẫn là 1 và dữ liệu giữ nguyên.
  - **DB mới hơn app:** DB ở v2 mở bằng app chuỗi v1 thì lỗi `SCHEMA_TOO_NEW`. Mở lại bằng chuỗi v2 thì dữ liệu còn nguyên.
  - **Tab khác nâng cấp:** đang mở kết nối v1 (A), mở kết nối v2 (B) thì B mở thành công (không bị treo) và `onVersionChange` của A được gọi.
  - Quy tắc migration (mục 6.2, 6.3) được ghi trong `src/data/repositories/README.md`.

- [ ] **AC-T2-5:** Dữ liệu còn nguyên sau khi tải lại trang và sau khi đóng/mở lại trình duyệt (e2e).
  - E2E trên bản build preview, qua hook `window.__PLANT_CARE_E2E__` (mục 10.2). Bộ dữ liệu mẫu tạo qua repository gồm:
    - 1 UserPlant có ảnh đại diện
    - 1 StageHistory
    - ≥ 2 CareTask khác trạng thái
    - 1 JournalEntry có 1 Photo (Blob vài KB)
    - Settings có `welcomeSeenAt`
  - **Tải lại trang:** ghi bộ dữ liệu mẫu, `page.reload()`, đọc lại qua hook. Mọi bản ghi giống hệt lúc ghi (so sánh sâu mọi trường). Blob có cùng kích thước và nội dung byte. `getSchemaVersion()` không đổi.
  - **Đóng/mở trình duyệt:** dùng persistent context (mục 10.2): ghi, đóng context, mở context mới cùng thư mục user data, vào app, đọc lại. Kết quả giống hệt như trên.
  - Không có lỗi JS chưa bắt trong console ở cả hai kịch bản.
  - Sau `npm run build` thường, `dist/` không chứa chuỗi `__PLANT_CARE_E2E__` (lệnh grep ở mục 10.3).

- [ ] **AC-T2-6:** App xin persistent storage nếu trình duyệt hỗ trợ. IndexedDB không dùng được thì hiện thông báo lỗi rõ ràng, không trắng trang.
  - **Unit test persistent storage** (tiêm `navigator.storage` giả), đủ các ca:
    - (a) không có `storage`/`persist`: không gọi gì, không lỗi, `getStoragePersistence()` trả `'unsupported'`
    - (b) `persisted()` trả `true`: không gọi `persist()`, trạng thái `'persisted'`
    - (c) `persisted()` trả `false`: gọi `persist()` đúng 1 lần
    - (d) `persist()` trả `false` hoặc reject: không lỗi, trạng thái `'not-persisted'`
  - **E2E persistent:** dùng `addInitScript` bọc `navigator.storage.persist` để đếm số lần gọi. Mở app thì `persist` được gọi đúng 1 lần nếu `persisted()` trả `false` (ép bằng init script), và 0 lần nếu `persisted()` trả `true`.
  - **E2E IndexedDB không dùng được** (`addInitScript`), mỗi ca là 1 test:
    - (a) xoá `window.indexedDB`
    - (b) `indexedDB.open` throw `SecurityError`
    - (c) request mở báo lỗi

    Mỗi ca: trong ≤ 5 giây thấy heading "Không thể lưu dữ liệu trên trình duyệt này" và nút "Thử lại". Trang không trắng, không có lỗi JS chưa bắt. Ở 360px không cuộn ngang. Không gọi `persist()`.
  - **Quá thời gian mở:** có test (unit với `openTimeoutMs` nhỏ, hoặc e2e) cho thấy request mở không bao giờ xong thì sau `openTimeoutMs` ra lỗi `STORAGE_UNAVAILABLE` và màn lỗi hiện.
  - **SCHEMA_TOO_NEW trên UI:** có test (component test hoặc e2e) cho thấy lỗi này hiện heading "Dữ liệu được tạo bởi phiên bản mới hơn".
  - Khi mở DB thành công, các route của T1 vẫn hiển thị như cũ (toàn bộ e2e T1 pass). Trong lúc mở DB có trạng thái đang tải, không trắng trang.

- [ ] **Chung:** `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build` đều exit 0 trên repo sạch sau `npm ci`, trong container của pipeline. `src/data/repositories/README.md` mô tả: cách lấy repository từ UI, danh sách entity, quy tắc migration, quy tắc dọn ảnh, tên DB cố định.

## 12. Yêu cầu phi chức năng

- **Hiệu năng:** truy vấn theo `plantId`, `dueDate`, `photoIds` dùng index (review kiểm). Không đặt ngưỡng ms cho unit test vì fake-indexeddb không phản ánh tốc độ thật. Ngưỡng < 1s cho trang "Hôm nay" được đo ở T6/T10.
- **Riêng tư (A5):** tầng dữ liệu không gửi gì ra mạng. Hook e2e không có trong bản build phát hành.
- **Độ bền:** không có đường nào trong code tự xoá DB hay xoá bảng khi gặp lỗi (kể cả lỗi migration, `SCHEMA_TOO_NEW`).
- **Ngôn ngữ:** mọi thông báo hiển thị cho người dùng bằng tiếng Việt. Message của `DataError` dùng cho log có thể là tiếng Anh.

## 13. Giả định / Rủi ro

Giả định:
- Thêm trường `CareTask.stageKey` (ngoài danh sách 7.2) là cần cho R3/R4, không trái plan. Các trường tên tiếng Anh ở mục 4.2 là quyết định đặt tên, không đổi nghĩa 7.2.
- `location` lưu chuỗi tự do hoặc null. Nếu T5 chọn danh sách cố định thì vẫn lưu dạng chuỗi, không cần migration.
- T6/T7/T8 có thể cần thêm trường (vd thời điểm tắt banner nhắc sao lưu ở AC-T8-7). Khi đó tăng `schemaVersion` và thêm migration theo mục 6. Đây chính là cơ chế T2 cung cấp.
- Màn lỗi chặn toàn bộ app (K9) là lựa chọn UX đơn giản nhất. Nếu người dùng muốn vẫn xem được thư viện khi không lưu được dữ liệu thì làm ở task sau.

Rủi ro:
- **fake-indexeddb và Blob:** structured clone `Blob` trong môi trường `jsdom` có thể lỗi (`DataCloneError`) vì `Blob` của jsdom khác `Blob` của Node. Đã yêu cầu test tầng dữ liệu chạy ở môi trường `node`. Nếu vẫn không lưu được Blob, develop phải báo lại thay vì bỏ ca test Photo. E2E Chromium (AC-T2-5) là lớp kiểm thứ hai cho Blob trên trình duyệt thật.
- **Độ bền khi đóng trình duyệt:** Chromium có thể ghi đĩa trễ (durability "relaxed"). Test e2e đóng context bình thường (không kill process) nên dữ liệu đã commit phải còn. Nếu test chập chờn, xử lý gốc rễ (chờ transaction hoàn tất trước khi đóng), không thêm retry hay sleep để che lỗi.
- **Xung đột với T3a chạy song song:** cả hai có thể sửa `package.json`, `package-lock.json`, `eslint.config.js`, `vite.config.ts`. Orchestrator cần merge tuần tự và chạy lại toàn bộ lệnh ở mục 10.3 sau khi merge.
- **Thay đổi cấu hình T1:** T2 sửa `playwright.config.ts` (biến `VITE_E2E_HOOKS` cho `webServer`), `vite.config.ts` (môi trường test cho tầng dữ liệu) và điểm vào app (chờ mở DB). Toàn bộ test T1 phải vẫn pass.
- **Safari/iOS:** persistent storage có thể không được cấp. Dữ liệu vẫn có nguy cơ bị xoá sau 7 ngày không dùng nếu chưa cài PWA (đã ghi ở mục 13 plan gốc). T2 chỉ giảm thiểu, không loại bỏ được rủi ro này.
- **Tên DB `vuon-nha` (K8)** là hợp đồng vĩnh viễn. Đổi tên ở bất kỳ task nào là mất dữ liệu người dùng. Review các task sau cần kiểm.
