import { describe, expect, it } from 'vitest';
import {
  assertMigrationChain,
  CURRENT_SCHEMA_VERSION,
  MIGRATIONS,
  migrateRecord,
  type MigrationStep,
} from './schema';

describe('chuỗi migration (mục 6.6)', () => {
  it('chuỗi thật liên tục từ 1 đến CURRENT_SCHEMA_VERSION, không trùng, không nhảy cóc', () => {
    expect(MIGRATIONS.map((s) => s.version)).toEqual(
      Array.from({ length: CURRENT_SCHEMA_VERSION }, (_, i) => i + 1),
    );
    expect(assertMigrationChain(MIGRATIONS)).toBe(CURRENT_SCHEMA_VERSION);
  });

  it('version 1 khai báo đủ bảng dữ liệu và index cần cho truy vấn', () => {
    expect(MIGRATIONS[0]!.stores).toEqual({
      plants: 'id, createdAt, coverPhotoId',
      stageHistory: 'id, plantId',
      careTasks: 'id, plantId, dueDate',
      journal: 'id, plantId, *photoIds',
      photos: 'id',
      settings: 'id',
      meta: 'key',
    });
  });

  it('assertMigrationChain từ chối chuỗi rỗng, trùng, nhảy cóc, không bắt đầu từ 1', () => {
    const step = (version: number): MigrationStep => ({ version, stores: {} });
    expect(() => assertMigrationChain([])).toThrow();
    expect(() => assertMigrationChain([step(1), step(1)])).toThrow();
    expect(() => assertMigrationChain([step(1), step(3)])).toThrow();
    expect(() => assertMigrationChain([step(2)])).toThrow();
    expect(assertMigrationChain([step(1), step(2), step(3)])).toBe(3);
  });

  it('migrateRecord áp lần lượt các hàm biến đổi thuần trong khoảng version', () => {
    const steps: MigrationStep[] = [
      { version: 1, stores: {} },
      { version: 2, stores: {}, transforms: { careTasks: (r) => ({ ...r, a: 1 }) } },
      {
        version: 3,
        stores: {},
        transforms: { careTasks: (r) => ({ ...r, b: (r.a as number) + 1 }) },
      },
    ];
    const input = { id: 'x' };
    expect(migrateRecord('careTasks', input, 1, 3, steps)).toEqual({ id: 'x', a: 1, b: 2 });
    expect(migrateRecord('careTasks', input, 2, 3, steps)).toEqual({ id: 'x', b: NaN });
    expect(migrateRecord('plants', input, 1, 3, steps)).toEqual({ id: 'x' });
    expect(input).toEqual({ id: 'x' });
  });
});
