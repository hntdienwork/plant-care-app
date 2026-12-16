# Develop log T4 - Thư viện cây (vòng 1)

Nhánh: `feature/t4-thu-vien-cay` (tạo từ `main` @ `795574a`). Phân tích: `01-phan-tich.md` (34 AC, Q1-Q12).

## 1. File đã thêm/sửa

### Thêm
| File | Nội dung |
|---|---|
| `src/content/library.ts` | Accessor runtime chỉ đọc (A4): `listPlants`, `getPlant`, `listSources`, `getSource`, `getSourceMap`, `getPlantSources`. Đọc `data/plants/*.json` bằng `import.meta.glob` (eager), `data/sources.json` bằng import JSON. Chỉ `import type`. Tra slug qua `Map` (không dính `__proto__`/`constructor`). |
| `src/content/source-order.ts` | `collectPlantSourceIds(plant)`: đánh số nguồn FR-21 theo lần xuất hiện đầu tiên (gồm value của Measure, figures, tasks, `attributionSourceId`). |
| `src/lib/library-format.ts` | FR-5/6/8/9: `formatValue`, nhãn đơn vị, độ khó, nhóm, nhu cầu nắng, `formatAccessDate` (xử lý chuỗi, không qua `Date`). |
| `src/lib/library-search.ts` | FR-14/15/16: `normalizeSearchText` (bỏ dấu, đ→d, gộp khoảng trắng), `filterPlants` (AND), `sortPlants` (độ khó, rồi `localeCompare('vi')`). |
| `src/components/library/source-numbering.ts` | Context số thứ tự nguồn, `buildNumbering`, `sourceAnchorId` (`nguon-n`). |
| `src/components/library/SourceRefs.tsx` | Dấu [n]: link nội trang `#nguon-n`, `aria-label="Nguồn n: <publisher>"`. |
| `src/components/library/MeasureText.tsx` | FR-7 (R11): 1 value → khoảng; ≥ 2 value → đủ mọi value, "; ", tên nguồn + [n], nhãn "Các nguồn ghi khác nhau" khi `isConflicting`. |
| `src/components/library/PlantIllustration.tsx` | 3 icon SVG tự vẽ (ref `rau-den`, `hung-que`, `ot`) + icon chung; `role="img"` + `alt`, hoặc `aria-hidden` khi là trang trí. |
| `src/components/library/GuideStep.tsx` | Bước: "Làm gì" + [n]; "Vì sao"/"Dấu hiệu làm đúng" chỉ khi có. |
| `src/components/library/StageItem.tsx` | Giai đoạn: "Giai đoạn k", tên (h3), "Thời lượng: …", mô tả + [n]; nút "Xem các bước" (`aria-expanded`, `aria-controls`) mở dấu hiệu chuyển giai đoạn, lỗi thường gặp, các bước. |
| `src/components/library/PlantCard.tsx` | Thẻ danh sách (cả thẻ là link). |
| `src/components/library/PlantDetail.tsx` | Nội dung trang chi tiết (header, 10 mục h2, Nguồn tham khảo). Nhận `plant` + `sourceMap` để test được với fixture. |
| `src/pages/NewPlantPage.tsx` | `/my-plants/new?species=<slug>`: trang giữ chỗ có tham số (Q1). Không đụng repository. |
| `tests/e2e/t4-thu-vien-cay.spec.ts` | E2E cho AC-4 … AC-31. |
| `tools/content/library-accessor.test.ts` | AC-1, AC-2, AC-23 (dữ liệu thật). |
| `tools/content/t4-boundaries.test.ts` | AC-3, AC-17, AC-32 (quét mã tự động). |
| `src/content/source-order.test.ts` | AC-23 (fixture). |
| `src/lib/library-format.test.ts` | AC-6, FR-8, AC-24. |
| `src/lib/library-search.test.ts` | AC-7, FR-14. |
| `src/components/library/PlantDetail.test.tsx` | AC-13 [U], AC-16 [U], AC-19, AC-23 [U], AC-32 [U], FR-26, FR-28. |

### Sửa
| File | Thay đổi |
|---|---|
| `src/pages/LibraryPage.tsx` | Thay trang giữ chỗ: beta, ô tìm, 2 bộ lọc dạng radio, đếm kết quả, thẻ, trạng thái rỗng + nút xoá. |
| `src/pages/LibraryPlantPage.tsx` | Slug khớp chính xác → `PlantDetail`, không khớp → `NotFoundPage` (URL giữ nguyên). |
| `src/pages/NotFoundPage.tsx` | Thêm prop `showLibraryLink` (link phụ "Xem thư viện cây", FR-20). Hành vi mặc định không đổi. |
| `src/app/routes.tsx` | Thêm `my-plants/new` trước `my-plants/:plantId`. |
| `src/app/routes.test.tsx` | FR-34: `/library` không còn là trang giữ chỗ; `/library/rau-den` làm "Thư viện" active; thêm 404 cho `rau-muong`/`khong-co`/`RAU-DEN` (AC-25 [U]); thêm `/my-plants/new` (AC-26/27 [U]). Giữ test `/my-plants/abc` và 404 chung. |
| `tests/e2e/helpers.ts` | `ROUTES`: `/library/rau-muong` → `/library/rau-den` (heading "Rau dền"), thêm `/my-plants/new?species=ot`. |
| `tests/e2e/routing.spec.ts` | Deep link + tải lại dùng `/library/rau-den` (kiểm h2 "Nguồn tham khảo" thay cho `library-slug`); thêm `/library/rau-muong` vào nhóm 404 của app. |
| `tests/e2e/layout.spec.ts` | "Trang con làm mục cha active" dùng `/library/rau-den`. |
| `tests/e2e/t3b-noi-dung-thu-vien.spec.ts` | Heading là tên cây; thay `library-slug` bằng kiểm href "Trồng cây này" chứa slug. Giữ goto/reload/console sạch. |
| `README.md` | Bước kiểm staging dùng `/library/rau-den` (thấy trang "Rau dền"); cập nhật mô tả thư mục. |
| `src/content/README.md`, `src/content/index.ts` (chỉ comment) | Ghi accessor `library.ts`, `source-order.ts`. `index.ts` vẫn chỉ `export type`. |
| `src/app/BottomNav.tsx`, `vite.config.ts` | Chỉ đổi ví dụ trong comment `rau-muong` → `rau-den`. |

Không sửa: `src/content/data/**`, whitelist, `docs/content-sources.md`, schema, validate.

## 2. Bảng AC → bằng chứng

| AC | Bằng chứng |
|---|---|
| AC-1 | `tools/content/library-accessor.test.ts` "AC-1": so slug, từng cây (`toStrictEqual`), Source với `readContentFromDisk`. Bỏ một file cây khỏi accessor thì test "cùng tập slug" fail. |
| AC-2 | `library-accessor.test.ts` "AC-2": `rau-muong`, `RAU-DEN`, `''`, `__proto__`, `constructor`… trả `undefined`, không ném lỗi. |
| AC-3 | `tools/content/t4-boundaries.test.ts` "AC-3" (quét accessor + `src/pages`, `src/components`, `src/app`, `src/lib`): không import `zod`, chỉ `import type` từ schema, không import `content/data/`. Có test tự kiểm bộ quét. B-1 (`repo-hygiene.test.ts`) không sửa, vẫn pass. Thêm: `grep zod dist/assets/*.js` = 0. |
| AC-4 | e2e `t4-thu-vien-cay.spec.ts` "AC-4". |
| AC-5 | e2e "AC-5". |
| AC-6 | `src/lib/library-format.test.ts` "AC-6" (đủ các ca + unit lạ). |
| AC-7 | `src/lib/library-search.test.ts` "AC-7" (fixture "Rau muống", "Đậu bắp" chỉ trong test). |
| AC-8 | e2e "AC-8". |
| AC-9 | e2e "AC-9". |
| AC-10 | e2e "AC-10" ("rau muong" và "xyz"). |
| AC-11 | e2e "AC-11". |
| AC-12 | e2e "AC-12". |
| AC-13 | e2e "AC-13" × 3 cây (so `water.text` đọc từ JSON); [U] `PlantDetail.test.tsx` "AC-13" (có `frequency`, thiếu soil/fertilizer/supplies, thiếu `harvestTime.text`). |
| AC-14 | e2e "AC-14". |
| AC-15 | e2e "AC-15"; [U] `PlantDetail.test.tsx` "FR-26". |
| AC-16 | e2e "AC-16"; [U] `PlantDetail.test.tsx` "AC-16" (số nhãn 1, 2, 2, 3). |
| AC-17 | [U] `t4-boundaries.test.ts` "AC-17" (không có "Rau dền", "Húng quế", "Ớt", "Rau muống" trong pages/components/app, phân biệt hoa thường). [R] Không có code cộng thời lượng: `MeasureText`/`PlantCard` chỉ gọi `formatValue` trên từng value; không dùng `resolveDurationBounds`. |
| AC-18 | e2e "AC-18". |
| AC-19 | [U] `PlantDetail.test.tsx` "AC-19" (mâu thuẫn theo fixture P3 của T3a; "14 ngày" và "2 tuần" không mâu thuẫn). |
| AC-20 | e2e "AC-20/AC-21" × 3 cây: số link và tập href tính từ JSON trong test; `target`, `rel`. |
| AC-21 | e2e "AC-20/AC-21" (publisher, title, "Truy cập ngày 16/12/2026", "(tiếng Anh)") + "AC-21: ot - thứ tự". |
| AC-22 | e2e "AC-22" (khối overview [1], light [2], water [1][2]; bấm [2] → URL `#nguon-2`, mục 2 trong viewport, không mở tab mới). |
| AC-23 | `library-accessor.test.ts` "AC-23" (thứ tự thật 3 cây); `src/content/source-order.test.ts` (nguồn chỉ có trong value/tasks); `PlantDetail.test.tsx` "AC-23" (mọi `[data-block]` có ≥ 1 dấu [n], danh sách nguồn đủ). |
| AC-24 | `library-format.test.ts` "AC-24": `vi.stubEnv('TZ')` với UTC, America/Los_Angeles, Pacific/Kiritimati, Asia/Ho_Chi_Minh (có assert xác nhận TZ đã có hiệu lực). |
| AC-25 | e2e "404 cho slug không hợp lệ" (goto + reload, URL giữ nguyên, console sạch); [U] `routes.test.tsx`. |
| AC-26 | e2e "AC-26"; [U] `routes.test.tsx`. |
| AC-27 | e2e "AC-27" (3 URL + `/my-plants/abc`); [U] `routes.test.tsx` (thêm `species=RAU-DEN`). |
| AC-28 | [R] `NewPlantPage.tsx` chỉ import `react-router`, `content/library`, `useDocumentTitle`; không dùng `useRepositories`/`src/data`. |
| AC-29 | e2e "AC-29/AC-30" (`/library`, 3 trang chi tiết sau khi mở mọi giai đoạn, `/my-plants/new?species=ot`) chạy ở cả 3 viewport; nguồn cuối nằm trên bottom nav và không bị che (`elementFromPoint`). Bảng `ROUTES` (layout.spec) cũng kiểm không cuộn ngang. |
| AC-30 | e2e "AC-29/AC-30" (`collectProblems` khi mở, tải lại, tìm, lọc, mở rộng) + "AC-30: không có request tới origin ngoài". |
| AC-31 | e2e "AC-31" (thẻ, lựa chọn lọc, radio, ô tìm, nút mở rộng, "Trồng cây này", link nguồn, link quay về) ở cả 3 viewport. |
| AC-32 | [U] `t4-boundaries.test.ts` "AC-32" (không có `dangerouslySetInnerHTML` trong `src`); `PlantDetail.test.tsx` "AC-32" (ref lạ, `kind="image"` → icon chung). [R] Icon là SVG inline trong `PlantIllustration.tsx`. |
| AC-33 | `routing.spec.ts` (deep link + reload `/library/rau-den`, CSS áp dụng, không lỗi tải), `layout.spec.ts` (trang con làm "Thư viện" active), `helpers.ts` `ROUTES` heading mới, `README.md` dòng kiểm staging. |
| AC-34 | Mục 3. |

## 3. Lệnh đã chạy

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Pass, 0 cảnh báo |
| `npm run typecheck` | Pass |
| `npm test` | 32 file, 719 test pass (gồm K1-K13, B-1) |
| `npm run test:e2e` | 228 pass, 18 skip (các skip có từ trước, theo viewport ở spec T2) |
| `npm run build` | Pass. Plugin vẫn in `[nội dung] Hợp lệ: 3 cây, 10 nguồn, 70 khối có nguồn, contentVersion 1` |

Playwright dùng Chromium có sẵn ở `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`.

## 4. Quyết định cài đặt và điểm cần review chú ý

1. **Thứ tự FR-21 cho chỗ phân tích không nói rõ:** `figures` của giai đoạn duyệt ngay sau `duration`. `illustration.attributionSourceId` của **cây** duyệt sau cùng (sau mọi giai đoạn). Dữ liệu hiện tại không có hai trường hợp này nên thứ tự ở FR-21 không đổi.
2. **Vị trí dấu [n]:** không đặt trong heading để tên heading đúng chữ (vd h2 "Cần chuẩn bị"). Khối vật tư và lỗi thường gặp có dòng "Nguồn: [n]" dưới danh sách. Bước: [n] ở cuối dòng "Làm gì". Giai đoạn: [n] ở cuối mô tả. Thời gian thu hoạch: [n] ở cuối dòng "Thu hoạch sau: …".
3. **Nhãn app thêm:** "Nhu cầu nắng: …", "Số giờ nắng: …" (mục Ánh sáng), "Thu hoạch sau: …", "Nguồn:". Đây là nhãn của app, không phải thông tin cây.
4. **Nút mở rộng** giữ tên cố định "Xem các bước", trạng thái thể hiện qua `aria-expanded` và mũi tên xoay. Mỗi giai đoạn là `<li aria-labelledby>` trỏ tới h3 tên giai đoạn.
5. **Bộ lọc** là nhóm radio (`fieldset`/`legend` "Độ khó", "Nhóm cây"). Input trong suốt phủ cả nhãn nên vùng chạm của chính radio ≥ 44px.
6. **Link quay về** trên trang chi tiết có tên "Thư viện cây" (mũi tên `aria-hidden`). Link trên trang `/my-plants/new` khi cây hợp lệ có tên "Quay lại trang của cây trong thư viện".
7. **Accessor và `tsconfig.node.json`:** `library.ts` có `/// <reference types="vite/client" />` để `import.meta.glob` typecheck được cả khi test trong `tools/` import nó.
8. Bấm [n] là link `<a href="#nguon-n">` thường (không qua `Link` của router). Mục đích được làm nổi bằng `:target`.
9. Không thêm dependency.

Không phát hiện AC mâu thuẫn hay không khả thi.
