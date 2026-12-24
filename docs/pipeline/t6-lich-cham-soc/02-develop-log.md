# Develop log T6 - Lịch chăm sóc và Việc hôm nay (vòng 1)

Nhánh: `feature/t6-lich-cham-soc`. Phân tích: `01-phan-tich.md` (FR-1 … FR-34, AC-T6-1 … AC-T6-16, Q1-Q24).

## 0. Cảnh báo / điểm cần review chú ý

1. **ĐÃ QUYẾT ĐỊNH (orchestrator): cho sửa `20` thành `30`, ý kiểm tra không đổi. Nội dung gốc:** 1 test cũ fail mà bảng mục 6 không liệt kê:** `tests/e2e/storage-errors.spec.ts:108` (3 viewport) viết cứng DB version gốc `20` làm "DB mới hơn app". FR-2 bắt buộc `CURRENT_SCHEMA_VERSION = 2`, tức version gốc 20, nên `20` không còn là "mới hơn" và app báo "Không thể lưu dữ liệu…" (DB version 2 nhưng trống bảng). Không thể vừa đạt FR-2 vừa để test này pass. Vì AC-T6-15 chỉ cho sửa test theo bảng nên **chưa sửa**. Đề xuất: đổi `20` thành `30` ở lệnh `open`, ở kỳ vọng cuối và chú thích. Ý kiểm này đang được giữ bằng spec mới `tests/e2e/t6-schema.spec.ts` (version 30, pass). Do đó AC-T6-15/16 chưa đạt trọn vẹn cho tới khi có quyết định.
2. **`NewPlantForm.test.tsx` ~156** ("0 CareTask sau khi lưu") cũng không có trong bảng. Test vẫn pass và không bị sửa, vì form chỉ tạo lịch khi nằm trong `ScheduleProvider` (app thật luôn có, test này render form riêng lẻ). Việc tạo lịch qua form được kiểm ở e2e AC-T6-9e.
3. **Migration (RR1):** sau khi mở bằng bản này, DB lên version 2. Phát hành lại bản cũ sẽ báo `SCHEMA_TOO_NEW`.
4. **`occurrenceDate` không cập nhật được** qua `careTasks.update` (lỗi `VALIDATION`), để giữ đúng "không đổi khi dời" (FR-1).
5. **Hai tab cùng xác nhận chuyển giai đoạn:** thêm kiểm tra "giai đoạn đang hiển thị". Tab bấm sau bị từ chối, không nhảy thêm một giai đoạn. Phân tích không nêu, thêm vì chuyển giai đoạn không lùi lại được. Hai lần chuyển đúng cùng lúc vẫn có giới hạn RR2 của T5 (không có transaction nhiều bảng).
6. **Ghi chú tưới (FR-23)** xét đúng theo `water.frequency` như phân tích. Nếu sau này một cây có `water.frequency` nhưng giai đoạn hiện tại không có mẫu việc tưới, ghi chú sẽ không hiện dù không có việc tưới. Dữ liệu hiện tại chưa có trường hợp này.
7. **Dời và [Chưa]** có thông báo ngày mới (không có Hoàn tác, đúng Q16). Phân tích không yêu cầu thông báo này.
8. Engine lặp (R2, R5, R6) chỉ được kiểm bằng fixture/seed vì nội dung thật chưa có mẫu việc (RR4).

## 1. File đã thêm/sửa

### Thêm (mã)
| File | Nội dung |
|---|---|
| `src/domain/care-schedule.ts` | Engine thuần: `planMissingTasks` (R2, R4, R11), `supersededTasks` (R5), `groupTasks`, `dueCount` (R10), `isStageSlow`, `hasStrayTasks`. |
| `src/domain/task-form.ts` | Kiểm tên việc và ngày của hộp thoại Thêm việc. |
| `src/features/schedule/schedule-service.ts` | Đồng bộ một cây / mọi cây, Xong, Bỏ qua, Dời, [Chưa], thêm việc. |
| `src/features/schedule/schedule-store.ts` | Trạng thái dùng chung: hôm nay, việc, badge, thông báo hoàn tác 8 giây, theo dõi nửa đêm/visible/focus, xếp hàng đồng bộ. |
| `src/features/schedule/ScheduleProvider.tsx`, `schedule-context.ts` | Nối store với React. Đặt trong `AppLayout` nên giữ nguyên khi chuyển trang. |
| `src/components/schedule/*` | `TaskItem`, `TaskGuide`, `TaskTypeIcon`, `AddTaskDialog`, `NoticeBar`. |

### Sửa (mã)
| File | Thay đổi |
|---|---|
| `src/data/repositories/types.ts`, `validation.ts`, `schema.ts`, `createRepositories.ts`, `README.md` | CareTask thêm `occurrenceDate`, `autoSkipped`; version 2 + migration; thêm `applyGenerated` (chống trùng, kiểm cây/giai đoạn, huỷ việc lạc giai đoạn trong một transaction), `updatePending`, `restorePending`. Không đổi phương thức cũ. |
| `src/features/my-plants/plant-service.ts` | Tạo lịch sau tạo cây/chuyển giai đoạn (lỗi thì bỏ qua), R4 thành `done` khi [Đã có], huỷ việc chỉ áp cho việc còn pending. |
| `src/pages/TodayPage.tsx` | Trang thật. |
| `src/pages/PlantDetailPage.tsx`, `MyPlantsPage.tsx` | "Hôm nay" động, số việc quá hạn, gợi ý chậm. |
| `src/app/AppLayout.tsx`, `BottomNav.tsx`, `routes.tsx` | Provider, thông báo, badge. |
| `src/components/my-plants/NewPlantForm.tsx` | Tạo lịch khi lưu, cập nhật badge. |
| `src/components/library/SourceRefs.tsx`, `source-numbering.ts` | `basePath` tuỳ chọn để dấu [n] ở trang Hôm nay trỏ về trang thư viện. Trang thư viện không đổi. |
| `src/lib/my-plants-format.ts` | Chữ hạn việc, ghi chú. |
| `vite.config.ts` | Chunk `vendor` (Q23), tải cùng lúc bằng `modulepreload`. |
| `README.md`, `src/domain/README.md` | Cập nhật mô tả. |

### Test cũ đã sửa (chỉ theo bảng mục 6)
`t5-form.spec.ts`, `t5-detail.spec.ts`, `qc-t5-independent.spec.ts` (và `t5-helpers.ts`: thêm `minDays`), `plant-service.test.ts` (chỉ thêm ca), `routes.test.tsx`, `repositoryContract.ts`, `data-persistence.spec.ts`, `migration.test.ts`. Không xoá, không thêm `skip`.

### Test mới
`care-schedule.test.ts`, `task-form.test.ts`, `schedule-service.test.ts`, `TodayPage.test.tsx`, `t6-helpers.ts`, `t6-today.spec.ts`, `t6-stage-check.spec.ts`, `t6-ngay-nfr.spec.ts`, `t6-schema.spec.ts`.

## 2. Bảng AC → bằng chứng

| AC | Bằng chứng |
|---|---|
| 1a-1f, 1k, 1l, 1o | `care-schedule.test.ts` (dữ liệu thật ở 1e). |
| 1g, 1h, 1i, 1j, 1m, 1n | `schedule-service.test.ts`; 1h, 1j thêm e2e `t6-today` "R5 với dữ liệu thật của DB". |
| 9a | `migration.test.ts` "migration thật version 1 lên 2"; contract (`autoSkipped`). |
| 9b | Contract "lịch việc (T6)" × 2 implementation; `migration.test.ts` "ghi lịch từ 2 kết nối". |
| 9c, 9f | `schedule-service.test.ts`, `plant-service.test.ts`. |
| 9d, 9e, 14 | `t6-today.spec.ts`. |
| 2a, 2b, 6a, 6b | `t6-today.spec.ts`; 6b [U] `TodayPage.test.tsx`. |
| 2c | `t6-stage-check.spec.ts`, `TodayPage.test.tsx`. |
| 3a, 3b, 3c, 5a | `t6-today.spec.ts`. |
| 3d, 3e, 5b | `TodayPage.test.tsx`, `schedule-service.test.ts`. |
| 4a, 4b, 4c | `t6-ngay-nfr.spec.ts`; 4b [U] `care-schedule.test.ts` (3 TZ). |
| 4d | `TodayPage.test.tsx`. |
| 7a, 7c | `t6-today.spec.ts`. 7b: `task-form.test.ts`, `TodayPage.test.tsx`. |
| 8a-8d | `t6-stage-check.spec.ts`; 8d [U] `care-schedule.test.ts`. |
| 10, 11, 12 | `t6-ngay-nfr.spec.ts`. |
| 13 | Diff `src/content`, `docs/content-sources.md`, `package.json` rỗng. |
| 15 | Đạt trừ điểm 1 mục 0. |
| 16 | Build không còn cảnh báo chunk (index 151 kB, vendor 380 kB), không đổi `chunkSizeWarningLimit`. Lệnh e2e còn 3 fail ở điểm 1 mục 0. |

## 3. Lệnh đã chạy (vòng 1)

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Pass, 0 cảnh báo. |
| `npm run format:check` | Pass. |
| `npm run typecheck` | Pass. |
| `npm test` | 45 file, 907 test pass. |
| `npm run test:e2e` | 481 passed, 20 skipped (skip theo viewport có từ trước), **3 failed** (cùng một test ở 3 viewport, điểm 1 mục 0). |
| `npx playwright test t6-schema` (thêm sau lượt trên, không đổi mã `src/`) | 3 passed. |
| `npm run build` (sau e2e) | Pass, không cảnh báo chunk, `dist/` không có hook e2e. |
