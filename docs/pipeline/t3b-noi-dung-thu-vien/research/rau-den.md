# Chứng cứ tra cứu - Rau dền

- Tên cây: Rau dền
- Slug: `rau-den`
- Ngày tra cứu: 2026-12-16 (bước R, T3b)
- Công cụ: WebSearch + WebFetch. WebFetch chỉ trả **bản tóm tắt** do mô hình phụ sinh ra. Không có văn bản trang đầy đủ: `curl` tới `khuyennong.danang.gov.vn` và `ask.ifas.ufl.edu` đều bị proxy của phiên chặn (HTTP 403 `connect_rejected`). Vì vậy **không có file nào trong `.cache/t3b-sources/`** cho cây này, và **mọi thông tin dưới đây chỉ được xác nhận qua WebFetch (tóm tắt)**. Các cụm trong ngoặc kép là cụm mà WebFetch trả về khi được yêu cầu trích nguyên văn; chưa đối chiếu được với văn bản gốc đầy đủ.

## 1. Truy vấn đã chạy

| # | Công cụ | Truy vấn | Giới hạn domain | Kết quả dùng được |
|---|---|---|---|---|
| Q1 | WebSearch | `kỹ thuật trồng rau dền` | 9 domain tier 1 (mae, khuyennongvn, khuyennong.danang, vaas, favri, vnua, hcmuaf, huaf, coa.ctu) | Bài Đà Nẵng (S1). Các kết quả khác là bài cây khác (củ dền, rau ngót, ngò rí, đậu tương...) |
| Q2 | WebSearch | `rau dền gieo hạt nảy mầm ngày thu hoạch khuyến nông` | như Q1 | Chỉ lại bài Đà Nẵng. Không có bài tier 1 nào khác về rau dền |
| Q3 | WebSearch | `"rau dền" kỹ thuật canh tác` | coa.ctu, hcmuaf, huaf, khuyennongvn | Không có bài kỹ thuật rau dền (chỉ tin mô hình, luận văn) |
| Q4 | WebSearch | `khuyennongvn rau dền kỹ thuật trồng chăm sóc` | khuyennongvn, favri, vnua, hcmuaf | Không có bài kỹ thuật rau dền |
| Q5 | WebSearch | `amaranth vegetable growing guide days to harvest germination` | 11 domain tier 2 | UF/IFAS HS1407 (S2), UF/IFAS Gardening Solutions (đã mở, không dùng) |
| Q6 | WebSearch | `amaranth leafy vegetable production guide transplant seedlings weeks harvest` | worldveg, ctahr, fao | Không có trang hướng dẫn trồng dền cụ thể (chỉ tài liệu chung) |

**Lý do dùng nguồn tier 2 (S2):** nguồn tier 1 duy nhất tìm được (S1) **không nói gì về mức ánh sáng** (chỉ khuyên phủ lưới đen khi nắng gắt ở giai đoạn gieo ươm), không có số ngày nảy mầm, không có khoảng thời gian giữa các lần thu hoạch. S2 được dùng để bổ sung các mục này. Các mục mà S1 đã có (tưới, thời gian thu hoạch, giai đoạn gieo ươm/trồng) thì ưu tiên S1.

## 2. Danh sách nguồn

| Mã | URL | Tổ chức | Tiêu đề | Ngày truy cập | Tier | Ngôn ngữ | Domain whitelist khớp | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| S1 | https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co | Trung tâm Khuyến nông thành phố Đà Nẵng (trang đăng) | Kỹ thuật trồng rau Dền theo hướng hữu cơ | 2026-12-16 | 1 | vi | `khuyennong.danang.gov.vn` (mục 20, người dùng đã duyệt) | Ngày đăng trên trang: 07/06/2019. Tác giả: Võ Thị Nhung. Dòng cuối bài ghi **nguồn tin: Trung tâm Khuyến nông Quảng Nam** (bài đăng lại). WebFetch báo trả **bản lưu đệm** (`retrieved_at: 2026-12-08 09:33 UTC (stored copy)`), không phải bản tải trực tiếp ngày 2026-12-16 |
| S2 | https://ask.ifas.ufl.edu/publication/HS1407/pdf | UF/IFAS (University of Florida, Institute of Food and Agricultural Sciences) | Production Guide of Vegetable Amaranth for Florida (HS1407), Yuheng Qiu và Guodong Liu | 2026-12-16 | 2 | en | `ifas.ufl.edu` (subdomain `ask.ifas.ufl.edu`) | Xuất bản 02/2021, sửa đổi 02/2024. Tài liệu PDF. WebFetch không ghi là bản lưu đệm |

Nguồn đã mở nhưng **không dùng**:
- https://gardeningsolutions.ifas.ufl.edu/plants/edibles/vegetables/amaranth/ (UF/IFAS Gardening Solutions, tier 2). Không dùng vì: thông tin thu hoạch (3 đến 6 tuần sau khi trồng) đã có ở tier 1, điểm gốc "after planting" không rõ là gieo hay trồng, không có thông tin ánh sáng/tưới. WebFetch trả bản lưu đệm ngày 2026-12-02.

Không có nguồn nào ngoài whitelist cần dùng.

## 3. Bảng mục thông tin

Cột "XN" = cách xác nhận: **T** = WebFetch tóm tắt; **T+Q** = WebFetch khi được hỏi đích danh và yêu cầu trích nguyên văn (vẫn là đầu ra của WebFetch, không phải văn bản đầy đủ).

| Mã | Loại thông tin | Nguồn | Vị trí trên trang | Diễn giải | Con số gốc + đơn vị gốc | Điểm gốc | Bối cảnh | XN |
|---|---|---|---|---|---|---|---|---|
| RD-01 | tổng quan | S1 | Đoạn mở đầu (trước mục 1) | Rau dền dễ trồng, trồng được quanh năm. Dền trắng và dền đỏ được gieo hạt, ươm rồi đem trồng | 25-30 ngày (gieo đến trồng), 25-30 ngày (trồng đến thu hoạch) | xem RD-08, RD-10 | Ruộng/luống | T |
| RD-02 | tổng quan / giống | S1 | Mục 2. Giống | Có các loại dền trắng (còn gọi dền xanh, dền lá liễu), dền đỏ (dền tía), và dền cơm hay gặp ở vườn nông thôn | không | - | - | T |
| RD-03 | thời vụ | S1 | Mục 1. Thời vụ trồng | Có thể trồng quanh năm, bài không nêu mùa vụ cụ thể | không | - | - | T |
| RD-04 | cách trồng (gieo ươm rồi cấy) | S1 | Mục 2. Giống | Gieo hạt ươm cây con, khi cây cao 10-15 cm thì nhổ cấy ra luống | cây cao 10-15 cm; khoảng cách trồng 15 x 15 cm hoặc 12 x 20 cm | - | Ruộng/luống | T+Q: "nhổ cấy cây cao 10 - 15cm" |
| RD-05 | cách trồng (gieo thẳng) | S1 | Mục 2. Giống và mục 7. Thu hoạch | Có thể gieo thẳng ngoài ruộng, không qua cấy | xem RD-11 | - | Ruộng | T |
| RD-06 | vật tư (hạt giống) | S1 | Mục 2. Giống | Lượng hạt giống cho một sào | 500-600 g/sào | - | Ruộng (đơn vị sào) | T |
| RD-07 | đất | S1 | Mục 3. Chuẩn bị đất | Trồng được trên nhiều loại đất nếu tưới tiêu tốt. Dọn sạch cỏ dại và tàn dư vụ trước. Lên luống, bón lót lúc lên luống | luống rộng 1,2-1,5 m, cao 15-20 cm | - | Ruộng/luống | T+Q: "miễn là phải tưới tiêu tốt" (WebFetch lưu ý trang nói "tưới tiêu", không nói rõ "thoát nước") |
| RD-08 | giai đoạn gieo ươm / thời lượng | S1 | Mục 2. Giống (và đoạn mở đầu) | Từ lúc gieo đến lúc nhổ cây con đem cấy mất khoảng 25-30 ngày | 25-30 ngày | **từ gieo** | Ruộng/luống, cách gieo ươm rồi cấy | T+Q: "Sau khi gieo khoảng 25 - 30 ngày thì nhổ cấy" |
| RD-09 | bước (giai đoạn gieo ươm) | S1 | Mục 5. Chăm sóc | Ở giai đoạn gieo ươm, nếu trời nắng gắt thì phủ lưới đen lên mặt luống | không | - | Luống | T+Q: "dùng lưới đen phủ trên mặt luống" |
| RD-10 | giai đoạn trồng đến thu hoạch / thời lượng | S1 | Mục 7. Thu hoạch (và đoạn mở đầu) | Sau khi cấy ra vườn khoảng 25-30 ngày thì thu hoạch | 25-30 ngày | **từ cấy (trồng)** | Ruộng/luống, cách gieo ươm rồi cấy | T: câu WebFetch trích "sau khi cấy ra vườn trồng từ 25 - 30 ngày thì tiến hành thu hoạch" |
| RD-11 | thu hoạch (gieo thẳng) | S1 | Mục 2. Giống và mục 7. Thu hoạch | Nếu gieo thẳng ngoài ruộng thì từ lúc gieo đến thu hoạch khoảng 25-30 ngày, khi cây còn non | 25-30 ngày; cây cao 10-15 cm | **từ gieo** | Ruộng, gieo thẳng | T: câu WebFetch trích "từ khi gieo đến thu hoạch là 25 - 30 ngày" |
| RD-12 | thu hoạch / bước | S1 | Mục 7. Thu hoạch | Thường nhổ cả cây khi thu hoạch, ít khi hái tỉa | không | - | Ruộng | T+Q: "Thường nhổ cả cây, ít khi hái tỉa." |
| RD-13 | tưới | S1 | Mục 5. Chăm sóc | Tưới mỗi ngày hai lần, vào sáng sớm và chiều mát | 2 lần/ngày | - | Ruộng/luống, không nói riêng giai đoạn nào | T+Q: "Tưới nước 2 lần/ngày vào lúc sáng sớm và chiều mát." |
| RD-14 | bước (chăm sóc) | S1 | Mục 5. Chăm sóc | Xới xáo, làm cỏ thường xuyên | không | - | Ruộng | T |
| RD-15 | phân | S1 | Mục 4. Phân bón | Chỉ dùng phân hữu cơ ủ hoai, phân vi sinh, khoáng tự nhiên (tro, vôi, bột đá). Không dùng phân tươi, phân ủ từ rác đô thị/sinh hoạt, phân hoá học. Khuyến khích chế phẩm sinh học (EM, Trichoderma) để ủ phân. Bón lót toàn bộ khi xới đất lên luống, trước khi gieo trồng | 400-600 kg/sào/1 lần bón (cùng câu ghi "cho 500 m2") | trước khi gieo trồng | Ruộng | T+Q: "Lượng phân bón khuyến cáo cho 500 m2: 400 – 600 kg/sào/1 lần bón" |
| RD-16 | lỗi thường gặp / sâu bệnh | S1 | Mục 6. Phòng trừ sâu bệnh | Đối tượng hại: sâu khoang, sâu xanh, sâu róm, tuyến trùng rễ, thối nhũn do nấm. Biện pháp: bắt sâu non, ngắt ổ trứng, phơi ải đất, luân canh với cây họ khác, trồng xen cây có mùi (bạc hà, hành, tỏi, gừng). Thuốc thảo mộc/sinh học chỉ dùng khi sâu bệnh bùng phát mà biện pháp thủ công không kiểm soát được | không | - | Ruộng | T |
| RD-17 | vật tư | S1 | Mục 4, mục 5 | Lưới đen (che nắng giai đoạn gieo ươm), phân hữu cơ ủ hoai, chế phẩm EM/Trichoderma | không | - | - | T |
| RD-18 | ánh sáng | S2 | Mục Growing Conditions | Rau dền ưa trồng nơi nắng đầy đủ, chịu được bóng râm một phần khi trời nóng. Không có số giờ nắng | không | - | Ruộng, luống cao, vườn (Florida) | T+Q: "prefers full-sun cultivation" |
| RD-19 | tưới (bằng chữ) | S2 | Mục Growing Conditions | Tưới đều, đặn để đất giữ ẩm vừa phải, tránh héo. Tưới quá nhiều có thể gây thối rễ. Không có tần suất dạng số | không | - | Ruộng/vườn | T+Q: "regularly and evenly irrigate the soil" (phần thối rễ chỉ qua T) |
| RD-20 | nảy mầm / thời lượng | S2 | Mục Propagation | Hạt nảy mầm khoảng một tuần sau khi gieo, nhiệt độ tối ưu 70-75 °F | khoảng 1 tuần; 70-75 °F | **từ gieo** ("after planting" hạt) | Gieo thẳng ngoài vườn/ruộng | T+Q: "germinate approximately one week after planting" |
| RD-21 | bước (gieo, tỉa) | S2 | Mục Propagation | Gieo hạt nông; trồng ở vườn thì gieo cách nhau khoảng 1 inch rồi tỉa dần còn cách nhau 6 inch khi cây lớn | sâu 1/8-1/4 inch; hạt cách 1 inch; tỉa còn 6 inch; hàng cách 12-18 inch (ruộng) | - | Vườn (garden) / ruộng (rows) | T+Q: "thin to 6 inches apart as the plant grows" |
| RD-22 | thu hoạch / thời lượng | S2 | Mục Harvest and Storage | Cây sẵn sàng thu hoạch khoảng 30 ngày sau khi gieo hạt | khoảng 30 ngày | **từ gieo** ("after planting the seeds") | Gieo thẳng, ruộng/vườn | T+Q: "ready for harvest approximately 30 days after planting the seeds" |
| RD-23 | thu hoạch (hái tỉa) / thời lượng | S2 | Mục Harvest and Storage | Nếu muốn thu nhiều lần: lần đầu chỉ hái một phần lá để cây ra lại, khoảng hai tuần sau thu tiếp | khoảng 2 tuần | **từ lần thu hoạch đầu** | Ruộng/vườn | T (WebFetch diễn giải vì câu dài; cụm "harvest again in the next two weeks" có ở lần tóm tắt đầu) |
| RD-24 | thu hoạch / lỗi thường gặp | S2 | Mục Harvest and Storage | Khi cây bắt đầu ra hoa thì lá ít đi và không còn thích hợp để thu hoạch. Một lần thu có thể nhổ cả cây | không | - | Ruộng/vườn | T |
| RD-25 | đất | S2 | Mục Growing Conditions | Đất cần thoát nước tốt và màu mỡ; pH chịu được 4,3-8,0, tối ưu 5,5-7,0 | pH 4,3-8,0; tối ưu 5,5-7,0 | - | Ruộng | T |

Mục **không dùng** dù có trên trang:
- S2, liều phân (khuyến nghị mượn từ xà lách): WebFetch báo câu bị lỗi định dạng, không rõ mức N theo từng nhóm. Không dùng.
- S2, kích thước luống cao (35 inch, cao 8/20 inch): bối cảnh sản xuất ruộng Florida, không cần.
- S2: không nêu tuổi cây con khi cấy (chỉ nói cấy ở giai đoạn sớm sau đợt sương giá cuối). Không có mốc cấy.
- S2: không nhắc tới chậu.

## 4. Phép tính suy ra

| # | Đầu vào | Công thức | Kết quả | Ghi chú |
|---|---|---|---|---|
| PT-1 | RD-21: 1 inch | 1 × 2,54 | 2,54 cm | Đổi đơn vị thuần tuý (quyết định 2) |
| PT-2 | RD-21: 6 inch | 6 × 2,54 | 15,24 cm | Đổi đơn vị thuần tuý |
| PT-3 | RD-21: 1/8-1/4 inch | 0,125 × 2,54; 0,25 × 2,54 | 0,3175-0,635 cm | Đổi đơn vị thuần tuý |
| PT-4 | RD-21: 12-18 inch | × 2,54 | 30,48-45,72 cm | Đổi đơn vị thuần tuý (bối cảnh ruộng) |
| PT-5 (**chờ duyệt**) | RD-20 (a1 = a2 = 1 tuần) và RD-22 (b1 = b2 = 30 ngày). Cùng nguồn S2, cùng điểm gốc "từ gieo hạt" | Cần đổi 1 tuần = 7 ngày trước; điều kiện b1 = 30 > a2 = 7; thời lượng = [b1 − a2, b2 − a1] = [30 − 7, 30 − 7] | [23, 23] ngày (thời lượng từ nảy mầm đến thu hoạch, gieo thẳng) | **Phép đổi 1 tuần = 7 ngày không có trong danh sách quyết định 2** (chỉ có tháng, inch, ft). Không được dùng PT-5 nếu người dùng/orchestrator chưa duyệt. Hai số đều là "khoảng" (approximately) |

Không có phép tính nào khác. Không cộng dồn, không lấy trung bình. Không trừ chéo giữa S1 và S2.

Đơn vị `week` có sẵn trong bảng T3a, nên RD-20 (1 tuần) và RD-23 (2 tuần) có thể lưu trực tiếp là `week`, không cần đổi.

Không đổi được: `sào`, `kg/sào`, `°F` (bảng T3a không có đơn vị diện tích; đổi °F sang °C là phép đổi không có trong quyết định 2). Các số này chỉ để trong file chứng cứ, không đề xuất đưa vào Measure.

## 5. Mâu thuẫn

| Đại lượng | Giá trị | Mã mục | Ghi chú |
|---|---|---|---|
| Thời gian từ gieo đến thu hoạch (gieo thẳng) | 25-30 ngày (S1) | RD-11 | Cùng điểm gốc "từ gieo". Nếu develop đưa cả hai vào cùng `harvestTime.daysToHarvest` thì phải lưu hai value (S4, FR-12) |
| | khoảng 30 ngày (S2) | RD-22 | |
| Kiểu thu hoạch | Thường nhổ cả cây, ít khi hái tỉa (S1) | RD-12 | Không hẳn mâu thuẫn: S2 nêu cả hai cách (nhổ cả cây, hoặc hái một phần lá để thu nhiều lần). Nếu viết thì tách câu, mỗi câu một nguồn |
| | Có thể nhổ cả cây hoặc hái một phần lá để thu nhiều lần (S2) | RD-23, RD-24 | |

Lưu ý: RD-10 (25-30 ngày **từ cấy**) **khác điểm gốc** với RD-11/RD-22 (từ gieo), nên không phải mâu thuẫn; không được gộp vào cùng một Measure mà không nói rõ cách trồng.

## 6. Kết luận đạt/loại (mục 5)

### Phương án giai đoạn có nguồn (gợi ý cho develop, develop quyết)

Phương án A (cách gieo ươm rồi cấy, chỉ dùng giá trị lấy trực tiếp, không phép tính):

| Giai đoạn | Thời lượng | Mã mục | Điểm gốc |
|---|---|---|---|
| 1. Gieo ươm cây con | 25-30 ngày | RD-08 (S1) | từ gieo đến nhổ cấy |
| 2. Trồng ra luống đến lứa thu đầu | 25-30 ngày | RD-10 (S1) | từ cấy đến thu hoạch |
| 3. Thu hoạch (hái tỉa, chờ cây ra lá lại) | khoảng 2 tuần | RD-23 (S2) | từ lần thu đầu đến lần thu sau |

Rủi ro của A cần review xem xét: giai đoạn 3 lấy từ S2 (bối cảnh gieo thẳng, Florida) ghép với giai đoạn 1-2 của S1. Không có phép tính chéo nguồn (mỗi thời lượng lấy trực tiếp từ một nguồn), nhưng S1 nói thường nhổ cả cây, ít khi hái tỉa (RD-12). Giai đoạn 3 chỉ đúng với người chọn hái tỉa.

Phương án B (gieo thẳng, chỉ S2): nảy mầm khoảng 1 tuần (RD-20) → sinh trưởng đến thu hoạch [23, 23] ngày (PT-5, **cần duyệt phép đổi tuần sang ngày**) → thu hoạch hái tỉa khoảng 2 tuần (RD-23).

Cách trồng "gieo thẳng" (RD-05, RD-11) có nguồn. Nếu develop chỉ dùng phương án A thì cách gieo thẳng phải trỏ tới một giai đoạn bắt đầu có nghĩa; giai đoạn "gieo ươm" của A không khớp hẳn với gieo thẳng. Develop có thể chỉ khai báo một cách trồng (gieo ươm rồi cấy) để tránh lệch nghĩa.

### Checklist E1-E8

| # | Điều kiện | Kết quả | Mã mục |
|---|---|---|---|
| E1 | ≥ 1 cách trồng, trỏ tới giai đoạn bắt đầu hợp lệ | **Đạt** | RD-04, RD-08 (gieo ươm rồi cấy, bắt đầu ở giai đoạn gieo ươm). Gieo thẳng: RD-05, RD-11 (xem lưu ý ở trên) |
| E2 | Ánh sáng có `level` | **Đạt** (tier 2) | RD-18 → `full-sun`. Không có `sunHours` (nguồn không có số). S1 không có thông tin ánh sáng (lý do dùng tier 2) |
| E3 | Khối tưới có nguồn | **Đạt** | RD-13 (2 lần/ngày, có thể dùng làm `water.frequency` 2 `times-per-day`), RD-19 (bằng chữ). Nếu dùng `water.frequency` thì theo FR-15 mọi giai đoạn phải có mẫu việc tưới lặp có nguồn; RD-13 không nói riêng giai đoạn nào, chỉ nói chung ở mục chăm sóc |
| E4 | ≥ 3 giai đoạn, mỗi giai đoạn có thời lượng có nguồn | **Đạt theo phương án A** (RD-08, RD-10, RD-23, lấy trực tiếp, không phép tính). Phương án B cần duyệt phép đổi 1 tuần = 7 ngày (PT-5). Chỉ dùng riêng S1 thì **chỉ có 2 giai đoạn** có thời lượng → không đủ |
| E5 | Mỗi giai đoạn có ≥ 1 bước có `whatToDo` | **Đạt** | Gieo ươm: RD-04, RD-09, RD-21. Trồng/sinh trưởng: RD-04 (cấy, khoảng cách), RD-13, RD-14, RD-16. Thu hoạch: RD-12, RD-23, RD-24 |
| E6 | `harvestTime.daysToHarvest` có nguồn | **Đạt** | RD-11 (25-30 ngày từ gieo, gieo thẳng, S1), RD-10 (25-30 ngày từ cấy, S1), RD-22 (khoảng 30 ngày từ gieo, S2). Điểm gốc phải ghi rõ trong văn bản |
| E7 | Mọi nguồn thuộc 20 domain whitelist | **Đạt** | S1 `khuyennong.danang.gov.vn` (mục 20, cần develop thêm vào whitelist theo FR-6), S2 `ifas.ufl.edu` |
| E8 | Tổng quan có nguồn | **Đạt** | RD-01, RD-02, RD-03 |

Khối tuỳ chọn có nguồn: đất (RD-07, RD-25), phân (RD-15, chỉ dùng bằng chữ; con số kg/sào không có đơn vị trong bảng T3a và câu "cho 500 m2" mâu thuẫn với đơn vị sào), vật tư (RD-06, RD-17), lỗi thường gặp (RD-16, RD-19 phần tưới quá nhiều, RD-24).

### Kết luận: **ĐẠT** (theo phương án A)

Điều kiện kèm theo:
1. E4 chỉ đạt khi ghép thời lượng giai đoạn thu hoạch hái tỉa (RD-23, S2 tier 2) với hai giai đoạn của S1. Review cần chấp nhận cách ghép này (không có phép tính chéo nguồn). Nếu không chấp nhận, thì chỉ còn phương án B, cần người dùng duyệt phép đổi 1 tuần = 7 ngày; nếu cả hai không được chấp nhận thì **loại** vì thiếu E4.
2. Mọi thông tin chỉ xác nhận qua WebFetch tóm tắt. S1 là bản lưu đệm ngày 2026-12-08 do công cụ trả về. Bước V nên mở lại S1 khi host truy cập được.
3. Mọi số liệu S1 là bối cảnh ruộng/luống (đơn vị sào), không phải chậu. S2 là sản xuất ngoài ruộng/vườn ở Florida, không nhắc chậu. Cần ghi trong "Ghi chú phát hành".
4. S1 là bài đăng lại, nguồn tin gốc là Trung tâm Khuyến nông Quảng Nam (đơn vị không nằm trong whitelist; trang dùng là trang của domain whitelist `khuyennong.danang.gov.vn`). Orchestrator nên báo người dùng điểm này.
