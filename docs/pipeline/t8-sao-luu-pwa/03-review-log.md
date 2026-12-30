# Review T8 - Sao lưu, khôi phục, PWA (vòng 1)

- Nhánh `feature/t8-sao-luu-pwa`, commit được review `05aa38d`, diff `main...HEAD` (91 file).
- Đầu vào: `01-phan-tich.md`, `02-develop-log.md`.

**STATUS: REVISION_NEEDED** (3 lỗi phải sửa, đều nhỏ). Không thấy đường nào làm mất hoặc trộn dữ liệu khi khôi phục hay xoá.

## CẦN SỬA

1. **[`src/components/settings/RestoreSection.tsx:40` và `:77`] Đóng hộp thoại khôi phục thì mất focus. Trái NFR-2 (hộp thoại theo FR-43 của T5: trả focus về phần tử đã mở), thuộc AC-T8-12.**
   - Tái hiện (Chromium, bàn phím): focus ô "Chọn file sao lưu", Enter, chọn file hợp lệ, hộp thoại mở, bấm Esc. `document.activeElement` là `BODY`. Hộp thoại xoá thì đúng, focus về nút.
   - Nguyên nhân: ô chọn file bị `disabled` trong lúc kiểm nên trình duyệt bỏ focus. Khi `Dialog` mở, `opener` đã là `body`.
   - Gợi ý: khi đóng, tự focus lại ô chọn file (ref), hoặc không `disabled` ô mà chặn bằng cờ và `aria-disabled`. Thêm test cho Esc và Huỷ.

2. **[`src/features/backup/backup-service.ts:45`; `BackupSection.tsx`, `ClearDataSection.tsx`] Xoá toàn bộ trong lúc file sao lưu còn đang tạo thì `lastBackupAt` được ghi vào kho vừa xoá. Trái FR-18 ("như lần đầu"), AC-T8-5a (`settings` rỗng).**
   - Tái hiện trong Chromium, qua giao diện: kho có 9 ảnh, làm chậm `Blob.arrayBuffer` 400 ms mỗi lần (giả máy chậm). Bấm "Sao lưu dữ liệu", rồi xoá toàn bộ khi nút còn hiện "Đang tạo file sao lưu...", bấm Bắt đầu, thêm một cây mới. Kho mới có `lastBackupAt` của lần sao lưu cũ và `/today` **không** hiện banner nhắc.
   - Hậu quả: Cài đặt nói đã sao lưu và app không nhắc trong 14 ngày, dù cây mới chưa có trong file nào. Khoảng hở dài bằng thời gian tạo file (log develop đo 3,7 giây với 200 ảnh trên máy tính).
   - Gợi ý: vô hiệu nút Khôi phục và Xoá khi đang sao lưu, và ngược lại. Trường hợp tab khác xoá: đọc dấu hiệu đổi dữ liệu (`readDataMark`) trước khi đọc kho, đã khác thì không ghi `lastBackupAt`. Thêm test: xoá khi đang tạo file thì `settings` vẫn `null`.

3. **[`tools/pwa/sw.js:100-102`, cùng `fromCache` dòng 90] Phần tự mở lại trang có thể lặp vô hạn, trong khi chú thích ghi "Không lặp".**
   - Tái hiện (Chromium, bộ [P]): mở app, xoá kho `vuon-nha-files-*` nhưng SW vẫn còn, server chuyển sang bản khác và trả 404 cho JS, mở `/today`. Trang bị mở lại **335 lần trong 6 giây**.
   - Nguyên nhân: lập luận "không lặp" chỉ đúng khi `index.html` lấy từ kho. Mất kho thì `fromCache` lấy `index.html` từ mạng, file của nó nằm ngoài danh sách, lỗi thì mở lại, cứ thế tiếp.
   - Mức độ: cần hai sự cố cùng lúc nên hiếm. Vẫn yêu cầu sửa vì đây là hành vi ngoài đặc tả, nằm trong SW đã cài trên máy người dùng (RR1), và cách sửa chỉ một dòng.
   - Gợi ý: chỉ `reopen` khi `index.html` còn trong kho `CACHE` (lần mở lại chắc chắn dùng danh sách của bản này). Thêm test cho ca mất kho, và sửa chú thích.

## 1. Lệnh đã chạy thật

| Lệnh | Kết quả |
|---|---|
| `npm run lint`, `format:check`, `typecheck` | Pass |
| `npm test` | 62 file, 1238 test pass |
| `npm run test:e2e` (1 lần đầy đủ) | Bộ cũ: 695 passed, 22 skipped, 0 failed (6,0 phút). Bộ PWA: 16 passed |
| `npm run build` (sau cùng) | Pass, index 200,84 kB, vendor 379,62 kB, không cảnh báo chunk |
| `grep -rl "__PLANT_CARE_E2E__" dist/` | exit=1, `dist/` là bản thường, có `sw.js` |

## 2. Thử nghiệm tạm của reviewer (đã xoá khỏi repo)

| Chỗ rủi ro | Kết quả |
|---|---|
| Đồng bộ lịch hoặc chuyển giai đoạn ở kết nối B, xen với khôi phục hoặc xoá ở kết nối A (fake-indexeddb, 60 vòng, lệch thời điểm) | Không bản ghi mồ côi, xoá không sót, luôn đúng 1 dòng mở. Kết quả bằng khôi phục rồi đồng bộ riêng. File tự xuất luôn nhập lại được |
| `transitionStage` qua dịch vụ, 2 kết nối, 40 vòng | Đúng 1 bên thắng, 1 dòng mở, không việc trùng |
| 21 file sai hoặc lạ: `__proto__` ở gốc, `data`, bản ghi; MIME có tham số; base64 thừa bit; `1e999`; JSON lồng 200.000 tầng... | 19 bị từ chối đúng loại, `Object.prototype` không đổi. 2 được nhận: file có BOM và ảnh 0 byte, cả hai chấp nhận được |
| Dữ liệu hợp lệ nhưng lạ: slug `__proto__`, ngày năm 0001 và 9999, tên 5000 ký tự | Không crash, không lỗi console, trang chi tiết cây không cuộn ngang. Năm 9999: xem góp ý 1 |
| Nguyên tử, hết bộ nhớ | Đọc mã và test có sẵn (lỗi ở chính lệnh ghi, hạn mức CDP thật). Không viết thêm |
| Trang đang tải đúng lúc bản mới kích hoạt (dựng được trong Chromium thật, log develop ghi chưa dựng được) | Mở lại đúng 1 lần, ra bản mới |
| Tab đã tải xong, đang gõ, tab khác cập nhật | Không tải lại, không xin file nào khi chuyển trang. Không mất chữ |
| Deploy A, B, A, C, B rồi cập nhật, rồi quay lui A | Đúng bản, tải lại 1 lần, còn đúng 1 kho, mất mạng vẫn mở |
| Không có SW, hoặc `register` lỗi | App chạy, console sạch |
| Mở `/assets/x`, `/assets/x.js`, `/icons/khong.png`, `/sw.js` khi có SW | File thiếu ra 404 thật, `/sw.js` ra file |
| `vercel.json` qua `@vercel/routing-utils` 6.6.6 (thư viện chuyển cấu hình của Vercel) | Không lỗi cú pháp. Rewrite và header khớp đúng nhóm FR-34, không chồng nhau. Chưa kiểm trên Vercel thật |
| 360 px, 640x360, tên file 180 ký tự | Không tràn, nút luôn tới được |

## 3. Tiêu chí nghiệm thu

| AC | Kết quả | Bằng chứng |
|---|---|---|
| 1a-1d, 2a, 2b | Pass | `t8-backup.spec.ts`, `backup-service.test.ts`, contract |
| 3a-3d | Pass | `t8-restore.spec.ts`, contract 2 implementation |
| 4a-4f | Pass | `backup-file.test.ts`, `t8-restore.spec.ts`, thử nghiệm mục 2 |
| 5a | **Fail** một phần | Luồng thường đạt. Xoá khi đang sao lưu: lỗi 2 |
| 5b, 5c | Pass | Contract, `t8-tabs.spec.ts`, thử nghiệm mục 2 |
| 6, 7a-7c | Pass | `SettingsPage.test.tsx`, `backup-reminder.test.ts`, `t8-tabs.spec.ts` |
| 8a-8c, 8e-8g | Pass | `manifest.test.ts`, `tests/pwa`, `service-worker.test.ts`, `vercel-config.test.ts`. 8b có đối chứng |
| 8d | Chưa kiểm | Chờ anh Dien, không chặn merge |
| 9a-9f | Pass | `update.spec.ts`, `app-updater.test.ts` |
| 10a-10d, 11 | Pass | Contract, `plant-service.test.ts`, grep ra 0 kết quả |
| 12 | **Fail** một phần | Focus của hộp thoại khôi phục: lỗi 1. Phần còn lại đạt |
| 13, 14 | Pass | E2e và [P]. Diff schema, nội dung, lockfile rỗng, `package.json` chỉ đổi `scripts` |
| 15 | Pass | Test cũ chỉ đổi đúng các dòng trong bảng mục 6, không thêm `only`. Một `skip` mới là bài đo NFR-1 |
| 16 | Pass | Mục 1 |

## 4. Góp ý không chặn

1. Cây có ngày vào giai đoạn gần 9999-12-31 (chỉ có thể từ file sửa tay) làm `/today` luôn báo "Chưa cập nhật được lịch việc." vì cộng ngày vượt năm 9999. Xoá cây là hết.
2. Hộp thoại khôi phục đặt focus sẵn vào "Thay thế toàn bộ dữ liệu", và tên file dài đẩy tiêu đề khỏi màn hình. Nên focus "Huỷ" và giới hạn số dòng của tên file.
3. Sau khi sao lưu xong, focus về `BODY` vì nút bị `disabled` lúc chạy. Kết quả vẫn được đọc qua `role="status"`.
4. `/today` có thể có hai nút cùng tên "Để sau" (bản mới, nhắc sao lưu). Nên thêm `aria-label` để phân biệt.
5. `app-updater.ts`: tab tải lại bằng Shift+F5 không có `controller`, nên khi tab khác cập nhật sẽ không thấy thông báo (đọc mã, chưa chạy thử). Vô hại vì mã đã tải đủ.
6. Mở thẳng `/index.html` ra trang 404 của app.

---

# Review vòng 2

- Commit được review `f667e0b`, trọng tâm diff `0387279..HEAD` (23 file).

**STATUS: APPROVED.** Cả 3 lỗi vòng 1 đã sửa đúng, không thấy hồi quy.

## 1. Lỗi vòng 1 (tái hiện lại trong Chromium)

| Lỗi | Kết quả |
|---|---|
| 1. Focus hộp thoại khôi phục | **Đã sửa.** Mở hộp chọn file bằng phím Enter, đóng bằng Esc, Enter trên "Huỷ", bấm "Huỷ", hoặc chọn file lỗi: focus về ô chọn file cả 4 ca |
| 2. `lastBackupAt` ghi vào kho mới | **Đã sửa.** Cùng tab (9 ảnh, chậm 400 ms mỗi ảnh): nút Xoá và ô Khôi phục bị vô hiệu, rời Cài đặt rồi quay lại vẫn vậy, xong thì mở khoá. Tab khác xoá lúc đang tạo file: `settings` vẫn rỗng. Xoá rồi thêm cây mới (ca cùng tab): `/today` hiện banner nhắc |
| 3. SW mở lại trang vô hạn | **Đã sửa.** 12 ca (mất cả kho, mất `index.html`, mất JS, chỉ còn `index.html`; server trả 404 JS, 404 JS và CSS, 503 JS): mỗi ca đúng 1 lần điều hướng trong 6 giây (vòng 1: 335 lần) |

## 2. Tìm hồi quy (thử nghiệm tạm, đã xoá khỏi repo)

| Chỗ rủi ro | Kết quả |
|---|---|
| Tab khác bị đóng băng (CDP) lúc đang đổi ảnh | Tab này xoá xong trong khoảng 0,2 giây, vì khoá không giữ trong lúc tạo file |
| Đóng băng đúng lúc đang đọc kho, 24 lượt, 12 lượt tab kia còn giữ khoá | Khôi phục ở tab này luôn xong, dưới 0,3 giây |
| Khoá bị giữ mãi (giả lập, không gặp ở luồng thật) | Hộp thoại đứng ở "Đang xoá...", chạy tiếp ngay khi tab kia đóng. Xem góp ý 1 |
| Không có Web Locks | Sao lưu, khôi phục, xoá đều chạy, console sạch |
| `locks.request` báo lỗi; IndexedDB lỗi giữa chừng | Báo lỗi đúng, khoá chung được mở, làm lại thành công |
| Hai tab cùng khôi phục, 6 vòng | Không treo, kho là trọn một trong hai file, cả hai tab hiện đúng dữ liệu |
| Dấu đổi sớm, ép `storage`, `pageshow`, `visibilitychange` vào khoảng giữa lúc đổi dấu và lúc dựng lại | Vẫn thấy "Đã khôi phục..." đủ 8 giây, không có câu "ở tab khác". Khoảng này đo được khoảng 4 ms |
| Tab khác đọc dấu cũ sau khi nhận khoá | 0/200 lượt trong Chromium |
| `Dialog` dùng chung | 7 hộp thoại khác không truyền `initialFocus`, hành vi như cũ, trọn bộ e2e pass |

## 3. Lệnh đã chạy thật

| Lệnh | Kết quả |
|---|---|
| `npm run lint`, `format:check`, `typecheck` | Pass |
| `npm test` | 62 file, 1246 test pass |
| `npm run test:e2e` (trọn bộ, 1 lần) | Bộ cũ: 701 passed, 22 skipped, 0 failed (5,6 phút). Bộ PWA: 18 passed |
| `npm run build` (sau cùng) | Pass, `dist/` là bản thường, không có hook e2e |

## 4. Tiêu chí nghiệm thu

AC-T8-5a và AC-T8-12 chuyển từ Fail một phần sang **Pass**. AC-T8-16 chạy lại, Pass. Các AC còn lại giữ kết quả vòng 1, test tương ứng đều pass ở lần chạy này. AC-T8-8d vẫn **chưa kiểm**, chờ anh Dien, không chặn merge.

## 5. Góp ý không chặn

1. `withDataLock` chờ không giới hạn. Nếu có trình duyệt để tab ngủ mà vẫn giữ khoá (chưa kiểm trên Safari iOS), hộp thoại sẽ đứng ở "Đang xoá..." hoặc "Đang khôi phục..." cho tới khi đóng tab kia. Có thể thêm vào bảng 6.1: sao lưu ở một tab, chuyển ngay sang tab khác rồi xoá.
2. Màn hình ngang thấp (640x360): focus sẵn vào "Huỷ" làm hộp thoại khôi phục cuộn xuống, tiêu đề bị cắt nửa trên. Bảng số, cảnh báo và hai nút vẫn thấy đủ.
3. Góp ý 1, 5, 6 của vòng 1 để nguyên, chấp nhận được.
