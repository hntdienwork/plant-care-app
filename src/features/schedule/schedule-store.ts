/**
 * Trạng thái lịch việc dùng chung cho cả app (T6): "hôm nay", việc cần làm, badge và thông báo hoàn tác.
 * Nằm ngoài React để thao tác và bộ đếm giờ không phụ thuộc trang đang mở. UI đọc qua `useSchedule()`.
 */
import type { CareTask, DataRepositories, UserPlant } from '../../data';
import { UPCOMING_DAYS, type ScheduleSpeciesLike } from '../../domain/care-schedule';
import { addDays, formatDisplayDate } from '../../domain/local-date';
import { todayLocalDate } from '../../lib/today';
import { saveErrorMessage } from '../my-plants/plant-service';
import {
  addUserTask,
  completeTask,
  deferStageCheck,
  postponeTask,
  skipTask,
  syncAllSchedules,
  type AddTaskInput,
  type SpeciesLookup,
} from './schedule-service';

/** FR-26: thời gian hiện nút "Hoàn tác" (và các thông báo khác). */
export const NOTICE_MS = 8000;
/** Kiểm tra ngày ít nhất mỗi phút: bộ đếm dài bị dừng khi máy ngủ. */
const DAY_CHECK_MS = 60_000;

export const SAVE_FALLBACK = 'Không lưu được thay đổi. Vui lòng thử lại.';
export const UNDO_REFUSED = 'Không hoàn tác được vì cây đã thay đổi.';

export interface Notice {
  id: number;
  tone: 'info' | 'error';
  message: string;
  /** Có giá trị thì thông báo có nút "Hoàn tác" cho việc này. */
  undoTaskId: string | null;
}

export interface ScheduleState {
  /** Ngày theo múi giờ thiết bị, tự cập nhật khi qua nửa đêm (FR-17). */
  today: string;
  /** `loading` tới khi lần đồng bộ đầu tiên xong. `error`: chưa đọc được dữ liệu lần nào. */
  status: 'loading' | 'ready' | 'error';
  /** Cây đang trồng. */
  plants: readonly UserPlant[];
  /** Việc pending của cây đang trồng, hạn tới hôm nay + 3. */
  tasks: readonly CareTask[];
  /** Lần đồng bộ gần nhất có lỗi (FR-16). */
  syncFailed: boolean;
  /** Tăng mỗi lần đọc lại dữ liệu. Trang tự đọc dữ liệu riêng thì đọc lại theo số này. */
  version: number;
  notices: readonly Notice[];
}

export class ScheduleStore {
  private state: ScheduleState;
  private readonly listeners = new Set<() => void>();
  private readonly busyTasks = new Set<string>();
  private readonly noticeTimers = new Map<number, ReturnType<typeof setTimeout>>();
  private dayTimer: ReturnType<typeof setTimeout> | undefined;
  private noticeId = 0;
  private loadId = 0;
  private syncTail: Promise<void> = Promise.resolve();
  private queuedSync: Promise<void> | null = null;

  constructor(
    private readonly repos: DataRepositories,
    private readonly getSpecies: SpeciesLookup<ScheduleSpeciesLike>,
  ) {
    this.state = {
      today: todayLocalDate(),
      status: 'loading',
      plants: [],
      tasks: [],
      syncFailed: false,
      version: 0,
      notices: [],
    };
  }

  getState = (): ScheduleState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private setState(patch: Partial<ScheduleState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) listener();
  }

  /** Đồng bộ lần đầu và theo dõi ngày. Trả hàm dừng. */
  start(): () => void {
    const onVisible = () => {
      // Quay lại app: dữ liệu có thể đã đổi ở tab khác nên luôn đọc lại (FR-17).
      if (document.visibilityState === 'visible' && !this.checkDay()) void this.refresh();
    };
    const onFocus = () => void this.checkDay();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);
    this.scheduleDayCheck();
    void this.sync();
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
      clearTimeout(this.dayTimer);
      for (const timer of this.noticeTimers.values()) clearTimeout(timer);
      this.noticeTimers.clear();
    };
  }

  private scheduleDayCheck(): void {
    clearTimeout(this.dayTimer);
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const wait = Math.min(midnight.getTime() - now.getTime() + 10, DAY_CHECK_MS);
    this.dayTimer = setTimeout(() => {
      this.checkDay();
      this.scheduleDayCheck();
    }, wait);
  }

  /** Tính lại "hôm nay". Ngày đổi thì cập nhật và đồng bộ lịch. Trả true nếu ngày đã đổi. */
  private checkDay(): boolean {
    const today = todayLocalDate();
    if (today === this.state.today) return false;
    this.setState({ today });
    void this.sync();
    return true;
  }

  /** Đồng bộ lịch rồi đọc lại. Các lần gọi chạy lần lượt, lần gọi khi đã có một lượt đang chờ thì dùng chung. */
  sync = (): Promise<void> => {
    if (this.queuedSync) return this.queuedSync;
    const run = this.syncTail.then(async () => {
      this.queuedSync = null;
      let syncFailed: boolean;
      try {
        const failed = await syncAllSchedules(this.repos, this.getSpecies, this.state.today);
        syncFailed = failed > 0;
      } catch {
        syncFailed = true;
      }
      await this.load({ syncFailed });
    });
    this.queuedSync = run;
    this.syncTail = run;
    return run;
  };

  /** Đọc lại dữ liệu sau khi việc hoặc cây thay đổi. */
  refresh = (): Promise<void> => this.load({});

  private async load(patch: Partial<ScheduleState>): Promise<void> {
    const loadId = ++this.loadId;
    try {
      const [plants, pending] = await Promise.all([
        this.repos.plants.list({ status: ['active'] }),
        this.repos.careTasks.listByDueDate({
          to: addDays(this.state.today, UPCOMING_DAYS),
          status: ['pending'],
        }),
      ]);
      // Lần đọc mới hơn đã bắt đầu: bỏ dữ liệu cũ, vẫn giữ kết quả đồng bộ.
      if (loadId !== this.loadId) {
        if (Object.keys(patch).length > 0) this.setState(patch);
        return;
      }
      const active = new Set(plants.map((plant) => plant.id));
      this.setState({
        ...patch,
        status: 'ready',
        plants,
        tasks: pending.filter((task) => active.has(task.plantId)),
        version: this.state.version + 1,
      });
    } catch {
      this.setState({
        syncFailed: true,
        status: this.state.status === 'ready' ? 'ready' : 'error',
      });
    }
  }

  private async act(
    task: CareTask,
    change: () => Promise<CareTask | null>,
    notice: (updated: CareTask) => Pick<Notice, 'message' | 'undoTaskId'>,
  ): Promise<void> {
    if (this.busyTasks.has(task.id)) return;
    this.busyTasks.add(task.id);
    try {
      const updated = await change();
      await this.refresh();
      if (updated) this.addNotice({ tone: 'info', ...notice(updated) });
    } catch (error) {
      await this.refresh();
      this.addNotice({
        tone: 'error',
        message: saveErrorMessage(error, SAVE_FALLBACK),
        undoTaskId: null,
      });
    } finally {
      this.busyTasks.delete(task.id);
    }
  }

  complete = (task: CareTask): Promise<void> =>
    this.act(
      task,
      () => completeTask(this.repos, task),
      () => ({ message: `Đã xong: ${task.title}`, undoTaskId: task.id }),
    );

  skip = (task: CareTask): Promise<void> =>
    this.act(
      task,
      () => skipTask(this.repos, task),
      () => ({ message: `Đã bỏ qua: ${task.title}`, undoTaskId: task.id }),
    );

  postpone = (task: CareTask): Promise<void> =>
    this.act(
      task,
      () => postponeTask(this.repos, task, todayLocalDate()),
      (updated) => ({
        message: `Đã dời sang ${formatDisplayDate(updated.dueDate)}: ${task.title}`,
        undoTaskId: null,
      }),
    );

  deferStageCheck = (task: CareTask): Promise<void> =>
    this.act(
      task,
      () => deferStageCheck(this.repos, task, todayLocalDate()),
      (updated) => ({
        message: `Sẽ nhắc kiểm tra lại vào ${formatDisplayDate(updated.dueDate)}.`,
        undoTaskId: null,
      }),
    );

  /** FR-32. Lỗi thì ném lại để hộp thoại giữ dữ liệu đã nhập. */
  addTask = async (input: AddTaskInput): Promise<void> => {
    const task = await addUserTask(this.repos, input);
    await this.refresh();
    this.addNotice({
      tone: 'info',
      message: `Đã thêm việc cho ngày ${formatDisplayDate(task.dueDate)}.`,
      undoTaskId: null,
    });
  };

  /** Thông báo kết quả không có Hoàn tác (vd "Đã lưu nhật ký." của T7). Không hiện lại khi tải lại trang. */
  notify = (message: string): void => this.addNotice({ tone: 'info', message, undoTaskId: null });

  /** FR-26. Gỡ thông báo ngay nên bấm nhiều lần chỉ có một tác dụng. */
  undo = async (noticeId: number): Promise<void> => {
    const notice = this.state.notices.find((n) => n.id === noticeId);
    if (!notice?.undoTaskId) return;
    this.dismissNotice(noticeId);
    try {
      const restored = await this.repos.careTasks.restorePending(notice.undoTaskId);
      await this.refresh();
      if (!restored) this.addNotice({ tone: 'info', message: UNDO_REFUSED, undoTaskId: null });
    } catch (error) {
      // Lỗi lưu: trả lại nút Hoàn tác để người dùng thử lại.
      this.addNotice({
        tone: 'error',
        message: `${saveErrorMessage(error, SAVE_FALLBACK)} (${notice.message})`,
        undoTaskId: notice.undoTaskId,
      });
    }
  };

  private addNotice(notice: Omit<Notice, 'id'>): void {
    const id = ++this.noticeId;
    this.setState({ notices: [...this.state.notices, { ...notice, id }] });
    this.noticeTimers.set(
      id,
      setTimeout(() => this.dismissNotice(id), NOTICE_MS),
    );
  }

  private dismissNotice(id: number): void {
    clearTimeout(this.noticeTimers.get(id));
    this.noticeTimers.delete(id);
    this.setState({ notices: this.state.notices.filter((n) => n.id !== id) });
  }
}
