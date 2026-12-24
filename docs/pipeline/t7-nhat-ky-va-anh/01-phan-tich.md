# Phân tích T7 - Nhật ký và ảnh (M3) - F08

> Trạng thái: **sẵn sàng cho develop**. Điểm chưa chốt với anh Dien được chọn theo phương án ít rủi ro, ghi ở mục 7 (Q1-Q20), đổi được sau.
>
> Tài liệu gốc: `docs/pipeline/plant-care-mvp/01-phan-tich.md` (US10, mục 7.2-7.4, 9, 10, AC-T7-1..7), `docs/pipeline/t5-cay-cua-toi/01-phan-tich.md` (FR-30, FR-43, Q2, Q11), `docs/pipeline/t6-lich-cham-soc/` (FR-17, `03-review-log.md`, `04-qc-log.md` góp ý vòng 2).

## 1. Mục tiêu

- **Cho ai:** người đang trồng cây, muốn ghi lại cây lớn thế nào theo ngày.
- **Kết quả:** từ trang chi tiết cây, ghi được ghi chú, chiều cao và ảnh theo ngày; xem lại thành dòng thời gian có nhãn giai đoạn; phóng to ảnh; sửa và xoá được.

## 2. Hiện trạng liên quan

- **Kiểu dữ liệu đã đủ:** `JournalEntry` có `plantId`, `date`, `note`, `heightCm`, `photoIds`, `stageKey`. `Photo` có bản resize, thumbnail, kích thước. T7 **không cần đổi schema**.
- **Kiểm ở tầng dữ liệu chỉ là cấu trúc:** giới hạn 2000 ký tự, 0-1000 cm, 5 ảnh, "phải có ghi chú hoặc ảnh", ngày tương lai đều chưa có ở đâu (T2 giao cho T7).
- **Dọn ảnh đã có và đã test:** `journal.update` (bỏ ảnh), `journal.delete`, `plants.delete` xoá ảnh không còn tham chiếu trong cùng transaction.
- **Chưa nguyên tử khi thêm ảnh:** `photos.create` và `journal.create` là các transaction riêng. Tab bị đóng giữa chừng thì ảnh mồ côi nằm lại mãi, vì ảnh chưa ai tham chiếu không tự bị xoá.
- **Xử lý ảnh có sẵn** (`src/lib/image-resize.ts`, `src/domain/image-size.ts`): kiểm 10 MB, giải mã, xuất JPEG cạnh dài ≤ 1600 và thumbnail ≤ 400. Lệnh giải mã không nêu rõ hướng EXIF, và chưa có test cho ảnh xoay.
- **Nút "Ghi nhật ký"** ở `src/pages/PlantDetailPage.tsx` đang `disabled`, kèm chữ "Tính năng nhật ký đang được xây dựng."
- **"Hôm nay" động** có ở `useSchedule().state.today`. Store tăng `version` khi tab trở lại `visible`, trang chi tiết đọc lại theo số này.
- **StageHistory có thể có 2 dòng đang mở** nếu hai tab bấm Chuyển trùng thời điểm (góp ý 1, QC T6 vòng 2). T7 là tính năng đầu tiên đọc StageHistory để hiển thị.
- **Thông báo hết bộ nhớ hiện tại** (`saveErrorMessage`) được test cũ khẳng định nguyên văn và chưa nhắc sao lưu.
- **Bundle:** index 151 kB, vendor 380 kB, không cảnh báo. `vercel.json` trả `index.html` cho mọi đường dẫn không có file, kể cả file JS cũ đã mất.
- **Test cũ ràng buộc giao diện mới** (không được sửa, nên giao diện phải tương thích):
  - `t5-actions.spec.ts` ~152-158 và `t5-list.spec.ts` ~152 tìm nút theo tên chứa "Xoá" (không `exact`) trên cây **có sẵn 1 mục nhật ký**. Trang chi tiết có thêm nút nào chứa "Xoá" là hỏng.
  - `t5-detail.spec.ts` ~45 và `qc-t5-independent.spec.ts` ~449 tìm "Ghi nhật ký" với vai trò `button`, `exact`.
  - `qc-t5-independent.spec.ts` ~641-652: mọi con số trong chữ của trang chi tiết phải có trong dữ liệu cây. Vì vậy trạng thái nhật ký rỗng không được có chữ số.

## 3. Phạm vi

**Trong phạm vi**
1. Bật nút "Ghi nhật ký", trang ghi và trang sửa nhật ký, xoá mục.
2. Chọn/chụp 0-5 ảnh mỗi mục, báo lỗi từng file, ảnh đúng chiều.
3. Mục "Nhật ký" ở trang chi tiết: dòng thời gian, nhãn giai đoạn, xem ảnh phóng to. Cây đã kết thúc chỉ xem.
4. Ghi mục và ảnh mới trong một transaction (thêm phương thức repository, không đổi schema).
5. Báo lỗi hết dung lượng.
6. Sửa test cũ đúng theo bảng ở mục 6, cập nhật README (dòng trạng thái) và `src/data/repositories/README.md` (cách tạo ảnh nhật ký).

**Ngoài phạm vi**
- Xuất/nhập sao lưu, hiển thị dung lượng, PWA (T8). Biểu đồ chiều cao và trang xem ảnh theo thời gian (T10). Nút "Ghi nhật ký" ở kết quả chẩn đoán (T9).
- Ghi nhật ký từ `/today`, nhật ký chung của nhiều cây, tìm kiếm/lọc, sắp lại thứ tự ảnh, chú thích từng ảnh, cắt/xoay ảnh, video, dùng ảnh nhật ký làm ảnh đại diện, lưu nháp.
- Sửa `transitionStage` (Q4). Tách route bằng lazy (Q14).
- Sửa `src/content/data/**`, schema nội dung, whitelist, `docs/content-sources.md`.

## 4. Yêu cầu chức năng

### 4.1. Điểm vào và đường dẫn
- **FR-1:** cây đang trồng: nút "Ghi nhật ký" (vẫn là `button`, tên đúng "Ghi nhật ký") bấm được, mở trang ghi. Bỏ câu "Tính năng nhật ký đang được xây dựng."
- **FR-2:** đường dẫn mới:

  | URL | h1 và title |
  |---|---|
  | `/my-plants/:plantId/journal/new` | "Ghi nhật ký" |
  | `/my-plants/:plantId/journal/:entryId/edit` | "Sửa nhật ký" |

  - Trang nêu tên cây. Mục "Cây của tôi" trên nav active. Tải lại trang vẫn đúng.
  - Cây không tồn tại, mục không tồn tại, hoặc mục thuộc cây khác: 404 của app.
  - Cây đã kết thúc: không có form, hiện "Cây đã kết thúc, nhật ký chỉ xem được." và link về trang chi tiết.
  - Đọc dữ liệu lỗi: thông báo tiếng Việt, không trắng trang.
- **FR-3:** cây mất loại cây hoặc giai đoạn trong thư viện vẫn ghi nhật ký được.

### 4.2. Form

- **FR-4 Trường:**

  | Trường | Mặc định | Ràng buộc | Lỗi tại trường |
  |---|---|---|---|
  | Ngày | hôm nay theo giờ thiết bị | ngày có thật, từ 01/01/2000 tới hôm nay (tính cả hai đầu) | "Vui lòng chọn ngày." / "Ngày không được ở tương lai." / "Ngày không được trước 01/01/2000." |
  | Ghi chú | trống | ≤ 2000 ký tự, có dòng "`n`/2000" | "Ghi chú tối đa 2000 ký tự." |
  | Chiều cao (cm) (tuỳ chọn) | trống | 0-1000, tối đa 1 chữ số thập phân, nhận cả "12,5" và "12.5" | "Chiều cao cần từ 0 đến 1000 cm, tối đa 1 chữ số thập phân." |
  | Ảnh (tuỳ chọn) | trống | 0-5 ảnh | theo FR-9, FR-10 |

- **FR-5 Ghi chú:** chuẩn hoá NFC, bỏ khoảng trắng đầu/cuối, đếm theo code point (như tên cây T5). Giữ xuống dòng ở giữa, CRLF tính và lưu là một ký tự xuống dòng. Dán quá 2000 ký tự thì không tự cắt, chỉ báo lỗi.
- **FR-6 Phải có nội dung:** không có ghi chú (hoặc toàn khoảng trắng) và không có ảnh thì không lưu, báo "Hãy viết ghi chú hoặc thêm ít nhất một ảnh." Chỉ có chiều cao cũng chưa đủ.
- **FR-7 Ngày:**
  - "Hôm nay" dùng để kiểm là ngày **lúc bấm Lưu**. Form đang mở qua nửa đêm thì ngày đã điền không tự đổi.
  - Khi sửa, giữ nguyên ngày cũ thì luôn hợp lệ, kể cả khi ngày đó nằm sau hôm nay do đổi múi giờ.
- **FR-8 Lưu:** sai thì báo ngay dưới trường (`aria-invalid`, `aria-describedby`), focus về trường sai đầu tiên. Đang lưu hoặc đang xử lý ảnh thì nút "Lưu" vô hiệu; bấm nhanh nhiều lần chỉ tạo 1 mục. Có "Huỷ" về trang chi tiết, không ghi gì và không hỏi lại.

### 4.3. Ảnh
- **FR-9 Hai lối chọn (AC-T7-5),** luôn hiện ở mọi thiết bị, đều là ô chọn file có nhãn:
  - "Chụp ảnh": `accept="image/*"`, `capture="environment"`, mỗi lần 1 ảnh.
  - "Chọn ảnh": `accept="image/*"`, `multiple`, **không** có `capture`.
  - Chọn thêm nhiều lần thì cộng dồn. Đủ 5 ảnh thì cả hai lối vô hiệu kèm "Đã đủ 5 ảnh."
- **FR-10 Lỗi từng file (AC-T7-2):**
  - Mỗi file lỗi có một dòng gồm **tên file** và lý do, dùng thông báo có sẵn: "Ảnh quá lớn (tối đa 10MB)." hoặc "Không đọc được ảnh này. Hãy chọn ảnh JPEG, PNG hoặc WebP."
  - File hợp lệ trong cùng lượt vẫn được thêm, theo thứ tự đã chọn. Ảnh đã có không mất.
  - Quá 5 ảnh: nhận các ảnh hợp lệ đầu tiên cho đủ 5, báo "Mỗi mục tối đa 5 ảnh. Chưa thêm: `<tên các file>`." File lỗi không chiếm chỗ.
  - Dòng lỗi không chặn Lưu, và được thay ở lượt chọn kế tiếp.
- **FR-11 Xử lý (AC-T7-3):** dùng lại module của T5: cạnh dài ≤ 1600 px, thumbnail ≤ 400 px, giữ tỉ lệ, không phóng to. Xử lý lần lượt từng file.
- **FR-12 Hướng ảnh:** ảnh có EXIF xoay phải được lưu **đúng chiều** ở cả bản lớn và thumbnail; `width`/`height` là kích thước sau khi xoay. Ảnh lưu không còn EXIF (gồm vị trí GPS). Áp luôn cho ảnh đại diện vì dùng chung module.
- **FR-13 HEIC, ảnh hỏng, ảnh quá lớn điểm ảnh:** trình duyệt giải mã được thì nhận, không được thì báo lỗi của file đó như FR-10, không crash.
- **FR-14 Xem trước:** mỗi ảnh đã chọn có ảnh nhỏ và nút bỏ có tên phân biệt được (vd "Bỏ ảnh 2"). Chưa bấm Lưu thì **không ghi ảnh nào** vào kho dữ liệu, và bỏ ảnh cũ khi sửa cũng chưa xoá thật.

### 4.4. Ghi dữ liệu
- **FR-15 Nguyên tử:** tạo hoặc sửa mục cùng với ảnh mới nằm trong **một transaction** ở tầng repository. Lỗi ở bất kỳ bước nào thì không có mục mới, không có ảnh mồ côi, mục cũ và ảnh cũ còn nguyên.
  - Chỉ **thêm** phương thức vào interface, không đổi nghĩa phương thức cũ, có contract test cho cả IndexedDB và in-memory.
  - Giải mã/thu nhỏ ảnh xong trước khi mở transaction.
- **FR-16 Cây còn trồng (R7):** tạo, sửa, xoá mục đều kiểm tra cây còn `active` **trong cùng transaction**. Cây vừa kết thúc ở tab khác thì không ghi gì và báo "Cây đã kết thúc, nhật ký chỉ xem được." Cây hoặc mục vừa bị xoá ở tab khác thì báo "Mục nhật ký hoặc cây không còn nữa." Form giữ nội dung đã nhập.
- **FR-17 Nhãn giai đoạn:** `stageKey` được **tính theo ngày của mục và lưu lúc ghi**:
  1. Ngày ≥ ngày vào giai đoạn hiện tại của cây: lấy giai đoạn hiện tại.
  2. Ngày cũ hơn: trong StageHistory của cây, lấy dòng có `enteredOn` ≤ ngày đó và muộn nhất; bằng nhau thì lấy dòng tạo sau. Không dựa vào `exitedOn`.
  3. Không có dòng nào: `null`.
  - Khi sửa: đổi ngày thì tính lại, không đổi ngày thì giữ `stageKey` cũ.
  - Quy tắc phải cho kết quả đúng khi có 2 dòng StageHistory trùng đang mở.
- **FR-18 Sửa mục:** form điền sẵn giá trị hiện có, thêm/bỏ ảnh được. Ảnh giữ lại đứng trước theo thứ tự cũ, ảnh mới thêm vào sau, tổng ≤ 5. Ảnh bị bỏ mà không còn ai tham chiếu thì bị xoá.
- **FR-19 Xoá mục:** nút "Xoá mục này" nằm ở **trang sửa** (Q9). Có hộp thoại xác nhận nêu ngày của mục và "Ghi chú và ảnh của mục này sẽ bị xoá và không khôi phục được." Huỷ hoặc Esc không đổi gì. Xoá xong thì ảnh chỉ mục này dùng bị xoá cùng.
- **FR-20 Sau khi lưu/xoá:** về trang chi tiết (thay lịch sử, Back không quay lại form vừa gửi), mục Nhật ký nằm trong vùng nhìn thấy, có thông báo `role="status"` "Đã lưu nhật ký." hoặc "Đã xoá mục nhật ký." Tải lại trang thì thông báo **không** hiện lại.
- **FR-21 Xoá cây (R8):** xoá luôn mọi mục nhật ký và ảnh. Hành vi này có sẵn, T7 kiểm lại với dữ liệu tạo qua giao diện.

### 4.5. Dòng thời gian
- **FR-22:** trang chi tiết có mục "Nhật ký" (h2), cho cả cây đang trồng (sau "Việc sắp tới") và cây đã kết thúc.
  - Sắp theo ngày giảm dần; cùng ngày thì mục tạo sau đứng trước (đúng thứ tự repository).
  - Hiện 20 mục mới nhất, còn nữa thì có nút "Xem thêm nhật ký", mỗi lần thêm 20.
  - Rỗng: "Chưa có mục nhật ký nào." (không có chữ số).
  - Đọc nhật ký lỗi thì chỉ mục này báo lỗi, phần còn lại của trang vẫn dùng được.
- **FR-23 Mỗi mục:** ngày DD/MM/YYYY; tên giai đoạn từ nội dung, hoặc "Không rõ giai đoạn" khi `stageKey` là `null` hay không còn trong thư viện; ghi chú; "Cao `<số>` cm" với dấu phẩy thập phân (vd "Cao 12,5 cm", có hiện khi bằng 0); các thumbnail; link "Sửa" có tên phân biệt được (vd "Sửa nhật ký ngày 07/12/2026"). Cây đã kết thúc không có link "Sửa".
- **FR-24 Ghi chú là text (AC-T7-6):** hiện nguyên văn, giữ xuống dòng, không tự biến URL thành link. Chuỗi dài không khoảng trắng không làm vỡ bố cục.
- **FR-25 Phóng to:** bấm thumbnail mở hộp thoại hiện bản ảnh lớn vừa khung nhìn, đúng tỉ lệ. Có Đóng; mục nhiều ảnh thì có ảnh trước/sau. Theo quy tắc hộp thoại FR-43 của T5 (focus vào trong, Esc đóng, trả focus về thumbnail).
- **FR-26:** ảnh có `alt` nêu ngày và thứ tự (vd "Ảnh nhật ký ngày 07/12/2026, 1 trên 3"). Bản ghi ảnh bị thiếu hoặc không giải mã được thì hiện "Không hiển thị được ảnh này.", không crash.

### 4.6. Lỗi lưu
- **FR-27 Hết dung lượng (AC-T7-7):** hiện `role="alert"`: "Bộ nhớ trình duyệt đã đầy nên chưa lưu được nhật ký. Hãy bỏ bớt ảnh ở mục này, hoặc xoá ảnh hay cây cũ rồi thử lại. App chưa có chức năng sao lưu, nên hãy giữ ảnh gốc trên máy trước khi xoá."
  - Form giữ nguyên chữ và ảnh đã chọn. Dữ liệu cũ không đổi. Bỏ bớt ảnh rồi Lưu lại được.
  - Không đổi thông báo hết bộ nhớ ở các chỗ khác. T8 cập nhật câu này khi có sao lưu.
- **FR-28 Lỗi khác:** "Không lưu được nhật ký. Vui lòng thử lại." Form giữ nguyên.

## 5. Yêu cầu phi chức năng
- **NFR-1:** cây có 40 mục, 200 ảnh: trang chi tiết hiện 20 mục đầu trong < 1 giây sau khi app đã tải. Dòng thời gian chỉ hiển thị thumbnail, bản lớn chỉ dùng khi phóng to.
- **NFR-2:** 360, 1024, 1440 px không cuộn ngang, kể cả form có 5 ảnh, dòng lỗi có tên file dài và hộp thoại ảnh. Vùng chạm ≥ 44×44 px. Bottom nav không che nội dung cuối trang.
- **NFR-3:** mọi trường có nhãn, danh sách lỗi file được trình đọc màn hình đọc, bỏ một ảnh thì focus không rơi về `body`.
- **NFR-4:** không gửi dữ liệu ra ngoài, console sạch, object URL được giải phóng. Không `dangerouslySetInnerHTML`.
- **NFR-5:** quy tắc kiểm form và tính giai đoạn nằm ở `src/domain`, qua `t5-domain-purity.test.ts`. UI chỉ dùng repository. Không thêm dependency.

## 6. Tiêu chí nghiệm thu

Ký hiệu: **[U]** Vitest, **[E]** Playwright, **[R]** đọc mã/diff, **[TC]** thủ công trên thiết bị thật. E2E tính ngày từ "hôm nay" của trình duyệt hoặc dùng `page.clock`.

### A. Ghi mục (AC-T7-1)
- [ ] **AC-T7-1a [E]:** trang chi tiết: "Ghi nhật ký" bấm được, không còn chữ "đang được xây dựng"; mở đúng URL, h1, title; ngày = hôm nay. Ghi chú 2 dòng + "12,5" + 1 ảnh, Lưu: về trang chi tiết, mục hiện đủ, còn nguyên sau khi tải lại. Hook xác nhận `note`, `heightCm = 12.5`, `photoIds` dài 1, `stageKey`.
- [ ] **AC-T7-1b [U]:** ghi chú 2000 ký tự hợp lệ, 2001 lỗi; 2000 ký tự có dấu dạng NFD và 2000 emoji hợp lệ; CRLF đếm là 1.
- [ ] **AC-T7-1c [U]:** chiều cao "", "0", "1000", "12,5", "12.5" hợp lệ (rỗng là `null`); "-1", "1000,1", "12,55", "abc", "1e2", "1.000,5" lỗi.
- [ ] **AC-T7-1d [U]:** ngày hôm nay, hôm qua, 2000-01-01 hợp lệ; ngày mai, 1999-12-31, rỗng, 2026-02-30 lỗi. Sửa mục có ngày ở tương lai mà giữ nguyên ngày thì hợp lệ.
- [ ] **AC-T7-1e [U/E]:** chỉ chiều cao, hoặc ghi chú toàn khoảng trắng: không lưu, có lỗi FR-6. Chỉ ghi chú, hoặc chỉ ảnh: lưu được.
- [ ] **AC-T7-1f [E]:** `Asia/Ho_Chi_Minh` lúc 2026-12-31T17:30:00Z: ngày mặc định 01/01/2027, lưu được. Cùng thời điểm ở UTC: mặc định 31/12/2026.
- [ ] **AC-T7-1g [E]:** mở form lúc 23:59, qua 00:00: ngày đã điền không đổi; chọn ngày mới thì lưu được.
- [ ] **AC-T7-1h [E]:** bấm Lưu 3 lần nhanh ra đúng 1 mục. Back không trở lại form vừa gửi. Tải lại không hiện lại "Đã lưu nhật ký."

### B. Ảnh (AC-T7-2, AC-T7-3)
- [ ] **AC-T7-2a [E]:** một lượt gồm PNG hợp lệ, text đổi đuôi `.jpg`, file 10 MB + 1 byte, JPEG hợp lệ: 2 dòng lỗi đúng tên và lý do, 2 ảnh xem trước. Lưu ra đúng 2 ảnh, đúng thứ tự.
- [ ] **AC-T7-2b [E/U]:** chọn 7 ảnh hợp lệ: nhận 5 ảnh đầu, nêu tên 2 file còn lại, hai lối chọn vô hiệu. Bỏ 1 ảnh thì chọn lại được. Có 4 ảnh, thêm 1 file lỗi và 1 file tốt: đủ 5.
- [ ] **AC-T7-2c [E]:** chọn ảnh rồi Huỷ, hoặc bỏ ảnh rồi lưu: kho dữ liệu không có ảnh thừa.
- [ ] **AC-T7-3a [E]:** PNG 3000×2000: giải mã Blob đã lưu ra 1600×1067, thumbnail cạnh dài ≤ 400, khớp `width`/`height`. Ảnh 300×200 giữ nguyên cỡ. Test kích thước cũ (`image-size.test.ts`) vẫn pass.
- [ ] **AC-T7-3b [E]:** JPEG có EXIF hướng 6 (điểm ảnh gốc nằm ngang, màu các góc khác nhau): ảnh lưu dạng dọc, màu các góc đúng vị trí ở cả bản lớn và thumbnail. Blob lưu không có đoạn EXIF.

### C. Dòng thời gian, sửa, xoá (AC-T7-4)
- [ ] **AC-T7-4a [E]:** 4 mục, 2 mục cùng ngày: thứ tự đúng FR-22, tên giai đoạn lấy từ dữ liệu.
- [ ] **AC-T7-4b [U]:** cây qua A (01/12), B (10/12), C (20/12, hiện tại): ngày 05/12, 10/12, 19/12, 20/12 ra A, B, B, C; 30/11 ra `null`. Hai dòng B cùng `enteredOn` đang mở: kết quả không đổi. Hai lần chuyển trong một ngày: lấy giai đoạn sau.
- [ ] **AC-T7-4c [E]:** ghi mục ở giai đoạn 1 rồi chuyển sang giai đoạn 2 cùng ngày: mục cũ vẫn ghi giai đoạn 1. [U] Sửa ghi chú giữ `stageKey`, đổi ngày thì tính lại.
- [ ] **AC-T7-4d [E]:** `stageKey` là `null` hoặc không còn trong thư viện: "Không rõ giai đoạn", không crash.
- [ ] **AC-T7-4e [E]:** bấm thumbnail: hộp thoại hiện bản lớn (kích thước thật lớn hơn 400 với ảnh gốc lớn), ảnh trước/sau, Đóng, Esc, focus về thumbnail.
- [ ] **AC-T7-4f [E]:** sửa mục 3 ảnh: bỏ 1, thêm 1, đổi ghi chú. Đúng sau tải lại, ảnh bị bỏ không còn trong kho, 2 ảnh kia còn. Bỏ ảnh rồi Huỷ: không đổi gì.
- [ ] **AC-T7-4g [E]:** xoá mục: Huỷ/Esc không đổi; xác nhận thì mục và ảnh mất, mục khác còn. [U] Ảnh còn được mục khác hoặc ảnh đại diện dùng thì giữ.
- [ ] **AC-T7-4h [E]:** kết thúc cây: dòng thời gian và phóng to ảnh vẫn dùng được; không có "Ghi nhật ký", không có "Sửa"; hai URL ghi/sửa hiện "Cây đã kết thúc, nhật ký chỉ xem được."
- [ ] **AC-T7-4i [E]:** xoá cây có 2 mục và ảnh tạo qua giao diện: không còn mục và ảnh nào của cây, cây khác còn nguyên.
- [ ] **AC-T7-4j [U/E]:** 404 với cây lạ, mục lạ, mục của cây khác. `/my-plants/a/b` vẫn 404.
- [ ] **AC-T7-4k [E]:** 25 mục: thấy 20, bấm "Xem thêm nhật ký" thấy đủ 25 và nút biến mất.
- [ ] **AC-T7-4l [E]:** ảnh có byte hỏng hiện "Không hiển thị được ảnh này." [U] Ảnh thiếu bản ghi cũng vậy.

### D. Camera và thư viện ảnh (AC-T7-5)
- [ ] **AC-T7-5a [E] - tự động, chặn merge:** trang ghi và trang sửa có đúng hai lối theo FR-9: đủ `accept`, `capture="environment"` chỉ ở "Chụp ảnh", `multiple` chỉ ở "Chọn ảnh". Đưa file qua từng lối đều thêm được ảnh, và cộng dồn.
- [ ] **AC-T7-5b [TC] - chờ anh Dien, KHÔNG chặn merge:** thử trên máy thật theo bảng dưới. Agent không có thiết bị nên log của develop, review, qc phải ghi **"Chưa kiểm, chờ anh Dien"**, không được ghi Pass. AC-T7-5 gốc chỉ đóng khi bảng này đã được điền, và phải điền trước khi phát hành v0.1.

  | Bước | Chrome Android | Safari iOS |
  |---|---|---|
  | "Chụp ảnh" mở camera sau, chụp xong ảnh vào form | chưa kiểm | chưa kiểm |
  | "Chọn ảnh" mở thư viện ảnh, chọn được nhiều ảnh | chưa kiểm | chưa kiểm |
  | Ảnh chụp dọc và ngang đều đúng chiều sau khi lưu | chưa kiểm | chưa kiểm |
  | Ảnh HEIC từ thư viện: lưu được, hoặc báo lỗi rõ | chưa kiểm | chưa kiểm |
  | Viết ghi chú trước rồi mới chụp: ghi chú còn nguyên | chưa kiểm | chưa kiểm |

### E. An toàn và lỗi lưu (AC-T7-6, AC-T7-7)
- [ ] **AC-T7-6 [E]:** ghi chú `<img src=x onerror=alert(1)><script>alert(2)</script>` hiện nguyên văn ở dòng thời gian và form sửa, không có `alert`, không có phần tử `img[src="x"]`. Tên file chứa HTML ở dòng lỗi cũng nguyên văn.
- [ ] **AC-T7-7a [E]:** ép hạn mức nhỏ bằng CDP `Storage.overrideQuotaForOrigin` rồi lưu mục có ảnh: hiện đúng thông báo FR-27, form còn nguyên; toàn bộ dữ liệu trước đó (cây, việc, nhật ký, byte ảnh) không đổi, không có ảnh mồ côi. Bỏ giới hạn, Lưu lại: thành công. Nếu CDP không gây lỗi ổn định thì tiêm `QuotaExceededError` vào thao tác ghi IndexedDB, ghi rõ trong develop log.
- [ ] **AC-T7-7b [U] contract, 2 implementation:** tạo và sửa kèm ảnh mới là nguyên tử: lỗi ở ảnh thứ 2 hoặc ở bước ghi mục thì không có mục/ảnh mới, mục cũ và ảnh cũ còn nguyên.
- [ ] **AC-T7-7c [U] contract, 2 implementation:** cây không `active`, cây không tồn tại, mục không tồn tại: tạo/sửa/xoá đều không ghi gì.
- [ ] **AC-T7-7d [U]:** cây kết thúc ở nơi khác khi form đang mở: có thông báo FR-16, dữ liệu không đổi, form còn nội dung. Lỗi lưu khác: thông báo FR-28.

### F. Phi chức năng và hồi quy
- [ ] **AC-T7-8 [E]:** NFR-1 với 40 mục, 200 ảnh.
- [ ] **AC-T7-9 [E]:** NFR-2 ở 3 viewport, với ghi chú 2000 ký tự không khoảng trắng.
- [ ] **AC-T7-10 [E]:** luồng ghi, phóng to, sửa, xoá: console sạch, không request ra ngoài.
- [ ] **AC-T7-11 [R]:** `CURRENT_SCHEMA_VERSION` vẫn là 2, `MIGRATIONS` không đổi. Diff nội dung, whitelist, `docs/content-sources.md`, dependency rỗng.
- [ ] **AC-T7-12 - test cũ vẫn xanh:** toàn bộ test cũ pass. Chỉ sửa kỳ vọng theo bảng dưới; không xoá, không thêm `skip`/`only`. Cần sửa chỗ khác thì dừng và hỏi điều phối.
- [ ] **AC-T7-13:** các lệnh ở mục 8 pass. Build không cảnh báo chunk > 500 kB, không nâng `chunkSizeWarningLimit`, `dist/` không có hook e2e.

**Test cũ được phép sửa** (đã tìm bằng grep "nhật ký", "journal", "đang được xây dựng", "toBeDisabled" trên `src`, `tests`, `tools`)

| File | Hiện tại | Đổi thành |
|---|---|---|
| `tests/e2e/t5-detail.spec.ts` ~184-198 (AC-T5-5e) | Nút vô hiệu, có chữ giải thích, bấm không đổi trang, không ghi dữ liệu | Nút bấm được, không còn chữ giải thích, bấm thì mở trang ghi. Giữ ý "chưa Lưu thì `journal.listByPlant` rỗng" |
| `tests/e2e/qc-t5-independent.spec.ts` ~453-454 | `toBeDisabled()` và "Tính năng nhật ký đang được xây dựng." hiển thị | `toBeEnabled()` và chữ đó không còn |

**Chỉ được thêm, không đổi kỳ vọng cũ:** `tests/e2e/data-helpers.ts` (khai báo thêm phương thức nhật ký), `repositoryContract.ts`, `routes.test.tsx`, `PlantDetailPage.test.tsx`, `plant-service.test.ts`.

**Có nhắc nhật ký nhưng phải giữ nguyên:**
- `t5-detail.spec.ts` ~45, `qc-t5-independent.spec.ts` ~449: nút còn hiển thị.
- `t5-actions.spec.ts` ~124, `qc-t5-independent.spec.ts` ~559: cây đã kết thúc không có nút.
- `t5-actions.spec.ts` ~152-158, `t5-list.spec.ts` ~152: nút "Xoá" là duy nhất dù cây có nhật ký.
- `NewPlantForm.test.tsx` ~16, `plant-service.test.ts` ~383, `TodayPage.test.tsx` ~396: thông báo hết bộ nhớ cũ.
- `routes.test.tsx` ~78, 92 ("Tính năng đang được xây dựng." là của trang Cài đặt).

Số dòng là gần đúng.

## 7. Quyết định (anh Dien có thể đổi)

| # | Quyết định | Lý do |
|---|---|---|
| Q1 | Ghi và sửa là **trang riêng**, không phải hộp thoại | Form dài, có ảnh; tránh bấm Esc mất nội dung. Giống trang Sửa cây |
| Q2 | Nhãn giai đoạn **tính theo ngày của mục, lưu lúc ghi** | Ghi bù ngày cũ vẫn đúng giai đoạn; chuyển giai đoạn sau đó không làm đổi nhãn cũ. Trường `stageKey` đã có sẵn |
| Q3 | Không xác định được thì ghi "Không rõ giai đoạn" | Ngày trước mốc đầu tiên app biết. Không đoán |
| Q4 | **Không sửa** lỗi 2 dòng StageHistory mở trong T7, chỉ làm quy tắc FR-17 chịu được | Hai dòng trùng có cùng giai đoạn và ngày vào nên kết quả không đổi. Sửa `transitionStage` là việc riêng, đụng nhiều test T5/T6 |
| Q5 | Cây đã kết thúc: chỉ xem, không ghi/sửa/xoá mục | Đúng R7. Muốn ghi lần thu hoạch cuối thì ghi trước khi bấm Kết thúc |
| Q6 | Thêm phương thức repository để ghi mục và ảnh trong một transaction | Dọn bù như T5 không chạy được khi tab bị đóng giữa chừng, để lại ảnh mồ côi chiếm chỗ |
| Q7 | Không đổi schema, không migration | Các trường đã đủ |
| Q8 | Ngày sớm nhất 01/01/2000, cho phép ngày trước khi cây bắt đầu | AC gốc chỉ cấm tương lai. Mốc 2000 để chặn gõ nhầm năm |
| Q9 | Nút xoá mục nằm ở trang sửa, tên "Xoá mục này" | Tránh nhầm với nút Xoá cây ngay trên cùng trang, và giữ nguyên test cũ |
| Q10 | Chỉ có chiều cao thì chưa lưu được | Đúng nghĩa đen AC-T7-1 |
| Q11 | Chiều cao 1 chữ số thập phân, nhận dấu phẩy và dấu chấm | Thói quen gõ của người Việt; đủ chính xác khi đo bằng thước |
| Q12 | Hai lối "Chụp ảnh" và "Chọn ảnh" luôn hiện, kể cả máy tính | Dò loại thiết bị không tin cậy. Trên máy tính, `capture` bị bỏ qua và mở hộp chọn file |
| Q13 | GIF, SVG và định dạng khác mà trình duyệt giải mã được vẫn nhận, lưu thành JPEG tĩnh | Giữ hành vi T5. Ảnh được vẽ lại nên không mang theo mã |
| Q14 | **Chưa tách route bằng lazy** | Xem đoạn dưới bảng |
| Q15 | Hiện 20 mục mỗi lần | Trang không quá dài khi ghi hằng ngày |
| Q16 | Thông báo hết bộ nhớ nói rõ app chưa có sao lưu | Trung thực: chức năng này thuộc T8 |
| Q17 | Huỷ hoặc rời form không hỏi lại, không lưu nháp | Giống form T5. Xem RR2 |
| Q18 | Không tự đổi ngày trong form khi qua nửa đêm | Không đổi giá trị người dùng đang nhập (Q21 của T6) |
| Q19 | Sửa hướng ảnh ở module dùng chung, ảnh đại diện cũng hưởng | Cùng một lỗi, cùng một chỗ. Ảnh đã lưu từ trước không đổi |
| Q20 | Sửa/xoá áp dụng ngay, không có hoàn tác | Đã có xác nhận khi xoá |

**Q14, chi tiết:** build hiện không còn cảnh báo và phần app chỉ 151 kB, nên lợi ích nhỏ. Rủi ro thì rõ: sau mỗi lần deploy, tab đang mở có thể xin file JS cũ đã mất, `vercel.json` trả về `index.html` nên trang lỗi; khi mất mạng, trang chưa mở lần nào cũng không tải được. Xem lại ở T8, khi service worker lưu sẵn mọi chunk và có luồng báo bản mới, hoặc ở T10 nếu Lighthouse dưới 80. Nếu sau này làm thì phải kèm màn báo lỗi tải chunk có nút tải lại.

## 8. Lệnh kiểm

```bash
cd /home/user/plant-care-app
npm run lint
npm run format:check
npm run typecheck
npm test
npm run test:e2e
npm run build      # chạy lại SAU e2e, vì e2e để lại dist/ có hook
```

## 9. Giả định và rủi ro
- **RR1 (cao) - Camera, HEIC và hướng ảnh trên Safari iOS chưa kiểm được bằng máy.** E2E chỉ chạy Chromium. Giảm thiểu: AC-T7-3b, AC-T7-5a và bảng thử tay AC-T7-5b.
- **RR2 (trung bình) - Android có thể đóng tab khi mở camera** trên máy ít bộ nhớ, làm mất nội dung đang nhập. T7 chưa lưu nháp. Bảng AC-T7-5b có bước kiểm; nếu gặp thật thì mở ticket lưu nháp.
- **RR3 (trung bình) - Mất ảnh vì chưa có sao lưu:** ảnh chỉ nằm trong trình duyệt tới khi T8 xong. Nên làm T8 ngay sau T7 và chưa phát hành v0.1 trước đó.
- **RR4 (trung bình) - Dung lượng tăng nhanh:** 5 ảnh mỗi mục, có thể vài MB. Hiển thị dung lượng thuộc T8.
- **RR5 (thấp) - `transitionStage` vẫn có thể tạo dòng StageHistory trùng (Q4).** T7 chịu được. Nên có ticket riêng đưa thao tác này vào một transaction, tốt nhất trước T8 để file sao lưu không mang dòng trùng.
- **RR6 (thấp) - Kiểm hết dung lượng bằng CDP có thể không ổn định.** Đã có phương án thay ở AC-T7-7a.
- **G1:** một thiết bị một người dùng, dưới 50 cây. Hai tab cùng sửa một mục thì lần lưu sau thắng.
- Nếu cần chia nhỏ: (a) quy tắc thuần và phương thức repository; (b) trang ghi và ảnh; (c) dòng thời gian, phóng to, sửa/xoá; (d) test cũ và hồi quy. Nghiệm thu chung một lần.
