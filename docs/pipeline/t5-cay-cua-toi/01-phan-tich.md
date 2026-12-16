# Phân tích T5 - Cây của tôi, tiến trình, kết thúc/xoá (M2) - F04, F05, F09, F12

> Trạng thái: **sẵn sàng cho develop**. Các điểm chưa chốt với người dùng được tự chọn theo phương án ít rủi ro, ghi ở mục 8 (quyết định Q1-Q20). Người dùng có thể đổi.
>
> Tài liệu gốc:
> - `docs/pipeline/plant-care-mvp/01-phan-tich.md`: mục 6 (luồng A, C, E), 7.2, 9, 10 (R1, R3, R7, R8, R11), task T5 (AC-T5-1 … AC-T5-8), T6, T7.
> - `docs/pipeline/t2-tang-du-lieu/01-phan-tich.md`: interface repository, R8 ở tầng dữ liệu.
> - `docs/pipeline/t3b-noi-dung-thu-vien/01-phan-tich.md` mục 10 (hệ quả cho T5/T6).
> - `docs/pipeline/t4-thu-vien-cay/01-phan-tich.md`: Q1 (hợp đồng URL `/my-plants/new?species=<slug>`), FR-5/FR-9/FR-29.

## 1. Mục tiêu

- **Cho ai:** người mới trồng cây (P1) và người đã trồng vài cây (P2).
- **Vấn đề:** người dùng đã chọn được cây trong thư viện nhưng chưa thể "trồng" cây đó trong app, chưa biết cây mình đang ở giai đoạn nào, ngày thứ mấy, khi nào chuyển giai đoạn. Lần đầu mở app cũng chưa được cảnh báo rằng dữ liệu chỉ nằm trên máy.
- **Kết quả:**
  - Màn chào mừng lần đầu (F12).
  - Form tạo "cây của tôi" thật ở `/my-plants/new?species=<slug>`, thay trang giữ chỗ của T4. Đóng AC-T4-8.
  - Danh sách `/my-plants` (Đang trồng / Lịch sử), trang chi tiết `/my-plants/:plantId`, trang sửa.
  - Theo dõi tiến trình (giai đoạn, ngày thứ N, tiến độ, ngày dự kiến chuyển), chuyển giai đoạn (R3), kết thúc (R7), xoá (R8).
- **Nguyên tắc:** mọi thông tin chăm sóc hiển thị đều lấy từ dữ liệu nội dung có nguồn (accessor `src/content/library.ts`). App không tự đặt thông tin chăm sóc nào không có nguồn. Dữ liệu thiếu thì hiện trạng thái trống hoặc ghi chú về hành vi app, không bịa.

## 2. Hiện trạng liên quan (đã khảo sát)

- **Route** (`src/app/routes.tsx`): `/my-plants` (giữ chỗ), `/my-plants/new` (giữ chỗ của T4, khai báo trước `:plantId`), `/my-plants/:plantId` (giữ chỗ, hiện "Mã cây"). `/` chuyển hướng `/today` (T6 đổi).
- **Tầng dữ liệu** (`src/data/repositories/types.ts`):
  - `UserPlant`: `speciesSlug`, `name`, `startDate`, `plantingMethod`, `location` (null được), `coverPhotoId`, `currentStageKey`, `stageEnteredOn`, `status` (`active|harvested|dead|other`), `endReason`, `endedOn`.
  - Ràng buộc chéo: `status = active` khi và chỉ khi `endedOn = null`. `active` thì `endReason = null`.
  - `StageHistory` (`enteredOn`, `exitedOn` null = đang diễn ra). `CareTask` có `stageKey`, `status` (`pending|done|skipped|cancelled`), `origin`.
  - `plants.delete` đã xoá kèm dữ liệu con và ảnh không còn tham chiếu trong 1 transaction (R8, contract test T2). `coverPhotoId` được tính là tham chiếu ảnh.
  - `Settings.welcomeSeenAt` có sẵn cho F12.
  - Lỗi `QUOTA_EXCEEDED`, `STORAGE_UNAVAILABLE`, `NOT_FOUND`, `VALIDATION` có sẵn.
  - Repository không có transaction nhiều bảng cho thao tác "tạo cây + lịch sử giai đoạn + ảnh".
- **Nội dung** (bản beta 3 cây). Mỗi cây có **đúng 1 cách trồng**, cách trồng bắt đầu ở giai đoạn 1. Mọi `stages[].tasks` rỗng, không cây nào có `water.frequency`.

  | Cây | Cách trồng (key → giai đoạn bắt đầu) | Giai đoạn (key: thời lượng) |
  |---|---|---|
  | `rau-den` | `gieo-uom-roi-cay` → `gieo-uom` | `gieo-uom` 25–30 ngày; `cay-den-lua-dau` 25–30 ngày; `thu-hoach-hai-tia` 2 tuần (chu kỳ giữa hai lứa) |
  | `hung-que` | `gieo-uom-roi-trong` → `uom-cay-con` | `uom-cay-con` 15–20 ngày; `trong-den-lua-dau` 30 ngày; `thu-hoach-nhieu-dot` 10–15 ngày (chu kỳ giữa hai đợt) |
  | `ot` | `gieo-uom-roi-trong` → `gieo-uom` | `gieo-uom` 30–35 / 32–35 ngày (mâu thuẫn); `trong-hoi-xanh` 5–7 ngày; `phat-trien-den-ra-hoa` 33–40 ngày; `ra-hoa-den-lua-dau` 45–60 ngày |

- **Hàm R11 có sẵn:** `resolveDurationBounds` trong `src/domain/measure.ts` (min nhỏ nhất, max lớn nhất, đổi tuần ra ngày).
- **Hàm hiển thị có sẵn (T4):** `formatValue`, `formatAccessDate` (`src/lib/library-format.ts`), component `GuideStep`, `PlantIllustration`, `MeasureText`.
- **Hook e2e:** `window.__PLANT_CARE_E2E__` (bản build e2e) và `tests/e2e/data-helpers.ts` (`seedSampleData` tạo cây với `speciesSlug: 'rau-muong'`, slug **không** có trong thư viện).
- **Test cũ giả định trang giữ chỗ**, sẽ phải sửa (FR-40):
  - `src/app/routes.test.tsx`: `/my-plants` giữ chỗ, `/my-plants/abc` là trang chi tiết, `/my-plants/new?...` chữ "Form tạo cây đang được xây dựng".
  - `tests/e2e/helpers.ts` (`ROUTES`: `/my-plants/abc` heading "Chi tiết cây của tôi").
  - `tests/e2e/routing.spec.ts` (deep link `/my-plants/abc`), `tests/e2e/layout.spec.ts` (dòng ~75, `/my-plants/abc`).
  - `tests/e2e/t4-thu-vien-cay.spec.ts` (AC-26, AC-27, AC-29), `tests/e2e/qc-t4-independent.spec.ts` (AC-26/27/29), `tests/e2e/t3b-noi-dung-thu-vien.spec.ts` (dòng ~31).
  - **Mọi** e2e mở context trình duyệt mới sẽ gặp màn chào mừng sau T5.

## 3. Phạm vi

### 3.1. Trong phạm vi
1. Màn chào mừng lần đầu (F12, AC-T5-1).
2. Form tạo cây ở `/my-plants/new?species=<slug>` (F04, AC-T5-2, AC-T5-3, AC-T4-8). Có ảnh đại diện tuỳ chọn.
3. Trang `/my-plants`: tab "Đang trồng", tab "Lịch sử", trạng thái rỗng (AC-T5-4).
4. Trang chi tiết `/my-plants/:plantId` (AC-T5-5): tiến trình, các bước của giai đoạn hiện tại, ngày dự kiến chuyển, việc sắp tới (chỉ đọc), các nút hành động, link nguồn.
5. Chuyển giai đoạn theo R3 (AC-T5-6).
6. Kết thúc cây theo R7, xoá cây theo R8 (AC-T5-7).
7. Trang sửa `/my-plants/:plantId/edit`: tên, vị trí, ảnh đại diện (AC-T5-8).
8. Logic thuần (A3) cho tiến trình, R1, R3, R7, kiểm tra form, có unit test.
9. Xử lý ảnh đại diện: kiểm định dạng/kích thước, resize, thumbnail (theo mục 9 kế hoạch gốc). Module dùng lại được cho T7.
10. Cập nhật test và helper e2e cũ (mục 2), helper bỏ qua màn chào mừng.

### 3.2. Ngoài phạm vi
- **Tạo bất kỳ CareTask nào** (từ `tasks` của giai đoạn, từ `water.frequency`, việc kiểm tra chuyển giai đoạn R4, tạo bù R2). Thuộc T6. Xem Q1.
- Đánh dấu Xong / Bỏ qua / Dời việc, trang "Hôm nay", badge (T6).
- Gợi ý "Cây chậm hơn bình thường" (R4, T6).
- Ghi/xem nhật ký, timeline (T7). Nút "Ghi nhật ký" chỉ là chỗ đặt sẵn. Xem Q2.
- Mở lại cây đã kết thúc, quay lại giai đoạn trước, đổi loại cây/cách trồng/ngày bắt đầu sau khi tạo.
- Sao lưu, "Xoá toàn bộ dữ liệu", nhắc sao lưu (T8).
- Đổi trang mặc định `/` (T6).
- Sửa dữ liệu nội dung, schema, whitelist, báo cáo nguồn.

## 4. Yêu cầu chức năng

### 4.1. Quy ước chung
- **FR-1 Ngày:** "hôm nay" là ngày theo lịch của **múi giờ thiết bị**. Mọi ngày lưu dạng `YYYY-MM-DD`. Hiển thị dạng `DD/MM/YYYY`, không lệch ngày ở mọi múi giờ (kể cả UTC và múi giờ âm). Logic thuần nhận "hôm nay" làm tham số (A3).
- **FR-2 Truy cập dữ liệu:** UI chỉ dùng repository (A1) và accessor nội dung (A4). Không import Dexie, không import JSON nội dung trực tiếp. Test B-1, lint boundary T2 và test kiểm import của T4 vẫn pass.
- **FR-3 Không bịa thông tin chăm sóc:** mọi tên giai đoạn, mô tả, bước, dấu hiệu, thời lượng, cách trồng lấy từ nội dung. UI không viết cứng tên cây hay thông tin chăm sóc. Con số duy nhất app tự tính là: "ngày thứ N", "giai đoạn k/n", ngày dự kiến chuyển giai đoạn (từ `duration` theo R11), giai đoạn đề xuất (R1). Đây là quy tắc của app, không phải thông tin cây.
- **FR-4 Cây không còn trong thư viện** (vd `speciesSlug = 'rau-muong'` từ dữ liệu cũ/nhập file) hoặc `currentStageKey`/`plantingMethod` không còn trong nội dung:
  - Không crash, không trắng trang.
  - Hiện tên cây, ghi chú "Không tìm thấy thông tin của loại cây này trong thư viện." (hoặc "…của giai đoạn này…"), ẩn các phần cần nội dung (bước, ngày dự kiến, tiến độ).
  - Vẫn dùng được Kết thúc và Xoá.

### 4.2. Màn chào mừng (F12, AC-T5-1)
- **FR-5:** Sau khi mở dữ liệu thành công, nếu `Settings.welcomeSeenAt = null` thì hiện màn chào mừng **thay cho** nội dung trang, ở **bất kỳ URL nào** được mở đầu tiên. Màn này không có bottom nav.
- **FR-6 Nội dung:** tên app "Vườn Nhà", giới thiệu ngắn (1-3 câu, chỉ nói về chức năng app), thông báo có cụm "Dữ liệu chỉ lưu trên thiết bị này" và gợi ý "Hãy sao lưu định kỳ trong Cài đặt", nút [Bắt đầu]. Có h1. Document title "Chào mừng - Vườn Nhà".
- **FR-7:** Bấm [Bắt đầu]: ghi `welcomeSeenAt` = thời điểm hiện tại, rồi hiện trang của URL đang mở (không đổi URL). Lần mở sau (tải lại, đóng/mở trình duyệt) không hiện lại.
- **FR-8:** Ghi `welcomeSeenAt` lỗi thì hiện lỗi tiếng Việt ngay trên màn chào mừng, nút [Bắt đầu] bấm lại được, không trắng trang.
- **FR-9:** Trong lúc đọc Settings, không nhấp nháy nội dung trang rồi mới hiện màn chào mừng (dùng màn tải hiện có hoặc tương đương).

### 4.3. Form tạo cây `/my-plants/new?species=<slug>` (F04, AC-T5-2, AC-T5-3, AC-T4-8)
- **FR-10 Cây đã chọn:**
  - `species` khớp chính xác slug một cây đã phát hành: hiện form. h1 "Trồng cây mới", title "Trồng cây mới - Vườn Nhà". Dòng "Cây đã chọn: `<name>`" kèm minh hoạ cây và link "Đổi cây" tới `/library`.
  - `species` thiếu, rỗng, sai hoa thường hoặc không có: giữ hành vi T4 (h1 "Trồng cây mới", "Chưa chọn cây hoặc cây không có trong thư viện.", link "Xem thư viện cây" tới `/library`). Không hiện form, không 404.
  - Mục "Cây của tôi" trên bottom nav active.
- **FR-11 Các trường** (mỗi trường có label):

  | Trường | Mặc định | Ràng buộc | Thông báo lỗi tại trường (gợi ý) |
  |---|---|---|---|
  | Tên cây | "`<name>` của tôi" (vd "Ớt của tôi") | Sau khi bỏ khoảng trắng đầu/cuối: 1-50 ký tự (Q18) | "Tên cây cần từ 1 đến 50 ký tự." |
  | Ngày bắt đầu | hôm nay | Từ (hôm nay − 365 ngày) đến (hôm nay + 30 ngày), **tính cả hai đầu**. Bắt buộc, phải là ngày hợp lệ | "Ngày bắt đầu không được trước <DD/MM/YYYY>." / "…không được sau <DD/MM/YYYY>." / "Vui lòng chọn ngày bắt đầu." |
  | Cách trồng | cách trồng đầu tiên của cây | Chỉ liệt kê `plantingMethods` của cây đó (`label`, kèm `description` nếu có). Bắt buộc | "Vui lòng chọn cách trồng." |
  | Giai đoạn hiện tại | theo FR-13 | Chỉ hiện khi ngày bắt đầu trước hôm nay | — |
  | Vị trí | trống | Tuỳ chọn, chữ tự do, sau khi bỏ khoảng trắng: 0-50 ký tự. Trống lưu `null` (Q13) | "Vị trí tối đa 50 ký tự." |
  | Ảnh đại diện | không có | Tuỳ chọn, theo FR-30 | theo FR-30 |

  Cách trồng được hiển thị dạng lựa chọn (radio hoặc tương đương) kể cả khi chỉ có 1 lựa chọn, đã chọn sẵn.
- **FR-12 Kiểm tra và gửi:**
  - Kiểm tra khi bấm [Lưu] (được kiểm thêm khi rời trường). Sai thì không lưu, báo lỗi **ngay dưới trường** sai (gắn `aria-describedby`/`aria-invalid`), focus về trường sai đầu tiên.
  - Trong lúc lưu: nút [Lưu] bị vô hiệu, bấm nhiều lần chỉ tạo **đúng 1** cây.
  - Có nút/link [Huỷ] quay về trang thư viện của cây.
- **FR-13 Giai đoạn ban đầu (R1, AC-T5-3):** gọi `S` là giai đoạn bắt đầu của cách trồng đã chọn (`startStageKey`), `E` = số ngày từ ngày bắt đầu tới hôm nay.
  - Ngày bắt đầu là hôm nay hoặc tương lai: giai đoạn = `S`, ngày vào giai đoạn = ngày bắt đầu. Form hiện dòng "Bắt đầu từ giai đoạn: `<tên S>`", không có ô chọn.
  - Ngày bắt đầu ở quá khứ: app **đề xuất** giai đoạn theo thuật toán Q4:
    - Duyệt các giai đoạn từ `S` theo thứ tự, mỗi giai đoạn lấy `minDays = resolveDurationBounds(duration.values).minDays` (R11, cận nhỏ nhất).
    - Mốc vào giai đoạn thứ j = ngày bắt đầu + tổng `minDays` của các giai đoạn đứng trước nó (tính từ `S`).
    - Giai đoạn đề xuất là giai đoạn có mốc vào muộn nhất mà vẫn ≤ hôm nay. Không vượt quá giai đoạn cuối.
  - Form hiện ô chọn "Giai đoạn hiện tại của cây" gồm **các giai đoạn từ `S` tới giai đoạn cuối**, chọn sẵn giai đoạn đề xuất, kèm chú thích "App đề xuất theo ngày bắt đầu. Bạn có thể chọn lại nếu cây đang ở giai đoạn khác." Lưu với giá trị đang chọn được coi là người dùng xác nhận.
  - Ngày vào giai đoạn đã chọn = min(mốc vào của giai đoạn đó, hôm nay). Chọn `S` thì = ngày bắt đầu.
  - Đổi ngày bắt đầu hoặc cách trồng thì đề xuất được tính lại và ô chọn về giá trị đề xuất mới.
  - Màn hình **không** hiện tổng số ngày cộng dồn hay mốc trung gian (FR-29 của T4).
- **FR-14 Kết quả lưu:**
  - 1 `UserPlant`: `status = 'active'`, `endReason = null`, `endedOn = null`, `speciesSlug`, `name` (đã bỏ khoảng trắng đầu/cuối), `startDate`, `plantingMethod` (= `key` cách trồng), `location`, `coverPhotoId`, `currentStageKey`, `stageEnteredOn` theo FR-13.
  - 1 `StageHistory` cho giai đoạn ban đầu: `enteredOn = stageEnteredOn`, `exitedOn = null`. Không tạo lịch sử giả cho các giai đoạn đã "bỏ qua" (Q4).
  - Có ảnh thì 1 `Photo`.
  - **Không tạo CareTask nào** (Q1).
- **FR-15 Lỗi khi lưu:** lỗi ở bất kỳ bước nào (vd hết quota) thì:
  - Không để lại cây "dở dang": sau lỗi, repository không còn `UserPlant`, `StageHistory`, `Photo` nào của lần lưu đó.
  - Hiện thông báo tiếng Việt trên form. `QUOTA_EXCEEDED`: "Bộ nhớ trình duyệt đã đầy. Hãy xoá bớt ảnh hoặc cây cũ rồi thử lại." Lỗi khác: "Không lưu được cây. Vui lòng thử lại."
  - Dữ liệu người dùng đã nhập trên form được giữ nguyên.
- **FR-16 Sau khi lưu:** chuyển tới `/my-plants/<id mới>` (thay thế lịch sử để nút Back không quay lại form đã gửi). Trang chi tiết hiện thông báo "Đã thêm cây." và "Bước tiếp theo: `<title bước 1 của giai đoạn hiện tại>`" (lấy từ nội dung, Q19).

### 4.4. Danh sách `/my-plants` (F05, AC-T5-4)
- **FR-17:** h1 "Cây của tôi", title "Cây của tôi - Vườn Nhà". Có link/nút "Thêm cây" tới `/library`.
- **FR-18 Tab:** 2 tab "Đang trồng" (mặc định) và "Lịch sử", dùng vai trò tab (`role="tablist"`/`tab`/`tabpanel`, `aria-selected`) hoặc tương đương dễ tiếp cận. Tab đang chọn phản ánh trên URL: `/my-plants` = Đang trồng, `/my-plants?tab=lich-su` = Lịch sử (tải lại vẫn đúng tab). Giá trị `tab` lạ coi như Đang trồng.
- **FR-19 Thẻ "Đang trồng"** (cây `status = active`), sắp theo `createdAt` mới nhất trước. Mỗi thẻ là link tới `/my-plants/<id>`, gồm:
  - ảnh: thumbnail ảnh đại diện; không có ảnh thì minh hoạ của loại cây (`PlantIllustration`); không có cả hai thì icon chung;
  - tên cây (do người dùng đặt) và tên loại cây;
  - tên giai đoạn hiện tại;
  - "Ngày thứ N" (FR-23);
  - thanh tiến độ (FR-24) kèm chữ "Giai đoạn k/n".
- **FR-20 Thẻ "Lịch sử"** (cây `status ≠ active`), sắp theo `endedOn` mới nhất trước. Gồm ảnh, tên, tên loại cây, nhãn trạng thái ("Đã thu hoạch" / "Cây chết" / "Khác"), "Kết thúc ngày DD/MM/YYYY". Không có thanh tiến độ. Là link tới trang chi tiết.
- **FR-21 Trạng thái rỗng:**
  - Không có cây nào đang trồng: "Bạn chưa có cây nào." kèm CTA "Chọn cây trong thư viện" tới `/library`. Không hiện danh sách rỗng.
  - Tab Lịch sử rỗng: "Chưa có cây nào đã kết thúc."
- **FR-22:** Lỗi đọc dữ liệu thì hiện thông báo lỗi tiếng Việt, không trắng trang. Trong lúc tải hiện trạng thái đang tải.

### 4.5. Tiến trình (F05)
- **FR-23 Ngày thứ N:** N = (hôm nay − `startDate`) tính bằng ngày + 1. Ngày bắt đầu là ngày thứ 1. Nếu `startDate` sau hôm nay: hiện "Bắt đầu sau X ngày (DD/MM/YYYY)" thay cho "Ngày thứ N". Đúng qua ranh giới tháng/năm, không lệch theo múi giờ.
- **FR-24 Tiến độ (Q5):** dựa trên **thứ tự giai đoạn**, không dựa trên tổng thời gian. `n` = tổng số giai đoạn của loại cây, `k` = vị trí (1-based) của giai đoạn hiện tại. Phần trăm = round(k / n × 100). Thanh có `role="progressbar"`, `aria-valuemin=0`, `aria-valuemax=100`, `aria-valuenow` = phần trăm, nhãn "Giai đoạn k/n". Ví dụ: rau-den ở giai đoạn 2 → "Giai đoạn 2/3", 67.
- **FR-25 Ngày dự kiến chuyển giai đoạn:** với giai đoạn hiện tại **không phải giai đoạn cuối**, `b = resolveDurationBounds(duration.values)` (R11):
  - Sớm nhất = `stageEnteredOn + b.minDays`, muộn nhất = `stageEnteredOn + b.maxDays`.
  - Hai ngày bằng nhau: "Dự kiến chuyển giai đoạn: DD/MM/YYYY". Khác nhau: "Dự kiến chuyển giai đoạn: từ DD/MM/YYYY đến DD/MM/YYYY".
  - Giai đoạn cuối: không hiện ngày dự kiến, hiện "Đây là giai đoạn cuối." (không dùng `duration` của giai đoạn cuối, vì với rau dền và húng quế đó là chu kỳ giữa hai lứa thu).
  - Không hiện thông báo "chậm hơn bình thường" (T6, R4).

### 4.6. Trang chi tiết `/my-plants/:plantId` (AC-T5-5)
- **FR-26 Không tồn tại:** `plantId` không có trong repository (kể cả đã xoá, chuỗi bất kỳ như `abc`) thì hiện **đúng trang 404 của app** (h1 "Không tìm thấy trang", title "Không tìm thấy trang - Vườn Nhà", link "Về trang Hôm nay", bottom nav vẫn hiện, URL giữ nguyên). Tải lại cũng vậy.
- **FR-27 Phần đầu:** h1 = tên cây, title "`<tên cây>` - Vườn Nhà". Ảnh đại diện (bản resize hoặc thumbnail, có `alt`) hoặc minh hoạ loại cây. Tên loại cây (link tới `/library/<slug>`), cách trồng (`label`), ngày bắt đầu (DD/MM/YYYY), vị trí (nếu có). Link quay lại "Cây của tôi".
- **FR-28 Tiến trình (cây đang trồng):** tên giai đoạn hiện tại, "Giai đoạn k/n" + thanh tiến độ (FR-24), "Ngày thứ N" (FR-23), "Vào giai đoạn này ngày DD/MM/YYYY", ngày dự kiến chuyển (FR-25), `description` của giai đoạn.
- **FR-29 Hướng dẫn giai đoạn hiện tại:**
  - "Dấu hiệu chuyển giai đoạn": danh sách `completionSigns`.
  - "Các bước": mọi `steps` theo thứ tự. Mỗi bước có `title`, "Làm gì". "Vì sao"/"Dấu hiệu làm đúng" chỉ hiện khi có (như FR-27 của T4, không có nhãn rỗng).
  - "Lỗi thường gặp": chỉ khi có `commonMistakes`.
  - Link **"Xem nguồn tham khảo"** tới `/library/<slug>` (được kèm hash tới mục nguồn). Không cần dấu [n] trong từng bước (Q17).
- **FR-30a Tưới nước:** loại cây không có `water.frequency` thì hiện ghi chú về hành vi app: "Chưa có lịch tưới tự động cho cây này. Xem cách tưới trong trang thư viện." (kèm link). Không hiện con số tưới nào. Không coi là lỗi.
- **FR-31 Việc sắp tới (chỉ đọc, Q1):**
  - Liệt kê tối đa 5 CareTask của cây có `status = pending` và `dueDate ≥ hôm nay`, sắp theo `dueDate` tăng dần. Mỗi việc: tiêu đề, ngày đến hạn (DD/MM/YYYY, "Hôm nay" nếu là hôm nay).
  - Không có nút Xong/Bỏ qua/Dời (T6).
  - Không có việc nào: "Chưa có việc nào được lên lịch cho cây này." Đây là trạng thái bình thường với dữ liệu hiện tại.
  - Với dữ liệu hiện tại (không cây nào có mẫu việc), sau khi tạo cây mục này luôn rỗng.
- **FR-32 Các nút (cây đang trồng):** "Chuyển giai đoạn", "Ghi nhật ký", "Sửa", "Kết thúc", "Xoá".
  - "Ghi nhật ký": hiển thị nhưng vô hiệu (`disabled` hoặc `aria-disabled="true"`), kèm chữ "Tính năng nhật ký đang được xây dựng." (Q2).
  - "Chuyển giai đoạn" vô hiệu kèm lý do khi: đang ở giai đoạn cuối ("Đây là giai đoạn cuối.") hoặc hôm nay trước `stageEnteredOn` ("Cây chưa tới ngày bắt đầu.").
- **FR-33 Cây đã kết thúc:** hiện nhãn trạng thái, lý do (nếu "Khác" có ghi chú), "Kết thúc ngày DD/MM/YYYY", ngày bắt đầu, giai đoạn lúc kết thúc. Không có thanh tiến độ, không "Ngày thứ N", không ngày dự kiến. Chỉ có nút "Xoá" và link "Xem nguồn tham khảo". Không có Chuyển giai đoạn / Ghi nhật ký / Sửa / Kết thúc (Q9, Q15).

### 4.7. Chuyển giai đoạn (R3, AC-T5-6)
- **FR-34 (Q8):** bấm "Chuyển giai đoạn" mở hộp thoại xác nhận: "Chuyển sang giai đoạn `<tên giai đoạn kế tiếp>`?", kèm danh sách `completionSigns` của giai đoạn hiện tại. Nút [Chuyển] và [Huỷ]. Chỉ chuyển sang **giai đoạn kế tiếp** (k+1), không nhảy cóc, không lùi.
- **FR-35 Kết quả khi xác nhận** (ngày chuyển `D` = hôm nay):
  - `UserPlant.currentStageKey` = giai đoạn kế tiếp, `stageEnteredOn = D`.
  - `StageHistory` đang mở (`exitedOn = null`) của giai đoạn cũ: `exitedOn = D`. Tạo bản ghi mới cho giai đoạn kế tiếp: `enteredOn = D`, `exitedOn = null`. Nếu không có bản ghi đang mở (dữ liệu cũ) thì vẫn tạo bản ghi mới, không lỗi.
  - CareTask của cây có `stageKey` = giai đoạn cũ **và** `status = pending` → `cancelled`, `completedAt` giữ `null`.
  - CareTask `done`/`skipped`/`cancelled` giữ nguyên. CareTask `stageKey = null` (người dùng thêm) hoặc thuộc giai đoạn khác giữ nguyên.
  - Không tạo CareTask mới (T6 sẽ móc vào bước này).
- **FR-36:** Ở giai đoạn cuối, logic chuyển giai đoạn **từ chối** (không đổi dữ liệu nào), dù gọi trực tiếp không qua UI. Cây đã kết thúc cũng bị từ chối.
- **FR-37:** Sau khi chuyển, trang chi tiết cập nhật ngay (giai đoạn, bước, tiến độ, ngày dự kiến) và vẫn đúng sau khi tải lại. Lỗi lưu thì báo lỗi, dữ liệu hiển thị giữ như trước.

### 4.8. Kết thúc cây (R7, F09)
- **FR-38:** bấm "Kết thúc" mở hộp thoại chọn lý do (bắt buộc chọn 1): "Đã thu hoạch" → `harvested`, "Cây chết" → `dead`, "Khác" → `other`. Chọn "Khác" thì có ô ghi chú tuỳ chọn, 0-100 ký tự. Nút [Kết thúc cây] và [Huỷ]. Hộp thoại nói rõ: "Cây sẽ chuyển sang tab Lịch sử và không thể tiếp tục theo dõi."
- **FR-39 Kết quả khi xác nhận** (ngày `D` = hôm nay):
  - `UserPlant`: `status` theo lý do, `endedOn = D`, `endReason` = ghi chú đã bỏ khoảng trắng nếu là "Khác" và không rỗng, ngược lại `null`.
  - **Mọi** CareTask `pending` của cây → `cancelled`. Việc khác giữ nguyên.
  - `StageHistory` đang mở → `exitedOn = D`.
  - Nhật ký, ảnh giữ nguyên.
  - Sau đó chuyển về `/my-plants?tab=lich-su` (hoặc ở lại trang chi tiết đã ở trạng thái kết thúc). Cây xuất hiện trong tab Lịch sử, không còn trong Đang trồng.
  - Logic kết thúc từ chối cây đã kết thúc (không đổi dữ liệu).

### 4.9. Xoá cây (R8, F09)
- **FR-40a:** bấm "Xoá" mở hộp thoại xác nhận: "Xoá vĩnh viễn `<tên cây>`? Toàn bộ lịch sử giai đoạn, việc chăm sóc, nhật ký và ảnh của cây sẽ bị xoá và không khôi phục được." Nút [Xoá vĩnh viễn] và [Huỷ]. Áp dụng cho cả cây đang trồng và đã kết thúc.
- **FR-41:** xác nhận thì gọi `plants.delete` (R8). Thành công: chuyển tới `/my-plants` (thay lịch sử), hiện "Đã xoá cây `<tên>`." Truy cập lại URL cũ (gõ lại, Back, tải lại) là 404 của app.
- **FR-42:** [Huỷ] hoặc đóng hộp thoại (Esc) thì không đổi dữ liệu. Xoá lỗi thì báo lỗi, dữ liệu còn nguyên (đã bảo đảm ở T2).
- **FR-43 Hộp thoại chung:** có `role="dialog"`/`alertdialog`, `aria-modal`, tiêu đề, focus vào trong khi mở, Esc đóng, trả focus về nút đã mở. Nút trong lúc đang xử lý bị vô hiệu (chống bấm hai lần).

### 4.10. Sửa cây (AC-T5-8)
- **FR-44:** route `/my-plants/:plantId/edit`, h1 "Sửa cây", title "Sửa cây - Vườn Nhà". Chỉ cho cây đang trồng. Cây đã kết thúc: hiện "Cây đã kết thúc, không sửa được." và link về trang chi tiết. `plantId` không tồn tại: 404 của app.
- **FR-45 Trường:** tên (ràng buộc như FR-11), vị trí (như FR-11), ảnh đại diện: giữ / thay ảnh khác / bỏ ảnh. Giá trị ban đầu là giá trị hiện tại. Không có trường loại cây, ngày bắt đầu, cách trồng, giai đoạn.
- **FR-46 Lưu:** chỉ cập nhật `name`, `location`, `coverPhotoId`. Thay hoặc bỏ ảnh thì ảnh cũ bị xoá nếu không còn ai tham chiếu. **Không** đổi `startDate`, `plantingMethod`, `currentStageKey`, `stageEnteredOn`, `status`, và **không** đổi bất kỳ CareTask, StageHistory nào. Xong thì về trang chi tiết với dữ liệu mới. [Huỷ] về trang chi tiết, không đổi gì. Lỗi như FR-15 (ảnh mới đã tạo bị dọn nếu cập nhật cây thất bại).

### 4.11. Ảnh đại diện (dùng ở FR-11, FR-45)
- **FR-30 (ảnh):**
  - Chọn 1 file qua `<input type="file" accept="image/*">` (trên điện thoại chọn được camera hoặc thư viện ảnh).
  - Nhận JPEG/PNG/WebP. HEIC nếu trình duyệt giải mã được. Không giải mã được hoặc không phải ảnh: "Không đọc được ảnh này. Hãy chọn ảnh JPEG, PNG hoặc WebP."
  - File > 10 MB (10 × 1024 × 1024 byte): "Ảnh quá lớn (tối đa 10MB)." Không crash.
  - Lưu bản resize cạnh dài ≤ 1600px và thumbnail cạnh dài ≤ 400px, giữ tỉ lệ, không phóng to ảnh nhỏ hơn. `width`/`height` lưu đúng kích thước bản resize.
  - Có xem trước ảnh đã chọn và nút "Bỏ ảnh".
  - Ảnh có `alt` (vd "Ảnh của `<tên cây>`").
  - Module xử lý ảnh đặt ở chỗ T7 dùng lại được (không gắn vào component form).

### 4.12. Route và điều hướng
- **FR-47:** route mới `/my-plants/:plantId/edit`. `/my-plants/new` vẫn được ưu tiên hơn `:plantId`. Mọi trang `/my-plants/**` làm mục "Cây của tôi" active. `/my-plants/a/b` (không phải `edit`) vẫn là 404 như T1.

### 4.13. Cập nhật test và tài liệu cũ
- **FR-40:** sửa các test ở mục 2 theo hành vi mới, **không xoá ý kiểm tra** của T1/T2/T3b/T4:
  - Deep link + tải lại URL sâu `/my-plants/<id>`: dùng cây thật (tạo qua hook hoặc qua form) và kỳ vọng h1 là tên cây; giữ thêm một ca `/my-plants/abc` kỳ vọng 404 của app.
  - `/my-plants/new?species=<slug>` kỳ vọng form (không còn chữ "Form tạo cây đang được xây dựng"). Ca `species` không hợp lệ giữ nguyên kỳ vọng.
  - Có fixture/helper e2e dùng chung để **bỏ qua màn chào mừng** (vd ghi `welcomeSeenAt` qua hook trước khi kiểm tra, hoặc bấm [Bắt đầu]) cho các spec không kiểm F12. Spec kiểm F12 không dùng helper này.
  - Unit test render route (`routes.test.tsx`) cung cấp repository in-memory có `welcomeSeenAt` khác null.

## 5. Yêu cầu phi chức năng

- **NFR-1 Responsive:** ở 360px các trang `/my-plants` (2 tab, có ≥ 2 cây), `/my-plants/new?species=<mỗi slug>` (kể cả khi đang hiện lỗi và ô chọn giai đoạn), `/my-plants/<id>` (đang trồng và đã kết thúc), `/my-plants/<id>/edit`, màn chào mừng, các hộp thoại: không cuộn ngang. Ở 1024px, 1440px không vỡ bố cục, nội dung cuối trang không bị bottom nav che.
- **NFR-2 Vùng chạm ≥ 44×44px:** nút [Bắt đầu], [Lưu], [Huỷ], tab, thẻ cây, các nút hành động, nút trong hộp thoại, lựa chọn cách trồng/lý do kết thúc.
- **NFR-3 Truy cập:** mọi trường có label, lỗi gắn với trường, một h1 mỗi trang, thanh tiến độ có giá trị ARIA, hộp thoại theo FR-43, ảnh có alt.
- **NFR-4 Ngôn ngữ:** toàn bộ chữ của app là tiếng Việt, đời thường.
- **NFR-5 Bảo mật/riêng tư:** tên, vị trí, ghi chú lý do hiển thị dạng text (chuỗi `<script>`/HTML hiện nguyên văn, không thực thi). Không `dangerouslySetInnerHTML`. Không gửi dữ liệu người dùng ra ngoài, không request tới origin ngoài khi dùng các trang này. URL ảnh tạo từ Blob được giải phóng khi không dùng (không rò rỉ object URL rõ rệt).
- **NFR-6 Console sạch:** không lỗi/cảnh báo console (kể cả React `key`, `act`) khi tạo, xem, chuyển giai đoạn, sửa, kết thúc, xoá.
- **NFR-7 Hiệu năng:** với 20 cây, `/my-plants` hiện danh sách < 1s sau khi app đã tải (đo thô trong e2e, không cần Lighthouse). Không thêm dependency runtime mới nếu không cần.

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)

Ký hiệu: **[U]** unit test (Vitest), **[E]** e2e (Playwright, các viewport đã cấu hình), **[R]** review mã/thủ công. Mỗi AC phải có test hoặc bước review tương ứng ghi trong develop log. Test e2e phụ thuộc ngày dùng đồng hồ cố định (vd `page.clock`) hoặc tính ngày kỳ vọng từ "hôm nay" của trình duyệt, không viết cứng ngày thật.

### A. Màn chào mừng (AC-T5-1)
- [ ] **AC-T5-1a [E]:** Context mới, mở `/today`: thấy màn chào mừng (h1, cụm "Dữ liệu chỉ lưu trên thiết bị này", cụm "sao lưu", nút [Bắt đầu]), không có bottom nav. Mở `/library/ot` ở context mới khác cũng thấy màn chào mừng.
- [ ] **AC-T5-1b [E]:** Bấm [Bắt đầu]: hiện trang của URL đang mở (URL không đổi). Tải lại, rồi đóng context giữ storage (hoặc mở trang mới cùng context) và mở lại: không hiện màn chào mừng. Settings có `welcomeSeenAt` khác null.
- [ ] **AC-T5-1c [U]:** Repository in-memory: `welcomeSeenAt = null` → hiện màn chào mừng; khác null → hiện trang. Ghi Settings lỗi → hiện thông báo lỗi, nút [Bắt đầu] vẫn bấm được, không crash.

### B. Form tạo cây (AC-T5-2, AC-T5-3, AC-T4-8)
- [ ] **AC-T5-2a [E] (đóng AC-T4-8):** Từ `/library/hung-que` bấm "Trồng cây này" → URL `/my-plants/new?species=hung-que`, h1 "Trồng cây mới", "Cây đã chọn: Húng quế", ô tên có giá trị "Húng quế của tôi", ô ngày = hôm nay, cách trồng "Gieo ươm rồi trồng cây con" đã chọn sẵn, mục "Cây của tôi" active.
- [ ] **AC-T5-2b [E/U]:** Danh sách cách trồng trên form của mỗi cây bằng đúng tập `plantingMethods` của cây đó trong dữ liệu (số lượng và nhãn tính từ dữ liệu trong test, không viết cứng). **[U]** với fixture cây có 2 cách trồng: hiện đúng 2 lựa chọn, không có cách trồng của cây khác.
- [ ] **AC-T5-2c [U]:** Kiểm tra tên: "" và "   " lỗi; 1 ký tự hợp lệ; 50 ký tự hợp lệ; 51 ký tự lỗi; "  Ớt  " lưu "Ớt"; tên tiếng Việt có dấu 50 ký tự (dạng NFC và dạng tổ hợp NFD) hợp lệ.
- [ ] **AC-T5-2d [U]:** Kiểm tra ngày với hôm nay cố định (gồm một ca qua ranh giới năm và năm nhuận): hôm nay−365 hợp lệ, hôm nay−366 lỗi, hôm nay+30 hợp lệ, hôm nay+31 lỗi, rỗng/ngày không có thật lỗi. Vị trí: 50 ký tự hợp lệ, 51 lỗi, toàn khoảng trắng → `null`.
- [ ] **AC-T5-2e [E]:** Xoá trống tên và đặt ngày = hôm nay+31 rồi bấm [Lưu]: không chuyển trang, không có cây nào được tạo (kiểm qua hook), mỗi trường sai có thông báo lỗi ngay dưới trường đó và `aria-invalid="true"`. Sửa đúng rồi lưu thì thành công.
- [ ] **AC-T5-2f [E]:** `/my-plants/new`, `?species=`, `?species=rau-muong`, `?species=RAU-DEN`: hiện "Chưa chọn cây hoặc cây không có trong thư viện." và link "Xem thư viện cây", không có form, không phải 404.
- [ ] **AC-T5-2g [E]:** Tạo cây `ot` với giá trị mặc định: chuyển tới `/my-plants/<uuid>`, h1 "Ớt của tôi", có "Đã thêm cây." và "Bước tiếp theo: `<title bước 1 của giai đoạn gieo-uom>`" (lấy từ dữ liệu trong test). Qua hook: đúng 1 UserPlant (`status` active, `currentStageKey` `gieo-uom`, `stageEnteredOn` = hôm nay), đúng 1 StageHistory đang mở, **0 CareTask**. Bấm Back không quay lại form đã gửi để tạo cây lần hai.
- [ ] **AC-T5-2h [E]:** Bấm [Lưu] liên tiếp nhanh 2-3 lần: chỉ có 1 cây được tạo.
- [ ] **AC-T5-2i [U]:** Lưu lỗi (repository in-memory tiêm lỗi `QUOTA_EXCEEDED` ở bước tạo StageHistory, và ở bước tạo Photo): hiện thông báo hết bộ nhớ, sau lỗi repository không còn UserPlant/StageHistory/Photo nào mới, các ô trên form giữ giá trị đã nhập.
- [ ] **AC-T5-3a [U] (R1):** Hàm đề xuất giai đoạn với dữ liệu thật, hôm nay cố định:
  - `rau-den`, bắt đầu hôm nay → `gieo-uom`, ngày vào = hôm nay.
  - `rau-den`, bắt đầu hôm nay−24 → `gieo-uom`, ngày vào = ngày bắt đầu.
  - `rau-den`, hôm nay−25 → `cay-den-lua-dau`, ngày vào = ngày bắt đầu+25 (= hôm nay).
  - `rau-den`, hôm nay−30 → `cay-den-lua-dau`, ngày vào = ngày bắt đầu+25.
  - `rau-den`, hôm nay−60 → `thu-hoach-hai-tia`, ngày vào = ngày bắt đầu+50.
  - `ot`, hôm nay−100 → `ra-hoa-den-lua-dau`, ngày vào = ngày bắt đầu+68 (min của giai đoạn mâu thuẫn là 30 theo R11).
  - `ot`, hôm nay−365 → vẫn là giai đoạn cuối, không vượt.
  - `hung-que`, hôm nay−44 → `trong-den-lua-dau`; hôm nay−45 → `thu-hoach-nhieu-dot`.
  - Bắt đầu hôm nay+10 → giai đoạn bắt đầu, ngày vào = hôm nay+10.
  - Fixture có giai đoạn tính bằng tuần và cách trồng bắt đầu ở giai đoạn 2: không bao giờ đề xuất giai đoạn đứng trước giai đoạn bắt đầu.
  - Chọn lại giai đoạn khác: ngày vào = min(mốc vào của giai đoạn đó, hôm nay).
- [ ] **AC-T5-3b [E]:** Form `rau-den`, đặt ngày bắt đầu = hôm nay−30: xuất hiện ô "Giai đoạn hiện tại của cây" chọn sẵn "Cấy và chăm đến lứa thu đầu", có chú thích đề xuất, chỉ gồm 3 giai đoạn của rau dền. Đổi sang "Thu hoạch hái tỉa nhiều lứa" rồi lưu: trang chi tiết hiện giai đoạn đó, "Ngày thứ 31". Đặt lại ngày = hôm nay: ô chọn biến mất, hiện "Bắt đầu từ giai đoạn: Gieo ươm cây con".
- [ ] **AC-T5-3c [R]:** Form không hiện tổng số ngày cộng dồn hay mốc trung gian.

### C. Danh sách `/my-plants` (AC-T5-4)
- [ ] **AC-T5-4a [E]:** Chưa có cây: tab "Đang trồng" hiện "Bạn chưa có cây nào." và CTA tới `/library` (bấm tới đúng `/library`). Tab "Lịch sử" hiện "Chưa có cây nào đã kết thúc."
- [ ] **AC-T5-4b [E]:** Có 2 cây đang trồng (1 có ảnh đại diện, 1 không) và 1 cây đã kết thúc: tab "Đang trồng" có đúng 2 thẻ, mới tạo trước; mỗi thẻ có ảnh (thẻ không ảnh dùng minh hoạ loại cây), tên, tên loại cây, tên giai đoạn, "Ngày thứ N" đúng, thanh tiến độ có `aria-valuenow` đúng và chữ "Giai đoạn k/n". Bấm thẻ tới đúng trang chi tiết.
- [ ] **AC-T5-4c [E]:** Tab "Lịch sử": có đúng cây đã kết thúc, nhãn trạng thái, "Kết thúc ngày DD/MM/YYYY", không có thanh tiến độ. URL là `/my-plants?tab=lich-su`, tải lại vẫn ở tab Lịch sử. `?tab=xyz` hiện tab Đang trồng.
- [ ] **AC-T5-4d [U]:** Hàm "Ngày thứ N": bắt đầu = hôm nay → 1; hôm nay−30 → 31; 31/12 → 01/01 năm sau = 2; qua 29/02 năm nhuận đúng; bắt đầu tương lai → trạng thái "chưa bắt đầu" kèm số ngày còn lại. Chạy với `TZ=UTC`, `Asia/Ho_Chi_Minh`, `America/Los_Angeles` ra cùng kết quả.
- [ ] **AC-T5-4e [U]:** Hàm tiến độ: rau-den giai đoạn 1/2/3 → 33/67/100; ot 1..4 → 25/50/75/100; stageKey không có trong nội dung → không có tiến độ, không ném lỗi.
- [ ] **AC-T5-4f [E]:** Cây seed qua `seedSampleData` (`speciesSlug: 'rau-muong'`, không có trong thư viện) hiện trong danh sách và trang chi tiết với ghi chú "Không tìm thấy thông tin của loại cây này trong thư viện.", không crash; Xoá vẫn dùng được.

### D. Trang chi tiết (AC-T5-5)
- [ ] **AC-T5-5a [E]:** Cây `rau-den` tạo với ngày bắt đầu hôm nay−30 (giai đoạn đề xuất): trang có h1 tên cây; tên giai đoạn "Cấy và chăm đến lứa thu đầu"; "Giai đoạn 2/3"; "Ngày thứ 31"; "Dự kiến chuyển giai đoạn: từ `<hôm nay+20>` đến `<hôm nay+25>`"; "Dấu hiệu chuyển giai đoạn" và đủ số bước của giai đoạn 2 theo dữ liệu (đếm trong test từ dữ liệu); có các nút Chuyển giai đoạn / Ghi nhật ký / Sửa / Kết thúc / Xoá; link "Xem nguồn tham khảo" dẫn tới `/library/rau-den`.
- [ ] **AC-T5-5b [E]:** Cây `hung-que` ở giai đoạn 2 (30 ngày): ngày dự kiến là **một** ngày. Cây ở giai đoạn cuối (vd rau-den giai đoạn 3): không có dòng "Dự kiến chuyển giai đoạn", có "Đây là giai đoạn cuối.", nút "Chuyển giai đoạn" vô hiệu.
- [ ] **AC-T5-5c [U]:** Hàm ngày dự kiến: ot `gieo-uom` vào ngày X → X+30 .. X+35 (R11 trên 2 giá trị mâu thuẫn); rau-den `thu-hoach-hai-tia` (giai đoạn cuối) → không có; fixture giai đoạn 2 tuần không phải cuối → X+14 .. X+14; qua ranh giới năm đúng.
- [ ] **AC-T5-5d [E]:** Mục "Việc sắp tới" của cây mới tạo hiện "Chưa có việc nào được lên lịch cho cây này.". Có ghi chú "Chưa có lịch tưới tự động cho cây này", không có con số tưới nào ngoài văn bản nội dung. Seed qua hook 7 CareTask cho cây (pending hôm nay, pending hôm qua, 4 pending tương lai, 1 done tương lai): mục hiển thị đúng 5 việc pending có hạn từ hôm nay, sắp theo ngày, việc hôm nay ghi "Hôm nay", không có việc quá hạn hay việc done, không có nút Xong/Bỏ qua/Dời.
- [ ] **AC-T5-5e [E]:** Nút "Ghi nhật ký" vô hiệu, có chữ "Tính năng nhật ký đang được xây dựng.", bấm không đổi trang, không ghi dữ liệu.
- [ ] **AC-T5-5f [E+U]:** `/my-plants/abc`, `/my-plants/<uuid không tồn tại>`: 404 của app (h1, title, link "Về trang Hôm nay", bottom nav, URL không đổi), kể cả khi tải lại.
- [ ] **AC-T5-5g [R]:** Bước hướng dẫn thiếu `why`/`successSign` không có nhãn rỗng (dùng lại hành vi T4). Không file nào trong `src/pages`, `src/components`, `src/app` viết cứng tên cây hay thông tin chăm sóc (test AC-17 của T4 vẫn pass và bao phủ file mới).

### E. Chuyển giai đoạn (AC-T5-6)
- [ ] **AC-T5-6a [U] (R3):** Hàm/dịch vụ chuyển giai đoạn trên repository in-memory, cây đang ở giai đoạn A, có CareTask: 2 pending của A, 1 done của A, 1 skipped của A, 1 pending của giai đoạn khác, 1 pending `stageKey = null`, 1 pending của **cây khác** cùng giai đoạn A. Sau khi chuyển với hôm nay = D:
  - cây: `currentStageKey` = giai đoạn kế tiếp B, `stageEnteredOn = D`;
  - đúng 2 việc pending của A thành `cancelled`, `completedAt = null`; mọi việc khác không đổi (so sánh sâu);
  - StageHistory: bản ghi A có `exitedOn = D`, có bản ghi B `enteredOn = D`, `exitedOn = null`; tổng số việc không đổi (không tạo việc mới).
- [ ] **AC-T5-6b [U]:** Ở giai đoạn cuối: gọi chuyển giai đoạn bị từ chối (lỗi/kết quả "không chuyển được"), dữ liệu cây, việc, lịch sử không đổi. Cây đã kết thúc: bị từ chối tương tự. Cây chưa tới ngày bắt đầu (hôm nay < `stageEnteredOn`): bị từ chối.
- [ ] **AC-T5-6c [U]:** Cây không có StageHistory đang mở: chuyển vẫn thành công, tạo bản ghi mới cho giai đoạn kế tiếp.
- [ ] **AC-T5-6d [E]:** Trên trang chi tiết cây `ot` mới tạo: bấm "Chuyển giai đoạn" → hộp thoại nêu "Trồng và hồi xanh" và dấu hiệu chuyển giai đoạn; [Huỷ] không đổi gì; [Chuyển] → trang hiện "Trồng và hồi xanh", "Giai đoạn 2/4", ngày dự kiến mới; tải lại vẫn đúng. Esc đóng hộp thoại, focus về nút.

### F. Kết thúc và xoá (AC-T5-7)
- [ ] **AC-T5-7a [U] (R7):** Kết thúc cây với lý do "Khác" + ghi chú "  Chuyển nhà  ": `status = other`, `endReason = "Chuyển nhà"`, `endedOn = D`. Mọi CareTask pending của cây → cancelled (thuộc mọi giai đoạn và `stageKey = null`); done/skipped giữ nguyên; việc của cây khác không đổi; StageHistory đang mở có `exitedOn = D`; nhật ký và ảnh không đổi. Lý do "Đã thu hoạch"/"Cây chết" → `harvested`/`dead`, `endReason = null`. Kết thúc lần hai bị từ chối, không đổi dữ liệu.
- [ ] **AC-T5-7b [E]:** Kết thúc một cây với "Đã thu hoạch": cây biến khỏi tab Đang trồng, có trong tab Lịch sử với "Đã thu hoạch". Trang chi tiết cây đó chỉ còn nút "Xoá" và link nguồn, không có Chuyển giai đoạn / Ghi nhật ký / Sửa / Kết thúc. `/my-plants/<id>/edit` hiện "Cây đã kết thúc, không sửa được."
- [ ] **AC-T5-7c [E] (R8):** Seed qua `seedSampleData` (cây có ảnh đại diện, StageHistory, 2 CareTask, nhật ký có ảnh) cộng 1 cây khác có ảnh. Mở trang chi tiết cây seed, bấm "Xoá" → hộp thoại; [Huỷ] → dữ liệu còn nguyên. Bấm lại, [Xoá vĩnh viễn] → về `/my-plants`, có "Đã xoá cây …". Qua hook: không còn UserPlant, StageHistory, CareTask, JournalEntry nào của cây đó, `photos.getMany` với 2 id ảnh của nó trả rỗng; cây kia và ảnh của nó còn nguyên. `page.goto` URL cũ và tải lại → 404 của app. Bấm Back về URL cũ → 404 của app.
- [ ] **AC-T5-7d [U]:** Dịch vụ xoá gọi đúng `plants.delete`, sau xoá (in-memory) không còn dữ liệu con hay ảnh không còn tham chiếu; lỗi xoá thì báo lỗi, dữ liệu giữ nguyên.

### G. Sửa (AC-T5-8)
- [ ] **AC-T5-8a [E]:** Trên trang chi tiết bấm "Sửa" → `/my-plants/<id>/edit` với giá trị hiện tại. Đổi tên, vị trí, thêm ảnh rồi lưu → trang chi tiết và thẻ danh sách hiện giá trị mới và ảnh mới. Tên rỗng/51 ký tự → lỗi tại trường, không lưu.
- [ ] **AC-T5-8b [U+E]:** Trước và sau khi sửa (đổi tên, vị trí, thay ảnh, bỏ ảnh): toàn bộ CareTask và StageHistory của cây bằng nhau sâu, `startDate`, `plantingMethod`, `currentStageKey`, `stageEnteredOn`, `status` không đổi.
- [ ] **AC-T5-8c [U/E]:** Thay ảnh hoặc bỏ ảnh: ảnh cũ bị xoá khỏi storage (`photos.getById` trả null) nếu không còn tham chiếu. [Huỷ] không đổi gì. Cập nhật thất bại sau khi đã tạo ảnh mới: ảnh mới được dọn, cây giữ ảnh cũ.

### H. Ảnh
- [ ] **AC-T5-9a [U]:** Hàm tính kích thước đích: 4000×3000 → 1600×1200 (resize) và 400×300 (thumbnail); 3000×4000 → 1200×1600 và 300×400; 800×600 → giữ 800×600 và 400×300; 300×200 → 300×200 cho cả hai (không phóng to). Hàm kiểm file: 10 MB đúng biên hợp lệ, 10 MB + 1 byte lỗi; MIME `text/plain` lỗi.
- [ ] **AC-T5-9b [E]:** Chọn ảnh PNG 3000×2000 (tạo trong test) trên form tạo cây: Photo lưu có `width ≤ 1600`, `height ≤ 1600`, cạnh dài = 1600, thumbnail cạnh dài ≤ 400 (giải mã Blob trong trình duyệt để đo). Chọn file text đổi đuôi `.jpg` → thông báo "Không đọc được ảnh này…", form không crash, vẫn lưu được cây không ảnh.

### I. Phi chức năng và hồi quy
- [ ] **AC-T5-10 [E]:** Ở 360px các trang và trạng thái ở NFR-1 không cuộn ngang (`scrollWidth ≤ clientWidth`). Ở 1024px và 1440px cũng không. Nội dung cuối trang chi tiết không bị bottom nav che.
- [ ] **AC-T5-11 [E]:** Vùng chạm ở NFR-2 có bounding box ≥ 44×44px ở 360px (kiểm ít nhất: [Bắt đầu], [Lưu], một tab, một thẻ cây, nút "Chuyển giai đoạn", nút "Xoá", nút trong hộp thoại).
- [ ] **AC-T5-12 [E]:** Tên cây và vị trí là `<img src=x onerror=alert(1)>` / `<script>…</script>`: hiển thị nguyên văn trên danh sách, chi tiết, hộp thoại; không có dialog `alert`, không thực thi.
- [ ] **AC-T5-13 [E]:** Trên luồng tạo → xem → chuyển giai đoạn → sửa → kết thúc → xoá: không lỗi/cảnh báo console, không request tới origin ngoài.
- [ ] **AC-T5-14 [U/R]:** Logic tiến trình, R1, R3, R7, kiểm form, kích thước ảnh nằm trong module thuần (`src/domain/` hoặc tương đương), không import React/Dexie/repository/accessor, không gọi `new Date()`/`Date.now()` bên trong (nhận "hôm nay" làm tham số). Lint boundary T2 (không import Dexie từ UI) vẫn pass.
- [ ] **AC-T5-15 [E+U]:** Các test cũ đã sửa theo FR-40 vẫn kiểm đủ ý cũ (deep link + tải lại URL sâu không lỗi tải JS/CSS, 404 app cho URL lạ, trang con làm mục cha active, `ROUTES` phản ánh heading mới). Không spec cũ nào bị xoá hay `skip`.
- [ ] **AC-T5-16 [E]:** Với 20 cây seed qua hook, `/my-plants` hiện đủ 20 thẻ trong < 1s kể từ khi điều hướng (sau khi app đã tải).
- [ ] **AC-T5-17:** Tất cả lệnh sau pass, không cảnh báo lint:
  ```bash
  npm run lint
  npm run typecheck
  npm test
  npm run test:e2e
  npm run build
  ```
  Không sửa `src/content/data/**`, whitelist, `docs/content-sources.md`. Bộ kiểm nội dung K1-K13 vẫn pass. Không đổi nghĩa interface repository hiện có (chỉ được thêm).

## 7. Danh sách file/route dự kiến (gợi ý, develop được đổi tên)

| Loại | Đường dẫn | Ghi chú |
|---|---|---|
| Route | `/my-plants` (+ `?tab=lich-su`), `/my-plants/new?species=<slug>`, `/my-plants/:plantId`, `/my-plants/:plantId/edit` (mới) | `src/app/routes.tsx` |
| Logic thuần | `src/domain/local-date.ts` (+test) | cộng ngày, hiệu số ngày, kiểm khoảng ngày, định dạng DD/MM/YYYY |
| Logic thuần | `src/domain/plant-progress.ts` (+test) | ngày thứ N, tiến độ k/n, ngày dự kiến chuyển, đề xuất giai đoạn R1 |
| Logic thuần | `src/domain/plant-lifecycle.ts` (+test) | tính thay đổi cho chuyển giai đoạn R3, kết thúc R7 |
| Logic thuần | `src/domain/plant-form.ts` (+test) | kiểm tên, ngày, vị trí, lý do "Khác" |
| Logic thuần | `src/domain/image-size.ts` (+test) | kích thước resize/thumbnail, kiểm file |
| Dịch vụ | `src/features/my-plants/plant-service.ts` (+test với in-memory) | tạo cây (có dọn khi lỗi), chuyển giai đoạn, kết thúc, xoá, sửa; chỉ dùng repository |
| Tiện ích | `src/lib/today.ts` | lấy "hôm nay" theo múi giờ thiết bị (chỗ duy nhất gọi `new Date()`) |
| Tiện ích | `src/lib/image-resize.ts` | giải mã, resize, tạo Blob (dùng lại cho T7) |
| App | `src/app/WelcomeGate.tsx` (+test) | màn chào mừng, đọc/ghi `welcomeSeenAt` |
| Trang | `src/pages/NewPlantPage.tsx` (viết lại), `MyPlantsPage.tsx`, `PlantDetailPage.tsx`, `EditPlantPage.tsx` (mới) | |
| Component | `src/components/my-plants/*` | thẻ cây, thanh tiến độ, hộp thoại xác nhận, ô chọn ảnh, form tên/vị trí |
| Test e2e | `tests/e2e/t5-cay-cua-toi.spec.ts` (mới), cập nhật `helpers.ts`, `data-helpers.ts` (thêm hàm bỏ qua màn chào mừng, seed nhiều cây/việc), các spec ở mục 2 | |

## 8. Quyết định phạm vi (người dùng có thể đổi)

- **Q1 - Ranh giới với T6 (lịch việc):**
  - T5 **không tạo CareTask nào**: không từ `stages[].tasks`, không từ `water.frequency`, không việc kiểm tra R4, không tạo bù R2. Với dữ liệu hiện tại (tasks rỗng, không có `water.frequency`) thì T6 cũng không tạo việc tưới tự động cho 3 cây này.
  - T5 **có** áp dụng phần huỷ việc của R3 và R7 lên CareTask đã có, để T6 không phải sửa lại logic này. Kiểm bằng việc seed qua repository.
  - "Việc sắp tới" trên trang chi tiết chỉ **đọc** việc pending từ hôm nay (FR-31). Quá hạn, gộp R5, thao tác Xong/Bỏ qua/Dời, R4 "Cây chậm hơn bình thường" thuộc T6.
  - T6 sẽ móc việc tạo lịch vào các điểm: sau khi tạo cây, sau khi chuyển giai đoạn. Develop T5 nên để các điểm này dễ mở rộng (không bắt buộc kiểm).
- **Q2 - "Ghi nhật ký":** nút hiển thị nhưng vô hiệu, kèm "Tính năng nhật ký đang được xây dựng." T7 bật nút và xử lý nhật ký chỉ đọc của cây đã kết thúc. Lý do: AC-T5-5 yêu cầu có nút, nhưng F08 thuộc T7.
- **Q3 - `species` không hợp lệ:** giữ hành vi T4 (thông báo + link thư viện). Form không có ô chọn loại cây; đổi cây bằng link "Đổi cây" về `/library`. Lý do: ít trạng thái, giữ hợp đồng URL của T4.
- **Q4 - R1 khi ngày bắt đầu ở quá khứ:** đề xuất bằng cộng dồn `minDays` (R11, cận nhỏ nhất) từ giai đoạn bắt đầu; người dùng chọn lại trong các giai đoạn từ giai đoạn bắt đầu tới cuối; ngày vào = min(mốc vào, hôm nay); chỉ tạo 1 StageHistory cho giai đoạn ban đầu, không tạo lịch sử giả cho giai đoạn đã qua. Đây là quy tắc tính của app trên dữ liệu có nguồn, không phải thông tin cây mới.
- **Q5 - Tiến độ theo thứ tự giai đoạn (k/n)**, không theo thời gian. Lý do: giai đoạn cuối của rau dền và húng quế có thời lượng là chu kỳ giữa hai lứa, cộng dồn thời gian sẽ ra con số sai và trái FR-29 của T4.
- **Q6 - Ngày thứ N:** ngày bắt đầu là ngày thứ 1. Ngày bắt đầu ở tương lai hiện "Bắt đầu sau X ngày".
- **Q7 - Ngày dự kiến chuyển giai đoạn:** khoảng `[ngày vào + minDays, ngày vào + maxDays]` theo R11. Giai đoạn cuối không có ngày dự kiến.
- **Q8 - Chuyển giai đoạn:** chỉ tiến 1 bước sang giai đoạn kế tiếp, ngày chuyển = hôm nay, có hộp thoại xác nhận. Không lùi, không nhảy cóc, không chọn ngày chuyển khác. Chặn khi cây chưa tới ngày bắt đầu.
- **Q9 - Kết thúc:** 3 lý do theo luồng E; "Khác" có ghi chú tuỳ chọn ≤ 100 ký tự lưu vào `endReason`. Ngày kết thúc = hôm nay. Không mở lại được. Huỷ **mọi** việc pending của cây (R7 nói "việc chờ", không giới hạn giai đoạn). Đóng StageHistory đang mở.
- **Q10 - Xoá:** một bước xác nhận (khác "Xoá toàn bộ dữ liệu" của T8 cần 2 bước). Xoá được cả cây đang trồng và đã kết thúc. Xong về `/my-plants`.
- **Q11 - Ảnh đại diện làm trong T5** (vì F04 và AC-T5-8 có ảnh), theo giới hạn ảnh ở mục 9 kế hoạch gốc. Module xử lý ảnh để T7 dùng lại.
- **Q12 - Màn chào mừng:** hiện ở mọi URL mở đầu tiên, thay cho nội dung, không có bottom nav; sau [Bắt đầu] ở lại URL đang mở. Không có nút "Xem thư viện" riêng (trang Hôm nay rỗng sẽ có CTA ở T6).
- **Q13 - Vị trí:** chữ tự do, tuỳ chọn, ≤ 50 ký tự. Không có danh sách vị trí gợi ý (tránh gợi ý chăm sóc không có nguồn, vd "ban công nắng").
- **Q14 - Tab:** lưu trên URL `?tab=lich-su`. Đang trồng sắp theo ngày tạo mới nhất trước; Lịch sử theo ngày kết thúc mới nhất trước.
- **Q15 - Sửa:** chỉ tên, vị trí, ảnh (đúng AC-T5-8), chỉ cho cây đang trồng. Trang riêng `/my-plants/:plantId/edit`.
- **Q16 - Loại cây không còn trong thư viện:** hiển thị suy giảm theo FR-4, không chặn Kết thúc/Xoá.
- **Q17 - Nguồn trên trang chi tiết:** dùng link "Xem nguồn tham khảo" tới trang thư viện (đúng AC-T5-5), không lặp lại danh sách nguồn và dấu [n] trong từng bước.
- **Q18 - Đếm ký tự tên:** sau khi bỏ khoảng trắng đầu/cuối và chuẩn hoá Unicode NFC, đếm theo code point. Chữ tiếng Việt có dấu tính là 1 ký tự dù gõ ở dạng tổ hợp. Tên được lưu ở dạng NFC.
- **Q19 - "Bước tiếp theo" sau khi tạo cây:** dùng `title` bước 1 của giai đoạn hiện tại trong nội dung, không tự soạn.
- **Q20 - Trang mặc định `/`:** giữ chuyển hướng `/today`. T6 đổi theo AC-T6-2.

## 9. Phụ thuộc
- Repository T2 (`src/data`), hàm `resolveDurationBounds` (`src/domain/measure.ts`), accessor nội dung T4 (`src/content/library.ts`), component T4 (`GuideStep`, `PlantIllustration`), `useDocumentTitle`, `NotFoundPage`, `BootScreens`, hook e2e `__PLANT_CARE_E2E__`.
- T6 dựa vào: `UserPlant.currentStageKey`/`stageEnteredOn`, StageHistory, điểm móc sau tạo cây/chuyển giai đoạn, trạng thái kết thúc (R7: không tạo việc mới cho cây không `active`).
- T7 dựa vào: module xử lý ảnh, nút "Ghi nhật ký".

## 10. Giả định và rủi ro
- **G1:** Nội dung giữ nguyên 3 cây beta. Mọi tính toán đọc từ dữ liệu nên thêm cây không cần sửa code.
- **G2:** Mỗi `startStageKey` trỏ tới giai đoạn hợp lệ (validate T3a/T3b bảo đảm).
- **RR1 (cao) - Màn chào mừng làm hỏng hàng loạt e2e cũ:** mọi context mới sẽ thấy màn chào mừng. Giảm thiểu: helper/fixture dùng chung ở FR-40, AC-T5-15 cấm `skip`/xoá test.
- **RR2 (trung bình) - Tạo cây không nguyên tử:** repository không có transaction nhiều bảng. Giảm thiểu: dọn dữ liệu khi lỗi (FR-15, AC-T5-2i). Nếu develop thấy cần, được **thêm** phương thức repository mới (không đổi nghĩa cái cũ) kèm contract test.
- **RR3 (trung bình) - Lệch ngày do múi giờ:** dùng hàm ngày thuần trên chuỗi `YYYY-MM-DD`, test nhiều `TZ` (AC-T5-4d).
- **RR4 (trung bình) - Resize ảnh khác nhau giữa trình duyệt, jsdom không có canvas:** unit test chỉ kiểm hàm tính kích thước; kiểm resize thật bằng e2e Chromium (AC-T5-9b). Safari iOS kiểm thủ công khi có thể (không chặn T5).
- **RR5 (thấp) - Đề xuất giai đoạn dùng cận nhỏ nhất** có thể đề xuất giai đoạn "đi trước" thực tế. Giảm thiểu: người dùng chọn lại được, có chú thích; và có thể chủ động chuyển/không chuyển giai đoạn.
- **RR6 (thấp) - Task lớn:** nếu cần chia, thứ tự đề xuất: (a) logic thuần + dịch vụ + màn chào mừng; (b) form tạo + danh sách; (c) chi tiết + chuyển/kết thúc/xoá; (d) sửa + ảnh. Phân tích này vẫn nghiệm thu chung.
