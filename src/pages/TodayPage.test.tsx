import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BottomNav } from '../app/BottomNav';
import { NoticeBar } from '../components/schedule/NoticeBar';
import { S1, S2, validBundle, type Draft } from '../content/__fixtures__/validBundle.ts';
import type { Plant, Source } from '../content/index.ts';
import {
  createInMemoryRepositories,
  DataError,
  RepositoriesProvider,
  type CareTask,
  type DataRepositories,
  type NewCareTask,
  type NewUserPlant,
} from '../data';
import { addDays } from '../domain/local-date';
import { clearReminderDismissal } from '../features/backup/local-flags';
import { ScheduleProvider } from '../features/schedule/ScheduleProvider';
import { TodayPage } from './TodayPage';

const H = '2026-12-20';

beforeEach(() => {
  // Chỉ giả Date: bộ đếm giờ và promise vẫn chạy thật.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 20, 9) });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** Fixture: giai đoạn đầu có mẫu tưới (2 nguồn ghi tần suất khác nhau, có liều lượng), không có mẫu khác. */
function fixture(edit: (plant: Draft) => void = () => {}): Plant {
  const plant: Draft = validBundle().plants[0];
  const [water] = plant.stages[0].tasks;
  water.instruction = 'Hướng dẫn mẫu của việc.';
  water.schedule.interval = {
    values: [
      { min: 2, max: 3, unit: 'days-between', sources: [S1] },
      { min: 1, max: 1, unit: 'times-per-week', sources: [S2] },
    ],
  };
  plant.stages[0].tasks = [water];
  edit(plant);
  return plant as Plant;
}

const plantInput = (overrides: Partial<NewUserPlant> = {}): NewUserPlant => ({
  speciesSlug: 'mau',
  name: 'Cây A',
  startDate: H,
  plantingMethod: 'm',
  location: null,
  coverPhotoId: null,
  currentStageKey: 'gieo-hat',
  stageEnteredOn: H,
  status: 'active',
  endReason: null,
  endedOn: null,
  ...overrides,
});
const userTask = (plantId: string, title: string, dueDate = H): NewCareTask => ({
  plantId,
  templateId: null,
  stageKey: null,
  type: 'other',
  title,
  dueDate,
  status: 'pending',
  completedAt: null,
  origin: 'user',
});

async function renderToday(repos: DataRepositories, species: Plant | undefined = undefined) {
  const sourceMap = new Map<string, Source>(validBundle().sources.map((s) => [s.id, s]));
  const getSpecies = () => species;
  const router = createMemoryRouter(
    [
      {
        path: '/today',
        element: (
          <ScheduleProvider getSpecies={getSpecies} sourceMap={sourceMap}>
            <TodayPage />
            <NoticeBar />
            <BottomNav />
          </ScheduleProvider>
        ),
      },
    ],
    { initialEntries: ['/today'] },
  );
  render(
    <RepositoriesProvider repositories={repos}>
      <RouterProvider router={router} />
    </RepositoriesProvider>,
  );
  await waitFor(() => expect(screen.queryByText('Đang tải việc hôm nay...')).toBeNull());
}

const item = (title: string) =>
  screen.getByText(title, { selector: '[data-task-title]' }).closest('li')!;
const press = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
  });
};
const badge = () => document.querySelector('[data-badge]')?.textContent ?? null;

describe('AC-T6-2c: hướng dẫn tại chỗ', () => {
  it('việc từ mẫu: instruction, đủ tần suất mâu thuẫn kèm nguồn, liều lượng, link nguồn; mở/đóng được', async () => {
    const repos = createInMemoryRepositories();
    const plant = await repos.plants.create(plantInput());
    await renderToday(repos, fixture());
    const toggle = within(item('Tưới mẫu')).getByRole('button', { expanded: false });
    expect(within(toggle).getByRole('img', { name: 'Tưới nước' })).toBeTruthy();
    await press(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const guide = item('Tưới mẫu').querySelector('[data-task-guide]') as HTMLElement;
    expect(guide.textContent).toContain('Hướng dẫn mẫu của việc.');
    const frequency = guide.querySelector('[data-guide-frequency]')!.textContent;
    expect(frequency).toContain('cách 2–3 ngày một lần theo FAO (mẫu)');
    expect(frequency).toContain('1 lần/tuần theo RHS (mẫu)');
    expect(frequency).toContain('Các nguồn ghi khác nhau');
    expect(guide.querySelector('[data-guide-dose]')!.textContent).toContain('100–200 ml');
    const slug = validBundle().plants[0]!.slug;
    expect(
      within(guide).getByRole('link', { name: 'Xem nguồn tham khảo' }).getAttribute('href'),
    ).toBe(`/library/${slug}#nguon-tham-khao`);
    // Dấu [n] trỏ về trang thư viện, không phải neo trong trang Hôm nay.
    for (const ref of guide.querySelectorAll('[data-source-ref]')) {
      expect(ref.getAttribute('href')).toMatch(new RegExp(`^/library/${slug}#nguon-\\d+$`));
    }
    expect(within(guide).getByRole('link', { name: 'Xem chi tiết cây' }).getAttribute('href')).toBe(
      `/my-plants/${plant.id}`,
    );
    await press(toggle);
    expect(item('Tưới mẫu').querySelector('[data-task-guide]')).toBeNull();
  });

  it('việc không còn nội dung hiện ghi chú, không crash; R4 mất nội dung chỉ còn Bỏ qua (FR-30)', async () => {
    const repos = createInMemoryRepositories();
    const plant = await repos.plants.create(plantInput());
    const base = { type: 'loai-la', title: 'Việc mẫu cũ', dueDate: H, occurrenceDate: H };
    await repos.careTasks.applyGenerated({
      plantId: plant.id,
      stageKey: 'gieo-hat',
      tasks: [
        { ...base, templateId: 'da-xoa', uniqueBy: 'template' },
        {
          ...base,
          templateId: 'system:stage-check',
          type: 'stage-check',
          title: 'Kiểm tra chuyển giai đoạn',
          uniqueBy: 'template',
        },
      ],
    });
    await renderToday(repos, undefined);
    const NOTE = 'Không tìm thấy hướng dẫn cho việc này trong thư viện.';
    const old = item('Việc mẫu cũ');
    expect(within(old).getByRole('img', { name: 'Việc khác' })).toBeTruthy();
    await press(within(old).getByRole('button', { expanded: false }));
    expect(within(old).getByText(NOTE)).toBeTruthy();

    const check = item('Kiểm tra chuyển giai đoạn');
    expect(within(check).getByText(NOTE)).toBeTruthy();
    const actions = check.querySelector('[data-task-actions]') as HTMLElement;
    expect(
      within(actions)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Bỏ qua']);
    await press(within(actions).getByRole('button'));
    expect(screen.queryByText('Kiểm tra chuyển giai đoạn')).toBeNull();
  });
});

describe('AC-T6-6b: ghi chú tưới', () => {
  it('có water.frequency thì không có ghi chú; không có thì có, kèm tên cây và link', async () => {
    const repos = createInMemoryRepositories();
    await repos.plants.create(plantInput());
    await renderToday(repos, fixture());
    expect(document.querySelector('[data-water-note]')).toBeNull();
    cleanup();
    await renderToday(
      repos,
      fixture((p) => delete p.water.frequency),
    );
    const note = document.querySelector('[data-water-note]') as HTMLElement;
    expect(note.textContent).toContain('Chưa có lịch tưới tự động cho: Cây A.');
    expect(within(note).getByRole('link')).toBeTruthy();
  });
});

describe('thao tác và hoàn tác', () => {
  async function setup(titles = ['Việc 1', 'Việc 2', 'Việc 3']) {
    // Date đứng yên và createMany dùng chung createdAt thì thứ tự theo id ngẫu nhiên. Tạo từng việc với
    // createdAt tăng dần để thứ tự hiển thị luôn đúng theo `titles`.
    let tick = 0;
    const repos = createInMemoryRepositories({ now: () => new Date(Date.now() + tick++) });
    const plant = await repos.plants.create(plantInput());
    const tasks: CareTask[] = [];
    for (const title of titles) {
      tasks.push(await repos.careTasks.create(userTask(plant.id, title)));
    }
    await renderToday(repos);
    return { repos, plant, tasks };
  }
  const action = (title: string, label: string) =>
    within(item(title)).getByRole('button', { name: new RegExp(`^${label}: ${title}, Cây A`) });

  it('bấm Xong nhiều lần nhanh chỉ có 1 tác dụng, badge giảm, focus sang việc kế tiếp', async () => {
    const { repos, tasks } = await setup();
    const update = vi.spyOn(repos.careTasks, 'updatePending');
    expect(badge()).toBe('3');
    const button = action('Việc 2', 'Xong');
    button.focus();
    await act(async () => {
      button.click();
      button.click();
      button.click();
    });
    expect(update).toHaveBeenCalledTimes(1);
    expect(badge()).toBe('2');
    expect(screen.getAllByRole('button', { name: 'Hoàn tác' })).toHaveLength(1);
    expect(document.activeElement!.getAttribute('data-task-toggle')).toBe(tasks[2]!.id);
  });

  it('vùng thông báo role="status" có sẵn trước khi có thông báo và là cùng một phần tử', async () => {
    await setup();
    const region = screen.getByRole('status');
    expect(region.textContent).toBe('');
    await press(action('Việc 1', 'Xong'));
    expect(screen.getByRole('status')).toBe(region);
    expect(within(region).getByText('Đã xong: Việc 1')).toBeTruthy();
    await press(within(region).getByRole('button', { name: 'Hoàn tác' }));
    expect(screen.getByRole('status')).toBe(region);
    expect(region.textContent).toBe('');
  });

  it('AC-T6-3e: lỗi lưu thì việc còn nguyên trong danh sách và có thông báo', async () => {
    const { repos, tasks } = await setup();
    vi.spyOn(repos.careTasks, 'updatePending').mockRejectedValueOnce(
      new DataError('STORAGE_UNAVAILABLE', 'x'),
    );
    await press(action('Việc 1', 'Bỏ qua'));
    expect(item('Việc 1')).toBeTruthy();
    expect(badge()).toBe('3');
    expect(screen.getByRole('status').textContent).toBe(
      'Không lưu được thay đổi. Vui lòng thử lại.',
    );
    expect(await repos.careTasks.getById(tasks[0]!.id)).toEqual(tasks[0]);
  });

  it('AC-T6-3e: việc đã xử lý ở tab khác thì chỉ làm mới danh sách, không ghi đè', async () => {
    const { repos, tasks } = await setup();
    const done = await repos.careTasks.update(tasks[0]!.id, {
      status: 'done',
      completedAt: '2026-12-20T01:00:00.000Z',
    });
    await press(action('Việc 1', 'Bỏ qua'));
    expect(screen.queryByText('Việc 1')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Hoàn tác' })).toBeNull();
    expect(await repos.careTasks.getById(done.id)).toEqual(done);
  });

  it.each(['kết thúc', 'xoá', 'chuyển giai đoạn'])(
    'AC-T6-3d: hoàn tác sau khi cây đã %s thì dữ liệu không đổi, có thông báo',
    async (change) => {
      const repos = createInMemoryRepositories();
      const plant = await repos.plants.create(plantInput());
      const task = await repos.careTasks.create({
        ...userTask(plant.id, 'Việc 1'),
        stageKey: 'gieo-hat',
      });
      await renderToday(repos);
      await press(action('Việc 1', 'Xong'));
      if (change === 'kết thúc') {
        await repos.plants.update(plant.id, { status: 'dead', endedOn: H });
      } else if (change === 'xoá') {
        await repos.plants.delete(plant.id);
      } else {
        await repos.plants.update(plant.id, { currentStageKey: 'cay-con' });
      }
      const before = await repos.careTasks.getById(task.id);
      await press(screen.getByRole('button', { name: 'Hoàn tác' }));
      expect(screen.getByText('Không hoàn tác được vì cây đã thay đổi.')).toBeTruthy();
      expect(await repos.careTasks.getById(task.id)).toEqual(before);
    },
  );

  it('lỗi lưu khi hoàn tác: báo lỗi và vẫn còn nút để thử lại', async () => {
    const { repos } = await setup();
    await press(action('Việc 1', 'Xong'));
    vi.spyOn(repos.careTasks, 'restorePending').mockRejectedValueOnce(new Error('x'));
    await press(screen.getByRole('button', { name: 'Hoàn tác' }));
    expect(screen.getByText(/Không lưu được thay đổi/)).toBeTruthy();
    await press(screen.getByRole('button', { name: 'Hoàn tác' }));
    expect(item('Việc 1')).toBeTruthy();
    expect(badge()).toBe('3');
  });

  it('AC-T6-5b: 100 việc hiện 99+, trình đọc màn hình đọc đủ số', async () => {
    await setup(Array.from({ length: 100 }, (_, i) => `Việc ${i}`));
    expect(badge()).toBe('99+');
    expect(screen.getByRole('link', { name: /^Hôm nay/ }).textContent).toContain(
      '100 việc cần làm',
    );
  });
});

describe('FR-16: đồng bộ lỗi', () => {
  it('vẫn hiện việc đã có, kèm thông báo; Thử lại thì hết lỗi', async () => {
    const repos = createInMemoryRepositories();
    const plant = await repos.plants.create(plantInput());
    await repos.careTasks.create(userTask(plant.id, 'Việc đã có'));
    vi.spyOn(repos.careTasks, 'applyGenerated').mockRejectedValue(new Error('x'));
    await renderToday(repos, fixture());
    expect(screen.getByRole('alert').textContent).toContain('Chưa cập nhật được lịch việc.');
    expect(item('Việc đã có')).toBeTruthy();
    vi.mocked(repos.careTasks.applyGenerated).mockRestore();
    await press(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(item('Tưới mẫu')).toBeTruthy();
  });
});

describe('AC-T6-4d: ngày đổi khi quay lại app', () => {
  it('visibilitychange: ngày mới, việc cũ sang Quá hạn, đọc cả thay đổi ở tab khác', async () => {
    const repos = createInMemoryRepositories();
    const plant = await repos.plants.create(plantInput());
    await repos.careTasks.createMany([
      userTask(plant.id, 'Việc hôm nay'),
      userTask(plant.id, 'Việc ngày mai', addDays(H, 1)),
    ]);
    await renderToday(repos);
    expect(badge()).toBe('1');
    await repos.careTasks.create(userTask(plant.id, 'Từ tab khác'));
    vi.setSystemTime(new Date(2026, 11, 21, 7));
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(() => expect(badge()).toBe('3'));
    expect(within(item('Việc hôm nay')).getByText('Quá hạn 1 ngày')).toBeTruthy();
    expect(within(item('Việc ngày mai')).getByText('Hôm nay')).toBeTruthy();
    expect(item('Từ tab khác')).toBeTruthy();
  });
});

describe('AC-T6-7b: hộp thoại Thêm việc', () => {
  const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
  async function open(names: string[]) {
    const repos = createInMemoryRepositories();
    const plants = [];
    for (const name of names) plants.push(await repos.plants.create(plantInput({ name })));
    await repos.plants.create(plantInput({ name: 'Đã hết', status: 'dead', endedOn: H }));
    await renderToday(repos);
    await press(screen.getByRole('button', { name: 'Thêm việc' }));
    return { repos, plants };
  }
  const save = () => press(screen.getByRole('button', { name: 'Lưu' }));

  it('lỗi nằm tại trường, có aria-invalid, không lưu gì; 2 cây thì chưa chọn sẵn', async () => {
    const { repos } = await open(['A', 'B']);
    expect(field('Ngày').value).toBe(H);
    expect(
      within(field('Cây'))
        .getAllByRole('option')
        .map((o) => o.textContent)
        .sort(),
    ).toEqual(['A', 'B', 'Chọn cây']);
    fireEvent.change(field('Tên việc'), { target: { value: '   ' } });
    fireEvent.change(field('Ngày'), { target: { value: addDays(H, 366) } });
    await save();
    for (const [label, message] of [
      ['Tên việc', 'Tên việc cần từ 1 đến 100 ký tự.'],
      ['Ngày', 'Ngày cần từ 20/12/2026 đến 20/12/2027.'],
      ['Cây', 'Vui lòng chọn cây.'],
    ] as const) {
      const input = field(label);
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(document.getElementById(input.getAttribute('aria-describedby')!)!.textContent).toBe(
        message,
      );
    }
    expect(document.activeElement).toBe(field('Tên việc'));
    expect(await repos.careTasks.listByDueDate({})).toEqual([]);
  });

  it('1 cây thì chọn sẵn; lỗi lưu giữ dữ liệu đã nhập, lưu lại được, đủ trường CareTask', async () => {
    const { repos, plants } = await open(['A']);
    expect(field('Cây').value).toBe(plants[0]!.id);
    fireEvent.change(field('Tên việc'), { target: { value: '  Mua chậu ' } });
    vi.spyOn(repos.careTasks, 'create').mockRejectedValueOnce(new DataError('QUOTA_EXCEEDED', 'x'));
    await save();
    expect(screen.getByRole('alert').textContent).toMatch(/Bộ nhớ trình duyệt đã đầy/);
    expect(field('Tên việc').value).toBe('  Mua chậu ');
    await save();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Đã thêm việc cho ngày 20/12/2026.')).toBeTruthy();
    expect(await repos.careTasks.listByDueDate({})).toMatchObject([
      {
        title: 'Mua chậu',
        origin: 'user',
        type: 'other',
        templateId: null,
        stageKey: null,
        occurrenceDate: null,
        dueDate: H,
      },
    ]);
  });
});

describe('T8: nhắc sao lưu (AC-T8-7)', () => {
  beforeEach(clearReminderDismissal);
  const banner = () => document.querySelector<HTMLElement>('[data-backup-reminder]');
  const remind = async (lastBackupAt: string | null, today = H) => {
    vi.setSystemTime(new Date(`${today}T09:00:00`));
    const repos = createInMemoryRepositories();
    await repos.plants.create(plantInput({ status: 'dead', endedOn: H }));
    if (lastBackupAt) await repos.settings.update({ lastBackupAt });
    await renderToday(repos);
    return repos;
  };

  it('chỉ có cây đã kết thúc, chưa sao lưu: có banner; Để sau thì ẩn, focus về h1, 7 ngày sau hiện lại', async () => {
    await remind(null);
    await waitFor(() => expect(banner()).not.toBeNull());
    expect(banner()!.textContent).toContain('Bạn chưa sao lưu dữ liệu lần nào.');
    expect(within(banner()!).getByRole('link', { name: 'Sao lưu ngay' }).getAttribute('href')).toBe(
      '/settings',
    );
    await press(within(banner()!).getByRole('button', { name: /^Để sau/ }));
    expect(banner()).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
    for (const [days, shown] of [
      [6, false],
      [7, true],
    ] as const) {
      cleanup();
      await remind(null, addDays(H, days));
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
      expect(banner() !== null).toBe(shown);
    }
  });

  it('nêu số ngày kể từ lần sao lưu gần nhất', async () => {
    await remind(new Date(2026, 11, 5, 23, 59).toISOString());
    await waitFor(() => expect(banner()).not.toBeNull());
    expect(banner()!.textContent).toContain('Lần sao lưu gần nhất đã 15 ngày trước.');
  });

  it('AC-T8-7c: localStorage ném lỗi: vẫn tắt được trong phiên, vào lại trang không hiện', async () => {
    const fail = () => {
      throw new DOMException('x', 'SecurityError');
    };
    vi.stubGlobal('localStorage', { getItem: fail, setItem: fail, removeItem: fail });
    try {
      const repos = await remind(null);
      await waitFor(() => expect(banner()).not.toBeNull());
      await press(within(banner()!).getByRole('button', { name: /^Để sau/ }));
      expect(banner()).toBeNull();
      cleanup();
      await renderToday(repos);
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
      expect(banner()).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
