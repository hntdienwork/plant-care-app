# QC log - T6 Lịch chăm sóc & Việc hôm nay - vòng 1

```
STATUS: QC_FAILED
```

- Commit kiểm: `78934df` (main, merge `feature/t6-lich-cham-soc`), `HEAD == origin/main` lúc kiểm.
- Nguồn chân lý: `docs/pipeline/t6-lich-cham-soc/01-phan-tich.md` và AC-T6-1..8 trong `docs/pipeline/plant-care-mvp/01-phan-tich.md`.
- Tóm tắt: **không tìm thấy lỗi chức năng nào trong app**. Fail vì `npm test` đỏ ngẫu nhiên (AC-T6-16): một unit test không ổn định. Chỉ cần sửa test, không cần sửa mã sản phẩm.
- Spec QC độc lập: `tests/e2e/qc-t6-independent.spec.ts`, 14 test x 3 viewport (360 / 1024 / 1440). Không dùng helper/fixture của develop, qua màn chào mừng bằng nút thật, số ngày kỳ vọng đọc từ JSON nội dung.

## LỖI PHÁT HIỆN

1. **[AC-T6-16] `npm test` không ổn định: đỏ 3/5 lần chạy toàn bộ** (1 failed, 906 passed). Luôn là một test:
   `src/pages/TodayPage.test.tsx` > "thao tác và hoàn tác" > "bấm Xong nhiều lần nhanh chỉ có 1 tác dụng, badge giảm, focus sang việc kế tiếp" (dòng 219).
   - Tái hiện: `npx vitest run --project ui src/pages/TodayPage.test.tsx`, chạy lặp: fail 6/12.
   - Nguyên nhân: file giả lập `Date` đứng yên (dòng 24) nên 3 việc tạo bằng `createMany` có cùng `createdAt`. Repository xếp tiếp theo `id`, mà `id` là UUID ngẫu nhiên, nên thứ tự hiển thị ngẫu nhiên. Test lại coi "Việc 3" luôn đứng sau "Việc 2". Khi "Việc 2" ở cuối danh sách, app chuyển focus về việc đứng trước, đúng thiết kế.
   - Đối chứng (bản sao ngoài repo): cho `createdAt` khác nhau thì fail 0/25.
   - Hướng sửa: tạo việc với `createdAt` tăng dần, hoặc lấy id kỳ vọng theo thứ tự đang hiển thị. Nên soát các test khác dùng `createMany` rồi dựa vào thứ tự.

## Lệnh

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | pass (cả khi có spec QC) |
| `npm run format:check` | pass (cả khi có spec QC) |
| `npm run typecheck` | pass (cả khi có spec QC) |
| `npm test` | **Fail 3/5 lần**: 1 failed, 906 passed. 2 lần còn lại 907/907 |
| `npm run test:e2e` (toàn bộ, có spec QC) | **529 passed, 20 skipped, 0 fail** (5,2 phút). Spec QC 42/42 |
| `npm run build` (sau e2e) | pass, không cảnh báo chunk: app 151,29 kB, vendor 379,62 kB. `dist/` không chứa hook e2e. Không đặt `chunkSizeWarningLimit` |

20 skipped bằng số đã ghi ở QC T5. Diff T6 không thêm `skip`.

## Bảng Pass/Fail

"QC" = spec QC độc lập. "Unit"/"E2E dev" = test có sẵn, đã chạy lại và pass ở vòng này; QC không viết lại.

| AC | KQ | Bằng chứng |
|---|---|---|
| AC-T6-1a..1f, 1k, 1l, 1n, 1o | Pass | Unit `src/domain/care-schedule.test.ts` |
| AC-T6-1g | Pass | Unit `schedule-service.test.ts`. QC: chuyển giai đoạn thì việc cũ `cancelled`, việc mới đúng hạn, tải lại không đổi |
| AC-T6-1h | Pass | Unit. QC: 15 lần quá hạn còn 1, 14 lần `autoSkipped`; 2 việc người dùng quá hạn không bị bỏ qua |
| AC-T6-1i | Pass | Unit (đủ phần sinh việc mới D19..D34). QC: đóng app 20 ngày, xem dòng trên, tải lại không ghi thêm. Phần sinh việc lặp mới chưa kiểm được trên giao diện vì nội dung thật chưa có mẫu việc (RR4) |
| AC-T6-1j | Pass | Unit |
| AC-T6-1m | Pass | Unit. QC: kết thúc cây thì R4 và việc người dùng `cancelled`, badge ẩn |
| AC-T6-9a | Pass | Unit. QC: dựng DB version 1 thật bằng IndexedDB thuần, mở app: version 2, cây giữ nguyên, việc cũ chỉ thêm 2 trường (chưa gồm ảnh, phần này do unit kiểm) |
| AC-T6-9b, 9c, 9f | Pass | Unit (contract 2 implementation, `schedule-service.test.ts`) |
| AC-T6-9d | Pass | QC: cây từ DB version 1 được tạo bù đúng 1 việc; 2 trang cùng tải lại vẫn 1, `updatedAt` không đổi |
| AC-T6-9e | Pass | QC: tạo `ot` qua form ra đúng 1 việc R4; chuyển thì có việc mới |
| AC-T6-2a, 2b | Pass | QC: `/` tới `/today`; Quá hạn 1, Hôm nay 1, Sắp tới (2) thu gọn; H+4 không hiện |
| AC-T6-2c | Pass | QC: R4 hiện đủ `completionSigns`. Unit: việc từ mẫu, việc mất nội dung |
| AC-T6-6a, 6b | Pass | QC: CTA `/library` khi chưa có cây và khi chỉ còn cây đã kết thúc; câu nghỉ ngơi; ghi chú tưới có tên cây, không có chữ số. Unit: có `water.frequency` thì không có ghi chú |
| AC-T6-3a | Pass | QC: Xong/Bỏ qua/Dời, badge 3-2-1-0, đúng sau tải lại và trong DB |
| AC-T6-3b, 3c | Pass | QC: nút còn ở giây 5, mất sau 8,1 giây; hoàn tác 2 việc từ `/library` |
| AC-T6-3d | Pass | Unit. QC: hoàn tác sau khi kết thúc cây bị từ chối, có thông báo, dữ liệu không đổi |
| AC-T6-3e | Pass | Unit |
| AC-T6-5a | Pass | QC: badge ở 4 trang, giảm/tăng đúng, ẩn khi 0. E2E dev: xoá cây |
| AC-T6-5b | Pass | Unit. E2E dev: 99+ |
| AC-T6-4a, 4b | Pass | QC: 2026-12-31T17:30Z ở Asia/Ho_Chi_Minh và UTC, đúng nhóm, `dueDate` không lệch, ngày mặc định của form đúng. Unit: 3 múi giờ |
| AC-T6-4c, 4d | Pass | QC: qua nửa đêm và `visibilitychange`, không tải lại trang. E2E dev: "Ngày thứ N" |
| AC-T6-7a, 7b, 7c | Pass | QC: lỗi tại trường và `aria-invalid`, biên H-1/H/H+365/H+366, 100/101 ký tự, chỉ cây đang trồng, Lưu 3 lần ra 1 việc, HTML nguyên văn |
| AC-T6-8a, 8b, 8c | Pass | QC: [Chưa] = hôm nay+3, cùng id, tới ngày hiện lại; [Đã có] Huỷ/Chuyển đúng R3 |
| AC-T6-8d | Pass | QC: ngưỡng maxDays+7 chưa hiện, +8 hiện, giai đoạn cuối không hiện. Unit và E2E dev: đúng ngày trong AC |
| AC-T6-10 | Pass | E2E dev (20 cây, 300 việc, < 1s) |
| AC-T6-11 | Pass | QC: không cuộn ngang, nút ≥ 44px, 2 thông báo không che nav, ở 3 viewport. E2E dev: tên cây 50 ký tự |
| AC-T6-12 | Pass | E2E dev đủ luồng. QC: console sạch, không request ngoài ở luồng thêm/xử lý việc |
| AC-T6-13 | Pass | Diff `src/content`, `docs/content-sources.md`, `package.json`, `package-lock.json` rỗng. Đọc mã giao diện `/today`: chỉ có nhãn của app |
| AC-T6-14 | Pass | QC: việc R4 trong "Việc sắp tới"; "Có 1 việc quá hạn." kèm link `/today` |
| AC-T6-15 | Pass | Diff `tests/`: không thêm `skip`; 2 test bị đổi tên vẫn còn, theo bảng cho phép |
| AC-T6-16 | **Fail** | Lỗi 1. Các lệnh khác và kích thước chunk đạt |

## Góp ý không chặn

1. Thông báo hoàn tác của việc tên dài (thấy ở 360px, tên 100 ký tự): dưới dấu "…" lộ phần trên của dòng thứ 4. `line-clamp-3` và `py-2` nằm trên cùng thẻ `<p>` trong `NoticeBar.tsx`, nên chữ tràn vào phần đệm. Nên chuyển phần đệm ra thẻ bọc.
2. Ở 360px, "Dời sang mai" luôn rớt xuống dòng riêng, thẻ việc cao thêm khoảng 50px. Có thể thu nhỏ đệm ngang của nút.
