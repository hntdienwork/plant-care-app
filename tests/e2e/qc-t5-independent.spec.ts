/* eslint-disable @typescript-eslint/no-explicit-any -- spec QC độc lập, dữ liệu JSON đọc thô */
import { expect, test, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// QC độc lập T5 (vòng 1). Đối chiếu trực tiếp docs/pipeline/t5-cay-cua-toi/01-phan-tich.md.
// Không dùng helper/fixture của develop: bỏ màn chào mừng bằng cách bấm [Bắt đầu] thật.
// Dữ liệu kỳ vọng đọc thẳng từ src/content/data, ngày kỳ vọng tính từ "hôm nay" của trình duyệt.
const DATA = join(process.cwd(), 'src/content/data');
const PLANTS: Record<string, any> = Object.fromEntries(
  readdirSync(join(DATA, 'plants'))
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      const p = JSON.parse(readFileSync(join(DATA, 'plants', f), 'utf8'));
      return [p.slug, p];
    }),
);
const SLUGS = Object.keys(PLANTS).sort();

const h1 = (page: Page) => page.getByRole('heading', { level: 1 });
const dlg = (page: Page) => page.locator('[role="dialog"], [role="alertdialog"]');
const nav = (page: Page) => page.getByRole('navigation');

function shift(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d) + days * 86_400_000).toISOString().slice(0, 10);
}
const vn = (date: string) => date.split('-').reverse().join('/');

/** Ngày tối thiểu (R11): min nhỏ nhất của mọi value, đổi tuần ra ngày. */
function minDays(stage: any): number {
  return Math.min(
    ...stage.duration.values.map((v: any) => (v.unit === 'week' ? v.min * 7 : v.min)),
  );
}
function maxDays(stage: any): number {
  return Math.max(
    ...stage.duration.values.map((v: any) => (v.unit === 'week' ? v.max * 7 : v.max)),
  );
}
/** R1 (Q4) tính độc lập trong test: trả về chỉ số giai đoạn đề xuất và ngày vào. */
function expectedR1(slug: string, start: string, today: string) {
  const p = PLANTS[slug];
  const m = p.plantingMethods[0];
  const s = p.stages.findIndex((x: any) => x.key === m.startStageKey);
  let idx = s;
  let entered = start;
  let acc = start;
  for (let j = s; j < p.stages.length; j++) {
    if (acc <= today) {
      idx = j;
      entered = acc;
    }
    acc = shift(acc, minDays(p.stages[j]));
  }
  return { idx, stage: p.stages[idx], entered, startIdx: s };
}

async function browserToday(page: Page): Promise<string> {
  return page.evaluate(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  });
}

/** Mở app và bấm [Bắt đầu] trên màn chào mừng thật. */
async function passWelcome(page: Page, url = '/my-plants') {
  await page.goto(url);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await expect(page.getByRole('button', { name: 'Bắt đầu' })).toHaveCount(0);
  await page.waitForFunction(() => (window as any).__PLANT_CARE_E2E__ !== undefined);
}

async function counts(page: Page) {
  return page.evaluate(async () => {
    const r = (window as any).__PLANT_CARE_E2E__;
    const plants = await r.plants.list();
    let history = 0;
    let tasks = 0;
    for (const p of plants) {
      history += (await r.stageHistory.listByPlant(p.id)).length;
      tasks += (await r.careTasks.listByPlant(p.id)).length;
    }
    return { plants: plants.length, history, tasks, list: plants };
  });
}

async function createDefault(page: Page, slug: string, startDate?: string, stageLabel?: string) {
  await page.goto(`/my-plants/new?species=${slug}`);
  await expect(h1(page)).toHaveText('Trồng cây mới');
  if (startDate) await page.getByLabel('Ngày bắt đầu').fill(startDate);
  if (stageLabel)
    await page.getByLabel('Giai đoạn hiện tại của cây').selectOption({ label: stageLabel });
  await page.getByRole('button', { name: 'Lưu', exact: true }).click();
  await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);
  return new URL(page.url()).pathname.split('/').pop()!;
}

function watch(page: Page) {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('dialog', (d) => {
    problems.push(`dialog: ${d.message()}`);
    void d.dismiss();
  });
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.protocol.startsWith('http') && !['localhost', '127.0.0.1'].includes(u.hostname))
      problems.push(`external: ${r.url()}`);
  });
  return problems;
}

test.describe('QC T5 - màn chào mừng (AC-T5-1)', () => {
  test('lần đầu thấy chào mừng ở URL bất kỳ, bấm Bắt đầu thì ở lại URL, không hiện lại', async ({
    page,
    context,
    browser,
  }) => {
    await page.goto('/today');
    await expect(h1(page)).toBeVisible();
    await expect(page.getByText('Dữ liệu chỉ lưu trên thiết bị này')).toBeVisible();
    await expect(page.getByText(/sao lưu/)).toBeVisible();
    await expect(page.getByText('Vườn Nhà').first()).toBeVisible();
    await expect(page).toHaveTitle('Chào mừng - Vườn Nhà');
    await expect(nav(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Bắt đầu' }).click();
    await expect(page).toHaveURL(/\/today$/);
    await expect(nav(page)).toBeVisible();
    await page.reload();
    await expect(nav(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bắt đầu' })).toHaveCount(0);
    const second = await context.newPage();
    await second.goto('/my-plants');
    await expect(h1(second)).toHaveText('Cây của tôi');
    await expect(second.getByText('Dữ liệu chỉ lưu trên thiết bị này')).toHaveCount(0);
    const seen = await second.evaluate(
      async () => (await (window as any).__PLANT_CARE_E2E__.settings.get()).welcomeSeenAt,
    );
    expect(seen).not.toBeNull();

    // Context mới khác, URL sâu: vẫn thấy màn chào mừng; bấm Bắt đầu ở lại /library/ot.
    const other = await browser.newContext();
    const p2 = await other.newPage();
    await p2.goto('/library/ot');
    await expect(p2.getByText('Dữ liệu chỉ lưu trên thiết bị này')).toBeVisible();
    await p2.getByRole('button', { name: 'Bắt đầu' }).click();
    await expect(p2).toHaveURL(/\/library\/ot$/);
    await expect(h1(p2)).toHaveText(PLANTS.ot.name);
    await other.close();
  });
});

test.describe('QC T5 - form tạo cây (AC-T4-8, AC-T5-2, AC-T5-3)', () => {
  test('"Trồng cây này" mở form có cây chọn sẵn và giá trị mặc định đúng (mọi cây)', async ({
    page,
  }) => {
    await passWelcome(page);
    const today = await browserToday(page);
    for (const slug of SLUGS) {
      const plant = PLANTS[slug];
      await page.goto(`/library/${slug}`);
      await page.getByRole('link', { name: 'Trồng cây này' }).first().click();
      await expect(page).toHaveURL(new RegExp(`/my-plants/new\\?species=${slug}$`));
      await expect(h1(page)).toHaveText('Trồng cây mới');
      await expect(page).toHaveTitle('Trồng cây mới - Vườn Nhà');
      await expect(page.getByText(`Cây đã chọn: ${plant.name}`)).toBeVisible();
      await expect(page.getByRole('link', { name: 'Đổi cây' })).toHaveAttribute('href', '/library');
      await expect(page.getByLabel('Tên cây')).toHaveValue(`${plant.name} của tôi`);
      await expect(page.getByLabel('Ngày bắt đầu')).toHaveValue(today);
      const radios = page.getByRole('radio');
      await expect(radios).toHaveCount(plant.plantingMethods.length);
      for (const m of plant.plantingMethods) {
        await expect(page.getByRole('radio', { name: new RegExp(m.label) })).toBeVisible();
      }
      await expect(
        page.getByRole('radio', { name: new RegExp(plant.plantingMethods[0].label) }),
      ).toBeChecked();
      const startStage = plant.stages.find(
        (s: any) => s.key === plant.plantingMethods[0].startStageKey,
      );
      await expect(page.getByText(`Bắt đầu từ giai đoạn: ${startStage.name}`)).toBeVisible();
      await expect(nav(page).locator('[aria-current="page"]')).toContainText('Cây của tôi');
      // AC-T5-3c: không có tổng ngày cộng dồn / mốc trung gian trên form.
      const formText = await page.locator('form').innerText();
      expect(formText).not.toMatch(/\d+\s*(ngày|tuần)/);
    }
  });

  test('species không hợp lệ: thông báo + link thư viện, không form, không 404', async ({
    page,
  }) => {
    await passWelcome(page);
    for (const q of ['', '?species=', '?species=rau-muong', '?species=RAU-DEN']) {
      await page.goto(`/my-plants/new${q}`);
      await expect(h1(page)).toHaveText('Trồng cây mới');
      await expect(page.getByText('Chưa chọn cây hoặc cây không có trong thư viện.')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Xem thư viện cây' })).toHaveAttribute(
        'href',
        '/library',
      );
      await expect(page.locator('form')).toHaveCount(0);
    }
  });

  test('validate tại trường: tên rỗng / >50, ngày > hôm nay+30, < hôm nay-365; không tạo cây', async ({
    page,
  }) => {
    await passWelcome(page);
    const today = await browserToday(page);
    await page.goto('/my-plants/new?species=ot');
    const name = page.getByLabel('Tên cây');
    const date = page.getByLabel('Ngày bắt đầu');
    const save = page.getByRole('button', { name: 'Lưu', exact: true });
    const errorOf = async (field: string) => {
      const ids =
        (await page.locator(`[data-field="${field}"] input`).getAttribute('aria-describedby')) ??
        '';
      const texts: string[] = [];
      for (const id of ids.split(' ').filter(Boolean)) {
        texts.push((await page.locator(`[id="${id}"]`).innerText()).trim());
      }
      return texts.join(' ');
    };

    // Tên rỗng + ngày hôm nay+31
    await name.fill('   ');
    await date.fill(shift(today, 31));
    await save.click();
    await expect(page).toHaveURL(/\/my-plants\/new\?species=ot$/);
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(date).toHaveAttribute('aria-invalid', 'true');
    expect(await errorOf('name')).toContain('Tên cây cần từ 1 đến 50 ký tự.');
    expect(await errorOf('startDate')).toContain(
      `Ngày bắt đầu không được sau ${vn(shift(today, 30))}.`,
    );
    await expect(name).toBeFocused();
    // Lỗi nằm ngay dưới trường (trong cùng khối trường).
    await expect(page.locator('[data-field="name"]')).toContainText(
      'Tên cây cần từ 1 đến 50 ký tự.',
    );
    expect((await counts(page)).plants).toBe(0);

    // Tên 51 ký tự + ngày hôm nay-366
    await name.fill('a'.repeat(51));
    await date.fill(shift(today, -366));
    await save.click();
    await expect(page).toHaveURL(/\/my-plants\/new\?species=ot$/);
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(await errorOf('name')).toContain('Tên cây cần từ 1 đến 50 ký tự.');
    expect(await errorOf('startDate')).toContain(
      `Ngày bắt đầu không được trước ${vn(shift(today, -365))}.`,
    );
    // Vị trí 51 ký tự
    await page.getByLabel('Vị trí (tuỳ chọn)').fill('b'.repeat(51));
    await save.click();
    expect(await errorOf('location')).toContain('Vị trí tối đa 50 ký tự.');
    expect((await counts(page)).plants).toBe(0);

    // Biên hợp lệ: tên 50 ký tự, ngày hôm nay+30 -> lưu được.
    await name.fill('Ớ'.repeat(50));
    await date.fill(shift(today, 30));
    await page.getByLabel('Vị trí (tuỳ chọn)').fill('');
    await save.click();
    await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);
    await expect(h1(page)).toHaveText('Ớ'.repeat(50));
    await expect(page.getByText(/Bắt đầu sau 30 ngày/)).toBeVisible();
    const c = await counts(page);
    expect(c.plants).toBe(1);
    expect(c.list[0].location).toBeNull();

    // Biên dưới: hôm nay-365 hợp lệ.
    await page.goto('/my-plants/new?species=ot');
    await page.getByLabel('Ngày bắt đầu').fill(shift(today, -365));
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);
  });

  test('tạo cây mặc định: Đã thêm cây, bước tiếp theo từ dữ liệu, 1 CareTask (T6), Back không tạo lại', async ({
    page,
  }) => {
    await passWelcome(page, '/library/ot');
    const today = await browserToday(page);
    await page.getByRole('link', { name: 'Trồng cây này' }).first().click();
    const save = page.getByRole('button', { name: 'Lưu', exact: true });
    await save.click({ clickCount: 1 });
    await save.click({ force: true, timeout: 500 }).catch(() => {});
    await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);
    const ot = PLANTS.ot;
    const s = ot.stages.find((x: any) => x.key === ot.plantingMethods[0].startStageKey);
    await expect(h1(page)).toHaveText(`${ot.name} của tôi`);
    await expect(page.getByText('Đã thêm cây.')).toBeVisible();
    await expect(page.getByText(`Bước tiếp theo: ${s.steps[0].title}`)).toBeVisible();
    const c = await counts(page);
    expect(c.plants).toBe(1);
    expect(c.history).toBe(1);
    // T6: đúng 1 việc (kiểm tra chuyển giai đoạn), hạn = ngày vào + minDays.
    expect(c.tasks).toBe(1);
    const [check] = await page.evaluate(
      (pid) => (window as any).__PLANT_CARE_E2E__.careTasks.listByPlant(pid),
      c.list[0].id,
    );
    expect(check).toMatchObject({
      type: 'stage-check',
      stageKey: s.key,
      status: 'pending',
      dueDate: shift(today, minDays(s)),
    });
    expect(c.list[0]).toMatchObject({
      status: 'active',
      currentStageKey: s.key,
      stageEnteredOn: today,
      startDate: today,
      endedOn: null,
      endReason: null,
    });
    await page.goBack();
    await expect(page).not.toHaveURL(/\/my-plants\/new/);
    expect((await counts(page)).plants).toBe(1);
  });

  test('R1: ngày quá khứ ra giai đoạn đề xuất đúng theo dữ liệu thật (mọi cây, nhiều mốc)', async ({
    page,
  }) => {
    await passWelcome(page);
    const today = await browserToday(page);
    for (const slug of SLUGS) {
      const p = PLANTS[slug];
      // mốc: ngay trước/đúng mỗi ranh giới minDays cộng dồn, và -365.
      const s = p.stages.findIndex((x: any) => x.key === p.plantingMethods[0].startStageKey);
      const offsets = new Set<number>([1, 365]);
      let acc = 0;
      for (let j = s; j < p.stages.length - 1; j++) {
        acc += minDays(p.stages[j]);
        offsets.add(acc - 1);
        offsets.add(acc);
      }
      await page.goto(`/my-plants/new?species=${slug}`);
      for (const off of [...offsets].filter((o) => o > 0 && o <= 365)) {
        const start = shift(today, -off);
        await page.getByLabel('Ngày bắt đầu').fill(start);
        const exp = expectedR1(slug, start, today);
        const select = page.getByLabel('Giai đoạn hiện tại của cây');
        await expect(select, `${slug} -${off}`).toBeVisible();
        const selected = await select.evaluate(
          (el: HTMLSelectElement) => el.options[el.selectedIndex]!.text,
        );
        expect(selected, `${slug} bắt đầu hôm nay-${off}`).toBe(exp.stage.name);
        const options = await select.locator('option').allInnerTexts();
        expect(options).toEqual(p.stages.slice(s).map((x: any) => x.name));
      }
      await expect(
        page.getByText(
          'App đề xuất theo ngày bắt đầu. Bạn có thể chọn lại nếu cây đang ở giai đoạn khác.',
        ),
      ).toBeVisible();
      const formText = await page.locator('form').innerText();
      expect(formText).not.toMatch(/\d+\s*(ngày|tuần)/);
      // Về hôm nay: ô chọn biến mất.
      await page.getByLabel('Ngày bắt đầu').fill(today);
      await expect(page.getByLabel('Giai đoạn hiện tại của cây')).toHaveCount(0);
    }

    // Lưu cây rau-den hôm nay-30 với giai đoạn đề xuất, kiểm dữ liệu lưu.
    const start = shift(today, -30);
    const exp = expectedR1('rau-den', start, today);
    const id = await createDefault(page, 'rau-den', start);
    await expect(page.locator('[data-stage-name]')).toHaveText(exp.stage.name);
    await expect(page.getByText('Ngày thứ 31')).toBeVisible();
    const saved = await page.evaluate(
      (pid) => (window as any).__PLANT_CARE_E2E__.plants.getById(pid),
      id,
    );
    expect(saved.currentStageKey).toBe(exp.stage.key);
    expect(saved.stageEnteredOn).toBe(exp.entered);
    const hist = await page.evaluate(
      (pid) => (window as any).__PLANT_CARE_E2E__.stageHistory.listByPlant(pid),
      id,
    );
    expect(hist).toHaveLength(1);
    expect(hist[0]).toMatchObject({
      stageKey: exp.stage.key,
      enteredOn: exp.entered,
      exitedOn: null,
    });
  });
});

test.describe('QC T5 - danh sách, chi tiết, vòng đời (AC-T5-4..8)', () => {
  test('danh sách rỗng 2 tab có CTA', async ({ page }) => {
    await passWelcome(page);
    await expect(h1(page)).toHaveText('Cây của tôi');
    await expect(page).toHaveTitle('Cây của tôi - Vườn Nhà');
    await expect(page.getByRole('tab', { name: 'Đang trồng' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByText('Bạn chưa có cây nào.')).toBeVisible();
    await page.getByRole('tab', { name: 'Lịch sử' }).click();
    await expect(page).toHaveURL(/\/my-plants\?tab=lich-su$/);
    await expect(page.getByText('Chưa có cây nào đã kết thúc.')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('tab', { name: 'Lịch sử' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.goto('/my-plants?tab=xyz');
    await expect(page.getByRole('tab', { name: 'Đang trồng' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.getByRole('link', { name: 'Chọn cây trong thư viện' }).click();
    await expect(page).toHaveURL(/\/library$/);
  });

  test('chi tiết đủ nút, link nguồn, ghi chú tưới không số; chuyển giai đoạn; sửa; kết thúc; xoá', async ({
    page,
  }) => {
    const problems = watch(page);
    await passWelcome(page);
    const today = await browserToday(page);
    const rd = PLANTS['rau-den'];
    const start = shift(today, -30);
    const exp = expectedR1('rau-den', start, today);
    const id = await createDefault(page, 'rau-den', start);
    const n = rd.stages.length;
    const k = exp.idx + 1;

    // Chi tiết (AC-T5-5a, 5d, 5e)
    await expect(h1(page)).toHaveText(`${rd.name} của tôi`);
    await expect(page).toHaveTitle(`${rd.name} của tôi - Vườn Nhà`);
    await expect(page.getByText(`Giai đoạn ${k}/${n}`).first()).toBeVisible();
    await expect(page.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      String(Math.round((k / n) * 100)),
    );
    await expect(page.getByText('Ngày thứ 31')).toBeVisible();
    await expect(
      page.getByText(
        `Dự kiến chuyển giai đoạn: từ ${vn(shift(exp.entered, minDays(exp.stage)))} đến ${vn(shift(exp.entered, maxDays(exp.stage)))}`,
      ),
    ).toBeVisible();
    await expect(page.getByText('Dấu hiệu chuyển giai đoạn')).toBeVisible();
    await expect(page.locator('[data-block="step"]')).toHaveCount(exp.stage.steps.length);
    for (const name of ['Chuyển giai đoạn', 'Ghi nhật ký', 'Kết thúc', 'Xoá']) {
      await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('link', { name: 'Sửa', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ghi nhật ký' })).toBeEnabled();
    await expect(page.getByText('Tính năng nhật ký đang được xây dựng.')).toHaveCount(0);
    const src = page.getByRole('link', { name: 'Xem nguồn tham khảo' });
    await expect(src).toHaveAttribute('href', /^\/library\/rau-den(#.*)?$/);
    expect(rd.water.frequency).toBeUndefined();
    const water = page.locator('[data-section="water"]');
    await expect(water).toContainText('Chưa có lịch tưới tự động cho cây này');
    expect(await water.innerText()).not.toMatch(/\d/);
    // T6: có việc kiểm tra chuyển giai đoạn với ngày đúng (giai đoạn này chưa phải giai đoạn cuối).
    await expect(page.locator('[data-section="upcoming"] [data-due]')).toHaveText(
      vn(shift(exp.entered, minDays(exp.stage))),
    );

    // Chuyển giai đoạn (k -> k+1), Huỷ không đổi, Chuyển có đổi, tải lại vẫn đúng.
    const next = rd.stages[exp.idx + 1];
    await page.getByRole('button', { name: 'Chuyển giai đoạn' }).click();
    await expect(dlg(page)).toContainText(`Chuyển sang giai đoạn ${next.name}?`);
    for (const sign of exp.stage.completionSigns) await expect(dlg(page)).toContainText(sign);
    await dlg(page).getByRole('button', { name: 'Huỷ' }).click();
    await expect(dlg(page)).toHaveCount(0);
    await expect(page.locator('[data-stage-name]')).toHaveText(exp.stage.name);
    await page.getByRole('button', { name: 'Chuyển giai đoạn' }).click();
    await page.keyboard.press('Escape');
    await expect(dlg(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Chuyển giai đoạn' })).toBeFocused();
    await page.getByRole('button', { name: 'Chuyển giai đoạn' }).click();
    await dlg(page).getByRole('button', { name: 'Chuyển', exact: true }).click();
    await expect(page.locator('[data-stage-name]')).toHaveText(next.name);
    await page.reload();
    await expect(page.locator('[data-stage-name]')).toHaveText(next.name);
    await expect(page.getByText(`Giai đoạn ${k + 1}/${n}`).first()).toBeVisible();
    if (k + 1 === n) {
      await expect(page.getByText('Chưa có việc nào được lên lịch cho cây này.')).toBeVisible();
      await expect(page.getByText('Đây là giai đoạn cuối.').first()).toBeVisible();
      await expect(page.getByText(/Dự kiến chuyển giai đoạn/)).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Chuyển giai đoạn' })).toBeDisabled();
    }
    const hist = await page.evaluate(
      (pid) => (window as any).__PLANT_CARE_E2E__.stageHistory.listByPlant(pid),
      id,
    );
    expect(hist).toHaveLength(2);
    const plantAfter = await page.evaluate(
      (pid) => (window as any).__PLANT_CARE_E2E__.plants.getById(pid),
      id,
    );
    expect(plantAfter).toMatchObject({ currentStageKey: next.key, stageEnteredOn: today });

    // Sửa tên/vị trí; tên rỗng / 51 ký tự lỗi tại trường.
    await page.getByRole('link', { name: 'Sửa', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/my-plants/${id}/edit$`));
    await expect(h1(page)).toHaveText('Sửa cây');
    await expect(page).toHaveTitle('Sửa cây - Vườn Nhà');
    await expect(page.getByLabel('Tên cây')).toHaveValue(`${rd.name} của tôi`);
    await expect(page.getByLabel('Ngày bắt đầu')).toHaveCount(0);
    await page.getByLabel('Tên cây').fill('');
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page.getByLabel('Tên cây')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('[data-field="name"]')).toContainText(
      'Tên cây cần từ 1 đến 50 ký tự.',
    );
    await page.getByLabel('Tên cây').fill('x'.repeat(51));
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page).toHaveURL(/\/edit$/);
    await page.getByLabel('Tên cây').fill('  Dền QC  ');
    await page.getByLabel('Vị trí (tuỳ chọn)').fill('Ban công <script>alert(1)</script>');
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/my-plants/${id}$`));
    await expect(h1(page)).toHaveText('Dền QC');
    await expect(page.getByText('Vị trí: Ban công <script>alert(1)</script>')).toBeVisible();
    const edited = await page.evaluate(
      (pid) => (window as any).__PLANT_CARE_E2E__.plants.getById(pid),
      id,
    );
    expect(edited).toMatchObject({
      startDate: plantAfter.startDate,
      plantingMethod: plantAfter.plantingMethod,
      currentStageKey: plantAfter.currentStageKey,
      stageEnteredOn: plantAfter.stageEnteredOn,
      status: 'active',
    });
    await page.goto('/my-plants');
    await expect(page.getByTestId('my-plant-card')).toHaveCount(1);
    await expect(page.getByTestId('my-plant-card')).toContainText('Dền QC');
    await expect(page.getByTestId('my-plant-card')).toContainText(next.name);

    // Kết thúc -> Lịch sử.
    await page.goto(`/my-plants/${id}`);
    await page.getByRole('button', { name: 'Kết thúc', exact: true }).click();
    await expect(dlg(page)).toContainText(
      'Cây sẽ chuyển sang tab Lịch sử và không thể tiếp tục theo dõi.',
    );
    await dlg(page).getByRole('radio', { name: 'Đã thu hoạch' }).check();
    await dlg(page).getByRole('button', { name: 'Kết thúc cây' }).click();
    // FR-39: app tự chuyển về tab Lịch sử sau khi kết thúc xong.
    await expect(page).toHaveURL(/\/my-plants\?tab=lich-su$/);
    await page.goto('/my-plants');
    await expect(page.getByText('Bạn chưa có cây nào.')).toBeVisible();
    await page.getByRole('tab', { name: 'Lịch sử' }).click();
    const card = page.getByTestId('my-plant-card');
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Đã thu hoạch');
    await expect(card).toContainText(`Kết thúc ngày ${vn(today)}`);
    await expect(card.getByRole('progressbar')).toHaveCount(0);
    await card.click();
    await expect(page).toHaveURL(new RegExp(`/my-plants/${id}$`));
    for (const name of ['Chuyển giai đoạn', 'Ghi nhật ký', 'Kết thúc']) {
      await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);
    }
    await expect(page.getByRole('link', { name: 'Sửa', exact: true })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Xem nguồn tham khảo' })).toBeVisible();
    await page.goto(`/my-plants/${id}/edit`);
    await expect(page.getByText('Cây đã kết thúc, không sửa được.')).toBeVisible();

    // Xoá có xác nhận; Huỷ không đổi; xoá thật; URL cũ 404 (goto, reload, Back).
    await page.goto(`/my-plants/${id}`);
    await page.getByRole('button', { name: 'Xoá', exact: true }).click();
    await expect(dlg(page)).toContainText('Xoá vĩnh viễn Dền QC?');
    await dlg(page).getByRole('button', { name: 'Huỷ' }).click();
    expect((await counts(page)).plants).toBe(1);
    await page.getByRole('button', { name: 'Xoá', exact: true }).click();
    await dlg(page).getByRole('button', { name: 'Xoá vĩnh viễn' }).click();
    await expect(page).toHaveURL(/\/my-plants$/);
    await expect(page.getByText('Đã xoá cây Dền QC.')).toBeVisible();
    const after = await counts(page);
    expect(after.plants).toBe(0);
    const orphanHist = await page.evaluate(
      (pid) => (window as any).__PLANT_CARE_E2E__.stageHistory.listByPlant(pid),
      id,
    );
    expect(orphanHist).toHaveLength(0);
    await page.goto(`/my-plants/${id}`);
    await expect(h1(page)).toHaveText('Không tìm thấy trang');
    await expect(page).toHaveTitle('Không tìm thấy trang - Vườn Nhà');
    await expect(page.getByRole('link', { name: 'Về trang Hôm nay' })).toBeVisible();
    await expect(nav(page)).toBeVisible();
    await page.reload();
    await expect(h1(page)).toHaveText('Không tìm thấy trang');
    await page.goto('/my-plants');
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`/my-plants/${id}$`));
    await expect(h1(page)).toHaveText('Không tìm thấy trang');

    expect(problems).toEqual([]);
  });

  test('không có thông tin chăm sóc nào ngoài src/content/data trên trang chi tiết (mọi cây, mọi giai đoạn)', async ({
    page,
  }) => {
    await passWelcome(page);
    const today = await browserToday(page);
    for (const slug of SLUGS) {
      const p = PLANTS[slug];
      const json = JSON.stringify(p);
      const s = p.stages.findIndex((x: any) => x.key === p.plantingMethods[0].startStageKey);
      // Tạo 1 cây (hôm nay) rồi đi qua mọi giai đoạn bằng cách đặt currentStageKey qua hook.
      const id = await createDefault(page, slug);
      for (let j = s; j < p.stages.length; j++) {
        const st = p.stages[j];
        await page.evaluate(
          ([pid, key, d]) =>
            (window as any).__PLANT_CARE_E2E__.plants.update(pid, {
              currentStageKey: key,
              stageEnteredOn: d,
            }),
          [id, st.key, today] as const,
        );
        await page.goto(`/my-plants/${id}`);
        await expect(page.locator('[data-stage-name]')).toHaveText(st.name);
        // Mọi dấu hiệu, tiêu đề bước, nội dung bước, lỗi thường gặp, mô tả phải có nguyên văn trong dữ liệu.
        const guide = page.locator('[data-section="guide"]');
        const pieces: string[] = [
          ...(await guide.locator('[data-completion-signs] li').allInnerTexts()),
          ...(await guide.locator('[data-block="step"] h5').allInnerTexts()).map((t) =>
            t.replace(/^\d+\.\s*/, ''),
          ),
          ...(await guide.locator('[data-block="step"] dd').allInnerTexts()),
          ...(await guide.locator('[data-block="mistakes"] li').allInnerTexts()),
        ].map((t) => t.replace(/\s*\[\d+\]/g, '').trim());
        expect(pieces.length).toBeGreaterThan(0);
        for (const piece of pieces) {
          expect(
            json.includes(JSON.stringify(piece).slice(1, -1)),
            `${slug}/${st.key}: "${piece}"`,
          ).toBe(true);
        }
        // Mọi con số trên trang chi tiết (bỏ ngày, "Ngày thứ N", "Giai đoạn k/n", số thứ tự bước, [n])
        // phải có trong dữ liệu của cây.
        const text = (await page.locator('[data-plant-detail]').innerText())
          .replace(/\d{2}\/\d{2}\/\d{4}/g, ' ')
          .replace(/Ngày thứ \d+/g, ' ')
          .replace(/Bắt đầu sau \d+ ngày/g, ' ')
          .replace(/Giai đoạn \d+\/\d+/g, ' ')
          .replace(/\[\d+\]/g, ' ')
          .replace(/^\s*\d+\.\s/gm, ' ');
        for (const num of text.match(/\d+([.,]\d+)?/g) ?? []) {
          expect(json.includes(num), `${slug}/${st.key}: số "${num}" không có trong dữ liệu`).toBe(
            true,
          );
        }
      }
    }
  });
});

test.describe('QC T5 - responsive và vùng chạm (AC-T5-10, AC-T5-11)', () => {
  const noHScroll = async (page: Page, label: string) => {
    const ok = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(ok, `cuộn ngang: ${label}`).toBe(true);
  };
  const target = async (_page: Page, loc: ReturnType<Page['locator']>, label: string) => {
    const box = await loc.boundingBox();
    expect(box, label).not.toBeNull();
    expect(box!.width, `${label} rộng`).toBeGreaterThanOrEqual(44);
    expect(box!.height, `${label} cao`).toBeGreaterThanOrEqual(44);
  };

  test('không cuộn ngang trên các trang T5; vùng chạm >= 44px ở 360px', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile-360';
    await page.goto('/my-plants');
    await noHScroll(page, 'chào mừng');
    if (mobile) await target(page, page.getByRole('button', { name: 'Bắt đầu' }), 'Bắt đầu');
    await page.getByRole('button', { name: 'Bắt đầu' }).click();
    await page.waitForFunction(() => (window as any).__PLANT_CARE_E2E__ !== undefined);
    const today = await browserToday(page);
    for (const slug of SLUGS) {
      await page.goto(`/my-plants/new?species=${slug}`);
      await page.getByLabel('Tên cây').fill('');
      await page.getByLabel('Ngày bắt đầu').fill(shift(today, -40));
      await page.getByRole('button', { name: 'Lưu', exact: true }).click();
      await expect(page.getByLabel('Tên cây')).toHaveAttribute('aria-invalid', 'true');
      await noHScroll(page, `form lỗi ${slug}`);
      if (mobile) {
        await target(page, page.getByRole('button', { name: 'Lưu', exact: true }), 'Lưu');
        await target(page, page.locator('[data-planting-method]').first(), 'cách trồng');
      }
    }
    const a = await createDefault(page, 'ot');
    await createDefault(page, 'hung-que');
    await noHScroll(page, 'chi tiết');
    if (mobile) {
      await target(
        page,
        page.getByRole('button', { name: 'Chuyển giai đoạn' }),
        'Chuyển giai đoạn',
      );
      await target(page, page.getByRole('button', { name: 'Xoá', exact: true }), 'Xoá');
    }
    await page.getByRole('button', { name: 'Xoá', exact: true }).click();
    await noHScroll(page, 'hộp thoại xoá');
    if (mobile)
      await target(page, dlg(page).getByRole('button', { name: 'Xoá vĩnh viễn' }), 'Xoá vĩnh viễn');
    await page.keyboard.press('Escape');
    await page.goto(`/my-plants/${a}/edit`);
    await noHScroll(page, 'sửa');
    await page.goto('/my-plants');
    await expect(page.getByTestId('my-plant-card')).toHaveCount(2);
    await noHScroll(page, 'danh sách');
    if (mobile) {
      await target(page, page.getByTestId('my-plant-card').first(), 'thẻ cây');
      await target(page, page.getByRole('tab', { name: 'Lịch sử' }), 'tab');
    }
    // Nội dung cuối trang chi tiết không bị bottom nav che.
    await page.goto(`/my-plants/${a}`);
    await expect(page.locator('[data-section="upcoming"]')).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForFunction(
      () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1,
    );
    const lastBottom = await page
      .locator('[data-plant-detail] > *')
      .last()
      .evaluate((el) => el.getBoundingClientRect().bottom);
    const navTop = await nav(page).evaluate((el) => el.getBoundingClientRect().top);
    expect(lastBottom).toBeLessThanOrEqual(navTop + 1);
  });
});
