# `src/content/` - Nội dung tĩnh của thư viện cây (giữ chỗ cho T3a/T3b)

Thư mục này **chỉ giữ chỗ** trong T1, chưa có code hay dữ liệu. T3a sẽ thêm schema, whitelist nguồn và bộ validate. T3b sẽ thêm nội dung cây thật.

## Quy tắc bắt buộc

- **A4 - Nội dung tách biệt:** nội dung thư viện (cây, giai đoạn, bước, mẫu việc, nguồn) là dữ liệu **chỉ đọc**, đóng gói cùng app, và chỉ được truy cập **qua một module riêng** trong thư mục này. UI không import thẳng file dữ liệu thô.
- **Chính sách nguồn (mục 7.5 plan gốc):**
  - Chỉ dùng nguồn chính thống: tier 1 (cơ quan nhà nước, viện/trường nông nghiệp Việt Nam), tier 2 (extension của trường đại học quốc tế cụ thể, FAO, RHS). Cấm blog, trang bán hàng, diễn đàn, mạng xã hội, Wikipedia, nội dung do AI tạo.
  - Whitelist domain là một file cấu hình trong repo (S1). Không whitelist chung `*.edu`. URL phải là `https://` và hostname trùng hoặc là subdomain của domain trong whitelist.
  - Mọi khối nội dung có `sources` không rỗng, mọi con số truy được về nguồn (S2). Nguồn mâu thuẫn thì lưu đủ các giá trị kèm nguồn (S4).
  - Tra cứu thật, không suy diễn, không bịa (S5). Viết lại bằng lời của mình, trích dẫn trực tiếp dưới 15 từ (S6).
  - Báo cáo nguồn ở `docs/content-sources.md` (S8).

Tham khảo: `docs/pipeline/plant-care-mvp/01-phan-tich.md` (mục 7.1, 7.5, 8, task T3a/T3b).
