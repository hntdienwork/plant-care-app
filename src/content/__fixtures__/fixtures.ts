/** CHỈ DÙNG TRONG TEST. Mỗi fixture FAIL = validBundle() + đúng một thay đổi (mục 12). */
import {
  FIXTURE_SLUG,
  S1,
  S2,
  S3,
  S4,
  minimalBundle,
  validBundle,
  type Draft,
} from './validBundle.ts';

export interface Fixture {
  id: string;
  description: string;
  build: () => unknown;
  expectedCodes: string[];
  /** Đường dẫn (trong cây, dùng tên định danh) của lỗi đầu tiên. */
  expectedPath?: string;
}

const MISSING_ID = 'khong-ton-tai';

function mutate(fn: (bundle: Draft, plant: Draft) => void): () => unknown {
  return () => {
    const bundle: Draft = validBundle();
    fn(bundle, bundle.plants[0]);
    return bundle;
  };
}

function fail(
  id: string,
  description: string,
  expectedCodes: string[],
  build: () => unknown,
  expectedPath?: string,
): Fixture {
  return { id, description, build, expectedCodes, ...(expectedPath ? { expectedPath } : {}) };
}

// ---------- PASS (mục 12.1) ----------
export const PASS_FIXTURES: { id: string; description: string; build: () => unknown }[] = [
  { id: 'P1', description: 'validBundle đầy đủ 12 loại khối', build: () => validBundle() },
  { id: 'P2', description: 'bản tối thiểu, khối tuỳ chọn vắng', build: () => minimalBundle() },
  {
    id: 'P3',
    description: 'mâu thuẫn từ 2 nguồn ở water.frequency',
    build: mutate((_b, p) => {
      p.water.frequency.values = [
        { min: 1, max: 2, unit: 'times-per-day', sources: [S1] },
        { min: 1, max: 1, unit: 'times-per-day', sources: [S2] },
      ];
    }),
  },
  {
    id: 'P4',
    description: 'mâu thuẫn 3 value cho stage.duration, lẫn đơn vị',
    build: mutate((_b, p) => {
      p.stages[0].sources = [S1, S2, S3];
      p.stages[0].duration.values = [
        { min: 14, max: 21, unit: 'day', sources: [S1] },
        { min: 3, max: 3, unit: 'week', sources: [S2] },
        { min: 10, max: 15, unit: 'day', sources: [S3] },
      ];
    }),
  },
  { id: 'P5', description: 'đồng thuận: một value có 2 id nguồn', build: () => validBundle() },
  ...[
    ['P6a', 'https://openknowledge.fao.org/x'],
    ['P6b', 'https://www.rhs.org.uk/x'],
    ['P6c', 'https://FAO.ORG/x'],
    ['P6d', 'https://www.fao.org:443/x'],
  ].map(([id, url]) => ({
    id: id as string,
    description: `subdomain/chuẩn hoá/cổng mặc định: ${url}`,
    build: mutate((b) => {
      b.sources[0].url = url;
    }),
  })),
  { id: 'P7', description: 'nguồn gov.vn kèm agricultureUnit', build: () => validBundle() },
  {
    id: 'P8',
    description: 'accessedAt đúng bằng hôm nay',
    build: mutate((b) => {
      b.sources[0].accessedAt = '2026-12-16';
    }),
  },
  {
    id: 'P9',
    description: 'giá trị đơn min = max, offsetDays min = 0',
    build: () => validBundle(),
  },
  {
    id: 'P10',
    description: 'bundle rỗng',
    build: () => ({ contentVersion: 1, sources: [], plants: [] }),
  },
  {
    id: 'P11',
    description: 'hai cây dùng chung nguồn',
    build: mutate((b, p) => {
      const second = structuredClone(p);
      second.slug = 'cay-mau-hai';
      b.plants.push(second);
    }),
  },
  {
    id: 'P12',
    description: 'Illustration CC-BY-4.0 kèm attributionSourceId',
    build: () => validBundle(),
  },
  {
    // T3b: trước là fixture FAIL x26. water.frequency nay tuỳ chọn (quyết định 4).
    id: 'P13',
    description: 'cây không có water.frequency (khối tưới chỉ có text)',
    build: mutate((_b, p) => {
      delete p.water.frequency;
    }),
  },
  {
    id: 'P14',
    description: 'bước không có why và successSign',
    build: mutate((_b, p) => {
      for (const stage of p.stages) {
        for (const step of stage.steps) {
          delete step.why;
          delete step.successSign;
        }
      }
    }),
  },
];

// ---------- (a) khối thiếu sources (mục 12.2) ----------
const BLOCKS: [string, string, (p: Draft) => Draft][] = [
  ['B1', 'overview', (p) => p.overview],
  ['B2', 'light', (p) => p.light],
  ['B3', 'water', (p) => p.water],
  ['B4', 'harvestTime', (p) => p.harvestTime],
  ['B5', 'plantingMethods[gieo-truc-tiep]', (p) => p.plantingMethods[0]],
  ['B6', 'stages[gieo-hat]', (p) => p.stages[0]],
  ['B7', 'stages[gieo-hat].steps[0]', (p) => p.stages[0].steps[0]],
  ['B8', 'stages[gieo-hat].tasks[tuoi-nuoc]', (p) => p.stages[0].tasks[0]],
  ['B9', 'soil', (p) => p.soil],
  ['B10', 'fertilizer', (p) => p.fertilizer],
  ['B11', 'supplies', (p) => p.supplies],
  ['B12', 'stages[gieo-hat].commonMistakes', (p) => p.stages[0].commonMistakes],
];

export const FAIL_A: Fixture[] = BLOCKS.flatMap(([code, path, get]) => [
  fail(
    `a-${code}-missing`,
    `khối ${path} thiếu key sources`,
    ['SOURCES_MISSING'],
    mutate((_b, p) => {
      delete get(p).sources;
    }),
    `${path}.sources`,
  ),
  fail(
    `a-${code}-empty`,
    `khối ${path} có sources rỗng`,
    ['SOURCES_EMPTY'],
    mutate((_b, p) => {
      get(p).sources = [];
    }),
    `${path}.sources`,
  ),
]);

// ---------- (b)(c)(d)(e) URL (mục 12.3) ----------
const URL_CASES: [string, string, string][] = [
  ['b1', '/abc', 'URL_NOT_ABSOLUTE'],
  ['b2', 'www.x.com/abc', 'URL_NOT_ABSOLUTE'],
  ['b3', 'www.fao.org/x', 'URL_NOT_ABSOLUTE'],
  ['b4', '//www.fao.org/x', 'URL_NOT_ABSOLUTE'],
  ['b5', 'https:www.fao.org/x', 'URL_NOT_ABSOLUTE'],
  ['b6', '', 'URL_NOT_ABSOLUTE'],
  ['b7', 'javascript:alert(1)', 'URL_NOT_ABSOLUTE'],
  ['b8', 'x.com:8080/abc', 'URL_NOT_ABSOLUTE'],
  ['c1', 'http://www.fao.org/x', 'URL_NOT_HTTPS'],
  ['c2', 'HTTP://www.fao.org/x', 'URL_NOT_HTTPS'],
  ['c3', 'ftp://www.fao.org/x', 'URL_NOT_HTTPS'],
  ['c4', 'HTTPS://www.fao.org/x', 'URL_NOT_HTTPS'],
  ['d1', 'https://example.com/page', 'DOMAIN_NOT_WHITELISTED'],
  ['d2', 'https://en.wikipedia.org/wiki/Basil', 'DOMAIN_NOT_WHITELISTED'],
  ['d3', 'https://www.umn.edu/', 'DOMAIN_NOT_WHITELISTED'],
  ['d4', 'https://ctu.edu.vn/', 'DOMAIN_NOT_WHITELISTED'],
  ['d5', 'https://shopee.vn/hat-giong', 'DOMAIN_NOT_WHITELISTED'],
  ['d6', 'https://www.facebook.com/fao', 'DOMAIN_NOT_WHITELISTED'],
  ['e1', 'https://fao.org.evil.com/x', 'DOMAIN_NOT_WHITELISTED'],
  ['e2', 'https://evilfao.org/x', 'DOMAIN_NOT_WHITELISTED'],
  ['e3', 'https://fao.org@evil.com/x', 'URL_HAS_CREDENTIALS'],
  ['e4', 'https://evil.com/?u=https://www.fao.org', 'DOMAIN_NOT_WHITELISTED'],
  ['e5', 'https://evil.com/www.fao.org/x', 'DOMAIN_NOT_WHITELISTED'],
  ['e6', 'https://www.fao.org./x', 'DOMAIN_NOT_WHITELISTED'],
  ['e7', 'https://fаo.org/x', 'DOMAIN_NOT_WHITELISTED'],
  ['e8', 'https://www.fao.org.vn/x', 'DOMAIN_NOT_WHITELISTED'],
  ['e9', 'https://evil.com\\.fao.org/x', 'URL_INVALID_CHARS'],
  ['e10', 'https://www.fao.org:8443/x', 'URL_BAD_PORT'],
  ['e11', 'https://rhs.org.uk.evil.com/x', 'DOMAIN_NOT_WHITELISTED'],
  ['e12', 'https://mae.gov.vn.evil.vn/x', 'DOMAIN_NOT_WHITELISTED'],
  ['e13', 'https://evilgov.vn/', 'DOMAIN_NOT_WHITELISTED'],
  ['e14', 'https://gov.vn.evil.com/', 'DOMAIN_NOT_WHITELISTED'],
  ['e15', 'https://www.fao.org/x y', 'URL_INVALID_CHARS'],
];

export const FAIL_URL: Fixture[] = [
  ...URL_CASES.map(([id, url, code]) =>
    fail(
      id as string,
      `url = ${JSON.stringify(url)}`,
      [code as string],
      mutate((b) => {
        b.sources[0].url = url;
      }),
    ),
  ),
  fail(
    'b9',
    'url là số 123',
    ['SCHEMA_INVALID'],
    mutate((b) => {
      b.sources[0].url = 123;
    }),
  ),
];

// ---------- (f) tham chiếu id nguồn không tồn tại (mục 12.4) ----------
export const FAIL_F: Fixture[] = [
  fail(
    'f1',
    'overview.sources chỉ có id sai',
    ['SOURCE_REF_MISSING'],
    mutate((_b, p) => {
      p.overview.sources = [MISSING_ID];
    }),
    'overview.sources[0]',
  ),
  fail(
    'f2',
    'stages[0].sources có một id sai',
    ['SOURCE_REF_MISSING'],
    mutate((_b, p) => {
      p.stages[0].sources = [S1, MISSING_ID];
    }),
    'stages[gieo-hat].sources[1]',
  ),
  fail(
    'f3',
    'steps[0].sources có một id sai',
    ['SOURCE_REF_MISSING'],
    mutate((_b, p) => {
      p.stages[0].steps[0].sources = [S1, MISSING_ID];
    }),
    'stages[gieo-hat].steps[0].sources[1]',
  ),
  fail(
    'f4',
    'tasks[0].sources có một id sai',
    ['SOURCE_REF_MISSING'],
    mutate((_b, p) => {
      p.stages[0].tasks[0].sources = [S1, MISSING_ID];
    }),
    'stages[gieo-hat].tasks[tuoi-nuoc].sources[1]',
  ),
  fail(
    'f5',
    'water.frequency.values[0].sources có id sai',
    ['SOURCE_REF_MISSING', 'MEASURE_SOURCE_NOT_IN_BLOCK'],
    mutate((_b, p) => {
      p.water.frequency.values[0].sources = [S1, MISSING_ID];
    }),
  ),
  fail(
    'f6',
    'illustration.attributionSourceId sai',
    ['SOURCE_REF_MISSING'],
    mutate((_b, p) => {
      p.illustration.attributionSourceId = MISSING_ID;
    }),
    'illustration.attributionSourceId',
  ),
  fail(
    'f7',
    'id sai chính tả một ký tự',
    ['SOURCE_REF_MISSING'],
    mutate((_b, p) => {
      p.overview.sources = ['fao-gieo-hax', S3];
    }),
    'overview.sources[0]',
  ),
];

// ---------- (g) Source thiếu trường / ngày sai (mục 12.5) ----------
function src0(fn: (source: Draft) => void): () => unknown {
  return mutate((b) => fn(b.sources[0]));
}
export const FAIL_G: Fixture[] = [
  fail(
    'g1',
    'bỏ publisher',
    ['SOURCE_FIELD_MISSING'],
    src0((s) => delete s.publisher),
  ),
  fail(
    'g2',
    'bỏ title',
    ['SOURCE_FIELD_MISSING'],
    src0((s) => delete s.title),
  ),
  fail(
    'g3',
    'bỏ accessedAt',
    ['SOURCE_FIELD_MISSING'],
    src0((s) => delete s.accessedAt),
  ),
  fail(
    'g4',
    'publisher rỗng',
    ['SOURCE_FIELD_MISSING'],
    src0((s) => (s.publisher = '')),
  ),
  fail(
    'g5',
    'publisher chỉ khoảng trắng',
    ['SOURCE_FIELD_MISSING'],
    src0((s) => (s.publisher = '   ')),
  ),
  fail(
    'g6',
    'title rỗng',
    ['SOURCE_FIELD_MISSING'],
    src0((s) => (s.title = '')),
  ),
  fail(
    'g7',
    'accessedAt 2026-1-5',
    ['SOURCE_DATE_INVALID'],
    src0((s) => (s.accessedAt = '2026-1-5')),
  ),
  fail(
    'g8',
    'accessedAt 2026-02-30',
    ['SOURCE_DATE_INVALID'],
    src0((s) => (s.accessedAt = '2026-02-30')),
  ),
  fail(
    'g9',
    'accessedAt 08/12/2026',
    ['SOURCE_DATE_INVALID'],
    src0((s) => (s.accessedAt = '08/12/2026')),
  ),
  fail(
    'g10',
    'accessedAt là số',
    ['SOURCE_DATE_INVALID'],
    src0((s) => (s.accessedAt = 20261208)),
  ),
  fail(
    'g11',
    'accessedAt = hôm nay + 1',
    ['SOURCE_DATE_FUTURE'],
    src0((s) => (s.accessedAt = '2026-12-17')),
  ),
  fail(
    'g12',
    'accessedAt 2099-01-01',
    ['SOURCE_DATE_FUTURE'],
    src0((s) => (s.accessedAt = '2099-01-01')),
  ),
];

// ---------- (h) giá trị số không có nguồn (mục 12.6) ----------
const MEASURE_SPOTS: [string, string, (p: Draft) => Draft][] = [
  ['M1', 'water.frequency', (p) => p.water.frequency.values[0]],
  ['M2', 'light.sunHours', (p) => p.light.sunHours.values[0]],
  ['M3', 'harvestTime.daysToHarvest', (p) => p.harvestTime.daysToHarvest.values[0]],
  ['M4', 'stages[gieo-hat].duration', (p) => p.stages[0].duration.values[0]],
  [
    'M5',
    'stages[gieo-hat].tasks[tuoi-nuoc].schedule.interval',
    (p) => p.stages[0].tasks[0].schedule.interval.values[0],
  ],
  [
    'M6',
    'stages[gieo-hat].tasks[bon-phan].schedule.offsetDays',
    (p) => p.stages[0].tasks[1].schedule.offsetDays.values[0],
  ],
  ['M7', 'stages[gieo-hat].tasks[tuoi-nuoc].dose', (p) => p.stages[0].tasks[0].dose.values[0]],
  [
    'M8',
    'stages[gieo-hat].steps[0].figures[0].measure',
    (p) => p.stages[0].steps[0].figures[0].measure.values[0],
  ],
];

export const FAIL_H: Fixture[] = [
  ...MEASURE_SPOTS.flatMap(([code, path, get]) => [
    fail(
      `${code}-missing`,
      `${path}.values[0] thiếu sources`,
      ['VALUE_SOURCES_MISSING'],
      mutate((_b, p) => {
        delete get(p).sources;
      }),
      `${path}.values[0].sources`,
    ),
    fail(
      `${code}-empty`,
      `${path}.values[0] có sources rỗng`,
      ['VALUE_SOURCES_EMPTY'],
      mutate((_b, p) => {
        get(p).sources = [];
      }),
      `${path}.values[0].sources`,
    ),
  ]),
  fail(
    'h17',
    'P3 nhưng value thứ hai không có sources',
    ['VALUE_SOURCES_MISSING'],
    mutate((_b, p) => {
      p.water.frequency.values = [
        { min: 1, max: 2, unit: 'times-per-day', sources: [S1] },
        { min: 1, max: 1, unit: 'times-per-day' },
      ];
    }),
    'water.frequency.values[1].sources',
  ),
  fail(
    'h18',
    'water.frequency.values rỗng',
    ['MEASURE_EMPTY'],
    mutate((_b, p) => {
      p.water.frequency.values = [];
    }),
    'water.frequency.values',
  ),
];

// ---------- bổ sung x1-x28 (mục 12.7) ----------
const v = (min: number, max: number, unit: string, sources: string[]) => ({
  min,
  max,
  unit,
  sources,
});

export const FAIL_X: Fixture[] = [
  fail(
    'x1',
    'hai Source cùng id',
    ['SOURCE_DUPLICATE_ID'],
    mutate((b) => {
      b.sources.push({ ...b.sources[0], url: 'https://www.fao.org/fixture/test-dup-id' });
    }),
  ),
  fail(
    'x2',
    'hai Source cùng URL',
    ['SOURCE_DUPLICATE_URL'],
    mutate((b, p) => {
      b.sources.push({ ...b.sources[0], id: 'fao-trung-url' });
      p.overview.sources = [S1, S3, 'fao-trung-url'];
    }),
  ),
  fail(
    'x3',
    'Source fao.org tier 2 đặt tier 1',
    ['TIER_MISMATCH'],
    mutate((b) => {
      b.sources[0].tier = 1;
    }),
  ),
  fail(
    'x4',
    'nguồn gov.vn thiếu agricultureUnit',
    ['GOV_UNIT_MISSING'],
    mutate((b) => {
      delete b.sources[3].agricultureUnit;
    }),
  ),
  fail(
    'x5',
    'nguồn khai báo nhưng không dùng',
    ['SOURCE_UNUSED'],
    mutate((b) => {
      b.sources.push({
        ...b.sources[0],
        id: 'fao-mo-coi',
        url: 'https://www.fao.org/fixture/test-5',
      });
    }),
  ),
  fail(
    'x6',
    'hai cây cùng slug',
    ['KEY_DUPLICATE'],
    mutate((b, p) => {
      b.plants.push(structuredClone(p));
    }),
  ),
  fail(
    'x7',
    'hai giai đoạn cùng key',
    ['KEY_DUPLICATE'],
    mutate((_b, p) => {
      p.stages[2].key = 'gieo-hat';
    }),
  ),
  fail(
    'x8',
    'hai việc cùng id',
    ['KEY_DUPLICATE'],
    mutate((_b, p) => {
      p.stages[0].tasks[1].id = 'tuoi-nuoc';
    }),
  ),
  fail(
    'x9',
    'hai phương pháp trồng cùng key',
    ['KEY_DUPLICATE'],
    mutate((_b, p) => {
      p.plantingMethods[1].key = 'gieo-truc-tiep';
    }),
  ),
  fail(
    'x10',
    'startStageKey không có trong stages',
    ['PLANTING_START_STAGE_MISSING'],
    mutate((_b, p) => {
      p.plantingMethods[0].startStageKey = 'khong-co';
    }),
    'plantingMethods[gieo-truc-tiep].startStageKey',
  ),
  fail(
    'x11',
    'min 3 max 2',
    ['MEASURE_RANGE_INVALID'],
    mutate((_b, p) => {
      p.stages[0].duration.values[0] = v(3, 2, 'day', [S1]);
    }),
  ),
  fail(
    'x12',
    'schedule.interval dùng unit day',
    ['MEASURE_UNIT_MISMATCH'],
    mutate((_b, p) => {
      p.stages[0].tasks[0].schedule.interval.values[0].unit = 'day';
    }),
  ),
  fail(
    'x13',
    'Measure trộn day và cm',
    ['MEASURE_UNIT_MISMATCH'],
    mutate((_b, p) => {
      p.stages[0].steps[0].figures[0].measure.values.push(v(1, 2, 'day', [S3]));
    }),
  ),
  fail(
    'x14',
    'water.frequency min 0',
    ['MEASURE_OUT_OF_BOUNDS'],
    mutate((_b, p) => {
      p.water.frequency.values[0] = v(0, 1, 'times-per-day', [S1, S2]);
    }),
  ),
  fail(
    'x15',
    'stage.duration max 99999 ngày',
    ['MEASURE_OUT_OF_BOUNDS'],
    mutate((_b, p) => {
      p.stages[0].duration.values[0] = v(7, 99999, 'day', [S1]);
    }),
  ),
  fail(
    'x16',
    'stage.duration min 0',
    ['MEASURE_OUT_OF_BOUNDS'],
    mutate((_b, p) => {
      p.stages[0].duration.values[0] = v(0, 14, 'day', [S1]);
    }),
  ),
  fail(
    'x17',
    'hai value trùng min/max/unit',
    ['MEASURE_VALUE_DUPLICATE'],
    mutate((_b, p) => {
      p.water.frequency.values = [v(1, 2, 'times-per-day', [S1]), v(1, 2, 'times-per-day', [S2])];
    }),
  ),
  fail(
    'x18',
    'một id nguồn ở hai value',
    ['MEASURE_SOURCE_REPEATED'],
    mutate((_b, p) => {
      p.water.frequency.values = [v(1, 2, 'times-per-day', [S1]), v(1, 1, 'times-per-day', [S1])];
    }),
  ),
  fail(
    'x19',
    'id của value không nằm trong sources của khối',
    ['MEASURE_SOURCE_NOT_IN_BLOCK'],
    mutate((_b, p) => {
      p.water.frequency.values[0].sources = [S1, S3];
    }),
  ),
  fail(
    'x20',
    'sources lặp id',
    ['SOURCE_REF_DUPLICATE'],
    mutate((_b, p) => {
      p.overview.sources = [S1, S1];
    }),
    'overview.sources[1]',
  ),
  fail(
    'x21',
    'viết source thay vì sources',
    ['SOURCES_MISSING', 'SCHEMA_INVALID'],
    mutate((_b, p) => {
      p.overview.source = p.overview.sources;
      delete p.overview.sources;
    }),
  ),
  fail(
    'x22',
    'text chứa <script>',
    ['SCHEMA_INVALID'],
    mutate((_b, p) => {
      p.overview.text = '<script>alert(1)</script>';
    }),
    'overview.text',
  ),
  fail(
    'x23',
    'CC-BY không có attributionSourceId',
    ['IMAGE_ATTRIBUTION_MISSING'],
    mutate((_b, p) => {
      delete p.illustration.attributionSourceId;
    }),
  ),
  fail(
    'x24a',
    'group: tree',
    ['SCHEMA_INVALID'],
    mutate((_b, p) => {
      p.group = 'tree';
    }),
    'group',
  ),
  fail(
    'x24b',
    'difficulty: 4',
    ['SCHEMA_INVALID'],
    mutate((_b, p) => {
      p.difficulty = 4;
    }),
    'difficulty',
  ),
  fail(
    'x24c',
    'light.level: sun',
    ['SCHEMA_INVALID'],
    mutate((_b, p) => {
      p.light.level = 'sun';
    }),
    'light.level',
  ),
  fail(
    'x25',
    'chỉ 2 giai đoạn',
    ['SCHEMA_INVALID'],
    mutate((_b, p) => {
      p.stages.pop();
    }),
    'stages',
  ),
  fail(
    'x27',
    'key lạ stages[0].extra',
    ['SCHEMA_INVALID'],
    mutate((_b, p) => {
      p.stages[0].extra = 1;
    }),
    'stages[gieo-hat].extra',
  ),
  fail(
    'x28',
    'task.type: spray',
    ['SCHEMA_INVALID'],
    mutate((_b, p) => {
      p.stages[0].tasks[0].type = 'spray';
    }),
    'stages[gieo-hat].tasks[tuoi-nuoc].type',
  ),
  // T3b: x26 (thiếu water.frequency) đã chuyển thành PASS P13. why/successSign tuỳ chọn nhưng có mặt thì không được rỗng.
  fail(
    'x29',
    'why rỗng',
    ['SCHEMA_INVALID'],
    mutate((_b, p) => {
      p.stages[0].steps[0].why = '';
    }),
    'stages[gieo-hat].steps[0].why',
  ),
  fail(
    'x30',
    'why chỉ khoảng trắng',
    ['SCHEMA_INVALID'],
    mutate((_b, p) => {
      p.stages[0].steps[0].why = '   ';
    }),
    'stages[gieo-hat].steps[0].why',
  ),
  fail(
    'x31',
    'successSign rỗng',
    ['SCHEMA_INVALID'],
    mutate((_b, p) => {
      p.stages[0].steps[0].successSign = '';
    }),
    'stages[gieo-hat].steps[0].successSign',
  ),
  fail(
    'x32',
    'successSign chỉ khoảng trắng',
    ['SCHEMA_INVALID'],
    mutate((_b, p) => {
      p.stages[0].steps[0].successSign = ' \t ';
    }),
    'stages[gieo-hat].steps[0].successSign',
  ),
  fail(
    'x33',
    'water.frequency có mặt nhưng values rỗng (frequency tuỳ chọn vẫn phải hợp lệ khi có)',
    ['MEASURE_EMPTY'],
    mutate((_b, p) => {
      p.water.frequency = { values: [] };
    }),
    'water.frequency.values',
  ),
  fail(
    'x34',
    'water.frequency có mặt, sai nhóm đơn vị (day)',
    ['MEASURE_UNIT_MISMATCH'],
    mutate((_b, p) => {
      p.water.frequency.values[0].unit = 'day';
    }),
  ),
];

export const ALL_FAIL_FIXTURES: Fixture[] = [
  ...FAIL_A,
  ...FAIL_URL,
  ...FAIL_F,
  ...FAIL_G,
  ...FAIL_H,
  ...FAIL_X,
];

export { FIXTURE_SLUG, S4 };
