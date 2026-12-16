import { afterEach, describe, expect, it } from 'vitest';
import { validBundle } from '../content/__fixtures__/validBundle.ts';
import type { Plant } from '../content/index.ts';
import { getPlant } from '../content/library';
import { addDays } from './local-date';
import {
  dayCount,
  expectedTransition,
  initialStageEnteredOn,
  planInitialStage,
  stageProgress,
} from './plant-progress';

const TODAY = '2026-12-16';

function realPlant(slug: string): Plant {
  const plant = getPlant(slug);
  if (!plant) throw new Error(`thiếu cây ${slug}`);
  return plant;
}

/** Đề xuất với cách trồng đầu tiên của cây thật. */
function suggest(slug: string, startOffset: number, today = TODAY) {
  const plant = realPlant(slug);
  const method = plant.plantingMethods[0]!;
  const startDate = addDays(today, startOffset);
  const plan = planInitialStage(plant.stages, method.startStageKey, startDate, today)!;
  return {
    plan,
    startDate,
    key: plan.suggestedKey,
    enteredOn: initialStageEnteredOn(plan, plan.suggestedKey, today),
  };
}

describe('AC-T5-3a: đề xuất giai đoạn ban đầu (R1, Q4) với dữ liệu thật', () => {
  it('rau-den bắt đầu hôm nay -> gieo-uom, ngày vào = hôm nay, không có ô chọn', () => {
    const r = suggest('rau-den', 0);
    expect(r.plan.mode).toBe('fixed');
    expect(r.key).toBe('gieo-uom');
    expect(r.enteredOn).toBe(TODAY);
  });

  it('rau-den hôm nay-24 -> gieo-uom, ngày vào = ngày bắt đầu', () => {
    const r = suggest('rau-den', -24);
    expect(r.plan.mode).toBe('choose');
    expect(r.key).toBe('gieo-uom');
    expect(r.enteredOn).toBe(r.startDate);
  });

  it('rau-den hôm nay-25 -> cay-den-lua-dau, ngày vào = ngày bắt đầu+25 (= hôm nay)', () => {
    const r = suggest('rau-den', -25);
    expect(r.key).toBe('cay-den-lua-dau');
    expect(r.enteredOn).toBe(addDays(r.startDate, 25));
    expect(r.enteredOn).toBe(TODAY);
  });

  it('rau-den hôm nay-30 -> cay-den-lua-dau, ngày vào = ngày bắt đầu+25, ô chọn đủ 3 giai đoạn', () => {
    const r = suggest('rau-den', -30);
    expect(r.key).toBe('cay-den-lua-dau');
    expect(r.enteredOn).toBe(addDays(r.startDate, 25));
    expect(r.plan.options.map((o) => o.key)).toEqual(realPlant('rau-den').stages.map((s) => s.key));
  });

  it('rau-den hôm nay-60 -> thu-hoach-hai-tia, ngày vào = ngày bắt đầu+50', () => {
    const r = suggest('rau-den', -60);
    expect(r.key).toBe('thu-hoach-hai-tia');
    expect(r.enteredOn).toBe(addDays(r.startDate, 50));
  });

  it('ot hôm nay-100 -> ra-hoa-den-lua-dau, ngày vào = ngày bắt đầu+68 (min mâu thuẫn = 30)', () => {
    const r = suggest('ot', -100);
    expect(r.key).toBe('ra-hoa-den-lua-dau');
    expect(r.enteredOn).toBe(addDays(r.startDate, 68));
  });

  it('ot hôm nay-365 -> vẫn là giai đoạn cuối, không vượt', () => {
    const stages = realPlant('ot').stages;
    expect(suggest('ot', -365).key).toBe(stages[stages.length - 1]!.key);
  });

  it('hung-que hôm nay-44 -> trong-den-lua-dau; hôm nay-45 -> thu-hoach-nhieu-dot', () => {
    expect(suggest('hung-que', -44).key).toBe('trong-den-lua-dau');
    expect(suggest('hung-que', -45).key).toBe('thu-hoach-nhieu-dot');
  });

  it('bắt đầu hôm nay+10 -> giai đoạn bắt đầu, ngày vào = hôm nay+10', () => {
    for (const slug of ['rau-den', 'hung-que', 'ot']) {
      const r = suggest(slug, 10);
      expect(r.plan.mode).toBe('fixed');
      expect(r.key).toBe(realPlant(slug).plantingMethods[0]!.startStageKey);
      expect(r.enteredOn).toBe(addDays(TODAY, 10));
    }
  });

  it('fixture tuần + cách trồng bắt đầu ở giai đoạn 2: không đề xuất giai đoạn trước nó', () => {
    const plant = validBundle().plants[0]!;
    const method = plant.plantingMethods.find((m) => m.key === 'trong-cay-con')!;
    expect(method.startStageKey).toBe('cay-con');
    const at = (offset: number) =>
      planInitialStage(plant.stages, method.startStageKey, addDays(TODAY, offset), TODAY)!;
    // cay-con dài 2-3 tuần -> minDays 14.
    for (const offset of [-1, -13]) {
      expect(at(offset).options.map((o) => o.key)).toEqual(['cay-con', 'thu-hoach']);
      expect(at(offset).suggestedKey).toBe('cay-con');
    }
    expect(at(-14).suggestedKey).toBe('thu-hoach');
    expect(at(-300).suggestedKey).toBe('thu-hoach');
    for (const offset of [0, -1, -14, -300]) {
      expect(at(offset).options.some((o) => o.key === 'gieo-hat')).toBe(false);
    }
  });

  it('chọn lại giai đoạn khác: ngày vào = min(mốc vào, hôm nay)', () => {
    const r = suggest('rau-den', -30);
    // Giai đoạn 3 có mốc = ngày bắt đầu+50 (sau hôm nay) -> hôm nay.
    expect(initialStageEnteredOn(r.plan, 'thu-hoach-hai-tia', TODAY)).toBe(TODAY);
    // Giai đoạn bắt đầu -> ngày bắt đầu.
    expect(initialStageEnteredOn(r.plan, 'gieo-uom', TODAY)).toBe(r.startDate);
    expect(initialStageEnteredOn(r.plan, 'khong-co', TODAY)).toBeNull();
  });

  it('giai đoạn bắt đầu không có hoặc ngày sai -> null', () => {
    const stages = realPlant('rau-den').stages;
    expect(planInitialStage(stages, 'khong-co', TODAY, TODAY)).toBeNull();
    expect(planInitialStage(stages, 'gieo-uom', '2026-02-30', TODAY)).toBeNull();
  });
});

/** Biến môi trường của Node (test chạy ở môi trường node; tsconfig app không có kiểu node). */
const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } })
  .process.env;

describe('AC-T5-4d: Ngày thứ N, không lệch theo múi giờ', () => {
  const originalTz = env.TZ;
  afterEach(() => {
    env.TZ = originalTz;
  });

  function cases() {
    return [
      dayCount(TODAY, TODAY),
      dayCount(addDays(TODAY, -30), TODAY),
      dayCount('2026-12-31', '2027-01-01'),
      dayCount('2024-02-28', '2024-03-01'),
      dayCount('2023-02-28', '2023-03-01'),
      dayCount(addDays(TODAY, 5), TODAY),
    ];
  }

  it('giá trị đúng', () => {
    expect(cases()).toEqual([
      { kind: 'started', dayNumber: 1 },
      { kind: 'started', dayNumber: 31 },
      { kind: 'started', dayNumber: 2 },
      { kind: 'started', dayNumber: 3 },
      { kind: 'started', dayNumber: 2 },
      { kind: 'upcoming', daysUntil: 5 },
    ]);
  });

  it('chạy với TZ=UTC, Asia/Ho_Chi_Minh, America/Los_Angeles ra cùng kết quả', () => {
    const results = ['UTC', 'Asia/Ho_Chi_Minh', 'America/Los_Angeles'].map((tz) => {
      env.TZ = tz;
      return cases();
    });
    expect(results[1]).toEqual(results[0]);
    expect(results[2]).toEqual(results[0]);
  });
});

describe('AC-T5-4e: tiến độ theo thứ tự giai đoạn (Q5)', () => {
  it('rau-den 1/2/3 -> 33/67/100; ot 1..4 -> 25/50/75/100', () => {
    const rauDen = realPlant('rau-den').stages;
    expect(rauDen.map((s) => stageProgress(rauDen, s.key)?.percent)).toEqual([33, 67, 100]);
    expect(stageProgress(rauDen, rauDen[1]!.key)).toEqual({ index: 2, total: 3, percent: 67 });
    const ot = realPlant('ot').stages;
    expect(ot.map((s) => stageProgress(ot, s.key)?.percent)).toEqual([25, 50, 75, 100]);
  });

  it('stageKey không có trong nội dung -> null, không ném lỗi', () => {
    expect(stageProgress(realPlant('ot').stages, 'khong-co')).toBeNull();
    expect(stageProgress([], 'x')).toBeNull();
  });
});

describe('AC-T5-5c: ngày dự kiến chuyển giai đoạn (R11, Q7)', () => {
  it('ot gieo-uom vào ngày X -> X+30 .. X+35 (2 giá trị mâu thuẫn)', () => {
    const X = '2026-12-01';
    expect(expectedTransition(realPlant('ot').stages, 'gieo-uom', X)).toEqual({
      earliest: addDays(X, 30),
      latest: addDays(X, 35),
    });
  });

  it('rau-den thu-hoach-hai-tia (giai đoạn cuối) -> không có', () => {
    expect(expectedTransition(realPlant('rau-den').stages, 'thu-hoach-hai-tia', TODAY)).toBeNull();
  });

  it('hung-que giai đoạn 2 (30 ngày) -> một ngày', () => {
    const r = expectedTransition(realPlant('hung-que').stages, 'trong-den-lua-dau', TODAY)!;
    expect(r.earliest).toBe(r.latest);
    expect(r.earliest).toBe(addDays(TODAY, 30));
  });

  it('fixture 2 tuần không phải cuối -> X+14 .. X+14, qua ranh giới năm đúng', () => {
    const stages = validBundle().plants[0]!.stages.map((s) =>
      s.key === 'cay-con'
        ? { ...s, duration: { values: [{ min: 2, max: 2, unit: 'week' as const, sources: [] }] } }
        : s,
    );
    expect(expectedTransition(stages, 'cay-con', '2026-12-25')).toEqual({
      earliest: '2027-01-08',
      latest: '2027-01-08',
    });
  });

  it('stageKey lạ hoặc ngày vào sai -> null', () => {
    expect(expectedTransition(realPlant('ot').stages, 'khong-co', TODAY)).toBeNull();
    expect(expectedTransition(realPlant('ot').stages, 'gieo-uom', 'abc')).toBeNull();
  });
});
