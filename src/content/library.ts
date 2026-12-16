/// <reference types="vite/client" />
/**
 * Accessor nội dung runtime (A4, T4): module CHỈ ĐỌC để UI lấy cây và nguồn.
 * - Chỉ `import type` từ schema: Zod không vào bundle của app (FR-3).
 * - Đọc đúng các file mà build/validate đọc (`data/sources.json`, `data/plants/*.json`), nên dữ liệu
 *   runtime giống hệt `readContentFromDisk` (FR-4, AC-1). Thêm/bớt file cây không cần sửa module này.
 * - Page/component không import JSON trong `data/` trực tiếp, mọi truy cập đi qua đây (FR-2).
 */
import type { Plant, Source } from './index.ts';
import sourcesJson from './data/sources.json';
import { collectPlantSourceIds } from './source-order.ts';

const plantModules = import.meta.glob<Plant>('./data/plants/*.json', {
  eager: true,
  import: 'default',
});

/** Sắp theo tên file (= slug), giống thứ tự `readContentFromDisk` đọc thư mục. */
const PLANTS: readonly Plant[] = Object.keys(plantModules)
  .sort()
  .map((path) => plantModules[path]!);

const SOURCES: readonly Source[] = sourcesJson as unknown as readonly Source[];

const PLANT_BY_SLUG = new Map<string, Plant>(PLANTS.map((plant) => [plant.slug, plant]));
const SOURCE_BY_ID = new Map<string, Source>(SOURCES.map((source) => [source.id, source]));

/** Mọi cây đã phát hành (mỗi file trong `data/plants/` là một cây). Thứ tự theo slug. */
export function listPlants(): readonly Plant[] {
  return PLANTS;
}

/** Cây theo slug, khớp chính xác (phân biệt hoa thường). Không có thì trả `undefined`, không ném lỗi. */
export function getPlant(slug: string): Plant | undefined {
  return PLANT_BY_SLUG.get(slug);
}

/** Toàn bộ Source khai báo trong `sources.json`, đúng thứ tự file. */
export function listSources(): readonly Source[] {
  return SOURCES;
}

/** Source theo id. Không có thì trả `undefined`. */
export function getSource(id: string): Source | undefined {
  return SOURCE_BY_ID.get(id);
}

/** Bảng tra Source theo id (dùng cho component hiển thị dấu tham chiếu). */
export function getSourceMap(): ReadonlyMap<string, Source> {
  return SOURCE_BY_ID;
}

/**
 * Nguồn của một cây theo số thứ tự FR-21 (phần tử thứ i là nguồn số i + 1).
 * Id không có trong `sources.json` bị bỏ qua (validate đã chặn trường hợp này lúc build).
 */
export function getPlantSources(plant: Plant): Source[] {
  return collectPlantSourceIds(plant)
    .map((id) => SOURCE_BY_ID.get(id))
    .filter((source): source is Source => source !== undefined);
}
