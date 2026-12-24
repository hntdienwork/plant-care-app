import { expect, test, type Page } from './fixtures';
import {
  browserToday,
  createPlantViaHook,
  waitForRepositories,
  type E2eWindow,
} from './data-helpers';
import {
  addDays,
  createViaForm,
  dialog,
  expectNoHorizontalScroll,
  h1,
  minDays,
  readPlant,
  stage,
  vnDate,
} from './t5-helpers';
import {
  action,
  badge,
  group,
  notices,
  seedTasks,
  taskItem,
  tasksOf,
  undoButtons,
  upcomingToggle,
} from './t6-helpers';

const NOTHING_DUE = 'Hôm nay cây không cần gì, nghỉ ngơi nhé';

async function openToday(page: Page) {
  await page.goto('/today');
  await waitForRepositories(page);
  await expect(page.getByText('Đang tải việc hôm nay...')).toHaveCount(0);
}

test.describe('Đồng bộ lịch (AC-T6-9)', () => {
  test('AC-T6-9d: cây có từ T5 được tạo bù đúng 1 việc R4; 2 trang cùng mở và tải lại nhiều lần vẫn đúng 1', async ({
    page,
    context,
  }) => {
    await openToday(page);
    const today = await browserToday(page);
    const id = await createPlantViaHook(page, { startDate: addDays(today, -3) });
    expect(await tasksOf(page, id)).toEqual([]);

    const second = await context.newPage();
    await Promise.all([page.reload(), second.goto('/today')]);
    for (let i = 0; i < 3; i++) await Promise.all([page.reload(), second.reload()]);
    await openToday(page);
    const expected = {
      type: 'stage-check',
      status: 'pending',
      dueDate: addDays(today, -3 + minDays(stage('rau-den', 'gieo-uom'))),
    };
    await expect.poll(async () => (await tasksOf(page, id)).length).toBe(1);
    expect((await tasksOf(page, id))[0]).toMatchObject(expected);
    await second.close();
  });

  test('AC-T6-9e, AC-T6-14: tạo ot qua form có 1 việc R4; chuyển giai đoạn huỷ việc cũ, có việc mới', async ({
    page,
  }) => {
    const id = await createViaForm(page, 'ot');
    const today = await browserToday(page);
    const [s1, s2] = readPlant('ot').stages;
    const upcoming = page.locator('[data-upcoming-tasks] > li');
    await expect(upcoming).toHaveCount(1);
    await expect(upcoming).toContainText('Kiểm tra chuyển giai đoạn');
    await expect(upcoming).toContainText(vnDate(addDays(today, minDays(s1!))));
    expect(await tasksOf(page, id)).toHaveLength(1);

    await page.getByRole('button', { name: 'Chuyển giai đoạn' }).click();
    await dialog(page).getByRole('button', { name: 'Chuyển' }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(upcoming).toContainText(vnDate(addDays(today, 5)));
    const tasks = await tasksOf(page, id);
    expect(tasks).toHaveLength(2);
    expect(tasks.find((t) => t.stageKey === s1!.key)!.status).toBe('cancelled');
    expect(tasks.find((t) => t.stageKey === s2!.key)).toMatchObject({
      status: 'pending',
      dueDate: addDays(today, 5),
    });
  });

  test('R5 với dữ liệu thật của DB: 3 lần quá hạn cùng mẫu chỉ hiện 1, 2 lần kia tự bỏ qua', async ({
    page,
  }) => {
    await openToday(page);
    const today = await browserToday(page);
    const id = await createPlantViaHook(page);
    await page.evaluate(
      async ({ id, dates }) => {
        const { careTasks } = (window as E2eWindow).__PLANT_CARE_E2E__!;
        await careTasks.createMany(
          dates.map((date) => ({
            plantId: id,
            templateId: 'mau-lap',
            stageKey: 'gieo-uom',
            type: 'weed',
            title: 'Việc lặp',
            dueDate: date,
            occurrenceDate: date,
            status: 'pending',
            completedAt: null,
            origin: 'auto',
          })),
        );
      },
      { id, dates: [-6, -4, -2, 0].map((d) => addDays(today, d)) },
    );
    await openToday(page);
    await expect(group(page, 'overdue')).toHaveCount(1);
    await expect(group(page, 'overdue')).toContainText('Quá hạn 2 ngày');
    await expect(badge(page)).toHaveText('2');
    const repeated = (await tasksOf(page, id)).filter((t) => t.templateId === 'mau-lap');
    expect(repeated.map((t) => [t.status, t.autoSkipped, t.completedAt !== null])).toEqual([
      ['skipped', true, true],
      ['skipped', true, true],
      ['pending', false, false],
      ['pending', false, false],
    ]);

    // R6: dời việc hôm nay, ngày gốc và các việc khác không đổi.
    await action(group(page, 'today'), 'Dời sang mai').click();
    await expect(group(page, 'today')).toHaveCount(0);
    await openToday(page);
    const after = (await tasksOf(page, id)).filter((t) => t.templateId === 'mau-lap');
    expect(after).toHaveLength(4);
    expect(after[3]).toMatchObject({
      dueDate: addDays(today, 1),
      occurrenceDate: today,
      status: 'pending',
    });
    expect(after.slice(0, 3)).toEqual(repeated.slice(0, 3));
  });
});

test.describe('Trang Hôm nay (AC-T6-2, AC-T6-6)', () => {
  test('AC-T6-2a: có 1 cây, mở "/" thì tới /today', async ({ page }) => {
    await openToday(page);
    await createPlantViaHook(page);
    await page.goto('/');
    await expect(page).toHaveURL(/\/today$/);
    await expect(h1(page)).toHaveText('Hôm nay');
    await expect(page).toHaveTitle('Hôm nay - Vườn Nhà');
  });

  test('AC-T6-2b: ba nhóm, Sắp tới thu gọn và chỉ tới H+3; mỗi việc có tên cây, biểu tượng, tiêu đề, hạn', async ({
    page,
  }) => {
    await openToday(page);
    const today = await browserToday(page);
    const id = await createPlantViaHook(page, { name: 'Cây ban công' });
    await seedTasks(
      page,
      id,
      [-2, 0, 1, 3, 4].map((d) => ({ title: `Việc ${d}`, dueDate: addDays(today, d) })),
    );
    await openToday(page);
    await expect(group(page, 'overdue')).toHaveCount(1);
    await expect(group(page, 'today')).toHaveCount(1);
    await expect(group(page, 'upcoming')).toHaveCount(0);
    await expect(upcomingToggle(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(upcomingToggle(page)).toHaveText('Sắp tới (2)');
    await upcomingToggle(page).click();
    await expect(upcomingToggle(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(group(page, 'upcoming').locator('[data-task-title]')).toHaveText([
      'Việc 1',
      'Việc 3',
    ]);
    await expect(page.getByText('Việc 4', { exact: true })).toHaveCount(0);

    const due = ['Quá hạn 2 ngày', 'Hôm nay', vnDate(addDays(today, 1)), vnDate(addDays(today, 3))];
    await expect(page.locator('[data-task-due]')).toHaveText(due);
    for (const item of await page.locator('li[data-task-id]').all()) {
      await expect(item.locator('[data-task-plant]')).toHaveText('Cây ban công');
      await expect(item.getByRole('img', { name: 'Việc khác' })).toBeVisible();
    }
    await expect(badge(page)).toHaveText('2');
    // Q17: việc sắp tới có Xong, Bỏ qua, không có Dời.
    await expect(taskItem(page, 'Việc 1').locator('[data-task-actions] button')).toHaveText([
      'Xong',
      'Bỏ qua',
    ]);

    // AC-T6-14: trang chi tiết có dòng số việc quá hạn và link /today.
    await page.goto(`/my-plants/${id}`);
    await expect(page.locator('[data-overdue-count]')).toContainText('Có 1 việc quá hạn.');
    await page.locator('[data-overdue-count]').getByRole('link').click();
    await expect(page).toHaveURL(/\/today$/);
  });

  test('AC-T6-6a: chưa có cây và chỉ có cây đã kết thúc: CTA tới thư viện, không có nút Thêm việc', async ({
    page,
  }) => {
    await openToday(page);
    for (const step of ['chưa có cây', 'cây đã kết thúc']) {
      await expect(page.getByText('Bạn chưa có cây nào đang trồng.'), step).toBeVisible();
      await expect(page.getByRole('button', { name: 'Thêm việc' })).toHaveCount(0);
      await expect(badge(page)).toHaveCount(0);
      await createPlantViaHook(page, { status: 'harvested' });
      await openToday(page);
    }
    await page.getByRole('link', { name: 'Chọn cây trong thư viện' }).click();
    await expect(page).toHaveURL(/\/library$/);
  });

  test('AC-T6-6b: cây mới, không có việc: câu nghỉ ngơi kèm ghi chú chưa có lịch tưới, không có chữ số', async ({
    page,
  }) => {
    await createViaForm(page, 'ot', { name: 'Cây cửa sổ' });
    await openToday(page);
    await expect(page.getByText(NOTHING_DUE)).toBeVisible();
    const note = page.locator('[data-water-note]');
    await expect(note).toContainText('Chưa có lịch tưới tự động cho: Cây cửa sổ.');
    expect(await note.innerText()).not.toMatch(/\d/);
    await expect(badge(page)).toHaveCount(0);
    await note.getByRole('link').click();
    await expect(page).toHaveURL(/\/library\/ot$/);
  });
});

test.describe('Thao tác, hoàn tác, badge (AC-T6-3, AC-T6-5)', () => {
  async function setup(page: Page, titles: string[]) {
    await openToday(page);
    const today = await browserToday(page);
    const id = await createPlantViaHook(page);
    await seedTasks(
      page,
      id,
      titles.map((title) => ({ title, dueDate: today })),
    );
    await openToday(page);
    await expect(badge(page)).toHaveText(String(titles.length));
    return { id, today };
  }

  test('AC-T6-3a: Xong, Bỏ qua, Dời đổi danh sách và badge ngay, đúng sau khi tải lại', async ({
    page,
  }) => {
    const { id, today } = await setup(page, ['Việc A', 'Việc B', 'Việc C', 'Việc D']);
    const steps = [
      ['Việc A', 'Xong', '3'],
      ['Việc B', 'Bỏ qua', '2'],
      ['Việc C', 'Dời sang mai', '1'],
    ] as const;
    for (const [title, label, count] of steps) {
      await action(taskItem(page, title), label).click();
      await expect(taskItem(page, title)).toHaveCount(0);
      await expect(badge(page)).toHaveText(count);
      await expect(page.locator('body')).not.toBeFocused();
    }
    await openToday(page);
    await expect(group(page, 'today').locator('[data-task-title]')).toHaveText(['Việc D']);
    await expect(badge(page)).toHaveText('1');
    const byTitle = new Map((await tasksOf(page, id)).map((t) => [t.title, t]));
    expect(byTitle.get('Việc A')).toMatchObject({ status: 'done', autoSkipped: false });
    expect(byTitle.get('Việc A')!.completedAt).not.toBeNull();
    expect(byTitle.get('Việc B')).toMatchObject({ status: 'skipped', autoSkipped: false });
    expect(byTitle.get('Việc B')!.completedAt).not.toBeNull();
    expect(byTitle.get('Việc C')).toMatchObject({
      status: 'pending',
      completedAt: null,
      dueDate: addDays(today, 1),
    });
  });

  test('AC-T6-3b: Hoàn tác còn ở giây thứ 5, mất sau giây thứ 8; bấm thì việc và badge trở lại', async ({
    page,
  }) => {
    await page.clock.install();
    await setup(page, ['Việc A', 'Việc B']);
    for (const label of ['Xong', 'Bỏ qua']) {
      await action(taskItem(page, 'Việc A'), label).click();
      await expect(undoButtons(page)).toBeVisible();
      await page.clock.fastForward(5000);
      await expect(undoButtons(page)).toBeVisible();
      await undoButtons(page).click();
      await expect(taskItem(page, 'Việc A')).toHaveCount(1);
      await expect(undoButtons(page)).toHaveCount(0);
      await expect(badge(page)).toHaveText('2');
      await openToday(page);
      await expect(taskItem(page, 'Việc A')).toHaveCount(1);
      await expect(badge(page)).toHaveText('2');

      await action(taskItem(page, 'Việc B'), label).click();
      await expect(undoButtons(page)).toBeVisible();
      await page.clock.fastForward(8100);
      await expect(notices(page)).toHaveCount(0);
      await expect(badge(page)).toHaveText('1');
      // Trả lại việc B cho vòng sau qua kho dữ liệu.
      const id = (await page.evaluate(async () => {
        const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
        return (await repos.plants.list())[0]!.id;
      })) as string;
      await seedTasks(page, id, [{ title: 'Việc B', dueDate: await browserToday(page) }]);
      await openToday(page);
    }
  });

  test('AC-T6-3c: hoàn tác được từ trang khác; 2 việc liên tiếp hoàn tác được cả hai', async ({
    page,
  }) => {
    await setup(page, ['Việc A', 'Việc B']);
    await action(taskItem(page, 'Việc A'), 'Xong').click();
    await expect(taskItem(page, 'Việc A')).toHaveCount(0);
    await action(taskItem(page, 'Việc B'), 'Xong').click();
    await expect(undoButtons(page)).toHaveCount(2);
    await expect(badge(page)).toHaveCount(0);
    await page.getByRole('navigation').getByRole('link', { name: 'Thư viện' }).click();
    await expect(h1(page)).toHaveText('Thư viện cây');
    await undoButtons(page).first().click();
    await expect(badge(page)).toHaveText('1');
    await undoButtons(page).first().click();
    await expect(badge(page)).toHaveText('2');
    await openToday(page);
    await expect(group(page, 'today')).toHaveCount(2);
  });

  test('AC-T6-5a: badge ở cả 4 trang chính, không tính sắp tới, đổi theo thêm việc, kết thúc và xoá cây', async ({
    page,
  }) => {
    const { id, today } = await setup(page, ['Việc A']);
    await seedTasks(page, id, [
      { title: 'Trễ', dueDate: addDays(today, -1) },
      { title: 'Mai', dueDate: addDays(today, 1) },
    ]);
    const other = await createPlantViaHook(page, { name: 'Cây hai' });
    await seedTasks(page, other, [{ title: 'Việc cây hai', dueDate: today }]);
    for (const path of ['/today', '/my-plants', '/library', '/settings']) {
      await page.goto(path);
      await expect(badge(page), path).toHaveText('3');
    }
    await expect(page.locator('[data-badge-text]')).toHaveText('3 việc cần làm');

    await page.goto(`/my-plants/${other}`);
    await page.getByRole('button', { name: 'Kết thúc' }).click();
    await dialog(page).getByRole('radio', { name: 'Cây chết' }).check();
    await dialog(page).getByRole('button', { name: 'Kết thúc cây' }).click();
    await expect(page).toHaveURL(/tab=lich-su$/);
    await expect(badge(page)).toHaveText('2');
    await page.goto(`/my-plants/${id}`);
    await page.getByRole('button', { name: 'Xoá' }).click();
    await dialog(page).getByRole('button', { name: 'Xoá vĩnh viễn' }).click();
    await expect(page).toHaveURL(/\/my-plants$/);
    await expect(badge(page)).toHaveCount(0);
  });
});

test.describe('Tự thêm việc (AC-T6-7)', () => {
  test('AC-T6-7a: thêm cho hôm nay hiện ngay và sau khi tải lại; thêm cho H+10 hiện ở trang chi tiết', async ({
    page,
  }) => {
    const id = await createViaForm(page, 'rau-den');
    await openToday(page);
    const today = await browserToday(page);
    const add = async (title: string, date?: string) => {
      await page.getByRole('button', { name: 'Thêm việc' }).click();
      await dialog(page).getByLabel('Tên việc').fill(title);
      if (date) await dialog(page).getByLabel('Ngày').fill(date);
      await dialog(page).getByRole('button', { name: 'Lưu' }).click();
      await expect(dialog(page)).toHaveCount(0);
      await expect(notices(page).last()).toHaveText(
        `Đã thêm việc cho ngày ${vnDate(date ?? today)}.`,
      );
      await expect(page.getByRole('button', { name: 'Thêm việc' })).toBeFocused();
    };
    await add('Mua chậu mới');
    await expect(taskItem(page, 'Mua chậu mới')).toHaveCount(1);
    await expect(badge(page)).toHaveText('1');
    await add('Dọn ban công', addDays(today, 10));
    await expect(taskItem(page, 'Dọn ban công')).toHaveCount(0);

    await openToday(page);
    await taskItem(page, 'Mua chậu mới').getByRole('button', { expanded: false }).click();
    await expect(page.getByText('Việc bạn tự thêm.')).toBeVisible();
    const users = (await tasksOf(page, id)).filter((t) => t.origin === 'user');
    expect(users.map((t) => [t.title, t.dueDate])).toEqual([
      ['Mua chậu mới', today],
      ['Dọn ban công', addDays(today, 10)],
    ]);
    await page.goto(`/my-plants/${id}`);
    await expect(
      page.locator('[data-upcoming-tasks] > li').filter({ hasText: 'Dọn ban công' }),
    ).toContainText(vnDate(addDays(today, 10)));
  });

  test('AC-T6-7c: chỉ chọn được cây đang trồng; Lưu 3 lần nhanh tạo 1 việc; tên chứa HTML hiện nguyên văn', async ({
    page,
  }) => {
    const alerts: string[] = [];
    page.on('dialog', (d) => {
      alerts.push(d.message());
      void d.dismiss();
    });
    await openToday(page);
    const id = await createPlantViaHook(page, { name: 'Cây một' });
    await createPlantViaHook(page, { name: 'Cây hai' });
    await createPlantViaHook(page, { name: 'Cây cũ', status: 'dead' });
    await openToday(page);
    await page.getByRole('button', { name: 'Thêm việc' }).click();
    const select = dialog(page).getByLabel('Cây', { exact: true });
    await expect(select.locator('option')).toHaveText(['Chọn cây', 'Cây một', 'Cây hai']);
    const save = dialog(page).getByRole('button', { name: 'Lưu' });
    await save.click();
    await expect(dialog(page).getByLabel('Tên việc')).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog(page)).toContainText('Vui lòng chọn cây.');
    await expectNoHorizontalScroll(page);

    const evil = '<img src=x onerror=alert(1)>';
    await dialog(page).getByLabel('Tên việc').fill(evil);
    await select.selectOption({ label: 'Cây một' });
    await save.evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
      button.click();
    });
    await expect(dialog(page)).toHaveCount(0);
    await expect(group(page, 'today').locator('[data-task-title]')).toHaveText([evil]);
    expect((await tasksOf(page, id)).filter((t) => t.origin === 'user')).toHaveLength(1);
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
    expect(alerts).toEqual([]);
  });
});
