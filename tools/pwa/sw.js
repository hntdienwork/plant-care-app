/* global self, caches, clients, fetch, Response, URL */
/**
 * Service worker của Vườn Nhà (T8, FR-27 đến FR-33). Plugin `service-worker-plugin.ts` điền VERSION và FILES
 * lúc build rồi ghi ra `dist/sw.js`. URL `/sw.js` KHÔNG ĐƯỢC ĐỔI: đổi thì máy đã cài không nhận được bản mới.
 */
const VERSION = '__VERSION__';
/** Mọi file của bản build này, vd "/assets/index-abc.js". */
const FILES = ['__FILES__'];

/** Chỉ kho có tiền tố này là của SW. IndexedDB, localStorage và kho khác không bao giờ bị đụng tới. */
const CACHE_PREFIX = 'vuon-nha-files-';
const CACHE = CACHE_PREFIX + VERSION;
const INDEX = '/index.html';
const listed = new Set(FILES);

/** Lỗi thì cài thất bại, bản cũ tiếp tục phục vụ. Không gọi skipWaiting(): bản mới chờ người dùng đồng ý. */
self.addEventListener('install', (event) => event.waitUntil(precache()));

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  // claim(): trang của lần mở đầu tiên cũng được SW quản lý, nên bản sau phải chờ thay vì tự kích hoạt.
  event.waitUntil(removeOldCaches().then(() => clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const path = url.pathname;
  if (listed.has(path)) {
    event.respondWith(fromCache(path, request));
  } else if (request.mode === 'navigate') {
    if (!isFilePath(path)) event.respondWith(fromCache(INDEX, request));
  } else if (path.startsWith('/assets/') && ['script', 'style'].includes(request.destination)) {
    event.respondWith(fetchUnknownAsset(event));
  }
});

/** Đường dẫn luôn là file, giống nhóm không được rewrite trong vercel.json. */
function isFilePath(path) {
  return path.startsWith('/assets/') || path.startsWith('/icons/') || path === '/sw.js';
}

async function precache() {
  // Tải và kiểm hết rồi mới ghi, nên bản hỏng không đụng tới kho nào.
  const responses = await Promise.all(FILES.map(download));
  await checkIndex(responses[FILES.indexOf(INDEX)].clone());
  // Kho có thể đã có sẵn và đang được dùng: deploy lại đúng bản đang chạy trong lúc bản khác đang chờ.
  const existed = await caches.has(CACHE);
  try {
    const cache = await caches.open(CACHE);
    await Promise.all(FILES.map((path, i) => cache.put(path, responses[i])));
  } catch (error) {
    if (!existed) await caches.delete(CACHE);
    throw error;
  }
}

async function download(path) {
  // 'reload': bỏ qua cache HTTP, để không lưu nhầm file của bản trước.
  const response = await fetch(path, { cache: 'reload', mode: 'same-origin' });
  if (response.status !== 200) throw new Error(`${path}: HTTP ${response.status}`);
  const isHtml = (response.headers.get('Content-Type') ?? '').includes('text/html');
  if (isHtml !== (path === INDEX)) throw new Error(`${path}: sai loại nội dung`);
  // Trình duyệt từ chối dùng response đã qua chuyển hướng để trả lời điều hướng.
  return response.redirected
    ? new Response(await response.blob(), { headers: response.headers })
    : response;
}

/** Có bản deploy mới chen vào giữa lúc đang cài thì index.html trỏ tới file không có trong danh sách. */
async function checkIndex(response) {
  const assets = (await response.text()).match(/\/assets\/[^"'\s?#]+/g) ?? [];
  if (assets.length === 0 || assets.some((path) => !listed.has(path))) {
    throw new Error('index.html không thuộc bản build này');
  }
}

async function removeOldCaches() {
  const names = await caches.keys();
  // Một bản mới hơn nữa đang cài hoặc đang chờ: kho của nó có thể nằm trong `names`. Lần kích hoạt sau sẽ dọn.
  if (self.registration.installing || self.registration.waiting) return;
  const old = names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE);
  await Promise.all(old.map((name) => caches.delete(name)));
}

async function fromCache(path, request) {
  const cached = await caches.match(path, { cacheName: CACHE, ignoreVary: true });
  return cached ?? fetch(request);
}

/**
 * Trang chỉ xin file ngoài danh sách khi nó ĐANG TẢI bằng index.html của bản cũ đúng lúc bản này kích hoạt (mã
 * không tách lười nên trang đã tải xong không xin thêm). Mạng cũng không còn file đó thì mở lại trang, nếu không
 * trang sẽ trắng.
 */
async function fetchUnknownAsset(event) {
  const response = await fetch(event.request).catch(() => Response.error());
  if (!response.ok) event.waitUntil(reopen(event.clientId));
  return response;
}

/**
 * Chỉ mở lại khi index.html còn trong kho: bản đó chỉ trỏ tới file có trong danh sách nên không quay lại đây lần
 * nữa. Kho đã mất thì index.html lấy từ mạng, có thể lại trỏ tới file không có, mở lại sẽ lặp mãi.
 */
async function reopen(clientId) {
  try {
    if (!(await caches.match(INDEX, { cacheName: CACHE }))) return;
    const client = await clients.get(clientId);
    await client?.navigate(client.url);
  } catch {
    // Trang đã đóng hoặc trình duyệt không hỗ trợ: người dùng tự tải lại.
  }
}
