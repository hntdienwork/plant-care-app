# Vườn Nhà - Ứng dụng hỗ trợ trồng cây (Plant Care MVP)

Ứng dụng web (SPA) hướng dẫn trồng rau, gia vị ở ban công cho người mới. Giao diện tiếng Việt, ưu tiên điện thoại, dữ liệu lưu trên trình duyệt (không cần tài khoản).

> Trạng thái hiện tại (T8): có thư viện cây, cây của tôi, lịch việc, trang Hôm nay, nhật ký có ảnh, sao lưu và khôi phục (dữ liệu lưu trên trình duyệt), cài lên màn hình chính, mở được khi mất mạng và báo khi có bản mới (PWA). Chẩn đoán sẽ được thêm ở các task sau.

**URL staging:** _(chưa có - sẽ cập nhật sau khi kết nối Vercel)_

## Công nghệ

Vite + React + TypeScript (strict) + Tailwind CSS, React Router, Dexie (IndexedDB), ESLint + Prettier, Vitest (unit), Playwright (e2e). Deploy tĩnh lên Vercel.

## Yêu cầu môi trường

- **Node.js 22** (xem `.nvmrc`; nếu dùng nvm: `nvm use`) và **npm 10** trở lên.
- Git.
- Để chạy e2e: trình duyệt Chromium cho Playwright (xem mục [Chạy e2e](#chạy-test-e2e-playwright)).

## Cài đặt và chạy ở máy cá nhân

```bash
git clone <địa-chỉ-repo> plant-care-app
cd plant-care-app
npm ci
npm run dev
```

Mở trình duyệt tại **http://localhost:5173**. App mở vào trang "Hôm nay".

Nếu cổng 5173 đang bận, lệnh `npm run dev` sẽ báo lỗi (không tự đổi cổng). Hãy tắt chương trình đang dùng cổng đó rồi chạy lại.

## Các lệnh (npm scripts)

| Lệnh                       | Việc làm                                                                                                  |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| `npm run dev`              | Chạy dev server tại http://localhost:5173                                                                 |
| `npm run lint`             | ESLint toàn bộ mã nguồn, test và file cấu hình. Có warning hay error đều fail                             |
| `npm run format`           | Prettier định dạng lại toàn bộ file                                                                       |
| `npm run format:check`     | Prettier chỉ kiểm tra, file sai định dạng thì fail                                                        |
| `npm run typecheck`        | `tsc` không emit cho mã nguồn (`tsconfig.app.json`) và config + test (`tsconfig.node.json`)               |
| `npm test`                 | Vitest chạy unit test một lần (không watch)                                                               |
| `npm run test:e2e`         | Playwright: build bản có hook e2e và chạy `tests/e2e`, rồi chạy `npm run test:pwa`                        |
| `npm run test:pwa`         | Build bản phát hành rồi chạy bộ test PWA (`tests/pwa`) trên chính bản đó                                  |
| `npm run pwa:icons`        | Vẽ lại `public/icons/*.png` từ `public/favicon.svg`. Chỉ chạy tay khi đổi favicon, rồi commit PNG         |
| `npm run validate:content` | Đọc `src/content/data` + whitelist và validate (in dòng thống kê hoặc các dòng lỗi, lỗi thì thoát khác 0) |
| `npm run build`            | Typecheck, validate nội dung, rồi build production ra `dist/`. Lỗi type hoặc nội dung sai thì build fail  |
| `npm run preview`          | Phục vụ `dist/` tại **http://localhost:4173** (cổng cố định). Cần chạy `npm run build` trước              |

Kiểm tra đầy đủ trước khi gửi code:

```bash
npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:e2e && npm run build
```

Phần đầu của `npm run test:e2e` build ra `dist/` **có hook kiểm thử** (`VITE_E2E_HOOKS=true`), phần sau build lại bản thường. Nếu phần đầu có test fail hoặc bạn chạy riêng `npx playwright test`, `dist/` vẫn là bản có hook. Vì vậy luôn chạy `npm run build` **sau** e2e (như lệnh trên) trước khi dùng `dist/`. Kiểm tra bản build thường không chứa hook:

```bash
grep -rl "__PLANT_CARE_E2E__" dist/ ; echo "exit=$?"   # phải là exit=1 (không có file nào)
```

### Biến môi trường

| Biến             | Dùng ở                                           | Ý nghĩa                                                                                                               |
| ---------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `VITE_E2E_HOOKS` | Lúc build. Chỉ `playwright.config.ts` đặt `true` | `true`: gắn `window.__PLANT_CARE_E2E__` (bộ repository) để e2e đọc/ghi dữ liệu. **Không** đặt khi build bản phát hành |

## Chạy test e2e (Playwright)

- Máy mới cần cài trình duyệt Chromium cho Playwright **một lần**:

  ```bash
  npx playwright install chromium
  ```

  (Trên Linux thiếu thư viện hệ thống thì dùng `npx playwright install --with-deps chromium`.)

- Chạy: `npm run test:e2e`. Chạy riêng một file: `npx playwright test <tên file>`, với bộ PWA thêm `--config playwright.pwa.config.ts` (chạy `npm run build` trước). Không cần tự mở server: Playwright tự chạy `npm run build && npm run preview` ở cổng 4173, nên cổng này phải đang trống.
- Test chạy trên Chromium với 3 cỡ màn hình: điện thoại 360x640, 1024x768 và 1440x900. Một số test chỉ cần chạy ở 1 cỡ màn hình (đóng/mở lại trình duyệt, chờ mở DB quá 10 giây) nên được bỏ qua (skipped) ở các cỡ còn lại.
- **Bộ PWA** (`tests/pwa`) chạy trên bản phát hành vì bản có hook không đăng ký service worker. Mỗi test tự mở một server tĩnh đọc `rewrites` và `headers` từ `vercel.json`, tắt được (giả mất mạng) và đổi được sang bản build khác (giả có bản mới).
- Phiên bản `@playwright/test` được ghim cố định (1.63.0) để khớp với trình duyệt đã cài sẵn trong container của pipeline. Nếu nâng phiên bản, phải cài lại trình duyệt tương ứng.

## Cấu trúc thư mục

```
public/                  file tĩnh: favicon, manifest và icon của app cài lên máy
src/
  main.tsx               điểm vào: mở dữ liệu (IndexedDB) rồi render router
  app/                   khung app: mở dữ liệu + màn đang tải/lỗi (AppRoot), route, layout, bottom nav, thông báo bản mới (UpdateBanner)
  pages/                 các trang: Hôm nay, Cây của tôi, nhật ký, thư viện, Cài đặt và trang 404
  components/            component UI, chia theo phần: library/, my-plants/, schedule/, journal/, settings/ (sao lưu, khôi phục, xoá, cách cài app)
  lib/                   tiện ích chung (tên app, document.title, định dạng/tìm kiếm thư viện)
  styles/                CSS gốc, Tailwind
  data/                  tầng dữ liệu người dùng. UI chỉ import từ entry công khai src/data (index.ts)
    backup/              định dạng file sao lưu: viết, đọc, kiểm
    repositories/        interface repository, implementation IndexedDB (Dexie) và in-memory. Xem README trong thư mục
  content/               nội dung tĩnh: schema (Zod), whitelist nguồn, validate, dữ liệu data/ (T3b thêm cây), accessor library.ts (T4). Xem README trong thư mục
  domain/                logic nghiệp vụ thuần: số liệu (R11), ngày, tiến trình cây, engine lịch việc (care-schedule.ts)
  features/              dịch vụ dùng repository: my-plants/ (cây của tôi), schedule/ (đồng bộ lịch, trạng thái Hôm nay, hoàn tác), journal/ (nhật ký và ảnh), backup/ (sao lưu, khôi phục, đồng bộ nhiều tab), pwa/ (đăng ký service worker, cập nhật bản mới)
tools/
  content/               mã chỉ chạy ở Node: đọc nội dung từ đĩa, Vite plugin validate-content, test dữ liệu thật
  pwa/                   mẫu service worker (sw.js), Vite plugin sinh dist/sw.js, vẽ icon, đọc vercel.json cho test
tests/
  e2e/                   test Playwright trên bản có hook (*.spec.ts)
  pwa/                   test Playwright trên bản phát hành: mất mạng, cập nhật, cài đặt
docs/                    tài liệu phân tích, log pipeline
vercel.json              cấu hình Vercel: SPA fallback về index.html (trừ đường dẫn của file), header Cache-Control
```

Quy tắc của từng thư mục nằm trong README của thư mục đó.

### Quy ước test

- **Unit test** đặt **cạnh mã nguồn** trong `src/`, tên `*.test.ts` hoặc `*.test.tsx`. Vitest chạy `src/**/*.test.{ts,tsx}` và `tools/**/*.test.ts`.
  - Test tầng dữ liệu (`src/data/**/*.test.ts`) chạy ở môi trường `node` (project `data`).
  - Test nội dung và logic thuần (`src/content/**`, `src/domain/**`) và `tools/**/*.test.ts` chạy ở `node` (project `content`).
  - Các test còn lại chạy ở `jsdom` (project `ui`).
- **E2E test** đặt trong `tests/e2e/`, tên `*.spec.ts`. Test cần service worker đặt trong `tests/pwa/`.

## PWA: chạy khi mất mạng và cập nhật

- `npm run build` sinh `dist/sw.js` (service worker, SW) từ `tools/pwa/sw.js`, kèm danh sách mọi file của bản build. Chỉ bản phát hành đăng ký SW, `npm run dev` và bản có hook e2e thì không.
- SW lưu sẵn mọi file, thiếu hay sai một file thì không cài và bản cũ tiếp tục chạy. Dữ liệu người dùng (IndexedDB, `localStorage`) không bao giờ bị SW đụng tới.
- Bản mới cài xong thì **chờ**. App hiện "Có bản mới của app", bấm "Cập nhật" mới chuyển. Tab khác chỉ được báo, không tự tải lại.
- **Không đổi URL `/sw.js`** và không đặt cache dài cho nó: máy đã cài sẽ không nhận được bản mới.
- Đã chạy `npm run preview` hay mở bản phát hành ở `http://localhost:4173` thì SW còn ở lại trong trình duyệt đó. Muốn bỏ: DevTools > Application > Service workers > Unregister.

### Gỡ service worker khi có sự cố

SW đã cài nằm trên máy người dùng, nên deploy lại bản cũ **không** gỡ được nó. Cách gỡ là phát hành một `sw.js` tự gỡ:

1. Trong `vite.config.ts`, đổi `serviceWorkerPlugin()` thành `serviceWorkerPlugin({ remove: true })`. `dist/sw.js` khi đó là `tools/pwa/sw-remove.js`: xoá kho file của app rồi huỷ đăng ký.
2. Kiểm: `npm run build`, rồi `grep -c unregister dist/sw.js` phải khác 0.
3. Deploy như bình thường. Máy người dùng nhận bản tự gỡ ở lần mở app kế tiếp khi có mạng. Tab đang mở hiện thông báo tải lại. App sau đó chạy như web thường (không mở được khi mất mạng), dữ liệu còn nguyên.
4. Sửa xong thì bỏ `{ remove: true }` và deploy lại: SW được cài như lần đầu.

Giữ bản tự gỡ đủ lâu, vì chỉ máy có mở app trong thời gian đó mới được gỡ.

## Đưa app lên Vercel (staging)

Phần này dành cho người không rành kỹ thuật. Chỉ cần làm **một lần**. Sau khi kết nối xong, mỗi lần có code mới được đẩy (push) lên nhánh chính (`main`) của repo GitHub, Vercel sẽ **tự động** build và cập nhật trang web, không cần làm lại các bước dưới đây.

> Giao diện Vercel có thể thay đổi tên nút theo thời gian. Mỗi bước dưới đây có ghi mục đích, nếu không thấy đúng tên nút thì hãy tìm nút có ý nghĩa tương tự.

### Điều kiện cần

1. Có **tài khoản GitHub**, và trên đó đã có **repo chứa code của app này** (đội phát triển sẽ đẩy code lên và báo tên repo cho bạn).
2. Có **tài khoản Vercel** (gói miễn phí Hobby là đủ). Nếu chưa có, đăng ký ở bước 1 bên dưới bằng chính tài khoản GitHub.

### Các bước

1. **Đăng nhập Vercel bằng GitHub.** Mở https://vercel.com, bấm **Log In** (hoặc **Sign Up** nếu chưa có tài khoản), chọn **Continue with GitHub**, rồi đăng nhập GitHub nếu được hỏi.
   _Mục đích: để Vercel biết bạn là chủ các repo trên GitHub._
2. **Mở màn hình tạo dự án mới.** Ở trang Dashboard của Vercel, bấm nút **Add New...** (góc trên bên phải) rồi chọn **Project**.
3. **Cấp quyền cho Vercel đọc repo.** Ở mục **Import Git Repository**:
   - Nếu chưa thấy repo của app trong danh sách, bấm **Install** (lần đầu) hoặc **Adjust GitHub App Permissions** (đã từng cài).
   - Một cửa sổ GitHub hiện ra. Ở phần **Repository access**, chọn **Only select repositories**, chọn đúng repo của app, rồi bấm **Install** (hoặc **Save**).
   - _Mục đích: chỉ cho Vercel đọc đúng repo này, không đụng tới repo khác._
4. **Chọn repo.** Quay lại Vercel, repo của app đã hiện trong danh sách. Bấm nút **Import** ở dòng của repo đó.
5. **Kiểm tra cấu hình build.** Màn hình **Configure Project** (hoặc **New Project**) hiện ra. Kiểm tra các giá trị sau. Thường Vercel tự nhận ra đây là dự án Vite và điền sẵn. Ngoài ra file `vercel.json` trong repo sẽ được dùng khi build, nên nếu màn hình này hiện hơi khác bảng dưới thì cũng không sao:

   | Mục trên giao diện                                             | Giá trị đúng                                                                                    |
   | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
   | **Project Name**                                               | Tên tuỳ chọn, viết thường, không dấu (vd `vuon-nha`). Tên này sẽ thành phần đầu của địa chỉ web |
   | **Framework Preset**                                           | **Vite**                                                                                        |
   | **Root Directory**                                             | `./` (để nguyên)                                                                                |
   | **Build Command** (trong mục **Build and Output Settings**)    | `npm run build`                                                                                 |
   | **Output Directory** (trong mục **Build and Output Settings**) | `dist`                                                                                          |
   | **Install Command** (trong mục **Build and Output Settings**)  | `npm ci` (hoặc để mặc định)                                                                     |
   | **Environment Variables**                                      | Không cần thêm gì                                                                               |
   - **Node.js Version:** không cần chỉnh. App đã khai báo Node 22 trong `package.json` (mục `engines`), và Vercel ưu tiên giá trị này hơn ô **Node.js Version** trong Settings.
   - Không bật **Vercel Analytics** hay **Speed Insights** (app không gửi dữ liệu ra ngoài).

6. **Bấm Deploy.** Bấm nút **Deploy** và chờ khoảng 1-2 phút. Khi xong, Vercel hiện màn hình chúc mừng (**Congratulations!**) kèm ảnh chụp trang web.

### Lấy URL staging và gửi cho đội phát triển

1. Bấm **Continue to Dashboard** (hoặc mở dự án từ Dashboard).
2. Ở mục **Domains** của dự án, sẽ có địa chỉ dạng **`https://<tên-dự-án>.vercel.app`**. Đây là URL staging.
   - Dùng địa chỉ trong mục **Domains**, **không** dùng địa chỉ dài có chuỗi ký tự ngẫu nhiên (đó là bản deploy riêng lẻ và có thể đòi đăng nhập Vercel).
3. Copy URL đó và gửi lại cho đội phát triển.

### Tự kiểm tra nhanh sau khi deploy

1. Mở URL staging: phải thấy app với tiêu đề **"Hôm nay"** và thanh điều hướng 4 mục ở dưới.
2. Mở `https://<tên-dự-án>.vercel.app/library/rau-den`: phải thấy trang **"Rau dền"** (chi tiết cây trong thư viện, có mục "Nguồn tham khảo").
3. Ở trang đó, bấm **tải lại trang** (F5 hoặc nút tải lại của trình duyệt): vẫn phải thấy đúng trang của app, **không** phải trang báo lỗi `404: NOT_FOUND` màu đen trắng của Vercel.
4. Mở `https://<tên-dự-án>.vercel.app/khong-ton-tai`: phải thấy trang **"Không tìm thấy trang"** của app (tiếng Việt, có nút "Về trang Hôm nay").
5. Mở `https://<tên-dự-án>.vercel.app/assets/khong-co.js`: phải là trang lỗi `404` của Vercel, **không** phải app.

### Gặp lỗi thường gặp

- **Build bị lỗi (Deployment failed / Build failed):** đổi Node trong Settings sẽ không có tác dụng vì app đã tự khai báo Node 22. Copy phần log lỗi (tab **Deployments** > bản deploy bị lỗi > **Build Logs**) và gửi cho đội phát triển.
- **Tải lại một trang sâu (vd `/library/rau-den`) thì gặp trang `404: NOT_FOUND` của Vercel:** kiểm tra repo trên GitHub có file `vercel.json` ở thư mục gốc (cùng chỗ với `package.json`). Nếu thiếu, báo đội phát triển. Sau khi file có trong repo, Vercel tự deploy lại.
- **Mở URL thì bị đòi đăng nhập Vercel:** bạn đang dùng địa chỉ của một bản deploy riêng lẻ. Dùng địa chỉ trong mục **Domains** (dạng `https://<tên-dự-án>.vercel.app`).

### URL staging

- URL: https://plant-care-app-eosin.vercel.app
- Ngày kết nối: 2026-12-07

## Ghi chú

- Repo **không** chứa token, secret hay cấu hình cá nhân của Vercel. Thư mục `.vercel/` (tạo ra nếu dùng Vercel CLI trên máy) đã nằm trong `.gitignore`.
- Chỉ cấu hình cho Vercel (`vercel.json`), không có cấu hình cho host khác.
- Dữ liệu người dùng lưu trong IndexedDB của trình duyệt, tên DB cố định `vuon-nha` (**không được đổi**, đổi là mất dữ liệu). Quy tắc tầng dữ liệu và migration: `src/data/repositories/README.md`.
- Plan tổng thể: `docs/pipeline/plant-care-mvp/01-phan-tich.md`.
