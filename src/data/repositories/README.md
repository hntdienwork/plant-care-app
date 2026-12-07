# `src/data/repositories/` - Tầng dữ liệu người dùng (giữ chỗ cho T2)

Thư mục này **chỉ giữ chỗ** trong T1, chưa có code. T2 sẽ thêm interface repository và các implementation.

## Quy tắc bắt buộc

- **A1 - Repository:** UI (component, page) và logic nghiệp vụ chỉ truy cập dữ liệu người dùng (cây, việc, nhật ký, ảnh, cài đặt) **qua interface repository** đặt ở đây.
  - Mọi phương thức của repository là bất đồng bộ (trả về `Promise`).
  - **Không component/page nào được import Dexie hoặc gọi trực tiếp IndexedDB** (`indexedDB`, `IDBDatabase`...). Chỉ implementation IndexedDB trong thư mục này mới được làm việc đó.
- **A2 - Hai implementation:**
  - IndexedDB (dùng thật trên trình duyệt).
  - In-memory (dùng cho test).
  - Cả hai chạy chung **một bộ contract test**.
- Ràng buộc dữ liệu (mục 7.3 plan gốc): id là UUID chuỗi do client tạo, bản ghi có `createdAt`/`updatedAt` (ISO 8601), quan hệ qua id, có `schemaVersion` và migration.

Tham khảo: `docs/pipeline/plant-care-mvp/01-phan-tich.md` (mục 7.2, 7.3, 8, task T2).
