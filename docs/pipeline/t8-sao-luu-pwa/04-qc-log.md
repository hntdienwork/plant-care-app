# QC log - T8 Sao lưu, khôi phục và PWA - vòng 1

```
STATUS: QC_PASSED
```

- Commit kiểm: `91712e8` (main, merge `feature/t8-sao-luu-pwa`), `HEAD == origin/main` lúc kiểm.
- Nguồn chân lý: mục 6 của `docs/pipeline/t8-sao-luu-pwa/01-phan-tich.md`.
- Không tìm thấy lỗi chặn.
- **AC-T8-8d: Chưa kiểm, chờ anh Dien.** Không chặn merge, nhưng bảng 6.1 phải điền trước khi phát hành v0.1.
- Spec QC độc lập, không dùng helper thao tác của develop, tạo dữ liệu qua giao diện, đọc kho bằng IndexedDB thuần:
  - `tests/e2e/qc-t8-independent.spec.ts`: 7 test x 3 viewport (360 / 1024 / 1440).
  - `tests/pwa/qc-t8-independent.spec.ts`: 2 test trên bản phát hành có SW. Dùng lại server tĩnh và các bản build của bộ PWA.

## Lệnh

| Lệnh | Kết quả |
|---|---|
| `npm run lint`, `format:check`, `typecheck` | Pass, chạy lại sau khi thêm spec QC vẫn pass |
| `npm test` | 62 file, 1246 test pass |
| `npm run test:e2e` (trọn bộ, trước khi thêm spec QC) | Bộ cũ 701 passed, 22 skipped, 0 failed (5,7 phút). Bộ PWA 18 passed |
| Spec QC e2e, `--repeat-each 3` | 63/63 passed |
| Spec QC PWA, `--repeat-each 4` | 8/8 passed |
| `npm run build` | Pass, index 201,81 kB, vendor 379,62 kB, không cảnh báo chunk |
| `grep -rl "__PLANT_CARE_E2E__" dist/` | exit=1. `dist/` để lại là bản build thường |

- Trọn bộ không chạy lại sau khi thêm spec QC, chỉ chạy hai file mới.
- Diff T8 thêm đúng một `skip`: bài đo NFR-1 chỉ chạy ở 360 px, nên bộ cũ có 22 skipped thay vì 20. Không thêm `only`/`fixme`.
- Các lần chạy nháp đầu của spec QC có lỗi do chính spec (sai tên nút, chuyển trang trước khi màn chào mừng ghi xong), đã sửa spec. Không phải lỗi sản phẩm.

## Bảng Pass/Fail

"QC" = spec QC độc lập. "Unit", "E2E dev", "PWA dev" = test có sẵn, đã chạy lại và pass ở vòng này; QC đối chiếu tên và phạm vi test với AC, không viết lại.

| AC | KQ | Bằng chứng |
|---|---|---|
| AC-T8-1a | Pass | QC: tên file theo ngày thiết bị, chỉ có ASCII, đúng trường, từng bản ghi bằng kho, SHA-256 ảnh khớp; `lastBackupAt` = `exportedAt` |
| AC-T8-1b, 1c | Pass | Unit: `backup-service.test.ts` (múi giờ, ảnh không đọc được, lỗi đọc kho, vượt ngưỡng) |
| AC-T8-1d | Pass | Unit: `SettingsPage.test.tsx` |
| AC-T8-2a | Pass | QC: 3 cây (đang trồng, đã hái, chết), việc đủ 4 trạng thái, 3 ảnh, ghi chú có tiếng Việt, NFD, emoji, xuống dòng. Sao lưu, xoá, khôi phục qua giao diện: 5 bảng bằng nhau sâu, ảnh hiện được, console sạch |
| AC-T8-2b | Pass | Unit (contract, 2 implementation) |
| AC-T8-3a | Pass | QC: tóm tắt đúng số và ngày, có cảnh báo, Huỷ và Esc không đổi kho, xác nhận thì thay hết và đúng thông báo. E2E dev: badge, còn sau tải lại |
| AC-T8-3b | Pass | Unit (contract, 2 implementation) |
| AC-T8-3c | Pass | E2E dev: hạn mức thật qua CDP, hồ sơ trên đĩa. Unit: `BulkError` |
| AC-T8-3d | Pass | Unit. QC: file có `settings: null` thì giữ `welcomeSeenAt` của máy, `lastBackupAt` theo file |
| AC-T8-4a, 4b | Pass | QC: 19 file hỏng, đúng thông báo từng loại, kho và mã băm ảnh không đổi, chọn file tốt ngay sau đó thì được. Unit: đủ các ca còn lại |
| AC-T8-4c | Pass | QC: file schema 1 nhập được, `occurrenceDate = null`, `autoSkipped = false` |
| AC-T8-4d | Pass | QC: `__proto__` trong bản ghi, ảnh SVG. Unit: 3 key ở mọi vị trí, HTML, file > 300 MB |
| AC-T8-4e | Pass | QC: "Thiếu 1 ảnh", khôi phục được, trang cây mở được |
| AC-T8-4f | Pass | QC: tên file. E2E dev: tên cây, ghi chú |
| AC-T8-5a | Pass | QC: 4 cách gõ sai không xoá được (cả khi bấm Enter), 5 cách gõ đúng bật nút, Huỷ không đổi gì, xoá xong 6 bảng rỗng, tải lại vẫn ở màn chào mừng |
| AC-T8-5b | Pass | Unit (contract, 2 implementation) |
| AC-T8-5c | Pass | QC: 2 tab khác (form đang gõ, danh sách cây) tự dựng lại khi khôi phục rồi xoá, 0 lần tải trang, không ghi chữ cũ vào kho mới. Unit: tab đóng băng |
| AC-T8-6 | Pass | QC: 3 thông tin trên trình duyệt thật. Unit: mọi trạng thái, không gọi `persist()` |
| AC-T8-7a | Pass | Unit. QC: ngày 14 chưa, ngày 15 có; tắt ngày D thì D+6 chưa, D+7 có, qua năm mới; chỉ có cây đã kết thúc vẫn nhắc |
| AC-T8-7b | Pass | QC: hiện, "Để sau" ẩn và focus về h1, hiện lại, sao lưu xong thì hết. E2E dev: khôi phục giữ, xoá toàn bộ thì xoá trạng thái tắt |
| AC-T8-7c | Pass | Unit: `local-flags.test.ts` |
| AC-T8-8a | Pass | Unit: `manifest.test.ts` |
| AC-T8-8b | Pass | PWA dev: danh sách lỗi rỗng; đối chứng thiếu icon ra `manifest-missing-suitable-icon` |
| AC-T8-8c | Pass | QC: tắt server, đóng tab, mở tab mới bằng URL sâu, URL lạ ra 404 của app, tạo cây, ghi nhật ký có ảnh, sao lưu, xoá, khôi phục, tải lại vẫn còn |
| **AC-T8-8d** | **Chưa kiểm, chờ anh Dien** | Không có điện thoại thật và bản đã deploy. Cả bảng 6.1 còn trống |
| AC-T8-8e | Pass | Unit: `service-worker.test.ts`. PWA dev: kho chứa mọi file `assets/` |
| AC-T8-8f | Pass | PWA dev: 404, HTML thay JS, bản cũ vẫn phục vụ |
| AC-T8-8g | Pass | Unit: `vercel-config.test.ts`. Chưa kiểm trên Vercel thật (RR7) |
| AC-T8-9a | Pass | QC: hai tab đang gõ, có thông báo, không tải lại, chữ còn nguyên. PWA dev: "Để sau" |
| AC-T8-9b | Pass | QC: đúng 1 lần tải lại, chạy bản mới, cả kho và mã băm ảnh không đổi |
| AC-T8-9c | Pass | QC: tab B không tải lại, chữ còn, lưu được, bấm "Tải lại" thì ra bản mới. PWA dev: chuyển trang |
| AC-T8-9d, 9e, 9f | Pass | PWA dev. Unit: `app-updater.test.ts` (không có SW, quá 5 giây) |
| AC-T8-10a đến 10d | Pass | Unit: contract 2 implementation, 2 kết nối, `plant-service.test.ts` |
| AC-T8-11 | Pass | Câu FR-37 đúng ở mã và 3 file test. Grep ra 0 kết quả |
| AC-T8-12 | Pass | QC: Hôm nay, Cài đặt, 2 hộp thoại ở 3 viewport không tràn ngang, vùng chạm ≥ 44 px, kể cả tên file dài. Đã xem ảnh chụp 360 px. PWA dev: thông báo bản mới. NFR-1 (200 ảnh, khoảng 500 kB mỗi ảnh): đọc file 1,9 giây, ghi 0,25 giây, sao lưu 3,5 giây |
| AC-T8-13 | Pass | QC: console sạch, không request ngoài. PWA dev: trên bản phát hành |
| AC-T8-14 | Pass | `CURRENT_SCHEMA_VERSION` = 2; diff `schema.ts`, `src/content`, `docs/content-sources.md`, `package-lock.json` rỗng; `package.json` chỉ đổi `scripts` |
| AC-T8-15 | Pass | Dòng bị sửa ở test cũ đúng bảng cho phép, không file test nào bị xoá |
| AC-T8-16 | Pass | Xem mục Lệnh |

## Xem bằng mắt ở 360 px

Cài đặt (đầu và cuối trang), hộp thoại khôi phục, banner nhắc ở Hôm nay: không vỡ chữ, không tràn, bottom nav không che nút cuối trang.

## Góp ý không chặn

1. Ô chọn file hiện chữ của trình duyệt ("Choose File", "No file chosen") khi máy để tiếng Anh. Nếu muốn luôn là tiếng Việt thì cần nút riêng bọc ô chọn file.
2. Vừa sao lưu xong, hộp thoại khôi phục vẫn khuyên "Bạn nên bấm Huỷ và sao lưu dữ liệu hiện có trước khi thay." Đúng FR-8, nhưng có thể gây băn khoăn.
