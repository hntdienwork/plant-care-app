# Develop log - T1 Khởi tạo dự án & khung app

## Vòng 1 (2026-12-07)

- Branch: `feature/t1-khoi-tao-du-an` (tách từ `main` @ `c4a4ce5`). Chưa push, chưa deploy.
- File phân tích: `docs/pipeline/t1-khoi-tao-du-an/01-phan-tich.md`

### Commit

| Commit | Nội dung |
|---|---|
| `de3a152` | chore: scaffold Vite + React + TS strict + Tailwind, ESLint, Prettier, Vitest, scripts, Node 22 |
| `cc1ff79` | feat: routing, layout, bottom nav, placeholder, 404 tiếng Việt + unit test |
| `2d4c955` | test: e2e Playwright (AC-T1-3, AC-T1-4a, AC-T1-5, console sạch) |
| `4fe6493` | feat: `vercel.json` SPA fallback + unit test cấu hình |
| `a3af8a0` | style: Prettier cho `index.html`, `tsconfig.node.json` |
| `49f9976` | docs: README tiếng Việt + README các thư mục giữ chỗ |
| (docs) | develop log này + file phân tích T1 |

### File đã thêm

Cấu hình / công cụ:
- `package.json`, `package-lock.json` (registry npmjs.org), `.nvmrc` (`22`), `engines.node = "22.x"`, `engines.npm = ">=10"`.
- `tsconfig.json` (references), `tsconfig.app.json` (src, strict, DOM), `tsconfig.node.json` (vite/playwright/eslint config + `tests/**`, strict, `checkJs`).
- `vite.config.ts` (React + Tailwind v4 plugin, `base: '/'`, cấu hình Vitest: jsdom, chỉ `src/**/*.test.{ts,tsx}`).
- `eslint.config.js` (flat config: `@eslint/js` + `typescript-eslint` recommended + react-hooks + react-refresh + eslint-config-prettier).
- `.prettierrc`, `.prettierignore` (bỏ qua `dist`, report, `package-lock.json`, `docs/pipeline/`).
- `.gitignore` (có `.vercel/`, `.env*`, `dist/`, `test-results/`, `playwright-report/`).
- `playwright.config.ts`: Chromium, 3 project `mobile-360` (360x640, isMobile, hasTouch), `desktop-1024`, `desktop-1440`; `webServer` = `npm run build && npm run preview` (cổng 4173, `reuseExistingServer: false`).
- `vercel.json`: `framework: vite`, `installCommand: npm ci`, `buildCommand: npm run build`, `outputDirectory: dist`, `rewrites: [{ source: "/(.*)", destination: "/index.html" }]`.

App:
- `index.html` (`<html lang="vi">`, `viewport-fit=cover`, favicon local), `public/favicon.svg`.
- `src/main.tsx` (createBrowserRouter), `src/styles/index.css` (Tailwind, font hệ thống, biến `--bottom-nav-height`).
- `src/app/routes.tsx` (danh sách route dùng chung cho app và unit test), `src/app/AppLayout.tsx`, `src/app/BottomNav.tsx`, `src/app/nav-items.ts`.
- `src/pages/`: `TodayPage`, `MyPlantsPage`, `PlantDetailPage`, `LibraryPage`, `LibraryPlantPage`, `SettingsPage`, `NotFoundPage`.
- `src/components/PagePlaceholder.tsx`, `src/components/icons.tsx` (4 icon SVG tự vẽ, `aria-hidden`).
- `src/lib/app-info.ts` (tên app tạm: **Vườn Nhà**), `src/lib/document-title.ts`, `src/lib/useDocumentTitle.ts`.
- Thư mục giữ chỗ (chỉ README, không có code): `src/data/repositories/README.md` (A1, A2), `src/content/README.md` (A4 + chính sách nguồn 7.5), `src/domain/README.md` (A3).
- `README.md` tiếng Việt.

Test:
- Unit (colocate trong `src/`): `src/lib/document-title.test.ts`, `src/app/nav-items.test.ts`, `src/app/routes.test.tsx`, `src/vercel-config.test.ts` - 4 file, 17 test.
- E2E: `tests/e2e/helpers.ts`, `tests/e2e/layout.spec.ts`, `tests/e2e/routing.spec.ts` - 24 test x 3 viewport = 72 test.

### Phiên bản chính (ghim cố định)

react 19.2.8, react-dom 19.2.8, react-router 7.18.7, vite 8.4.1, @vitejs/plugin-react 6.3.1, tailwindcss + @tailwindcss/vite 4.3.5, typescript 6.0.3, eslint 10.16.0, typescript-eslint 8.74.0, prettier 3.10.2, vitest 5.1.2, jsdom 31.0.1, @testing-library/react 16.3.3, **@playwright/test 1.63.0** (khớp trình duyệt chromium-1243 có sẵn trong container ở `/opt/pw-browsers`).

Lý do chọn:
- TypeScript 6.0.x thay vì 7.x: `typescript-eslint` 8.74 chỉ hỗ trợ `typescript <6.1.0`.
- react-router 7 (không dùng 8.x mới): API v7 ổn định, engines `node >=20`, tránh rủi ro trên Vercel.
- Không cài Dexie, Zod, vite-plugin-pwa, Vercel CLI, thư viện icon hay font ngoài.

### Đối chiếu tiêu chí nghiệm thu

| Tiêu chí | Cách đáp ứng |
|---|---|
| Routes mục 5 | `src/app/routes.tsx`. `/` dùng `<Navigate replace>` sang `/today`. `*` trong layout nên 404 vẫn có bottom nav. `/today/abc`, `/abc/xyz`, `/my-plants/a/b` rơi vào 404 |
| Placeholder | h1 tiếng Việt + "Tính năng đang được xây dựng." + `document.title` = "<Tên trang> - Vườn Nhà". Chi tiết hiển thị id/slug trong `data-testid="plant-id"` / `"library-slug"` |
| 404 | h1 "Không tìm thấy trang", câu giải thích, link "Về trang Hôm nay" tới `/today` |
| Bottom nav | `<nav aria-label="Điều hướng chính">`, 4 `NavLink` đúng thứ tự, icon + nhãn, active: chữ đậm + màu xanh + nền icon + `aria-current="page"` (NavLink tự gắn, trang con làm mục cha active). Vùng chạm ≥ 44px (`min-h-11 min-w-11`, thực tế ~90x64px ở 360px). `whitespace-nowrap`, không `truncate` |
| Không che nội dung, safe-area | Nav `fixed` + `pb-[env(safe-area-inset-bottom)]`; `<main>` đệm dưới `calc(var(--bottom-nav-height) + env(safe-area-inset-bottom) + 1.5rem)`; `viewport-fit=cover` |
| Desktop ≥ 1024 | Giữ bottom nav, nội dung `max-w-3xl` căn giữa, nav `max-w-xl` căn giữa |
| Tương phản AA | Nhãn nav thường `slate-600` / active `green-800` trên nền trắng, heading `slate-900` trên `slate-50` (đều > 7:1) |
| Không gọi dịch vụ ngoài | Font hệ thống, icon SVG nội bộ, không analytics. Có e2e kiểm tra không có request ra origin khác |
| FR4 / AC-T1-4a | `vercel.json` hợp lệ, rewrite `/(.*)` -> `/index.html`. Vercel chỉ áp dụng rewrite khi không có file tĩnh khớp (filesystem trước), nên `/assets/*`, `/favicon.svg` không bị rewrite. Không có `netlify.toml`/`_redirects`. `.vercel/` trong `.gitignore` |
| FR5 | `base: '/'`, `dist/index.html` tham chiếu `/assets/...` tuyệt đối |
| FR6 | README mục "Đưa app lên Vercel (staging)": điều kiện cần, 6 bước đánh số (tên nút + mục đích), bảng giá trị (Vite, `npm run build`, `dist`, `npm ci`, Node 22.x), lấy URL trong **Domains**, tự kiểm tra `/library/rau-muong` + reload + `/khong-ton-tai`, auto-deploy khi push nhánh chính, "Gặp lỗi thường gặp", chỗ trống ghi URL staging (cả ở đầu README) |
| Quy ước test | Unit colocate `src/**/*.test.{ts,tsx}`, e2e `tests/e2e/*.spec.ts`. Đã kiểm: `vitest list` không có file e2e, `playwright test --list` không có file `.test.ts` |

### Lệnh đã chạy và kết quả

Chạy trên **bản clone sạch** của branch (`git clone` -> thư mục mới không có `node_modules`/`dist`), Node v22.23.5, npm 10.9.9:

| Lệnh | Kết quả |
|---|---|
| `npm ci` | OK, 0 vulnerabilities |
| `npm run lint` | exit 0 |
| `npm run format:check` | exit 0 ("All matched files use Prettier code style!") |
| `npm run typecheck` | exit 0 |
| `npm test` | exit 0 - 4 file, 17 test pass |
| `npm run build` | exit 0 - `dist/index.html`, `dist/assets/index-*.js` (~287 kB, gzip ~92 kB), `index-*.css` (~9 kB) |
| `npm run test:e2e` | exit 0 - **72 passed** (~43s), tự build + preview, dùng Chromium có sẵn, không tải trình duyệt |
| `npm run dev` | Mở được `http://localhost:5173/`, `/library/rau-muong` trả `index.html` có `lang="vi"` |

Kiểm tra ngược (AC-T1-2), làm tạm trên bản clone rồi hoàn tác:

| Thay đổi tạm | Kết quả |
|---|---|
| Thêm file có lỗi type (`const x: number = 'abc'`) | `typecheck` exit 2, `build` exit 2 |
| Thêm unit test sai (`expect(1).toBe(2)`) | `npm test` exit 1 |
| Thêm biến không dùng | `lint` exit 1 (`@typescript-eslint/no-unused-vars`) |
| Thêm file sai định dạng | `format:check` exit 1 |
| Sửa heading mong đợi trong e2e thành sai | Playwright báo 1 failed |

Kiểm tra trực quan: chụp màn hình 360x640 (`/library/rau-muong`) và 1440x900 (`/khong-ton-tai`) trên bản preview, bố cục đúng, nhãn đủ, mục "Thư viện" active ở trang con.

### Điểm cần review chú ý

1. **AC-T1-4b chưa làm (đúng phân công):** chưa push, chưa kết nối Vercel. Việc `vercel.json` hoạt động đúng chỉ chứng minh được trên staging thật. E2E chạy trên `vite preview` (có sẵn SPA fallback) nên chỉ chứng minh app tự xử lý routing đúng.
2. **Tên nút trên giao diện Vercel** trong README viết theo hiểu biết hiện có (Log In / Continue with GitHub / Add New... > Project / Import / Configure Project / Build and Output Settings / Deploy / Domains / Settings > Build and Deployment > Node.js Version). Mỗi bước có ghi mục đích để người dùng tự tìm nút tương đương nếu giao diện đã đổi. Không kiểm chứng được trên giao diện thật trong container.
3. **`reuseExistingServer: false`** trong Playwright: cổng 4173 phải trống khi chạy `test:e2e` (đã ghi trong README). Chọn vậy để chắc chắn luôn test trên bản build mới nhất.
4. **`engines.node = "22.x"`**: npm chỉ cảnh báo (không chặn) nếu chạy Node khác; Vercel dùng giá trị này để chọn Node 22.
5. **`.prettierignore` bỏ qua `docs/pipeline/`** vì đây là file do các agent pipeline viết, không nên để `format:check` fail vì định dạng của tài liệu đó. README gốc và README các thư mục vẫn được Prettier kiểm tra.
6. Tên app "Vườn Nhà" là tạm thời (giả định trong phân tích), đổi tại `src/lib/app-info.ts` (và `index.html`, `tests/e2e/helpers.ts`).
7. Commit đầu (`de3a152`) có `tsconfig.node.json` liệt kê `playwright.config.ts` trước khi file đó được commit ở `2d4c955`; không ảnh hưởng trạng thái cuối của branch.
