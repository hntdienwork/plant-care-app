# `src/domain/` - Logic nghiệp vụ thuần

## Quy tắc bắt buộc

- **A3 - Logic thuần:** logic tạo lịch, chuyển giai đoạn, tính "hôm nay"/quá hạn, áp dụng giá trị dạng khoảng (R11)... đặt ở đây dưới dạng **hàm thuần**.
  - **Không phụ thuộc React**, không import component/hook.
  - **Không phụ thuộc IndexedDB/Dexie** hay repository. Dữ liệu được truyền vào qua tham số, kết quả trả ra qua giá trị trả về.
  - **Nhận "ngày hôm nay" làm tham số**, không tự gọi `new Date()`/`Date.now()` bên trong, để test được mọi trường hợp ngày giờ (múi giờ, qua tháng/năm...).
- Mỗi module có unit test colocate (`*.test.ts`) bên cạnh.

Tham khảo: `docs/pipeline/plant-care-mvp/01-phan-tich.md` (mục 8, 10, task T3a/T6).

## `measure.ts` - R11: khoảng và mâu thuẫn giữa các nguồn

Nội dung lưu số liệu dạng `Measure = { values: { min, max, unit, sources }[] }`. Một khoảng là `min < max`. Nhiều nguồn mâu thuẫn là **nhiều value** (không ai chọn thay). Các hàm dưới đây nhận **toàn bộ `values`** của một Measure (kiểu `{ min, max, unit }[]`, `Measure['values']` gán thẳng được). Chúng không sửa đầu vào, kết quả không phụ thuộc thứ tự value, và **ném `RangeError`** khi đầu vào sai (mảng rỗng, `min`/`max` không hữu hạn hoặc âm, `min > max`, unit ngoài nhóm của hàm; tần suất còn cấm `<= 0`).

### `resolveScheduleInterval(values)` -> `{ exactDays, scheduleDays, multiPerDay }`

Dùng cho việc **lặp** (R2). `unit` thuộc `times-per-day`, `times-per-week`, `days-between`.

- Với mỗi value lấy **đầu ngắn nhất của khoảng**: `days-between` -> `min`; `times-per-day` -> `1 / max`; `times-per-week` -> `7 / max`.
- `exactDays` = nhỏ nhất trong mọi giá trị trên (khoảng cách ngắn nhất giữa hai lần, có thể thập phân).
- `scheduleDays` = `max(1, floor(exactDays + 1e-9))`: số ngày nguyên để hẹn lịch. **Làm tròn xuống** nên không bao giờ dài hơn khoảng cách ngắn nhất của nguồn. `1e-9` bù sai số dấu phẩy động (`7 lần/tuần` -> đúng 1 ngày).
- `multiPerDay` = `exactDays < 1`: nguồn nói "nhiều lần mỗi ngày" nhưng lịch chỉ hẹn được mỗi ngày một việc, UI/T6 nên báo cho người dùng.

### `resolveDurationBounds(values)` -> `{ minDays, maxDays }`

Dùng cho thời lượng giai đoạn và độ lệch việc một lần (R2, R4). `unit` thuộc `day`, `week` (1 tuần = 7 ngày). `min = 0` hợp lệ ("ngay khi vào giai đoạn").

- `minDays` = `floor(min nhỏ nhất theo ngày + 1e-9)`, `maxDays` = `ceil(max lớn nhất theo ngày - 1e-9)`: **làm tròn ra phía rộng hơn**.
- T6: R4 dùng "ngày vào + `minDays`" và "`maxDays` + 7 ngày"; việc một lần dùng `minDays`.

### `isConflicting(values)` -> `boolean`

`true` khi sau quy đổi về một đơn vị chuẩn có >= 2 giá trị khác nhau (duration về ngày; frequency về khoảng cách ngày ở cả hai đầu). `14 day` và `2 week` **không** mâu thuẫn. Dùng cho báo cáo T3b và hiển thị T4. Ném `RangeError` nếu trộn dimension.

## `care-schedule.ts` - engine lịch việc (T6)

Chỉ tính thay đổi cần ghi. Dịch vụ `src/features/schedule/` đọc dữ liệu, gọi engine rồi ghi qua repository.

- `planMissingTasks`: việc còn thiếu của giai đoạn hiện tại (việc một lần, việc lặp tới hôm nay + 14, việc kiểm tra chuyển giai đoạn). Trả `null` khi không được sinh hay huỷ gì (cây đã kết thúc, nội dung không còn). Cây không có `water.frequency` thì không có việc tưới lặp.
- `supersededTasks`: các lần quá hạn cũ của cùng mẫu mà app tự bỏ qua (R5).
- `groupTasks`, `dueCount`: ba nhóm của trang Hôm nay và số trên badge (R10), đã áp R5.
- `isStageSlow`: hôm nay > ngày vào + `maxDays` + 7, không áp cho giai đoạn cuối (R4).

## `journal-entry.ts` - nhật ký (T7)

- `validateNote`, `validateHeight`, `validateJournalDate`, `hasJournalContent`: quy tắc của form ghi/sửa.
- `stageKeyOnDate`: giai đoạn của cây vào ngày của mục. Không dựa vào `exitedOn` nên chịu được hai dòng StageHistory trùng đang mở.
