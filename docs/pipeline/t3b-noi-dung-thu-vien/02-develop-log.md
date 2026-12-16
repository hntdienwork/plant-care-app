# Develop log - T3b nội dung thư viện (bản beta, 3 cây)

- Vòng: 1 (bước D, lần đầu). Ngày: 2026-12-16.
- Nhánh: `feature/t3b-noi-dung-thu-vien`.
- File phân tích: `docs/pipeline/t3b-noi-dung-thu-vien/01-phan-tich.md`.
- Chứng cứ dùng: chỉ `research/rau-den.md`, `research/hung-que.md`, `research/ot.md`, `research/whitelist-khuyennong-danang.md`. Không có web ở bước D, không dùng kiến thức sẵn có.
- Commit:
  - `8a386e1` schema/validate tuỳ chọn, whitelist 20 mục, `.cache/` vào `.gitignore`.
  - `fb78e3e` dữ liệu 3 cây, `sources.json`, báo cáo `docs/content-sources.md`, bộ kiểm K1-K13 và P1-P4.
  - Commit cuối: README nội dung, develop log này, `05-xac-nhan-nguoi-dung.md`.

## 0. Cảnh báo cần đọc trước

1. **Ớt, `harvestTime`: hai giá trị của cùng một nguồn không lưu được thành hai value của cùng Measure.** Orchestrator quyết định lưu cả 90-100 ngày (VAAS tr. 16) và 60-90 ngày (VAAS tr. 17). Cả hai đến từ cùng nguồn `vaas-so-tay-ot-cay`, mà validate T3a cấm một id nguồn xuất hiện ở hai value của một Measure (`MEASURE_SOURCE_REPEATED`). Cách làm: `daysToHarvest` = 90-100 ngày; 60-90 ngày lưu ở `harvestTime.figures[0]` với nhãn ghi điều kiện (nhiệt độ thích hợp, chăm sóc tốt). Văn bản khối nêu cả hai. Báo cáo ghi ở mục 2 (phần "Khác biệt trong cùng một nguồn", không vào bảng K6 vì không phải Measure mâu thuẫn). Không đổi quy tắc T3a. Nếu cần lưu đúng hai value thì phải đổi quy tắc validate, cần người giao task quyết định. Đã ghi vào `05-xac-nhan-nguoi-dung.md` (X5).
2. **Ngày "hôm nay" của test nội dung đổi từ 2026-12-08 sang 2026-12-16** (`FIXTURE_TODAY`, `TEST_TODAY`) vì mục whitelist mới có `verifiedAt` 2026-12-16; với ngày cũ, whitelist thật bị báo `verifiedAt` ở tương lai. Kéo theo: P8 (accessedAt = hôm nay) dùng 2026-12-16, g11 và w20 (ngày tương lai) dùng 2026-12-17. Test `verifiedAt` của whitelist thật chấp nhận 2026-12-16 cho riêng mục `khuyennong.danang.gov.vn`.
3. **Rau dền không có `water.frequency`** dù bài Đà Nẵng có con số 2 lần/ngày. Lý do: con số viết cho ruộng rau, không nói riêng cho chậu hay từng giai đoạn; dùng làm `frequency` thì FR-15 bắt mọi giai đoạn (kể cả gieo ươm) có việc tưới lặp. Cách làm nhất quán với quyết định cho húng quế và ớt. Con số vẫn có ở `water.figures[0]` và ở bước tưới (`stages[cay-den-lua-dau].steps[1]`), kèm câu nói rõ là cho ruộng rau. Orchestrator không nêu quyết định riêng cho rau dền: cần review xem lại.
4. **Không cây nào có mẫu việc (`tasks` rỗng).** Không bắt buộc ở AC. Hệ quả: chưa có việc nào tự tạo khi người dùng thêm cây. Đã ghi trong báo cáo (mục 4) và README.
5. P4 (kiểm trùng 15 từ) **bỏ qua** vì `.cache/t3b-sources/` rỗng (proxy chặn tải văn bản trang ở bước R). Xem mục 6.

## 1. Quyết định của orchestrator đã áp dụng

| # | Quyết định | Cách áp dụng trong dữ liệu |
|---|---|---|
| 1 | Giai đoạn thu hoạch của rau dền (RD-23) và húng quế (HQ-10) dùng thời lượng = khoảng cách giữa các lứa thu (chu kỳ lặp). Đây là X2 (quyết định 1 của orchestrator, khác quyết định 1 ở mục 13 file phân tích): đã được người dùng xác nhận ngày 2026-12-16 | `rau-den` `stages[thu-hoach-hai-tia]` = 2 tuần; `hung-que` `stages[thu-hoach-nhieu-dot]` = 10-15 ngày. `description` của hai giai đoạn ghi rõ là khoảng cách giữa hai lứa thu liên tiếp, lặp lại, không phải tổng thời gian mùa thu. Báo cáo mục 4 và `05` (X2) ghi rõ. Dữ liệu tổ chức để gỡ dễ: mỗi cây một file, nguồn của rau dền (`kndn-rau-den`, `ufifas-hs1407-rau-den`) và húng quế (`hcmuaf-hung-que`, `umn-hung-que`, `rhs-hung-que`, `psu-hung-que`) chỉ do cây đó dùng. |
| 2 | Rau dền phương án A: 2 giai đoạn từ S1 Đà Nẵng, giai đoạn hái tỉa từ S2 UF/IFAS. S1 là bài đăng lại (nguồn tin gốc Trung tâm Khuyến nông Quảng Nam). Liều phân S1 chỉ dùng phần chữ | Giai đoạn `gieo-uom` (RD-08) và `cay-den-lua-dau` (RD-10) từ `kndn-rau-den`; `thu-hoach-hai-tia` (RD-23) từ `ufifas-hs1407-rau-den`. Bước `stages[thu-hoach-hai-tia].steps[1]` (nguồn S1) nói ngoài ruộng thường nhổ cả cây, ít khi hái tỉa. Báo cáo mục 1 (ghi chú nguồn), mục 4 ghi việc ghép nguồn và bài đăng lại. `fertilizer` chỉ có chữ |
| 3 | Ớt: không `sunHours`, không `water.frequency`, không con số 12-17 ngày (OT-20), `harvest` lưu cả 2 giá trị (tính từ trồng, không cộng tuổi cây con), không giai đoạn thu hoạch riêng, không số liệu theo ha | Đúng như vậy. Riêng `harvest`: xem cảnh báo 1 |
| 4 | Húng quế: bỏ con số tưới UMN 7-10 ngày và Illinois ít nhất 1 lần/tuần; giai đoạn ươm chỉ dùng S1; `daysToHarvest` tính từ trồng | Không có `water.frequency`. Nguồn Illinois (S7, S9) không dùng. `stages[uom-cay-con]` = 15-20 ngày (HQ-08, S1). Mâu thuẫn với S3 (6-8 tuần, ươm trong nhà) ghi ở báo cáo mục 2 phần ghi nhận thêm. `daysToHarvest` = 30 ngày từ trồng (HQ-09) |
| 5 | 1 tuần = 7 ngày là đổi đơn vị thuần tuý | Dữ liệu không cần dùng phép đổi này: mọi số theo tuần lưu trực tiếp bằng đơn vị `week` (có sẵn trong bảng T3a). Ghi trong báo cáo mục 8 |
| 6 | Ghi chú phát hành: mọi nguồn viết cho ruộng/luống/nhà màng, không phải chậu | Báo cáo mục 4, gạch đầu dòng đầu tiên |
| 7 | P4 bỏ qua, kiểm bằng mắt | Mục 6 dưới đây |

## 2. File đã thêm/sửa

| File | Thay đổi |
|---|---|
| `src/content/schema/plant.ts` | `StageGuideStep.why`, `successSign` và `WaterBlock.frequency` thành tuỳ chọn (FR-1, FR-2). Khi có mặt vẫn là `TextSchema`/`MeasureSchema` như cũ |
| `src/content/validate/relations.ts` | `collectBlocks`: chỉ đưa `frequency` vào danh sách Measure của khối `water` khi có mặt (FR-2) |
| `src/content/__fixtures__/fixtures.ts` | x26 (thiếu `water.frequency`) chuyển thành PASS P13. Thêm PASS P14 (bước không `why`/`successSign`). Thêm FAIL x29-x32 (`why`/`successSign` rỗng hoặc toàn khoảng trắng), x33 (`water.frequency` có mặt nhưng `values` rỗng), x34 (`water.frequency` sai nhóm đơn vị). Ngày P8, g11 theo "hôm nay" mới |
| `src/content/__fixtures__/validBundle.ts`, `tools/content/testing.ts`, `src/content/__fixtures__/whitelistFixtures.ts` | Ngày "hôm nay" của test 2026-12-16 (cảnh báo 2) |
| `src/content/schema/schema.test.ts` | Test mới cho trường tuỳ chọn; đổi tên test "bắt buộc" thành khối `water`/`light`/`harvestTime`/`overview`/`illustration` |
| `src/content/validate/validateContent.test.ts`, `src/domain/measure.test.ts` | Số fixture x = 35; dùng `water.frequency!` vì kiểu thành tuỳ chọn |
| `src/content/validate/whitelist.test.ts` | Thêm `khuyennong.danang.gov.vn` vào danh sách domain hợp lệ; `verifiedAt` riêng cho mục mới |
| `src/content/whitelist/source-whitelist.json` | Mục thứ 20 `khuyennong.danang.gov.vn` (tier 1, `scope: organization`, `organization` = Trung tâm Khuyến nông thành phố Đà Nẵng, `evidenceUrl` trang Cơ cấu tổ chức, `verifiedAt` 2026-12-16 theo `research/whitelist-khuyennong-danang.md`). `updatedAt` 2026-12-16 |
| `.gitignore` | Thêm `.cache/` |
| `src/content/data/sources.json` | 10 nguồn (2 rau dền, 4 húng quế, 4 ớt). `accessedAt` 2026-12-16 theo file chứng cứ. Nguồn `gov.vn` có thêm `agricultureUnit` |
| `src/content/data/plants/{rau-den,hung-que,ot}.json` | Dữ liệu 3 cây (mục 3) |
| `src/content/data/meta.json` | Không đổi (`contentVersion: 1`, FR-19) |
| `docs/content-sources.md` | Báo cáo S8, 9 mục theo 6.5 (mục 10 của 6.5 là mục 9 "Lưu ý về tần suất tưới tuỳ chọn"; mục "Nguồn theo cây" gộp phần trạng thái ở đầu file) |
| `tools/content/beta-checks.ts`, `tools/content/beta-checks.test.ts` | K1-K13 (hàm thuần + đọc dữ liệu thật), mỗi kiểm có ca âm |
| `tools/content/process-checks.ts`, `tools/content/process-checks.test.ts` | P1-P4 (hàm lõi có test, phần chạy lệnh) |
| `tools/content/real-content.test.ts` | Thay test "dữ liệu khởi đầu rỗng" bằng test K1 (FR-26); thay test "plants chỉ có .gitkeep" bằng test danh sách file theo 12 slug ứng viên và không file nào chứa `cay-mau-kiem-thu` (FR-27) |
| `package.json` | Lệnh `content:blocks` (P1), `content:trace` (P2), `content:evidence` (P3), `content:overlap` (P4) |
| `src/content/README.md` | Trường tuỳ chọn và hệ quả T4/T5/T6, bộ kiểm K1-K13, lệnh P1-P4, whitelist 20 mục, quy tắc viết lại (FR-28) |
| `docs/pipeline/t3b-noi-dung-thu-vien/05-xac-nhan-nguoi-dung.md` | Biên bản chờ người dùng xác nhận (AC-T3b-11) |

## 3. Dữ liệu 3 cây

Tổng số khối (`stats.blocks`): **70** (rau dền 21, húng quế 20, ớt 29). Lệnh `npm run content:blocks` in danh sách đánh số.

| Cây | Nhóm | Cách trồng | Giai đoạn (thời lượng) | `daysToHarvest` | Độ khó |
|---|---|---|---|---|---|
| Rau dền `rau-den` | leafy | `gieo-uom-roi-cay` → `gieo-uom` | `gieo-uom` 25-30 ngày; `cay-den-lua-dau` 25-30 ngày; `thu-hoach-hai-tia` 2 tuần (chu kỳ lặp) | 25-30 ngày từ cấy | 1 |
| Húng quế `hung-que` | herb | `gieo-uom-roi-trong` → `uom-cay-con` | `uom-cay-con` 15-20 ngày; `trong-den-lua-dau` 30 ngày; `thu-hoach-nhieu-dot` 10-15 ngày (chu kỳ lặp) | 30 ngày từ trồng | 1 |
| Ớt `ot` | fruiting | `gieo-uom-roi-trong` → `gieo-uom` | `gieo-uom` 30-35 / 32-35 ngày (mâu thuẫn); `trong-hoi-xanh` 5-7 ngày; `phat-trien-den-ra-hoa` 33-40 ngày (trừ mốc P-02); `ra-hoa-den-lua-dau` 45-60 ngày (trừ mốc P-03) | 90-100 ngày từ trồng (+ figure 60-90 ngày khi điều kiện tốt) | 2 |

Các lựa chọn khác:
- Mỗi cây chỉ khai báo một cách trồng (gieo ươm rồi cấy/trồng) để cách trồng trỏ tới giai đoạn bắt đầu đúng nghĩa (gợi ý của các file chứng cứ).
- `sources` của khối giai đoạn chỉ gồm nguồn của tên, mô tả, dấu hiệu hoàn thành, thời lượng và figure của giai đoạn. Nguồn của từng bước nằm ở khối bước.
- Nguồn không dùng dù có trong file chứng cứ: húng quế S2 (KNQG Nghệ An, điểm gốc không rõ), S4 (CTAHR, giống cụ thể), S6 (UMD), S7, S9 (Illinois), S8 (UF/IFAS Pasco). Dữ liệu đủ điều kiện mà không cần, và bớt nguồn giúp bước V nhẹ hơn.
- Con số bị bỏ vì bảng đơn vị chưa có đơn vị phù hợp: pH (rau dền, húng quế, ớt), phần trăm (độ chín 70% của ớt, tỉ lệ giá thể), giờ/phút (ngâm hạt ớt), kg/sào, kg/ha, °F. Không mở rộng schema ở task này (G4 cho phép nhưng không cần cho điều kiện bắt buộc).
- `why` chỉ có ở 1 bước (húng quế ngắt hoa, HQ-35), `successSign` ở 2 bước (húng quế HQ-08, HQ-32). Các bước khác không có vì nguồn không nói.
- Ảnh: chỉ `illustration` dạng `icon`, `license: self-made`, `ref` = slug. Không có ảnh bước.
- Độ khó: dùng nguyên bộ tiêu chí đề xuất FR-22, không đổi ngưỡng.

### Key đóng băng sau khi merge (FR-20, K12)

Các key dưới đây sẽ được lưu trong dữ liệu người dùng. Sau khi merge, **không đổi tên, không xoá** nếu chưa có migration.

| Cây (`slug`) | `plantingMethod.key` | `stage.key` | `task.id` |
|---|---|---|---|
| `rau-den` | `gieo-uom-roi-cay` | `gieo-uom`, `cay-den-lua-dau`, `thu-hoach-hai-tia` | (không có) |
| `hung-que` | `gieo-uom-roi-trong` | `uom-cay-con`, `trong-den-lua-dau`, `thu-hoach-nhieu-dot` | (không có) |
| `ot` | `gieo-uom-roi-trong` | `gieo-uom`, `trong-hoi-xanh`, `phat-trien-den-ra-hoa`, `ra-hoa-den-lua-dau` | (không có) |

`source.id`: `kndn-rau-den`, `ufifas-hs1407-rau-den`, `hcmuaf-hung-que`, `umn-hung-que`, `rhs-hung-que`, `psu-hung-que`, `vaas-so-tay-ot-cay`, `knqg-gieo-uom-ot-cay`, `favri-ot-high-fly`, `rhs-ot`.

## 4. Bộ kiểm

| Mã | Nơi | Ghi chú |
|---|---|---|
| K1-K13 | `tools/content/beta-checks.ts`, test `tools/content/beta-checks.test.ts` (chạy trong `npm test`) | Test dữ liệu thật: `runAllChecks` không có vấn đề. Mỗi K có ít nhất một ca âm (dữ liệu thật được sao chép rồi sửa cho vi phạm, hoặc báo cáo bị sửa). K1 còn kiểm báo cáo không có cụm `bản beta, M cây` với M khác N |
| P1 | `npm run content:blocks` | In tổng số khối và so với `stats.blocks`; thoát 1 nếu lệch |
| P2 | `npm run content:trace` | Đọc hai bảng ở mục 7 của file này (`Bảng truy vết khối`: cột 1-2 là `slug`, đường dẫn khối; `Bảng truy vết giá trị số`: cột 1-4 là `slug`, khối, trường, chỉ số value). Báo cả dòng thiếu và dòng thừa |
| P3 | `npm run content:evidence` | URL của nguồn phải xuất hiện nguyên văn trong `research/<slug>.md` của mọi cây dùng nó |
| P4 | `npm run content:overlap` | Chuẩn hoá chữ thường, tách từ theo chữ/số Unicode, so cửa sổ 15 từ. Không có `.txt` trong `.cache/t3b-sources` thì in cảnh báo bỏ qua, thoát 0 |

Quy ước của K9 (số trong văn bản): số dạng `12`, `2,5` (phẩy thập phân); dấu chấm giữa chữ số coi là ngăn nghìn. Trường văn bản theo FR-17 cộng `aliases`. Trường cấp cây (`name`, `aliases`, `illustration.alt`) không thuộc khối nào nên không được có chữ số. Văn bản dùng số dạng `25 đến 30` (không dùng dấu gạch) để dễ đọc.

## 5. Lệnh đã chạy

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Đạt, 0 cảnh báo |
| `npm run typecheck` | Đạt |
| `npm test` | Đạt: 26 file, 624 test |
| `npm run validate:content` | `[nội dung] Hợp lệ: 3 cây, 10 nguồn, 70 khối có nguồn, contentVersion 1` |
| `npm run build` | Đạt (plugin validate in cùng dòng thống kê) |
| `npm run test:e2e` | Đạt: 102 passed, 18 skipped (các test skip có sẵn từ trước, không liên quan T3b) |
| `npx prettier --check .` | Đạt |
| `npm run content:blocks` (P1) | `Tổng số khối: 70 (stats.blocks của validate: 70)` |
| `npm run content:trace` (P2) | `P2 độ phủ truy vết: đạt` (93 dòng khối-nguồn phủ 70 khối, 42 dòng value) |
| `npm run content:evidence` (P3) | `P3 độ phủ chứng cứ: đạt` |
| `npm run content:overlap` (P4) | `P4 kiểm trùng 15 từ: bỏ qua vì không có văn bản trang trong .cache/t3b-sources`, thoát 0 |
| `git ls-files .cache` | Rỗng (không file nào trong `.cache/` được commit) |

## 6. Kiểm trùng chữ và văn phong

- **P4: bỏ qua vì không có `.cache`.** Bước R không tải được văn bản trang (proxy chặn `curl`, HTTP 403), `.cache/t3b-sources/` rỗng.
- **Đọc đối chiếu bằng mắt:** đã đọc từng trường văn bản của 3 file cây và so với cột "Diễn giải" (và các cụm ngắn WebFetch trả về) của mã mục tương ứng trong `research/<slug>.md`. Mọi câu được viết lại bằng câu ngắn tiếng Việt, không chép lại câu nào của diễn giải hay của cụm tiếng Việt trong ngoặc kép ở file chứng cứ (vd câu "Sau trồng khoảng 1 tháng, húng quế đã có thể thu hoạch được" được viết thành "Khoảng 30 ngày sau khi trồng cây con thì bắt đầu thu được"). Hạn chế: chỉ đối chiếu được với diễn giải và cụm ngắn trong file chứng cứ, không đối chiếu được với văn bản trang gốc đầy đủ.
- K8 (không ngoặc kép), K7 (`whatToDo` <= 3 câu), K9 (số có Measure cùng khối) đều đạt trên dữ liệu thật.

## 7. Bảng truy vết

### Bảng truy vết khối

Mỗi dòng là một cặp (khối, nguồn). Mã mục là mã trong `research/<slug>.md`. Vị trí lấy từ cột vị trí của file chứng cứ.

| Cây | Khối | Id nguồn | URL | Mã mục chứng cứ | Vị trí trên trang |
|---|---|---|---|---|---|
| `rau-den` | `overview` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-01, RD-02, RD-03 | Đoạn mở đầu; mục 1. Thời vụ trồng; mục 2. Giống |
| `rau-den` | `light` | `ufifas-hs1407-rau-den` | https://ask.ifas.ufl.edu/publication/HS1407/pdf | RD-18 | Mục Growing Conditions |
| `rau-den` | `water` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-13 | Mục 5. Chăm sóc |
| `rau-den` | `water` | `ufifas-hs1407-rau-den` | https://ask.ifas.ufl.edu/publication/HS1407/pdf | RD-19 | Mục Growing Conditions |
| `rau-den` | `soil` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-07 | Mục 3. Chuẩn bị đất |
| `rau-den` | `soil` | `ufifas-hs1407-rau-den` | https://ask.ifas.ufl.edu/publication/HS1407/pdf | RD-25 | Mục Growing Conditions |
| `rau-den` | `fertilizer` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-15 | Mục 4. Phân bón (chỉ dùng phần chữ) |
| `rau-den` | `harvestTime` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-10 | Mục 7. Thu hoạch (và đoạn mở đầu) |
| `rau-den` | `supplies` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-06 (bỏ số), RD-17 | Mục 2. Giống; mục 4. Phân bón; mục 5. Chăm sóc |
| `rau-den` | `plantingMethods[gieo-uom-roi-cay]` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-04, RD-08 | Mục 2. Giống |
| `rau-den` | `stages[gieo-uom]` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-08, RD-04 | Mục 2. Giống (và đoạn mở đầu) |
| `rau-den` | `stages[gieo-uom].steps[0]` | `ufifas-hs1407-rau-den` | https://ask.ifas.ufl.edu/publication/HS1407/pdf | RD-21 (gieo nông), RD-20 | Mục Propagation |
| `rau-den` | `stages[gieo-uom].steps[1]` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-09 | Mục 5. Chăm sóc |
| `rau-den` | `stages[gieo-uom].steps[2]` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-04 | Mục 2. Giống |
| `rau-den` | `stages[cay-den-lua-dau]` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-10 | Mục 7. Thu hoạch (và đoạn mở đầu) |
| `rau-den` | `stages[cay-den-lua-dau].commonMistakes` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-16 | Mục 6. Phòng trừ sâu bệnh |
| `rau-den` | `stages[cay-den-lua-dau].steps[0]` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-04, RD-07, RD-15 | Mục 2. Giống; mục 3. Chuẩn bị đất; mục 4. Phân bón |
| `rau-den` | `stages[cay-den-lua-dau].steps[1]` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-13 | Mục 5. Chăm sóc |
| `rau-den` | `stages[cay-den-lua-dau].steps[2]` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-14 | Mục 5. Chăm sóc |
| `rau-den` | `stages[thu-hoach-hai-tia]` | `ufifas-hs1407-rau-den` | https://ask.ifas.ufl.edu/publication/HS1407/pdf | RD-23 | Mục Harvest and Storage |
| `rau-den` | `stages[thu-hoach-hai-tia].commonMistakes` | `ufifas-hs1407-rau-den` | https://ask.ifas.ufl.edu/publication/HS1407/pdf | RD-24 | Mục Harvest and Storage |
| `rau-den` | `stages[thu-hoach-hai-tia].steps[0]` | `ufifas-hs1407-rau-den` | https://ask.ifas.ufl.edu/publication/HS1407/pdf | RD-23 | Mục Harvest and Storage |
| `rau-den` | `stages[thu-hoach-hai-tia].steps[1]` | `kndn-rau-den` | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | RD-12 | Mục 7. Thu hoạch |
| `hung-que` | `overview` | `hcmuaf-hung-que` | https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html | HQ-01, HQ-02 | Mục 1. Đặc tính thực vật; mục 2.1. Làm đất |
| `hung-que` | `light` | `umn-hung-que` | https://extension.umn.edu/vegetables/growing-basil | HQ-16 | Đoạn mở đầu (trước Soil pH and fertility) |
| `hung-que` | `light` | `rhs-hung-que` | https://www.rhs.org.uk/herbs/basil/grow-your-own | HQ-18 | Getting Started / Planting (chú thích ảnh) |
| `hung-que` | `water` | `umn-hung-que` | https://extension.umn.edu/vegetables/growing-basil | HQ-21 | How to keep your basil healthy and productive > Watering |
| `hung-que` | `water` | `rhs-hung-que` | https://www.rhs.org.uk/herbs/basil/grow-your-own | HQ-22 | Plant Care > Watering |
| `hung-que` | `soil` | `hcmuaf-hung-que` | https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html | HQ-03 | Mục 2.1. Làm đất |
| `hung-que` | `fertilizer` | `rhs-hung-que` | https://www.rhs.org.uk/herbs/basil/grow-your-own | HQ-41 | Plant Care > Feeding |
| `hung-que` | `fertilizer` | `umn-hung-que` | https://extension.umn.edu/vegetables/growing-basil | HQ-40 | Soil pH and fertility > Soil testing and fertilizer |
| `hung-que` | `harvestTime` | `hcmuaf-hung-que` | https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html | HQ-09 | Mục 2.2b. Cách gieo mạ để cấy |
| `hung-que` | `supplies` | `hcmuaf-hung-que` | https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html | HQ-07 | Mục 2.2b. Cách gieo mạ để cấy |
| `hung-que` | `supplies` | `rhs-hung-que` | https://www.rhs.org.uk/herbs/basil/grow-your-own | HQ-26, HQ-41 | Planting; Plant Care > Feeding |
| `hung-que` | `supplies` | `umn-hung-que` | https://extension.umn.edu/vegetables/growing-basil | HQ-40 | Soil pH and fertility > Soil testing and fertilizer |
| `hung-que` | `plantingMethods[gieo-uom-roi-trong]` | `hcmuaf-hung-que` | https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html | HQ-07, HQ-08 | Mục 2.2b. Cách gieo mạ để cấy |
| `hung-que` | `stages[uom-cay-con]` | `hcmuaf-hung-que` | https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html | HQ-08 | Mục 2.2b. Cách gieo mạ để cấy |
| `hung-que` | `stages[uom-cay-con].commonMistakes` | `rhs-hung-que` | https://www.rhs.org.uk/herbs/basil/grow-your-own | HQ-38 | Problem Solving > Common Problems; Sowing |
| `hung-que` | `stages[uom-cay-con].steps[0]` | `hcmuaf-hung-que` | https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html | HQ-07 | Mục 2.2b. Cách gieo mạ để cấy |
| `hung-que` | `stages[uom-cay-con].steps[1]` | `hcmuaf-hung-que` | https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html | HQ-08 | Mục 2.2b. Cách gieo mạ để cấy |
| `hung-que` | `stages[trong-den-lua-dau]` | `hcmuaf-hung-que` | https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html | HQ-09 | Mục 2.2b. Cách gieo mạ để cấy |
| `hung-que` | `stages[trong-den-lua-dau].commonMistakes` | `rhs-hung-que` | https://www.rhs.org.uk/herbs/basil/grow-your-own | HQ-37, HQ-22 | Plant Care > Watering |
| `hung-que` | `stages[trong-den-lua-dau].steps[0]` | `rhs-hung-que` | https://www.rhs.org.uk/herbs/basil/grow-your-own | HQ-26, HQ-22 | Planting; Plant Care > Watering |
| `hung-que` | `stages[trong-den-lua-dau].steps[1]` | `psu-hung-que` | https://extension.psu.edu/basil-a-summer-favorite | HQ-30 | Trang không có tiêu đề mục rõ (theo WebFetch) |
| `hung-que` | `stages[trong-den-lua-dau].steps[2]` | `rhs-hung-que` | https://www.rhs.org.uk/herbs/basil/grow-your-own | HQ-36 | Plant Care > Removing flowers |
| `hung-que` | `stages[trong-den-lua-dau].steps[2]` | `umn-hung-que` | https://extension.umn.edu/vegetables/growing-basil | HQ-35 (why) | How to keep your basil healthy and productive > Pruning |
| `hung-que` | `stages[thu-hoach-nhieu-dot]` | `hcmuaf-hung-que` | https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html | HQ-10 | Mục 2.2b. Cách gieo mạ để cấy |
| `hung-que` | `stages[thu-hoach-nhieu-dot].steps[0]` | `umn-hung-que` | https://extension.umn.edu/vegetables/growing-basil | HQ-32 | Harvesting |
| `hung-que` | `stages[thu-hoach-nhieu-dot].steps[1]` | `hcmuaf-hung-que` | https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html | HQ-10 | Mục 2.2b. Cách gieo mạ để cấy |
| `ot` | `overview` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-01, OT-03 | Phần I, giới thiệu chung, tr. 7-10 |
| `ot` | `light` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-04, OT-59 | Mục III.2 (ánh sáng), tr. 17 |
| `ot` | `light` | `rhs-ot` | https://www.rhs.org.uk/vegetables/chilli-pepper/grow-your-own | OT-06 | Getting Started; Planting |
| `ot` | `water` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-08, OT-09 | Mục III.3, tr. 18; phần kỹ thuật, tr. 30 |
| `ot` | `water` | `rhs-ot` | https://www.rhs.org.uk/vegetables/chilli-pepper/grow-your-own | OT-13 | Plant Care > Watering |
| `ot` | `soil` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-14 (bỏ pH), OT-15 | Mục III, tr. 18; phần kỹ thuật, tr. 27-29 |
| `ot` | `fertilizer` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-19, OT-20, OT-23 | Phần kỹ thuật, tr. 29-30; tr. 72 |
| `ot` | `fertilizer` | `rhs-ot` | https://www.rhs.org.uk/vegetables/chilli-pepper/grow-your-own | OT-22 | Plant Care > Feeding |
| `ot` | `harvestTime` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-36, OT-37 | Mục II.7, tr. 16; mục III.1, tr. 17 |
| `ot` | `supplies` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-41, OT-16, OT-53 | Phần II mục 3, tr. 22-26; tr. 31 |
| `ot` | `supplies` | `favri-ot-high-fly` | https://kopia.favri.org.vn/index.php/9-quy-trinh-k-thu-t/1-quy-trinh-san-xuat-ot-highfly-an-toan-theo-vietgap | OT-53 | Mục chăm sóc |
| `ot` | `supplies` | `rhs-ot` | https://www.rhs.org.uk/vegetables/chilli-pepper/grow-your-own | OT-18, OT-22 | Planting; Plant Care > Feeding |
| `ot` | `plantingMethods[gieo-uom-roi-trong]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-41 | Phần II mục 3 (gieo ươm), tr. 22-26 |
| `ot` | `plantingMethods[gieo-uom-roi-trong]` | `favri-ot-high-fly` | https://kopia.favri.org.vn/index.php/9-quy-trinh-k-thu-t/1-quy-trinh-san-xuat-ot-highfly-an-toan-theo-vietgap | OT-42 | Mục gieo ươm |
| `ot` | `stages[gieo-uom]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-28, OT-41 | Phần II mục 3.2, tr. 26 |
| `ot` | `stages[gieo-uom]` | `favri-ot-high-fly` | https://kopia.favri.org.vn/index.php/9-quy-trinh-k-thu-t/1-quy-trinh-san-xuat-ot-highfly-an-toan-theo-vietgap | OT-30 | Mục gieo ươm |
| `ot` | `stages[gieo-uom]` | `knqg-gieo-uom-ot-cay` | https://khuyennongvn.gov.vn/khoa-hoc-cong-nghe/khcn-trong-nuoc/quy-trinh-ky-thuat-gieo-uom-cay-ot-cay-va-ca-tim-trong-nha-mang-18971.html | OT-29 | Mục 7 |
| `ot` | `stages[gieo-uom].commonMistakes` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-23 | Vườn ươm, tr. 26 |
| `ot` | `stages[gieo-uom].steps[0]` | `knqg-gieo-uom-ot-cay` | https://khuyennongvn.gov.vn/khoa-hoc-cong-nghe/khcn-trong-nuoc/quy-trinh-ky-thuat-gieo-uom-cay-ot-cay-va-ca-tim-trong-nha-mang-18971.html | OT-44 (bỏ số giờ ngâm) | Mục 3 |
| `ot` | `stages[gieo-uom].steps[1]` | `knqg-gieo-uom-ot-cay` | https://khuyennongvn.gov.vn/khoa-hoc-cong-nghe/khcn-trong-nuoc/quy-trinh-ky-thuat-gieo-uom-cay-ot-cay-va-ca-tim-trong-nha-mang-18971.html | OT-46 | Mục 3, 4 |
| `ot` | `stages[gieo-uom].steps[2]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-45 | Vườn ươm, tr. 22-25 |
| `ot` | `stages[gieo-uom].steps[2]` | `favri-ot-high-fly` | https://kopia.favri.org.vn/index.php/9-quy-trinh-k-thu-t/1-quy-trinh-san-xuat-ot-highfly-an-toan-theo-vietgap | OT-26 | Mục gieo ươm |
| `ot` | `stages[gieo-uom].steps[3]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-10 | Vườn ươm, tr. 26 |
| `ot` | `stages[gieo-uom].steps[4]` | `knqg-gieo-uom-ot-cay` | https://khuyennongvn.gov.vn/khoa-hoc-cong-nghe/khcn-trong-nuoc/quy-trinh-ky-thuat-gieo-uom-cay-ot-cay-va-ca-tim-trong-nha-mang-18971.html | OT-49 | Mục 7 |
| `ot` | `stages[trong-hoi-xanh]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-32 | Mục II.7, tr. 16 |
| `ot` | `stages[trong-hoi-xanh].steps[0]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-50 | Mục II.6, tr. 30 |
| `ot` | `stages[trong-hoi-xanh].steps[1]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-50 | Mục II.6, tr. 30 |
| `ot` | `stages[trong-hoi-xanh].steps[1]` | `favri-ot-high-fly` | https://kopia.favri.org.vn/index.php/9-quy-trinh-k-thu-t/1-quy-trinh-san-xuat-ot-highfly-an-toan-theo-vietgap | OT-12 | Mục tưới nước |
| `ot` | `stages[trong-hoi-xanh].steps[2]` | `rhs-ot` | https://www.rhs.org.uk/vegetables/chilli-pepper/grow-your-own | OT-18 | Planting (To grow in containers) |
| `ot` | `stages[phat-trien-den-ra-hoa]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-32, OT-33, OT-34 | Mục II.7, tr. 16 |
| `ot` | `stages[phat-trien-den-ra-hoa].steps[0]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-20 | Phần kỹ thuật, tr. 29-30 |
| `ot` | `stages[phat-trien-den-ra-hoa].steps[1]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-52 | Phần kỹ thuật, tr. 30-31 |
| `ot` | `stages[phat-trien-den-ra-hoa].steps[1]` | `favri-ot-high-fly` | https://kopia.favri.org.vn/index.php/9-quy-trinh-k-thu-t/1-quy-trinh-san-xuat-ot-highfly-an-toan-theo-vietgap | OT-52 | Mục chăm sóc |
| `ot` | `stages[phat-trien-den-ra-hoa].steps[2]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-53 | Phần kỹ thuật, tr. 31 |
| `ot` | `stages[phat-trien-den-ra-hoa].steps[2]` | `favri-ot-high-fly` | https://kopia.favri.org.vn/index.php/9-quy-trinh-k-thu-t/1-quy-trinh-san-xuat-ot-highfly-an-toan-theo-vietgap | OT-53 | Mục chăm sóc |
| `ot` | `stages[phat-trien-den-ra-hoa].steps[3]` | `favri-ot-high-fly` | https://kopia.favri.org.vn/index.php/9-quy-trinh-k-thu-t/1-quy-trinh-san-xuat-ot-highfly-an-toan-theo-vietgap | OT-54 | Mục chăm sóc |
| `ot` | `stages[ra-hoa-den-lua-dau]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-34, OT-36 | Mục II.7, tr. 16 |
| `ot` | `stages[ra-hoa-den-lua-dau].commonMistakes` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-58, OT-23 | tr. 18, 30; tr. 72 |
| `ot` | `stages[ra-hoa-den-lua-dau].steps[0]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-09 | Phần kỹ thuật, tr. 30 |
| `ot` | `stages[ra-hoa-den-lua-dau].steps[0]` | `favri-ot-high-fly` | https://kopia.favri.org.vn/index.php/9-quy-trinh-k-thu-t/1-quy-trinh-san-xuat-ot-highfly-an-toan-theo-vietgap | OT-12 | Mục tưới nước |
| `ot` | `stages[ra-hoa-den-lua-dau].steps[1]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-20 | Phần kỹ thuật, tr. 29-30 |
| `ot` | `stages[ra-hoa-den-lua-dau].steps[1]` | `rhs-ot` | https://www.rhs.org.uk/vegetables/chilli-pepper/grow-your-own | OT-22 | Plant Care > Feeding |
| `ot` | `stages[ra-hoa-den-lua-dau].steps[2]` | `vaas-so-tay-ot-cay` | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | OT-55 (bỏ số 70%) | tr. 74 |
| `ot` | `stages[ra-hoa-den-lua-dau].steps[2]` | `favri-ot-high-fly` | https://kopia.favri.org.vn/index.php/9-quy-trinh-k-thu-t/1-quy-trinh-san-xuat-ot-highfly-an-toan-theo-vietgap | OT-56 | Mục thu hoạch |

### Bảng truy vết giá trị số

Mỗi value của mỗi Measure/figure một dòng. Chỉ số value bắt đầu từ 0.

| Cây | Khối | Trường | Value | Con số gốc + đơn vị gốc | Giá trị lưu | Phép tính | Nguồn của value | Mã mục |
|---|---|---|---|---|---|---|---|---|
| `rau-den` | `water` | `figures[0].measure` | 0 | 2 lần/ngày | 2-2 times-per-day | lấy trực tiếp | kndn-rau-den | RD-13 |
| `rau-den` | `harvestTime` | `daysToHarvest` | 0 | 25-30 ngày, từ cấy | 25-30 day | lấy trực tiếp | kndn-rau-den | RD-10 |
| `rau-den` | `stages[gieo-uom]` | `duration` | 0 | 25-30 ngày, từ gieo đến nhổ cấy | 25-30 day | lấy trực tiếp (điểm gốc = đầu giai đoạn) | kndn-rau-den | RD-08 |
| `rau-den` | `stages[gieo-uom].steps[0]` | `figures[0].measure` | 0 | khoảng 1 tuần (approximately one week), từ gieo | 1-1 week | lấy trực tiếp, lưu đơn vị week | ufifas-hs1407-rau-den | RD-20 |
| `rau-den` | `stages[gieo-uom].steps[2]` | `figures[0].measure` | 0 | cao 10-15 cm | 10-15 cm | lấy trực tiếp | kndn-rau-den | RD-04 |
| `rau-den` | `stages[cay-den-lua-dau]` | `duration` | 0 | 25-30 ngày, từ cấy đến thu hoạch | 25-30 day | lấy trực tiếp (điểm gốc = đầu giai đoạn) | kndn-rau-den | RD-10 |
| `rau-den` | `stages[cay-den-lua-dau].steps[1]` | `figures[0].measure` | 0 | 2 lần/ngày | 2-2 times-per-day | lấy trực tiếp | kndn-rau-den | RD-13 |
| `rau-den` | `stages[thu-hoach-hai-tia]` | `duration` | 0 | khoảng 2 tuần, từ lần thu trước (khoảng cách giữa hai lứa) | 2-2 week | lấy trực tiếp, lưu đơn vị week; ý nghĩa chu kỳ lặp (quyết định 1 của orchestrator) | ufifas-hs1407-rau-den | RD-23 |
| `rau-den` | `stages[thu-hoach-hai-tia].steps[0]` | `figures[0].measure` | 0 | khoảng 2 tuần | 2-2 week | lấy trực tiếp, lưu đơn vị week | ufifas-hs1407-rau-den | RD-23 |
| `hung-que` | `light` | `sunHours` | 0 | at least six to eight hours of bright light per day | 6-8 hours-per-day | lấy trực tiếp | umn-hung-que | HQ-16 |
| `hung-que` | `fertilizer` | `figures[0].measure` | 0 | every three to four weeks (chậu ngoài trời) | 3-4 week | lấy trực tiếp, lưu đơn vị week | umn-hung-que | HQ-40 |
| `hung-que` | `harvestTime` | `daysToHarvest` | 0 | khoảng 1 tháng, từ trồng | 30-30 day | PT-1: 1 tháng × 30 = 30 ngày (đổi đơn vị, quyết định 2) | hcmuaf-hung-que | HQ-09 |
| `hung-que` | `stages[uom-cay-con]` | `duration` | 0 | 15-20 ngày, từ gieo đến đem trồng | 15-20 day | lấy trực tiếp (điểm gốc = đầu giai đoạn) | hcmuaf-hung-que | HQ-08 |
| `hung-que` | `stages[uom-cay-con].steps[1]` | `figures[0].measure` | 0 | cao 10-12 cm | 10-12 cm | lấy trực tiếp | hcmuaf-hung-que | HQ-08 |
| `hung-que` | `stages[uom-cay-con].steps[1]` | `figures[1].measure` | 0 | 5-6 lá thật | 5-6 count | lấy trực tiếp, đơn vị count | hcmuaf-hung-que | HQ-08 |
| `hung-que` | `stages[trong-den-lua-dau]` | `duration` | 0 | khoảng 1 tháng, từ trồng đến thu | 30-30 day | PT-1: 1 tháng × 30 = 30 ngày (đổi đơn vị) | hcmuaf-hung-que | HQ-09 |
| `hung-que` | `stages[trong-den-lua-dau].steps[0]` | `figures[0].measure` | 0 | at least 20cm (8in) wide and deep | 20-20 cm | lấy trực tiếp, dùng số cm nguồn ghi | rhs-hung-que | HQ-26 |
| `hung-que` | `stages[trong-den-lua-dau].steps[1]` | `figures[0].measure` | 0 | first six leaves | 6-6 count | lấy trực tiếp, đơn vị count | psu-hung-que | HQ-30 |
| `hung-que` | `stages[trong-den-lua-dau].steps[1]` | `figures[1].measure` | 0 | nhánh có 6-8 lá | 6-8 count | lấy trực tiếp, đơn vị count | psu-hung-que | HQ-30 |
| `hung-que` | `stages[thu-hoach-nhieu-dot]` | `duration` | 0 | 10-15 ngày giữa các đợt thu | 10-15 day | lấy trực tiếp; ý nghĩa chu kỳ lặp (quyết định 1 của orchestrator) | hcmuaf-hung-que | HQ-10 |
| `hung-que` | `stages[thu-hoach-nhieu-dot].steps[0]` | `figures[0].measure` | 0 | khoảng 1 tuần sau khi cắt | 1-1 week | lấy trực tiếp, lưu đơn vị week | umn-hung-que | HQ-32 |
| `ot` | `overview` | `figures[0].measure` | 0 | 50-150 cm | 50-150 cm | lấy trực tiếp | vaas-so-tay-ot-cay | OT-03 |
| `ot` | `fertilizer` | `figures[0].measure` | 0 | 5-10 ngày trước trồng | 5-10 day | lấy trực tiếp | vaas-so-tay-ot-cay | OT-19 |
| `ot` | `fertilizer` | `figures[1].measure` | 0 | 7-10 ngày sau hồi xanh | 7-10 day | lấy trực tiếp | vaas-so-tay-ot-cay | OT-20 |
| `ot` | `fertilizer` | `figures[2].measure` | 0 | weekly (mỗi tuần một lần), từ khi ra hoa | 1-1 times-per-week | lấy trực tiếp, đơn vị times-per-week (không đổi sang ngày) | rhs-ot | OT-22 |
| `ot` | `harvestTime` | `daysToHarvest` | 0 | 90-100 ngày sau trồng (tr. 16) | 90-100 day | lấy trực tiếp | vaas-so-tay-ot-cay | OT-36 |
| `ot` | `harvestTime` | `figures[0].measure` | 0 | 60-90 ngày sau trồng khi nhiệt độ thích hợp, chăm sóc tốt (tr. 17) | 60-90 day | lấy trực tiếp; để ở figures vì cùng nguồn với daysToHarvest (MEASURE_SOURCE_REPEATED) | vaas-so-tay-ot-cay | OT-37 |
| `ot` | `stages[gieo-uom]` | `duration` | 0 | 30-35 ngày sau gieo (VAAS tr. 26; FAVRI) | 30-35 day | lấy trực tiếp (điểm gốc = đầu giai đoạn) | vaas-so-tay-ot-cay, favri-ot-high-fly | OT-28, OT-30 |
| `ot` | `stages[gieo-uom]` | `duration` | 1 | 32-35 ngày sau gieo (nhà màng) | 32-35 day | lấy trực tiếp (điểm gốc = đầu giai đoạn) | knqg-gieo-uom-ot-cay | OT-29 |
| `ot` | `stages[gieo-uom]` | `figures[0].measure` | 0 | 5-6 lá thật | 5-6 count | lấy trực tiếp, đơn vị count | vaas-so-tay-ot-cay, favri-ot-high-fly | OT-28, OT-30 |
| `ot` | `stages[gieo-uom].steps[1]` | `figures[0].measure` | 0 | 1 hạt/lỗ | 1-1 count | lấy trực tiếp, đơn vị count | knqg-gieo-uom-ot-cay | OT-46 |
| `ot` | `stages[gieo-uom].steps[2]` | `figures[0].measure` | 0 | cách đất 10 cm | 10-10 cm | lấy trực tiếp | vaas-so-tay-ot-cay, favri-ot-high-fly | OT-45, OT-26 |
| `ot` | `stages[gieo-uom].steps[3]` | `figures[0].measure` | 0 | 5-6 ngày đầu sau gieo | 5-6 day | lấy trực tiếp | vaas-so-tay-ot-cay | OT-10 |
| `ot` | `stages[gieo-uom].steps[3]` | `figures[1].measure` | 0 | 1-2 lần/ngày | 1-2 times-per-day | lấy trực tiếp | vaas-so-tay-ot-cay | OT-10 |
| `ot` | `stages[gieo-uom].steps[3]` | `figures[2].measure` | 0 | cách 2 ngày tưới một lần | 2-2 days-between | lấy trực tiếp, đơn vị days-between | vaas-so-tay-ot-cay | OT-10 |
| `ot` | `stages[gieo-uom].steps[4]` | `figures[0].measure` | 0 | 5-7 ngày trước xuất vườn | 5-7 day | lấy trực tiếp | knqg-gieo-uom-ot-cay | OT-49 |
| `ot` | `stages[trong-hoi-xanh]` | `duration` | 0 | 5-7 ngày sau trồng | 5-7 day | lấy trực tiếp (điểm gốc là lúc trồng = đầu giai đoạn) | vaas-so-tay-ot-cay | OT-32 |
| `ot` | `stages[trong-hoi-xanh].steps[2]` | `figures[0].measure` | 0 | 22cm (9in) pot | 22-22 cm | lấy trực tiếp, dùng số cm nguồn ghi | rhs-ot | OT-18 |
| `ot` | `stages[phat-trien-den-ra-hoa]` | `duration` | 0 | hồi xanh 5-7 ngày sau trồng; ra hoa 40-45 ngày sau trồng | 33-40 day | P-02, trừ mốc (quyết định 5): a1 = 5, a2 = 7 (OT-32); b1 = 40, b2 = 45 (OT-34); cùng nguồn vaas-so-tay-ot-cay, mục II.7 tr. 16; điểm gốc: từ trồng; điều kiện b1 = 40 > a2 = 7 thoả; kết quả [b1 − a2, b2 − a1] = [40 − 7, 45 − 5] = [33, 40] ngày | vaas-so-tay-ot-cay | OT-32, OT-34 |
| `ot` | `stages[phat-trien-den-ra-hoa].steps[0]` | `figures[0].measure` | 0 | 7-10 ngày sau hồi xanh | 7-10 day | lấy trực tiếp | vaas-so-tay-ot-cay | OT-20 |
| `ot` | `stages[ra-hoa-den-lua-dau]` | `duration` | 0 | ra hoa 40-45 ngày sau trồng; thu quả đợt 1 90-100 ngày sau trồng | 45-60 day | P-03, trừ mốc (quyết định 5): a1 = 40, a2 = 45 (OT-34); b1 = 90, b2 = 100 (OT-36); cùng nguồn vaas-so-tay-ot-cay, mục II.7 tr. 16; điểm gốc: từ trồng; điều kiện b1 = 90 > a2 = 45 thoả; kết quả [90 − 45, 100 − 40] = [45, 60] ngày | vaas-so-tay-ot-cay | OT-34, OT-36 |
| `ot` | `stages[ra-hoa-den-lua-dau].steps[1]` | `figures[0].measure` | 0 | weekly, từ khi ra hoa | 1-1 times-per-week | lấy trực tiếp, đơn vị times-per-week | rhs-ot | OT-22 |

## 8. Điểm cần review chú ý

1. Cảnh báo 1-4 ở mục 0 (lưu hai mốc thu hoạch của ớt, đổi ngày "hôm nay" của test, rau dền không có `water.frequency`, không có mẫu việc).
2. Rau dền `stages[gieo-uom].steps[0]` (gieo nông, nảy mầm sau khoảng 1 tuần) lấy từ UF/IFAS, bối cảnh gieo thẳng ngoài vườn, ghép vào giai đoạn gieo ươm của bài Đà Nẵng. Không có phép tính chéo nguồn; chỉ là bước hướng dẫn và một figure.
3. Hai phép trừ mốc của ớt (P-02, P-03) cùng nguồn VAAS, cùng mục II.7 tr. 16, cùng điểm gốc "từ trồng". Không dùng P-04 (mốc tr. 17 kèm điều kiện) để tránh trừ chéo hai mục khác nhau.
4. Ớt `stages[gieo-uom]`: value 0 gộp VAAS và FAVRI (cùng 30-35 ngày), value 1 là KNQG (32-35 ngày). Đây là mâu thuẫn duy nhất K6 phát hiện, có trong báo cáo mục 2.
5. Văn bản bước tưới ớt ở vườn ươm (`stages[gieo-uom].steps[3]`) có số lần tưới dưới dạng figure, không phải `water.frequency` và không phải mẫu việc, nên không sinh lịch tưới.
6. Văn bản khối tưới của rau dền ghi con số 2 lần mỗi ngày kèm câu "Tài liệu khuyến nông viết cho ruộng rau..." để người đọc biết bối cảnh.

## Vòng 2 (fix theo review vòng 1, commit e22fff5)

| # | Điểm review | Đã sửa |
|---|---|---|
| 1 | `docs/content-sources.md` mục 4: câu "chờ người dùng xác nhận" và việc gỡ cây | Thay bằng: người dùng đã xác nhận ngày 2026-12-16 được dùng khoảng cách giữa các lứa thu làm thời lượng giai đoạn thu hoạch, giai đoạn thu hoạch là chu kỳ lặp. Bỏ câu về việc gỡ cây / bản beta 1 cây |
| 2 | `05-xac-nhan-nguoi-dung.md` X2 và mục 3 | Bảng X2: "Người dùng đã xác nhận 2026-12-16 (thẻ quyết định trong thread)". Mục 3: X2 = chấp nhận, ngày 2026-12-16. Dòng trạng thái vẫn "Chờ xác nhận", ghi rõ còn chờ X1, X3 đến X6. X3 không đổi |
| 3 | `02-develop-log.md` mục 1, dòng 1 | Gọi là X2 (quyết định 1 của orchestrator, khác quyết định 1 ở mục 13 file phân tích), đã được người dùng xác nhận ngày 2026-12-16. Bỏ câu "Nếu người dùng từ chối…" |
| 4 | `rau-den.json` `stages[cay-den-lua-dau].commonMistakes.items[0]` (S5) | Đổi thành "Để sâu khoang, sâu xanh, sâu róm gây hại mà không bắt sâu non và ngắt ổ trứng" (bỏ "phá lá", "sớm"). Không đổi khối/nguồn nên báo cáo và bảng truy vết giữ nguyên |

Lệnh đã chạy: `npm test` (26 file, 624 test pass), `npm run validate:content` (3 test pass), `npx prettier --check .` (pass).
