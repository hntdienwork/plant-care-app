# Review T5 - Cây của tôi, tiến trình, kết thúc/xoá (vòng 1)

- Nhánh: `feature/t5-cay-cua-toi`, commit được review: `d4c40b9` (diff `git diff main...HEAD`: 56 file, +6221/-86).
- Đầu vào: `01-phan-tich.md`, `02-develop-log.md`.

**STATUS: APPROVED**

## 1. Lệnh đã chạy thật

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Pass (exit 0, `--max-warnings=0`). |
| `npm run typecheck` | Pass (exit 0). |
| `npm test` | Pass: 41 file, 821 test. |
| `npm run build` | Pass (typecheck + `vite build`). Có cảnh báo của Vite: chunk 501.74 kB > 500 kB (xem góp ý G1). |
| `npm run test:e2e` | Pass: 385 passed, 20 skipped, 0 failed (2.4 phút). |
| `npx prettier --check .` | Pass. |

Số skip: T4 ghi 18 skip (đều của spec T2). Nay 20 = 18 cũ + 2 skip của test AC-T5-9b (chỉ chạy ở `desktop-1024`, 2 viewport còn lại skip). Không skip mới nào trong spec cũ.

## 2. Kiểm tra các điểm điều phối yêu cầu

- **Không bịa thông tin chăm sóc:** tên giai đoạn, mô tả, bước, dấu hiệu, cách trồng, thời lượng đều lấy qua `getPlant` (`src/content/library.ts`). Con số app tự tính chỉ là ngày thứ N, k/n, ngày dự kiến (R11), giai đoạn đề xuất (R1). Test AC-17 của T4 (`tools/content/t4-boundaries.test.ts`) quét cả file mới và pass; grep thêm không thấy tên cây/slug/số liệu chăm sóc viết cứng trong `src/pages`, `src/components/my-plants`, `src/app`, `src/features`.
- **Cây không có `water.frequency`:** `src/pages/PlantDetailPage.tsx:338-350` chỉ hiện ghi chú "Chưa có lịch tưới tự động cho cây này." + link thư viện, không có con số. `createPlant` (`src/features/my-plants/plant-service.ts:64-103`) không tạo CareTask nào; e2e AC-T5-2g xác nhận 0 CareTask qua hook, AC-T5-5d xác nhận ghi chú tưới không có chữ số.
- **Test cũ:** chỉ đổi import sang `./fixtures` và các kỳ vọng phân tích mục 2/FR-40 yêu cầu (`helpers.ts` ROUTES, `routing.spec.ts`, `t4-thu-vien-cay.spec.ts` AC-27, `qc-t4-independent.spec.ts` AC-26/27, `routes.test.tsx`). Ý kiểm cũ vẫn giữ (deep link + reload không lỗi JS/CSS, nav fixed, 404 app, mục cha active); kỳ vọng mới chặt hơn (thêm ca cây thật, ca uuid lạ, `/my-plants/abc/edit`). Không xoá, không `skip`, không `only`.
- **R1** (`src/domain/plant-progress.ts:107-159`): cộng dồn `minDays` từ giai đoạn bắt đầu, đề xuất mốc muộn nhất ≤ hôm nay, không vượt giai đoạn cuối, không lùi trước giai đoạn bắt đầu; ngày vào = min(mốc, hôm nay); ngày bắt đầu ≥ hôm nay → giai đoạn bắt đầu. Unit AC-T5-3a đủ ca, e2e AC-T5-3b pass.
- **R3** (`src/domain/plant-lifecycle.ts:93-145`, dịch vụ `plant-service.ts:139-166`): chỉ chuyển k→k+1; huỷ đúng việc pending cùng cây + cùng giai đoạn cũ (`completedAt` null); đóng lịch sử mở, tạo lịch sử mới; từ chối giai đoạn cuối / cây kết thúc / chưa tới ngày / giai đoạn lạ, không đổi dữ liệu. Unit AC-T5-6a/6b/6c (so sánh sâu) pass.
- **R7** (`plant-lifecycle.ts:145-188`, `plant-service.ts:172-196`): huỷ MỌI việc pending của cây, đóng lịch sử mở, `endReason` chỉ khi "Khác" + ghi chú không rỗng (đã trim/NFC), từ chối kết thúc lần hai. Ghi chú ≤ 100 ký tự kiểm ở `EndPlantDialog.tsx:36-43`. Unit AC-T5-7a pass.
- **R8:** `deletePlant` gọi đúng `plants.delete` (transaction của repository, contract test T2). E2E AC-T5-7c kiểm qua hook: không còn UserPlant/StageHistory/CareTask/JournalEntry của cây, `photos.getMany` với ảnh đại diện + ảnh nhật ký trả rỗng, cây khác và ảnh của nó còn; goto/reload/Back URL cũ → 404 app. Unit AC-T5-7d pass.
- **Ảnh khi sửa:** repository `plants.update` tự xoá ảnh cũ mồ côi (`createRepositories.ts:195-196`); `editPlant` dọn ảnh mới khi cập nhật lỗi.

## 3. Ý kiến về 7 điểm develop nêu ở mục 0

1. Fixture bỏ màn chào mừng dùng chung và áp cho `qc-t4-independent`: chấp nhận. FR-40 yêu cầu sửa spec đó; chỉ đổi import + 2 kỳ vọng. Spec F12 (`t5-chao-mung.spec.ts`) không dùng fixture, đúng yêu cầu.
2. Không có transaction nhiều bảng, hoàn tác best effort: chấp nhận, đúng RR2. Thứ tự ghi hợp lý (ảnh → cây → lịch sử; huỷ việc → đóng lịch sử → tạo lịch sử → cập nhật cây), có test lỗi từng bước.
3. Đọc Settings lỗi thì cho vào app: chấp nhận (AppRoot đã xử lý lỗi mở DB trước đó; không chặn người dùng vì màn giới thiệu).
4. `onMouseDown preventDefault` ở nút Lưu: chấp nhận. Click/Enter/bàn phím vẫn submit; kiểm khi bấm Lưu vẫn chạy đầy đủ.
5. Ảnh lưu JPEG: chấp nhận, trong phạm vi FR-30 (không quy định định dạng lưu).
6. Hash `#nguon-tham-khao`: tồn tại (`src/components/library/PlantDetail.tsx:49`), FR-29 cho phép.
7. "Đã thêm cây." trong history state: chấp nhận, xem góp ý G2.

## 4. Checklist tiêu chí nghiệm thu

| AC | Kết quả | Dẫn chứng |
|---|---|---|
| AC-T5-1a, 1b | Pass | e2e `t5-chao-mung.spec.ts` |
| AC-T5-1c | Pass | `src/app/WelcomeGate.test.tsx` |
| AC-T5-2a | Pass | e2e `t5-form` AC-T5-2a; `routes.test.tsx` |
| AC-T5-2b | Pass | e2e (nhãn đọc từ JSON) + `NewPlantForm.test.tsx` (fixture 2 cách trồng) |
| AC-T5-2c, 2d | Pass | `src/domain/plant-form.test.ts` |
| AC-T5-2e | Pass | e2e (0 cây qua hook, `aria-invalid`, lỗi dưới trường) |
| AC-T5-2f | Pass | e2e × 4 URL; `routes.test.tsx` |
| AC-T5-2g | Pass | e2e (1 UserPlant, 1 StageHistory mở, 0 CareTask, Back không về form; navigate `replace`) |
| AC-T5-2h | Pass | e2e; guard `savingRef` `NewPlantForm.tsx:120,139` |
| AC-T5-2i | Pass | `NewPlantForm.test.tsx`, `plant-service.test.ts` |
| AC-T5-3a | Pass | `plant-progress.test.ts` |
| AC-T5-3b | Pass | e2e `t5-form` |
| AC-T5-3c | Pass | [R] `NewPlantForm.tsx:273-300` chỉ hiện tên giai đoạn + chú thích, không hiện mốc/tổng ngày |
| AC-T5-4a, 4b, 4c, 4f | Pass | e2e `t5-list.spec.ts` |
| AC-T5-4d, 4e | Pass | `plant-progress.test.ts`, `local-date.test.ts` (3 TZ) |
| AC-T5-5a, 5b, 5d, 5e | Pass | e2e `t5-detail.spec.ts` |
| AC-T5-5c | Pass | `plant-progress.test.ts` |
| AC-T5-5f | Pass | e2e + `routes.test.tsx` |
| AC-T5-5g | Pass | [R] dùng `GuideStep` T4; AC-17 T4 pass |
| AC-T5-6a, 6b, 6c | Pass | `plant-service.test.ts`, `plant-lifecycle.test.ts` |
| AC-T5-6d | Pass | e2e `t5-actions` |
| AC-T5-7a, 7d | Pass | `plant-service.test.ts` |
| AC-T5-7b, 7c | Pass | e2e `t5-actions` |
| AC-T5-8a, 8b, 8c | Pass | e2e + `plant-service.test.ts` |
| AC-T5-9a | Pass | `image-size.test.ts` |
| AC-T5-9b | Pass | e2e `t5-form` (desktop-1024) |
| AC-T5-10, 11, 12, 13, 16 | Pass | e2e T5 (cuộn ngang, vùng chạm, XSS, console/origin ngoài, 20 cây 536 ms) |
| AC-T5-14 | Pass | `tools/content/t5-domain-purity.test.ts`, lint boundary T2 |
| AC-T5-15 | Pass | mục 2 ở trên |
| AC-T5-17 | Pass | mục 1; không sửa `src/content/data/**`, whitelist, `docs/content-sources.md`, `src/data/**` |
| AC-T4-8 | Pass (đóng) | AC-T5-2a, 2g |

## 5. Góp ý không chặn

- **G1** `npm run build`: bundle chính 501.74 kB vượt ngưỡng cảnh báo 500 kB của Vite. Không vi phạm AC (AC-T5-17 chỉ yêu cầu lint không cảnh báo), nhưng nên theo dõi; T6/T7 có thể tách route bằng `lazy`.
- **G2** `src/pages/PlantDetailPage.tsx:161,208-213`: cờ `created` nằm trong `history.state` nên "Đã thêm cây." còn hiện sau khi tải lại, và sau khi chuyển giai đoạn ngay trên trang (lúc đó "Bước tiếp theo" là bước 1 của giai đoạn mới). Có thể xoá state (navigate `replace` không state) sau lần hiển thị đầu hoặc khi có thao tác. Tương tự với `flash` sau khi xoá ở `MyPlantsPage.tsx:51`.
- **G3** `PlantDetailPage.tsx:61`, `MyPlantsPage.tsx:52`, `NewPlantForm.tsx:50`: "hôm nay" cố định lúc mở trang; để trang mở qua nửa đêm thì ngày thứ N/ngày chuyển dùng ngày cũ đến khi tải lại. Chấp nhận được cho MVP, T6 (trang Hôm nay) nên cân nhắc.
- **G4** `src/app/WelcomeGate.tsx:66-73`: câu giới thiệu nhắc "nhật ký" trong khi tính năng nhật ký chưa có (T7). Không sai FR-6 nhưng có thể gây kỳ vọng sớm.
- **G5** `src/features/my-plants/plant-service.ts:172-196`: `endPlant` không tự kiểm độ dài ghi chú (đang dựa vào `EndPlantDialog`). Nếu sau này có nơi gọi khác, nên kiểm thêm ở dịch vụ hoặc `planEndPlant`.
