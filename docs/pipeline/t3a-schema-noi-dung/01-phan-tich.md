# Phân tích T3a - Schema nội dung, whitelist nguồn & kiểm tra tự động (M1)

> Plan gốc: `docs/pipeline/plant-care-mvp/01-phan-tich.md` (mục 0 D6, 7.1, 7.5 S1-S8, 8 A4, 9, 10 R11, task T3a ở mục 11). Tài liệu này chỉ áp dụng cho T3a.
> Nền: T1 (khung app, thư mục giữ chỗ `src/content`, `src/domain`) và T2 (tầng dữ liệu, `src/data`) đã xong. T3b (soạn nội dung cây thật) chạy sau T3a.
> Trạng thái: **ĐỦ THÔNG TIN**. Mọi lựa chọn kỹ thuật do BA tự quyết, có ghi lý do ở mục 3. Không có câu hỏi mở cho người dùng.

## 1. Mục tiêu

Dựng "hàng rào chất lượng" cho nội dung thư viện trước khi có nội dung thật, để chính sách nguồn D6/S1-S7 được **máy kiểm tra** thay vì dựa vào sự cẩn thận của người soạn:

- Một **schema** duy nhất (kiểu + ràng buộc) cho nội dung tĩnh: Source, các khối có `sources`, giá trị số có nguồn, cách lưu mâu thuẫn giữa các nguồn.
- Một **file whitelist domain** (S1) đã xác minh từng domain, và thuật toán khớp domain chống giả mạo.
- **Bộ validate** chạy trong `npm test` và trong `npm run build`. Nội dung sai thì build fail, thông báo chỉ rõ cây / khối / trường lỗi.
- **Logic thuần R11** ở `src/domain`: đổi dữ liệu dạng khoảng và dữ liệu mâu thuẫn thành tần suất và thời lượng dùng cho lịch.

Người dùng của task: agent develop T3b (soạn nội dung phải qua được validate), T4 (hiển thị khoảng/mâu thuẫn), T6 (lịch dùng hàm R11), T9 (mở rộng schema cho chẩn đoán), và QC (dùng chính test này để chấm).

## 2. Phạm vi

### 2.1. Trong phạm vi T3a
1. Schema nội dung (mục 5): Source, PlantSpecies và các khối, GrowthStage, StageGuideStep, CareTaskTemplate, giá trị số có nguồn, minh hoạ, gói nội dung (`contentVersion`).
2. Schema của file whitelist và **file whitelist ban đầu** (mục 7) với từng domain đã xác minh.
3. Hàm kiểm tra URL + khớp domain (mục 8).
4. Hàm validate thuần (mục 9) và công cụ đọc nội dung từ đĩa, Vite plugin chạy ở `vite build`, lệnh `npm run validate:content` (mục 10).
5. Bộ fixture PASS/FAIL và test (mục 12). Cây mẫu chỉ dùng trong test.
6. Hàm thuần R11 ở `src/domain` + unit test (mục 11).
7. Dữ liệu thật khởi đầu **rỗng nhưng hợp lệ**: `contentVersion` = 1, 0 nguồn, 0 cây (T3b sẽ thêm).
8. Cập nhật `src/content/README.md`, `src/domain/README.md` và `README.md` gốc (cấu trúc thư mục, lệnh mới).
9. Thêm đúng một dependency: `zod` (devDependencies, ghim `4.6.7`, mục 3 K1).
10. Sửa cấu hình T1/T2 ở mức tối thiểu: `package.json` (script), `vite.config.ts` (plugin + project Vitest), `tsconfig.node.json` (include `tools`), `eslint.config.js` (globals Node cho `tools`).

### 2.2. Ngoài phạm vi T3a
| Không làm | Task |
|---|---|
| Soạn nội dung cây thật, dữ liệu nguồn thật, `docs/content-sources.md`, bộ tiêu chí tính độ khó, kiểm tra bản quyền ≥ 15 từ, kiểm tra "làm gì" ≤ 3 câu, kiểm tra "giai đoạn có cây trong đất phải có mẫu việc tưới" | T3b |
| Module truy cập nội dung ở runtime (`listPlants`, `getPlant`, `import.meta.glob`), UI thư viện, hiển thị khoảng/mâu thuẫn/nguồn tham khảo | T4 |
| Dùng R11 để sinh lịch, tạo việc, R2-R6, R10 | T6 |
| Schema chẩn đoán (DiagnosisTree), kiểm tra cấu trúc cây quyết định | T9 (T9 mở rộng schema và validate của T3a) |
| Script kiểm tra link chết, kiểm tra trang nguồn có thật nói đúng nội dung | Giai đoạn sau / QC thủ công (AC-T3b-10) |
| Kiểm tra file ảnh minh hoạ có tồn tại trong `public/` | T3b/T4 |
| Phát hiện con số nằm trong văn bản tự do (xem rủi ro R-3) | T3b (tự soát) + QC |

## 3. Quyết định kỹ thuật (BA tự quyết)

| # | Quyết định | Lý do |
|---|---|---|
| K1 | Thư viện schema: **Zod 4**, ghim chính xác **`4.6.7`**, đặt ở `devDependencies` | (1) Plan đã nêu Zod làm ví dụ (mục 8). (2) Một khai báo cho cả kiểm tra lúc chạy và kiểu TypeScript (`z.infer`), tránh hai nơi lệch nhau. (3) Có sẵn object chặt (`strict`) để bắt key viết sai như `source` thay vì `sources`, và trả về danh sách lỗi kèm `path` để dựng thông báo "cây/khối/trường". (4) `zod@4.6.7` **đã có trong `package-lock.json`** (phụ thuộc gián tiếp của eslint-plugin-react-hooks) nên thêm vào không kéo thêm gói lạ. (5) Chỉ chạy lúc test/build nên không vào bundle của app. Loại trừ: Valibot (không có lợi thế đáng kể ở đây), Ajv/JSON Schema (phải viết kiểu TS riêng), chỉ dùng kiểu TS (không kiểm tra lúc chạy) |
| K2 | Zod chỉ kiểm **cấu trúc** (pha 1). Các kiểm tra **chéo** (id nguồn tồn tại, URL/whitelist, trùng khoá, nguồn của giá trị số nằm trong nguồn của khối, nguồn mồ côi, ngày tương lai) là hàm TypeScript thuần chạy ở **pha 2**, chỉ chạy khi pha 1 không có lỗi | Zod không hợp với kiểm tra qua nhiều thực thể. Tách pha cho thông báo lỗi rõ và không báo lỗi dây chuyền do dữ liệu hỏng cấu trúc |
| K3 | Dữ liệu nội dung dạng **JSON** (không dùng TS): `src/content/data/meta.json`, `sources.json`, `plants/<slug>.json`; whitelist `src/content/whitelist/source-whitelist.json` | Đọc được bằng `fs` ở bước build mà không cần biên dịch TS, diff dễ review, mỗi cây một file nên T3b commit và QC kiểm theo từng cây (mục 13 plan). Prettier có định dạng JSON |
| K4 | Danh mục nguồn là **một file chung** `sources.json` (khai báo một lần, tham chiếu bằng id) | Đúng 7.1 "khai báo một lần". Một URL không bị khai báo 2 lần ở 2 cây |
| K5 | Hàm validate là **hàm thuần**: `validateContent(bundle, whitelist, { today })`. Không đọc đĩa, không gọi `new Date()` bên trong. `today` do bên gọi truyền vào | Test được mọi ngày giờ (quy ước A3, nhất quán T2). Cùng một hàm cho test và build |
| K6 | "Hôm nay" cho kiểm tra `accessedAt` tính theo **múi giờ Asia/Ho_Chi_Minh** (D5), do plugin/lệnh validate tính và truyền vào. `accessedAt` **lớn hơn** hôm nay (theo giờ Việt Nam) là lỗi | Máy build UTC chậm hơn VN tối đa 7 giờ nên không bao giờ báo sai cho người soạn ở VN. Không để lọt ngày tương lai thật |
| K7 | Mọi mã nguồn chỉ chạy ở Node (đọc `fs`, Vite plugin, test đọc đĩa) đặt trong thư mục mới **`tools/content/`**, **ngoài `src/`**. Lõi (schema, validate, khớp domain) ở `src/content/` và không import `node:*` | `tsconfig.app.json` chỉ nạp `vite/client`, không có kiểu `node:fs`. Giữ `src/` thuần trình duyệt/thuần hàm, `tools/` được kiểm bằng `tsconfig.node.json` |
| K8 | Thêm project Vitest mới **`content`** (môi trường **`node`**) cho `src/content/**/*.test.ts`, `src/domain/**/*.test.ts`, `tools/**/*.test.ts`. Project `ui` (jsdom) loại các đường dẫn này ra | Bộ phân tích URL (`URL`) phải là của Node, giống lúc build, tránh khác biệt với `URL` của jsdom. Cho phép test đọc đĩa. Cùng kiểu với project `data` của T2 |
| K9 | Plugin Vite chỉ áp dụng khi `vite build` (`apply: 'build'`), không chạy khi Vitest nạp `vite.config.ts` | Nếu chạy cả trong Vitest, nội dung hỏng làm mọi test dừng ngay lúc khởi động với một lỗi plugin, che mất báo cáo test rõ ràng |
| K10 | `src/content/index.ts` (entry công khai, A4) chỉ **export kiểu** (`export type`). T3a không tạo accessor runtime | Giữ Zod ra khỏi bundle. Accessor cần dữ liệu thật và UI nên thuộc T4 |
| K11 | Danh sách loại việc `CareTaskTemplate.type` chốt ở T3a (T2 để mở cho T3a/T6): `water`, `fertilize`, `prune`, `thin`, `weed`, `pest-check`, `transplant`, `harvest`, `other` | T2 K4: `CareTask.type` là chuỗi không diễn giải. Việc kiểm tra chuyển giai đoạn (R4) do app tự sinh, không phải mẫu việc trong nội dung nên không nằm trong danh sách |
| K12 | Mọi `key`/`id` do người soạn đặt (`slug`, `stage.key`, `plantingMethod.key`, `task.id`, `source.id`) là chuỗi kebab-case ASCII `^[a-z0-9]+(-[a-z0-9]+)*$`. `stage.key`, `plantingMethod.key`, `task.id` là **hợp đồng ổn định** với dữ liệu người dùng (T2 K4: `currentStageKey`, `plantingMethod`, `templateId`). Đã phát hành thì không đổi tên/xoá nếu chưa có migration | Tránh làm mồ côi dữ liệu người dùng. Việc ép buộc "không đổi key đã phát hành" nằm ngoài T3a, chỉ ghi vào README |
| K13 | Văn bản trong nội dung là **văn bản thuần**: chuỗi chứa ký tự `<` hoặc `>` bị từ chối | UI hiển thị dạng text. Chặn lẫn thẻ HTML/markup từ trang nguồn do sao chép |

## 4. Cấu trúc thư mục và dữ liệu

```
src/content/
  README.md                       cập nhật: cách thêm cây, chạy validate, quy tắc key
  index.ts                        entry công khai: chỉ export type (K10)
  schema/                         Zod: primitives, source, measure, plant, bundle, whitelist
  validate/                       validateContent, checkSourceUrl, matchWhitelist, formatErrors (thuần, không node:*)
  whitelist/source-whitelist.json file whitelist (mục 7)
  data/
    meta.json                     { "contentVersion": 1 }
    sources.json                  []   (T3b điền)
    plants/                       rỗng, có .gitkeep (T3b thêm <slug>.json)
  __fixtures__/                   CHỈ cho test: bundle hợp lệ gốc + các fixture PASS/FAIL (mục 12)
src/domain/
  measure.ts, measure.test.ts     R11 (mục 11)
tools/content/
  readContentFromDisk.ts          đọc data/ + whitelist từ đĩa, báo lỗi JSON hỏng / tên file sai
  vite-plugin-validate-content.ts plugin build (mục 10)
  today.ts                        tính "hôm nay" theo Asia/Ho_Chi_Minh
  *.test.ts                       test đọc đĩa, test plugin, test dữ liệu thật
```
- Gói nội dung (`ContentBundle`) = `{ contentVersion, sources, plants }`, ghép từ 3 nguồn trên.
- Tên file `plants/<slug>.json` phải trùng `slug` bên trong.
- Fixture **không** nằm trong `data/`, không được import từ code của app, không xuất hiện trong `dist/` (mục 14, AC bổ sung B-3).

## 5. Schema nội dung

Quy ước chung: mọi object **chặt** (key lạ là lỗi). Trường tuỳ chọn ghi `?`. Chuỗi hiển thị cắt khoảng trắng đầu/cuối, **không được rỗng sau khi cắt** và không chứa `<` `>` (K13). Mảng `[]` ghi rõ min.

### 5.1. Kiểu nguyên thuỷ
| Tên | Ràng buộc |
|---|---|
| `Key` | kebab-case ASCII `^[a-z0-9]+(-[a-z0-9]+)*$`, dài 2-60 (K12) |
| `SourceId` | như `Key`, dài 3-60 |
| `LocalDate` | `YYYY-MM-DD`, **ngày có thật** theo lịch (`2026-02-30` sai), không chấp nhận `2026-1-5`, `08/12/2026` hay số |
| `Text` | chuỗi 1-1500 ký tự (sau khi cắt) |
| `ShortText` | chuỗi 1-200 ký tự |
| `SourceIds` | mảng `SourceId`, **min 1**, không trùng phần tử |

### 5.2. Source (`sources.json` là mảng Source)
| Trường | Kiểu / ràng buộc |
|---|---|
| `id` | `SourceId`, duy nhất trong toàn gói |
| `url` | chuỗi. Cấu trúc chỉ yêu cầu là chuỗi; mọi kiểm tra URL ở pha 2 (mục 8) để mỗi lỗi có mã riêng. URL **duy nhất** trong gói (sau chuẩn hoá `href`) |
| `publisher` | `ShortText`. Tên trang/tổ chức |
| `title` | chuỗi 1-300 ký tự. Tiêu đề bài |
| `accessedAt` | `LocalDate`, **không lớn hơn hôm nay** (K6) |
| `tier` | `1` hoặc `2`, **phải bằng tier của mục whitelist khớp URL** |
| `language` | `'vi'` hoặc `'en'` |
| `agricultureUnit?` | `ShortText`. **Bắt buộc** khi URL khớp mục whitelist `scope: 'gov-wide'` (hiện là `gov.vn`): tên đơn vị nông nghiệp ban hành, vd "Sở Nông nghiệp và Môi trường Hà Nội". Làm rõ S1 "mỗi nguồn vẫn phải là trang của đơn vị nông nghiệp" thành điều kiện kiểm tra được; QC đối chiếu tên này với trang |

### 5.3. Giá trị số có nguồn (Measure)
```jsonc
{ "values": [
    { "min": 1, "max": 2, "unit": "times-per-day", "sources": ["a"] },
    { "min": 1, "max": 1, "unit": "times-per-day", "sources": ["b"] }
] }
```
- `Measure` = `{ values: MeasureValue[] }`, **min 1 phần tử** (rỗng là lỗi `MEASURE_EMPTY`).
- `MeasureValue` = `{ min, max, unit, sources }`:
  - `min`, `max`: số hữu hạn, `min <= max`. Giá trị đơn thì `min = max`.
  - `unit`: thuộc bảng 5.3.1, và phải thuộc **nhóm đơn vị** mà trường đó cho phép.
  - `sources`: `SourceIds` (min 1). **Đây là điều kiện (h):** mỗi giá trị số có ≥ 1 id nguồn.
- Trong cùng một Measure: mọi `unit` phải cùng **dimension** (vd `day` và `week` được trộn, `day` và `cm` thì không).

#### 5.3.1. Đơn vị, dimension, giới hạn hợp lý
| Dimension | Đơn vị | Giới hạn (min >= ... và max <= ...) |
|---|---|---|
| duration | `day`, `week` | >= 0 và <= 3650 (day) / <= 520 (week) |
| frequency | `times-per-day`, `times-per-week`, `days-between` | > 0 và <= 24 / <= 168 / <= 365 |
| length | `cm` | >= 0 và <= 1000 |
| sunlight | `hours-per-day` | > 0 và <= 24 |
| mass | `g` | >= 0 và <= 100000 |
| volume | `ml` | >= 0 và <= 100000 |
| mass-concentration | `g-per-l` | >= 0 và <= 1000 |
| volume-concentration | `ml-per-l` | >= 0 và <= 1000 |
| count | `count` | >= 0 và <= 10000 |
| temperature | `celsius` | >= -50 và <= 80 |

- Vi phạm giới hạn: `MEASURE_OUT_OF_BOUNDS`. `min > max`: `MEASURE_RANGE_INVALID`. Đơn vị không thuộc nhóm của trường hoặc trộn dimension: `MEASURE_UNIT_MISMATCH`.
- Giới hạn chỉ để bắt lỗi gõ nhầm (vd 140 thay vì 14 ngày), không phải kiến thức trồng cây. Nếu một nguồn thật vượt giới hạn thì tăng giới hạn trong schema bằng một thay đổi có review, không lách.
- Đơn vị mới (vd `kg`) phải thêm vào bảng này bằng một thay đổi schema. Không có đơn vị tự do.

#### 5.3.2. Trường nào dùng nhóm đơn vị nào
| Trường | Nhóm cho phép | Ghi chú |
|---|---|---|
| `stage.duration` | duration | mọi giá trị `min > 0` (thời lượng giai đoạn không được bằng 0) |
| `harvestTime.daysToHarvest` | duration | `min > 0` |
| `water.frequency`, `task.schedule.interval` | frequency | |
| `task.schedule.offsetDays`, `task.schedule.startOffsetDays?` | duration | cho phép `min = 0` ("ngay khi vào giai đoạn") |
| `light.sunHours?` | sunlight | |
| `task.dose?` | mass, volume, mass-concentration, volume-concentration | |
| `figures[].measure` | bất kỳ một dimension | mọi con số còn lại: khoảng cách, độ sâu, số hạt/hốc, nhiệt độ nảy mầm... |

### 5.4. Cách biểu diễn mâu thuẫn giữa các nguồn (S4)
- **Mâu thuẫn = một Measure có ≥ 2 `values` khác nhau**, mỗi `value` kèm danh sách nguồn riêng của nó. Không có trường "giá trị được chọn". Không ai (kể cả validate) chọn thay.
- **Đồng thuận** (nhiều nguồn cùng một giá trị) = **một** `value` có nhiều id trong `sources`.
- Quy tắc toàn vẹn (mỗi quy tắc có mã lỗi và fixture):
  1. Hai `value` trong cùng Measure không được trùng cả `min`, `max`, `unit` (gộp nguồn vào một value): `MEASURE_VALUE_DUPLICATE`.
  2. Một id nguồn chỉ xuất hiện ở **một** `value` trong cùng Measure (một nguồn không thể nói hai giá trị cho cùng một đại lượng): `MEASURE_SOURCE_REPEATED`.
  3. Mọi id nguồn trong `values[].sources` phải nằm trong `sources` của **khối chứa nó** (khối cha: block, stage, step, task...): `MEASURE_SOURCE_NOT_IN_BLOCK`. Nhờ vậy danh sách "Nguồn tham khảo" của khối luôn đủ.
- "Có mâu thuẫn hay không" **suy ra** từ dữ liệu (so sánh sau khi quy đổi đơn vị, vd `14 day` và `2 week` là cùng giá trị), không có cờ lưu riêng. Hàm `isConflicting` ở mục 11.4. T3b dùng hàm này để liệt kê mâu thuẫn trong báo cáo (AC-T3b-6).
- Mâu thuẫn ở nội dung **không phải số** (vd hai nguồn khuyên khác nhau bằng lời) nằm ngoài phạm vi: người soạn tách thành hai khối/hai câu, mỗi bên có nguồn của mình.

### 5.5. Khối và thực thể
`sources` trong mọi khối là `SourceIds`. `figures?` là mảng `{ label: ShortText, measure: Measure }` (mặc định `[]`). "Khối nội dung" của plan = mọi object có `sources` ở bảng dưới (dùng để QC đếm và chọn mẫu, AC-T3b-10).

**ContentBundle**: `{ contentVersion: số nguyên >= 1, sources: Source[], plants: Plant[] }`. `plants` có thể rỗng.

**Plant** (một file `plants/<slug>.json`):
| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `slug` | `Key` | có | duy nhất trong gói, trùng tên file |
| `name` | `ShortText` | có | |
| `aliases` | `ShortText[]` | có (có thể `[]`) | tên khác |
| `group` | `'leafy'` / `'herb'` / `'fruiting'` | có | rau ăn lá / gia vị / rau ăn quả (nhóm ở mục 3.3 plan) |
| `difficulty` | `1` / `2` / `3` | có | là phân loại của app, **không có `sources`** (7.1). T3b định bộ tiêu chí và kiểm tra tính lại được (AC-T3b-8) |
| `illustration` | Illustration | có | xem dưới |
| `overview` | TextBlock | **có** | tổng quan |
| `light` | LightBlock | **có** (S7) | ánh sáng |
| `water` | WaterBlock | **có** (S7) | nước/tưới, bắt buộc có `frequency` dạng số |
| `soil?` | TextBlock | không | đất/giá thể |
| `fertilizer?` | TextBlock | không | bón phân. Thiếu nguồn thì bỏ khối (S7) |
| `harvestTime` | HarvestBlock | **có** (S7) | |
| `supplies?` | SuppliesBlock | không | vật tư cần chuẩn bị |
| `plantingMethods` | PlantingMethod[] | **có**, min 1 (S7) | cách trồng |
| `stages` | GrowthStage[] | **có**, **min 3** (AC-T3b-3) | thứ tự giai đoạn = thứ tự trong mảng |

- **TextBlock**: `{ text: Text, figures?, sources }`.
- **LightBlock**: `{ text: Text, level: 'full-sun'/'part-shade'/'shade', sunHours?: Measure(sunlight), figures?, sources }`. `level` phục vụ AC-T4-1 (nhu cầu nắng) và quiz T10, là diễn giải của nguồn của khối.
- **WaterBlock**: `{ text: Text, frequency: Measure(frequency), figures?, sources }`.
- **HarvestBlock**: `{ text?: Text, daysToHarvest: Measure(duration), figures?, sources }`.
- **SuppliesBlock**: `{ items: { name: ShortText, note?: ShortText }[] (min 1), sources }`.
- **PlantingMethod**: `{ key: Key, label: ShortText, description?: Text, startStageKey: Key, sources }`. `key` duy nhất trong cây. `startStageKey` phải là `key` của một giai đoạn trong cùng cây (`PLANTING_START_STAGE_MISSING`, phục vụ R1 và AC-T3b-3).
- **GrowthStage**: `{ key: Key, name: ShortText, description: Text, completionSigns: ShortText[] (min 1), duration: Measure(duration), commonMistakes?: { items: ShortText[] (min 1), sources }, figures?, steps: StageGuideStep[] (min 1), tasks: CareTaskTemplate[] (có thể []), sources }`. `key` duy nhất trong cây.
- **StageGuideStep**: `{ title: ShortText, whatToDo: Text, why: Text, successSign: Text, image?: Illustration, figures?, sources }`. Ba phần "làm gì / vì sao / dấu hiệu làm đúng" đều bắt buộc không rỗng (AC-T3b-3). Thứ tự bước = thứ tự mảng.
- **CareTaskTemplate**: `{ id: Key, type: (K11), title: ShortText, instruction: Text, schedule, dose?: Measure(dose), sources }`. `id` duy nhất trong cây. `schedule` là một trong:
  - `{ type: 'once', offsetDays: Measure(duration) }`: hạn = ngày vào giai đoạn + N (R2).
  - `{ type: 'repeat', interval: Measure(frequency), startOffsetDays?: Measure(duration) }`: việc lặp (R2).
- **Illustration**: `{ kind: 'icon' | 'image', ref: ShortText, alt: ShortText, license: 'self-made' | 'CC0-1.0' | 'CC-BY-4.0' | 'CC-BY-SA-4.0', attributionSourceId?: SourceId }`. Nếu `license` khác `self-made` thì **bắt buộc** `attributionSourceId` và id đó phải tồn tại (`IMAGE_ATTRIBUTION_MISSING`). Phục vụ S6/AC-T3b-7: không thể khai báo ảnh mà thiếu giấy phép.

Các khối bắt buộc có `sources` (điều kiện (a)) gồm 12 loại, dùng làm bảng fixture ở mục 12.2:
`overview`, `light`, `water`, `harvestTime`, `plantingMethods[i]`, `stages[i]`, `stages[i].steps[j]`, `stages[i].tasks[k]`, và khi có mặt: `soil`, `fertilizer`, `supplies`, `stages[i].commonMistakes`.

## 6. Thư viện: kiểm tra có thể làm gì và không

Validate **đảm bảo**: cấu trúc đúng, mọi khối/giá trị số có id nguồn hợp lệ, mọi URL https và thuộc whitelist, mâu thuẫn lưu đúng cách.
Validate **không đảm bảo**: trang nguồn có thật, có nói đúng điều khối viết, số trong văn bản tự do có nguồn. Đó là AC-T3b-10 (QC thủ công) và rủi ro R-3.

## 7. File whitelist (S1)

### 7.1. Định dạng
`src/content/whitelist/source-whitelist.json`:
```jsonc
{
  "schemaVersion": 1,
  "updatedAt": "2026-12-08",
  "entries": [
    {
      "domain": "fao.org",
      "organization": "Food and Agriculture Organization of the United Nations (FAO)",
      "tier": 2,
      "scope": "organization",
      "reason": "Tổ chức quốc tế thuộc nhóm ưu tiên 2 ở 7.5.",
      "verification": "Đã xác minh bằng tìm kiếm giới hạn domain: kết quả là trang của FAO. Gồm subdomain openknowledge.fao.org, agris.fao.org.",
      "evidenceUrl": "https://www.fao.org/common-pages/en/",
      "verifiedAt": "2026-12-08"
    }
  ]
}
```
| Trường | Ràng buộc |
|---|---|
| `domain` | chữ thường, nhãn `[a-z0-9-]`, **>= 2 nhãn**, không có `*.`, scheme, đường dẫn, cổng, dấu chấm đầu/cuối, khoảng trắng. Duy nhất. Không nằm trong danh sách suffix chung (bên dưới) |
| `organization` | `ShortText`. Tên tổ chức |
| `tier` | `1` hoặc `2` (7.5) |
| `scope` | `'organization'` (mặc định) hoặc `'gov-wide'`. `'gov-wide'` **chỉ** được dùng cho `domain: "gov.vn"` |
| `reason` | `Text`. Lý do đưa vào, thuộc nhóm nào ở 7.5 (S1 "ghi lý do") |
| `verification` | `Text`, >= 20 ký tự. **Ghi chú xác minh**: cách đã xác minh và vì sao domain thuộc tổ chức này |
| `evidenceUrl` | URL `https://` mà người xác minh đã dùng. **Hostname phải khớp chính `domain` của mục** (kiểm tự động) |
| `verifiedAt` | `LocalDate`, không ở tương lai |

Quy tắc toàn file (AC-T3a-1, kiểm bằng test; mã `WL_*`):
- Không có mục nào là `*.edu` chung chung: `domain` là `edu`, bắt đầu bằng `*`, hoặc kết thúc `.edu` mà **chỉ có 2 nhãn** (vd `umn.edu`) đều bị từ chối `WL_DOMAIN_TOO_GENERIC`. Mục `.edu` hợp lệ phải có >= 3 nhãn (vd `extension.umn.edu`).
- Từ chối suffix chung (ngoài `gov.vn`, đã được plan cho phép): `edu.vn`, `com.vn`, `org.vn`, `net.vn`, `ac.vn`, `vn`, `com`, `org`, `net`, `edu`, `gov`, `uk`, `co.uk`, `org.uk`, `ac.uk`, `gov.uk`.
- Không trùng `domain`. Không có hai mục mà mục này là subdomain của mục kia với `tier` khác nhau (tránh mơ hồ khi chọn mục khớp).

### 7.2. Danh sách domain ban đầu (đã xác minh)

**Phương pháp xác minh và giới hạn.** Trong phiên phân tích này chỉ có WebSearch (không có WebFetch). Mỗi domain được xác minh bằng **tìm kiếm giới hạn đúng domain** (`allowed_domains`), tiêu chí chấp nhận: kết quả trả về là trang **nằm trong domain đó**, tiêu đề/đường dẫn nêu đúng tên tổ chức (trang giới thiệu, lịch sử, chức năng nhiệm vụ...), và với cơ quan nhà nước thì domain thuộc `gov.vn`. Mỗi mục có một `evidenceUrl` để người khác mở lại. **Develop bắt buộc ghi nguyên các `evidenceUrl` này vào file whitelist; nếu develop có WebFetch thì mở lại từng URL trước khi ghi, domain nào mở không ra hoặc không đúng tổ chức thì bỏ khỏi file và ghi vào báo cáo develop.** QC kiểm lại bằng cách mở `evidenceUrl` (gạch QC thủ công ở cuối AC-T3a-1).

| # | `domain` | `organization` | tier | scope | `evidenceUrl` (đã thấy trong kết quả tìm kiếm) | Ghi chú xác minh (chép vào `verification`) |
|---|---|---|---|---|---|---|
| 1 | `mae.gov.vn` | Bộ Nông nghiệp và Môi trường (trước là Bộ NN&PTNT) | 1 | organization | https://mae.gov.vn/pages/gioi-thieu.aspx?itemid=147 | Trang "Chức năng nhiệm vụ" của Bộ Nông nghiệp và Môi trường và Nghị định 35/2025/NĐ-CP về Bộ nằm trên domain này. Có các subdomain đơn vị như `dwrm.mae.gov.vn`, `vasi.mae.gov.vn` |
| 2 | `khuyennongvn.gov.vn` | Trung tâm Khuyến nông Quốc gia | 1 | organization | https://khuyennongvn.gov.vn/he-thong-khuyen-nong/lich-su-ttknqg/lich-su-ttknqg-22083.html | Trang "Lịch sử TTKNQG" và Quyết định 90/QĐ-BNNMT quy định chức năng của Trung tâm Khuyến nông quốc gia nằm trên domain. Có bài kỹ thuật trồng rau (vd cải ngọt) |
| 3 | `gov.vn` | Cơ quan nhà nước Việt Nam (chỉ đơn vị nông nghiệp: Sở NN&MT, Trung tâm Khuyến nông tỉnh, Cục/Viện thuộc Bộ...) | 1 | **gov-wide** | https://sonnmt.hanoi.gov.vn/cat142/7718/Hop-tac-xa-Rau-qua-sach-Chuc-Son-He-thong-san-pham-OCOP-tieu-bieu-cua-nganh-Nong-nghiep-Thu-do | Plan (S1) cho phép whitelist chung `*.gov.vn`. Tên miền `gov.vn` là của cơ quan nhà nước (Thông tư 24/2015/TT-BTTTT về quản lý tài nguyên Internet). Đã thấy trang của Sở Nông nghiệp và Môi trường Hà Nội (`sonnmt.hanoi.gov.vn`) và TP.HCM (`sonnmt.hochiminhcity.gov.vn`). **Mỗi Source dùng domain này phải có `agricultureUnit`** |
| 4 | `vaas.vn` | Viện Khoa học Nông nghiệp Việt Nam (VAAS) | 1 | organization | https://vaas.vn/vi/chuc-nang-nhiem-vu/chuc-nang-nhiem-vu | Trang chủ có tiêu đề "Viện Khoa học Nông nghiệp Việt Nam". Có trang chức năng nhiệm vụ, lịch sử, quy trình kỹ thuật |
| 5 | `favri.org.vn` | Viện Nghiên cứu Rau quả (FAVRI) | 1 | organization | https://www.favri.org.vn/index.php/vi/gioi-thieu/lich-su | Trang "Lịch sử", "Văn phòng Viện" và tin tức của Viện Nghiên cứu Rau quả nằm trên domain |
| 6 | `vnua.edu.vn` | Học viện Nông nghiệp Việt Nam | 1 | organization | https://vnua.edu.vn/gioi-thieu/gioi-thieu-chung | Trang "Giới thiệu chung" và "Xây dựng và phát triển" của Học viện nằm trên domain |
| 7 | `hcmuaf.edu.vn` | Trường Đại học Nông Lâm Thành phố Hồ Chí Minh | 1 | organization | https://hcmuaf.edu.vn/contents.php?ids=143&ur=admin&lng=en | Trang giới thiệu "Trường Đại học Nông Lâm TP.HCM". Các khoa (vd `fa.hcmuaf.edu.vn`, Khoa Nông học) là subdomain |
| 8 | `huaf.edu.vn` | Trường Đại học Nông Lâm, Đại học Huế | 1 | organization | https://huaf.edu.vn/so-luoc-lich-su-2/ | Trang "Sơ lược lịch sử" và "Sứ mạng, Tầm nhìn" của Trường ĐH Nông Lâm Huế nằm trên domain. Khoa Nông học là `nh.huaf.edu.vn` |
| 9 | `coa.ctu.edu.vn` | Trường Nông nghiệp, Trường Đại học Cần Thơ | 1 | organization | https://coa.ctu.edu.vn/gioi-thieu.html | Trang "Giới thiệu - Trường Nông nghiệp - CTU". **Chỉ subdomain của Trường Nông nghiệp, không whitelist cả `ctu.edu.vn`** (trường đa ngành) |
| 10 | `fao.org` | Food and Agriculture Organization of the United Nations (FAO) | 2 | organization | https://www.fao.org/common-pages/en/ | Trang "Food and Agriculture Organization of the United Nations". Có tài liệu làm vườn rau tại `www.fao.org`, `openknowledge.fao.org` |
| 11 | `rhs.org.uk` | Royal Horticultural Society (RHS) | 2 | organization | https://www.rhs.org.uk/about-us | Trang "About us / What we do" của RHS. Có hướng dẫn trồng rau, gia vị (`/advice/grow-your-own`) |
| 12 | `worldveg.org` | World Vegetable Center (WorldVeg) | 2 | organization | https://www.worldveg.org/who-we-are/ | Trang "Who We Are" của World Vegetable Center. Là tổ chức nghiên cứu quốc tế về rau, thuộc nhóm "tổ chức quốc tế" ở 7.5. Domain cũ `avrdc.org` **không** đưa vào (mục 7.3) |
| 13 | `extension.umn.edu` | University of Minnesota Extension | 2 | organization | https://extension.umn.edu/about-extension | Trang "About Extension" của University of Minnesota Extension. Có hướng dẫn rau, gia vị |
| 14 | `extension.psu.edu` | Penn State Extension (Pennsylvania State University) | 2 | organization | https://extension.psu.edu/about-us/ | Trang "About Penn State Extension" |
| 15 | `extension.umd.edu` | University of Maryland Extension | 2 | organization | https://extension.umd.edu/about | Trang "About" và "University of Maryland Extension". Có chương trình Home and Garden Information Center |
| 16 | `extension.oregonstate.edu` | Oregon State University Extension Service | 2 | organization | https://extension.oregonstate.edu/about | Trang "About Us - OSU Extension Service - Oregon State University" |
| 17 | `extension.illinois.edu` | University of Illinois Extension | 2 | organization | https://extension.illinois.edu/global/who-we-are | Trang "Who We Are" của University of Illinois Extension. Có hướng dẫn rau, gia vị |
| 18 | `ifas.ufl.edu` | UF/IFAS (University of Florida, Institute of Food and Agricultural Sciences) | 2 | organization | https://ifas.ufl.edu/history/ | Trang chủ/ "History" của UF/IFAS. Mọi subdomain quan sát được đều là đơn vị IFAS: `edis.ifas.ufl.edu` (EDIS), `sfyl.ifas.ufl.edu`, `ask.ifas.ufl.edu`. Là viện nông nghiệp riêng, không phải domain cả trường |
| 19 | `ctahr.hawaii.edu` | College of Tropical Agriculture and Human Resilience (CTAHR), University of Hawai'i at Manoa | 2 | organization | https://www2.ctahr.hawaii.edu/about/index.php | Trang "About" của CTAHR. Trường đổi tên từ "Human Resources" sang "Human Resilience" (thông báo của hawaii.edu, 2024-10-30) nên dùng tên mới, ghi chú tên cũ. Có tài liệu rau nhiệt đới |
| 20 | `agrilifeextension.tamu.edu` | Texas A&M AgriLife Extension Service | 2 | organization | https://agrilifeextension.tamu.edu/library/gardening/texas-home-vegetable-gardening-guide/ | Trang thuộc "Texas A&M AgriLife Extension Service" (tiêu đề trang). Có hướng dẫn trồng rau vườn nhà |

Tất cả tier-2 `.edu` ở trên đều là **subdomain extension/viện cụ thể** (>= 3 nhãn), không có mục `*.edu` chung chung (AC-T3a-1).

### 7.3. Domain đã cân nhắc nhưng **không đưa vào** (ghi vào ghi chú, không phải mục whitelist)
| Domain | Lý do không đưa vào |
|---|---|
| `tuaf.edu.vn` (Trường ĐH Nông Lâm - ĐH Thái Nguyên) | Xác minh được domain chính, nhưng kết quả tìm kiếm cho thấy subdomain `daihoctuxa.tuaf.edu.vn` đăng bài có tính quảng bá tuyển sinh/"danh sách trường đào tạo từ xa uy tín". Quy tắc "trùng hoặc là subdomain" sẽ cho phép cả subdomain đó, trái tinh thần cấm trang thương mại. Không cần thiết cho MVP. Nếu cần sau này, phải bổ sung cơ chế loại trừ subdomain (thuộc một task khác) |
| `ctu.edu.vn` (cả trường) | Trường đa ngành. Đã whitelist riêng `coa.ctu.edu.vn` |
| `avrdc.org` | Tên miền cũ của World Vegetable Center xuất hiện trong kết quả tìm kiếm. Chưa xác minh được hiện còn thuộc tổ chức. Domain hiện hành `worldveg.org` đã đưa vào |
| `vjol.info.vn`, `agro.gov.vn`, `ppd.gov.vn` | `vjol.info.vn` (tạp chí khoa học) nằm ngoài các nhóm ở 7.5. `agro.gov.vn` và `ppd.gov.vn` (Cục Bảo vệ thực vật) đã nằm trong `gov.vn` |
| `usda.gov`, `nal.usda.gov`, các extension khác | Ngoài các nhóm ưu tiên của 7.5 (cơ quan nhà nước nước ngoài chưa được liệt kê), hoặc chưa cần. Thêm sau theo S1 kèm lý do và xác minh. Không phải việc của T3a |
| Wikipedia, blog, trang bán hàng, diễn đàn, mạng xã hội, báo chí | Nhóm cấm của 7.5. Test (d) dùng `en.wikipedia.org`, `shopee.vn`, `www.facebook.com` để chứng minh bị từ chối |

Mọi mục ở 7.2 đều có `evidenceUrl` thấy thật trong kết quả tìm kiếm giới hạn domain.

## 8. Khớp domain chống giả mạo

URL của một Source được kiểm **theo đúng thứ tự dưới đây**, dừng ở lỗi đầu tiên của URL đó (mỗi bước có mã lỗi riêng để fixture kiểm đúng nguyên nhân):

| Bước | Điều kiện hợp lệ | Mã lỗi khi sai |
|---|---|---|
| 1 | Chuỗi gốc không chứa khoảng trắng, ký tự điều khiển, dấu `\`, `<`, `>`, `"` | `URL_INVALID_CHARS` |
| 2 | Chuỗi gốc bắt đầu bằng `<scheme>://` với `<scheme>` khớp `[A-Za-z][A-Za-z0-9+.-]*` (chuỗi rỗng, `/abc`, `www.x.com/abc`, `//host/x`, `https:host/x`, `javascript:...`, `x.com:8080/x` đều **không** đạt) | `URL_NOT_ABSOLUTE` |
| 3 | `<scheme>` đúng bằng `https` (chữ thường). `http`, `HTTP`, `HTTPS`, `ftp` đều sai | `URL_NOT_HTTPS` |
| 4 | `new URL(chuỗi)` phân tích được | `URL_NOT_ABSOLUTE` |
| 5 | Không có `username`/`password` (chặn `https://fao.org@evil.com/`) | `URL_HAS_CREDENTIALS` |
| 6 | Cổng rỗng (cổng mặc định 443 được trình phân tích bỏ đi nên `:443` vẫn hợp lệ). Cổng khác thì sai | `URL_BAD_PORT` |
| 7 | `hostname` (do trình phân tích URL chuẩn WHATWG trả về, **đã chuyển chữ thường và punycode**) khớp một mục whitelist theo quy tắc dưới | `DOMAIN_NOT_WHITELISTED` |
| 8 | `Source.tier` bằng `tier` của mục khớp | `TIER_MISMATCH` |
| 9 | Nếu mục khớp có `scope: 'gov-wide'` thì `Source.agricultureUnit` có mặt | `GOV_UNIT_MISSING` |

**Quy tắc khớp (bước 7):** `hostname` khớp mục `d` khi và chỉ khi `hostname === d` **hoặc** `hostname` kết thúc bằng `"." + d` (so khớp theo **ranh giới nhãn**). Cài đặt **không** được dùng `includes`, `startsWith`, hay `endsWith(d)` không kèm dấu chấm. Hostname của IP, hostname có dấu chấm cuối (`fao.org.`) và hostname punycode không khớp mục nào thì bị từ chối. Nếu nhiều mục cùng khớp thì chọn mục có `domain` **dài nhất** (cụ thể nhất) để lấy `tier`, `scope`.

Hệ quả cần có test (mục 12.3, nhóm (e)):
| URL | Kết quả | Vì sao |
|---|---|---|
| `https://www.fao.org/x`, `https://openknowledge.fao.org/x`, `https://FAO.ORG/x` | hợp lệ | trùng hoặc subdomain, hostname đã chuẩn hoá chữ thường |
| `https://fao.org.evil.com/x` | `DOMAIN_NOT_WHITELISTED` | domain giả đứng sau |
| `https://evilfao.org/x` | `DOMAIN_NOT_WHITELISTED` | kết thúc bằng `fao.org` nhưng không có ranh giới dấu chấm |
| `https://fao.org@evil.com/x` | `URL_HAS_CREDENTIALS` | mượn `userinfo` để đánh lừa mắt |
| `https://evil.com/?u=https://www.fao.org`, `https://evil.com/www.fao.org/x` | `DOMAIN_NOT_WHITELISTED` | tên miền thật nằm ở query/path |
| `https://fao.org./x` | `DOMAIN_NOT_WHITELISTED` | dấu chấm cuối. Từ chối để mỗi trang chỉ có một dạng chuẩn (một số trang bị lập chỉ mục dạng này, xem rủi ro R-5) |
| `https://fаo.org/x` (chữ `а` Cyrillic U+0430) | `DOMAIN_NOT_WHITELISTED` | homograph, hostname thành `xn--...` |
| `https://www.fao.org.vn/x` | `DOMAIN_NOT_WHITELISTED` | domain khác |
| `https://evil.com\.fao.org/x` | `URL_INVALID_CHARS` | `\` bị một số trình duyệt hiểu thành `/` |
| `https://www.fao.org:8443/x` | `URL_BAD_PORT` | |
| `https://evilgov.vn/`, `https://gov.vn.evil.com/` | `DOMAIN_NOT_WHITELISTED` | chống giả mạo với mục `gov.vn` |
| `https://www.umn.edu/`, `https://ctu.edu.vn/` | `DOMAIN_NOT_WHITELISTED` | chỉ whitelist subdomain cụ thể |

## 9. Hàm validate và thông báo lỗi

`validateContent(bundle: unknown, whitelist: unknown, ctx: { today: LocalDate }): { ok: true, stats } | { ok: false, errors: ContentError[] }`

- Pha 0 (whitelist): kiểm file whitelist theo mục 7.1. Whitelist hỏng thì báo lỗi `WL_*` và dừng (không kiểm nội dung).
- Pha 1 (cấu trúc, Zod): gom **toàn bộ** lỗi, không dừng ở lỗi đầu. Có lỗi thì trả về, không chạy pha 2.
- Pha 2 (chéo): mục 8 cho mọi Source, cộng các kiểm tra ở 9.2.
- `stats`: số cây, số nguồn, số khối có `sources` (đếm theo định nghĩa 5.5), `contentVersion`. Phục vụ QC chọn mẫu (quy định chung mục 11 plan) và dòng log build.
- Danh sách lỗi sắp xếp ổn định (theo cây, rồi theo thứ tự xuất hiện) để thông báo lặp lại được.

### 9.1. Cấu trúc một lỗi
`ContentError = { code, plant?: slug, sourceId?, path: (string|number)[], blockPath: string, field: string, message: string }`.
`path` dùng **tên định danh thay cho chỉ số** khi có: `stages[gieo-hat].steps[1].sources[0]` thay vì `stages.0.steps.1.sources.0`. Chỉ số mảng của khối không có khoá thì dùng `[<số>]`.

**Thông báo hiển thị** (một dòng cho mỗi lỗi, tiếng Việt, cố định cấu trúc để test và QC bám vào):
```
[nội dung] <CODE> | cây=<slug> | khối=<blockPath> | trường=<field> | <mô tả tiếng Việt>
[nội dung] <CODE> | nguồn=<sourceId> | trường=<field> | <mô tả tiếng Việt>
[whitelist] <CODE> | domain=<domain> | trường=<field> | <mô tả tiếng Việt>
```
Ví dụ: `[nội dung] SOURCE_REF_MISSING | cây=rau-muong | khối=stages[gieo-hat].steps[1] | trường=sources[0] | id nguồn "fao-xyz" không có trong sources.json`.

### 9.2. Mã lỗi (ổn định, test bám vào mã)
| Nhóm | Mã |
|---|---|
| Cấu trúc (pha 1) | `SCHEMA_INVALID` (chung: sai kiểu, key lạ, độ dài, enum...), `SOURCES_MISSING` (khối không có key `sources`), `SOURCES_EMPTY` (`sources: []`), `VALUE_SOURCES_MISSING`, `VALUE_SOURCES_EMPTY` (như trên cho `MeasureValue`), `MEASURE_EMPTY`, `SOURCE_FIELD_MISSING` (Source thiếu hoặc rỗng/chỉ khoảng trắng ở `publisher`/`title`/`accessedAt`...), `SOURCE_DATE_INVALID` (sai định dạng, ngày không có thật, không phải chuỗi) |
| Measure | `MEASURE_RANGE_INVALID`, `MEASURE_OUT_OF_BOUNDS`, `MEASURE_UNIT_MISMATCH` |
| URL / nguồn (pha 2) | `URL_INVALID_CHARS`, `URL_NOT_ABSOLUTE`, `URL_NOT_HTTPS`, `URL_HAS_CREDENTIALS`, `URL_BAD_PORT`, `DOMAIN_NOT_WHITELISTED`, `TIER_MISMATCH`, `GOV_UNIT_MISSING`, `SOURCE_DATE_FUTURE`, `SOURCE_DUPLICATE_ID`, `SOURCE_DUPLICATE_URL`, `SOURCE_UNUSED` (nguồn khai báo nhưng không khối nào dùng) |
| Tham chiếu / toàn vẹn (pha 2) | `SOURCE_REF_MISSING` (điều kiện (f)), `SOURCE_REF_DUPLICATE` (id lặp trong một `sources`), `MEASURE_SOURCE_NOT_IN_BLOCK`, `MEASURE_SOURCE_REPEATED`, `MEASURE_VALUE_DUPLICATE`, `KEY_DUPLICATE` (slug/stage key/method key/task id), `PLANTING_START_STAGE_MISSING`, `IMAGE_ATTRIBUTION_MISSING` |
| Whitelist | `WL_DOMAIN_INVALID`, `WL_DOMAIN_DUPLICATE`, `WL_DOMAIN_TOO_GENERIC`, `WL_SCOPE_INVALID`, `WL_EVIDENCE_MISMATCH`, `WL_FIELD_MISSING`, `WL_SCHEMA_INVALID` |
| Đọc đĩa (tools) | `FILE_PARSE_ERROR` (JSON hỏng), `FILE_NAME_MISMATCH` (tên file khác `slug`) |

Quy tắc phân loại cho lỗi cấu trúc: trường `sources` vắng key → `SOURCES_MISSING`. Có key nhưng `[]` → `SOURCES_EMPTY`. Sai kiểu (vd chuỗi thay vì mảng) hoặc phần tử không phải id hợp lệ → `SCHEMA_INVALID`. Tương tự `VALUE_SOURCES_*` cho `MeasureValue`.

## 10. Validate trong `npm test` và `npm run build`

1. **`npm test`** (mọi test ở project `content`, môi trường `node`):
   - Test đơn vị của lõi validate bằng fixture (mục 12).
   - **Test dữ liệu thật** (`tools/content/real-content.test.ts`): đọc `src/content/data/**` và whitelist thật bằng `readContentFromDisk`, chạy `validateContent`, **fail với thông báo định dạng 9.1** nếu có lỗi. Test này chạy cùng một hàm đọc đĩa với plugin build.
   - Test whitelist thật theo AC-T3a-1 (mục 14).
2. **`npm run build`** (= `npm run typecheck && vite build`, giữ nguyên định nghĩa hiện tại): `vite.config.ts` đăng ký plugin `validate-content` với `apply: 'build'` (K9). Plugin chạy ở đầu build (`buildStart`):
   - Hợp lệ: in một dòng `[nội dung] Hợp lệ: <N> cây, <M> nguồn, <K> khối có nguồn, contentVersion <v>` rồi build tiếp.
   - Không hợp lệ: **ném lỗi làm `vite build` thoát khác 0**, thông điệp chứa **toàn bộ** các dòng lỗi định dạng 9.1 (không chỉ lỗi đầu). Không tạo/ghi đè `dist/` hợp lệ trước khi báo lỗi.
   - `today` tính theo Asia/Ho_Chi_Minh (K6).
   - Chế độ dev: không bắt buộc. Develop chọn (khuyến nghị: in lỗi nhưng không chặn).
3. **`npm run validate:content`**: lệnh một dòng chạy riêng việc đọc đĩa + validate và in kết quả (hợp lệ: dòng thống kê; lỗi: các dòng 9.1, thoát khác 0). Dành cho T3b kiểm nhanh từng cây. Cách hiện thực do develop chọn (vd chạy đúng test dữ liệu thật bằng Vitest). Phải có trong README.
4. **Test tích hợp plugin:** gọi **`build()` thật của Vite** với plugin trỏ vào một thư mục nội dung tạm (tạo trong test), đầu vào build tối thiểu, `write: false`, log im lặng:
   - thư mục hợp lệ: build thành công;
   - thư mục có một cây lỗi (vd khối thiếu `sources`): build bị reject và `message` chứa `<CODE>`, `cây=<slug>`, `khối=...`, `trường=...` đúng;
   - thư mục có file JSON hỏng cú pháp: reject với `FILE_PARSE_ERROR` và tên file.
5. Dữ liệu thật hiện tại (rỗng) phải qua cả `npm test` lẫn `npm run build`.

## 11. Logic thuần R11 (`src/domain/measure.ts`)

Tuân thủ A3 (`src/domain/README.md`): hàm thuần, không import React/Dexie/repository/content-runtime, không gọi `new Date()`. Dùng **kiểu cấu trúc riêng** của domain (chỉ cần `min`, `max`, `unit`); `Measure` từ schema gán được vào (test typecheck bằng cách truyền một Measure của fixture vào hàm). Không đọc/ghi gì ngoài tham số.

### 11.1. `resolveScheduleInterval(values)` - tần suất cho lịch
- Đầu vào: `values` kiểu `{ min, max, unit }[]` với `unit` ∈ `times-per-day`, `times-per-week`, `days-between`. Đây là **toàn bộ** các value của một Measure (một khoảng, hoặc nhiều value do nguồn mâu thuẫn).
- Khoảng cách (ngày) giữa hai lần ứng với từng giá trị, lấy đầu **ngắn nhất** của khoảng:
  - `days-between`: `min`
  - `times-per-day`: `1 / max`
  - `times-per-week`: `7 / max`
- `exactDays` = **nhỏ nhất** trong mọi giá trị trên, qua mọi value (R11: "khoảng cách ngắn nhất giữa hai lần").
- `scheduleDays` = `max(1, floor(exactDays + 1e-9))`: số ngày nguyên dùng cho việc lặp theo ngày (R2, việc chỉ có ngày đến hạn). Làm tròn **xuống** để không bao giờ dài hơn khoảng cách ngắn nhất của nguồn. Sai số dấu phẩy động được bù bằng `1e-9`.
- `multiPerDay` = `exactDays < 1` (cho UI/T6 biết nguồn nói "nhiều lần mỗi ngày" mà lịch chỉ có thể hẹn mỗi ngày một việc).
- Trả `{ exactDays, scheduleDays, multiPerDay }`.

### 11.2. `resolveDurationBounds(values)` - thời lượng giai đoạn / độ lệch việc một lần
- Đầu vào: `{ min, max, unit }[]` với `unit` ∈ `day`, `week` (`1 week = 7 day`, cố định).
- `minDays` = `floor(` nhỏ nhất của các `min` (đã đổi ra ngày) `+ 1e-9)`; `maxDays` = `ceil(` lớn nhất của các `max` (đã đổi ra ngày) `- 1e-9)` (R11: "min nhỏ nhất và max lớn nhất"; làm tròn ra phía **rộng hơn** khi giá trị có phần lẻ).
- Trả `{ minDays, maxDays }`. Task T6 dùng `minDays` cho R4 ("ngày vào + thời lượng min") và việc một lần (R2), `maxDays` cho "max + 7 ngày" (R4).

### 11.3. Lỗi đầu vào
Cả hai hàm **ném `RangeError`** khi: mảng rỗng; `min`/`max` không phải số hữu hạn; `min` hoặc `max` âm (với `resolveScheduleInterval` thì `<= 0` cũng lỗi); `min > max`; `unit` không thuộc nhóm của hàm. Không trả về giá trị "đoán". Hàm **không sửa** mảng đầu vào và kết quả **không phụ thuộc thứ tự** các value.

### 11.4. `isConflicting(values)` - có mâu thuẫn hay không
Với `values` cùng dimension: `true` khi sau khi quy đổi về một đơn vị chuẩn (duration về ngày; frequency về khoảng cách ngày ở cả hai đầu khoảng) có **≥ 2 giá trị khác nhau**. `14 day` và `2 week` **không** mâu thuẫn. Một value duy nhất: `false`. Dùng cho báo cáo T3b và hiển thị T4.

### 11.5. Bảng ca kiểm thử bắt buộc (AC-T3a-5; cả ba hàm)
**`resolveScheduleInterval`**
| # | Đầu vào | Kỳ vọng `exactDays` / `scheduleDays` / `multiPerDay` |
|---|---|---|
| 1 | `days-between 3` | 3 / 3 / false |
| 2 | `days-between 2-3` (khoảng) | 2 / 2 / false |
| 3 | `times-per-day 1` | 1 / 1 / false |
| 4 | `times-per-day 1-2` (khoảng) | 0.5 / 1 / true |
| 5 | `times-per-day 3` | 1/3 / 1 / true |
| 6 | `times-per-week 2-3` (khoảng) | 7/3 (2.333...) / 2 / false |
| 7 | `times-per-week 7` | 1 / 1 / false (kiểm sai số dấu phẩy động) |
| 8 | `times-per-week 2` | 3.5 / 3 / false |
| 9 | **mâu thuẫn** `[times-per-day 1-2 (nguồn A), times-per-day 1 (nguồn B)]` | 0.5 / 1 / true |
| 10 | **mâu thuẫn khác đơn vị** `[days-between 3, times-per-week 2]` | 3 / 3 / false (3 < 3.5) |
| 11 | **mâu thuẫn** `[days-between 2-3, times-per-week 1-2]` | 2 / 2 / false |
| 12 | Hai value cho cùng kết quả 3.5 | 3.5 / 3 / false |
| 13 | Đảo thứ tự các value của ca 9, 10, 11 | kết quả không đổi |
| 14 | Mảng đầu vào đóng băng (`Object.freeze` sâu) | không lỗi, mảng không bị sửa |
| 15 | Lỗi: mảng rỗng; `min > max`; `min = 0`; số âm; `NaN`; `Infinity`; `unit` lạ (`day`) | ném `RangeError` |

**`resolveDurationBounds`**
| # | Đầu vào | Kỳ vọng `minDays` / `maxDays` |
|---|---|---|
| 1 | `day 14-21` | 14 / 21 |
| 2 | `day 7` (giá trị đơn) | 7 / 7 |
| 3 | `week 2-3` | 14 / 21 |
| 4 | **mâu thuẫn** `[day 14-21 (A), day 10-15 (B)]` | 10 / 21 |
| 5 | **mâu thuẫn khác đơn vị** `[week 3 (A), day 18 (B)]` | 18 / 21 |
| 6 | Phần lẻ: `week 1.5` (= 10.5 ngày) | 10 / 11 |
| 7 | Phần lẻ: `[day 10.2-12.1]` | 10 / 13 |
| 8 | Đảo thứ tự value, mảng đóng băng | kết quả không đổi, không lỗi |
| 9 | Lỗi: mảng rỗng; `min > max`; số âm; `NaN`; `unit` lạ (`times-per-day`) | ném `RangeError` |
| 10 | `min = 0` (offset "ngay khi vào giai đoạn") | không lỗi, `minDays` = 0 |

**`isConflicting`**: một value → `false`; `[day 14, week 2]` → `false`; `[day 14, day 21]` → `true`; `[times-per-day 1, days-between 1]` → `false`; `[times-per-day 1-2, times-per-day 1]` → `true`; thứ tự không đổi kết quả.

Thêm: một test dùng chính `Measure` của fixture mâu thuẫn (mục 12.1 P3) đi qua `resolve*` để chứng minh kiểu của schema và domain khớp nhau.

## 12. Fixture và test

Fixture là **TypeScript trong `src/content/__fixtures__/`** (không phải JSON tách rời): một hàm dựng **bundle hợp lệ gốc** (`validBundle()`, trả bản sao sâu mỗi lần gọi) và mỗi fixture FAIL = `validBundle()` + **đúng một** thay đổi. Mỗi fixture có dạng `{ id, mô tả, build(), expectedCodes, expectedPath? }`.

**Nguyên tắc kiểm tra fixture (để fixture FAIL không fail vì lý do sai):**
- `validateContent(fixture.build(), …)` trả `ok: false` và **tập mã lỗi bằng đúng `expectedCodes`** (thường 1 mã). Nếu có lỗi dây chuyền ngoài ý muốn (vd làm mồ côi nguồn) thì test fail và phải sửa fixture.
- Nếu có `expectedPath`: lỗi đầu tiên chứa đường dẫn đó, và thông báo hiển thị chứa `cây=cay-mau-kiem-thu`.
- `validateContent(validBundle(), …)` phải `ok: true` (đối chứng, để chứng minh fixture chỉ sai ở chỗ đã định).
- `today` cố định trong test: **`2026-12-08`** (không đọc đồng hồ).

**Cây mẫu (chỉ dùng trong test, không phát hành):** `slug: "cay-mau-kiem-thu"`, `name: "Cây mẫu (chỉ dùng cho kiểm thử)"`, 3 giai đoạn, 2 phương pháp trồng, đủ 12 loại khối (kể cả 4 khối tuỳ chọn), có việc `repeat` và `once`, có `dose`, `figures`, `illustration`. Văn bản ghi rõ "nội dung mẫu cho kiểm thử, không phải hướng dẫn trồng cây"; số liệu là số giả. URL nguồn của fixture dùng domain thuộc whitelist nhưng là đường dẫn giả (vd `https://www.fao.org/fixture/test-1`). Thư mục `__fixtures__` không bao giờ được import từ ngoài file test (kiểm ở AC bổ sung B-3).

### 12.1. Fixture PASS (AC-T3a-3)
| ID | Nội dung | Mục đích |
|---|---|---|
| P1 | `validBundle()` đầy đủ (12 loại khối) | đối chứng |
| P2 | Bản tối thiểu: bỏ `soil`, `fertilizer`, `supplies`, `commonMistakes`, `sunHours`, `dose`, mọi `figures`, `image` | khối tuỳ chọn có thể vắng |
| P3 | **Mâu thuẫn từ 2 nguồn:** `water.frequency` có 2 value `{1-2 times-per-day, [nguồn A]}` và `{1 times-per-day, [nguồn B]}`, cả hai id nằm trong `water.sources` | AC-T3a-3 |
| P4 | Mâu thuẫn **3 value** cho `stage.duration` (`14-21 day`, `3 week`, `10-15 day`) từ 3 nguồn khác nhau, lẫn đơn vị | mâu thuẫn nhiều nguồn, trộn đơn vị |
| P5 | **Đồng thuận:** một value có 2 id nguồn | đồng thuận không phải mâu thuẫn |
| P6 | Subdomain hợp lệ: `https://openknowledge.fao.org/x`, `https://www.rhs.org.uk/x`, `https://FAO.ORG/x` (chữ hoa), `https://www.fao.org:443/x` | khớp subdomain, chuẩn hoá, cổng mặc định |
| P7 | Nguồn `gov.vn` kèm `agricultureUnit`: `https://sonnmt.hanoi.gov.vn/x`, tier 1 | scope `gov-wide` |
| P8 | `accessedAt` đúng bằng hôm nay (`2026-12-08`) | biên ngày |
| P9 | Giá trị đơn `min = max`; `offsetDays` với `min = 0` | biên |
| P10 | Bundle rỗng: `plants: []`, `sources: []` | dữ liệu thật hiện tại |
| P11 | Hai cây cùng dùng chung một nguồn | tái sử dụng nguồn |
| P12 | `Illustration` `license: 'CC-BY-4.0'` kèm `attributionSourceId` hợp lệ | S6 |

### 12.2. Fixture FAIL nhóm (a): khối bắt buộc thiếu `sources` hoặc rỗng
Một fixture cho **mỗi ô** của bảng 12 khối × 2 biến thể = **24 fixture** (`a-<khối>-missing`, `a-<khối>-empty`). Biến thể `missing`: xoá key `sources` → `SOURCES_MISSING`. Biến thể `empty`: `sources: []` → `SOURCES_EMPTY`.

| Mã khối | Đường dẫn trong cây mẫu |
|---|---|
| B1 | `overview` |
| B2 | `light` |
| B3 | `water` |
| B4 | `harvestTime` |
| B5 | `plantingMethods[0]` |
| B6 | `stages[0]` |
| B7 | `stages[0].steps[0]` |
| B8 | `stages[0].tasks[0]` |
| B9 | `soil` |
| B10 | `fertilizer` |
| B11 | `supplies` |
| B12 | `stages[0].commonMistakes` |

Khi xoá/rỗng `sources` của một khối, các nguồn chỉ khối đó dùng không được thành mồ côi: **bản dựng gốc phải bảo đảm mỗi nguồn được ≥ 2 khối dùng** (hoặc fixture bổ sung một khối phụ dùng nguồn đó), để kỳ vọng đúng 1 mã lỗi.

### 12.3. Fixture FAIL nhóm (b), (c), (d), (e): URL và domain
Mỗi fixture thay `url` của một Source (đã được khối dùng) bằng giá trị dưới đây.

| ID | `url` | Mã kỳ vọng |
|---|---|---|
| b1 | `/abc` | `URL_NOT_ABSOLUTE` |
| b2 | `www.x.com/abc` | `URL_NOT_ABSOLUTE` |
| b3 | `www.fao.org/x` (có domain whitelist nhưng thiếu scheme) | `URL_NOT_ABSOLUTE` |
| b4 | `//www.fao.org/x` | `URL_NOT_ABSOLUTE` |
| b5 | `https:www.fao.org/x` | `URL_NOT_ABSOLUTE` |
| b6 | `` (chuỗi rỗng) | `URL_NOT_ABSOLUTE` |
| b7 | `javascript:alert(1)` | `URL_NOT_ABSOLUTE` |
| b8 | `x.com:8080/abc` | `URL_NOT_ABSOLUTE` |
| b9 | `123` (số, không phải chuỗi) | `SCHEMA_INVALID` |
| c1 | `http://www.fao.org/x` | `URL_NOT_HTTPS` |
| c2 | `HTTP://www.fao.org/x` | `URL_NOT_HTTPS` |
| c3 | `ftp://www.fao.org/x` | `URL_NOT_HTTPS` |
| c4 | `HTTPS://www.fao.org/x` (scheme viết hoa, bắt buộc chuẩn) | `URL_NOT_HTTPS` |
| d1 | `https://example.com/page` | `DOMAIN_NOT_WHITELISTED` |
| d2 | `https://en.wikipedia.org/wiki/Basil` (nhóm cấm) | `DOMAIN_NOT_WHITELISTED` |
| d3 | `https://www.umn.edu/` (cả trường, không phải extension) | `DOMAIN_NOT_WHITELISTED` |
| d4 | `https://ctu.edu.vn/` | `DOMAIN_NOT_WHITELISTED` |
| d5 | `https://shopee.vn/hat-giong` (trang bán hàng) | `DOMAIN_NOT_WHITELISTED` |
| d6 | `https://www.facebook.com/fao` | `DOMAIN_NOT_WHITELISTED` |
| e1 | `https://fao.org.evil.com/x` | `DOMAIN_NOT_WHITELISTED` |
| e2 | `https://evilfao.org/x` | `DOMAIN_NOT_WHITELISTED` |
| e3 | `https://fao.org@evil.com/x` | `URL_HAS_CREDENTIALS` |
| e4 | `https://evil.com/?u=https://www.fao.org` | `DOMAIN_NOT_WHITELISTED` |
| e5 | `https://evil.com/www.fao.org/x` | `DOMAIN_NOT_WHITELISTED` |
| e6 | `https://www.fao.org./x` (dấu chấm cuối) | `DOMAIN_NOT_WHITELISTED` |
| e7 | `https://fаo.org/x` (chữ `а` Cyrillic) | `DOMAIN_NOT_WHITELISTED` |
| e8 | `https://www.fao.org.vn/x` | `DOMAIN_NOT_WHITELISTED` |
| e9 | `https://evil.com\.fao.org/x` | `URL_INVALID_CHARS` |
| e10 | `https://www.fao.org:8443/x` | `URL_BAD_PORT` |
| e11 | `https://rhs.org.uk.evil.com/x` | `DOMAIN_NOT_WHITELISTED` |
| e12 | `https://mae.gov.vn.evil.vn/x` | `DOMAIN_NOT_WHITELISTED` |
| e13 | `https://evilgov.vn/` | `DOMAIN_NOT_WHITELISTED` |
| e14 | `https://gov.vn.evil.com/` | `DOMAIN_NOT_WHITELISTED` |
| e15 | `https://www.fao.org/x y` (khoảng trắng) | `URL_INVALID_CHARS` |

### 12.4. Fixture FAIL nhóm (f): tham chiếu id nguồn không tồn tại
Mã kỳ vọng `SOURCE_REF_MISSING` (id không có trong `sources.json`; nguồn "đúng" vẫn được dùng nơi khác để không thành mồ côi).
| ID | Vị trí chứa id không tồn tại |
|---|---|
| f1 | `overview.sources` (id duy nhất sai) |
| f2 | `stages[0].sources` (một trong hai id sai, id còn lại đúng) |
| f3 | `stages[0].steps[0].sources` |
| f4 | `stages[0].tasks[0].sources` |
| f5 | `water.frequency.values[0].sources` (cũng kéo theo `MEASURE_SOURCE_NOT_IN_BLOCK`: `expectedCodes` gồm cả hai) |
| f6 | `illustration.attributionSourceId` (bản gốc dùng license CC-BY) |
| f7 | Id sai chính tả một ký tự so với id có thật (`fao-xyz` vs `fao-xyx`) |

### 12.5. Fixture FAIL nhóm (g): Source thiếu trường hoặc ngày sai
| ID | Thay đổi trên một Source | Mã kỳ vọng |
|---|---|---|
| g1 | bỏ key `publisher` | `SOURCE_FIELD_MISSING` |
| g2 | bỏ key `title` | `SOURCE_FIELD_MISSING` |
| g3 | bỏ key `accessedAt` | `SOURCE_FIELD_MISSING` |
| g4 | `publisher: ""` | `SOURCE_FIELD_MISSING` |
| g5 | `publisher: "   "` (chỉ khoảng trắng) | `SOURCE_FIELD_MISSING` |
| g6 | `title: ""` | `SOURCE_FIELD_MISSING` |
| g7 | `accessedAt: "2026-1-5"` | `SOURCE_DATE_INVALID` |
| g8 | `accessedAt: "2026-02-30"` (không có thật) | `SOURCE_DATE_INVALID` |
| g9 | `accessedAt: "08/12/2026"` | `SOURCE_DATE_INVALID` |
| g10 | `accessedAt: 20261208` (số) | `SOURCE_DATE_INVALID` |
| g11 | `accessedAt: "2026-12-09"` (hôm nay + 1 ngày) | `SOURCE_DATE_FUTURE` |
| g12 | `accessedAt: "2099-01-01"` | `SOURCE_DATE_FUTURE` |

### 12.6. Fixture FAIL nhóm (h): giá trị số không có id nguồn
Một fixture cho mỗi vị trí Measure × {thiếu key `sources`, `sources: []`} = 16, cộng 2:
| Mã | Vị trí `values[0]` | Mã kỳ vọng (missing / empty) |
|---|---|---|
| M1 | `water.frequency` | `VALUE_SOURCES_MISSING` / `VALUE_SOURCES_EMPTY` |
| M2 | `light.sunHours` | như trên |
| M3 | `harvestTime.daysToHarvest` | như trên |
| M4 | `stages[0].duration` | như trên |
| M5 | `stages[0].tasks[0].schedule.interval` (việc `repeat`) | như trên |
| M6 | `stages[0].tasks[1].schedule.offsetDays` (việc `once`) | như trên |
| M7 | `stages[0].tasks[0].dose` | như trên |
| M8 | `stages[0].steps[0].figures[0].measure` | như trên |
| h17 | Fixture mâu thuẫn P3 nhưng value thứ hai **không có** `sources` | `VALUE_SOURCES_MISSING` |
| h18 | `values: []` ở `water.frequency` | `MEASURE_EMPTY` |

### 12.7. Fixture FAIL bổ sung (làm rõ thêm, không thay thế (a)-(h))
| ID | Thay đổi | Mã kỳ vọng |
|---|---|---|
| x1 | Hai Source cùng `id` | `SOURCE_DUPLICATE_ID` |
| x2 | Hai Source cùng URL (khác id) | `SOURCE_DUPLICATE_URL` |
| x3 | Lấy một Source `fao.org` đúng tier 2 rồi đặt `tier: 1` | `TIER_MISMATCH` |
| x4 | Nguồn `gov.vn` thiếu `agricultureUnit` | `GOV_UNIT_MISSING` |
| x5 | Nguồn khai báo nhưng không khối nào dùng | `SOURCE_UNUSED` |
| x6 | Hai cây cùng `slug` | `KEY_DUPLICATE` |
| x7 | Hai giai đoạn cùng `key` | `KEY_DUPLICATE` |
| x8 | Hai việc cùng `id` trong cây | `KEY_DUPLICATE` |
| x9 | Hai phương pháp trồng cùng `key` | `KEY_DUPLICATE` |
| x10 | `plantingMethods[0].startStageKey` không có trong `stages` | `PLANTING_START_STAGE_MISSING` |
| x11 | `min: 3, max: 2` | `MEASURE_RANGE_INVALID` |
| x12 | `task.schedule.interval` dùng `unit: "day"` | `MEASURE_UNIT_MISMATCH` |
| x13 | Một Measure trộn `day` và `cm` (ở `figures`) | `MEASURE_UNIT_MISMATCH` |
| x14 | `water.frequency` có `min: 0` | `MEASURE_OUT_OF_BOUNDS` |
| x15 | `stage.duration` có `max: 99999` ngày | `MEASURE_OUT_OF_BOUNDS` |
| x16 | `stage.duration` có `min: 0` | `MEASURE_OUT_OF_BOUNDS` |
| x17 | Hai value trùng `min`, `max`, `unit` | `MEASURE_VALUE_DUPLICATE` |
| x18 | Một id nguồn nằm ở hai value của cùng Measure | `MEASURE_SOURCE_REPEATED` |
| x19 | Id nguồn của value không nằm trong `sources` của khối | `MEASURE_SOURCE_NOT_IN_BLOCK` |
| x20 | `sources: ["a", "a"]` | `SOURCE_REF_DUPLICATE` |
| x21 | Khối viết `source` thay `sources` | `SOURCES_MISSING` và `SCHEMA_INVALID` (key lạ) |
| x22 | `text` chứa `<script>` | `SCHEMA_INVALID` |
| x23 | `illustration.license: "CC-BY-4.0"` không có `attributionSourceId` | `IMAGE_ATTRIBUTION_MISSING` |
| x24 | `group: "tree"`; `difficulty: 4`; `light.level: "sun"` (3 fixture) | `SCHEMA_INVALID` |
| x25 | Cây chỉ có 2 giai đoạn | `SCHEMA_INVALID` |
| x26 | Thiếu `water.frequency` | `SCHEMA_INVALID` |
| x27 | Key lạ ở bất kỳ cấp nào (vd `stages[0].extra`) | `SCHEMA_INVALID` |
| x28 | `task.type: "spray"` (ngoài danh sách K11) | `SCHEMA_INVALID` |

Fixture đọc đĩa (test ở `tools/content/`, dùng thư mục tạm): `plants/a.json` có JSON hỏng → `FILE_PARSE_ERROR`; file `plants/foo.json` có `slug: "bar"` → `FILE_NAME_MISMATCH`; `meta.json` thiếu `contentVersion` → `SCHEMA_INVALID`; file lạ không phải `.json` trong `plants/` (trừ `.gitkeep`) → lỗi.

### 12.8. Fixture whitelist (kiểm AC-T3a-1, mã `WL_*`)
Một fixture cho mỗi trường hợp: `domain: "edu"`; `domain: "*.edu"`; `domain: "umn.edu"` (2 nhãn `.edu`); `domain: "edu.vn"`; `domain: "com"`; `domain: "https://fao.org"`; `domain: "fao.org/path"`; `domain: "FAO.org"` (chữ hoa); `domain: "fao.org."`; hai mục trùng `domain`; `tier: 3`; thiếu `organization`/`verification`/`reason`; `verification` ngắn hơn 20 ký tự; `evidenceUrl` khác domain; `evidenceUrl` dùng `http://`; `scope: "gov-wide"` cho domain khác `gov.vn`; `verifiedAt` ở tương lai. Mã kỳ vọng theo bảng mục 9.2. Một fixture PASS là whitelist tối thiểu 2 mục hợp lệ.

## 13. Kiểm thử và lệnh kiểm tra

Thứ tự (giữ quy ước T2: `test:e2e` build ra `dist/` có hook, nên `build` chạy cuối):
```bash
npm ci
npm run lint
npm run format:check
npm run typecheck
npm test                    # lõi validate, whitelist thật, dữ liệu thật, plugin build, domain R11
npm run validate:content    # in "Hợp lệ: 0 cây, 0 nguồn ..." (thoát 0)
npm run test:e2e            # test T1/T2 vẫn pass
npm run build               # log có dòng "[nội dung] Hợp lệ: ..."
grep -rli "zod" dist/ ; echo "exit=$?"                       # phải exit=1
grep -rl "cay-mau-kiem-thu" dist/ ; echo "exit=$?"           # phải exit=1
grep -rl "__PLANT_CARE_E2E__" dist/ ; echo "exit=$?"         # phải exit=1 (từ T2)
```

## 14. Tiêu chí nghiệm thu

Giữ nguyên AC-T3a-1 đến AC-T3a-5 của plan (câu gốc ở dòng in đậm). Các gạch đầu dòng là cách kiểm tra cụ thể, **không thay thế và không nới** AC gốc.

- [ ] **AC-T3a-1:** Có file whitelist trong repo. Mỗi mục có domain, tên tổ chức, tier, ghi chú xác minh. Không có mục nào là `*.edu` chung chung.
  - File ở `src/content/whitelist/source-whitelist.json`, đúng định dạng mục 7.1, qua được bộ kiểm whitelist (mục 9, pha 0).
  - Mỗi mục có đủ `domain`, `organization`, `tier` (1 hoặc 2), `verification` (>= 20 ký tự), `reason`, `evidenceUrl`, `verifiedAt` (test bám vào từng trường, thiếu một trường là fail).
  - `evidenceUrl` của mỗi mục là `https://` và hostname khớp chính `domain` của mục đó (test).
  - Danh sách ban đầu **gồm đủ 20 domain ở 7.2**, trừ domain mà develop (nếu có WebFetch) mở lại không đúng tổ chức, khi đó bỏ khỏi file và ghi rõ trong log develop. Không có domain nào ngoài 7.2 trừ khi develop tự xác minh và ghi `evidenceUrl`. **Không có domain nào trong 7.3.**
  - Không có mục `*.edu` chung chung: test khẳng định không mục nào có `domain` là `edu`, bắt đầu bằng `*`, hay kết thúc `.edu` mà chỉ có 2 nhãn; mọi mục `.edu` có >= 3 nhãn. Không có mục suffix chung (danh sách 7.1) ngoài `gov.vn`.
  - Mục `gov.vn` có `scope: "gov-wide"`, là mục duy nhất có scope này.
  - Có test chạy fixture whitelist 12.8: mỗi fixture lỗi ra đúng mã `WL_*`, fixture PASS ra `ok`.
  - QC (thủ công): mở lại ít nhất 5 `evidenceUrl` ngẫu nhiên (trong đó có `gov.vn` và 2 mục `.edu`/`.edu.vn`), xác nhận trang tồn tại và thuộc đúng tổ chức ghi trong `organization`.

- [ ] **AC-T3a-2:** Test tự động **FAIL** với từng trường hợp sau (mỗi trường hợp có fixture riêng): (a) một khối bắt buộc thiếu `sources` hoặc `sources` rỗng; (b) URL không tuyệt đối (vd `/abc`, `www.x.com/abc`); (c) URL dùng `http://`; (d) domain không có trong whitelist; (e) domain giả mạo kiểu `fao.org.evil.com`; (f) `sources` tham chiếu tới id nguồn không tồn tại; (g) Source thiếu `publisher`, `title` hoặc `accessedAt`, hoặc `accessedAt` không đúng định dạng YYYY-MM-DD hay nằm trong tương lai; (h) giá trị số không có id nguồn.
  - Có đủ fixture ở mục 12.2 (24), 12.3 (b1-b9, c1-c4, d1-d6, e1-e15), 12.4 (f1-f7), 12.5 (g1-g12), 12.6 (M1-M8 x 2 + h17 + h18). Mỗi fixture là một test case **riêng** (tên test chứa ID fixture, nhìn thấy từng cái trong output `npm test`).
  - Mỗi test khẳng định: `ok === false`, **tập mã lỗi bằng đúng `expectedCodes`**, và (nếu có) `expectedPath`. Đối chứng: `validBundle()` pass.
  - Fixture (a) bao đủ 12 loại khối của mục 5.5, mỗi loại hai biến thể (thiếu key và rỗng).
  - Nhóm (e) khẳng định đủ các ca ở bảng mục 8, kể cả `fao.org.evil.com`, `evilfao.org`, `fao.org@evil.com`, homograph Cyrillic, dấu chấm cuối.
  - Nhóm (g): mọi ca có ngày dùng `today` cố định `2026-12-08`; `2026-12-08` pass (P8), `2026-12-09` fail (g11).
  - Có test **thuần** cho `checkSourceUrl`/`matchWhitelist`: bảng 30+ cặp (URL, kỳ vọng) gồm mọi hàng ở bảng mục 8, kiểm riêng chọn mục khớp dài nhất.
  - Các fixture bổ sung x1-x28 (mục 12.7) cũng là test riêng và pass theo kỳ vọng.

- [ ] **AC-T3a-3:** Test **PASS** với fixture hợp lệ, kể cả fixture có giá trị mâu thuẫn từ 2 nguồn.
  - Fixture P1-P12 (mục 12.1) đều `ok === true`, trả `stats` đúng (số cây, số nguồn, số khối).
  - P3 là fixture mâu thuẫn **đúng 2 nguồn**: hai value khác nhau, mỗi value có nguồn riêng, cả hai id nằm trong `water.sources`. Test khẳng định `isConflicting` là `true` cho Measure này và các value **không bị gộp hay chọn**.
  - P5 (đồng thuận) khẳng định `isConflicting` là `false`.
  - Cây mẫu không nằm trong dữ liệu phát hành: `src/content/data/plants/` không chứa slug `cay-mau-kiem-thu`, không có file nào ngoài `.gitkeep` (test).

- [ ] **AC-T3a-4:** Validate nội dung chạy cả trong lệnh test và lệnh build. Nội dung sai thì build thất bại, thông báo chỉ rõ cây/khối/trường lỗi.
  - **Test:** `npm test` chạy test dữ liệu thật (mục 10.1) với cùng hàm đọc đĩa và validate như build. Thêm một file cây lỗi vào `src/content/data/plants/` thì `npm test` fail với dòng lỗi định dạng 9.1.
  - **Build:** plugin `validate-content` có trong `vite.config.ts`, `apply: 'build'`. `npm run build` ở dữ liệu thật hợp lệ in `[nội dung] Hợp lệ: ...` và pass.
  - Test tích hợp (mục 10.4): `build()` thật của Vite với thư mục lỗi bị reject, thông báo chứa `<CODE>`, `cây=<slug>`, `khối=...`, `trường=...`; với JSON hỏng thì chứa `FILE_PARSE_ERROR` và tên file; với thư mục hợp lệ thì thành công.
  - Thông báo lỗi liệt kê **toàn bộ** lỗi (kiểm bằng fixture có ≥ 2 lỗi ở 2 cây khác nhau: thông báo chứa cả hai `cây=`).
  - QC làm tay rồi hoàn tác: tạo `src/content/data/plants/thu.json` có `slug: "thu"` và một khối thiếu `sources` rồi chạy `npm run build` thì **thoát khác 0** và thông báo nêu `cây=thu`, tên khối, `trường=sources`. Xoá file thì `npm run build` pass lại.
  - Ghi vào README: lệnh `npm run validate:content`, cách đọc thông báo lỗi.

- [ ] **AC-T3a-5:** Có unit test cho R11: tính tần suất và thời lượng dùng cho lịch từ dữ liệu dạng khoảng và dữ liệu mâu thuẫn.
  - File `src/domain/measure.ts` + `src/domain/measure.test.ts` chứa **toàn bộ** ca ở bảng mục 11.5 (mỗi ca một `it`), đạt đủ cả ca khoảng, ca mâu thuẫn cùng đơn vị, ca mâu thuẫn khác đơn vị, ca phần lẻ, ca lỗi `RangeError`.
  - Hàm thuần theo A3: không import React, Dexie, `src/data`, `src/content` (ngoài kiểu), không gọi `new Date()`/`Date.now()` (kiểm bằng lint hoặc test tìm chuỗi trong file nguồn).
  - Một test dùng `Measure` lấy từ fixture P3/P4 đưa thẳng vào `resolveScheduleInterval`/`resolveDurationBounds` và typecheck pass.
  - `src/domain/README.md` ghi tên hàm, ý nghĩa `exactDays`/`scheduleDays`/`multiPerDay`/`minDays`/`maxDays` và quy tắc làm tròn để T6 dùng.

- [ ] **AC bổ sung B-1 (schema):** Schema đúng mục 5. Test có cho từng ràng buộc quan trọng: key lạ bị từ chối, enum, độ dài, `stages >= 3`, `water.frequency` bắt buộc, `<`/`>` bị từ chối. Kiểu TypeScript của `Plant`, `Source`, `Measure`... được export từ `src/content/index.ts` **chỉ bằng `export type`** (typecheck pass; `src/content/index.ts` không import Zod ở dạng giá trị).
- [ ] **AC bổ sung B-2 (dependency):** Chỉ thêm `zod` `4.6.7` (exact, `devDependencies`) vào `package.json`. `package-lock.json` được cập nhật. Không có dependency mới nào khác.
- [ ] **AC bổ sung B-3 (không phát hành fixture/Zod):** Sau `npm run build`, hai lệnh `grep` ở mục 13 đều `exit=1`. `src/content/__fixtures__` không được import từ file nào không phải `*.test.ts`.
- [ ] **AC bổ sung B-4 (cấu hình):** Project Vitest `content` (môi trường node) có mặt, `ui` loại trừ `src/content`, `src/domain`, `tools`. `tsconfig.node.json` nạp `tools/**/*.ts`. `eslint.config.js` cấp globals Node cho `tools`. `npm run lint` (gồm rule AC-T2-3 và test `lint-boundary`) vẫn pass, rule mới (nếu có) **gộp** vào rule hiện có chứ không ghi đè.
- [ ] **AC bổ sung B-5 (không hồi quy):** Toàn bộ test và e2e của T1/T2 vẫn pass.
- [ ] **AC bổ sung B-6 (README):** `src/content/README.md` mô tả cấu trúc `data/`, cách thêm một cây, quy tắc key ổn định (K12), cách chạy `validate:content`, cách thêm domain whitelist (kèm yêu cầu `evidenceUrl`, `verification`, `reason`). `src/domain/README.md` mô tả R11. `README.md` gốc cập nhật cấu trúc thư mục và lệnh mới.
- [ ] **Chung:** `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build` đều exit 0 trên repo sạch sau `npm ci`, trong container của pipeline.

## 15. Yêu cầu phi chức năng

- **Hiệu năng:** `npm test` và `npm run build` không chậm đi đáng kể: validate dữ liệu thật rỗng < 1 giây; fixture chạy trong bộ test thường. Không đặt ngưỡng ms cho test.
- **Riêng tư (A5):** không gọi mạng. Validate chỉ phân tích chuỗi URL, **không** truy cập URL.
- **Độ tin cậy:** kết quả validate **xác định** (cùng đầu vào + cùng `today` cho cùng đầu ra), thứ tự lỗi ổn định. Không dùng `Math.random`, đồng hồ hệ thống bên trong lõi.
- **Ngôn ngữ:** thông báo lỗi dành cho người soạn nội dung bằng tiếng Việt. Mã lỗi, tên key JSON bằng tiếng Anh. Nội dung cây (giá trị chuỗi) bằng tiếng Việt.
- **Bảo mật:** văn bản thuần, từ chối `<` `>` (K13). Link ngoài mở `rel="noopener noreferrer"` là việc của T4.

## 16. Giả định / Rủi ro

Giả định:
- G-1: Chạy trong Node 22 với `URL` chuẩn WHATWG. Hành vi chuẩn hoá hostname (chữ thường, punycode, bỏ cổng mặc định) là cơ sở của mục 8.
- G-2: Chuỗi `domain` whitelist chỉ gồm ASCII. Domain có dấu hoặc IDN nhập dạng punycode nếu cần sau này.
- G-3: Các `evidenceUrl` ở 7.2 là URL đã **xuất hiện trong kết quả tìm kiếm giới hạn domain** ở ngày 2026-12-08. Không có WebFetch nên chưa đọc nội dung từng trang. Xem R-1.
- G-4: Danh sách đơn vị và giới hạn ở 5.3.1 đủ cho các con số mà T3b gặp. Nếu T3b cần đơn vị khác thì mở rộng bảng bằng một thay đổi schema, không tạo đơn vị tự do.
- G-5: Một cây = một file. T3b không cần chia nhỏ hơn.
- G-6: `difficulty` và bộ tiêu chí do T3b chốt. Schema chỉ ép giá trị 1-3.

Rủi ro:
- **R-1 Xác minh domain mức "tìm kiếm", chưa "mở trang chủ" (trung bình):** Phiên này chỉ có WebSearch. Mỗi domain đã được xác minh bằng kết quả giới hạn domain với tiêu đề nêu đúng tổ chức, nhưng chưa mở trang chủ. Giảm thiểu: mỗi mục có `evidenceUrl`; develop mở lại nếu có WebFetch; QC mở lại mẫu ngẫu nhiên (AC-T3a-1). Domain nào mở lại thất bại thì bỏ.
- **R-2 Subdomain kế thừa quyền của domain cha (trung bình):** Quy tắc "trùng hoặc subdomain" cho phép mọi subdomain, kể cả subdomain đăng nội dung không chính thống (ví dụ đã gặp ở `tuaf.edu.vn`, đã loại). Giảm thiểu: chọn domain hẹp (extension/viện cụ thể), QC xác nhận từng nguồn thuộc tổ chức được ghi (AC-T3b-10). Cơ chế loại trừ subdomain để task sau nếu cần.
- **R-3 Con số nằm trong văn bản tự do (cao):** Schema ép con số có cấu trúc (`Measure`) phải có nguồn nhưng **không phát hiện** số viết thẳng trong `text`/`whatToDo`. Đó là lỗ hổng so với D6 "mọi con số". Giảm thiểu: T3b đưa mọi con số vào `figures`/Measure và soát văn bản; QC lấy mẫu (AC-T3b-10). Có thể thêm quy tắc "văn bản không chứa chữ số" ở task sau nếu thấy cần. Không đưa vào T3a vì sẽ chặn cả văn bản vô hại ("Bước 1").
- **R-4 Validate không biết nội dung có khớp trang nguồn (cao, chấp nhận):** Chỉ QC thủ công làm được (AC-T3b-10), như plan đã chốt.
- **R-5 Từ chối URL có dấu chấm cuối:** Một số trang được lập chỉ mục dưới dạng `https://extension.umn.edu./`. Người soạn phải dùng URL chuẩn không có dấu chấm cuối. Chấp nhận để mỗi trang chỉ có một dạng chuẩn.
- **R-6 Build chặn bởi nội dung lỗi (thấp):** Đúng chủ ý (AC-T3a-4). Khi T3b làm dở, `npm run build` sẽ fail đến khi sửa xong. Dùng `npm run validate:content` để kiểm nhanh. Nên commit từng cây hợp lệ.
- **R-7 Đổi key đã phát hành làm mồ côi dữ liệu người dùng (trung bình):** `stage.key`, `plantingMethod.key`, `task.id` được lưu trong IndexedDB (T2 K4). T3a chỉ ghi quy tắc trong README, chưa có công cụ phát hiện. Cần ghi vào checklist review của T3b và các task sửa nội dung sau này.
- **R-8 Thay đổi cấu hình chung và xung đột (thấp):** T3a sửa `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.node.json`, `eslint.config.js`. T2 đã merge nên không còn xung đột song song, nhưng rule lint mới phải **gộp** với rule lưu trữ hiện có (khoá `no-restricted-imports` bị ghi đè nếu khai báo lại trong block cùng `files`).
- **R-9 Kích thước schema (thấp):** Schema có nhiều khối/kiểu. Có thể đề xuất tách task con (vd tách "fixture whitelist" khỏi "fixture nội dung") nếu quá tải, nhưng đã phân tích đủ cho task này.
- **R-10 Phụ thuộc Zod 4 API:** Phiên bản ghim `4.6.7`. Nâng phiên bản cần chạy lại toàn bộ test fixture (mã lỗi ổn định do phần ánh xạ lỗi của chính dự án, không dựa vào message của Zod).

## 17. Bàn giao cho các task sau

- **T3b:** dùng `npm run validate:content` sau mỗi cây. Mọi con số vào `Measure`/`figures`. Mâu thuẫn dùng nhiều `values`, dùng `isConflicting` để liệt kê trong báo cáo. Thêm domain mới vào whitelist cần `evidenceUrl`, `verification`, `reason`, và ghi vào `docs/content-sources.md`. Bổ sung các kiểm tra riêng của T3b (bản quyền, "làm gì" <= 3 câu, mẫu việc tưới cho giai đoạn cây trong đất, độ khó tính lại được, URL trong dữ liệu khớp báo cáo).
- **T4:** viết accessor đọc `src/content/data/**` bằng `import.meta.glob` và thêm một test chứng minh dữ liệu đọc ở runtime **giống hệt** `readContentFromDisk` (cùng nguồn sự thật). Hiển thị mâu thuẫn bằng `isConflicting`, hiển thị khoảng và nguồn theo R11.
- **T6:** dùng `resolveScheduleInterval` (việc lặp), `resolveDurationBounds` (R2 việc một lần, R4).
- **T9:** mở rộng schema, mã lỗi, fixture (AC-T9-1) theo cùng cơ chế (`sources` ở mọi câu hỏi phân nhánh và kết quả).
