# Develop log T8 - Phần 1 (bước 1 đến 4)

Nhánh: `feature/t8-sao-luu-pwa`. Phân tích: `01-phan-tich.md`. Phần này gồm FR-1 đến FR-24, FR-35 đến FR-37, AC nhóm A, B, C, D, G và phần liên quan của H. **Để lại cho phần 2 (đã làm, xem cuối file):** FR-25 đến FR-34, AC nhóm E, F, bộ test [P], hướng dẫn cài app trong Cài đặt, README (bước 6).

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

---

# Phần 2 (bước 5 và 6)

Gồm FR-25 đến FR-34, hướng dẫn cài app, bộ test [P], AC nhóm E, F, phần còn lại của H, hai README. Sau phần này không còn FR nào của T8 chưa làm. Việc còn lại là thử tay ở mục 2.5.

## 2.0. Cảnh báo / điểm cần review chú ý

1. **`getInstallabilityErrors` chỉ có giá trị với Chromium đầy đủ.** Chi tiết ở mục 2.3.
2. **Tự mở lại trang đang tải dở (ngoài đặc tả):** tab đang tải bằng `index.html` cũ đúng lúc bản mới kích hoạt sẽ xin file JS đã mất và trắng trang. SW mở lại trang đó khi mạng cũng không còn file. Tab đã tải xong không xin thêm JS/CSS nên không bị ảnh hưởng. Mới kiểm bằng trình duyệt giả (`service-worker.test.ts`), chưa dựng được đúng thời điểm trong Chromium.
3. **Dọn kho file cũ có thể trễ một lần:** nếu lúc kích hoạt đang có bản mới hơn nữa đang cài hoặc đang chờ thì chưa xoá gì, để không xoá nhầm kho của bản đó. Lần kích hoạt sau sẽ dọn.
4. **Mọi màn lỗi khởi động** đều dùng nút theo FR-32, không chỉ hai màn nêu trong đặc tả. Vì vậy nút có thể mất tới 5 giây khi mạng chậm, trong lúc đó hiện "Đang tải lại...".
5. **"App đã được cập nhật ở tab khác"** không có nút ẩn, đúng FR-31.4. Thông báo nằm trong luồng trang, dính ở đầu màn hình, nên không che nút nào ở cuối trang.
6. **Lần đầu mở app tải file hai lần** (trang tải, rồi SW tải lại để bỏ qua cache HTTP), thêm khoảng 180 kB nén.

## 2.1. Đã làm

| Commit | FR | Nội dung |
|---|---|---|
| `3a48d34` | 25-28, 33, 34 | Manifest, 4 icon PNG, `tools/pwa/` (mẫu SW, plugin sinh `sw.js`, bản tự gỡ, vẽ icon), `vercel.json` |
| `75ce0af` | 29-32, 4.7 | `src/features/pwa/app-updater.ts`, `UpdateBanner.tsx`, nút ở `BootScreens.tsx`, `InstallGuide.tsx`, `tests/pwa/` |
| `79160c4` | bước 6 | README gốc và README tầng dữ liệu |

**Q1 giữ nguyên.** `npm view vite-plugin-pwa` cho bản 2.0.0, peer `vite` có `^8.0.0`, nên plugin dùng được với Vite 8. Vẫn tự viết SW vì các lý do còn lại của Q1, không thêm dependency.

**Các race đã xử lý trong SW**

| Tình huống | Cách xử lý |
|---|---|
| Lần cài đầu | SW nhận quản lý trang (`claim`), trang bỏ qua `controllerchange` khi trước đó chưa có SW |
| SW chờ sẵn khi mở app | Đọc `registration.waiting` ngay sau khi đăng ký |
| Bản đang chờ bị bản mới hơn thay | Kích hoạt bản mới hơn |
| Tải lại đúng một lần | Cờ một lần, giới hạn 5 giây, chỉ tab bấm nút mới tải lại |
| Deploy chen giữa lúc cài | `index.html` trỏ tới file ngoài danh sách thì cài thất bại |
| Deploy lại đúng bản đang chạy, cài lỗi | Không xoá kho đang được dùng |
| Cache HTTP cũ, response đã chuyển hướng | `cache: 'reload'`; bọc lại response trước khi lưu |

## 2.2. AC và bằng chứng

| AC | Bằng chứng |
|---|---|
| 8a | `tools/pwa/manifest.test.ts` |
| 8b | `tests/pwa/installability.spec.ts`, có đối chứng (mục 2.3) |
| 8c, 9d, 13 [P] | `tests/pwa/offline.spec.ts`. Khôi phục khi mất mạng cũng được kiểm |
| 8d | **Chưa kiểm, chờ anh Dien** |
| 8e | `tools/pwa/service-worker.test.ts`; danh sách thật trong trình duyệt: `offline.spec.ts` |
| 8f | `offline.spec.ts` (lần cài đầu, 404 và HTML), `update.spec.ts` (bản cũ vẫn phục vụ) |
| 8g | `src/vercel-config.test.ts` |
| 9a, 9b, 9c, 9f, 12 (thông báo bản mới) | `tests/pwa/update.spec.ts` |
| 9e | [P] `update.spec.ts` (có và chưa có SW chờ); [U] `app-updater.test.ts` |
| RR1 | `update.spec.ts`: bản tự gỡ xoá SW và kho file, dữ liệu còn nguyên, cài lại được |
| 14 | Diff `schema.ts`, `src/content`, `docs/content-sources.md`, `package-lock.json` rỗng. `package.json` chỉ đổi `scripts` |
| 15 | Phần 2 chỉ sửa test cũ `vercel-config.test.ts` (có trong bảng mục 6) |

**Thử làm hỏng mã để kiểm test (đã trả lại):**
- Bỏ `cache: 'reload'`: 9b fail.
- Bỏ bọc response đã chuyển hướng: 9b fail.
- Nút chỉ tải lại mà không kích hoạt SW: 5 test fail (9b, 9c, 9e, FR-32, 12), 4 test còn lại của `update.spec.ts` pass.

Bộ [P] chạy lặp 4 lần: 64/64 pass.

## 2.3. Đối chứng `Page.getInstallabilityErrors` (AC-T8-8b)

Hồ sơ trên đĩa, cùng một cách kiểm, chạy thật trong container:

| Trình duyệt | Manifest thật | Manifest thiếu icon |
|---|---|---|
| Headless shell (mặc định của Playwright) | rỗng | rỗng, **đối chứng không đạt** |
| `channel: 'chromium'` (Chromium đầy đủ, không cửa sổ) | rỗng | `manifest-missing-suitable-icon`, `no-acceptable-icon` |

Vì vậy test 8b dùng `channel: 'chromium'` và giữ ca đối chứng. `getAppManifest` không báo lỗi. Kết luận 8b: đạt.

## 2.4. Lệnh đã chạy (mục 9)

| Lệnh | Kết quả |
|---|---|
| `npm run lint`, `format:check`, `typecheck` | Pass |
| `npm test` | 62 file, 1238 test pass |
| `npm run test:e2e` | Bộ cũ: 695 passed, 22 skipped, 0 failed (5,9 phút). Bộ PWA: 16 passed (18 giây) |
| `npm run build` | Pass, không cảnh báo chunk (index 200,84 kB, vendor 379,62 kB) |
| `grep -rl "__PLANT_CARE_E2E__" dist/` | exit=1, không có hook |

22 skipped giống phần 1.

## 2.5. Chưa kiểm

- Bảng 6.1 (Chrome Android, Safari iOS): **chưa kiểm, chờ anh Dien**, phải điền trước khi phát hành v0.1.
- Header và rewrite trên Vercel thật: test dùng server Node đọc `vercel.json`. Mẫu loại trừ `(?!...)` cần xác nhận sau khi deploy, theo dòng cuối bảng 6.1.
- Safari và Firefox: bộ test chỉ có Chromium.

## 2.6. Sai khác so với phân tích

- Danh sách lưu sẵn gồm mọi file trong `dist/` (thêm `favicon.svg`, `apple-touch-icon.png`), không chỉ các nhóm nêu ở FR-27.
- Thêm script `test:pwa` và `pwa:icons`, thêm tuỳ chọn `serviceWorkerPlugin({ remove: true })` để phát hành bản tự gỡ.
- `npm run test:e2e -- <file>` nay chuyển tham số cho bộ PWA. Chạy riêng một file của bộ cũ: `npx playwright test <file>` (đã ghi ở README).

---

# Sửa sau review vòng 1

## Lỗi phải sửa

| Lỗi | Cách sửa | Test |
|---|---|---|
| 1. Đóng hộp thoại khôi phục mất focus | `useReturnFocus` (`src/features/backup/use-return-focus.ts`): kiểm xong hoặc đóng hộp thoại mà focus đang ở `BODY` thì đưa về ô chọn file. Áp cả khi file lỗi | `t8-restore.spec.ts`: Esc, Huỷ, file lỗi |
| 2. `lastBackupAt` ghi vào kho mới | Xem dưới | `backup-service.test.ts` (4 ca), `SettingsPage.test.tsx` (3 ca), `t8-tabs.spec.ts` (tab khác xoá) |
| 3. SW mở lại trang vô hạn | `reopen` chỉ chạy khi `index.html` còn trong kho `CACHE`; sửa chú thích | `service-worker.test.ts`, `update.spec.ts` (trước khi sửa: `/today` bị xin 121 lần, sau: 1) |

**Lỗi 2:**
- **Cùng trang:** Sao lưu, kiểm file, Khôi phục, Xoá dùng chung một khoá ở `DataRefreshProvider` (`operation`, `run`). Khoá nằm trên các trang nên rời Cài đặt rồi quay lại vẫn còn, và nút vẫn hiện "Đang tạo file sao lưu...".
- **Tab khác:** `createBackup` so `readDataMark` lúc đọc kho và lúc sắp ghi, đã khác thì không ghi `lastBackupAt`. File vẫn được tải xuống.
- **Thứ tự ghi dấu:** trước đây dấu chỉ đổi sau khi đã chuyển trang, nên có khoảng kho đã xoá mà dấu còn cũ. Nay `restoreBackup` và `clearAllData` tự đổi dấu ngay sau transaction; `refresh` không ghi dấu nữa. Hai bước đó, và hai bước "đọc dấu + đọc kho", "so dấu + ghi `lastBackupAt`" đều nằm trong Web Lock `vuon-nha:data`, nên không xen vào nhau giữa các tab.

## Góp ý đã sửa

- Hộp thoại khôi phục: focus đầu vào "Huỷ" (`Dialog` có thêm `initialFocus`, không truyền thì như cũ), tên file tối đa 2 dòng.
- Sao lưu xong focus về nút "Sao lưu dữ liệu", trừ khi người dùng đã chuyển sang chỗ khác.
- Hai nút "Để sau": tên truy cập "Để sau, bản mới của app" và "Để sau, nhắc sao lưu", chữ nhìn thấy không đổi.

Góp ý 1, 5, 6 để nguyên. Test đã có chỉ sửa ở phần do T8 thêm: tên nút "Để sau" trong `TodayPage.test.tsx` và `update.spec.ts`.

## Giới hạn còn lại

- `localStorage` bị chặn: không biết tab khác đã xoá, nên vẫn có thể ghi `lastBackupAt`. Trong cùng tab thì khoá vẫn có tác dụng.
- Trình duyệt không có Web Locks: còn hở vài mili giây giữa transaction và lúc ghi dấu.
- Trình duyệt có thể chuyển `localStorage` giữa hai tiến trình chậm hơn khoá một chút. Suy luận từ cách trình duyệt hoạt động, chưa gặp khi chạy.

## Lệnh đã chạy

Mọi test mới đều fail trước khi sửa, trừ hai ca canh không đổi: "xoá lỗi thì vẫn ghi `lastBackupAt`" và phần focus về ô chọn file (test dừng sớm hơn, ở bước focus "Huỷ"). Phần focus đã kiểm riêng: bỏ `useReturnFocus` thì test fail đúng chỗ.

| Lệnh | Kết quả |
|---|---|
| `npm run lint`, `format:check`, `typecheck` | Pass |
| `npm test` | 62 file, 1246 test pass |
| `npx playwright test t8 today settings persistent-storage` | 94 passed, 2 skipped (NFR-1 chỉ chạy ở 360px) |
| 2 test e2e mới về focus và tab khác xoá, lặp 5 lần, 3 cỡ màn hình | 30 passed |
| `npm run test:pwa` | 18 passed |
| `npm run build` (sau cùng) | Pass, `dist/` không có hook e2e |

Không chạy lại trọn bộ e2e cũ.
