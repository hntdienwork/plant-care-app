/** Đăng ký service worker, theo dõi bản mới và tải lại trang đúng lúc (T8, FR-30 đến FR-32). */

const CHECK_INTERVAL_MS = 60 * 60 * 1000;
const ACTIVATION_TIMEOUT_MS = 5000;

export type UpdateNotice =
  /** Bản mới đã cài xong, chờ người dùng đồng ý. */
  | 'available'
  /** Tab khác đã chuyển sang bản mới. Tab này vẫn chạy mã cũ, đã tải đủ nên dùng bình thường. */
  | 'updated-elsewhere'
  | null;

export interface UpdaterState {
  notice: UpdateNotice;
  /** Đang kích hoạt bản mới rồi tải lại trang. */
  reloading: boolean;
}

export interface UpdaterEnvironment {
  /** undefined: trình duyệt không hỗ trợ service worker. */
  container: ServiceWorkerContainer | undefined;
  reload: () => void;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Chờ worker tới một trong các trạng thái, trả trạng thái đó. */
function reaches(worker: ServiceWorker, states: ServiceWorkerState[]): Promise<ServiceWorkerState> {
  return new Promise((resolve) => {
    const check = () => {
      if (!states.includes(worker.state)) return;
      worker.removeEventListener('statechange', check);
      resolve(worker.state);
    };
    worker.addEventListener('statechange', check);
    check();
  });
}

export function createAppUpdater({ container, reload }: UpdaterEnvironment) {
  let state: UpdaterState = { notice: null, reloading: false };
  const listeners = new Set<() => void>();
  let pending: ServiceWorker | null = null;
  let dismissed = false;
  let updatedElsewhere = false;
  let reloaded = false;

  function emit(reloading = state.reloading) {
    // Đang tải lại thì giữ nguyên thông báo, tránh nhấp nháy ngay trước khi trang đổi.
    const notice = state.reloading
      ? state.notice
      : updatedElsewhere
        ? 'updated-elsewhere'
        : pending !== null && !dismissed
          ? 'available'
          : null;
    if (notice === state.notice && reloading === state.reloading) return;
    state = { notice, reloading };
    for (const listener of listeners) listener();
  }

  function reloadOnce() {
    if (reloaded) return;
    reloaded = true;
    reload();
  }

  function watch(registration: ServiceWorkerRegistration) {
    const tracked = new WeakSet<ServiceWorker>();
    const track = (worker: ServiceWorker | null) => {
      if (worker === null || tracked.has(worker)) return;
      tracked.add(worker);
      const check = () => {
        // Chưa có bản nào đang chạy: đây là lần cài đầu tiên, không phải bản mới.
        if (worker.state === 'installed' && registration.active !== null) pending = worker;
        else if (pending === worker) pending = null;
        emit();
      };
      worker.addEventListener('statechange', check);
      check();
    };
    registration.addEventListener('updatefound', () => track(registration.installing));
    // Bản mới có thể đã chờ sẵn từ lần mở trước.
    track(registration.waiting);
    track(registration.installing);
  }

  /** Gọi một lần, ở bản phát hành. Lỗi thì app chạy như web thường. */
  function start() {
    if (!container) return;
    const serviceWorker = container;
    let controller = serviceWorker.controller;
    serviceWorker.addEventListener('controllerchange', () => {
      const previous = controller;
      controller = serviceWorker.controller;
      // Trước đó chưa có SW nào: lần cài đầu tiên vừa nhận quản lý trang này.
      if (previous === null || controller === null || state.reloading) return;
      updatedElsewhere = true;
      emit();
    });

    const register = () => {
      serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(
        (registration) => {
          watch(registration);
          checkWhenVisible(registration);
        },
        () => undefined,
      );
    };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
  }

  /** register() vừa kiểm bản mới một lần. App mở lâu ngày thì kiểm thêm khi quay lại, tối đa mỗi giờ một lần. */
  function checkWhenVisible(registration: ServiceWorkerRegistration) {
    let checkedAt = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      if (Math.abs(Date.now() - checkedAt) < CHECK_INTERVAL_MS) return;
      checkedAt = Date.now();
      registration.update().catch(() => undefined);
    });
  }

  /** Kích hoạt bản đang chờ. Chưa có thì kiểm bản mới và chờ nó cài xong. */
  async function activateLatest(serviceWorker: ServiceWorkerContainer, deadline: number) {
    const registration = await serviceWorker.getRegistration();
    if (!registration) return;
    if (!registration.waiting && !registration.installing) await registration.update();
    while (Date.now() < deadline) {
      const { waiting, installing } = registration;
      if (waiting) {
        waiting.postMessage({ type: 'SKIP_WAITING' });
        // 'redundant': một bản mới hơn vừa thay chỗ, xét lại từ đầu.
        if ((await reaches(waiting, ['activated', 'redundant'])) === 'activated') return;
      } else if (installing) {
        await reaches(installing, ['installed', 'activated', 'redundant']);
      } else {
        return;
      }
      // `registration` có thể được cập nhật sau sự kiện của worker một nhịp.
      await sleep(10);
    }
  }

  /**
   * Chuyển sang bản mới nhất nếu có rồi tải lại trang, đúng một lần. Chỉ tải lại mà không kích hoạt thì SW cũ vẫn
   * trả về app cũ. Không có SW thì tải lại ngay; chờ quá 5 giây thì vẫn tải lại.
   */
  async function reloadToLatest(): Promise<void> {
    if (state.reloading) return;
    emit(true);
    if (container) {
      const deadline = Date.now() + ACTIVATION_TIMEOUT_MS;
      await Promise.race([
        activateLatest(container, deadline).catch(() => undefined),
        sleep(ACTIVATION_TIMEOUT_MS),
      ]);
    }
    reloadOnce();
  }

  return {
    start,
    reloadToLatest,
    /** Tab khác đã kích hoạt bản mới: chỉ cần tải lại. */
    reloadNow: reloadOnce,
    dismiss: () => {
      dismissed = true;
      emit();
    },
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export type AppUpdater = ReturnType<typeof createAppUpdater>;

export const appUpdater = createAppUpdater({
  container: 'serviceWorker' in navigator ? navigator.serviceWorker : undefined,
  reload: () => window.location.reload(),
});
