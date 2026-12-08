# Develop log - T3a schema nội dung (vòng 1)

Branch: `feature/t3a-schema-noi-dung` (từ `main`). Không push, không merge.

## CẢNH BÁO cần orchestrator/QC chú ý: whitelist chưa được develop mở lại trực tiếp

Môi trường develop **không có WebFetch/WebSearch**, chỉ có Bash. Đã thử `curl` tới `evidenceUrl` của **cả 20 domain** qua proxy của môi trường: tất cả bị chặn (`CONNECT tunnel failed, response 403`, `[agent-proxy] connect_rejected`), không mở được trang nào. Vì vậy:

- **Không domain nào được xác minh lại ở bước develop.** Mức xác minh của cả 20 mục vẫn là mức của người phân tích: tìm kiếm giới hạn đúng domain ngày 2026-12-08 (kết quả là trang nằm trong domain, tiêu đề nêu đúng tổ chức), `evidenceUrl` là URL đã thấy trong kết quả tìm kiếm. Chưa ai mở trang trực tiếp.
- Quy tắc "bỏ domain nếu mở lại không đúng tổ chức" **không thể áp dụng** (không có domain nào được mở ra để kết luận đúng/sai). Lệnh giao việc nói bỏ domain "không xác minh được"; tôi diễn giải điều kiện bỏ là "mở lại và thấy sai", nên **giữ nguyên đủ 20 domain** theo AC-T3a-1 (gồm đủ 20 domain ở 7.2) và ghi trung thực mức xác minh vào trường `verification` của từng mục ("Mức xác minh: tìm kiếm giới hạn domain ... Chưa mở trực tiếp trang."). Nếu orchestrator muốn chỉ giữ domain đã mở được, whitelist hiện tại sẽ rỗng, cần quyết định của người giao task.
- Việc cần làm tiếp: QC (AC-T3a-1, gạch QC thủ công) mở lại ít nhất 5 `evidenceUrl` ở môi trường có mạng; nên mở cả 20 nếu được rồi cập nhật `verification` thành "đã mở trang".

Bảng xác minh theo mục:

| Domain | Cách đã xác minh | Develop mở lại được? |
|---|---|---|
| 20 domain ở 7.2 (mae.gov.vn, khuyennongvn.gov.vn, gov.vn, vaas.vn, favri.org.vn, vnua.edu.vn, hcmuaf.edu.vn, huaf.edu.vn, coa.ctu.edu.vn, fao.org, rhs.org.uk, worldveg.org, extension.umn.edu, extension.psu.edu, extension.umd.edu, extension.oregonstate.edu, extension.illinois.edu, ifas.ufl.edu, ctahr.hawaii.edu, agrilifeextension.tamu.edu) | WebSearch giới hạn domain của người phân tích (2026-12-08) | Không (proxy 403 cho cả 20) |
| Kiểm tự động (mọi mục) | test: `evidenceUrl` là https và hostname thuộc chính `domain`; đủ trường; tier 1/2; `.edu` >= 3 nhãn; chỉ `gov.vn` là gov-wide; không có domain mục 7.3 | Có (chạy trong `npm test`) |

## Sửa file phân tích (theo chỉ đạo)

`docs/pipeline/t3a-schema-noi-dung/01-phan-tich.md` được commit kèm 3 sửa câu chữ: (1) dòng ~251 "AC-T3a-1 mục (g)" -> "gạch QC thủ công ở cuối AC-T3a-1"; (2) dòng ~288 chỉ giữ ý "mọi mục ở 7.2 đều có `evidenceUrl` thấy thật trong kết quả tìm kiếm"; (3) dòng ~576 fixture x3: lấy một Source `fao.org` đúng tier 2 rồi đặt `tier: 1`, mã `TIER_MISMATCH`.

## Commit

1. `docs`: file phân tích (kèm 3 sửa trên).
2. `chore`: thêm `zod` 4.6.7 (exact, devDependencies). Lock file chỉ đổi 1 dòng (zod đã có sẵn trong lock).
3. `feat`: schema, whitelist, validate 3 pha, fixture, test (src/content).
4. `feat`: R11 `src/domain/measure.ts`, plugin build, `validate:content`, test đọc đĩa/plugin/hygiene.
5. `docs`: README content, domain, README gốc.
6. `docs`: develop log này.

## File thêm/sửa

Thêm:
- `src/content/schema/` (primitives, measure + bảng đơn vị, source, plant, bundle, whitelist, index kiểu).
- `src/content/validate/` (errors + định dạng 9.1, urls = `checkSourceUrl`/`matchWhitelist`, whitelist = pha 0, structure = pha 1 Zod + ánh xạ mã lỗi, relations = pha 2, validateContent, index) và test: `validateContent.test.ts` (đối chứng, P1-P12, toàn bộ fixture FAIL, thông báo lỗi), `urls.test.ts` (43 ca + tier/gov-wide/chọn mục dài nhất), `whitelist.test.ts` (fixture 12.8 + kiểm whitelist thật).
- `src/content/schema/schema.test.ts` (ràng buộc schema: key lạ, Key, Text, stages >= 3, bắt buộc, LocalDate).
- `src/content/whitelist/source-whitelist.json` (20 domain), `src/content/data/{meta.json,sources.json,plants/.gitkeep}` (rỗng hợp lệ), `src/content/index.ts` (chỉ `export type`).
- `src/content/__fixtures__/` (`validBundle.ts`, `fixtures.ts`, `whitelistFixtures.ts`): chỉ test import.
- `src/domain/measure.ts` + `measure.test.ts`.
- `tools/content/` (`today`, `readContentFromDisk`, `validateFromDisk`, `vite-plugin-validate-content`, `testing` (helper test), và test: đọc đĩa, plugin bằng `build()` thật của Vite, dữ liệu thật, hygiene, today).

Sửa:
- `package.json` (+`zod`, +script `validate:content`), `package-lock.json`.
- `vite.config.ts` (plugin `validateContentPlugin()`, project Vitest `content` môi trường node, `ui` loại `src/content`, `src/domain`).
- `tsconfig.node.json` (+`tools/**/*.ts`), `eslint.config.js` (globals Node cho `tools/**/*.ts`; chỉ thêm vào mảng `files` sẵn có, không đụng rule biên lưu trữ T2).
- `src/content/README.md`, `src/domain/README.md`, `README.md`.

## Quyết định/lệch nhỏ so với file phân tích (để review chú ý)

- Đường dẫn trong `ContentError.path` là `string[]` (đoạn chỉ số đã đặt tên dạng `[gieo-hat]`), không phải `(string|number)[]`. Hiển thị theo đúng 9.1.
- Mã lỗi thêm `FILE_UNEXPECTED` (file lạ trong `plants/`), vì bảng 9.2 không có mã cho ca này mà 12.7 yêu cầu "lỗi".
- Phân loại mã `WL_*` mà phân tích không nêu rõ: `verification` ngắn hơn 20 ký tự và thiếu `organization`/`reason`/`verification`/`evidenceUrl` -> `WL_FIELD_MISSING`; `tier: 3`, `verifiedAt` tương lai/sai định dạng, key lạ -> `WL_SCHEMA_INVALID`; `evidenceUrl` dùng http hoặc khác domain -> `WL_EVIDENCE_MISMATCH`; subdomain khác tier với mục cha -> `WL_DOMAIN_DUPLICATE`. Khi `domain` đã lỗi thì bỏ qua kiểm `evidenceUrl` (tránh lỗi dây chuyền).
- Fixture P6 tách thành P6a-d (một fixture một URL) vì mỗi URL cần một Source riêng. P3-P5, P7, P9, P12 dựng trên `validBundle()` (đã chứa đồng thuận, gov.vn, offset min 0, CC-BY).
- Fixture FAIL tổng cộng: 24 + 34 (b1-b9, c, d, e) + 7 + 12 + 18 + 30 (x1-x28, x24 tách a/b/c) = 125, đủ theo mục 12; test đếm số lượng từng nhóm.
- `validate:content` chạy `vitest run --project content --silent=false tools/content/real-content.test.ts` (một test dữ liệu thật). `--silent=false` cần thiết vì môi trường này mặc định ẩn console.log của test.
- Các import trong `src/content/**`, `src/domain`, `tools/**` có đuôi `.ts`: để Vite không in cảnh báo `configLoader: 'native'` khi `vite.config.ts` nạp plugin (mọi file trong chuỗi import của config phải có đuôi). Hai tsconfig đã bật `allowImportingTsExtensions`.
- Nếu pha 0/đọc đĩa có lỗi thì chỉ báo các lỗi đó (không validate tiếp) để tránh lỗi dây chuyền.

## Lệnh đã chạy thật và kết quả (trên branch, sau commit cuối của mã)

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | exit 0 |
| `npm run format:check` | exit 0 ("All matched files use Prettier code style") |
| `npm run typecheck` | exit 0 |
| `npm test` | 24 file, 562 test pass (gồm 257 test content, 47 domain, 28 tools; T1/T2 không hồi quy) |
| `npm run validate:content` | `[nội dung] Hợp lệ: 0 cây, 0 nguồn, 0 khối có nguồn, contentVersion 1`, exit 0 |
| `npm run test:e2e` | exit 0: 102 passed, 18 skipped (skip theo project do `test.skip` có sẵn của T2) |
| `npm run build` (chạy sau e2e) | exit 0, log có `[nội dung] Hợp lệ: 0 cây, 0 nguồn, 0 khối có nguồn, contentVersion 1` |
| `grep -rli "__PLANT_CARE_E2E__" dist/` | exit=1 (không thấy) |
| `grep -rl "cay-mau-kiem-thu" dist/` | exit=1 (không thấy) |
| `grep -rli "zod" dist/` | exit=1 (không thấy) |

Không chạy `npm ci` (dùng `node_modules` sẵn có; `npm install --save-exact zod@4.6.7` đã cập nhật lock).

## Tự kiểm tra ngược (sửa tạm dữ liệu cho sai rồi hoàn tác)

1. Thêm `src/content/data/plants/thu.json` (`slug: "thu"`, `overview` bỏ key `sources`) + `sources.json` có nguồn hợp lệ:
   - `npm run validate:content`: exit 1, in `[nội dung] SOURCES_MISSING | cây=thu | khối=overview | trường=sources | khối thiếu key sources`.
   - `npm run build`: exit 1, thông báo có đúng dòng trên (`dist/` không bị ghi đè).
2. Đổi URL một nguồn thành `https://fao.org.evil.com/x`: `npm test` fail 3 test (test dữ liệu thật, hygiene cây mẫu...), `npm run build` exit 1 với `DOMAIN_NOT_WHITELISTED | nguồn=fao-gieo-hat | trường=url`.
3. Đổi domain `vaas.vn` trong whitelist thành `edu.vn`: `validate:content` fail với `[whitelist] WL_DOMAIN_TOO_GENERIC | domain=edu.vn | trường=domain`.
4. Đã hoàn tác cả ba (`git status` sạch, `validate:content` lại báo hợp lệ).

## Điểm cần review đặc biệt

- Whitelist: xem cảnh báo đầu file (chưa ai mở trang trực tiếp).
- `structure.ts`: ánh xạ lỗi Zod sang mã dự án bằng cách tra dữ liệu thô theo `path` (missing/empty/sai kiểu). Phụ thuộc hình dạng issue của Zod 4.6.7 (đã ghim, test fixture x21 xác nhận Zod báo cả key lạ lẫn thiếu key).
- `relations.ts`: Measure kiểm theo bảng 5.3.2 (`positiveMin` cho `stage.duration`/`daysToHarvest`; offset cho phép 0).
- R-3 (con số trong văn bản tự do) vẫn chưa được máy kiểm, đúng như phân tích.

---

# Vòng 2 - cập nhật whitelist theo xác minh của điều phối viên

Nguồn thay đổi: tin nhắn của điều phối viên (agent chạy pipeline). Review vòng 1 (`03-review-log.md`, REVISION_NEEDED) chỉ có 2 mục CẦN SỬA, cả hai được xử lý ở vòng này: (1) AC-T3a-1 chưa xác minh thật: điều phối viên đã xác minh bằng web-search, develop cập nhật `verification`/`evidenceUrl`/`verifiedAt` và bỏ `gov.vn` bare (không có bằng chứng); (2) `whitelist.test.ts` cứng "đủ 20 domain": đã đổi thành "mọi domain thuộc danh sách 7.2, không trùng, không thuộc 7.3" (số domain nay là 19). Không còn lỗi review nào khác. Không đụng sang T3b.

## Nguồn xác minh whitelist (thay cho cảnh báo của vòng 1)

Điều phối viên tự xác minh bằng WebSearch giới hạn theo domain ngày 2026-12-08 (develop vẫn không có web, không tự kiểm lại được). Develop chỉ ghi lại đúng những gì điều phối viên báo đã thấy:

- 19 domain được giữ: mae.gov.vn, khuyennongvn.gov.vn, vaas.vn, favri.org.vn, vnua.edu.vn, hcmuaf.edu.vn, huaf.edu.vn, coa.ctu.edu.vn, fao.org, rhs.org.uk, worldveg.org, extension.umn.edu, extension.psu.edu, extension.umd.edu, extension.oregonstate.edu, extension.illinois.edu, ifas.ufl.edu, ctahr.hawaii.edu, agrilifeextension.tamu.edu.
- Mỗi mục: `verification` bắt đầu cụm "web-search" kèm thông tin điều phối viên nêu (vd vaas.vn: trang vẫn ghi trực thuộc Bộ NN&PTNT cũ; agrilifeextension.tamu.edu: evidence là trang ấn phẩm làm vườn chứ không phải trang giới thiệu), `verifiedAt` = 2026-12-08. (Trường `verification` phải >= 20 ký tự theo validator nên không ghi riêng "web-search".)
- `evidenceUrl` đổi theo kết quả thấy thật: ifas.ufl.edu -> `https://sfyl.ifas.ufl.edu/who-we-are/history-of-ufifas-extension/` (subdomain của ifas.ufl.edu), ctahr.hawaii.edu -> `https://www.ctahr.hawaii.edu/about/history.php`. Các mục còn lại giữ `evidenceUrl` cũ (điều phối viên xác nhận trùng URL ở mục 7.2). Test vẫn kiểm hostname của `evidenceUrl` thuộc `domain`.
- **Đã bỏ `gov.vn` (bare)**: không có evidenceUrl xác nhận và domain quá rộng. Whitelist thật hiện **không có mục `gov-wide`**. Validator vẫn hỗ trợ `scope: "gov-wide"` (chỉ cho `gov.vn`) và `GOV_UNIT_MISSING` để dùng khi cần. Nguồn gov.vn cụ thể thêm sau bằng mục riêng kèm bằng chứng.

## Thay đổi mã và test

- `src/content/whitelist/source-whitelist.json`: 19 mục như trên.
- `src/content/validate/whitelist.test.ts`: bỏ "đủ 20 domain", thay bằng "mọi domain thuộc danh sách 7.2, không trùng"; thêm test gov.vn bare KHÔNG có trong whitelist, không có mục gov-wide, mọi mục có "web-search" và `verifiedAt` 2026-12-08. Test "không có domain mục 7.3" giữ nguyên.
- Fixture dùng nguồn `sonnmt.hanoi.gov.vn` (S4, P7, x4 `GOV_UNIT_MISSING`) cần một mục gov-wide: thêm `whitelistWithGovWide()` trong `src/content/__fixtures__/whitelistFixtures.ts` (whitelist thật + mục `gov.vn` giả lập, chỉ dùng trong test). `validateContent.test.ts`, `urls.test.ts` và `tools/content/testing.ts` (ghi whitelist tạm cho test đọc đĩa/plugin) dùng nó. Thêm 2 test chứng minh whitelist **thật** từ chối `sonnmt.hanoi.gov.vn` (`DOMAIN_NOT_WHITELISTED`).
- `src/content/README.md`: ghi rõ whitelist hiện không có `gov.vn`.
- File phân tích `01-phan-tich.md` (mục 7.2, AC-T3a-1 nói 20 domain) **không sửa**: đó là tài liệu của người phân tích; việc bỏ gov.vn là quyết định của điều phối viên ghi ở đây. Review/QC cần hiểu AC "đủ 20 domain" nay là 19.

## Lệnh đã chạy (sau thay đổi)

| Lệnh | Kết quả |
|---|---|
| `npm run lint` / `format:check` / `typecheck` | exit 0 |
| `npm test` | 24 file, 566 test pass |
| `npm run validate:content` | `Hợp lệ: 0 cây, 0 nguồn, 0 khối có nguồn, contentVersion 1` |
| `npm run test:e2e` | exit 0 (102 passed, 18 skipped có sẵn) |
| `npm run build` (sau e2e) | exit 0 |
| grep `__PLANT_CARE_E2E__`, `cay-mau-kiem-thu`, `zod` trong `dist/` | cả ba exit=1 |
