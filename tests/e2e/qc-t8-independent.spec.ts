/* eslint-disable @typescript-eslint/no-explicit-any -- spec QC độc lập, dữ liệu đọc thô */
import { expect, test, type Page } from '@playwright/test';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

// QC độc lập T8 (vòng 1). Đối chiếu trực tiếp docs/pipeline/t8-sao-luu-pwa/01-phan-tich.md.
// Không dùng helper/fixture của develop: tạo dữ liệu qua giao diện, đọc kho bằng IndexedDB thuần, file sao lưu mẫu
// dựng tay theo FR-2. Service worker và cập nhật bản mới: tests/pwa/qc-t8-independent.spec.ts.
const UNCHANGED = ' Dữ liệu hiện có không thay đổi.';
const MSG = {
  unreadable:
    'Không đọc được file. File không phải bản sao lưu hoặc đã bị hỏng, tải thiếu.' + UNCHANGED,
  notBackup: 'Đây không phải file sao lưu của Vườn Nhà.' + UNCHANGED,
  tooNew: 'File được tạo bởi phiên bản mới hơn của app. Hãy cập nhật app rồi thử lại.' + UNCHANGED,
  invalid: 'Dữ liệu trong file không hợp lệ nên không khôi phục được.' + UNCHANGED,
};
const CREATED = 'Đã tạo file sao lưu. Hãy kiểm tra file trong mục Tải xuống và cất ở nơi an toàn.';
const ELSEWHERE = 'Dữ liệu vừa được thay đổi ở tab khác.';
const TABLES = ['plants', 'stageHistory', 'careTasks', 'journal', 'photos', 'settings'] as const;

const h1 = (page: Page) => page.getByRole('heading', { level: 1 });
const dlg = (page: Page) => page.locator('[role="dialog"], [role="alertdialog"]');
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const picker = (page: Page) => page.getByLabel('Chọn file sao lưu');
const note = (page: Page) => page.getByLabel('Ghi chú', { exact: true });
const wipe = (page: Page) => button(page, 'Xoá vĩnh viễn');
const replace = (page: Page) => button(page, 'Thay thế toàn bộ dữ liệu');

function watch(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) problems.push(m.text());
  });
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('dialog', (d) => {
    problems.push(`dialog: ${d.message()}`);
    void d.dismiss();
  });
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.hostname !== 'localhost') problems.push(r.url());
  });
  return problems;
}
async function start(page: Page) {
  await page.goto('/today');
  await button(page, 'Bắt đầu').click();
  await expect(h1(page)).toHaveText('Hôm nay');
}
async function settings(page: Page) {
  await page.goto('/settings');
  await expect(h1(page)).toHaveText('Cài đặt');
}
async function createPlant(page: Page, slug: string, name: string, startDate?: string) {
  await page.goto(`/my-plants/new?species=${slug}`);
  await page.getByLabel('Tên cây').fill(name);
  if (startDate) await page.getByLabel('Ngày bắt đầu').fill(startDate);
  await button(page, 'Lưu').click();
  await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);
  return new URL(page.url()).pathname.split('/').pop()!;
}
async function writeEntry(page: Page, plantId: string, text: string, photos: Buffer[] = []) {
  await page.goto(`/my-plants/${plantId}/journal/new`);
  await note(page).fill(text);
  if (photos.length > 0) {
    await page
      .getByLabel('Chọn ảnh', { exact: true })
      .setInputFiles(
        photos.map((buffer, i) => ({ name: `${i}.png`, mimeType: 'image/png', buffer })),
      );
    await expect(button(page, /^Bỏ ảnh \d$/)).toHaveCount(photos.length);
  }
  await button(page, 'Lưu').click();
  await expect(page).toHaveURL(new RegExp(`/my-plants/${plantId}$`));
}
async function addTask(page: Page, title: string, plant: string) {
  await button(page, 'Thêm việc').click();
  await dlg(page).getByLabel('Tên việc').fill(title);
  const select = dlg(page).locator('select');
  const value = await select.locator('option').filter({ hasText: plant }).getAttribute('value');
  await select.selectOption(value);
  await dlg(page).getByRole('button', { name: 'Lưu' }).click();
  await expect(button(page, new RegExp(`^Xong: ${title}`))).toBeVisible();
}
async function endPlant(page: Page, plantId: string, reason: string) {
  await page.goto(`/my-plants/${plantId}`);
  await page.getByRole('button', { name: 'Kết thúc', exact: true }).click();
  await dlg(page).getByRole('radio', { name: reason }).check();
  await dlg(page).getByRole('button', { name: 'Kết thúc cây' }).click();
  await expect(page).toHaveURL(/tab=lich-su$/);
}
async function picture(page: Page, colour: string, width = 320, height = 240) {
  const base64 = await page.evaluate(
    ([colour, width, height]) => {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      const g = c.getContext('2d')!;
      g.fillStyle = colour;
      g.fillRect(0, 0, width, height);
      g.fillStyle = '#fff';
      g.fillRect(width / 4, height / 4, width / 3, height / 5);
      return c.toDataURL('image/png').split(',')[1]!;
    },
    [colour, width, height] as const,
  );
  return Buffer.from(base64, 'base64');
}
const daysAgo = (page: Page, n: number) =>
  page.evaluate((n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    const pad = (v: number) => String(v).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }, n);

/** Cả kho, đọc bằng IndexedDB thuần. Blob thành MIME, cỡ và SHA-256. */
function store(page: Page): Promise<Record<(typeof TABLES)[number], any[]>> {
  return page.evaluate(
    async (tables) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open('vuon-nha');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => resolve(open.result);
      });
      const tx = db.transaction(tables);
      const all = await Promise.all(
        tables.map(
          (table) =>
            new Promise<any[]>((resolve, reject) => {
              const get = tx.objectStore(table).getAll();
              get.onerror = () => reject(get.error);
              get.onsuccess = () => resolve(get.result);
            }),
        ),
      );
      db.close();
      for (const row of all.flat()) {
        for (const [key, value] of Object.entries(row)) {
          if (!(value instanceof Blob)) continue;
          const hash = await crypto.subtle.digest('SHA-256', await value.arrayBuffer());
          const hex = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0'));
          row[key] = `${value.type} ${value.size} ${hex.join('')}`;
        }
      }
      return Object.fromEntries(tables.map((table, i) => [table, all[i]!])) as any;
    },
    [...TABLES],
  );
}

async function backUp(page: Page) {
  const waiting = page.waitForEvent('download');
  await button(page, 'Sao lưu dữ liệu').click();
  const download = await waiting;
  await expect(page.getByText(CREATED)).toBeVisible();
  return { name: download.suggestedFilename(), text: readFileSync(await download.path(), 'utf8') };
}
const choose = (page: Page, content: string | object, name = 'ban-sao.json') =>
  picker(page).setInputFiles({
    name,
    mimeType: 'application/json',
    buffer: Buffer.from(typeof content === 'string' ? content : JSON.stringify(content)),
  });
async function restore(page: Page, content: string | object) {
  await choose(page, content);
  await replace(page).click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByText(/^Đã khôi phục \d+ cây/)).toBeVisible();
}
async function clearAll(page: Page, word = 'XOÁ') {
  await button(page, 'Xoá toàn bộ dữ liệu').click();
  await page.getByLabel('Gõ XOÁ để xác nhận').fill(word);
  await wipe(page).click();
  await expect(button(page, 'Bắt đầu')).toBeVisible();
}

const T0 = '2026-11-01T02:00:00.000Z';
const base = () => ({ id: randomUUID(), createdAt: T0, updatedAt: T0 });
const PIXEL =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
/** File dựng tay theo FR-2: 1 cây, 1 dòng lịch sử, 1 việc, 1 mục nhật ký, 1 ảnh. */
function handmade(name = 'Cây trong file'): any {
  const plant = {
    ...base(),
    speciesSlug: 'ot',
    name,
    startDate: '2026-11-01',
    plantingMethod: 'gieo-hat',
    location: null,
    coverPhotoId: null,
    currentStageKey: JSON.parse(readFileSync('src/content/data/plants/ot.json', 'utf8')).stages[0]
      .key,
    stageEnteredOn: '2026-11-01',
    status: 'active',
    endReason: null,
    endedOn: null,
  };
  const image = { type: 'image/png', base64: PIXEL };
  const photo = {
    ...base(),
    blob: image,
    thumbnail: image,
    mimeType: 'image/png',
    width: 1,
    height: 1,
    sizeBytes: 140,
  };
  return {
    app: 'vuon-nha',
    schemaVersion: 2,
    exportedAt: '2026-11-20T02:30:00.000Z',
    data: {
      plants: [plant],
      stageHistory: [
        {
          ...base(),
          plantId: plant.id,
          stageKey: plant.currentStageKey,
          enteredOn: '2026-11-01',
          exitedOn: null,
        },
      ],
      careTasks: [
        {
          ...base(),
          plantId: plant.id,
          templateId: null,
          stageKey: null,
          type: 'other',
          title: 'Việc trong file',
          dueDate: '2026-11-02',
          status: 'pending',
          completedAt: null,
          origin: 'user',
          occurrenceDate: null,
          autoSkipped: false,
        },
      ],
      journal: [
        {
          ...base(),
          plantId: plant.id,
          date: '2026-11-03',
          note: 'Ghi chú trong file',
          heightCm: null,
          photoIds: [photo.id],
          stageKey: null,
        },
      ],
      photos: [photo],
      settings: null,
    },
  };
}
const changed = (edit: (file: any) => void) => {
  const file = handmade();
  edit(file);
  return file as object;
};

test('sao lưu, xoá, khôi phục qua giao diện: 6 bảng và byte ảnh giống hệt, file đúng cấu trúc', async ({
  page,
}) => {
  const problems = watch(page);
  await start(page);
  const longAgo = await daysAgo(page, 12);
  const growing = await createPlant(page, 'ot', 'Ớt 🌶️ "ban công" \\ é', longAgo);
  const harvested = await createPlant(page, 'rau-den', 'Dền đã hái', longAgo);
  const dead = await createPlant(page, 'hung-que', 'Quế đã chết', longAgo);
  const NOTE = 'Dòng một\nDòng hai: ằẵặ e\u0301 👨‍🌾\u2028hết';
  await writeEntry(page, growing, NOTE, [
    await picture(page, '#dc2626', 1700, 900),
    await picture(page, '#16a34a'),
  ]);
  await writeEntry(page, dead, 'Của cây đã chết', [await picture(page, '#2563eb')]);
  // Đủ 4 trạng thái việc: xong, bỏ qua, huỷ (do kết thúc cây), còn chờ.
  await page.goto('/today');
  await addTask(page, 'Việc xong', 'Ớt');
  await addTask(page, 'Việc bỏ', 'Ớt');
  await addTask(page, 'Việc chờ', 'Ớt');
  await addTask(page, 'Việc của cây chết', 'Quế');
  await button(page, /^Xong: Việc xong/).click();
  await expect(button(page, /^Xong: Việc xong/)).toHaveCount(0);
  await button(page, /^Bỏ qua: Việc bỏ/).click();
  await expect(button(page, /^Bỏ qua: Việc bỏ/)).toHaveCount(0);
  await endPlant(page, harvested, 'Đã thu hoạch');
  await endPlant(page, dead, 'Cây chết');
  await page.goto('/today');
  await expect(page.locator('main').getByRole('listitem').first()).toBeVisible();
  await settings(page);
  await expect(page.getByText('Chưa sao lưu lần nào.')).toBeVisible();

  const before = await store(page);
  expect(before.plants.map((p) => p.status).sort()).toEqual(['active', 'dead', 'harvested']);
  expect([...new Set(before.careTasks.map((t) => t.status))].sort()).toEqual([
    'cancelled',
    'done',
    'pending',
    'skipped',
  ]);
  expect(before.photos).toHaveLength(3);

  const { name, text } = await backUp(page);
  expect(name).toBe(`plant-care-backup-${await daysAgo(page, 0)}.json`);
  expect(text).toMatch(/^[\x20-\x7e]*$/);
  const file = JSON.parse(text);
  expect(Object.keys(file).sort()).toEqual(['app', 'data', 'exportedAt', 'schemaVersion']);
  expect([file.app, file.schemaVersion]).toEqual(['vuon-nha', 2]);
  expect(Object.keys(file.data).sort()).toEqual([...TABLES].sort());
  for (const table of ['plants', 'stageHistory', 'careTasks', 'journal'] as const) {
    expect(file.data[table], table).toEqual(before[table]);
  }
  const image = ({ type, base64 }: { type: string; base64: string }) => {
    const bytes = Buffer.from(base64, 'base64');
    return `${type} ${bytes.length} ${createHash('sha256').update(bytes).digest('hex')}`;
  };
  expect(
    file.data.photos.map((p: any) => ({
      ...p,
      blob: image(p.blob),
      thumbnail: image(p.thumbnail),
    })),
  ).toEqual(before.photos);
  expect(file.data.settings.lastBackupAt).toBe(file.exportedAt);
  expect((await store(page)).settings[0].lastBackupAt).toBe(file.exportedAt);
  await expect(page.getByText('Chưa sao lưu lần nào.')).toHaveCount(0);

  await clearAll(page);
  for (const [table, rows] of Object.entries(await store(page))) expect(rows, table).toEqual([]);
  await button(page, 'Bắt đầu').click();
  await expect(h1(page)).toHaveText('Hôm nay');
  await settings(page);
  await restore(page, text);
  await expect(page.getByText('Đã khôi phục 3 cây, 2 mục nhật ký, 3 ảnh.')).toBeVisible();
  await page.reload();
  await expect(page.locator('main').getByRole('listitem').first()).toBeVisible();

  const { settings: after, ...tables } = await store(page);
  const { settings: old, ...tablesBefore } = before;
  expect(tables).toEqual(tablesBefore);
  expect(after).toHaveLength(1);
  expect(after[0]).toMatchObject({
    welcomeSeenAt: old[0].welcomeSeenAt,
    lastBackupAt: file.exportedAt,
  });

  // Ảnh khôi phục hiện được thật, ghi chú nguyên văn.
  await page.goto(`/my-plants/${growing}`);
  const thumbs = page.getByRole('button', { name: /^Ảnh nhật ký ngày/ }).locator('img');
  await expect(thumbs).toHaveCount(2);
  for (const thumb of await thumbs.all()) {
    await thumb.scrollIntoViewIfNeeded();
    await expect
      .poll(() => thumb.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThan(0);
  }
  await expect(page.getByText('Dòng hai: ằẵặ')).toBeVisible();
  expect(problems).toEqual([]);
});

test('file hỏng: đúng thông báo, kho không đổi, chọn file tốt ngay sau đó thì được', async ({
  page,
}) => {
  const problems = watch(page);
  await start(page);
  const plantId = await createPlant(page, 'ot', 'Cây đang có');
  await writeEntry(page, plantId, 'Mục đang có', [await picture(page, '#7c3aed')]);
  await settings(page);
  const before = await store(page);
  const good = JSON.stringify(handmade());

  const cases: [string, string | object, string][] = [
    ['rỗng', '', MSG.unreadable],
    ['không phải JSON', 'day la van ban', MSG.unreadable],
    ['cắt cụt giữa ảnh', good.slice(0, good.indexOf(PIXEL) + 40), MSG.unreadable],
    ['null', 'null', MSG.notBackup],
    ['mảng', '[]', MSG.notBackup],
    ['app khác', changed((f) => (f.app = 'app-khac')), MSG.notBackup],
    ['thiếu data', changed((f) => delete f.data), MSG.notBackup],
    ['phiên bản mới hơn', changed((f) => (f.schemaVersion = 3)), MSG.tooNew],
    ['schemaVersion 0', changed((f) => (f.schemaVersion = 0)), MSG.invalid],
    ['schemaVersion chuỗi', changed((f) => (f.schemaVersion = '2')), MSG.invalid],
    ['thiếu bảng', changed((f) => delete f.data.careTasks), MSG.invalid],
    ['bảng lạ', changed((f) => (f.data.khac = [])), MSG.invalid],
    ['sai kiểu', changed((f) => (f.data.plants[0].name = 5)), MSG.invalid],
    ['id trùng', changed((f) => f.data.plants.push(f.data.plants[0])), MSG.invalid],
    ['cây không có', changed((f) => (f.data.careTasks[0].plantId = randomUUID())), MSG.invalid],
    [
      'updatedAt trước createdAt',
      changed((f) => (f.data.journal[0].updatedAt = '2026-10-01T00:00:00.000Z')),
      MSG.invalid,
    ],
    ['ảnh SVG', changed((f) => (f.data.photos[0].blob.type = 'image/svg+xml')), MSG.invalid],
    ['base64 hỏng', changed((f) => (f.data.photos[0].blob.base64 = 'abc$')), MSG.invalid],
    [
      '__proto__ trong bản ghi',
      good.replace('"speciesSlug"', '"__proto__":{"polluted":1},"speciesSlug"'),
      MSG.invalid,
    ],
  ];
  for (const [label, content, message] of cases) {
    await choose(page, content);
    await expect(page.getByRole('alert'), label).toHaveText(message);
    await expect(dlg(page), label).toHaveCount(0);
  }
  expect(await page.evaluate(() => 'polluted' in {})).toBe(false);
  expect(await store(page)).toEqual(before);

  // Tóm tắt, Huỷ và Esc không đổi gì.
  await choose(page, good, '<img src=x onerror=alert(1)>.json');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(dlg(page)).toContainText('<img src=x onerror=alert(1)>.json');
  await expect(dlg(page)).toContainText('20/11/2026');
  for (const row of [/^Cây\s*1\s*1$/, /^Mục nhật ký\s*1\s*1$/, /^Ảnh\s*1\s*1$/]) {
    await expect(dlg(page).getByRole('row').filter({ hasText: row })).toHaveCount(1);
  }
  await expect(dlg(page)).toContainText(
    'Toàn bộ dữ liệu hiện có trên máy này sẽ bị thay bằng dữ liệu trong file. Không hoàn tác được.',
  );
  await button(page, 'Huỷ').click();
  await choose(page, good);
  await expect(dlg(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dlg(page)).toHaveCount(0);
  expect(await store(page)).toEqual(before);

  await restore(page, good);
  await expect(page.getByText('Việc trong file')).toBeVisible();
  const after = await store(page);
  expect(after.plants.map((p) => p.name)).toEqual(['Cây trong file']);
  expect(after.settings[0]).toMatchObject({
    welcomeSeenAt: before.settings[0].welcomeSeenAt,
    lastBackupAt: '2026-11-20T02:30:00.000Z',
  });
  expect(problems).toEqual([]);
});

test('file schema 1 và file thiếu ảnh vẫn khôi phục được', async ({ page }) => {
  const problems = watch(page);
  await start(page);
  await settings(page);
  await choose(
    page,
    changed((f) => {
      f.schemaVersion = 1;
      delete f.data.careTasks[0].occurrenceDate;
      delete f.data.careTasks[0].autoSkipped;
      f.data.photos = [];
    }),
  );
  await expect(dlg(page)).toContainText('Thiếu 1 ảnh');
  await replace(page).click();
  await expect(page.getByText('Đã khôi phục 1 cây, 1 mục nhật ký, 0 ảnh.')).toBeVisible();
  const { careTasks, plants } = await store(page);
  expect(careTasks.find((t) => t.title === 'Việc trong file')).toMatchObject({
    occurrenceDate: null,
    autoSkipped: false,
  });
  await page.goto(`/my-plants/${plants[0].id}`);
  await expect(page.getByText('Ghi chú trong file')).toBeVisible();
  expect(problems).toEqual([]);
});

test('xoá toàn bộ: phải qua 2 bước, gõ sai không xoá được, xong thì như lần đầu', async ({
  page,
}) => {
  const problems = watch(page);
  await start(page);
  await createPlant(page, 'ot', 'Cây sẽ xoá');
  await settings(page);
  const before = await store(page);
  await button(page, 'Xoá toàn bộ dữ liệu').click();
  await expect(dlg(page)).toContainText('1 cây, 0 mục nhật ký, 0 ảnh');
  const confirm = page.getByLabel('Gõ XOÁ để xác nhận');
  await expect(wipe(page)).toBeDisabled();
  for (const wrong of ['X', 'XOÁ HẾT', 'xoà', 'X O A']) {
    await confirm.fill(wrong);
    await expect(wipe(page), wrong).toBeDisabled();
    await confirm.press('Enter');
  }
  for (const right of ['XOÁ', 'XÓA', ' xoá ', 'xoa', 'XOÁ'.normalize('NFD')]) {
    await confirm.fill(right);
    await expect(wipe(page), right).toBeEnabled();
  }
  await button(page, 'Huỷ').click();
  await expect(dlg(page)).toHaveCount(0);
  expect(await store(page)).toEqual(before);

  await clearAll(page, 'xóa');
  await expect(page).toHaveURL(/\/today$/);
  await page.reload();
  await expect(button(page, 'Bắt đầu')).toBeVisible();
  for (const [table, rows] of Object.entries(await store(page))) expect(rows, table).toEqual([]);
  await button(page, 'Bắt đầu').click();
  await expect(page.getByText('Bạn chưa có cây nào đang trồng.')).toBeVisible();
  expect(problems).toEqual([]);
});

test('nhắc sao lưu: 14 ngày chưa, 15 ngày có; "Để sau" ẩn 6 ngày, ngày thứ 7 hiện lại', async ({
  page,
}) => {
  const problems = watch(page);
  const reminder = page.getByRole('link', { name: 'Sao lưu ngay' });
  const at = async (date: string) => {
    await page.clock.setFixedTime(new Date(`${date}T08:00:00`));
    await page.goto('/today');
    // Danh sách việc hiện nghĩa là trang đã đọc xong kho.
    await expect(page.locator('main').getByRole('listitem').first()).toBeVisible();
    await page.waitForTimeout(250);
  };
  await page.clock.setFixedTime(new Date('2026-12-10T08:00:00'));
  await start(page);
  await expect(reminder).toHaveCount(0);
  const plantId = await createPlant(page, 'ot', 'Cây nhắc', '2026-12-01');
  await at('2026-12-10');
  await expect(page.getByText('Bạn chưa sao lưu dữ liệu lần nào.')).toBeVisible();
  await reminder.click();
  await expect(h1(page)).toHaveText('Cài đặt');
  await backUp(page);
  await expect(page.locator('main')).toContainText('10/12/2026 08:00');

  await at('2026-12-24');
  await expect(reminder).toHaveCount(0);
  await at('2026-12-25');
  await expect(page.getByText('Lần sao lưu gần nhất đã 15 ngày trước.')).toBeVisible();
  await button(page, /^Để sau/).click();
  await expect(reminder).toHaveCount(0);
  await expect(h1(page)).toBeFocused();
  await at('2026-12-31');
  await expect(reminder).toHaveCount(0);
  await at('2027-01-01');
  await expect(page.getByText('Lần sao lưu gần nhất đã 22 ngày trước.')).toBeVisible();

  // Chỉ còn cây đã kết thúc vẫn nhắc (Q14).
  await endPlant(page, plantId, 'Cây chết');
  await page.goto('/today');
  await expect(reminder).toBeVisible();
  expect(problems).toEqual([]);
});

test('nhiều tab: tab đang gõ nhật ký tự dựng lại khi tab khác khôi phục rồi xoá, không tải lại trang', async ({
  page,
  context,
}) => {
  const problems = watch(page);
  await start(page);
  const plantId = await createPlant(page, 'ot', 'Cây cũ');
  await settings(page);
  const typing = await context.newPage();
  const list = await context.newPage();
  const tabProblems = [watch(typing), watch(list)];
  await typing.goto(`/my-plants/${plantId}/journal/new`);
  await note(typing).fill('Chữ gõ dở');
  await list.goto('/my-plants');
  await expect(list.getByText('Cây cũ')).toBeVisible();
  let loads = 0;
  for (const tab of [typing, list]) tab.on('load', () => (loads += 1));

  await restore(page, handmade('Cây từ file'));
  for (const tab of [typing, list]) await expect(tab.getByText(ELSEWHERE)).toBeVisible();
  await expect(note(typing)).toHaveCount(0);
  await expect(list.getByText('Cây từ file')).toBeVisible();
  await expect(list.getByText('Cây cũ')).toHaveCount(0);
  await page.waitForTimeout(500);
  const { plants, journal } = await store(page);
  expect(plants.map((p) => p.name)).toEqual(['Cây từ file']);
  expect(journal.map((j) => j.note)).toEqual(['Ghi chú trong file']);

  await settings(page);
  await clearAll(page);
  for (const tab of [typing, list]) await expect(button(tab, 'Bắt đầu')).toBeVisible();
  await page.waitForTimeout(500);
  for (const [table, rows] of Object.entries(await store(page))) expect(rows, table).toEqual([]);
  expect(loads).toBe(0);
  expect([...problems, ...tabProblems.flat()]).toEqual([]);
});

test('Cài đặt, hộp thoại và nhắc sao lưu: không tràn ngang, vùng chạm đủ 44 px, đủ 3 thông tin lưu trữ', async ({
  page,
}) => {
  const fits = async (where: string) => {
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over, where).toBeLessThanOrEqual(0);
    const small = await page.evaluate(() => {
      const root =
        document.querySelector('[role="alertdialog"]') ?? document.querySelector('main')!;
      return [...root.querySelectorAll<HTMLElement>('button, a, input')]
        .map((e) => ({ text: e.textContent || e.id, box: e.getBoundingClientRect() }))
        .filter(({ box }) => box.width > 0 && (box.height < 43.5 || box.width < 43.5))
        .map(({ text }) => text);
    });
    expect(small, where).toEqual([]);
  };
  await start(page);
  await createPlant(page, 'ot', 'Cây đo cỡ');
  await page.goto('/today');
  await expect(page.getByRole('link', { name: 'Sao lưu ngay' })).toBeVisible();
  await fits('Hôm nay');
  await settings(page);
  await expect(page.locator('main')).toContainText(
    /Khoảng [\d.,]+ MB \(gồm cả phần lưu để mở app khi mất mạng\)/,
  );
  await expect(page.locator('main')).toContainText(/Trình duyệt (sẽ không|có thể) tự xoá/);
  await backUp(page);
  await expect(page.getByRole('link', { name: 'Tải lại file' })).toBeVisible();
  await fits('Cài đặt');
  await choose(page, handmade(), `${'ten-file-rat-dai-'.repeat(12)}.json`);
  await expect(dlg(page)).toBeVisible();
  await fits('Hộp thoại khôi phục');
  await button(page, 'Huỷ').click();
  await button(page, 'Xoá toàn bộ dữ liệu').click();
  await fits('Hộp thoại xoá');
});
