# QC log - T4 Thư viện cây - vòng 1

- Commit kiểm: `9f2a50f` (main, merge `feature/t4-thu-vien-cay`), `HEAD == origin/main`.
- Nguồn chân lý: `docs/pipeline/t4-thu-vien-cay/01-phan-tich.md` (AC-1 … AC-34). Không dựa vào develop/review log.
- Spec QC độc lập: `tests/e2e/qc-t4-independent.spec.ts`, 20 test x 3 viewport (360 / 1024 / 1440) = **60 passed**. Spec đọc dữ liệu kỳ vọng trực tiếp từ `src/content/data/**`, không dùng helper của develop.

## Lệnh

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | pass, exit 0, 0 cảnh báo (kể cả file spec QC) |
| `npm run typecheck` | pass |
| `npm test` | 32 file, **719/719 pass** |
| `TZ=UTC / America/Los_Angeles / Pacific/Kiritimati npx vitest run src/lib/library-format.test.ts` | 24/24 pass ở cả 3 múi giờ |
| `npm run test:e2e` (toàn bộ, Chromium /opt/pw-browsers) | **228 passed, 18 skipped** (skip có chủ đích theo viewport của T2/T3), 0 fail |
| `npx playwright test tests/e2e/qc-t4-independent.spec.ts` | **60 passed** |
| `npm run build` | pass, validate nội dung chạy: "Hợp lệ: 3 cây, 10 nguồn, 70 khối có nguồn". Build lại sau e2e: bundle không có hook `__PLANT_CARE_E2E__`, không có chuỗi `zod`/`ZodError` |
| `git diff b272b8b 9f2a50f -- src/content/data docs/content-sources.md` | rỗng (không sửa dữ liệu nội dung) |

## Bảng Pass/Fail

| AC | KQ | Bằng chứng |
|---|---|---|
| AC-1 | Pass | `tools/content/library-accessor.test.ts`: cùng tập slug, deep equal từng cây, Source bằng nhau. Accessor dùng `import.meta.glob('./data/plants/*.json')` nên bỏ file sẽ lệch tập slug -> fail. |
| AC-2 | Pass | Test `getPlant('rau-muong'/'RAU-DEN'/''/'__proto__'...)` = undefined, không ném. |
| AC-3 | Pass | `tools/content/t4-boundaries.test.ts` (zod, import type schema, không import `data/` từ pages/components/app); B-1 trong `repo-hygiene.test.ts` vẫn pass, `src/content/index.ts` chỉ đổi comment. Bundle build không chứa zod. |
| AC-4 | Pass | QC e2e: h1/title đúng, thẻ theo thứ tự Húng quế, Rau dền, Ớt; dòng "Bản beta: thư viện hiện có 3 cây" (số lấy từ `all.length`); "3 cây". |
| AC-5 | Pass | QC e2e: thẻ Rau dền có svg, "Rau ăn lá", "Dễ (1/3)", "25–30 ngày", "Nắng đầy đủ"; Húng quế "30 ngày", "6–8 giờ/ngày"; Ớt "Trung bình (2/3)", "90–100 ngày", "Rau ăn quả"; bấm Ớt -> `/library/ot`. |
| AC-6 | Pass | `src/lib/library-format.test.ts` đủ các ca; review `formatValue` khớp FR-5/FR-6. |
| AC-7 | Pass | `src/lib/library-search.test.ts`: fixture Rau muống, Đậu bắp; đủ 9 ca. |
| AC-8 | Pass | QC e2e: "hung que" -> [Húng quế]; "RAU DEN" -> [Rau dền]; "ot cay" -> [Ớt]; ô trống/chỉ khoảng trắng -> 3 thẻ. |
| AC-9 | Pass | QC e2e: "Trung bình" -> [Ớt]; "Gia vị" -> [Húng quế]; "Dễ"+"Rau ăn quả" -> 0. Đủ 4+4 lựa chọn, mặc định "Tất cả". Thêm: "rau"+"Gia vị" -> 0 (AND). |
| AC-10 | Pass | QC e2e với "rau muong" và "xyz": 0 thẻ, thông báo tiếng Việt; "Xoá tìm kiếm và bộ lọc" -> ô rỗng, 2 bộ lọc "Tất cả", đủ 3 thẻ đúng thứ tự. |
| AC-11 | Pass | QC e2e: h1/title "Rau dền", 1 h1, 10 h2 đúng thứ tự; "Cần chuẩn bị" 4 vật tư + "Che cho chỗ ươm khi nắng gắt"; "Gieo ươm rồi cấy cây con", "Bắt đầu từ giai đoạn: Gieo ươm cây con"; link "Thư viện cây" -> `/library`. |
| AC-12 | Pass | QC e2e: `/library/ot` có "Tên khác: Ớt cay"; `/library/rau-den` không có "Tên khác". |
| AC-13 | Pass | QC e2e cho cả 3 cây (dữ liệu xác nhận không có `water.frequency`): có `water.text`, không có "Số lần tưới", có ghi chú "Chưa có lịch tưới tự động…". Kiểm thêm: bỏ `water.text` và dấu [n], phần còn lại của mục Tưới nước **không có chữ số nào**; toàn trang không có "lần/ngày", "lần/tuần", "ngày một lần", "Ngày thứ". [U] `PlantDetail.test.tsx` có ca có frequency và ca thiếu soil/fertilizer/supplies. |
| AC-14 | Pass | QC e2e: rau-den 3 giai đoạn đúng tên/"Thời lượng" (25–30 ngày, 25–30 ngày, 2 tuần), GĐ3 có "khoảng cách giữa hai lứa hái liên tiếp"; hung-que "Thu hoạch nhiều đợt" "10–15 ngày" + "khoảng cách giữa hai đợt thu liên tiếp"; không có "Làm gì" khi thu gọn. |
| AC-15 | Pass | QC e2e: bấm -> `aria-expanded=true`, 3 bước (= dữ liệu), "Dấu hiệu chuyển giai đoạn"; mở GĐ2 thì GĐ1 vẫn mở; bấm lại -> false, 0 bước. |
| AC-16 | Pass | QC e2e: "Gieo hạt" có "Làm gì", không "Vì sao"/"Dấu hiệu làm đúng"; "Ngắt bỏ hoa" có "Vì sao", không "Dấu hiệu làm đúng"; "Cắt cành để thu" ngược lại. [U] 1/2/3 nhãn pass. |
| AC-17 | Pass | Review: `PlantDetail`/`StageItem`/`MeasureText`/`PlantCard` không cộng thời lượng hay thời gian ươm; chỉ format từng value. Test tự động không viết cứng tên cây pass. |
| AC-18 | Pass | QC e2e `/library/ot` GĐ1 (thu gọn): "30–35 ngày theo Viện Khoa học Nông nghiệp Việt Nam (VAAS) [1], Viện Nghiên cứu Rau quả (FAVRI) [3]; 32–35 ngày theo Trung tâm Khuyến nông Quốc gia [4]" + "Các nguồn ghi khác nhau". |
| AC-19 | Pass | `PlantDetail.test.tsx` AC-19: ca mâu thuẫn có nhãn, ca "14 ngày"/"2 tuần" không có. |
| AC-20 | Pass | QC e2e 3 cây: số link trong mục nguồn = số id duy nhất quét đệ quy từ JSON (2/4/4), tập href = tập url, `target=_blank`, rel có noopener + noreferrer; bấm link đầu mở **tab mới** (popup), trang gốc giữ nguyên. |
| AC-21 | Pass | QC e2e: mỗi mục có [n], publisher, title, "Truy cập ngày 16/12/2026"; nguồn `en` có "(tiếng Anh)", nguồn `vi` không; thứ tự `ot`: VAAS, RHS, FAVRI, Khuyến nông Quốc gia. |
| AC-22 | Pass | QC e2e: Tổng quan [1], Ánh sáng [2], Tưới nước [1][2]; có link tên "Nguồn 1: Trung tâm Khuyến nông thành phố Đà Nẵng"; bấm [2] -> URL có hash, mục 2 vào viewport, không thêm tab. |
| AC-23 | Pass | `library-accessor.test.ts` (thứ tự thật 3 cây khớp FR-21), `source-order.test.ts` (nguồn chỉ trong value/tasks), `PlantDetail.test.tsx` (mọi khối có dấu). |
| AC-24 | Pass | Hàm xử lý chuỗi, không qua Date; test pass dưới TZ=UTC, America/Los_Angeles, Pacific/Kiritimati. |
| AC-25 | Pass | QC e2e `/library/rau-muong`, `/library/khong-co`, `/library/RAU-DEN`: h1/title 404 app, "Về trang Hôm nay", bottom nav 4 mục, pathname không đổi; sau reload vẫn vậy. [U] `routes.test.tsx`. |
| AC-26 | Pass | QC e2e: bấm "Trồng cây này" -> `/my-plants/new?species=hung-que`, h1/title "Trồng cây mới", "Cây đã chọn: Húng quế", "Cây của tôi" `aria-current=page`. |
| AC-27 | Pass | QC e2e: 3 URL thiếu/rỗng/sai species hiện "Chưa chọn cây hoặc cây không có trong thư viện." + link "Xem thư viện cây" -> `/library`, h1 không phải 404; `/my-plants/abc` vẫn "Chi tiết cây của tôi". |
| AC-28 | Pass | Review `NewPlantPage.tsx`: không import repository/Dexie. QC e2e: đếm bản ghi mọi object store IndexedDB trước khi bấm, sau khi vào và sau reload `/my-plants/new` -> không đổi (`{"vuon-nha":1}` có từ trước, do app khởi tạo). |
| AC-29 | Pass | QC e2e cả 360/1024/1440: `/library`, 3 trang chi tiết sau khi mở **mọi** giai đoạn, `/my-plants/new?species=ot` -> `scrollWidth <= clientWidth`; cuộn hết thì đáy mục nguồn cuối nằm trên mép bottom nav. Ảnh chụp kiểm bằng mắt (360 `/library`, 1024 `/library/ot`): bố cục không vỡ. |
| AC-30 | Pass | QC e2e: mở, reload, tìm, lọc, mở rộng -> 0 lỗi/cảnh báo console, 0 request lỗi, 0 request tới origin ngoài. |
| AC-31 | Pass | QC e2e 3 viewport: thẻ cây, lựa chọn lọc "Dễ", nút "Xem các bước", "Trồng cây này", link nguồn đầu tiên đều ≥ 44x44px. |
| AC-32 | Pass | `grep dangerouslySetInnerHTML src` (trừ test): không có. Icon SVG nội tuyến trong `PlantIllustration.tsx`; [U] ref lạ / `kind=image` -> icon chung. |
| AC-33 | Pass | `routing.spec.ts`, `layout.spec.ts` dùng `/library/rau-den`; `/library/rau-muong` vẫn được kiểm là 404 app; `ROUTES` cập nhật heading; README dòng 159 dùng `/library/rau-den` ("Rau dền"). Toàn bộ e2e cũ pass. |
| AC-34 | Pass | Xem bảng lệnh ở trên. Không sửa `src/content/data/**`, `docs/content-sources.md`; validate nội dung (K1-K13) chạy trong build và `npm test` pass. |

## Ghi chú (không phải lỗi)

- Lần chạy đầu của spec QC có 8 fail, đều do lỗi của chính spec QC: đọc DOM trước khi trang render xong (thiếu chờ h1), và kiểm IndexedDB "rỗng tuyệt đối" trong khi app đã có 1 bản ghi khởi tạo từ trước T4. Đã sửa spec để chờ h1 và so sánh trước/sau. Chạy lại: 60/60 pass. Không có lỗi sản phẩm.
- AC-T4-8 của kế hoạch gốc chỉ đạt đầy đủ khi T5 xong (Q1); T4 nghiệm thu theo AC-26 đến AC-28.

## Kết luận

STATUS: QC_PASSED
