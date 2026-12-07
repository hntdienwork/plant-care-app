# Develop log - T2 Tầng dữ liệu cục bộ & repository

## Vòng 1 (2026-12-07)

- Branch: `feature/t2-tang-du-lieu` (tạo từ `main` sau khi T1 đã merge)
- Phân tích: `docs/pipeline/t2-tang-du-lieu/01-phan-tich.md` (đã commit vào branch ở commit đầu tiên)

### Commit

| Commit    | Nội dung                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------ |
| `d2c7f2a` | docs: thêm file phân tích T2                                                                                 |
| `de03d74` | chore: thêm `dexie` 4.4.7 (dependencies) và `fake-indexeddb` 6.2.9 (devDependencies), ghim chính xác, cập nhật `package-lock.json` |
| `31dafa9` | feat: interface repository, implementation IndexedDB (Dexie) và in-memory, persistent storage, entry công khai |
| `db5c17e` | test: contract test chung, migration, lỗi mở DB, persistent storage; Vitest chia project `data`/`ui`        |
| `fc0b629` | feat: rule ESLint cấm Dexie/IndexedDB ngoài tầng dữ liệu (AC-T2-3) kèm unit test                             |
| `5fdf315` | feat: AppRoot (mở DB trước khi render, màn đang tải/lỗi), xin persistent storage, hook e2e                   |
| `8dfd357` | test: e2e độ bền dữ liệu, màn lỗi IndexedDB, persistent storage                                              |
| `4e0c632` | docs: README tầng dữ liệu và README gốc                                                                      |
| `66f89b1` | test: sửa race `document.title` trong test AppRoot (dùng `waitFor`)                                          |

### File thêm / sửa

**Thêm - tầng dữ liệu (`src/data/`)**

- `index.ts` - entry công khai duy nhất cho UI. Export kiểu, `DataError`, `createInMemoryRepositories`, `openIndexedDbRepositories`, `CURRENT_SCHEMA_VERSION`, `MIGRATIONS`, `migrateRecord`, `requestPersistentStorage`, `getStoragePersistence`, `RepositoriesProvider`, `useRepositories`. Không export instance/class Dexie hay kiểu `Table`.
- `repositories/types.ts` - entity (mục 4.2), kiểu đầu vào (mục 5.1), interface repository (mục 5.2). Tên trường đúng như phân tích, không cần bảng đối chiếu.
- `repositories/errors.ts` - `DataError` (`code` theo mục 5.4), `isDataError`, `toStorageDataError` (ánh xạ `QuotaExceededError` kể cả bị bọc -> `QUOTA_EXCEEDED`).
- `repositories/ids.ts` - bộ tạo UUID v4: `crypto.randomUUID()` nếu có, nếu không thì tự tạo từ `getRandomValues()` (K3).
- `repositories/validation.ts` - kiểm tra cấu trúc dùng chung: kiểu, enum, `LocalDate` (định dạng + ngày có thật), `IsoDateTime`, UUID, ràng buộc liên trường, key lạ/key bất biến trong input và patch.
- `repositories/schema.ts` - `DB_NAME = 'vuon-nha'`, `CURRENT_SCHEMA_VERSION = 1`, `MIGRATIONS` (chỉ-thêm), `assertMigrationChain`, `migrateRecord` (hàm thuần, không phụ thuộc Dexie, cho T8).
- `repositories/engine.ts` - interface lưu trữ tối thiểu (nội bộ): get/put/delete, truy vấn theo index, khoảng `dueDate`, transaction đọc/ghi.
- `repositories/createRepositories.ts` - **toàn bộ logic repository viết một lần** trên engine: kiểm tra cấu trúc, tham chiếu, `NOT_FOUND`, R8, dọn ảnh mồ côi, thứ tự danh sách, sao chép bản ghi. Nhờ vậy hai implementation hành xử giống hệt nhau.
- `repositories/memory/createInMemoryRepositories.ts` - engine in-memory: thao tác chạy tuần tự, transaction ghi có rollback.
- `repositories/indexeddb/openIndexedDbRepositories.ts` - engine Dexie + `openIndexedDbRepositories` (mở DB, migration, timeout, `onVersionChange`, chặn DB mới hơn app). Mỗi thao tác repository chạy trong **một** `db.transaction(...)` bao các bảng liên quan; truy vấn theo `plantId`, `dueDate`, `photoIds` (multiEntry), `coverPhotoId` dùng `where(index)`.
- `repositories/contract/repositoryContract.ts` - bộ contract test chung (hàm nhận factory).
- `storage-persistence.ts` - `requestPersistentStorage(storage?)`, `getStoragePersistence(storage?)`, tiêm được `navigator.storage` giả.
- `repositories-context.ts`, `RepositoriesProvider.tsx` - context + hook `useRepositories()`.
- Test: `repositories/memory/inMemory.contract.test.ts`, `repositories/indexeddb/indexedDb.contract.test.ts`, `repositories/indexeddb/migration.test.ts`, `repositories/indexeddb/open-errors.test.ts`, `repositories/schema.test.ts`, `repositories/ids.test.ts`, `repositories/errors.test.ts`, `storage-persistence.test.ts`, `lint-boundary.test.ts`.

**Thêm - app**

- `src/app/AppRoot.tsx` - mở dữ liệu trước khi render router: "Đang tải dữ liệu..." -> trang, hoặc màn lỗi thay cho toàn bộ app (K9), hoặc màn "Ứng dụng vừa được cập nhật" khi tab khác nâng cấp DB.
- `src/app/BootScreens.tsx` - `LoadingScreen`, `StorageErrorScreen` (3 heading cố định ở mục 8.2, nút "Thử lại" tải lại trang), `VersionChangedScreen`.
- `src/app/e2e-hook.ts` - gắn `window.__PLANT_CARE_E2E__` khi `__E2E_HOOKS__` là true.
- `src/app/AppRoot.test.tsx` - component test (jsdom).
- `src/env.d.ts` - khai báo hằng `__E2E_HOOKS__`.
- `tests/e2e/data-helpers.ts`, `tests/e2e/data-persistence.spec.ts`, `tests/e2e/storage-errors.spec.ts`, `tests/e2e/persistent-storage.spec.ts`.

**Sửa**

- `src/main.tsx` - bọc router bằng `AppRoot`, mở `openIndexedDbRepositories()` (DB `vuon-nha`), sau khi mở thành công gọi `requestPersistentStorage()` một lần và `installE2eHook`.
- `eslint.config.js` - rule AC-T2-3 (mục 9.1): `no-restricted-imports` (dexie, dexie/\*, fake-indexeddb, fake-indexeddb/\*, kể cả `export ... from`, và thư mục `repositories/indexeddb` từ ngoài `src/data/`), `no-restricted-syntax` (import động, kể cả template literal), `no-restricted-globals` (`indexedDB`, `IDBFactory`, `IDBDatabase`, `IDBKeyRange`, `IDBTransaction`, `IDBObjectStore`, `IDBRequest`, `IDBIndex`, `IDBCursor` và vài lớp IDB khác), `no-restricted-properties` (`window/globalThis/self.indexedDB`). Áp cho mọi file `src/**` trừ `src/data/repositories/indexeddb/**` và `src/data/**/*.test.{ts,tsx}`.
- `vite.config.ts` - `define: { __E2E_HOOKS__ }` theo `VITE_E2E_HOOKS`; Vitest chia 2 project: `data` (node, `src/data/**/*.test.ts`) và `ui` (jsdom, phần còn lại).
- `playwright.config.ts` - `webServer.env: { VITE_E2E_HOOKS: 'true' }`.
- `package.json`, `package-lock.json` - 2 dependency mới, ghim chính xác.
- `README.md`, `src/data/repositories/README.md`.

### Rủi ro "fake-indexeddb và Blob" - kết quả

**Không gặp lỗi.** Đã thử trước khi viết code: Dexie 4.4.7 + fake-indexeddb 6.2.9 trên Node 22 ghi và đọc lại `Blob` đúng (`instanceof Blob`, đúng `type`, đúng byte). Node 22 có `Blob` và `structuredClone` hỗ trợ Blob, nên chỉ cần chạy test tầng dữ liệu ở môi trường `node` như phân tích yêu cầu (project `data` trong `vite.config.ts`). Không cần cách lách nào, **không bỏ ca test Photo**:

- Contract test Photo (cả 2 implementation): đọc lại `blob`/`thumbnail` so sánh **từng byte** và `type`, kiểm `sizeBytes = blob.size + thumbnail.size`.
- Test migration v1 -> v2 so sánh nội dung byte Blob trước/sau nâng cấp.
- E2E Chromium thật (lớp kiểm thứ hai): Blob 6000 + 900 byte, so sánh byte sau tải lại trang và sau đóng/mở lại trình duyệt.

### Lệnh đã chạy (lần cuối, theo đúng thứ tự)

| Lệnh                                                     | Kết quả                                                                                     |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `npm ci`                                                 | exit 0, 0 vulnerabilities                                                                   |
| `npm run lint`                                           | exit 0                                                                                      |
| `npm run format:check`                                   | exit 0 ("All matched files use Prettier code style!")                                       |
| `npm run typecheck`                                      | exit 0                                                                                      |
| `npm test`                                               | exit 0 - 14 file, **230 test pass**. Contract: **51 test `in-memory`, 51 test `indexeddb`**, tất cả pass. Chạy lại 3 lần đều pass |
| `npm run test:e2e`                                       | exit 0 - **95 pass, 4 skipped** (1.1 phút). Gồm toàn bộ e2e T1                              |
| `npm run build` (chạy SAU e2e)                           | exit 0                                                                                      |
| `grep -rl "__PLANT_CARE_E2E__" dist/ ; echo "exit=$?"`   | không có file nào, `exit=1`. (Ngay trước đó, bản build của e2e có chứa hook: đã kiểm)       |
| `grep -rnE "from 'dexie'\|import\('dexie'\)\|indexedDB" src` (trừ `indexeddb/` và file `*.test.*`) | không có kết quả (exit 1)                                                                   |

4 test e2e skipped là **cố ý**: test đóng/mở lại trình duyệt chỉ chạy ở `desktop-1024`, test quá thời gian mở DB (chờ 10 giây) chỉ chạy ở `mobile-360` (phân tích cho phép chạy 1 viewport).

Kiểm tra ngược AC-T2-3 (đã làm tay rồi hoàn tác, `git status` sạch): thêm `import Dexie from 'dexie'` vào `src/pages/TodayPage.tsx`, `indexedDB.open('x')` vào `src/components/PagePlaceholder.tsx`, `const m = await import('dexie')` vào `src/app/nav-items.ts` -> ESLint đều báo error.

### Đối chiếu tiêu chí nghiệm thu

- **AC-T2-1:** interface đủ 6 repository + `getSchemaVersion`/`close`, mọi phương thức trả Promise; cả hai implementation trả về kiểu `DataRepositories` (typecheck). App thật dùng IndexedDB (`main.tsx`). Chỉ thêm `dexie` và `fake-indexeddb`, ghim chính xác.
- **AC-T2-2:** contract test 51 ca mỗi implementation: CRUD 6 entity, bản sao, VALIDATION (đủ các ca liệt kê), MISSING_REFERENCE, createMany/updateMany nguyên tử, `listByDueDate` (bao gồm 2 đầu, from-1/to+1, qua tháng/năm, chỉ from/chỉ to, lọc status/plantIds, thứ tự), thứ tự các danh sách khác, R8 với 2 cây A/B + ảnh dùng chung + ảnh mồ côi, dọn ảnh (journal.delete, journal.update, plants.update, REFERENCED).
- **AC-T2-3:** rule ESLint + `lint-boundary.test.ts` (72 ca: mỗi mẫu vi phạm với `src/pages/X.tsx`, `src/components/X.tsx`, `src/app/X.ts`; thư mục `indexeddb/` được phép import Dexie).
- **AC-T2-4:** UUID v4 (regex, 1000 id khác nhau, đường dự phòng không có `randomUUID`), `createdAt`/`updatedAt` ISO, `getSchemaVersion() = 1` cả 2 implementation, test chuỗi migration liên tục, test v1 -> v2 (trường mới mặc định, index mới truy vấn được, Blob giữ nguyên), migration lỗi, DB mới hơn app, tab khác nâng cấp.
- **AC-T2-5:** e2e tải lại trang và đóng/mở lại trình duyệt (`chromium.launchPersistentContext` cùng thư mục user data): so sánh sâu mọi bản ghi, Blob cùng byte, `schemaVersion` không đổi, console sạch. `dist/` build thường không có hook.
- **AC-T2-6:** unit test persistent (a)-(d); e2e đếm `persist()` (1 lần khi `persisted()` = false, 0 lần khi = true); e2e (a) xoá `window.indexedDB`, (b) `open` throw `SecurityError`, (c) request mở báo lỗi: heading + nút "Thử lại" trong 5 giây, không trắng trang, không lỗi JS chưa bắt, không cuộn ngang (cả 360px), không gọi `persist()`; quá thời gian mở: unit (`openTimeoutMs` 80ms) + e2e (10 giây mặc định); `SCHEMA_TOO_NEW` trên UI: component test + e2e. Toàn bộ e2e T1 pass.

### Điểm cần review chú ý

1. **Dexie 4 tự mở lại DB mới hơn app.** Khi gặp `VersionError`, Dexie 4 tự mở lại không kèm version và có thể tự "vá" schema (tăng version gốc), tức là **sửa DB của bản mới hơn**, trái mục 6.4. Cách xử lý: bọc `IDBFactory` bằng `Proxy` (`guardFactory`), chặn lần gọi `open(name)` không kèm version và báo `SCHEMA_TOO_NEW`. Có test chứng minh: DB v2 đã bỏ một index của v1, mở bằng app v1 -> `SCHEMA_TOO_NEW`, version gốc vẫn 2, index không bị thêm lại (đã thử bỏ guard thì test này fail). Hệ quả phụ: vì factory truyền cho Dexie không còn là `globalThis.indexedDB`, Dexie bỏ qua workaround `idbReady()` cho Safari 14.0 (lỗi treo lần mở đầu của bản Safari cũ). Trường hợp đó vẫn được timeout 10 giây bắt và hiện màn lỗi.
2. **Tên lỗi `RepositoryDataError`.** Class tên `DataError`, nhưng `error.name` đặt là `'RepositoryDataError'`: nếu để `'DataError'` (trùng tên DOMException của IndexedDB), Dexie bọc lại lỗi ném trong transaction thành lỗi Dexie. `toStorageDataError` cũng tự tìm `DataError` trong chuỗi `inner`/`cause` để phòng trường hợp bị bọc.
3. **Thêm vào hợp đồng (chỉ thêm, không đổi nghĩa):** option `IDBKeyRange` của `openIndexedDbRepositories` (fake-indexeddb cần truyền kèm). Entry công khai export thêm `isLocalDate`, `isIsoDateTime`, `isUuid`, `createUuidGenerator`, `MIGRATIONS`, `migrateRecord`, `DB_NAME`, hằng enum (`PLANT_STATUSES`...).
4. **Các lựa chọn nhỏ do develop tự quyết (phân tích để mở):**
   - `journal.listByPlant`: khi trùng `date` và `createdAt` thì `id` **tăng dần**.
   - `CareTask.templateId`/`stageKey`, `JournalEntry.stageKey`: nếu khác null thì phải là chuỗi không rỗng (theo K4).
   - `create` cũng từ chối key lạ hoặc `id`/`createdAt`/`updatedAt` trong đầu vào (`VALIDATION`), giống patch.
   - `updatedAt` mới không bao giờ nhỏ hơn giá trị cũ (phòng đồng hồ máy bị chỉnh lùi), để giữ `updatedAt >= createdAt`.
   - `settings.get()` khi chưa có bản ghi trả mặc định với `createdAt = updatedAt = now()`, không ghi xuống DB. Bản ghi chỉ được tạo ở `update` đầu tiên.
   - Sau `close()`, mọi thao tác lỗi `STORAGE_UNAVAILABLE` ở cả 2 implementation (có trong contract test).
   - Màn tab khác nâng cấp: heading "Ứng dụng vừa được cập nhật", nội dung đúng câu "Ứng dụng vừa được cập nhật. Hãy tải lại trang.", nút "Tải lại trang". Màn này cũng thay cho toàn bộ app vì kết nối DB đã đóng.
5. **Atomic R8 với IndexedDB:** `plants.delete` chạy trong một `db.transaction('rw', [plants, stageHistory, careTasks, journal, photos])`. Chưa có test tiêm lỗi giữa chừng transaction cho IndexedDB (in-memory có rollback riêng). Tính nguyên tử dựa vào transaction của Dexie/IndexedDB, review đọc code.
6. **Migration nạp cả bảng vào bộ nhớ:** hàm biến đổi chạy bằng `toArray()` + `bulkPut()` trên bảng có transform. Với bảng `photos` lớn có thể tốn bộ nhớ, nhưng hiện chưa có bước nào biến đổi ảnh. Nếu sau này cần, nên đổi sang `modify()` theo cursor.
7. **Timeout mở DB:** hết `openTimeoutMs` thì gọi `db.close()` để huỷ lần mở. Nếu request gốc vẫn thành công muộn, kết nối có thể còn mở tới khi trang đóng (handler `versionchange` vẫn tự đóng nếu tab khác cần nâng cấp).
8. **E2E (c) "request mở báo lỗi"** dùng object request giả (gọi `onerror` với `AbortError`), vì không có cách tự nhiên để request mở thật báo lỗi trong Chromium. Không dùng `UnknownError` vì Dexie có vòng thử lại riêng cho lỗi đó (kèm `console.warn`).
9. **E2E `SCHEMA_TOO_NEW`** tạo DB `vuon-nha` ở version gốc 20 bằng init script trước khi app mở (các request mở cùng tên được xử lý theo thứ tự).
10. Output `npm test` giờ có tiền tố project (`|data|`, `|ui|`) vì Vitest chia 2 project.
11. Bundle JS tăng lên khoảng 405 kB (gzip 128 kB) do thêm Dexie. Vite không cảnh báo.

STATUS: READY_FOR_REVIEW
