import { describe, expect, it } from 'vitest';
import { listPlants } from '../content/library';
import {
  DEFAULT_FILTERS,
  filterPlants,
  normalizeSearchText,
  sortPlants,
  type LibraryFilters,
  type PlantSummary,
} from './library-search';

/** Fixture CHỈ trong test (không phát hành): thêm 2 cây vào dữ liệu thật. */
const FIXTURE_PLANTS: PlantSummary[] = [
  { name: 'Rau muống', aliases: [], difficulty: 1, group: 'leafy' },
  { name: 'Đậu bắp', aliases: [], difficulty: 2, group: 'fruiting' },
];
const PLANTS: PlantSummary[] = [...listPlants(), ...FIXTURE_PLANTS];

function names(filters: Partial<LibraryFilters>): string[] {
  return filterPlants(PLANTS, { ...DEFAULT_FILTERS, ...filters })
    .map((plant) => plant.name)
    .sort();
}

describe('normalizeSearchText', () => {
  it('bỏ dấu, đ thành d, chữ thường, gộp khoảng trắng', () => {
    expect(normalizeSearchText('  Đậu   BẮP ')).toBe('dau bap');
    expect(normalizeSearchText('Ớt cay')).toBe('ot cay');
  });
});

describe('AC-7 (T4): tìm kiếm và lọc', () => {
  it.each(['rau muong', 'RAU MUỐNG', '  rau   muong '])('"%s" ra Rau muống', (query) => {
    expect(names({ query })).toEqual(['Rau muống']);
  });

  it('"dau" ra Đậu bắp (đ coi như d)', () => {
    expect(names({ query: 'dau' })).toEqual(['Đậu bắp']);
  });

  it('"ot cay" ra Ớt qua tên khác', () => {
    expect(names({ query: 'ot cay' })).toEqual(['Ớt']);
  });

  it('"xyz" ra rỗng', () => {
    expect(names({ query: 'xyz' })).toEqual([]);
  });

  it.each(['', '   '])('từ khoá %j ra toàn bộ', (query) => {
    expect(names({ query })).toHaveLength(PLANTS.length);
  });

  it('tìm kết hợp lọc độ khó và nhóm theo AND', () => {
    expect(names({ query: 'rau' })).toEqual(['Rau dền', 'Rau muống']);
    expect(names({ query: 'rau', difficulty: 1, group: 'leafy' })).toEqual([
      'Rau dền',
      'Rau muống',
    ]);
    expect(names({ query: 'rau', difficulty: 2 })).toEqual([]);
    expect(names({ difficulty: 2 })).toEqual(['Đậu bắp', 'Ớt']);
    expect(names({ difficulty: 2, group: 'fruiting', query: 'dau' })).toEqual(['Đậu bắp']);
    expect(names({ group: 'herb' })).toEqual(['Húng quế']);
    expect(names({ difficulty: 1, group: 'fruiting' })).toEqual([]);
  });

  it('không đổi mảng đầu vào', () => {
    const copy = [...PLANTS];
    filterPlants(PLANTS, { ...DEFAULT_FILTERS, query: 'rau' });
    expect(PLANTS).toEqual(copy);
  });
});

describe('FR-14 (T4): sắp xếp', () => {
  it('độ khó tăng dần, cùng độ khó theo tên tiếng Việt', () => {
    expect(sortPlants(listPlants()).map((plant) => plant.slug)).toEqual([
      'hung-que',
      'rau-den',
      'ot',
    ]);
  });
});
