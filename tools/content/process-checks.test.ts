import { describe, expect, it } from 'vitest';
import { loadBetaContent } from './beta-checks.ts';
import {
  checkEvidenceCoverage,
  checkTraceCoverage,
  findOverlaps,
  listBlocks,
  markdownSection,
  traceKeys,
} from './process-checks.ts';
import { validateFromDisk } from './validateFromDisk.ts';
import { REAL_DATA_DIR, REAL_WHITELIST } from './testing.ts';

const real = loadBetaContent();

describe('P1 liệt kê khối', () => {
  it('tổng số khối bằng stats.blocks của validate, đánh số liên tục', () => {
    const disk = validateFromDisk({ dataDir: REAL_DATA_DIR, whitelistPath: REAL_WHITELIST });
    if (!disk.ok) throw new Error(disk.lines.join('\n'));
    const list = listBlocks(real.plants);
    expect(list).toHaveLength(disk.stats.blocks);
    expect(list.map((r) => r.index)).toEqual(list.map((_r, i) => i + 1));
  });
});

describe('P2 độ phủ truy vết (hàm lõi)', () => {
  const { blocks, values } = traceKeys(real.plants);
  const log = (blockRows: string[], valueRows: string[]) =>
    [
      '## 5. Truy vết',
      '### Bảng truy vết khối',
      '| Cây | Khối | Nguồn |',
      '|---|---|---|',
      ...blockRows.map(
        (k) =>
          `| ${k
            .split('|')
            .map((x) => `\`${x}\``)
            .join(' | ')} | x |`,
      ),
      '### Bảng truy vết giá trị số',
      '| Cây | Khối | Trường | Value | Gốc |',
      '|---|---|---|---|---|',
      ...valueRows.map((k) => {
        const [slug, block, field, i] = k.split('|');
        return `| \`${slug}\` | \`${block}\` | \`${field}\` | ${i} | x |`;
      }),
      '## 6. Khác',
    ].join('\n');

  it('đạt khi đủ dòng', () => {
    expect(checkTraceCoverage(real.plants, log([...blocks], [...values]))).toEqual([]);
  });
  it('fail khi thiếu một khối', () => {
    const rows = [...blocks].slice(1);
    expect(checkTraceCoverage(real.plants, log(rows, [...values]))).toHaveLength(1);
  });
  it('fail khi thiếu một value', () => {
    const rows = [...values].slice(1);
    expect(checkTraceCoverage(real.plants, log([...blocks], rows))).toHaveLength(1);
  });
  it('markdownSection dừng ở heading cùng cấp', () => {
    expect(markdownSection('### A\nx\n#### B\ny\n### C\nz', 'A')).toBe('x\n#### B\ny');
  });
});

describe('P3 độ phủ chứng cứ (hàm lõi)', () => {
  it('fail khi URL không có trong file chứng cứ của cây dùng nó', () => {
    const research = new Map([
      ['rau-den', ''],
      ['hung-que', ''],
      ['ot', ''],
    ]);
    expect(checkEvidenceCoverage(real.plants, real.sources, research)).toHaveLength(
      real.sources.length,
    );
  });
  it('fail khi thiếu file chứng cứ', () => {
    expect(checkEvidenceCoverage(real.plants, real.sources, new Map()).join()).toContain(
      'thiếu file',
    );
  });
});

describe('P4 kiểm trùng 15 từ (hàm lõi)', () => {
  const source =
    'một hai ba bốn năm sáu bảy tám chín mười mười một mười hai mười ba mười bốn mười lăm mười sáu';
  it('phát hiện đoạn 15 từ trùng (không phân biệt hoa thường, dấu câu)', () => {
    const words = source.split(' ').slice(0, 15).join(' ');
    expect(findOverlaps(`MỘT, ${words.slice(4)}!`, source).length).toBeGreaterThan(0);
  });
  it('14 từ trùng thì không báo', () => {
    const words = 'một hai ba bốn năm sáu bảy tám chín mười mười một mười hai';
    expect(words.split(' ')).toHaveLength(14);
    expect(findOverlaps(words, source)).toEqual([]);
  });
});
