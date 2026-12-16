# Phân tích T3b - Soạn nội dung thư viện từ nguồn chính thống (bản beta, 3 cây)

Ngày phân tích: 2026-12-16. Nhánh: `feature/t3b-noi-dung-thu-vien` (tạo mới từ `main` `91148ee`).
Tài liệu gốc: `docs/pipeline/plant-care-mvp/01-phan-tich.md` (mục 3.3, 7.1, 7.5, 10, T3b, T4, T6), `docs/pipeline/t3a-schema-noi-dung/01-phan-tich.md`, bản bàn giao `/mnt/project-files/ban-giao-plant-care-app.md` (2026-12-10).

> **Làm lại từ đầu.** Nhánh T3b cũ (commit `9339c83`, `c79d2cd`, các file `research/*.md`, `regate-13b.md`, `whitelist-de-xuat.md`, `candidates.json`) không còn tồn tại và chưa từng được push. Mọi kết quả cũ chỉ là **tham khảo định hướng**, không phải chứng cứ. Mọi thông tin nội dung phải được tra cứu lại ở bước R của task này. Các mã kiểm C1–C7 cũ không dùng nữa. Bộ kiểm mới định nghĩa ở mục 7.

---

## 1. Mục tiêu

- Đưa nội dung thật đầu tiên vào thư viện cây (`src/content/data/`) cho **3 cây: rau dền, húng quế, ớt**. Mọi thông tin lấy từ nguồn chính thống trong whitelist, viết lại bằng lời của mình, truy vết được tới từng trang nguồn.
- Phát hành dưới dạng **bản beta** (ít hơn 6 cây), có báo cáo nguồn `docs/content-sources.md` cho người dùng đọc và xác nhận.
- Người hưởng lợi:
  - Người dùng cuối (người mới trồng cây ở ban công). Họ thấy nội dung qua T4, T5, T6.
  - Các task sau (T4, T6) có dữ liệu thật để làm giao diện và lịch.

## 2. Phạm vi

### 2.1. Trong phạm vi
1. Thay đổi schema/validate T3a theo các quyết định nới quy tắc ở mục 13:
   - `why`, `successSign` của bước hướng dẫn thành tuỳ chọn.
   - `water.frequency` thành tuỳ chọn.
2. Thêm domain thứ 20 `khuyennong.danang.gov.vn` vào whitelist.
3. **Bước R (tra cứu web):** tra cứu cho 3 cây. Mỗi cây ghi một file chứng cứ.
4. **Bước D (develop):**
   - Chuyển các cây đạt thành `src/content/data/plants/<slug>.json` và `src/content/data/sources.json`.
   - Viết `docs/content-sources.md`.
   - Ghi bảng truy vết trong `02-develop-log.md`.
   - Sửa các test "thư viện rỗng".
   - Thêm bộ kiểm tự động (mục 7).
   - Cập nhật `src/content/README.md`.
5. Ghi 9 cây còn lại vào mục "Cây bị loại / chưa phát hành trong bản beta" của báo cáo. Lý do lấy từ bản bàn giao, **không tra cứu lại**.
6. Kiểm chứng nguồn bằng agent có web sau review (AC-T3b-10). Ghi biên bản chờ người dùng xác nhận (AC-T3b-11).

### 2.2. Ngoài phạm vi (không làm)
- Tra cứu hoặc phát hành bất kỳ cây nào ngoài rau dền, húng quế, ớt. Gồm:
  - 9 cây còn lại ở mục 3.3.
  - 3 cây dự phòng rau mùi, cải xanh, cải thìa.
  - Phương án "Cà chua (trồng chậu)".
  - Phương án ghép mốc cho xà lách.
- Các câu hỏi ở mục 7 bản bàn giao. Chưa được trả lời, quy ước giữ phạm vi 3 cây.
- Thêm bất kỳ domain whitelist nào khác ngoài `khuyennong.danang.gov.vn`. Nếu cần thì **dừng và hỏi người dùng**.
- Giao diện thư viện (T4), accessor runtime (T4), logic lịch (T6). Task này chỉ ghi hệ quả cho T4/T6 (mục 10).
- Ảnh lấy từ trang nguồn. Chỉ dùng minh hoạ tự tạo hoặc icon (license `self-made`).
- Sửa kế hoạch tổng `plant-care-mvp/01-phan-tich.md`. Hệ quả cho T4/T6 ghi ở mục 10 và trong `src/content/README.md`.
- Script kiểm link chết định kỳ.

## 3. Hiện trạng codebase liên quan (đã khảo sát)

| Thành phần | Hiện trạng | Việc của T3b |
|---|---|---|
| `src/content/schema/plant.ts` | `StageGuideStepSchema.why`, `.successSign` bắt buộc. `WaterBlockSchema.frequency` bắt buộc. `stages` min 3, `steps` min 1 | Chuyển 3 trường thành tuỳ chọn (mục 6.1) |
| `src/content/validate/relations.ts` | Dòng 58 luôn đưa `plant.water.frequency` vào danh sách Measure của khối `water` | Phải xử lý khi vắng `frequency` |
| `src/content/__fixtures__/fixtures.ts` | Fixture FAIL `x26` "thiếu water.frequency" | Đổi thành PASS, hoặc thay bằng fixture phù hợp quy tắc mới |
| `src/content/schema/schema.test.ts` | Test "water.frequency, harvestTime, light là bắt buộc" | Đổi tên/nội dung cho đúng quy tắc mới |
| `src/content/whitelist/source-whitelist.json` | 19 mục. Không có test nào ép đúng 19 | Thêm mục thứ 20 |
| `src/content/data/` | `meta.json` = `{ "contentVersion": 1 }`. `sources.json` rỗng. `plants/` chỉ có `.gitkeep` | Thêm dữ liệu thật |
| `tools/content/real-content.test.ts` | Test "dữ liệu khởi đầu rỗng (0 cây, 0 nguồn)". Test "plants chỉ có .gitkeep" | Sửa (mục 6.8) |
| `validateFromDisk` | Đã trả `stats.blocks` (số khối có `sources`) | Dùng làm tổng số khối cho QC |
| `src/domain/measure.ts` | `resolveScheduleInterval`, `resolveDurationBounds`, `isConflicting` | Dùng `isConflicting` cho báo cáo mâu thuẫn. Không sửa |
| `.gitignore` | Chưa có `.cache/` | Thêm `.cache/` |

Lệnh dự án: `npm run lint`, `npm run typecheck`, `npm test`, `npm run validate:content`, `npm run build`, `npm run test:e2e`.

## 4. Quy trình thực hiện (bắt buộc theo thứ tự)

| Bước | Ai làm | Có web? | Đầu ra |
|---|---|---|---|
| **R - Tra cứu** | Agent có WebSearch + WebFetch. Chạy **trước** develop | Có | `docs/pipeline/t3b-noi-dung-thu-vien/research/<slug>.md` cho từng cây. `research/whitelist-khuyennong-danang.md` (chứng cứ domain). Văn bản trang tải về (nếu có) ở `.cache/t3b-sources/` |
| **D - Develop** | Agent develop | Không | Thay đổi schema/whitelist. Dữ liệu cây. `docs/content-sources.md`. Bộ kiểm. `02-develop-log.md` (có bảng truy vết) |
| **Review** | Agent review | Không | `03-review-log.md` |
| **V - Kiểm chứng nguồn** | Agent có web, chạy sau review APPROVED, **trước merge** | Có | `03b-kiem-chung-nguon.md` (AC-T3b-10) |
| Merge + QC | Orchestrator, agent qc | Không | Merge vào `main`. `04-qc-log.md` |
| **Xác nhận người dùng** | Người dùng | - | `05-xac-nhan-nguoi-dung.md`, trạng thái "Chờ xác nhận" (AC-T3b-11). **Không chặn merge** |

Quy tắc chung:
- Agent develop **chỉ** được dùng thông tin đã có trong file chứng cứ `research/<slug>.md`. Thiếu thông tin thì bỏ khối tuỳ chọn, hoặc báo về để bổ sung bước R. Không tự điền.
- Sau 3 vòng sửa vẫn fail ở bất kỳ bước nào thì dừng và báo người dùng.
- File chứng cứ `research/*.md` **phải được commit vào nhánh** cùng task. Bài học từ lần mất dữ liệu trước.

### 4.1. Bước R - yêu cầu với file chứng cứ `research/<slug>.md`

Mỗi file gồm:
1. **Đầu file:** tên cây, slug, ngày tra cứu. Các truy vấn đã chạy, ưu tiên tier 1 tiếng Việt (S3). Lý do dùng nguồn tier 2 nếu có.
2. **Danh sách nguồn:** mỗi nguồn có URL tuyệt đối `https://`, tổ chức, tiêu đề bài, ngày truy cập (YYYY-MM-DD, đúng ngày thực sự mở trang), tier, ngôn ngữ, domain whitelist khớp. Trang là bản lưu đệm hoặc có ngày đăng sớm hơn thì ghi chú.
3. **Bảng mục thông tin:** mỗi thông tin dự định dùng là một dòng, có mã ổn định (vd `RD-07` cho rau dền), gồm:
   - Loại thông tin: cách trồng / ánh sáng / tưới / đất / phân / giai đoạn X / thời lượng / thu hoạch / bước / lỗi thường gặp / vật tư.
   - URL nguồn.
   - **Vị trí trên trang**: tiêu đề mục, đoạn thứ mấy, bảng.
   - **Diễn giải nội dung** bằng lời của người tra cứu. Không chép nguyên văn dài. Cụm nguyên văn (nếu cần để đối chiếu số liệu) phải dưới 15 từ và đặt trong ngoặc kép.
   - Con số gốc kèm đơn vị gốc.
   - **Điểm gốc** của mốc thời gian (tính từ gieo / từ trồng / từ nảy mầm...).
   - Bối cảnh áp dụng: chậu hay ruộng, giống cụ thể nếu nguồn nêu.
4. **Phép tính suy ra:** các phép đổi đơn vị (mục 13, quyết định 2) và phép trừ mốc khoảng (quyết định 5). Mỗi phép ghi đầy đủ đầu vào (mã mục), công thức, kết quả.
5. **Mâu thuẫn:** các giá trị khác nhau giữa nguồn cho cùng một đại lượng, kèm mã mục.
6. **Kết luận đạt/loại:** checklist điều kiện phát hành (mục 5). Mỗi điều kiện ghi "đạt" kèm mã mục, hoặc "thiếu". Nếu loại thì ghi lý do cụ thể.

Ngoài ra:
- Văn bản trang nguồn tải về để kiểm trùng chữ lưu ở `.cache/t3b-sources/<source-id hoặc slug>.txt`, **không đưa vào repo**.
- WebFetch chỉ trả bản tóm tắt. File chứng cứ phải ghi rõ thông tin nào xác nhận qua WebFetch (tóm tắt) và thông tin nào qua văn bản trang đầy đủ (nếu có).
- Cần nguồn từ domain ngoài 20 domain whitelist thì **dừng, không dùng**, ghi vào file và báo orchestrator để hỏi người dùng.
- `research/whitelist-khuyennong-danang.md`: URL trang chứng minh domain thuộc Trung tâm Khuyến nông Đà Nẵng (hoặc tên chính xác của đơn vị trên trang), ngày xác minh, cách xác minh. Dùng để điền `evidenceUrl`, `verification`, `verifiedAt` của mục whitelist.

### 4.2. Bước V - kiểm chứng nguồn (AC-T3b-10)
- Tổng số khối = `stats.blocks` của validate. Danh sách khối do lệnh liệt kê khối in ra (mục 7.2, P1).
- Chọn ngẫu nhiên **≥ 20% số khối, tối thiểu 10** (tổng < 10 thì kiểm tất cả). Ghi cách chọn ngẫu nhiên (seed hoặc danh sách số ngẫu nhiên) và danh sách khối đã chọn.
- Với mỗi khối, mở từng URL nguồn của khối. Xác nhận ba điều:
  - Trang truy cập được.
  - Trang thuộc đúng tổ chức ghi trong `publisher`.
  - Thông tin trong khối, **kể cả con số** (sau phép đổi/trừ đã ghi trong bảng truy vết), khớp với trang.
- WebFetch chỉ trả tóm tắt nên agent phải hỏi đích danh thông tin/con số cần đối chiếu. Sau khi hỏi đích danh mà vẫn không xác nhận được thì ghi "không xác nhận được" và **tính là Fail**.
- Một khối Fail thì toàn bộ AC-T3b-10 Fail. Quay lại develop (hoặc bước R) sửa, rồi kiểm chứng lại các khối đã sửa cộng một mẫu mới.

## 5. Điều kiện phát hành một cây (S7 sau khi nới)

Một cây chỉ được phát hành khi có **đủ** các mục sau, mỗi mục truy được về mục thông tin trong file chứng cứ:

| # | Điều kiện | Bắt buộc? |
|---|---|---|
| E1 | ≥ 1 cách trồng (`plantingMethods`), mỗi cách trỏ tới một giai đoạn bắt đầu hợp lệ | Có |
| E2 | Ánh sáng (`light`, có `level`). `sunHours` chỉ khi nguồn có số | Có |
| E3 | Nước/tưới (`water.text`) có nguồn. **Tần suất dạng số là tuỳ chọn.** Nguồn chỉ mô tả bằng chữ thì được | Có (khối). Số: không |
| E4 | **≥ 3 giai đoạn, mỗi giai đoạn có thời lượng có nguồn.** Thời lượng lấy trực tiếp, qua đổi đơn vị (quyết định 2), hoặc qua trừ mốc khoảng (quyết định 5). Không có cách suy ra nào khác | Có (**không nới**) |
| E5 | Mỗi giai đoạn có ≥ 1 bước có `whatToDo`. `why`, `successSign` chỉ điền khi có nguồn | Có |
| E6 | Thời gian thu hoạch (`harvestTime.daysToHarvest`) có nguồn, lấy trực tiếp hoặc đổi đơn vị | Có |
| E7 | Mọi nguồn thuộc 20 domain whitelist | Có (**không nới**) |
| E8 | Tổng quan (`overview`) có nguồn | Có (schema) |

- Khối tuỳ chọn (`soil`, `fertilizer`, `supplies`, `commonMistakes`, `figures`, `sunHours`, `water.frequency`, `why`, `successSign`) thiếu nguồn thì **bỏ khối/trường đó**, không loại cả cây. Ghi vào mục "Các khối bị bỏ vì thiếu nguồn" của báo cáo.
- Thiếu bất kỳ điều kiện bắt buộc nào thì **loại cây**, ghi lý do trong báo cáo. Không hạ chuẩn. Số cây phát hành N có thể nhỏ hơn 3.
- **N = 0** thì task dừng với trạng thái cần người dùng quyết định. Không phát hành gì, không merge dữ liệu.
- Khi N < 3: cụm trong báo cáo là "bản beta, N cây" với N thực tế. Mọi AC dùng N thay cho 3.
- Kết quả "đạt" của bản bàn giao cũ **không** thay thế bước R. Bước R có thể cho kết quả khác.

## 6. Yêu cầu chức năng

### 6.1. Thay đổi schema và validate
- FR-1: `StageGuideStep.why` và `StageGuideStep.successSign` thành **tuỳ chọn**. Khi có mặt vẫn phải là `Text` hợp lệ: không rỗng sau khi cắt, ≤ 1500 ký tự, không `<`/`>`.
- FR-2: `WaterBlock.frequency` thành **tuỳ chọn**. Khi có mặt, mọi quy tắc Measure cũ vẫn áp dụng: nhóm đơn vị frequency, `MEASURE_SOURCE_NOT_IN_BLOCK`, giới hạn. Validate không lỗi và không crash khi vắng `frequency`.
- FR-3: Mọi quy tắc T3a khác giữ nguyên:
  - `stages` min 3, `steps` min 1, `sources` min 1.
  - Whitelist, tier, URL.
  - Mâu thuẫn lưu nhiều `values`.
- FR-4: Cập nhật fixture/test T3a cho khớp:
  - `x26` không còn là ca FAIL.
  - Thêm fixture PASS: cây không có `water.frequency`; bước không có `why`/`successSign`.
  - Thêm fixture FAIL: `why` rỗng hoặc chỉ khoảng trắng; `successSign` rỗng; `water.frequency` có mặt nhưng `values` rỗng.
  - Bộ test T3a cũ còn lại vẫn pass.
- FR-5: `src/content/index.ts` vẫn chỉ export kiểu. Kiểu TypeScript phản ánh trường tuỳ chọn mới.

### 6.2. Whitelist
- FR-6: Thêm mục `khuyennong.danang.gov.vn`:
  - `tier: 1`, `scope: "organization"`, `organization` theo tên trên trang.
  - `reason` ghi "đã được người dùng duyệt trong T3b".
  - `verification` ≥ 20 ký tự, `evidenceUrl` thuộc chính domain này, `verifiedAt` lấy từ `research/whitelist-khuyennong-danang.md`.
  - Tổng whitelist = 20 mục.
- FR-7: Không thêm domain nào khác.

### 6.3. Dữ liệu nội dung
- FR-8: Mỗi cây đạt có file `src/content/data/plants/<slug>.json`. Slug cố định:
  - Rau dền: `rau-den`, `group: "leafy"`.
  - Húng quế: `hung-que`, `group: "herb"`.
  - Ớt: `ot`, `group: "fruiting"`.

  Nhóm lấy theo mục 3.3 kế hoạch tổng.
- FR-9: `sources.json` khai báo mỗi URL đúng một lần. Mọi nguồn được ít nhất một khối dùng (validate đã kiểm `SOURCE_UNUSED`). `accessedAt` = ngày truy cập ghi trong file chứng cứ.
- FR-10: Mọi con số nằm trong `Measure` hoặc `figures` của **đúng khối** dùng nó, kèm id nguồn. Đơn vị theo bảng T3a. Tháng đổi sang ngày (1 tháng = 30 ngày). Inch/ft đổi sang cm (1 inch = 2,54 cm, 1 ft = 30,48 cm). Ghi phép đổi trong bảng truy vết.
- FR-11: Thời lượng giai đoạn suy ra từ mốc dạng khoảng theo quyết định 5 (mục 13). Ngoài phép đổi đơn vị và phép trừ mốc này, **không** được suy ra số theo cách nào khác: không cộng dồn thời lượng giai đoạn để ra thời gian thu hoạch, không lấy trung bình, không làm tròn khác với nguồn.
- FR-12: Mâu thuẫn giữa nguồn: lưu đủ các `values`, mỗi value kèm nguồn của nó, không chọn thay (S4). Mâu thuẫn bằng lời thì tách câu, mỗi câu có nguồn của mình.
- FR-13: Húng quế **không** dùng con số tưới 7–10 ngày của University of Minnesota Extension. Lý do: nguồn không nói con số áp dụng cho chậu. Ghi điều này vào mục "Các khối bị bỏ" hoặc "Ghi chú" của báo cáo.
- FR-14: Khi `water.frequency` vắng: `water.text` mô tả cách tưới bằng chữ theo nguồn. Không có mẫu việc `type: "water"` với `schedule.type: "repeat"` ở bất kỳ giai đoạn nào. Mẫu việc tưới một lần (`once`) chỉ được có khi `offsetDays` có nguồn.
- FR-15: Khi `water.frequency` có mặt: **mọi giai đoạn** có ≥ 1 mẫu việc `type: "water"`, `schedule.type: "repeat"`, `interval` có nguồn. Nếu có giai đoạn không có cây trong đất (vd ngâm hạt) thì dừng và báo lại, không tự đặt ngoại lệ.
- FR-16: Văn phong (AC-T3b-9):
  - Tiếng Việt, câu ngắn.
  - `whatToDo` tối đa 3 câu.
  - Văn bản thuần, không markup.
  - **Viết lại hoàn toàn, không trích dẫn trực tiếp**: trường văn bản hiển thị của cây không chứa ký tự ngoặc kép (`"` `“` `”` `«` `»`).
- FR-17: Con số trong văn bản tự do. Mọi số xuất hiện trong trường văn bản của một khối phải bằng `min` hoặc `max` của một Measure/figure trong **cùng khối**. Trường văn bản gồm `text`, `description`, `whatToDo`, `why`, `successSign`, `instruction`, `title`, `label`, `completionSigns`, `items`, `name`, `note`, `alt`. Số thập phân viết dấu phẩy kiểu Việt (`2,5`) được hiểu là 2.5.
- FR-18: `illustration` dùng `license: "self-made"`, không dùng ảnh từ trang nguồn.
- FR-19: `meta.json` giữ `contentVersion: 1`. Đây là lần đầu có cây và chưa có dữ liệu người dùng tham chiếu.
- FR-20: Key ổn định (K12): `slug`, `stage.key`, `plantingMethod.key`, `task.id` là kebab-case ASCII. Ghi trong develop log rằng các key này sẽ bị đóng băng sau khi merge.

### 6.4. Độ khó (AC-T3b-8)
- FR-21: `difficulty` tính bằng một hàm thuần từ dữ liệu có nguồn của cây. Bộ tiêu chí được ghi trong báo cáo. Bộ kiểm tự động tính lại và so với giá trị trong file.
- FR-22: Bộ tiêu chí **đề xuất** (ngưỡng là phân loại của app, không phải kiến thức trồng cây, chờ người dùng duyệt ở AC-T3b-11):
  - Gọi `H` = `maxDays` của `resolveDurationBounds(harvestTime.daysToHarvest.values)`.
  - `H ≤ 60` → 1.
  - `61 ≤ H ≤ 120` → 2.
  - `H > 120` → 3.

  Develop được đổi ngưỡng hoặc thêm tiêu chí nếu tiêu chí đó tính được từ trường có cấu trúc của schema. Phải ghi lý do trong develop log và báo cáo. Không dùng tiêu chí cảm tính hay văn bản tự do.

### 6.5. Báo cáo `docs/content-sources.md` (S8)
Bắt buộc có các mục sau (tên mục có thể khác chút, nhưng nội dung phải đủ):
1. Câu trạng thái chứa **đúng cụm "bản beta, N cây"** (N = số file cây phát hành, ở đây dự kiến "bản beta, 3 cây"). Kèm ngày cập nhật.
2. **Nguồn theo cây.** Mỗi cây phát hành một mục. Mỗi nguồn ghi:
   - URL tuyệt đối, tổ chức, tiêu đề, ngày truy cập, tier.
   - Danh sách **đường dẫn khối** dùng nguồn đó (dạng đường dẫn của validate, vd `stages[gieo-hat].steps[0]`).
   - Nếu là tier 2: lý do không dùng tier 1 (S3).
3. **Mâu thuẫn đã ghi nhận:** cây, đường dẫn khối, trường, các giá trị kèm nguồn.
4. **Các khối/trường bị bỏ vì thiếu nguồn**, theo cây. Gồm `water.frequency` vắng và lý do, ví dụ FR-13.
5. **Ghi chú phát hành:** các phép đổi đơn vị, phép trừ mốc, bối cảnh nguồn khác ban công/chậu (vd số liệu cho ruộng) mà người dùng cần biết.
6. **Cây bị loại / chưa phát hành trong bản beta.**
   - Liệt kê đủ các ứng viên mục 3.3 không phát hành: 9 cây cố định (bảng dưới) và cây nào trong 3 cây bị loại ở bước R.
   - Với 9 cây, ghi rõ: "Kết quả đợt tra cứu ngày 2026-12-10; file chứng cứ của đợt đó không còn; không tra cứu lại trong bản beta."
7. **Bộ tiêu chí tính độ khó** và giá trị tính ra cho từng cây. Ghi "ngưỡng chờ người dùng duyệt".
8. **Domain đã thêm vào whitelist và lý do:** `khuyennong.danang.gov.vn` (người dùng đã duyệt, tier 1).
9. **Các quyết định nới quy tắc đang áp dụng** (tóm tắt mục 13).
10. **Lưu ý về `water.frequency` tuỳ chọn:** cây không có số lần tưới thì app không tạo lịch tưới tự động.

Bảng lý do cho 9 cây (lấy từ bản bàn giao mục 4 và 7, không thêm thông tin mới):

| Cây | Lý do ghi trong báo cáo |
|---|---|
| Cà chua bi | Đã xác nhận điều kiện, không đạt: bài VAAS có thời lượng giai đoạn viết về giống cà chua F1 Red Crown 250, không phải cà chua bi. Phương án đổi thành "Cà chua (trồng chậu)" đang chờ người dùng quyết định |
| Xà lách | Đã xác nhận điều kiện, không đạt: mốc "rau non 25–40 ngày" không rõ tính từ gieo hay từ trồng. Phương án ghép mốc từ trang Đà Nẵng trộn mô hình ruộng với chậu, chưa được duyệt |
| Rau muống, cải ngọt, hành lá, mồng tơi, bạc hà, tía tô, rau răm | Thiếu ≥ 3 giai đoạn có thời lượng có nguồn. Một số cây trong nhóm này còn thiếu nguồn về ánh sáng (bản bàn giao không ghi rõ là cây nào) |

### 6.6. Bảng truy vết trong `02-develop-log.md`
- FR-23: Mỗi khối (mỗi đường dẫn khối của validate) của mỗi cây có ≥ 1 dòng. Mỗi dòng gồm:
  - Đường dẫn khối.
  - id nguồn và URL.
  - Mã mục thông tin trong `research/<slug>.md`.
  - Vị trí trên trang.
- FR-24: Mỗi value của mỗi Measure/figure có một dòng riêng. Dòng ghi:
  - Cây, đường dẫn khối, trường, chỉ số value.
  - Con số gốc + đơn vị gốc → giá trị lưu.
  - Phép tính nếu có. Phép trừ mốc ghi đủ `a1, a2, b1, b2`, điểm gốc, điều kiện `b1 > a2`, kết quả `[b1 − a2, b2 − a1]`.
  - Mã mục chứng cứ.
- FR-25: Develop log ghi:
  - Kết quả mọi lệnh ở mục 14.
  - Tổng số khối.
  - Kết quả kiểm trùng 15 từ, hoặc ghi "bỏ qua vì không có `.cache`".
  - Xác nhận đã đọc đối chiếu bằng mắt văn bản với diễn giải trong file chứng cứ.

### 6.7. Bộ kiểm tự động
Xem mục 7.

### 6.8. Sửa test "thư viện rỗng" (`tools/content/real-content.test.ts`)
- FR-26: Thay test "T3a: dữ liệu khởi đầu rỗng (0 cây, 0 nguồn)" bằng test ngưỡng beta (K1). Test này không còn ép 0 cây.
- FR-27: Thay test "plants chỉ có .gitkeep" bằng test:
  - Thư mục `plants/` chỉ chứa `.gitkeep` (nếu còn) và file `<slug>.json` của các slug thuộc danh sách 12 ứng viên.
  - Không file nào, kể cả `meta.json` và `sources.json`, chứa `cay-mau-kiem-thu`.

### 6.9. Tài liệu
- FR-28: `src/content/README.md` cập nhật:
  - `why`/`successSign`/`water.frequency` tuỳ chọn và hệ quả cho T4/T6.
  - Các lệnh kiểm mới.
  - Whitelist 20 mục.
- FR-29: `.gitignore` có `.cache/`. Không file nào trong `.cache/` được commit.

## 7. Bộ kiểm tự động (định nghĩa lại, thay C1–C7 cũ)

Tên lệnh npm do develop đặt, ghi trong develop log và README.

### 7.1. Chạy trong `npm test` (hàng rào lâu dài, chạy trên dữ liệu thật)
| Mã | Kiểm | Fail khi |
|---|---|---|
| K1 | Ngưỡng beta | Số cây = 0. Hoặc số cây < 6 mà báo cáo không chứa đúng cụm `bản beta, N cây` với N = số file cây |
| K2 | Đủ ứng viên | Một trong 12 ứng viên mục 3.3 vừa không phải cây phát hành, vừa không có tên trong mục "Cây bị loại / chưa phát hành trong bản beta" của báo cáo. Hoặc một cây phát hành lại nằm trong mục đó |
| K3 | Slug | Slug cây không thuộc danh sách slug của 12 ứng viên (cố định trong test, gồm `rau-den`, `hung-que`, `ot`...). Hoặc slug trùng |
| K4 | URL dữ liệu ↔ báo cáo | Tập URL trong `sources.json` khác tập URL trong mục "Nguồn theo cây" của báo cáo (thiếu chiều nào cũng fail) |
| K5 | Khối dùng nguồn ↔ báo cáo | Với mỗi URL, danh sách đường dẫn khối ghi trong báo cáo khác danh sách khối thực sự dùng id nguồn đó trong dữ liệu |
| K6 | Mâu thuẫn ↔ báo cáo | Một Measure có `isConflicting = true` mà không có trong mục mâu thuẫn của báo cáo (theo cây + đường dẫn khối + trường), hoặc ngược lại |
| K7 | `whatToDo` ≤ 3 câu | Có bước có hơn 3 câu (câu tách bởi `.`, `!`, `?` theo sau là khoảng trắng hoặc hết chuỗi) |
| K8 | Không trích dẫn trực tiếp | Trường văn bản hiển thị trong file cây chứa `"` `“` `”` `«` `»` |
| K9 | Số trong văn bản | Một số trong trường văn bản của khối không bằng `min`/`max` của Measure/figure nào trong cùng khối (FR-17) |
| K10 | Quy tắc tưới | Vi phạm FR-14 hoặc FR-15 |
| K11 | Độ khó | `difficulty` khác giá trị hàm tiêu chí tính lại (FR-21) |
| K12 | Ảnh | `illustration.license` khác `self-made` |
| K13 | Whitelist | Whitelist không có `khuyennong.danang.gov.vn`, hoặc số mục khác 20 |

Mỗi kiểm K1–K13 phải có ít nhất một ca test âm (dữ liệu/báo cáo giả lập vi phạm thì fail), không chỉ chạy trên dữ liệu thật.

### 7.2. Lệnh quy trình (chạy tay, không bắt buộc trong `npm test`)
| Mã | Lệnh làm gì | Kết quả |
|---|---|---|
| P1 | Liệt kê khối | In tổng số khối (bằng `stats.blocks`) và danh sách đánh số các đường dẫn khối theo cây, để bước V chọn mẫu |
| P2 | Độ phủ truy vết | Fail nếu một đường dẫn khối hoặc một value Measure/figure không có dòng trong bảng truy vết `02-develop-log.md` |
| P3 | Độ phủ chứng cứ | Fail nếu một URL trong `sources.json` không xuất hiện trong `research/<slug>.md` của cây dùng nó |
| P4 | Kiểm trùng 15 từ (lớp phụ) | So văn bản của file cây với `.cache/t3b-sources/*`, sau khi chuẩn hoá chữ thường và khoảng trắng. Fail nếu có ≥ 15 từ liên tiếp trùng. Không có `.cache` thì in cảnh báo "bỏ qua" và thoát 0. Kiểm này **không** thay việc đọc đối chiếu bằng mắt |

## 8. Yêu cầu phi chức năng
- **Độ tin cậy nội dung:** tuân thủ 7.5 kế hoạch tổng, trừ các điểm đã nới ở mục 13. S5 không nới: không dùng kiến thức sẵn có của model, không điền tạm.
- **Bản quyền:** viết lại hoàn toàn, không trích dẫn trực tiếp, không ảnh từ nguồn.
- **Riêng tư:** `.cache/` không vào repo. Không gửi dữ liệu người dùng ra ngoài (không áp dụng ở task này).
- **Build:** `npm run build` vẫn chạy validate. Nội dung sai thì build fail như T3a.
- **UX văn bản:** tiếng Việt, câu ngắn, tránh thuật ngữ. Không yêu cầu UI ở task này.

## 9. Tiêu chí nghiệm thu

Kế thừa AC-T3b-1..11 của kế hoạch tổng, đã điều chỉnh theo mục 13. N = số cây phát hành (dự kiến 3).

**Quy trình và chứng cứ**
- [ ] AC-T3b-0a: Có `research/<slug>.md` cho cả 3 cây, đủ các phần ở 4.1. Mỗi file có kết luận đạt/loại kèm checklist E1–E8 (mục 5). Có `research/whitelist-khuyennong-danang.md`. Các file này được commit trên nhánh.
- [ ] AC-T3b-0b: Không file nào trong `.cache/` bị commit. `.gitignore` có `.cache/`.

**Schema và whitelist**
- [ ] AC-T3b-S1: Cây không có `water.frequency` và bước không có `why`/`successSign` pass validate (có fixture PASS). `why`/`successSign` rỗng hoặc toàn khoảng trắng thì FAIL (có fixture). Toàn bộ test T3a còn lại vẫn pass.
- [ ] AC-T3b-S2: Whitelist có đúng 20 mục, có `khuyennong.danang.gov.vn` với đủ `tier: 1`, `verification`, `evidenceUrl` (thuộc domain đó), `verifiedAt` khớp file chứng cứ. Không có domain mới nào khác.

**Nội dung**
- [ ] AC-T3b-1: `npm run validate:content` báo hợp lệ trên dữ liệu thật. Mọi khối có `sources`, mọi URL tuyệt đối, https, đúng whitelist.
- [ ] AC-T3b-2: N ≥ 1 (ngưỡng beta, thay cho ≥ 6). Báo cáo chứa đúng cụm "bản beta, N cây" (dự kiến "bản beta, 3 cây"). Không có cây nào ngoài rau dền, húng quế, ớt được phát hành. N = 0 thì task dừng, cần người dùng quyết định (K1, K3).
- [ ] AC-T3b-3: Mỗi cây phát hành:
  - Có ≥ 3 giai đoạn, mỗi giai đoạn có thời lượng có nguồn.
  - Mỗi giai đoạn có ≥ 1 bước có `whatToDo`.
  - Mỗi cách trồng trỏ tới giai đoạn bắt đầu hợp lệ.
  - Quy tắc tưới FR-14/FR-15 đúng (K10).
  - Mọi thời lượng suy ra có phép tính trong bảng truy vết, thoả `b1 > a2`, cùng nguồn, cùng điểm gốc.
- [ ] AC-T3b-4: `docs/content-sources.md` đủ 10 mục ở 6.5. URL dữ liệu ↔ báo cáo khớp hai chiều. Khối dùng từng nguồn khớp dữ liệu. Kiểm bằng test tự động K4, K5.
- [ ] AC-T3b-5: Mục "Cây bị loại / chưa phát hành trong bản beta" có đủ 9 cây ở bảng 6.5, cùng mọi cây trong 3 cây bị loại ở bước R. Mỗi cây ghi rõ thiếu điều kiện bắt buộc nào. 9 cây có câu ghi nhận đợt tra cứu ngày 2026-12-10, chứng cứ không còn, không tra cứu lại (K2).
- [ ] AC-T3b-6: Mọi mâu thuẫn lưu đủ các value kèm nguồn và có trong báo cáo (K6). Húng quế không dùng con số tưới 7–10 ngày của UMN (FR-13), lý do ghi trong báo cáo.
- [ ] AC-T3b-7: Bản quyền:
  - Không có trích dẫn trực tiếp trong nội dung cây (K8).
  - Kiểm trùng 15 từ (P4) pass, hoặc ghi "bỏ qua vì không có `.cache`" trong develop log kèm xác nhận đã đọc đối chiếu bằng mắt.
  - Không có ảnh từ trang nguồn (K12).
- [ ] AC-T3b-8: `difficulty` của mỗi cây bằng giá trị tính lại theo bộ tiêu chí ghi trong báo cáo (K11).
- [ ] AC-T3b-9: Slug đúng danh sách (`rau-den`, `hung-que`, `ot`), duy nhất, kebab-case. `whatToDo` ≤ 3 câu (K7). Số trong văn bản có Measure/figure cùng khối (K9).
- [ ] AC-T3b-T: Bảng truy vết phủ mọi khối và mọi value số (P2 pass). Mọi URL có trong file chứng cứ của cây (P3 pass). Mỗi phép đổi đơn vị chỉ dùng hệ số ở quyết định 2.

**Test, lệnh**
- [ ] AC-T3b-L: `npm run lint`, `npm run typecheck`, `npm test`, `npm run validate:content`, `npm run build`, `npm run test:e2e` đều pass.
  - Hai test "thư viện rỗng" đã được thay theo 6.8.
  - Mỗi kiểm K1–K13 có ca test âm.
  - Lệnh P1 in tổng số khối bằng `stats.blocks`.

**Kiểm chứng và xác nhận**
- [ ] AC-T3b-10 (agent có web, sau review, trước merge): `03b-kiem-chung-nguon.md` ghi:
  - Tổng số khối.
  - Cách chọn ngẫu nhiên.
  - Danh sách ≥ 20% khối (tối thiểu 10).
  - Với từng khối: URL đã mở, truy cập được, đúng tổ chức, nội dung và số khớp.

  Không có khối nào Fail hoặc "không xác nhận được".
- [ ] AC-T3b-11 (thủ công, **không chặn merge**): Có `05-xac-nhan-nguoi-dung.md`, trạng thái "Chờ người dùng xác nhận". Nội dung nêu:
  - Người dùng cần đọc `docs/content-sources.md`.
  - Người dùng cần duyệt ngưỡng độ khó.
  - Nơi ghi kết quả xác nhận.

## 10. Hệ quả cho T4/T6 (phải ghi vào `src/content/README.md`)
- **T4:**
  - Khối tưới hiển thị `water.text`. Chỉ hiển thị số lần tưới khi có `water.frequency`.
  - Bước hướng dẫn chỉ hiển thị "vì sao"/"dấu hiệu làm đúng" khi có, không hiển thị nhãn rỗng.
  - Trang `/library` chỉ có N cây. Nên có chỉ dấu "bản beta".
  - Slug cây bị loại (vd `rau-muong`) trả 404 của app (AC-T4-7).
- **T5:** Trang chi tiết cây có thể không có "việc sắp tới" về tưới. Không được coi đó là lỗi.
- **T6:**
  - Cây không có `water.frequency` và không có mẫu việc tưới lặp thì **không tạo lịch tưới tự động**.
  - Logic lịch không được gọi `resolveScheduleInterval` với giá trị vắng.
  - "Hôm nay" có thể rỗng với cây này: hiện trạng thái rỗng AC-T6-6.
  - AC-T6-1 cần thêm ca biên "cây không có tần suất tưới".
  - Có thể gợi ý người dùng tự thêm việc tưới (AC-T6-7).
- R11 không đổi: chỉ áp dụng khi có giá trị.

## 11. Giả định
- G1: Chỉ 3 cây trong phạm vi. Các câu hỏi mục 7 bản bàn giao chưa được trả lời, quy ước giữ phạm vi.
- G2: Agent bước R và bước V có WebSearch/WebFetch. Develop, review, qc không có web. Nếu bước R không có web thì dừng, không soạn nội dung.
- G3: Ngày truy cập nguồn là ngày chạy bước R (từ 2026-12-16 trở đi), không lấy ngày 2026-12-10 của đợt cũ.
- G4: Bảng đơn vị T3a đủ dùng (tháng đổi sang ngày). Nếu nguồn cần đơn vị mới thì mở rộng schema bằng thay đổi có review, ghi trong develop log.
- G5: Ngưỡng độ khó ở FR-22 là đề xuất của BA. Đây là phân loại của app, chờ người dùng duyệt ở AC-T3b-11. Đổi ngưỡng sau này chỉ cần sửa hàm tiêu chí và báo cáo.
- G6: Một số nguồn mô tả canh tác ruộng chứ không phải chậu. Được dùng nếu đạt điều kiện mục 5, nhưng phải ghi trong "Ghi chú phát hành" của báo cáo.

## 12. Rủi ro
- RR1 (cao): Bước R có thể cho kết quả khác đợt cũ (trang đổi, mất trang), làm N < 3. Xử lý: loại cây theo mục 5, không hạ chuẩn. N = 0 thì dừng hỏi người dùng.
- RR2 (cao): WebFetch chỉ trả tóm tắt, nên khó xác nhận con số và kiểm trùng chữ. Xử lý:
  - Hỏi đích danh từng con số.
  - Lưu văn bản trang vào `.cache` khi tải được.
  - P4 chỉ là lớp phụ.
  - Bước V coi "không xác nhận được" là Fail.
- RR3 (trung bình): Phép trừ mốc khoảng dễ áp sai điểm gốc. Xử lý: bảng truy vết ghi điểm gốc và điều kiện. Review kiểm tay từng phép. Bước V ưu tiên chọn khối có phép tính.
- RR4 (trung bình): Mất chứng cứ lần nữa. Xử lý: commit `research/*.md` ngay sau bước R. Tất cả nằm trên nhánh.
- RR5 (trung bình): Key đã phát hành bị đổi sau này làm mồ côi dữ liệu người dùng (R-7 T3a). Review kiểm tay. Develop log ghi danh sách key đóng băng.
- RR6 (thấp): K9 (số trong văn bản) có thể chặn câu vô hại có số. Xử lý: viết lại câu, không thêm cơ chế miễn trừ.
- RR7 (thấp): Thêm domain `khuyennong.danang.gov.vn` mà không nguồn nào dùng. Chấp nhận theo quyết định của người dùng.
- Đề xuất chia nhỏ (không bắt buộc): tách thay đổi schema + whitelist + bộ kiểm (D1) khỏi phần dữ liệu 3 cây + báo cáo (D2), làm trong 2 commit trên cùng nhánh để review dễ hơn.

## 13. Quyết định nới quy tắc (người dùng đã chốt, là ràng buộc của task)

| # | Quy tắc gốc | Quyết định | Ảnh hưởng |
|---|---|---|---|
| 1 | 3.3, AC-T3b-2: tối thiểu 6 cây | Chỉ 3 cây rau dền, húng quế, ớt. Ngưỡng tối thiểu hạ còn **1 cây**. Báo cáo ghi đúng cụm "bản beta, N cây" (ở đây "bản beta, 3 cây"). Không tự mở rộng phạm vi | K1, AC-T3b-2 |
| 2 | S5 (không suy diễn) | Cho **đổi đơn vị thuần tuý**: 1 tháng = 30 ngày, 1 inch = 2,54 cm, 1 ft = 30,48 cm | FR-10, bảng truy vết |
| 3 | AC-T3b-3: bước đủ "làm gì / vì sao / dấu hiệu làm đúng" | Bước được thiếu "vì sao" và "dấu hiệu làm đúng". Schema: `why`, `successSign` tuỳ chọn | FR-1, E5 |
| 4 | S7: tưới phải có tần suất dạng số. AC-T3b-3: mẫu việc tưới có tần suất | Tần suất tưới chỉ bằng chữ được phép. `water.frequency` tuỳ chọn. Cây không có số lần tưới thì không có lịch tưới tự động. S7 nới tương ứng | FR-2, FR-14, FR-15, mục 10 |
| 5 | S5 | Cho **trừ mốc dạng khoảng** để suy ra thời lượng giai đoạn. Mốc A = [a1, a2], mốc B = [b1, b2] (mốc đơn thì a1 = a2). Thời lượng = **[b1 − a2, b2 − a1]**, chỉ khi **b1 > a2**, hai mốc **cùng nguồn** (cùng URL) và **cùng điểm gốc**. Ghi phép tính trong bảng truy vết | FR-11, FR-24 |
| 6 | S6: cho trích dẫn < 15 từ trong ngoặc kép | **Viết lại hoàn toàn, không trích dẫn trực tiếp** trong nội dung cây | FR-16, K8 |
| 7 | - | **Không nới:** ≥ 3 giai đoạn có thời lượng có nguồn; nguồn trong whitelist; không dùng kiến thức sẵn có của model (S5) | E4, E7 |
| 8 | S1 | Whitelist thêm domain thứ 20 `khuyennong.danang.gov.vn` (người dùng đã duyệt). Thêm domain khác phải dừng hỏi người dùng | FR-6, FR-7 |
| 9 | S4 | Giữ quyết định cũ: húng quế bỏ con số tưới 7–10 ngày của UMN vì nguồn không nói áp dụng cho chậu. Mâu thuẫn giữa nguồn lưu nhiều giá trị, không chọn thay | FR-12, FR-13 |
| 10 | AC-T3b-5 | 9 cây còn lại (cà chua bi, xà lách, rau muống, cải ngọt, hành lá, mồng tơi, bạc hà, tía tô, rau răm) vào mục "Cây bị loại / chưa phát hành trong bản beta". Lý do lấy từ bàn giao mục 4 và 7. Ghi là kết quả đợt tra cứu 2026-12-10, chứng cứ không còn. Không tra cứu lại | 6.5, K2, AC-T3b-5 |

## 14. Lệnh dự án và file đầu ra

Lệnh: `npm run lint`, `npm run typecheck`, `npm test`, `npm run validate:content`, `npm run build`, `npm run test:e2e`, cộng các lệnh P1–P4 (tên do develop đặt).

File đầu ra trong `docs/pipeline/t3b-noi-dung-thu-vien/`:
- `01-phan-tich.md` (file này)
- `research/rau-den.md`, `research/hung-que.md`, `research/ot.md`, `research/whitelist-khuyennong-danang.md`
- `02-develop-log.md` (gồm bảng truy vết)
- `03-review-log.md`
- `03b-kiem-chung-nguon.md`
- `04-qc-log.md`
- `05-xac-nhan-nguoi-dung.md`

Ngoài thư mục trên:
- `src/content/data/plants/{rau-den,hung-que,ot}.json`
- `src/content/data/sources.json`
- `src/content/whitelist/source-whitelist.json`
- `docs/content-sources.md`
- `src/content/README.md`
- `.gitignore`
- Các file schema/validate/test liên quan.
