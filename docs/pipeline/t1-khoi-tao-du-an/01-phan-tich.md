# Phân tích T1 - Khởi tạo dự án & khung app (M1)

> Plan gốc: `docs/pipeline/plant-care-mvp/01-phan-tich.md` (mục 0, 8, 9, 11). Tài liệu này chỉ áp dụng cho T1.
> Trạng thái: **ĐÃ CHỐT**. Host staging: **Vercel**. Quy trình deploy: xem AC-T1-4b.

## 1. Mục tiêu

Tạo bộ khung SPA (Vite + React + TypeScript + Tailwind) chạy được, có routing, layout với bottom nav, các trang placeholder, trang 404 tiếng Việt, đủ công cụ chất lượng (lint, format, typecheck, Vitest, Playwright) và cấu hình deploy tĩnh lên Vercel. Đây là nền để T2, T3a, T3b và các task sau phát triển song song mà không phải sửa lại cấu trúc.

Người dùng của task: các agent develop/review/qc ở các task sau và người dùng cuối (xem được khung app trên staging).

## 2. Phạm vi

### 2.1. Trong phạm vi T1
1. Khởi tạo dự án Vite + React + TypeScript (strict) + Tailwind CSS.
2. ESLint + Prettier, typecheck bằng `tsc` (không emit).
3. Vitest (unit) có ≥ 1 test mẫu. Playwright (e2e) có các test cho AC-T1-3, AC-T1-4a, AC-T1-5.
4. React Router (client-side) với danh sách routes ở mục 5.
5. Layout chung: vùng nội dung + bottom nav 4 mục (Hôm nay / Cây của tôi / Thư viện / Cài đặt).
6. Trang placeholder tiếng Việt cho từng route. Trang 404 tiếng Việt của app.
7. Cấu hình SPA fallback cho **Vercel** (`vercel.json`).
8. README tiếng Việt: yêu cầu môi trường, cài đặt, chạy dev, danh sách scripts, chạy e2e, và mục **hướng dẫn kết nối repo GitHub với Vercel** (xem FR6).
9. Các thư mục giữ chỗ cho repository (A1), nội dung tĩnh (A4), logic thuần (A3), mỗi thư mục có README ngắn mô tả mục đích và quy tắc.
10. `package-lock.json` được commit. Khai báo phiên bản Node yêu cầu (Node 22).

### 2.2. Ngoài phạm vi T1 (để dành cho task sau)
| Không làm | Task |
|---|---|
| Interface repository, Dexie/IndexedDB, in-memory repo, contract test, migration, persistent storage, lint rule cấm import Dexie | T2 |
| Schema nội dung, Zod, whitelist nguồn, validate trong test/build, logic R11 | T3a |
| Nội dung cây thật, `docs/content-sources.md` | T3b |
| Nội dung thật của thư viện, tìm kiếm/lọc, 404 cho slug không tồn tại, mục "Nguồn tham khảo" | T4 |
| Màn chào mừng, form tạo cây, chi tiết cây thật | T5 |
| Logic lịch, "Việc hôm nay" thật, badge trên bottom nav, chọn trang mặc định theo số cây | T6 |
| Nhật ký, ảnh | T7 |
| PWA (manifest, service worker, offline), sao lưu/khôi phục | T8 |
| Lighthouse score (đo ở T10), dark mode, i18n đa ngôn ngữ | T10 / ngoài MVP |
| Cấu hình Netlify, GitHub Pages hay host khác | Không làm (đã chốt Vercel) |
| Push lên GitHub, tạo repo, kết nối Vercel | **Không phải việc của develop**. Orchestrator push, người dùng kết nối Vercel (AC-T1-4b) |

Không cài thêm dependency phục vụ các task trên (vd: Dexie, Zod, vite-plugin-pwa) trong T1. Không thêm Vercel CLI hay token/secret nào vào repo.

## 3. Cấu trúc thư mục đề xuất

Develop có thể đổi tên chi tiết nếu có lý do, nhưng phải giữ đủ các vùng trách nhiệm dưới đây và ghi lại trong README.

```
plant-care-app/
├─ public/                     # file tĩnh
├─ src/
│  ├─ main.tsx                 # entry
│  ├─ app/                     # khung app: router, layout, bottom nav
│  ├─ pages/                   # placeholder từng trang + trang 404
│  ├─ components/              # component UI dùng chung
│  ├─ data/
│  │  └─ repositories/         # GIỮ CHỖ cho A1/A2 (T2). Chỉ có README.md
│  ├─ content/                 # GIỮ CHỖ cho nội dung tĩnh + whitelist (A4, T3a/T3b). Chỉ có README.md
│  ├─ domain/                  # GIỮ CHỖ cho logic thuần (A3, T3a/T6). Chỉ có README.md
│  ├─ lib/                     # tiện ích chung (nếu cần)
│  └─ styles/                  # CSS gốc, Tailwind
├─ tests/
│  └─ e2e/                     # test Playwright
├─ docs/
├─ vercel.json                 # SPA rewrite cho Vercel
├─ playwright.config.ts
├─ vite.config.ts / vitest config
├─ eslint.config.js, .prettierrc
├─ tsconfig*.json
├─ .nvmrc hoặc "engines" trong package.json   # Node 22
├─ package.json, package-lock.json
└─ README.md
```

Quy tắc cho các thư mục giữ chỗ:
- `src/data/repositories/README.md`: ghi rõ A1 (UI chỉ truy cập dữ liệu người dùng qua interface repository, mọi phương thức trả Promise, không component nào gọi Dexie/IndexedDB trực tiếp) và A2.
- `src/content/README.md`: ghi rõ A4 (nội dung chỉ đọc, truy cập qua module riêng) và chính sách nguồn ở mục 7.5 plan gốc.
- `src/domain/README.md`: ghi rõ A3 (module thuần, không phụ thuộc React/IndexedDB, nhận "ngày hôm nay" làm tham số).
- Các thư mục này **không chứa code thực thi** trong T1.
- Unit test colocate trong `src/` (`*.test.ts(x)`) hoặc trong `tests/unit/`. Chọn một cách và ghi trong README. Vitest không được chạy nhầm file trong `tests/e2e/`, Playwright không được chạy nhầm file unit.

## 4. npm scripts cố định

Tên các script sau là **hợp đồng cố định** cho review/qc và các task sau. Mọi lệnh phải chạy không tương tác, tự thoát, exit code 0 khi pass và khác 0 khi fail.

| Script | Yêu cầu |
|---|---|
| `npm run dev` | Chạy dev server ở localhost |
| `npm run lint` | ESLint toàn bộ mã nguồn và test. Có warning/error thì exit khác 0 (vd `--max-warnings=0`) |
| `npm run format` | Prettier ghi đè định dạng |
| `npm run format:check` | Prettier chỉ kiểm tra, sai định dạng thì exit khác 0 |
| `npm run typecheck` | `tsc` không emit, kiểm tra cả mã nguồn, test và file config |
| `npm test` | Vitest chạy một lần (không watch) |
| `npm run test:e2e` | Playwright. **Tự build và tự khởi động `preview`** (không cần mở server thủ công), chạy test trên bản build production |
| `npm run build` | Build production ra `dist/`. Typecheck lỗi thì build fail |
| `npm run preview` | Phục vụ `dist/` ở localhost, cổng cố định ghi trong README |

Lưu ý môi trường:
- Container có sẵn Playwright 1.63 và trình duyệt. Phiên bản `@playwright/test` phải tương thích để dùng được trình duyệt có sẵn, **`npm run test:e2e` không được yêu cầu tải trình duyệt từ mạng ngoài npm/GitHub**. README ghi lệnh cài trình duyệt cho máy khác (vd `npx playwright install chromium`).
- Tối thiểu chạy e2e trên Chromium. Project viewport điện thoại (360px) bắt buộc có.
- `npm run build` phải chạy được trên Vercel với cấu hình mặc định cho Vite (Node 22, build command `npm run build`, output `dist`).

## 5. Routes và placeholder

| Route | Nội dung T1 | Ghi chú |
|---|---|---|
| `/` | Chuyển hướng (replace) sang `/today` | T6 sẽ đổi logic mặc định |
| `/today` | Placeholder, tiêu đề "Hôm nay" | |
| `/my-plants` | Placeholder, tiêu đề "Cây của tôi" | |
| `/my-plants/:plantId` | Placeholder chi tiết cây, hiển thị id nhận từ URL | T5 thay bằng trang thật |
| `/library` | Placeholder, tiêu đề "Thư viện cây" | |
| `/library/:slug` | Placeholder chi tiết cây thư viện, hiển thị slug từ URL. **Chấp nhận mọi slug** | T4 sẽ trả 404 cho slug không tồn tại. Dùng cho test deep link |
| `/settings` | Placeholder, tiêu đề "Cài đặt" | |
| Mọi URL khác | Trang 404 của app | Vd `/khong-ton-tai`, `/abc/xyz`, `/today/abc` |

Yêu cầu chung cho placeholder:
- Có tiêu đề trang (heading cấp 1) tiếng Việt và 1 dòng mô tả "Tính năng đang được xây dựng" (hoặc tương đương, tiếng Việt).
- `document.title` thay đổi theo trang, tiếng Việt (vd "Hôm nay - <tên app>").
- Trang 404: heading tiếng Việt (vd "Không tìm thấy trang"), câu giải thích ngắn, link quay về "Hôm nay". Bottom nav vẫn hiển thị.

Bottom nav:
- Đúng 4 mục theo thứ tự: Hôm nay (`/today`), Cây của tôi (`/my-plants`), Thư viện (`/library`), Cài đặt (`/settings`). Mỗi mục có icon + nhãn chữ.
- Mục đang active được đánh dấu cả bằng hình (màu/đậm) và `aria-current="page"`. Trang con (vd `/library/rau-muong`) làm mục cha active.
- Là landmark `<nav>` có nhãn truy cập tiếng Việt.

## 6. Yêu cầu chức năng

1. FR1: App khởi tạo theo stack ở mục 8 plan gốc, TypeScript strict.
2. FR2: Có đủ scripts ở mục 4.
3. FR3: Có routes, placeholder, 404 và bottom nav theo mục 5.
4. FR4: Có `vercel.json` ở gốc repo với SPA rewrite: mọi đường dẫn không khớp file tĩnh được trả về `/index.html`. File tĩnh trong `dist/` (JS, CSS, ảnh) vẫn được phục vụ bình thường, không bị rewrite. Không có file cấu hình Netlify hay host khác.
5. FR5: Asset được tham chiếu bằng đường dẫn tuyệt đối từ gốc, để mở URL sâu (vd `/library/rau-muong`) vẫn tải được JS/CSS.
6. FR6: README tiếng Việt có mục **"Đưa app lên Vercel (staging)"**, viết cho người không rành kỹ thuật, gồm:
   - Điều kiện cần: tài khoản GitHub đã có repo chứa code này, tài khoản Vercel (đăng ký bằng GitHub).
   - Các bước đánh số, mỗi bước một thao tác, ghi đúng tên nút/menu trên giao diện Vercel: đăng nhập Vercel bằng GitHub, cấp quyền cho Vercel truy cập repo, import repo, kiểm tra cấu hình build, bấm Deploy.
   - Các giá trị cần điền hoặc kiểm tra: Framework Preset = Vite, Build Command = `npm run build`, Output Directory = `dist`, Install Command = `npm ci` (hoặc mặc định), Node.js Version = 22.x.
   - Cách lấy URL staging (dạng `https://<tên>.vercel.app`) và gửi lại cho đội phát triển.
   - Cách tự kiểm tra nhanh sau khi deploy: mở `https://<tên>.vercel.app/library/rau-muong`, bấm tải lại trang, phải thấy trang của app chứ không phải trang 404 của Vercel.
   - Ghi chú: sau khi kết nối, mỗi lần có code mới được push lên nhánh chính thì Vercel tự deploy lại, không cần làm lại các bước.
   - Mục "Gặp lỗi thường gặp" ngắn: build lỗi do sai phiên bản Node, gặp 404 khi tải lại URL sâu (kiểm tra `vercel.json` có trong repo).
   - Chỗ trống để ghi URL staging sau khi có.
7. FR7: Thư mục giữ chỗ theo mục 3.

## 7. Yêu cầu phi chức năng

- Giao diện tiếng Việt toàn bộ. `<html lang="vi">`. Font hiển thị đúng dấu tiếng Việt.
- Ưu tiên điện thoại. Dùng tốt ở rộng 360px. Vùng chạm của mỗi mục bottom nav ≥ 44x44px (mục 9 plan gốc).
- Bottom nav không che nội dung trang (nội dung cuối trang vẫn cuộn tới được). Tôn trọng safe-area trên iOS.
- Tương phản chữ/nền của bottom nav và heading đạt WCAG AA.
- Không gọi bất kỳ dịch vụ ngoài nào lúc chạy (không analytics, không font/CDN ngoài) để giữ A5 và chuẩn bị offline. Không bật Vercel Analytics/Speed Insights.
- Không có warning/error trong console trình duyệt khi mở các route ở mục 5.
- Repo không chứa token, secret hay file cấu hình cá nhân của Vercel (thư mục `.vercel/` được đưa vào `.gitignore`).

## 8. Tiêu chí nghiệm thu

Giữ nguyên AC-T1-1 đến AC-T1-5 của plan. Các gạch đầu dòng bên dưới là cách kiểm tra cụ thể, không thay thế AC gốc.

- [ ] **AC-T1-1:** Trên máy sạch, làm theo README thì app chạy được ở localhost, giao diện tiếng Việt.
  - Clone repo vào thư mục mới (không có `node_modules`, `dist`), Node 22 + npm 10: chạy `npm ci` thành công, rồi `npm run dev` mở được app ở URL localhost ghi trong README.
  - Mọi lệnh cần thiết đều có trong README, không cần bước ngầm định nào khác.
  - Nhãn bottom nav, heading các trang, trang 404 và `document.title` đều tiếng Việt. `<html lang="vi">`.

- [ ] **AC-T1-2:** Các lệnh lint, typecheck, unit test, e2e test, build đều chạy và pass (mỗi loại có ≥ 1 test mẫu).
  - `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build` đều exit 0 trên repo sạch sau `npm ci`, trong container của pipeline.
  - `npm test` chạy ≥ 1 unit test và báo pass (không pass vì "no tests found").
  - `npm run test:e2e` chạy ≥ 1 test e2e trên bản build preview, không cần khởi động server thủ công, không tải trình duyệt từ mạng.
  - Kiểm tra ngược: thêm tạm một lỗi type thì `typecheck` và `build` fail. Thêm tạm một unit test sai thì `npm test` fail. Thêm tạm biến không dùng thì `lint` fail.

- [ ] **AC-T1-3:** Ở chiều rộng 360px, bottom nav hiện đủ 4 mục, không tràn ngang. Ở ≥ 1024px bố cục không vỡ.
  - Có e2e ở viewport 360x640: đủ 4 mục đúng thứ tự, đều visible, nhãn không bị cắt (không có dấu "..."), `document.documentElement.scrollWidth <= clientWidth` trên mọi route ở mục 5.
  - Mỗi mục bottom nav có kích thước vùng bấm ≥ 44x44px (e2e đo bounding box).
  - Bấm từng mục thì chuyển đúng route, mục đó có `aria-current="page"`.
  - Có e2e ở viewport 1024x768 và 1440x900: không cuộn ngang, 4 mục điều hướng visible và bấm được, nội dung không bị điều hướng che.

- [ ] **AC-T1-4:** Staging truy cập được qua HTTPS. Mở trực tiếp hoặc tải lại một URL sâu (vd `/library/rau-muong`) không bị 404 của host.
  - **AC-T1-4a (develop làm, review/qc kiểm tra trong container):**
    - Có `vercel.json` ở gốc repo, là JSON hợp lệ, có rule rewrite mọi đường dẫn về `/index.html` mà không chặn file tĩnh. Không có file cấu hình Netlify (`netlify.toml`, `_redirects`).
    - `.vercel/` có trong `.gitignore`. Repo không chứa token/secret.
    - Có e2e chạy trên bản build preview: mở trực tiếp `/library/rau-muong` thì thấy heading placeholder thư viện và slug `rau-muong`. Tải lại trang (reload) vẫn thấy đúng nội dung đó, không trắng trang, không có lỗi tải JS/CSS. Tương tự cho `/my-plants/abc`.
    - README có mục "Đưa app lên Vercel (staging)" đáp ứng đủ các ý ở FR6.
  - **AC-T1-4b (deploy thật trên staging):** quy trình theo đúng thứ tự:
    1. **Orchestrator** push code đã qua review lên một repo GitHub thuộc tài khoản của người dùng. Tên repo được orchestrator chốt với người dùng trước khi push. Develop không làm bước này.
    2. **Người dùng** kết nối repo đó với Vercel một lần theo mục hướng dẫn trong README, rồi gửi URL staging (`https://...`) cho orchestrator.
    3. **QC** kiểm tra trên URL staging thật:
       - URL dùng HTTPS, mở được trang `/today` của app.
       - Mở trực tiếp `https://<staging>/library/rau-muong` hiện placeholder thư viện với slug `rau-muong`. Tải lại trang vẫn vậy, không phải trang 404 của Vercel.
       - Mở trực tiếp `https://<staging>/khong-ton-tai` hiện trang 404 tiếng Việt của app (không phải 404 của Vercel).
       - Có thể chạy bằng Playwright trỏ tới URL staging hoặc kiểm tra thủ công. QC ghi lại URL đã kiểm và kết quả.
    4. URL staging được ghi vào README (orchestrator hoặc develop cập nhật sau khi có URL).
  - T1 chỉ được coi là hoàn tất khi cả 4a và 4b đạt. Nếu chưa có URL staging khi chạy QC lần đầu, QC chấm 4a độc lập và ghi 4b là "Chờ người dùng kết nối Vercel", không chấm Pass cho 4b.
  - Lưu ý cho QC: nếu mạng của container không truy cập được `*.vercel.app`, QC ghi rõ và yêu cầu orchestrator nhờ người dùng xác nhận thủ công 3 kiểm tra ở bước 3 (kèm ảnh chụp màn hình).

- [ ] **AC-T1-5:** URL không tồn tại thì hiện trang 404 tiếng Việt của app.
  - Có e2e trên bản build preview: mở trực tiếp `/khong-ton-tai`, `/abc/xyz` và `/today/abc` đều hiện trang 404 của app (heading tiếng Việt, link về "Hôm nay", bottom nav vẫn hiện).
  - Bấm link về "Hôm nay" thì tới `/today`.
  - Mở `/` thì chuyển tới `/today` (không phải 404).

## 9. Giả định / Rủi ro

Giả định:
- Tên hiển thị của app tạm thời do develop chọn (tiếng Việt, ngắn), có thể đổi sau. Không phải yếu tố nghiệm thu.
- Giao diện desktop ≥ 1024px chỉ cần "không vỡ". Bottom nav giữ nguyên hay chuyển sang sidebar là do develop chọn.
- Icon dùng thư viện icon cài qua npm hoặc SVG tự tạo, không tải từ CDN.
- Người dùng dùng gói Vercel miễn phí (Hobby), deploy từ nhánh chính của repo GitHub.

Rủi ro:
- `vite preview` có sẵn SPA fallback, nên e2e trên preview chỉ chứng minh app tự xử lý routing đúng. Việc `vercel.json` hoạt động đúng chỉ được chứng minh ở AC-T1-4b trên staging thật.
- Phiên bản `@playwright/test` lệch với trình duyệt có sẵn trong container sẽ làm `test:e2e` đòi tải trình duyệt và fail do giới hạn mạng.
- Giao diện Vercel có thể đổi tên nút/menu theo thời gian, làm hướng dẫn README lệch thực tế. Giảm thiểu: hướng dẫn mô tả cả mục đích của từng bước, không chỉ tên nút.
- Container QC có thể không truy cập được `*.vercel.app` do giới hạn mạng (chỉ cho npm/pip/GitHub). Đã có phương án xác nhận thủ công ở AC-T1-4b.
- AC-T1-4b phụ thuộc thao tác của người dùng, nên T1 có thể ở trạng thái "xong phần code, chờ staging" một thời gian. Không chặn T2/T3a bắt đầu.
