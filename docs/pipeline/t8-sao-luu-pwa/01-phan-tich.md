# Phân tích T8 - Sao lưu, khôi phục, quản lý dữ liệu & PWA (M3) - F10, F11

> Trạng thái: **sẵn sàng cho develop**. Điểm chưa chốt với anh Dien được chọn theo phương án ít rủi ro, ghi ở mục 8 (Q1-Q24), đổi được sau.
>
> Tài liệu gốc: `docs/pipeline/plant-care-mvp/01-phan-tich.md` (luồng D, mục 9, R9, AC-T8-1..9), T5 (Q2, Q11), T6 (RR1, góp ý 1 QC vòng 2), T7 (Q4, Q14, RR3, RR5, góp ý review).

## 1. Mục tiêu

- **Cho ai:** người trồng cây chỉ có dữ liệu trên một trình duyệt, không có tài khoản.
- **Kết quả:** giữ được dữ liệu khi đổi máy hoặc trình duyệt xoá kho (sao lưu, khôi phục, nhắc sao lưu); cài app lên màn hình chính, mở được khi mất mạng; nhận bản mới mà không mất dữ liệu hay nội dung đang gõ.

## 2. Hiện trạng liên quan

- **Có sẵn:** `Settings.lastBackupAt`, `getStoragePersistence()`, `migrateRecord()` (hàm thuần), `CURRENT_SCHEMA_VERSION = 2`. T8 **không cần đổi schema**.
- **Chưa có:** đọc/ghi/xoá toàn bộ kho trong một transaction (`EngineOps` có `all` cho từng bảng, không có xoá cả bảng), hiển thị dung lượng.
- **Lỗ hổng kiểm key lạ** (`validation.ts`): `key in checks` nhận cả tên kế thừa như `__proto__`, `constructor`, `toString`. Chưa nguy hiểm với dữ liệu từ form, nhưng file nhập là dữ liệu không tin cậy.
- **Lỗi hết bộ nhớ khi ghi hàng loạt:** Dexie bọc lỗi trong `BulkError.failures`, còn `hasErrorName` chỉ dò `inner`/`cause`. `QuotaExceededError` ở `bulkPut` vì vậy có thể bị báo nhầm thành `STORAGE_UNAVAILABLE`.
- **`transitionStage`** đọc rồi ghi bằng nhiều transaction, có hoàn tác bù. Hai tab bấm trùng có thể tạo 2 dòng StageHistory đang mở.
- **`/settings`** là trang giữ chỗ, là nơi duy nhất dùng `PagePlaceholder`.
- **`vercel.json`** trả `index.html` cho mọi đường dẫn không có file, kể cả file JS đã mất. `vite preview` cũng vậy.
- **Màn `SCHEMA_TOO_NEW`** bảo "tải lại trang để dùng phiên bản mới". Khi có service worker (SW), tải lại có thể vẫn ra bản cũ, nên câu này thành sai nếu không xử lý (FR-31).
- **Chỗ nói app chưa có sao lưu:** `journal-service.ts` (`QUOTA_MESSAGE`) và `README.md` dòng 5. Đã grep `src`, `tests`, `README.md`, không còn chỗ khác. Màn chào mừng nói "sao lưu định kỳ trong Cài đặt", nay thành đúng.
- **Playwright `serviceWorkers: 'block'` không dùng được cho test cũ:** nó in `console.warn` mỗi lần đăng ký, làm hỏng các test "console sạch" (đã xem mã trong `playwright-core`).

## 3. Phạm vi

**Trong phạm vi**
1. Trang Cài đặt: sao lưu, khôi phục, xoá toàn bộ, thông tin lưu trữ, hướng dẫn cài app.
2. Banner nhắc sao lưu ở `/today`.
3. Manifest, icon PNG, service worker, chạy offline, thông báo bản mới.
4. `vercel.json`: file thiếu trả 404 thật, không cache sai SW và `index.html`.
5. `transitionStage` trong một transaction.
6. Sửa câu báo hết bộ nhớ của nhật ký, README, `src/data/repositories/README.md`.
7. Sửa test cũ đúng theo bảng mục 6.

**Ngoài phạm vi**
- Gộp dữ liệu khi nhập, sao lưu tự động hay lên đám mây, mã hoá file, định dạng ZIP, sao lưu từng cây.
- Thông báo đẩy, đồng bộ nền, nút cài app riêng (`beforeinstallprompt`).
- Tách route lazy (Q3). Đưa `endPlant`, `createPlant` vào một transaction (RR8).
- Báo lỗi lưu nhật ký khi đã rời form, cảnh báo hai tab cùng sửa một mục (góp ý T7, nên có ticket riêng).
- Sửa `src/content/**`, whitelist, `docs/content-sources.md`.

## 4. Yêu cầu chức năng

### 4.1. File sao lưu (AC-T8-1)
- **FR-1 Tên file:** `plant-care-backup-YYYY-MM-DD.json`, ngày theo giờ thiết bị.
- **FR-2 Cấu trúc:** JSON hợp lệ, một object:

  | Trường | Nội dung |
  |---|---|
  | `app` | `"vuon-nha"`, để nhận ra file của app khác |
  | `schemaVersion` | `CURRENT_SCHEMA_VERSION` |
  | `exportedAt` | ISO, lúc tạo file |
  | `data` | `plants`, `stageHistory`, `careTasks`, `journal`, `photos` (mảng bản ghi đủ trường), `settings` (object hoặc `null`) |

  - Trong `photos`, `blob` và `thumbnail` là `{ "type": <MIME>, "base64": <chuỗi> }`.
  - `settings.lastBackupAt` trong file bằng `exportedAt`.
  - Ký tự ngoài ASCII được escape (`\uXXXX`) để chuỗi lúc đọc lại tốn ít bộ nhớ hơn.
- **FR-3 Nhất quán:** đọc mọi bảng trong **một transaction đọc**. Đổi ảnh sang base64 sau đó, từng ảnh một, không ghép cả file thành một chuỗi trong bộ nhớ.
- **FR-4 Ảnh không đọc được:** bỏ ảnh đó, vẫn tạo file, và báo "Có `<n>` ảnh không đọc được nên không có trong file."
- **FR-5 Sau khi tạo:**
  - Tự tải file xuống và ghi `lastBackupAt = exportedAt`. Trình duyệt không cho biết file đã lưu thật hay chưa, nên thông báo là "Đã tạo file sao lưu. Hãy kiểm tra file trong mục Tải xuống và cất ở nơi an toàn."
  - Còn link "Tải lại file" cho tới khi rời trang. Có nút "Chia sẻ file" khi trình duyệt nhận chia sẻ loại file này; người dùng đóng bảng chia sẻ thì không báo lỗi.
  - Tạo file lỗi: `role="alert"`, không đổi `lastBackupAt`.
  - Ghi `lastBackupAt` lỗi: file vẫn dùng được, không coi là thất bại.
- **FR-6 File lớn hơn 300 MB:** vẫn tạo file, nhưng cảnh báo "File lớn hơn mức app khôi phục được (300 MB). Hãy xoá bớt ảnh cũ rồi sao lưu lại." và **không** ghi `lastBackupAt`.
- Đang tạo file thì nút vô hiệu và hiện "Đang tạo file sao lưu...". Bấm nhiều lần chỉ tạo 1 file.

### 4.2. Khôi phục (AC-T8-3, AC-T8-4, R9)
- **FR-7 Thứ tự:** chọn file, kiểm **toàn bộ** (kể cả ảnh), hiện tóm tắt, xác nhận, ghi. Trước khi xác nhận không ghi gì.
- **FR-8 Tóm tắt:** tên file, ngày xuất, số cây, số mục nhật ký, số ảnh, cạnh đó là số tương ứng đang có trên máy. Cảnh báo: "Toàn bộ dữ liệu hiện có trên máy này sẽ bị thay bằng dữ liệu trong file. Không hoàn tác được." Nút "Thay thế toàn bộ dữ liệu" và "Huỷ". Máy đang có cây thì có gợi ý sao lưu trước.
- **FR-9 Kiểm file:** thứ tự và thông báo:

  | Trường hợp | Thông báo |
  |---|---|
  | > 300 MB (kiểm `size` trước khi đọc) | "File quá lớn (tối đa 300 MB)." |
  | Không phải JSON, rỗng, hoặc bị cắt cụt | "Không đọc được file. File không phải bản sao lưu hoặc đã bị hỏng, tải thiếu." |
  | JSON nhưng `app` sai hoặc thiếu phần chung | "Đây không phải file sao lưu của Vườn Nhà." |
  | `schemaVersion` lớn hơn app | "File được tạo bởi phiên bản mới hơn của app. Hãy cập nhật app rồi thử lại." |
  | Còn lại (sai kiểu, thiếu trường, tham chiếu sai...) | "Dữ liệu trong file không hợp lệ nên không khôi phục được." |

  Mọi thông báo kèm "Dữ liệu hiện có không thay đổi." Không hiện nội dung file hay lỗi kỹ thuật.
- **FR-10 Quy tắc dữ liệu:**
  - Mọi bản ghi qua cùng bộ kiểm cấu trúc của repository, **sau** khi migrate.
  - Id trùng trong một bảng, key lạ, bảng lạ, `schemaVersion` không phải số nguyên ≥ 1, `exportedAt` sai: từ chối.
  - `stageHistory`, `careTasks`, `journal` trỏ tới cây không có trong file: từ chối.
  - Ảnh được tham chiếu mà không có trong file: **chấp nhận**, tóm tắt ghi "Thiếu `<n>` ảnh". Giao diện đã hiện được ảnh thiếu.
  - Không kiểm `speciesSlug`, `stageKey` có trong thư viện (như T2), không kiểm giới hạn độ dài của form.
  - Có 2 dòng StageHistory đang mở của một cây: chấp nhận, giữ nguyên (FR-36).
- **FR-11 File cũ hơn:** dùng `migrateRecord` cho từng bản ghi rồi kiểm như trên.
- **FR-12 An toàn:**
  - Kiểm key bằng thuộc tính **của chính object** (sửa luôn `assertRecord`, `assertCreateInput`, `assertPatch`). `__proto__`, `constructor`, `prototype` là key lạ, bị từ chối, không làm đổi `Object.prototype`.
  - MIME của ảnh chỉ nhận `image/jpeg`, `image/png`, `image/webp`. Từ chối SVG, HTML. Kiểm MIME khai báo, không kiểm byte đầu file (Q9).
  - base64 giải mã chặt, sai thì từ chối. `sizeBytes` tính lại từ byte thật. Mỗi ảnh ≤ 20 MB.
  - Chữ trong file chỉ hiện dạng text (NFR-4 của T7).
- **FR-13 Ghi nguyên tử:** xoá và ghi 6 bảng trong **một transaction**. Lỗi ở bất kỳ bước nào thì dữ liệu cũ còn nguyên. Tầng dữ liệu tự kiểm lại đầu vào, không tin nơi gọi. Blob dựng xong trước khi mở transaction.
- **FR-14 Hết bộ nhớ:** "Không đủ bộ nhớ trên trình duyệt để khôi phục file này. Dữ liệu hiện có không thay đổi." Phải nhận đúng cả khi lỗi nằm trong `BulkError`.
- **FR-15 Settings sau khôi phục:**
  - `welcomeSeenAt`: lấy trong file, `null` thì giữ của máy.
  - `lastBackupAt`: = `exportedAt` của file, không vượt quá hiện tại.
  - Trạng thái tắt banner không nằm trong file, không bị khôi phục đổi.
- **FR-16 Xong:** về `/today`, thông báo "Đã khôi phục `<a>` cây, `<b>` mục nhật ký, `<c>` ảnh." Giao diện đọc lại toàn bộ, không còn dữ liệu cũ trên màn hình.

### 4.3. Xoá toàn bộ (AC-T8-5)
- **FR-17:** bước 1: nút "Xoá toàn bộ dữ liệu" mở hộp thoại nêu số cây, mục nhật ký, ảnh sẽ mất. Bước 2: gõ `XOÁ` thì nút "Xoá vĩnh viễn" mới bật. Nhận không phân biệt hoa thường, khoảng trắng hai đầu, dạng NFC/NFD, cách đặt dấu "XÓA" và "XOA" không dấu.
- **FR-18:** xoá 6 bảng trong một transaction (giữ `meta`, không xoá DB), xoá trạng thái tắt banner. Sau đó về `/today` và hiện màn chào mừng như lần đầu. Lỗi thì dữ liệu còn nguyên và có thông báo. Không gỡ SW.

### 4.4. Các tab khác
- **FR-19:** sau khôi phục hoặc xoá, mọi tab khác của app **tự dựng lại giao diện từ dữ liệu mới** mà không tải lại trang, kèm thông báo "Dữ liệu vừa được thay đổi ở tab khác." Xoá toàn bộ thì tab khác cũng về màn chào mừng.
  - Tab bị đóng băng ở nền thì làm mới khi được mở lại (`visibilitychange`, `pageshow`).
  - Nội dung form đang gõ ở tab khác bị bỏ, vì cây và mục nó thuộc về có thể không còn.
  - Khuyến nghị: ghi một dấu hiệu đổi dữ liệu vào `localStorage`. Sự kiện `storage` báo cho tab đang chạy, so dấu hiệu khi mở lại bắt được tab đóng băng.

### 4.5. Thông tin lưu trữ (AC-T8-6)
- **FR-20:** mục "Dữ liệu" hiện:
  - Dung lượng: "Khoảng `<x>` MB (gồm cả phần lưu để mở app khi mất mạng)", từ `navigator.storage.estimate()`. Không có thì "Trình duyệt không cho biết."
  - Lần sao lưu gần nhất: DD/MM/YYYY HH:mm giờ thiết bị, hoặc "Chưa sao lưu lần nào."
  - Bảo vệ dữ liệu: `persisted`: "Trình duyệt sẽ không tự xoá dữ liệu này." `not-persisted`: "Trình duyệt có thể tự xoá khi máy thiếu bộ nhớ hoặc lâu không mở app. Hãy sao lưu định kỳ." `unsupported`: "Trình duyệt không cho biết."
  - Chỉ đọc trạng thái, không gọi `persist()`.

### 4.6. Nhắc sao lưu (AC-T8-7)
- **FR-21 Điều kiện:** ở `/today`, có ≥ 1 cây (**mọi trạng thái**), và chưa sao lưu hoặc đã quá 14 ngày theo lịch (ngày 14 chưa hiện, ngày 15 hiện), và không trong 7 ngày kể từ ngày tắt (tắt ngày D thì hiện lại từ D+7).
- **FR-22:** thời điểm sao lưu hoặc tắt banner nằm sau hôm nay quá 1 ngày (đồng hồ từng sai) thì coi như không có.
- **FR-23 Nội dung:** "Bạn chưa sao lưu dữ liệu lần nào." hoặc "Lần sao lưu gần nhất đã `<n>` ngày trước.", link "Sao lưu ngay" tới `/settings`, nút "Để sau". Tắt xong focus về h1. Không dùng `role="status"`/`alert` (test cũ dựa vào đúng một vùng status).
- **FR-24 Nơi lưu:** lần sao lưu ở `Settings.lastBackupAt` (IndexedDB). Ngày tắt banner ở `localStorage`. `localStorage` lỗi thì nút vẫn tắt banner trong phiên, không crash.
- Điều kiện hiện banner là hàm thuần ở `src/domain`.

### 4.7. PWA (AC-T8-8)
- **FR-25 Manifest:** `name`, `short_name` "Vườn Nhà", `lang: vi`, `id` và `start_url` là `/`, `scope: /`, `display: standalone`, `theme_color` #166534, `background_color`, icon PNG 192 và 512 (`any`), 512 (`maskable`). `index.html` có link manifest và `apple-touch-icon` 180.
- **FR-26 Icon:** vẽ từ `public/favicon.svg` bằng script chạy tay trong `tools/pwa/`, dùng Chromium của Playwright (đã là devDependency) chụp SVG ra PNG. **Commit file PNG**, build và Vercel không chạy script. Bản maskable và apple-touch nền kín, không bo góc, hình nằm trong 80% giữa. Không thêm dependency.
- **FR-27 Lưu sẵn:** SW lưu sẵn `index.html`, mọi file trong `assets/`, manifest, icon. Danh sách sinh lúc build từ nội dung `dist/`. Cùng nội dung thì `sw.js` giống từng byte; đổi bất kỳ file nào thì `sw.js` đổi.
  - Cài đặt là tất cả hoặc không: thiếu một file, lỗi HTTP, hoặc nhận HTML thay cho JS/CSS thì cài thất bại, bản cũ tiếp tục phục vụ.
- **FR-28 Phục vụ:** điều hướng trong app trả `index.html` đã lưu. File đã lưu lấy từ kho lưu. Request khác origin, không phải GET, hoặc không có trong danh sách: để nguyên cho mạng, không lưu thêm.
- **FR-29 Offline:** sau lần mở đầu tiên (SW cài xong), mất mạng vẫn mở, tải lại, vào URL sâu, xem, sửa, sao lưu, khôi phục được.
- **FR-30 Đăng ký:** chỉ ở build production, sau khi trang tải xong, `updateViaCache: 'none'`, không phụ thuộc việc mở DB thành công. Lỗi thì app chạy như web thường, console sạch.
  - Build e2e có hook thì **không** đăng ký. SW được kiểm trên bản phát hành thật (mục 7.2).
- **Hướng dẫn cài** trong Cài đặt: vài dòng cho Android và iPhone, kèm: "Trên iPhone, app cài ra có kho dữ liệu riêng với Safari. Hãy sao lưu trước, rồi khôi phục trong app vừa cài." Đang chạy ở chế độ đã cài thì ẩn.

### 4.8. Cập nhật (AC-T8-9)
- **FR-31 Quy trình:**
  1. Trình duyệt tự kiểm khi mở app. App kiểm thêm khi trở lại `visible`, tối đa 1 lần mỗi giờ.
  2. Bản mới cài xong thì **chờ**, không tự kích hoạt. Hiện: "Có bản mới của app. Hãy lưu nội dung đang nhập trước khi cập nhật." với nút "Cập nhật" và "Để sau". Không che bottom nav, không cướp focus, hiện ở mọi trang.
  3. Bấm "Cập nhật": bản mới kích hoạt, **chỉ tab đó** tải lại, đúng một lần.
  4. Tab khác **không tự tải lại**: hiện "App đã được cập nhật ở tab khác. Hãy lưu nội dung đang nhập rồi tải lại trang." với nút "Tải lại". Trước đó tab vẫn dùng bình thường vì mọi mã đã tải (Q3).
  5. "Để sau": ẩn trong phiên này. Đóng hết tab rồi mở lại thì có bản mới.
  - Lần cài SW đầu tiên không hiện thông báo và không tải lại.
- **FR-32 Xung đột phiên bản DB:** ở màn "Ứng dụng vừa được cập nhật" và "Dữ liệu được tạo bởi phiên bản mới hơn", nút tải lại phải kích hoạt SW đang chờ (hoặc kiểm bản mới, chờ tối đa 5 giây) **rồi mới** tải lại. Nếu không, SW cũ trả mãi app cũ và người dùng kẹt ở màn lỗi. Không có SW thì tải lại ngay như hiện nay.
- **FR-33 Dữ liệu:** kích hoạt bản mới chỉ xoá kho lưu file cũ của chính app (theo tiền tố tên), không đụng IndexedDB và `localStorage`.

### 4.9. Vercel
- **FR-34:**
  - Rewrite về `/index.html` **không** áp cho `/assets/*`, `/icons/*`, `/sw.js`, `/manifest.webmanifest`, `/favicon.svg`. Thiếu file thì trả 404 thật.
  - `sw.js`, `index.html` (và mọi đường dẫn trả về nó), manifest: `Cache-Control: public, max-age=0, must-revalidate`.
  - Không đặt `immutable` cho `/assets/*`: header có thể dính cả vào 404 và bị nhớ lâu, còn lợi ích nhỏ vì SW đã lưu sẵn.
  - Các luật header không được chồng nhau trên cùng một đường dẫn.

### 4.10. `transitionStage`
- **FR-35:** thêm **một** phương thức repository, trong một transaction: đọc lại cây, kiểm cây còn `active` và còn ở đúng giai đoạn nơi gọi đã thấy, đóng dòng đang mở, thêm dòng mới, đổi việc pending của giai đoạn cũ thành `cancelled` (việc R4 được trả lời thành `done`), cập nhật cây.
  - Giai đoạn đã khác: mã lỗi mới, dịch vụ đổi thành từ chối `stale` với câu báo hiện có. Áp cả khi nơi gọi không truyền `expectedStageKey`.
  - Lập danh sách việc và dòng lịch sử từ dữ liệu đọc **trong** transaction. Bỏ phần hoàn tác bù của hàm này.
  - Tạo lịch giai đoạn mới vẫn là bước sau, lỗi thì lần đồng bộ sau bù (Q12 của T6).
- **FR-36 Dữ liệu cũ có 2 dòng đang mở:** không migration, không tự sửa khi mở app hay khi khôi phục. Lần chuyển hoặc kết thúc kế tiếp đóng **mọi** dòng đang mở. `exitedOn` = ngày chuyển, nhưng không trước `enteredOn` của dòng đó, để một dòng lạ không chặn việc chuyển.

### 4.11. Câu chữ
- **FR-37:** câu hết bộ nhớ của nhật ký thành: "Bộ nhớ trình duyệt đã đầy nên chưa lưu được nhật ký. Hãy bỏ bớt ảnh ở mục này, hoặc xoá ảnh hay cây cũ rồi thử lại. Trước khi xoá, hãy sao lưu dữ liệu trong Cài đặt." Các câu hết bộ nhớ khác giữ nguyên.
- Màn chào mừng: không thêm chữ "sao lưu" lần thứ hai (test cũ tìm đúng một chỗ).

## 5. Yêu cầu phi chức năng
- **NFR-1 Bộ nhớ:** với 200 ảnh, mỗi ảnh khoảng 500 kB, sao lưu và khôi phục chạy xong trên Chromium 360px, giao diện hiện trạng thái đang xử lý. Khi đọc file, đổi ảnh sang Blob lần lượt và bỏ chuỗi base64 đã dùng.
- **NFR-2:** 360, 1024, 1440 px không cuộn ngang, vùng chạm ≥ 44×44 px, hộp thoại theo FR-43 của T5.
- **NFR-3:** không request ra ngoài origin, console sạch, file sao lưu chỉ xử lý trên máy.
- **NFR-4:** không thêm dependency. Dexie chỉ ở `indexeddb/`. UI chỉ dùng `src/data`.
- **NFR-5:** build không cảnh báo chunk > 500 kB, không nâng ngưỡng.

## 6. Tiêu chí nghiệm thu

Ký hiệu: **[U]** Vitest, **[E]** Playwright bản có hook, **[P]** Playwright trên bản phát hành, có SW (mục 7.2), **[R]** đọc mã/diff, **[TC]** thủ công trên thiết bị thật.

### A. Sao lưu (AC-T8-1, AC-T8-2)
- [ ] **AC-T8-1a [E]:** bấm sao lưu ra 1 file đúng tên FR-1; `JSON.parse` được; đủ trường FR-2; số bản ghi mỗi bảng khớp kho; base64 giải mã ra đúng byte ảnh. `lastBackupAt` = `exportedAt`, trang hiện giờ mới.
- [ ] **AC-T8-1b [U]:** tên file theo giờ thiết bị: `Asia/Ho_Chi_Minh` lúc 2026-12-31T17:30Z là `2027-01-01`.
- [ ] **AC-T8-1c [U]:** ảnh không đọc được: vẫn có file, báo đúng số, file nhập lại được. Tạo file lỗi: `lastBackupAt` không đổi. Vượt 300 MB (tiêm ngưỡng nhỏ): theo FR-6.
- [ ] **AC-T8-1d [U]:** nút "Chia sẻ file" chỉ hiện khi `canShare` nhận file; `AbortError` không báo lỗi.
- [ ] **AC-T8-2a [E]:** 3 cây (đang trồng, đã thu hoạch, đã chết), việc ở cả 4 trạng thái, nhật ký có ảnh, ghi chú có tiếng Việt, emoji, xuống dòng. Sao lưu, xoá toàn bộ, khôi phục qua giao diện: cả 6 bảng giống từng trường (kể cả `id`, `createdAt`, `updatedAt`), byte và MIME ảnh giống. Settings so riêng theo FR-15. Dữ liệu mẫu phải ở trạng thái đã đồng bộ lịch của hôm nay.
- [ ] **AC-T8-2b [U] contract, 2 implementation:** đọc toàn bộ, thay toàn bộ, đọc lại: bằng nhau sâu. Có 2 dòng StageHistory mở vẫn giữ nguyên.

### B. Khôi phục (AC-T8-3, AC-T8-4)
- [ ] **AC-T8-3a [E]:** chọn file hợp lệ: tóm tắt đúng số và ngày, có cảnh báo; Huỷ và Esc không đổi gì. Xác nhận: thay hết, về `/today`, đúng thông báo, badge đúng, còn nguyên sau tải lại.
- [ ] **AC-T8-3b [U] contract, 2 implementation:** gây lỗi ở bản ghi ảnh thứ 2 và ở bảng cuối: dữ liệu cũ bằng nhau sâu, kể cả ảnh.
- [ ] **AC-T8-3c [E]:** hạn mức nhỏ qua CDP (hồ sơ trên đĩa như AC-T7-7a): thông báo FR-14, kho không đổi. [U] `QuotaExceededError` trong `BulkError.failures` ra `QUOTA_EXCEEDED`.
- [ ] **AC-T8-3d [U]:** Settings theo FR-15, gồm `exportedAt` ở tương lai và `welcomeSeenAt = null`.
- [ ] **AC-T8-4a [E]:** 4 file: không phải JSON, sai schema, cắt cụt ở giữa ảnh, `schemaVersion` mới hơn. Mỗi file đúng thông báo FR-9, kho không đổi (so cả byte ảnh), chọn file khác ngay được.
- [ ] **AC-T8-4b [U]:** từng ca: file rỗng, `null`, mảng, `app` khác, thiếu bảng, bảng lạ, key lạ, sai kiểu, id trùng, việc trỏ tới cây không có, `updatedAt` < `createdAt`, base64 hỏng, `schemaVersion` là 0, 1.5, `"2"`. Tất cả bị từ chối, không gọi ghi.
- [ ] **AC-T8-4c [U]:** file `schemaVersion` 1 (CareTask thiếu 2 trường T6): nhập được, có `occurrenceDate = null`, `autoSkipped = false`.
- [ ] **AC-T8-4d [U]:** `__proto__`, `constructor`, `prototype` ở gốc, bản ghi và ảnh: bị từ chối, `({}).polluted` vẫn `undefined`. MIME `image/svg+xml`, `text/html`: từ chối. File > 300 MB: từ chối khi chưa đọc nội dung.
- [ ] **AC-T8-4e [U]:** thiếu bản ghi ảnh được tham chiếu: nhận, tóm tắt nêu số ảnh thiếu.
- [ ] **AC-T8-4f [E]:** tên cây, ghi chú và **tên file** chứa `<img src=x onerror=alert(1)>`: hiện nguyên văn, không có `alert`.

### C. Xoá toàn bộ và nhiều tab (AC-T8-5)
- [ ] **AC-T8-5a [E]:** chưa gõ hoặc gõ sai thì nút vô hiệu; Huỷ không đổi gì. Gõ đúng và xác nhận: 5 bảng dữ liệu và `settings` rỗng, hiện màn chào mừng, tải lại vẫn vậy, bấm Bắt đầu thì `/today` rỗng. [U] các cách gõ ở FR-17.
- [ ] **AC-T8-5b [U] contract, 2 implementation:** xoá nguyên tử, lỗi thì còn nguyên. `getSchemaVersion()` vẫn là 2.
- [ ] **AC-T8-5c [E]:** tab B mở `/today`, trang chi tiết cây, hoặc form nhật ký; tab A khôi phục rồi xoá. Tab B tự đổi theo FR-19 mà không có lần tải trang nào, console sạch, không ghi dữ liệu cũ vào kho mới. [U] tab đóng băng làm mới khi mở lại.

### D. Thông tin và nhắc sao lưu (AC-T8-6, AC-T8-7)
- [ ] **AC-T8-6 [U+E]:** đủ 3 thông tin FR-20 ở mọi trạng thái, kể cả không có `navigator.storage`. Mở Cài đặt không gọi `persist()`.
- [ ] **AC-T8-7a [U]:** hàm thuần: 0 cây không; chưa sao lưu có; 14 ngày không, 15 ngày có; tắt ngày D: D+6 không, D+7 có; chỉ có cây đã kết thúc vẫn có; mốc ở tương lai theo FR-22; qua ranh giới năm.
- [ ] **AC-T8-7b [E]:** (`page.clock`) banner hiện, "Để sau" ẩn và còn ẩn sau tải lại, 7 ngày sau hiện lại. "Sao lưu ngay" tới Cài đặt, sao lưu xong thì `/today` hết banner. Khôi phục không đổi trạng thái tắt, xoá toàn bộ thì xoá nó.
- [ ] **AC-T8-7c [U]:** `localStorage` ném lỗi: không crash, vẫn tắt được trong phiên.

### E. PWA (AC-T8-8)
Lighthouse từ bản 12 không còn hạng mục PWA, nên "cài đặt được" được kiểm bằng ba tiêu chí 8a, 8b, 8d.
- [ ] **AC-T8-8a [U]:** manifest đủ FR-25; mỗi icon tồn tại, là PNG, kích thước đọc từ đầu file (IHDR) đúng khai báo; bản maskable không có điểm trong suốt ở góc.
- [ ] **AC-T8-8b [P]:** CDP `Page.getAppManifest` không lỗi và `Page.getInstallabilityErrors` rỗng, chạy trong **persistent context** (context ẩn danh luôn báo lỗi). Phải có **đối chứng**: cùng cách kiểm với manifest thiếu icon phải ra lỗi. Nếu đối chứng không ra lỗi thì lệnh không có giá trị ở môi trường này: ghi rõ trong log, dựa vào 8a và 8d, không ghi Pass cho 8b.
- [ ] **AC-T8-8c [P]:** mở app, chờ SW, **tắt server**: tải lại `/today`, mở `/library/rau-den`, `/my-plants/<id>`; thêm cây, ghi nhật ký có ảnh, sao lưu; tải lại vẫn còn. URL lạ hiện 404 của app.
- [ ] **AC-T8-8d [TC] - chờ anh Dien, không chặn merge:** bảng mục 6.1.
- [ ] **AC-T8-8e [U]:** danh sách lưu sẵn gồm mọi file trong `assets/`; build hai lần ra `sw.js` giống nhau; đổi một file thì khác.
- [ ] **AC-T8-8f [P]:** một file lưu sẵn trả 404, hoặc trả HTML thay cho JS: SW không cài, app vẫn chạy, bản cũ (nếu có) vẫn phục vụ.
- [ ] **AC-T8-8g [U]:** `vercel.json` theo FR-34: danh sách đường dẫn nào được rewrite, đường dẫn nào không, header từng nhóm, không chồng nhau.

### F. Cập nhật (AC-T8-9)
Server test phục vụ hai bản build khác nhau trên cùng cổng.
- [ ] **AC-T8-9a [P]:** đang gõ form nhật ký, bản mới xuất hiện: có thông báo, **không** tải lại, chữ còn nguyên. "Để sau" ẩn thông báo.
- [ ] **AC-T8-9b [P]:** bấm "Cập nhật": tải lại đúng 1 lần, chạy bản mới, toàn bộ kho (đọc IndexedDB thuần, so mã băm ảnh) không đổi.
- [ ] **AC-T8-9c [P]:** 2 tab, tab A cập nhật: tab B không tự tải lại, chữ đang gõ còn, có thông báo FR-31.4, lưu được, chuyển trang không lỗi.
- [ ] **AC-T8-9d [P]:** lần mở đầu tiên: không có thông báo bản mới, không tải lại.
- [ ] **AC-T8-9e [P]:** SW cũ đang phục vụ, SW mới đang chờ, DB có version cao hơn bản cũ: bấm "Thử lại" ra bản mới, không lặp lại màn lỗi. [U] không có SW thì tải lại ngay; chờ quá 5 giây thì vẫn tải lại.
- [ ] **AC-T8-9f [P]:** kích hoạt bản mới xoá kho file cũ của app, không xoá kho file có tiền tố khác.

### G. `transitionStage` và câu chữ
- [ ] **AC-T8-10a [U] contract, 2 implementation:** hai lần gọi đồng thời từ cùng giai đoạn: một lần thành công, một lần bị từ chối, đúng 1 dòng đang mở, cây tiến đúng 1 giai đoạn. Với IndexedDB chạy trên **2 kết nối** cùng một DB, lặp ≥ 20 lần.
- [ ] **AC-T8-10b [U]:** như trên qua dịch vụ `transitionStage`, cả khi có và không có `expectedStageKey`; bên thua nhận `stale`, không có việc trùng.
- [ ] **AC-T8-10c [U]:** cây có sẵn 2 dòng mở, và cây có dòng mở với `enteredOn` sau hôm nay: chuyển được, sau đó đúng 1 dòng mở. Kết thúc cây có 2 dòng mở: 0 dòng mở.
- [ ] **AC-T8-10d [U] contract:** lỗi giữa transaction: cây, việc, lịch sử bằng nhau sâu với trước.
- [ ] **AC-T8-11 [R+U]:** câu FR-37 đúng ở mã và test. Grep "chưa có chức năng sao lưu", "Sao lưu và chẩn đoán sẽ" trên `src`, `tests`, `README.md` ra 0 kết quả.

### H. Phi chức năng và hồi quy
- [ ] **AC-T8-12 [E]:** NFR-1 (ghi thời gian vào log), NFR-2 cho Cài đặt, hộp thoại, banner, thông báo bản mới ở 3 viewport.
- [ ] **AC-T8-13 [E, P]:** luồng sao lưu, khôi phục, xoá: console sạch, không request ngoài origin.
- [ ] **AC-T8-14 [R]:** `CURRENT_SCHEMA_VERSION` = 2, `MIGRATIONS` không đổi. Diff `src/content`, `docs/content-sources.md`, `dependencies`, `devDependencies`, `package-lock.json` rỗng.
- [ ] **AC-T8-15:** test cũ chỉ sửa theo bảng dưới, không xoá, không thêm `skip`/`only`. Cần sửa chỗ khác thì dừng và hỏi điều phối.
- [ ] **AC-T8-16:** các lệnh mục 9 pass, `dist/` cuối cùng không có hook e2e.

**Test cũ được phép sửa**

| File | Hiện tại | Đổi thành |
|---|---|---|
| `src/features/journal/journal-service.test.ts` ~97; `tests/e2e/t7-photos.spec.ts` ~204; `tests/e2e/qc-t7-independent.spec.ts` ~21 | Câu "App chưa có chức năng sao lưu..." | Câu FR-37 |
| `src/features/my-plants/plant-service.test.ts` ~133-148; `src/pages/PlantDetailPage.test.tsx` ~97 | Gây lỗi chuyển giai đoạn bằng cách giả `plants.update` lỗi | Giả phương thức mới lỗi. Giữ mọi kỳ vọng về dữ liệu và thông báo |
| `src/app/routes.test.tsx` ~78 | `/settings` có "Tính năng đang được xây dựng." | Có mục "Dữ liệu" và không còn chữ đó. Giữ h1 và title |
| `src/vercel-config.test.ts` ~5-7 | Rewrite có `source: '/(.*)'` | Kiểm theo AC-T8-8g. Vẫn kiểm URL sâu về `index.html` |
| `tests/e2e/persistent-storage.spec.ts` ~29, 38 | `persisted` đúng 1 lần sau khi ghé Cài đặt | `persisted` ≥ 1. Số lần `persist` giữ nguyên (1 và 0) |

**Chỉ được thêm:** `data-helpers.ts`, `repositoryContract.ts`, `TodayPage.test.tsx`, `AppRoot.test.tsx`, `errors.test.ts`.

**Dễ hỏng, phải giữ nguyên:** `WelcomeGate.test.tsx` và `t5-chao-mung.spec.ts`, `qc-t5` ~127 (một chữ "sao lưu"); `TodayPage.test.tsx` ~231 (một `role="status"`), ~319 (một `alert`); `storage-errors.spec.ts` (nút "Thử lại" tải lại trang). Banner mới xuất hiện ở mọi test `/today` có cây. Số dòng là gần đúng.

### 6.1. Bảng thử tay AC-T8-8d
Log của agent phải ghi "Chưa kiểm, chờ anh Dien", không ghi Pass. Phải điền trước khi phát hành v0.1.

| Bước (trên bản đã deploy) | Chrome Android | Safari iOS |
|---|---|---|
| Thêm vào màn hình chính, icon và tên đúng, mở ra không có thanh địa chỉ | chưa kiểm | chưa kiểm |
| Bật chế độ máy bay, mở app từ icon, thêm nhật ký | chưa kiểm | chưa kiểm |
| Sao lưu **trong app đã cài**, tìm thấy file | chưa kiểm | chưa kiểm |
| Khôi phục file đó trong app đã cài, file nhiều ảnh | chưa kiểm | chưa kiểm |
| Deploy bản mới, thấy thông báo, cập nhật, dữ liệu còn | chưa kiểm | chưa kiểm |
| `curl -I` tới `/assets/khong-co.js` ra 404; `/sw.js` đúng header | một lần, máy bất kỳ | |

## 7. Kế hoạch triển khai

### 7.1. Các bước (mỗi bước một commit, test xanh)
1. **`transitionStage`:** phương thức repository, contract test, sửa dịch vụ và 2 test cũ.
2. **Tầng dữ liệu sao lưu:** đọc, thay, xoá toàn bộ; siết kiểm key; `BulkError`; đọc và kiểm file.
3. **Trang Cài đặt**, câu FR-37.
4. **Đồng bộ nhiều tab, banner nhắc sao lưu.**
5. **PWA:** icon, manifest, plugin sinh `sw.js`, đăng ký, thông báo bản mới, màn lỗi FR-32, `vercel.json`, bộ test [P].
6. **README** (dòng trạng thái, lệnh, cách gỡ SW khi có sự cố) và README tầng dữ liệu.

### 7.2. Bộ test [P]
Cấu hình Playwright riêng, chạy trên `dist/` của `npm run build` thường. Test tự mở server tĩnh nhỏ bằng Node, đọc rewrite và header từ `vercel.json`, tắt được và đổi được bản build. Dữ liệu tạo qua giao diện, đọc bằng IndexedDB thuần. `npm run test:e2e` chạy bộ cũ, build thường, rồi bộ [P], nên `dist/` để lại là bản phát hành.

### 7.3. File dự kiến (develop được đổi tên)

| Loại | File |
|---|---|
| Thêm | `src/data/backup/*`, `src/features/backup/*`, `src/domain/backup-reminder.ts`, `src/components/settings/*`, `src/features/pwa/*`, `tools/pwa/*` (sinh icon, plugin, mẫu SW), `public/manifest.webmanifest`, `public/icons/*.png`, `playwright.pwa.config.ts`, `tests/pwa/*` |
| Sửa | `src/data/repositories/{types,engine,createRepositories,validation,errors}.ts`, `memory/*`, `indexeddb/openIndexedDbRepositories.ts`, `src/data/index.ts`, `plant-service.ts`, `journal-service.ts`, `SettingsPage.tsx`, `TodayPage.tsx`, `AppRoot.tsx`, `BootScreens.tsx`, `AppLayout.tsx`, `main.tsx`, `index.html`, `vite.config.ts`, `vercel.json`, `package.json` (chỉ `scripts`), `tsconfig.node.json`, 2 README |
| Xoá | `src/components/PagePlaceholder.tsx` nếu không còn ai dùng |

## 8. Quyết định (anh Dien có thể đổi)

| # | Lựa chọn | Lý do | Cách đổi |
|---|---|---|---|
| Q1 | **Tự viết service worker**, không dùng `vite-plugin-pwa` | Nhu cầu nhỏ: lưu sẵn một danh sách, trả `index.html`, chờ người dùng đồng ý. Không thêm cây phụ thuộc Workbox, không phụ thuộc việc plugin theo kịp Vite 8.4.1 (xem ghi chú dưới bảng) | Đổi sang plugin ở chế độ `injectManifest`, giữ URL `/sw.js` để thay được SW cũ |
| Q2 | "Cài đặt được" kiểm bằng CDP có đối chứng, manifest/icon và thử tay | Lighthouse 12 bỏ hạng mục PWA | Ghim Lighthouse 11 chạy tay |
| Q3 | **Không tách route lazy** (xem lại Q14 của T7) | Xem đoạn dưới bảng | Làm ở T10 nếu Performance < 80 |
| Q4 | Không tự cập nhật, tab khác chỉ được báo | Tự tải lại làm mất chữ đang gõ | Cho tự cập nhật khi không có form mở |
| Q5 | Khôi phục làm mới tab khác ngay, bỏ form đang gõ | Form đó thuộc dữ liệu đã bị thay. Giữ lại dễ ghi nhầm vào dữ liệu mới | Hiện màn chặn có nút |
| Q6 | Ngày tắt banner ở `localStorage` | Là tuỳ chọn của máy. Thêm trường Settings phải tăng schema, khiến không quay lui bản deploy được. Mất thì chỉ hiện lại banner | Thêm trường Settings, schema 3 |
| Q7 | Sau khôi phục, `lastBackupAt` = ngày của file | Đúng sự thật: dữ liệu trên máy đang có bản sao từ ngày đó | Đặt `null` để nhắc ngay |
| Q8 | Chấp nhận file thiếu ảnh, có báo số lượng | File là cơ hội cứu dữ liệu cuối cùng. File app tự tạo phải luôn nhập lại được | Từ chối ở bước kiểm |
| Q9 | Chỉ kiểm MIME khai báo, không kiểm byte đầu ảnh | Ảnh hỏng sẵn trong kho sẽ làm cả bản sao lưu bị từ chối. Ảnh chỉ hiện qua `<img>` nên không chạy mã | Thêm kiểm byte đầu |
| Q10 | Giới hạn 300 MB, khoảng 400 ảnh | Tránh treo điện thoại, vẫn trên mức 200 ảnh của kế hoạch gốc | Đổi một hằng số |
| Q11 | Giữ JSON, ảnh base64 | AC yêu cầu `.json`. File to thêm khoảng 1/3 | ZIP ở bản sau |
| Q12 | File **không mã hoá**, có dòng nhắc "File chứa ghi chú và ảnh của bạn, hãy cất ở nơi riêng tư." | Mật khẩu quên là mất hết | Thêm tuỳ chọn mật khẩu |
| Q13 | Ghi `lastBackupAt` ngay khi tạo xong file | Trình duyệt không báo đã lưu thật. Thông báo yêu cầu kiểm tra file | Hỏi "Bạn đã thấy file chưa?" |
| Q14 | Cây đã kết thúc vẫn tính cho banner | Nhật ký của nó cũng mất được | Lọc cây đang trồng |
| Q15 | Banner hiện ngay khi có cây đầu tiên | Đúng nghĩa đen AC-T8-7 | Chờ vài ngày sau khi tạo cây |
| Q16 | Gõ "XOÁ", nhận cả "XÓA", "xoa" | Bộ gõ đặt dấu khác nhau, không nên làm khó | So khớp chặt |
| Q17 | Xoá dữ liệu trong bảng, không xoá DB | Quy tắc T2; xoá DB bị tab khác chặn | Không nên đổi |
| Q18 | Không sửa 2 dòng StageHistory mở có sẵn | Không ảnh hưởng hiển thị (T7), tự hết ở lần chuyển kế. Sửa sẽ làm round-trip không giống hệt | Bước migration gộp dòng trùng |
| Q19 | Thiếu file thì 404, không đặt `immutable` | Lộ đúng lỗi, tránh lưu nhầm HTML thành JS | Thêm header cho `/assets/*` |
| Q20 | Build e2e không đăng ký SW, SW kiểm ở bộ riêng | Test cũ không đổi hành vi. SW được kiểm trên đúng bản phát hành | Đăng ký cả hai |
| Q21 | Commit PNG, tạo bằng Chromium của Playwright | Vercel không cần trình duyệt, không thêm dependency | Thay file PNG |
| Q22 | Không có nút "Cài app" riêng | iOS không hỗ trợ; trình duyệt Android đã có lời mời sẵn | Bắt `beforeinstallprompt` |
| Q23 | Không tự sao lưu dữ liệu cũ trước khi khôi phục | Tự tải file dễ gây hiểu nhầm, có thể thiếu bộ nhớ. Có gợi ý ở FR-8 | Tự tải trước khi ghi |
| Q24 | "Quá 14 ngày" và "7 ngày" tính theo ngày lịch | Dễ hiểu, không phụ thuộc giờ | Tính theo giờ |

**Ghi chú Q1:** phiên phân tích này không có công cụ chạy lệnh, nên **chưa chạy được** `npm view vite-plugin-pwa peerDependencies`. Tìm kiếm web cho thấy có issue #923 "Add Vite 8 support to peerDependencies" và bản 1.3.0, nhưng chưa đọc được nội dung. Q1 không phụ thuộc kết quả này. Nếu muốn đổi sang plugin thì phải chạy lệnh trên trước và không dùng `--legacy-peer-deps`.

**Q3, kết luận: KHÔNG làm.**
- Lợi ích nhỏ: app khoảng 173 kB, SW lưu sẵn mọi file nên tổng tải không giảm, và từ lần mở thứ hai đọc từ máy.
- Không lazy thì tab đang mở đã có đủ mã. SW mới xoá kho file cũ cũng không làm hỏng tab cũ, nên FR-31.4 mới an toàn.
- Có lazy thì tab cũ có thể xin chunk đã bị xoá cả trên server lẫn trong kho, phải thêm màn báo lỗi tải chunk và giữ nhiều phiên bản kho.
- Vẫn sửa `vercel.json` (FR-34), vì HTML trả thay cho JS cũng làm hỏng việc cài SW.
- Nếu T8 làm chunk vượt 500 kB thì dừng và hỏi điều phối.

## 9. Lệnh kiểm

```bash
cd /home/user/plant-care-app
npm run lint
npm run format:check
npm run typecheck
npm test
npm run test:e2e      # bộ cũ, rồi build thường, rồi bộ PWA
npm run build
grep -rl "__PLANT_CARE_E2E__" dist/ ; echo "exit=$?"   # phải là exit=1
```

## 10. Giả định và rủi ro
- **RR1 (cao) - SW lỗi khó gỡ:** SW đã cài sống trên máy người dùng, deploy lại bản cũ không gỡ được. Giảm thiểu: cài tất cả hoặc không, `sw.js` không bị cache, README có mẫu SW tự gỡ. URL `/sw.js` không được đổi.
- **RR2 (cao) - iOS chưa kiểm được bằng máy:** tải file trong app đã cài có thể khác Safari. Vì vậy có "Chia sẻ file" và "Tải lại file", và bảng 6.1.
- **RR3 (cao) - iPhone tách kho dữ liệu** giữa Safari và app đã cài. Người dùng cài xong thấy trống có thể tưởng mất dữ liệu. Giảm thiểu: hướng dẫn ở 4.7. Cần xác nhận trên máy thật.
- **RR4 (trung bình) - Bộ nhớ điện thoại:** file gần 300 MB có thể làm tab bị đóng khi đọc. Dữ liệu cũ vẫn còn vì chưa mở transaction.
- **RR5 (trung bình) - Khôi phục cần chỗ cho cả dữ liệu cũ và mới** tới khi transaction xong, nên máy gần đầy có thể bị từ chối dù dữ liệu mới vừa đủ.
- **RR6 (trung bình) - `getInstallabilityErrors` có thể không hoạt động ở Chromium headless** của container. Đã có đối chứng và phương án thay (8b).
- **RR7 (thấp) - Header và rewrite của Vercel** chỉ được mô phỏng khi test. Dòng cuối bảng 6.1 kiểm trên bản deploy thật.
- **RR8 (thấp) - `endPlant` và `createPlant` vẫn nhiều transaction.** Kết thúc cây đúng lúc tab khác chuyển giai đoạn, hoặc tạo cây đúng lúc tab khác khôi phục, có thể để lại dữ liệu lệch. Nên có ticket riêng.
- **RR9 (thấp) - Duyệt ẩn danh** có thể báo đầy bộ nhớ dai dẳng (T7). Lưu sẵn file app làm dùng thêm khoảng 1 MB.
- **G1:** một thiết bị một người dùng, dưới 50 cây.
- **Chia nhỏ nếu cần:** (a) bước 1; (b) bước 2-4; (c) bước 5. Mỗi phần merge riêng được, nghiệm thu chung.
