import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderServiceWorker } from './service-worker-plugin.ts';

const FILES: Record<string, string> = {
  'index.html': '<script src="/assets/index-a1.js"></script><link href="/assets/index-b2.css">',
  'assets/index-a1.js': 'app()',
  'assets/index-b2.css': 'a{}',
  'icons/icon-192.png': 'png',
  'manifest.webmanifest': '{}',
};
const PATHS = Object.keys(FILES).map((name) => `/${name}`);

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'vuon-nha-sw-'));
  for (const [name, content] of Object.entries(FILES)) {
    mkdirSync(join(dir, name, '..'), { recursive: true });
    writeFileSync(join(dir, name), content);
  }
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('AC-T8-8e: sw.js sinh từ thư mục build', () => {
  const list = (source: string) =>
    JSON.parse(/const FILES = (\[[^\]]*\]);/.exec(source)![1]!) as string[];

  it('danh sách gồm mọi file, trừ chính sw.js', () => {
    writeFileSync(join(dir, 'sw.js'), 'bản cũ');
    expect(list(renderServiceWorker(dir))).toEqual([...PATHS].sort());
  });

  it('cùng nội dung ở thư mục khác thì giống từng byte', () => {
    const copy = `${dir}-copy`;
    cpSync(dir, copy, { recursive: true });
    try {
      expect(renderServiceWorker(copy)).toBe(renderServiceWorker(dir));
    } finally {
      rmSync(copy, { recursive: true });
    }
  });

  it.each(Object.keys(FILES))('đổi %s thì sw.js đổi, dù tên file giữ nguyên', (name) => {
    const before = renderServiceWorker(dir);
    writeFileSync(join(dir, name), `${FILES[name]} `);
    expect(renderServiceWorker(dir)).not.toBe(before);
  });

  it('thêm hoặc bớt file thì sw.js đổi', () => {
    const before = renderServiceWorker(dir);
    writeFileSync(join(dir, 'assets/them.js'), 'x');
    expect(renderServiceWorker(dir)).not.toBe(before);
  });
});

/** Chạy sw.js thật với trình duyệt giả, cho các tình huống khó dựng đúng lúc trong trình duyệt thật. */
function runWorker(source: string) {
  const handlers = new Map<string, (event: object) => void>();
  const stores = new Map<string, Map<string, unknown>>();
  const server = new Map(
    PATHS.map((path) => [
      path,
      () =>
        new Response(readFileSync(join(dir, path)), {
          headers: { 'Content-Type': path === '/index.html' ? 'text/html' : 'text/plain' },
        }),
    ]),
  );
  const registration: { installing: unknown; waiting: unknown } = {
    installing: null,
    waiting: null,
  };
  const navigate = vi.fn(async () => undefined);
  let failPut = false;
  const context = {
    self: {
      addEventListener: (type: string, handler: (event: object) => void) =>
        handlers.set(type, handler),
      location: { origin: 'https://app.test' },
      registration,
    },
    caches: {
      keys: async () => [...stores.keys()],
      has: async (name: string) => stores.has(name),
      delete: async (name: string) => stores.delete(name),
      match: async (path: string, { cacheName }: { cacheName: string }) =>
        stores.get(cacheName)?.get(path),
      open: async (name: string) => {
        if (!stores.has(name)) stores.set(name, new Map());
        const store = stores.get(name)!;
        return {
          put: async (path: string, response: unknown) => {
            if (failPut) throw new Error('hết bộ nhớ');
            store.set(path, response);
          },
        };
      },
    },
    clients: {
      claim: async () => undefined,
      get: async () => ({ url: 'https://app.test/today', navigate }),
    },
    fetch: async (target: string | { url: string }) => {
      const path = typeof target === 'string' ? target : new URL(target.url).pathname;
      return server.get(path)?.() ?? new Response('', { status: 404 });
    },
    Response,
    URL,
  };
  runInNewContext(source, context);
  /** Bắn sự kiện, chờ mọi waitUntil. Trả kết quả respondWith, undefined nếu để nguyên cho mạng. */
  async function dispatch(type: string, fields: object = {}) {
    const work: Promise<unknown>[] = [];
    let answer: Promise<Response> | undefined;
    handlers.get(type)!({
      ...fields,
      waitUntil: (promise: Promise<unknown>) => work.push(promise),
      respondWith: (promise: Promise<Response>) => (answer = promise),
    });
    const response = await answer;
    await Promise.all(work);
    return response;
  }
  const request = (path: string, destination = '', mode = 'cors', method = 'GET') =>
    dispatch('fetch', {
      clientId: 'tab',
      request: { url: new URL(path, 'https://app.test').href, destination, mode, method },
    });
  return {
    dispatch,
    request,
    stores,
    server,
    registration,
    navigate,
    failPuts: () => (failPut = true),
    cacheName: `vuon-nha-files-${/VERSION = "(\w+)"/.exec(source)![1]!}`,
  };
}

describe('sw.js: cài, kích hoạt, phục vụ', () => {
  const start = () => runWorker(renderServiceWorker(dir));

  it('index.html trỏ tới file ngoài danh sách (deploy chen giữa lúc cài): cài thất bại', async () => {
    const sw = start();
    sw.server.set(
      '/index.html',
      () =>
        new Response('<script src="/assets/index-moi.js">', {
          headers: { 'Content-Type': 'text/html' },
        }),
    );
    await expect(sw.dispatch('install')).rejects.toThrow(/không thuộc bản build/);
    expect(sw.stores.size).toBe(0);
  });

  it('ghi kho lỗi: xoá kho dở; nhưng giữ kho đã có sẵn vì bản đang chạy có thể dùng nó', async () => {
    const fresh = start();
    fresh.failPuts();
    await expect(fresh.dispatch('install')).rejects.toThrow('hết bộ nhớ');
    expect(fresh.stores.size).toBe(0);

    const redeployed = start();
    redeployed.stores.set(redeployed.cacheName, new Map());
    redeployed.failPuts();
    await expect(redeployed.dispatch('install')).rejects.toThrow('hết bộ nhớ');
    expect([...redeployed.stores.keys()]).toEqual([redeployed.cacheName]);
  });

  it.each(['installing', 'waiting'] as const)(
    'kích hoạt khi có bản mới hơn đang %s: không xoá kho của nó, lần sau mới dọn',
    async (slot) => {
      const sw = start();
      await sw.dispatch('install');
      sw.stores.set('vuon-nha-files-moi-hon', new Map());
      sw.registration[slot] = {};
      await sw.dispatch('activate');
      expect(sw.stores.has('vuon-nha-files-moi-hon')).toBe(true);
      sw.registration[slot] = null;
      await sw.dispatch('activate');
      expect([...sw.stores.keys()]).toEqual([sw.cacheName]);
    },
  );

  it('FR-28: điều hướng và file đã lưu lấy từ kho; phần còn lại để nguyên cho mạng', async () => {
    const sw = start();
    await sw.dispatch('install');
    sw.server.clear();
    expect(await (await sw.request('/my-plants/1', 'document', 'navigate'))!.text()).toBe(
      FILES['index.html'],
    );
    expect(await (await sw.request('/assets/index-a1.js', 'script'))!.text()).toBe('app()');
    expect(await sw.request('/assets/khong-co.js', 'document', 'navigate')).toBeUndefined();
    expect(await sw.request('/sw.js', 'document', 'navigate')).toBeUndefined();
    expect(await sw.request('/du-lieu.json')).toBeUndefined();
    expect(await sw.request('/index.html', '', 'cors', 'POST')).toBeUndefined();
    expect(await sw.request('https://khac.test/index.html')).toBeUndefined();
  });

  it('tab đang tải dở bằng index.html cũ khi bản mới kích hoạt: mở lại trang nếu file cũ đã mất', async () => {
    const sw = start();
    await sw.dispatch('install');
    sw.server.set('/assets/con-tren-server.js', () => new Response('cũ'));
    expect((await sw.request('/assets/con-tren-server.js', 'script'))!.ok).toBe(true);
    expect(sw.navigate).not.toHaveBeenCalled();
    await sw.request('/assets/index-cu.js', 'script');
    expect(sw.navigate).toHaveBeenCalledExactlyOnceWith('https://app.test/today');
    expect(sw.stores.get(sw.cacheName)!.size).toBe(PATHS.length);
  });

  it('kho file đã mất: không mở lại trang, vì index.html lấy từ mạng có thể lại trỏ tới file không có', async () => {
    const sw = start();
    await sw.dispatch('install');
    sw.stores.clear();
    expect((await sw.request('/assets/index-moi.js', 'script'))!.status).toBe(404);
    expect(sw.navigate).not.toHaveBeenCalled();
  });
});
