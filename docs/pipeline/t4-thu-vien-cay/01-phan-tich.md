# Phân tích T4 - Thư viện cây: danh sách, chi tiết & nguồn tham khảo (M2) - F02, F03, F18

> Trạng thái: **sẵn sàng cho develop**. Các điểm chưa chốt với người dùng được tự chọn theo phương án ít rủi ro, ghi ở mục 8 (quyết định Q1-Q12) để người dùng có thể đổi.
>
> Tài liệu gốc:
> - `docs/pipeline/plant-care-mvp/01-phan-tich.md`: mục 7.1, 7.5, 9, R11, task T4 (AC-T4-1 … AC-T4-8).
> - `docs/pipeline/t3a-schema-noi-dung/01-phan-tich.md`: mục 17, bàn giao cho T4.
> - `docs/pipeline/t3b-noi-dung-thu-vien/01-phan-tich.md`: mục 10, hệ quả cho T4.
> - `src/content/README.md`, `docs/content-sources.md`.

## 1. Mục tiêu

- **Cho ai:** người mới trồng cây (persona P1) và người đã trồng vài cây (P2).
- **Vấn đề:** người dùng cần chọn được cây phù hợp (độ khó, nhóm, nắng, thời gian thu hoạch). Họ cần đọc hướng dẫn theo giai đoạn và kiểm chứng được thông tin qua link nguồn.
- **Kết quả:** thay 2 trang giữ chỗ "Tính năng đang được xây dựng." bằng giao diện thật:
  - `/library` (`src/pages/LibraryPage.tsx`): danh sách, tìm kiếm, lọc.
  - `/library/:slug` (`src/pages/LibraryPlantPage.tsx`): chi tiết cây, các giai đoạn, mục "Nguồn tham khảo".
- **Nguyên tắc:** mọi thông tin về cây hiển thị trên UI đều lấy từ dữ liệu nội dung có nguồn (`src/content/data/**`). UI không thêm thông tin cây tự nghĩ.

## 2. Hiện trạng liên quan (đã khảo sát)

- Nội dung phát hành là **bản beta, 3 cây**: `rau-den` (Rau dền), `hung-que` (Húng quế), `ot` (Ớt, tên khác "Ớt cay").
  - Rau dền: nhóm `leafy`, độ khó 1.
  - Húng quế: nhóm `herb`, độ khó 1.
  - Ớt: nhóm `fruiting`, độ khó 2.
- Không cây nào có `water.frequency`. Mọi `stages[].tasks` đều rỗng. `soil`, `fertilizer`, `supplies` tuỳ chọn trong schema (3 cây hiện đều có).
- Có bước thiếu `why`/`successSign`. Ví dụ: hầu hết bước của rau dền thiếu cả hai. Húng quế, bước "Ngắt bỏ hoa" chỉ có `why`, bước "Cắt cành để thu" chỉ có `successSign`.
- Mâu thuẫn thật duy nhất: `ot`, `stages[gieo-uom].duration` có 2 giá trị:
  - 30-35 ngày theo `vaas-so-tay-ot-cay`, `favri-ot-high-fly`.
  - 32-35 ngày theo `knqg-gieo-uom-ot-cay`.
- Giai đoạn chu kỳ lặp: `rau-den` `thu-hoach-hai-tia` (2 tuần) và `hung-que` `thu-hoach-nhieu-dot` (10-15 ngày). Thời lượng là khoảng cách giữa hai lứa thu. Điều này **chỉ được nói trong `description`** của giai đoạn, schema không có trường cờ "lặp".
- Số nguồn duy nhất theo cây: `rau-den` 2, `hung-que` 4, `ot` 4.
- `illustration`: cả 3 cây là `kind: "icon"`, `license: "self-made"`, `ref` = slug. Repo **chưa có** file icon nào cho cây (chỉ có `public/favicon.svg` và icon điều hướng ở `src/components/icons.tsx`).
- `harvestTime.daysToHarvest` của cả 3 cây tính từ lúc trồng cây con. Điều này nằm trong `harvestTime.text`, không phải trường riêng.
- `src/content/index.ts` chỉ export kiểu. Test `tools/content/repo-hygiene.test.ts` (B-1) ép điều này. Chưa có accessor runtime.
- Route `/my-plants/:plantId` đang là trang giữ chỗ. Chưa có route hay form tạo cây (T5).
- Các test hiện có đang giả định trang giữ chỗ và sẽ phải sửa theo T4:
  - `src/app/routes.test.tsx`: `/library` có chữ "Tính năng đang được xây dựng."; `/library/rau-muong` có `library-slug`.
  - `tests/e2e/helpers.ts` (`ROUTES` có `/library/rau-muong`).
  - `tests/e2e/routing.spec.ts` (deep link `/library/rau-muong`).
  - `tests/e2e/layout.spec.ts` ("trang con làm mục cha active" dùng `/library/rau-muong`).
  - `tests/e2e/t3b-noi-dung-thu-vien.spec.ts` (heading giữ chỗ, `library-slug`).
  - `README.md` dòng 159 (bước kiểm staging bằng `/library/rau-muong`).

## 3. Phạm vi

### 3.1. Trong phạm vi
1. Module truy cập nội dung ở runtime (accessor, A4): chỉ đọc, dùng cho UI thư viện và các task sau (T5, T6).
2. Trang `/library`: danh sách thẻ cây, tìm kiếm theo tên, lọc theo độ khó và nhóm, trạng thái không có kết quả, chỉ dấu "bản beta".
3. Trang `/library/:slug`: tổng quan, ánh sáng, tưới nước, đất, bón phân, thời gian thu hoạch, cần chuẩn bị, cách trồng, các giai đoạn (mở rộng/thu gọn để xem bước), mục "Nguồn tham khảo", dấu tham chiếu [n].
4. Hiển thị giá trị số dạng khoảng và giá trị mâu thuẫn theo R11.
5. 404 của app cho slug không tồn tại hoặc chưa phát hành.
6. Nút "Trồng cây này" và route nhận cây đã chọn. Phạm vi chi tiết ở Q1.
7. Icon minh hoạ tự vẽ (SVG, `self-made`) cho 3 cây và icon chung để dự phòng.
8. Cập nhật các test, README cũ đang giả định trang giữ chỗ (mục 2).
9. Unit test và e2e test cho các tiêu chí ở mục 6.

### 3.2. Ngoài phạm vi
- Form tạo cây thật, lưu cây, tạo lịch (T5, T6). Xem Q1.
- Hiển thị mẫu việc chăm sóc (`stages[].tasks`): hiện rỗng ở cả 3 cây, T6 dùng. Xem Q8.
- Hiển thị riêng từng `figures` của khối. Các con số này đã nằm trong văn bản cùng khối (bộ kiểm K9). Xem Q7.
- Sửa dữ liệu nội dung, schema, whitelist, báo cáo nguồn. Thêm trường "giai đoạn lặp" vào schema.
- Lưu trạng thái tìm kiếm/lọc vào URL hoặc giữ lại khi quay lại từ trang chi tiết.
- Ảnh chụp thật (`illustration.kind = "image"`). Hiện chưa có dữ liệu loại này.
- Quiz gợi ý (T10), chẩn đoán (T9), PWA/offline (T8), Lighthouse (T10).
- Kiểm tra link chết.

## 4. Yêu cầu chức năng

### 4.1. Accessor nội dung (A4)
- **FR-1:** Có module chỉ đọc trong `src/content/` để UI lấy được:
  - danh sách cây đã phát hành;
  - một cây theo slug (không có thì trả "không tìm thấy", không ném lỗi);
  - các Source theo id;
  - danh sách nguồn của một cây theo thứ tự đánh số ở FR-21.
- **FR-2:** Page/component không import trực tiếp file JSON trong `src/content/data/`. Mọi truy cập đi qua accessor.
- **FR-3:** Accessor và các module UI không kéo `zod` hay giá trị runtime của `src/content/schema/` vào bundle app (chỉ được `import type`). `src/content/index.ts` vẫn giữ quy tắc chỉ export kiểu (test B-1 giữ nguyên). Accessor là module riêng.
- **FR-4:** Dữ liệu accessor đọc ở runtime phải **giống hệt** dữ liệu `readContentFromDisk` đọc (cùng nguồn sự thật). Gồm cùng tập slug, cùng nội dung từng cây, cùng danh sách Source.

### 4.2. Định dạng hiển thị dùng chung
- **FR-5 Khoảng giá trị:** một value `{min, max, unit}` hiển thị:
  - `min = max`: một số, vd "30 ngày".
  - `min < max`: dạng "min–max đơn vị" (gạch nối ngắn U+2013, không có khoảng trắng hai bên), vd "25–30 ngày".
  - Số thập phân dùng dấu phẩy, vd "2,5".
  - Không đổi đơn vị: "2 tuần" vẫn là "2 tuần", không đổi ra 14 ngày.
- **FR-6 Nhãn đơn vị** (nhãn của app, không phải thông tin cây):

  | unit | nhãn |
  |---|---|
  | `day` | ngày |
  | `week` | tuần |
  | `times-per-day` | lần/ngày |
  | `times-per-week` | lần/tuần |
  | `days-between` | dạng "cách N ngày một lần" (khoảng: "cách 2–3 ngày một lần") |
  | `cm` | cm |
  | `hours-per-day` | giờ/ngày |
  | `g` | g |
  | `ml` | ml |
  | `g-per-l` | g/lít |
  | `ml-per-l` | ml/lít |
  | `count` | chỉ hiện số |
  | `celsius` | °C |

  Unit lạ (không có trong bảng) thì hiển thị số kèm mã unit gốc, không crash.
- **FR-7 Measure nhiều giá trị (R11, AC-T4-4):**
  - Measure có ≥ 2 value thì hiển thị **đủ mọi value**, theo thứ tự trong dữ liệu, ngăn bằng "; ".
  - Mỗi value kèm **tên nguồn** (`publisher`) và dấu tham chiếu [n] của từng nguồn của value đó. Dạng: "30–35 ngày theo Viện Khoa học Nông nghiệp Việt Nam (VAAS) [1], Viện Nghiên cứu Rau quả (FAVRI) [3]; 32–35 ngày theo Trung tâm Khuyến nông Quốc gia [4]".
  - Khi `isConflicting(values)` là `true` (hàm ở `src/domain/measure.ts`), hiện thêm nhãn "Các nguồn ghi khác nhau".
  - UI không tự chọn, không gộp thành một khoảng chung, không tính trung bình.
  - Measure chỉ có 1 value: hiển thị theo FR-5, không cần tên nguồn riêng (dấu tham chiếu của khối đã đủ).
- **FR-8 Nhãn phân loại của app:**
  - Độ khó: 1 "Dễ", 2 "Trung bình", 3 "Khó". Luôn kèm số, vd "Độ khó: Dễ (1/3)".
  - Nhóm: `leafy` "Rau ăn lá", `herb` "Gia vị", `fruiting` "Rau ăn quả" (khớp mục 3.3 kế hoạch gốc).
  - Nhu cầu nắng (`light.level`): `full-sun` "Nắng đầy đủ", `part-shade` "Nắng một phần", `shade` "Ưa bóng râm".
- **FR-9 Ngày truy cập:** `accessedAt` (YYYY-MM-DD) hiển thị dạng "DD/MM/YYYY", vd "16/12/2026". Phải đúng ở mọi múi giờ: không lệch ngày do chuyển đổi múi giờ.
- **FR-10 Văn bản nội dung** hiển thị dạng text thuần (không render HTML).

### 4.3. Trang `/library`
- **FR-11:** Tiêu đề h1 "Thư viện cây", document.title "Thư viện cây - Vườn Nhà".
- **FR-12 Chỉ dấu bản beta:**
  - Có dòng chữ chứa cụm "bản beta" và số cây đã phát hành, tính từ dữ liệu.
  - Ví dụ: "Bản beta: thư viện hiện có 3 cây. Sẽ bổ sung thêm cây khi tìm đủ nguồn chính thống."
  - Số cây không được viết cứng.
- **FR-13 Thẻ cây (AC-T4-1):** mỗi cây đã phát hành có đúng 1 thẻ, gồm:
  - minh hoạ (FR-30);
  - tên (`name`);
  - độ khó (FR-8);
  - nhóm (FR-8);
  - thời gian đến thu hoạch: nhãn "Thu hoạch sau" + `harvestTime.daysToHarvest` theo FR-5. Nếu ≥ 2 value thì liệt kê đủ các value ngăn bằng " hoặc ", không cần tên nguồn trên thẻ (tên nguồn có ở trang chi tiết);
  - nhu cầu nắng: nhãn theo FR-8, kèm `light.sunHours` theo FR-5 nếu có, vd "Nắng đầy đủ, 6–8 giờ/ngày".

  Cả thẻ là một link tới `/library/<slug>`.
- **FR-14 Thứ tự:** độ khó tăng dần, cùng độ khó thì theo tên, so sánh chuỗi tiếng Việt (`localeCompare` với locale `vi`). Với dữ liệu hiện tại thứ tự là: Húng quế, Rau dền, Ớt.
- **FR-15 Tìm kiếm (AC-T4-2):** một ô nhập có nhãn (label) "Tìm cây theo tên".
  - Khớp với `name` và mọi `aliases`. Kiểu khớp: chuỗi con (từ khoá nằm trong tên).
  - Không phân biệt hoa thường.
  - Không phân biệt dấu tiếng Việt, gồm cả `đ`/`Đ` coi như `d`.
  - Bỏ khoảng trắng đầu/cuối, nhiều khoảng trắng liên tiếp coi như một.
  - Ô trống (hoặc chỉ có khoảng trắng): không lọc theo tên.
  - Kết quả cập nhật khi gõ, không cần bấm nút.
- **FR-16 Lọc (AC-T4-2):**
  - Lọc độ khó: Tất cả / Dễ / Trung bình / Khó.
  - Lọc nhóm: Tất cả / Rau ăn lá / Gia vị / Rau ăn quả.
  - Mặc định "Tất cả". Mỗi bộ lọc chọn được một giá trị.
  - Luôn hiển thị đủ các lựa chọn, kể cả lựa chọn hiện không có cây nào.
  - Tìm kiếm và 2 bộ lọc kết hợp với nhau theo AND.
- **FR-17:** Có dòng đếm kết quả, vd "3 cây".
- **FR-18 Không có kết quả:**
  - Hiện thông báo thân thiện, vd "Không tìm thấy cây phù hợp. Thử từ khoá khác hoặc bỏ bớt bộ lọc."
  - Kèm nút "Xoá tìm kiếm và bộ lọc", đưa về trạng thái mặc định.
  - Không hiện danh sách rỗng trống trơn.

### 4.4. Trang `/library/:slug`
- **FR-19 Slug hợp lệ:** slug khớp **chính xác** (phân biệt hoa thường) với một cây đã phát hành.
  - Nếu khớp: h1 là `name`, document.title là "`<name>` - Vườn Nhà".
  - Có link quay về "Thư viện cây" (`/library`).
- **FR-20 Slug không hợp lệ (AC-T4-7):** slug không tồn tại, chưa phát hành (vd `rau-muong`) hoặc sai hoa thường (vd `RAU-DEN`) thì hiện **đúng trang 404 của app**:
  - h1 "Không tìm thấy trang";
  - title "Không tìm thấy trang - Vườn Nhà";
  - link "Về trang Hôm nay";
  - bottom nav vẫn hiện;
  - URL giữ nguyên, không chuyển hướng.

  Được thêm link phụ "Xem thư viện cây".
- **FR-21 Đánh số nguồn:** mỗi Source dùng trong cây có một số thứ tự cố định 1..N, theo **lần xuất hiện đầu tiên** khi duyệt cây theo thứ tự:
  1. `overview`, `light`, `water`, `soil`, `fertilizer`, `harvestTime`, `supplies`;
  2. từng `plantingMethods` theo thứ tự;
  3. từng `stages` theo thứ tự. Trong mỗi giai đoạn duyệt: `sources` của giai đoạn, `duration`, `commonMistakes`, từng `steps` theo thứ tự, rồi `tasks`.

  Trong một khối, duyệt theo thứ tự mảng `sources` của khối, rồi tới id nguồn trong các Measure/figures và `illustration.attributionSourceId`.

  Kết quả với dữ liệu hiện tại:
  - `rau-den`: 1 = `kndn-rau-den`, 2 = `ufifas-hs1407-rau-den`.
  - `hung-que`: 1 = `hcmuaf-hung-que`, 2 = `umn-hung-que`, 3 = `rhs-hung-que`, 4 = `psu-hung-que`.
  - `ot`: 1 = `vaas-so-tay-ot-cay`, 2 = `rhs-ot`, 3 = `favri-ot-high-fly`, 4 = `knqg-gieo-uom-ot-cay`.
- **FR-22 Dấu tham chiếu (AC-T4-5):** mỗi khối có `sources` được hiển thị kèm dấu [n] cho **mọi** id trong `sources` của khối, theo thứ tự mảng.
  - Khối gồm: tổng quan, ánh sáng, tưới nước, đất, bón phân, thời gian thu hoạch, cần chuẩn bị, từng cách trồng, từng giai đoạn, từng lỗi thường gặp, từng bước.
  - Mỗi dấu [n] là link nội trang (không mở tab mới) tới mục số n trong "Nguồn tham khảo".
  - Mỗi dấu có tên dễ tiếp cận (accessible name), vd "Nguồn 1: Trung tâm Khuyến nông thành phố Đà Nẵng".
- **FR-23 Phần đầu trang:** minh hoạ, tên, tên khác (nếu `aliases` không rỗng: "Tên khác: Ớt cay"), nhóm, độ khó, nhu cầu nắng (FR-8).
- **FR-24 Các khối thông tin (AC-T4-3).** Mỗi khối là một mục có tiêu đề h2, theo thứ tự sau:
  1. **"Tổng quan"**: `overview.text`.
  2. **"Ánh sáng"**: `light.text`, nhãn nhu cầu nắng, `light.sunHours` theo FR-5/FR-7 nếu có.
  3. **"Tưới nước"**: `water.text`.
     - Có `water.frequency`: thêm dòng "Số lần tưới: …" theo FR-5/FR-7.
     - Không có `water.frequency`: **không** hiện con số tưới nào ngoài văn bản, không hiện nhãn trống. Hiện ghi chú cố định của app: "Chưa có lịch tưới tự động cho cây này. Hãy tưới theo hướng dẫn ở trên." (ghi chú về hành vi app, không phải thông tin cây).
  4. **"Đất trồng"**: chỉ khi có `soil`.
  5. **"Bón phân"**: chỉ khi có `fertilizer`.
  6. **"Thời gian thu hoạch"**: `harvestTime.text` (nếu có) và dòng "Thu hoạch sau: …" từ `daysToHarvest` theo FR-5/FR-7.
  7. **"Cần chuẩn bị"**: chỉ khi có `supplies`. Liệt kê từng `name`, kèm `note` nếu có.
  8. **"Cách trồng"**: mỗi `plantingMethods` gồm `label`, `description` (nếu có), và "Bắt đầu từ giai đoạn: `<tên giai đoạn của startStageKey>`".
  9. **"Các giai đoạn"**: xem FR-25 đến FR-27.
  10. **"Nguồn tham khảo"**: xem FR-28.

  Khối tuỳ chọn vắng mặt thì ẩn cả tiêu đề (không có mục trống).
- **FR-25 Danh sách giai đoạn:** theo đúng thứ tự trong dữ liệu. Mỗi giai đoạn, **khi đang thu gọn**, vẫn hiện:
  - "Giai đoạn k" (k = 1..n);
  - `name`;
  - "Thời lượng: …" theo FR-5/FR-7;
  - `description`.

  `description` hiện sẵn để người dùng thấy giai đoạn thu hoạch là chu kỳ lặp (vd "khoảng cách giữa hai lứa hái liên tiếp…") mà không phải mở rộng.
- **FR-26 Mở rộng/thu gọn:**
  - Mỗi giai đoạn có nút bật/tắt với `aria-expanded` và tên rõ ràng (vd "Xem các bước").
  - Mặc định mọi giai đoạn thu gọn. Mở giai đoạn này không bắt buộc đóng giai đoạn khác.
  - Khi mở rộng thì hiện:
    - "Dấu hiệu chuyển giai đoạn": danh sách `completionSigns`;
    - "Lỗi thường gặp": `commonMistakes.items`, kèm dấu tham chiếu, chỉ khi có;
    - "Các bước": danh sách đánh số theo thứ tự, xem FR-27.
- **FR-27 Bước hướng dẫn:** mỗi bước có `title`, dòng "Làm gì" (`whatToDo`) và dấu tham chiếu.
  - "Vì sao" (`why`) chỉ hiện khi có.
  - "Dấu hiệu làm đúng" (`successSign`) chỉ hiện khi có.
  - Thiếu thì không hiện nhãn, không hiện ô trống, không hiện chữ thay thế.
  - `image` của bước (nếu có) hiển thị theo FR-30.
- **FR-28 Mục "Nguồn tham khảo" (AC-T4-5, F18):** tiêu đề h2 "Nguồn tham khảo". Danh sách có thứ tự gồm **đúng** các nguồn duy nhất của cây (tập id ở FR-21), theo số thứ tự FR-21. Mỗi mục có:
  - số [n] khớp với dấu tham chiếu, và anchor đích cho dấu đó;
  - tên tổ chức (`publisher`);
  - tiêu đề bài (`title`) là link: `href` đúng bằng `url`, `target="_blank"`, `rel="noopener noreferrer"`;
  - "Truy cập ngày DD/MM/YYYY" (FR-9);
  - nếu `language = "en"`: thêm nhãn "(tiếng Anh)".

  Trong mục này không có link nào khác ngoài các link nguồn.
- **FR-29 Không tổng hợp số tự suy:** UI không hiển thị số liệu không có trong dữ liệu. Ví dụ không được hiện:
  - tổng thời gian cả vụ cộng từ các giai đoạn;
  - thời gian thu hoạch cộng thêm thời gian ươm;
  - số tưới quy đổi;
  - "ngày thứ N".

### 4.5. Minh hoạ
- **FR-30:**
  - `illustration.kind = "icon"`: hiển thị icon SVG tự vẽ, nhúng cùng app (không tải từ trang ngoài), chọn theo `ref`. Có icon riêng cho `rau-den`, `hung-que`, `ot`.
  - `ref` không có icon tương ứng, hoặc `kind = "image"`: dùng icon cây chung, không crash.
  - Minh hoạ có tên dễ tiếp cận bằng `illustration.alt`. Trên thẻ danh sách, minh hoạ được phép là trang trí (`aria-hidden`), vì tên cây đã có chữ.

### 4.6. "Trồng cây này" (AC-T4-8, phạm vi theo Q1)
- **FR-31:** Trang chi tiết cây có nút/link "Trồng cây này", trỏ tới `/my-plants/new?species=<slug>`.
- **FR-32:** Thêm route `/my-plants/new`. Route này được ưu tiên hơn `/my-plants/:plantId`: `new` không bị hiểu là id cây. Trang này trong T4 là **trang giữ chỗ có tham số**:
  - h1 "Trồng cây mới", title "Trồng cây mới - Vườn Nhà".
  - `species` là slug hợp lệ: hiện "Cây đã chọn: `<name>`" (tên lấy từ accessor), dòng "Form tạo cây đang được xây dựng.", và link quay lại trang thư viện của cây đó.
  - `species` thiếu, rỗng hoặc không hợp lệ: hiện "Chưa chọn cây hoặc cây không có trong thư viện." và link "Xem thư viện cây" (`/library`). Không crash, không 404.
  - Mục "Cây của tôi" trên bottom nav ở trạng thái active.
- **FR-33:** Không ghi gì vào IndexedDB/repository ở bước này.

### 4.7. Cập nhật test và tài liệu cũ
- **FR-34:** Sửa các test và README ở mục 2 theo hành vi mới:
  - `/library/rau-muong` nay là 404 của app.
  - Deep link, tải lại (AC-T1-4) và "trang con làm mục cha active" dùng slug thật, vd `/library/rau-den`.
  - Bước kiểm staging trong README dùng `/library/rau-den`: phải thấy trang "Rau dền".

  Không được xoá các kiểm tra của T1/T3b. Chỉ đổi giá trị mong đợi cho đúng trang mới.

## 5. Yêu cầu phi chức năng

- **NFR-1 Responsive:**
  - Ở 360px: `/library`, `/library/<mỗi slug>` (kể cả khi đã mở rộng mọi giai đoạn) và `/my-plants/new?species=ot` không có cuộn ngang (`scrollWidth ≤ clientWidth`).
  - URL dài trong mục nguồn phải xuống dòng, không tràn.
  - Ở 1024px và 1440px bố cục không vỡ: không tràn ngang, không có phần tử chồng lên nhau, nội dung không bị bottom nav che.
- **NFR-2 Vùng chạm:** nút lọc, nút mở rộng giai đoạn, thẻ cây, nút "Trồng cây này", link nguồn có vùng chạm ≥ 44x44px. Ngoại lệ: dấu tham chiếu [n] nằm trong dòng chữ.
- **NFR-3 Truy cập:** ô tìm kiếm và bộ lọc có label. Nút mở rộng có `aria-expanded`. Thứ tự heading hợp lý: một h1, các mục là h2. Tương phản màu theo các lớp màu đang dùng của app.
- **NFR-4 Ngôn ngữ:** toàn bộ chữ của app trên các trang này là tiếng Việt. Ngoại lệ: tiêu đề bài nguồn tiếng Anh giữ nguyên văn.
- **NFR-5 Bảo mật/riêng tư:**
  - Link ngoài luôn có `target="_blank"` và `rel="noopener noreferrer"`.
  - Không gọi mạng ra ngoài khi tải trang: không ảnh hay font từ CDN.
  - Không dùng `dangerouslySetInnerHTML` cho nội dung.
- **NFR-6 Console sạch:** không có lỗi/cảnh báo console, kể cả cảnh báo React về `key`, khi mở, tải lại, tìm kiếm, lọc, mở rộng giai đoạn.
- **NFR-7 Hiệu năng:** dữ liệu tĩnh, nhỏ. Không có yêu cầu đo riêng trong T4 (Lighthouse là AC-T10-5). Không thêm dependency runtime mới nếu không cần thiết.

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)

Ký hiệu: **[U]** unit test (Vitest), **[E]** e2e (Playwright, cả 3 viewport đã cấu hình), **[R]** review mã/thủ công. Mỗi AC phải có test hoặc bước review tương ứng ghi trong develop log.

### A. Accessor nội dung
- [ ] **AC-1 [U]:** Có test so dữ liệu runtime của accessor với `readContentFromDisk`: cùng tập slug, từng cây bằng nhau sâu (deep equal), danh sách Source bằng nhau. Test phải fail nếu một file cây bị bỏ khỏi accessor.
- [ ] **AC-2 [U]:** Tra slug không có (`rau-muong`, `RAU-DEN`, chuỗi rỗng) trả "không tìm thấy", không ném lỗi.
- [ ] **AC-3 [U/R]:** Có test tự động (cùng kiểu B-1) xác nhận:
  - file accessor và file trong `src/pages`, `src/components` không chứa import `zod`;
  - các file đó không import giá trị runtime (chỉ `import type`) từ `src/content/schema`;
  - không file nào trong `src/pages`, `src/components`, `src/app` import trực tiếp `src/content/data/`.

  Test B-1 (`src/content/index.ts` chỉ export kiểu) vẫn pass, không bị sửa lỏng.

### B. Danh sách `/library` (AC-T4-1, AC-T4-2)
- [ ] **AC-4 [E]:** Mở `/library`:
  - h1 "Thư viện cây", title "Thư viện cây - Vườn Nhà";
  - có đúng 3 thẻ, thứ tự Húng quế, Rau dền, Ớt;
  - có dòng chứa "bản beta" (không phân biệt hoa thường) và số "3";
  - có dòng đếm "3 cây".
- [ ] **AC-5 [E]:** Thẻ "Rau dền" có minh hoạ, chữ "Rau ăn lá", "Dễ (1/3)", "25–30 ngày", "Nắng đầy đủ". Thẻ "Húng quế" có "30 ngày" và "6–8 giờ/ngày". Thẻ "Ớt" có "Trung bình (2/3)", "90–100 ngày", "Rau ăn quả". Bấm thẻ "Ớt" thì tới `/library/ot`.
- [ ] **AC-6 [U]:** Hàm định dạng đúng các ca:
  - `{25,30,day}` → "25–30 ngày";
  - `{30,30,day}` → "30 ngày";
  - `{2,2,week}` → "2 tuần" (không đổi ra ngày);
  - `{2.5,2.5,cm}` → "2,5 cm";
  - `{1,2,times-per-day}` → "1–2 lần/ngày";
  - `{2,3,days-between}` → "cách 2–3 ngày một lần";
  - `{6,8,hours-per-day}` → "6–8 giờ/ngày";
  - unit lạ không ném lỗi.
- [ ] **AC-7 [U]:** Hàm tìm kiếm, test bằng fixture có thêm cây "Rau muống" và cây có chữ "Đ", vd tên "Đậu bắp" (fixture chỉ trong test, không phát hành):
  - "rau muong", "RAU MUỐNG", "  rau   muong " đều ra "Rau muống";
  - "dau" ra "Đậu bắp";
  - "ot cay" ra "Ớt" qua alias "Ớt cay";
  - "xyz" ra rỗng;
  - chuỗi rỗng hoặc chỉ có khoảng trắng ra toàn bộ;
  - tìm kết hợp lọc độ khó và lọc nhóm theo AND.
- [ ] **AC-8 [E]:** Trên `/library` với dữ liệu thật:
  - gõ "hung que" → chỉ còn thẻ "Húng quế";
  - gõ "RAU DEN" → chỉ "Rau dền";
  - gõ "ot cay" → chỉ "Ớt";
  - xoá ô tìm → lại đủ 3 thẻ.
- [ ] **AC-9 [E]:** Trên `/library` với dữ liệu thật:
  - lọc độ khó "Trung bình" → chỉ "Ớt";
  - lọc nhóm "Gia vị" (độ khó "Tất cả") → chỉ "Húng quế";
  - độ khó "Dễ" + nhóm "Rau ăn quả" → 0 kết quả.
- [ ] **AC-10 [E]:** Khi 0 kết quả (vd gõ "rau muong" hoặc "xyz"):
  - hiện thông báo thân thiện tiếng Việt, không có thẻ nào;
  - bấm "Xoá tìm kiếm và bộ lọc" thì ô tìm rỗng, 2 bộ lọc về "Tất cả", hiện lại đủ 3 thẻ.

### C. Chi tiết `/library/:slug` (AC-T4-3)
- [ ] **AC-11 [E]:** Mở `/library/rau-den`:
  - h1 "Rau dền", title "Rau dền - Vườn Nhà";
  - có các h2 theo đúng thứ tự: "Tổng quan", "Ánh sáng", "Tưới nước", "Đất trồng", "Bón phân", "Thời gian thu hoạch", "Cần chuẩn bị", "Cách trồng", "Các giai đoạn", "Nguồn tham khảo";
  - "Cần chuẩn bị" liệt kê 4 vật tư, có ghi chú "Che cho chỗ ươm khi nắng gắt";
  - "Cách trồng" có "Gieo ươm rồi cấy cây con" và "Bắt đầu từ giai đoạn: Gieo ươm cây con".
- [ ] **AC-12 [E]:** `/library/ot` có dòng "Tên khác: Ớt cay". `/library/rau-den` không có dòng "Tên khác".
- [ ] **AC-13 [E]:** Mục "Tưới nước" của cả 3 cây:
  - hiện `water.text`;
  - không có dòng "Số lần tưới";
  - có ghi chú "Chưa có lịch tưới tự động cho cây này".

  **[U]** Với fixture có `water.frequency`: hiện "Số lần tưới: …" đúng định dạng, không hiện ghi chú trên. Với fixture thiếu `soil`/`fertilizer`/`supplies`: không có h2 tương ứng. Không trường hợp nào crash.
- [ ] **AC-14 [E]:** Mục "Các giai đoạn" khi chưa mở rộng:
  - `/library/rau-den` có đúng 3 giai đoạn theo thứ tự, mỗi giai đoạn có "Giai đoạn k", tên, "Thời lượng":
    1. "Gieo ươm cây con" 25–30 ngày;
    2. "Cấy và chăm đến lứa thu đầu" 25–30 ngày;
    3. "Thu hoạch hái tỉa nhiều lứa" 2 tuần.
  - Giai đoạn 3 hiện sẵn đoạn mô tả có cụm "khoảng cách giữa hai lứa hái liên tiếp".
  - `/library/hung-que` giai đoạn "Thu hoạch nhiều đợt" hiện "10–15 ngày" và mô tả có cụm "khoảng cách giữa hai đợt thu liên tiếp".
  - Không có bước nào hiện khi chưa mở rộng.
- [ ] **AC-15 [E]:** Bấm "Xem các bước" của một giai đoạn:
  - `aria-expanded` thành `true`;
  - hiện đúng số bước theo dữ liệu (rau-den giai đoạn 1: 3 bước), "Dấu hiệu chuyển giai đoạn" và "Lỗi thường gặp" nếu có;
  - bấm lại thì thu gọn, `aria-expanded="false"`, các bước ẩn.
- [ ] **AC-16 [E]:** Bước thiếu `why`/`successSign` không có nhãn rỗng:
  - `/library/rau-den`, giai đoạn 1, bước "Gieo hạt": có "Làm gì", **không** có chữ "Vì sao" và "Dấu hiệu làm đúng".
  - `/library/hung-que`, giai đoạn 2, bước "Ngắt bỏ hoa": có "Vì sao", không có "Dấu hiệu làm đúng".
  - `/library/hung-que`, giai đoạn 3, bước "Cắt cành để thu": có "Dấu hiệu làm đúng", không có "Vì sao".

  **[U]** Component bước với fixture thiếu cả hai, có một, có cả hai: số nhãn hiện ra tương ứng là 1, 2, 3.
- [ ] **AC-17 [R/U]:** Trên trang chi tiết không có số liệu tự tổng hợp (FR-29). Review xác nhận không có code cộng thời lượng các giai đoạn hay cộng thời gian ươm vào thời gian thu hoạch.

  Có test hoặc kiểm tra tự động xác nhận không file nào trong `src/pages`, `src/components`, `src/app` (trừ test) chứa tên cây viết cứng ("Rau dền", "Húng quế", "Ớt", "Rau muống"). Ánh xạ icon theo chuỗi `ref` (`rau-den`, `hung-que`, `ot`) được phép.

### D. Mâu thuẫn và nguồn (AC-T4-4, AC-T4-5, AC-T4-6)
- [ ] **AC-18 [E]:** `/library/ot`, giai đoạn "Gieo ươm cây con", không cần mở rộng:
  - hiện đủ 2 giá trị "30–35 ngày" và "32–35 ngày";
  - giá trị đầu kèm tên "Viện Khoa học Nông nghiệp Việt Nam (VAAS)" và "Viện Nghiên cứu Rau quả (FAVRI)";
  - giá trị sau kèm "Trung tâm Khuyến nông Quốc gia";
  - mỗi tên có dấu [n] đúng số theo FR-21 ([1], [3], [4]);
  - có nhãn "Các nguồn ghi khác nhau";
  - không có khoảng gộp "30–35 ngày" đơn lẻ thay cho cả hai.
- [ ] **AC-19 [U]:** Với fixture Measure 2 value mâu thuẫn (vd fixture mâu thuẫn hợp lệ của T3a) và fixture 2 value không mâu thuẫn ("14 ngày" và "2 tuần"):
  - cả hai đều hiện đủ 2 value kèm tên nguồn;
  - chỉ ca mâu thuẫn có nhãn "Các nguồn ghi khác nhau".
- [ ] **AC-20 [E] (AC-T4-6):** Với **mỗi** cây `rau-den`, `hung-que`, `ot`:
  - số link trong mục "Nguồn tham khảo" bằng số id nguồn duy nhất của cây trong dữ liệu (2, 4, 4). Số này tính trong test từ dữ liệu, không viết cứng;
  - tập `href` bằng đúng tập `url` của các nguồn đó;
  - mọi link có `target="_blank"` và `rel` chứa cả `noopener` và `noreferrer`.
- [ ] **AC-21 [E]:** Mỗi mục nguồn hiện `publisher`, `title`, "Truy cập ngày 16/12/2026". Nguồn `language = "en"` có "(tiếng Anh)". Thứ tự mục khớp FR-21, vd `ot`: [1] VAAS, [2] RHS, [3] FAVRI, [4] Trung tâm Khuyến nông Quốc gia.
- [ ] **AC-22 [E]:** Dấu tham chiếu đúng nguồn:
  - `/library/rau-den`: khối "Tổng quan" có đúng dấu [1]; khối "Ánh sáng" có đúng [2]; khối "Tưới nước" có [1] và [2]; mục nguồn số 1 là "Trung tâm Khuyến nông thành phố Đà Nẵng".
  - Bấm [2] thì cuộn/nhảy tới mục nguồn số 2 (URL có hash hoặc mục 2 vào viewport), không mở tab mới.
- [ ] **AC-23 [U]:** Hàm đánh số nguồn (FR-21), áp lên dữ liệu thật, cho đúng thứ tự id nêu ở FR-21 cho cả 3 cây. Với fixture, nguồn chỉ xuất hiện trong value của Measure hoặc trong `tasks` vẫn được đánh số và có trong danh sách. Mọi khối hiển thị đều có ≥ 1 dấu tham chiếu.
- [ ] **AC-24 [U]:** Định dạng ngày "2026-12-16" → "16/12/2026". Chạy với `TZ=UTC` và múi giờ âm (vd `America/Los_Angeles`) vẫn ra đúng chuỗi.

### E. 404 (AC-T4-7)
- [ ] **AC-25 [E+U]:** `/library/rau-muong`, `/library/khong-co`, `/library/RAU-DEN`:
  - h1 "Không tìm thấy trang", title "Không tìm thấy trang - Vườn Nhà";
  - có link "Về trang Hôm nay", bottom nav đủ 4 mục, URL không đổi.
  - Tải lại trang (e2e) vẫn là 404 của app, không phải 404 của host.

### F. "Trồng cây này" (AC-T4-8, phạm vi Q1)
- [ ] **AC-26 [E]:** Trên `/library/hung-que`, bấm "Trồng cây này":
  - URL thành `/my-plants/new?species=hung-que`;
  - h1 "Trồng cây mới";
  - trang hiện "Cây đã chọn: Húng quế";
  - mục "Cây của tôi" trên bottom nav active.
- [ ] **AC-27 [E/U]:** `/my-plants/new`, `/my-plants/new?species=`, `/my-plants/new?species=rau-muong`:
  - hiện "Chưa chọn cây hoặc cây không có trong thư viện." và link "Xem thư viện cây" tới `/library`;
  - không crash, không phải trang 404.

  `/my-plants/abc` vẫn là trang chi tiết cây của tôi như trước (route `new` không làm hỏng route `:plantId`).
- [ ] **AC-28 [R]:** Trang `/my-plants/new` không ghi dữ liệu vào repository/IndexedDB.

### G. Phi chức năng và hồi quy
- [ ] **AC-29 [E]:** Ở viewport 360px, các trang sau không cuộn ngang (`document.documentElement.scrollWidth ≤ clientWidth`):
  - `/library`;
  - `/library/rau-den`, `/library/hung-que`, `/library/ot` sau khi mở rộng **mọi** giai đoạn;
  - `/my-plants/new?species=ot`.

  Ở 1024px và 1440px cũng không cuộn ngang. Nội dung cuối trang chi tiết (mục nguồn cuối cùng) không bị bottom nav che khi cuộn hết.
- [ ] **AC-30 [E]:** Mở, tải lại, tìm, lọc, mở rộng giai đoạn trên các trang ở AC-29: không có lỗi/cảnh báo console, không request lỗi. Không có request tới origin ngoài khi tải các trang này (chỉ bấm link nguồn mới ra ngoài).
- [ ] **AC-31 [E]:** Các vùng bấm ở NFR-2 có bounding box ≥ 44x44px ở 360px. Kiểm ít nhất: một thẻ cây, một lựa chọn lọc, nút mở rộng giai đoạn, nút "Trồng cây này", một link nguồn.
- [ ] **AC-32 [R]:** Không dùng `dangerouslySetInnerHTML`. Minh hoạ là SVG tự vẽ nhúng trong app. Cây có `ref` lạ hoặc `kind = "image"` (fixture, **[U]**) hiện icon chung, không crash.
- [ ] **AC-33 [E+U]:** Các test cũ đã sửa theo FR-34 vẫn kiểm đủ ý của T1/T3b:
  - deep link và tải lại một URL sâu thật (`/library/rau-den`) không lỗi tải JS/CSS;
  - trang con làm mục "Thư viện" active;
  - `ROUTES` trong helpers phản ánh heading mới.

  README bước kiểm staging dùng `/library/rau-den`.
- [ ] **AC-34:** Tất cả lệnh sau chạy pass, không cảnh báo lint:
  ```bash
  npm run lint
  npm run typecheck
  npm test
  npm run test:e2e
  npm run build
  ```
  `npm run build` vẫn chạy validate nội dung như trước. Không sửa dữ liệu trong `src/content/data/**`, whitelist hay `docs/content-sources.md`. Bộ kiểm K1-K13 vẫn pass.

## 7. Phụ thuộc

- Dữ liệu và schema của T3a/T3b (`src/content/**`), hàm `isConflicting` ở `src/domain/measure.ts`.
- `tools/content/readContentFromDisk.ts` (cho AC-1).
- Router, layout, `useDocumentTitle`, `NotFoundPage` của T1.
- T5 sẽ thay trang `/my-plants/new` bằng form thật, giữ hợp đồng URL `?species=<slug>` (Q1).

## 8. Giả định và quyết định phạm vi (người dùng có thể đổi)

- **Q1 - AC-T4-8 khi chưa có T5:**
  - T4 làm: nút "Trồng cây này", route `/my-plants/new?species=<slug>` và trang giữ chỗ hiện đúng cây đã chọn (FR-31 đến FR-33).
  - Chuyển sang T5:
    - form thật (tên mặc định, ngày, cách trồng, vị trí, ảnh, validate);
    - lưu cây, tạo lịch, chuyển tới trang cây;
    - hành vi cuối cùng khi `species` không hợp lệ.
  - AC-T4-8 ở kế hoạch gốc chỉ được coi là **đạt đầy đủ** khi T5 xong. T4 nghiệm thu theo AC-26 đến AC-28.
  - Lý do chọn: có thể kiểm thử ngay, không phải làm trước phần của T5, hợp đồng URL đơn giản để T5 nhận tiếp.
- **Q2 - Ví dụ "rau muong" của AC-T4-2:** rau muống chưa phát hành. Kiểm bằng unit test với fixture (AC-7) và bằng e2e với dữ liệu thật ("hung que", AC-8). Trên dữ liệu thật, "rau muong" phải ra trạng thái không có kết quả (AC-10).
- **Q3 - Thiếu tần suất tưới:**
  - Chỉ hiện văn bản `water.text` (có thể chứa số đã có nguồn, vd "2 lần mỗi ngày" ở rau dền), kèm ghi chú về hành vi app "Chưa có lịch tưới tự động cho cây này…".
  - Không dùng câu kiểu "nguồn không có số lần tưới", vì rau dền có số trong văn bản (cho ruộng rau).
- **Q4 - Giai đoạn chu kỳ lặp:** schema không có cờ "lặp", nên UI không tự suy (không viết cứng theo key). Cách thể hiện: hiện sẵn `description` của mọi giai đoạn cạnh thời lượng (FR-25), và không có số tổng hợp (FR-29). Nếu muốn có nhãn riêng (vd "Lặp lại sau mỗi lứa"), cần task nội dung/schema thêm trường có nguồn.
- **Q5 - Định dạng khoảng:** dùng "25–30 ngày" (gạch nối ngắn) cho phần số có cấu trúc. Văn bản nội dung giữ nguyên "25 đến 30".
- **Q6 - Nhãn của app:** nhãn độ khó (Dễ / Trung bình / Khó), nhóm, nhu cầu nắng, đơn vị là nhãn phân loại của app, không phải thông tin cây. Độ khó vẫn kèm số "(n/3)" đúng như AC-T4-1.
- **Q7 - `figures`:** không hiển thị riêng, vì K9 đảm bảo số trong văn bản khớp `figures` cùng khối. Nguồn của figures vẫn được đánh số và liệt kê.
- **Q8 - `tasks`:** không hiển thị ở T4 (đang rỗng). Nguồn của `tasks` (nếu sau này có) vẫn có trong "Nguồn tham khảo".
- **Q9 - Thẻ danh sách:** nhãn "Thu hoạch sau 25–30 ngày" không ghi thêm "tính từ lúc trồng cây con", vì đây không phải trường dữ liệu. Ý này hiện ở `harvestTime.text` trên trang chi tiết.
- **Q10 - Slug:** so khớp chính xác, phân biệt hoa thường. `RAU-DEN` là 404.
- **Q11 - Trạng thái tìm/lọc:** không lưu vào URL, mất khi rời trang. Có thể làm ở task sau.
- **Q12 - Bản beta:** chỉ dấu "bản beta" luôn hiện trên `/library` cho tới khi có quyết định khác. Chưa có ngưỡng tự tắt.

## 9. Rủi ro

- **RR1 (trung bình) - Test cũ đổi kỳ vọng:** sửa sai có thể làm mất kiểm tra của T1 (deep link, 404 host). Giảm thiểu: AC-33 yêu cầu giữ đủ ý, chỉ đổi slug/heading.
- **RR2 (trung bình) - Zod lọt vào bundle:** do import nhầm schema runtime. Giảm thiểu: AC-3 và quy tắc `import type`.
- **RR3 (thấp) - Lệch dữ liệu runtime và dữ liệu build:** do accessor đọc khác cách đọc của build. Giảm thiểu: AC-1.
- **RR4 (thấp) - Route `/my-plants/new` trùng `:plantId`:** giảm thiểu bằng AC-27. Id cây là UUID nên không trùng `new`.
- **RR5 (thấp) - Nguồn bối cảnh ruộng:** nguồn viết cho ruộng/vườn, không phải chậu (ghi chú phát hành của báo cáo nguồn). T4 không tự thêm cảnh báo về cây. Nếu muốn có ghi chú chung trên trang chi tiết thì cần người dùng duyệt câu chữ.
- **RR6 (thấp) - Dấu tham chiếu dày:** có thể rối mắt ở 360px. Đây là việc trình bày của develop, nhưng vẫn phải đạt AC-29 và AC-31.
