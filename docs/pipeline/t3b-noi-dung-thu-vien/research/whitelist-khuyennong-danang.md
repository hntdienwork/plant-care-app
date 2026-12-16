# Chứng cứ whitelist - `khuyennong.danang.gov.vn`

- Domain: `khuyennong.danang.gov.vn`
- Tên đơn vị chính xác trên trang: **Trung tâm Khuyến nông thành phố Đà Nẵng** (đầu trang ghi chữ in hoa "TRUNG TÂM KHUYẾN NÔNG THÀNH PHỐ ĐÀ NẴNG"; chân trang ghi "© 2026 Trung tâm Khuyến nông thành phố Đà Nẵng")
- Ngày xác minh: **2026-12-16**
- Tier đề xuất: 1 (người dùng đã duyệt thêm domain này trong T3b)

## URL chứng minh

`evidenceUrl` đề xuất: https://khuyennong.danang.gov.vn/gioi-thieu/co-cau-to-chuc

Trang "Cơ cấu tổ chức" thuộc mục Giới thiệu, nằm trên chính domain này.

## Cách xác minh

1. WebSearch `Trung tâm Khuyến nông Đà Nẵng khuyennong.danang.gov.vn giới thiệu`, giới hạn domain `khuyennong.danang.gov.vn` (2026-12-16). Kết quả có trang "Cơ cấu tổ chức" (`/gioi-thieu/co-cau-to-chuc`) và một trang có tiêu đề "Trang thông tin điện tử Trung tâm Khuyến nông thành phố Đà Nẵng".
2. WebFetch trang `https://khuyennong.danang.gov.vn/gioi-thieu/co-cau-to-chuc` (2026-12-16), hỏi đích danh tên đơn vị, cơ quan chủ quản và thông tin liên hệ. WebFetch không báo là bản lưu đệm. Kết quả (qua tóm tắt WebFetch):
   - Tên đơn vị: Trung tâm Khuyến nông thành phố Đà Nẵng (đầu trang và chân trang).
   - Ban lãnh đạo gồm Giám đốc và 3 Phó giám đốc. Các phòng: Hành chính - Tổng hợp, Thông tin - Đào tạo, Kỹ thuật, Thích ứng và giảm nhẹ thiên tai. Có Trại thực nghiệm nông nghiệp Hòa Khương trực thuộc.
   - Địa chỉ ở số 48 Võ An Ninh, phường Hòa Xuân, TP Đà Nẵng. Email liên hệ thuộc domain `danang.gov.vn`. Website ghi `www.khuyennong.danang.gov.vn`.
3. Domain là subdomain của `danang.gov.vn` (cổng chính quyền thành phố Đà Nẵng, đuôi `.gov.vn`).
4. `curl` trực tiếp tới domain bị proxy của phiên chặn (HTTP 403 `connect_rejected`), nên không có văn bản trang đầy đủ. Xác minh chỉ dựa trên tóm tắt WebFetch.

## Hạn chế

- Trang không nêu cơ quan chủ quản (WebFetch báo không thấy), nên chưa xác nhận được đơn vị trực thuộc Sở nào. Không ghi cơ quan chủ quản vào `organization`.

## Gợi ý điền mục whitelist (develop điền theo FR-6)

- `organization`: `Trung tâm Khuyến nông thành phố Đà Nẵng`
- `evidenceUrl`: `https://khuyennong.danang.gov.vn/gioi-thieu/co-cau-to-chuc`
- `verifiedAt`: `2026-12-16`
- `verification` (gợi ý): Trang Cơ cấu tổ chức trên domain ghi tên Trung tâm Khuyến nông thành phố Đà Nẵng ở đầu và chân trang, có ban lãnh đạo, các phòng chuyên môn và địa chỉ tại Đà Nẵng. Xác minh bằng WebSearch giới hạn domain và WebFetch (tóm tắt) ngày 2026-12-16 ở bước R.
