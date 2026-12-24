# Review T7 - Nhật ký và ảnh (vòng 1)

- Nhánh: `feature/t7-nhat-ky-va-anh`, commit được review: `03637dd` (diff `git diff main...HEAD`: 38 file, +3857/-38).
- Đầu vào: `01-phan-tich.md`, `02-develop-log.md`.

**STATUS vòng 1: REVISION_NEEDED** (1 lỗi phải sửa). **Kết luận mới nhất: APPROVED ở vòng 2**, xem cuối file.

## CẦN SỬA

1. **[`src/data/repositories/createRepositories.ts`, `updateWithPhotos`, từ dòng `const kept = ...`] Hai tab cùng sửa một mục có thể lưu ra mục trống và báo "Đã lưu nhật ký.". Trái FR-6 và AC-T7-1.**
   - Tái hiện trong Chromium thật, chỉ bằng giao diện: mục chỉ có ảnh P, không ghi chú. Mở trang sửa ở tab B. Ở tab A thay P bằng Q rồi Lưu. Ở tab B điền chiều cao 5 rồi Lưu.
   - Kết quả: mục còn `note: ""`, `photoIds: []`, `heightCm: 5`. Kho không còn ảnh nào: **ảnh Q vừa lưu ở tab A cũng bị xoá**, không có cảnh báo.
   - Vì sao phải sửa: G1 ("lần lưu sau thắng") cho phép ghi đè, nhưng kết quả ở đây không phải nội dung của tab nào. Tab B đang hiện ảnh P, còn dữ liệu lưu ra thì trống. Ảnh không khôi phục được và app chưa có sao lưu. Form có kiểm FR-6, nhưng kiểm trên danh sách ảnh đã cũ.
   - Gợi ý sửa: kiểm **trong transaction**, sau khi tính `kept` và trước khi ghi. Nếu có ảnh trong `keepPhotoIds` không còn trong mục, và kết quả không có ghi chú lẫn ảnh, thì ném `DataError` có mã riêng để không ghi gì, mục và ảnh Q còn nguyên. Form báo rõ, ví dụ "Ảnh của mục này đã bị bỏ ở nơi khác. Hãy viết ghi chú hoặc thêm ít nhất một ảnh." và giữ nội dung đang nhập. Các trường hợp khác giữ theo G1.
   - Test cần có: contract cho cả 2 implementation (bị từ chối, mục và ảnh Q không đổi), và một test form cho thông báo rồi thêm ghi chú thì lưu được. Cập nhật chú thích `keepPhotoIds` ở `types.ts`, README tầng dữ liệu và điểm 5 mục 0 của develop log.

## 1. Lệnh đã chạy thật

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Pass, 0 cảnh báo. |
| `npm run format:check` | Pass. |
| `npm run typecheck` | Pass. |
| `npm test` | Pass: 49 file, 993 test. |
| `npm run test:e2e` (1 lần đầy đủ) | Pass: 610 passed, 20 skipped, 0 failed (5,3 phút). |
| `npm run build` (sau e2e) | Pass. index 172,54 kB, vendor 379,62 kB, không cảnh báo chunk. `dist/` không có hook e2e. |

Số skip bằng T6, diff không thêm `skip`/`only`/`fixme`.

## 2. Probe tạm của reviewer (chạy ở bản sao ngoài repo)

| Probe | Kết quả |
|---|---|
| Hai tab sửa cùng mục, IndexedDB thật và in-memory | Ra mục trống, mất ảnh Q (mục CẦN SỬA). |
| Bấm Huỷ khi đang xử lý 3 ảnh lớn | Không lỗi console, không ảnh thừa, 0 object URL còn sống. |
| Lưu bị làm chậm 1,5 giây, trong lúc đó sang Thư viện | Mục vẫn được lưu, nhưng người dùng bị kéo về trang chi tiết (góp ý 1). |
| AC-T7-3b với `imageOrientation: 'none'`, và với `image-resize.ts` của `main` | Cả hai vẫn pass: Chromium này xoay theo EXIF trong cả hai trường hợp. |
| AC-T7-3b khi cắt EXIF trước lúc giải mã (đối chứng) | Fail đúng chỗ: 1200x800, các góc R, G, B, W. |

## 3. Các điểm điều phối yêu cầu

1. **Hai tab:** phải sửa, xem trên. Hậu quả nặng hơn mô tả trong develop log, vì ảnh mới của tab kia cũng mất.
2. **Tính nguyên tử:** đạt. Ba phương thức chỉ `await` thao tác của `ops` trong transaction, ở IndexedDB đều là lệnh Dexie trên `tx.table`. Ảnh đã xử lý xong trước đó, dựng bản ghi là đồng bộ. In-memory chạy tuần tự và khôi phục bản chụp khi lỗi. Kiểm cây `active` nằm trong transaction. Dọn ảnh chạy sau khi ghi mục, giữ ảnh mà mục khác hoặc ảnh đại diện còn dùng. Contract gây lỗi sau khi ảnh đầu đã ghi, và kiểm cả id ảnh đã tạo.
3. **AC-T7-3b:** test **có** kiểm đúng chiều: kỳ vọng B, R, W, G đúng với hướng 6 và probe đối chứng làm test fail. Test **không** chứng minh thay đổi `imageOrientation: 'from-image'` có tác dụng, vì mã cũ cũng pass. Develop log ghi điều này trung thực. Hành vi trên Safari và trình duyệt cũ vẫn chờ AC-T7-5b.
4. **Lệch FR-10 (file dư khi đủ 5 ảnh):** chấp nhận. File dư bị hỏng nằm trong dòng "Chưa thêm" thay vì có dòng lỗi riêng. Người dùng vẫn được báo tên file, câu báo đúng sự thật, và tránh giải mã file không dùng. File quá 10 MB hoặc sai MIME vẫn có lý do riêng.
5. **Object URL, race, a11y:** URL được thu hồi khi đổi blob hoặc gỡ component, cả nhánh lỗi của `decode`. AC-T7-10 đếm về 0. Rời trang khi xử lý ảnh an toàn. Focus đúng khi bỏ ảnh, xử lý ảnh xong, bấm Xem thêm, đóng hộp thoại. Chưa thử bằng trình đọc màn hình thật.
6. **Test cũ:** chỉ `t5-detail.spec.ts` (AC-T5-5e) và `qc-t5-independent.spec.ts` (2 dòng) đổi kỳ vọng, đúng bảng mục 6. Các file khác chỉ thêm.
7. **AC-T7-5b:** chưa kiểm, chờ anh Dien. Develop log ghi đúng.

## 4. Checklist tiêu chí nghiệm thu

| AC | Kết quả | Dẫn chứng |
|---|---|---|
| 1a, 1f, 1g, 1h | Pass | `t7-form.spec.ts` |
| 1b, 1c, 1d | Pass | `journal-entry.test.ts` |
| 1e | **Fail một phần** | Pass khi một tab. Sửa ở hai tab vẫn lưu được mục trống (CẦN SỬA 1). |
| 2a, 2b, 2c, 3a, 3b | Pass | `t7-photos.spec.ts`, `JournalEntryPage.test.tsx`. 3b: xem mục 3.3. |
| 4a, 4c, 4d, 4e, 4f, 4g, 4h, 4i, 4j, 4k, 4l | Pass | `t7-timeline.spec.ts`, `journal-service.test.ts`, contract, `PlantDetailPage.test.tsx` |
| 4b | Pass | `journal-entry.test.ts` |
| 5a | Pass | `t7-form.spec.ts` |
| **5b** | **Chưa kiểm, chờ anh Dien** | Không chặn merge, phải điền trước khi phát hành v0.1. |
| 6 | Pass | `t7-timeline.spec.ts` |
| 7a | Pass | `t7-photos.spec.ts`, hạn mức CDP thật trên hồ sơ lưu đĩa |
| 7b, 7c | Pass | Contract × 2 implementation |
| 7d | Pass | `JournalEntryPage.test.tsx` |
| 8, 9, 10 | Pass | `t7-nfr.spec.ts`, 3 viewport |
| 11 | Pass | Diff schema, `src/content`, `docs/content-sources.md`, `package*.json` rỗng |
| 12, 13 | Pass | Mục 1 và 3.6 |

FR-1 đến FR-28: đã đối chiếu, đạt, trừ FR-6 (CẦN SỬA 1) và lệch nhỏ ở FR-10 (mục 3.4).

## 5. Góp ý không chặn

1. `src/components/journal/JournalForm.tsx:141` (`finish`): rời form khi đang lưu thì vẫn bị điều hướng về trang chi tiết. Nên bỏ qua `navigate` nếu form đã gỡ. Nút Huỷ (dòng 256) cũng bấm được lúc đang lưu, mà mục vẫn được ghi. Form T5 có cùng kiểu điều hướng.
2. Hai tab, mục không trống: ảnh tab kia vừa thêm vẫn bị xoá im lặng. Đúng G1, nhưng nên có ticket cảnh báo "mục đã đổi ở nơi khác".
3. `stageKey` tính ngoài transaction (`journal-service.ts`): khoảng hở rất nhỏ, chấp nhận.
4. Duyệt ẩn danh có thể báo đầy bộ nhớ dai dẳng sau một lần lưu bị từ chối (develop log điểm 3). Nên cân nhắc khi làm T8.

---

# Vòng 2

- Commit được review: `de8df56` (diff `2fe64d6..de8df56`).

**STATUS: APPROVED**

## Lỗi và góp ý của vòng 1

| Mục | Kết quả | Dẫn chứng |
|---|---|---|
| CẦN SỬA 1: mục trống khi hai tab cùng sửa | **Đã sửa đúng** | `createRepositories.ts:615`: kiểm trong transaction, trước mọi lệnh ghi, ném `PHOTOS_GONE`. Chạy lại đúng kịch bản cũ trong Chromium thật: tab B báo lỗi rõ, mục và ảnh Q không đổi, chiều cao đang nhập còn nguyên. Thêm ghi chú thì lưu được. Có contract × 2 implementation và test form. |
| Góp ý 1: bị kéo về sau khi rời form | **Đã sửa** | Làm chậm lần lưu 1,5 giây rồi sang Thư viện hoặc bấm Back: không bị chuyển trang, vẫn có "Đã lưu nhật ký.", trang chi tiết tự hiện mục mới. "Huỷ" là nút vô hiệu lúc đang lưu, lưu lỗi thì thành link lại. |
| Góp ý 2, 3, 4 | Giữ nguyên, không chặn | Theo G1 hoặc để T8. |

## Tìm hồi quy

- **StrictMode:** `mountedRef` được đặt lại `true` trong effect. Probe, `t7-form` và `t7-timeline` chạy trên bản dev có StrictMode (mobile-360): 21 pass, lưu xong vẫn chuyển trang đúng.
- **`PHOTOS_GONE` không chặn nhầm:** chỉ ném khi có ảnh cần giữ đã mất và kết quả không có ghi chú lẫn ảnh. Ảnh thiếu bản ghi nhưng id còn trong mục vẫn lưu được.
- **Probe:** console sạch ở mọi kịch bản. Probe chạy ở bản sao ngoài repo, đã xoá.

## Lệnh đã chạy thật

| Lệnh | Kết quả |
|---|---|
| `npm run lint`, `format:check`, `typecheck` | Pass |
| `npm test` | Pass: 49 file, 998 test |
| `npx playwright test t7- t5-detail` (3 viewport) | Pass: 99 passed, 0 failed |
| `npm run build` (sau e2e) | Pass. index 173,01 kB, vendor 379,62 kB, không cảnh báo chunk, `dist/` không có hook e2e |

Bộ e2e đầy đủ **không** chạy lại ở vòng này (lần đầy đủ gần nhất là vòng 1, trước phần sửa). QC chạy sau merge theo phân công của điều phối.

## Tiêu chí nghiệm thu

- AC-T7-1e: chuyển từ Fail một phần thành **Pass**. FR-6 đạt.
- Các AC khác giữ kết quả vòng 1. AC-T7-12 dựa trên bộ đầy đủ ở vòng 1, unit test đầy đủ và `t5-detail` ở vòng 2, chờ QC xác nhận lại.
- **AC-T7-5b: Chưa kiểm, chờ anh Dien.** Không chặn merge, phải điền trước khi phát hành v0.1.

## Góp ý không chặn

1. Lưu lỗi sau khi người dùng đã rời form thì không có thông báo nào, nội dung đang nhập mất im lặng (develop log đã ghi). Nên báo qua `NoticeBar`, có thể làm cùng T8.
