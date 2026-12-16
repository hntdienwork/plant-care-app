/** Tìm kiếm, lọc và sắp xếp danh sách cây (FR-14, FR-15, FR-16). Hàm thuần. */
import type { Plant } from '../content/index.ts';

export type PlantSummary = Pick<Plant, 'name' | 'aliases' | 'difficulty' | 'group'>;

export type DifficultyFilter = 'all' | Plant['difficulty'];
export type GroupFilter = 'all' | Plant['group'];

export interface LibraryFilters {
  query: string;
  difficulty: DifficultyFilter;
  group: GroupFilter;
}

export const DEFAULT_FILTERS: LibraryFilters = { query: '', difficulty: 'all', group: 'all' };

/**
 * Chuẩn hoá để so khớp: bỏ dấu tiếng Việt (gồm đ/Đ thành d), chữ thường,
 * bỏ khoảng trắng đầu/cuối, gộp nhiều khoảng trắng thành một.
 */
export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

/** Tên hoặc một tên khác chứa từ khoá (chuỗi con). Từ khoá rỗng: luôn khớp. */
export function matchesQuery(plant: PlantSummary, query: string): boolean {
  const needle = normalizeSearchText(query);
  if (needle === '') return true;
  return [plant.name, ...plant.aliases].some((name) => normalizeSearchText(name).includes(needle));
}

/** Tìm kiếm và 2 bộ lọc kết hợp theo AND. Không đổi mảng đầu vào. */
export function filterPlants<T extends PlantSummary>(
  plants: readonly T[],
  filters: LibraryFilters,
): T[] {
  return plants.filter(
    (plant) =>
      matchesQuery(plant, filters.query) &&
      (filters.difficulty === 'all' || plant.difficulty === filters.difficulty) &&
      (filters.group === 'all' || plant.group === filters.group),
  );
}

/** FR-14: độ khó tăng dần, cùng độ khó thì theo tên (so sánh tiếng Việt). Trả mảng mới. */
export function sortPlants<T extends PlantSummary>(plants: readonly T[]): T[] {
  return [...plants].sort(
    (a, b) => a.difficulty - b.difficulty || a.name.localeCompare(b.name, 'vi'),
  );
}
