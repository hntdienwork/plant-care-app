import { expect, test, type Page } from './fixtures';
import {
  browserToday,
  createPlantViaHook,
  waitForRepositories,
  type E2eWindow,
} from './data-helpers';
import { addDays, dialog, minDays, readPlant, stage, vnDate } from './t5-helpers';
import { action, badge, group, taskItem, tasksOf, upcomingToggle } from './t6-helpers';

// Luồng C (AC-T6-8): việc kiểm tra chuyển giai đoạn với dữ liệu thật.

const TITLE = 'Kiểm tra chuyển giai đoạn';
const SLOW = 'Cây chậm hơn bình thường.';
const S1 = stage('rau-den', 'gieo-uom');
const S2 = readPlant('rau-den').stages[1]!;

/** Cây vào giai đoạn 1 để việc R4 quá hạn `overdue` ngày (0 = đúng hôm nay). */
async function setup(page: Page, overdue = 0) {
  await page.goto('/today');
  await waitForRepositories(page);
  const today = await browserToday(page);
  const id = await createPlantViaHook(page, { startDate: addDays(today, -minDays(S1) - overdue) });
  await page.reload();
  await expect(taskItem(page, TITLE)).toHaveCount(1);
  return { id, today };
}

test('AC-T6-8a, AC-T6-2c: việc R4 hôm nay chỉ có [Đã có], [Chưa]; mở ra thấy dấu hiệu từ dữ liệu', async ({
  page,
}) => {
  await setup(page);
  const item = group(page, 'today');
  await expect(item).toHaveCount(1);
  await expect(item.locator('[data-task-actions] button')).toHaveText(['Đã có', 'Chưa']);
  await expect(item.getByRole('img', { name: 'Kiểm tra giai đoạn' })).toBeVisible();
  await item.getByRole('button', { expanded: false }).click();
  await expect(item.locator('[data-guide-stage]')).toHaveText(S1.name);
  await expect(item.locator('[data-completion-signs] li')).toHaveText(S1.completionSigns);
  await expect(item.getByRole('link', { name: 'Xem chi tiết cây' })).toBeVisible();
});

test('AC-T6-8b: [Đã có] rồi Huỷ không đổi gì; Chuyển thì sang giai đoạn 2, việc cũ done, có 1 việc mới', async ({
  page,
}) => {
  const { id, today } = await setup(page);
  const read = () =>
    page.evaluate(async (id) => {
      const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
      return {
        plant: await repos.plants.getById(id),
        history: await repos.stageHistory.listByPlant(id),
        tasks: await repos.careTasks.listByPlant(id),
      };
    }, id);
  const before = await read();
  const ready = action(taskItem(page, TITLE), 'Đã có');
  await ready.click();
  await expect(dialog(page).getByRole('heading')).toHaveText(`Chuyển sang giai đoạn ${S2.name}?`);
  await dialog(page).getByRole('button', { name: 'Huỷ' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(ready).toBeFocused();
  expect(await read()).toEqual(before);

  await ready.click();
  await dialog(page).getByRole('button', { name: 'Chuyển' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(taskItem(page, TITLE)).toHaveCount(0);
  await expect(badge(page)).toHaveCount(0);
  await expect(page.locator('body')).not.toBeFocused();
  const after = await read();
  expect(after.plant).toMatchObject({ currentStageKey: S2.key, stageEnteredOn: today });
  expect(after.history.map((h) => [h['stageKey'], h['exitedOn']])).toEqual([
    [S1.key, today],
    [S2.key, null],
  ]);
  expect(after.tasks.map((t) => [t['stageKey'], t['type'], t['status'], t['dueDate']])).toEqual([
    [S1.key, 'stage-check', 'done', today],
    [S2.key, 'stage-check', 'pending', addDays(today, minDays(S2))],
  ]);
});

test('AC-T6-8c: quá hạn 5 ngày, [Chưa]: cùng bản ghi, hạn = hôm nay + 3, vào Sắp tới; tới ngày đó hiện lại', async ({
  page,
}) => {
  await page.clock.install();
  const { id, today } = await setup(page, 5);
  await expect(group(page, 'overdue')).toContainText('Quá hạn 5 ngày');
  await expect(badge(page)).toHaveText('1');
  const [before] = await tasksOf(page, id);
  await action(taskItem(page, TITLE), 'Chưa').click();
  await expect(badge(page)).toHaveCount(0);
  await upcomingToggle(page).click();
  await expect(group(page, 'upcoming')).toContainText(vnDate(addDays(today, 3)));
  await expect(group(page, 'upcoming').locator('[data-task-actions]')).toHaveCount(0);
  await page.reload();
  await expect(upcomingToggle(page)).toHaveText('Sắp tới (1)');
  const tasks = await tasksOf(page, id);
  expect(tasks).toHaveLength(1);
  expect(tasks[0]).toMatchObject({
    id: before!.id,
    dueDate: addDays(today, 3),
    occurrenceDate: before!.occurrenceDate,
    status: 'pending',
  });

  await page.clock.fastForward(3 * 24 * 60 * 60 * 1000);
  await expect(group(page, 'today')).toContainText(TITLE);
  await expect(badge(page)).toHaveText('1');
});

test('AC-T6-8d: ot vào gieo-uom 2026-12-10: ngày 2027-01-21 chưa hiện "chậm", 2027-01-22 thì hiện', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2027, 0, 21, 9) });
  await page.goto('/today');
  await waitForRepositories(page);
  const ot = readPlant('ot');
  const base = {
    speciesSlug: 'ot',
    plantingMethod: ot.plantingMethods[0]!.key,
    startDate: '2026-12-10',
  };
  const id = await createPlantViaHook(page, { ...base, currentStageKey: 'gieo-uom' });
  const last = await createPlantViaHook(page, {
    ...base,
    name: 'Cây cuối',
    currentStageKey: ot.stages.at(-1)!.key,
    startDate: '2026-01-25',
  });
  for (const [day, count] of [
    [21, 0],
    [22, 1],
  ] as const) {
    await page.clock.setSystemTime(new Date(2027, 0, day, 9));
    await page.goto('/today');
    await expect(taskItem(page, TITLE)).toHaveCount(1);
    await expect(page.getByText(SLOW)).toHaveCount(count);
    await page.goto(`/my-plants/${id}`);
    await expect(page.locator('[data-section="upcoming"]')).toBeVisible();
    await expect(page.getByText(SLOW)).toHaveCount(count);
    await expect(page.getByRole('link', { name: /chẩn đoán/i })).toHaveCount(0);
    await page.goto(`/my-plants/${last}`);
    await expect(page.locator('[data-last-stage]')).toBeVisible();
    await expect(page.getByText(SLOW)).toHaveCount(0);
  }
});
