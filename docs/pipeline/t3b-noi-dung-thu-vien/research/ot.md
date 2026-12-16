# Chứng cứ tra cứu - Ớt (slug `ot`)

- Tên cây: Ớt (ớt cay, *Capsicum annuum* L.). Nhóm dự kiến: `fruiting`.
- Slug: `ot`
- Ngày tra cứu (ngày mở trang): 2026-12-16
- Người tra cứu: agent bước R (WebSearch + WebFetch).
- Cách xác nhận: **mọi thông tin dưới đây xác nhận qua WebFetch (bản tóm tắt do công cụ trả về)**, có hỏi đích danh từng con số và yêu cầu chép cụm nguyên văn ngắn. **Không có văn bản trang đầy đủ**: tải bằng `curl` qua proxy bị chặn (HTTP 403 `connect_rejected`) cho cả `vaas.vn`, `khuyennongvn.gov.vn`, `kopia.favri.org.vn`. Vì vậy `.cache/t3b-sources/` không có file nào cho cây ớt, P4 (kiểm trùng 15 từ) sẽ phải "bỏ qua" với cây này.

## 1. Truy vấn đã chạy

| # | Truy vấn | Giới hạn domain | Ghi chú |
|---|---|---|---|
| Q1 | `kỹ thuật trồng ớt` | 9 domain tier 1 VN (mae, khuyennongvn, vaas, favri, vnua, hcmuaf, huaf, coa.ctu, khuyennong.danang) | Ra sổ tay VAAS ớt cay, bài KNQG gieo ươm ớt cay, quy trình FAVRI ớt High Fly |
| Q2 | `quy trình kỹ thuật trồng ớt thu hoạch sau trồng ngày` | khuyennongvn, vaas, favri, khuyennong.danang | Trùng kết quả Q1 |
| Q3 | `kỹ thuật trồng ớt khuyến nông Đà Nẵng` | khuyennong.danang.gov.vn | Không có bài về ớt (chỉ ổi, mít, văn bản hành chính) |
| Q4 | `trồng ớt trong chậu ban công` | 9 domain tier 1 VN | Không có bài tier 1 nào về ớt trồng chậu |
| Q5 | `growing chilli peppers in containers pots` | rhs.org.uk, extension.umn.edu, extension.illinois.edu, ifas.ufl.edu, extension.umd.edu | Ra trang RHS về ớt cay, có mục trồng chậu |

Ưu tiên tier 1 tiếng Việt (S3): ba nguồn chính đều tier 1 tiếng Việt.

**Lý do dùng nguồn tier 2 (OT-S4, RHS):** cả ba nguồn tier 1 đều viết cho **ruộng/vườn ươm/nhà màng**, không nguồn tier 1 nào (Q1, Q3, Q4) nói về trồng ớt trong **chậu**. RHS chỉ dùng để bổ sung bối cảnh chậu (cỡ chậu, tưới chậu, vị trí nắng). Mọi điều kiện bắt buộc E1–E8 đều đã đạt bằng nguồn tier 1; nguồn tier 2 là bổ sung, develop có thể bỏ.

Bài không dùng: `favri.org.vn` / `khuyennongvn.gov.vn` "Kỹ thuật trồng ớt ngọt (Capsicum annum L.) theo hướng an toàn" (nói về ớt ngọt/ớt chuông, không mở để dùng); `khuyennongvn.gov.vn` "Ứng dụng công nghệ cao trồng ớt chuông trong nhà màng" (ớt chuông, gương sản xuất); hai bài tạp chí PDF trên favri.org.vn về ớt lai chỉ thiên (bài nghiên cứu thí nghiệm, không mở). Không cần domain nào ngoài whitelist.

## 2. Danh sách nguồn

| Mã | URL | Tổ chức | Tiêu đề | Ngày truy cập | Tier | Ngôn ngữ | Domain whitelist khớp | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| OT-S1 | https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf | Viện Khoa học Nông nghiệp Việt Nam (VAAS) - file trong thư viện của VAAS | Sổ tay hướng dẫn kỹ thuật trồng ớt cay (Dự án AFACI-VEG "Phát triển các giống rau ở châu Á") | 2026-12-16 | 1 | vi | `vaas.vn` | PDF, NXB Nông nghiệp, Hà Nội, 2022 (theo trang 2–3 của file). Tác giả: TS. Ngô Thị Hạnh và cộng sự. Bối cảnh: **sản xuất ngoài ruộng, miền Bắc**. Không nói về trồng chậu |
| OT-S2 | https://khuyennongvn.gov.vn/khoa-hoc-cong-nghe/khcn-trong-nuoc/quy-trinh-ky-thuat-gieo-uom-cay-ot-cay-va-ca-tim-trong-nha-mang-18971.html | Trung tâm Khuyến nông Quốc gia (bài của Trung tâm Nghiên cứu Chuyển giao TBKT Nông nghiệp) | Quy trình kỹ thuật gieo ươm cây ớt cay và cà tím trong nhà màng | 2026-12-16 | 1 | vi | `khuyennongvn.gov.vn` | Ngày đăng 22/07/2019. WebFetch báo dùng bản lưu đệm (retrieved_at 2026-12-08). Bối cảnh: **vườn ươm cây giống trong nhà màng** (quy mô sản xuất) |
| OT-S3 | https://kopia.favri.org.vn/index.php/9-quy-trinh-k-thu-t/1-quy-trinh-san-xuat-ot-highfly-an-toan-theo-vietgap | Viện Nghiên cứu Rau quả (FAVRI) | Quy trình sản xuất ớt High Fly an toàn theo VietGAP | 2026-12-16 | 1 | vi | `favri.org.vn` (subdomain `kopia.`) | Trang không ghi ngày đăng; quy trình ban hành theo QĐ 13/QĐ-VRQ-KH ngày 07/1/2020. WebFetch báo bản lưu đệm (retrieved_at unknown). Kết quả tìm kiếm hiện URL `http://`; URL `https://` mở được qua WebFetch. Bối cảnh: **giống lai F1 High Fly (Hàn Quốc), ruộng** |
| OT-S4 | https://www.rhs.org.uk/vegetables/chilli-pepper/grow-your-own | Royal Horticultural Society (RHS) | How to grow chilli peppers | 2026-12-16 | 2 | en | `rhs.org.uk` | WebFetch báo bản lưu đệm (retrieved_at 2026-12-15). Bối cảnh: **Anh (khí hậu ôn đới), nhà kính hoặc ngoài trời, có trồng chậu** |

## 3. Bảng mục thông tin

Ký hiệu xác nhận: (T) = xác nhận qua WebFetch tóm tắt, có hỏi đích danh. (TN) = WebFetch trả kèm cụm nguyên văn ngắn. Không mục nào xác nhận qua văn bản đầy đủ.

### 3.1. Tổng quan, ánh sáng, nước, đất

| Mã | Loại | Nguồn | Vị trí trên trang | Diễn giải | Con số gốc | Điểm gốc | Bối cảnh | XN |
|---|---|---|---|---|---|---|---|---|
| OT-01 | tổng quan | OT-S1 | Phần I, giới thiệu chung, tr. 7–9 | Ớt thuộc họ Cà, gốc Nam Mỹ. Dùng làm gia vị và vị thuốc Đông y. Ăn quả tươi, lá non, muối chua, làm tương/sốt, phơi khô, xay bột | - | - | chung | T |
| OT-02 | tổng quan | OT-S1 | tr. 8 | Quả ớt cay tươi giàu vitamin C, có cả vitamin A, B1, B2 và capsaicin | 144 mg vitamin C / 100 g quả tươi | - | chung | TN ("mỗi 100 g ớt cay tươi chứa tới 144 mg vitamin C") |
| OT-03 | tổng quan | OT-S1 | tr. 10 | Thân cây cao trong khoảng 50–150 cm | 50–150 cm | - | chung | T |
| OT-04 | ánh sáng | OT-S1 | Mục III.2 (ánh sáng), tr. 17 | Ớt ưa ánh sáng mạnh. Thiếu sáng kéo dài làm cây rụng lá, hoa, quả. Không nhắc gì đến chịu bóng | thiếu sáng liên tục 10–15 ngày | - | ruộng | TN ("ưa cường độ ánh sáng mạnh") |
| OT-05 | ánh sáng (ghi chú) | OT-S1 | Mục III.2, tr. 17 | Ớt là cây ngày dài, cần thời gian chiếu sáng mỗi ngày 12–13 giờ, cường độ khoảng 4.000–5.000 lux. **Lưu ý: đây là độ dài chiếu sáng/ngày, nguồn không nói là số giờ nắng trực tiếp** → không nên đưa vào `sunHours` nếu không chắc; develop quyết định, review kiểm | 12–13 giờ/ngày; 4.000–5.000 lux | - | ruộng | T |
| OT-06 | ánh sáng | OT-S4 | Getting Started; Planting | Ớt cần nhiều nắng; trồng ở chỗ ấm và nắng nhất | - | - | Anh, chậu/nhà kính | TN ("warmest, sunniest spot") |
| OT-07 | nhiệt độ | OT-S1 | Mục III.1, tr. 16–17 | Ớt sinh trưởng tốt ở 15–30°C, nảy mầm nhanh ở 25–30°C, ra hoa tạo quả tốt ở 20–25°C; dưới 10°C hoặc trên 35°C ảnh hưởng xấu. Chịu nóng, chịu hạn khá nhưng chịu rét và úng kém | 15–30°C; 25–30°C; 20–25°C; <10°C, >35°C | - | ruộng | T (cụm "chịu hạn, chịu nóng khá nhưng chịu rét và úng kém": TN) |
| OT-08 | tưới | OT-S1 | Mục III.3 (nước/ẩm), tr. 18 | Đất cần đủ ẩm suốt vụ. Thiếu nước thì quả nhỏ, ít lứa, chín sớm, năng suất thấp. Ẩm quá trước lúc ra hoa thì rụng hoa, quả dễ bệnh | ẩm độ không khí 55–65%; ẩm đất cây con 70–80%, ra hoa tạo quả 80–85%, quả chín 70–80% | - | ruộng | TN ("quả bé, ít lứa quả"; "hoa bị rụng") |
| OT-09 | tưới | OT-S1 | Phần kỹ thuật, tr. 30 | Ngoài ruộng: tưới đủ ẩm lúc ra nụ, hoa, quả rộ; có thể tưới rãnh; ngập úng phải tháo nước ngay. **Không có tần suất tưới dạng số cho ruộng** | - | - | ruộng | T |
| OT-10 | tưới | OT-S1 | Vườn ươm, tr. 26 | Vườn ươm: tưới mỗi ngày 1–2 lần trong 5–6 ngày đầu sau gieo, sau đó cách 2 ngày tưới một lần | 1–2 lần/ngày; 5–6 ngày sau gieo; 2 ngày/lần | từ gieo | vườn ươm | T |
| OT-11 | tưới | OT-S2 | Mục 4 | Cây con ở khu mới gieo: tưới hằng ngày cho đủ ẩm, thường một lần/ngày bằng vòi phun mịn. Khi chuyển sang giàn: tưới 2 lần/ngày sáng và chiều | 1 lần/ngày; 2 lần/ngày | - | nhà màng, vườn ươm | T |
| OT-12 | tưới | OT-S3 | Mục tưới nước | Sau trồng tưới ẩm và che nắng tới khi cây bén rễ. Lúc nụ, hoa, quả cần đủ nước, nên tưới rãnh; ngập thì tháo ngay. Không ghi tần suất | - | - | ruộng, giống High Fly | T |
| OT-13 | tưới | OT-S4 | Plant Care › Watering | Giữ giá thể ẩm đều; trời nóng khô có thể phải tưới hằng ngày. Không ghi tần suất cố định khác. **Nếu dùng làm `water.frequency` thì chỉ áp dụng "khi trời nóng khô" (điều kiện), develop cân nhắc; nên để ở `water.text`** | tưới hằng ngày khi nóng khô | - | Anh, chậu | TN ("water daily in hot, dry weather") |
| OT-14 | đất | OT-S1 | Mục III, tr. 18 và Phần kỹ thuật tr. 27 | Đất tốt nhất là thịt nhẹ, cát pha, phù sa ven sông. pH thích hợp 5,5–6,5 (tr. 18); phần chuẩn bị đất ghi pH 6–6,5 (tr. 27) | pH 5,5–6,5; pH 6–6,5 | - | ruộng | T |
| OT-15 | đất | OT-S1 | Phần kỹ thuật, tr. 27–29 | Cày sâu, phơi ải; lên luống cao, mùa mưa cao hơn mùa khô; đất chua bón vôi; có thể phủ luống bằng nilon bạc hoặc rơm rạ | cày 20–30 cm; phơi 10–15 ngày; luống 25–30 cm (mưa), 20–25 cm (khô); vôi 500 kg/ha | - | ruộng | T |
| OT-16 | đất / giá thể | OT-S1 | Vườn ươm, tr. 22–25 | Giá thể gieo khay: 20% đất, 40% phân chuồng hoai, 40% trấu hun (hoặc xơ dừa) | 20% / 40% / 40% | - | vườn ươm | T |
| OT-17 | đất / giá thể | OT-S2 | Mục 2 | Giá thể ươm: đất bột 20%, xơ dừa 40%, tro trấu 30%, phân bò hoai 10%; trộn thêm phân hữu cơ vi sinh và Trichoderma, ủ vài ngày | 20/40/30/10 % thể tích; 30 kg + 2 kg cho 1 m³; ủ 5–7 ngày | - | nhà màng | T |
| OT-18 | vật tư (chậu) | OT-S4 | Planting ("To grow in containers"); Sowing | Trồng chậu: mỗi cây một chậu 22 cm (9 in); cây con được chuyển sang chậu 13 cm (5 in) trước đó | 22 cm (9 in); 13 cm (5 in) | - | Anh, chậu | TN ("plant one in a 22cm (9in) pot") |

### 3.2. Phân bón

| Mã | Loại | Nguồn | Vị trí | Diễn giải | Con số gốc | Điểm gốc | Bối cảnh | XN |
|---|---|---|---|---|---|---|---|---|
| OT-19 | phân | OT-S1 | Phần kỹ thuật, tr. 29–30 | Bón lót toàn bộ phân hữu cơ, lân, vôi trước trồng ít nhất 5–10 ngày. Không dùng phân chuồng tươi, nước giải bón trực tiếp (tr. 29) | hữu cơ 25.000–30.000 kg/ha; P2O5 120–140 kg/ha; vôi 500 kg/ha; 5–10 ngày trước trồng | trước trồng | ruộng | T |
| OT-20 | phân | OT-S1 | tr. 29–30 | Bón thúc 4 lần: lần 1 khi cây hồi xanh được 7–10 ngày; lần 2 lúc ra hoa; lần 3 lúc quả rộ; lần 4 sau thu quả đợt 1. **Không dùng con số "12–17 ngày sau trồng"**: đó là con số do công cụ WebFetch tự cộng, không có trên trang | N 150–180 kg/ha (10/30/30/30 %); K2O 150–180 kg/ha (-/30/40/30 %); lần 1: 7–10 ngày sau hồi xanh | sau hồi xanh | ruộng | T |
| OT-21 | phân | OT-S3 | Mục bón phân | Giống nội dung OT-19/OT-20 (cùng tỷ lệ chia lần bón thúc, cùng mốc theo giai đoạn); lân bón lót 90–120 kg P2O5. Trang không ghi ngày sau trồng cho từng lần thúc | P2O5 90–120 kg; N, K2O 150–180 kg; thúc 1: 7–10 ngày sau hồi xanh | sau hồi xanh | ruộng, High Fly | T |
| OT-22 | phân (chậu) | OT-S4 | Plant Care › Feeding | Ớt trồng chậu: khi bắt đầu ra hoa thì bón phân lỏng hữu cơ giàu kali, mỗi tuần một lần | hằng tuần (= 7 ngày) | từ khi ra hoa | Anh, chậu | TN ("high potassium, liquid fertiliser weekly") |
| OT-23 | lỗi thường gặp | OT-S1 | tr. 26, 69, 72 | Vườn ươm tuyệt đối không tưới phân đạm (tr. 26). Mùa mưa hạn chế bón nhiều đạm (tr. 69). Thừa đạm làm bệnh thối đít quả dễ phát triển (tr. 72) | - | - | ruộng/vườn ươm | TN ("Tuyệt đối không tưới phân đạm") |

### 3.3. Giai đoạn, mốc thời gian

Tất cả mốc dưới đây của OT-S1 nằm ở Phần I mục II.7 (các thời kỳ sinh trưởng), tr. 15–16, trừ khi ghi khác.

| Mã | Loại | Nguồn | Vị trí | Diễn giải | Con số gốc | Điểm gốc | Bối cảnh | XN |
|---|---|---|---|---|---|---|---|---|
| OT-24 | giai đoạn nảy mầm (mốc) | OT-S1 | II.7, tr. 15 | Thời kỳ nảy mầm: từ gieo đến khi có 2 lá mầm | 8–10 ngày sau gieo | từ gieo | chung | TN ("8 - 10 ngày sau khi gieo") |
| OT-25 | nảy mầm (mốc, mâu thuẫn) | OT-S1 | Phần II mục 3.2 (gieo khay), tr. 24 | Gieo khay bầu rồi xếp chồng khay thì hạt nảy mầm sau khoảng 5–6 ngày | 5–6 ngày | từ gieo (gieo khay, xếp chồng) | vườn ươm | T |
| OT-26 | nảy mầm (mốc) | OT-S3 | Mục gieo ươm | Như OT-25: xếp chồng khoảng 10 khay, phủ bao/nilon, hạt nảy mầm sau 5–6 ngày thì đưa khay ra đặt cách đất 10 cm | 5–6 ngày; 10 khay; 10 cm | từ gieo | vườn ươm, High Fly | T |
| OT-27 | giai đoạn cây con (mốc) | OT-S1 | II.7, tr. 15–16 | Thời kỳ cây con: từ lúc 2 lá mầm đến khi có 5–6 lá thật | kết thúc ở 30–40 ngày sau gieo | từ gieo | chung | TN ("30 - 40 ngày sau gieo") |
| OT-28 | thời lượng ươm cây con (tuổi trồng) | OT-S1 | Phần II mục 3.2, tr. 26 | Cây giống đủ chuẩn đem trồng khi có 5–6 lá thật, thân cứng mập, không sâu bệnh | 30–35 ngày sau gieo | từ gieo | vườn ươm | TN ("tương đương 30 - 35 ngày sau gieo") |
| OT-29 | thời lượng ươm cây con | OT-S2 | Mục 7 | Cây giống xuất vườn cao 20–21 cm, thân khoảng 3 mm, có 5–6 lá (bài không ghi rõ "lá thật"), đạt sau khoảng 32–35 ngày gieo | 32–35 ngày; 20–21 cm; 3 mm | từ gieo | nhà màng | T |
| OT-30 | thời lượng ươm cây con | OT-S3 | Mục gieo ươm | Cây giống đem trồng có 5–6 lá thật, tương đương 30–35 ngày sau gieo | 30–35 ngày | từ gieo | High Fly | T |
| OT-31 | mốc vườn ươm | OT-S2 | Mục 1, 4 | Khay ở khu gieo mới khoảng 12–15 ngày sau gieo thì chuyển sang khu giàn | 12–15 ngày | từ gieo | nhà màng | T |
| OT-32 | giai đoạn hồi xanh | OT-S1 | II.7, tr. 16 | Thời kỳ hồi xanh (cây bén rễ lại sau khi trồng) | 5–7 ngày sau trồng | từ trồng | ruộng | TN ("Sau trồng 5 - 7 ngày") |
| OT-33 | mốc phân cành | OT-S1 | II.7, tr. 16 | Cây bắt đầu phân cành | 20–25 ngày sau trồng | từ trồng | ruộng | TN ("20 - 25 ngày sau trồng") |
| OT-34 | mốc ra hoa | OT-S1 | II.7, tr. 16 | Thời kỳ ra hoa (nhiệt độ thích hợp 20–25°C). Trang không mô tả thêm dấu hiệu | 40–45 ngày sau trồng | từ trồng | ruộng | TN ("Sau trồng 40 - 45 ngày") |
| OT-35 | mốc ra quả đợt 1 | OT-S1 | II.7, tr. 16 | Ra quả đợt đầu | 50–60 ngày sau trồng | từ trồng | ruộng | TN ("50 - 60 ngày sau trồng") |
| OT-36 | mốc thu quả đợt 1 / thu hoạch | OT-S1 | II.7, tr. 16 | Bắt đầu thu quả đợt đầu | 90–100 ngày sau trồng | từ trồng | ruộng | TN ("90 - 100 ngày sau trồng") |
| OT-37 | mốc thu quả đợt 1 (mâu thuẫn) | OT-S1 | Mục III.1 (nhiệt độ), tr. 17 | Nếu nhiệt độ thích hợp, chăm sóc tốt thì từ trồng đến thu quả đợt đầu khoảng 60–90 ngày | 60–90 ngày | từ trồng | ruộng, điều kiện thuận lợi | T (WebFetch diễn đạt lại, không trả cụm nguyên văn) |
| OT-38 | thời kỳ thu hoạch | OT-S1 | II.7, tr. 16 | Thu quả từ đợt 2 tới đợt cuối rơi vào khoảng 110–180 ngày sau trồng. Ra quả và thu quả liên tục trên 1 tháng. **Lưu ý:** "110–180" là một **khoảng thời kỳ** (bắt đầu 110, kết thúc 180), không phải một mốc dạng khoảng [a1, a2]; "trên 1 tháng" là cận dưới mở | 110–180 ngày sau trồng; trên 1 tháng | từ trồng | ruộng | TN ("Thời gian ra quả và thu quả liên tục trên 1 tháng"; "110 - 180 ngày sau trồng") |
| OT-39 | thời gian sinh trưởng giống | OT-S3 | Giới thiệu giống | Giống High Fly có thời gian sinh trưởng 185–195 ngày; trang không nói tính từ gieo hay từ trồng → **không dùng cho thời lượng** | 185–195 ngày | không rõ | High Fly | T |
| OT-40 | thu hoạch (chậu) | OT-S4 | Harvesting | Ở Anh: trồng nhà kính thì thu từ giữa hè sang thu; ngoài trời thì quả bắt đầu khoảng tháng 8. **Không có số ngày tới thu hoạch**, không dùng cho `daysToHarvest` | - | theo mùa ở Anh | Anh | T |

### 3.4. Cách trồng, bước làm, thu hoạch

| Mã | Loại | Nguồn | Vị trí | Diễn giải | Con số gốc | Điểm gốc | Bối cảnh | XN |
|---|---|---|---|---|---|---|---|---|
| OT-41 | cách trồng | OT-S1 | Phần II mục 3 (gieo ươm), tr. 22–26 | Cách trồng: gieo hạt ở vườn ươm (khay bầu hoặc luống ươm) rồi đem cây con ra trồng | khay 84–128 lỗ; luống 1,5–2 g hạt/m² | - | vườn ươm → ruộng | T |
| OT-42 | cách trồng | OT-S3 | Mục gieo ươm | Như OT-41: gieo khay bầu hoặc gieo luống, sau đó trồng cây con | - | - | High Fly | T |
| OT-43 | bước: xử lý hạt | OT-S1 | tr. 22 | Ngâm hạt trong dung dịch NaOCl loãng khoảng 15 phút, rồi xả sạch bằng nước | NaOCl 0,15%; 15 phút; xả 30 phút | - | vườn ươm | T |
| OT-44 | bước: ngâm ủ hạt | OT-S2 | Mục 3 | Ngâm hạt nước ấm (2 phần sôi + 3 phần lạnh) khoảng 12 giờ, rửa nhớt, ủ ấm đến khi hạt sắp nứt nanh thì gieo | 2:3; 12 giờ | - | nhà màng | T |
| OT-45 | bước: gieo | OT-S1 | tr. 22–25 | Gieo khay, độ sâu vài mm; sau khi nảy mầm đặt khay cách mặt đất | sâu 5–7 mm; cách đất 10 cm | - | vườn ươm | T |
| OT-46 | bước: gieo | OT-S2 | Mục 3, 4 | Gieo mỗi lỗ khay 1 hạt, phủ lớp giá thể mỏng, che vải tối màu; khi thấy mầm trắng nhú thì gỡ vải | 112 lỗ; 1 hạt/lỗ | - | nhà màng | T |
| OT-47 | bước: tỉa cây con | OT-S1 | tr. 26 | Gieo luống: khi cây có 2–3 lá thật thì tỉa, để cây cách nhau vài cm | 2–3 lá thật; 3–4 cm | - | vườn ươm | T |
| OT-48 | bước: chăm cây con | OT-S2 | Mục 5 | Sau 15–20 ngày gieo, nếu cây yếu thì tưới phân DAP pha loãng; cây quá mập thì bớt nước | 15–20 ngày; DAP 0,3–0,5% | từ gieo | nhà màng | T |
| OT-49 | bước: luyện cây | OT-S2 | Mục 7 | Trước khi xuất vườn 5–7 ngày, giảm tưới dần tới khi cây chớm héo rồi tưới nhẹ lại | 5–7 ngày trước xuất vườn | trước trồng | nhà màng | T |
| OT-50 | bước: trồng | OT-S1 | Mục II.6, tr. 30 | Trồng vào ngày mát hoặc chiều mát; trồng xong tưới giữ ẩm, che nắng cho cây chưa bén rễ. Trang không nói độ sâu hố hay trồng dặm | - | - | ruộng | TN ("trồng vào chiều mát"; "tưới giữ ẩm cho cây") |
| OT-51 | bước: khoảng cách | OT-S1 | tr. 29 | Khoảng cách trồng ngoài ruộng | (45–50) × 70 cm; 29.000–30.000 cây/ha | - | ruộng | T |
| OT-52 | bước: xới vun | OT-S1, OT-S3 | OT-S1 tr. 30–31; OT-S3 mục chăm sóc | Xới vun 2–3 lần: lần đầu phá váng, lần hai xới nông vun gốc, lần ba vét đất vun cao | 10–15; 25–35; 45–50 ngày sau trồng | từ trồng | ruộng | T |
| OT-53 | bước: làm giàn | OT-S1, OT-S3 | OT-S1 tr. 31; OT-S3 mục chăm sóc | Cắm giàn đỡ cây (kiểu chữ A hoặc hàng rào), buộc bằng dây mềm (dây mềm, kiểu giàn: theo OT-S3) | 35–40 ngày sau trồng | từ trồng | ruộng | T |
| OT-54 | bước: tỉa lá | OT-S3 | Mục chăm sóc | Thường xuyên tỉa bỏ lá già sát gốc và lá bị bệnh | - | - | ruộng | T |
| OT-55 | thu hoạch | OT-S1 | tr. 74 | Hái khi quả chín khoảng 70%, hái cả cuống, để vào thùng xốp/khay nhựa; gặp mưa thì hong khô; đem bán/dùng ngay, không dồn đống | quả chín 70% | - | ruộng | T |
| OT-56 | thu hoạch | OT-S3 | Mục thu hoạch | Giống OT-55 | quả chín khoảng 70% | - | High Fly | T |
| OT-57 | thời vụ | OT-S1, OT-S3 | OT-S1 tr. 21; OT-S3 mục thời vụ | Miền Bắc: vụ Thu Đông gieo tháng 7–8, trồng tháng 8–9; vụ Xuân Hè gieo tháng 12–1, trồng tháng 1–2 | tháng | - | miền Bắc, ruộng | T |
| OT-58 | lỗi thường gặp | OT-S1 | tr. 18, 30 | Để đất ẩm quá trước khi ra hoa làm rụng hoa; để ruộng ngập úng (phải tháo nước ngay) | - | - | ruộng | TN ("hoa bị rụng") |
| OT-59 | lỗi thường gặp | OT-S1 | tr. 17 | Thiếu sáng nhiều ngày liền làm rụng lá, hoa, quả | 10–15 ngày | - | ruộng | T |

## 4. Phép tính suy ra

Chỉ dùng phép đổi đơn vị (quyết định 2) và phép trừ mốc khoảng (quyết định 5). Mọi phép trừ dưới đây: **cùng nguồn OT-S1 (cùng URL), cùng điểm gốc**.

| # | Mục đích | Đầu vào | Công thức | Kết quả | Điều kiện |
|---|---|---|---|---|---|
| P-01 | Thời lượng giai đoạn cây con (từ lúc có 2 lá mầm đến 5–6 lá thật) | OT-24 A = [8, 10] ngày sau gieo; OT-27 B = [30, 40] ngày sau gieo | [b1 − a2, b2 − a1] = [30 − 10, 40 − 8] | **[20, 32] ngày** | b1 = 30 > a2 = 10: thoả. Gốc: từ gieo |
| P-02 | Thời lượng từ hết hồi xanh đến ra hoa | OT-32 A = [5, 7] ngày sau trồng; OT-34 B = [40, 45] ngày sau trồng | [40 − 7, 45 − 5] | **[33, 40] ngày** | 40 > 7: thoả. Gốc: từ trồng |
| P-03 | Thời lượng từ ra hoa đến thu quả đợt 1 (theo tr. 16) | OT-34 A = [40, 45]; OT-36 B = [90, 100] ngày sau trồng | [90 − 45, 100 − 40] | **[45, 60] ngày** | 90 > 45: thoả. Gốc: từ trồng |
| P-04 | Như P-03 nhưng dùng mốc tr. 17 | OT-34 A = [40, 45]; OT-37 B = [60, 90] ngày sau trồng | [60 − 45, 90 − 40] | **[15, 50] ngày** | 60 > 45: thoả. Gốc: từ trồng. Cùng URL nhưng khác mục (tr. 16 và tr. 17) và tr. 17 kèm điều kiện "nhiệt độ thích hợp, chăm sóc tốt" → review cân nhắc |
| P-05 | Từ ra quả đợt 1 đến thu quả đợt 1 (nếu develop tách giai đoạn) | OT-35 A = [50, 60]; OT-36 B = [90, 100] ngày sau trồng | [90 − 60, 100 − 50] | **[30, 50] ngày** | 90 > 60: thoả. Gốc: từ trồng |
| P-06 | Từ trồng đến ra hoa (không tách hồi xanh) | OT-34 | lấy trực tiếp (điểm gốc = lúc trồng, chính là đầu giai đoạn) | **[40, 45] ngày** | không cần trừ |
| P-07 | Đổi đơn vị "trên 1 tháng" (OT-38) | 1 tháng = 30 ngày | 1 × 30 | **> 30 ngày** (cận dưới mở, không có cận trên) | Chỉ là đổi đơn vị; schema Measure có thể không biểu diễn được cận mở → develop không nên dùng làm `duration` nếu không có cận trên |
| P-08 | Đổi đơn vị "hằng tuần" (OT-22) | 1 tuần = 7 ngày | 1 × 7 | **7 ngày** | Đổi đơn vị |
| P-09 | Cỡ chậu (OT-18) | Nguồn đã ghi cm song song inch | không cần đổi | 22 cm; 13 cm | - |

Không làm (cấm): không cộng tuổi cây con (30–35 ngày sau gieo) với 90–100 ngày sau trồng để ra số ngày từ gieo tới thu hoạch; không lấy trung bình hai mốc thu đợt 1; không trừ mốc giữa hai nguồn khác nhau (vd OT-29 của OT-S2 với OT-36 của OT-S1). Không dùng "12–17 ngày sau trồng" (do công cụ tự tính, xem OT-20). Không dùng OT-39 (không rõ điểm gốc).

Gợi ý giai đoạn cho develop (develop quyết định, mọi thời lượng đều có nguồn):

| Giai đoạn đề xuất | Thời lượng | Nguồn/mã | Điểm gốc |
|---|---|---|---|
| Gieo ươm cây con (từ gieo tới khi đem trồng) | 30–35 ngày (OT-S1, OT-S3); 32–35 ngày (OT-S2) | OT-28, OT-30, OT-29 | từ gieo; là thời lượng trực tiếp (gốc = đầu giai đoạn) |
| Hồi xanh sau trồng | 5–7 ngày | OT-32 | từ trồng (trực tiếp) |
| Sinh trưởng thân lá tới ra hoa | 33–40 ngày (P-02), hoặc gộp với hồi xanh: 40–45 ngày (P-06) | OT-32, OT-34 | từ trồng |
| Ra hoa, đậu quả tới thu đợt đầu | 45–60 ngày (P-03); 15–50 ngày (P-04, mâu thuẫn) | OT-34, OT-36, OT-37 | từ trồng |
| Thu hoạch | Không có thời lượng dạng khoảng đóng chắc chắn (OT-38 là thời kỳ 110–180 ngày sau trồng và "trên 1 tháng") → **không cần** giai đoạn này để đạt E4; nếu develop muốn giai đoạn thu hoạch riêng thì phải nêu lại cho review vì cách đọc OT-38 | OT-38 | từ trồng |

## 5. Mâu thuẫn

| # | Đại lượng | Giá trị và nguồn | Ghi chú |
|---|---|---|---|
| M-01 | Số ngày từ trồng tới thu quả đợt đầu (`harvestTime.daysToHarvest`) | 90–100 ngày (OT-36, OT-S1 tr. 16); 60–90 ngày (OT-37, OT-S1 tr. 17) | Cùng URL, hai mục khác nhau. Lưu cả hai `values`. Điểm gốc cả hai: **từ trồng cây con**, không phải từ gieo |
| M-02 | Thời gian nảy mầm sau gieo | 8–10 ngày (OT-24, OT-S1 tr. 15); 5–6 ngày khi xếp chồng khay (OT-25, OT-S1 tr. 24; OT-26, OT-S3) | Bối cảnh khác nhau (chung và gieo khay xếp chồng) |
| M-03 | Tuổi cây con khi trồng | 30–35 ngày (OT-28, OT-30); 32–35 ngày (OT-29, nhà màng); OT-27 ghi thời kỳ cây con kết thúc ở 30–40 ngày sau gieo | Lưu đủ giá trị nếu dùng nhiều nguồn |
| M-04 | Thời lượng ra hoa → thu đợt 1 | 45–60 ngày (P-03) và 15–50 ngày (P-04) | Hệ quả của M-01 |
| M-05 | pH đất | 5,5–6,5 (OT-S1 tr. 18); 6–6,5 (OT-S1 tr. 27, OT-S3) | |
| M-06 | Lân bón lót P2O5 | 120–140 kg/ha (OT-S1); 90–120 kg (OT-S3) | Số liệu ruộng, không hợp với chậu; develop nên bỏ con số |
| M-07 | Khoảng cách trồng | (45–50) × 70 cm (OT-S1; OT-S3 mục chuẩn bị đất); 40 × 60 cm, 33.000 cây/ha (OT-S3 mục kỹ thuật trồng) | Số liệu ruộng |
| M-08 | Giá thể ươm | 20/40/40 (OT-16) và 20/40/30/10 (OT-17) | Công thức khác nhau |

## 6. Kết luận và checklist E1–E8

| # | Điều kiện | Kết quả | Mã mục |
|---|---|---|---|
| E1 | ≥ 1 cách trồng, trỏ tới giai đoạn bắt đầu hợp lệ | **Đạt**: gieo hạt ươm cây con rồi đem trồng; giai đoạn bắt đầu = gieo ươm cây con | OT-41, OT-42, OT-28 |
| E2 | Ánh sáng có `level` | **Đạt**: ớt ưa ánh sáng mạnh (tier 1), chỗ nắng nhất (tier 2) → hợp `full-sun`. `sunHours`: **không đủ chắc** (12–13 giờ là độ dài chiếu sáng, không phải giờ nắng trực tiếp) → đề xuất bỏ | OT-04, OT-05, OT-06 |
| E3 | Tưới có nguồn (`water.text`) | **Đạt** (chữ). Tần suất số cho cây trồng: **không có** ở tier 1 cho giai đoạn sau trồng; OT-S4 chỉ "hằng ngày khi nóng khô" (có điều kiện). Đề xuất vắng `water.frequency` (theo FR-14) | OT-08, OT-09, OT-12, OT-13 |
| E4 | ≥ 3 giai đoạn, mỗi giai đoạn có thời lượng có nguồn | **Đạt**: ít nhất 3 giai đoạn: gieo ươm 30–35 ngày (OT-28); từ trồng tới ra hoa 40–45 ngày (OT-34, P-06) hoặc tách hồi xanh 5–7 ngày (OT-32) + 33–40 ngày (P-02); ra hoa tới thu đợt đầu 45–60 ngày (P-03, mâu thuẫn P-04) | OT-28, OT-32, OT-34, OT-36, OT-37, P-02, P-03, P-06 |
| E5 | Mỗi giai đoạn có ≥ 1 bước `whatToDo` | **Đạt**: gieo ươm (OT-43…OT-49); hồi xanh/trồng (OT-50); sinh trưởng (OT-52, OT-53, OT-20); ra hoa – quả (OT-09, OT-20 lần 2–3, OT-22); thu hoạch (OT-55) | như cột trái |
| E6 | `harvestTime.daysToHarvest` có nguồn | **Đạt**: 90–100 ngày và 60–90 ngày sau trồng (mâu thuẫn, lưu cả hai). Lưu ý điểm gốc là **từ trồng cây con**, develop phải ghi rõ trong `text` | OT-36, OT-37 |
| E7 | Mọi nguồn thuộc whitelist | **Đạt**: vaas.vn, khuyennongvn.gov.vn, favri.org.vn (tier 1), rhs.org.uk (tier 2) | §2 |
| E8 | `overview` có nguồn | **Đạt** | OT-01, OT-02, OT-03 |

**Kết luận: ĐẠT.**

Lưu ý cho develop/review:
1. Toàn bộ nguồn tier 1 là bối cảnh **ruộng / vườn ươm / nhà màng**; không nguồn tier 1 nào về trồng chậu. Cần ghi vào "Ghi chú phát hành". Số liệu theo ha (phân, mật độ) không nên đưa vào nội dung cho người trồng chậu.
2. OT-S3 viết cho giống **High Fly F1**; OT-S1 là sổ tay chung cho ớt cay (có liệt kê nhiều giống); OT-S2 là quy trình ươm trong nhà màng.
3. `daysToHarvest` tính **từ trồng cây con**, không từ gieo. Không được cộng thêm tuổi cây con.
4. Mọi xác nhận đều qua WebFetch tóm tắt (không có văn bản đầy đủ trong `.cache`). Bước V nên hỏi đích danh lại các con số trang 16–17 của OT-S1.
