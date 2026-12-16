# Review log - T3b nội dung thư viện (bản beta, 3 cây)

## Vòng 1 (2026-12-16)

- Nhánh: `feature/t3b-noi-dung-thu-vien`, so với `main`. Commit develop: `8a386e1`, `fb78e3e`, `febad7b`.
- Phạm vi diff: 31 file, +4175/-40 (schema/validate, whitelist, fixture/test, dữ liệu 3 cây, `sources.json`, báo cáo, bộ kiểm K1-K13, P1-P4, README, develop log, biên bản 05).
- Reviewer không có web: nội dung được đối chiếu với `research/*.md` (chứng cứ bước R) qua bảng truy vết, không đối chiếu với trang gốc (việc đó thuộc bước V, AC-T3b-10).

### 1. Kết quả lệnh (chạy thật)

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Đạt (exit 0, `--max-warnings=0`) |
| `npm run typecheck` | Đạt (exit 0) |
| `npx prettier --check .` | Đạt: All matched files use Prettier code style |
| `npm test` | Đạt: 26 file, 624 test |
| `npm run validate:content` | Đạt: `[nội dung] Hợp lệ: 3 cây, 10 nguồn, 70 khối có nguồn, contentVersion 1` |
| `npm run build` | Đạt (exit 0), plugin validate in cùng dòng thống kê |
| `npm run test:e2e` | Đạt: 102 passed, 18 skipped (skip có từ trước) |
| `npm run content:blocks` (P1) | Đạt: `Tổng số khối: 70 (stats.blocks của validate: 70)`, danh sách đánh số theo cây |
| `npm run content:trace` (P2) | Đạt (exit 0) |
| `npm run content:evidence` (P3) | Đạt (exit 0) |
| `npm run content:overlap` (P4) | Bỏ qua, exit 0: không có văn bản trang trong `.cache/t3b-sources` |
| `git ls-files .cache` | Rỗng |

### 2. Đối chiếu tiêu chí nghiệm thu (mục 9 phân tích)

| AC | Kết quả | Dẫn chứng |
|---|---|---|
| AC-T3b-0a | Pass | `research/rau-den.md`, `hung-que.md`, `ot.md`, `whitelist-khuyennong-danang.md` có đủ phần 4.1, checklist E1-E8, kết luận ĐẠT; đã commit (`5727158`) |
| AC-T3b-0b | Pass | `.gitignore` có `.cache/`; `git ls-files .cache` rỗng |
| AC-T3b-S1 | Pass | `plant.ts` `why`/`successSign`/`frequency` `.optional()`; `relations.ts` chỉ đưa `frequency` khi có mặt; fixture P13, P14 (PASS), x29-x34 (FAIL); test T3a còn lại pass |
| AC-T3b-S2 | Pass | Whitelist 20 mục, mục `khuyennong.danang.gov.vn` tier 1, `scope: organization`, `evidenceUrl` cùng domain, `verifiedAt` 2026-12-16 khớp file chứng cứ, `reason` ghi người dùng duyệt; không domain mới khác |
| AC-T3b-1 | Pass | validate hợp lệ, 70 khối đều có nguồn |
| AC-T3b-2 | Pass | 3 file cây `rau-den`, `hung-que`, `ot`; báo cáo có cụm "bản beta, 3 cây"; K1, K3 có ca âm |
| AC-T3b-3 | Pass | Rau dền 3 giai đoạn, húng quế 3, ớt 4, mỗi giai đoạn có duration có nguồn và ≥ 1 bước; `startStageKey` hợp lệ; không cây nào có `water.frequency`, `tasks` rỗng nên FR-14 thoả (K10). Phép trừ P-02, P-03 kiểm tay ở mục 3 |
| AC-T3b-4 | Pass (có điểm cần sửa nhẹ ở CẦN SỬA 1) | Báo cáo đủ nội dung 10 mục 6.5 (mục "Nguồn theo cây" gộp trạng thái ở đầu file); K4, K5 đạt và có ca âm |
| AC-T3b-5 | Pass | Mục 5 báo cáo có đủ 9 cây, câu ghi nhận đợt 2026-12-10, lý do thiếu điều kiện nào; K2 có ca âm |
| AC-T3b-6 | Pass | Mâu thuẫn `ot` `stages[gieo-uom]` `duration` lưu 2 value kèm nguồn, có trong báo cáo (K6). FR-13 ghi ở mục 3 báo cáo; không có `water.frequency` húng quế |
| AC-T3b-7 | Pass | K8 đạt; P4 bỏ qua, develop log mục 6 ghi xác nhận đọc bằng mắt; reviewer cũng đọc đối chiếu với các cụm nguyên văn trong file chứng cứ, không thấy đoạn chép dài (trùng lớn nhất khoảng 5 từ, vd "tưới giữ ẩm cho cây"); ảnh chỉ `icon` `self-made` (K12) |
| AC-T3b-8 | Pass | `computeDifficulty` dùng `resolveDurationBounds`, ngưỡng FR-22; rau dền 1 (H=30), húng quế 1 (H=30), ớt 2 (H=100); K11 có ca âm |
| AC-T3b-9 | Pass | Slug đúng, kebab-case; K7, K9 đạt và có ca âm |
| AC-T3b-T | Pass | P2, P3 đạt; phép đổi duy nhất là 1 tháng = 30 ngày (húng quế HQ-09); số theo tuần lưu trực tiếp đơn vị `week` |
| AC-T3b-L | Pass | Mọi lệnh pass; 2 test "thư viện rỗng" đã thay theo 6.8; K1-K13 đều có ca âm (`beta-checks.test.ts`); P1 in tổng bằng `stats.blocks` |
| AC-T3b-10 | Chưa đến lượt | Bước V, sau review |
| AC-T3b-11 | Pass (có điểm cần cập nhật, CẦN SỬA 2) | `05-xac-nhan-nguoi-dung.md` có trạng thái chờ, nêu báo cáo cần đọc, ngưỡng độ khó, nơi ghi kết quả |

### 3. Đối chiếu nội dung với chứng cứ (S5)

Đã đọc từng trường văn bản và từng con số của 3 file cây, so với mã mục trong bảng truy vết.

- Con số: 42 value (bảng truy vết giá trị số) đều khớp con số gốc trong file chứng cứ. Không có phép tính ngoài đổi đơn vị/trừ mốc.
- Phép trừ mốc ớt (kiểm tay):
  - P-02: a = [5, 7] (OT-32), b = [40, 45] (OT-34), cùng URL VAAS, cùng mục II.7 tr. 16, gốc "từ trồng"; 40 > 7; [40-7, 45-5] = [33, 40]. Đúng.
  - P-03: a = [40, 45] (OT-34), b = [90, 100] (OT-36), cùng nguồn, cùng gốc; 90 > 45; [90-45, 100-40] = [45, 60]. Đúng.
- Phép đổi: húng quế 1 tháng = 30 ngày (HQ-09), dùng cho `harvestTime.daysToHarvest` và `stages[trong-den-lua-dau].duration`. Đúng quyết định 2.
- Không cộng dồn: `daysToHarvest` của cả 3 cây tính từ trồng, văn bản ghi rõ chưa gồm thời gian ươm.
- Văn phong: câu ngắn, `whatToDo` tối đa 2 câu, không ngoặc kép.
- Thông tin ngoài chứng cứ: phát hiện 1 điểm nhỏ (CẦN SỬA 3).
- Diễn đạt chấp nhận được (không coi là ngoài chứng cứ): rau dền "chỉ phủ một lớp đất mỏng" (diễn giải "gieo nông", RD-21 sâu 1/8-1/4 inch); "Nếu nhổ cả cây thì không có lứa hái tiếp" (hệ quả hiển nhiên của RD-12); `completionSigns` dạng "Cây đủ lớn để thu lứa đầu" (mô tả điểm kết thúc giai đoạn đã có nguồn).

### 4. Xét các cảnh báo của develop

1. **Ớt 60-90 ngày ở `figures`** (MEASURE_SOURCE_REPEATED): chấp nhận. Không đổi quy tắc T3a là đúng FR-3. Cả hai mốc có trong dữ liệu, kèm nguồn, văn bản nêu cả hai và điều kiện; báo cáo mục 2 ghi rõ là khác biệt trong cùng nguồn; X5 đưa cho người dùng quyết. Độ khó không đổi dù lưu cách nào (H = 100). Hệ quả cho T6: lịch chỉ dùng 90-100 ngày; nên ghi nhớ khi làm T6.
2. **Ngày "hôm nay" của test đổi sang 2026-12-16**: chấp nhận. Cần thiết vì mục whitelist mới có `verifiedAt` 2026-12-16; test vẫn dùng ngày cố định nên tất định; w20/g11 dời sang 2026-12-17 vẫn kiểm đúng "ngày tương lai". Test whitelist thật chỉ nới cho đúng 1 domain mới.
3. **Rau dền không có `water.frequency`**: chấp nhận. RD-13 (2 lần/ngày) viết cho ruộng, không gắn giai đoạn; nếu dùng làm `frequency` thì FR-15 bắt giai đoạn gieo ươm có việc tưới lặp mà nguồn không nói, rủi ro tự điền. Con số vẫn hiển thị ở `water.figures` và bước tưới kèm câu ghi bối cảnh ruộng. Nhất quán với húng quế, ớt. Đã ghi ở báo cáo mục 3 và 9.
4. **`tasks` rỗng cả 3 cây**: chấp nhận cho task này (AC không bắt buộc; FR-14 chỉ cấm việc tưới lặp). Đã ghi ở báo cáo mục 4 và README. Hệ quả: T6 sẽ không có việc nào tự sinh; cần quyết định ở task sau nếu muốn có mẫu việc.
5. **P4 bỏ qua**: chấp nhận theo AC-T3b-7 (cho phép ghi "bỏ qua" kèm đọc bằng mắt). Develop log mục 6 có xác nhận và nêu hạn chế. Bước V nên lưu ý hỏi đích danh nội dung.

### 5. Quyết định 1 của orchestrator (chu kỳ lặp)

Theo orchestrator báo: người dùng đã xác nhận ngày 2026-12-16 03:16 UTC (thẻ quyết định trong thread) rằng được dùng khoảng cách giữa các lứa thu làm thời lượng giai đoạn thu hoạch, ghi rõ là chu kỳ lặp. Dữ liệu đã ghi rõ chu kỳ lặp trong `description` của `rau-den` `stages[thu-hoach-hai-tia]` và `hung-que` `stages[thu-hoach-nhieu-dot]`. Tuy nhiên báo cáo, develop log và file 05 vẫn ghi "chờ/tạm chấp nhận" (CẦN SỬA 1, 2).

Lưu ý: chữ "quyết định 1" trùng số với quyết định 1 ở mục 13 phân tích (bản beta 3 cây). Khi cập nhật nên ghi "quyết định 1 của orchestrator (develop log mục 1)" hoặc "X2" để không nhầm.

### 6. Chất lượng code

- Schema/validate thay đổi tối thiểu, đúng FR-1, FR-2. `index.ts` không đổi (chỉ export kiểu).
- `beta-checks.ts` gồm hàm thuần, đọc đĩa tách riêng; parse báo cáo theo định dạng cố định (đã ghi trong README). K10 kiểm FR-14/FR-15 đúng ý; K9 phủ cả trường cấp cây.
- Không có secret, không gọi mạng; e2e "không gọi dịch vụ ngoài" vẫn pass.

STATUS: REVISION_NEEDED

## CẦN SỬA

1. [docs/content-sources.md:260] Gạch đầu dòng "Giai đoạn thu hoạch của rau dền và húng quế là chu kỳ lặp" còn ghi "Cách hiểu này đang chờ người dùng xác nhận. Nếu người dùng không chấp nhận ... bản beta chỉ còn 1 cây". Sửa thành: người dùng đã xác nhận ngày 2026-12-16 được dùng khoảng cách giữa các lứa thu làm thời lượng giai đoạn thu hoạch, ghi rõ là chu kỳ lặp; bỏ câu điều kiện gỡ cây. (Mức nhẹ.)
2. [docs/pipeline/t3b-noi-dung-thu-vien/05-xac-nhan-nguoi-dung.md:21 và mục 3] X2 còn ghi "Chấp nhận tạm (orchestrator), chờ người dùng". Sửa cột "Đề xuất hiện tại" thành "Người dùng đã xác nhận 2026-12-16 (thẻ quyết định trong thread)"; ở mục 3 điền dòng X2 = chấp nhận, ngày 2026-12-16. Trạng thái đầu file giữ "Chờ xác nhận" cho các điểm còn lại (X1, X3-X6), có thể thêm "X2 đã xác nhận". Không đánh dấu X3 là đã xác nhận (đó là quyết định khác). (Mức nhẹ.)
3. [docs/pipeline/t3b-noi-dung-thu-vien/02-develop-log.md:24] Dòng quyết định 1 còn ghi "Tạm chấp nhận, chờ người dùng xác nhận" và "Nếu người dùng từ chối: ...". Sửa thành đã được người dùng xác nhận 2026-12-16; giữ phần mô tả cách áp dụng. Cảnh báo/mục 8 không cần đổi. (Mức nhẹ.)
4. [src/content/data/plants/rau-den.json:174] Mục lỗi thường gặp "Để sâu khoang, sâu xanh, sâu róm phá lá mà không bắt sâu non và ngắt ổ trứng sớm" có chi tiết "phá lá" và "sớm" không có trong RD-16 (chứng cứ chỉ nêu đối tượng hại và biện pháp bắt sâu non, ngắt ổ trứng). Đây là thông tin ngoài chứng cứ (S5). Sửa thành ví dụ: "Để sâu khoang, sâu xanh, sâu róm gây hại mà không bắt sâu non và ngắt ổ trứng". Chạy lại `npm test`, `npm run validate:content`, `npx prettier --check .`. (Mức nhẹ, không đổi khối/nguồn nên báo cáo và bảng truy vết không cần sửa.)

---

# Review vòng 2

- Nhánh: `feature/t3b-noi-dung-thu-vien`, commit sửa `a8d0ae0` (so với `e22fff5`).
- Người dùng đã xác nhận X2 (giai đoạn thu hoạch là chu kỳ lặp) ngày 2026-12-16.

### 1. Kết quả lệnh (chạy lại trên `a8d0ae0`)

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Pass (0 lỗi, 0 cảnh báo) |
| `npm run typecheck` | Pass |
| `npx prettier --check .` | Pass (All matched files use Prettier code style) |
| `npm test` | Pass: 26 file, 624 test |
| `npm run validate:content` | Pass: 3 test; "Hợp lệ: 3 cây, 10 nguồn, 70 khối có nguồn, contentVersion 1" |
| `npm run build` | Pass (typecheck + vite build, 54 module) |

### 2. Phạm vi diff `e22fff5..a8d0ae0`

4 file, +17/-6: `docs/content-sources.md` (1 dòng), `02-develop-log.md` (dòng 24 + mục "Vòng 2"), `05-xac-nhan-nguoi-dung.md` (3 dòng), `rau-den.json` (1 dòng). Không có thay đổi code, schema, test hay dữ liệu nào ngoài 4 điểm cần sửa.

### 3. Xác nhận các lỗi vòng 1

| # | Lỗi vòng 1 | Kết quả | Dẫn chứng |
|---|---|---|---|
| 1 | `docs/content-sources.md:260` còn "chờ người dùng xác nhận" và điều kiện gỡ cây | Đã sửa | Dòng 260 ghi "Người dùng đã xác nhận ngày 2026-12-16 ... chu kỳ lặp"; câu gỡ cây / bản beta 1 cây đã bỏ. Câu "Báo cáo này đang chờ người dùng xác nhận" ở dòng 5 vẫn đúng vì X1, X3 đến X6 còn chờ |
| 2 | `05-xac-nhan-nguoi-dung.md` X2 và mục 3 | Đã sửa | Trạng thái giữ "Chờ xác nhận" và ghi rõ còn chờ X1, X3 đến X6, X2 đã xác nhận 2026-12-16; bảng X2 có "Người dùng đã xác nhận 2026-12-16"; mục 3 X2 = chấp nhận, ngày 2026-12-16; X3 không đổi |
| 3 | `02-develop-log.md:24` | Đã sửa | Ghi là X2, phân biệt với quyết định 1 ở mục 13 phân tích, đã được người dùng xác nhận 2026-12-16; câu "Nếu người dùng từ chối…" đã bỏ |
| 4 | `rau-den.json:174` có "phá lá", "sớm" ngoài RD-16 | Đã sửa | Câu mới: "Để sâu khoang, sâu xanh, sâu róm gây hại mà không bắt sâu non và ngắt ổ trứng" khớp RD-16 (đối tượng hại; biện pháp bắt sâu non, ngắt ổ trứng). Không đổi khối/nguồn |

### 4. Tiêu chí nghiệm thu

Không có thay đổi code/dữ liệu ảnh hưởng tiêu chí ngoài 4 điểm trên, nên kết quả vòng 1 giữ nguyên. AC-T3b-4 và AC-T3b-11 chuyển thành Pass hoàn toàn (không còn điểm cần sửa). AC-T3b-10 (bước V) chưa đến lượt. AC-T3b-11 không chặn merge; X1, X3 đến X6 vẫn chờ người dùng.

STATUS: APPROVED
