# Chứng cứ tra cứu - Húng quế

- Tên cây: Húng quế (basil, *Ocimum basilicum*)
- Slug: `hung-que`
- Ngày tra cứu: 2026-12-16 (bước R, T3b)
- Công cụ: WebSearch + WebFetch. WebFetch chỉ trả **bản tóm tắt** do mô hình phụ sinh ra. Không có văn bản trang đầy đủ: `curl` tới `rttc.hcmuaf.edu.vn`, `khuyennongvn.gov.vn`, `extension.umn.edu`, `extension.umd.edu`, `www.rhs.org.uk`, `www3.ctahr.hawaii.edu` đều bị proxy của phiên chặn (HTTP 403 `connect_rejected`). Vì vậy **không có file nào trong `.cache/t3b-sources/`** cho cây này, và **mọi thông tin dưới đây chỉ được xác nhận qua WebFetch (tóm tắt)**. Các cụm trong ngoặc kép là cụm mà WebFetch trả về khi được yêu cầu trích nguyên văn; chưa đối chiếu được với văn bản gốc đầy đủ.

## 1. Truy vấn đã chạy

| # | Công cụ | Truy vấn | Giới hạn domain | Kết quả dùng được |
|---|---|---|---|---|
| Q1 | WebSearch | `kỹ thuật trồng húng quế` | 9 domain tier 1 (khuyennongvn, khuyennong.danang, vaas, favri, vnua, hcmuaf, huaf, coa.ctu, mae) | Bài "Cây Húng quế" của ĐH Nông Lâm TP.HCM (S1). Các kết quả khác là bài cây khác (mít, tiêu, điều...) |
| Q2 | WebSearch | `húng quế trồng chậu thu hoạch ngày sau gieo` | như Q1 | Lại S1. Còn lại là tài liệu VAAS/FAVRI về cây khác (dưa hấu, đậu tương, khoai tây, xà lách...) |
| Q3 | WebSearch | `húng quế kỹ thuật trồng chăm sóc` | khuyennongvn, khuyennong.danang, coa.ctu, vnua, huaf | Không có bài kỹ thuật húng quế (kết quả là cây quế, quất, ươi...) |
| Q4 | WebSearch | `"húng quế" trồng rau gia vị khuyến nông` | 8 domain tier 1 | Bài mô hình rau gia vị Nghệ An (S2). Bài Đà Nẵng "Hướng dẫn các bước làm vườn rau sạch tại nhà" xuất hiện ở Q5 |
| Q5 | WebSearch | `rau húng quế ánh sáng tưới nước` | khuyennongvn, khuyennong.danang, coa.ctu, hcmuaf, vnua, huaf | Lại S1. Bài Đà Nẵng về vườn rau tại nhà (đã mở, không nhắc húng quế, không dùng) |
| Q6 | WebSearch | `húng quế Ocimum basilicum trồng` | coa.ctu, vnua, huaf, khuyennong.danang, khuyennongvn, favri | Không có bài kỹ thuật mới (lại S2, bài cây hương nhu, quế Trà Leng...) |
| Q7 | WebSearch (extended) | `rau thơm húng quế quy trình kỹ thuật thời gian thu hoạch` | khuyennongvn, khuyennong.danang, vaas, favri, mae | Không có bài kỹ thuật húng quế mới |
| Q8 | WebSearch | `"húng quế" khuyennong.danang.gov.vn` | khuyennong.danang | Không có bài về húng quế |
| Q9 | WebSearch | `húng quế rau thơm canh tác` | coa.ctu, hcmuaf, huaf, vnua | Lại S1 (và bản trùng ở `en.hcmuaf.edu.vn`); còn lại là bài thuốc, tạp chí nghiên cứu, không phải hướng dẫn trồng |
| Q10 | WebSearch | `growing basil containers sun hours harvest days` | 11 domain tier 2 | UMN (S3), UMD (S6), Illinois (S7, S9), PSU (S10), UF/IFAS Pasco (S8), Illinois start-herb-seeds (mở, không dùng) |
| Q11 | WebSearch | `basil Ocimum basilicum days to harvest from seed germination transplant` | edis.ifas.ufl.edu, ctahr, agrilifeextension, oregonstate, worldveg, fao, rhs | RHS (S5), CTAHR NPH-3 (S4). Trang CTAHR `pop-basil.htm` và OSU `basil-fragrant-king-herbs` mở bị lỗi (client_error) |

**Lý do dùng nguồn tier 2:** nguồn tier 1 chính (S1) **không nói gì về ánh sáng**, **không có hướng dẫn tưới sau khi trồng** (chỉ "tưới đủ ẩm" khi ươm mạ), không có số ngày nảy mầm, không nói về ngắt ngọn, ra hoa, trồng chậu. Nguồn tier 1 thứ hai (S2) chỉ có một câu chung cho cả nhóm rau ngắn ngày, điểm gốc không rõ. Không tìm thấy bài tier 1 nào khác về húng quế trên 9 domain tier 1. Tier 2 được dùng để bổ sung ánh sáng, tưới bằng chữ, nảy mầm, chậu, ngắt ngọn, ra hoa, thu hoạch. Các mục mà S1 đã có (cách trồng, gieo ươm, thời điểm đem trồng, thời gian thu hoạch sau trồng, khoảng cách giữa đợt thu, đất) thì ưu tiên S1.

## 2. Danh sách nguồn

| Mã | URL | Tổ chức | Tiêu đề | Ngày truy cập | Tier | Ngôn ngữ | Domain whitelist khớp | Ghi chú |
|---|---|---|---|---|---|---|---|---|
| S1 | https://rttc.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html | Trường Đại học Nông Lâm TP.HCM (trang của Trung tâm Nghiên cứu và Chuyển giao Khoa học Công nghệ, subdomain `rttc`) | Cây Húng quế | 2026-12-16 | 1 | vi | `hcmuaf.edu.vn` (subdomain `rttc.hcmuaf.edu.vn`) | **Ngày đăng sớm: 28/01/2010.** Theo WebFetch, trang ghi đơn vị đăng "Trung Tâm NC BD Khí hậu" và nguồn là Nhà Xuất Bản Nông Nghiệp (bài đăng lại từ sách), không nêu tác giả. WebFetch không báo là bản lưu đệm. Có bản trùng ở `https://en.hcmuaf.edu.vn/rttc-8149-1/vn/-cay-hung-que.html` (không mở, không dùng) |
| S2 | https://khuyennongvn.gov.vn/hoat-dong-khuyen-nong/chuyen-giao-tbkt/hieu-qua-mo-hinh-chuyen-doi-trong-rau-gia-vi-tai-xa-dai-hue-tinh-nghe-an-31931.html | Trung tâm Khuyến nông Quốc gia | Hiệu quả mô hình chuyển đổi trồng rau gia vị tại xã Đại Huệ, tỉnh Nghệ An | 2026-12-16 | 1 | vi | `khuyennongvn.gov.vn` | Ngày đăng 12/03/2026, tác giả Hoài Phương. Bài tin mô hình, không phải hướng dẫn kỹ thuật. **Đề xuất không dùng cho Measure** (xem HQ-05) |
| S3 | https://extension.umn.edu/vegetables/growing-basil | University of Minnesota Extension | Growing basil in home gardens | 2026-12-16 | 2 | en | `extension.umn.edu` | Tác giả Marissa Schuh, Shirley Mah Kooyman; trang ghi "Reviewed in 2026". WebFetch trả **bản lưu đệm** (`retrieved_at: 2026-12-15 08:45 UTC (stored copy)`) |
| S4 | https://www3.ctahr.hawaii.edu/oc/freepubs/pdf/NPH-3.pdf | CTAHR, University of Hawai'i at Mānoa (Cooperative Extension Service) | 'UH Sweet Basil': A New Basil Cultivar Tolerant of Fusarium Wilt (NPH-3) | 2026-12-16 | 2 | en | `ctahr.hawaii.edu` (subdomain `www3`) | Tác giả Randall T. Hamasaki. **Ngày xuất bản sớm: 05/1998.** URL tìm thấy là `https://www.ctahr.hawaii.edu/oc/freepubs/pdf/NPH-3.pdf`, máy chủ chuyển hướng 302 sang URL `www3` ở cột URL. WebFetch không báo là bản lưu đệm. Nói về giống cụ thể 'UH Sweet Basil' |
| S5 | https://www.rhs.org.uk/herbs/basil/grow-your-own | Royal Horticultural Society (RHS) | How to grow Basil | 2026-12-16 | 2 | en | `rhs.org.uk` | Không có ngày cập nhật (chỉ "© ... 2026" ở chân trang). WebFetch trả **bản lưu đệm** (`retrieved_at: 2026-12-16 01:14 UTC (stored copy)`). Bối cảnh Anh (trồng chậu, nhà kính) |
| S6 | https://extension.umd.edu/resource/growing-basil-home-garden | University of Maryland Extension | Growing Basil in a Home Garden | 2026-12-16 | 2 | en | `extension.umd.edu` | Cập nhật 25/02/2026, không nêu tác giả. WebFetch trả **bản lưu đệm** (`retrieved_at: 2026-12-11 14:02 UTC (stored copy)`) |
| S7 | https://extension.illinois.edu/blogs/flowers-fruits-and-frass/2020-05-13-growing-basil-your-backyard | University of Illinois Extension | Growing Basil in Your Backyard | 2026-12-16 | 2 | en | `extension.illinois.edu` | Blog, tác giả Brittnay Haag, **đăng 13/05/2020**. WebFetch trả **bản lưu đệm** (`retrieved_at: 2026-11-27 03:31 UTC (stored copy)`) |
| S8 | https://blogs.ifas.ufl.edu/pascoco/2024/03/08/spice-up-your-life-a-beginners-guide-to-growing-basil/ | UF/IFAS Extension Pasco County | Spice Up Your Life: A Beginners Guide to Growing Basil | 2026-12-16 | 2 | en | `ifas.ufl.edu` (subdomain `blogs.ifas.ufl.edu`) | Blog, tác giả Julia Sirchia, đăng 08/03/2024, cập nhật 20/02/2026. WebFetch không báo là bản lưu đệm. Bối cảnh Florida |
| S9 | https://extension.illinois.edu/blogs/good-growing/2015-04-09-growing-herbs-containers | University of Illinois Extension | Growing Herbs in Containers | 2026-12-16 | 2 | en | `extension.illinois.edu` | Blog, không nêu tác giả, **đăng 09/04/2015**. WebFetch không báo là bản lưu đệm. Nói chung về rau thơm trồng chậu, có nhắc riêng húng quế |
| S10 | https://extension.psu.edu/basil-a-summer-favorite | Penn State Extension | Basil, A Summer Favorite | 2026-12-16 | 2 | en | `extension.psu.edu` | Tác giả Kathy Martin Kreisher, Susan Marquesen (Master Gardener). Cập nhật 29/06/2026. WebFetch trả **bản lưu đệm** (`retrieved_at: 2026-10-03 02:14 UTC (stored copy)`) |

Nguồn đã mở nhưng **không dùng**:
- https://khuyennong.danang.gov.vn/chi-tiet-tin/group/16/nid/2242/huong-dan-cac-buoc-lam-vuon-rau-sach-tai-nha (Trung tâm Khuyến nông TP Đà Nẵng, tier 1, đăng 21/07/2022). Không nhắc húng quế hay rau thơm. Chỉ có lời khuyên tưới chung cho mọi loại rau. Không dùng để tránh gán thông tin chung cho cây cụ thể.
- https://extension.illinois.edu/news-releases/start-herb-seeds-indoors (Illinois Extension, tier 2, đăng 05/05/2020, bản lưu đệm 2026-12-14). Các con số (nảy mầm 10-14 ngày, cây con 10 tuần, tưới 2 lần/tuần) là cho rau thơm nói chung, trang không nói riêng cho húng quế. Không dùng.
- https://www.ctahr.hawaii.edu/new/fjgi/Garden/pop-basil.htm (CTAHR) và https://extension.oregonstate.edu/news/basil-fragrant-king-herbs (OSU): WebFetch lỗi (client_error), không đọc được nội dung.

Không có nguồn nào ngoài whitelist cần dùng.

## 3. Bảng mục thông tin

Cột "XN" = cách xác nhận: **T** = WebFetch tóm tắt; **T+Q** = WebFetch khi được hỏi đích danh và yêu cầu trích nguyên văn (vẫn là đầu ra của WebFetch, không phải văn bản đầy đủ).

| Mã | Loại thông tin | Nguồn | Vị trí trên trang | Diễn giải | Con số gốc + đơn vị gốc | Điểm gốc | Bối cảnh | XN |
|---|---|---|---|---|---|---|---|---|
| HQ-01 | tổng quan | S1 | Mục 1. Đặc tính thực vật | Cây thân thảo sống một năm, thân vuông, lá mọc đối hình bầu dục, có loại lá tím. Chồi mọc từ nách lá nên cây rậm. Hoa nhỏ màu trắng hoặc tía, mọc thành chùm. Thuộc họ Hoa môi | cao khoảng 40-50 cm; mỗi vòng 5-6 hoa | - | - | T |
| HQ-02 | tổng quan / thời vụ | S1 | Mục 1 và mục 2.1. Làm đất | Cây ưa nhiệt độ ấm. Ở nước ta trồng được quanh năm. Miền Bắc gieo khoảng tháng 2-3, trồng tháng 4-5; miền Nam gieo tháng 11-12, trồng tháng 1-2 | 25-30 °C; các tháng gieo/trồng | - | Ruộng/vườn, Việt Nam | T+Q: "gieo tháng 11 - 12 để trồng tháng 1, 2" |
| HQ-03 | đất | S1 | Mục 2.1. Làm đất | Cần đất nhiều mùn, tơi xốp, thoát nước. Thường trồng ở đất cao hoặc lên luống. Đất được cày, phơi ải vài tuần rồi bừa kỹ trước khi gieo | không | - | Ruộng/luống | T |
| HQ-04 | đất | S3 | Mục Soil pH and fertility | Độ pH đất thích hợp từ 6,0 đến 7,5 | pH 6,0-7,5 | - | Vườn | T+Q: "A pH range of 6.0 to 7.5 is best." |
| HQ-05 | thu hoạch / thời lượng (**không đề xuất dùng**) | S2 | Đoạn thứ 5 thân bài (đoạn "Về năng suất..."), bài không có tiêu đề phụ | Nhóm rau ngắn ngày (rau mùi, thì là, húng quế) có thời gian sinh trưởng ngắn, đã cho thu hoạch | 25-35 ngày | **Không rõ** (WebFetch xác nhận bài không nói tính từ gieo hay từ trồng) | Ruộng/đất vườn, nói chung cả nhóm, không tách riêng húng quế | T+Q: "thời gian sinh trưởng chỉ từ 25 – 35 ngày đã cho thu hoạch" |
| HQ-06 | cách trồng (gieo thẳng) | S1 | Mục 2.2a. Gieo bằng hạt | Diện tích nhỏ có thể gieo vãi hạt thẳng lên luống đã bón phân chuồng, sau đó tỉa bớt (cây tỉa dùng để ăn), chừa cây cách nhau để thu cành lá về sau | chừa cây cách 30 cm | từ gieo (không có mốc thời gian) | Luống | T+Q: "chừa cây 30 (30 cm để thu hoạch cành lá về sau)" |
| HQ-07 | cách trồng (gieo ươm rồi trồng) | S1 | Mục 2.2b. Cách gieo mạ để cấy | Gieo hạt trên luống ươm, phủ rơm hoặc trấu, tưới đủ ẩm. Có thể rải ít thuốc sâu dạng hạt trên mặt luống để trừ kiến | 150-200 kg phân chuồng hoai/100 m² trộn 20-30 kg phân lân; hạt 50-80 g (WebFetch: đơn vị diện tích không rõ) | - | Luống ươm (ruộng) | T+Q: "tưới nước đủ ẩm"; "rải một ít thuốc sâu dạng hạt trên mặt luống để trừ kiến" |
| HQ-08 | giai đoạn ươm cây con / thời lượng | S1 | Mục 2.2b. Cách gieo mạ để cấy | Sau khi gieo 15-20 ngày, cây con cao 10-12 cm, có 5-6 lá thật thì đem trồng được | 15-20 ngày; cao 10-12 cm; 5-6 lá thật | **từ gieo** đến đem trồng | Luống ươm (ruộng) | T+Q: "Sau gieo 15 - 20 ngày cây con đã có thể mọc cao 10 - 12 cm, có 5 - 6 lá thật" (câu đầy đủ do WebFetch trả) |
| HQ-09 | giai đoạn trồng đến thu hoạch / thời lượng; thu hoạch | S1 | Mục 2.2b | Trồng khoảng 1 tháng thì bắt đầu thu hoạch được | khoảng 1 tháng | **từ trồng** (cây con ra luống) | Ruộng/luống | T+Q: "Sau trồng khoảng 1 tháng, húng quế đã có thể thu hoạch được." |
| HQ-10 | thu hoạch / thời lượng giữa các đợt thu; bước | S1 | Mục 2.2b | Thu bằng cách cắt bớt cành, sau đó bón thúc để cây ra cành non. Các đợt thu cách nhau khoảng 10-15 ngày | 10-15 ngày; năng suất 500-600 kg/1000 m² mỗi đợt | **từ đợt thu trước** | Ruộng | T+Q: "khoảng cách giữa các đợt thu có thể 10 - 15 ngày"; "lại bón thúc phân để đâm cành non" (không nêu loại phân, lượng) |
| HQ-11 | thu hoạch / thời lượng | S4 | Mục Growing basil in the home garden | Có thể thu hoạch khoảng 30-35 ngày sau khi trồng cây con | 30-35 days | **từ trồng** (after transplanting) | Vườn nhà, có nhắc trồng chậu; giống 'UH Sweet Basil' (Hawai'i) | T+Q: "Basil can be harvested 30–35 days after transplanting." |
| HQ-12 | thu hoạch / thời lượng (**không đề xuất dùng**) | S6 | Mục Harvesting and using basil | Có thể bắt đầu hái lá khoảng 6 tuần sau khi trồng | about 6 weeks | **Không rõ**: WebFetch xác nhận trang không định nghĩa "planting" là gieo hạt hay trồng cây con | Vườn nhà | T+Q: "Basil leaves can be picked about 6 weeks after planting." |
| HQ-13 | nảy mầm / thời lượng | S3 | Planting > Direct seeding | Gieo hạt thẳng, phủ đất mỏng; hạt nảy mầm trong vòng 5-7 ngày | 5-7 days; phủ đất 1/4 inch | **từ gieo** (WebFetch: trang không nói thẳng, nhưng câu ngay trước là câu gieo hạt) | Gieo thẳng ngoài vườn, sau khi hết sương giá | T+Q: "Seeds should germinate within five to seven days." |
| HQ-14 | bước (tỉa, trồng cây con) | S3 | Planting > Direct seeding | Khi cây con có 2-3 cặp lá thật thì tỉa hoặc đem trồng cho cây cách nhau | 2-3 cặp lá thật; cách 6-12 inch | - | Vườn | T+Q: "once they have developed two to three pairs of true leaves" |
| HQ-15 | giai đoạn ươm cây con / thời lượng | S3 | Planting > Starting seeds indoors | Nếu ươm trong nhà thì gieo khoảng 6-8 tuần trước khi đem trồng ra ngoài | 6-8 weeks | **từ gieo** đến trồng ra ngoài | Ươm trong nhà, khí hậu lạnh (Minnesota) | T+Q: "six to eight weeks before planting outside" |
| HQ-16 | ánh sáng | S3 | Đoạn mở đầu (trước Soil pH and fertility) | Chọn chỗ có ít nhất 6-8 giờ ánh sáng mạnh mỗi ngày | 6-8 giờ/ngày | - | Vườn | T+Q: "at least six to eight hours of bright light per day" |
| HQ-17 | ánh sáng | S6 | Mục Planting and caring for basil | Trồng nơi nắng đầy đủ, có từ 6 giờ nắng trực tiếp trở lên mỗi ngày vào mùa hè | ≥ 6 giờ/ngày | - | Vườn nhà | T+Q: "receives 6 or more hours of direct sun daily in summer" |
| HQ-18 | ánh sáng | S5 | Getting Started / Planting (chú thích ảnh) | Húng quế trồng chậu tốt, đặt nơi ấm, kín gió, nắng đầy đủ | không | - | Chậu | T+Q: "Basil grows well in containers, in a warm, sheltered spot in full sun" |
| HQ-19 | ánh sáng | S9 | Thân bài (blog không có tiêu đề mục) | Rau thơm trồng chậu cần chỗ có ít nhất 4-6 giờ nắng mỗi ngày (nói chung cho rau thơm) | 4-6 giờ/ngày (WebFetch trích nguyên văn "at least 4 and 6 hours") | - | Chậu, rau thơm nói chung | T+Q: "at least 4 and 6 hours of sunlight per day" |
| HQ-20 | ánh sáng | S7 | Đoạn thân bài thứ hai | Húng quế phát triển tốt nhất nơi nhiều nắng, 6-8 giờ mỗi ngày, đất thoát nước, màu mỡ | 6-8 giờ/ngày | - | Vườn sau nhà | T+Q: "(6 to 8 hours of sun each day)" |
| HQ-21 | tưới (bằng chữ) / chậu | S3 | How to keep your basil healthy and productive > Watering | Cây trồng chậu khô nhanh hơn cây trồng luống, nên phải tưới thường xuyên hơn. Trang không cho tần suất dạng số cho chậu | không | - | **Chậu** | T+Q: "Plants grown in containers will dry out faster than those in garden beds. Water them more frequently." |
| HQ-22 | tưới (bằng chữ) | S5 | Plant Care > Watering | Tưới đẫm cây mới trồng cho tới khi bén rễ; sau đó tưới khi trời khô hạn để giữ ẩm đất. Nên tưới buổi sáng vì cây không chịu được rễ ướt qua đêm. Tránh tưới bắn lên lá. Không có tần suất dạng số | không | - | Chậu và đất vườn (trang nói cả hai) | T+Q: "water in the morning if possible"; "basil hates having wet roots overnight"; "try to avoid splashing the leaves" |
| HQ-23 | tưới (bằng chữ) | S10 | (WebFetch không nêu tiêu đề mục) | Giữ đất ẩm; tưới vào gốc, không tưới lên lá | không | - | Vườn | T |
| HQ-24 | tưới (**không dùng tần suất**) | S3 | Watering | Cây trồng luống: tưới sâu mỗi 7-10 ngày tuỳ lượng mưa | 7-10 days | - | **Luống vườn** (WebFetch: áp dụng cho cây trồng ngoài vườn, đối lập với chậu) | T+Q: "water deeply every seven to ten days" |
| HQ-25 | tưới (**không dùng tần suất**) | S7 | Đoạn thân bài thứ ba | Tưới ở gốc hoặc tưới nhỏ giọt để lá khô. Tuỳ mưa và nhiệt độ, tưới ít nhất mỗi tuần một lần, nóng thì tưới nhiều hơn. Cây chậu khô nhanh hơn cây trồng đất | ít nhất 1 lần/tuần | - | Vườn sau nhà; WebFetch xác nhận câu "once a week" **không nói** áp dụng cho chậu hay luống | T+Q: "plan to water basil at least once a week"; "Plants grown in containers will dry out faster than in-ground." |
| HQ-26 | vật tư (chậu) | S5 | Planting | Chậu rộng và sâu ít nhất 20 cm | ≥ 20 cm (8 in) rộng và sâu | - | Chậu | T+Q: "Choose a container at least 20cm (8in) wide and deep" |
| HQ-27 | vật tư (chậu) | S9 | Thân bài | Dùng chậu có lỗ thoát nước, đất trồng chậu loại tốt. Chậu nên từ 6 inch trở lên; chậu nhỏ 3 inch là quá nhỏ cho húng quế | ≥ 6 inch; 3 inch quá nhỏ | - | Chậu | T+Q: "at least 6 inches or bigger"; "small 3 inch pot" |
| HQ-28 | bước (ươm trong chậu nhỏ) | S5 | Sowing > Sowing indoors | Khi cây con có vài lá thì chuyển sang chậu nhỏ riêng. Không nêu số lá | chậu 7,5 cm (3 in) | - | Ươm trong nhà, chậu | T |
| HQ-29 | bước (ngắt ngọn) | S8 | Mục Sunlight | Khi cây cao khoảng 6 inch thì ngắt cặp lá trên cùng để cây ra nhánh | khoảng 6 inch | - | Vườn Florida | T+Q: "pinch off the top set of leaves once your basil plants reach about 6 inches in height" |
| HQ-30 | bước (ngắt ngọn) | S10 | (WebFetch không nêu tiêu đề mục) | Ngắt ngọn lần đầu khi cây con có 6 lá đầu tiên (ngắt phía trên cặp lá thứ hai); ngắt lại khi một nhánh có 6-8 lá | 6 lá; 6-8 lá | - | Vườn | T+Q: "After the seedlings have their first six leaves" |
| HQ-31 | bước (cắt tỉa) / thời lượng (không phải giai đoạn) | S8 | Mục Pruning, bước 2 | Khi cây cao khoảng 6-8 inch thì cắt tỉa, lặp lại mỗi 2-3 tuần, mỗi lần không quá một phần ba cây | 6-8 inch; mỗi 2-3 tuần; ≤ 1/3 cây | - | Vườn Florida | T+Q: "about 6-8 inches in height"; "every 2-3 weeks"; "no more than 1/3 of the plant at any given time" |
| HQ-32 | bước (thu hoạch) | S3 | Harvesting | Có thể hái lá non bất cứ lúc nào khi cần. Khi cắt cả cành thì cắt ngay trên một cặp lá; khoảng một tuần sau chỗ cắt ra nhánh mới | khoảng 1 tuần | từ lúc cắt | Vườn | T+Q: "cut just above a pair of leaves" |
| HQ-33 | bước (thu hoạch) | S7 | Đoạn thân bài (thu hoạch) | Cắt ngay trên một cặp lá, chừa lại ít nhất một nửa cây; khoảng một tuần sau chỗ cắt ra lá mới | 1/2 cây; trong vòng 1 tuần | từ lúc cắt | Vườn | T+Q: "leaving at least half of the plant" |
| HQ-34 | bước (thu hoạch) | S8 | Mục How to Harvest | Khi thu hoạch chừa lại 2-4 lá trên cây | 2-4 lá | - | Vườn Florida | T+Q: "leave 2-4 leaves on the plant" |
| HQ-35 | lỗi thường gặp (để cây ra hoa) | S3 | How to keep your basil healthy and productive > Pruning | Để cây ra hoa thì cây hoá gỗ, năng suất giảm rõ và lá đắng hơn; cần cắt tỉa định kỳ trong mùa | không | - | Vườn | T+Q: "it will become woody and yields will be considerably less" |
| HQ-36 | lỗi thường gặp (để cây ra hoa) | S5 | Plant Care > Removing flowers | Thấy cành hoa thì ngắt ngay để lá giữ chất lượng lâu hơn | không | - | Chậu/vườn | T+Q: "by removing any flower stems as soon as you spot them" |
| HQ-37 | lỗi thường gặp (tưới tối, ướt lá) | S5 | Plant Care > Watering | Rễ ướt qua đêm và nước bắn lên lá không tốt cho cây (xem HQ-22) | không | - | Chậu/vườn | T+Q (như HQ-22) |
| HQ-38 | lỗi thường gặp (sâu bệnh) | S5 | Problem Solving > Common Problems; Sowing | Cây con dễ bị nấm gây chết rạp (damping off). Các vấn đề hay gặp: rệp, chết rạp cây con, mốc xám, phấn trắng, rầy lá, sên ốc | không | - | Chậu/nhà kính (Anh) | T+Q: "are prone to fungal diseases such as damping off" |
| HQ-39 | lỗi thường gặp (sâu bệnh) | S6 | Mục Preventing basil downy mildew on sweet basil | Bệnh sương mai (downy mildew) hay gặp ở húng quế ngọt; nên chọn giống kháng, trồng thông thoáng, nhổ bỏ cây bệnh | không | - | Vườn nhà (Maryland) | T |
| HQ-40 | phân | S3 | Soil pH and fertility > Soil testing and fertilizer | Cây trồng chậu ngoài trời: bón phân lỏng pha nửa liều ghi trên nhãn, mỗi 3-4 tuần; cây trong nhà: mỗi 4-6 tuần | 1/2 liều nhãn; mỗi 3-4 tuần (chậu ngoài trời); mỗi 4-6 tuần (trong nhà) | - | **Chậu** | T+Q: "one-half the label recommended strength every four to six weeks" (trong nhà); "every three to four weeks" (chậu ngoài trời) |
| HQ-41 | phân | S5 | Plant Care > Feeding | Cây trồng đất thường không cần bón; cây chậu có thể thiếu dinh dưỡng, dùng phân lỏng hữu cơ cân đối; tránh phân giàu kali (như phân cho cà chua) | không | - | Chậu | T+Q: "but plants in containers can run short of nutrients" |
| HQ-42 | phân | S6 | Planting and caring for basil | Không nên bón quá nhiều phân (WebFetch: trang chỉ cảnh báo, không nêu lượng) | không | - | Vườn | T: "heavy fertilization" |
| HQ-43 | bước (trồng, khoảng cách) | S1 | Mục 2.3. Để giống | Cây để giống trồng cách nhau 30 x 40 cm (chỉ thấy trong phần để giống) | 30 x 40 cm | - | Ruộng | T (không hỏi đích danh) |
| HQ-44 | tổng quan / giống | S3 | Selecting plants > Choosing basil varieties | Có nhiều giống húng quế với chiều cao khác nhau; giống Spicy Globe nhỏ, hợp trồng trong nhà | Spicy Globe 8-10 in; Thai 24-36 in (các giống khác xem trang) | - | - | T |

Mục **không dùng** dù có trên trang:
- S3, tưới luống 7-10 ngày (HQ-24): **không dùng theo FR-13 / quyết định 9**. WebFetch xác nhận con số áp dụng cho cây trồng luống ngoài vườn, còn cây chậu trang chỉ nói tưới thường xuyên hơn, không có số.
- S7, tưới ít nhất mỗi tuần (HQ-25): **đề xuất không dùng làm `water.frequency`**, cùng lý do với FR-13: trang không nói con số áp dụng cho chậu, và câu ngay sau nói cây chậu khô nhanh hơn. Phần bằng chữ (tưới vào gốc, giữ lá khô) có thể dùng cho `water.text`.
- S2 (HQ-05) và S6 (HQ-12): điểm gốc không rõ (gieo hay trồng), không đề xuất đưa vào Measure. Nếu develop vẫn muốn dùng thì phải hỏi orchestrator trước.
- S10: mốc "sau sáu tuần" để ý hoa (trang không nói tính từ gieo hay trồng), mốc "sáu tuần trước sương giá cuối" để gieo trong nhà (mốc theo sương giá, không phải theo ngày trồng). Không dùng.
- S8: mốc "6-8 tuần trước sương giá cuối" để gieo trong nhà (mốc theo sương giá), chiều cao cây con khi trồng 5-6 inch (không kèm thời gian). Không đề xuất dùng thời gian; chiều cao có thể dùng làm dấu hiệu nếu cần.
- S1: lượng hạt 50-80 g (đơn vị diện tích không rõ), năng suất kg/1000 m², phân kg/100 m² (bảng T3a không có đơn vị diện tích). Chỉ để trong file chứng cứ.
- Nhiệt độ °F ở S5, S10, S3 (đổi °F sang °C không có trong quyết định 2).

## 4. Phép tính suy ra

| # | Đầu vào | Công thức | Kết quả | Ghi chú |
|---|---|---|---|---|
| PT-1 | HQ-09: khoảng 1 tháng (từ trồng) | 1 × 30 | 30 ngày | Đổi đơn vị thuần tuý (1 tháng = 30 ngày) |
| PT-2 | HQ-15: 6-8 tuần (từ gieo đến trồng ra ngoài) | 6 × 7; 8 × 7 | 42-56 ngày | Đổi tuần = 7 ngày (được phép theo chỉ dẫn bước R). Đơn vị `week` cũng có thể lưu trực tiếp |
| PT-3 | HQ-14: 6-12 inch | × 2,54 | 15,24-30,48 cm | Đổi đơn vị thuần tuý |
| PT-4 | HQ-13: 1/4 inch | 0,25 × 2,54 | 0,635 cm | Đổi đơn vị thuần tuý |
| PT-5 | HQ-27: 6 inch; 3 inch | × 2,54 | 15,24 cm; 7,62 cm | Đổi đơn vị thuần tuý. S5 tự ghi 3 in = 7,5 cm (HQ-28); nếu dùng S5 thì giữ số 7,5 cm của S5, không thay bằng 7,62 |
| PT-6 | HQ-29: khoảng 6 inch; HQ-31: 6-8 inch | × 2,54 | 15,24 cm; 15,24-20,32 cm | Đổi đơn vị thuần tuý |
| PT-7 | HQ-31: mỗi 2-3 tuần | × 7 | 14-21 ngày | Đổi tuần = 7 ngày. Là chu kỳ cắt tỉa, **không phải** thời lượng giai đoạn |

**Phép trừ mốc khoảng: không có phép nào hợp lệ.** Đã xét:
- HQ-13 (nảy mầm 5-7 ngày, từ gieo, S3) và HQ-15 (6-8 tuần = 42-56 ngày, từ gieo, S3): cùng nguồn S3, nhưng **khác bối cảnh** (HQ-13 ở mục gieo thẳng ngoài vườn, HQ-15 ở mục ươm trong nhà). Không trừ.
- HQ-08 (15-20 ngày từ gieo, S1) và HQ-09 (1 tháng **từ trồng**, S1): khác điểm gốc. Không trừ (và không cộng dồn để ra thời gian từ gieo đến thu).
- HQ-13 (S3) với HQ-08 (S1): khác nguồn. Không trừ.

Không cộng dồn, không lấy trung bình.

## 5. Mâu thuẫn

| Đại lượng | Giá trị | Mã mục | Ghi chú |
|---|---|---|---|
| Thời gian từ trồng cây con đến lứa thu đầu | khoảng 1 tháng = 30 ngày (S1) | HQ-09, PT-1 | Cùng điểm gốc "từ trồng". Nếu đưa cả hai vào cùng `harvestTime.daysToHarvest` hoặc cùng thời lượng giai đoạn thì lưu hai value (S4, FR-12). Thực chất chồng lấn (30 nằm trong 30-35), nhưng vẫn là hai value khác nhau |
| | 30-35 ngày (S4, giống 'UH Sweet Basil') | HQ-11 | |
| Thời gian ươm cây con (từ gieo đến đem trồng) | 15-20 ngày (S1, Việt Nam, luống ươm) | HQ-08 | Lệch lớn. S3 là ươm trong nhà ở vùng lạnh. Nếu develop dùng cả hai cho cùng thời lượng giai đoạn thì phải lưu hai value và ghi bối cảnh. **Đề xuất:** giai đoạn ươm chỉ dùng S1 (tier 1, đúng bối cảnh VN); nếu chỉ dùng S1 thì không phát sinh mâu thuẫn trong dữ liệu, nhưng báo cáo nên ghi nhận |
| | 6-8 tuần = 42-56 ngày (S3, ươm trong nhà) | HQ-15, PT-2 | |
| Số giờ nắng | 6-8 giờ (S3); 6-8 giờ (S7) | HQ-16, HQ-20 | Nếu dùng `sunHours`: S3, S6, S7 gần nhau; S9 (4-6 giờ) là cho rau thơm trồng chậu nói chung. Nếu đưa S9 vào cùng Measure thì phải lưu đủ value |
| | ≥ 6 giờ (S6) | HQ-17 | |
| | 4-6 giờ (S9, rau thơm chậu nói chung) | HQ-19 | |
| Bón phân | Cây chậu: phân lỏng nửa liều mỗi 3-4 tuần (S3) | HQ-40 | Không hẳn mâu thuẫn. Nếu viết thì tách câu, mỗi câu một nguồn |
| | Cây chậu có thể thiếu dinh dưỡng, dùng phân lỏng hữu cơ; cây trồng đất thường không cần bón (S5) | HQ-41 | |
| | Không nên bón nhiều (S6) | HQ-42 | |
| Dấu hiệu cây con đủ lớn để trồng/tỉa | cao 10-12 cm, 5-6 lá thật (S1) | HQ-08 | Không hẳn mâu thuẫn (các nguồn mô tả khác nhau). Nếu dùng nhiều nguồn thì tách câu |
| | 2-3 cặp lá thật (S3) | HQ-14 | |
| Mốc ngắt ngọn lần đầu | cao khoảng 6 inch (S8) | HQ-29 | Tách câu nếu dùng cả hai |
| | khi có 6 lá đầu tiên (S10) | HQ-30 | |

## 6. Kết luận đạt/loại (mục 5)

### Phương án giai đoạn có nguồn (gợi ý cho develop, develop quyết)

Phương án A (cách gieo ươm rồi trồng, chỉ S1 tier 1, giá trị lấy trực tiếp hoặc đổi đơn vị, không phép trừ):

| Giai đoạn | Thời lượng | Mã mục | Điểm gốc |
|---|---|---|---|
| 1. Ươm cây con | 15-20 ngày | HQ-08 (S1) | từ gieo đến đem trồng |
| 2. Trồng đến lứa thu đầu | khoảng 1 tháng = 30 ngày (PT-1); có thể thêm value 30-35 ngày của S4 (HQ-11) | HQ-09 (S1), HQ-11 (S4) | từ trồng đến thu hoạch |
| 3. Thu hoạch (cắt cành, chờ ra cành non rồi thu tiếp) | 10-15 ngày | HQ-10 (S1) | từ đợt thu trước đến đợt thu sau |

Rủi ro của A cần review xem xét: thời lượng giai đoạn 3 là **khoảng cách giữa hai đợt thu** (một chu kỳ tái sinh), không phải tổng thời gian của cả mùa thu hoạch. Nguồn nói trực tiếp con số này (không suy diễn), nhưng giai đoạn 3 lặp lại nhiều lần. Đây là cùng kiểu ghép đã đề xuất cho rau dền (RD-23); ở húng quế, cả 3 giai đoạn đều từ **cùng một nguồn tier 1 (S1)**, nên rủi ro thấp hơn.

Phương án B (bổ sung, không thay A): thêm giai đoạn "Nảy mầm" 5-7 ngày (HQ-13, S3) cho cách gieo thẳng. Không dùng được làm giai đoạn đứng trước "Ươm cây con" của A vì HQ-08 tính từ gieo (sẽ chồng lấn) và không được trừ chéo nguồn.

Cách trồng: gieo ươm rồi trồng (HQ-07, HQ-08) bắt đầu ở giai đoạn 1. Gieo thẳng (HQ-06) có nguồn nhưng S1 không cho mốc thời gian nào riêng cho gieo thẳng; nếu khai báo cách này thì phải trỏ tới một giai đoạn bắt đầu có nghĩa (vd giai đoạn nảy mầm của phương án B). Develop có thể chỉ khai báo một cách trồng (gieo ươm rồi trồng) để tránh lệch nghĩa.

### Gợi ý bước theo giai đoạn (E5)

- Ươm cây con: gieo trên luống ươm/khay, phủ mỏng, giữ đủ ẩm (HQ-07); chuyển cây con sang chậu nhỏ khi có vài lá (HQ-28); đem trồng khi cây cao 10-12 cm, 5-6 lá thật (HQ-08); chú ý bệnh chết rạp cây con (HQ-38).
- Trồng đến lứa thu đầu: trồng vào chậu đủ lớn có lỗ thoát nước (HQ-26, HQ-27), đất tơi xốp thoát nước (HQ-03); đặt nơi nắng (HQ-16, HQ-17, HQ-18); tưới đẫm sau trồng, tưới buổi sáng, tưới gốc (HQ-22, HQ-23); ngắt ngọn (HQ-29, HQ-30); ngắt hoa (HQ-35, HQ-36); bón phân lỏng cho cây chậu (HQ-40, HQ-41).
- Thu hoạch: cắt ngay trên một cặp lá, chừa lại đủ lá/ít nhất nửa cây (HQ-32, HQ-33, HQ-34); cắt bớt cành rồi bón thúc để ra cành non (HQ-10).

### Checklist E1-E8

| # | Điều kiện | Kết quả | Mã mục |
|---|---|---|---|
| E1 | ≥ 1 cách trồng, trỏ tới giai đoạn bắt đầu hợp lệ | **Đạt** | HQ-07, HQ-08 (gieo ươm rồi trồng, bắt đầu ở giai đoạn Ươm cây con). Gieo thẳng: HQ-06 (+ HQ-13 nếu dùng phương án B) |
| E2 | Ánh sáng có `level` | **Đạt** (tier 2) | HQ-17 (S6, full sun, ≥ 6 giờ), HQ-18 (S5, full sun, chậu), HQ-16 (S3, 6-8 giờ) → `full-sun`. `sunHours` có số (xem mâu thuẫn mục 5). S1 không có thông tin ánh sáng (lý do dùng tier 2) |
| E3 | Khối tưới có nguồn | **Đạt** (bằng chữ) | HQ-21 (chậu khô nhanh, tưới thường xuyên hơn), HQ-22 (tưới đẫm khi mới trồng, tưới buổi sáng, tránh bắn lên lá), HQ-23. **Không có `water.frequency`**: HQ-24 (UMN 7-10 ngày) bị loại theo FR-13; HQ-25 (Illinois ít nhất 1 lần/tuần) đề xuất loại cùng lý do. Theo FR-14: không có mẫu việc tưới lặp |
| E4 | ≥ 3 giai đoạn, mỗi giai đoạn có thời lượng có nguồn | **Đạt theo phương án A** | HQ-08 (15-20 ngày), HQ-09 + PT-1 (30 ngày) [+ HQ-11 30-35 ngày], HQ-10 (10-15 ngày). Cả ba lấy trực tiếp từ S1 (một phép đổi tháng sang ngày). Không có phép trừ mốc |
| E5 | Mỗi giai đoạn có ≥ 1 bước có `whatToDo` | **Đạt** | Ươm: HQ-07, HQ-08, HQ-28. Trồng/sinh trưởng: HQ-21, HQ-22, HQ-26, HQ-29, HQ-30, HQ-35, HQ-36. Thu hoạch: HQ-10, HQ-32, HQ-33, HQ-34 |
| E6 | `harvestTime.daysToHarvest` có nguồn | **Đạt** | HQ-09 + PT-1 (30 ngày **từ trồng**, S1), HQ-11 (30-35 ngày **từ trồng**, S4). Văn bản phải ghi rõ điểm gốc là từ lúc trồng cây con, không phải từ gieo. Không cộng với HQ-08 (FR-11) |
| E7 | Mọi nguồn thuộc 20 domain whitelist | **Đạt** | S1 `hcmuaf.edu.vn` (subdomain `rttc`), S2 `khuyennongvn.gov.vn`, S3 `extension.umn.edu`, S4 `ctahr.hawaii.edu` (subdomain `www3`), S5 `rhs.org.uk`, S6 `extension.umd.edu`, S7 và S9 `extension.illinois.edu`, S8 `ifas.ufl.edu` (subdomain `blogs`), S10 `extension.psu.edu`. Không dùng domain ngoài whitelist |
| E8 | Tổng quan có nguồn | **Đạt** | HQ-01, HQ-02 (S1), HQ-44 (S3) |

Khối tuỳ chọn có nguồn: đất (HQ-03, HQ-04), phân (HQ-40, HQ-41, HQ-42; bằng chữ hoặc chu kỳ 3-4 tuần cho chậu của S3), vật tư (HQ-26, HQ-27, HQ-28), lỗi thường gặp (HQ-35 đến HQ-39), `sunHours` (HQ-16, HQ-17, HQ-20, có thể kèm HQ-19). Không có `water.frequency`.

### Kết luận: **ĐẠT** (theo phương án A)

Điều kiện kèm theo:
1. E4 đạt khi chấp nhận giai đoạn 3 có thời lượng là khoảng cách giữa hai đợt thu (HQ-10, 10-15 ngày). Nguồn nêu trực tiếp con số này, cùng nguồn tier 1 với hai giai đoạn kia. Nếu review không chấp nhận kiểu thời lượng này cho giai đoạn thu hoạch thì chỉ còn 2 giai đoạn có thời lượng → **loại** vì thiếu E4 (cùng quyết định phải áp dụng nhất quán cho rau dền RD-23).
2. Mọi thông tin chỉ xác nhận qua WebFetch tóm tắt; không có văn bản đầy đủ trong `.cache`. S3, S5, S6, S7, S10 là bản lưu đệm do công cụ trả về (ngày lưu ghi ở mục 2). Bước V nên mở lại khi host truy cập được.
3. S1 là bài năm 2010, bài đăng lại từ sách NXB Nông nghiệp, bối cảnh ruộng/luống (đơn vị 100 m², 1000 m²), không nói về chậu. S4 là ấn phẩm năm 1998 về một giống cụ thể. Cần ghi trong "Ghi chú phát hành".
4. Không có tần suất tưới dạng số: app không tạo lịch tưới tự động cho húng quế (FR-14). Ghi FR-13 (UMN 7-10 ngày) và lý do bỏ con số Illinois (HQ-25) vào báo cáo.
