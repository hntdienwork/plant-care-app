# Phân tích T6 - Lịch chăm sóc & "Việc hôm nay" (M2) - F06, F07

> Trạng thái: **sẵn sàng cho develop**. Điểm chưa chốt với người dùng được chọn theo phương án ít rủi ro, ghi ở mục 7 (Q1-Q24). Người dùng có thể đổi.
>
> Tài liệu gốc: `docs/pipeline/plant-care-mvp/01-phan-tich.md` (mục 6 luồng A/B/C, 7, 9, 10, AC-T6-1..8), `docs/pipeline/t5-cay-cua-toi/01-phan-tich.md` (Q1, Q7, Q8, Q20) và góp ý G1-G3 trong `03-review-log.md`, `docs/pipeline/t2-tang-du-lieu/01-phan-tich.md` (mục 6), `docs/pipeline/t3a-schema-noi-dung/01-phan-tich.md` (R11), `docs/pipeline/t3b-noi-dung-thu-vien/01-phan-tich.md` (FR-14, FR-15, mục 10).

## 1. Mục tiêu

- **Cho ai:** người mới trồng cây, mỗi ngày mở app là biết hôm nay cần làm gì.
- **Kết quả:** app tự tạo và duy trì lịch việc theo R2-R6, R10, R11; trang `/today` và badge; chuyển giai đoạn qua việc kiểm tra (luồng C); người dùng tự thêm được việc.
- **Nguyên tắc đứng:** nội dung chăm sóc chỉ lấy từ `src/content` (có nguồn). Không tự bịa. App chỉ được viết chuỗi giao diện trung tính.

## 2. Hiện trạng liên quan

- **Nội dung thật:** 3 cây, mọi `stages[].tasks` rỗng, không cây nào có `water.frequency`. Vì vậy với dữ liệu thật chỉ có **việc kiểm tra chuyển giai đoạn (R4)** tự sinh, cộng việc người dùng thêm. Các số như `times-per-week` trong `figures` chỉ để hiển thị, **không** dùng tạo lịch.
- **Schema mẫu việc** (`src/content/schema/plant.ts`): `once` (`offsetDays`) hoặc `repeat` (`interval`, `startOffsetDays?`). `task.id` duy nhất trong một cây. Có `instruction`, `dose?`, `sources`.
- **R11 có sẵn** (`src/domain/measure.ts`): `resolveScheduleInterval` (`scheduleDays`, `multiPerDay`), `resolveDurationBounds` (`minDays`, `maxDays`).
- **CareTask** (`src/data/repositories/types.ts`): không có trường nào giữ "ngày gốc theo lịch", nên khi `dueDate` đổi (R6) không nhận ra được lần lặp. Mọi ghi `skipped` bắt buộc có `completedAt`. `createMany` không chống trùng.
- **Quy tắc T2:** mọi thay đổi trường phải tăng `CURRENT_SCHEMA_VERSION` đúng 1 và thêm bước migration. Hiện là version 1.
- **Điểm móc T5** (`src/features/my-plants/plant-service.ts`): chú thích "T6" trong `createPlant` và `transitionStage`. `planStageTransition` huỷ việc pending của giai đoạn cũ; `planEndPlant` huỷ mọi việc pending.
- **"Hôm nay" bị cố định lúc mở trang:** `PlantDetailPage.tsx:61`, `MyPlantsPage.tsx:52` (G3 của review T5).
- `main.tsx` chạy trong `StrictMode`: effect chạy 2 lần ở bản dev.
- Build: chunk chính khoảng 502 kB, vượt ngưỡng cảnh báo 500 kB (G1).

## 3. Phạm vi

**Trong phạm vi**
1. Engine lịch thuần (R2-R6, R10, R11), test bằng fixture.
2. Trường mới cho CareTask, migration version 1 lên 2, thao tác ghi chống trùng nguyên tử.
3. Đồng bộ lịch khi: mở app, tạo cây, chuyển giai đoạn, sang ngày mới. Gồm **tạo bù cho cây đã có từ T5**.
4. Trang `/today`, badge, Xong / Bỏ qua / Dời, hoàn tác, luồng C, tự thêm việc.
5. "Hôm nay" tự cập nhật ở `/today`, badge, `/my-plants`, trang chi tiết.
6. Cập nhật "Việc sắp tới" và gợi ý "Cây chậm hơn bình thường" ở trang chi tiết.
7. Cập nhật test cũ (mục 6). Hết cảnh báo kích thước chunk (Q23).

**Ngoài phạm vi**
- Nhật ký (T7), sao lưu và banner nhắc sao lưu (T8), chẩn đoán và link Chẩn đoán ở R4 (T9).
- Thông báo ngoài app. Sửa/xoá việc người dùng thêm, việc lặp do người dùng tạo. Lịch sử việc đã làm.
- Sửa `src/content/data/**`, schema nội dung, whitelist, `docs/content-sources.md`.

## 4. Yêu cầu chức năng

### 4.1. Dữ liệu
- **FR-1:** CareTask thêm 2 trường:
  - `occurrenceDate: LocalDate | null`: **ngày gốc theo lịch** của lần việc, đặt lúc tạo và **không đổi** khi dời/gia hạn. Khác null với mọi việc do engine sinh. Null với việc người dùng thêm và bản ghi cũ.
  - `autoSkipped: boolean`: `true` khi app tự bỏ qua theo R5. Chỉ được `true` khi `status = 'skipped'`. Mặc định `false`.
- **FR-2:** `CURRENT_SCHEMA_VERSION = 2`, một bước migration điền `null`/`false` cho CareTask cũ. Bản ghi khác giữ nguyên. Không sửa bước 1. Khi tạo mà không truyền 2 trường này thì dùng mặc định (không phá nơi gọi cũ và hook e2e).
- **FR-3 Chống trùng:** "việc do engine sinh" là việc có `origin = 'auto'`, `templateId` khác null, `occurrenceDate` khác null. Khoá duy nhất:
  - Việc lặp: `(plantId, stageKey, templateId, occurrenceDate)`.
  - Việc một lần và việc R4: `(plantId, stageKey, templateId)`.
  - Khoá tính trên **mọi trạng thái** (đã xong, bỏ qua, huỷ cũng không sinh lại).
  - Việc kiểm tra khoá và ghi nằm trong **cùng một transaction** ở tầng repository. Trong transaction đó cũng kiểm tra cây còn `active` và vẫn ở đúng giai đoạn; không đúng thì không ghi.
  - Chỉ **thêm** phương thức repository, không đổi nghĩa phương thức cũ. Có contract test cho cả IndexedDB và in-memory. Không import Dexie ngoài `src/data/repositories/indexeddb/`.

### 4.2. Engine lịch (thuần, nhận "hôm nay" và nội dung làm tham số)
Gọi `V` = `stageEnteredOn`, `H` = hôm nay. Áp cho cây `active` có loại cây và giai đoạn hiện tại trong nội dung.

- **FR-4 Việc một lần (R2):** hạn = `V + minDays(offsetDays)`. Tạo ngay, kể cả khi hạn xa hơn 14 ngày hoặc đã qua (khi đó là quá hạn).
- **FR-5 Việc lặp (R2, R11):** lưới ngày gốc = `V + minDays(startOffsetDays, mặc định 0) + k × scheduleDays`, `k ≥ 0`.
  - Chỉ sinh lần có ngày gốc ≤ `H + 14` (tính cả hai đầu) và **sau** ngày gốc lớn nhất đã có của cùng mẫu trong giai đoạn đó.
  - Các lần còn thiếu trước hôm nay: chỉ sinh **lần gần nhất**. Các lần cũ hơn không tạo bản ghi (người dùng chưa từng thấy).
  - Nguồn nói nhiều lần/ngày (`multiPerDay`): mỗi ngày một việc, chi tiết việc vẫn hiện đủ tần suất theo nguồn.
- **FR-6 Tưới:** việc tưới chỉ sinh từ mẫu việc `type: 'water'`, không sinh từ `water.text`, `figures` hay suy đoán. Cây không có `water.frequency` thì engine bỏ qua cả mẫu tưới lặp (nếu nội dung lỡ có).
- **FR-7 Việc kiểm tra chuyển giai đoạn (R4):** mỗi giai đoạn **không phải giai đoạn cuối** có đúng 1 việc, hạn = `V + minDays(duration)`, tạo ngay khi vào giai đoạn. `templateId` là khoá riêng của app, không thể trùng `KeySchema` (vd `system:stage-check`), `type` riêng (vd `stage-check`), tiêu đề "Kiểm tra chuyển giai đoạn".
- **FR-8 Giai đoạn cuối:** không có việc R4 và không có gợi ý "chậm". `duration` của giai đoạn cuối không dùng cho lịch. Mẫu việc của giai đoạn cuối (nếu có) vẫn sinh theo FR-4, FR-5.
- **FR-9 Quá hạn (R5):** việc `pending` có `dueDate < H` là quá hạn. Với việc lặp cùng (cây, giai đoạn, mẫu), giữ lần quá hạn có `dueDate` lớn nhất (bằng nhau thì `occurrenceDate` lớn nhất); các lần cũ hơn chuyển `skipped`, `autoSkipped = true`, `completedAt` = lúc xử lý. Không áp cho việc một lần, R4, việc người dùng và bản ghi cũ có `occurrenceDate = null`.
- **FR-10 Việc lạc giai đoạn:** việc do engine sinh còn `pending` mà `stageKey` khác giai đoạn hiện tại thì chuyển `cancelled` (tự chữa khi lần chuyển trước bị ngắt giữa chừng).
- **FR-11 Cây bắt đầu trong tương lai:** lịch tính từ `V`, không có việc nào trước `V`.
- **FR-12 Cây đã kết thúc:** không sinh việc, việc của cây không hiện và không tính badge.
- **FR-13 Nội dung không còn** (loại cây, giai đoạn): không sinh, không huỷ. FR-9 vẫn áp cho việc đã có.

### 4.3. Đồng bộ lịch
- **FR-14:** một lần đồng bộ, với từng cây `active`: FR-10, rồi sinh việc (FR-4..FR-8), rồi FR-9. Chạy khi: mở app (sau khi mở dữ liệu), vào `/today`, sang ngày mới, sau tạo cây, sau chuyển giai đoạn.
- **FR-15 Idempotent:** không có gì thay đổi thì **không ghi gì** (`updatedAt` giữ nguyên). Chạy hai lần liên tiếp, song song, ở 2 tab hoặc trong StrictMode đều cho cùng một tập việc.
- **FR-16 Lỗi:** tạo cây/chuyển giai đoạn đã lưu xong mà bước tạo lịch lỗi thì vẫn coi là thành công, lần đồng bộ sau tự bù. Đồng bộ lỗi ở một cây không chặn cây khác. `/today` vẫn hiện việc đã có, kèm "Chưa cập nhật được lịch việc." và nút "Thử lại".

### 4.4. "Hôm nay"
- **FR-17:** ngày theo múi giờ thiết bị. Khi qua nửa đêm lúc app đang mở, hoặc khi tab trở lại `visible`/được focus, app tính lại ngày. Ngày đổi thì đồng bộ và cập nhật `/today`, badge, `/my-plants`, trang chi tiết mà không cần tải lại. Trở lại `visible` thì cũng đọc lại dữ liệu (có thể đã đổi ở tab khác).

### 4.5. Trang `/today`
- **FR-18 Mặc định:** `/` luôn chuyển hướng `/today` (Q14). h1 "Hôm nay", title "Hôm nay - Vườn Nhà".
- **FR-19 Ba nhóm:**
  - "Quá hạn": `dueDate < H`. "Hôm nay": `= H`. "Sắp tới": từ `H+1` tới `H+3`, **mặc định thu gọn**, nút mở có `aria-expanded` và số việc.
  - Chỉ gồm việc `pending` của cây `active`. Sắp theo `dueDate` rồi `createdAt`. Nhóm rỗng thì ẩn.
- **FR-20 Mỗi việc:** tên cây, biểu tượng loại việc (loại lạ dùng biểu tượng chung), tiêu đề, và hạn "Quá hạn N ngày" / "Hôm nay" / DD/MM/YYYY. Biểu tượng có nhãn cho trình đọc màn hình.
- **FR-21 Bấm vào việc** thì mở hướng dẫn ngắn tại chỗ (`aria-expanded`):
  - Việc từ mẫu: `instruction`, tần suất và liều lượng đủ các giá trị theo nguồn (R11), link "Xem nguồn tham khảo" tới trang thư viện của cây.
  - Việc R4: tên giai đoạn hiện tại và `completionSigns` từ nội dung.
  - Việc người dùng thêm: "Việc bạn tự thêm."
  - Không còn nội dung: "Không tìm thấy hướng dẫn cho việc này trong thư viện."
  - Mọi loại: link tới trang chi tiết cây.
- **FR-22 Trạng thái rỗng:**
  - Không có cây đang trồng: "Bạn chưa có cây nào đang trồng." và CTA tới `/library`. Không có nút Thêm việc.
  - Có cây, không có việc quá hạn và hôm nay: "Hôm nay cây không cần gì, nghỉ ngơi nhé". Nhóm Sắp tới vẫn hiện nếu có.
- **FR-23 Ghi chú tưới:** có cây đang trồng thuộc loại không có `water.frequency` thì hiện: "Chưa có lịch tưới tự động cho: `<tên các cây>`." kèm link cách tưới trong thư viện. Không có con số tưới. Hiện cả ở trạng thái rỗng (Q15).

### 4.6. Thao tác và hoàn tác
- **FR-24:** việc quá hạn/hôm nay (trừ R4) có **Xong**, **Bỏ qua**, **Dời sang mai**. Việc sắp tới có Xong, Bỏ qua. Ghi ngay vào kho dữ liệu, giao diện và badge cập nhật ngay.
  - Xong: `done`. Bỏ qua: `skipped`, `autoSkipped = false`. `completedAt` = lúc bấm.
  - Dời (R6): `dueDate = H + 1`. `occurrenceDate` và mọi việc khác không đổi.
- **FR-25:** thao tác chỉ áp khi việc còn `pending`. Đã đổi ở nơi khác thì không ghi đè, chỉ làm mới danh sách. Bấm nhanh nhiều lần chỉ có 1 tác dụng. Lỗi lưu thì báo tiếng Việt, việc trở lại như trước.
- **FR-26 Hoàn tác:** Xong và Bỏ qua hiện thông báo có nút "Hoàn tác" trong **8 giây**.
  - Vẫn hiện và dùng được khi chuyển sang trang khác trong app. Tải lại trang thì mất (chấp nhận).
  - Nhiều thao tác liên tiếp: mỗi thao tác có thời hạn riêng, thao tác sau không làm mất nút của thao tác trước.
  - Hoàn tác trả về `pending`, `completedAt = null`, giữ `dueDate`.
  - Nếu trong lúc đó cây đã kết thúc, bị xoá hoặc đã chuyển giai đoạn (với việc gắn giai đoạn) thì không đổi dữ liệu, báo "Không hoàn tác được vì cây đã thay đổi."
  - Thông báo có `role="status"`, không bị bottom nav che và không che nav.

### 4.7. Luồng C (R4)
- **FR-27:** việc R4 quá hạn/hôm nay có hai nút **[Đã có]** và **[Chưa]** thay cho Xong/Bỏ qua/Dời. Ở nhóm Sắp tới không có nút.
  - **[Đã có]:** mở hộp thoại chuyển giai đoạn có sẵn của T5 (vì không quay lại được). Xác nhận thì chuyển theo R3, việc R4 đó thành `done` (không phải `cancelled`), tạo lịch giai đoạn mới. Huỷ thì không đổi gì.
  - **[Chưa]:** `dueDate = H + 3`, tính từ **ngày bấm**. Vẫn là bản ghi cũ. Bấm được nhiều lần.
- **FR-28:** chuyển chủ động ở trang chi tiết vẫn như T5: việc R4 đang chờ thành `cancelled`. Lịch giai đoạn mới tạo ngay.
- **FR-29 "Cây chậm hơn bình thường":** hiện khi `H > V + maxDays + 7`, giai đoạn không phải cuối. Hiện ở trang chi tiết và trên việc R4 ở `/today`. Không có link Chẩn đoán (T9), không kèm lời khuyên chăm sóc.
- **FR-30:** việc R4 của cây mất nội dung: thay hai nút bằng "Bỏ qua" kèm ghi chú FR-21.

### 4.8. Badge (R10)
- **FR-31:** trên mục "Hôm nay" của bottom nav, = số việc quá hạn (sau R5) + số việc hôm nay, gồm R4 và việc người dùng. 0 thì ẩn. Trên 99 hiện "99+". Có chữ cho trình đọc màn hình (vd "3 việc cần làm"). Nhãn nav "Hôm nay" giữ nguyên. Hiện ở mọi trang và cập nhật ngay sau mọi thay đổi việc/cây.

### 4.9. Tự thêm việc (AC-T6-7)
- **FR-32:** nút "Thêm việc" trên `/today` mở hộp thoại:

  | Trường | Mặc định | Ràng buộc | Lỗi tại trường |
  |---|---|---|---|
  | Tên việc | trống | 1-100 ký tự sau khi bỏ khoảng trắng, chuẩn hoá và đếm như tên cây T5 (Q18 của T5) | "Tên việc cần từ 1 đến 100 ký tự." |
  | Ngày | hôm nay | từ `H` đến `H + 365`, tính cả hai đầu | "Ngày cần từ `<DD/MM/YYYY>` đến `<DD/MM/YYYY>`." |
  | Cây | cây duy nhất nếu chỉ có 1, ngược lại chưa chọn | cây đang trồng | "Vui lòng chọn cây." |

  - Lưu CareTask: `origin = 'user'`, `type = 'other'`, `templateId`, `stageKey`, `occurrenceDate` = null. Vì vậy chuyển giai đoạn không huỷ, kết thúc cây thì huỷ.
  - Bấm lưu nhiều lần chỉ tạo 1 việc. Lỗi lưu giữ nguyên dữ liệu đã nhập. Thành công: "Đã thêm việc cho ngày DD/MM/YYYY."
  - Không gợi ý sẵn tên việc chăm sóc hay tần suất.

### 4.10. Trang chi tiết cây
- **FR-33:** "Việc sắp tới" giữ hành vi T5 (chỉ đọc, tối đa 5 việc `pending` từ hôm nay), nay gồm việc R4 và việc người dùng. Có việc quá hạn thì thêm dòng "Có N việc quá hạn." kèm link `/today`. Câu "Chưa có việc nào được lên lịch cho cây này." chỉ hiện khi không có cả hai.

## 5. Yêu cầu phi chức năng
- **NFR-1:** 20 cây, 300 việc: `/today` hiện dữ liệu < 1s sau khi app đã tải.
- **NFR-2:** 360, 1024, 1440px không cuộn ngang, kể cả hộp thoại và thông báo hoàn tác. Vùng chạm ≥ 44×44px. Tên cây/tên việc dài không vỡ bố cục.
- **NFR-3:** hộp thoại theo FR-43 của T5. Mỗi nút thao tác có tên phân biệt được (gồm tên việc và tên cây). Sau thao tác, focus không rơi mất về `body`.
- **NFR-4:** tên việc hiển thị dạng text. Không request ra ngoài. Console sạch.
- **NFR-5:** engine ở `src/domain`, qua được `t5-domain-purity.test.ts`. UI chỉ dùng repository và accessor nội dung. Không thêm dependency runtime.

## 6. Tiêu chí nghiệm thu

Ký hiệu: **[U]** Vitest, **[E]** Playwright, **[R]** review. Fixture nội dung chỉ nằm trong test. Với R2/R5/R6, e2e seed việc qua hook vì dữ liệu thật không có mẫu việc. E2E phụ thuộc ngày dùng `page.clock` hoặc tính từ "hôm nay" của trình duyệt.

### A. Engine (AC-T6-1)
- [ ] **AC-T6-1a [U] R2 một lần:** `offsetDays` 3-5 ngày, vào giai đoạn 2026-12-30: đúng 1 việc hạn 2027-01-02. Vào giai đoạn 10 ngày trước: 1 việc quá hạn 7 ngày.
- [ ] **AC-T6-1b [U] R2 lặp, qua năm:** mỗi 2 ngày, vào và hôm nay 2026-12-20: đúng 8 việc 20, 22, 24, 26, 28, 30/12, 01/01, 03/01. Có ca qua 29/02/2028. Việc ở `H+14` có, `H+15` không.
- [ ] **AC-T6-1c [U] `startOffsetDays`:** 5 ngày thì lần đầu là `V+5`. Vắng thì là `V`.
- [ ] **AC-T6-1d [U] R11:** `{1-2 lần/tuần}` và `{5-7 ngày/lần}` ra 3 ngày. `{1-2 lần/ngày}` ra mỗi ngày 1 việc. Hạn R4 dùng min nhỏ nhất, "chậm" dùng max lớn nhất.
- [ ] **AC-T6-1e [U] R4, dữ liệu thật:** `ot` vào `gieo-uom` 2026-12-10: đúng 1 việc, hạn 2027-01-09. Giai đoạn cuối của cả 3 cây: 0 việc R4. Không cây thật nào sinh việc loại khác ở bất kỳ giai đoạn nào.
- [ ] **AC-T6-1f [U] Không có tần suất tưới:** fixture bỏ `water.frequency` nhưng có mẫu tưới lặp: 0 việc tưới.
- [ ] **AC-T6-1g [U] R3:** chuyển giữa chừng: việc `pending` của giai đoạn cũ thành `cancelled`; `done`/`skipped` và việc người dùng không đổi; việc giai đoạn mới tính từ ngày chuyển; đồng bộ lại không sinh lại việc giai đoạn cũ.
- [ ] **AC-T6-1h [U] R5:** 3 lần quá hạn cùng mẫu: lần gần nhất còn `pending`, 2 lần kia `skipped` + `autoSkipped = true` + `completedAt` khác null. 2 việc một lần, việc R4 và 2 việc người dùng quá hạn không bị tự bỏ qua. Người dùng bấm Bỏ qua thì `autoSkipped = false`.
- [ ] **AC-T6-1i [U] 20 ngày không mở app:** việc mỗi ngày, vào và mở app ngày D0 (15 việc D0..D14). Mở lại ở D20: D0..D14 `skipped` tự động; có thêm đúng 16 việc D19..D34; D15..D18 không có bản ghi; đúng 1 việc quá hạn (D19), badge = 2.
- [ ] **AC-T6-1j [U] R6:** lặp mỗi 3 ngày, dời việc hôm nay: hạn `H+1`, `occurrenceDate` giữ nguyên, các lần `H+3`, `H+6`... không đổi. Đồng bộ lại hôm nay và ngày mai: không sinh lại lần đã dời.
- [ ] **AC-T6-1k [U] Ngày bắt đầu quá khứ:** việc lặp có tối đa 1 lần quá hạn mỗi mẫu, kể cả bắt đầu 365 ngày trước.
- [ ] **AC-T6-1l [U] Tương lai:** `V = H+10`: không việc nào trước `V`. Việc lặp mỗi ngày có đúng 5 việc (`H+10..H+14`).
- [ ] **AC-T6-1m [U] Cây đã kết thúc:** không sinh việc, badge không tính. Kết thúc cây huỷ cả việc R4 và việc người dùng.
- [ ] **AC-T6-1n [U] Nội dung không còn:** không ném lỗi, không sinh, không huỷ việc đã có.
- [ ] **AC-T6-1o [U] Nội dung đổi tần suất** (2 thành 3 ngày): việc đã tạo giữ nguyên, việc mới chỉ có ngày gốc sau ngày gốc lớn nhất đã có. `duration` đổi thì không có việc R4 thứ hai.

### B. Dữ liệu và đồng bộ (AC-T6-1, AC-T6-3)
- [ ] **AC-T6-9a [U]:** migration 1 lên 2 trên fake-indexeddb: CareTask cũ có thêm `occurrenceDate = null`, `autoSkipped = false`, mọi dữ liệu khác bằng nhau sâu (kể cả ảnh). `getSchemaVersion()` = 2. `autoSkipped = true` với trạng thái khác `skipped` thì lỗi `VALIDATION`.
- [ ] **AC-T6-9b [U] contract, 2 implementation:** ghi chống trùng gọi song song 2 lần cùng đầu vào chỉ có 1 bộ việc, kể cả khi việc cũ đã `done`/`skipped`/`cancelled`/đã dời. Cây không `active` hoặc đã sang giai đoạn khác thì không ghi. Với IndexedDB, kiểm cả 2 kết nối cùng một DB.
- [ ] **AC-T6-9c [U]:** đồng bộ lần 2 không ghi gì (dữ liệu bằng nhau sâu, `updatedAt` không đổi).
- [ ] **AC-T6-9d [E] tạo bù T5:** cây tạo qua hook không có việc, tải lại: đúng 1 việc R4 hạn `V + minDays`. Mở đồng thời 2 trang cùng context và tải lại nhiều lần: vẫn đúng 1.
- [ ] **AC-T6-9e [E]:** tạo cây `ot` qua form: đúng 1 CareTask (R4). Chuyển giai đoạn: việc R4 cũ `cancelled`, có 1 việc R4 mới hạn hôm nay+5.
- [ ] **AC-T6-9f [U]:** bước tạo lịch lỗi: cây vẫn được tạo/chuyển, lần đồng bộ sau bù đủ. Lỗi ở một cây không chặn cây khác.

### C. Trang Hôm nay (AC-T6-2, AC-T6-6)
- [ ] **AC-T6-2a [E]:** có 1 cây, mở `/`: URL `/today`, h1 "Hôm nay".
- [ ] **AC-T6-2b [E]:** seed việc ở `H-2`, `H`, `H+1`, `H+3`, `H+4`: Quá hạn 1, Hôm nay 1, Sắp tới 2 và đang thu gọn; mở ra thấy 2 việc; việc `H+4` không hiện. Mỗi việc có tên cây, biểu tượng, tiêu đề, hạn.
- [ ] **AC-T6-2c [E/U]:** bấm việc R4 thấy đúng `completionSigns` từ dữ liệu. [U] fixture: việc từ mẫu hiện `instruction`, đủ các giá trị tần suất mâu thuẫn kèm nguồn, liều lượng. Việc không còn nội dung hiện ghi chú, không crash.
- [ ] **AC-T6-6a [E]:** chưa có cây, và chỉ có cây đã kết thúc: CTA tới `/library`.
- [ ] **AC-T6-6b [E]:** cây mới, không có việc hôm nay: "Hôm nay cây không cần gì, nghỉ ngơi nhé", kèm ghi chú chưa có lịch tưới có tên cây và không có chữ số tưới. [U] fixture có `water.frequency` thì không có ghi chú.

### D. Thao tác, hoàn tác, badge (AC-T6-3, AC-T6-5)
- [ ] **AC-T6-3a [E]:** Xong, Bỏ qua, Dời: danh sách và badge đổi ngay, vẫn đúng sau khi tải lại. Hook xác nhận `status`, `completedAt`, `autoSkipped`, `dueDate`.
- [ ] **AC-T6-3b [E]:** sau Xong (và sau Bỏ qua), nút "Hoàn tác" còn ở giây thứ 5, mất sau giây thứ 8 (`page.clock`). Bấm thì việc và badge trở lại, đúng sau khi tải lại.
- [ ] **AC-T6-3c [E]:** bấm Xong rồi sang `/library`: vẫn hoàn tác được. Xong 2 việc liên tiếp: hoàn tác được cả hai.
- [ ] **AC-T6-3d [U]:** hoàn tác sau khi cây kết thúc/bị xoá/chuyển giai đoạn: dữ liệu không đổi, có thông báo.
- [ ] **AC-T6-3e [U]:** thao tác trên việc không còn `pending` không ghi đè. Lỗi lưu: việc trở lại danh sách, có thông báo.
- [ ] **AC-T6-5a [E]:** badge = quá hạn + hôm nay, không tính sắp tới, hiện ở cả 4 trang chính, ẩn khi 0. Giảm sau Xong, tăng lại sau hoàn tác, tăng khi thêm việc hôm nay, giảm khi kết thúc/xoá cây.
- [ ] **AC-T6-5b [U]:** 100 việc hiện "99+". Có chữ cho trình đọc màn hình.

### E. Ngày và múi giờ (AC-T6-4)
- [ ] **AC-T6-4a [E]:** `timezoneId` Asia/Ho_Chi_Minh, đồng hồ 2026-12-31T17:30:00Z (00:30 ngày 01/01/2027): việc hạn 2027-01-01 ở "Hôm nay", việc 2026-12-31 ở "Quá hạn".
- [ ] **AC-T6-4b [E]:** cùng dữ liệu và thời điểm, `timezoneId` UTC: việc 2026-12-31 ở "Hôm nay", `dueDate` lưu không đổi. [U] engine cho cùng kết quả với `TZ` UTC, Asia/Ho_Chi_Minh, America/Los_Angeles.
- [ ] **AC-T6-4c [E]:** mở `/today` lúc 23:59, cho đồng hồ qua 00:00: việc ngày mới vào "Hôm nay", việc cũ sang "Quá hạn", badge đổi, không tải lại. Trang chi tiết đang mở: "Ngày thứ N" tăng 1.
- [ ] **AC-T6-4d [E/U]:** đổi ngày rồi phát `visibilitychange` (visible): ngày và danh sách cập nhật.

### F. Tự thêm việc (AC-T6-7)
- [ ] **AC-T6-7a [E]:** thêm việc cho hôm nay: hiện ở "Hôm nay", đúng sau khi tải lại, `origin = 'user'`. Thêm cho `H+10`: có thông báo kèm ngày và hiện ở trang chi tiết cây.
- [ ] **AC-T6-7b [U]:** tên rỗng/khoảng trắng/101 ký tự lỗi, 1 và 100 hợp lệ. Ngày `H-1`, `H+366`, rỗng lỗi; `H`, `H+365` hợp lệ. Chưa chọn cây lỗi. Lỗi nằm tại trường, có `aria-invalid`.
- [ ] **AC-T6-7c [E]:** danh sách cây chỉ có cây đang trồng. Bấm Lưu 3 lần nhanh tạo 1 việc. Tên chứa HTML hiện nguyên văn, không thực thi.

### G. Luồng C (AC-T6-8)
- [ ] **AC-T6-8a [E]:** `rau-den` vào giai đoạn 1 đúng `minDays` ngày trước: việc R4 ở "Hôm nay" với [Đã có], [Chưa], không có Xong/Bỏ qua/Dời.
- [ ] **AC-T6-8b [E]:** [Đã có], Huỷ: không đổi. [Đã có], Chuyển: cây ở giai đoạn 2, việc R4 cũ `done`, StageHistory đúng R3, có 1 việc R4 mới.
- [ ] **AC-T6-8c [E]:** việc R4 quá hạn 5 ngày, bấm [Chưa]: hạn = hôm nay+3, cùng id, vào "Sắp tới", badge giảm. Tải lại không sinh thêm. Tới ngày đó lại hiện ở "Hôm nay".
- [ ] **AC-T6-8d [U+E]:** `ot` vào `gieo-uom` 2026-12-10 (max 35): ngày 2027-01-21 chưa hiện "Cây chậm hơn bình thường", 2027-01-22 thì hiện. Giai đoạn cuối không bao giờ hiện. Không có link chẩn đoán.

### H. Phi chức năng và hồi quy
- [ ] **AC-T6-10 [E]:** 20 cây, 300 việc: `/today` hiện dữ liệu < 1s sau khi app đã tải.
- [ ] **AC-T6-11 [E]:** không cuộn ngang và vùng chạm theo NFR-2, với tên cây 50 và tên việc 100 ký tự. Thông báo hoàn tác không che bottom nav.
- [ ] **AC-T6-12 [E]:** luồng tạo cây, thêm việc, Xong, hoàn tác, chuyển giai đoạn: console sạch, không request ra ngoài.
- [ ] **AC-T6-13 [R]:** không có nội dung chăm sóc viết cứng. Diff `src/content/data`, schema nội dung, whitelist, `docs/content-sources.md` rỗng.
- [ ] **AC-T6-14 [E]:** trang chi tiết theo FR-33: cây mới có việc R4 trong "Việc sắp tới"; cây có việc quá hạn có dòng số việc và link `/today`.
- [ ] **AC-T6-15:** test cũ chỉ đổi như bảng dưới, không xoá, không thêm `skip`.
- [ ] **AC-T6-16:** các lệnh ở mục 8 pass, build không còn cảnh báo chunk > 500 kB và không nâng `chunkSizeWarningLimit`.

**Test cũ cần sửa hợp lệ**

| File | Hiện tại | Đổi thành |
|---|---|---|
| `tests/e2e/t5-form.spec.ts` ~154, `tests/e2e/qc-t5-independent.spec.ts` ~301 | 0 CareTask sau khi tạo cây | Đúng 1 việc, là R4, hạn = ngày vào + `minDays` tính từ JSON |
| `tests/e2e/t5-detail.spec.ts` ~102, `qc-t5-independent.spec.ts` ~450 | "Chưa có việc nào được lên lịch…" | Có việc R4 với ngày đúng. Câu trạng thái rỗng kiểm bằng cây ở giai đoạn cuối |
| `src/features/my-plants/plant-service.test.ts` ~95, ~274 | Không tạo việc mới, 0 CareTask | Ý "không đụng việc khác" giữ nguyên. Thêm kỳ vọng việc của T6 nếu dịch vụ nhận nội dung |
| `src/app/routes.test.tsx` ~75 | `/today` có "Tính năng đang được xây dựng." | `/today` có CTA khi chưa có cây. `/settings` giữ nguyên |
| `repositoryContract.ts` ~183, `tests/e2e/data-persistence.spec.ts` ~22 | schemaVersion = 1 | = 2 |
| `repositoryContract.ts` `newTask`, `indexeddb/migration.test.ts` | Đầu vào chưa có trường mới. Bước giả lập là version 2 | Helper có 2 trường mới. Bước giả lập là version kế tiếp của chuỗi thật, giữ mọi ý kiểm |

Test `/` chuyển tới `/today` khi chưa có cây (`routes.test.tsx` ~69, `routing.spec.ts` ~87) **giữ nguyên**. Số dòng là gần đúng.

**Ánh xạ:** AC-T6-1 → nhóm A, B; AC-T6-2 → 2a-2c; AC-T6-3 → 3a-3e; AC-T6-4 → 4a-4d; AC-T6-5 → 5a-5b; AC-T6-6 → 6a-6b; AC-T6-7 → 7a-7c; AC-T6-8 → 8a-8d.

## 7. Quyết định (người dùng có thể đổi)

- **Q1 - Giai đoạn cuối không có việc R4:** không có giai đoạn kế tiếp để chuyển (R3).
- **Q2 - Thời lượng giai đoạn thu hoạch** (rau dền, húng quế) là chu kỳ giữa hai lứa. Không tự biến thành việc "thu hoạch" lặp, vì nội dung chưa có mẫu việc đó. Muốn có thì bổ sung `tasks` có nguồn ở một task nội dung.
- **Q3 - Tạo việc R4 ngay khi vào giai đoạn** với hạn tương lai, không đợi tới ngày. Lý do: hiện được trong "Việc sắp tới", người dùng thấy kết quả sau khi tạo cây.
- **Q4 - [Chưa] tính 3 ngày từ ngày bấm.** Tính từ hạn cũ thì việc quá hạn lâu bấm xong vẫn quá hạn.
- **Q5 - [Đã có] có hộp thoại xác nhận:** chuyển giai đoạn không lùi lại được.
- **Q6 - Chống trùng bằng trường `occurrenceDate`, chấp nhận migration.** So theo `dueDate` sai khi dời. Nhét ngày vào `templateId` là đổi nghĩa trường. Sinh UUID giả theo nội dung thì khó hiểu và khó kiểm. Migration chỉ thêm giá trị mặc định, cơ chế đã có test từ T2.
- **Q7 - Phân biệt tự bỏ qua và người dùng bỏ qua** bằng `autoSkipped`. T6 chưa hiển thị, nhưng không lưu từ đầu thì sau này không khôi phục được. Làm cùng migration nên chi phí thấp.
- **Q8 - Không tạo bản ghi cho các lần đã lỡ mà chưa từng sinh,** trừ lần gần nhất. Người dùng thấy đúng như R5, tránh hàng trăm bản ghi vô ích khi cây bắt đầu từ lâu.
- **Q9 - Lưới ngày cố định theo ngày vào giai đoạn.** Xong sớm, muộn hay dời đều không làm lệch lần sau (R6). Dời việc lặp mỗi ngày thì ngày mai có 2 việc cùng tên, đúng nghĩa đen của R6.
- **Q10 - Quá hạn và hôm nay của cùng mẫu cùng hiện,** đều tính vào badge (R5 chỉ gộp phần quá hạn, R10 cộng cả hai).
- **Q11 - Cây thêm muộn:** việc một lần đã qua hạn vẫn hiện là quá hạn, người dùng tự Bỏ qua. App không đoán người dùng đã làm hay chưa.
- **Q12 - Tạo lịch lỗi không làm hỏng tạo cây/chuyển giai đoạn,** vì đồng bộ tự bù.
- **Q13 - Nội dung cập nhật sau này:** việc đã tạo giữ nguyên, lịch mới áp từ lần kế tiếp.
- **Q14 - `/` luôn tới `/today`,** kể cả khi chưa có cây (trang có CTA tới thư viện). Thoả AC-T6-2 và giữ nguyên hành vi, test cũ.
- **Q15 - Thêm ghi chú "chưa có lịch tưới tự động" trên `/today`.** Câu "Hôm nay cây không cần gì" là bắt buộc theo AC-T6-6, nhưng với dữ liệu thật app không biết cây có cần tưới hay không. Không có ghi chú này thì người mới có thể hiểu là không cần tưới.
- **Q16 - Hoàn tác 8 giây,** nhiều thông báo song song, giữ khi chuyển trang. Dời và [Chưa] không có hoàn tác (AC chỉ yêu cầu Xong, Bỏ qua).
- **Q17 - Việc sắp tới được Xong/Bỏ qua sớm,** không có Dời (dời sẽ thành kéo việc về sớm hơn hoặc không đổi). Việc R4 sắp tới không có nút; muốn chuyển sớm thì dùng nút ở trang chi tiết.
- **Q18 - Việc tự thêm:** chỉ một lần, ngày từ hôm nay tới +365, tên ≤ 100 ký tự, không sửa/xoá (nhập nhầm thì Bỏ qua).
- **Q19 - Việc của cây mất nội dung** vẫn hiện và xử lý được, tránh kẹt badge.
- **Q20 - Trang chi tiết vẫn chỉ đọc việc.** Thao tác tập trung ở `/today` để có một luồng duy nhất.
- **Q21 - "Hôm nay" động** áp cho `/today`, badge, `/my-plants`, trang chi tiết. Form tạo cây giữ nguyên để không đổi giá trị người dùng đang nhập.
- **Q22 - Đồng hồ máy bị chỉnh lùi hoặc đổi múi giờ:** không xoá, không mở lại việc đã xử lý.
- **Q23 - Kích thước bundle:** khuyến nghị tách thư viện dùng chung (React, Dexie...) thành chunk riêng tải cùng lúc, thay vì tải lười theo route. Tải lười có rủi ro lỗi khi mất mạng hoặc sau khi deploy bản mới, trong khi PWA (T8) chưa có. Tổng dung lượng tải không giảm. Develop được chọn cách khác nếu vẫn đạt AC-T6-16 và mọi test.
- **Q24 - Không thêm bản ghi hay thông báo cho người dùng khi app tự bỏ qua việc** (R5 không yêu cầu).

## 8. Lệnh kiểm

```bash
cd /home/user/plant-care-app
npm run lint
npm run format:check
npm run typecheck
npm test
npm run test:e2e                                  # tự build bản có hook và mở preview cổng 4173
npx playwright test tests/e2e/<file>.spec.ts --project=mobile-360
npm run build                                     # chạy lại SAU e2e, vì e2e để lại dist/ có hook
```
Máy mới cần `npx playwright install chromium`.

## 9. Giả định và rủi ro
- **RR1 (cao) - Migration trên dữ liệu thật:** sau khi lên version 2, bản app cũ báo `SCHEMA_TOO_NEW`, nên không quay lui bản deploy được bằng cách phát hành lại bản cũ. Sao lưu (T8) chưa có. Giảm thiểu: migration chỉ thêm trường, AC-T6-9a so sánh sâu.
- **RR2 (cao) - Trùng việc khi chạy song song:** kiểm trong transaction (FR-3), test 2 kết nối và 2 trang.
- **RR3 (trung bình) - Giá trị thực tế còn hạn chế:** với nội dung hiện tại, phần lớn ngày `/today` sẽ rỗng. Muốn hữu ích hằng ngày cần bổ sung mẫu việc có nguồn. Đây là việc nội dung, không phải lỗi T6.
- **RR4 (trung bình) - Engine lặp chưa được dùng với dữ liệu thật:** chỉ kiểm bằng fixture. Khi có cây đầu tiên có `water.frequency`, cần QC lại trên giao diện.
- **RR5 (thấp) - Task lớn:** nếu cần chia, thứ tự: (a) dữ liệu + migration + engine; (b) đồng bộ + sửa test T5; (c) `/today` + badge + hoàn tác; (d) luồng C + thêm việc + trang chi tiết; (e) bundle. Nghiệm thu chung một lần.
- **G1:** mỗi thiết bị một người dùng, dưới 50 cây, nên đồng bộ mọi cây mỗi lần mở app là chấp nhận được.
