# QC log - t2-tang-du-lieu - vòng 1

- Commit kiểm: `41766e7` (main, Merge T2). Worktree sạch, `npm ci`, Node 22, Playwright 1.63 Chromium.
- Nguồn chân lý: `01-phan-tich.md` của T2 (mục 11), AC-T2-1..6 của plan.

## Lệnh chuẩn (toàn bộ exit 0)
| Lệnh | Kết quả |
|---|---|
| `npm run lint` | exit 0 |
| `npm run format:check` | exit 0 |
| `npm run typecheck` | exit 0 |
| `npm test` | 14 file, 230 test pass. Contract: in-memory 102, indexeddb 102 (bằng nhau, >= 30) |
| `npm run test:e2e` | 95 passed, 4 skipped (2 test cố ý chỉ chạy 1 project x 2 project còn lại: persistent-context ở desktop-1024, timeout 10s ở mobile-360). Cổng 4173 trống trước khi chạy. Toàn bộ e2e T1 (layout, routing) pass |
| `npm run build` rồi `grep -rl __PLANT_CARE_E2E__ dist/` | build ok, grep exit=1 (không thấy). Kiểm lại cả sau lần e2e cuối |

## QC độc lập (tests/e2e/qc-t2-independent.spec.ts, không dùng helper của develop): 7 passed
- Đóng/mở: Chromium persistent context ghi cây (ảnh đại diện), StageHistory, 2 CareTask, JournalEntry, 2 Photo Blob (5000 và 7000 byte), Settings. Reload, rồi đóng context và mở lại: snapshot JSON (gồm byte Blob, type, sizeBytes, schemaVersion) giống hệt, không có pageerror. PASS.
- IndexedDB không có / `open` throw SecurityError: heading h1 "Không thể lưu dữ liệu trên trình duyệt này" trong 5s, nút "Thử lại", `lang=vi`, không cuộn ngang, không lỗi console/pageerror. PASS.
- `open` treo vĩnh viễn: thấy "Đang tải dữ liệu..." rồi màn lỗi sau 9.5-13s (đo thực tế ~10s), có "Thử lại". PASS.
- DB version cao hơn app (990): màn "Dữ liệu được tạo bởi phiên bản mới hơn". Dump thô mọi object store (gồm Blob) trước/sau reload và sau bấm "Thử lại": giống hệt, version vẫn 990. PASS.
- R8: 2 cây A, B, mỗi cây 4 trạng thái CareTask, StageHistory, JournalEntry; ảnh dùng chung, ảnh mồ côi tạo trước. Sau `plants.delete(A)`: con của A = 0; ảnh cover A và ảnh nhật ký A bị xoá; ảnh dùng chung, ảnh của B, ảnh mồ côi còn; dữ liệu B không đổi. PASS.
- Tên DB: `indexedDB.databases()` = ['vuon-nha'], hằng `DB_NAME = 'vuon-nha'`. PASS.
- Ảnh chụp 360px (kiểm bằng mắt, bố cục đúng, không tràn): `/tmp/qc-t2-shots/` (loading, error-unavailable x2, error-timeout, error-schema-too-new). Không commit ảnh.

## AC-T2-3 kiểm ngược (làm tay, đã hoàn tác, `git status` sạch)
- `import Dexie from 'dexie'` vào `src/pages/LibraryPage.tsx`: eslint exit 1 (no-restricted-imports).
- `indexedDB.open('x')` vào `src/components/PagePlaceholder.tsx`: exit 1 (no-restricted-globals).
- `await import('dexie')` vào `src/app/routes.tsx`: exit 1 (no-restricted-syntax).
- `window.indexedDB` vào `src/pages/MyPlantsPage.tsx`: exit 1 (no-restricted-properties).
- grep `from 'dexie'|import('dexie')|indexedDB` trong `src/` ngoài thư mục indexeddb và file test: không có.

## Bảng tiêu chí
| Tiêu chí | Kết quả | Bằng chứng |
|---|---|---|
| AC-T2-1 interface + 2 implementation, Promise, dependency | PASS | typecheck exit 0; `dexie` 4.4.7, `fake-indexeddb` 6.2.9 ghim chính xác; README có đủ mục |
| AC-T2-2 contract test chung | PASS | 102 + 102 test pass; schema có index `plantId`, `dueDate`, `*photoIds`; truy vấn dueDate dùng `between/aboveOrEqual/belowOrEqual`; R8 xác nhận thêm bằng e2e thật |
| AC-T2-3 chặn import Dexie/IndexedDB | PASS | lint exit 0, test lint-boundary pass, 4 kiểm ngược fail đúng |
| AC-T2-4 id, thời gian, schemaVersion, migration | PASS | test id/1000 id/dự phòng randomUUID, migration v1->v2, MIGRATION_FAILED, SCHEMA_TOO_NEW, tab khác nâng cấp đều pass trong `npm test` |
| AC-T2-5 bền dữ liệu | PASS | e2e có sẵn và e2e độc lập; grep dist sạch |
| AC-T2-6 persistent + lỗi IndexedDB | PASS | unit storage-persistence, e2e persist 1 lần/0 lần, 3 ca lỗi, timeout 10s, SCHEMA_TOO_NEW |
| Chung | PASS | mọi lệnh exit 0, T1 e2e pass, README đủ |

Không có tiêu chí mơ hồ không test được. Lưu ý nhỏ (không phải lỗi): 2 test e2e chỉ chạy ở 1 viewport theo đúng phân tích nên hiển thị "skipped" ở project khác.

STATUS: QC_PASSED
