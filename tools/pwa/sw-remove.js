/* global self, caches, clients */
/**
 * Service worker tự gỡ, dùng khi `sw.js` có sự cố (README, mục "Gỡ service worker khi có sự cố").
 * Xoá kho file của app rồi huỷ đăng ký. Không đụng IndexedDB và localStorage nên dữ liệu còn nguyên.
 */
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => event.waitUntil(remove()));

async function remove() {
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => name.startsWith('vuon-nha-files-')).map((name) => caches.delete(name)),
  );
  // Tab đang mở thôi dùng SW cũ (file này không trả lời request nào).
  await clients.claim();
  await self.registration.unregister();
}
