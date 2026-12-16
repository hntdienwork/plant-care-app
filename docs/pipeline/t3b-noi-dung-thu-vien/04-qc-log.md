# QC log - T3b nội dung thư viện (bản beta, 3 cây) - vòng 1

- Ngày QC: 2026-12-16
- Nhánh/commit kiểm: `main` @ `c826446` (merge `feature/t3b-noi-dung-thu-vien`), working tree sạch, khớp `origin/main`.
- Nguồn chân lý: `docs/pipeline/t3b-noi-dung-thu-vien/01-phan-tich.md` mục 9. QC kiểm lại độc lập bằng lệnh dự án và script riêng (không dựa vào kết luận review).
- QC không có web. AC-T3b-10 kiểm tính hợp lệ của `03b-kiem-chung-nguon.md` (tái lập mẫu, đối chiếu nguồn từng khối mẫu với dữ liệu).

## STATUS: QC_PASSED

## 1. Kết quả lệnh

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Thoát 0, không cảnh báo |
| `npm run typecheck` | Thoát 0 |
| `npx prettier --check .` | All matched files use Prettier code style |
| `npm test` | 26 file, 624 test pass |
| `npm run validate:content` | `[nội dung] Hợp lệ: 3 cây, 10 nguồn, 70 khối có nguồn, contentVersion 1` |
| `npm run build` | Pass (validate chạy trong build, cùng dòng hợp lệ ở trên) |
| `npm run test:e2e` | 102 pass, 18 skip (skip có sẵn từ T2, giới hạn theo project, không liên quan T3b), 0 fail |
| `npm run content:blocks` (P1) | `Tổng số khối: 70 (stats.blocks của validate: 70)`, danh sách đánh số theo cây |
| `npm run content:trace` (P2) | `P2 độ phủ truy vết: đạt` |
| `npm run content:evidence` (P3) | `P3 độ phủ chứng cứ: đạt` |
| `npm run content:overlap` (P4) | `bỏ qua vì không có văn bản trang trong .cache/t3b-sources`, thoát 0 |
| Playwright QC `tests/e2e/t3b-noi-dung-thu-vien.spec.ts` (mới) | 12/12 pass (3 viewport x `/library`, `/library/rau-den`, `/library/hung-que`, `/library/ot`): đúng tiêu đề h1/title, tải lại vẫn đúng, có thanh điều hướng, console sạch. Trang vẫn là placeholder của T1 (T4 chưa làm), không vỡ |

## 2. Kiểm độc lập bổ sung (script QC, không sửa repo)

- Whitelist: 20 mục; so với `91148ee` chỉ thêm đúng `khuyennong.danang.gov.vn` (tier 1, scope organization, `evidenceUrl` cùng domain, `verifiedAt` 2026-12-16 khớp `research/whitelist-khuyennong-danang.md`).
- `sources.json`: 10 nguồn, mọi URL `https://`, host thuộc whitelist, `accessedAt` 2026-12-16.
- `plants/` = `.gitkeep`, `rau-den.json` (leafy), `hung-que.json` (herb), `ot.json` (fruiting). Slug kebab-case.
- Mỗi cây: 3/3/4 giai đoạn, mỗi giai đoạn có `duration` có nguồn và ≥ 1 bước có `whatToDo`; `startStageKey` của mọi cách trồng trỏ tới giai đoạn có thật. Không cây nào có `water.frequency`, không có `tasks` nào (FR-14 đạt, không có việc tưới lặp).
- Không có ký tự `" “ ” « »` hay `<`/`>` trong trường văn bản; `whatToDo` ≤ 3 câu; `why`/`successSign` có mặt thì không rỗng.
- K9 tự viết lại bằng script QC: 0 số trong văn bản thiếu Measure/figure cùng khối.
- Độ khó tính lại: rau dền H = 30 → 1, húng quế H = 30 → 1, ớt H = 100 → 2; khớp file.
- FR-13: dữ liệu húng quế không có con số tưới 7-10 ngày; báo cáo mục 3 ghi lý do.
- Phép trừ mốc ớt P-02 `[40 − 7, 45 − 5] = [33, 40]`, P-03 `[90 − 45, 100 − 40] = [45, 60]`: cùng nguồn VAAS, cùng điểm gốc từ trồng, b1 > a2; khớp dữ liệu.
- `.cache`: `git ls-files` và toàn bộ lịch sử không có file nào dưới `.cache/`; `.gitignore` dòng 32 `.cache/`; `git check-ignore` xác nhận `.cache/t3b-sources` bị bỏ qua.

## 3. Kiểm tính hợp lệ của `03b-kiem-chung-nguon.md` (AC-T3b-10)

- Chạy lại đúng script ghi trong file (mulberry32, seed 20261216, Fisher-Yates trên [1..70]): ra `2 8 10 11 29 34 36 37 39 40 41 47 58 64`, **trùng** danh sách trong file.
- Ánh xạ 14 số qua `npm run content:blocks` hiện tại: trùng đúng 14 đường dẫn khối trong bảng chọn mẫu.
- Cỡ mẫu 14/70 = 20%, ≥ 10: đạt.
- Đối chiếu tập nguồn của từng khối mẫu trong dữ liệu với URL đã mở: đủ (vd `hung-que light` = U1 + U2; `ot stages[gieo-uom]` = U4 + U5 + U6; `ot stages[ra-hoa-den-lua-dau].steps[0]` = U4 + U5). Không khối nào bị bỏ sót URL.
- Mỗi dòng có đủ cột: URL đã mở, truy cập được, đúng tổ chức, khớp nội dung/số. Không có dòng Fail hay "không xác nhận được".
- Dữ liệu không đổi giữa commit được kiểm chứng `cb2370c` và `c826446` (`git diff --stat` chỉ có file 03b).

## 4. Bảng Pass/Fail theo tiêu chí nghiệm thu (mục 9)

| AC | Kết quả | Bằng chứng |
|---|---|---|
| AC-T3b-0a | Pass | `research/rau-den.md`, `hung-que.md`, `ot.md` đủ các phần 4.1 (truy vấn, nguồn, bảng mục, phép tính, mâu thuẫn, kết luận + checklist E1-E8 đều "ĐẠT"); `research/whitelist-khuyennong-danang.md` có; commit `5727158` |
| AC-T3b-0b | Pass | Không file `.cache/` nào trong `git ls-files` hay lịch sử; `.gitignore` có `.cache/` |
| AC-T3b-S1 | Pass | Fixture PASS "không có water.frequency" (thay x26), "bước không có why và successSign"; fixture FAIL `why` rỗng, `why` toàn khoảng trắng, `successSign` rỗng, `water.frequency.values` rỗng; `npm test` 624 pass |
| AC-T3b-S2 | Pass | 20 mục, chỉ thêm `khuyennong.danang.gov.vn` đủ trường, `verifiedAt` khớp chứng cứ |
| AC-T3b-1 | Pass | `validate:content` hợp lệ, 70 khối có nguồn; mọi URL https, thuộc whitelist |
| AC-T3b-2 | Pass | N = 3; báo cáo dòng 3 "bản beta, 3 cây"; chỉ 3 slug cho phép (K1, K3) |
| AC-T3b-3 | Pass | Xem mục 2: giai đoạn, bước, cách trồng, FR-14/15, phép trừ mốc có trong bảng truy vết với a1, a2, b1, b2, điểm gốc, điều kiện |
| AC-T3b-4 | Pass | `docs/content-sources.md` có đủ 10 nội dung 6.5 (dòng trạng thái + mục 1-9); K4, K5 pass trong `npm test` |
| AC-T3b-5 | Pass | Mục 5 có đủ 9 cây, nêu điều kiện thiếu (E4/E2), câu "Kết quả đợt tra cứu ngày 2026-12-10; file chứng cứ của đợt đó không còn; không tra cứu lại trong bản beta."; không cây nào trong 3 cây bị loại (K2) |
| AC-T3b-6 | Pass | Mâu thuẫn `ot stages[gieo-uom].duration` lưu 2 value kèm nguồn, có trong báo cáo mục 2 (K6); FR-13 đạt |
| AC-T3b-7 | Pass | K8, K12 pass; P4 bỏ qua vì không có `.cache`, develop log mục 6 ghi xác nhận đọc đối chiếu bằng mắt |
| AC-T3b-8 | Pass | K11 pass; QC tính lại 1/1/2 khớp; tiêu chí ghi ở báo cáo mục 6 kèm "Ngưỡng chờ người dùng duyệt" |
| AC-T3b-9 | Pass | Slug đúng, duy nhất, kebab-case; K7, K9 pass; script QC cũng ra 0 vi phạm |
| AC-T3b-T | Pass | P2, P3 pass; phép đổi đơn vị duy nhất là 1 tháng = 30 ngày (húng quế), số theo tuần lưu trực tiếp đơn vị `week` |
| AC-T3b-L | Pass | Mọi lệnh ở mục 1 pass; 2 test "thư viện rỗng" đã thay (`real-content.test.ts` dòng 23, 31); K1-K13 đều có ca âm trong `tools/content/beta-checks.test.ts`; P1 in 70 = `stats.blocks` |
| AC-T3b-10 | Pass | Mục 3: mẫu tái lập đúng, đủ cỡ, đủ cột, 14/14 Pass |
| AC-T3b-11 | Chờ người dùng (không chặn) | `05-xac-nhan-nguoi-dung.md` có trạng thái chờ, nêu đọc `docs/content-sources.md`, duyệt ngưỡng độ khó (X1), nơi ghi kết quả (mục 3). X2 đã xác nhận 2026-12-16 |

## 5. Ghi chú (không chặn)

- `05-xac-nhan-nguoi-dung.md` ghi trạng thái "Chờ xác nhận", AC viết "Chờ người dùng xác nhận". Nghĩa giống nhau, chỉ khác chữ.
- X4: bài rau dền trên domain Đà Nẵng là bài đăng lại, nguồn tin gốc là TTKN Quảng Nam (không thuộc whitelist). URL thuộc domain đã duyệt nên đạt E7 theo đúng câu chữ; đang chờ người dùng quyết định ở `05`.
- Sau `npm run test:e2e`, `dist/` là bản có hook e2e; QC đã chạy lại `npm run build`.
- QC thêm `tests/e2e/t3b-noi-dung-thu-vien.spec.ts` (chỉ kiểm trang thư viện không vỡ). Khi làm T4, test này cần cập nhật theo giao diện mới.
