# Review T4 - Thư viện cây (vòng 1)

- Nhánh: `feature/t4-thu-vien-cay`, commit được review: `b309e47`.
- Đầu vào: `01-phan-tich.md` (34 AC, Q1-Q12), `02-develop-log.md`.
- Phạm vi diff (`git diff main...feature/t4-thu-vien-cay --stat`): 36 file, +3177/-54. Không đụng `src/content/data/**`, `src/content/schema/**`, `docs/content-sources.md`, `package.json`/lockfile (không thêm dependency).

## STATUS: APPROVED

## 1. Kết quả chạy thật

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Pass (exit 0, `--max-warnings=0`, 0 cảnh báo) |
| `npm run typecheck` | Pass (exit 0, cả `tsconfig.app.json` và `tsconfig.node.json`) |
| `npm test` | Pass: 32 file, 719 test (gồm K1-K13, B-1) |
| `npm run test:e2e` (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`) | Pass: 228 passed, 18 skipped, 1.3 phút. 18 skip đều thuộc spec T2 có sẵn (`data-persistence`, `qc-t2-independent`, `storage-errors`), không skip nào trong spec T4 |
| `npm run build` | Pass. Plugin vẫn in `[nội dung] Hợp lệ: 3 cây, 10 nguồn, 70 khối có nguồn, contentVersion 1` |
| `grep -c "zod\|ZodError" dist/assets/*.js` | 0 (Zod không vào bundle) |

Kiểm tra độc lập thêm (script Playwright riêng trên `vite preview`, mở mọi giai đoạn): `/library/rau-den`, `/library/hung-que`, `/library/ot` ở 360px và 1024px có `scrollWidth == clientWidth`, không phần tử nào trong `main` tràn phải. Mỗi trang có đúng một h1 và đủ 10 h2 theo thứ tự. Không có `<dd>` rỗng. Console sạch.

## 2. Đối chiếu tiêu chí nghiệm thu

| AC | Kết quả | Dẫn chứng |
|---|---|---|
| AC-1 | Pass | `tools/content/library-accessor.test.ts`: so slug, `toStrictEqual` từng cây, Source với `readContentFromDisk`. Accessor đọc `import.meta.glob('./data/plants/*.json')` nên bỏ file thì test slug fail |
| AC-2 | Pass | Cùng file: `rau-muong`, `RAU-DEN`, `''`, `__proto__`, `constructor`… trả `undefined`. `getPlant` dùng `Map` |
| AC-3 | Pass | `tools/content/t4-boundaries.test.ts` (có test tự kiểm bộ quét); B-1 không sửa; bundle không có zod |
| AC-4, AC-5 | Pass | e2e `t4-thu-vien-cay.spec.ts`; số cây beta tính từ `all.length` (`LibraryPage.tsx`) |
| AC-6 | Pass | `src/lib/library-format.test.ts`; `formatValue` không đổi đơn vị, unit lạ hiện mã gốc |
| AC-7 | Pass | `src/lib/library-search.test.ts` (fixture Rau muống, Đậu bắp chỉ trong test) |
| AC-8, AC-9, AC-10 | Pass | e2e; nút "Xoá tìm kiếm và bộ lọc" đặt `DEFAULT_FILTERS` |
| AC-11, AC-12 | Pass | e2e; kiểm độc lập thứ tự 10 h2 |
| AC-13 | Pass | `PlantDetail.tsx` mục Tưới nước: không có `water.frequency` thì chỉ `water.text` + ghi chú cố định của app, không hiện số/nhãn trống. e2e cho 3 cây (so `water.text` từ JSON) + unit có `frequency` / thiếu soil-fertilizer-supplies |
| AC-14, AC-15 | Pass | e2e; `StageItem.tsx` mặc định thu gọn, `aria-expanded`, mỗi giai đoạn state riêng; `description` hiện sẵn |
| AC-16 | Pass | `GuideStep.tsx`: "Vì sao"/"Dấu hiệu làm đúng" chỉ render khi `!== undefined`. e2e 3 bước cụ thể + unit đếm nhãn |
| AC-17 | Pass | Grep: không có `reduce`/cộng min-max/`resolveDurationBounds` trong `src/components`, `src/pages`, `src/lib/library-*`. Test tên cây viết cứng pass; grep độc lập cũng ra 0 |
| AC-18, AC-19 | Pass | `MeasureText.tsx` hiện đủ mọi value, "; ", publisher + [n], nhãn chỉ khi `isConflicting`. e2e ot ([1], [3], [4]); unit mâu thuẫn và không mâu thuẫn |
| AC-20, AC-21 | Pass | e2e tính số nguồn và tập href từ JSON; `PlantDetail.tsx` `SourceList`: `target="_blank" rel="noopener noreferrer"`, "Truy cập ngày", "(tiếng Anh)" |
| AC-22 | Pass | `SourceRefs.tsx`: `<a href="#nguon-n">` nội trang, `aria-label="Nguồn n: <publisher>"`; e2e bấm [2] |
| AC-23 | Pass | `source-order.ts` duyệt đủ mọi trường có nguồn trong schema (`plant.ts`): sources khối, Measure, figures, tasks (once/repeat, dose), `image.attributionSourceId`. Test dữ liệu thật + fixture |
| AC-24 | Pass | `formatAccessDate` xử lý chuỗi, không qua `Date`; test stub TZ |
| AC-25 | Pass | `LibraryPlantPage.tsx` trả `NotFoundPage` (URL giữ nguyên). e2e goto + reload; unit routes |
| AC-26, AC-27 | Pass | `routes.tsx` thêm `my-plants/new` trước `:plantId`; `NewPlantPage.tsx`; e2e + unit, `/my-plants/abc` vẫn đúng |
| AC-28 | Pass | `NewPlantPage.tsx` chỉ import `react-router`, `content/library`, `useDocumentTitle`; không dùng repository |
| AC-29 | Pass | e2e 3 viewport + kiểm độc lập 360/1024px. URL/tiêu đề nguồn có `[overflow-wrap:anywhere]`, `break-words` |
| AC-30 | Pass | e2e console sạch, không request origin ngoài; icon là SVG inline |
| AC-31 | Pass | e2e vùng chạm ở cả 3 viewport; các class `min-h-11 min-w-11` |
| AC-32 | Pass | Không có `dangerouslySetInnerHTML` trong `src`; `PlantIllustration.tsx` ref lạ / `kind="image"` dùng icon chung (unit) |
| AC-33 | Pass | `routing.spec.ts` deep link + reload `/library/rau-den`, vẫn kiểm CSS và lỗi tải; `/library/rau-muong` vào nhóm 404; `layout.spec.ts` dùng `/library/rau-den`; `helpers.ts` ROUTES đổi heading; README dòng 159 dùng `/library/rau-den`. Không xoá kiểm tra T1/T3b nào, chỉ đổi giá trị mong đợi |
| AC-34 | Pass | Mục 1. Không sửa dữ liệu, whitelist, `docs/content-sources.md` |

Các điểm kiểm tra theo yêu cầu orchestrator:
- Cây không có `water.frequency` không bịa số: đạt (chỉ `water.text` + ghi chú hành vi app theo Q3).
- Bước thiếu `why`/`successSign` không có nhãn rỗng: đạt.
- Không có thông tin cây tự nghĩ ngoài `src/content/data`: đạt. Chữ thêm vào đều là nhãn của app ("Nhu cầu nắng", "Số giờ nắng", "Thu hoạch sau", "Nguồn:", nhãn độ khó/nhóm/đơn vị) theo FR-6/FR-8/Q6.
- Link nguồn `target="_blank" rel="noopener noreferrer"`: đạt.
- Slug sai ra 404 của app: đạt (gồm sai hoa thường, reload).
- 360px không tràn ngang: đạt.

## 3. Năm điểm develop tự chọn (mục 4 develop log)

1. Thứ tự FR-21 với `figures` của giai đoạn (ngay sau `duration`) và `illustration.attributionSourceId` của cây (cuối cùng): hợp lý, phân tích không quy định, dữ liệu hiện tại không bị ảnh hưởng. Chấp nhận.
2. Vị trí dấu [n] (không đặt trong heading, dòng "Nguồn:" cho vật tư và lỗi thường gặp): giữ tên heading sạch cho a11y và test. Chấp nhận.
3. Nhãn app thêm: là nhãn hành vi/phân loại, không phải thông tin cây. Chấp nhận.
4. Nút mở rộng tên cố định "Xem các bước", trạng thái qua `aria-expanded`: đúng FR-26 ("vd Xem các bước"). Chấp nhận.
5. Bộ lọc là nhóm radio có `fieldset/legend`, input trong suốt phủ nhãn: đạt NFR-2/NFR-3, e2e kiểm vùng chạm. Chấp nhận.

## 4. Góp ý không chặn merge

1. `src/lib/library-search.ts:24`: regex bỏ dấu viết bằng ký tự tổ hợp trần `/[̀-ͯ]/g`, khó đọc và dễ bị editor làm hỏng. Nên đổi sang `/[̀-ͯ]/g`. Hành vi hiện tại đúng (test AC-7 pass).
2. `PlantDetail.tsx` khối "Thời gian thu hoạch": đoạn `harvestTime.text` không có [n] riêng, dấu tham chiếu nằm ở dòng "Thu hoạch sau: …" ngay dưới. Vẫn đạt FR-22 (mỗi khối có đủ dấu), chỉ ghi lại để T5/T6 thống nhất cách đặt dấu.
3. Heading trong bước dùng h5 dưới h4, h3. Thứ tự hợp lệ, không vấn đề.

Không có mục CẦN SỬA.
