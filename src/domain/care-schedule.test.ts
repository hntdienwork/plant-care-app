import { afterEach, describe, expect, it } from 'vitest';
import { listPlants } from '../content/library';
import {
  dueCount,
  groupTasks,
  hasStrayTasks,
  isStageSlow,
  planMissingTasks,
  STAGE_CHECK_TEMPLATE_ID,
  STAGE_CHECK_TITLE,
  STAGE_CHECK_TYPE,
  supersededTasks,
  type PlannedTask,
  type SchedulePlantLike,
  type ScheduledTaskLike,
  type ScheduleSpeciesLike,
  type TaskTemplateLike,
} from './care-schedule';
import { addDays } from './local-date';

/** Nội dung fixture: số giả, chỉ để kiểm engine. */
const measure = (...values: Array<[number, number, string]>) => ({
  values: values.map(([min, max, unit]) => ({ min, max, unit })),
});
const once = (id: string, min: number, max = min): TaskTemplateLike => ({
  id,
  type: 'other',
  title: id,
  schedule: { type: 'once', offsetDays: measure([min, max, 'day']) },
});
const repeat = (
  id: string,
  interval: ReturnType<typeof measure>,
  start?: number,
  type = 'weed',
): TaskTemplateLike => ({
  id,
  type,
  title: id,
  schedule: {
    type: 'repeat',
    interval,
    ...(start === undefined ? {} : { startOffsetDays: measure([start, start, 'day']) }),
  },
});
const every = (days: number) => measure([days, days, 'days-between']);

/** Mẫu việc đặt ở giai đoạn cuối để không lẫn việc R4. */
function speciesWith(...tasks: TaskTemplateLike[]): ScheduleSpeciesLike {
  return {
    water: { frequency: every(1) },
    stages: [
      { key: 'dau', duration: measure([10, 14, 'day']), tasks: [] },
      { key: 'cuoi', duration: measure([7, 7, 'day']), tasks },
    ],
  };
}

function plantAt(stageEnteredOn: string, currentStageKey = 'cuoi'): SchedulePlantLike {
  return { id: 'p', status: 'active', currentStageKey, stageEnteredOn };
}

let nextId = 0;
function toTask(
  planned: PlannedTask,
  overrides: Partial<ScheduledTaskLike> = {},
): ScheduledTaskLike {
  return {
    id: `t${++nextId}`,
    plantId: 'p',
    stageKey: 'cuoi',
    status: 'pending',
    origin: 'auto',
    ...planned,
    ...overrides,
  };
}

function plan(
  species: ScheduleSpeciesLike | undefined,
  plant: SchedulePlantLike,
  today: string,
  tasks: ScheduledTaskLike[] = [],
) {
  return planMissingTasks({ plant, species, tasks, today });
}
const dates = (planned: PlannedTask[] | null) => planned!.map((t) => t.dueDate);

describe('AC-T6-1a: việc một lần (R2)', () => {
  const species = speciesWith(once('bon', 3, 5));

  it('hạn = ngày vào + min, qua năm mới', () => {
    expect(plan(species, plantAt('2026-12-30'), '2026-12-30')).toEqual([
      {
        templateId: 'bon',
        type: 'other',
        title: 'bon',
        dueDate: '2027-01-02',
        occurrenceDate: '2027-01-02',
        uniqueBy: 'template',
      },
    ]);
  });

  it('vào giai đoạn 10 ngày trước: 1 việc quá hạn 7 ngày; hạn xa hơn 14 ngày vẫn tạo ngay', () => {
    const planned = plan(species, plantAt('2026-12-10'), '2026-12-20')!;
    expect(dates(planned)).toEqual(['2026-12-13']);
    expect(
      groupTasks(
        planned.map((t) => toTask(t)),
        '2026-12-20',
      ).overdue,
    ).toHaveLength(1);
    expect(dates(plan(speciesWith(once('xa', 60)), plantAt('2026-12-01'), '2026-12-01'))).toEqual([
      '2027-01-30',
    ]);
  });
});

describe('AC-T6-1b/1c/1d: việc lặp (R2, R11)', () => {
  it('mỗi 2 ngày từ 2026-12-20: đúng 8 việc, qua năm; H+14 có, H+15 không', () => {
    expect(
      dates(plan(speciesWith(repeat('co', every(2))), plantAt('2026-12-20'), '2026-12-20')),
    ).toEqual([
      '2026-12-20',
      '2026-12-22',
      '2026-12-24',
      '2026-12-26',
      '2026-12-28',
      '2026-12-30',
      '2027-01-01',
      '2027-01-03',
    ]);
    const daily = dates(
      plan(speciesWith(repeat('co', every(1))), plantAt('2026-12-20'), '2026-12-20'),
    );
    expect(daily).toHaveLength(15);
    expect(daily.at(-1)).toBe('2027-01-03');
  });

  it('qua 29/02/2028', () => {
    expect(
      dates(plan(speciesWith(repeat('co', every(3))), plantAt('2028-02-26'), '2028-02-26')),
    ).toEqual(['2028-02-26', '2028-02-29', '2028-03-03', '2028-03-06', '2028-03-09']);
  });

  it('startOffsetDays 5 ngày thì lần đầu là V+5, vắng thì là V', () => {
    const at = plantAt('2026-12-01');
    expect(dates(plan(speciesWith(repeat('co', every(4), 5)), at, '2026-12-01'))[0]).toBe(
      '2026-12-06',
    );
    expect(dates(plan(speciesWith(repeat('co', every(4))), at, '2026-12-01'))[0]).toBe(
      '2026-12-01',
    );
  });

  it.each([
    [
      'mâu thuẫn 1-2 lần/tuần và 5-7 ngày/lần',
      measure([1, 2, 'times-per-week'], [5, 7, 'days-between']),
      3,
    ],
    ['1-2 lần/ngày', measure([1, 2, 'times-per-day']), 1],
  ])('R11: %s -> cách %#', (_label, interval, step) => {
    const planned = dates(
      plan(speciesWith(repeat('co', interval)), plantAt('2026-12-01'), '2026-12-01'),
    );
    expect(planned).toHaveLength(Math.floor(14 / step) + 1);
    expect(planned.slice(0, 2)).toEqual(['2026-12-01', addDays('2026-12-01', step)]);
    expect(new Set(planned).size).toBe(planned.length);
  });
});

describe('AC-T6-1d/1e: việc kiểm tra chuyển giai đoạn (R4)', () => {
  it('hạn dùng min nhỏ nhất, "chậm" dùng max lớn nhất + 7', () => {
    const species: ScheduleSpeciesLike = {
      water: {},
      stages: [
        { key: 'dau', duration: measure([10, 12, 'day'], [1, 3, 'week']), tasks: [] },
        { key: 'cuoi', duration: measure([7, 7, 'day']), tasks: [] },
      ],
    };
    const plant = plantAt('2026-12-01', 'dau');
    expect(plan(species, plant, '2026-12-01')).toEqual([
      {
        templateId: STAGE_CHECK_TEMPLATE_ID,
        type: STAGE_CHECK_TYPE,
        title: STAGE_CHECK_TITLE,
        dueDate: '2026-12-08',
        occurrenceDate: '2026-12-08',
        uniqueBy: 'template',
      },
    ]);
    expect(isStageSlow(species.stages, plant, '2026-12-29')).toBe(false);
    expect(isStageSlow(species.stages, plant, '2026-12-30')).toBe(true);
  });

  it('dữ liệu thật: ot vào gieo-uom 2026-12-10 có đúng 1 việc, hạn 2027-01-09', () => {
    const ot = listPlants().find((p) => p.slug === 'ot')!;
    const planned = plan(ot, plantAt('2026-12-10', 'gieo-uom'), '2026-12-10')!;
    expect(planned.map((t) => [t.templateId, t.dueDate])).toEqual([
      [STAGE_CHECK_TEMPLATE_ID, '2027-01-09'],
    ]);
  });

  it('dữ liệu thật: mọi giai đoạn chỉ có việc R4, giai đoạn cuối không có việc nào', () => {
    expect(listPlants()).toHaveLength(3);
    for (const species of listPlants()) {
      species.stages.forEach((stage, i) => {
        const planned = plan(species, plantAt('2026-12-01', stage.key), '2026-12-20')!;
        const last = i === species.stages.length - 1;
        expect(
          planned.map((t) => t.type),
          `${species.slug}/${stage.key}`,
        ).toEqual(last ? [] : [STAGE_CHECK_TYPE]);
        if (last) {
          expect(isStageSlow(species.stages, plantAt('2020-01-01', stage.key), '2026-12-20')).toBe(
            false,
          );
        }
      });
    }
  });

  it('AC-T6-8d: ot (max 35) chưa chậm ngày 2027-01-21, chậm từ 2027-01-22', () => {
    const { stages } = listPlants().find((p) => p.slug === 'ot')!;
    const plant = plantAt('2026-12-10', 'gieo-uom');
    expect(isStageSlow(stages, plant, '2027-01-21')).toBe(false);
    expect(isStageSlow(stages, plant, '2027-01-22')).toBe(true);
  });
});

describe('AC-T6-1f: không có tần suất tưới', () => {
  it('bỏ water.frequency thì mẫu tưới lặp không sinh việc, mẫu khác vẫn sinh', () => {
    const species = speciesWith(
      repeat('tuoi', every(1), undefined, 'water'),
      repeat('co', every(14)),
    );
    expect(plan(species, plantAt('2026-12-01'), '2026-12-01')).toHaveLength(17);
    const planned = plan({ ...species, water: {} }, plantAt('2026-12-01'), '2026-12-01')!;
    expect(planned.map((t) => t.type)).toEqual(['weed', 'weed']);
  });
});

describe('AC-T6-1h: quá hạn (R5)', () => {
  const H = '2026-12-20';
  const occurrence = (date: string, overrides: Partial<ScheduledTaskLike> = {}) =>
    toTask(
      {
        templateId: 'co',
        type: 'weed',
        title: 'co',
        dueDate: date,
        occurrenceDate: date,
        uniqueBy: 'occurrence',
      },
      overrides,
    );

  it('3 lần quá hạn cùng mẫu: giữ lần gần nhất; khác mẫu/cây không gộp', () => {
    const tasks = [
      occurrence('2026-12-14', { id: 'a' }),
      occurrence('2026-12-16', { id: 'b' }),
      occurrence('2026-12-18', { id: 'c' }),
      occurrence('2026-12-20', { id: 'today' }),
      occurrence('2026-12-10', { id: 'other-plant', plantId: 'q' }),
      occurrence('2026-12-10', { id: 'other-template', templateId: 'khac' }),
    ];
    for (const list of [tasks, [...tasks].reverse()]) {
      expect(
        supersededTasks(list, H)
          .map((t) => t.id)
          .sort(),
      ).toEqual(['a', 'b']);
    }
  });

  it('hạn bằng nhau (do dời) thì giữ lần có ngày gốc muộn hơn', () => {
    const tasks = [
      occurrence('2026-12-15', { id: 'moved', dueDate: '2026-12-18' }),
      occurrence('2026-12-18', { id: 'latest' }),
    ];
    expect(supersededTasks(tasks, H).map((t) => t.id)).toEqual(['moved']);
  });

  it('không gộp việc một lần, R4, việc người dùng và bản ghi cũ', () => {
    const user = { origin: 'user', templateId: null, stageKey: null, occurrenceDate: null };
    const tasks = [
      occurrence('2026-12-10', { templateId: 'mot-a' }),
      occurrence('2026-12-11', { templateId: 'mot-b' }),
      occurrence('2026-12-12', { templateId: STAGE_CHECK_TEMPLATE_ID }),
      occurrence('2026-12-13', user),
      occurrence('2026-12-14', user),
      occurrence('2026-12-13', { occurrenceDate: null }),
      occurrence('2026-12-14', { occurrenceDate: null }),
    ];
    expect(supersededTasks(tasks, H)).toEqual([]);
    expect(dueCount(tasks, H)).toBe(7);
  });

  it('nhóm và badge đã áp R5; ranh giới sắp tới là H+1..H+3', () => {
    const tasks = ['2026-12-16', '2026-12-18', H, '2026-12-21', '2026-12-23', '2026-12-24'].map(
      (d) => occurrence(d),
    );
    const groups = groupTasks(tasks, H);
    expect(groups.overdue.map((t) => t.dueDate)).toEqual(['2026-12-18']);
    expect(groups.today.map((t) => t.dueDate)).toEqual([H]);
    expect(groups.upcoming.map((t) => t.dueDate)).toEqual(['2026-12-21', '2026-12-23']);
    expect(dueCount(tasks, H)).toBe(2);
  });
});

describe('AC-T6-1k/1l/1m/1n: ngày quá khứ, tương lai, cây kết thúc, nội dung không còn', () => {
  it('bắt đầu 365 ngày trước: đúng 1 lần quá hạn mỗi mẫu', () => {
    const today = '2026-12-20';
    const planned = plan(
      speciesWith(repeat('co', every(1)), repeat('tia', every(3))),
      plantAt(addDays(today, -365)),
      today,
    )!;
    for (const id of ['co', 'tia']) {
      const overdue = planned.filter((t) => t.templateId === id && t.dueDate < today);
      expect(overdue).toHaveLength(1);
    }
  });

  it('V = H+10, mỗi ngày: đúng 5 việc H+10..H+14', () => {
    const planned = dates(
      plan(speciesWith(repeat('co', every(1))), plantAt('2026-12-30'), '2026-12-20'),
    );
    expect(planned).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(plan(speciesWith(repeat('co', every(1))), plantAt('2027-01-04'), '2026-12-20')).toEqual(
      [],
    );
  });

  it('cây đã kết thúc, loại cây hoặc giai đoạn không còn: trả null, không ném lỗi', () => {
    const species = speciesWith(repeat('co', every(1)));
    const today = '2026-12-20';
    expect(plan(species, { ...plantAt(today), status: 'dead' }, today)).toBeNull();
    expect(plan(undefined, plantAt(today), today)).toBeNull();
    expect(plan(species, plantAt(today, 'la'), today)).toBeNull();
  });

  it('một mẫu có số liệu hỏng bị bỏ qua, mẫu khác vẫn sinh', () => {
    const species = speciesWith(repeat('hong', { values: [] }), once('tot', 1));
    expect(dates(plan(species, plantAt('2026-12-01'), '2026-12-01'))).toEqual(['2026-12-02']);
  });
});

describe('AC-T6-1o: nội dung đổi sau khi đã tạo việc', () => {
  it('đổi 2 thành 3 ngày: việc mới chỉ có ngày gốc sau ngày gốc lớn nhất đã có', () => {
    const plant = plantAt('2026-12-01');
    const existing = plan(speciesWith(repeat('co', every(2))), plant, '2026-12-01')!.map((t) =>
      toTask(t),
    );
    expect(existing.at(-1)!.occurrenceDate).toBe('2026-12-15');
    const next = plan(speciesWith(repeat('co', every(3))), plant, '2026-12-05', existing);
    expect(dates(next)).toEqual(['2026-12-16', '2026-12-19']);
  });

  it('đổi duration hoặc offset: không có việc R4 hay việc một lần thứ hai', () => {
    const build = (days: number): ScheduleSpeciesLike => ({
      water: {},
      stages: [
        { key: 'cuoi', duration: every(1), tasks: [once('bon', days)] },
        { key: 'sau', duration: measure([1, 1, 'day']), tasks: [] },
      ].map((s) => ({ ...s, duration: measure([days, days, 'day']) })),
    });
    const plant = plantAt('2026-12-01');
    const existing = plan(build(5), plant, '2026-12-01')!.map((t) => toTask(t));
    expect(existing).toHaveLength(2);
    expect(plan(build(9), plant, '2026-12-01', existing)).toEqual([]);
  });
});

describe('FR-10: việc lạc giai đoạn', () => {
  it('chỉ tính việc engine còn pending của giai đoạn khác', () => {
    const [planned] = plan(speciesWith(once('bon', 1)), plantAt('2026-12-01'), '2026-12-01')!;
    const plant = plantAt('2026-12-05', 'moi');
    expect(hasStrayTasks(plant, [toTask(planned!)])).toBe(true);
    expect(hasStrayTasks(plant, [toTask(planned!, { status: 'done' })])).toBe(false);
    expect(hasStrayTasks(plant, [toTask(planned!, { occurrenceDate: null })])).toBe(false);
    expect(hasStrayTasks(plantAt('2026-12-01'), [toTask(planned!)])).toBe(false);
  });
});

describe('AC-T6-4b: kết quả không phụ thuộc múi giờ của máy', () => {
  /** Biến môi trường của Node (test chạy ở môi trường node; tsconfig app không có kiểu node). */
  const { env } = (
    globalThis as unknown as { process: { env: Record<string, string | undefined> } }
  ).process;
  const original = env.TZ;
  afterEach(() => {
    if (original === undefined) delete env.TZ;
    else env.TZ = original;
  });

  it('UTC, Asia/Ho_Chi_Minh, America/Los_Angeles', () => {
    const results = ['UTC', 'Asia/Ho_Chi_Minh', 'America/Los_Angeles'].map((tz) => {
      env.TZ = tz;
      const planned = plan(
        speciesWith(once('bon', 3), repeat('co', every(2))),
        plantAt('2026-12-15'),
        '2026-12-31',
      )!;
      return {
        planned,
        due: dueCount(
          planned.map((t) => toTask(t, { id: t.dueDate })),
          '2026-12-31',
        ),
      };
    });
    expect(results[1]).toEqual(results[0]);
    expect(results[2]).toEqual(results[0]);
  });
});
