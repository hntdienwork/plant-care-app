import { describe, expect, it } from 'vitest';
import type { ContentBundle } from '../../src/content/index.ts';
import {
  getPlant,
  getPlantSources,
  getSource,
  listPlants,
  listSources,
} from '../../src/content/library.ts';
import { collectPlantSourceIds } from '../../src/content/source-order.ts';
import { readContentFromDisk } from './readContentFromDisk.ts';
import { REAL_DATA_DIR, REAL_WHITELIST } from './testing.ts';

const disk = readContentFromDisk({ dataDir: REAL_DATA_DIR, whitelistPath: REAL_WHITELIST });
const bundle = disk.bundle as ContentBundle;

describe('AC-1 (T4): accessor runtime đọc đúng dữ liệu như readContentFromDisk', () => {
  it('đọc đĩa không lỗi', () => {
    expect(disk.errors).toEqual([]);
    expect(bundle.plants.length).toBeGreaterThan(0);
  });

  it('cùng tập slug (thiếu/thừa một file cây là fail)', () => {
    const runtime = listPlants().map((plant) => plant.slug);
    const fromDisk = bundle.plants.map((plant) => plant.slug);
    expect(runtime).toEqual(fromDisk);
  });

  it('từng cây bằng nhau sâu', () => {
    expect(listPlants()).toHaveLength(bundle.plants.length);
    for (const plant of bundle.plants) {
      expect(getPlant(plant.slug), plant.slug).toStrictEqual(plant);
    }
    expect([...listPlants()]).toStrictEqual(bundle.plants);
  });

  it('danh sách Source bằng nhau', () => {
    expect([...listSources()]).toStrictEqual(bundle.sources);
    for (const source of bundle.sources) expect(getSource(source.id)).toStrictEqual(source);
  });
});

describe('AC-2 (T4): tra slug không có trả "không tìm thấy", không ném lỗi', () => {
  it.each(['rau-muong', 'RAU-DEN', '', ' rau-den', 'constructor', '__proto__', 'toString'])(
    'getPlant(%j) là undefined',
    (slug) => {
      expect(() => getPlant(slug)).not.toThrow();
      expect(getPlant(slug)).toBeUndefined();
    },
  );

  it('id nguồn không có trả undefined', () => {
    expect(getSource('khong-co')).toBeUndefined();
    expect(getSource('')).toBeUndefined();
  });
});

describe('AC-23 (T4): đánh số nguồn FR-21 trên dữ liệu thật', () => {
  const expected: Record<string, string[]> = {
    'rau-den': ['kndn-rau-den', 'ufifas-hs1407-rau-den'],
    'hung-que': ['hcmuaf-hung-que', 'umn-hung-que', 'rhs-hung-que', 'psu-hung-que'],
    ot: ['vaas-so-tay-ot-cay', 'rhs-ot', 'favri-ot-high-fly', 'knqg-gieo-uom-ot-cay'],
  };

  it.each(Object.entries(expected))('%s', (slug, ids) => {
    const plant = getPlant(slug)!;
    expect(collectPlantSourceIds(plant)).toEqual(ids);
    expect(getPlantSources(plant).map((source) => source.id)).toEqual(ids);
  });
});
