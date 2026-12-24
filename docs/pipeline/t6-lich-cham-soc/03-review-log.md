# Review T6 - Lịch chăm sóc và Việc hôm nay (vòng 1)

- Nhánh: `feature/t6-lich-cham-soc`, commit được review: `3a6fc31` (diff `git diff main...HEAD`: 51 file, +4871/-166).
- Đầu vào: `01-phan-tich.md`, `02-develop-log.md`.

**STATUS: APPROVED**

## 1. Lệnh đã chạy thật

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Pass (exit 0). |
| `npm run format:check` | Pass (exit 0). |
| `npm run typecheck` | Pass (exit 0). |
| `npm test` | Pass: 45 file, 907 test. |
| `npm run test:e2e` | Pass: 487 passed, 20 skipped, 0 failed (4.4 phút). |
| `npm run build` (sau e2e) | Pass. index 151 kB, vendor 380 kB, không cảnh báo chunk. `dist/` không có hook e2e. |

20 skip đều ở spec cũ (18 của T2, 2 của AC-T5-9b), bằng số của T5.

## 2. Probe tạm của reviewer (đã xoá)

| Probe | Kết quả |
|---|---|
| Mô phỏng ngẫu nhiên trên fake-indexeddb: 25 lượt × 14 bước, 2 kết nối đồng bộ song song, xen Xong/Bỏ qua/Dời từ 2 kết nối, chuyển giai đoạn trong lúc kết nối kia đồng bộ, nhảy 0/1/3/20 ngày | Không trùng khoá, `occurrenceDate` không đổi, tối đa 1 lần quá hạn mỗi mẫu, không có việc quá H+14, đồng bộ lại không ghi gì, 2 thao tác cùng lúc chỉ 1 cái có tác dụng. |
| Migration trong Chromium thật: build `main` ghi dữ liệu (2 cây, ảnh, 2 việc), rồi mở cùng profile bằng build của nhánh | Version gốc 10 lên 20. Cây, lịch sử, ảnh (từng byte), nhật ký, cài đặt giống hệt. Việc cũ chỉ thêm 2 trường mặc định. Cây `ot` được tạo bù 1 việc R4. Console sạch. |
| Bản dev (StrictMode), 4 tab cùng mở `/today`, 5 cây chưa có việc | Đúng 5 việc, không lỗi console. |
| 360px: danh sách, hướng dẫn mở, hoàn tác, hộp thoại Thêm việc | Không cuộn ngang, không có nút/link nào dưới 44px. Sau Xong, focus sang việc kế tiếp. |

## 3. Các điểm điều phối yêu cầu

- **Chống trùng:** `applyGenerated` (`src/data/repositories/createRepositories.ts:351`) đọc cây, đọc việc, kiểm khoá và ghi trong một transaction. Khoá tính trên mọi trạng thái.
- **R4:** [Chưa] và [Đã có] đúng FR-27. [Đã có] cho việc R4 thành `done`, chuyển chủ động cho `cancelled`. Hai tab cùng xác nhận thì tab sau bị từ chối (`stale`).
- **R5, 20 ngày:** đúng AC-T6-1i. `groupTasks` cũng áp R5 nên badge đúng cả khi đồng bộ lỗi.
- **R6:** dời chỉ đổi `dueDate`. `occurrenceDate` bị chặn cập nhật ở tầng validate.
- **R7:** kết thúc cây huỷ mọi việc pending. Việc của cây đã kết thúc bị lọc khỏi danh sách và badge.
- **Hoàn tác:** kiểm cây và giai đoạn trong transaction (`restorePending`), thời hạn riêng từng thông báo.
- **Nửa đêm, múi giờ:** kiểm ngày tối đa mỗi 60 giây, thêm khi `visible`/focus. Engine chỉ dùng chuỗi ngày.
- **Không bịa nội dung:** tiêu đề, hướng dẫn, dấu hiệu, tần suất đều từ `src/content`. Diff `src/content`, `docs/content-sources.md`, `package.json` rỗng.
- **Tưới:** không có `water.frequency` thì bỏ mẫu tưới lặp (`care-schedule.ts`, `planMissingTasks`). Dữ liệu thật không sinh việc tưới nào.
- **Test cũ:** chỉ đổi theo bảng mục 6, cộng `storage-errors.spec.ts` (20 thành 30) đã được orchestrator duyệt. Ý kiểm giữ nguyên.

## 4. Checklist tiêu chí nghiệm thu

| AC | Kết quả | Dẫn chứng |
|---|---|---|
| 1a-1f, 1k, 1l, 1o | Pass | `care-schedule.test.ts` |
| 1g, 1h, 1i, 1j, 1m, 1n | Pass | `schedule-service.test.ts`, e2e R5/R6, probe mô phỏng |
| 9a | Pass | `migration.test.ts`, contract, probe Chromium |
| 9b | Pass | Contract × 2 implementation, `migration.test.ts` (2 kết nối), probe |
| 9c, 9f | Pass | `schedule-service.test.ts`, `plant-service.test.ts` |
| 9d, 9e, 14 | Pass | `t6-today.spec.ts` |
| 2a, 2b, 6a, 6b | Pass | `t6-today.spec.ts`, `TodayPage.test.tsx` |
| 2c | Pass | `t6-stage-check.spec.ts`, `TodayPage.test.tsx` |
| 3a, 3b, 3c, 5a | Pass | `t6-today.spec.ts` |
| 3d, 3e, 5b | Pass | `TodayPage.test.tsx`, `schedule-service.test.ts` |
| 4a, 4b, 4c | Pass | `t6-ngay-nfr.spec.ts`, `care-schedule.test.ts` (3 TZ) |
| 4d | Pass | `TodayPage.test.tsx` |
| 7a, 7b, 7c | Pass | `t6-today.spec.ts`, `task-form.test.ts`, `TodayPage.test.tsx` |
| 8a-8d | Pass | `t6-stage-check.spec.ts`, `care-schedule.test.ts` |
| 10, 11, 12 | Pass | `t6-ngay-nfr.spec.ts`, probe 360px |
| 13 | Pass | Diff rỗng, đọc mã |
| 15 | Pass | Diff test cũ, kèm ngoại lệ đã duyệt |
| 16 | Pass | Mục 1, `vite.config.ts` không đổi `chunkSizeWarningLimit` |

## 5. Góp ý không chặn

- **G1** `src/components/schedule/NoticeBar.tsx:29`: vùng `role="status"` được chèn cùng lúc với chữ, một số trình đọc màn hình có thể không đọc. Nên giữ sẵn một vùng live trong DOM rồi đổi nội dung. Chưa kiểm bằng trình đọc màn hình thật.
- **G2** `src/pages/PlantDetailPage.tsx` (`onConfirm` của hộp thoại chuyển giai đoạn): khi bị từ chối `stale`, trang không đọc lại dữ liệu, dù thông báo bảo "đóng hộp thoại và xem lại". Nên gọi `store.refresh()` trong `finally` như `TodayPage`. Dữ liệu không sai, và quay lại tab đã tự đọc lại nên hiếm gặp.
- **G3** `tests/e2e/t5-form.spec.ts:115`: tên test còn ghi "0 CareTask" trong khi kỳ vọng nay là 1.
- **G4** Sau khi phát hành, không quay lui được bằng cách phát hành lại bản cũ (RR1). Cần lưu ý khi deploy.
- **G5** Lịch lặp chưa chạy với nội dung thật (RR4). QC lại giao diện khi có cây đầu tiên có mẫu việc.

## Vòng 2 (fix sau QC vòng 1)

```
STATUS: APPROVED
```

Phạm vi: chỉ diff `main` (`af2c996`) ... `fix/t6-qc-vong-1` (`fa2be2c`), 7 file.

| Lệnh | Kết quả |
|---|---|
| `lint`, `format:check`, `typecheck`, `npm test` chạy song song | Pass cả 4. `npm test` 1 lần: 46 file, 910 test, 0 fail |
| `TodayPage.test.tsx`, lặp 15 lần | 0 fail (16 test mỗi lần) |
| e2e `t6-*` (gồm `qc-t6-independent`), `t5-actions`, `t5-detail` | 150 passed, 0 skipped, 0 fail |
| Test mới trên mã cũ của `NoticeBar`, `PlantDetailPage` (bản sao tạm) | 2 failed đúng chỗ, 16 passed |
| Đột biến: hộp thoại dùng giai đoạn từ dữ liệu trang thay vì cặp đã giữ | Test bắt được: cây nhảy 2 giai đoạn |

Không chạy ở vòng này: e2e toàn bộ (gồm `t5-form`, `storage-errors`) và `npm run build` riêng, để QC vòng 2.

| Mục | Kết quả | Dẫn chứng |
|---|---|---|
| Lỗi QC 1, AC-T6-16 (test flaky) | Đã sửa | `TodayPage.test.tsx`, `setup()`: mỗi việc có `createdAt` riêng, tăng dần. Repository xếp theo `createdAt` trước `id` nên id ngẫu nhiên không còn ảnh hưởng. Kỳ vọng của test cũ không đổi |
| G1, vùng live | Đã sửa | `NoticeBar.tsx`: một vùng `role="status"` luôn có trong DOM. Khi trống không chặn thao tác (`pointer-events-none`) |
| Góp ý QC 1, lộ dòng thứ 4 | Đã sửa | Đệm chuyển ra thẻ bọc. E2E đo chiều cao chữ không quá 3 dòng, pass ở 3 viewport |
| Thời hạn hoàn tác | Không đổi | `schedule-store.ts` không nằm trong diff, `NOTICE_MS = 8000` |
| G2, hộp thoại chuyển giai đoạn | Đã sửa | `PlantDetailPage.tsx`: `expectedStageKey` lấy từ cặp giữ lúc mở, nên bấm lại vẫn bị từ chối. `refresh()` tự bắt lỗi nên `finally` không che lỗi gốc. Đóng rồi mở lại lấy đúng giai đoạn kế tiếp |
| G3, tên test AC-T5-2g | Đã sửa | `t5-form.spec.ts` chỉ đổi tên |

Góp ý không chặn:

- Vùng live chưa được thử bằng trình đọc màn hình thật.
- Góp ý QC 2 ("Dời sang mai" rớt dòng ở 360px) chưa làm và develop log không nhắc tới. Orchestrator quyết định có làm hay không.
