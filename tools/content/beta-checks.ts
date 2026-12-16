/**
 * T3b: bộ kiểm K1-K13 cho dữ liệu thật và báo cáo `docs/content-sources.md` (mục 7.1 phân tích T3b).
 * Mỗi hàm thuần: nhận dữ liệu đã đọc, trả danh sách vấn đề (mảng rỗng = đạt). Đọc đĩa nằm ở `loadBetaContent`.
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plant, Source } from '../../src/content/index.ts';
import type { WhitelistEntry } from '../../src/content/schema/whitelist.ts';
import { collectBlocks } from '../../src/content/validate/relations.ts';
import { checkStructure } from '../../src/content/validate/structure.ts';
import { isConflicting, resolveDurationBounds } from '../../src/domain/measure.ts';
import { readContentFromDisk } from './readContentFromDisk.ts';

/** Không import testing.ts (kéo theo fixture): tự tính đường dẫn từ vị trí file. */
export const REPO_ROOT = resolve(import.meta.dirname, '../..');
export const REAL_DATA_DIR = join(REPO_ROOT, 'src/content/data');
export const REAL_WHITELIST = join(REPO_ROOT, 'src/content/whitelist/source-whitelist.json');
export const REPORT_PATH = join(REPO_ROOT, 'docs/content-sources.md');
export const PIPELINE_DIR = join(REPO_ROOT, 'docs/pipeline/t3b-noi-dung-thu-vien');

/** 12 ứng viên mục 3.3 kế hoạch tổng (K2, K3). Slug cố định. */
export const CANDIDATES: readonly { slug: string; name: string }[] = [
  { slug: 'rau-muong', name: 'rau muống' },
  { slug: 'cai-ngot', name: 'cải ngọt' },
  { slug: 'xa-lach', name: 'xà lách' },
  { slug: 'mong-toi', name: 'mồng tơi' },
  { slug: 'rau-den', name: 'rau dền' },
  { slug: 'hanh-la', name: 'hành lá' },
  { slug: 'hung-que', name: 'húng quế' },
  { slug: 'tia-to', name: 'tía tô' },
  { slug: 'rau-ram', name: 'rau răm' },
  { slug: 'bac-ha', name: 'bạc hà' },
  { slug: 'ot', name: 'ớt' },
  { slug: 'ca-chua-bi', name: 'cà chua bi' },
];

export const BETA_MIN_FULL = 6;
export const NEW_WHITELIST_DOMAIN = 'khuyennong.danang.gov.vn';
export const WHITELIST_SIZE = 20;

export const SECTION_SOURCES = 'Nguồn theo cây';
export const SECTION_CONFLICTS = 'Mâu thuẫn đã ghi nhận';
export const SECTION_EXCLUDED = 'Cây bị loại / chưa phát hành trong bản beta';

const QUOTES = /["“”«»]/;

// ---------------------------------------------------------------- đọc báo cáo

/** Nội dung của mục `## <tiêu đề>` (khớp khi tiêu đề chứa `title`), tới mục `## ` kế tiếp. Không có thì ''. */
export function reportSection(report: string, title: string): string {
  const lines = report.split(/\r?\n/);
  const start = lines.findIndex((line) => /^## /.test(line) && line.includes(title));
  if (start < 0) return '';
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^## /.test(line));
  return (end < 0 ? rest : rest.slice(0, end)).join('\n');
}

/** Ô của một dòng bảng markdown (bỏ ô rỗng hai đầu). Dòng phân cách `|---|` trả []. */
function tableCells(line: string): string[] {
  if (!line.trim().startsWith('|')) return [];
  const cells = line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  if (cells.every((c) => /^:?-{3,}:?$/.test(c))) return [];
  return cells;
}

export interface ReportSources {
  /** URL -> tập `slug|đường dẫn khối` ghi trong báo cáo. */
  blocksByUrl: Map<string, Set<string>>;
}

/**
 * Mục "Nguồn theo cây": `### Tên (\`slug\`)` mở mục cây, dòng `- URL: <url>` mở một nguồn,
 * các dòng con `  - \`<đường dẫn khối>\`` là khối dùng nguồn đó.
 */
export function parseReportSources(report: string): ReportSources {
  const blocksByUrl = new Map<string, Set<string>>();
  let slug = '';
  let url = '';
  for (const line of reportSection(report, SECTION_SOURCES).split(/\r?\n/)) {
    const plant = /^### .*\(`([a-z0-9-]+)`\)/.exec(line);
    if (plant) {
      slug = plant[1]!;
      url = '';
      continue;
    }
    const urlLine = /^- URL: (\S+)/.exec(line);
    if (urlLine) {
      url = urlLine[1]!;
      if (!blocksByUrl.has(url)) blocksByUrl.set(url, new Set());
      continue;
    }
    const block = /^\s{2,}- `([^`]+)`\s*$/.exec(line);
    if (block && url !== '') blocksByUrl.get(url)!.add(`${slug}|${block[1]}`);
  }
  return { blocksByUrl };
}

/** Mục "Mâu thuẫn đã ghi nhận": dòng bảng `| \`slug\` | \`khối\` | \`trường\` | ... |` -> `slug|khối|trường`. */
export function parseReportConflicts(report: string): Set<string> {
  const out = new Set<string>();
  for (const line of reportSection(report, SECTION_CONFLICTS).split(/\r?\n/)) {
    const cells = tableCells(line);
    const code = cells.slice(0, 3).map((c) => /^`([^`]+)`$/.exec(c)?.[1]);
    if (code.length === 3 && code.every((c) => c !== undefined)) out.add(code.join('|'));
  }
  return out;
}

/** Mục "Cây bị loại...": tên cây ở ô đầu mỗi dòng bảng, nhiều cây ngăn bằng dấu phẩy (chữ thường). */
export function parseReportExcluded(report: string): Set<string> {
  const out = new Set<string>();
  const lines = reportSection(report, SECTION_EXCLUDED).split(/\r?\n/);
  let header = true;
  for (const line of lines) {
    const cells = tableCells(line);
    if (cells.length === 0) continue;
    if (header) {
      header = false; // dòng tiêu đề bảng
      continue;
    }
    for (const name of cells[0]!.split(',')) {
      const clean = name.replace(/[*`]/g, '').trim().toLowerCase();
      if (clean !== '') out.add(clean);
    }
  }
  return out;
}

// ---------------------------------------------------------------- K1-K3

/** K1: ngưỡng beta. */
export function checkBetaThreshold(plants: readonly Plant[], report: string): string[] {
  const n = plants.length;
  if (n === 0)
    return ['K1: không có cây nào được phát hành (N = 0): dừng, cần người dùng quyết định'];
  if (n >= BETA_MIN_FULL) return [];
  const problems: string[] = [];
  const phrases = [...report.matchAll(/bản beta, (\d+) cây/g)].map((x) => Number(x[1]));
  if (!phrases.includes(n)) problems.push(`K1: báo cáo thiếu đúng cụm "bản beta, ${n} cây"`);
  for (const other of phrases.filter((p) => p !== n)) {
    problems.push(`K1: báo cáo có cụm "bản beta, ${other} cây" khác số file cây (${n})`);
  }
  return problems;
}

/** K2: mọi ứng viên hoặc là cây phát hành, hoặc có tên trong mục cây bị loại (không cả hai). */
export function checkCandidates(plants: readonly Plant[], report: string): string[] {
  const published = new Set(plants.map((p) => p.slug));
  const excluded = parseReportExcluded(report);
  const problems: string[] = [];
  for (const { slug, name } of CANDIDATES) {
    const isPublished = published.has(slug);
    const isExcluded = excluded.has(name);
    if (!isPublished && !isExcluded) {
      problems.push(
        `K2: ứng viên "${name}" không phát hành mà cũng không có trong mục cây bị loại`,
      );
    }
    if (isPublished && isExcluded) {
      problems.push(`K2: cây phát hành "${name}" lại nằm trong mục cây bị loại`);
    }
  }
  const known = new Set(CANDIDATES.map((c) => c.name));
  for (const name of excluded) {
    if (!known.has(name)) problems.push(`K2: mục cây bị loại có tên lạ "${name}"`);
  }
  return problems;
}

/** K3: slug thuộc 12 ứng viên và không trùng. */
export function checkSlugs(plants: readonly Plant[]): string[] {
  const allowed = new Set(CANDIDATES.map((c) => c.slug));
  const seen = new Set<string>();
  const problems: string[] = [];
  for (const { slug } of plants) {
    if (!allowed.has(slug)) problems.push(`K3: slug "${slug}" không thuộc 12 ứng viên`);
    if (seen.has(slug)) problems.push(`K3: slug "${slug}" bị trùng`);
    seen.add(slug);
  }
  return problems;
}

// ---------------------------------------------------------------- K4-K6

/** Khối thực sự dùng từng id nguồn: id -> tập `slug|đường dẫn khối`. */
export function blocksUsingSources(plants: readonly Plant[]): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const plant of plants) {
    for (const block of collectBlocks(plant)) {
      for (const id of block.sources) {
        if (!out.has(id)) out.set(id, new Set());
        out.get(id)!.add(`${plant.slug}|${block.blockPath}`);
      }
    }
  }
  return out;
}

/** K4: tập URL trong sources.json = tập URL trong mục "Nguồn theo cây" của báo cáo. */
export function checkReportUrls(sources: readonly Source[], report: string): string[] {
  const inData = new Set(sources.map((s) => s.url));
  const inReport = new Set(parseReportSources(report).blocksByUrl.keys());
  const problems: string[] = [];
  for (const url of inData) {
    if (!inReport.has(url))
      problems.push(`K4: URL có trong sources.json nhưng thiếu trong báo cáo: ${url}`);
  }
  for (const url of inReport) {
    if (!inData.has(url))
      problems.push(`K4: URL có trong báo cáo nhưng không có trong sources.json: ${url}`);
  }
  return problems;
}

/** K5: với mỗi URL, danh sách khối ghi trong báo cáo = danh sách khối dùng id nguồn đó trong dữ liệu. */
export function checkReportBlocks(
  plants: readonly Plant[],
  sources: readonly Source[],
  report: string,
): string[] {
  const used = blocksUsingSources(plants);
  const { blocksByUrl } = parseReportSources(report);
  const problems: string[] = [];
  for (const source of sources) {
    const actual = used.get(source.id) ?? new Set<string>();
    const written = blocksByUrl.get(source.url) ?? new Set<string>();
    for (const block of actual) {
      if (!written.has(block)) problems.push(`K5: ${source.id}: báo cáo thiếu khối ${block}`);
    }
    for (const block of written) {
      if (!actual.has(block))
        problems.push(`K5: ${source.id}: báo cáo ghi khối không dùng nguồn này ${block}`);
    }
  }
  return problems;
}

/** Các Measure có mâu thuẫn (isConflicting) trong dữ liệu: `slug|khối|trường`. */
export function conflictingMeasures(plants: readonly Plant[]): Set<string> {
  const out = new Set<string>();
  for (const plant of plants) {
    for (const block of collectBlocks(plant)) {
      for (const located of block.measures) {
        if (isConflicting(located.measure.values)) {
          out.add(`${plant.slug}|${block.blockPath}|${located.field}`);
        }
      }
    }
  }
  return out;
}

/** K6: Measure mâu thuẫn <-> mục "Mâu thuẫn đã ghi nhận" khớp hai chiều. */
export function checkReportConflicts(plants: readonly Plant[], report: string): string[] {
  const actual = conflictingMeasures(plants);
  const written = parseReportConflicts(report);
  const problems: string[] = [];
  for (const key of actual) {
    if (!written.has(key)) problems.push(`K6: mâu thuẫn chưa ghi trong báo cáo: ${key}`);
  }
  for (const key of written) {
    if (!actual.has(key)) problems.push(`K6: báo cáo ghi mâu thuẫn không có trong dữ liệu: ${key}`);
  }
  return problems;
}

// ---------------------------------------------------------------- K7-K9

/** Số câu: câu kết thúc bằng `.`, `!`, `?` theo sau là khoảng trắng hoặc hết chuỗi. */
export function countSentences(text: string): number {
  const parts = text
    .trim()
    .split(/[.!?](?=\s|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length;
}

/** K7: `whatToDo` tối đa 3 câu. */
export function checkWhatToDo(plants: readonly Plant[]): string[] {
  const problems: string[] = [];
  for (const plant of plants) {
    for (const stage of plant.stages) {
      stage.steps.forEach((step, j) => {
        const n = countSentences(step.whatToDo);
        if (n > 3) {
          problems.push(
            `K7: ${plant.slug} stages[${stage.key}].steps[${j}].whatToDo có ${n} câu (> 3)`,
          );
        }
      });
    }
  }
  return problems;
}

/** Trường văn bản hiển thị (FR-17). */
export const TEXT_FIELDS = new Set([
  'text',
  'description',
  'whatToDo',
  'why',
  'successSign',
  'instruction',
  'title',
  'label',
  'completionSigns',
  'items',
  'name',
  'note',
  'alt',
  'aliases',
]);

/** Mọi chuỗi hiển thị trong một giá trị (đệ quy), kèm đường dẫn. */
function visibleStrings(value: unknown, path: string, out: { path: string; text: string }[]): void {
  if (Array.isArray(value)) {
    value.forEach((item, i) => visibleStrings(item, `${path}[${i}]`, out));
    return;
  }
  if (typeof value !== 'object' || value === null) return;
  for (const [key, child] of Object.entries(value)) {
    const childPath = path === '' ? key : `${path}.${key}`;
    if (TEXT_FIELDS.has(key)) {
      if (typeof child === 'string') out.push({ path: childPath, text: child });
      else if (Array.isArray(child)) {
        child.forEach((item, i) => {
          if (typeof item === 'string') out.push({ path: `${childPath}[${i}]`, text: item });
          else visibleStrings(item, `${childPath}[${i}]`, out);
        });
      } else visibleStrings(child, childPath, out);
    } else {
      visibleStrings(child, childPath, out);
    }
  }
}

/** K8: không có ký tự ngoặc kép trong trường văn bản hiển thị. */
export function checkNoQuotes(plants: readonly Plant[]): string[] {
  const problems: string[] = [];
  for (const plant of plants) {
    const found: { path: string; text: string }[] = [];
    visibleStrings(plant, '', found);
    for (const { path, text } of found) {
      if (QUOTES.test(text)) problems.push(`K8: ${plant.slug} ${path} chứa ngoặc kép`);
    }
  }
  return problems;
}

/** Số trong văn bản: `12`, `2,5` (dấu phẩy thập phân kiểu Việt). Dấu chấm giữa chữ số coi là ngăn nghìn. */
export function numbersIn(text: string): number[] {
  return [...text.matchAll(/\d+(?:[.,]\d+)*/g)].map((match) =>
    Number(match[0].replace(/\.(?=\d)/g, '').replace(',', '.')),
  );
}

const figureLabels = (figures: { label: string }[] | undefined): string[] =>
  (figures ?? []).map((f) => f.label);

/** Văn bản hiển thị của từng khối (cùng đường dẫn khối với validate). Khoá `(cây)`: trường cấp cây. */
export function blockTexts(plant: Plant): Map<string, string[]> {
  const out = new Map<string, string[]>();
  out.set('(cây)', [plant.name, ...plant.aliases, plant.illustration.alt]);
  out.set('overview', [plant.overview.text, ...figureLabels(plant.overview.figures)]);
  out.set('light', [plant.light.text, ...figureLabels(plant.light.figures)]);
  out.set('water', [plant.water.text, ...figureLabels(plant.water.figures)]);
  if (plant.soil) out.set('soil', [plant.soil.text, ...figureLabels(plant.soil.figures)]);
  if (plant.fertilizer) {
    out.set('fertilizer', [plant.fertilizer.text, ...figureLabels(plant.fertilizer.figures)]);
  }
  out.set('harvestTime', [
    ...(plant.harvestTime.text ? [plant.harvestTime.text] : []),
    ...figureLabels(plant.harvestTime.figures),
  ]);
  if (plant.supplies) {
    out.set(
      'supplies',
      plant.supplies.items.flatMap((item) => [item.name, ...(item.note ? [item.note] : [])]),
    );
  }
  for (const method of plant.plantingMethods) {
    out.set(`plantingMethods[${method.key}]`, [
      method.label,
      ...(method.description ? [method.description] : []),
    ]);
  }
  for (const stage of plant.stages) {
    const stagePath = `stages[${stage.key}]`;
    out.set(stagePath, [
      stage.name,
      stage.description,
      ...stage.completionSigns,
      ...figureLabels(stage.figures),
    ]);
    if (stage.commonMistakes)
      out.set(`${stagePath}.commonMistakes`, [...stage.commonMistakes.items]);
    stage.steps.forEach((step, j) => {
      out.set(`${stagePath}.steps[${j}]`, [
        step.title,
        step.whatToDo,
        ...(step.why ? [step.why] : []),
        ...(step.successSign ? [step.successSign] : []),
        ...(step.image ? [step.image.alt] : []),
        ...figureLabels(step.figures),
      ]);
    });
    for (const task of stage.tasks) {
      out.set(`${stagePath}.tasks[${task.id}]`, [task.title, task.instruction]);
    }
  }
  return out;
}

const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;

/** K9: mọi số trong văn bản của khối bằng min/max của một Measure/figure trong cùng khối. */
export function checkNumbersInText(plants: readonly Plant[]): string[] {
  const problems: string[] = [];
  for (const plant of plants) {
    const allowed = new Map<string, number[]>();
    for (const block of collectBlocks(plant)) {
      allowed.set(
        block.blockPath,
        block.measures.flatMap((l) => l.measure.values.flatMap((v) => [v.min, v.max])),
      );
    }
    for (const [blockPath, texts] of blockTexts(plant)) {
      const ok = allowed.get(blockPath) ?? [];
      for (const text of texts) {
        for (const n of numbersIn(text)) {
          if (!ok.some((x) => close(x, n))) {
            problems.push(
              `K9: ${plant.slug} ${blockPath}: số ${n} trong văn bản không có Measure/figure cùng khối`,
            );
          }
        }
      }
    }
  }
  return problems;
}

// ---------------------------------------------------------------- K10-K13

/** K10: FR-14 (vắng frequency) và FR-15 (có frequency). */
export function checkWateringRules(plants: readonly Plant[]): string[] {
  const problems: string[] = [];
  for (const plant of plants) {
    if (plant.water.frequency === undefined) {
      for (const stage of plant.stages) {
        for (const task of stage.tasks) {
          if (task.type === 'water' && task.schedule.type === 'repeat') {
            problems.push(
              `K10: ${plant.slug} không có water.frequency nhưng có việc tưới lặp ${stage.key}/${task.id}`,
            );
          }
          if (task.type === 'water' && task.schedule.type === 'once') {
            if (task.schedule.offsetDays.values.some((v) => v.sources.length === 0)) {
              problems.push(
                `K10: ${plant.slug} việc tưới một lần ${task.id} có offsetDays không nguồn`,
              );
            }
          }
        }
      }
    } else {
      for (const stage of plant.stages) {
        const repeat = stage.tasks.filter(
          (t) => t.type === 'water' && t.schedule.type === 'repeat' && t.sources.length > 0,
        );
        if (repeat.length === 0) {
          problems.push(
            `K10: ${plant.slug} có water.frequency nhưng giai đoạn ${stage.key} không có việc tưới lặp`,
          );
        }
      }
    }
  }
  return problems;
}

/** Ngưỡng độ khó (FR-22, chờ người dùng duyệt). H = maxDays của daysToHarvest. */
export const DIFFICULTY_THRESHOLDS = { easyMaxDays: 60, mediumMaxDays: 120 } as const;

/** FR-21: hàm thuần tính độ khó từ `harvestTime.daysToHarvest`. */
export function computeDifficulty(plant: Pick<Plant, 'harvestTime'>): 1 | 2 | 3 {
  const { maxDays } = resolveDurationBounds(plant.harvestTime.daysToHarvest.values);
  if (maxDays <= DIFFICULTY_THRESHOLDS.easyMaxDays) return 1;
  if (maxDays <= DIFFICULTY_THRESHOLDS.mediumMaxDays) return 2;
  return 3;
}

/** K11: `difficulty` khớp giá trị tính lại. */
export function checkDifficulty(plants: readonly Plant[]): string[] {
  return plants
    .filter((p) => p.difficulty !== computeDifficulty(p))
    .map(
      (p) =>
        `K11: ${p.slug} difficulty ${p.difficulty} khác giá trị tính lại ${computeDifficulty(p)}`,
    );
}

/** K12: ảnh minh hoạ của cây và của bước đều `self-made`. */
export function checkIllustrations(plants: readonly Plant[]): string[] {
  const problems: string[] = [];
  for (const plant of plants) {
    if (plant.illustration.license !== 'self-made') {
      problems.push(`K12: ${plant.slug} illustration.license = ${plant.illustration.license}`);
    }
    for (const stage of plant.stages) {
      stage.steps.forEach((step, j) => {
        if (step.image && step.image.license !== 'self-made') {
          problems.push(
            `K12: ${plant.slug} stages[${stage.key}].steps[${j}].image.license = ${step.image.license}`,
          );
        }
      });
    }
  }
  return problems;
}

/** K13: whitelist có domain mới và đúng 20 mục. */
export function checkWhitelist(entries: readonly Pick<WhitelistEntry, 'domain'>[]): string[] {
  const problems: string[] = [];
  if (!entries.some((e) => e.domain === NEW_WHITELIST_DOMAIN)) {
    problems.push(`K13: whitelist thiếu ${NEW_WHITELIST_DOMAIN}`);
  }
  if (entries.length !== WHITELIST_SIZE) {
    problems.push(`K13: whitelist có ${entries.length} mục, cần đúng ${WHITELIST_SIZE}`);
  }
  return problems;
}

// ---------------------------------------------------------------- đọc dữ liệu thật

export interface BetaContent {
  plants: Plant[];
  sources: Source[];
  whitelist: WhitelistEntry[];
  report: string;
}

/** Đọc dữ liệu thật, whitelist và báo cáo. Ném lỗi nếu cấu trúc nội dung sai (validate báo chi tiết). */
export function loadBetaContent(
  paths = { dataDir: REAL_DATA_DIR, whitelistPath: REAL_WHITELIST, reportPath: REPORT_PATH },
): BetaContent {
  const disk = readContentFromDisk(paths);
  if (disk.errors.length > 0) throw new Error('đọc nội dung lỗi, chạy npm run validate:content');
  const structure = checkStructure(disk.bundle);
  if (!structure.ok) throw new Error('nội dung sai cấu trúc, chạy npm run validate:content');
  const whitelist = (disk.whitelist as { entries: WhitelistEntry[] }).entries;
  return {
    plants: structure.data.plants,
    sources: structure.data.sources,
    whitelist,
    report: readFileSync(paths.reportPath, 'utf8'),
  };
}

/** Chạy cả K1-K13 trên một bộ dữ liệu. */
export function runAllChecks(content: BetaContent): string[] {
  const { plants, sources, whitelist, report } = content;
  return [
    ...checkBetaThreshold(plants, report),
    ...checkCandidates(plants, report),
    ...checkSlugs(plants),
    ...checkReportUrls(sources, report),
    ...checkReportBlocks(plants, sources, report),
    ...checkReportConflicts(plants, report),
    ...checkWhatToDo(plants),
    ...checkNoQuotes(plants),
    ...checkNumbersInText(plants),
    ...checkWateringRules(plants),
    ...checkDifficulty(plants),
    ...checkIllustrations(plants),
    ...checkWhitelist(whitelist),
  ];
}
