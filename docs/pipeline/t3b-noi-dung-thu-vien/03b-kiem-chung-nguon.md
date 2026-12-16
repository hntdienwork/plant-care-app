# Kiểm chứng nguồn - Bước V (AC-T3b-10), T3b nội dung thư viện

- Ngày kiểm: 2026-12-16
- Nhánh/commit kiểm: `feature/t3b-noi-dung-thu-vien` @ cb2370c
- Công cụ: WebFetch (hỏi đích danh từng thông tin/con số). Không dùng kiến thức sẵn có để xác nhận.
- Kết luận tổng: **PASS** (14/14 khối Pass, 0 khối Fail)

## 1. Chọn mẫu

- Danh sách khối: `npm run content:blocks` in 70 khối (khớp `stats.blocks` = 70). 20% của 70 = 14, nên chọn 14 khối (cũng ≥ mức tối thiểu 14 do orchestrator đặt).
- Phương pháp tái lập: script Node, PRNG mulberry32, **seed = 20261216**. Mảng [1..70] được xáo bằng Fisher-Yates (i chạy từ 69 về 1, j = floor(r() * (i + 1))). Lấy 14 phần tử đầu rồi sắp tăng dần.

```js
let a=20261216; function r(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
const arr=[...Array(70)].map((_,i)=>i+1);
for(let i=arr.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
console.log(arr.slice(0,14).sort((x,y)=>x-y).join(' '));
// => 2 8 10 11 29 34 36 37 39 40 41 47 58 64
```

- Khối được chọn (số thứ tự theo `content:blocks`):

| # | Cây | Khối |
|---|---|---|
| 2 | hung-que | `light` |
| 8 | hung-que | `plantingMethods[gieo-uom-roi-trong]` |
| 10 | hung-que | `stages[uom-cay-con].commonMistakes` |
| 11 | hung-que | `stages[uom-cay-con].steps[0]` |
| 29 | ot | `stages[gieo-uom]` |
| 34 | ot | `stages[gieo-uom].steps[3]` |
| 36 | ot | `stages[trong-hoi-xanh]` |
| 37 | ot | `stages[trong-hoi-xanh].steps[0]` |
| 39 | ot | `stages[trong-hoi-xanh].steps[2]` |
| 40 | ot | `stages[phat-trien-den-ra-hoa]` |
| 41 | ot | `stages[phat-trien-den-ra-hoa].steps[0]` |
| 47 | ot | `stages[ra-hoa-den-lua-dau].steps[0]` |
| 58 | rau-den | `stages[gieo-uom]` |
| 64 | rau-den | `stages[cay-den-lua-dau].steps[0]` |

Mẫu ngẫu nhiên có đủ cả 3 cây (hung-que 4, ot 8, rau-den 2). Không chọn tay.

## 2. Kết quả theo khối và URL

Viết tắt URL:
- U1 = https://extension.umn.edu/vegetables/growing-basil (`umn-hung-que`)
- U2 = https://www.rhs.org.uk/herbs/basil/grow-your-own (`rhs-hung-que`)
- U3 = https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html (`hcmuaf-hung-que`)
- U4 = https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf (`vaas-so-tay-ot-cay`)
- U5 = https://kopia.favri.org.vn/index.php/9-quy-trinh-k-thu-t/1-quy-trinh-san-xuat-ot-highfly-an-toan-theo-vietgap (`favri-ot-high-fly`)
- U6 = https://khuyennongvn.gov.vn/khoa-hoc-cong-nghe/khcn-trong-nuoc/quy-trinh-ky-thuat-gieo-uom-cay-ot-cay-va-ca-tim-trong-nha-mang-18971.html (`knqg-gieo-uom-ot-cay`)
- U7 = https://www.rhs.org.uk/vegetables/chilli-pepper/grow-your-own (`rhs-ot`)
- U8 = https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co (`kndn-rau-den`)

Tổ chức trang (theo WebFetch):
- U1: University of Minnesota Extension. Khớp `publisher`.
- U2, U7: Royal Horticultural Society (RHS), chân trang "© The Royal Horticultural Society 2026". Khớp.
- U3: Trung tâm NC BĐ Khí hậu thuộc Trường Đại học Nông Lâm TP. HCM, trên tên miền của trường (hcmuaf.edu.vn). Khớp (đơn vị trực thuộc trường).
- U4: Sổ tay của Dự án AFACI-VEG, NXB Nông nghiệp 2022. Tác giả thuộc Bộ môn Rau, Viện Nghiên cứu Rau quả, Viện Khoa học Nông nghiệp Việt Nam. File đặt trên vaas.vn. Khớp.
- U5: trang ghi "Viện Nghiên cứu Rau quả - Viện Khoa học Nông nghiệp Việt Nam" (QĐ 13/QĐ-VRQ-KH ngày 07/1/2020). Khớp `Viện Nghiên cứu Rau quả (FAVRI)`. Trang không viết chữ "FAVRI", nhưng tên miền là favri.org.vn.
- U6: Trung tâm Khuyến nông Quốc gia (khuyennongvn.gov.vn). Bài ghi tác giả là Trung tâm Nghiên cứu Chuyển giao TBKT Nông nghiệp, còn đơn vị đăng là TTKNQG. Khớp.
- U8: Trung tâm Khuyến nông thành phố Đà Nẵng (metadata, chân trang). Phần "Nguồn tin" ghi TTKN Quảng Nam, còn đơn vị đăng là TTKN Đà Nẵng. Khớp.

| Khối | URL | Truy cập được | Đúng tổ chức | Khớp nội dung | Ghi chú |
|---|---|---|---|---|---|
| #2 hung-que `light` | U1 | Có | Có | Có | Trang: "at least six to eight hours of bright light per day" → 6-8 hours-per-day (lấy trực tiếp). Bản lưu đệm, retrieved_at 2026-12-15 08:45 UTC. |
| #2 hung-que `light` | U2 | Có | Có | Có | "Basil needs a warm, sunny, sheltered location, and usually does best in a container"; "Position the container in a warm, sunny location" → ý "chậu đặt chỗ ấm, kín gió, nắng đầy đủ". Bản lưu đệm, retrieved_at 2026-12-16 01:14 UTC. |
| #8 hung-que `plantingMethods[gieo-uom-roi-trong]` | U3 | Có | Có | Có | Mục 2.2b "Cách gieo mạ để cấy": gieo ở luống mạ rồi cấy cây con. Công cụ không báo bản lưu đệm. |
| #10 hung-que `stages[uom-cay-con].commonMistakes` | U2 | Có | Có | Có | "seedlings are prone to fungal diseases such as damping off"; Common Problems: "Damping off is a disease of seedlings caused by several different fungi..." → "Cây con dễ bị nấm làm chết rạp". Bản lưu đệm, 2026-12-16 01:14 UTC. |
| #11 hung-que `stages[uom-cay-con].steps[0]` | U3 | Có | Có | Có | "Sau đó tủ luống bằng rơm rạ, trấu, tưới nước đủ ẩm." → phủ rơm hoặc trấu, tưới đủ ẩm. |
| #29 ot `stages[gieo-uom]` | U4 | Có | Có | Có | Tr. 26 mục 3.2: "thân cứng, mập, khoảng cách các lá ngắn, không bị sâu bệnh hại", 5-6 lá thật, khoảng 30-35 ngày sau gieo → duration 30-35 day, 5-6 count, dấu hiệu hoàn thành khớp. Công cụ không báo bản lưu đệm. |
| #29 ot `stages[gieo-uom]` | U5 | Có | Có | Có | "Cây con giống đạt 5-6 lá thật (tương đương 30-35 ngày sau gieo), thân cứng, mập" → 30-35 day, 5-6 count. Bản lưu đệm, retrieved_at unknown. |
| #29 ot `stages[gieo-uom]` | U6 | Có | Có | Có | Mục 7: "sau khi gieo khoảng 32-35 ngày thì cây đạt tiêu chuẩn này", 5-6 lá thật → 32-35 day (giá trị thứ 2, nhà màng). |
| #34 ot `stages[gieo-uom].steps[3]` | U4 | Có | Có | Có | Tr. 26: tưới "1 - 2 lần/ngày trong vòng 5 - 6 ngày"; khi hạt nhô lên mặt đất thì tưới 2 ngày một lần → 5-6 day, 1-2 times-per-day, 2 days-between. |
| #36 ot `stages[trong-hoi-xanh]` | U4 | Có | Có | Có | Mục II.7 tr. 15-16: hồi xanh "Sau trồng 5 - 7 ngày" → 5-7 day. |
| #37 ot `stages[trong-hoi-xanh].steps[0]` | U4 | Có | Có | Có | "Chọn thời điểm ngày trời mát hoặc trồng vào chiều mát. Sau khi trồng cần tưới giữ ẩm cho cây." |
| #39 ot `stages[trong-hoi-xanh].steps[2]` | U7 | Có | Có | Có | "plant one in a 22cm (9in) pot" → 22 cm, một cây một chậu. Bản lưu đệm, retrieved_at 2026-12-15 07:15 UTC. |
| #40 ot `stages[phat-trien-den-ra-hoa]` | U4 | Có | Có | Có | Mục II.7: hồi xanh 5-7 ngày sau trồng, ra hoa 40-45 ngày sau trồng, "Thời kỳ phân cành: 20 - 25 ngày sau trồng". Phép trừ đã ghi (P-02): [40 − 7, 45 − 5] = [33, 40] ngày, khớp. |
| #41 ot `stages[phat-trien-den-ra-hoa].steps[0]` | U4 | Có | Có | Có | "Bón thúc 1: Sau khi cây hồi xanh 7 - 10 ngày..." → 7-10 day. |
| #47 ot `stages[ra-hoa-den-lua-dau].steps[0]` | U4 | Có | Có | Có | "Vào các thời kỳ nụ, hoa, quả rộ và quả đang lớn cần đảm bảo đủ nước..."; "tháo nước ngay khi bị ngập úng". |
| #47 ot `stages[ra-hoa-den-lua-dau].steps[0]` | U5 | Có | Có | Có | Cùng hai câu trên ("thời kỳ nụ, hoa, quả rộ và quả đang lớn cần đảm bảo đủ nước"; "tháo nước ngay khi bị ngập úng"). Bản lưu đệm, retrieved_at unknown. |
| #58 rau-den `stages[gieo-uom]` | U8 | Có | Có | Có | Mục 2: "Sau khi gieo khoảng 25 - 30 ngày thì nhổ cấy cây cao 10 - 15cm" → 25-30 day. Dấu hiệu "đủ cao để nhổ đi cấy" khớp. Công cụ không báo bản lưu đệm. |
| #64 rau-den `stages[cay-den-lua-dau].steps[0]` | U8 | Có | Có | Có | Mục 2: "nhổ cấy cây cao 10 - 15cm, trồng với khoảng cách..."; mục 3: "Lên luống ... Kết hợp với lên luống là bón phân lót"; mục 4: lượng phân bón "trước khi gieo trồng", "Kết hợp xới đất, lên luống tiến hành bón lót toàn bộ phân hữu cơ" → cấy ra chỗ đã làm đất và bón lót. |

## 3. Kết luận

- Số khối kiểm: 14/70 (20%), số lượt URL kiểm: 18 (8 URL khác nhau).
- Mọi URL truy cập được, đúng tổ chức. Nội dung và con số (kể cả phép trừ mốc của #40) khớp trang.
- Khối Fail: không có.
- **AC-T3b-10: PASS.**
