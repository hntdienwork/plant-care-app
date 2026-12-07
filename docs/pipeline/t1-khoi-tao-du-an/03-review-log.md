# Review log - T1 Khởi tạo dự án & khung app

## Vòng 1 (2026-12-07)

- Branch: `feature/t1-khoi-tao-du-an` @ `2614a52`, so với `main` (`c4a4ce5`). 46 file, +5587 dòng (trong đó `package-lock.json` 4079).
- Đầu vào: `01-phan-tich.md`, `02-develop-log.md`.
- Môi trường: bản clone sạch mới (`git clone` vào `/tmp/review-t1`, không có `node_modules`/`dist`), Node v22.23.5, npm 10.9.9, Chromium của Playwright có sẵn trong container. Cổng 4173 trống.

**STATUS: APPROVED** (phần code, AC-T1-4b ở trạng thái "chờ staging")

### 1. Kết quả chạy lệnh (chạy thật trên bản clone sạch)

| Lệnh | Exit | Kết quả |
|---|---|---|
| `npm ci` | 0 | 0 vulnerabilities, 271 package đều từ `registry.npmjs.org` |
| `npm run lint` | 0 | `eslint . --max-warnings=0`, không có lỗi/cảnh báo |
| `npm run format:check` | 0 | "All matched files use Prettier code style!" |
| `npm run typecheck` | 0 | `tsc` cho `tsconfig.app.json` (src + unit test) và `tsconfig.node.json` (config + e2e) |
| `npm test` | 0 | Vitest 5.1.2: 4 file, **17 test pass** |
| `npm run build` | 0 | Typecheck rồi `vite build`: `dist/index.html`, JS 287.29 kB (gzip 91.67 kB), CSS 9.11 kB |
| `npm run test:e2e` | 0 | Đã xoá `dist` trước khi chạy. Playwright tự build + preview cổng 4173, **72 passed (41.5s)** trên 3 project `mobile-360`, `desktop-1024`, `desktop-1440`, không tải trình duyệt |
| `npm run dev` | - | Lên ở `http://localhost:5173/`, `/library/rau-muong` trả HTML có `lang="vi"`, `/src/main.tsx` trả 200 |
| `npm ls --depth=0` | 0 | Không có peer/missing/invalid |

Kiểm tra ngược (AC-T1-2), thêm file tạm trên bản clone rồi xoá, `git status` sạch sau đó:

| Thay đổi tạm | Kết quả |
|---|---|
| File có lỗi type `const x: number = 'abc'` trong `src/` | `typecheck` exit 2, `build` exit 2 |
| Unit test sai `expect(1).toBe(2)` | `npm test` exit 1 |
| Biến không dùng trong `src/` | `lint` exit 1 (`@typescript-eslint/no-unused-vars`) |
| Biến không dùng trong `tests/e2e/*.spec.ts` | `lint` exit 1, `tsc -p tsconfig.node.json` exit 2 (e2e cũng được lint + typecheck) |
| File sai định dạng | `format:check` exit 1 |
| `vitest list` có file e2e? / `playwright test --list` có file `.test.ts`? | Không / Không (tách đúng) |

### 2. Đối chiếu tiêu chí nghiệm thu

| AC | Kết quả | Dẫn chứng |
|---|---|---|
| **AC-T1-1** Máy sạch theo README chạy được, giao diện tiếng Việt | **Pass** | README dòng 21-28: `git clone`, `npm ci`, `npm run dev`, URL `http://localhost:5173` (cổng cố định `--strictPort`, `package.json:12`). Đã chạy thật trên clone sạch. `index.html:2` `lang="vi"`; nhãn nav (`src/app/nav-items.ts:13-18`), heading, 404 (`src/pages/NotFoundPage.tsx`) và `document.title` (`src/lib/document-title.ts`) đều tiếng Việt; e2e `routing.spec.ts:66` kiểm `lang`, title, console sạch trên cả 7 route |
| **AC-T1-2** lint, typecheck, unit, e2e, build đều pass, mỗi loại ≥ 1 test | **Pass** | Bảng mục 1: tất cả exit 0, 17 unit + 72 e2e thật (không phải "no tests found"). Kiểm tra ngược đều fail đúng. E2E tự build + preview (`playwright.config.ts:36-44`), dùng trình duyệt có sẵn (`@playwright/test` 1.63.0 ghim cố định) |
| **AC-T1-3** 360px đủ 4 mục, không tràn ngang; ≥ 1024px không vỡ | **Pass** | `tests/e2e/layout.spec.ts:8-52` chạy cho 7 route x 3 viewport: đúng thứ tự, visible, bounding box ≥ 44x44, nhãn không tràn/không ellipsis, `scrollWidth <= clientWidth`. `layout.spec.ts:54` bấm từng mục + `aria-current="page"` (đúng 1 mục active). `layout.spec.ts:68` trang con làm mục cha active. `layout.spec.ts:81` nội dung cuối trang không bị nav che. Nav là `<nav aria-label="Điều hướng chính">` (`src/app/BottomNav.tsx:10-13`), có safe-area (`pb-[env(safe-area-inset-bottom)]`, `viewport-fit=cover`) |
| **AC-T1-4a** `vercel.json`, `.gitignore`, e2e deep link + reload, README mục Vercel | **Pass** | `vercel.json` hợp lệ, rewrite `/(.*)` -> `/index.html` (Vercel kiểm filesystem trước rewrite nên `/assets/*`, `/favicon.svg` vẫn phục vụ bình thường), có unit test `src/vercel-config.test.ts`. Không có `netlify.toml`/`_redirects`. `.gitignore:16` có `.vercel/`; quét repo không có token/secret. E2E `routing.spec.ts:16` mở trực tiếp + reload `/library/rau-muong` và `/my-plants/abc`: heading, slug/id, CSS đã áp dụng, không có request lỗi/HTTP ≥ 400/console error. `dist/index.html` tham chiếu `/assets/...` tuyệt đối (FR5). README dòng 93-153 có đủ các ý FR6: điều kiện cần, 6 bước đánh số kèm mục đích, bảng giá trị (Vite, `npm run build`, `dist`, `npm ci`, Node 22.x), lấy URL trong Domains, tự kiểm tra `/library/rau-muong` + reload + `/khong-ton-tai`, auto-deploy khi push `main`, "Gặp lỗi thường gặp", chỗ trống ghi URL |
| **AC-T1-4b** Deploy staging thật trên Vercel | **Chờ staging** | Ngoài phạm vi review vòng này theo chỉ đạo của orchestrator. Làm sau khi merge (orchestrator push, người dùng kết nối Vercel, QC kiểm trên URL thật). Không tính là lỗi |
| **AC-T1-5** URL không tồn tại hiện 404 tiếng Việt | **Pass** | `src/app/routes.tsx:28` `*` nằm trong layout nên 404 có bottom nav. E2E `routing.spec.ts:44` cho `/khong-ton-tai`, `/abc/xyz`, `/today/abc`: heading "Không tìm thấy trang", title, nav 4 mục, bấm "Về trang Hôm nay" tới `/today`. `routing.spec.ts:57` `/` -> `/today` (dùng `<Navigate replace>`). Unit test còn phủ thêm `/my-plants/a/b` |

Các yêu cầu khác trong phân tích:
- Phạm vi (2.2): không cài Dexie, Zod, vite-plugin-pwa, Vercel CLI, thư viện icon hay font ngoài. Đạt.
- Thư mục giữ chỗ (FR7): `src/data/repositories/`, `src/content/`, `src/domain/` chỉ có `README.md`, nội dung đúng A1/A2, A4 + chính sách nguồn 7.5, A3. Đạt.
- Node 22: `.nvmrc` = `22`, `engines.node = "22.x"`. `package-lock.json` đã commit. Đạt.
- Không gọi dịch vụ ngoài: font hệ thống, SVG tự vẽ, có e2e `routing.spec.ts:80` kiểm không có request ra origin khác. Đạt.
- Tương phản: nhãn `slate-600`/`green-800` trên nền trắng, heading `slate-900` trên `slate-50`, đều trên 4.5:1. Đạt.

### 3. Đánh giá các điểm develop nêu

1. **Tên nút giao diện Vercel trong README chưa đối chiếu với giao diện thật:** chấp nhận được. Các tên đang dùng (Log In / Continue with GitHub, Add New... > Project, Import Git Repository, Adjust GitHub App Permissions, Import, Configure Project, Build and Output Settings, Deploy, Continue to Dashboard, Domains, Settings > Build and Deployment > Node.js Version, Deployments > ... > Redeploy) khớp với hiểu biết hiện có của reviewer về giao diện Vercel. Quan trọng hơn, mỗi bước đều có ghi mục đích và README có câu nhắc tìm nút tương tự nếu giao diện đổi, đúng biện pháp giảm thiểu ở mục 9 phân tích. Việc kiểm chứng thật sẽ diễn ra tự nhiên ở AC-T1-4b; nếu người dùng gặp tên nút khác thì cập nhật README lúc đó.
2. **TypeScript 6.0.3:** chấp nhận được. Đã xác minh `typescript-eslint@8.74.0` khai báo peer `typescript >=4.8.4 <6.1.0`, nên dùng TS 7 sẽ lệch peer. TS 6 vẫn đáp ứng "TypeScript strict" của FR1. Phiên bản được ghim, `npm ls` sạch.
3. **react-router 7.18.7 (không dùng 8.x):** chấp nhận được. Plan chỉ yêu cầu "React Router (client-side)", không ghim major. v7 có `engines.node >=20`, dùng `createBrowserRouter` + import từ gói `react-router` (đúng cách của v7). Nâng lên v8 nếu cần có thể làm ở task sau.
4. `reuseExistingServer: false`, `.prettierignore` bỏ `docs/pipeline/`, `engines.node = "22.x"`: hợp lý, đã ghi trong README/develop log.

### 4. Ghi chú không chặn merge (để tham khảo, không bắt buộc sửa ở T1)

- `README.md:146`: vì `package.json` đã có `engines.node = "22.x"`, Vercel ưu tiên giá trị này hơn ô Node.js Version trong Settings. Hướng dẫn "đổi Node.js Version trong Settings" vô hại nhưng có thể không có tác dụng. Có thể thêm một câu "nếu log vẫn báo sai Node, báo đội phát triển" khi cập nhật README ở AC-T1-4b.
- `README.md:114`: câu "Vercel đã tự điền đúng nhờ file `vercel.json`". Thực tế giá trị trong `vercel.json` sẽ ghi đè ô trên giao diện khi build, nhưng màn hình Import có thể không hiện chúng. Có thể đổi thành "dù ô trên giao diện hiện khác, Vercel vẫn dùng cấu hình trong `vercel.json`". Kiểm lại lúc làm AC-T1-4b.
- `vercel.json:7`: rewrite `/(.*)` khiến file tĩnh **không tồn tại** (vd `/assets/index-<hash-cũ>.js` sau khi redeploy) trả `index.html` mã 200 thay vì 404. Không ảnh hưởng T1. Nên xem lại khi làm PWA/service worker ở T8 (vd loại trừ `/assets/` khỏi rewrite).

### 5. CẦN SỬA

Không có.
