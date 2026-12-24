# Develop log T7 - Nhật ký và ảnh (vòng 1)

Nhánh: `feature/t7-nhat-ky-va-anh`. Phân tích: `01-phan-tich.md` (FR-1 … FR-28, AC-T7-1 … AC-T7-13, Q1-Q20).

## 0. Cảnh báo / điểm cần review chú ý

1. **AC-T7-5b: Chưa kiểm, chờ anh Dien.** Không có thiết bị thật. Bảng 5 bước trên Chrome Android và Safari iOS phải được điền trước khi phát hành v0.1 (RR1, RR2).
2. **AC-T7-3b không phân biệt được mã cũ và mã mới.** Chromium hiện tại mặc định đã xoay theo EXIF, nên test này cũng pass khi chạy với `image-resize.ts` của `main` (đã thử). Thay đổi `imageOrientation: 'from-image'` là để không phụ thuộc mặc định của trình duyệt cũ, phần đó chưa có bằng chứng tự động.
3. **AC-T7-7a dùng hạn mức thật qua CDP**, không phải tiêm lỗi. Test chạy trên hồ sơ trình duyệt tạm lưu trên đĩa, vì hai điều quan sát được khi thử:
   - Ở context ẩn danh mặc định của Playwright, sau một lần lưu bị từ chối, dung lượng của ảnh lớn có thể vẫn bị tính. Khi đó lần lưu nhỏ sau cũng báo đầy, kể cả sau khi bỏ ảnh, chờ hơn 30 giây và mở lại trang. Người dùng duyệt ẩn danh có thể gặp. Với hồ sơ trên đĩa thì lưu lại được ngay.
   - Hạn mức đặt sau khi trang đã ghi dữ liệu không có tác dụng ngay, nên phải đặt trước.
4. **Quá 5 ảnh:** file đứng sau khi đã đủ 5 chỉ được kiểm dung lượng và MIME, không giải mã. Ảnh hỏng nằm ở phần dư vì vậy có tên trong dòng "Chưa thêm" thay vì dòng "Không đọc được", để không phải giải mã các file sẽ không dùng.
5. **Hai tab cùng sửa một mục:** lần lưu sau thắng (G1). Ảnh đã bị tab kia bỏ thì bỏ qua, và ảnh tab kia vừa thêm bị xoá. Riêng khi kết quả không còn ghi chú lẫn ảnh thì từ chối lưu, không ghi gì (sửa ở vòng 2).
6. **Mã lỗi mới `PLANT_NOT_ACTIVE`** trong `DataErrorCode`: cần để phân biệt "cây đã kết thúc" (FR-16) với các lỗi khác. Chỉ thêm, không đổi mã cũ.
7. **Thông báo FR-20** dùng `NoticeBar` của T6 (`role="status"`, tự ẩn sau 8 giây) thay vì chữ cố định trong trang.
8. **Nhãn giai đoạn (FR-17)** được tính ngay trước transaction ghi, không nằm trong transaction. Chuyển giai đoạn ở tab khác đúng khoảnh khắc đó có thể cho nhãn cũ.

## 1. File đã thêm/sửa

### Thêm (mã)
| File | Nội dung |
|---|---|
| `src/domain/journal-entry.ts` | Kiểm ghi chú, chiều cao, ngày, nội dung bắt buộc; `stageKeyOnDate` (FR-17). |
| `src/features/journal/journal-service.ts` | Tạo, sửa, xoá mục; thông báo lỗi FR-16, FR-27, FR-28. |
| `src/lib/journal-format.ts` | Chữ hiển thị: số cm, `alt` của ảnh. |
| `src/pages/JournalEntryPage.tsx` | Trang ghi và trang sửa. |
| `src/components/journal/*` | `JournalForm`, `JournalPhotosField`, `JournalSection` (dòng thời gian), `PhotoViewer`, `JournalImage`, `DeleteEntryDialog`. |

### Sửa (mã)
| File | Thay đổi |
|---|---|
| `src/data/repositories/types.ts`, `createRepositories.ts`, `errors.ts`, `README.md` | Thêm `journal.createWithPhotos`, `updateWithPhotos`, `deleteIfPlantActive`, mỗi phương thức một transaction. Không đổi phương thức cũ, không đổi schema. |
| `src/lib/image-resize.ts` | Nêu rõ hướng EXIF khi giải mã (FR-12, Q19). |
| `src/pages/PlantDetailPage.tsx`, `src/app/routes.tsx` | Bật nút, mục "Nhật ký", hai route mới. |
| `src/components/my-plants/Dialog.tsx`, `BlobImage.tsx` | Thêm `size="wide"` và `onError`, mặc định không đổi. |
| `src/features/schedule/schedule-store.ts` | Thêm `notify` (thông báo không có Hoàn tác). |
| `README.md`, `src/domain/README.md` | Cập nhật mô tả. |

### Test cũ đã sửa (chỉ theo bảng mục 6)
`t5-detail.spec.ts` (AC-T5-5e), `qc-t5-independent.spec.ts` (2 dòng). Chỉ thêm: `data-helpers.ts`, `repositoryContract.ts`, `routes.test.tsx`, `PlantDetailPage.test.tsx`. Không xoá, không thêm `skip`/`only`.

### Test mới
`journal-entry.test.ts`, `journal-service.test.ts`, `JournalEntryPage.test.tsx`, `t7-helpers.ts`, `t7-form.spec.ts`, `t7-photos.spec.ts`, `t7-timeline.spec.ts`, `t7-nfr.spec.ts`.

## 2. Bảng AC → bằng chứng

| AC | Bằng chứng |
|---|---|
| 1a, 1f, 1g, 1h | `t7-form.spec.ts`. |
| 1b, 1c, 1d | `journal-entry.test.ts`. |
| 1e | `journal-entry.test.ts`, `JournalEntryPage.test.tsx`, `t7-form.spec.ts`. |
| 2a, 2c, 3a | `t7-photos.spec.ts`. |
| 2b | `t7-photos.spec.ts`, `JournalEntryPage.test.tsx` (4 ảnh + 1 lỗi + 1 tốt). |
| 3b | `t7-photos.spec.ts`, xem điểm 2 mục 0. |
| 4a, 4d, 4e, 4f, 4h, 4i, 4k, 6 | `t7-timeline.spec.ts`. |
| 4b | `journal-entry.test.ts`. |
| 4c | `t7-timeline.spec.ts`; [U] `journal-service.test.ts`. |
| 4g | `t7-timeline.spec.ts`; [U] contract "deleteIfPlantActive". |
| 4j | `t7-timeline.spec.ts`, `routes.test.tsx`. |
| 4l | `t7-timeline.spec.ts` (byte hỏng); [U] `PlantDetailPage.test.tsx`, `JournalEntryPage.test.tsx` (thiếu bản ghi). |
| 5a | `t7-form.spec.ts`. |
| **5b** | **Chưa kiểm, chờ anh Dien.** |
| 7a | `t7-photos.spec.ts`, hạn mức CDP thật, cả ghi mới và sửa. |
| 7b, 7c | Contract "nhật ký kèm ảnh (T7)" × 2 implementation. Lỗi được gây ra giữa transaction, sau khi ảnh trước đã được ghi. |
| 7d | `JournalEntryPage.test.tsx`, `journal-service.test.ts`. |
| 8, 9, 10 | `t7-nfr.spec.ts` (3 viewport). |
| 11 | Diff `schema.ts`, `src/content`, `docs/content-sources.md`, `package.json`, `package-lock.json` so với `main` rỗng. |
| 12 | Toàn bộ test cũ pass, chỉ sửa theo bảng mục 6. |
| 13 | Mục 3. |

## 3. Lệnh đã chạy (vòng 1)

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Pass, 0 cảnh báo. |
| `npm run format:check` | Pass. |
| `npm run typecheck` | Pass. |
| `npm test` | 49 file, 993 test pass. |
| `npm run test:e2e` (toàn bộ, 1 lần) | 610 passed, 20 skipped (skip theo viewport có từ trước), 0 failed. |
| `npm run build` (sau e2e) | Pass, không cảnh báo chunk (index 172,54 kB, vendor 379,62 kB), `dist/` không có hook e2e. |

Chưa thử bằng trình đọc màn hình thật.

## Vòng 2 (sau review vòng 1)

| Mục | File | Thay đổi |
|---|---|---|
| CẦN SỬA 1 | `createRepositories.ts`, `errors.ts`, `types.ts`, `README.md` tầng dữ liệu, `journal-service.ts` | `updateWithPhotos` kiểm trong transaction, trước khi ghi: có ảnh cần giữ không còn trong mục, và kết quả không có ghi chú lẫn ảnh, thì ném mã mới `PHOTOS_GONE`. Form báo "Ảnh của mục này đã bị bỏ ở nơi khác. Hãy viết ghi chú hoặc thêm ít nhất một ảnh." và giữ nội dung đang nhập. |
| Góp ý 1 | `JournalForm.tsx` | Form đã gỡ khỏi trang thì lưu (hoặc xoá) xong không chuyển trang. Vẫn hiện thông báo và cho trang đang mở đọc lại dữ liệu. Lúc đang lưu, "Huỷ" là nút vô hiệu thay cho link. |

Sau khi bị từ chối, nếu người dùng thêm ghi chú rồi lưu thì theo G1 ảnh tab kia vừa thêm vẫn bị xoá. Nếu lưu lỗi sau khi người dùng đã rời form thì chưa có thông báo nào (như vòng 1).

**Test mới:**
- Contract × 2 implementation: bị từ chối (ghi chú rỗng và toàn khoảng trắng), mục và ảnh tab kia không đổi; có ghi chú hoặc ảnh mới thì lưu được.
- `JournalEntryPage.test.tsx`: thông báo, form giữ nội dung, thêm ghi chú thì lưu được; rời trang khi đang lưu. Test rời trang fail khi bỏ phần kiểm form còn trên trang.
- `journal-service.test.ts`: thông báo của `PHOTOS_GONE`.

| Lệnh | Kết quả |
|---|---|
| `npm run lint`, `format:check`, `typecheck` | Pass |
| `npm test` | 49 file, 998 test pass |
| `npx playwright test t7- t5-detail` (3 viewport) | 99 passed, 0 failed |
| `npm run build` (sau e2e) | Pass, không cảnh báo chunk (index 173,01 kB, vendor 379,62 kB), `dist/` không có hook e2e |

Không chạy lại toàn bộ e2e ở vòng này. AC-T7-5b: Chưa kiểm, chờ anh Dien.
