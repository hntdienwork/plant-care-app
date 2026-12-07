# `src/domain/` - Logic nghiệp vụ thuần (giữ chỗ cho T3a/T6)

Thư mục này **chỉ giữ chỗ** trong T1, chưa có code.

## Quy tắc bắt buộc

- **A3 - Logic thuần:** logic tạo lịch, chuyển giai đoạn, tính "hôm nay"/quá hạn, áp dụng giá trị dạng khoảng (R11)... đặt ở đây dưới dạng **hàm thuần**.
  - **Không phụ thuộc React**, không import component/hook.
  - **Không phụ thuộc IndexedDB/Dexie** hay repository. Dữ liệu được truyền vào qua tham số, kết quả trả ra qua giá trị trả về.
  - **Nhận "ngày hôm nay" làm tham số**, không tự gọi `new Date()`/`Date.now()` bên trong, để test được mọi trường hợp ngày giờ (múi giờ, qua tháng/năm...).
- Mỗi module có unit test colocate (`*.test.ts`) bên cạnh.

Tham khảo: `docs/pipeline/plant-care-mvp/01-phan-tich.md` (mục 8, 10, task T3a/T6).
