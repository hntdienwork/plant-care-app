import { expect, test } from './fixtures';
import { browserToday, waitForRepositories, type E2eWindow } from './data-helpers';
import { APP_NAME, collectProblems, mainNav } from './helpers';
import {
  addDays,
  countRecords,
  expectNoHorizontalScroll,
  expectTouchTarget,
  h1,
  makePng,
  minDays,
  readPlant,
  SLUGS,
  stage,
} from './t5-helpers';

// Form tạo cây (AC-T5-2, AC-T5-3, AC-T4-8, AC-T5-9b).

test.describe('Form tạo cây (AC-T5-2)', () => {
  test('AC-T5-2a: từ /library/hung-que bấm "Trồng cây này" -> form với giá trị mặc định', async ({
    page,
  }) => {
    const plant = readPlant('hung-que');
    await page.goto('/library/hung-que');
    await page.getByRole('link', { name: 'Trồng cây này' }).click();
    await expect(page).toHaveURL(/\/my-plants\/new\?species=hung-que$/);
    await expect(h1(page)).toHaveText('Trồng cây mới');
    await expect(page).toHaveTitle(`Trồng cây mới - ${APP_NAME}`);
    await expect(page.getByText(`Cây đã chọn: ${plant.name}`)).toBeVisible();
    await expect(page.getByLabel('Tên cây')).toHaveValue(`${plant.name} của tôi`);
    await expect(page.getByLabel('Ngày bắt đầu')).toHaveValue(await browserToday(page));
    await expect(page.getByRole('radio', { name: plant.plantingMethods[0]!.label })).toBeChecked();
    await expect(mainNav(page).getByRole('link', { name: 'Cây của tôi' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  for (const slug of SLUGS) {
    test(`AC-T5-2b: cách trồng trên form ${slug} đúng bằng tập plantingMethods trong dữ liệu`, async ({
      page,
    }) => {
      const plant = readPlant(slug);
      await page.goto(`/my-plants/new?species=${slug}`);
      const group = page.getByRole('group', { name: 'Cách trồng' });
      await expect(group.getByRole('radio')).toHaveCount(plant.plantingMethods.length);
      const labels = await group
        .locator('[data-planting-method] span.font-semibold')
        .allTextContents();
      expect(labels).toEqual(plant.plantingMethods.map((m) => m.label));
      await expectNoHorizontalScroll(page);
      if (test.info().project.name === 'mobile-360') {
        await expectTouchTarget(page.getByRole('button', { name: 'Lưu' }), 'nút Lưu');
        await expectTouchTarget(page.getByRole('link', { name: 'Huỷ' }), 'link Huỷ');
        await expectTouchTarget(group.locator('label').first(), 'lựa chọn cách trồng');
      }
    });
  }

  test('AC-T5-2e: tên trống + ngày = hôm nay+31: không lưu, lỗi dưới từng trường; sửa đúng thì lưu được', async ({
    page,
  }) => {
    await page.goto('/my-plants/new?species=ot');
    await waitForRepositories(page);
    const today = await browserToday(page);
    const name = page.getByLabel('Tên cây');
    const date = page.getByLabel('Ngày bắt đầu');
    await name.fill('');
    await date.fill(addDays(today, 31));
    await page.getByRole('button', { name: 'Lưu' }).click();

    await expect(page).toHaveURL(/\/my-plants\/new\?species=ot$/);
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(date).toHaveAttribute('aria-invalid', 'true');
    await expect(name).toBeFocused();
    for (const [field, message] of [
      ['name', 'Tên cây cần từ 1 đến 50 ký tự.'],
      ['startDate', /^Ngày bắt đầu không được sau /],
    ] as const) {
      const error = page.locator(`[data-field="${field}"] [data-field-error]`);
      await expect(error).toHaveText(message);
      const errorId = await error.getAttribute('id');
      const input = field === 'name' ? name : date;
      await expect(input).toHaveAttribute('aria-describedby', errorId!);
    }
    expect((await countRecords(page)).plants).toBe(0);
    await expectNoHorizontalScroll(page);

    await name.fill('Ớt sửa lại');
    await date.fill(today);
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(h1(page)).toHaveText('Ớt sửa lại');
    expect((await countRecords(page)).plants).toBe(1);
  });

  for (const path of [
    '/my-plants/new',
    '/my-plants/new?species=',
    '/my-plants/new?species=rau-muong',
    '/my-plants/new?species=RAU-DEN',
  ]) {
    test(`AC-T5-2f: ${path} báo chưa chọn cây, không có form, không phải 404`, async ({ page }) => {
      await page.goto(path);
      await expect(h1(page)).toHaveText('Trồng cây mới');
      await expect(page.getByText('Chưa chọn cây hoặc cây không có trong thư viện.')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Xem thư viện cây' })).toHaveAttribute(
        'href',
        '/library',
      );
      await expect(page.getByLabel('Tên cây')).toHaveCount(0);
      await expect(page.getByText('Không tìm thấy trang')).toHaveCount(0);
    });
  }

  test('AC-T5-2g: tạo cây ot mặc định -> trang chi tiết, đúng dữ liệu, 1 CareTask, Back không quay lại form', async ({
    page,
  }) => {
    const problems = collectProblems(page);
    const plant = readPlant('ot');
    const start = stage('ot', plant.plantingMethods[0]!.startStageKey);
    await page.goto('/library/ot');
    await page.getByRole('link', { name: 'Trồng cây này' }).click();
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);
    await expect(h1(page)).toHaveText(`${plant.name} của tôi`);
    await expect(page.getByText('Đã thêm cây.')).toBeVisible();
    await expect(page.getByText(`Bước tiếp theo: ${start.steps[0]!.title}`)).toBeVisible();

    const today = await browserToday(page);
    const data = await page.evaluate(async () => {
      const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
      const plants = await repos.plants.list();
      return {
        plants,
        history: await repos.stageHistory.listByPlant(plants[0]!.id),
        tasks: await repos.careTasks.listByDueDate({}),
      };
    });
    expect(data.plants).toHaveLength(1);
    expect(data.plants[0]).toMatchObject({
      status: 'active',
      currentStageKey: start.key,
      stageEnteredOn: today,
      startDate: today,
      speciesSlug: 'ot',
      endedOn: null,
      endReason: null,
    });
    expect(data.history).toHaveLength(1);
    expect(data.history[0]).toMatchObject({
      stageKey: start.key,
      enteredOn: today,
      exitedOn: null,
    });
    // T6: đúng 1 việc là việc kiểm tra chuyển giai đoạn, hạn = ngày vào + minDays theo dữ liệu.
    expect(data.tasks).toHaveLength(1);
    expect(data.tasks[0]).toMatchObject({
      type: 'stage-check',
      stageKey: start.key,
      status: 'pending',
      origin: 'auto',
      dueDate: addDays(today, minDays(start)),
    });

    await page.goBack();
    await expect(page).toHaveURL(/\/library\/ot$/);
    expect((await countRecords(page)).plants).toBe(1);
    expect(problems).toEqual([]);
  });

  test('AC-T5-2h: bấm Lưu liên tiếp 3 lần chỉ tạo 1 cây', async ({ page }) => {
    await page.goto('/my-plants/new?species=rau-den');
    await waitForRepositories(page);
    await page.getByRole('button', { name: 'Lưu' }).evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
      button.click();
    });
    await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);
    await page.waitForTimeout(300);
    expect((await countRecords(page)).plants).toBe(1);
  });
});

test.describe('Giai đoạn ban đầu (AC-T5-3b)', () => {
  test('rau-den bắt đầu hôm nay-30: đề xuất giai đoạn 2, chọn lại giai đoạn 3 rồi lưu', async ({
    page,
  }) => {
    const plant = readPlant('rau-den');
    await page.goto('/my-plants/new?species=rau-den');
    const today = await browserToday(page);
    const date = page.getByLabel('Ngày bắt đầu');
    const select = page.getByLabel('Giai đoạn hiện tại của cây');

    await date.fill(addDays(today, -30));
    await expect(select).toBeVisible();
    await expect(select).toHaveValue('cay-den-lua-dau');
    await expect(select.locator('option:checked')).toHaveText(
      stage('rau-den', 'cay-den-lua-dau').name,
    );
    await expect(select.locator('option')).toHaveText(plant.stages.map((s) => s.name));
    await expect(
      page.getByText(
        'App đề xuất theo ngày bắt đầu. Bạn có thể chọn lại nếu cây đang ở giai đoạn khác.',
      ),
    ).toBeVisible();
    await expectNoHorizontalScroll(page);

    // Đặt lại ngày = hôm nay: ô chọn biến mất, hiện giai đoạn bắt đầu.
    await date.fill(today);
    await expect(select).toHaveCount(0);
    await expect(
      page.getByText(`Bắt đầu từ giai đoạn: ${stage('rau-den', 'gieo-uom').name}`),
    ).toBeVisible();

    await date.fill(addDays(today, -30));
    await select.selectOption({ label: stage('rau-den', 'thu-hoach-hai-tia').name });
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);
    await expect(page.locator('[data-section="progress"] [data-stage-name]')).toHaveText(
      stage('rau-den', 'thu-hoach-hai-tia').name,
    );
    await expect(page.locator('[data-section="progress"] [data-day-count]')).toHaveText(
      'Ngày thứ 31',
    );
  });
});

test.describe('Ảnh đại diện (AC-T5-9b)', () => {
  test('PNG 3000x2000 được thu nhỏ: cạnh dài 1600, thumbnail <= 400; file text đổi đuôi .jpg báo lỗi', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-1024', 'Xử lý ảnh nặng, chỉ cần 1 viewport');
    const problems = collectProblems(page);
    await page.goto('/my-plants/new?species=hung-que');
    await waitForRepositories(page);
    const fileInput = page.getByLabel('Ảnh đại diện (tuỳ chọn)');

    await fileInput.setInputFiles({
      name: 'khong-phai-anh.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from('Đây là văn bản, không phải ảnh.'),
    });
    await expect(page.locator('[data-field="photo"] [data-field-error]')).toHaveText(
      'Không đọc được ảnh này. Hãy chọn ảnh JPEG, PNG hoặc WebP.',
    );

    const png = await makePng(page, 3000, 2000);
    await fileInput.setInputFiles({ name: 'anh.png', mimeType: 'image/png', buffer: png });
    await expect(page.getByRole('img', { name: /^Ảnh của / })).toBeVisible();
    await expect(page.locator('[data-field="photo"] [data-field-error]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);

    const sizes = await page.evaluate(async () => {
      const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
      const [plant] = await repos.plants.list();
      const photo = (await repos.photos.getById(plant!['coverPhotoId'] as string))!;
      const big = await createImageBitmap(photo.blob);
      const thumb = await createImageBitmap(photo.thumbnail);
      return {
        stored: [photo['width'], photo['height']],
        big: [big.width, big.height],
        thumb: [thumb.width, thumb.height],
      };
    });
    expect(sizes.big).toEqual(sizes.stored);
    expect(Math.max(...sizes.big)).toBe(1600);
    expect(sizes.big[0]!).toBeLessThanOrEqual(1600);
    expect(sizes.big[1]!).toBeLessThanOrEqual(1600);
    expect(Math.max(...sizes.thumb)).toBeLessThanOrEqual(400);
    expect(problems).toEqual([]);
  });

  test('chọn file không phải ảnh vẫn lưu được cây không ảnh', async ({ page }) => {
    await page.goto('/my-plants/new?species=ot');
    await waitForRepositories(page);
    await page.getByLabel('Ảnh đại diện (tuỳ chọn)').setInputFiles({
      name: 'ghi-chu.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from('xin chào'),
    });
    await expect(page.locator('[data-field="photo"] [data-field-error]')).toBeVisible();
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);
    const plants = await page.evaluate(() =>
      (window as E2eWindow).__PLANT_CARE_E2E__!.plants.list(),
    );
    expect(plants).toHaveLength(1);
    expect(plants[0]!['coverPhotoId']).toBeNull();
  });
});
