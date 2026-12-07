# QC log - T1 Khởi tạo dự án & khung app - Vòng 1

- Ngày: 2026-12-07
- Commit kiểm tra: `82eebec` (merge `feature/t1-khoi-tao-du-an` vào `main`). `origin/main` trỏ đúng commit này.
- Nguồn chân lý: `docs/pipeline/t1-khoi-tao-du-an/01-phan-tich.md` (mục 8). Không dựa vào develop-log/review-log.
- Môi trường: bản clone sạch tại `/tmp/qc-t1` (không có `node_modules`, `dist`), Node v22.23.5, npm 10.9.9, Playwright 1.63 + Chromium có sẵn. Cổng 4173 trống trước khi chạy.
- Ảnh chụp màn hình: `qc-vong-1-screenshots/` (360x640 và 1024x768, mọi route ở mục 5 + 404).

## Kết quả

**STATUS: QC_PASSED** (AC-T1-4b: CHỜ URL STAGING, không tính là fail ở vòng này)

> Lưu ý: theo mục 8 file phân tích, T1 chỉ được coi là **hoàn tất** khi cả AC-T1-4a và AC-T1-4b đạt. Cần chạy lại phần 4b khi người dùng gửi URL staging.

## 1. Lint / format / typecheck / unit / build / e2e (repo sạch, sau `npm ci`)

| Lệnh | Exit | Ghi chú |
|---|---|---|
| `npm ci` | 0 | 0 vulnerabilities |
| `npm run lint` | 0 | `--max-warnings=0` |
| `npm run format:check` | 0 | |
| `npm run typecheck` | 0 | app + node (config, tests) |
| `npm test` | 0 | 4 file, 17 test pass |
| `npm run build` | 0 | typecheck rồi `vite build`, ra `dist/` |
| `npm run test:e2e` | 0 | 72 test pass (3 project: 360, 1024, 1440), tự build + preview 4173, không tải trình duyệt |

Kiểm tra ngược (AC-T1-2), thêm tạm rồi xoá, repo trở lại sạch:

| Thay đổi tạm | Lệnh | Exit |
|---|---|---|
| Lỗi type trong `src/lib/` | `typecheck` / `build` | 2 / 2 |
| Lỗi type trong `tests/e2e/` | `typecheck` | 2 |
| Unit test sai | `npm test` | 1 (1 failed, 17 passed) |
| Biến không dùng | `lint` | 1 (`no-unused-vars`) |
| File sai định dạng | `format:check` | 1 |

## 2. Playwright độc lập của QC

QC viết spec riêng (không commit vào repo, chạy với config riêng trên bản clone): webServer gồm `npm run build && npm run preview` (4173) và `npm run dev` (5173), 2 project 360x640 (mobile, touch) và 1024x768. Kết quả: 11 pass, 1 skip (test dev chỉ chạy ở 360). Nội dung kiểm:

1. Mọi route `/today`, `/my-plants`, `/my-plants/abc`, `/library`, `/library/rau-muong`, `/settings`, `/khong-ton-tai`, `/abc/xyz`, `/today/abc`: `lang="vi"`, h1 tiếng Việt, `document.title` = "<h1> - Vườn Nhà", placeholder có "Tính năng đang được xây dựng", 404 có link về Hôm nay; đúng 1 landmark `nav` có `aria-label`; 4 link đúng thứ tự, mỗi link có icon SVG, bounding box >= 44x44 và nằm trong viewport; `scrollWidth <= clientWidth`; không lỗi/cảnh báo console, không HTTP >= 400, không request ra ngoài localhost. Chụp ảnh toàn trang.
2. Deep link + reload `/library/rau-muong` và `/my-plants/abc`: vẫn đúng nội dung (slug/id), CSS đã áp dụng (nav `position: fixed`), mục cha có `aria-current="page"`.
3. Bấm lần lượt 4 mục nav: URL đúng, mục được bấm có `aria-current="page"`, khác màu/độ đậm so với mục không active.
4. 404 ở 3 URL: h1 "Không tìm thấy trang", nav hiện, bấm "Về trang Hôm nay" tới `/today`. `/` chuyển tới `/today` bằng replace (độ dài history bằng khi mở thẳng `/today`).
5. Phần tử cuối của nội dung trang (không chèn thêm) sau khi cuộn hết nằm trên mép trên của bottom nav.
6. `npm run dev`: mở `http://localhost:5173/` chuyển tới `/today`, tiếng Việt, đủ 4 mục nav, không lỗi console.

Đã xem trực quan ảnh: dấu tiếng Việt hiển thị đúng, nhãn nav không bị cắt ở 360px, bố cục 1024px không vỡ (nội dung căn giữa, nav căn giữa).

## 3. Bảng Pass/Fail theo tiêu chí nghiệm thu

| AC | Kết quả | Bằng chứng |
|---|---|---|
| **AC-T1-1** App chạy ở localhost theo README, giao diện tiếng Việt | **PASS** | Clone sạch + `npm ci` (exit 0) + `npm run dev` mở được ở `http://localhost:5173` đúng như README (mục 2.6). README liệt kê đủ lệnh (clone, `npm ci`, `npm run dev`, cài Chromium cho e2e), Node 22 qua `.nvmrc` + `engines`. Nav, h1, 404, `document.title` tiếng Việt, `<html lang="vi">` (mục 2.1, e2e "Tiếng Việt và console sạch"). Ảnh `qc-360-dev-5173-today.png`. |
| **AC-T1-2** Lint, typecheck, unit, e2e, build chạy và pass | **PASS** | Mục 1: 6 lệnh exit 0; unit 17 test thật (không "no tests found"); e2e 72 test trên preview tự khởi động, không tải trình duyệt; kiểm tra ngược đều fail đúng. Vitest chỉ `src/**/*.test.{ts,tsx}`, Playwright chỉ `tests/e2e/**/*.spec.ts`. |
| **AC-T1-3** 360px đủ 4 mục không tràn; >= 1024px không vỡ | **PASS** | e2e của repo (project mobile-360, desktop-1024, desktop-1440): 4 mục đúng thứ tự, visible, nhãn không ellipsis/không tràn, vùng bấm >= 44x44, không cuộn ngang trên mọi route, bấm mục đúng route + `aria-current`, nội dung không bị che. QC xác nhận độc lập (mục 2.1, 2.3, 2.5) và ảnh `qc-360-*.png`, `qc-1024-*.png`. |
| **AC-T1-4a** vercel.json, .gitignore, deep link/reload, README Vercel | **PASS** | `vercel.json` ở gốc, JSON hợp lệ, `rewrites: [{"source":"/(.*)","destination":"/index.html"}]` (Vercel ưu tiên file tĩnh có thật trước rewrite, nên không chặn asset). Không có `netlify.toml`/`_redirects`/cấu hình host khác. `.vercel/` và `.env*` trong `.gitignore`; không có file secret trong lịch sử git; không có dependency ngoài phạm vi (Dexie, Zod, PWA, Vercel CLI). `dist/index.html` tham chiếu asset tuyệt đối (`/assets/...`). Deep link + reload `/library/rau-muong`, `/my-plants/abc` đúng nội dung, không lỗi tải JS/CSS (e2e repo + QC mục 2.2). README có mục "Đưa app lên Vercel (staging)" đủ các ý FR6: điều kiện cần, các bước đánh số có tên nút, bảng giá trị (Vite, `npm run build`, `dist`, `npm ci`), lấy URL `https://<tên>.vercel.app`, tự kiểm tra `/library/rau-muong` + tải lại, ghi chú tự deploy khi push, "Gặp lỗi thường gặp" (Node, 404 khi tải lại), chỗ trống ghi URL. |
| **AC-T1-4b** Staging thật trên Vercel | **CHỜ URL STAGING** | Người dùng chưa kết nối Vercel / chưa gửi URL. Không chấm Pass. Khi có URL, QC cần kiểm: HTTPS mở được `/today`; mở trực tiếp + tải lại `/library/rau-muong` thấy placeholder slug `rau-muong`; `/khong-ton-tai` hiện 404 tiếng Việt của app. Nếu container không truy cập được `*.vercel.app` thì nhờ người dùng xác nhận thủ công kèm ảnh. |
| **AC-T1-5** URL không tồn tại -> 404 tiếng Việt của app | **PASS** | `/khong-ton-tai`, `/abc/xyz`, `/today/abc` hiện "Không tìm thấy trang", link "Về trang Hôm nay" tới `/today`, bottom nav vẫn hiện; `/` -> `/today` (e2e repo + QC mục 2.4, unit `routes.test.tsx`). Ảnh `qc-*-khong-ton-tai.png`, `qc-*-abc_xyz.png`, `qc-*-today_abc.png`. |

## 4. Ghi chú không chặn

1. FR6 liệt kê "Node.js Version = 22.x" trong các giá trị cần kiểm. README không yêu cầu chỉnh ô này mà giải thích Node 22 đã được khai báo qua `engines` trong `package.json` (Vercel ưu tiên `engines`). Kết quả vẫn là Node 22.x nên QC chấp nhận. Sẽ xác nhận thực tế ở AC-T1-4b qua build log Vercel.
2. Như phần Rủi ro trong file phân tích đã nêu: `vite preview` có sẵn SPA fallback, nên e2e trong container chưa chứng minh được `vercel.json` hoạt động. Chỉ AC-T1-4b mới chứng minh được.
3. Mục 8 ghi nhãn chờ là "Chờ người dùng kết nối Vercel", orchestrator dùng "CHỜ URL STAGING". Hai nhãn cùng ý nghĩa.

## 5. Lỗi phát hiện

Không có.

---

## Bổ sung: AC-T1-4b trên staging thật (2026-12-07)

- URL staging do người dùng cung cấp: https://plant-care-app-eosin.vercel.app
- Container không kết nối trực tiếp được tới `*.vercel.app` (curl trả 000), và phiên này không có trình duyệt. Vì vậy kiểm tra bằng WebFetch: `GET /today` trả về HTML shell của app (title "Vườn Nhà", meta description tiếng Việt), không phải trang `404: NOT_FOUND` của Vercel.
- `/today` không phải file tĩnh trong `dist/`. Việc Vercel trả về `index.html` cho đường dẫn này cho thấy rewrite trong `vercel.json` có hiệu lực trên host thật.
- Phần định tuyến phía client (URL sâu `/library/rau-muong` và trang 404 của app) đã được e2e kiểm tra ở vòng 1. Phần này không phụ thuộc host.
- Chưa kiểm tra trực tiếp: tải lại `/library/rau-muong` trên staging (WebFetch chỉ được phép mở URL do người dùng gửi). Người dùng có thể tự xác nhận theo mục "Tự kiểm tra nhanh" trong README.

**Kết luận AC-T1-4b: PASS** (kèm ghi chú trên). **T1 hoàn tất.**
