import { expect, test, type Page } from './fixtures';
import {
  browserToday,
  createPhotoViaHook,
  createPlantViaHook,
  seedSampleData,
  waitForRepositories,
  type E2eWindow,
} from './data-helpers';
import { collectProblems } from './helpers';
import {
  addDays,
  cards,
  createViaForm,
  dialog,
  expectNoHorizontalScroll,
  expectTouchTarget,
  h1,
  makePng,
  readPlant,
  stage,
  vnDate,
} from './t5-helpers';

// Chuyển giai đoạn (AC-T5-6d), kết thúc/xoá (AC-T5-7b/7c), sửa (AC-T5-8), XSS (AC-T5-12), luồng đầy đủ (AC-T5-13).

const stageName = (page: Page) => page.locator('[data-section="progress"] [data-stage-name]');
const isMobile = () => test.info().project.name === 'mobile-360';

async function plantState(page: Page, id: string) {
  return page.evaluate(async (id) => {
    const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
    return {
      plant: await repos.plants.getById(id),
      history: await repos.stageHistory.listByPlant(id),
      tasks: await repos.careTasks.listByPlant(id),
    };
  }, id);
}

test.describe('Chuyển giai đoạn (AC-T5-6d)', () => {
  test('ot mới tạo: hộp thoại, Huỷ, Esc trả focus, Chuyển cập nhật ngay và sau khi tải lại', async ({
    page,
  }) => {
    const problems = collectProblems(page);
    const id = await createViaForm(page, 'ot');
    const today = await browserToday(page);
    const s1 = stage('ot', 'gieo-uom');
    const s2 = stage('ot', 'trong-hoi-xanh');
    const button = page.getByRole('button', { name: 'Chuyển giai đoạn' });

    await button.click();
    await expect(dialog(page)).toHaveAttribute('aria-modal', 'true');
    await expect(dialog(page).getByRole('heading')).toHaveText(`Chuyển sang giai đoạn ${s2.name}?`);
    await expect(dialog(page).locator('[data-completion-signs] li')).toHaveText(s1.completionSigns);
    await expectNoHorizontalScroll(page);
    if (isMobile()) {
      await expectTouchTarget(dialog(page).getByRole('button', { name: 'Chuyển' }), 'nút Chuyển');
      await expectTouchTarget(button, 'nút Chuyển giai đoạn');
      await expectTouchTarget(page.getByRole('button', { name: 'Xoá' }), 'nút Xoá');
    }
    const before = await plantState(page, id);
    await dialog(page).getByRole('button', { name: 'Huỷ' }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(stageName(page)).toHaveText(s1.name);
    expect(await plantState(page, id)).toEqual(before);

    await button.click();
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await expect(button).toBeFocused();

    await button.click();
    await dialog(page).getByRole('button', { name: 'Chuyển' }).click();
    await expect(dialog(page)).toHaveCount(0);
    for (const action of ['now', 'reload'] as const) {
      if (action === 'reload') await page.reload();
      await expect(stageName(page)).toHaveText(s2.name);
      await expect(page.getByText('Giai đoạn 2/4')).toBeVisible();
      await expect(page.locator('[data-expected]')).toHaveText(
        `Dự kiến chuyển giai đoạn: từ ${vnDate(addDays(today, 5))} đến ${vnDate(addDays(today, 7))}`,
      );
    }
    const after = await plantState(page, id);
    expect(after.plant).toMatchObject({ currentStageKey: s2.key, stageEnteredOn: today });
    expect(after.history.map((h) => [h['stageKey'], h['exitedOn']])).toEqual([
      [s1.key, today],
      [s2.key, null],
    ]);
    expect(problems).toEqual([]);
  });
});

test.describe('Kết thúc và xoá (AC-T5-7)', () => {
  test('AC-T5-7b: kết thúc "Đã thu hoạch" -> sang tab Lịch sử, chi tiết chỉ còn Xoá + nguồn, không sửa được', async ({
    page,
  }) => {
    const id = await createViaForm(page, 'hung-que', { name: 'Húng để kết thúc' });
    await page.getByRole('button', { name: 'Kết thúc' }).click();
    await expect(dialog(page)).toContainText(
      'Cây sẽ chuyển sang tab Lịch sử và không thể tiếp tục theo dõi.',
    );
    await expectNoHorizontalScroll(page);
    // Bắt buộc chọn lý do.
    await dialog(page).getByRole('button', { name: 'Kết thúc cây' }).click();
    await expect(dialog(page)).toContainText('Vui lòng chọn lý do kết thúc.');
    if (isMobile()) {
      await expectTouchTarget(dialog(page).locator('label').first(), 'lựa chọn lý do');
    }
    await dialog(page).getByRole('radio', { name: 'Đã thu hoạch' }).check();
    await dialog(page).getByRole('button', { name: 'Kết thúc cây' }).click();
    await expect(page).toHaveURL(/\/my-plants\?tab=lich-su$/);
    await expect(cards(page)).toHaveCount(1);
    await expect(cards(page).first()).toContainText('Húng để kết thúc');
    await expect(cards(page).first().locator('[data-status-label]')).toHaveText('Đã thu hoạch');
    await page.getByRole('tab', { name: 'Đang trồng' }).click();
    await expect(cards(page)).toHaveCount(0);

    await page.goto(`/my-plants/${id}`);
    await expect(page.locator('[data-status-label]')).toHaveText('Đã thu hoạch');
    await expect(page.getByRole('button', { name: 'Xoá' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Xem nguồn tham khảo' })).toBeVisible();
    for (const name of ['Chuyển giai đoạn', 'Ghi nhật ký', 'Kết thúc']) {
      await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);
    }
    await expect(page.getByRole('link', { name: 'Sửa', exact: true })).toHaveCount(0);
    await expect(page.getByRole('progressbar')).toHaveCount(0);
    await expect(page.getByText(/Ngày thứ/)).toHaveCount(0);
    await expectNoHorizontalScroll(page);

    await page.goto(`/my-plants/${id}/edit`);
    await expect(page.getByText('Cây đã kết thúc, không sửa được.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Về trang chi tiết cây' })).toHaveAttribute(
      'href',
      `/my-plants/${id}`,
    );
  });

  test('AC-T5-7c: xoá cây seed (R8): Huỷ giữ nguyên, Xoá vĩnh viễn xoá hết dữ liệu con và ảnh; URL cũ là 404', async ({
    page,
  }) => {
    await page.goto('/my-plants');
    await waitForRepositories(page);
    const seeded = await seedSampleData(page);
    const otherPhoto = await createPhotoViaHook(page);
    const other = await createPlantViaHook(page, { name: 'Cây còn lại', coverPhotoId: otherPhoto });
    const before = await plantState(page, seeded.plantId);
    const oldUrl = `/my-plants/${seeded.plantId}`;

    await page.goto(oldUrl);
    await page.getByRole('button', { name: 'Xoá' }).click();
    await expect(page.getByRole('alertdialog')).toHaveAttribute('aria-modal', 'true');
    await expect(dialog(page).getByRole('heading')).toHaveText('Xoá vĩnh viễn Rau muống ban công?');
    await dialog(page).getByRole('button', { name: 'Huỷ' }).click();
    expect(await plantState(page, seeded.plantId)).toEqual(before);

    await page.getByRole('button', { name: 'Xoá' }).click();
    if (isMobile()) {
      await expectTouchTarget(
        dialog(page).getByRole('button', { name: 'Xoá vĩnh viễn' }),
        'Xoá vĩnh viễn',
      );
    }
    await dialog(page).getByRole('button', { name: 'Xoá vĩnh viễn' }).click();
    await expect(page).toHaveURL(/\/my-plants$/);
    await expect(page.getByText('Đã xoá cây Rau muống ban công.')).toBeVisible();

    const after = await page.evaluate(
      async ({ plantId, photoIds, otherPhoto, other }) => {
        const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
        return {
          plant: await repos.plants.getById(plantId),
          history: await repos.stageHistory.listByPlant(plantId),
          tasks: await repos.careTasks.listByPlant(plantId),
          journal: await repos.journal.listByPlant(plantId),
          photos: await repos.photos.getMany(photoIds),
          other: await repos.plants.getById(other),
          otherPhoto: (await repos.photos.getMany([otherPhoto])).length,
        };
      },
      { ...seeded, otherPhoto, other },
    );
    expect(after).toMatchObject({
      plant: null,
      history: [],
      tasks: [],
      journal: [],
      photos: [],
      otherPhoto: 1,
    });
    expect(after.other).not.toBeNull();

    await page.goto(oldUrl);
    await expect(h1(page)).toHaveText('Không tìm thấy trang');
    await page.reload();
    await expect(h1(page)).toHaveText('Không tìm thấy trang');
    await page.goto('/my-plants');
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${oldUrl}$`));
    await expect(h1(page)).toHaveText('Không tìm thấy trang');
  });
});

test.describe('Sửa cây (AC-T5-8)', () => {
  test('AC-T5-8a/8b/8c: sửa tên, vị trí, thêm/bỏ ảnh; lỗi tại trường; dữ liệu khác không đổi', async ({
    page,
  }) => {
    const id = await createViaForm(page, 'rau-den', { name: 'Tên cũ' });
    await page.evaluate(async (id) => {
      const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
      await repos.careTasks.createMany([
        {
          plantId: id,
          templateId: null,
          stageKey: 'gieo-uom',
          type: 'other',
          title: 'Việc A',
          dueDate: '2030-01-01',
          status: 'pending',
          completedAt: null,
          origin: 'user',
        },
      ]);
    }, id);
    const before = await plantState(page, id);

    await page.getByRole('link', { name: 'Sửa', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/my-plants/${id}/edit$`));
    await expect(h1(page)).toHaveText('Sửa cây');
    const name = page.getByLabel('Tên cây');
    const location = page.getByLabel('Vị trí (tuỳ chọn)');
    await expect(name).toHaveValue('Tên cũ');
    await expect(location).toHaveValue('');

    for (const bad of ['', 'x'.repeat(51)]) {
      await name.fill(bad);
      await page.getByRole('button', { name: 'Lưu' }).click();
      await expect(name).toHaveAttribute('aria-invalid', 'true');
      await expect(page.locator('[data-field="name"] [data-field-error]')).toHaveText(
        'Tên cây cần từ 1 đến 50 ký tự.',
      );
      await expect(page).toHaveURL(/\/edit$/);
    }
    expect((await plantState(page, id)).plant!['name']).toBe('Tên cũ');
    await expectNoHorizontalScroll(page);

    await name.fill('Tên mới');
    await location.fill('Cửa sổ phòng khách');
    await page.getByLabel('Ảnh đại diện (tuỳ chọn)').setInputFiles({
      name: 'a.png',
      mimeType: 'image/png',
      buffer: await makePng(page, 300, 200),
    });
    await expect(page.getByRole('img', { name: /^Ảnh của / })).toBeVisible();
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page).toHaveURL(new RegExp(`/my-plants/${id}$`));
    await expect(h1(page)).toHaveText('Tên mới');
    await expect(page.locator('[data-location]')).toHaveText('Vị trí: Cửa sổ phòng khách');
    await expect(page.getByRole('img', { name: 'Ảnh của Tên mới' })).toBeVisible();

    const mid = await plantState(page, id);
    const photoId = mid.plant!['coverPhotoId'] as string;
    expect(photoId).toBeTruthy();
    expect(mid.tasks).toEqual(before.tasks);
    expect(mid.history).toEqual(before.history);
    for (const key of [
      'startDate',
      'plantingMethod',
      'currentStageKey',
      'stageEnteredOn',
      'status',
    ]) {
      expect(mid.plant![key]).toEqual(before.plant![key]);
    }

    await page.goto('/my-plants');
    await expect(cards(page).first()).toContainText('Tên mới');
    await expect(cards(page).first().getByRole('img', { name: 'Ảnh của Tên mới' })).toBeVisible();

    // Huỷ không đổi gì; bỏ ảnh thì ảnh cũ bị xoá khỏi storage.
    await page.goto(`/my-plants/${id}/edit`);
    await name.fill('Không lưu');
    await page.getByRole('link', { name: 'Huỷ' }).click();
    await expect(h1(page)).toHaveText('Tên mới');
    await page.goto(`/my-plants/${id}/edit`);
    await page.getByRole('button', { name: 'Bỏ ảnh' }).click();
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(h1(page)).toHaveText('Tên mới');
    const end = await plantState(page, id);
    expect(end.plant!['coverPhotoId']).toBeNull();
    expect(end.tasks).toEqual(before.tasks);
    expect(end.history).toEqual(before.history);
    const gone = await page.evaluate(
      (pid) => (window as E2eWindow).__PLANT_CARE_E2E__!.photos.getById(pid),
      photoId,
    );
    expect(gone).toBeNull();
  });
});

test.describe('An toàn hiển thị và luồng đầy đủ (AC-T5-12, AC-T5-13)', () => {
  test('AC-T5-12: tên/vị trí chứa HTML hiển thị nguyên văn, không thực thi', async ({ page }) => {
    const dialogs: string[] = [];
    page.on('dialog', (d) => {
      dialogs.push(d.message());
      void d.dismiss();
    });
    const evilName = '<img src=x onerror=alert(1)>';
    const evilLocation = '<script>alert(2)</script>';
    await page.goto('/my-plants');
    await waitForRepositories(page);
    const id = await createPlantViaHook(page, { name: evilName, location: evilLocation });
    await page.reload();
    await expect(cards(page).first().locator('[data-plant-name]')).toHaveText(evilName);
    await page.goto(`/my-plants/${id}`);
    await expect(h1(page)).toHaveText(evilName);
    await expect(page.locator('[data-location]')).toHaveText(`Vị trí: ${evilLocation}`);
    await page.getByRole('button', { name: 'Xoá' }).click();
    await expect(dialog(page).getByRole('heading')).toHaveText(`Xoá vĩnh viễn ${evilName}?`);
    await expect(page.locator('main img[src="x"]')).toHaveCount(0);
    await page.waitForTimeout(200);
    expect(dialogs).toEqual([]);
  });

  test('AC-T5-13: tạo -> xem -> chuyển giai đoạn -> sửa -> kết thúc -> xoá: console sạch, không request ra ngoài', async ({
    page,
    baseURL,
  }) => {
    const problems = collectProblems(page);
    const external: string[] = [];
    page.on('request', (req) => {
      const url = new URL(req.url());
      if (url.origin !== new URL(baseURL!).origin && !['data:', 'blob:'].includes(url.protocol)) {
        external.push(req.url());
      }
    });
    const id = await createViaForm(page, 'rau-den');
    await page.getByRole('button', { name: 'Chuyển giai đoạn' }).click();
    await dialog(page).getByRole('button', { name: 'Chuyển' }).click();
    await expect(page.locator('[data-section="progress"] [data-stage-name]')).toHaveText(
      readPlant('rau-den').stages[1]!.name,
    );
    await page.getByRole('link', { name: 'Sửa', exact: true }).click();
    await page.getByLabel('Vị trí (tuỳ chọn)').fill('Sân thượng');
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.locator('[data-location]')).toHaveText('Vị trí: Sân thượng');
    await page.getByRole('button', { name: 'Kết thúc' }).click();
    await dialog(page).getByRole('radio', { name: 'Khác' }).check();
    await dialog(page).getByLabel('Ghi chú (tuỳ chọn)').fill('  Chuyển nhà  ');
    await dialog(page).getByRole('button', { name: 'Kết thúc cây' }).click();
    await expect(page).toHaveURL(/tab=lich-su$/);
    await page.goto(`/my-plants/${id}`);
    await expect(page.locator('[data-end-reason]')).toHaveText('Lý do: Chuyển nhà');
    await page.getByRole('button', { name: 'Xoá' }).click();
    await dialog(page).getByRole('button', { name: 'Xoá vĩnh viễn' }).click();
    await expect(page).toHaveURL(/\/my-plants$/);
    await page.waitForLoadState('networkidle');
    expect(problems).toEqual([]);
    expect(external).toEqual([]);
  });
});
