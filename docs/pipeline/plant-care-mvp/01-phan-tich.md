# Phân tích & Plan chi tiết: Ứng dụng hỗ trợ trồng cây (Plant Care MVP - Web)

> Trạng thái: **ĐÃ CHỐT**. Đã cập nhật theo câu trả lời của người dùng về tài khoản, loại cây, nhắc việc, tech stack và nguồn nội dung.
> Mọi quyết định đã chốt nằm ở mục 0.

---

## 0. Các quyết định đã chốt

| # | Chủ đề | Quyết định |
|---|---|---|
| D1 | Tài khoản | MVP **không có đăng nhập**. Dữ liệu lưu trên trình duyệt của thiết bị. Có **xuất/nhập file JSON** để sao lưu. Tầng dữ liệu đi qua **interface repository** để giai đoạn 2 thay bằng backend có tài khoản (Supabase) mà không phải sửa UI |
| D2 | Nhóm cây | Rau, gia vị, rau ăn quả dễ trồng ở ban công. Danh sách ứng viên ở mục 3.3 |
| D3 | Nhắc việc | **Chỉ trong app** (trang "Việc hôm nay" và badge). Không email, không Web Push |
| D4 | Tech stack | SPA chỉ có frontend: **Vite + React + TypeScript + Tailwind**, IndexedDB (Dexie hoặc idb), nội dung tĩnh trong repo, **Vitest + Playwright**, deploy tĩnh. Không có backend |
| D5 | Ngôn ngữ | Giao diện và nội dung tiếng Việt. Ngày giờ theo múi giờ thiết bị |
| D6 | Nguồn nội dung | Nội dung hướng dẫn trồng và chẩn đoán **chỉ lấy từ các trang web chính thống** (định nghĩa ở mục 7.5), **có trích link tuyệt đối, không tự nghĩ ra thông tin**. Mỗi khối nội dung và mỗi con số phải truy được về nguồn. Thông tin nào không có nguồn thì không đưa vào. Cây nào thiếu nguồn cho thông tin bắt buộc thì bị loại khỏi MVP |

## 1. Mục tiêu

- **Vấn đề:** Người mới trồng cây không biết bắt đầu từ đâu: chọn cây gì, chuẩn bị gì, khi nào tưới, bón gì, cây vàng lá thì làm sao. Cây chết vì quên chăm hoặc chăm sai cách.
- **Giải pháp:** Ứng dụng web đóng vai "người hướng dẫn cầm tay chỉ việc":
  1. Hướng dẫn trồng **từng bước theo giai đoạn sinh trưởng**, dựa trên **nguồn chính thống có trích dẫn**.
  2. Tạo **"cây của tôi"** và theo dõi cây đang ở giai đoạn nào, ngày thứ mấy.
  3. **Tự tạo lịch chăm sóc** và hiển thị checklist **"Việc hôm nay"**.
  4. Ghi **nhật ký kèm ảnh** để theo dõi quá trình lớn.
  5. (P1) **Chẩn đoán vấn đề thường gặp** theo triệu chứng.
- **Thước đo thành công của MVP:** Người chưa từng trồng cây mở web lần đầu, chọn được cây và tạo "cây của tôi" trong dưới 3 phút. Mỗi ngày mở app là biết ngay hôm nay cần làm gì, không phải tra cứu ở ngoài. Mọi thông tin hướng dẫn kiểm chứng được qua link nguồn.

## 2. Đối tượng người dùng

| Persona | Mô tả | Nhu cầu chính |
|---|---|---|
| **P1 - Người mới hoàn toàn** (đối tượng chính) | Dân văn phòng ở thành phố, có ban công hoặc bậu cửa sổ, chưa từng trồng cây | Hướng dẫn từng bước bằng lời đơn giản, không thuật ngữ. Mở app là biết việc cần làm. Tin được thông tin |
| P2 - Người đã trồng vài cây | Đã trồng nhưng hay thất bại | Tra cứu lịch chăm sóc, lưu nhật ký, xem nguồn gốc thông tin |

Nguyên tắc UX:
- Ngôn ngữ đời thường. Mỗi bước có 3 phần: "làm gì / vì sao / dấu hiệu làm đúng".
- Ưu tiên giao diện điện thoại.
- **Không cần đăng ký**.
- **Luôn có mục "Nguồn tham khảo"** ở nơi hiển thị kiến thức trồng cây.

## 3. Phạm vi

### 3.1. Trong phạm vi MVP
- Web app SPA responsive (ưu tiên điện thoại), cài được dạng PWA, dùng được khi offline.
- Không có tài khoản. Dữ liệu (cây, lịch, nhật ký, ảnh) lưu trong IndexedDB.
- Xuất/nhập file JSON để sao lưu, xoá toàn bộ dữ liệu.
- Thư viện cây gồm **những cây trong danh sách ứng viên (mục 3.3) tìm đủ nguồn chính thống**. Nội dung là file tĩnh trong repo, mỗi khối có `sources`, kèm báo cáo nguồn `docs/content-sources.md`.
- "Cây của tôi", lịch tự tạo, checklist hôm nay, nhật ký + ảnh.
- Nhắc việc chỉ trong app: trang "Hôm nay" và badge.
- P1: chẩn đoán vấn đề (có nguồn), biểu đồ tăng trưởng và xem ảnh theo thời gian, quiz gợi ý cây.

### 3.2. Ngoài phạm vi MVP
- **Giai đoạn 2:** tài khoản và đồng bộ qua Supabase (mục 12).
- Email, Web Push, Zalo/SMS và mọi kênh thông báo ngoài app.
- Backend/API riêng, cron job.
- Mobile native, IoT, AI nhận diện cây/bệnh, chatbot, thời tiết.
- Cộng đồng, marketplace, thanh toán, CMS, đa ngôn ngữ.
- Cây cảnh, hoa, cây ăn quả lâu năm.
- Gộp (merge) dữ liệu khi nhập file. MVP chỉ hỗ trợ thay thế toàn bộ.
- Script tự động kiểm tra link chết (để giai đoạn sau, xem mục 13).

### 3.3. Danh sách cây ứng viên cho thư viện (12 cây)

Đây chỉ là **danh sách ứng viên** để tra cứu. Mọi thông tin chi tiết (độ khó, cách trồng, thời gian, tần suất tưới...) **không được ghi sẵn ở đây**. Các thông tin đó chỉ được xác định ở T3b từ nguồn chính thống.

| # | Cây | Nhóm |
|---|---|---|
| 1 | Rau muống | Rau ăn lá |
| 2 | Cải ngọt | Rau ăn lá |
| 3 | Xà lách | Rau ăn lá |
| 4 | Mồng tơi | Rau ăn lá |
| 5 | Rau dền | Rau ăn lá |
| 6 | Hành lá | Gia vị |
| 7 | Húng quế | Gia vị |
| 8 | Tía tô | Gia vị |
| 9 | Rau răm | Gia vị |
| 10 | Bạc hà | Gia vị |
| 11 | Ớt | Rau ăn quả |
| 12 | Cà chua bi | Rau ăn quả |

- **Mục tiêu:** ≥ 10 cây đủ nguồn.
- **Ngưỡng tối thiểu để phát hành v0.1:** 6 cây. Nếu sau T3b có ít hơn 6 cây đủ nguồn thì dừng lại và báo người dùng quyết định (bổ sung ứng viên hoặc mở rộng whitelist). Không hạ chuẩn nguồn để bù số lượng.
- Cây bị loại được ghi rõ lý do trong `docs/content-sources.md`.

## 4. Danh sách tính năng theo mức ưu tiên

| ID | Tính năng | Ưu tiên | Mô tả ngắn |
|---|---|---|---|
| F01 | Tầng dữ liệu cục bộ + repository | P0 | IndexedDB, interface repository, version schema, migration |
| F02 | Thư viện cây | P0 | Danh sách, tìm kiếm, lọc. Trang chi tiết cây |
| F03 | Hướng dẫn theo giai đoạn có nguồn | P0 | Giai đoạn, bước, thời lượng, dấu hiệu chuyển giai đoạn, lỗi hay gặp. Mỗi khối có `sources` |
| F04 | Tạo "Cây của tôi" | P0 | Chọn cây, đặt tên, ngày bắt đầu, cách trồng, vị trí, ảnh |
| F05 | Theo dõi tiến trình | P0 | Giai đoạn hiện tại, ngày thứ N, % tiến độ, chuyển giai đoạn |
| F06 | Lịch chăm sóc tự tạo | P0 | Tạo việc từ mẫu việc (có nguồn) của từng giai đoạn |
| F07 | "Việc hôm nay" + badge | P0 | Quá hạn / hôm nay / sắp tới. Xong / bỏ qua / dời |
| F08 | Nhật ký & ảnh | P0 | Ghi chú, ảnh, chiều cao, timeline |
| F09 | Kết thúc / xoá cây | P0 | |
| F10 | Sao lưu / khôi phục / quản lý dữ liệu | P0 | Xuất/nhập JSON, xoá toàn bộ, dung lượng, nhắc sao lưu |
| F11 | PWA | P0 | Cài lên màn hình chính, offline |
| F12 | Màn chào mừng | P0 | Giới thiệu và cảnh báo dữ liệu chỉ lưu trên máy |
| F18 | Hiển thị "Nguồn tham khảo" | P0 | Trang chi tiết cây (và trang chẩn đoán ở P1) có link nguồn bấm được, mở tab mới |
| F13 | Chẩn đoán vấn đề thường gặp | P1 | Theo triệu chứng, có nguồn cho từng kết quả |
| F14 | Biểu đồ tăng trưởng & xem ảnh theo thời gian | P1 | |
| F15 | Quiz gợi ý cây phù hợp | P1 | |
| F16 | Tài khoản + đồng bộ (Supabase) | P2 | Giai đoạn 2 |
| F17 | Thông báo ngoài app, thời tiết, AI, cộng đồng, IoT, kiểm tra link tự động | P2 | |

## 5. User stories

| ID | User story | Tính năng |
|---|---|---|
| US01 | Là người mới, tôi muốn dùng ngay mà không phải đăng ký | F01, F12 |
| US02 | Là người mới, tôi muốn xem danh sách cây kèm độ khó để chọn cây dễ nhất | F02 |
| US03 | Là người mới, tôi muốn đọc hướng dẫn từng bước theo giai đoạn bằng lời dễ hiểu để làm theo mà không phải tra thêm | F03 |
| US04 | Là người dùng, tôi muốn thấy hướng dẫn lấy từ nguồn nào và bấm vào xem được trang gốc, để tin thông tin là đúng | F18 |
| US05 | Là người dùng, tôi muốn thêm "cây của tôi" chỉ với vài thao tác | F04 |
| US06 | Là người dùng, tôi muốn biết cây đang ở giai đoạn nào và còn bao lâu nữa thu hoạch | F05 |
| US07 | Là người dùng, khi cây phát triển sớm hơn dự kiến, tôi muốn tự chuyển giai đoạn để lịch khớp với thực tế | F05, F06 |
| US08 | Là người dùng, mỗi lần mở app tôi muốn thấy ngay việc cần làm hôm nay | F07 |
| US09 | Là người dùng, tôi muốn đánh dấu xong hoặc dời việc sang mai | F07 |
| US10 | Là người dùng, tôi muốn chụp ảnh và ghi chú về cây theo ngày | F08 |
| US11 | Là người dùng, khi thu hoạch xong hoặc cây chết, tôi muốn kết thúc cây nhưng vẫn xem lại được nhật ký | F09 |
| US12 | Là người dùng, tôi muốn xuất dữ liệu ra file và nhập lại trên máy mới | F10 |
| US13 | Là người dùng, tôi muốn cài app lên màn hình chính và mở được khi mất mạng | F11 |
| US14 | Là người dùng, khi cây vàng lá, tôi muốn chọn triệu chứng và nhận gợi ý nguyên nhân cùng cách xử lý, có dẫn nguồn | F13, F18 |
| US15 | Là người dùng, tôi muốn xem biểu đồ chiều cao và ảnh theo thời gian | F14 |
| US16 | Là người mới, tôi muốn trả lời vài câu hỏi để app gợi ý cây phù hợp | F15 |

## 6. Luồng người dùng chính

### Luồng A: Lần đầu sử dụng và trồng cây đầu tiên
1. Mở web lần đầu, thấy màn chào mừng: giới thiệu ngắn, thông báo "Dữ liệu chỉ lưu trên thiết bị này. Hãy sao lưu định kỳ trong Cài đặt" và nút [Bắt đầu]. Màn này chỉ hiện ở lần đầu.
2. Chọn [Xem thư viện] (hoặc [Gợi ý cho tôi] khi đã có F15).
3. Xem chi tiết cây: tổng quan, cần chuẩn bị, các giai đoạn, mục **"Nguồn tham khảo"**.
4. Bấm "Trồng cây này" để mở form: tên (mặc định "<Tên cây> của tôi"), ngày bắt đầu (mặc định hôm nay), cách trồng, vị trí, ảnh.
5. Lưu. App tạo cây, tạo lịch việc, chuyển sang trang chi tiết cây và hiện "Bước tiếp theo".
6. Trang "Hôm nay" hiện việc đầu tiên. Badge hiện số việc.

### Luồng B: Chăm sóc hằng ngày
1. Mở app, vào trang "Hôm nay": việc quá hạn, việc hôm nay, việc sắp tới trong 3 ngày (mặc định thu gọn).
2. Bấm vào một việc để xem hướng dẫn ngắn.
3. Đánh dấu Xong / Bỏ qua / Dời sang mai, có thể hoàn tác.
4. (Tuỳ chọn) Ghi nhật ký.

### Luồng C: Chuyển giai đoạn
1. Trang cây hiển thị ngày dự kiến chuyển giai đoạn và dấu hiệu nhận biết.
2. Đến ngày dự kiến, app tạo việc kiểm tra. Chọn [Đã có] để chuyển giai đoạn, chọn [Chưa] để gia hạn.
3. Người dùng có thể chủ động chuyển giai đoạn bất kỳ lúc nào.

### Luồng D: Sao lưu và chuyển sang máy mới
1. Cài đặt > Dữ liệu > "Xuất dữ liệu" tải về `plant-care-backup-YYYY-MM-DD.json`.
2. Trên máy mới, chọn "Nhập dữ liệu". App hiện tóm tắt file và cảnh báo sẽ thay thế toàn bộ dữ liệu hiện có. Người dùng xác nhận thì nhập.

### Luồng E: Kết thúc / xoá cây
- "Kết thúc": chọn lý do (Đã thu hoạch / Cây chết / Khác), cây chuyển sang tab "Lịch sử".
- "Xoá": xoá vĩnh viễn, phải xác nhận.

### Luồng F (P1): Chẩn đoán
Chọn triệu chứng, trả lời 1-3 câu hỏi. Kết quả gồm nguyên nhân, cách xử lý, mức khẩn cấp, **nguồn tham khảo**, cùng nút [Thêm việc xử lý vào lịch] và [Ghi nhật ký].

## 7. Mô hình dữ liệu (mức khái niệm)

Develop quyết định kiểu dữ liệu cụ thể, nhưng phải đáp ứng các ràng buộc ở mục 7.3 và 7.5.

### 7.1. Nội dung tĩnh (đóng gói cùng app, chỉ đọc)
- **Source** (nguồn, khai báo một lần, tham chiếu bằng id): id, `url` (tuyệt đối, `https://`), `publisher` (tên trang/tổ chức), `title` (tiêu đề bài), `accessedAt` (ngày truy cập, YYYY-MM-DD), `tier` (1 hoặc 2, xem mục 7.5), ngôn ngữ.
- **PlantSpecies**: slug, tên, tên khác, mô tả ngắn, nhóm, ảnh/minh hoạ, cách trồng được hỗ trợ (kèm giai đoạn bắt đầu). Có các **khối thông tin**: tổng quan, ánh sáng, nước/tưới, đất/giá thể, bón phân, thời gian thu hoạch, vật tư cần chuẩn bị. **Mỗi khối có `sources`** (≥ 1 id nguồn).
- **GrowthStage** (thuộc PlantSpecies): thứ tự, tên, mô tả, thời lượng (khoảng ngày), dấu hiệu hoàn thành, lỗi thường gặp, **`sources`**.
- **StageGuideStep** (thuộc GrowthStage): thứ tự, tiêu đề, "làm gì", "vì sao", "dấu hiệu làm đúng", ảnh (tuỳ chọn), **`sources`**.
- **CareTaskTemplate** (thuộc GrowthStage): loại việc, tiêu đề, hướng dẫn ngắn, kiểu lặp và tần suất/thời điểm, liều lượng (nếu có), **`sources`**.
- **Giá trị số có nguồn** (dùng cho mọi con số: số ngày, tần suất, khoảng cách, liều lượng, số giờ nắng...): gồm khoảng `min`-`max`, đơn vị, và danh sách id nguồn. **Khi các nguồn mâu thuẫn:** lưu riêng từng giá trị kèm nguồn tương ứng, không tự chọn một con số (xem R11).
- **Độ khó (1-3):** là phân loại của app, **suy ra từ dữ liệu có nguồn theo một bộ tiêu chí công bố** (ví dụ: thời gian đến thu hoạch, có cần làm giàn hay không, nhạy cảm sâu bệnh...). Bộ tiêu chí được ghi trong `docs/content-sources.md`. Không gán độ khó theo cảm tính.
- **(P1) DiagnosisTree**: triệu chứng, câu hỏi phân nhánh, kết quả (nguyên nhân, cách xử lý, mức khẩn cấp, mẫu việc xử lý). **Mỗi kết quả và mỗi câu hỏi phân nhánh có `sources`**.
- Mỗi gói nội dung có `contentVersion`.

### 7.2. Dữ liệu người dùng (IndexedDB)
- **UserPlant**: id, speciesSlug, tên, ngày bắt đầu, cách trồng, vị trí, id ảnh đại diện, giai đoạn hiện tại, ngày vào giai đoạn, trạng thái (đang trồng / đã thu hoạch / đã chết / khác), lý do và ngày kết thúc.
- **StageHistory**: id, plantId, giai đoạn, ngày vào, ngày ra.
- **CareTask**: id, plantId, id mẫu việc (nếu có), loại, tiêu đề, ngày đến hạn (chỉ ngày), trạng thái (chờ / xong / bỏ qua / đã huỷ), thời điểm hoàn thành, nguồn tạo (tự tạo / từ chẩn đoán / người dùng thêm).
- **JournalEntry**: id, plantId, ngày, ghi chú, chiều cao (cm), danh sách id ảnh, giai đoạn tại thời điểm ghi.
- **Photo**: id, Blob ảnh đã resize, Blob thumbnail, mime, kích thước, thời điểm tạo.
- **AppMeta / Settings**: schemaVersion, đã xem màn chào mừng, thời điểm sao lưu gần nhất.

### 7.3. Ràng buộc để chuẩn bị cho giai đoạn 2
- Mọi id là UUID dạng chuỗi do client tạo.
- Mọi bản ghi người dùng có `createdAt` và `updatedAt` (ISO 8601).
- Quan hệ giữa các bản ghi dùng khoá tham chiếu theo id, không lồng object.
- Có `schemaVersion`. Đổi cấu trúc thì phải có migration.

### 7.4. Quan hệ
```
Source n─n (PlantSpecies block | GrowthStage | StageGuideStep | CareTaskTemplate | Diagnosis node/result)
PlantSpecies 1─n GrowthStage 1─n StageGuideStep
                 GrowthStage 1─n CareTaskTemplate
UserPlant n─1 PlantSpecies (qua slug)
UserPlant 1─n CareTask, 1─n JournalEntry n─n Photo, 1─n StageHistory
```

### 7.5. Chính sách nguồn nội dung (bắt buộc)

**Định nghĩa "nguồn chính thống"** là trang web thuộc một trong các nhóm sau, xếp theo thứ tự ưu tiên:

| Ưu tiên | Nhóm | Ví dụ |
|---|---|---|
| **1** | Cơ quan nhà nước và viện/trường nông nghiệp Việt Nam | Bộ NN&PTNT, nay là Bộ Nông nghiệp và Môi trường (`mae.gov.vn`), các Sở NN&PTNT/Sở Nông nghiệp và Môi trường tỉnh, Trung tâm Khuyến nông quốc gia (`khuyennongvn.gov.vn`) và Trung tâm Khuyến nông các tỉnh, Viện Nghiên cứu Rau quả, Học viện Nông nghiệp Việt Nam, các trường ĐH Nông Lâm |
| **2** | Dịch vụ khuyến nông của các trường đại học quốc tế và tổ chức quốc tế | Các trang extension của trường đại học (`*.edu`), FAO (`fao.org`), RHS (`rhs.org.uk`) |
| **Cấm** | Không bao giờ dùng | Blog cá nhân, trang bán hàng (hạt giống, phân bón, vật tư), diễn đàn, mạng xã hội, báo chí tổng hợp không dẫn nguồn chuyên môn, nội dung do AI tạo, Wikipedia |

**Quy tắc:**
- **S1 - Whitelist:** Danh sách domain được phép là **một file cấu hình trong repo**. Mỗi mục gồm domain, tên tổ chức, tier (1/2) và ghi chú xác minh (vì sao domain này thuộc tổ chức đó). URL hợp lệ khi dùng `https://` và hostname **trùng hoặc là subdomain** của một domain trong whitelist. Chuỗi kiểu `fao.org.evil.com` không hợp lệ.
  - Với ưu tiên 2, **không whitelist chung `*.edu`**. Chỉ whitelist từng subdomain extension cụ thể (vd: trang extension của một trường).
  - Được whitelist chung `*.gov.vn` cho các cơ quan nhà nước Việt Nam, nhưng mỗi nguồn vẫn phải là trang của đơn vị nông nghiệp.
  - Thêm domain mới phải ghi lý do trong file và trong báo cáo nguồn.
- **S2 - Bắt buộc có nguồn:** Mọi khối nội dung liệt kê ở 7.1 phải có `sources` không rỗng. Mọi con số phải truy được về ít nhất 1 nguồn.
- **S3 - Ưu tiên nguồn tiếng Việt tier 1.** Chỉ dùng tier 2 khi tier 1 không có hoặc không đủ thông tin, và ghi lý do trong báo cáo.
- **S4 - Mâu thuẫn:** Các nguồn mâu thuẫn thì ghi lại toàn bộ các giá trị kèm nguồn tương ứng, không tự chọn một con số. Ghi chú mâu thuẫn trong báo cáo nguồn.
- **S5 - Tra cứu thật, không suy diễn:** Nội dung được soạn bằng cách tra cứu web thật (WebSearch, sau đó WebFetch từng trang nguồn). Không dùng kiến thức sẵn có của model để điền thông tin. Thông tin không tìm thấy trong nguồn thì để trống hoặc loại khối đó. **Không bịa, không điền tạm**.
- **S6 - Bản quyền:** Viết lại bằng lời của mình, không chép nguyên đoạn. Mỗi trích dẫn trực tiếp dưới 15 từ và đặt trong ngoặc kép. Không sao chép ảnh từ trang nguồn trừ khi giấy phép cho phép (ghi giấy phép trong báo cáo). Nếu không thì dùng minh hoạ tự tạo hoặc ảnh có giấy phép tự do.
- **S7 - Thông tin bắt buộc của một cây:** cách trồng, ánh sáng, nước/tưới (phải có tần suất dạng số để tạo lịch), các giai đoạn kèm thời lượng, thời gian thu hoạch. Thiếu nguồn cho bất kỳ mục nào thì **loại cây khỏi MVP** và ghi lý do trong báo cáo. Các khối tuỳ chọn (bón phân, lỗi thường gặp...) thiếu nguồn thì bỏ khối đó, không loại cả cây.
- **S8 - Báo cáo nguồn:** `docs/content-sources.md` liệt kê:
  - Từng cây: các link đã dùng (URL tuyệt đối, tổ chức, tiêu đề, ngày truy cập) và khối nội dung dùng từng link.
  - Các mâu thuẫn đã ghi nhận.
  - Các khối bị bỏ vì thiếu nguồn.
  - Các cây bị loại và lý do.
  - Bộ tiêu chí tính độ khó.
  - Các domain đã thêm vào whitelist và lý do.

## 8. Kiến trúc & tech stack (đã chốt)

| Thành phần | Lựa chọn |
|---|---|
| Build/framework | **Vite + React + TypeScript** (SPA) |
| Routing | React Router (client-side). Host tĩnh phải cấu hình fallback về `index.html` |
| UI | Tailwind CSS (có thể thêm component headless như shadcn/ui hoặc Radix) |
| Lưu trữ | IndexedDB qua **Dexie** (hoặc idb) |
| Nội dung thư viện | File JSON/TS tĩnh trong repo + file whitelist nguồn. Validate bằng schema (vd: Zod) trong test và build |
| PWA | Manifest + service worker (vd: vite-plugin-pwa) |
| Test | Vitest (unit) + Playwright (e2e) |
| Deploy | Host tĩnh: Vercel hoặc Netlify (khuyến nghị), GitHub Pages cũng được |

**Vì sao chọn Vite SPA thay vì Next.js static export:** MVP không có server, không cần SSR/API routes. Next.js static export mất phần lớn lợi thế của Next.js nhưng vẫn thêm độ phức tạp. Vite SPA đơn giản hơn, deploy lên host tĩnh nào cũng được và hợp với app offline-first.

**Yêu cầu kiến trúc bắt buộc:**
- **A1 - Repository:** UI và logic nghiệp vụ chỉ truy cập dữ liệu người dùng qua interface repository, mọi phương thức bất đồng bộ (trả Promise). Không component UI nào gọi Dexie/IndexedDB trực tiếp.
- **A2 - Hai implementation:** IndexedDB (dùng thật) và in-memory (dùng cho test), chạy chung một bộ contract test.
- **A3 - Logic thuần:** logic tạo lịch, chuyển giai đoạn, tính hôm nay/quá hạn là module thuần, nhận "ngày hôm nay" làm tham số.
- **A4 - Nội dung tách biệt:** nội dung thư viện truy cập qua module riêng, chỉ đọc.
- **A5 - Không gửi dữ liệu người dùng ra ngoài.** Link nguồn tham khảo ra trang ngoài được phép.

## 9. Yêu cầu phi chức năng

- **UX/ngôn ngữ:** Tiếng Việt, tránh thuật ngữ. Dùng tốt ở chiều rộng 360px. Vùng chạm ≥ 44x44px.
- **Hiệu năng:** Với 20 cây, 300 việc, 200 ảnh, trang "Hôm nay" hiển thị dữ liệu trong < 1s sau khi app đã tải. Lighthouse mobile Performance ≥ 80 cho `/today` và `/library`.
- **Ảnh:**
  - Định dạng nhận: JPEG/PNG/WebP (HEIC nếu trình duyệt giải mã được).
  - Tối đa 10MB mỗi file, 5 ảnh mỗi mục nhật ký.
  - Lưu bản resize (cạnh dài ≤ 1600px) và thumbnail (≤ 400px).
- **Dung lượng:** Hiển thị dung lượng đã dùng. Hết quota thì báo lỗi rõ ràng và không hỏng dữ liệu. App xin persistent storage.
- **Offline:** Sau lần tải đầu, app dùng được đầy đủ khi không có mạng (link nguồn ngoài cần có mạng mới mở được).
- **Bảo mật/riêng tư:**
  - Ghi chú người dùng chỉ hiển thị dạng text.
  - File nhập phải được validate trước khi ghi.
  - Link ngoài mở bằng tab mới với `rel="noopener noreferrer"`.
- **Độ tin cậy nội dung:** Tuân thủ toàn bộ chính sách 7.5.
- **Khả năng truy cập:** Ảnh có alt, form có label, tương phản WCAG AA, Lighthouse Accessibility ≥ 90.
- **Trình duyệt:** Chrome/Edge 2 phiên bản mới nhất, Safari iOS 16+, Chrome Android mới nhất.

## 10. Quy tắc nghiệp vụ (develop và qc dùng chung)

- **R1 - Giai đoạn bắt đầu:** theo cách trồng đã chọn (cấu hình trong nội dung). Nếu ngày bắt đầu ở quá khứ, app đề xuất giai đoạn dự kiến và người dùng xác nhận hoặc chọn lại.
- **R2 - Tạo việc:**
  - Khi vào một giai đoạn, tạo việc từ các CareTaskTemplate của giai đoạn đó.
  - Việc một lần: hạn = ngày vào giai đoạn + N.
  - Việc lặp: tạo trước tối đa 14 ngày tới, mỗi lần mở app thì tạo bù.
- **R3 - Chuyển giai đoạn:**
  - Việc "chờ" của giai đoạn cũ chuyển sang "đã huỷ".
  - Việc đã xong hoặc bỏ qua giữ nguyên.
  - Ghi vào StageHistory.
  - Không chuyển được quá giai đoạn cuối.
- **R4 - Việc kiểm tra chuyển giai đoạn:**
  - Tạo vào ngày (ngày vào giai đoạn + thời lượng min).
  - Chọn [Chưa] thì gia hạn 3 ngày.
  - Quá (thời lượng max + 7 ngày) thì hiện gợi ý "Cây chậm hơn bình thường" (kèm link Chẩn đoán nếu đã có F13).
- **R5 - Quá hạn:** Việc "chờ" có hạn trước hôm nay (theo múi giờ thiết bị) là quá hạn. Việc lặp cùng mẫu chỉ hiển thị 1 lần quá hạn gần nhất. Các lần cũ hơn tự chuyển sang "bỏ qua".
- **R6 - Dời việc:** hạn = hôm nay + 1. Các lần lặp sau không bị lệch.
- **R7 - Cây đã kết thúc:** không tạo việc mới. Việc "chờ" chuyển sang "đã huỷ". Nhật ký chỉ đọc.
- **R8 - Xoá cây:** xoá vĩnh viễn cây cùng mọi dữ liệu con và ảnh không còn ai tham chiếu. Phải xác nhận.
- **R9 - Nhập dữ liệu:** thay thế toàn bộ một cách nguyên tử. Lỗi ở bất kỳ bước nào thì dữ liệu cũ giữ nguyên.
- **R10 - Badge:** = số việc quá hạn (đã áp dụng R5) + số việc "chờ" hôm nay. Bằng 0 thì ẩn.
- **R11 - Dùng giá trị dạng khoảng trong lịch:**
  - Khi tần suất hoặc thời lượng có nguồn là một khoảng (hoặc nhiều giá trị do nguồn mâu thuẫn), **logic lịch dùng cận nhỏ nhất của toàn bộ các giá trị**: tần suất thì khoảng cách ngắn nhất giữa hai lần, thời lượng giai đoạn thì min nhỏ nhất và max lớn nhất.
  - Hướng dẫn hiển thị cho người dùng **ghi đầy đủ khoảng giá trị và nguồn** (vd: "tưới 1-2 lần/ngày theo [nguồn A]; 1 lần/ngày theo [nguồn B]").
  - Đây là quy tắc hiển thị/lập lịch của app, không phải thông tin trồng cây. Lý do chọn cận này: việc tưới thường được hướng dẫn kèm "kiểm tra độ ẩm đất trước khi tưới".

## 11. Task & milestone cho agent develop

Mỗi task là một lượt pipeline riêng (phan-tich ngắn, develop, review, qc).

| Milestone | Task | Kết quả |
|---|---|---|
| **M1 - Nền tảng** | T1, T2, T3a, T3b (T3a/T3b chạy song song với T2 sau T1. T3b chạy sau T3a) | Khung app, tầng dữ liệu, nội dung các cây đủ nguồn và báo cáo nguồn |
| **M2 - Vòng lặp cốt lõi** | T4, T5, T6 | Demo được: chọn cây (thấy nguồn), tạo cây, làm việc hôm nay |
| **M3 - MVP v0.1 (P0)** | T7, T8 | Nhật ký ảnh, sao lưu/khôi phục, PWA. **Phát hành v0.1** |
| **M4 - MVP v0.2 (P1)** | T9, T10 | Chẩn đoán có nguồn, biểu đồ, quiz. **Phát hành v0.2** |
| Giai đoạn 2 | T11+ (mục 12) | Tài khoản Supabase |

**Phụ thuộc công cụ:** Agent làm T3b và T9 **phải có quyền dùng WebSearch và WebFetch**. Nếu thiếu thì dừng lại và báo orchestrator, không soạn nội dung từ kiến thức sẵn có.

**Quy định chung cho QC khi kiểm tra nội dung:**
- **Khối nội dung** là một đơn vị có trường `sources`.
- Mỗi task nội dung (T3b, T9) phải liệt kê tổng số khối, để QC chọn mẫu ngẫu nhiên.
- QC ghi lại danh sách khối đã chọn.

---

### T1 - Khởi tạo dự án & khung app (M1)
**Bao gồm:** Vite + React + TS + Tailwind, lint/format, typecheck, Vitest, Playwright, routing, layout với bottom nav (Hôm nay / Cây của tôi / Thư viện / Cài đặt), placeholder, trang 404 tiếng Việt, README, deploy staging.
**AC:**
- [ ] AC-T1-1: Trên máy sạch, làm theo README thì app chạy được ở localhost, giao diện tiếng Việt.
- [ ] AC-T1-2: Các lệnh lint, typecheck, unit test, e2e test, build đều chạy và pass (mỗi loại có ≥ 1 test mẫu).
- [ ] AC-T1-3: Ở chiều rộng 360px, bottom nav hiện đủ 4 mục, không tràn ngang. Ở ≥ 1024px bố cục không vỡ.
- [ ] AC-T1-4: Staging truy cập được qua HTTPS. Mở trực tiếp hoặc tải lại một URL sâu (vd `/library/rau-muong`) không bị 404 của host.
- [ ] AC-T1-5: URL không tồn tại thì hiện trang 404 tiếng Việt của app.

### T2 - Tầng dữ liệu cục bộ & repository (M1) - F01
**AC:**
- [ ] AC-T2-1: Có interface repository cho dữ liệu ở mục 7.2, mọi phương thức trả Promise. Có 2 implementation: IndexedDB và in-memory.
- [ ] AC-T2-2: Bộ contract test chạy chung cho cả 2 implementation và pass (CRUD, truy vấn việc theo khoảng ngày, xoá cây kéo theo dữ liệu con theo R8).
- [ ] AC-T2-3: Có lint rule hoặc test tự động đảm bảo không file UI/component/page nào import trực tiếp Dexie hoặc API IndexedDB.
- [ ] AC-T2-4: Id là UUID chuỗi. Bản ghi có `createdAt`/`updatedAt`. Có `schemaVersion` và cơ chế migration. Có test migration N lên N+1 giữ nguyên dữ liệu.
- [ ] AC-T2-5: Dữ liệu còn nguyên sau khi tải lại trang và sau khi đóng/mở lại trình duyệt (e2e).
- [ ] AC-T2-6: App xin persistent storage nếu trình duyệt hỗ trợ. IndexedDB không dùng được thì hiện thông báo lỗi rõ ràng, không trắng trang.

### T3a - Schema nội dung, whitelist nguồn & kiểm tra tự động (M1)
**Bao gồm:**
- Schema cho nội dung tĩnh (mục 7.1) gồm Source, `sources` ở mọi khối, giá trị số có nguồn và cách biểu diễn mâu thuẫn.
- File whitelist (S1) với danh sách domain ban đầu, mỗi domain có ghi chú xác minh (đã mở trang chủ và xác nhận domain thuộc tổ chức đó).
- Bộ test validate.
- Một cây mẫu nhỏ (fixture) dùng trong test, không phát hành.

**AC:**
- [ ] AC-T3a-1: Có file whitelist trong repo. Mỗi mục có domain, tên tổ chức, tier, ghi chú xác minh. Không có mục nào là `*.edu` chung chung.
- [ ] AC-T3a-2: Test tự động **FAIL** với từng trường hợp sau (mỗi trường hợp có fixture riêng):
  - (a) một khối bắt buộc thiếu `sources` hoặc `sources` rỗng
  - (b) URL không tuyệt đối (vd `/abc`, `www.x.com/abc`)
  - (c) URL dùng `http://`
  - (d) domain không có trong whitelist
  - (e) domain giả mạo kiểu `fao.org.evil.com`
  - (f) `sources` tham chiếu tới id nguồn không tồn tại
  - (g) Source thiếu `publisher`, `title` hoặc `accessedAt`, hoặc `accessedAt` không đúng định dạng YYYY-MM-DD hay nằm trong tương lai
  - (h) giá trị số không có id nguồn
- [ ] AC-T3a-3: Test **PASS** với fixture hợp lệ, kể cả fixture có giá trị mâu thuẫn từ 2 nguồn.
- [ ] AC-T3a-4: Validate nội dung chạy cả trong lệnh test và lệnh build. Nội dung sai thì build thất bại, thông báo chỉ rõ cây/khối/trường lỗi.
- [ ] AC-T3a-5: Có unit test cho R11: tính tần suất và thời lượng dùng cho lịch từ dữ liệu dạng khoảng và dữ liệu mâu thuẫn.

### T3b - Soạn nội dung thư viện từ nguồn chính thống (M1) - F03
**Bao gồm:**
- Tra cứu web thật cho từng cây ứng viên ở mục 3.3 theo S3 và S5 (WebSearch, sau đó WebFetch từng trang).
- Viết lại nội dung theo S6.
- Điền dữ liệu theo schema T3a.
- Viết báo cáo `docs/content-sources.md` theo S8.
- Loại cây thiếu nguồn theo S7.

**AC:**
- [ ] AC-T3b-1: Toàn bộ nội dung pass bộ validate của T3a: mọi khối có `sources`, mọi URL tuyệt đối, https, đúng whitelist.
- [ ] AC-T3b-2: Có ≥ 6 cây đủ thông tin bắt buộc (S7), mục tiêu ≥ 10. Nếu < 6 thì task dừng với trạng thái cần người dùng quyết định, không phát hành nội dung thiếu.
- [ ] AC-T3b-3: Mỗi cây phát hành có các giai đoạn (≥ 3) kèm thời lượng có nguồn. Mỗi giai đoạn có ≥ 1 bước đủ "làm gì / vì sao / dấu hiệu làm đúng". Giai đoạn có cây trong đất có mẫu việc tưới với tần suất có nguồn. Mỗi cách trồng trỏ tới một giai đoạn bắt đầu hợp lệ.
- [ ] AC-T3b-4: Có `docs/content-sources.md` gồm đủ các mục ở S8. Mọi URL trong file nội dung đều xuất hiện trong báo cáo và ngược lại (có test so khớp tự động).
- [ ] AC-T3b-5: Mọi cây ứng viên không được phát hành đều có trong mục "Cây bị loại" của báo cáo, ghi rõ thiếu thông tin bắt buộc nào.
- [ ] AC-T3b-6: Mọi mâu thuẫn giữa các nguồn được lưu đủ các giá trị kèm nguồn (S4) và liệt kê trong báo cáo.
- [ ] AC-T3b-7: Bản quyền (S6): không có đoạn nào trùng nguyên văn ≥ 15 từ liên tiếp với trang nguồn. Trích dẫn trực tiếp đặt trong ngoặc kép và dưới 15 từ. Không có ảnh lấy từ trang nguồn khi chưa ghi giấy phép.
- [ ] AC-T3b-8: Độ khó của từng cây được tính theo bộ tiêu chí ghi trong báo cáo, và có thể tính lại từ dữ liệu có nguồn.
- [ ] AC-T3b-9: Slug duy nhất, viết thường, không dấu, nối bằng gạch ngang. Văn phong: câu ngắn. Phần "làm gì" của mỗi bước tối đa 3 câu.
- [ ] AC-T3b-10 (QC, thủ công): QC chọn ngẫu nhiên **≥ 20% số khối nội dung** (tối thiểu 10 khối). Với mỗi khối, QC mở từng link, xác nhận trang truy cập được, thuộc tổ chức được ghi, và thông tin trong khối (kể cả con số) **khớp với trang nguồn**. Chỉ một khối không khớp hoặc thông tin không có trong nguồn là **Fail**. QC ghi lại danh sách khối đã kiểm và kết quả.
- [ ] AC-T3b-11 (thủ công): Người dùng xem `docs/content-sources.md` và xác nhận (ghi nhận trong PR hoặc biên bản).

### T4 - Thư viện cây: danh sách, chi tiết & nguồn tham khảo (M2) - F02, F03, F18
**AC:**
- [ ] AC-T4-1: `/library` hiển thị mọi cây đã phát hành với ảnh/minh hoạ, tên, độ khó (1-3), thời gian đến thu hoạch (theo dữ liệu có nguồn, hiển thị dạng khoảng nếu là khoảng), nhu cầu nắng.
- [ ] AC-T4-2: Lọc theo độ khó và nhóm. Tìm theo tên không phân biệt hoa thường và dấu ("rau muong" ra "Rau muống"). Không có kết quả thì hiện thông báo thân thiện.
- [ ] AC-T4-3: `/library/:slug` hiển thị tổng quan, "cần chuẩn bị", cách trồng, các giai đoạn theo thứ tự kèm thời lượng. Mở rộng giai đoạn thì thấy các bước.
- [ ] AC-T4-4: Giá trị có nhiều nguồn mâu thuẫn được hiển thị đủ các giá trị, mỗi giá trị kèm tên nguồn (R11).
- [ ] AC-T4-5: Trang chi tiết có mục **"Nguồn tham khảo"** liệt kê mọi nguồn dùng cho cây đó (tên tổ chức, tiêu đề bài, ngày truy cập). Mỗi link bấm được, mở ở **tab mới** (`target="_blank"`, `rel="noopener noreferrer"`). Mỗi khối nội dung có dấu tham chiếu (vd [1], [2]) trỏ tới đúng nguồn trong danh sách.
- [ ] AC-T4-6: Có test e2e: số link trong "Nguồn tham khảo" của một cây bằng số nguồn duy nhất của cây đó trong dữ liệu, và mọi link có `target="_blank"`.
- [ ] AC-T4-7: Slug không tồn tại hoặc thuộc cây bị loại thì hiện 404 của app.
- [ ] AC-T4-8: Nút "Trồng cây này" mở form tạo cây (T5) với cây đã được chọn sẵn.

### T5 - Cây của tôi, tiến trình, kết thúc/xoá (M2) - F04, F05, F09, F12
**AC:**
- [ ] AC-T5-1: Màn chào mừng chỉ hiện ở lần mở đầu tiên, có thông báo dữ liệu chỉ lưu trên máy này. Bấm [Bắt đầu] rồi thì không hiện lại.
- [ ] AC-T5-2: Form tạo cây:
  - Giá trị mặc định: tên "<Tên cây> của tôi", ngày = hôm nay.
  - Chỉ hiện các cách trồng cây đó hỗ trợ.
  - Ngày bắt đầu không được sau hôm nay quá 30 ngày hoặc trước hôm nay quá 365 ngày.
  - Tên 1-50 ký tự.
  - Sai thì báo lỗi tại trường.
- [ ] AC-T5-3: Giai đoạn ban đầu tuân thủ R1, kể cả khi ngày bắt đầu ở quá khứ.
- [ ] AC-T5-4: `/my-plants` có tab "Đang trồng" (ảnh, tên, giai đoạn, "Ngày thứ N", thanh tiến độ) và tab "Lịch sử". Chưa có cây thì hiện CTA tới thư viện.
- [ ] AC-T5-5: Trang chi tiết cây hiển thị giai đoạn hiện tại, các bước của giai đoạn, ngày dự kiến chuyển giai đoạn, việc sắp tới, các nút Chuyển giai đoạn / Ghi nhật ký / Sửa / Kết thúc / Xoá, và link "Xem nguồn tham khảo" tới trang thư viện của cây đó.
- [ ] AC-T5-6: Chuyển giai đoạn tuân thủ R3 (có unit test).
- [ ] AC-T5-7: Kết thúc cây tuân thủ R7. Xoá cây tuân thủ R8: sau khi xoá, URL cũ trả về 404 và storage không còn dữ liệu con hay ảnh (có test).
- [ ] AC-T5-8: Sửa được tên, vị trí, ảnh đại diện. Sửa không làm thay đổi lịch việc.

### T6 - Lịch chăm sóc & "Việc hôm nay" (M2) - F06, F07
**AC:**
- [ ] AC-T6-1: Logic lịch tuân thủ R2-R6, R10 và R11. Có unit test cho từng quy tắc và các trường hợp biên:
  - chuyển giai đoạn giữa chừng
  - việc lặp qua ranh giới tháng/năm
  - ngày bắt đầu ở quá khứ
  - cây đã kết thúc
  - 20 ngày không mở app
  - tần suất dạng khoảng hoặc mâu thuẫn
- [ ] AC-T6-2: `/today` là trang mặc định khi có ≥ 1 cây. Trang có 3 nhóm: Quá hạn, Hôm nay, Sắp tới (3 ngày, mặc định thu gọn). Mỗi việc có tên cây, biểu tượng loại việc, tiêu đề. Bấm vào thì xem hướng dẫn ngắn.
- [ ] AC-T6-3: Xong / Bỏ qua / Dời sang mai cập nhật ngay và vẫn đúng sau khi tải lại trang. "Xong" và "Bỏ qua" hoàn tác được trong ≥ 5 giây.
- [ ] AC-T6-4: "Hôm nay" tính theo múi giờ thiết bị. Test: Asia/Ho_Chi_Minh lúc 00:30 thì thấy việc của ngày mới. Ngày đến hạn không lệch khi thiết bị ở UTC.
- [ ] AC-T6-5: Badge đúng theo R10 và cập nhật ngay khi đánh dấu việc.
- [ ] AC-T6-6: Trạng thái rỗng: có cây nhưng không có việc thì hiện "Hôm nay cây không cần gì, nghỉ ngơi nhé". Chưa có cây thì hiện CTA tới thư viện.
- [ ] AC-T6-7: Người dùng tự thêm được việc (tiêu đề, ngày, cây).
- [ ] AC-T6-8: Luồng C hoạt động theo R4 (e2e).

### T7 - Nhật ký & ảnh (M3) - F08
**AC:**
- [ ] AC-T7-1: Mục nhật ký gồm ngày (mặc định hôm nay, không được ở tương lai), ghi chú ≤ 2000 ký tự, chiều cao 0-1000 cm (tuỳ chọn), 0-5 ảnh. Phải có ít nhất ghi chú hoặc ảnh.
- [ ] AC-T7-2: File sai định dạng hoặc > 10MB thì báo lỗi cho từng file, không crash. Các file hợp lệ khác vẫn được lưu.
- [ ] AC-T7-3: Ảnh được resize (cạnh dài ≤ 1600px) và có thumbnail. Có test kiểm tra kích thước.
- [ ] AC-T7-4: Timeline sắp theo ngày giảm dần, có nhãn giai đoạn, xem ảnh phóng to được. Sửa/xoá được mục nhật ký. Ảnh không còn tham chiếu thì bị xoá.
- [ ] AC-T7-5: Trên điện thoại chụp được ảnh bằng camera hoặc chọn từ thư viện ảnh (kiểm tra thủ công trên Chrome Android và Safari iOS).
- [ ] AC-T7-6: Ghi chú chứa HTML/script được hiển thị nguyên văn, không thực thi.
- [ ] AC-T7-7: Hết dung lượng thì báo lỗi kèm gợi ý sao lưu/xoá bớt, và dữ liệu đã có không bị hỏng.

### T8 - Sao lưu, khôi phục, quản lý dữ liệu & PWA (M3) - F10, F11
**AC:**
- [ ] AC-T8-1: Xuất ra `plant-care-backup-YYYY-MM-DD.json` chứa `schemaVersion`, `exportedAt`, toàn bộ dữ liệu người dùng và ảnh.
- [ ] AC-T8-2: Round-trip: tạo dữ liệu mẫu (≥ 3 cây, việc ở nhiều trạng thái, nhật ký có ảnh), xuất, xoá toàn bộ, nhập lại. Dữ liệu giống hệt ban đầu, kể cả ảnh (so sánh tự động).
- [ ] AC-T8-3: Trước khi nhập, app hiện tóm tắt (số cây, số mục nhật ký, số ảnh, ngày xuất) và cảnh báo thay thế toàn bộ, người dùng phải xác nhận. Nhập tuân thủ R9.
- [ ] AC-T8-4: Các file sau đều báo lỗi rõ ràng và dữ liệu hiện có không đổi (có test cho từng trường hợp):
  - không phải JSON
  - sai schema
  - bị cắt cụt
  - `schemaVersion` mới hơn app

  File có `schemaVersion` cũ hơn thì được migrate rồi nhập.
- [ ] AC-T8-5: "Xoá toàn bộ dữ liệu" phải xác nhận 2 bước (vd gõ "XOÁ"). Sau khi xoá, app về trạng thái như lần đầu mở.
- [ ] AC-T8-6: Cài đặt > Dữ liệu hiện dung lượng đã dùng, thời điểm sao lưu gần nhất, trạng thái persistent storage.
- [ ] AC-T8-7: Nhắc sao lưu: có ≥ 1 cây và chưa sao lưu lần nào hoặc lần gần nhất đã quá 14 ngày thì hiện banner trên "Hôm nay". Tắt banner thì 7 ngày sau mới hiện lại.
- [ ] AC-T8-8: Lighthouse xác nhận PWA cài đặt được. Ngắt mạng rồi tải lại vẫn mở được app và xem/sửa được dữ liệu (e2e offline).
- [ ] AC-T8-9: Có bản mới thì hiện thông báo cập nhật và tải lại được. Cập nhật không làm mất dữ liệu.

### T9 - Chẩn đoán vấn đề thường gặp có nguồn (M4, P1) - F13, F18
**Bao gồm:**
- Tra cứu web thật theo S3, S5 và S6 cho các triệu chứng phổ biến trên các cây đã phát hành.
- Dữ liệu cây quyết định theo schema có `sources` ở mọi câu hỏi phân nhánh và mọi kết quả.
- Cập nhật `docs/content-sources.md` (phần Chẩn đoán).
- UI chẩn đoán.

**AC:**
- [ ] AC-T9-1: Bộ validate của T3a được mở rộng cho dữ liệu chẩn đoán. Test **FAIL** khi:
  - một câu hỏi phân nhánh hoặc kết quả thiếu `sources`
  - URL không tuyệt đối hoặc không phải https
  - domain không thuộc whitelist
- [ ] AC-T9-2: Test cấu trúc: không có nhánh cụt, không có vòng lặp, mọi đường đi kết thúc ở một kết quả, tối đa 3 câu hỏi trên mỗi đường.
- [ ] AC-T9-3: Mục tiêu ≥ 6 triệu chứng (vàng lá, héo, đốm lá, sâu/côn trùng, cây vươn dài yếu, không ra hoa/quả), tối thiểu 4. Mỗi triệu chứng dẫn tới ≥ 2 kết quả. Triệu chứng hoặc kết quả không tìm được nguồn thì bị loại và ghi lý do trong báo cáo (không bịa, không điền tạm).
- [ ] AC-T9-4: Kết quả hiển thị:
  - nguyên nhân, các bước xử lý, mức khẩn cấp
  - dòng "Đây là gợi ý tham khảo"
  - nút "Thêm việc xử lý vào lịch" (tạo CareTask nguồn "từ chẩn đoán", hiện trong "Hôm nay")
  - nút "Ghi nhật ký"
- [ ] AC-T9-5: Trang kết quả chẩn đoán có mục **"Nguồn tham khảo"** với link bấm được, mở tab mới (`target="_blank"`, `rel="noopener noreferrer"`), ghi tên tổ chức, tiêu đề, ngày truy cập. Có test e2e kiểm tra.
- [ ] AC-T9-6: Mức khẩn cấp phải dựa trên mô tả trong nguồn hoặc theo bộ tiêu chí ghi trong báo cáo, không gán theo cảm tính.
- [ ] AC-T9-7: Quay lại câu trước và làm lại từ đầu đều được.
- [ ] AC-T9-8: Báo cáo nguồn có phần "Chẩn đoán" liệt kê link theo từng triệu chứng/kết quả, các mục bị loại và lý do. Mọi URL trong dữ liệu chẩn đoán đều có trong báo cáo (test so khớp tự động).
- [ ] AC-T9-9: Bản quyền theo S6, kiểm tra như AC-T3b-7.
- [ ] AC-T9-10 (QC, thủ công): QC chọn ngẫu nhiên ≥ 20% số khối chẩn đoán (tối thiểu 5 khối), mở link và đối chiếu thông tin có khớp với trang nguồn không. Chỉ một khối không khớp là Fail.
- [ ] AC-T9-11 (thủ công): Người dùng xem phần Chẩn đoán trong `docs/content-sources.md` và xác nhận.

### T10 - Tăng trưởng, quiz gợi ý, hoàn thiện (M4, P1) - F14, F15
**AC:**
- [ ] AC-T10-1: Có biểu đồ chiều cao theo ngày. Có ít hơn 2 điểm dữ liệu thì hiện hướng dẫn "Ghi chiều cao để xem biểu đồ".
- [ ] AC-T10-2: Xem được ảnh của một cây theo thứ tự thời gian, có ngày và giai đoạn.
- [ ] AC-T10-3: Quiz có 3 câu (giờ nắng, thời gian chăm sóc, nhóm cây muốn trồng). Kết quả là đúng 3 cây (hoặc ít hơn nếu thư viện không đủ cây phù hợp), sắp theo độ khó tăng dần. Logic lọc chỉ dùng dữ liệu có nguồn (nhu cầu nắng, thời gian). Có unit test.
- [ ] AC-T10-4: E2E luồng A pass. Người thử nghiệm thao tác thủ công hoàn thành trong ≤ 3 phút.
- [ ] AC-T10-5: Lighthouse mobile cho `/today` và `/library`: Performance ≥ 80, Accessibility ≥ 90.

## 12. Lộ trình giai đoạn 2: Tài khoản với Supabase (định hướng, không làm trong MVP)

- **Mục tiêu:** đăng nhập để dữ liệu không phụ thuộc một thiết bị và đồng bộ được giữa nhiều máy.
- **Cách tiếp cận:** viết implementation Supabase cho các interface repository (Postgres, Storage, Auth). UI giữ nguyên nhờ A1.
- **Task dự kiến:**
  - T11: Supabase Auth, schema Postgres + Row Level Security, bucket ảnh riêng tư.
  - T12: Supabase repository chạy qua cùng bộ contract test ở AC-T2-2.
  - T13: Lần đăng nhập đầu thì đẩy dữ liệu cục bộ lên tài khoản (tận dụng định dạng export của T8).
  - T14: Đồng bộ offline/online và xử lý xung đột theo `updatedAt`.
  - Sau đó mới xét nhắc việc qua email/push và script kiểm tra link nguồn.
- **MVP phải giữ:** các ràng buộc ở mục 7.3 và A1-A3.

## 13. Giả định & Rủi ro

### Giả định
- Một thiết bị tương ứng một người dùng. Thực tế dưới 50 cây.
- Không có backend nên không thu thập số liệu sử dụng. Thước đo thành công được đo bằng kiểm thử thủ công với người dùng thật.
- Agent làm T3b và T9 có quyền dùng WebSearch và WebFetch (mục 11).

### Rủi ro
- **Mất dữ liệu (cao):**
  - Dữ liệu chỉ nằm trên trình duyệt, mất khi đổi máy, xoá dữ liệu duyệt web hoặc dùng chế độ ẩn danh.
  - Safari/iOS có thể tự xoá dữ liệu của website không được dùng trong 7 ngày nếu chưa cài lên màn hình chính.
  - Giảm thiểu: cảnh báo ở màn chào mừng (F12), xin persistent storage, PWA (F11), nhắc sao lưu (AC-T8-7), xuất/nhập JSON (F10). Giải pháp triệt để là tài khoản ở giai đoạn 2.
- **Ít nguồn chính thống tiếng Việt cho cây gia vị (cao):** Nguồn chính thống tiếng Việt cho các cây gia vị như rau răm, tía tô, hành lá, bạc hà có thể ít, hoặc thiếu con số cụ thể (tần suất tưới, thời lượng giai đoạn). Hướng xử lý: dùng thêm nguồn ưu tiên 2 (extension quốc tế, FAO, RHS) theo S3. Vẫn không đủ thì loại cây đó khỏi MVP (S7). Hệ quả có thể là thư viện ít hơn 10 cây, ngưỡng dừng là 6 cây (mục 3.3).
- **Link chết theo thời gian (trung bình):** Trang nguồn có thể bị xoá hoặc đổi URL, nhất là khi cổng thông tin cơ quan nhà nước được sắp xếp lại. Ví dụ: Bộ NN&PTNT đã hợp nhất thành Bộ Nông nghiệp và Môi trường với cổng mới `mae.gov.vn`. Hướng xử lý: luôn lưu `accessedAt` để biết thời điểm thông tin còn đúng. Giai đoạn sau thêm script kiểm tra link định kỳ và quy trình cập nhật nguồn.
- **Nguồn không phù hợp điều kiện ban công/chậu:** Nhiều tài liệu khuyến nông viết cho sản xuất ngoài đồng ruộng (liều phân theo ha, khoảng cách luống). Không được tự quy đổi khi không có nguồn. Chỉ đưa vào thông tin áp dụng được, hoặc ghi rõ phạm vi áp dụng. Thiếu thông tin bắt buộc thì loại cây theo S7.
- **Chi phí tra cứu nội dung:** T3b và T9 tốn nhiều lượt tra cứu. Nên làm từng nhóm cây và commit theo từng cây để QC kiểm tra dần.
- **File sao lưu lớn:** ảnh mã hoá trong JSON có thể làm file lên tới hàng chục MB. Đã giảm bằng resize. Có thể chuyển sang ZIP ở bản sau.
- **Quota lưu trữ:** giới hạn dung lượng khác nhau theo trình duyệt. Giảm bằng resize, hiển thị dung lượng, báo lỗi rõ.
- **Không nhắc ngoài app:** chấp nhận có chủ đích. Giảm thiểu bằng PWA, badge, gộp việc quá hạn (R5).
- **Ảnh minh hoạ:** chỉ dùng ảnh có giấy phép phù hợp (S6), nếu không thì dùng icon/minh hoạ tự tạo.
- **Lịch cứng nhắc:** không tính thời tiết/mùa. R11 chọn khoảng cách ngắn nhất giữa hai lần và hiển thị đủ khoảng giá trị để người dùng tự điều chỉnh theo thực tế.
- **Chẩn đoán sai (P1):** cây quyết định đơn giản có thể chẩn đoán sai. Có ghi rõ "gợi ý tham khảo" và dẫn nguồn (AC-T9-4, AC-T9-5).
