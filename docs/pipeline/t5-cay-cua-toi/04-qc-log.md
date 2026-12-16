# QC log - T5 Cây của tôi, tiến trình, kết thúc/xoá - vòng 1

- Commit kiểm: `1323cfb` (main, merge `feature/t5-cay-cua-toi`), `HEAD == origin/main` tại thời điểm kiểm.
- Nguồn chân lý: `docs/pipeline/t5-cay-cua-toi/01-phan-tich.md` (AC-T5-1a … AC-T5-17) và AC-T4-8 trong `docs/pipeline/plant-care-mvp/01-phan-tich.md`. Không dựa vào develop/review log (chỉ dùng để tìm file test tương ứng).
- Spec QC độc lập: `tests/e2e/qc-t5-independent.spec.ts`, 10 test x 3 viewport (360 / 1024 / 1440). Không dùng fixture/helper của develop: qua màn chào mừng bằng cách bấm [Bắt đầu] thật; dữ liệu kỳ vọng (tên cây, cách trồng, giai đoạn, số bước, dấu hiệu, `minDays`/`maxDays` theo R11) đọc thẳng từ `src/content/data/plants/*.json`; R1 được tính lại độc lập trong spec; ngày kỳ vọng tính từ "hôm nay" của trình duyệt.
- Chạy `--repeat-each=2`: **60/60 passed** (ổn định). Trong toàn bộ e2e: 30/30 passed.

## Lệnh

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | pass, exit 0, `--max-warnings=0` (kể cả spec QC) |
| `npm run format:check` | pass |
| `npm run typecheck` | pass |
| `npm test` | 41 file, **821/821 pass** |
| `npm run test:e2e` (lần 1, trước khi thêm spec QC) | **385 passed, 20 skipped, 0 fail** |
| `npm run test:e2e` (lần 2, có spec QC) | **415 passed, 20 skipped, 0 fail** |
| `npx playwright test tests/e2e/qc-t5-independent.spec.ts --repeat-each=2` | **60 passed** |
| `npm run build` | pass; "[nội dung] Hợp lệ: 3 cây, 10 nguồn, 70 khối có nguồn". Build lại sau e2e: bundle không chứa `__PLANT_CARE_E2E__`. Chỉ có cảnh báo kích thước chunk > 500 kB của Vite (không phải cảnh báo lint, không chặn) |
| `git diff 4739be9 1323cfb -- src/content/data src/content/whitelist docs/content-sources.md` | rỗng |

20 skipped: 18 là skip theo viewport đã có từ T2/T3 (không đổi trong diff T5), 2 là `t5-form.spec.ts` AC-T5-9b chỉ chạy ở desktop-1024 (test vẫn chạy 1 lần và pass). Không spec cũ nào bị xoá hay thêm `skip` (đã đối chiếu `git diff 4739be9 1323cfb -- tests/`).

## Bảng Pass/Fail

| AC | KQ | Bằng chứng |
|---|---|---|
| AC-T4-8 | Pass | QC e2e: với cả 3 cây, `/library/<slug>` bấm "Trồng cây này" -> `/my-plants/new?species=<slug>`, "Cây đã chọn: <name>", form hiện. |
| AC-T5-1a | Pass | QC e2e: context mới mở `/today` thấy h1, "Vườn Nhà", "Dữ liệu chỉ lưu trên thiết bị này", "sao lưu", nút [Bắt đầu], title "Chào mừng - Vườn Nhà", không có `navigation`. Context mới khác mở `/library/ot` cũng thấy. |
| AC-T5-1b | Pass | QC e2e: bấm [Bắt đầu] URL giữ `/today` (và `/library/ot`), tải lại không hiện lại, trang mới cùng context không hiện lại, `settings.welcomeSeenAt` khác null. |
| AC-T5-1c | Pass | `src/app/WelcomeGate.test.tsx` (pass trong `npm test`). |
| AC-T5-2a | Pass | QC e2e: h1/title "Trồng cây mới", tên "<name> của tôi", ngày = hôm nay, cách trồng đầu tiên checked, "Cây của tôi" `aria-current`, link "Đổi cây" -> `/library`. |
| AC-T5-2b | Pass | QC e2e: số radio = `plantingMethods.length` và đúng nhãn cho mỗi cây; unit `NewPlantForm.test.tsx` fixture 2 cách trồng. |
| AC-T5-2c | Pass | `src/domain/plant-form.test.ts`; QC e2e: "   " và 51 ký tự báo lỗi, 50 ký tự "Ớ" (có dấu) lưu được. |
| AC-T5-2d | Pass | `src/domain/plant-form.test.ts`; QC e2e: hôm nay+31 -> "Ngày bắt đầu không được sau <hôm nay+30>.", hôm nay−366 -> "…không được trước <hôm nay−365>.", hôm nay+30 và hôm nay−365 lưu được; vị trí 51 ký tự -> "Vị trí tối đa 50 ký tự.", vị trí rỗng lưu `null`. |
| AC-T5-2e | Pass | QC e2e: tên trống + ngày hôm nay+31 -> URL không đổi, 0 cây (hook), `aria-invalid="true"` ở cả hai trường, lỗi nằm trong khối trường và gắn qua `aria-describedby`, focus về ô Tên. Sửa đúng thì lưu được. |
| AC-T5-2f | Pass | QC e2e: `/my-plants/new`, `?species=`, `?species=rau-muong`, `?species=RAU-DEN` -> thông báo + link "Xem thư viện cây" (`/library`), không có `form`, h1 không phải 404. |
| AC-T5-2g | Pass | QC e2e: tạo `ot` mặc định -> h1 "Ớt của tôi", "Đã thêm cây.", "Bước tiếp theo: <steps[0].title của giai đoạn bắt đầu>" (từ dữ liệu); hook: 1 cây active, `currentStageKey` = start stage, `stageEnteredOn` = hôm nay, 1 StageHistory, 0 CareTask; Back không về form, vẫn 1 cây. |
| AC-T5-2h | Pass | QC e2e: bấm Lưu 2 lần (lần 2 force) -> 1 cây; develop e2e 3 lần pass. |
| AC-T5-2i | Pass | `src/features/my-plants/plant-service.test.ts`, `NewPlantForm.test.tsx` (pass). |
| AC-T5-3a | Pass | `src/domain/plant-progress.test.ts`; QC e2e tính R1 độc lập từ dữ liệu thật ở mọi ranh giới cộng dồn `minDays` (mốc−1, mốc) và −1/−365 cho cả 3 cây: giai đoạn chọn sẵn khớp; lưu rau-den −30 -> `currentStageKey`/`stageEnteredOn` và StageHistory khớp tính toán độc lập. |
| AC-T5-3b | Pass | QC e2e: ô "Giai đoạn hiện tại của cây" chỉ gồm các giai đoạn từ giai đoạn bắt đầu tới cuối của cây đó, có chú thích đề xuất; đặt lại hôm nay thì ô biến mất; chi tiết "Ngày thứ 31". Develop e2e kiểm thêm chọn lại "Thu hoạch hái tỉa nhiều lứa". |
| AC-T5-3c | Pass | QC e2e: `innerText` của form không khớp `/\d+\s*(ngày|tuần)/` ở cả trạng thái có ô chọn giai đoạn. |
| AC-T5-4a | Pass | QC e2e: "Bạn chưa có cây nào." + CTA "Chọn cây trong thư viện" -> `/library`; tab Lịch sử "Chưa có cây nào đã kết thúc.". |
| AC-T5-4b | Pass | Develop e2e `t5-list.spec.ts` (pass ở 3 viewport); QC e2e kiểm thẻ có tên, giai đoạn, "Ngày thứ 31". |
| AC-T5-4c | Pass | QC e2e: URL `?tab=lich-su`, tải lại giữ tab, `?tab=xyz` -> Đang trồng; thẻ Lịch sử "Đã thu hoạch", "Kết thúc ngày <hôm nay>", không có progressbar. |
| AC-T5-4d | Pass | `plant-progress.test.ts` chạy 3 TZ (UTC, Asia/Ho_Chi_Minh, America/Los_Angeles). |
| AC-T5-4e | Pass | `plant-progress.test.ts`. |
| AC-T5-4f | Pass | Develop e2e `t5-list.spec.ts` AC-T5-4f (pass). |
| AC-T5-5a | Pass | QC e2e: rau-den −30: h1, "Giai đoạn 2/3", progressbar 67, "Ngày thứ 31", "Dự kiến chuyển giai đoạn: từ <vào+25> đến <vào+30>" (tính từ dữ liệu), số bước = dữ liệu, đủ nút, "Xem nguồn tham khảo" -> `/library/rau-den#…`. |
| AC-T5-5b | Pass | QC e2e: sau khi chuyển sang giai đoạn cuối rau-den: "Đây là giai đoạn cuối.", không có "Dự kiến chuyển giai đoạn", nút Chuyển vô hiệu. Develop e2e kiểm hung-que giai đoạn 2 một ngày. |
| AC-T5-5c | Pass | `plant-progress.test.ts`. |
| AC-T5-5d | Pass | QC e2e: "Chưa có việc nào được lên lịch cho cây này.", mục Tưới có "Chưa có lịch tưới tự động cho cây này" và **không có chữ số nào**; `water.frequency` không có trong dữ liệu. Develop e2e seed 7 việc (pass). |
| AC-T5-5e | Pass | QC e2e: "Ghi nhật ký" `disabled`, có "Tính năng nhật ký đang được xây dựng.". |
| AC-T5-5f | Pass | QC e2e: URL cây đã xoá -> h1/title 404 app, link "Về trang Hôm nay", nav hiện, tải lại vẫn 404. Develop e2e `/my-plants/abc` (pass). |
| AC-T5-5g | Pass | [R] `GuideStep` chỉ render "Vì sao"/"Dấu hiệu làm đúng" khi có; test AC-17 T4 pass. QC e2e kiểm "không có thông tin chăm sóc ngoài dữ liệu" (mục dưới). |
| AC-T5-6a/6b/6c | Pass | `plant-lifecycle.test.ts`, `plant-service.test.ts` (pass). |
| AC-T5-6d | Pass | QC e2e: hộp thoại "Chuyển sang giai đoạn <kế tiếp>?" + completionSigns; Huỷ không đổi; Esc đóng và focus về nút; Chuyển -> giai đoạn mới, tải lại vẫn đúng; hook: 2 StageHistory, `stageEnteredOn` = hôm nay. |
| AC-T5-7a | Pass | `plant-lifecycle.test.ts`, `plant-service.test.ts`. |
| AC-T5-7b | Pass | QC e2e: kết thúc "Đã thu hoạch" -> app chuyển `?tab=lich-su`; Đang trồng rỗng, Lịch sử có cây; chi tiết không có Chuyển giai đoạn/Ghi nhật ký/Sửa/Kết thúc, còn Xoá + nguồn; `/edit` -> "Cây đã kết thúc, không sửa được.". |
| AC-T5-7c | Pass | QC e2e: hộp thoại "Xoá vĩnh viễn <tên>?", Huỷ giữ cây; Xoá vĩnh viễn -> `/my-plants`, "Đã xoá cây <tên>.", hook 0 cây, 0 StageHistory; URL cũ goto/reload/Back -> 404 app. Develop e2e seed đủ ảnh/nhật ký (pass). |
| AC-T5-7d | Pass | `plant-service.test.ts`. |
| AC-T5-8a | Pass | QC e2e: Sửa -> `/my-plants/<id>/edit`, h1/title "Sửa cây", giá trị hiện tại, không có trường ngày; tên rỗng/51 lỗi tại trường; lưu "  Dền QC  " -> "Dền QC", vị trí mới hiện ở chi tiết, thẻ danh sách đổi tên. Ảnh: develop e2e (pass). |
| AC-T5-8b | Pass | QC e2e: sau sửa `startDate`, `plantingMethod`, `currentStageKey`, `stageEnteredOn`, `status` không đổi; unit `plant-service.test.ts`. |
| AC-T5-8c | Pass | `plant-service.test.ts` (dọn ảnh mới khi lỗi); develop e2e (pass). |
| AC-T5-9a | Pass | `src/domain/image-size.test.ts`. |
| AC-T5-9b | Pass | Develop e2e `t5-form.spec.ts` (desktop-1024, pass). |
| AC-T5-10 | Pass | QC e2e 3 viewport: không cuộn ngang ở chào mừng, form 3 cây khi có lỗi + ô chọn giai đoạn, chi tiết, hộp thoại xoá, sửa, danh sách; phần tử cuối trang chi tiết nằm trên bottom nav sau khi cuộn hết. |
| AC-T5-11 | Pass | QC e2e 360px: [Bắt đầu], [Lưu], lựa chọn cách trồng, "Chuyển giai đoạn", "Xoá", [Xoá vĩnh viễn], thẻ cây, tab đều ≥ 44×44. |
| AC-T5-12 | Pass | QC e2e: vị trí `Ban công <script>alert(1)</script>` hiển thị nguyên văn, không có `dialog`; grep không có `dangerouslySetInnerHTML`. Develop e2e (pass). |
| AC-T5-13 | Pass | QC e2e luồng tạo -> chi tiết -> chuyển -> sửa -> kết thúc -> xoá: không console error/warning, không pageerror, không request ra origin ngoài. |
| AC-T5-14 | Pass | [R] `src/domain/plant-*.ts`, `local-date.ts`, `image-size.ts` chỉ import nội bộ `src/domain`, `new Date`/`Date.now` chỉ xuất hiện trong comment; `tools/content/t5-domain-purity.test.ts` và lint boundary pass. |
| AC-T5-15 | Pass | Toàn bộ e2e pass; diff `tests/` không xoá test, không thêm skip vào spec cũ. |
| AC-T5-16 | Pass | Develop e2e AC-T5-16 (20 thẻ, 412–501 ms) pass ở 3 viewport. |
| AC-T5-17 | Pass | Xem bảng Lệnh. |

**Tổng: 50/50 mục đạt** (AC-T4-8 + 49 mục con AC-T5-1a … AC-T5-17; các nhóm 6a/6b/6c gộp một dòng nhưng tính riêng).

## Kiểm thêm: không có thông tin chăm sóc ngoài `src/content/data/`

QC e2e "không có thông tin chăm sóc nào ngoài src/content/data": với mỗi cây (3) và **mọi** giai đoạn (10 giai đoạn, đặt qua hook), trên trang chi tiết:
- Mọi dấu hiệu chuyển giai đoạn, tiêu đề bước, nội dung "Làm gì"/"Vì sao"/"Dấu hiệu làm đúng", lỗi thường gặp (bỏ dấu [n]) đều có **nguyên văn** trong JSON của cây.
- Mọi con số trên trang (sau khi bỏ ngày DD/MM/YYYY, "Ngày thứ N", "Bắt đầu sau X ngày", "Giai đoạn k/n", số thứ tự bước, [n]) đều có trong JSON của cây.
- Mục Tưới không có chữ số nào.
Kết quả: pass ở 3 viewport.

## Ghi chú (không chặn)

- Vite cảnh báo chunk > 500 kB khi build (`index-*.js` ~502 kB). Không phải cảnh báo lint, AC-T5-17 không yêu cầu; nên tách chunk ở task sau.
- Trong quá trình viết spec QC có 2 lần fail do lỗi timing của chính spec (điều hướng trước khi app xử lý xong / đo trước khi trang tải). Đã sửa spec để chờ hành vi của app; không phải lỗi sản phẩm.

STATUS: QC_PASSED
