# `src/data/repositories/` - Tầng dữ liệu người dùng (T2)

Lưu dữ liệu người dùng (cây, lịch việc, nhật ký, ảnh, cài đặt) trên trình duyệt bằng IndexedDB (qua Dexie), sau một **interface repository** bất đồng bộ. Giai đoạn 2 (Supabase) chỉ cần viết thêm một implementation chạy qua cùng bộ contract test.

Phân tích chi tiết: `docs/pipeline/t2-tang-du-lieu/01-phan-tich.md`.

## Quy tắc bắt buộc

- **A1 - Chỉ qua repository:** UI (component, page, app) và logic nghiệp vụ chỉ import từ entry công khai **`src/data`** (`src/data/index.ts`). Không import file trong thư mục này trực tiếp.
- **Chỉ thư mục `indexeddb/`** (và file test của tầng dữ liệu) được import Dexie, `fake-indexeddb` hoặc dùng API IndexedDB của trình duyệt (biến toàn cục của IndexedDB, các lớp `IDB...`). ESLint báo lỗi nếu vi phạm (`eslint.config.js`, có unit test `src/data/lint-boundary.test.ts`).
- Entry công khai không export instance/class Dexie hay kiểu `Table` của Dexie.
- **Tên DB cố định: `vuon-nha` (K8). KHÔNG ĐƯỢC ĐỔI** ở bất kỳ task nào: đổi tên là mất toàn bộ dữ liệu người dùng.
- Không có đường nào tự xoá DB hay xoá bảng khi gặp lỗi (kể cả lỗi migration, DB mới hơn app).

## Cách lấy repository từ UI

App mở DB trong `src/app/AppRoot.tsx` trước khi render các trang (có màn "Đang tải dữ liệu..." và màn lỗi). Trong component/page:

```tsx
import { useRepositories, isDataError } from '../data';

function MyPlantsPage() {
  const { plants } = useRepositories();
  // const list = await plants.list({ status: ['active'] });
  // try { await plants.update(id, { name }); } catch (e) { if (isDataError(e, 'VALIDATION')) ... }
}
```

Test UI có thể bọc component bằng `<RepositoriesProvider repositories={createInMemoryRepositories()}>`.

## Cấu trúc

| File/thư mục                      | Nội dung                                                                                                                                             |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `types.ts`                        | Kiểu entity, kiểu đầu vào (`NewX`, `XPatch`) và interface repository (hợp đồng, chỉ được thêm)                                                       |
| `errors.ts`                       | `DataError` với `code` (bảng mã lỗi bên dưới)                                                                                                        |
| `validation.ts`                   | Kiểm tra cấu trúc dùng chung (kiểu, enum, `LocalDate`, ràng buộc liên trường)                                                                        |
| `schema.ts`                       | `DB_NAME`, `CURRENT_SCHEMA_VERSION`, chuỗi `MIGRATIONS`, `migrateRecord` (hàm thuần, không Dexie)                                                    |
| `engine.ts`                       | Interface lưu trữ tối thiểu (nội bộ) mà mỗi implementation phải viết                                                                                 |
| `createRepositories.ts`           | Logic repository dùng chung: kiểm tra, tham chiếu, R8, dọn ảnh, thứ tự danh sách                                                                     |
| `memory/`                         | Implementation in-memory (`createInMemoryRepositories`)                                                                                              |
| `indexeddb/`                      | Implementation IndexedDB qua Dexie (`openIndexedDbRepositories`). Nơi duy nhất được dùng Dexie                                                       |
| `contract/repositoryContract.ts`  | Bộ contract test chung, chạy cho cả 2 implementation (`*.contract.test.ts`)                                                                          |
| `contract/transactionContract.ts` | Contract test của T8: thao tác toàn kho, `transitionStage`, lỗi giữa transaction. Mỗi implementation có cách gây lỗi riêng (`*.transaction.test.ts`) |
| `../backup/backup-file.ts`        | Định dạng file sao lưu: viết, đọc, kiểm                                                                                                              |
| `../storage-persistence.ts`       | `requestPersistentStorage()`, `getStoragePersistence()`, `getStorageUsage()`                                                                         |

Logic nằm ở `createRepositories.ts` nên hai implementation hành xử giống hệt nhau. Implementation chỉ cung cấp thao tác đọc/ghi theo bảng, theo index và transaction.

## Entity

Mọi bản ghi có `id` (UUID v4 chữ thường), `createdAt`, `updatedAt` (chuỗi `toISOString()`), trừ Settings là bản ghi đơn (không có `id`). Ngày "chỉ ngày" là chuỗi `YYYY-MM-DD` (`LocalDate`). Trường tuỳ chọn luôn có mặt với giá trị `null`. Quan hệ qua id.

| Entity         | Trường chính                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `UserPlant`    | `speciesSlug`, `name`, `startDate`, `plantingMethod`, `location`, `coverPhotoId`, `currentStageKey`, `stageEnteredOn`, `status`, `endReason`, `endedOn` |
| `StageHistory` | `plantId`, `stageKey`, `enteredOn`, `exitedOn`                                                                                                          |
| `CareTask`     | `plantId`, `templateId`, `stageKey`, `type`, `title`, `dueDate`, `status`, `completedAt`, `origin`, `occurrenceDate`, `autoSkipped`                     |
| `JournalEntry` | `plantId`, `date`, `note`, `heightCm`, `photoIds`, `stageKey`                                                                                           |
| `Photo`        | `blob`, `thumbnail`, `mimeType`, `width`, `height`, `sizeBytes` (repository tự tính)                                                                    |
| `Settings`     | `welcomeSeenAt`, `lastBackupAt`                                                                                                                         |

Tên trường khớp đúng mục 4.2 của phân tích T2 (không có bảng đối chiếu tên). Thứ tự danh sách:

- `plants.list`: `createdAt` tăng dần, rồi `id`.
- `stageHistory.listByPlant`: `enteredOn` tăng dần, rồi `createdAt`, rồi `id`.
- Mọi danh sách `CareTask`: `dueDate` tăng dần, rồi `createdAt`, rồi `id`.
- `journal.listByPlant`: `date` giảm dần, rồi `createdAt` giảm dần, rồi `id` tăng dần.

## Lịch việc (T6)

- `occurrenceDate`: ngày gốc theo lịch, không đổi khi dời hạn (không cập nhật được qua `update`). `autoSkipped`: app tự bỏ qua theo R5.
- `careTasks.applyGenerated`: nơi **duy nhất** ghi việc do engine lịch sinh. Kiểm tra khoá chống trùng, cây còn trồng và đúng giai đoạn trong cùng transaction với thao tác ghi, nên chạy song song (nhiều tab) vẫn không trùng.
- `careTasks.updatePending`: chỉ đổi việc còn `pending` lúc ghi. Dùng cho Xong/Bỏ qua/Dời để không ghi đè thay đổi ở tab khác.
- `careTasks.restorePending`: hoàn tác, từ chối (trả `null`) khi cây đã thay đổi.

## Nhật ký và ảnh (T7)

UI ghi nhật ký qua dịch vụ `src/features/journal/`, dịch vụ chỉ dùng ba phương thức sau. Mỗi phương thức chạy trong **một transaction** và kiểm tra cây còn `active` trong chính transaction đó. Lỗi ở bất kỳ bước nào thì không có gì được ghi, nên không để lại ảnh mồ côi kể cả khi tab bị đóng giữa chừng.

- `journal.createWithPhotos`: tạo mục cùng các ảnh mới, `photoIds` theo thứ tự `newPhotos`.
- `journal.updateWithPhotos`: ảnh giữ lại (`keepPhotoIds`) đứng trước, ảnh mới đứng sau, ảnh bị bỏ mà không còn ai tham chiếu thì bị xoá. Id giữ lại không còn trong mục (tab khác vừa bỏ) thì bỏ qua, trừ khi vì thế mục không còn ghi chú lẫn ảnh: lỗi `PHOTOS_GONE`, không ghi gì.
- `journal.deleteIfPlantActive`: xoá mục và ảnh chỉ mục đó dùng.

Ảnh phải được giải mã và thu nhỏ xong **trước** khi gọi (transaction IndexedDB tự đóng khi chờ việc khác). Các giới hạn của form (2000 ký tự, 0-1000 cm, 5 ảnh, ngày) nằm ở `src/domain/journal-entry.ts`, tầng này chỉ kiểm cấu trúc.

## Chuyển giai đoạn (T8)

`plants.transitionStage` làm mọi việc trong **một transaction**: đọc lại cây, kiểm cây còn `active` và còn ở đúng giai đoạn nơi gọi đã thấy (khác thì lỗi `STAGE_CHANGED`, không ghi gì), đóng **mọi** dòng StageHistory đang mở, thêm dòng mới, đổi việc pending của giai đoạn cũ, cập nhật cây. Hai tab bấm cùng lúc thì đúng một bên thành công. UI gọi qua `src/features/my-plants/plant-service.ts`.

## Sao lưu, khôi phục, xoá toàn bộ (T8)

`repos.backup`, mỗi phương thức là **một transaction** trên mọi bảng dữ liệu:

- `readAll()`: toàn bộ kho tại một thời điểm. `counts()`: số cây, mục nhật ký, ảnh.
- `replaceAll(snapshot)`: xoá hết rồi ghi, giữ nguyên `id`, `createdAt`, `updatedAt`. Kiểm lại toàn bộ đầu vào trước khi ghi, không tin nơi gọi. Lỗi ở bất kỳ bước nào thì dữ liệu cũ còn nguyên.
- `clearAll()`: xoá mọi bản ghi, giữ DB và `meta`. Không xoá DB.

Sau khi thay hoặc xoá kho, giao diện (kể cả tab khác) phải dựng lại: dùng `src/features/backup/`, không gọi thẳng từ trang.

File sao lưu (`../backup/backup-file.ts`) là JSON `{ app: "vuon-nha", schemaVersion, exportedAt, data }`. `data` có đủ 6 bảng, ảnh là `{ type, base64 }`. File cũ hơn được `migrateRecord` từng bản ghi rồi kiểm bằng cùng `validation.ts`. File là dữ liệu không tin cậy: key lạ, id trùng, tham chiếu tới cây không có, MIME ngoài JPEG/PNG/WebP đều bị từ chối. Chỉ ảnh thiếu là được chấp nhận.

## Mã lỗi (`DataError.code`)

| code                  | Khi nào                                                                                             |
| --------------------- | --------------------------------------------------------------------------------------------------- |
| `NOT_FOUND`           | Cập nhật bản ghi không tồn tại (xoá bản ghi không tồn tại thì không lỗi)                            |
| `VALIDATION`          | Dữ liệu sai cấu trúc, patch chứa `id`/`createdAt`/`updatedAt`/`plantId` hoặc key lạ                 |
| `MISSING_REFERENCE`   | `plantId`, `coverPhotoId`, `photoIds` trỏ tới bản ghi không tồn tại                                 |
| `REFERENCED`          | Xoá Photo đang được tham chiếu                                                                      |
| `PLANT_NOT_ACTIVE`    | Ghi/sửa/xoá mục nhật ký (các phương thức T7) khi cây đã kết thúc                                    |
| `STAGE_CHANGED`       | `plants.transitionStage`: cây không còn ở giai đoạn nơi gọi đã thấy                                 |
| `PHOTOS_GONE`         | `journal.updateWithPhotos`: ảnh cần giữ đã bị bỏ ở nơi khác và mục sẽ thành trống                   |
| `QUOTA_EXCEEDED`      | Trình duyệt báo hết dung lượng                                                                      |
| `STORAGE_UNAVAILABLE` | Không mở được IndexedDB (không có, bị chặn, lỗi khi mở, quá 10 giây), hoặc thao tác sau khi đã đóng |
| `SCHEMA_TOO_NEW`      | DB trên máy có version cao hơn app                                                                  |
| `MIGRATION_FAILED`    | Migration lỗi khi mở DB (DB giữ nguyên version và dữ liệu cũ)                                       |

## Xoá cây và dọn ảnh

- `plants.delete(id)` (R8), trong **một transaction**: xoá mọi CareTask, JournalEntry, StageHistory của cây, chính cây, và các Photo từng được cây (`coverPhotoId`) hoặc các mục nhật ký vừa xoá tham chiếu mà **sau khi xoá không còn** UserPlant/JournalEntry nào khác tham chiếu. Lỗi ở bất kỳ bước nào thì không xoá gì.
- Photo mất tham chiếu cuối cùng do `plants.update` (đổi/bỏ `coverPhotoId`), `journal.update` (bỏ id khỏi `photoIds`), `journal.delete` bị xoá trong cùng transaction.
- Photo vừa tạo bằng `photos.create` mà chưa ai tham chiếu **không** bị xoá tự động. Ảnh nhật ký vì vậy không tạo bằng cách này, xem mục Nhật ký.
- `photos.delete` ảnh còn được tham chiếu thì lỗi `REFERENCED`. Ảnh bất biến: không có `update`, đổi ảnh = tạo ảnh mới.

## schemaVersion và migration

- `CURRENT_SCHEMA_VERSION` (`schema.ts`) là **một con số duy nhất** cho: version của DB, `Meta.schemaVersion` (đọc bằng `getSchemaVersion()`), và `schemaVersion` của file sao lưu. Bắt đầu bằng 1 ở T2, là 2 từ T6 (CareTask thêm `occurrenceDate`, `autoSkipped`).
- **Quy tắc tăng version:** MỌI thay đổi với dữ liệu đã lưu (thêm/bớt/đổi tên/đổi kiểu/đổi nghĩa trường, thêm/bớt bảng hoặc index) phải tăng `CURRENT_SCHEMA_VERSION` **đúng 1** và **thêm** một bước vào cuối `MIGRATIONS`. Không có ngoại lệ "chỉ thêm trường tuỳ chọn".
- **Danh sách chỉ-thêm:** mỗi bước gồm `version` đích, `stores` (khai báo bảng/index ở version đó, cú pháp Dexie, chỉ cần ghi bảng thay đổi) và `transforms` (hàm biến đổi bản ghi từ version trước, theo bảng). Hàm biến đổi là **hàm thuần trên object bản ghi** vì được dùng lại (`migrateRecord`) khi nhập file sao lưu cũ. Đã phát hành thì **không sửa, không xoá** bước cũ.
- Khi thêm trường cho entity: cập nhật kiểu ở `types.ts`, quy tắc kiểm tra ở `validation.ts`, thêm bước migration điền giá trị mặc định cho bản ghi cũ, và thêm ca vào contract test.
- Khi mở DB:
  - Chưa có DB: tạo ở version mới nhất, ghi Meta.
  - DB cũ hơn: chạy lần lượt mọi bước còn thiếu trong **một** transaction nâng cấp (cùng cập nhật Meta). Một bước lỗi thì huỷ cả nâng cấp, lỗi `MIGRATION_FAILED`.
  - DB mới hơn app: lỗi `SCHEMA_TOO_NEW`, không xoá hay sửa gì.
  - Tab khác nâng cấp: kết nối ở tab cũ tự đóng và gọi `onVersionChange`, app hiện "Ứng dụng vừa được cập nhật. Hãy tải lại trang."
- Ghi chú kỹ thuật: Dexie lưu version gốc của IndexedDB = version × 10 (version 1 là 10). Có test kiểm tra chuỗi migration liên tục (`schema.test.ts`) và test v1 lên v2 (`indexeddb/migration.test.ts`).

## Persistent storage

Sau khi mở DB thành công, app gọi `requestPersistentStorage()` một lần mỗi lần tải app (không chặn hiển thị, nuốt mọi lỗi). Trang Cài đặt đọc trạng thái bằng `getStoragePersistence()` (`'persisted' | 'not-persisted' | 'unsupported'`).

## Kiểm thử

- Test tầng dữ liệu (`src/data/**/*.test.ts`) chạy ở môi trường Vitest `node` (project `data` trong `vite.config.ts`) để `Blob` lưu được qua `fake-indexeddb`. Test UI chạy `jsdom` (project `ui`).
- E2E (`tests/e2e/`) đọc/ghi qua hook `window.__PLANT_CARE_E2E__`, chỉ có ở bản build e2e (`VITE_E2E_HOOKS=true`, đặt trong `playwright.config.ts`). Bản build thường không chứa hook.
