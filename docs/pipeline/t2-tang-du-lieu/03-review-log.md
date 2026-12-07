# Review log - T2 Tầng dữ liệu cục bộ & repository

## Vòng 1 (2026-12-07)

- Branch: `feature/t2-tang-du-lieu`, HEAD được review: `6af0116` (so với `main`)
- Môi trường: worktree riêng `/tmp/review-t2-r1` (detached tại `6af0116`), Node v22.23.5, Playwright 1.63 Chromium, cổng 4173 trống trước khi chạy e2e.
- Ghi chú: orchestrator yêu cầu tên file `03-review-log.md` (thay cho mẫu `03-review-vong-<N>.md`), các vòng sau ghi tiếp vào file này.

### 1. Kết quả chạy lệnh (chạy thật, đúng thứ tự)

| Lệnh | Kết quả |
| --- | --- |
| `npm ci` | exit 0, 0 vulnerabilities |
| `npm run lint` | exit 0 (`eslint . --max-warnings=0`) |
| `npm run format:check` | exit 0 ("All matched files use Prettier code style!") |
| `npm run typecheck` | exit 0 |
| `npm test` | exit 0. 14 file, 230 test pass. Contract: 51 test `in-memory`, 51 test `indexeddb` (đếm từ output verbose, cùng 13 nhóm, cùng số ca mỗi nhóm) |
| `npm run test:e2e` | exit 0. 95 passed, 4 skipped (1.1 phút). Skip là cố ý: test đóng/mở trình duyệt chỉ chạy `desktop-1024`, test timeout 10 giây chỉ chạy `mobile-360` |
| e2e T1 (`layout.spec.ts`, `routing.spec.ts`) | Tất cả pass ở cả 3 project. Hai file này không bị sửa trong branch |
| grep hook trong `dist/` ngay sau e2e | Có (`dist/assets/index-*.js`): xác nhận bản e2e có hook |
| `npm run build` (sau e2e) | exit 0. JS 404.99 kB (gzip 128.44 kB) |
| `grep -rl "__PLANT_CARE_E2E__" dist/` | không có file nào, exit=1 |
| grep `from 'dexie'` / `import('dexie')` / `indexedDB` trong `src/` (trừ `indexeddb/` và `*.test.*`) | không có kết quả, exit=1 |
| Kiểm tra ngược AC-T2-3 qua `eslint --stdin --stdin-filename` (không sửa file) | `import Dexie` ở `src/pages/TodayPage.tsx`: exit 1. `indexedDB.open('x')` ở `src/components/PagePlaceholder.tsx`: exit 1 (`no-restricted-globals`). `await import('dexie')` ở `src/app/nav-items.ts`: exit 1 (`no-restricted-syntax`) |
| Test tạm (không commit, đã xoá) tiêm lỗi giữa `plants.delete` trên IndexedDB | 3/3 pass, xem mục 3 điểm (5) |

### 2. Checklist tiêu chí nghiệm thu

| AC | Kết quả | Dẫn chứng |
| --- | --- | --- |
| AC-T2-1 | Pass | `src/data/repositories/types.ts` đủ 6 repository + `getSchemaVersion`/`close`, mọi phương thức trả `Promise`. `createRepositories()` trả `DataRepositories` cho cả hai engine (typecheck pass). `openIndexedDbRepositories` dùng Dexie, `createInMemoryRepositories` không dùng IndexedDB. `src/main.tsx` dùng IndexedDB. `package.json`: `dexie` 4.4.7 (dependencies), `fake-indexeddb` 6.2.9 (devDependencies), ghim chính xác, có trong lock |
| AC-T2-2 | Pass | 51 ca mỗi implementation, đủ CRUD 6 entity, bản sao, 8 ca VALIDATION, 3 ca MISSING_REFERENCE, createMany/updateMany nguyên tử, 6 ca `listByDueDate`, thứ tự, R8 với A/B + ảnh dùng chung + ảnh mồ côi, 5 ca dọn ảnh. Đọc code: `plants.delete`, `createMany`, `updateMany`, dọn ảnh mỗi thao tác là một `db.transaction('rw', [...])` (`openIndexedDbRepositories.ts:85-103`, `createRepositories.ts:202-220, 283-343, 415-444`). Truy vấn `plantId`, `dueDate`, `photoIds` (multiEntry), `coverPhotoId` dùng `where(index)` (`openIndexedDbRepositories.ts:59-78`, `schema.ts:50-53`) |
| AC-T2-3 | Pass | `eslint.config.js` đủ rule mục 9.1. `lint-boundary.test.ts` 72 ca pass. Kiểm tra ngược và grep ở mục 1 |
| AC-T2-4 | Pass | `ids.test.ts` (đường dự phòng không có `randomUUID`), contract (regex UUID v4, 1000 id, ISO, `updatedAt`), `schema.test.ts` (chuỗi liên tục), `migration.test.ts` 6 ca (v1->v2 giữ dữ liệu + Blob + trường mới + index mới, migration lỗi, SCHEMA_TOO_NEW, DB v2 bỏ index không bị vá, tab khác nâng cấp). Quy tắc migration có trong `src/data/repositories/README.md` |
| AC-T2-5 | Pass | `tests/e2e/data-persistence.spec.ts`: tải lại trang (3 viewport) và persistent context (desktop-1024), so sánh sâu, Blob cùng byte, console sạch. `dist/` build thường không có hook |
| AC-T2-6 | Pass | `storage-persistence.test.ts` (a)-(d). `persistent-storage.spec.ts` (1 lần / 0 lần). `storage-errors.spec.ts` (a)(b)(c), timeout 10 giây, SCHEMA_TOO_NEW, không cuộn ngang, không gọi `persist()`. Unit timeout `openTimeoutMs` nhỏ trong `open-errors.test.ts`. Component test `AppRoot.test.tsx`. E2E T1 pass |
| Chung | Pass | 6 lệnh exit 0 trên worktree sạch sau `npm ci`. README tầng dữ liệu có cách lấy repository, entity, migration, dọn ảnh, tên DB cố định |
| Tên DB `vuon-nha` (K8) | Pass | `schema.ts:12` `DB_NAME = 'vuon-nha'`, mặc định ở `openIndexedDbRepositories.ts:171`, `main.tsx` không truyền `dbName`. Test `open-errors.test.ts:61` kiểm `factory.databases()` chỉ có `vuon-nha`. Chuỗi `vuon-nha` có trong bundle `dist/` |

### 3. Các điểm develop đề nghị review

**(1) Bọc IDBFactory (`guardFactory`, `openIndexedDbRepositories.ts:124-140`) - Đúng, chấp nhận.**
Đã đọc mã Dexie 4.4.7 (`node_modules/dexie/dist/dexie.mjs:4521-4600`): khi gặp `VersionError`, Dexie đặt `nativeVerToOpen = 0` rồi gọi lại `indexedDB.open(dbName)` không kèm version. Nếu mở được và schema khác khai báo, Dexie vào `schemaPatchMode`, mở lại với `idbdb.version + 1` và tự thêm bảng/index. Vậy rủi ro develop nêu là có thật, và lần mở không kèm version chỉ xảy ra ở nhánh này (app luôn khai báo version, không dùng `autoSchema`). Proxy chặn đúng chỗ, ném lỗi bên trong executor của `DexiePromise` nên thành Promise reject, không phải throw đồng bộ ra ngoài. Các phương thức khác (`databases`, `cmp`, `deleteDatabase`) được `bind` về factory thật nên chạy đúng trên Chromium (e2e SCHEMA_TOO_NEW xác nhận version vẫn 20). Có thêm lớp kiểm thứ hai: đọc `meta.schemaVersion` > `latestVersion` thì cũng báo SCHEMA_TOO_NEW (`:251-254`).
Rủi ro còn lại (không chặn):
- Mất workaround `idbReady()` cho Safari 14.0. Plan gốc chỉ hỗ trợ Safari iOS 16+, nên không ảnh hưởng.
- Proxy phụ thuộc chi tiết nội bộ của Dexie (cách thử lại khi gặp `VersionError`). Dexie đã ghim 4.4.7. Test "DB v2 bỏ index: không vá lại" sẽ bắt được nếu nâng Dexie làm đổi hành vi này. Nên ghi chú điều đó trong README tầng dữ liệu khi nâng Dexie (gợi ý, không bắt buộc).

**(2) `DataError.name = 'RepositoryDataError'` - Đúng, chấp nhận.**
Dexie `mapError` (`dexie.mjs:440-448`) chuyển mọi lỗi có `name` nằm trong `exceptionMap` (gồm `DataError`, xem `idbDomErrorNames` dòng 353-356) thành lỗi Dexie. Đổi `name` tránh được việc này, `findDataError` lần theo `inner`/`cause` để phòng thêm. Hợp đồng (mục 5.4) phân biệt lỗi bằng `code`, không bằng `name`, nên không trái phân tích.

**(3) Phần thêm vào hợp đồng - Chấp nhận.** Option `IDBKeyRange` và các export thêm (`isLocalDate`, `isIsoDateTime`, `isUuid`, `createUuidGenerator`, `MIGRATIONS`, `migrateRecord`, `DB_NAME`, hằng enum) đều chỉ thêm, không đổi nghĩa phương thức có sẵn. Entry công khai không export Dexie hay `Table`.

**(4) Các lựa chọn nhỏ - Chấp nhận cả 7 điểm.** Đều hợp lý và nhất quán giữa hai implementation (logic viết một lần trong `createRepositories.ts`). Ghi nhận thêm: `settings.get()` khi chưa có bản ghi trả `createdAt` khác nhau mỗi lần gọi (lấy `now()`). Không trái phân tích, nhưng T8 cần biết khi xuất file sao lưu.

**(5) Tính nguyên tử của `plants.delete` trên IndexedDB - Đạt, không bắt buộc bổ sung test.**
Đọc code: toàn bộ R8 chạy trong một `db.transaction('rw', ['plants','stageHistory','careTasks','journal','photos'], ...)`. Callback chỉ `await` các thao tác Dexie gắn với `tx` qua `tx.table(...)` (`createDexieOps`), không có `await` nào ngoài IndexedDB (không timer, không fetch), nên transaction không tự commit giữa chừng. Callback ném lỗi thì Dexie abort transaction. Có thêm một ràng buộc ở `engine.ts` ("Trong fn chỉ được await các thao tác của ops").
Đã kiểm bằng test tạm (đặt trong worktree review, chạy rồi xoá, không commit): tiêm lỗi vào `FDBObjectStore.prototype.delete` ở bảng `photos` (bước cuối, sau khi đã xoá careTasks/journal/stageHistory/plants), ở `plants` và ở `stageHistory`. Cả 3 ca: `plants.delete` reject, sau đó cây, 1 StageHistory, 2 CareTask, 1 JournalEntry, 2 ảnh đều còn nguyên. Gỡ lỗi tiêm thì xoá lại thành công.
AC-T2-2 ghi rõ phần transaction là "Review kiểm (đọc code)", nên không bắt buộc có test. Gợi ý develop thêm test này vào `open-errors.test.ts` hoặc một file riêng ở vòng sau nếu có (không chặn).

### 4. Ghi chú chất lượng khác (không chặn)

- `openIndexedDbRepositories.ts:228`: hết `openTimeoutMs` thì gọi `db.close()`. Nếu request mở gốc thành công muộn, Dexie vẫn gắn `onversionchange` cho kết nối đó. Khi tab khác nâng cấp, `onVersionChange` có thể được gọi và `AppRoot` đổi từ màn lỗi sang màn "Ứng dụng vừa được cập nhật". Ca hiếm, cả hai màn đều có nút tải lại.
- Migration dùng `toArray()` + `bulkPut()` cho bảng có transform (develop đã nêu). Khi có bước biến đổi `photos` thì nên đổi sang `modify()`.
- Dexie tự "vá" schema khi cùng version nhưng khai báo khác (ví dụ ai đó sửa bước v1 thay vì thêm v2). Khi đó Dexie chỉ `console.warn` và tăng native version. Quy tắc chỉ-thêm trong README là lớp bảo vệ duy nhất. Review các task sau cần kiểm `MIGRATIONS` không bị sửa bước cũ.
- Bảo mật/riêng tư: tầng dữ liệu không gọi mạng. Hook e2e bị loại khỏi build thường (`__E2E_HOOKS__` là hằng `false`, đã grep). Không có secret hardcode.

### 5. Kết luận

STATUS: APPROVED

Không có mục cần sửa. Các điểm ở mục 3 và 4 là gợi ý, develop có thể làm ở task sau.
