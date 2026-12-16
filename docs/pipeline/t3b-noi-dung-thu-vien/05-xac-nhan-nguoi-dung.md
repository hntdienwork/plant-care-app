# Xác nhận của người dùng - T3b (bản beta, 3 cây)

**Trạng thái: Chờ xác nhận** (chờ người dùng xác nhận X1, X3 đến X6; X2 đã xác nhận 2026-12-16)

Biên bản này không chặn merge (AC-T3b-11). Kết quả xác nhận ghi ở mục 3 bên dưới.

## 1. Người dùng cần đọc

- `docs/content-sources.md`: báo cáo nguồn của bản beta (rau dền, húng quế, ớt). Đọc đủ các mục, nhất là:
  - Mục 1 "Nguồn theo cây": các trang nguồn, tổ chức, tier, khối dùng nguồn.
  - Mục 2 "Mâu thuẫn đã ghi nhận".
  - Mục 3 "Các khối/trường bị bỏ vì thiếu nguồn" (cả 3 cây không có số lần tưới, nên app không tạo lịch tưới tự động).
  - Mục 4 "Ghi chú phát hành" (nguồn viết cho ruộng/luống/nhà màng, không phải chậu; rau dền ghép hai nguồn).
  - Mục 5 "Cây bị loại / chưa phát hành trong bản beta".

## 2. Các điểm cần người dùng quyết định hoặc duyệt

| # | Điểm | Đề xuất hiện tại | Nếu không đồng ý |
|---|---|---|---|
| X1 | **Ngưỡng độ khó** (mục 6 báo cáo): H = số ngày thu hoạch lớn nhất (tính từ lúc trồng). H ≤ 60 → 1; 61-120 → 2; > 120 → 3 | Rau dền 1, húng quế 1, ớt 2 | Đổi ngưỡng trong `computeDifficulty` (`tools/content/beta-checks.ts`), giá trị `difficulty` trong file cây và mục 6 báo cáo |
| X2 | **Giai đoạn thu hoạch là chu kỳ lặp**: thời lượng giai đoạn thu hoạch của rau dền (khoảng 2 tuần) và húng quế (10-15 ngày) là khoảng cách giữa hai lứa thu, không phải tổng thời gian mùa thu | Người dùng đã xác nhận 2026-12-16 (thẻ quyết định trong thread) | Gỡ `src/content/data/plants/rau-den.json`, `hung-que.json` và các nguồn chỉ hai cây này dùng trong `sources.json`; sửa báo cáo thành "bản beta, 1 cây" và đưa hai cây vào mục cây chưa phát hành (thiếu E4) |
| X3 | **Rau dền ghép nguồn**: 2 giai đoạn từ bài Đà Nẵng, giai đoạn hái tỉa từ UF/IFAS (Florida). Bài Đà Nẵng nói thường nhổ cả cây | Chấp nhận tạm (orchestrator) | Như X2 cho rau dền |
| X4 | **Bài rau dền của Đà Nẵng là bài đăng lại**, nguồn tin gốc là Trung tâm Khuyến nông Quảng Nam (không thuộc whitelist). Trang dùng thuộc domain đã duyệt | Dùng trang trên domain Đà Nẵng | Như X2 cho rau dền |
| X5 | **Ớt, thời gian thu lứa đầu**: sổ tay VAAS ghi 90-100 ngày (bảng thời kỳ sinh trưởng) và 60-90 ngày (khi nhiệt độ thích hợp). Dữ liệu lưu 90-100 ở `daysToHarvest`, 60-90 ở `figures` cùng khối vì validate không cho một nguồn có hai giá trị trong cùng Measure | Lưu như hiện tại | Chọn cách lưu khác (cần đổi quy tắc validate `MEASURE_SOURCE_REPEATED`, là thay đổi T3a) |
| X6 | **Không có lịch tưới tự động** cho cả 3 cây (không nguồn nào cho số lần tưới dùng được cho chậu) | Chấp nhận | Cần nguồn mới hoặc quyết định khác về tần suất tưới |

## 3. Kết quả xác nhận (người dùng điền)

- Ngày xác nhận:
- Người xác nhận:
- Đã đọc `docs/content-sources.md`: (có / chưa)
- X1 ngưỡng độ khó: (duyệt / đổi thành ...)
- X2 giai đoạn thu hoạch là chu kỳ lặp: chấp nhận (người dùng xác nhận ngày 2026-12-16, thẻ quyết định trong thread)
- X3 rau dền ghép nguồn: (chấp nhận / không chấp nhận)
- X4 bài đăng lại của Đà Nẵng: (chấp nhận / không chấp nhận)
- X5 cách lưu thời gian thu hoạch của ớt: (chấp nhận / đổi)
- X6 không có lịch tưới tự động: (chấp nhận / yêu cầu khác)
- Ghi chú khác:

Sau khi người dùng điền, đổi dòng trạng thái ở đầu file thành "Đã xác nhận" (hoặc "Yêu cầu sửa" kèm danh sách việc).
