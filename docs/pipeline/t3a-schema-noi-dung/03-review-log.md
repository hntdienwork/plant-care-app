# Review T3a - schema nội dung (vòng 1)

Branch: `feature/t3a-schema-noi-dung` (commit đầu vào `ef616e7`). Review trên worktree sạch `/tmp/review-t3a`, `npm ci` mới.

## KẾT LUẬN: STATUS: REVISION_NEEDED

Mã nguồn đạt hầu hết tiêu chí. Lý do chưa duyệt chỉ là **AC-T3a-1 chưa xác minh được** (xem mục 2).

## 1. Lệnh đã chạy thật

| Lệnh | Kết quả |
|---|---|
| `npm ci` | OK, 0 vulnerabilities |
| `npm run lint` | exit 0 (`--max-warnings=0`) |
| `npm run format:check` | exit 0 |
| `npm run typecheck` | exit 0 |
| `npm test` | 24 file, 562 test pass, 0 fail. Chia theo file: content 257 (9+55+159+34), domain 47, tools 28 (7+3+10+3+5): khớp develop-log |
| `npm run validate:content` | exit 0, `Hợp lệ: 0 cây, 0 nguồn, 0 khối có nguồn, contentVersion 1` |
| `npm run test:e2e` | exit 0, 102 passed, 18 skipped (skip có sẵn của T2) |
| `npm run build` (sau e2e) | exit 0 |
| `grep -rli` `__PLANT_CARE_E2E__`, `cay-mau-kiem-thu`, `zod` trong `dist/` | cả ba exit=1 (không thấy) |

Cổng 4173 trống trước khi chạy e2e (không có tiến trình nghe cổng này; máy không có `ss`, e2e tự khởi động preview và pass).

## 2. Whitelist (AC-T3a-1): CHƯA XÁC MINH ĐƯỢC

**Reviewer không có công cụ web.** Chỉ có Read và Bash. Không có WebSearch/WebFetch. Đã thử `curl https://www.fao.org/common-pages/en/`: `CONNECT tunnel failed, response 403` (proxy chặn). Vì vậy **không domain nào trong 20 domain được reviewer xác minh**, và không có URL kết quả tìm kiếm nào để ghi làm bằng chứng. Reviewer không dùng kiến thức nền để thay cho xác minh.

Những gì đã kiểm được (máy móc, không phải xác minh nội dung):
- File có 20 mục, đủ `domain`, `organization`, `tier`, `scope`, `reason`, `verification` (>= 20 ký tự), `evidenceUrl`, `verifiedAt`. `evidenceUrl` là https và hostname thuộc chính `domain` (test pass).
- Không có mục `*.edu` 2 nhãn; mọi `.edu` có >= 3 nhãn; chỉ `gov.vn` có `scope: gov-wide`; không có domain thuộc mục 7.3.
- Trường `verification` của từng mục ghi trung thực "Chưa mở trực tiếp trang". Đây là điểm tốt, không phải lỗi.
- 20 `evidenceUrl` hiện có (toàn bộ nằm trong file whitelist; QC/orchestrator mở lại): mae.gov.vn, khuyennongvn.gov.vn, gov.vn (qua sonnmt.hanoi.gov.vn), vaas.vn, favri.org.vn, vnua.edu.vn, hcmuaf.edu.vn, huaf.edu.vn, coa.ctu.edu.vn, fao.org, rhs.org.uk, worldveg.org, extension.umn.edu, extension.psu.edu, extension.umd.edu, extension.oregonstate.edu, extension.illinois.edu, ifas.ufl.edu, ctahr.hawaii.edu, agrilifeextension.tamu.edu.

Bảng trạng thái (cả 20 dòng cùng một trạng thái):

| Domain | Xác minh bởi reviewer | Ghi chú |
|---|---|---|
| 20 domain ở trên | CHƯA XÁC MINH | Mức hiện có chỉ là tìm kiếm của người phân tích ngày 2026-12-08, chưa ai mở trang |

Ý kiến về cách hiểu của develop: develop giữ đủ 20 vì hiểu điều kiện bỏ là "mở lại và thấy sai". Câu chữ của phân tích (7.2, AC-T3a-1) đúng là như vậy, nhưng yêu cầu của người dùng ("lấy thông tin từ trang chính thống, không tự nghĩ") và nguyên tắc S1 là **whitelist không bắt buộc đủ 20; điều bắt buộc là mọi mục có mặt đều đã được xác minh**. Việc giữ cả 20 là hợp lý nếu có một bên có công cụ web xác minh được, và là không chấp nhận được nếu không ai làm. Hiện chưa ai mở bất kỳ trang nào, nên AC-T3a-1 không được tính Pass. Develop báo cáo trung thực, đây không phải lỗi của develop.

## 3. Đối chiếu tiêu chí nghiệm thu

| AC | Kết quả | Dẫn chứng |
|---|---|---|
| AC-T3a-1 | **CHƯA XÁC MINH** (phần máy kiểm Pass) | Mục 2. Phần xác minh nội dung domain/tier cần công cụ web |
| AC-T3a-2 (a)-(h) | Pass | Đếm fixture FAIL: a 24, b-e 34 (9+4+6+15), f 7, g 12, M/h 18, x 30 = 125, test `có đủ số fixture` pass, mỗi fixture một test riêng, kiểm đúng tập mã lỗi và đường dẫn. Nhóm (e) có `fao.org.evil.com`, `evilfao.org`, `fao.org@evil.com`, Cyrillic, dấu chấm cuối. `urls.test.ts` 55 test; matchWhitelist theo ranh giới nhãn |
| AC-T3a-3 | Pass | PASS fixture P1-P5, P6a-d, P7-P12 đều ok; P3 mâu thuẫn 2 nguồn không bị gộp; cây mẫu không nằm trong `data/` |
| AC-T3a-4 | Pass | Kiểm ngược mục 4. Plugin `apply: 'build'`; 5 test plugin dùng `build()` thật |
| AC-T3a-5 | Pass | `measure.test.ts` 47 test: ca 1-15 của `resolveScheduleInterval`, ca 1-10 của `resolveDurationBounds` (phần lẻ 10.5, 10.2-12.1; RangeError cho rỗng/min>max/âm/NaN/Infinity/unit lạ; đóng băng sâu; đảo thứ tự), `isConflicting` |
| B-1 | Pass | `schema.test.ts` + `validateContent.test.ts`; `src/content/index.ts` chỉ `export type`; `zod` không vào `dist/` |
| B-2 | Pass | `package.json` chỉ thêm `zod` `4.6.7` (exact, devDependencies) và script `validate:content` |
| B-3 | Pass (có ghi chú) | Hai grep đều exit=1. Có thêm `tools/content/testing.ts` (không phải `*.test.ts`) import `validBundle`; chỉ test dùng nó và `repo-hygiene.test.ts` cho phép đúng file này. Lệch nhẹ so với câu chữ B-3, không ảnh hưởng bản phát hành |
| B-4 | Pass | Project `content` (node), `ui` loại `src/content`, `src/domain`; `tools/**/*.ts` trong tsconfig.node và globals Node; lint (kể cả `lint-boundary`) pass |
| B-5 | Pass | T1/T2: `src/data/**`, `src/app/**` test pass; e2e 102 pass. DB `vuon-nha` không đổi (`DB_NAME` ở `src/data/repositories/schema.ts`, diff không đụng `src/data`) |
| B-6 | Pass | README content, domain và gốc có mô tả cấu trúc, lệnh `validate:content`, cách thêm domain |

Các điểm lệch develop nêu (đường dẫn lỗi `string[]`, mã `FILE_UNEXPECTED`, phân loại `WL_*`, tách P6a-d, đuôi `.ts` trong import): chấp nhận được, không nới AC.

## 4. Kiểm ngược (đã hoàn tác, `git status` sạch)

Dựng cây `cay-mau-kiem-thu` từ `validBundle()` vào `src/content/data/` rồi:
1. Bỏ key `sources` của `overview`: `validate:content` exit 1 và `build` exit 1 (không tạo `dist/`) với dòng `[nội dung] SOURCES_MISSING | cây=cay-mau-kiem-thu | khối=overview | trường=sources | khối thiếu key sources`.
2. Đổi URL nguồn thành `https://fao.org.evil.com/x`: cả hai lệnh exit 1 với `DOMAIN_NOT_WHITELISTED | nguồn=fao-gieo-hat | trường=url`.
3. Bản hợp lệ: `build` exit 0 và in `Hợp lệ: 1 cây, 4 nguồn, 19 khối có nguồn`. `validate:content` ở ca này fail vì test hygiene "dữ liệu khởi đầu rỗng" bắt cây mẫu, đúng thiết kế.

## 5. Chất lượng bổ sung
- Không thấy secret, input không được validate, hay vấn đề hiệu năng rõ ràng.
- `src/content/validate/whitelist.test.ts:58` cứng "đủ 20 domain, không domain nào khác". Nếu bỏ domain khỏi whitelist thì test này phải sửa theo (xem mục CẦN SỬA).

## CẦN SỬA

1. **[AC-T3a-1, `src/content/whitelist/source-whitelist.json`] Chưa có xác minh thật cho 20 domain.** Cần một bên có công cụ web (orchestrator có WebSearch/WebFetch, hoặc QC có mạng) mở từng `evidenceUrl` hoặc tìm kiếm giới hạn domain, xác nhận domain thuộc đúng tổ chức ghi ở `organization` và tier hợp lý. Mục nào xác minh không được hoặc sai: bỏ khỏi whitelist (whitelist không bắt buộc đủ 20). Mục nào xác minh được: sửa `verification` thành "đã mở trang", ghi URL đã thấy, cập nhật `verifiedAt`. Đây là việc cần người có công cụ web, develop không tự làm được trong môi trường hiện tại.
2. **[`src/content/validate/whitelist.test.ts:58`]** Chỉ khi có mục bị bỏ ở mục 1: sửa test "có đủ 20 domain ở mục 7.2, không domain nào khác" thành kiểm "mọi domain nằm trong danh sách 7.2 (tập con)" và không có domain thuộc 7.3, để việc bỏ domain không làm đỏ test. Cập nhật số domain trong develop-log.

Không có lỗi mã nguồn nào khác cần sửa. Sau khi xử lý mục 1, vòng 2 chỉ cần chạy lại `npm test` và đối chiếu danh sách domain.

---

# Vòng 2 (review_round = 2)

Branch `feature/t3a-schema-noi-dung`, HEAD đầu vào `3d43624`. Reviewer vẫn không có công cụ web: không tự xác minh lại domain; chỉ đối chiếu nội dung file với bằng chứng điều phối viên cung cấp (web-search giới hạn domain, 2026-12-08).

## KẾT LUẬN: STATUS: APPROVED

## 1. Lệnh đã chạy thật

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | exit 0 (`--max-warnings=0`) |
| `npm run format:check` | exit 0 |
| `npm run typecheck` | exit 0 |
| `npm test` | 24 file, 566 test pass, 0 fail |
| `npm run validate:content` | exit 0, `Hợp lệ: 0 cây, 0 nguồn, 0 khối có nguồn, contentVersion 1` (3 test pass) |
| `npm run build` | exit 0, `dist/` tạo thành công |
| grep `whitelistWithGovWide`, `gov-wide`, `__fixtures__`, `cay-mau-kiem-thu`, `zod` trong `dist/` | exit 1 (không thấy) |

Không chạy lại e2e (vòng 2 không đụng `src/data`, `src/app`); `git status` sạch sau khi chạy.

## 2. Xác nhận lỗi vòng 1

1. Whitelist: ĐÃ XỬ LÝ (chấp nhận).
   - `source-whitelist.json` có 19 mục, không có `gov.vn`. Mọi mục có `evidenceUrl` https thuộc đúng domain, `verifiedAt: 2026-12-08`, `verification` nêu rõ là web-search giới hạn domain do điều phối viên làm và "develop không mở lại trực tiếp", không ghi điều chưa xác minh.
   - Khớp bằng chứng điều phối viên: `ifas.ufl.edu` evidenceUrl `https://sfyl.ifas.ufl.edu/who-we-are/history-of-ufifas-extension/`; `ctahr.hawaii.edu` evidenceUrl `https://www.ctahr.hawaii.edu/about/history.php`; `agrilifeextension.tamu.edu` ghi rõ evidenceUrl là trang ấn phẩm làm vườn, không phải trang giới thiệu; `vaas.vn` ghi lưu ý còn ghi trực thuộc Bộ NN&PTNT cũ.
   - Giới hạn: reviewer không độc lập kiểm lại nội dung các trang; tin vào bằng chứng của điều phối viên. Đây là mức xác minh được chấp nhận theo chỉ đạo.
2. `whitelist.test.ts`: ĐÃ XỬ LÝ. Test "mọi domain thuộc danh sách 7.2 và không trùng nhau" (tập con, `length > 0`), test "gov.vn không có trong whitelist", test "không có domain thuộc mục 7.3" (dòng 137). Không còn cứng "đủ 20".

## 3. Fixture `whitelistWithGovWide()`

Định nghĩa ở `src/content/__fixtures__/whitelistFixtures.ts:128`, chỉ được import bởi `validateContent.test.ts`, `urls.test.ts`, `tools/content/testing.ts` (helper test). Không có trong bundle: grep `dist/` exit 1. Mục gov.vn giả lập chỉ sống trong bộ nhớ test, không ghi vào file whitelist thật. Đạt.

## 4. Đối chiếu AC T3a

| AC | Kết quả | Ghi chú |
|---|---|---|
| AC-T3a-1 | Pass (hiểu là 19 domain, theo quyết định của điều phối viên) | Mục 2 |
| AC-T3a-2 (a)-(h) | Pass | Không đổi từ vòng 1; test fixture vẫn pass trong 566 test |
| AC-T3a-3 | Pass | Như vòng 1 |
| AC-T3a-4 | Pass | `validate:content`, `build` exit 0; kiểm ngược vòng 1 vẫn hợp lệ, diff vòng 2 không đụng plugin |
| AC-T3a-5 | Pass | `measure.test.ts` pass |
| B-1 đến B-6 | Pass | Như vòng 1; grep `dist/` sạch |

## CẦN SỬA

Không có.
