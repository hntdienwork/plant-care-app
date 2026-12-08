# `src/content/` - Nội dung tĩnh của thư viện cây

Dữ liệu **chỉ đọc**, đóng gói cùng app. T3a dựng "hàng rào chất lượng": schema, whitelist nguồn và bộ validate chạy trong `npm test` và `npm run build`. T3b thêm nội dung cây thật. T4 thêm accessor đọc dữ liệu cho UI.

## Quy tắc bắt buộc

- **A4 - Nội dung tách biệt:** UI không import thẳng file dữ liệu thô. Chỉ truy cập qua một module riêng trong thư mục này (T4 viết accessor). `src/content/index.ts` hiện **chỉ export kiểu** (`export type`) để Zod không vào bundle của app.
- **Chính sách nguồn (mục 7.5 plan gốc):**
  - Chỉ dùng nguồn chính thống: tier 1 (cơ quan nhà nước, viện/trường nông nghiệp Việt Nam), tier 2 (extension của trường đại học quốc tế cụ thể, FAO, RHS...). Cấm blog, trang bán hàng, diễn đàn, mạng xã hội, Wikipedia, nội dung do AI tạo.
  - Whitelist domain là một file trong repo (S1), không whitelist chung `*.edu`. URL phải là `https://` và hostname **trùng hoặc là subdomain** (theo ranh giới nhãn) của một domain trong whitelist.
  - Mọi khối nội dung có `sources` không rỗng, mọi con số truy được về nguồn (S2). Nguồn mâu thuẫn thì lưu đủ các giá trị kèm nguồn (S4).
  - Tra cứu thật, không suy diễn, không bịa (S5). Viết lại bằng lời của mình, trích dẫn trực tiếp dưới 15 từ (S6).
  - Báo cáo nguồn ở `docs/content-sources.md` (S8, việc của T3b).

## Cấu trúc

```
schema/                  Zod: kiểu nguyên thuỷ, Measure + bảng đơn vị, Source, Plant và các khối, gói nội dung
validate/                hàm thuần: validateContent, checkSourceUrl/matchWhitelist, validateWhitelist, formatErrors
whitelist/source-whitelist.json   whitelist domain (S1)
data/                    DỮ LIỆU PHÁT HÀNH
  meta.json              { "contentVersion": 1 }
  sources.json           mảng Source, khai báo MỘT lần, cây tham chiếu bằng id
  plants/<slug>.json     mỗi cây một file, tên file = slug
__fixtures__/            CHỈ cho test (bundle hợp lệ gốc và fixture PASS/FAIL). Không import từ mã phát hành
```

Mã chỉ chạy ở Node (đọc đĩa, Vite plugin) nằm ở `tools/content/`, ngoài `src/`.

## Validate

```bash
npm run validate:content   # kiểm nhanh sau mỗi cây. Hợp lệ: in dòng thống kê. Lỗi: in các dòng lỗi, thoát khác 0
npm test                   # chạy cả test dữ liệu thật (tools/content/real-content.test.ts) và toàn bộ fixture
npm run build              # plugin validate-content chạy đầu build. Nội dung sai thì build fail, không ghi dist/
```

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

### Quy tắc key ổn định (K12)

`slug`, `stage.key`, `plantingMethod.key`, `task.id`, `source.id` là chuỗi kebab-case ASCII (`^[a-z0-9]+(-[a-z0-9]+)*$`). `stage.key`, `plantingMethod.key` và `task.id` được lưu trong dữ liệu người dùng (`currentStageKey`, `plantingMethod`, `templateId`). **Đã phát hành thì không đổi tên hoặc xoá** nếu chưa có migration, nếu không dữ liệu người dùng bị mồ côi. Công cụ tự động chưa kiểm điều này: người review phải kiểm tay.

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

Thêm domain: mở trang trên domain đó và xác nhận đúng tổ chức, điền đủ các trường trên, chạy `npm test`. Ghi domain mới vào `docs/content-sources.md`. Domain đã cân nhắc nhưng loại (không đưa vào): `tuaf.edu.vn`, `ctu.edu.vn` (cả trường), `avrdc.org`, `usda.gov` và extension khác chưa cần.

## Ngoài phạm vi (làm ở task khác)

Nội dung cây thật, `docs/content-sources.md`, kiểm tra bản quyền/độ dài câu (T3b); accessor runtime và UI thư viện (T4); lịch (T6); schema chẩn đoán (T9, mở rộng schema và validate ở đây).

Tham khảo: `docs/pipeline/plant-care-mvp/01-phan-tich.md` (mục 7.1, 7.5, 8, task T3a/T3b) và `docs/pipeline/t3a-schema-noi-dung/01-phan-tich.md`.
