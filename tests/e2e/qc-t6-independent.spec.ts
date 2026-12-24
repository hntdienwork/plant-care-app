/* eslint-disable @typescript-eslint/no-explicit-any -- spec QC độc lập, dữ liệu JSON đọc thô */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// QC độc lập T6 (vòng 1). Đối chiếu trực tiếp docs/pipeline/t6-lich-cham-soc/01-phan-tich.md.
// Không dùng helper/fixture của develop: qua màn chào mừng bằng cách bấm [Bắt đầu] thật, tìm phần tử theo
// vai trò và chữ hiển thị. Số ngày kỳ vọng đọc thẳng từ src/content/data.
const plantJson = (slug: string): any =>
  JSON.parse(readFileSync(join(process.cwd(), 'src/content/data/plants', `${slug}.json`), 'utf8'));
const OT = plantJson('ot');
const RD = plantJson('rau-den');

const days = (stage: any, end: 'min' | 'max'): number =>
  Math[end](...stage.duration.values.map((v: any) => v[end] * (v.unit === 'week' ? 7 : 1)));
function shift(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d) + n * 86_400_000).toISOString().slice(0, 10);
}
const vn = (date: string) => date.split('-').reverse().join('/');

const CHECK = 'Kiểm tra chuyển giai đoạn';
const REST = 'Hôm nay cây không cần gì, nghỉ ngơi nhé';

const dlg = (page: Page) => page.locator('[role="dialog"], [role="alertdialog"]');
const nav = (page: Page) => page.getByRole('navigation');
const row = (page: Page, title: string): Locator =>
  page.getByRole('main').getByRole('listitem').filter({ hasText: title });
/** Mục (section) có tiêu đề cấp 2 đúng tên. */
const section = (page: Page, title: string): Locator =>
  page
    .locator('main section section')
    .filter({ has: page.getByRole('heading', { level: 2, name: title, exact: true }) });
const act = (page: Page, title: string, label: string) =>
  row(page, title).getByRole('button', { name: new RegExp(`^${label}: `) });
const undo = (page: Page) => page.getByRole('button', { name: 'Hoàn tác' });
const upcoming = (page: Page) => page.getByRole('button', { name: /^Sắp tới \(\d+\)$/ });

/** Badge đọc theo cách người dùng trình đọc màn hình nghe: "N việc cần làm". 0 = không có badge. */
async function expectBadge(page: Page, n: number) {
  const link = nav(page).getByRole('link', { name: /Hôm nay/ });
  if (n === 0) await expect(link).toHaveText('Hôm nay');
  else await expect(link).toHaveText(`${n}Hôm nay${n} việc cần làm`);
}

async function start(page: Page, url = '/today') {
  await page.goto(url);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await expect(nav(page)).toBeVisible();
  await page.waitForFunction(() => (window as any).__PLANT_CARE_E2E__ !== undefined);
}
const browserToday = (page: Page) =>
  page.evaluate(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  });

async function createByForm(
  page: Page,
  slug: string,
  opts: { start?: string; name?: string } = {},
) {
  await page.goto(`/my-plants/new?species=${slug}`);
  if (opts.name) await page.getByLabel('Tên cây').fill(opts.name);
  if (opts.start) await page.getByLabel('Ngày bắt đầu').fill(opts.start);
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);
  return new URL(page.url()).pathname.split('/').pop()!;
}

/** Cây seed qua hook, không có việc nào: giống cây tạo trước T6. */
async function seedPlant(
  page: Page,
  slug: string,
  stageIndex: number,
  entered: string,
  name: string,
) {
  const p = plantJson(slug);
  return page.evaluate(
    async (input) => {
      const r = (window as any).__PLANT_CARE_E2E__;
      const plant = await r.plants.create(input);
      await r.stageHistory.create({
        plantId: plant.id,
        stageKey: plant.currentStageKey,
        enteredOn: plant.stageEnteredOn,
        exitedOn: null,
      });
      return plant.id as string;
    },
    {
      speciesSlug: slug,
      name,
      startDate: entered,
      plantingMethod: p.plantingMethods[0].key,
      location: null,
      coverPhotoId: null,
      currentStageKey: p.stages[stageIndex].key,
      stageEnteredOn: entered,
      status: 'active',
      endReason: null,
      endedOn: null,
    },
  );
}
async function seedUserTasks(page: Page, plantId: string, tasks: [string, string][]) {
  await page.evaluate(
    async ({ plantId, tasks }) => {
      for (const [title, dueDate] of tasks) {
        await (window as any).__PLANT_CARE_E2E__.careTasks.create({
          plantId,
          title,
          dueDate,
          templateId: null,
          stageKey: null,
          type: 'other',
          status: 'pending',
          completedAt: null,
          origin: 'user',
        });
      }
    },
    { plantId, tasks },
  );
}
const tasksOf = (page: Page, id: string): Promise<any[]> =>
  page.evaluate((pid) => (window as any).__PLANT_CARE_E2E__.careTasks.listByPlant(pid), id);
const byTitle = async (page: Page, id: string, title: string) =>
  (await tasksOf(page, id)).find((t) => t.title === title);

async function noHorizontalScroll(page: Page) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
}

test('tạo cây qua form: đúng 1 việc kiểm tra; chuyển chủ động thì việc cũ huỷ, có việc mới', async ({
  page,
}) => {
  await start(page);
  const today = await browserToday(page);
  const id = await createByForm(page, 'ot');
  const due = shift(today, days(OT.stages[0], 'min'));
  let tasks = await tasksOf(page, id);
  expect(tasks).toHaveLength(1);
  expect(tasks[0]).toMatchObject({
    title: CHECK,
    stageKey: OT.stages[0].key,
    dueDate: due,
    occurrenceDate: due,
    status: 'pending',
    origin: 'auto',
    autoSkipped: false,
  });
  await expect(page.locator('[data-section="upcoming"]')).toContainText(CHECK);
  await expect(page.locator('[data-section="upcoming"]')).toContainText(vn(due));

  await page.getByRole('button', { name: 'Chuyển giai đoạn' }).click();
  await dlg(page).getByRole('button', { name: 'Chuyển', exact: true }).click();
  await expect(page.locator('[data-stage-name]')).toHaveText(OT.stages[1].name);
  await expect
    .poll(async () =>
      (await tasksOf(page, id)).map((t) => [t.stageKey, t.status, t.dueDate]).sort(),
    )
    .toEqual(
      [
        [OT.stages[0].key, 'cancelled', due],
        [OT.stages[1].key, 'pending', shift(today, days(OT.stages[1], 'min'))],
      ].sort(),
    );
  tasks = await tasksOf(page, id);
  await page.reload();
  await expect(page.locator('[data-section="upcoming"]')).toContainText(CHECK);
  expect(await tasksOf(page, id)).toEqual(tasks);
});

test('DB version 1 thật (trước T6): nâng cấp giữ dữ liệu, tạo bù 1 việc, mở 2 trang và tải lại không trùng', async ({
  page,
  context,
}) => {
  await page.route('**/qc-blank', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>x</title>' }),
  );
  await page.goto('/qc-blank');
  const today = await browserToday(page);
  const entered = shift(today, -days(RD.stages[0], 'min'));
  const stamp = '2026-01-01T00:00:00.000Z';
  const base = { createdAt: stamp, updatedAt: stamp };
  const plantId = '3f1c2a4e-8b7d-4c1e-9a2b-0d4e5f6a7b8c';
  const taskId = '3f1c2a4e-8b7d-4c1e-9a2b-0d4e5f6a7b8d';
  const plant = {
    ...base,
    id: plantId,
    speciesSlug: 'rau-den',
    name: 'Dền cũ',
    startDate: entered,
    plantingMethod: RD.plantingMethods[0].key,
    location: 'Ban công',
    coverPhotoId: null,
    currentStageKey: RD.stages[0].key,
    stageEnteredOn: entered,
    status: 'active',
    endReason: null,
    endedOn: null,
  };
  const task = {
    ...base,
    id: taskId,
    plantId,
    templateId: null,
    stageKey: null,
    type: 'other',
    title: 'Việc cũ',
    dueDate: today,
    status: 'pending',
    completedAt: null,
    origin: 'user',
  };
  await page.evaluate(
    async (rows) => {
      await new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('vuon-nha', 10); // Dexie version 1 = version gốc 10
        open.onupgradeneeded = () => {
          const db = open.result;
          const make = (name: string, key: string, idx: string[]) => {
            const store = db.createObjectStore(name, { keyPath: key });
            for (const i of idx) store.createIndex(i, i, { multiEntry: i === 'photoIds' });
          };
          make('plants', 'id', ['createdAt', 'coverPhotoId']);
          make('stageHistory', 'id', ['plantId']);
          make('careTasks', 'id', ['plantId', 'dueDate']);
          make('journal', 'id', ['plantId', 'photoIds']);
          make('photos', 'id', []);
          make('settings', 'id', []);
          make('meta', 'key', []);
        };
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction(['plants', 'careTasks', 'meta'], 'readwrite');
          tx.objectStore('plants').put(rows.plant);
          tx.objectStore('careTasks').put(rows.task);
          tx.objectStore('meta').put({ key: 'schemaVersion', value: 1 });
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      });
    },
    { plant, task },
  );

  await start(page);
  await expect(section(page, 'Hôm nay').getByText(CHECK)).toBeVisible();
  await expect(section(page, 'Hôm nay').getByText('Việc cũ')).toBeVisible();
  await expectBadge(page, 2);
  const read = (p: Page) =>
    p.evaluate(async (pid) => {
      const r = (window as any).__PLANT_CARE_E2E__;
      return {
        version: await r.getSchemaVersion(),
        plant: await r.plants.getById(pid),
        tasks: await r.careTasks.listByPlant(pid),
      };
    }, plantId);
  const first = await read(page);
  expect(first.version).toBe(2);
  expect(first.plant).toEqual(plant);
  expect(first.tasks).toHaveLength(2);
  expect(first.tasks.find((t: any) => t.id === taskId)).toEqual({
    ...task,
    occurrenceDate: null,
    autoSkipped: false,
  });

  const second = await context.newPage();
  await Promise.all([second.goto('/today'), page.reload()]);
  await Promise.all([second.reload(), page.reload()]);
  await expect(row(second, CHECK)).toHaveCount(1);
  await expect(row(page, CHECK)).toHaveCount(1);
  expect(await read(second)).toEqual(first); // không ghi lại gì, updatedAt giữ nguyên
});

test('3 nhóm, sắp tới thu gọn, H+4 không hiện; hướng dẫn; badge mọi trang; ghi chú chưa có lịch tưới', async ({
  page,
}) => {
  await start(page);
  const today = await browserToday(page);
  const id = await createByForm(page, 'ot', { name: 'Ớt QC' });
  await seedUserTasks(page, id, [
    ['Việc trễ', shift(today, -2)],
    ['Việc nay', today],
    ['Việc mai', shift(today, 1)],
    ['Việc ba ngày', shift(today, 3)],
    ['Việc bốn ngày', shift(today, 4)],
  ]);
  await page.goto('/');
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hôm nay');
  await expect(section(page, 'Quá hạn').getByRole('listitem')).toHaveCount(1);
  await expect(section(page, 'Quá hạn')).toContainText('Quá hạn 2 ngày');
  await expect(section(page, 'Hôm nay').getByRole('listitem')).toHaveCount(1);
  await expect(upcoming(page)).toHaveText('Sắp tới (2)');
  await expect(upcoming(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(row(page, 'Việc mai')).toHaveCount(0);
  await upcoming(page).click();
  await expect(upcoming(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(row(page, 'Việc mai')).toContainText(vn(shift(today, 1)));
  await expect(row(page, 'Việc ba ngày')).toBeVisible();
  await expect(row(page, 'Việc bốn ngày')).toHaveCount(0);
  await expect(act(page, 'Việc mai', 'Dời sang mai')).toHaveCount(0);
  for (const title of ['Việc trễ', 'Việc nay', 'Việc mai']) {
    await expect(row(page, title)).toContainText('Ớt QC');
    await expect(row(page, title).getByRole('img')).toBeVisible();
  }
  await row(page, 'Việc nay').getByRole('button', { expanded: false }).click();
  await expect(row(page, 'Việc nay')).toContainText('Việc bạn tự thêm.');

  const note = page.locator('[data-water-note]');
  await expect(note).toContainText('Chưa có lịch tưới tự động cho: Ớt QC.');
  expect(await note.innerText()).not.toMatch(/\d/);
  await expect(note.getByRole('link')).toHaveAttribute('href', /^\/library\/ot/);

  for (const url of ['/today', '/my-plants', '/library', '/settings']) {
    await page.goto(url);
    await expectBadge(page, 2);
  }
  await page.goto(`/my-plants/${id}`);
  await expect(page.locator('[data-section="upcoming"]')).toContainText('Có 1 việc quá hạn.');
  await expect(
    page.locator('[data-section="upcoming"]').getByRole('link', { name: 'Xem việc hôm nay' }),
  ).toHaveAttribute('href', '/today');
});

test('Xong / Bỏ qua / Dời ghi đúng, còn đúng sau tải lại; badge đổi ngay', async ({ page }) => {
  await start(page);
  const today = await browserToday(page);
  const id = await createByForm(page, 'ot');
  await seedUserTasks(page, id, [
    ['Việc A', today],
    ['Việc B', today],
    ['Việc C', shift(today, -1)],
  ]);
  await page.goto('/today');
  await expectBadge(page, 3);
  await act(page, 'Việc A', 'Xong').click();
  await expect(row(page, 'Việc A')).toHaveCount(0);
  await expectBadge(page, 2);
  await act(page, 'Việc B', 'Bỏ qua').click();
  await expectBadge(page, 1);
  await act(page, 'Việc C', 'Dời sang mai').click();
  await expectBadge(page, 0);
  await expect(page.getByText(REST)).toBeVisible();
  await expect(undo(page)).toHaveCount(2); // Dời không có hoàn tác (Q16)

  await page.reload();
  await expect(page.getByText(REST)).toBeVisible();
  await expectBadge(page, 0);
  await expect(upcoming(page)).toHaveText('Sắp tới (1)');
  const [a, b, c] = await Promise.all(
    ['Việc A', 'Việc B', 'Việc C'].map((t) => byTitle(page, id, t)),
  );
  expect(a).toMatchObject({ status: 'done', dueDate: today });
  expect(a.completedAt).not.toBeNull();
  expect(b).toMatchObject({ status: 'skipped', autoSkipped: false });
  expect(b.completedAt).not.toBeNull();
  expect(c).toMatchObject({ status: 'pending', dueDate: shift(today, 1), completedAt: null });
});

test('hoàn tác: còn ở giây 5, mất sau giây 8, dùng được ở trang khác, 2 việc độc lập', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 5, 10, 9) });
  await start(page);
  const today = await browserToday(page);
  const id = await createByForm(page, 'ot');
  await seedUserTasks(page, id, [
    ['Việc A', today],
    ['Việc B', today],
  ]);
  await page.goto('/today');
  await expectBadge(page, 2);
  await page.clock.pauseAt(new Date(2026, 5, 10, 10));
  await act(page, 'Việc A', 'Xong').click();
  await expect(undo(page)).toHaveCount(1);
  await page.clock.runFor(5000);
  await expect(undo(page)).toHaveCount(1);
  await act(page, 'Việc B', 'Bỏ qua').click();
  await expect(undo(page)).toHaveCount(2);
  await nav(page).getByRole('link', { name: 'Thư viện' }).click();
  await expect(page).toHaveURL(/\/library$/);
  await undo(page).first().click();
  await expectBadge(page, 1);
  await undo(page).click();
  await expectBadge(page, 2);
  for (const title of ['Việc A', 'Việc B']) {
    expect(await byTitle(page, id, title)).toMatchObject({
      status: 'pending',
      completedAt: null,
      dueDate: today,
    });
  }
  await nav(page)
    .getByRole('link', { name: /Hôm nay/ })
    .click();
  await act(page, 'Việc A', 'Bỏ qua').click();
  await expect(undo(page)).toHaveCount(1);
  await page.clock.runFor(8100);
  await expect(undo(page)).toHaveCount(0);
  await page.reload();
  await expectBadge(page, 1);
  await expect(row(page, 'Việc B')).toBeVisible();
});

test('luồng C: [Chưa] hẹn hôm nay+3 cùng bản ghi; [Đã có] Huỷ không đổi, Chuyển thì done và có việc mới', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 5, 10, 9) });
  await start(page);
  const today = await browserToday(page);
  const id = await seedPlant(
    page,
    'rau-den',
    0,
    shift(today, -days(RD.stages[0], 'min') - 5),
    'Dền',
  );
  await page.reload();
  await expect(section(page, 'Quá hạn')).toContainText('Quá hạn 5 ngày');
  const item = row(page, CHECK);
  await item.getByRole('button', { expanded: false }).click();
  await expect(item).toContainText(RD.stages[0].name);
  for (const sign of RD.stages[0].completionSigns) await expect(item).toContainText(sign);
  for (const label of ['Xong', 'Bỏ qua', 'Dời sang mai']) {
    await expect(act(page, CHECK, label)).toHaveCount(0);
  }
  const before = await tasksOf(page, id);
  await act(page, CHECK, 'Chưa').click();
  await expectBadge(page, 0);
  await expect(upcoming(page)).toHaveText('Sắp tới (1)');
  await page.reload();
  await expect(upcoming(page)).toHaveText('Sắp tới (1)');
  let after = await tasksOf(page, id);
  expect(after).toHaveLength(1);
  expect(after[0]).toMatchObject({
    id: before[0].id,
    dueDate: shift(today, 3),
    occurrenceDate: before[0].occurrenceDate,
    status: 'pending',
  });

  await page.clock.setSystemTime(new Date(2026, 5, 13, 9));
  await page.reload();
  await expect(section(page, 'Hôm nay').getByText(CHECK)).toBeVisible();
  after = await tasksOf(page, id);
  await act(page, CHECK, 'Đã có').click();
  await expect(dlg(page)).toContainText(RD.stages[1].name);
  await dlg(page).getByRole('button', { name: 'Huỷ' }).click();
  await expect(dlg(page)).toHaveCount(0);
  expect(await tasksOf(page, id)).toEqual(after);
  await act(page, CHECK, 'Đã có').click();
  await dlg(page).getByRole('button', { name: 'Chuyển', exact: true }).click();
  await expect(dlg(page)).toHaveCount(0);
  await expectBadge(page, 0);
  const moved = shift(today, 3);
  const result = await page.evaluate(async (pid) => {
    const r = (window as any).__PLANT_CARE_E2E__;
    return {
      plant: await r.plants.getById(pid),
      history: await r.stageHistory.listByPlant(pid),
      tasks: await r.careTasks.listByPlant(pid),
    };
  }, id);
  expect(result.plant).toMatchObject({ currentStageKey: RD.stages[1].key, stageEnteredOn: moved });
  expect(result.history.map((h: any) => [h.stageKey, h.enteredOn, h.exitedOn])).toEqual([
    [RD.stages[0].key, shift(today, -days(RD.stages[0], 'min') - 5), moved],
    [RD.stages[1].key, moved, null],
  ]);
  expect(result.tasks.map((t: any) => [t.stageKey, t.status, t.dueDate])).toEqual([
    [RD.stages[0].key, 'done', moved],
    [RD.stages[1].key, 'pending', shift(moved, days(RD.stages[1], 'min'))],
  ]);
});

test('"Cây chậm hơn bình thường" chỉ hiện sau maxDays + 7', async ({ page }) => {
  await start(page);
  const today = await browserToday(page);
  const limit = days(OT.stages[0], 'max') + 7;
  await seedPlant(page, 'ot', 0, shift(today, -limit), 'Đúng ngưỡng');
  const slow = await seedPlant(page, 'ot', 0, shift(today, -limit - 1), 'Quá ngưỡng');
  await seedPlant(page, 'ot', OT.stages.length - 1, shift(today, -300), 'Giai đoạn cuối');
  await page.reload();
  await expect(page.getByText(/chậm hơn bình thường/)).toHaveCount(1);
  await expect(row(page, 'Quá ngưỡng')).toContainText('Cây chậm hơn bình thường');
  await expect(row(page, 'Giai đoạn cuối')).toHaveCount(0);
  await page.goto(`/my-plants/${slow}`);
  await expect(page.getByText(/chậm hơn bình thường/)).toHaveCount(1);
});

for (const [zone, expected] of [
  ['Asia/Ho_Chi_Minh', { late: 'Quá hạn', next: 'Hôm nay', badge: 2 }],
  ['UTC', { late: 'Hôm nay', next: 'Sắp tới', badge: 1 }],
] as const) {
  test.describe(`múi giờ ${zone}, thời điểm 2026-12-31T17:30Z`, () => {
    test.use({ timezoneId: zone });
    test('việc nằm đúng nhóm, dueDate lưu không lệch, tự thêm việc mặc định đúng ngày', async ({
      page,
    }) => {
      await page.clock.install({ time: new Date('2026-12-31T17:30:00Z') });
      await start(page);
      const id = await seedPlant(page, 'ot', 0, '2026-12-31', 'Ớt');
      await seedUserTasks(page, id, [
        ['Việc 31/12', '2026-12-31'],
        ['Việc 01/01', '2027-01-01'],
      ]);
      await page.reload();
      await expect(section(page, expected.late).getByText('Việc 31/12')).toBeVisible();
      if (expected.next === 'Sắp tới') await expect(upcoming(page)).toHaveText('Sắp tới (1)');
      else await expect(section(page, expected.next).getByText('Việc 01/01')).toBeVisible();
      await expectBadge(page, expected.badge);
      expect((await byTitle(page, id, 'Việc 31/12')).dueDate).toBe('2026-12-31');
      await page.getByRole('button', { name: 'Thêm việc' }).click();
      await expect(dlg(page).getByLabel('Ngày')).toHaveValue(
        zone === 'UTC' ? '2026-12-31' : '2027-01-01',
      );
    });
  });
}

test('qua nửa đêm khi đang mở, và visibilitychange sau khi máy ngủ: tự cập nhật, không tải lại', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 11, 31, 23, 58) });
  await start(page);
  const id = await seedPlant(page, 'ot', 0, '2026-12-31', 'Ớt');
  await seedUserTasks(page, id, [
    ['Việc 31/12', '2026-12-31'],
    ['Việc 01/01', '2027-01-01'],
    ['Việc 02/01', '2027-01-02'],
  ]);
  await page.reload();
  await expectBadge(page, 1);
  await page.evaluate(() => ((window as any).__qc = 1));
  await page.clock.runFor(150_000);
  await expect(section(page, 'Hôm nay').getByText('Việc 01/01')).toBeVisible();
  await expect(section(page, 'Quá hạn').getByText('Việc 31/12')).toBeVisible();
  await expectBadge(page, 2);

  // Máy ngủ: đồng hồ nhảy mà timer không chạy, rồi tab hiện lại.
  await page.clock.setSystemTime(new Date(2027, 0, 2, 8));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(section(page, 'Hôm nay').getByText('Việc 02/01')).toBeVisible();
  await expectBadge(page, 3);
  expect(await page.evaluate(() => (window as any).__qc)).toBe(1);
});

test('20 ngày không mở app: việc lặp quá hạn chỉ còn lần gần nhất, các lần cũ tự bỏ qua', async ({
  page,
}) => {
  const d0 = '2026-12-20';
  await page.clock.install({ time: new Date(2026, 11, 20, 9) });
  await start(page);
  const id = await createByForm(page, 'ot');
  // Dữ liệu thật chưa có mẫu việc lặp nên ghi 15 lần (D0..D14) qua đúng đường ghi của engine.
  await page.evaluate(
    async ({ id, dates, stageKey }) =>
      (window as any).__PLANT_CARE_E2E__.careTasks.applyGenerated({
        plantId: id,
        stageKey,
        tasks: dates.map((date) => ({
          templateId: 'qc-hang-ngay',
          type: 'weed',
          title: 'Việc lặp',
          dueDate: date,
          occurrenceDate: date,
          uniqueBy: 'occurrence',
        })),
      }),
    { id, dates: Array.from({ length: 15 }, (_, i) => shift(d0, i)), stageKey: OT.stages[0].key },
  );
  await seedUserTasks(page, id, [
    ['Việc riêng 1', shift(d0, 2)],
    ['Việc riêng 2', shift(d0, 3)],
  ]);
  await page.clock.setSystemTime(new Date(2026, 11, 20 + 20, 9));
  await page.goto('/today');
  await expect(row(page, 'Việc lặp')).toHaveCount(1);
  await expect(row(page, 'Việc lặp')).toContainText('Quá hạn 6 ngày');
  await expect(section(page, 'Quá hạn').getByRole('listitem')).toHaveCount(3);
  await expectBadge(page, 3);
  const repeated = (await tasksOf(page, id)).filter((t) => t.title === 'Việc lặp');
  expect(repeated).toHaveLength(15);
  expect(repeated.filter((t) => t.status === 'pending').map((t) => t.dueDate)).toEqual([
    shift(d0, 14),
  ]);
  const skipped = repeated.filter((t) => t.status === 'skipped');
  expect(skipped).toHaveLength(14);
  expect(skipped.every((t) => t.autoSkipped && t.completedAt)).toBe(true);
  const snapshot = await tasksOf(page, id);
  await page.reload();
  await expectBadge(page, 3);
  expect(await tasksOf(page, id)).toEqual(snapshot);
});

test('trạng thái rỗng; kết thúc cây huỷ mọi việc, badge ẩn, hoàn tác bị từ chối', async ({
  page,
}) => {
  await start(page);
  const cta = page.getByRole('link', { name: 'Chọn cây trong thư viện' });
  await expect(page.getByText('Bạn chưa có cây nào đang trồng.')).toBeVisible();
  await expect(cta).toHaveAttribute('href', '/library');
  await expect(page.getByRole('button', { name: 'Thêm việc' })).toHaveCount(0);
  const today = await browserToday(page);
  const id = await createByForm(page, 'ot');
  await page.goto('/today');
  await expect(page.getByText(REST)).toBeVisible();
  await expect(page.locator('[data-water-note]')).toBeVisible();
  await expectBadge(page, 0);
  await seedUserTasks(page, id, [
    ['Việc A', today],
    ['Việc B', today],
  ]);
  await page.goto(`/my-plants/${id}`);
  await expectBadge(page, 2);
  await nav(page)
    .getByRole('link', { name: /Hôm nay/ })
    .click();
  await act(page, 'Việc A', 'Xong').click();
  await expect(undo(page)).toHaveCount(1);
  await row(page, 'Việc B').getByRole('button', { expanded: false }).click();
  await page.getByRole('link', { name: 'Xem chi tiết cây' }).click();
  await page.getByRole('button', { name: 'Kết thúc', exact: true }).click();
  await dlg(page).getByRole('radio', { name: 'Đã thu hoạch' }).check();
  await dlg(page).getByRole('button', { name: 'Kết thúc cây' }).click();
  await expect(page).toHaveURL(/tab=lich-su$/);
  await expectBadge(page, 0);
  await undo(page).click();
  await expect(page.getByText('Không hoàn tác được vì cây đã thay đổi.')).toBeVisible();
  const tasks = await tasksOf(page, id);
  expect(tasks.map((t) => [t.title, t.status]).sort()).toEqual(
    [
      [CHECK, 'cancelled'],
      ['Việc A', 'done'],
      ['Việc B', 'cancelled'],
    ].sort(),
  );
  await page.goto('/today');
  await expect(cta).toBeVisible();
});

test('tự thêm việc: lỗi tại trường, biên ngày, chỉ cây đang trồng, 3 lần bấm Lưu ra 1 việc, HTML nguyên văn', async ({
  page,
}) => {
  const dialogs: string[] = [];
  page.on('dialog', (d) => {
    dialogs.push(d.message());
    void d.dismiss();
  });
  await start(page);
  const today = await browserToday(page);
  const id = await createByForm(page, 'ot', { name: 'Ớt một' });
  await createByForm(page, 'rau-den', { name: 'Dền hai' });
  const ended = await createByForm(page, 'hung-que', { name: 'Quế đã hết' });
  await page.getByRole('button', { name: 'Kết thúc', exact: true }).click();
  await dlg(page).getByRole('radio', { name: 'Đã thu hoạch' }).check();
  await dlg(page).getByRole('button', { name: 'Kết thúc cây' }).click();
  await expect(page).toHaveURL(/tab=lich-su$/);
  await page.goto('/today');
  await page.getByRole('button', { name: 'Thêm việc' }).click();
  const title = dlg(page).getByLabel('Tên việc');
  const date = dlg(page).getByLabel('Ngày');
  const plant = dlg(page).getByLabel('Cây');
  const save = dlg(page).getByRole('button', { name: 'Lưu' });
  await expect(date).toHaveValue(today);
  await expect(plant.locator('option')).toHaveText(['Chọn cây', 'Ớt một', 'Dền hai']);
  const dateError = `Ngày cần từ ${vn(today)} đến ${vn(shift(today, 365))}.`;
  for (const [name, day] of [
    ['   ', shift(today, -1)],
    ['a'.repeat(101), shift(today, 366)],
    ['', ''],
  ] as const) {
    await title.fill(name);
    await date.fill(day);
    await save.click();
    await expect(title).toHaveAccessibleDescription('Tên việc cần từ 1 đến 100 ký tự.');
    await expect(date).toHaveAccessibleDescription(dateError);
    await expect(plant).toHaveAccessibleDescription('Vui lòng chọn cây.');
    for (const field of [title, date, plant]) {
      await expect(field).toHaveAttribute('aria-invalid', 'true');
    }
    await expect(title).toBeFocused();
  }
  expect((await tasksOf(page, ended)).filter((t) => t.origin === 'user')).toHaveLength(0);

  const html = '<img src=x onerror=alert(1)>';
  await title.fill(html);
  await date.fill(today);
  await plant.selectOption({ label: 'Ớt một' });
  await save.evaluate((button: HTMLButtonElement) => {
    button.click();
    button.click();
    button.click();
  });
  await expect(dlg(page)).toHaveCount(0);
  await expect(page.getByText(`Đã thêm việc cho ngày ${vn(today)}.`)).toBeVisible();
  await expect(row(page, html)).toHaveCount(1);
  await expectBadge(page, 1);
  await page.reload();
  await expect(row(page, html)).toHaveCount(1);
  const user = (await tasksOf(page, id)).filter((t) => t.origin === 'user');
  expect(user).toHaveLength(1);
  expect(user[0]).toMatchObject({
    type: 'other',
    templateId: null,
    stageKey: null,
    dueDate: today,
  });
  expect(dialogs).toEqual([]);

  // Biên hợp lệ: 100 ký tự, hôm nay + 365.
  await page.getByRole('button', { name: 'Thêm việc' }).click();
  await title.fill('Ớ'.repeat(100));
  await date.fill(shift(today, 365));
  await plant.selectOption({ label: 'Ớt một' });
  await save.click();
  await expect(page.getByText(`Đã thêm việc cho ngày ${vn(shift(today, 365))}.`)).toBeVisible();
  await page.goto(`/my-plants/${id}`);
  await expect(page.locator('[data-section="upcoming"]')).toContainText('Ớ'.repeat(100));
});

test('bố cục: đủ nhóm, tên dài, hộp thoại, nhiều thông báo; vùng chạm, console sạch, không request ngoài', async ({
  page,
}) => {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) problems.push(m.text());
  });
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.hostname !== 'localhost') problems.push(r.url());
  });
  await start(page);
  const today = await browserToday(page);
  const id = await createByForm(page, 'ot', { name: 'Ớt chỉ thiên ban công' });
  await seedPlant(
    page,
    'rau-den',
    0,
    shift(today, -days(RD.stages[0], 'min')),
    'Rau dền thùng xốp',
  );
  await seedUserTasks(page, id, [
    ['Mua thêm chậu', shift(today, -2)],
    ['Dọn góc ban công', today],
    ['Rửa bình tưới', shift(today, 1)],
  ]);
  await page.goto('/today');
  await upcoming(page).click();
  await expect(row(page, 'Rửa bình tưới')).toBeVisible();
  await expectBadge(page, 3);
  await noHorizontalScroll(page);
  if (process.env.QC_SHOTS) {
    const name = test.info().project.name;
    await page.screenshot({ path: `${process.env.QC_SHOTS}/${name}-full.png`, fullPage: true });
  }

  await seedUserTasks(page, id, [
    ['M'.repeat(100), today],
    ['Việc nữa', today],
  ]);
  await page.reload();
  await expect(row(page, 'M'.repeat(100))).toBeVisible();
  await noHorizontalScroll(page);
  for (const button of await page.locator('main button').all()) {
    const box = (await button.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole('button', { name: 'Thêm việc' }).click();
  await noHorizontalScroll(page);
  if (process.env.QC_SHOTS) {
    const name = test.info().project.name;
    await page.screenshot({ path: `${process.env.QC_SHOTS}/${name}-dialog.png` });
  }
  await dlg(page).getByRole('button', { name: 'Huỷ' }).click();
  await act(page, 'M'.repeat(100), 'Xong').click();
  await act(page, 'Việc nữa', 'Bỏ qua').click();
  await expect(undo(page)).toHaveCount(2);
  await noHorizontalScroll(page);
  const navBox = (await nav(page).boundingBox())!;
  for (const button of await undo(page).all()) {
    const box = (await button.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    expect(box.y + box.height).toBeLessThanOrEqual(navBox.y);
  }
  if (process.env.QC_SHOTS) {
    const name = test.info().project.name;
    await page.screenshot({ path: `${process.env.QC_SHOTS}/${name}-notices.png` });
  }
  expect(problems).toEqual([]);
});
