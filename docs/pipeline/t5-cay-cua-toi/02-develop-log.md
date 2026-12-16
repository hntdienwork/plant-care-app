# Develop log T5 - Cây của tôi, tiến trình, kết thúc/xoá (vòng 1)

Nhánh: `feature/t5-cay-cua-toi` (từ `main`, sau commit phân tích `16d0013`). Phân tích: `01-phan-tich.md` (AC-T5-1 … AC-T5-17, FR-1 … FR-47, Q1-Q20).

## 0. Cảnh báo / điểm cần review chú ý

Không phát hiện AC mâu thuẫn hay không khả thi. Các điểm tự quyết khi phân tích để ngỏ:

1. **Helper bỏ qua màn chào mừng (RR1, FR-40):** `tests/e2e/fixtures.ts` mở rộng fixture `page`: trước mỗi test, một trang phụ trong CÙNG context mở `/today`, ghi `welcomeSeenAt` qua hook e2e rồi đóng. Các spec cũ chỉ đổi dòng import `test/expect` từ `@playwright/test` sang `./fixtures` (không đổi ý kiểm). `qc-t2-independent.spec.ts` và `storage-errors.spec.ts` giữ import cũ vì không cần (màn lỗi xuất hiện trước màn chào mừng; seed của QC T2 tự ghi `welcomeSeenAt`). Spec F12 (`t5-chao-mung.spec.ts`) cố ý KHÔNG dùng fixture. `qc-t4-independent.spec.ts` ghi "không dùng helper của develop" nhưng phải dùng fixture này vì F12 (FR-40 yêu cầu sửa spec đó); chỉ đổi import và 2 kỳ vọng ở mục 2 của phân tích.
2. **Không có transaction nhiều bảng (RR2):** không thêm phương thức repository. `src/features/my-plants/plant-service.ts` ghi theo thứ tự an toàn và tự dọn/hoàn tác (best effort) khi lỗi: tạo cây (Photo → UserPlant → StageHistory, lỗi thì `plants.delete`/`photos.delete`), chuyển giai đoạn/kết thúc (huỷ việc → đóng lịch sử → [tạo lịch sử mới] → cập nhật cây, lỗi thì hoàn tác ngược lại), sửa (ảnh mới lỗi thì xoá ảnh mới). Nếu chính bước hoàn tác cũng lỗi (vd mất kết nối DB giữa chừng) thì có thể còn sót, đây là giới hạn đã nêu ở RR2.
3. **Đọc Settings lỗi** (không được phân tích quy định): `WelcomeGate` cho vào app luôn, không chặn người dùng.
4. **Nút [Lưu] có `onMouseDown preventDefault`:** nếu để trường đang nhập mất focus khi nhấn chuột, lỗi kiểm-khi-rời-trường (FR-12) hiện ra làm nút dịch xuống và cú click trượt khỏi nút (bắt được bằng e2e AC-T5-2e). Bàn phím/Enter không ảnh hưởng.
5. **Ảnh lưu dạng JPEG** (chất lượng 0.85, nền trắng cho PNG trong suốt), `mimeType` = loại Blob thật. HEIC: thử `createImageBitmap`, không được thì thử qua `<img>` (Safari), vẫn không được thì báo lỗi. Safari iOS chưa kiểm thủ công (RR4).
6. "Xem nguồn tham khảo" trỏ tới `/library/<slug>#nguon-tham-khao` (FR-29 cho phép kèm hash). Router không tự cuộn tới hash khi điều hướng trong app.
7. Thông báo "Đã thêm cây." nằm trong `history.state` nên còn hiện nếu người dùng tải lại ngay trang chi tiết vừa tạo (không sai dữ liệu, chỉ là thông báo).

## 1. File đã thêm/sửa

### Thêm (mã)
| File | Nội dung |
|---|---|
| `src/domain/local-date.ts` | FR-1: ngày `YYYY-MM-DD` tính bằng số nguyên (days-from-civil), không qua `Date`: `isValidLocalDate`, `addDays`, `diffDays`, `compareLocalDates`, `minLocalDate`, `formatDisplayDate` (DD/MM/YYYY), `localDateFromParts`. |
| `src/domain/plant-progress.ts` | FR-23 `dayCount`, FR-24 `stageProgress` (k/n, Q5), FR-25 `expectedTransition` (R11, giai đoạn cuối → null), FR-13/R1 `planInitialStage` + `initialStageEnteredOn` (Q4). |
| `src/domain/plant-lifecycle.ts` | R3 `transitionRefusal`, `planStageTransition`; R7 `planEndPlant`. Chỉ tính thay đổi, không ghi. |
| `src/domain/plant-form.ts` | FR-11/Q18: `validatePlantName` (NFC, trim, đếm code point), `validateLocation`, `validateStartDate` ([hôm nay−365, hôm nay+30]), `validateEndNote` (≤ 100), `startDateBounds`. |
| `src/domain/image-size.ts` | FR-30: `fitWithin`, `photoTargetSizes` (1600/400, không phóng to), `checkImageFile` (10 MB, MIME), thông báo lỗi. |
| `src/lib/today.ts` | Chỗ duy nhất đọc đồng hồ cho "hôm nay" theo múi giờ thiết bị, và `nowIsoString`. |
| `src/lib/image-resize.ts` | `processImageFile`: kiểm, giải mã, vẽ canvas, xuất bản thu nhỏ + thumbnail. Không gắn component, T7 dùng lại. |
| `src/lib/my-plants-format.ts` | Nhãn trạng thái, "Ngày thứ N"/"Bắt đầu sau X ngày (…)", chữ ngày dự kiến, "Hôm nay", ghi chú thiếu nội dung (FR-4). |
| `src/features/my-plants/plant-service.ts` | Dịch vụ: `createPlant`, `transitionStage`, `endPlant`, `deletePlant` (gọi `plants.delete`), `editPlant`, `saveErrorMessage`, `PlantActionRefusedError`. Điểm móc T6 có chú thích. |
| `src/app/WelcomeGate.tsx` | F12: gate đọc `welcomeSeenAt`, màn tải trong lúc đọc, `WelcomeScreen` (h1, giới thiệu, cảnh báo dữ liệu, [Bắt đầu], lỗi ghi). |
| `src/components/my-plants/*` | `BlobImage` (object URL tạo/giải phóng trong effect), `PlantThumb`, `ProgressBar`, `MyPlantCard`, `Dialog` (FR-43), `StageTransitionDialog`, `EndPlantDialog`, `DeletePlantDialog`, `CoverPhotoField`, `FieldError`, `NewPlantForm`, `buttons.ts` (lớp CSS ≥ 44px). |
| `src/pages/EditPlantPage.tsx` | `/my-plants/:plantId/edit` (FR-44 … FR-46). |

### Sửa (mã)
| File | Thay đổi |
|---|---|
| `src/main.tsx` | Bọc `RouterProvider` trong `WelcomeGate` (bên trong `AppRoot`). |
| `src/app/routes.tsx` | Thêm `my-plants/:plantId/edit`. `new` vẫn đứng trước `:plantId`. |
| `src/pages/NewPlantPage.tsx` | Form thật (`NewPlantForm`) khi `species` hợp lệ; giữ nguyên hành vi T4 khi không hợp lệ. |
| `src/pages/MyPlantsPage.tsx` | Danh sách 2 tab (`?tab=lich-su`), thẻ, trạng thái rỗng/lỗi/đang tải, thông báo sau khi xoá. |
| `src/pages/PlantDetailPage.tsx` | Trang chi tiết thật, 404 khi không có cây, tiến trình, hướng dẫn, tưới nước, việc sắp tới, các nút và hộp thoại. |

### Test
| File | Nội dung |
|---|---|
| `src/domain/local-date.test.ts`, `plant-progress.test.ts`, `plant-lifecycle.test.ts`, `plant-form.test.ts`, `image-size.test.ts` | Logic thuần (dự án vitest `content`, môi trường node). |
| `tools/content/t5-domain-purity.test.ts` | AC-T5-14: mọi module `src/domain/*.ts` chỉ import module cùng thư mục, không `new Date(`/`Date.now(`. |
| `src/features/my-plants/plant-service.test.ts` | Dịch vụ với repository in-memory (R3, R7, R8, sửa, dọn khi lỗi). |
| `src/app/WelcomeGate.test.tsx` | AC-T5-1c. |
| `src/components/my-plants/NewPlantForm.test.tsx` | AC-T5-2b (fixture 2 cách trồng), kiểm lỗi khi lưu, AC-T5-2i (form). |
| `src/app/routes.test.tsx` (sửa) | FR-40: render với repository in-memory có `welcomeSeenAt` + `WelcomeGate`; `/my-plants` thật; `/my-plants/<id>` cây thật → h1 tên cây; `/my-plants/abc` và uuid lạ → 404 (AC-T5-5f [U]); `/my-plants/new?species=hung-que` → form (không còn chữ "Form tạo cây đang được xây dựng"); thêm `/my-plants/<id>/edit`, `/my-plants/abc/edit` (404). Mọi ca cũ giữ (chuyển sang async). |
| `tests/e2e/fixtures.ts` (mới) | Fixture bỏ qua màn chào mừng (xem mục 0.1). |
| `tests/e2e/data-helpers.ts` (sửa) | Thêm kiểu hook cần dùng, `browserToday`, `createPlantViaHook`, `createPhotoViaHook`. `seedSampleData` không đổi. |
| `tests/e2e/t5-helpers.ts` (mới) | Đọc dữ liệu nội dung, tính ngày, kiểm cuộn ngang/vùng chạm, `createViaForm`, `makePng`. |
| `tests/e2e/t5-chao-mung.spec.ts`, `t5-form.spec.ts`, `t5-list.spec.ts`, `t5-detail.spec.ts`, `t5-actions.spec.ts` (mới) | E2E T5. |
| `tests/e2e/helpers.ts` | `ROUTES`: `/my-plants/abc` → heading "Không tìm thấy trang". |
| `tests/e2e/routing.spec.ts` | Deep link + tải lại: `/my-plants/abc` kỳ vọng 404 (vẫn kiểm không lỗi JS/CSS, nav fixed); thêm ca cây thật `/my-plants/<id>` (tạo qua hook, h1 = tên cây). |
| `tests/e2e/t4-thu-vien-cay.spec.ts` | AC-27: `/my-plants/abc` → 404 của app, URL giữ, "Cây của tôi" active. |
| `tests/e2e/qc-t4-independent.spec.ts` | AC-26/27: không còn chữ giữ chỗ, ô "Tên cây" = "Húng quế của tôi"; `/my-plants/abc` → 404. Phần kiểm không ghi IndexedDB khi vào form giữ nguyên. |
| `layout.spec.ts`, `persistent-storage.spec.ts`, `data-persistence.spec.ts`, `t3b-noi-dung-thu-vien.spec.ts` | Chỉ đổi import sang `./fixtures`. (`layout` "trang con làm mục cha active" vẫn dùng `/my-plants/abc`: NavLink theo đường dẫn nên vẫn đúng ý.) |

Không có spec cũ nào bị xoá hay `skip`. Không sửa `src/content/data/**`, whitelist, `docs/content-sources.md`, schema, interface repository. Không thêm dependency.

## 2. Bảng AC → bằng chứng

| AC | Bằng chứng |
|---|---|
| AC-T5-1a | e2e `t5-chao-mung` "AC-T5-1a" (`/today` và context mới khác mở `/library/ot`; không có nav; không cuộn ngang; [Bắt đầu] ≥ 44px). |
| AC-T5-1b | e2e "AC-T5-1b" (URL giữ `/library/ot`, tải lại, trang mới cùng context, `welcomeSeenAt` khác null qua hook). |
| AC-T5-1c | `src/app/WelcomeGate.test.tsx` (null → màn chào mừng, có màn tải trước; khác null → trang; ghi lỗi → alert, nút bấm lại được). |
| AC-T5-2a | e2e `t5-form` "AC-T5-2a"; unit `routes.test.tsx`. |
| AC-T5-2b | e2e "AC-T5-2b" × 3 cây (nhãn tính từ JSON); unit `NewPlantForm.test.tsx` (fixture 2 cách trồng, không lẫn cách trồng cây khác). |
| AC-T5-2c | `plant-form.test.ts` "AC-T5-2c" (rỗng, khoảng trắng, 1/50/51, "  Ớt  ", 50 ký tự NFC và NFD). |
| AC-T5-2d | `plant-form.test.ts` "AC-T5-2d" (±365/366, +30/31, qua năm, năm nhuận, ngày không có thật; vị trí 50/51/khoảng trắng). |
| AC-T5-2e | e2e "AC-T5-2e" (không chuyển trang, 0 cây qua hook, lỗi dưới trường gắn `aria-describedby`, `aria-invalid`, focus trường sai đầu tiên, sửa rồi lưu được). |
| AC-T5-2f | e2e "AC-T5-2f" × 4 URL; unit `routes.test.tsx`. |
| AC-T5-2g | e2e "AC-T5-2g" (h1, "Đã thêm cây.", "Bước tiếp theo: <title bước 1>" từ JSON, 1 UserPlant/1 StageHistory mở/0 CareTask, Back về `/library/ot`, vẫn 1 cây, console sạch). |
| AC-T5-2h | e2e "AC-T5-2h" (3 click đồng bộ → 1 cây). |
| AC-T5-2i | `NewPlantForm.test.tsx` "AC-T5-2i" (lỗi ở StageHistory và Photo: thông báo hết bộ nhớ, không còn UserPlant/Photo, mọi ô giữ giá trị, ảnh xem trước còn); `plant-service.test.ts` (lỗi ở StageHistory/Photo/UserPlant). |
| AC-T5-3a | `plant-progress.test.ts` "AC-T5-3a" (đủ các ca ở phân tích + fixture tuần/bắt đầu giai đoạn 2 + chọn lại). |
| AC-T5-3b | e2e `t5-form` "Giai đoạn ban đầu (AC-T5-3b)". |
| AC-T5-3c | [R] `NewPlantForm.tsx` chỉ hiện tên giai đoạn trong ô chọn và chú thích, không hiện mốc/tổng ngày. |
| AC-T5-4a | e2e `t5-list` "AC-T5-4a". |
| AC-T5-4b, 4c | e2e "AC-T5-4b/4c" (thứ tự, ảnh/minh hoạ, tên, loại, giai đoạn, "Ngày thứ N", `aria-valuenow`, "Giai đoạn k/n", tab Lịch sử, `?tab=lich-su` + tải lại, `?tab=xyz`, bấm thẻ). |
| AC-T5-4d | `plant-progress.test.ts` "AC-T5-4d" (đổi `TZ` UTC / Asia/Ho_Chi_Minh / America/Los_Angeles trong cùng tiến trình, kết quả bằng nhau); `local-date.test.ts` (đối chiếu 3000 ngày với lịch Gregory). |
| AC-T5-4e | `plant-progress.test.ts` "AC-T5-4e". |
| AC-T5-4f | e2e "AC-T5-4f" (seed `rau-muong`: thẻ + chi tiết có ghi chú, xoá được, URL cũ 404). |
| AC-T5-5a | e2e `t5-detail` "AC-T5-5a" (tạo qua form, số bước đếm từ JSON, nội dung cuối không bị nav che). |
| AC-T5-5b | e2e "AC-T5-5b". |
| AC-T5-5c | `plant-progress.test.ts` "AC-T5-5c". |
| AC-T5-5d | e2e "AC-T5-5d" (rỗng, ghi chú tưới không có chữ số, 7 việc seed → 5 đúng thứ tự, "Hôm nay", không nút Xong/Bỏ qua/Dời). |
| AC-T5-5e | e2e "AC-T5-5e". |
| AC-T5-5f | e2e "AC-T5-5f" × 2 URL (goto + reload); unit `routes.test.tsx`. |
| AC-T5-5g | [R] Trang chi tiết dùng lại `GuideStep` của T4. `tools/content/t4-boundaries.test.ts` AC-17 tự quét mọi file mới trong `src/pages|components|app`, pass. |
| AC-T5-6a, 6c | `plant-service.test.ts` "AC-T5-6a/6c" (đủ 7 loại việc, so sánh sâu, lịch sử, không tạo việc; không có lịch sử mở; lỗi bước cuối → hoàn tác); `plant-lifecycle.test.ts`. |
| AC-T5-6b | `plant-service.test.ts` "AC-T5-6b" (giai đoạn cuối, đã kết thúc, chưa tới ngày: ném `PlantActionRefusedError`, dữ liệu không đổi). |
| AC-T5-6d | e2e `t5-actions` "Chuyển giai đoạn (AC-T5-6d)" (Huỷ không đổi dữ liệu, Esc trả focus về nút, chuyển + tải lại, lịch sử qua hook). |
| AC-T5-7a | `plant-service.test.ts` "AC-T5-7a"; `plant-lifecycle.test.ts`. |
| AC-T5-7b | e2e "AC-T5-7b". |
| AC-T5-7c | e2e "AC-T5-7c" (Huỷ → dữ liệu như cũ; xoá → hook xác nhận không còn dữ liệu con, 2 ảnh trả rỗng, cây/ảnh khác còn; goto + reload + Back → 404). |
| AC-T5-7d | `plant-service.test.ts` "AC-T5-7d". |
| AC-T5-8a | e2e "Sửa cây (AC-T5-8)". |
| AC-T5-8b | `plant-service.test.ts` "AC-T5-8b/8c" (giữ/thay/bỏ ảnh); e2e cùng test (so sánh sâu CareTask/StageHistory qua hook). |
| AC-T5-8c | `plant-service.test.ts` (ảnh cũ bị xoá, lỗi cập nhật → ảnh mới bị dọn, cây giữ ảnh cũ); e2e (bỏ ảnh → `photos.getById` null, Huỷ không đổi). |
| AC-T5-9a | `image-size.test.ts`. |
| AC-T5-9b | e2e `t5-form` "Ảnh đại diện (AC-T5-9b)" (PNG 3000×2000 tạo bằng canvas; đo Blob bằng `createImageBitmap`: 1600×1067, thumbnail ≤ 400; file text đuôi `.jpg` → thông báo; vẫn lưu cây không ảnh). Chạy ở `desktop-1024` (xử lý ảnh nặng); ca "file không phải ảnh vẫn lưu được" chạy cả 3 viewport. |
| AC-T5-10 | `expectNoHorizontalScroll` ở mọi viewport trong: màn chào mừng, form 3 cây, form khi có lỗi, form có ô chọn giai đoạn, danh sách 2 tab (≥ 2 cây), chi tiết đang trồng/đã kết thúc, trang sửa, 3 hộp thoại. Nội dung cuối trang chi tiết không bị nav che (AC-T5-5a). |
| AC-T5-11 | Ở `mobile-360`: [Bắt đầu], [Lưu], [Huỷ], lựa chọn cách trồng, tab, thẻ cây, "Chuyển giai đoạn", "Xoá", [Chuyển], [Xoá vĩnh viễn], lựa chọn lý do kết thúc. |
| AC-T5-12 | e2e "AC-T5-12" (danh sách, chi tiết, hộp thoại xoá; không dialog `alert`, không có `img[src=x]`). [R] không có `dangerouslySetInnerHTML` (AC-32 T4 vẫn pass). |
| AC-T5-13 | e2e "AC-T5-13" (tạo → chuyển → sửa → kết thúc "Khác" + ghi chú → xoá; `collectProblems` rỗng, không request ra origin ngoài). |
| AC-T5-14 | `tools/content/t5-domain-purity.test.ts`; lint boundary T2 (`npm run lint`, `src/data/lint-boundary.test.ts`) pass. |
| AC-T5-15 | Các spec cũ đã sửa theo mục 1, không spec nào bị xoá/skip; deep link + reload vẫn kiểm lỗi JS/CSS; `ROUTES` phản ánh heading mới. |
| AC-T5-16 | e2e "AC-T5-16" (20 cây qua hook, từ `/today` bấm nav tới khi đủ 20 thẻ, < 1000 ms). |
| AC-T5-17 | Mục 3. |
| AC-T4-8 | Đóng bởi AC-T5-2a, 2g. |

## 3. Lệnh đã chạy (vòng 1)

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Pass, 0 cảnh báo. |
| `npm run typecheck` | Pass. |
| `npm test` | 41 file, 821 test pass. |
| `npm run build` | Pass (validate nội dung + `vite build`). |
| `npm run test:e2e` | 385 passed, 20 skipped (các test chỉ chạy ở 1 viewport bằng `test.skip` theo project, gồm 2 ca AC-T5-9b của T5), 0 failed. |
| `npx prettier --check .` | Pass. |
