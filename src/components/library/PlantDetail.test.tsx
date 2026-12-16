import { act, cleanup, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import type { Plant, Source, StageGuideStep } from '../../content/index.ts';
import {
  minimalBundle,
  S1,
  S2,
  S3,
  validBundle,
  type Draft,
} from '../../content/__fixtures__/validBundle.ts';
import { GuideStep } from './GuideStep';
import { MeasureText } from './MeasureText';
import { PlantDetail } from './PlantDetail';
import { PlantIllustration } from './PlantIllustration';
import { buildNumbering, SourceNumberingContext } from './source-numbering';

afterEach(() => {
  cleanup();
});

function sourceMapOf(sources: readonly Source[]): Map<string, Source> {
  return new Map(sources.map((source) => [source.id, source]));
}

function renderDetail(plant: Plant, sources: readonly Source[]) {
  const router = createMemoryRouter(
    [{ path: '*', element: <PlantDetail plant={plant} sourceMap={sourceMapOf(sources)} /> }],
    { initialEntries: ['/library/x'] },
  );
  return render(<RouterProvider router={router} />);
}

function h2Texts(): string[] {
  return screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent ?? '');
}

async function expandAllStages() {
  for (const button of screen.getAllByRole('button', { name: 'Xem các bước' })) {
    await act(async () => {
      button.click();
    });
  }
}

describe('AC-13 (T4) [U]: khối tưới và khối tuỳ chọn', () => {
  it('có water.frequency: hiện "Số lần tưới" đúng định dạng, không hiện ghi chú lịch tưới', () => {
    const bundle = validBundle();
    renderDetail(bundle.plants[0]!, bundle.sources);
    const water = document.querySelector('[data-block="water"]') as HTMLElement;
    expect(water.textContent).toContain('Số lần tưới: 1–2 lần/ngày');
    expect(water.textContent).not.toContain('Chưa có lịch tưới tự động');
  });

  it('không có water.frequency: chỉ văn bản + ghi chú của app', () => {
    const bundle: Draft = validBundle();
    delete bundle.plants[0].water.frequency;
    renderDetail(bundle.plants[0], bundle.sources);
    const water = document.querySelector('[data-block="water"]') as HTMLElement;
    expect(water.textContent).not.toContain('Số lần tưới');
    expect(water.textContent).toContain(
      'Chưa có lịch tưới tự động cho cây này. Hãy tưới theo hướng dẫn ở trên.',
    );
  });

  it('đủ khối: đủ 10 h2 theo thứ tự', () => {
    const bundle = validBundle();
    renderDetail(bundle.plants[0]!, bundle.sources);
    expect(h2Texts()).toEqual([
      'Tổng quan',
      'Ánh sáng',
      'Tưới nước',
      'Đất trồng',
      'Bón phân',
      'Thời gian thu hoạch',
      'Cần chuẩn bị',
      'Cách trồng',
      'Các giai đoạn',
      'Nguồn tham khảo',
    ]);
  });

  it('thiếu soil/fertilizer/supplies: không có h2 tương ứng, không crash', () => {
    const bundle = minimalBundle();
    renderDetail(bundle.plants[0]!, bundle.sources);
    expect(h2Texts()).toEqual([
      'Tổng quan',
      'Ánh sáng',
      'Tưới nước',
      'Thời gian thu hoạch',
      'Cách trồng',
      'Các giai đoạn',
      'Nguồn tham khảo',
    ]);
    expect(screen.queryByText(/Số giờ nắng/)).toBeNull();
  });

  it('harvestTime không có text: vẫn hiện "Thu hoạch sau"', () => {
    const bundle: Draft = validBundle();
    delete bundle.plants[0].harvestTime.text;
    renderDetail(bundle.plants[0], bundle.sources);
    const block = document.querySelector('[data-block="harvest"]') as HTMLElement;
    expect(block.textContent).toContain('Thu hoạch sau: 30–45 ngày');
  });
});

describe('AC-16 (T4) [U]: bước thiếu why/successSign không có nhãn rỗng', () => {
  const base: StageGuideStep = { title: 'Bước', whatToDo: 'Làm việc mẫu.', sources: [S1] };
  it.each([
    ['thiếu cả hai', base, ['Làm gì']],
    ['chỉ có why', { ...base, why: 'Lý do mẫu.' }, ['Làm gì', 'Vì sao']],
    [
      'chỉ có successSign',
      { ...base, successSign: 'Dấu hiệu mẫu.' },
      ['Làm gì', 'Dấu hiệu làm đúng'],
    ],
    [
      'có cả hai',
      { ...base, why: 'Lý do mẫu.', successSign: 'Dấu hiệu mẫu.' },
      ['Làm gì', 'Vì sao', 'Dấu hiệu làm đúng'],
    ],
  ])('%s', (_label, step, labels) => {
    render(
      <ol>
        <GuideStep step={step} index={1} />
      </ol>,
    );
    const dts = [...document.querySelectorAll('dt')].map((dt) => dt.textContent);
    expect(dts).toEqual(labels);
    // Không có ô trống.
    for (const dd of document.querySelectorAll('dd')) expect(dd.textContent?.trim()).not.toBe('');
  });
});

describe('AC-19 (T4) [U]: Measure nhiều value', () => {
  const sources = validBundle().sources;
  function renderMeasure(values: Draft[]) {
    const numbering = buildNumbering([S1, S2, S3], sourceMapOf(sources));
    render(
      <SourceNumberingContext.Provider value={numbering}>
        <p data-testid="measure">
          <MeasureText measure={{ values }} />
        </p>
      </SourceNumberingContext.Provider>,
    );
    return screen.getByTestId('measure');
  }

  it('mâu thuẫn (fixture P3 của T3a): đủ 2 value kèm tên nguồn và nhãn mâu thuẫn', () => {
    const el = renderMeasure([
      { min: 1, max: 2, unit: 'times-per-day', sources: [S1] },
      { min: 1, max: 1, unit: 'times-per-day', sources: [S2] },
    ]);
    expect(el.textContent).toContain(
      '1–2 lần/ngày theo FAO (mẫu)[1]; 1 lần/ngày theo RHS (mẫu)[2]',
    );
    expect(el.textContent).toContain('Các nguồn ghi khác nhau');
    expect(within(el).getByRole('link', { name: 'Nguồn 1: FAO (mẫu)' }).getAttribute('href')).toBe(
      '#nguon-1',
    );
  });

  it('không mâu thuẫn ("14 ngày" và "2 tuần"): đủ 2 value, không có nhãn mâu thuẫn', () => {
    const el = renderMeasure([
      { min: 14, max: 14, unit: 'day', sources: [S1, S3] },
      { min: 2, max: 2, unit: 'week', sources: [S2] },
    ]);
    expect(el.textContent).toContain(
      '14 ngày theo FAO (mẫu)[1], VAAS (mẫu)[3]; 2 tuần theo RHS (mẫu)[2]',
    );
    expect(el.textContent).not.toContain('Các nguồn ghi khác nhau');
  });

  it('1 value: chỉ hiện khoảng, không tên nguồn', () => {
    const el = renderMeasure([{ min: 25, max: 30, unit: 'day', sources: [S1] }]);
    expect(el.textContent).toBe('25–30 ngày');
  });
});

describe('AC-23 (T4) [U]: mọi khối hiển thị đều có dấu tham chiếu', () => {
  it('validBundle, mở mọi giai đoạn', async () => {
    const bundle = validBundle();
    renderDetail(bundle.plants[0]!, bundle.sources);
    await expandAllStages();
    const blocks = [...document.querySelectorAll('[data-block]')];
    // overview, light, water, soil, fertilizer, harvest, supplies, 2 cách trồng, 3 giai đoạn,
    // 1 lỗi thường gặp, 4 bước (2 + 1 + 1).
    expect(blocks).toHaveLength(17);
    for (const block of blocks) {
      expect(
        block.querySelector('[data-source-ref]'),
        block.getAttribute('data-block') ?? '',
      ).not.toBeNull();
    }
  });

  it('danh sách nguồn có đủ nguồn chỉ xuất hiện trong value/tasks, đánh số liên tục', () => {
    const bundle: Draft = validBundle();
    const extra = {
      ...bundle.sources[0],
      id: 'nguon-chi-trong-task',
      url: 'https://www.fao.org/x/9',
    };
    bundle.sources.push(extra);
    bundle.plants[0].stages[2].tasks.push({
      id: 'viec-mau',
      type: 'other',
      title: 'Việc mẫu',
      instruction: 'Mẫu.',
      schedule: {
        type: 'once',
        offsetDays: { values: [{ min: 1, max: 1, unit: 'day', sources: [S1] }] },
      },
      sources: ['nguon-chi-trong-task'],
    });
    renderDetail(bundle.plants[0], bundle.sources);
    const items = document.querySelectorAll('[data-source-item]');
    expect(items).toHaveLength(5);
    expect(items[4]!.id).toBe('nguon-5');
    expect(items[4]!.querySelector('a')!.getAttribute('href')).toBe('https://www.fao.org/x/9');
  });
});

describe('FR-28 (T4): mục nguồn tham khảo', () => {
  it('link nguồn mở tab mới an toàn, có ngày truy cập và nhãn tiếng Anh', () => {
    const bundle = validBundle();
    renderDetail(bundle.plants[0]!, bundle.sources);
    const items = [...document.querySelectorAll('[data-source-item]')];
    expect(items.map((li) => li.getAttribute('data-source-item'))).toEqual(['1', '2', '3', '4']);
    const first = items[0]!;
    expect(first.textContent).toContain('[1]FAO (mẫu)');
    expect(first.textContent).toContain('Truy cập ngày 01/12/2026 (tiếng Anh)');
    const link = first.querySelector('a')!;
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    // Nguồn tiếng Việt không có nhãn tiếng Anh.
    expect(items[1]!.textContent).not.toContain('tiếng Anh');
  });
});

describe('AC-32 (T4) [U]: minh hoạ', () => {
  it.each([
    ['rau-den', 'rau-den'],
    ['hung-que', 'hung-que'],
    ['ot', 'ot'],
    ['ref-la', 'generic'],
  ])('icon ref %s → %s', (ref, expected) => {
    render(
      <PlantIllustration
        illustration={{ kind: 'icon', ref, alt: 'Minh hoạ mẫu', license: 'self-made' }}
      />,
    );
    const img = screen.getByRole('img', { name: 'Minh hoạ mẫu' });
    expect(img.getAttribute('data-illustration-ref')).toBe(expected);
  });

  it('kind = "image" dùng icon chung, không crash', () => {
    const bundle = validBundle(); // fixture có illustration.kind = "image"
    renderDetail(bundle.plants[0]!, bundle.sources);
    const img = screen.getByRole('img', { name: 'Ảnh minh hoạ mẫu' });
    expect(img.tagName.toLowerCase()).toBe('svg');
    expect(img.getAttribute('data-illustration-ref')).toBe('generic');
  });

  it('decorative: aria-hidden, không có role img', () => {
    render(
      <PlantIllustration
        decorative
        illustration={{ kind: 'icon', ref: 'ot', alt: 'Minh hoạ mẫu', license: 'self-made' }}
      />,
    );
    expect(screen.queryByRole('img')).toBeNull();
    expect(document.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('FR-26 (T4) [U]: mở rộng/thu gọn giai đoạn', () => {
  it('mặc định thu gọn, mở độc lập, bấm lại thì thu gọn', async () => {
    const bundle = validBundle();
    renderDetail(bundle.plants[0]!, bundle.sources);
    const buttons = screen.getAllByRole('button', { name: 'Xem các bước' });
    expect(buttons).toHaveLength(3);
    for (const b of buttons) expect(b.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelectorAll('[data-block="step"]')).toHaveLength(0);

    await act(async () => buttons[0]!.click());
    await act(async () => buttons[1]!.click());
    expect(buttons[0]!.getAttribute('aria-expanded')).toBe('true');
    expect(buttons[1]!.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelectorAll('[data-block="step"]')).toHaveLength(3);
    expect(screen.getAllByText('Dấu hiệu chuyển giai đoạn', { selector: 'h4' })).toHaveLength(2);

    await act(async () => buttons[0]!.click());
    expect(buttons[0]!.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelectorAll('[data-block="step"]')).toHaveLength(1);
  });
});
