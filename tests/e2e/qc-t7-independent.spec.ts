/* eslint-disable @typescript-eslint/no-explicit-any -- spec QC độc lập, dữ liệu đọc thô */
import { expect, test, type Page } from '@playwright/test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// QC độc lập T7 (vòng 1). Đối chiếu trực tiếp docs/pipeline/t7-nhat-ky-va-anh/01-phan-tich.md.
// Không dùng helper/fixture của develop: qua màn chào mừng bằng nút thật, tạo cây qua form, đọc kho dữ liệu bằng
// IndexedDB thuần. AC-T7-5b (điện thoại thật) không kiểm được ở đây.
const OT = JSON.parse(
  readFileSync(join(process.cwd(), 'src/content/data/plants/ot.json'), 'utf8'),
) as { stages: { key: string; name: string }[] };
const STAGE = OT.stages.map((s) => s.name);

const REQUIRED = 'Hãy viết ghi chú hoặc thêm ít nhất một ảnh.';
const UNREADABLE = 'Không đọc được ảnh này. Hãy chọn ảnh JPEG, PNG hoặc WebP.';
const TOO_LARGE = 'Ảnh quá lớn (tối đa 10MB).';
const ENDED = 'Cây đã kết thúc, nhật ký chỉ xem được.';
const GONE = 'Mục nhật ký hoặc cây không còn nữa.';
const FULL_STORAGE =
  'Bộ nhớ trình duyệt đã đầy nên chưa lưu được nhật ký. Hãy bỏ bớt ảnh ở mục này, hoặc xoá ảnh hay cây cũ rồi thử lại. App chưa có chức năng sao lưu, nên hãy giữ ảnh gốc trên máy trước khi xoá.';

const vn = (date: string) => date.split('-').reverse().join('/');
function shift(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d) + n * 86_400_000).toISOString().slice(0, 10);
}
const browserToday = (page: Page) =>
  page.evaluate(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  });

const h1 = (page: Page) => page.getByRole('heading', { level: 1 });
const dlg = (page: Page) => page.locator('[role="dialog"], [role="alertdialog"]');
const field = {
  date: (page: Page) => page.getByLabel('Ngày', { exact: true }),
  note: (page: Page) => page.getByLabel('Ghi chú', { exact: true }),
  height: (page: Page) => page.getByLabel('Chiều cao (cm) (tuỳ chọn)', { exact: true }),
  camera: (page: Page) => page.getByLabel('Chụp ảnh', { exact: true }),
  library: (page: Page) => page.getByLabel('Chọn ảnh', { exact: true }),
};
const save = (page: Page) => page.getByRole('button', { name: 'Lưu', exact: true });
const removers = (page: Page) => page.getByRole('button', { name: /^Bỏ ảnh \d$/ });
const timeline = (page: Page) =>
  page
    .locator('main section')
    .filter({ has: page.getByRole('heading', { level: 2, name: 'Nhật ký', exact: true }) })
    .last();
const items = (page: Page) => timeline(page).locator('ul').first().locator('> li');
const thumbs = (page: Page) =>
  timeline(page).getByRole('button', { name: /^Ảnh nhật ký ngày \d\d\/\d\d\/\d{4}, \d trên \d$/ });
const editLinks = (page: Page) =>
  timeline(page).getByRole('link', { name: /^Sửa nhật ký ngày \d\d\/\d\d\/\d{4}$/ });

async function start(page: Page, url = '/today') {
  await page.goto(url);
  await page.getByRole('button', { name: 'Bắt đầu' }).click();
  await expect(page.getByRole('navigation')).toBeVisible();
}
async function createPlant(page: Page, opts: { name?: string; start?: string } = {}) {
  await page.goto('/my-plants/new?species=ot');
  if (opts.name) await page.getByLabel('Tên cây').fill(opts.name);
  if (opts.start) await page.getByLabel('Ngày bắt đầu').fill(opts.start);
  await save(page).click();
  await expect(page).toHaveURL(/\/my-plants\/[0-9a-f-]{36}$/);
  return new URL(page.url()).pathname.split('/').pop()!;
}
async function openNew(page: Page, plantId: string) {
  await page.goto(`/my-plants/${plantId}/journal/new`);
  await expect(h1(page)).toHaveText('Ghi nhật ký');
}
async function saved(page: Page, plantId: string) {
  await expect(page).toHaveURL(new RegExp(`/my-plants/${plantId}$`));
  await expect(page.getByRole('status').filter({ hasText: 'Đã lưu nhật ký.' })).toBeVisible();
}
async function writeEntry(
  page: Page,
  plantId: string,
  v: { date?: string; note?: string; height?: string; files?: ReturnType<typeof file>[] },
) {
  await openNew(page, plantId);
  if (v.date) await field.date(page).fill(v.date);
  if (v.note) await field.note(page).fill(v.note);
  if (v.height) await field.height(page).fill(v.height);
  if (v.files) {
    await field.library(page).setInputFiles(v.files);
    await expect(removers(page)).toHaveCount(v.files.length);
  }
  await save(page).click();
  await saved(page, plantId);
}
async function endPlant(page: Page, plantId: string) {
  await page.goto(`/my-plants/${plantId}`);
  await page.getByRole('button', { name: 'Kết thúc', exact: true }).click();
  await dlg(page).getByRole('radio', { name: 'Đã thu hoạch' }).check();
  await dlg(page).getByRole('button', { name: 'Kết thúc cây' }).click();
  await expect(page).toHaveURL(/tab=lich-su$/);
}

/** Đọc mọi dòng của một bảng bằng IndexedDB thuần. Blob thay bằng cỡ và mã băm để so được từng byte. */
function rows(page: Page, table: string): Promise<any[]> {
  return page.evaluate(async (table) => {
    const all = await new Promise<any[]>((resolve, reject) => {
      const open = indexedDB.open('vuon-nha');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const get = db.transaction(table).objectStore(table).getAll();
        get.onerror = () => reject(get.error);
        get.onsuccess = () => {
          db.close();
          resolve(get.result);
        };
      };
    });
    for (const row of all) {
      for (const [key, value] of Object.entries(row)) {
        if (!(value instanceof Blob)) continue;
        const hash = await crypto.subtle.digest('SHA-256', await value.arrayBuffer());
        row[key] = `${value.size}:${Array.from(new Uint8Array(hash)).join('.')}`;
      }
    }
    return all;
  }, table);
}
const snapshot = async (page: Page) =>
  Object.fromEntries(
    await Promise.all(
      ['plants', 'stageHistory', 'careTasks', 'journal', 'photos'].map(async (t) => [
        t,
        await rows(page, t),
      ]),
    ),
  ) as Record<string, any[]>;
/** Ghi đè hoặc xoá một dòng bằng IndexedDB thuần (dữ liệu hỏng mà giao diện không tạo ra được). */
const damagePhoto = (page: Page, id: string, how: 'corrupt' | 'remove') =>
  page.evaluate(
    ({ id, how }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('vuon-nha');
        open.onsuccess = () => {
          const tx = open.result.transaction('photos', 'readwrite');
          const store = tx.objectStore('photos');
          if (how === 'remove') store.delete(id);
          else {
            const get = store.get(id);
            get.onsuccess = () => {
              const bad = new Blob(['hong'], { type: 'image/jpeg' });
              store.put({ ...get.result, blob: bad, thumbnail: bad });
            };
          }
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    { id, how },
  );

const file = (name: string, buffer: Buffer, mimeType = 'image/jpeg') => ({
  name,
  mimeType,
  buffer,
});
/** Ảnh 4 góc: đỏ, lục / lam, vàng. */
async function picture(page: Page, width: number, height: number, type = 'image/jpeg') {
  const base64 = await page.evaluate(
    ([width, height, type]) => {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      const g = c.getContext('2d')!;
      ['#f00', '#0f0', '#00f', '#ff0'].forEach((colour, i) => {
        g.fillStyle = colour;
        g.fillRect(((i % 2) * width) / 2, (Math.floor(i / 2) * height) / 2, width / 2, height / 2);
      });
      return c.toDataURL(type, 0.95).split(',')[1]!;
    },
    [width, height, type] as const,
  );
  return Buffer.from(base64, 'base64');
}
/** Ảnh nhiễu ngẫu nhiên: nén kém nên bản lưu nặng. */
async function noise(page: Page, width: number, height: number) {
  const base64 = await page.evaluate(
    ([width, height]) => {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      const g = c.getContext('2d')!;
      const d = g.createImageData(width, height);
      for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : Math.random() * 256;
      g.putImageData(d, 0, 0);
      return c.toDataURL('image/jpeg', 0.95).split(',')[1]!;
    },
    [width, height] as const,
  );
  return Buffer.from(base64, 'base64');
}
/** Thêm APP1 EXIF kiểu little-endian với thẻ Orientation và GPSInfo. */
function exif(jpeg: Buffer, orientation: number) {
  const tiff = Buffer.alloc(8 + 2 + 24 + 4 + 2 + 12 + 4);
  tiff.write('II*\0', 0, 'latin1');
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(2, 8);
  tiff.writeUInt16LE(0x0112, 10);
  tiff.writeUInt16LE(3, 12);
  tiff.writeUInt32LE(1, 14);
  tiff.writeUInt16LE(orientation, 18);
  tiff.writeUInt16LE(0x8825, 22); // con trỏ GPS IFD
  tiff.writeUInt16LE(4, 24);
  tiff.writeUInt32LE(1, 26);
  tiff.writeUInt32LE(38, 30);
  tiff.writeUInt16LE(1, 38);
  tiff.writeUInt16LE(1, 40); // GPSLatitudeRef = "N"
  tiff.writeUInt16LE(2, 42);
  tiff.writeUInt32LE(2, 44);
  tiff.write('N\0', 48, 'latin1');
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const head = Buffer.from([0xff, 0xe1, 0, 0]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), head, body, jpeg.subarray(2)]);
}
/** Giải mã ảnh đã lưu: kích thước thật, màu 4 góc, có đoạn APP1/EXIF hay không. */
const decodeStored = (page: Page, id: string): Promise<any> =>
  page.evaluate(async (id) => {
    const row = await new Promise<any>((resolve, reject) => {
      const open = indexedDB.open('vuon-nha');
      open.onsuccess = () => {
        const get = open.result.transaction('photos').objectStore('photos').get(id);
        get.onsuccess = () => {
          open.result.close();
          resolve(get.result);
        };
        get.onerror = () => reject(get.error);
      };
    });
    const look = async (blob: Blob) => {
      const bmp = await createImageBitmap(blob);
      const c = document.createElement('canvas');
      c.width = bmp.width;
      c.height = bmp.height;
      const g = c.getContext('2d')!;
      g.drawImage(bmp, 0, 0);
      const at = (fx: number, fy: number) => {
        const [r, gr, b] = g.getImageData(
          Math.floor(bmp.width * fx),
          Math.floor(bmp.height * fy),
          1,
          1,
        ).data as unknown as [number, number, number];
        const key = `${r > 128 ? 1 : 0}${gr > 128 ? 1 : 0}${b > 128 ? 1 : 0}`;
        return { '100': 'đỏ', '010': 'lục', '001': 'lam', '110': 'vàng' }[key] ?? key;
      };
      const raw = new TextDecoder('latin1').decode(await blob.arrayBuffer());
      return {
        size: [bmp.width, bmp.height],
        corners: [at(0.1, 0.1), at(0.9, 0.1), at(0.1, 0.9), at(0.9, 0.9)],
        exif: raw.includes('Exif'),
      };
    };
    return {
      size: [row.width, row.height],
      big: await look(row.blob),
      thumb: await look(row.thumbnail),
    };
  }, id);

async function noHorizontalScroll(page: Page, where: string) {
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over, where).toBeLessThanOrEqual(0);
}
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

test('ghi, sửa, xoá: đủ trường, còn sau tải lại, ảnh bỏ thì mất, Back/Forward không về form đã gửi', async ({
  page,
}) => {
  const problems = watch(page);
  await start(page);
  const today = await browserToday(page);
  const id = await createPlant(page, { name: 'Ớt QC' });
  await expect(timeline(page)).toContainText('Chưa có mục nhật ký nào.');
  await expect(page.getByText('đang được xây dựng')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ghi nhật ký', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/my-plants/${id}/journal/new$`));
  await expect(h1(page)).toHaveText('Ghi nhật ký');
  await expect(page).toHaveTitle(/^Ghi nhật ký/);
  await expect(page.locator('main')).toContainText('Ớt QC');
  await expect(page.getByRole('navigation').locator('[aria-current="page"]')).toHaveText(
    /Cây của tôi/,
  );
  await expect(field.date(page)).toHaveValue(today);
  await field.note(page).fill('  Lá mới\nDòng hai  ');
  await field.height(page).fill('12,5');
  const [a, b, c] = [
    await picture(page, 900, 600),
    await picture(page, 600, 900),
    await picture(page, 500, 500),
  ];
  await field.camera(page).setInputFiles(file('a.jpg', a));
  await expect(removers(page)).toHaveCount(1);
  await field.library(page).setInputFiles([file('b.jpg', b), file('c.jpg', c)]);
  await expect(removers(page)).toHaveCount(3);
  expect(await rows(page, 'photos')).toHaveLength(0); // chưa Lưu thì chưa ghi ảnh
  await save(page).click();
  await saved(page, id);
  await expect(timeline(page).getByRole('heading', { level: 2 })).toBeInViewport();

  let [entry] = await rows(page, 'journal');
  expect(entry).toMatchObject({
    plantId: id,
    date: today,
    note: 'Lá mới\nDòng hai',
    heightCm: 12.5,
    stageKey: OT.stages[0]!.key,
  });
  expect(entry.photoIds).toHaveLength(3);
  const sizes = Object.fromEntries((await rows(page, 'photos')).map((p) => [p.id, p.width]));
  expect(entry.photoIds.map((p: string) => sizes[p])).toEqual([900, 600, 500]);

  await page.reload();
  await expect(items(page)).toHaveCount(1);
  for (const text of [vn(today), STAGE[0]!, 'Cao 12,5 cm']) {
    await expect(items(page)).toContainText(text);
  }
  expect(await items(page).innerText()).toContain('Lá mới\nDòng hai');
  await expect(thumbs(page)).toHaveCount(3);
  await expect(page.getByText('Đã lưu nhật ký.')).toHaveCount(0);
  await page.goBack();
  await expect(h1(page)).not.toHaveText('Ghi nhật ký');
  await page.goForward();
  await expect(items(page)).toHaveCount(1);
  await expect(page.getByText('Đã lưu nhật ký.')).toHaveCount(0);

  // Bỏ ảnh rồi Huỷ: không đổi gì.
  const before = await snapshot(page);
  await editLinks(page).click();
  await expect(h1(page)).toHaveText('Sửa nhật ký');
  await expect(field.note(page)).toHaveValue('Lá mới\nDòng hai');
  await expect(field.height(page)).toHaveValue('12,5');
  await removers(page).first().click();
  await field.note(page).fill('bỏ đi');
  await page.getByRole('link', { name: 'Huỷ' }).click();
  await expect(items(page)).toContainText('Lá mới');
  expect(await snapshot(page)).toEqual(before);

  // Bỏ ảnh giữa, thêm ảnh mới, đổi ghi chú.
  await editLinks(page).click();
  await page.getByRole('button', { name: 'Bỏ ảnh 2' }).click();
  await expect(page.getByRole('button', { name: 'Bỏ ảnh 2' })).toBeFocused();
  await field.library(page).setInputFiles(file('d.jpg', await picture(page, 320, 200)));
  await expect(removers(page)).toHaveCount(3);
  await field.note(page).fill('Đã sửa');
  await field.height(page).fill('0');
  await save(page).click();
  await saved(page, id);
  await page.reload();
  await expect(items(page)).toContainText('Đã sửa');
  await expect(items(page)).toContainText('Cao 0 cm');
  const old = entry.photoIds as string[];
  [entry] = await rows(page, 'journal');
  expect(entry.photoIds.slice(0, 2)).toEqual([old[0], old[2]]);
  expect(entry.photoIds).toHaveLength(3);
  expect((await rows(page, 'photos')).map((p) => p.id).sort()).toEqual([...entry.photoIds].sort());

  // Xoá: Huỷ và Esc không đổi, xác nhận thì mất mục và ảnh, mục khác còn.
  await writeEntry(page, id, {
    date: shift(today, -1),
    note: 'Mục khác',
    files: [file('e.jpg', c)],
  });
  const two = await snapshot(page);
  await editLinks(page).first().click();
  const remove = page.getByRole('button', { name: 'Xoá mục này' });
  await remove.click();
  await expect(dlg(page)).toContainText(vn(today));
  await expect(dlg(page)).toContainText(
    'Ghi chú và ảnh của mục này sẽ bị xoá và không khôi phục được.',
  );
  await page.keyboard.press('Escape');
  await expect(dlg(page)).toHaveCount(0);
  await expect(remove).toBeFocused();
  await remove.click();
  await dlg(page).getByRole('button', { name: 'Huỷ' }).click();
  expect(await snapshot(page)).toEqual(two);
  await remove.click();
  await dlg(page)
    .getByRole('button', { name: 'Xoá mục' })
    .evaluate((el: HTMLButtonElement) => {
      el.click();
      el.click();
    });
  await expect(page.getByText('Đã xoá mục nhật ký.')).toBeVisible();
  await expect(items(page)).toHaveCount(1);
  await expect(items(page)).toContainText('Mục khác');
  const left = await rows(page, 'journal');
  expect(left).toHaveLength(1);
  expect((await rows(page, 'photos')).map((p) => p.id)).toEqual(left[0].photoIds);
  await page.goBack();
  await expect(h1(page)).not.toHaveText('Sửa nhật ký');
  expect(problems).toEqual([]);
});

test('kiểm form: ngày, chiều cao, ghi chú, phải có nội dung; focus trường sai đầu tiên; Lưu 3 lần ra 1 mục', async ({
  page,
}) => {
  await start(page);
  const today = await browserToday(page);
  const id = await createPlant(page);
  await openNew(page, id);
  await save(page).click();
  await expect(field.note(page)).toHaveAccessibleDescription(new RegExp(REQUIRED));
  await expect(field.note(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(field.note(page)).toBeFocused();
  await field.height(page).fill('10');
  await field.note(page).fill(' \n ');
  await save(page).click();
  await expect(page.getByText(REQUIRED)).toBeVisible();

  await field.note(page).fill('có chữ');
  for (const [value, error] of [
    ['', 'Vui lòng chọn ngày.'],
    [shift(today, 1), 'Ngày không được ở tương lai.'],
    ['1999-12-31', 'Ngày không được trước 01/01/2000.'],
  ] as const) {
    await field.date(page).fill(value);
    await save(page).click();
    await expect(field.date(page)).toHaveAccessibleDescription(error);
    await expect(field.date(page)).toBeFocused();
  }
  await field.date(page).fill('2000-01-01');
  for (const value of ['-1', '1000,1', '12,55', 'abc', '1e2', '1.000,5']) {
    await field.height(page).fill(value);
    await save(page).click();
    await expect(field.height(page), value).toHaveAccessibleDescription(
      'Chiều cao cần từ 0 đến 1000 cm, tối đa 1 chữ số thập phân.',
    );
    await expect(field.height(page)).toBeFocused();
  }
  await field.height(page).fill('1000');
  await field.note(page).fill('ế'.normalize('NFD').repeat(2001));
  await expect(page.getByText('2001/2000')).toBeVisible();
  await save(page).click();
  await expect(field.note(page)).toHaveAccessibleDescription(/Ghi chú tối đa 2000 ký tự\./);
  await expect(field.note(page)).toHaveValue('ế'.normalize('NFD').repeat(2001));
  expect(await rows(page, 'journal')).toHaveLength(0);

  await field.note(page).fill('ế'.normalize('NFD').repeat(1999) + '🌶');
  await expect(page.getByText('2000/2000')).toBeVisible();
  await save(page).evaluate((el: HTMLButtonElement) => {
    el.click();
    el.click();
    el.click();
  });
  await saved(page, id);
  const all = await rows(page, 'journal');
  expect(all).toHaveLength(1);
  expect(all[0]).toMatchObject({
    date: '2000-01-01',
    heightCm: 1000,
    note: 'ế'.normalize('NFC').repeat(1999) + '🌶',
    stageKey: null, // trước khi có cây
  });
  await expect(items(page)).toContainText('Không rõ giai đoạn');

  // Chỉ ảnh cũng đủ. Sửa rồi bấm Lưu 3 lần không nhân ảnh.
  await writeEntry(page, id, { files: [file('a.jpg', await picture(page, 300, 200))] });
  await editLinks(page).first().click();
  await field.library(page).setInputFiles(file('b.jpg', await picture(page, 200, 300)));
  await expect(removers(page)).toHaveCount(2);
  await save(page).evaluate((el: HTMLButtonElement) => {
    el.click();
    el.click();
    el.click();
  });
  await saved(page, id);
  expect(await rows(page, 'journal')).toHaveLength(2);
  expect(await rows(page, 'photos')).toHaveLength(2);
});

test('ảnh: lỗi từng file kèm tên, file tốt vẫn vào; tối đa 5; hai lối chọn; Huỷ không để ảnh thừa', async ({
  page,
}) => {
  const problems = watch(page);
  await start(page);
  const id = await createPlant(page);
  const ok = await picture(page, 300, 200);
  await openNew(page, id);
  await expect(field.camera(page)).toHaveAttribute('accept', 'image/*');
  await expect(field.camera(page)).toHaveAttribute('capture', 'environment');
  await expect(field.camera(page)).not.toHaveAttribute('multiple');
  await expect(field.library(page)).toHaveAttribute('accept', 'image/*');
  await expect(field.library(page)).toHaveAttribute('multiple');
  await expect(field.library(page)).not.toHaveAttribute('capture');

  const evil = '<img src=x onerror=alert(1)>.jpg';
  const exact = Buffer.concat([ok, Buffer.alloc(10 * 1024 * 1024 - ok.length)]); // đúng 10 MB: nhận
  await field
    .library(page)
    .setInputFiles([
      file('tot-1.png', await picture(page, 210, 100, 'image/png'), 'image/png'),
      file(evil, Buffer.from('khong phai anh')),
      file('qua-lon.jpg', Buffer.concat([exact, Buffer.alloc(1)])),
      file('dung-10mb.jpg', exact),
    ]);
  await expect(removers(page)).toHaveCount(2);
  const errors = page.locator('form').getByRole('listitem');
  await expect(errors.filter({ hasText: evil })).toHaveText(`${evil}: ${UNREADABLE}`);
  await expect(errors.filter({ hasText: 'qua-lon.jpg' })).toHaveText(`qua-lon.jpg: ${TOO_LARGE}`);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  await expect(page.getByText('dung-10mb.jpg')).toHaveCount(0);

  // Lượt sau thay dòng lỗi cũ; 2 ảnh + 1 lỗi + 5 tốt: đủ 5, nêu tên 2 file dư.
  await field
    .library(page)
    .setInputFiles([
      file('hong.jpg', Buffer.from('x')),
      ...[1, 2, 3, 4, 5].map((n) => file(`them-${n}.jpg`, ok)),
    ]);
  await expect(removers(page)).toHaveCount(5);
  await expect(page.getByText(evil)).toHaveCount(0);
  await expect(page.getByText(`hong.jpg: ${UNREADABLE}`)).toBeVisible();
  await expect(
    page.getByText('Mỗi mục tối đa 5 ảnh. Chưa thêm: them-4.jpg, them-5.jpg.'),
  ).toBeVisible();
  await expect(page.getByText('Đã đủ 5 ảnh.')).toBeVisible();
  await expect(field.camera(page)).toBeDisabled();
  await expect(field.library(page)).toBeDisabled();
  await page.getByRole('button', { name: 'Bỏ ảnh 5' }).click();
  await expect(page.getByRole('button', { name: 'Bỏ ảnh 4' })).toBeFocused();
  await field.camera(page).setInputFiles(file('chup.jpg', await picture(page, 111, 222)));
  await expect(removers(page)).toHaveCount(5);
  await save(page).click();
  await saved(page, id);
  const [entry] = await rows(page, 'journal');
  const widths = Object.fromEntries((await rows(page, 'photos')).map((p) => [p.id, p.width]));
  expect(entry.photoIds.map((p: string) => widths[p])).toEqual([210, 300, 300, 300, 111]);

  await openNew(page, id);
  await field.library(page).setInputFiles([1, 2, 3, 4, 5, 6, 7].map((n) => file(`${n}.jpg`, ok)));
  await expect(page.getByText('Chưa thêm: 6.jpg, 7.jpg.')).toBeVisible();
  await expect(removers(page)).toHaveCount(5);
  await page.getByRole('link', { name: 'Huỷ' }).click();
  await expect(items(page)).toHaveCount(1);
  expect(await rows(page, 'photos')).toHaveLength(5);
  expect(problems).toEqual([]);
});

test('kích thước lưu và hướng EXIF 3, 6, 8: đúng chiều ở bản lớn và thumbnail, không còn EXIF/GPS', async ({
  page,
}) => {
  await start(page);
  const id = await createPlant(page);
  const base = await picture(page, 1200, 800);
  await writeEntry(page, id, {
    files: [
      file('lon.png', await picture(page, 3000, 2000, 'image/png'), 'image/png'),
      file('nho.jpg', await picture(page, 300, 200)),
      file('6.jpg', exif(base, 6)),
      file('3.jpg', exif(base, 3)),
      file('8.jpg', exif(await picture(page, 2400, 1200), 8)),
    ],
  });
  const [entry] = await rows(page, 'journal');
  const got = await Promise.all(entry.photoIds.map((p: string) => decodeStored(page, p)));
  const upright = ['đỏ', 'lục', 'lam', 'vàng'];
  const want: [number[], number[], string[]][] = [
    [[1600, 1067], [400, 267], upright],
    [[300, 200], [300, 200], upright],
    [
      [800, 1200],
      [267, 400],
      ['lam', 'đỏ', 'vàng', 'lục'],
    ],
    [
      [1200, 800],
      [400, 267],
      ['vàng', 'lam', 'lục', 'đỏ'],
    ],
    [
      [800, 1600],
      [200, 400],
      ['lục', 'vàng', 'đỏ', 'lam'],
    ],
  ];
  want.forEach(([size, thumb, corners], i) => {
    expect(got[i], `ảnh ${i + 1}`).toEqual({
      size,
      big: { size, corners, exif: false },
      thumb: { size: thumb, corners, exif: false },
    });
  });
});

test('dòng thời gian: thứ tự, nhãn theo ngày của mục, nhãn cũ không đổi khi chuyển giai đoạn, đổi ngày thì tính lại', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 11, 1, 9) });
  await start(page);
  const id = await createPlant(page);
  await writeEntry(page, id, { note: 'Đầu 01/12' });
  const advance = async () => {
    await page.goto(`/my-plants/${id}`);
    await page.getByRole('button', { name: 'Chuyển giai đoạn' }).click();
    await dlg(page).getByRole('button', { name: 'Chuyển', exact: true }).click();
    await expect(dlg(page)).toHaveCount(0);
  };
  await page.clock.setSystemTime(new Date(2026, 11, 10, 9));
  await writeEntry(page, id, { note: 'Trước khi chuyển 10/12' });
  await advance();
  await writeEntry(page, id, { note: 'Sau khi chuyển 10/12' });
  await page.clock.setSystemTime(new Date(2026, 11, 20, 9));
  await advance();
  await advance(); // hai lần chuyển trong ngày 20: lấy giai đoạn sau
  for (const day of ['2026-12-05', '2026-12-19', '2026-12-20', '2026-11-30']) {
    await writeEntry(page, id, { date: day, note: `Bù ${vn(day)}` });
  }
  await page.reload();
  const read = async () =>
    (await items(page).allInnerTexts()).map((t) =>
      t
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && l !== 'Sửa'),
    );
  await expect(items(page)).toHaveCount(7);
  expect(await read()).toEqual([
    ['20/12/2026', STAGE[3], 'Bù 20/12/2026'],
    ['19/12/2026', STAGE[1], 'Bù 19/12/2026'],
    ['10/12/2026', STAGE[1], 'Sau khi chuyển 10/12'],
    ['10/12/2026', STAGE[0], 'Trước khi chuyển 10/12'],
    ['05/12/2026', STAGE[0], 'Bù 05/12/2026'],
    ['01/12/2026', STAGE[0], 'Đầu 01/12'],
    ['30/11/2026', 'Không rõ giai đoạn', 'Bù 30/11/2026'],
  ]);
  // Chỉ sửa ghi chú: giữ nhãn. Đổi ngày: tính lại.
  await items(page).nth(3).getByRole('link').click();
  await field.note(page).fill('Đổi chữ');
  await save(page).click();
  await saved(page, id);
  expect((await read())[3]).toEqual(['10/12/2026', STAGE[0], 'Đổi chữ']);
  await items(page).nth(3).getByRole('link').click();
  await field.date(page).fill('2026-12-20');
  await save(page).click();
  await saved(page, id);
  await expect(items(page).first()).toContainText('Bù 20/12/2026');
  expect((await read())[1]).toEqual(['20/12/2026', STAGE[3], 'Đổi chữ']);
});

test('phóng to: bản lớn vừa khung, trước/sau, focus vào trong và trả về; ảnh hỏng, ảnh thiếu', async ({
  page,
}) => {
  await start(page);
  const today = await browserToday(page);
  const id = await createPlant(page);
  await writeEntry(page, id, {
    note: 'Ba ảnh',
    files: [
      file('1.jpg', await picture(page, 3000, 2000)),
      file('2.jpg', await picture(page, 1000, 3000)),
      file('3.jpg', await picture(page, 200, 100)),
    ],
  });
  await expect(thumbs(page)).toHaveCount(3);
  const thumbWidth = await thumbs(page)
    .first()
    .locator('img')
    .evaluate((el: HTMLImageElement) => el.decode().then(() => el.naturalWidth));
  expect(thumbWidth).toBe(400);
  const middle = page.getByRole('button', { name: `Ảnh nhật ký ngày ${vn(today)}, 2 trên 3` });
  await middle.click();
  const image = dlg(page).getByRole('img');
  const shown = () =>
    image.evaluate((el: HTMLImageElement) =>
      el.decode().then(() => {
        const r = el.getBoundingClientRect();
        return {
          natural: [el.naturalWidth, el.naturalHeight],
          fits: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
          ratio: Math.abs(r.width / r.height - el.naturalWidth / el.naturalHeight) < 0.03,
        };
      }),
    );
  await expect(image).toHaveAttribute('alt', `Ảnh nhật ký ngày ${vn(today)}, 2 trên 3`);
  expect(await shown()).toEqual({ natural: [533, 1600], fits: true, ratio: true });
  const inside = () =>
    page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]')));
  expect(await inside()).toBe(true);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    expect(await inside()).toBe(true);
  }
  await dlg(page).getByRole('button', { name: 'Ảnh trước' }).click();
  await expect(image).toHaveAttribute('alt', /1 trên 3$/);
  expect(await shown()).toEqual({ natural: [1600, 1067], fits: true, ratio: true });
  await dlg(page).getByRole('button', { name: 'Ảnh sau' }).click();
  await dlg(page).getByRole('button', { name: 'Ảnh sau' }).click();
  await expect(image).toHaveAttribute('alt', /3 trên 3$/);
  await noHorizontalScroll(page, 'hộp thoại ảnh');
  await page.keyboard.press('Escape');
  await expect(dlg(page)).toHaveCount(0);
  await expect(middle).toBeFocused();
  await middle.click();
  await dlg(page).getByRole('button', { name: 'Đóng' }).click();
  await expect(middle).toBeFocused();

  const [entry] = await rows(page, 'journal');
  await damagePhoto(page, entry.photoIds[0], 'corrupt');
  await damagePhoto(page, entry.photoIds[2], 'remove');
  await page.reload();
  await expect(timeline(page).getByText('Không hiển thị được ảnh này.')).toHaveCount(2);
  await expect(items(page)).toContainText('Ba ảnh');
  await editLinks(page).click();
  await expect(page.getByText('Không hiển thị được ảnh này.')).toHaveCount(2);
});

test('cây đã kết thúc chỉ xem; 404; xoá cây xoá hết nhật ký và ảnh, cây khác còn nguyên', async ({
  page,
}) => {
  await start(page);
  const photo = file('a.jpg', await picture(page, 900, 600));
  const keep = await createPlant(page, { name: 'Cây còn' });
  await writeEntry(page, keep, { note: 'Của cây còn', files: [photo] });
  const kept = await snapshot(page);
  const keptEntry = kept.journal![0].id as string;
  const id = await createPlant(page, { name: 'Cây hết' });
  await writeEntry(page, id, { note: 'Một', files: [photo] });
  await writeEntry(page, id, { note: 'Hai', files: [photo, photo] });
  const entry = (await rows(page, 'journal')).find((e) => e.plantId === id).id as string;

  const none = '3f1c2a4e-8b7d-4c1e-9a2b-0d4e5f6a7b8c';
  for (const path of [
    `${none}/journal/new`,
    `${id}/journal/${none}/edit`,
    `${id}/journal/${keptEntry}/edit`,
    'a/b',
  ]) {
    await page.goto(`/my-plants/${path}`);
    await expect(h1(page), path).toHaveText('Không tìm thấy trang');
  }

  await endPlant(page, id);
  await page.goto(`/my-plants/${id}`);
  await expect(items(page)).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Ghi nhật ký' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Sửa nhật ký/ })).toHaveCount(0);
  await thumbs(page).first().click();
  await expect(dlg(page).getByRole('img')).toBeVisible();
  await page.keyboard.press('Escape');
  for (const path of ['new', `${entry}/edit`]) {
    await page.goto(`/my-plants/${id}/journal/${path}`);
    await expect(page.getByText(ENDED)).toBeVisible();
    await expect(page.locator('main form')).toHaveCount(0);
    await expect(page.locator(`main a[href="/my-plants/${id}"]`)).toBeVisible();
  }

  await page.goto(`/my-plants/${id}`);
  await page.getByRole('button', { name: 'Xoá', exact: true }).click();
  await dlg(page).getByRole('button', { name: 'Xoá vĩnh viễn' }).click();
  await expect(page).toHaveURL(/\/my-plants/);
  await expect(page.getByText('Đã xoá cây Cây hết.')).toBeVisible();
  const after = await snapshot(page);
  for (const table of ['journal', 'photos', 'plants']) expect(after[table]).toEqual(kept[table]);
});

test('HTML nguyên văn, chuỗi dài, URL không thành link; không tràn ngang, vùng chạm, console sạch', async ({
  page,
}) => {
  const problems = watch(page);
  await start(page);
  const id = await createPlant(page, { name: 'Ớt chỉ thiên ở ban công phía tây' });
  const html =
    '<img src=x onerror=alert(1)><script>alert(2)</script> https://example.com &amp; <b>đậm</b>';
  await writeEntry(page, id, { note: html });
  const long = 'W'.repeat(2000);
  await openNew(page, id);
  await field.note(page).fill(long);
  const ok = await picture(page, 900, 700);
  await field.library(page).setInputFiles([1, 2, 3, 4, 5].map((n) => file(`${n}.jpg`, ok)));
  await expect(removers(page)).toHaveCount(5);
  await page.getByRole('button', { name: 'Bỏ ảnh 5' }).click();
  await field.library(page).setInputFiles(file(`${'dai'.repeat(70)}.jpg`, Buffer.from('x')));
  await expect(page.getByText(UNREADABLE)).toBeVisible();
  await noHorizontalScroll(page, 'form');
  const shot = async (name: string) => {
    if (!process.env.QC_SHOTS) return;
    const path = `${process.env.QC_SHOTS}/${test.info().project.name}-${name}.png`;
    await page.screenshot({ path, fullPage: name !== 'viewer' });
  };
  await shot('form');
  const bigEnough = async (scope: string) => {
    for (const el of await page.locator(scope).all()) {
      const box = (await el.boundingBox())!;
      expect(Math.min(box.width, box.height), await el.innerText()).toBeGreaterThanOrEqual(44);
    }
  };
  await bigEnough('main form button, main form input[type=file], main form a');
  await save(page).click();
  await saved(page, id);
  await page.reload();
  await expect(items(page)).toHaveCount(2);
  await expect(items(page).nth(1)).toContainText(html);
  await expect(items(page).nth(0)).toContainText(long);
  await expect(page.locator('main img[src="x"], main script, main b')).toHaveCount(0);
  await expect(page.locator('main a[href*="example.com"]')).toHaveCount(0);
  await noHorizontalScroll(page, 'trang chi tiết');
  await shot('detail');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const last = (await items(page).nth(1).boundingBox())!;
  const nav = (await page.getByRole('navigation').boundingBox())!;
  if (nav.y > 0) expect(last.y + last.height).toBeLessThanOrEqual(nav.y);
  await thumbs(page).first().click();
  await expect(dlg(page).getByRole('img')).toBeVisible();
  await noHorizontalScroll(page, 'hộp thoại');
  await bigEnough('[role="dialog"] button');
  await shot('viewer');
  await page.keyboard.press('Escape');
  await editLinks(page).nth(1).click();
  await expect(field.note(page)).toHaveValue(html);
  expect(problems).toEqual([]);
});

test('25 mục: hiện 20, "Xem thêm nhật ký" ra đủ 25', async ({ page }) => {
  test.setTimeout(90_000);
  await start(page);
  const today = await browserToday(page);
  const id = await createPlant(page);
  for (let i = 0; i < 25; i++) {
    await writeEntry(page, id, { date: shift(today, -i), note: `Mục số ${i}.` });
  }
  await expect(items(page)).toHaveCount(20);
  await expect(items(page).last()).toContainText('Mục số 19.');
  const more = page.getByRole('button', { name: 'Xem thêm nhật ký' });
  await more.click();
  await expect(items(page)).toHaveCount(25);
  await expect(items(page).last()).toContainText('Mục số 24.');
  await expect(more).toHaveCount(0);
});

for (const [zone, today, tomorrow] of [
  ['Asia/Ho_Chi_Minh', '2027-01-01', '2027-01-02'],
  ['UTC', '2026-12-31', '2027-01-01'],
] as const) {
  test.describe(`múi giờ ${zone}, 2026-12-31T17:30Z`, () => {
    test.use({ timezoneId: zone });
    test('ngày mặc định theo giờ thiết bị, ngày mai bị chặn, ngày lưu không lệch', async ({
      page,
    }) => {
      await page.clock.install({ time: new Date('2026-12-31T17:30:00Z') });
      await start(page);
      const id = await createPlant(page);
      await openNew(page, id);
      await expect(field.date(page)).toHaveValue(today);
      await field.note(page).fill('Giao thừa');
      await field.date(page).fill(tomorrow);
      await save(page).click();
      await expect(page.getByText('Ngày không được ở tương lai.')).toBeVisible();
      await field.date(page).fill(today);
      await save(page).click();
      await saved(page, id);
      expect((await rows(page, 'journal'))[0].date).toBe(today);
      await expect(items(page)).toContainText(vn(today));
    });
  });
}

test('form mở qua nửa đêm: ngày không tự đổi, chọn ngày mới lưu được; đồng hồ lùi vẫn sửa được mục "tương lai"', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2026, 11, 31, 23, 59) });
  await start(page);
  const id = await createPlant(page);
  await openNew(page, id);
  await field.note(page).fill('Qua đêm');
  await page.clock.runFor(120_000);
  await expect(field.date(page)).toHaveValue('2026-12-31');
  await field.date(page).fill('2027-01-01');
  await save(page).click();
  await saved(page, id);
  await page.clock.setSystemTime(new Date(2026, 11, 31, 12));
  await page.reload();
  await editLinks(page).click();
  await field.note(page).fill('Sửa lại');
  await save(page).click();
  await saved(page, id);
  expect((await rows(page, 'journal'))[0]).toMatchObject({ date: '2027-01-01', note: 'Sửa lại' });
});

test('2 tab: cùng ghi ra 2 mục; mục bị xoá, cây kết thúc hoặc bị xoá ở tab kia thì báo và giữ nội dung', async ({
  page,
  context,
}) => {
  await start(page);
  const id = await createPlant(page);
  const other = await context.newPage();
  const ok = await picture(page, 300, 200);
  for (const [tab, name] of [
    [page, 'Tab một'],
    [other, 'Tab hai'],
  ] as const) {
    await openNew(tab, id);
    await field.note(tab).fill(name);
    await field.library(tab).setInputFiles(file('a.jpg', ok));
    await expect(removers(tab)).toHaveCount(1);
  }
  await Promise.all([save(page).click(), save(other).click()]);
  await Promise.all([saved(page, id), saved(other, id)]);
  expect((await rows(page, 'journal')).map((e) => e.note).sort()).toEqual(['Tab hai', 'Tab một']);
  expect(await rows(page, 'photos')).toHaveLength(2);

  // Cùng sửa mục chỉ có ảnh: tab kia thay ảnh, tab này không được lưu thành mục trống.
  await writeEntry(page, id, { files: [file('p.jpg', ok)] });
  await editLinks(page).first().click();
  await field.height(page).fill('5');
  await other.goto(page.url());
  await removers(other).click();
  await field.library(other).setInputFiles(file('q.jpg', ok));
  await expect(removers(other)).toHaveCount(1);
  await save(other).click();
  await saved(other, id);
  const swapped = await snapshot(page);
  await save(page).click();
  await expect(page.getByRole('alert')).toContainText('đã bị bỏ ở nơi khác');
  await expect(field.height(page)).toHaveValue('5');
  expect(await snapshot(page)).toEqual(swapped);

  // Mục bị xoá ở tab kia.
  const entryUrl = page.url();
  await field.note(page).fill('Đang viết dở');
  await other.goto(entryUrl);
  await other.getByRole('button', { name: 'Xoá mục này' }).click();
  await dlg(other).getByRole('button', { name: 'Xoá mục' }).click();
  await expect(other.getByText('Đã xoá mục nhật ký.')).toBeVisible();
  await save(page).click();
  await expect(page.getByRole('alert')).toHaveText(GONE);
  await expect(field.note(page)).toHaveValue('Đang viết dở');
  expect(await rows(page, 'journal')).toHaveLength(2);
  expect(await rows(page, 'photos')).toHaveLength(2);

  // Cây kết thúc ở tab kia khi form ghi đang mở.
  await openNew(page, id);
  await field.note(page).fill('Chưa kịp lưu');
  await field.library(page).setInputFiles(file('a.jpg', ok));
  await expect(removers(page)).toHaveCount(1);
  await endPlant(other, id);
  const ended = await snapshot(page);
  await save(page).click();
  await expect(page.getByRole('alert')).toHaveText(ENDED);
  await expect(field.note(page)).toHaveValue('Chưa kịp lưu');
  await expect(removers(page)).toHaveCount(1);
  expect(await snapshot(page)).toEqual(ended);

  // Cây bị xoá ở tab kia.
  await other.goto(`/my-plants/${id}`);
  await other.getByRole('button', { name: 'Xoá', exact: true }).click();
  await dlg(other).getByRole('button', { name: 'Xoá vĩnh viễn' }).click();
  await expect(other).toHaveURL(/\/my-plants(\?.*)?$/);
  await save(page).click();
  await expect(page.getByRole('alert')).toHaveText(GONE);
  expect(await rows(page, 'journal')).toHaveLength(0);
  expect(await rows(page, 'photos')).toHaveLength(0);
});

test('hết hạn mức thật (CDP, hồ sơ trên đĩa): báo đúng, form và dữ liệu cũ nguyên vẹn, bỏ ảnh thì lưu được', async ({
  playwright,
  baseURL,
  viewport,
  isMobile,
  hasTouch,
}) => {
  const profile = mkdtempSync(join(tmpdir(), 'qc-t7-'));
  const context = await playwright.chromium.launchPersistentContext(profile, {
    baseURL: baseURL!,
    viewport,
    isMobile,
    hasTouch,
  });
  try {
    const page = context.pages()[0]!;
    const cdp = await context.newCDPSession(page);
    const origin = new URL(baseURL!).origin;
    await cdp.send('Storage.overrideQuotaForOrigin', { origin, quotaSize: 1_200_000 });
    await start(page);
    const id = await createPlant(page);
    await writeEntry(page, id, {
      note: 'Có sẵn',
      files: [file('cu.jpg', await picture(page, 300, 200))],
    });
    const before = await snapshot(page);
    await openNew(page, id);
    await field.note(page).fill('Mục nặng');
    await field
      .library(page)
      .setInputFiles([
        file('nhe.jpg', await picture(page, 200, 200)),
        file('nang.jpg', await noise(page, 1600, 1600)),
      ]);
    await expect(removers(page)).toHaveCount(2);
    await save(page).click();
    await expect(page.getByRole('alert')).toHaveText(FULL_STORAGE);
    await expect(field.note(page)).toHaveValue('Mục nặng');
    await expect(removers(page)).toHaveCount(2);
    expect(await snapshot(page)).toEqual(before);
    await page.getByRole('button', { name: 'Bỏ ảnh 2' }).click();
    await save(page).click();
    await saved(page, id);
    const after = await snapshot(page);
    expect(after.journal).toHaveLength(2);
    expect(after.photos).toHaveLength(2);
    expect(after.photos).toEqual(expect.arrayContaining(before.photos!));
  } finally {
    await context.close();
    rmSync(profile, { recursive: true, force: true });
  }
});
