# QC log T3a - vòng 1

Commit kiểm tra: main @ 23b1a06. Nguồn tiêu chí: docs/pipeline/plant-care-mvp/01-phan-tich.md (AC-T3a-1..5).
Quyết định điều phối: "20 domain" hiểu là 19; `gov.vn` bare bị bỏ có chủ đích (không coi là lỗi).

## Kết quả lệnh (trên main)
| Lệnh | Kết quả |
|---|---|
| lint | exit 0 |
| format:check | exit 0 |
| typecheck | exit 0 |
| npm test | 24 file, 566 test, tất cả pass |
| validate:content | 3 pass; "Hợp lệ: 0 cây, 0 nguồn" |
| build | exit 0, plugin validate chạy trong buildStart |
| test:e2e (Playwright) | 102 passed, 18 skipped (skip khai báo trong spec, 1 test có test.skip theo timeout 10s), 0 fail |
| dist/ chứa whitelistWithGovWide, gov-wide, __fixtures__, cay-mau-kiem-thu, zod | không có (grep -rl rỗng) |

## Đối chiếu AC
| AC | Kết quả | Bằng chứng |
|---|---|---|
| AC-T3a-1 | PASS | src/content/whitelist/source-whitelist.json: 19 mục, mỗi mục có domain, organization, tier, verification (+evidenceUrl, verifiedAt). Không có `edu` chung chung, không có `gov.vn` bare. Ghi chú: ghi chú xác minh nêu "web-search do điều phối viên thực hiện, develop không mở trực tiếp" - đúng như đã thông báo. |
| AC-T3a-2 (a-h) | PASS | 125 fixture FAIL đều có test riêng, pass trong npm test. Kiểm độc lập: ghi từng fixture ra dữ liệu đĩa (bản sao /tmp) và chạy `npm run validate:content`: 125/125 đỏ (rc=1), tất cả mã lỗi kỳ vọng xuất hiện (5 ca ban đầu "thiếu mã" là do bộ lọc grep của QC cắt 3 mã, đã chạy lại: c2, c4, f5 có đủ mã). x4 (GOV_UNIT_MISSING) xác nhận đỏ đúng mã khi dùng whitelistWithGovWide; x6 (trùng slug) chỉ kiểm ở unit test vì ghi ra đĩa gộp file. |
| AC-T3a-3 | PASS | 15 fixture PASS (P1..P12 gồm P3 mâu thuẫn 2 nguồn, P5 đồng thuận) pass trong unit test. Chạy `vite build` thật P1, P3, P7, P11 với whitelist có gov-wide giả lập: build xanh, in "Hợp lệ: ...". Với whitelist thật, P1 đỏ vì nguồn sonnmt.hanoi.gov.vn không thuộc whitelist (đúng thiết kế). |
| AC-T3a-4 | PASS | `vite build` thật trên a-B1-missing, b1, c1, d1, e1, f1, g1, g5, h17, x1: rc=1, dist không được ghi, thông báo dạng `[nội dung] SOURCES_MISSING \| cây=cay-mau-kiem-thu \| khối=overview \| trường=sources \| ...`. Validate cũng chạy trong `npm test` (real-content.test.ts, 566 test). |
| AC-T3a-5 | PASS | src/domain/measure.test.ts: resolveScheduleInterval (ca 1-15 gồm khoảng, mâu thuẫn), resolveDurationBounds, isConflicting; pass. |

## Kết luận
Không có lỗi. Môi trường thử fixture là bản sao /tmp, main không bị sửa.

STATUS: QC_PASSED
