# Develop log T8 - Phần 1 (bước 1 đến 4)

Nhánh: `feature/t8-sao-luu-pwa`. Phân tích: `01-phan-tich.md`. Phần này gồm FR-1 đến FR-24, FR-35 đến FR-37, AC nhóm A, B, C, D, G và phần liên quan của H. **Chưa làm:** FR-25 đến FR-34, AC nhóm E, F, bộ test [P], hướng dẫn cài app trong Cài đặt, README (bước 6).

## 0. Cảnh báo / điểm cần review chú ý

1. **Thiếu trường ở phần đầu file:** FR-9 không nói rõ "phần chung" là gì. Đã chọn: thiếu `app`, `schemaVersion`, `exportedAt` hoặc `data` thì báo "Đây không phải file sao lưu của Vườn Nhà."; có đủ nhưng giá trị sai (vd `schemaVersion: "2"`, `exportedAt` sai) hoặc có key lạ thì báo "Dữ liệu trong file không hợp lệ...". `schemaVersion` mới hơn được kiểm trước, vì cấu trúc bản sau có thể khác.
2. **Ảnh mà bước khôi phục sẽ từ chối** (MIME ngoài JPEG/PNG/WebP, lớn hơn 20 MB) không được đưa vào file, đếm chung vào "ảnh không đọc được", để file app tự tạo luôn nhập lại được. App chỉ tạo ảnh JPEG nên bình thường không xảy ra.
3. **`planStageTransition`** (hàm thuần của T5) nay chỉ dùng để kiểm điều kiện và lấy giai đoạn kế tiếp. Phần danh sách việc và lịch sử của nó không còn được dịch vụ dùng, giữ lại vì có test cũ.
4. **`localStorage` bị chặn:** tab khác không được báo khi khôi phục hoặc xoá, chỉ thấy dữ liệu mới khi tải lại hoặc khi trang tự đọc lại.
5. **Tab khác ở màn chào mừng sau khi xoá:** màn này không có vùng thông báo chung nên câu "Dữ liệu vừa được thay đổi ở tab khác." hiện ngay trên màn chào mừng.
6. **Người dùng rời Cài đặt khi file đang tạo:** file vẫn được tải xuống, vì `lastBackupAt` đã được ghi.
7. **Đo lỗi hết bộ nhớ:** AC-T8-3c dùng hạn mức CDP thật. `BulkError.failures` được kiểm riêng bằng lớp lỗi thật của Dexie, không khẳng định trình duyệt đi đường nào trong lần e2e.
8. "Chia sẻ file" và tải file trên điện thoại thật: chưa kiểm (bảng 6.1, chờ anh Dien).

## 1. Đã làm

| Bước | Commit | FR | Nội dung |
|---|---|---|---|
| 1 | `a23d4f3` | 35, 36 | `plants.transitionStage`, mã lỗi `STAGE_CHANGED`; dịch vụ đổi thành `stale`/`not-active`, bỏ hoàn tác bù. `endPlant` đóng mọi dòng đang mở, `exitedOn` không trước `enteredOn`. |
| 2 | `ed32d46` | 2, 3, 4, 9-15 | `repos.backup` (`readAll`, `counts`, `replaceAll`, `clearAll`), mỗi hàm một transaction; kiểm key bằng `Object.hasOwn`; dò `BulkError.failures`; đọc, kiểm và viết file; quy tắc Settings. |
| 3 | `f036dad` | 1, 5-8, 14, 16-18, 20, 37 | Trang Cài đặt, dựng lại giao diện sau khi thay kho, câu báo hết bộ nhớ của nhật ký, dòng trạng thái ở README. Xoá `PagePlaceholder.tsx` (không còn ai dùng). |
| 4 | `2126152` | 18, 19, 21-24 | Dấu hiệu đổi dữ liệu ở `localStorage`, tab khác tự dựng lại; banner nhắc sao lưu. |

### File chính
| File | Nội dung |
|---|---|
| `src/data/backup/backup-file.ts` | Định dạng file: viết, đọc, kiểm. |
| `src/data/repositories/{types,errors,engine,validation,createRepositories}.ts`, `memory/`, `indexeddb/` | Phương thức mới, `assertSnapshot`, thao tác `clear`, `countAll`. |
| `src/data/storage-persistence.ts` | `getStorageUsage()`. |
| `src/features/backup/` | `backup-service.ts`, `local-flags.ts` (`localStorage`), `DataRefreshProvider.tsx`, `data-refresh-context.ts`. |
| `src/components/settings/`, `src/pages/SettingsPage.tsx` | Các mục của Cài đặt, hộp thoại, banner. |
| `src/domain/backup-reminder.ts`, `src/lib/backup-format.ts`, `src/lib/share-file.ts` | Điều kiện nhắc, chữ hiển thị, tải và chia sẻ file. |
| `src/app/RefreshNotice.tsx`, `AppLayout.tsx`, `WelcomeGate.tsx`, `main.tsx`, `TodayPage.tsx` | Nối vào app. |

## 2. AC và bằng chứng

| AC | Bằng chứng |
|---|---|
| 1a, 2a, 5a, 13 (phần [E]) | `t8-backup.spec.ts`; chữ xác nhận: `backup-service.test.ts` |
| 1b, 1c, 3d | `backup-service.test.ts` |
| 1d, 6 | `SettingsPage.test.tsx`; số lần `persist()`: `persistent-storage.spec.ts` |
| 2b, 3b, 5b, 10a, 10d | `contract/transactionContract.ts`, 2 implementation, lỗi gây ở chính lệnh ghi hoặc xoá giữa transaction |
| 10a (2 kết nối) | `indexedDb.transaction.test.ts`, 25 lần |
| 3a, 3c, 4a, 4f, 12 | `t8-restore.spec.ts`; 3c [U]: `indexedDb.transaction.test.ts` |
| 4b, 4c, 4d, 4e | `backup-file.test.ts` |
| 5c | `t8-tabs.spec.ts` (3 trang); tab đóng băng: `DataRefreshProvider.test.tsx` |
| 7a / 7b / 7c | `backup-reminder.test.ts` / `t8-tabs.spec.ts`, `TodayPage.test.tsx` / `local-flags.test.ts`, `TodayPage.test.tsx` |
| 10b, 10c | `plant-service.test.ts` |
| 11 | Grep `src`, `tests`, `README.md` ra 0 kết quả |
| 14 | Diff `schema.ts`, `src/content`, `docs/content-sources.md`, `package.json`, `package-lock.json` rỗng |
| 15 | Chỉ sửa các dòng trong bảng mục 6, không xoá, không `skip`/`only` test cũ |

**Thử làm hỏng mã để kiểm test (đã trả lại):** đọc cây ngoài transaction trong `transitionStage` thì 5 test fail, có test 2 kết nối. Tách `replaceAll` thành hai transaction thì cả 4 test AC-T8-3b fail.

**NFR-1** (200 ảnh 500 kB, file khoảng 134 MB, Chromium 360px trong container, 1 lần chạy): đọc và kiểm file 1,9 giây, ghi kho 0,3 giây, sao lưu 3,7 giây. Không đo bộ nhớ, chưa đo trên điện thoại thật.

## 3. Lệnh đã chạy

| Lệnh | Kết quả |
|---|---|
| `npm run lint`, `format:check`, `typecheck` | Pass |
| `npm test` | 58 file, 1174 test pass |
| `npm run test:e2e` (toàn bộ, 1 lần, 5,7 phút) | 695 passed, 22 skipped, 0 failed |
| `npm run build` (sau e2e) | Pass, không cảnh báo chunk (index 195,51 kB, vendor 379,62 kB) |
| `grep -rl "__PLANT_CARE_E2E__" dist/` | exit=1, không có hook |

22 skipped: 20 có từ trước, 2 là test NFR-1 chỉ chạy ở 360px.

## 4. Sai khác so với phân tích

- Contract mới nằm ở file riêng `transactionContract.ts` và hai file `*.transaction.test.ts`, không thêm vào `repositoryContract.ts`: cách gây lỗi giữa transaction khác nhau theo implementation, để chung thì phải sửa hai file test cũ ngoài bảng mục 6.
- README chỉ đổi dòng trạng thái (AC-T8-11).

## 5. Phần 2 cần biết

- `src/data/repositories/README.md` **chưa cập nhật**: cần thêm `plants.transitionStage`, `repos.backup`, mã `STAGE_CHANGED`, định dạng file, `transactionContract.ts`, và sửa các chỗ ghi "cho T8".
- `README.md`: cấu trúc thư mục còn nhắc "trang giữ chỗ", và cần thêm `features/backup`, `components/settings`, `data/backup`.
- Hướng dẫn cài app: thêm một mục vào `SettingsPage.tsx`.
- Thông báo bản mới phải hiện ở mọi trang, kể cả màn chào mừng và màn lỗi, nên đặt **ngoài** `DataRefreshProvider` (component này dựng lại mọi thứ bên trong khi kho bị thay). `NoticeBar` nằm trong layout và tự ẩn sau 8 giây nên không hợp.
- FR-33: các khoá `localStorage` của app bắt đầu bằng `vuon-nha:`.
- Câu dung lượng đã ghi "gồm cả phần lưu để mở app khi mất mạng", chỉ đúng khi có SW.
- `index` còn cách ngưỡng 500 kB khoảng 304 kB.
- Tiện ích có sẵn cho bộ [P]: `dumpStore` ở `tests/e2e/t8-helpers.ts` đọc IndexedDB thuần và băm ảnh, không cần hook.
