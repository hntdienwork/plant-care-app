# QC log - T7 Nhật ký và ảnh - vòng 1

```
STATUS: QC_PASSED
```

- Commit kiểm: `102fbce` (main, merge `feature/t7-nhat-ky-va-anh`), `HEAD == origin/main` lúc kiểm.
- Nguồn chân lý: `docs/pipeline/t7-nhat-ky-va-anh/01-phan-tich.md` và AC-T7-1..7 trong `docs/pipeline/plant-care-mvp/01-phan-tich.md`.
- Không tìm thấy lỗi chặn.
- **AC-T7-5b: Chưa kiểm, chờ anh Dien.** Theo phân tích, mục này không chặn merge, nhưng phải điền trước khi phát hành v0.1. AC-T7-5 gốc vì vậy **chưa đóng**.
- Spec QC độc lập: `tests/e2e/qc-t7-independent.spec.ts`, 14 test x 3 viewport (360 / 1024 / 1440). Không dùng helper/fixture của develop: tạo cây qua form, đọc kho bằng IndexedDB thuần, so cả mã băm của từng ảnh.

## Lệnh

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | pass |
| `npm run format:check` | pass |
| `npm run typecheck` | pass |
| `npm test` | pass 4/4 lần: 49 file, 998 test |
| `npm run test:e2e` (1 lần đầy đủ, có spec QC) | **652 passed, 20 skipped, 0 failed** (6,1 phút). Spec QC 42/42 |
| `npm run build` (sau e2e) | pass, không cảnh báo chunk: index 173,01 kB, vendor 379,62 kB. `dist/` không có hook e2e. Không đặt `chunkSizeWarningLimit` |

20 skipped bằng số ở QC T5 và T6, đều ở spec T2 và T5. Diff T7 không thêm `skip`/`only`/`fixme`.

## Bảng Pass/Fail

"QC" = spec QC độc lập. "Unit"/"E2E dev" = test có sẵn, đã chạy lại và pass ở vòng này; QC không viết lại.

| AC | KQ | Bằng chứng |
|---|---|---|
| AC-T7-1a | Pass | QC: URL, h1, title, nav, ngày hôm nay; ghi chú 2 dòng, "12,5", 3 ảnh; đúng trong kho và sau tải lại |
| AC-T7-1b | Pass | QC: 2000 ký tự (NFD có emoji) lưu được, 2001 bị báo và không bị cắt. Unit: đủ trường hợp, CRLF |
| AC-T7-1c | Pass | QC: 6 giá trị sai báo tại trường; "12,5", "0", "1000", rỗng lưu được. Unit: "12.5" |
| AC-T7-1d | Pass | QC: rỗng, ngày mai, 1999-12-31 bị chặn; 2000-01-01 được; mục có ngày thành tương lai vẫn sửa được. Unit: 2026-02-30 |
| AC-T7-1e | Pass | QC: rỗng, chỉ chiều cao, toàn khoảng trắng bị chặn; chỉ ghi chú hoặc chỉ ảnh lưu được |
| AC-T7-1f | Pass | QC: 2026-12-31T17:30Z ở Asia/Ho_Chi_Minh và UTC, ngày lưu không lệch |
| AC-T7-1g | Pass | QC: qua nửa đêm ngày không đổi, chọn ngày mới lưu được |
| AC-T7-1h | Pass | QC: bấm Lưu 3 lần liền ra 1 mục (ghi mới), không nhân ảnh (sửa). Back/Forward không về form đã gửi, thông báo không hiện lại |
| AC-T7-2a | Pass | QC: 2 file lỗi đúng tên và lý do, 2 file tốt được thêm; đúng 10 MB nhận, 10 MB + 1 byte báo lỗi |
| AC-T7-2b | Pass | QC: 7 ảnh nhận 5, nêu tên 2 file dư, khoá cả hai lối, bỏ 1 thì chọn lại được; file lỗi không chiếm chỗ |
| AC-T7-2c | Pass | QC: chưa Lưu thì kho ảnh trống; Huỷ và bỏ ảnh không để ảnh thừa |
| AC-T7-3a | Pass | QC: 3000x2000 ra 1600x1067, thumbnail 400x267; 300x200 giữ nguyên |
| AC-T7-3b | Pass | QC: EXIF hướng 3, 6, 8 đúng 4 góc ở cả hai bản, `width`/`height` sau xoay, không còn EXIF/GPS. Chỉ trên Chromium |
| AC-T7-4a, 4c | Pass | QC: 7 mục, chuyển giai đoạn thật qua giao diện, 2 mục cùng ngày khác nhãn; sửa chữ giữ nhãn, đổi ngày tính lại |
| AC-T7-4b | Pass | Unit. QC: đủ các mốc, hai lần chuyển trong một ngày. Hai dòng StageHistory trùng chỉ có Unit |
| AC-T7-4d | Pass | QC: ngày trước khi có cây. E2E dev: giai đoạn không còn trong thư viện |
| AC-T7-4e | Pass | QC: bản lớn 1600 px vừa khung, đúng tỉ lệ, trước/sau, Tab không ra ngoài, Esc và Đóng trả focus về đúng thumbnail |
| AC-T7-4f | Pass | QC: bỏ ảnh giữa, thêm ảnh, đổi chữ; ảnh bị bỏ mất khỏi kho; Huỷ thì toàn bộ kho không đổi |
| AC-T7-4g | Pass | QC: Huỷ/Esc không đổi, xác nhận thì mất mục và ảnh, mục khác còn. Unit (contract): giữ ảnh dùng chung |
| AC-T7-4h | Pass | QC: xem và phóng to được, không có nút ghi/sửa, hai URL báo chỉ xem |
| AC-T7-4i | Pass | QC: xoá cây có 2 mục, 3 ảnh; cây khác, nhật ký và byte ảnh của nó không đổi |
| AC-T7-4j | Pass | QC: cây lạ, mục lạ, mục của cây khác, `/my-plants/a/b` |
| AC-T7-4k | Pass | QC: 25 mục ghi qua form, thấy 20 rồi 25, nút biến mất |
| AC-T7-4l | Pass | QC: ảnh byte hỏng và ảnh thiếu bản ghi, ở dòng thời gian và form sửa |
| AC-T7-5a | Pass | QC: thuộc tính hai lối ở trang ghi, chọn cộng dồn. E2E dev: trang sửa |
| **AC-T7-5b** | **Chưa kiểm, chờ anh Dien** | Không có Chrome Android và Safari iOS thật. Cả 5 dòng của bảng trong phân tích còn trống |
| AC-T7-6 | Pass | QC: nguyên văn ở dòng thời gian, form sửa, tên file lỗi; không alert, URL không thành link |
| AC-T7-7a | Pass | QC: hạn mức thật qua CDP, hồ sơ trên đĩa; đúng thông báo, form còn nguyên, toàn bộ kho và byte ảnh không đổi; bỏ ảnh nặng thì lưu được. E2E dev: bỏ hạn mức rồi lưu lại |
| AC-T7-7b, 7c | Pass | Unit (contract, 2 implementation) |
| AC-T7-7d | Pass | QC: 2 tab thật, cây kết thúc / cây bị xoá / mục bị xoá: báo đúng, form còn nội dung, kho không đổi. Unit: FR-28 |
| AC-T7-8 | Pass | E2E dev (40 mục, 200 ảnh, < 1 giây) |
| AC-T7-9 | Pass | QC: form, chi tiết, hộp thoại không tràn ngang ở 3 viewport với 2000 ký tự liền và tên file dài; vùng chạm ≥ 44 px. Đã xem ảnh chụp ở 360 và 1024 |
| AC-T7-10 | Pass | QC: console sạch, không request ngoài. E2E dev: object URL về 0 |
| AC-T7-11 | Pass | Schema version vẫn 2; diff nội dung, `docs/content-sources.md`, `package*.json` rỗng |
| AC-T7-12 | Pass | Bộ đầy đủ xanh. Kỳ vọng cũ chỉ đổi ở `t5-detail` (AC-T5-5e) và 2 dòng `qc-t5-independent`, đúng bảng cho phép |
| AC-T7-13 | Pass | Xem mục Lệnh |

Thử thêm, đều đạt: 2 tab cùng ghi một lúc ra đúng 2 mục và 2 ảnh; 2 tab cùng sửa mục chỉ có ảnh thì không lưu thành mục trống (lỗi vòng 1 của review).

## Góp ý không chặn

1. FR-10: file **hỏng** nằm sau khi đã đủ 5 ảnh được liệt kê ở "Chưa thêm" thay vì có dòng lỗi riêng (thấy khi đọc `JournalPhotosField.tsx`). Người dùng vẫn biết file nào chưa vào. Nên ghi vào phân tích là chấp nhận.
2. Hai tab cùng sửa một mục có nội dung: lần lưu sau thắng, ảnh tab kia vừa thêm bị xoá im lặng. Đúng G1, nhưng nên có ticket cảnh báo "mục đã đổi ở nơi khác", vì chưa có sao lưu.
