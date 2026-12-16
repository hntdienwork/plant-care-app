# Báo cáo nguồn nội dung thư viện cây

Trạng thái: **bản beta, 3 cây** (rau dền, húng quế, ớt). Cập nhật ngày 2026-12-16 (task T3b).

Thư viện hiện chỉ có 3 cây, ít hơn ngưỡng 6 cây của kế hoạch gốc. Người dùng đã đồng ý phát hành dạng bản beta (mục 13 phân tích T3b, quyết định 1). Báo cáo này đang **chờ người dùng xác nhận** (xem `docs/pipeline/t3b-noi-dung-thu-vien/05-xac-nhan-nguoi-dung.md`).

Mọi thông tin trong dữ liệu cây được viết lại bằng lời của mình từ các nguồn dưới đây. Không có trích dẫn trực tiếp, không có ảnh lấy từ trang nguồn. Chứng cứ tra cứu chi tiết (vị trí trên trang, con số gốc, điểm gốc) ở `docs/pipeline/t3b-noi-dung-thu-vien/research/`. Bảng truy vết từng khối và từng con số ở `docs/pipeline/t3b-noi-dung-thu-vien/02-develop-log.md`.

## 1. Nguồn theo cây

Đường dẫn khối viết giống thông báo của validate (vd `stages[gieo-uom].steps[0]`, chỉ số bước bắt đầu từ 0).

### Rau dền (`rau-den`)

#### `kndn-rau-den`

- URL: https://khuyennong.danang.gov.vn/chi-tiet-tin/group/3/nid/1488/ky-thuat-trong-rau-den-theo-huong-huu-co
- Tổ chức: Trung tâm Khuyến nông thành phố Đà Nẵng
- Tiêu đề: Kỹ thuật trồng rau Dền theo hướng hữu cơ
- Ngày truy cập: 2026-12-16
- Tier: 1
- Ghi chú: Bài đăng lại. Dòng cuối bài ghi nguồn tin là Trung tâm Khuyến nông Quảng Nam (đơn vị này không nằm trong whitelist). Trang dùng thuộc domain đã duyệt khuyennong.danang.gov.vn. Ngày đăng trên trang 07/06/2019. Công cụ tra cứu trả về bản lưu đệm ngày 2026-12-08.
- Khối dùng nguồn:
  - `overview`
  - `water`
  - `soil`
  - `fertilizer`
  - `harvestTime`
  - `supplies`
  - `plantingMethods[gieo-uom-roi-cay]`
  - `stages[gieo-uom]`
  - `stages[gieo-uom].steps[1]`
  - `stages[gieo-uom].steps[2]`
  - `stages[cay-den-lua-dau]`
  - `stages[cay-den-lua-dau].commonMistakes`
  - `stages[cay-den-lua-dau].steps[0]`
  - `stages[cay-den-lua-dau].steps[1]`
  - `stages[cay-den-lua-dau].steps[2]`
  - `stages[thu-hoach-hai-tia].steps[1]`

#### `ufifas-hs1407-rau-den`

- URL: https://ask.ifas.ufl.edu/publication/HS1407/pdf
- Tổ chức: UF/IFAS (University of Florida, Institute of Food and Agricultural Sciences)
- Tiêu đề: Production Guide of Vegetable Amaranth for Florida (HS1407)
- Ngày truy cập: 2026-12-16
- Tier: 2
- Lý do dùng tier 2: Nguồn tier 1 duy nhất tìm được cho rau dền (bài của Trung tâm Khuyến nông Đà Nẵng) không nói về mức ánh sáng, không có số ngày nảy mầm và không có khoảng cách giữa các lứa hái tỉa. Các truy vấn tier 1 khác không ra bài kỹ thuật rau dền.
- Khối dùng nguồn:
  - `light`
  - `water`
  - `soil`
  - `stages[gieo-uom].steps[0]`
  - `stages[thu-hoach-hai-tia]`
  - `stages[thu-hoach-hai-tia].commonMistakes`
  - `stages[thu-hoach-hai-tia].steps[0]`

### Húng quế (`hung-que`)

#### `hcmuaf-hung-que`

- URL: https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html
- Tổ chức: Trường Đại học Nông Lâm Thành phố Hồ Chí Minh
- Tiêu đề: Cây Húng quế
- Ngày truy cập: 2026-12-16
- Tier: 1
- Ghi chú: Ngày đăng sớm: 28/01/2010. Bài đăng lại từ sách của Nhà Xuất Bản Nông Nghiệp.
- Khối dùng nguồn:
  - `overview`
  - `soil`
  - `harvestTime`
  - `supplies`
  - `plantingMethods[gieo-uom-roi-trong]`
  - `stages[uom-cay-con]`
  - `stages[uom-cay-con].steps[0]`
  - `stages[uom-cay-con].steps[1]`
  - `stages[trong-den-lua-dau]`
  - `stages[thu-hoach-nhieu-dot]`
  - `stages[thu-hoach-nhieu-dot].steps[1]`

#### `umn-hung-que`

- URL: https://extension.umn.edu/vegetables/growing-basil
- Tổ chức: University of Minnesota Extension
- Tiêu đề: Growing basil in home gardens
- Ngày truy cập: 2026-12-16
- Tier: 2
- Lý do dùng tier 2: Nguồn tier 1 chính (bài Cây Húng quế của ĐH Nông Lâm TP.HCM) không nói về ánh sáng, không hướng dẫn tưới sau khi trồng, không nói về trồng chậu và ngắt hoa. Không tìm thấy bài tier 1 nào khác về húng quế trên các domain tier 1.
- Khối dùng nguồn:
  - `light`
  - `water`
  - `fertilizer`
  - `supplies`
  - `stages[trong-den-lua-dau].steps[2]`
  - `stages[thu-hoach-nhieu-dot].steps[0]`

#### `rhs-hung-que`

- URL: https://www.rhs.org.uk/herbs/basil/grow-your-own
- Tổ chức: Royal Horticultural Society (RHS)
- Tiêu đề: How to grow Basil
- Ngày truy cập: 2026-12-16
- Tier: 2
- Lý do dùng tier 2: Như trên: nguồn tier 1 không có thông tin về ánh sáng, tưới cho chậu, cỡ chậu, ngắt hoa, bón phân cho cây chậu và bệnh chết rạp cây con.
- Khối dùng nguồn:
  - `light`
  - `water`
  - `fertilizer`
  - `supplies`
  - `stages[uom-cay-con].commonMistakes`
  - `stages[trong-den-lua-dau].commonMistakes`
  - `stages[trong-den-lua-dau].steps[0]`
  - `stages[trong-den-lua-dau].steps[2]`

#### `psu-hung-que`

- URL: https://extension.psu.edu/basil-a-summer-favorite
- Tổ chức: Penn State Extension
- Tiêu đề: Basil, A Summer Favorite
- Ngày truy cập: 2026-12-16
- Tier: 2
- Lý do dùng tier 2: Như trên: nguồn tier 1 không nói về ngắt ngọn.
- Khối dùng nguồn:
  - `stages[trong-den-lua-dau].steps[1]`

### Ớt (`ot`)

#### `vaas-so-tay-ot-cay`

- URL: https://vaas.vn/sites/default/files/library/attachments/S%E1%BB%95%20tay%20H%C6%B0%E1%BB%9Bng%20d%E1%BA%ABn%20k%E1%BB%B9%20thu%E1%BA%ADt%20tr%E1%BB%93ng%20%E1%BB%9Bt%20cay.pdf
- Tổ chức: Viện Khoa học Nông nghiệp Việt Nam (VAAS)
- Tiêu đề: Sổ tay hướng dẫn kỹ thuật trồng ớt cay
- Ngày truy cập: 2026-12-16
- Tier: 1
- Ghi chú: Tài liệu PDF, NXB Nông nghiệp, 2022.
- Khối dùng nguồn:
  - `overview`
  - `light`
  - `water`
  - `soil`
  - `fertilizer`
  - `harvestTime`
  - `supplies`
  - `plantingMethods[gieo-uom-roi-trong]`
  - `stages[gieo-uom]`
  - `stages[gieo-uom].commonMistakes`
  - `stages[gieo-uom].steps[2]`
  - `stages[gieo-uom].steps[3]`
  - `stages[trong-hoi-xanh]`
  - `stages[trong-hoi-xanh].steps[0]`
  - `stages[trong-hoi-xanh].steps[1]`
  - `stages[phat-trien-den-ra-hoa]`
  - `stages[phat-trien-den-ra-hoa].steps[0]`
  - `stages[phat-trien-den-ra-hoa].steps[1]`
  - `stages[phat-trien-den-ra-hoa].steps[2]`
  - `stages[ra-hoa-den-lua-dau]`
  - `stages[ra-hoa-den-lua-dau].commonMistakes`
  - `stages[ra-hoa-den-lua-dau].steps[0]`
  - `stages[ra-hoa-den-lua-dau].steps[1]`
  - `stages[ra-hoa-den-lua-dau].steps[2]`

#### `knqg-gieo-uom-ot-cay`

- URL: https://khuyennongvn.gov.vn/khoa-hoc-cong-nghe/khcn-trong-nuoc/quy-trinh-ky-thuat-gieo-uom-cay-ot-cay-va-ca-tim-trong-nha-mang-18971.html
- Tổ chức: Trung tâm Khuyến nông Quốc gia
- Tiêu đề: Quy trình kỹ thuật gieo ươm cây ớt cay và cà tím trong nhà màng
- Ngày truy cập: 2026-12-16
- Tier: 1
- Ghi chú: Ngày đăng 22/07/2019. Công cụ tra cứu trả về bản lưu đệm.
- Khối dùng nguồn:
  - `stages[gieo-uom]`
  - `stages[gieo-uom].steps[0]`
  - `stages[gieo-uom].steps[1]`
  - `stages[gieo-uom].steps[4]`

#### `favri-ot-high-fly`

- URL: https://kopia.favri.org.vn/index.php/9-quy-trinh-k-thu-t/1-quy-trinh-san-xuat-ot-highfly-an-toan-theo-vietgap
- Tổ chức: Viện Nghiên cứu Rau quả (FAVRI)
- Tiêu đề: Quy trình sản xuất ớt High Fly an toàn theo VietGAP
- Ngày truy cập: 2026-12-16
- Tier: 1
- Ghi chú: Quy trình cho giống ớt lai High Fly, ban hành năm 2020.
- Khối dùng nguồn:
  - `supplies`
  - `plantingMethods[gieo-uom-roi-trong]`
  - `stages[gieo-uom]`
  - `stages[gieo-uom].steps[2]`
  - `stages[trong-hoi-xanh].steps[1]`
  - `stages[phat-trien-den-ra-hoa].steps[1]`
  - `stages[phat-trien-den-ra-hoa].steps[2]`
  - `stages[phat-trien-den-ra-hoa].steps[3]`
  - `stages[ra-hoa-den-lua-dau].steps[0]`
  - `stages[ra-hoa-den-lua-dau].steps[2]`

#### `rhs-ot`

- URL: https://www.rhs.org.uk/vegetables/chilli-pepper/grow-your-own
- Tổ chức: Royal Horticultural Society (RHS)
- Tiêu đề: How to grow chilli peppers
- Ngày truy cập: 2026-12-16
- Tier: 2
- Lý do dùng tier 2: Ba nguồn tier 1 về ớt đều viết cho ruộng, vườn ươm hoặc nhà màng. Không nguồn tier 1 nào nói về trồng ớt trong chậu, nên RHS chỉ được dùng để bổ sung bối cảnh chậu (cỡ chậu, tưới chậu, chỗ đặt nhiều nắng, bón phân lỏng).
- Khối dùng nguồn:
  - `light`
  - `water`
  - `fertilizer`
  - `supplies`
  - `stages[trong-hoi-xanh].steps[2]`
  - `stages[ra-hoa-den-lua-dau].steps[1]`

## 2. Mâu thuẫn đã ghi nhận

Mâu thuẫn giữa các nguồn được lưu đủ các giá trị, mỗi giá trị kèm nguồn của nó. App không chọn thay.

| Cây  | Khối               | Trường     | Các giá trị và nguồn                                                                                                                            |
| ---- | ------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `ot` | `stages[gieo-uom]` | `duration` | 30 đến 35 ngày từ lúc gieo (`vaas-so-tay-ot-cay`, `favri-ot-high-fly`); 32 đến 35 ngày từ lúc gieo (`knqg-gieo-uom-ot-cay`, ươm trong nhà màng) |

Khác biệt trong **cùng một nguồn** (không phải mâu thuẫn giữa các nguồn, nên không lưu thành hai giá trị của cùng một Measure vì validate cấm một nguồn nói hai giá trị cho một đại lượng, mã `MEASURE_SOURCE_REPEATED`):

- Ớt, `harvestTime`: sổ tay VAAS (`vaas-so-tay-ot-cay`) ghi hai mốc thu lứa quả đầu, đều tính từ lúc trồng. Bảng các thời kỳ sinh trưởng (tr. 16) ghi 90 đến 100 ngày. Phần nói về nhiệt độ (tr. 17) ghi 60 đến 90 ngày nếu nhiệt độ thích hợp và chăm sóc tốt. Dữ liệu lưu cả hai: 90 đến 100 ngày ở `daysToHarvest`, 60 đến 90 ngày ở `figures[0]` của cùng khối, có ghi điều kiện. Văn bản của khối nêu cả hai.

Ghi nhận thêm (không thành mâu thuẫn trong dữ liệu vì chỉ dùng một nguồn):

- Húng quế, thời gian ươm cây con: bài ĐH Nông Lâm TP.HCM ghi 15 đến 20 ngày từ lúc gieo (luống ươm, Việt Nam). University of Minnesota Extension ghi gieo trong nhà khoảng 6 đến 8 tuần trước khi đem trồng ra ngoài (vùng khí hậu lạnh). Dữ liệu chỉ dùng 15 đến 20 ngày của nguồn tier 1 Việt Nam.
- Ớt, thời gian nảy mầm: sổ tay VAAS ghi thời kỳ nảy mầm 8 đến 10 ngày sau gieo, và ghi 5 đến 6 ngày khi gieo khay xếp chồng. Dữ liệu không dùng các mốc này.

## 3. Các khối/trường bị bỏ vì thiếu nguồn

**Rau dền (`rau-den`)**

- `water.frequency`: vắng. Con số 2 lần mỗi ngày của bài Đà Nẵng là cho ruộng rau, không nói riêng cho chậu hay cho từng giai đoạn. Con số được giữ ở `water.figures` và ở bước tưới để người đọc biết, nhưng app không tạo lịch tưới tự động.
- `light.sunHours`: vắng. Nguồn chỉ nói ưa nắng đầy đủ, không có số giờ nắng.
- `fertilizer`: chỉ có phần chữ. Lượng phân của bài Đà Nẵng ghi theo sào và m², đơn vị không rõ ràng và không có trong bảng đơn vị của app.
- Cách trồng gieo thẳng: không khai báo. Nguồn có nhắc gieo thẳng nhưng các giai đoạn có thời lượng chỉ khớp với cách gieo ươm rồi cấy.
- Khoảng cách cấy (15 x 15 cm hoặc 12 x 20 cm) và lượng hạt giống: bỏ, vì là số liệu ruộng.

**Húng quế (`hung-que`)**

- `water.frequency`: vắng. **Không dùng con số tưới 7 đến 10 ngày của University of Minnesota Extension** vì nguồn chỉ áp dụng con số này cho cây trồng luống ngoài vườn, còn với chậu thì chỉ nói tưới thường xuyên hơn, không có số (FR-13). Cũng không dùng câu tưới ít nhất mỗi tuần một lần của University of Illinois Extension vì trang không nói con số này áp dụng cho chậu. App không tạo lịch tưới tự động cho húng quế.
- Đất: không có độ pH (6,0 đến 7,5 của University of Minnesota Extension) vì bảng đơn vị của app chưa có đơn vị pH.
- Thời gian thu hoạch 30 đến 35 ngày sau trồng của CTAHR (giống UH Sweet Basil, Hawai'i, 1998) và mốc 6 tuần sau trồng của University of Maryland Extension (điểm gốc không rõ) không dùng.
- Cách trồng gieo thẳng: không khai báo, vì nguồn tier 1 không cho mốc thời gian riêng cho gieo thẳng.

**Ớt (`ot`)**

- `water.frequency`: vắng. Nguồn tier 1 không có tần suất tưới dạng số cho cây đã trồng. RHS chỉ nói trời nóng khô có thể phải tưới hằng ngày (có điều kiện). App không tạo lịch tưới tự động cho ớt.
- `light.sunHours`: vắng. Sổ tay VAAS ghi ớt cần 12 đến 13 giờ chiếu sáng mỗi ngày, nhưng đó là độ dài ngày, không phải số giờ nắng trực tiếp.
- Đất: không có độ pH (sổ tay ghi hai khoảng khác nhau, và app chưa có đơn vị pH).
- Phân: không đưa lượng phân theo ha. Không dùng con số 12 đến 17 ngày sau trồng cho lần bón thúc đầu vì con số này do công cụ tra cứu tự cộng, không có trên trang.
- Giai đoạn thu hoạch riêng: không có. Nguồn chỉ ghi thời kỳ thu quả từ đợt 2 tới đợt cuối là 110 đến 180 ngày sau trồng và thu liên tục trên 1 tháng, không ra được thời lượng chắc chắn.
- Độ chín khi hái (khoảng 70%): bỏ con số vì app chưa có đơn vị phần trăm. Bước hái quả chỉ ghi hái quả chín, hái cả cuống.
- Thời gian ngâm và xử lý hạt (tính bằng giờ, phút): bỏ con số vì app chưa có đơn vị giờ, phút cho thời lượng.

## 4. Ghi chú phát hành

- **Bối cảnh nguồn khác ban công.** Mọi nguồn tier 1 của cả ba cây viết cho ruộng, luống, vườn ươm hoặc nhà màng, không phải chậu ở ban công. Các nguồn tier 2 (UF/IFAS, University of Minnesota Extension, RHS, Penn State Extension) viết cho vườn nhà hoặc sản xuất ở Mỹ và Anh. Chỉ RHS và University of Minnesota Extension có phần riêng cho chậu. Người dùng nên coi các mốc thời gian là tham khảo.
- **Rau dền: ghép nguồn.** Hai giai đoạn đầu (gieo ươm 25 đến 30 ngày, cấy đến lứa thu đầu 25 đến 30 ngày) lấy từ bài Đà Nẵng. Giai đoạn hái tỉa (khoảng 2 tuần) lấy từ UF/IFAS, viết cho gieo thẳng ở Florida. Bài Đà Nẵng nói thường nhổ cả cây khi thu, ít khi hái tỉa, nên giai đoạn hái tỉa chỉ đúng với người chọn hái tỉa. Bước gieo hạt (gieo nông, nảy mầm sau khoảng 1 tuần) cũng lấy từ UF/IFAS.
- **Giai đoạn thu hoạch của rau dền và húng quế là chu kỳ lặp.** Thời lượng của giai đoạn `thu-hoach-hai-tia` (rau dền, khoảng 2 tuần) và `thu-hoach-nhieu-dot` (húng quế, 10 đến 15 ngày) là **khoảng cách giữa hai lứa thu liên tiếp**, không phải tổng thời gian của cả mùa thu hoạch. Mô tả giai đoạn đã ghi rõ điều này. Cách hiểu này đang **chờ người dùng xác nhận**. Nếu người dùng không chấp nhận thì hai cây này chỉ còn 2 giai đoạn có thời lượng, không đủ điều kiện phát hành, và sẽ bị gỡ (khi đó bản beta chỉ còn 1 cây là ớt).
- **Thời gian thu hoạch tính từ lúc trồng cây con.** Với cả ba cây, `harvestTime.daysToHarvest` tính từ lúc cấy/trồng cây con, chưa gồm thời gian ươm. App không cộng thời gian ươm vào.
- **Phép đổi đơn vị:** húng quế, trồng đến thu lần đầu khoảng 1 tháng, đổi thành 30 ngày (1 tháng = 30 ngày). Không có phép đổi nào khác trong dữ liệu. Các số theo tuần được lưu trực tiếp bằng đơn vị tuần.
- **Phép trừ mốc (ớt):** từ sổ tay VAAS, bảng các thời kỳ sinh trưởng, các mốc đều tính từ lúc trồng. Hồi xanh 5 đến 7 ngày, ra hoa 40 đến 45 ngày, thu quả đợt đầu 90 đến 100 ngày. Thời lượng giai đoạn phát triển thân lá: [40 − 7, 45 − 5] = 33 đến 40 ngày. Thời lượng giai đoạn ra hoa đến lứa thu đầu: [90 − 45, 100 − 40] = 45 đến 60 ngày. Cả hai phép thoả điều kiện cùng nguồn, cùng điểm gốc, b1 > a2.
- **Ớt: các giống khác nhau.** Quy trình FAVRI viết cho giống ớt lai High Fly. Sổ tay VAAS là tài liệu chung cho ớt cay. Bài của Trung tâm Khuyến nông Quốc gia là quy trình ươm cây giống trong nhà màng.
- **Chứng cứ chỉ qua bản tóm tắt.** Ở bước tra cứu, mọi thông tin chỉ được xác nhận qua công cụ đọc trang trả bản tóm tắt (có hỏi đích danh từng con số). Không tải được văn bản trang đầy đủ. Một số trang là bản lưu đệm của công cụ. Bước kiểm chứng nguồn (`03b-kiem-chung-nguon.md`) sẽ mở lại các trang.
- **Không có lịch chăm sóc tự động.** Cả ba cây chưa có mẫu việc chăm sóc (`tasks` rỗng), nên chưa có việc nào được tạo tự động khi người dùng thêm cây.

## 5. Cây bị loại / chưa phát hành trong bản beta

Không cây nào trong 3 cây rau dền, húng quế, ớt bị loại ở bước tra cứu ngày 2026-12-16.

9 cây dưới đây: **Kết quả đợt tra cứu ngày 2026-12-10; file chứng cứ của đợt đó không còn; không tra cứu lại trong bản beta.**

| Cây                                                             | Lý do (thiếu điều kiện bắt buộc nào)                                                                                                                                                                                              |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cà chua bi                                                      | Đã xác nhận điều kiện, không đạt: bài VAAS có thời lượng giai đoạn viết về giống cà chua F1 Red Crown 250, không phải cà chua bi (thiếu E4 cho đúng cây). Phương án đổi thành Cà chua (trồng chậu) đang chờ người dùng quyết định |
| Xà lách                                                         | Đã xác nhận điều kiện, không đạt: mốc rau non 25 đến 40 ngày không rõ tính từ gieo hay từ trồng (thiếu E4). Phương án ghép mốc từ trang Đà Nẵng trộn mô hình ruộng với chậu, chưa được duyệt                                      |
| Rau muống, cải ngọt, hành lá, mồng tơi, bạc hà, tía tô, rau răm | Thiếu ≥ 3 giai đoạn có thời lượng có nguồn (E4). Một số cây trong nhóm này còn thiếu nguồn về ánh sáng (E2), bản bàn giao không ghi rõ là cây nào                                                                                 |

## 6. Bộ tiêu chí tính độ khó

**Ngưỡng chờ người dùng duyệt.** Đây là cách phân loại của app, không phải kiến thức trồng cây.

- Gọi H là số ngày lớn nhất của thời gian thu hoạch (`harvestTime.daysToHarvest`, lấy max của mọi giá trị, đổi tuần sang ngày).
- H ≤ 60 ngày: độ khó 1. 61 ≤ H ≤ 120: độ khó 2. H > 120: độ khó 3.
- Hàm tính: `computeDifficulty` trong `tools/content/beta-checks.ts`. Test K11 tính lại và so với giá trị trong file cây.
- Lưu ý: H tính từ lúc trồng cây con, không gồm thời gian ươm.

| Cây                   | H                                    | Độ khó |
| --------------------- | ------------------------------------ | ------ |
| Rau dền (`rau-den`)   | 30 ngày (tính từ lúc trồng cây con)  | 1      |
| Húng quế (`hung-que`) | 30 ngày (tính từ lúc trồng cây con)  | 1      |
| Ớt (`ot`)             | 100 ngày (tính từ lúc trồng cây con) | 2      |

## 7. Domain đã thêm vào whitelist

- `khuyennong.danang.gov.vn`: Trung tâm Khuyến nông thành phố Đà Nẵng, tier 1. Người dùng đã duyệt thêm domain này trong T3b. Bằng chứng: trang Cơ cấu tổ chức https://khuyennong.danang.gov.vn/gioi-thieu/co-cau-to-chuc, xác minh ngày 2026-12-16 (`research/whitelist-khuyennong-danang.md`). Whitelist hiện có 20 mục.

## 8. Các quyết định nới quy tắc đang áp dụng

1. Bản beta: chỉ 3 cây rau dền, húng quế, ớt. Ngưỡng tối thiểu hạ còn 1 cây.
2. Cho đổi đơn vị thuần tuý: 1 tháng = 30 ngày, 1 inch = 2,54 cm, 1 ft = 30,48 cm. Orchestrator coi 1 tuần = 7 ngày cũng là đổi đơn vị thuần tuý (dữ liệu hiện không cần dùng phép này).
3. Bước hướng dẫn được thiếu phần vì sao và dấu hiệu làm đúng. Chỉ điền khi có nguồn.
4. Tần suất tưới chỉ bằng chữ được phép. `water.frequency` tuỳ chọn.
5. Cho trừ mốc dạng khoảng để ra thời lượng giai đoạn: [b1 − a2, b2 − a1], chỉ khi b1 > a2, cùng nguồn, cùng điểm gốc.
6. Viết lại hoàn toàn, không trích dẫn trực tiếp trong nội dung cây.
7. Không nới: mỗi cây ≥ 3 giai đoạn có thời lượng có nguồn; mọi nguồn trong whitelist; không dùng kiến thức sẵn có.
8. Whitelist thêm `khuyennong.danang.gov.vn`.
9. Húng quế bỏ con số tưới 7 đến 10 ngày của University of Minnesota Extension. Mâu thuẫn giữa nguồn lưu nhiều giá trị.
10. 9 cây còn lại vào mục cây chưa phát hành, lý do lấy từ đợt tra cứu 2026-12-10, không tra cứu lại.

## 9. Lưu ý về tần suất tưới tuỳ chọn

Cả ba cây trong bản beta **không có `water.frequency`** (không có số lần tưới dùng được cho chậu). Với cây không có số lần tưới, **app không tạo lịch tưới tự động**. Khối tưới chỉ hiển thị hướng dẫn bằng chữ. Người dùng có thể tự thêm việc tưới theo kinh nghiệm của mình.
