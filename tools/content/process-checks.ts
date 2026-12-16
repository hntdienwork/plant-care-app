/**
 * T3b: lệnh quy trình P1-P4 (mục 7.2 phân tích T3b). Chạy tay, không nằm trong `npm test`.
 *   npm run content:blocks    P1 liệt kê khối (tổng = stats.blocks của validate)
 *   npm run content:trace     P2 độ phủ bảng truy vết trong 02-develop-log.md
 *   npm run content:evidence  P3 độ phủ chứng cứ research/<slug>.md
 *   npm run content:overlap   P4 kiểm trùng 15 từ với .cache/t3b-sources (không có thì bỏ qua)
 * Các hàm lõi là hàm thuần (test ở process-checks.test.ts). Phần chạy lệnh ở cuối file.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { Plant, Source } from '../../src/content/index.ts';
import { collectBlocks } from '../../src/content/validate/relations.ts';
import { blockTexts, loadBetaContent, PIPELINE_DIR, REPO_ROOT } from './beta-checks.ts';
import { validateFromDisk } from './validateFromDisk.ts';

export const DEVELOP_LOG = join(PIPELINE_DIR, '02-develop-log.md');
export const RESEARCH_DIR = join(PIPELINE_DIR, 'research');
export const CACHE_DIR = join(REPO_ROOT, '.cache/t3b-sources');

export const TRACE_BLOCKS_HEADING = 'Bảng truy vết khối';
export const TRACE_VALUES_HEADING = 'Bảng truy vết giá trị số';
export const OVERLAP_WORDS = 15;

// ---------------------------------------------------------------- P1

/** P1: danh sách đường dẫn khối theo cây, đánh số từ 1 liên tục qua mọi cây. */
export function listBlocks(
  plants: readonly Plant[],
): { index: number; plant: string; blockPath: string }[] {
  const out: { index: number; plant: string; blockPath: string }[] = [];
  for (const plant of plants) {
    for (const block of collectBlocks(plant)) {
      out.push({ index: out.length + 1, plant: plant.slug, blockPath: block.blockPath });
    }
  }
  return out;
}

// ---------------------------------------------------------------- P2

/** Nội dung dưới heading (bất kỳ cấp) chứa `title`, tới heading cùng cấp hoặc cao hơn kế tiếp. */
export function markdownSection(text: string, title: string): string {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => /^#{1,6} /.test(line) && line.includes(title));
  if (start < 0) return '';
  const level = /^(#+)/.exec(lines[start]!)![1]!.length;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => {
    const m = /^(#+) /.exec(line);
    return m !== null && m[1]!.length <= level;
  });
  return (end < 0 ? rest : rest.slice(0, end)).join('\n');
}

/** Ô bọc trong backtick ở đầu mỗi dòng bảng: trả các ô đầu (bỏ backtick). */
function codeCells(line: string, count: number): string[] | undefined {
  if (!line.trim().startsWith('|')) return undefined;
  const cells = line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  const head = cells
    .slice(0, count)
    .map((c) => /^`([^`]+)`$/.exec(c)?.[1] ?? (/^\d+$/.test(c) ? c : undefined));
  return head.length === count && head.every((c) => c !== undefined)
    ? (head as string[])
    : undefined;
}

/** Khoá cần có trong bảng truy vết: khối `slug|khối`, giá trị `slug|khối|trường|chỉ số`. */
export function traceKeys(plants: readonly Plant[]): { blocks: Set<string>; values: Set<string> } {
  const blocks = new Set<string>();
  const values = new Set<string>();
  for (const plant of plants) {
    for (const block of collectBlocks(plant)) {
      blocks.add(`${plant.slug}|${block.blockPath}`);
      for (const located of block.measures) {
        located.measure.values.forEach((_v, i) => {
          values.add(`${plant.slug}|${block.blockPath}|${located.field}|${i}`);
        });
      }
    }
  }
  return { blocks, values };
}

/** P2: mọi khối và mọi value có dòng trong hai bảng truy vết của develop log. */
export function checkTraceCoverage(plants: readonly Plant[], log: string): string[] {
  const { blocks, values } = traceKeys(plants);
  const blockRows = new Set<string>();
  for (const line of markdownSection(log, TRACE_BLOCKS_HEADING).split(/\r?\n/)) {
    const cells = codeCells(line, 2);
    if (cells) blockRows.add(cells.join('|'));
  }
  const valueRows = new Set<string>();
  for (const line of markdownSection(log, TRACE_VALUES_HEADING).split(/\r?\n/)) {
    const cells = codeCells(line, 4);
    if (cells) valueRows.add(cells.join('|'));
  }
  const problems: string[] = [];
  for (const key of blocks)
    if (!blockRows.has(key)) problems.push(`P2: thiếu dòng truy vết khối ${key}`);
  for (const key of values)
    if (!valueRows.has(key)) problems.push(`P2: thiếu dòng truy vết giá trị ${key}`);
  for (const key of blockRows)
    if (!blocks.has(key)) problems.push(`P2: dòng truy vết khối không có trong dữ liệu ${key}`);
  for (const key of valueRows)
    if (!values.has(key)) problems.push(`P2: dòng truy vết giá trị không có trong dữ liệu ${key}`);
  return problems;
}

// ---------------------------------------------------------------- P3

/** P3: URL của mỗi nguồn có trong `research/<slug>.md` của mọi cây dùng nó. */
export function checkEvidenceCoverage(
  plants: readonly Plant[],
  sources: readonly Source[],
  research: ReadonlyMap<string, string>,
): string[] {
  const problems: string[] = [];
  for (const source of sources) {
    const users = plants.filter((p) => collectBlocks(p).some((b) => b.sources.includes(source.id)));
    for (const plant of users) {
      const text = research.get(plant.slug);
      if (text === undefined) problems.push(`P3: thiếu file research/${plant.slug}.md`);
      else if (!text.includes(source.url)) {
        problems.push(`P3: URL của ${source.id} không có trong research/${plant.slug}.md`);
      }
    }
  }
  return problems;
}

// ---------------------------------------------------------------- P4

export const normalizeWords = (text: string): string[] =>
  text
    .toLowerCase()
    .normalize('NFC')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/** P4: đoạn >= `size` từ liên tiếp trùng giữa văn bản cây và văn bản trang nguồn. */
export function findOverlaps(
  plantText: string,
  sourceText: string,
  size = OVERLAP_WORDS,
): string[] {
  const words = normalizeWords(plantText);
  const source = normalizeWords(sourceText);
  const shingles = new Set<string>();
  for (let i = 0; i + size <= source.length; i++) shingles.add(source.slice(i, i + size).join(' '));
  const hits: string[] = [];
  for (let i = 0; i + size <= words.length; i++) {
    const shingle = words.slice(i, i + size).join(' ');
    if (shingles.has(shingle)) hits.push(shingle);
  }
  return hits;
}

/** Văn bản hiển thị của cả cây, mỗi trường một dòng (để không nối từ qua ranh giới trường). */
export function plantVisibleTexts(plant: Plant): string[] {
  return [...blockTexts(plant).values()].flat();
}

// ---------------------------------------------------------------- chạy lệnh

function runP1(): number {
  const content = loadBetaContent();
  const disk = validateFromDisk({
    dataDir: join(REPO_ROOT, 'src/content/data'),
    whitelistPath: join(REPO_ROOT, 'src/content/whitelist/source-whitelist.json'),
  });
  if (!disk.ok) {
    console.error(disk.lines.join('\n'));
    return 1;
  }
  const list = listBlocks(content.plants);
  console.log(`Tổng số khối: ${list.length} (stats.blocks của validate: ${disk.stats.blocks})`);
  for (const plant of content.plants) {
    console.log(`\n${plant.slug}`);
    for (const row of list.filter((r) => r.plant === plant.slug)) {
      console.log(`  ${row.index}. ${row.blockPath}`);
    }
  }
  return list.length === disk.stats.blocks ? 0 : 1;
}

function report(name: string, problems: string[]): number {
  if (problems.length === 0) {
    console.log(`${name}: đạt`);
    return 0;
  }
  console.error(problems.join('\n'));
  console.error(`${name}: ${problems.length} vấn đề`);
  return 1;
}

function runP2(): number {
  const { plants } = loadBetaContent();
  return report(
    'P2 độ phủ truy vết',
    checkTraceCoverage(plants, readFileSync(DEVELOP_LOG, 'utf8')),
  );
}

function runP3(): number {
  const { plants, sources } = loadBetaContent();
  const research = new Map<string, string>();
  for (const plant of plants) {
    const file = join(RESEARCH_DIR, `${plant.slug}.md`);
    if (existsSync(file)) research.set(plant.slug, readFileSync(file, 'utf8'));
  }
  return report('P3 độ phủ chứng cứ', checkEvidenceCoverage(plants, sources, research));
}

function runP4(): number {
  const files = existsSync(CACHE_DIR)
    ? readdirSync(CACHE_DIR).filter(
        (n) => statSync(join(CACHE_DIR, n)).isFile() && n.endsWith('.txt'),
      )
    : [];
  if (files.length === 0) {
    console.warn(
      `P4 kiểm trùng ${OVERLAP_WORDS} từ: bỏ qua vì không có văn bản trang trong .cache/t3b-sources`,
    );
    return 0;
  }
  const { plants } = loadBetaContent();
  const problems: string[] = [];
  for (const name of files) {
    const sourceText = readFileSync(join(CACHE_DIR, name), 'utf8');
    for (const plant of plants) {
      for (const text of plantVisibleTexts(plant)) {
        for (const hit of findOverlaps(text, sourceText)) {
          problems.push(`P4: ${plant.slug} trùng ${OVERLAP_WORDS} từ với ${name}: ${hit}`);
        }
      }
    }
  }
  return report(`P4 kiểm trùng ${OVERLAP_WORDS} từ`, problems);
}

const COMMANDS: Record<string, () => number> = {
  blocks: runP1,
  trace: runP2,
  evidence: runP3,
  overlap: runP4,
};

if (import.meta.main) {
  const command = process.argv[2] ?? '';
  const run = COMMANDS[command];
  if (!run) {
    console.error(`Lệnh không hợp lệ "${command}". Dùng: ${Object.keys(COMMANDS).join(', ')}`);
    process.exit(2);
  }
  process.exit(run());
}
