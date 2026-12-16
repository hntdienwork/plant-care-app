import { describe, expect, it } from 'vitest';
import { PASS_FIXTURES } from '../content/__fixtures__/fixtures.ts';
import type { ContentBundle } from '../content/index.ts';
import {
  isConflicting,
  resolveDurationBounds,
  resolveScheduleInterval,
  type MeasureValueLike,
} from './measure.ts';

const v = (min: number, max: number, unit: string): MeasureValueLike => ({ min, max, unit });

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

function expectSchedule(
  values: MeasureValueLike[],
  exact: number,
  days: number,
  multi: boolean,
): void {
  const result = resolveScheduleInterval(values);
  expect(result.exactDays).toBeCloseTo(exact, 9);
  expect(result.scheduleDays).toBe(days);
  expect(result.multiPerDay).toBe(multi);
}

describe('resolveScheduleInterval (R11, mục 11.5)', () => {
  it('1: days-between 3', () => expectSchedule([v(3, 3, 'days-between')], 3, 3, false));
  it('2: days-between 2-3 (khoảng)', () => expectSchedule([v(2, 3, 'days-between')], 2, 2, false));
  it('3: times-per-day 1', () => expectSchedule([v(1, 1, 'times-per-day')], 1, 1, false));
  it('4: times-per-day 1-2 (khoảng)', () =>
    expectSchedule([v(1, 2, 'times-per-day')], 0.5, 1, true));
  it('5: times-per-day 3', () => expectSchedule([v(3, 3, 'times-per-day')], 1 / 3, 1, true));
  it('6: times-per-week 2-3 (khoảng)', () =>
    expectSchedule([v(2, 3, 'times-per-week')], 7 / 3, 2, false));
  it('7: times-per-week 7 (sai số dấu phẩy động)', () =>
    expectSchedule([v(7, 7, 'times-per-week')], 1, 1, false));
  it('8: times-per-week 2', () => expectSchedule([v(2, 2, 'times-per-week')], 3.5, 3, false));

  const conflict9 = [v(1, 2, 'times-per-day'), v(1, 1, 'times-per-day')];
  const conflict10 = [v(3, 3, 'days-between'), v(2, 2, 'times-per-week')];
  const conflict11 = [v(2, 3, 'days-between'), v(1, 2, 'times-per-week')];

  it('9: mâu thuẫn cùng đơn vị', () => expectSchedule(conflict9, 0.5, 1, true));
  it('10: mâu thuẫn khác đơn vị (3 < 3.5)', () => expectSchedule(conflict10, 3, 3, false));
  it('11: mâu thuẫn, cả hai là khoảng', () => expectSchedule(conflict11, 2, 2, false));
  it('12: hai value cho cùng kết quả 3.5', () =>
    expectSchedule([v(2, 2, 'times-per-week'), v(3.5, 3.5, 'days-between')], 3.5, 3, false));

  it('13: đảo thứ tự value của ca 9, 10, 11 không đổi kết quả', () => {
    for (const values of [conflict9, conflict10, conflict11]) {
      expect(resolveScheduleInterval([...values].reverse())).toEqual(
        resolveScheduleInterval(values),
      );
    }
  });

  it('14: mảng đóng băng sâu không lỗi và không bị sửa', () => {
    const frozen = deepFreeze([v(1, 2, 'times-per-day'), v(3, 3, 'days-between')]);
    const snapshot = JSON.stringify(frozen);
    expect(() => resolveScheduleInterval(frozen)).not.toThrow();
    expect(JSON.stringify(frozen)).toBe(snapshot);
  });

  describe('15: đầu vào lỗi ném RangeError', () => {
    it.each([
      ['mảng rỗng', []],
      ['min > max', [v(3, 2, 'days-between')]],
      ['min = 0', [v(0, 1, 'times-per-day')]],
      ['số âm', [v(-1, 2, 'days-between')]],
      ['NaN', [v(Number.NaN, 2, 'days-between')]],
      ['Infinity', [v(1, Infinity, 'days-between')]],
      ['unit lạ (day)', [v(1, 2, 'day')]],
    ])('%s', (_name, values) => {
      expect(() => resolveScheduleInterval(values)).toThrow(RangeError);
    });
  });
});

describe('resolveDurationBounds (R11, mục 11.5)', () => {
  const bounds = (values: MeasureValueLike[]) => resolveDurationBounds(values);

  it('1: day 14-21', () =>
    expect(bounds([v(14, 21, 'day')])).toEqual({ minDays: 14, maxDays: 21 }));
  it('2: day 7 (giá trị đơn)', () =>
    expect(bounds([v(7, 7, 'day')])).toEqual({ minDays: 7, maxDays: 7 }));
  it('3: week 2-3', () => expect(bounds([v(2, 3, 'week')])).toEqual({ minDays: 14, maxDays: 21 }));
  it('4: mâu thuẫn day 14-21 và day 10-15', () =>
    expect(bounds([v(14, 21, 'day'), v(10, 15, 'day')])).toEqual({ minDays: 10, maxDays: 21 }));
  it('5: mâu thuẫn khác đơn vị week 3 và day 18', () =>
    expect(bounds([v(3, 3, 'week'), v(18, 18, 'day')])).toEqual({ minDays: 18, maxDays: 21 }));
  it('6: phần lẻ week 1.5 (= 10.5 ngày)', () =>
    expect(bounds([v(1.5, 1.5, 'week')])).toEqual({ minDays: 10, maxDays: 11 }));
  it('7: phần lẻ day 10.2-12.1', () =>
    expect(bounds([v(10.2, 12.1, 'day')])).toEqual({ minDays: 10, maxDays: 13 }));

  it('8: đảo thứ tự và mảng đóng băng', () => {
    const values = deepFreeze([v(14, 21, 'day'), v(10, 15, 'day'), v(2, 3, 'week')]);
    expect(bounds([...values].reverse())).toEqual(bounds(values));
    expect(bounds(values)).toEqual({ minDays: 10, maxDays: 21 });
  });

  describe('9: đầu vào lỗi ném RangeError', () => {
    it.each([
      ['mảng rỗng', []],
      ['min > max', [v(3, 2, 'day')]],
      ['số âm', [v(-1, 2, 'day')]],
      ['NaN', [v(Number.NaN, 2, 'day')]],
      ['unit lạ (times-per-day)', [v(1, 2, 'times-per-day')]],
    ])('%s', (_name, values) => {
      expect(() => resolveDurationBounds(values)).toThrow(RangeError);
    });
  });

  it('10: min = 0 (offset "ngay khi vào giai đoạn") không lỗi, minDays = 0', () => {
    expect(bounds([v(0, 0, 'day')])).toEqual({ minDays: 0, maxDays: 0 });
  });
});

describe('isConflicting (mục 11.4)', () => {
  it('một value thì không mâu thuẫn', () => expect(isConflicting([v(1, 2, 'day')])).toBe(false));
  it('14 day và 2 week là cùng giá trị', () =>
    expect(isConflicting([v(14, 14, 'day'), v(2, 2, 'week')])).toBe(false));
  it('14 day và 21 day mâu thuẫn', () =>
    expect(isConflicting([v(14, 14, 'day'), v(21, 21, 'day')])).toBe(true));
  it('times-per-day 1 và days-between 1 là cùng giá trị', () =>
    expect(isConflicting([v(1, 1, 'times-per-day'), v(1, 1, 'days-between')])).toBe(false));
  it('times-per-day 1-2 và 1 mâu thuẫn', () =>
    expect(isConflicting([v(1, 2, 'times-per-day'), v(1, 1, 'times-per-day')])).toBe(true));
  it('thứ tự không đổi kết quả', () => {
    const values = [v(1, 2, 'times-per-day'), v(1, 1, 'times-per-day')];
    expect(isConflicting([...values].reverse())).toBe(isConflicting(values));
  });
  it('dimension khác (cm) so min/max', () => {
    expect(isConflicting([v(5, 10, 'cm'), v(5, 10, 'cm')])).toBe(false);
    expect(isConflicting([v(5, 10, 'cm'), v(5, 12, 'cm')])).toBe(true);
  });
  it('trộn dimension hoặc mảng rỗng ném RangeError', () => {
    expect(() => isConflicting([v(1, 2, 'day'), v(1, 2, 'cm')])).toThrow(RangeError);
    expect(() => isConflicting([])).toThrow(RangeError);
  });
});

describe('Measure của schema đi thẳng vào hàm R11 (typecheck khớp kiểu)', () => {
  const plantOf = (id: string) => {
    const fixture = PASS_FIXTURES.find((f) => f.id === id)!;
    return (fixture.build() as ContentBundle).plants[0]!;
  };

  it('P3: water.frequency mâu thuẫn 2 nguồn -> exactDays 0.5, mâu thuẫn thật', () => {
    const { values } = plantOf('P3').water.frequency!;
    expect(values).toHaveLength(2);
    expect(isConflicting(values)).toBe(true);
    expect(resolveScheduleInterval(values)).toEqual({
      exactDays: 0.5,
      scheduleDays: 1,
      multiPerDay: true,
    });
  });

  it('P4: stage.duration 3 value lẫn đơn vị -> 10..21 ngày', () => {
    const { values } = plantOf('P4').stages[0]!.duration;
    expect(values).toHaveLength(3);
    expect(isConflicting(values)).toBe(true);
    expect(resolveDurationBounds(values)).toEqual({ minDays: 10, maxDays: 21 });
  });

  it('P5: đồng thuận (một value nhiều nguồn) không phải mâu thuẫn', () => {
    const { values } = plantOf('P5').water.frequency!;
    expect(isConflicting(values)).toBe(false);
  });

  it('P3: các value không bị gộp hay chọn thay, mỗi value giữ nguồn riêng', () => {
    const { values } = plantOf('P3').water.frequency!;
    expect(values.map((x) => x.sources)).toEqual([['fao-gieo-hat'], ['rhs-trong-rau']]);
  });
});
