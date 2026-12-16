import { describe, expect, it } from 'vitest';
import type { Plant } from '../../src/content/index.ts';
import {
  CANDIDATES,
  checkBetaThreshold,
  checkCandidates,
  checkDifficulty,
  checkIllustrations,
  checkNoQuotes,
  checkNumbersInText,
  checkReportBlocks,
  checkReportConflicts,
  checkReportUrls,
  checkSlugs,
  checkWateringRules,
  checkWhatToDo,
  checkWhitelist,
  computeDifficulty,
  countSentences,
  loadBetaContent,
  numbersIn,
  parseReportExcluded,
  runAllChecks,
  type BetaContent,
} from './beta-checks.ts';

/** T3b mục 7.1: K1-K13 chạy trên dữ liệu thật, và mỗi kiểm có ca âm (dữ liệu/báo cáo giả lập vi phạm). */
const real = loadBetaContent();
const fresh = (): BetaContent => structuredClone(real);
const plantOf = (content: BetaContent, slug: string): Plant =>
  content.plants.find((p) => p.slug === slug)!;

describe('T3b: dữ liệu thật đạt K1-K13', () => {
  it('runAllChecks không có vấn đề nào', () => {
    expect(runAllChecks(real)).toEqual([]);
  });

  it('bản beta có 3 cây rau-den, hung-que, ot', () => {
    expect(real.plants.map((p) => p.slug).sort()).toEqual(['hung-que', 'ot', 'rau-den']);
  });
});

describe('K1 ngưỡng beta', () => {
  it('đạt với dữ liệu thật', () => {
    expect(checkBetaThreshold(real.plants, real.report)).toEqual([]);
  });
  it('fail khi 0 cây', () => {
    expect(checkBetaThreshold([], real.report)).toHaveLength(1);
  });
  it('fail khi báo cáo không có đúng cụm bản beta, N cây', () => {
    const report = real.report.replaceAll('bản beta, 3 cây', 'bản thử nghiệm');
    expect(checkBetaThreshold(real.plants, report).join()).toContain('bản beta, 3 cây');
  });
  it('fail khi số cây khác N trong cụm (vd còn 2 file cây)', () => {
    expect(checkBetaThreshold(real.plants.slice(0, 2), real.report)).not.toEqual([]);
  });
  it('fail khi báo cáo có thêm cụm với N khác', () => {
    const report = `${real.report}\nbản beta, 4 cây`;
    expect(checkBetaThreshold(real.plants, report)).toHaveLength(1);
  });
});

describe('K2 đủ ứng viên', () => {
  it('mục cây bị loại có đủ 9 cây chưa phát hành', () => {
    expect([...parseReportExcluded(real.report)].sort()).toEqual(
      CANDIDATES.map((c) => c.name)
        .filter((n) => !['rau dền', 'húng quế', 'ớt'].includes(n))
        .sort(),
    );
  });
  it('fail khi thiếu một ứng viên trong mục cây bị loại', () => {
    const report = real.report.replace(/^\| Xà lách /m, '| Ghi chú ');
    expect(checkCandidates(real.plants, report).join()).toContain('xà lách');
  });
  it('fail khi cây phát hành lại nằm trong mục cây bị loại', () => {
    const report = real.report.replace(/^\| Cà chua bi /m, '| Cà chua bi, ớt ');
    expect(checkCandidates(real.plants, report).join()).toContain('cây phát hành "ớt"');
  });
  it('fail khi bỏ một cây khỏi dữ liệu mà không ghi vào mục cây bị loại', () => {
    const plants = real.plants.filter((p) => p.slug !== 'ot');
    expect(checkCandidates(plants, real.report).join()).toContain('ớt');
  });
});

describe('K3 slug', () => {
  it('fail khi slug ngoài 12 ứng viên', () => {
    const c = fresh();
    c.plants[0]!.slug = 'ca-rot';
    expect(checkSlugs(c.plants)).toHaveLength(1);
  });
  it('fail khi slug trùng', () => {
    const c = fresh();
    c.plants[1]!.slug = c.plants[0]!.slug;
    expect(checkSlugs(c.plants).join()).toContain('bị trùng');
  });
});

describe('K4 URL dữ liệu <-> báo cáo', () => {
  it('fail khi sources.json có URL báo cáo không có', () => {
    const c = fresh();
    c.sources.push({ ...c.sources[0]!, id: 'nguon-moi', url: 'https://www.rhs.org.uk/khac' });
    expect(checkReportUrls(c.sources, c.report).join()).toContain('thiếu trong báo cáo');
  });
  it('fail khi báo cáo có URL không có trong sources.json', () => {
    const c = fresh();
    const removed = c.sources.pop()!;
    expect(checkReportUrls(c.sources, c.report).join()).toContain(removed.url);
  });
});

describe('K5 khối dùng nguồn <-> báo cáo', () => {
  it('fail khi dữ liệu thêm nguồn vào một khối mà báo cáo không ghi', () => {
    const c = fresh();
    const plant = plantOf(c, 'rau-den');
    plant.supplies!.sources.push('ufifas-hs1407-rau-den');
    expect(checkReportBlocks(c.plants, c.sources, c.report).join()).toContain(
      'báo cáo thiếu khối rau-den|supplies',
    );
  });
  it('fail khi báo cáo ghi khối không dùng nguồn đó', () => {
    const c = fresh();
    const plant = plantOf(c, 'hung-que');
    plant.overview.sources = ['umn-hung-que'];
    const problems = checkReportBlocks(c.plants, c.sources, c.report).join('\n');
    expect(problems).toContain(
      'hcmuaf-hung-que: báo cáo ghi khối không dùng nguồn này hung-que|overview',
    );
  });
});

describe('K6 mâu thuẫn <-> báo cáo', () => {
  it('fail khi có Measure mâu thuẫn chưa ghi trong báo cáo', () => {
    const c = fresh();
    const plant = plantOf(c, 'hung-que');
    plant.stages[0]!.sources.push('umn-hung-que');
    plant.stages[0]!.duration.values.push({
      min: 42,
      max: 56,
      unit: 'day',
      sources: ['umn-hung-que'],
    });
    expect(checkReportConflicts(c.plants, c.report).join()).toContain(
      'hung-que|stages[uom-cay-con]|duration',
    );
  });
  it('fail khi báo cáo ghi mâu thuẫn không còn trong dữ liệu', () => {
    const c = fresh();
    plantOf(c, 'ot').stages[0]!.duration.values.pop();
    expect(checkReportConflicts(c.plants, c.report).join()).toContain('không có trong dữ liệu');
  });
});

describe('K7 whatToDo tối đa 3 câu', () => {
  it('đếm câu theo . ! ? theo sau là khoảng trắng hoặc hết chuỗi', () => {
    expect(countSentences('Một. Hai! Ba?')).toBe(3);
    expect(countSentences('Cao 2,5 cm. Xong')).toBe(2);
    expect(countSentences('Một câu')).toBe(1);
  });
  it('fail khi có 4 câu', () => {
    const c = fresh();
    c.plants[0]!.stages[0]!.steps[0]!.whatToDo = 'Một. Hai. Ba. Bốn.';
    expect(checkWhatToDo(c.plants)).toHaveLength(1);
  });
});

describe('K8 không trích dẫn trực tiếp', () => {
  for (const quote of ['"', '“', '”', '«', '»']) {
    it(`fail khi có ký tự ${quote}`, () => {
      const c = fresh();
      c.plants[0]!.stages[1]!.completionSigns[0] = `Cây ${quote}đủ lớn${quote}`;
      expect(checkNoQuotes(c.plants)).toHaveLength(1);
    });
  }
  it('kiểm cả item của vật tư và nhãn figure', () => {
    const c = fresh();
    plantOf(c, 'ot').supplies!.items[0]!.note = '"ghi chú"';
    plantOf(c, 'ot').overview.figures![0]!.label = '«nhãn»';
    expect(checkNoQuotes(c.plants)).toHaveLength(2);
  });
});

describe('K9 số trong văn bản', () => {
  it('đọc số kiểu Việt', () => {
    expect(numbersIn('cao 2,5 cm, 10 đến 15 ngày, 4.000 lux')).toEqual([2.5, 10, 15, 4000]);
  });
  it('fail khi văn bản có số không có Measure/figure cùng khối', () => {
    const c = fresh();
    plantOf(c, 'rau-den').overview.text += ' Cây cao 99 cm.';
    expect(checkNumbersInText(c.plants).join()).toContain('rau-den overview: số 99');
  });
  it('fail khi số chỉ có ở Measure của khối khác', () => {
    const c = fresh();
    // 25 là thời lượng của giai đoạn, không phải của bước.
    plantOf(c, 'rau-den').stages[0]!.steps[1]!.whatToDo = 'Che nắng trong 25 ngày.';
    expect(checkNumbersInText(c.plants)).toHaveLength(1);
  });
  it('fail khi tên cây có chữ số', () => {
    const c = fresh();
    c.plants[0]!.name = 'Cây số 1';
    expect(checkNumbersInText(c.plants)).toHaveLength(1);
  });
});

describe('K10 quy tắc tưới', () => {
  const waterTask = {
    id: 'tuoi-nuoc',
    type: 'water' as const,
    title: 'Tưới',
    instruction: 'Tưới cây.',
    schedule: {
      type: 'repeat' as const,
      interval: {
        values: [{ min: 1, max: 1, unit: 'days-between' as const, sources: ['kndn-rau-den'] }],
      },
    },
    sources: ['kndn-rau-den'],
  };
  it('fail (FR-14) khi không có frequency mà có việc tưới lặp', () => {
    const c = fresh();
    plantOf(c, 'rau-den').stages[1]!.tasks.push(structuredClone(waterTask));
    expect(checkWateringRules(c.plants)).toHaveLength(1);
  });
  it('fail (FR-15) khi có frequency mà một giai đoạn không có việc tưới lặp', () => {
    const c = fresh();
    const plant = plantOf(c, 'rau-den');
    plant.water.frequency = {
      values: [{ min: 2, max: 2, unit: 'times-per-day', sources: ['kndn-rau-den'] }],
    };
    plant.stages[0]!.tasks.push(structuredClone(waterTask));
    plant.stages[1]!.tasks.push({ ...structuredClone(waterTask), id: 'tuoi-hai' });
    expect(checkWateringRules(c.plants).join()).toContain('thu-hoach-hai-tia');
  });
  it('đạt (FR-15) khi có frequency và mọi giai đoạn có việc tưới lặp', () => {
    const c = fresh();
    const plant = plantOf(c, 'rau-den');
    plant.water.frequency = {
      values: [{ min: 2, max: 2, unit: 'times-per-day', sources: ['kndn-rau-den'] }],
    };
    plant.stages.forEach((stage, i) =>
      stage.tasks.push({ ...structuredClone(waterTask), id: `tuoi-${i + 1}` }),
    );
    expect(checkWateringRules(c.plants)).toEqual([]);
  });
});

describe('K11 độ khó', () => {
  const withDays = (max: number, unit: 'day' | 'week' = 'day') =>
    computeDifficulty({
      harvestTime: {
        daysToHarvest: { values: [{ min: 1, max, unit, sources: ['x'] }] },
        sources: ['x'],
      },
    });
  it('ngưỡng: <= 60 -> 1, 61..120 -> 2, > 120 -> 3 (tuần đổi ra ngày)', () => {
    expect(withDays(60)).toBe(1);
    expect(withDays(61)).toBe(2);
    expect(withDays(120)).toBe(2);
    expect(withDays(121)).toBe(3);
    expect(withDays(9, 'week')).toBe(2);
  });
  it('giá trị trong file khớp: rau dền 1, húng quế 1, ớt 2', () => {
    expect(Object.fromEntries(real.plants.map((p) => [p.slug, p.difficulty]))).toEqual({
      'rau-den': 1,
      'hung-que': 1,
      ot: 2,
    });
  });
  it('fail khi difficulty khác giá trị tính lại', () => {
    const c = fresh();
    plantOf(c, 'ot').difficulty = 1;
    expect(checkDifficulty(c.plants)).toHaveLength(1);
  });
});

describe('K12 ảnh tự tạo', () => {
  it('fail khi illustration không phải self-made', () => {
    const c = fresh();
    c.plants[0]!.illustration = { ...c.plants[0]!.illustration, license: 'CC-BY-4.0' };
    expect(checkIllustrations(c.plants)).toHaveLength(1);
  });
  it('fail khi ảnh của bước không phải self-made', () => {
    const c = fresh();
    c.plants[0]!.stages[0]!.steps[0]!.image = {
      kind: 'image',
      ref: 'x.webp',
      alt: 'Ảnh',
      license: 'CC0-1.0',
    };
    expect(checkIllustrations(c.plants)).toHaveLength(1);
  });
});

describe('K13 whitelist', () => {
  it('fail khi thiếu khuyennong.danang.gov.vn', () => {
    const entries = real.whitelist.filter((e) => e.domain !== 'khuyennong.danang.gov.vn');
    expect(checkWhitelist(entries).length).toBeGreaterThanOrEqual(1);
  });
  it('fail khi số mục khác 20', () => {
    expect(checkWhitelist([...real.whitelist, { domain: 'vi-du.org' }])).toHaveLength(1);
  });
});
