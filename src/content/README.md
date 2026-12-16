# `src/content/` - Nội dung tĩnh của thư viện cây

Dữ liệu **chỉ đọc**, đóng gói cùng app. T3a dựng "hàng rào chất lượng": schema, whitelist nguồn và bộ validate chạy trong `npm test` và `npm run build`. T3b thêm nội dung cây thật: **bản beta, 3 cây** (rau dền, húng quế, ớt), báo cáo nguồn ở `docs/content-sources.md`. T4 thêm accessor đọc dữ liệu cho UI.

## Quy tắc bắt buộc

- **A4 - Nội dung tách biệt:** UI không import thẳng file dữ liệu thô. Chỉ truy cập qua accessor `library.ts` (T4: `listPlants`, `getPlant`, `listSources`, `getSource`, `getPlantSources`). Accessor chỉ `import type` từ schema. `src/content/index.ts` vẫn **chỉ export kiểu** (`export type`) để Zod không vào bundle của app. Test `tools/content/library-accessor.test.ts` (AC-1) so dữ liệu accessor với `readContentFromDisk`, `tools/content/t4-boundaries.test.ts` (AC-3) chặn import Zod/schema runtime/data trong UI.
- **Chính sách nguồn (mục 7.5 plan gốc):**
  - Chỉ dùng nguồn chính thống: tier 1 (cơ quan nhà nước, viện/trường nông nghiệp Việt Nam), tier 2 (extension của trường đại học quốc tế cụ thể, FAO, RHS...). Cấm blog, trang bán hàng, diễn đàn, mạng xã hội, Wikipedia, nội dung do AI tạo.
  - Whitelist domain là một file trong repo (S1), không whitelist chung `*.edu`. URL phải là `https://` và hostname **trùng hoặc là subdomain** (theo ranh giới nhãn) của một domain trong whitelist.
  - Mọi khối nội dung có `sources` không rỗng, mọi con số truy được về nguồn (S2). Nguồn mâu thuẫn thì lưu đủ các giá trị kèm nguồn (S4).
  - Tra cứu thật, không suy diễn, không bịa (S5). Chỉ cho đổi đơn vị thuần tuý (1 tháng = 30 ngày, 1 inch = 2,54 cm, 1 ft = 30,48 cm) và trừ mốc dạng khoảng `[b1 − a2, b2 − a1]` khi `b1 > a2`, cùng nguồn, cùng điểm gốc (T3b, quyết định 2 và 5).
  - Viết lại hoàn toàn bằng lời của mình, **không trích dẫn trực tiếp** trong nội dung cây (T3b, quyết định 6; K8 cấm ký tự ngoặc kép).
  - Báo cáo nguồn ở `docs/content-sources.md` (S8). Thêm/sửa cây thì phải cập nhật báo cáo (K4, K5, K6 so báo cáo với dữ liệu).

## Cấu trúc

```
schema/                  Zod: kiểu nguyên thuỷ, Measure + bảng đơn vị, Source, Plant và các khối, gói nội dung
validate/                hàm thuần: validateContent, checkSourceUrl/matchWhitelist, validateWhitelist, formatErrors
whitelist/source-whitelist.json   whitelist domain (S1)
data/                    DỮ LIỆU PHÁT HÀNH
  meta.json              { "contentVersion": 1 }
  sources.json           mảng Source, khai báo MỘT lần, cây tham chiếu bằng id
  plants/<slug>.json     mỗi cây một file, tên file = slug
library.ts               accessor runtime chỉ đọc cho UI (T4). Đọc data/ bằng import.meta.glob, không dùng Zod
source-order.ts          đánh số nguồn của một cây theo lần xuất hiện đầu tiên (FR-21 của T4)
__fixtures__/            CHỈ cho test (bundle hợp lệ gốc và fixture PASS/FAIL). Không import từ mã phát hành
```

Mã chỉ chạy ở Node (đọc đĩa, Vite plugin) nằm ở `tools/content/`, ngoài `src/`.

## Validate

```bash
npm run validate:content   # kiểm nhanh sau mỗi cây. Hợp lệ: in dòng thống kê. Lỗi: in các dòng lỗi, thoát khác 0
npm test                   # chạy cả test dữ liệu thật (tools/content/real-content.test.ts) và toàn bộ fixture
npm run build              # plugin validate-content chạy đầu build. Nội dung sai thì build fail, không ghi dist/
```

### Bộ kiểm nội dung T3b

Chạy trong `npm test` (file `tools/content/beta-checks.test.ts`, hàm ở `tools/content/beta-checks.ts`), trên dữ liệu thật và báo cáo `docs/content-sources.md`:

| Mã     | Kiểm                                                                                                                                                   |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| K1     | Có >= 1 cây. Dưới 6 cây thì báo cáo phải có đúng cụm `bản beta, N cây` (N = số file cây)                                                               |
| K2     | Mỗi ứng viên trong 12 cây (mục 3.3 kế hoạch tổng) hoặc được phát hành, hoặc có tên trong mục "Cây bị loại / chưa phát hành trong bản beta" của báo cáo |
| K3     | Slug thuộc danh sách 12 ứng viên, không trùng                                                                                                          |
| K4, K5 | URL trong `sources.json` và danh sách khối dùng từng nguồn khớp mục "Nguồn theo cây" của báo cáo                                                       |
| K6     | Measure mâu thuẫn (`isConflicting`) khớp bảng "Mâu thuẫn đã ghi nhận" của báo cáo                                                                      |
| K7     | `whatToDo` tối đa 3 câu                                                                                                                                |
| K8     | Trường văn bản hiển thị không có ký tự ngoặc kép                                                                                                       |
| K9     | Mọi số trong văn bản của một khối bằng `min`/`max` của một Measure/figure trong cùng khối                                                              |
| K10    | Quy tắc tưới: không có `water.frequency` thì không có việc tưới lặp; có thì mọi giai đoạn có việc tưới lặp                                             |
| K11    | `difficulty` bằng giá trị tính lại bởi `computeDifficulty` (ngưỡng ghi trong báo cáo, chờ người dùng duyệt)                                            |
| K12    | Ảnh minh hoạ của cây và của bước là `self-made`                                                                                                        |
| K13    | Whitelist có `khuyennong.danang.gov.vn` và đúng 20 mục                                                                                                 |

Lệnh quy trình (chạy tay, `tools/content/process-checks.ts`):

```bash
npm run content:blocks     # P1: liệt kê khối đánh số theo cây, tổng = stats.blocks (dùng cho bước kiểm chứng nguồn)
npm run content:trace      # P2: mọi khối và mọi value số có dòng trong bảng truy vết của 02-develop-log.md
npm run content:evidence   # P3: mọi URL trong sources.json có trong research/<slug>.md của cây dùng nó
npm run content:overlap    # P4: kiểm trùng 15 từ với .cache/t3b-sources/*.txt; không có .cache thì in "bỏ qua" và thoát 0
```

`.cache/` (văn bản trang nguồn tải về) nằm trong `.gitignore`, không commit.

`validateContent(bundle, whitelist, { today })` chạy 3 pha và dừng ở pha đầu tiên có lỗi: (0) whitelist, (1) cấu trúc bằng Zod, gom toàn bộ lỗi, (2) kiểm chéo (URL/whitelist/tier, id nguồn tồn tại, trùng khoá, nguồn của giá trị số nằm trong nguồn của khối, nguồn mồ côi, ngày tương lai, Measure). "Hôm nay" tính theo giờ Việt Nam.

### Đọc thông báo lỗi

Mỗi lỗi một dòng:

```
[nội dung] <MÃ> | cây=<slug> | khối=<đường dẫn khối> | trường=<trường> | <mô tả>
[nội dung] <MÃ> | nguồn=<id> | trường=<trường> | <mô tả>
[whitelist] <MÃ> | domain=<domain> | trường=<trường> | <mô tả>
[nội dung] <MÃ> | file=<tên file> | <mô tả>
```

Ví dụ: `[nội dung] SOURCE_REF_MISSING | cây=rau-muong | khối=stages[gieo-hat].steps[1] | trường=sources[0] | id nguồn "fao-xyz" không có trong sources.json`. Đường dẫn dùng **key/id thay cho chỉ số** khi có (`stages[gieo-hat]`, `tasks[tuoi-nuoc]`); chỉ số mảng khác ghi `[0]`.

Mã lỗi (ổn định): cấu trúc `SCHEMA_INVALID`, `SOURCES_MISSING`, `SOURCES_EMPTY`, `VALUE_SOURCES_MISSING`, `VALUE_SOURCES_EMPTY`, `MEASURE_EMPTY`, `SOURCE_FIELD_MISSING`, `SOURCE_DATE_INVALID`; Measure `MEASURE_RANGE_INVALID`, `MEASURE_OUT_OF_BOUNDS`, `MEASURE_UNIT_MISMATCH`; URL/nguồn `URL_INVALID_CHARS`, `URL_NOT_ABSOLUTE`, `URL_NOT_HTTPS`, `URL_HAS_CREDENTIALS`, `URL_BAD_PORT`, `DOMAIN_NOT_WHITELISTED`, `TIER_MISMATCH`, `GOV_UNIT_MISSING`, `SOURCE_DATE_FUTURE`, `SOURCE_DUPLICATE_ID`, `SOURCE_DUPLICATE_URL`, `SOURCE_UNUSED`; tham chiếu `SOURCE_REF_MISSING`, `SOURCE_REF_DUPLICATE`, `MEASURE_SOURCE_NOT_IN_BLOCK`, `MEASURE_SOURCE_REPEATED`, `MEASURE_VALUE_DUPLICATE`, `KEY_DUPLICATE`, `PLANTING_START_STAGE_MISSING`, `IMAGE_ATTRIBUTION_MISSING`; whitelist `WL_*`; đọc đĩa `FILE_PARSE_ERROR`, `FILE_NAME_MISMATCH`, `FILE_UNEXPECTED`. Nếu có lỗi đọc đĩa thì chỉ báo lỗi đọc đĩa (sửa xong mới tới lỗi nội dung).

Validate **không** đảm bảo: trang nguồn có thật và nói đúng điều khối viết, hay số liệu viết thẳng trong văn bản tự do có nguồn. Đó là việc soát của T3b và QC thủ công.

## Thêm một cây

1. Tạo `data/plants/<slug>.json` (tên file đúng bằng `slug`). Cấu trúc xem `schema/plant.ts`.
2. Thêm nguồn mới (nếu có) vào `data/sources.json`: `id`, `url` (https, thuộc whitelist), `publisher`, `title`, `accessedAt` (YYYY-MM-DD, không ở tương lai), `tier` (đúng tier của mục whitelist khớp), `language`. URL `gov.vn` bắt buộc thêm `agricultureUnit`.
3. Mọi khối có `sources` (>= 1 id). Mọi con số đưa vào `Measure` (`{ values: [{ min, max, unit, sources }] }`) hoặc `figures`, **mỗi value có id nguồn** và id đó nằm trong `sources` của khối chứa nó. Đơn vị lấy từ bảng ở `schema/measure.ts`, không tự đặt.
4. Hai nguồn nói khác nhau: viết **hai value** trong cùng Measure, mỗi value kèm nguồn riêng. Không chọn thay. Nhiều nguồn cùng giá trị: một value với nhiều id.
5. Chạy `npm run validate:content` cho tới khi báo "Hợp lệ". Mỗi nguồn khai báo phải được ít nhất một khối dùng.
6. Cập nhật `docs/content-sources.md` (nguồn theo cây, khối dùng nguồn, mâu thuẫn, cụm `bản beta, N cây`) rồi chạy `npm test` (K1-K13).

### Trường tuỳ chọn (T3b) và hệ quả cho T4/T5/T6

- `stages[].steps[].why` và `successSign` **tuỳ chọn** (chỉ điền khi có nguồn). Khi có mặt vẫn phải là Text hợp lệ (không rỗng sau khi cắt, <= 1500 ký tự, không `<`/`>`).
- `water.frequency` **tuỳ chọn**. Khi có mặt, mọi quy tắc Measure vẫn áp dụng (nhóm đơn vị frequency, nguồn của value nằm trong nguồn của khối). Khi vắng thì `water.text` mô tả cách tưới bằng chữ và không giai đoạn nào có mẫu việc tưới lặp (K10).
- Bản beta hiện tại: cả 3 cây **không có** `water.frequency` và chưa có mẫu việc (`tasks` rỗng).
- **T4:** khối tưới hiển thị `water.text`, chỉ hiển thị số lần tưới khi có `water.frequency`. Bước hướng dẫn chỉ hiển thị "vì sao" / "dấu hiệu làm đúng" khi có, không hiển thị nhãn rỗng. Trang `/library` chỉ có N cây (hiện 3), nên có chỉ dấu "bản beta". Slug cây chưa phát hành (vd `rau-muong`) trả 404 của app (AC-T4-7).
- **T5:** trang chi tiết cây có thể không có "việc sắp tới" về tưới. Đây không phải lỗi.
- **T6:** cây không có `water.frequency` và không có mẫu việc tưới lặp thì **không tạo lịch tưới tự động**. Không gọi `resolveScheduleInterval` với giá trị vắng. "Hôm nay" có thể rỗng với các cây này: hiện trạng thái rỗng (AC-T6-6). AC-T6-1 cần thêm ca biên "cây không có tần suất tưới". Có thể gợi ý người dùng tự thêm việc tưới (AC-T6-7). R11 chỉ áp dụng khi có giá trị.
- Thời lượng giai đoạn thu hoạch của rau dền (`thu-hoach-hai-tia`) và húng quế (`thu-hoach-nhieu-dot`) là **khoảng cách giữa hai lứa thu** (chu kỳ lặp), không phải tổng thời gian mùa thu. T6 không nên coi hết thời lượng này là "kết thúc cây".
- `harvestTime.daysToHarvest` của cả 3 cây tính **từ lúc trồng cây con**, không gồm thời gian ươm.

### Quy tắc key ổn định (K12)

`slug`, `stage.key`, `plantingMethod.key`, `task.id`, `source.id` là chuỗi kebab-case ASCII (`^[a-z0-9]+(-[a-z0-9]+)*$`). Danh sách key đã phát hành ở T3b (đóng băng) ghi trong `docs/pipeline/t3b-noi-dung-thu-vien/02-develop-log.md`. `stage.key`, `plantingMethod.key` và `task.id` được lưu trong dữ liệu người dùng (`currentStageKey`, `plantingMethod`, `templateId`). **Đã phát hành thì không đổi tên hoặc xoá** nếu chưa có migration, nếu không dữ liệu người dùng bị mồ côi. Công cụ tự động chưa kiểm điều này: người review phải kiểm tay.

## Whitelist domain

File `whitelist/source-whitelist.json`. Mỗi mục bắt buộc có:

| Trường                 | Ý nghĩa                                                                                                                                                                                                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `domain`               | chữ thường, >= 2 nhãn, không `*.`, scheme, đường dẫn, cổng. Không `*.edu` chung chung: domain `.edu` phải >= 3 nhãn (vd `extension.umn.edu`). Không suffix chung (`edu.vn`, `com.vn`, `org`, `co.uk`...)                                                               |
| `organization`, `tier` | tên tổ chức, tier 1 hoặc 2 (mục 7.5)                                                                                                                                                                                                                                   |
| `scope`                | `organization` (mặc định) hoặc `gov-wide`. `gov-wide` chỉ cho domain `gov.vn` (Source phải có `agricultureUnit`). Hiện whitelist KHÔNG có `gov.vn` (quá rộng, chưa có bằng chứng): nguồn `gov.vn` cụ thể chỉ được thêm bằng mục riêng (vd `mae.gov.vn`) kèm bằng chứng |
| `reason`               | lý do đưa vào, thuộc nhóm nào ở 7.5                                                                                                                                                                                                                                    |
| `verification`         | >= 20 ký tự: cách đã xác minh và vì sao domain thuộc tổ chức này                                                                                                                                                                                                       |
| `evidenceUrl`          | URL `https://` người xác minh đã dùng, hostname phải thuộc chính `domain`                                                                                                                                                                                              |
| `verifiedAt`           | ngày xác minh, không ở tương lai                                                                                                                                                                                                                                       |

Whitelist hiện có **20 mục**: 19 mục của T3a và `khuyennong.danang.gov.vn` (Trung tâm Khuyến nông thành phố Đà Nẵng, tier 1, người dùng duyệt ở T3b). K13 kiểm đúng 20 mục: thêm domain mới phải hỏi người dùng và sửa K13.

Thêm domain: mở trang trên domain đó và xác nhận đúng tổ chức, điền đủ các trường trên, chạy `npm test`. Ghi domain mới vào `docs/content-sources.md`. Domain đã cân nhắc nhưng loại (không đưa vào): `tuaf.edu.vn`, `ctu.edu.vn` (cả trường), `avrdc.org`, `usda.gov` và extension khác chưa cần.

## Ngoài phạm vi (làm ở task khác)

Tra cứu thêm cây ngoài bản beta (cần người dùng quyết định); lịch (T6); schema chẩn đoán (T9, mở rộng schema và validate ở đây).

Tham khảo: `docs/pipeline/plant-care-mvp/01-phan-tich.md` (mục 7.1, 7.5, 8, task T3a/T3b) và `docs/pipeline/t3a-schema-noi-dung/01-phan-tich.md`.
