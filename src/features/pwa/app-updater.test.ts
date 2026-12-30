import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppUpdater } from './app-updater';

/** Service worker giả, đủ cho các tình huống khó dựng đúng lúc trong trình duyệt thật. */
class FakeWorker extends EventTarget {
  state: ServiceWorkerState;
  onSkipWaiting = () => {};
  constructor(state: ServiceWorkerState) {
    super();
    this.state = state;
  }
  become(state: ServiceWorkerState) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
  postMessage = vi.fn((message: { type: string }) => {
    if (message.type === 'SKIP_WAITING') this.onSkipWaiting();
  });
}

class FakeRegistration extends EventTarget {
  installing: FakeWorker | null = null;
  waiting: FakeWorker | null = null;
  active: FakeWorker | null = null;
  update = vi.fn(async () => {});
  startInstall(): FakeWorker {
    this.installing = new FakeWorker('installing');
    this.dispatchEvent(new Event('updatefound'));
    return this.installing;
  }
  finishInstall(worker: FakeWorker) {
    this.installing = null;
    this.waiting = worker;
    worker.become('installed');
  }
}

class FakeContainer extends EventTarget {
  controller: FakeWorker | null = null;
  registration = new FakeRegistration();
  register = vi.fn(async () => this.registration);
  getRegistration = vi.fn(async (): Promise<FakeRegistration | undefined> => this.registration);
  /** Bản đang chờ kích hoạt và nhận quản lý trang này. */
  activate(worker: FakeWorker) {
    this.registration.waiting = null;
    this.registration.active = worker;
    worker.become('activating');
    this.controller = worker;
    this.dispatchEvent(new Event('controllerchange'));
    worker.become('activated');
  }
}

const flush = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

/** `installed`: SW đã chạy từ lần mở trước. */
async function setup({ installed = true } = {}) {
  const container = new FakeContainer();
  if (installed) {
    container.registration.active = new FakeWorker('activated');
    container.controller = container.registration.active;
  }
  const reload = vi.fn();
  const updater = createAppUpdater({
    container: container as unknown as ServiceWorkerContainer,
    reload,
  });
  const start = async () => {
    updater.start();
    await flush();
  };
  return { container, registration: container.registration, reload, updater, start };
}

describe('theo dõi bản mới (FR-31)', () => {
  it('đăng ký /sw.js không qua cache HTTP; đăng ký lỗi thì không ném', async () => {
    const { container, start } = await setup();
    container.register.mockRejectedValueOnce(new Error('bị chặn'));
    await start();
    expect(container.register).toHaveBeenCalledExactlyOnceWith('/sw.js', {
      scope: '/',
      updateViaCache: 'none',
    });
  });

  it('lần cài đầu tiên: không thông báo, không tải lại', async () => {
    const { container, registration, updater, reload, start } = await setup({ installed: false });
    await start();
    const worker = registration.startInstall();
    registration.finishInstall(worker);
    expect(updater.getState().notice).toBeNull();
    container.activate(worker);
    expect(updater.getState().notice).toBeNull();
    expect(reload).not.toHaveBeenCalled();
  });

  it('sau lần cài đầu, tab khác kích hoạt bản kế tiếp: vẫn báo', async () => {
    const { container, updater, start } = await setup({ installed: false });
    await start();
    container.activate(new FakeWorker('installed'));
    container.activate(new FakeWorker('installed'));
    expect(updater.getState().notice).toBe('updated-elsewhere');
  });

  it('bản mới đã chờ sẵn khi mở app: có thông báo', async () => {
    const { registration, updater, start } = await setup();
    registration.waiting = new FakeWorker('installed');
    await start();
    expect(updater.getState().notice).toBe('available');
  });

  it('bản mới cài lỗi: không thông báo', async () => {
    const { registration, updater, start } = await setup();
    await start();
    registration.startInstall().become('redundant');
    expect(updater.getState().notice).toBeNull();
  });

  it('"Để sau" ẩn cả phiên; tab khác cập nhật thì vẫn báo, không tự tải lại', async () => {
    const { container, registration, updater, reload, start } = await setup();
    await start();
    const worker = registration.startInstall();
    registration.finishInstall(worker);
    expect(updater.getState().notice).toBe('available');
    updater.dismiss();
    expect(updater.getState().notice).toBeNull();
    registration.finishInstall(registration.startInstall());
    expect(updater.getState().notice).toBeNull();
    container.activate(registration.waiting!);
    expect(updater.getState().notice).toBe('updated-elsewhere');
    expect(reload).not.toHaveBeenCalled();
  });

  it('kiểm bản mới khi quay lại app, tối đa mỗi giờ một lần', async () => {
    const { registration, start } = await setup();
    await start();
    const comeBack = () => document.dispatchEvent(new Event('visibilitychange'));
    comeBack();
    expect(registration.update).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60 * 60 * 1000);
    registration.update.mockRejectedValueOnce(new Error('mất mạng'));
    comeBack();
    comeBack();
    expect(registration.update).toHaveBeenCalledTimes(1);
  });
});

describe('reloadToLatest (FR-31.3, FR-32, AC-T8-9e)', () => {
  it('không có service worker: tải lại ngay', () => {
    const reload = vi.fn();
    void createAppUpdater({ container: undefined, reload }).reloadToLatest();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('chưa đăng ký SW nào: tải lại, không chờ', async () => {
    const { container, updater, reload } = await setup({ installed: false });
    container.getRegistration.mockResolvedValue(undefined);
    void updater.reloadToLatest();
    await flush();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('có bản đang chờ: kích hoạt xong mới tải lại, đúng một lần, không báo "tab khác"', async () => {
    const { container, registration, updater, reload, start } = await setup();
    const worker = new FakeWorker('installed');
    registration.waiting = worker;
    await start();
    void updater.reloadToLatest();
    void updater.reloadToLatest();
    await flush();
    expect(worker.postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'SKIP_WAITING' });
    expect(reload).not.toHaveBeenCalled();
    expect(updater.getState()).toEqual({ notice: 'available', reloading: true });
    container.activate(worker);
    expect(updater.getState().notice).toBe('available');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('chưa có bản chờ: kiểm bản mới, chờ cài xong, kích hoạt rồi tải lại', async () => {
    const { container, registration, updater, reload } = await setup();
    registration.update.mockImplementation(async () => {
      registration.startInstall();
    });
    void updater.reloadToLatest();
    await flush();
    const worker = registration.installing!;
    worker.onSkipWaiting = () => container.activate(worker);
    registration.finishInstall(worker);
    await vi.advanceTimersByTimeAsync(50);
    expect(worker.postMessage).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('bản đang chờ bị bản mới hơn thay chỗ giữa chừng: kích hoạt bản mới hơn', async () => {
    const { container, registration, updater, reload } = await setup();
    const older = new FakeWorker('installed');
    const newer = new FakeWorker('installed');
    registration.waiting = older;
    older.onSkipWaiting = () => {
      registration.waiting = newer;
      older.become('redundant');
    };
    newer.onSkipWaiting = () => container.activate(newer);
    void updater.reloadToLatest();
    await vi.advanceTimersByTimeAsync(50);
    expect(newer.postMessage).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['không có bản mới', async () => {}],
    ['mất mạng', () => Promise.reject(new Error('mất mạng'))],
  ])('%s: tải lại ngay', async (_label, update) => {
    const { registration, updater, reload } = await setup();
    registration.update.mockImplementation(update);
    void updater.reloadToLatest();
    await flush();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('chờ quá 5 giây: vẫn tải lại, và không tải lại lần nữa khi bản mới xong muộn', async () => {
    const { container, registration, updater, reload } = await setup();
    const worker = new FakeWorker('installed');
    registration.waiting = worker;
    void updater.reloadToLatest();
    await vi.advanceTimersByTimeAsync(4900);
    expect(reload).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(reload).toHaveBeenCalledTimes(1);
    container.activate(worker);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
