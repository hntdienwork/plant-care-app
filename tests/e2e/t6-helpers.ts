import type { Locator, Page } from '@playwright/test';
import type { E2eWindow } from './data-helpers';

// Tiện ích chung cho các spec T6. Việc từ mẫu (R2, R5, R6) phải seed qua hook vì nội dung thật chưa có mẫu việc.

export interface TaskRecord {
  id: string;
  plantId: string;
  type: string;
  title: string;
  stageKey: string | null;
  templateId: string | null;
  dueDate: string;
  occurrenceDate: string | null;
  status: string;
  autoSkipped: boolean;
  completedAt: string | null;
  origin: string;
}

export interface SeedTask {
  title: string;
  dueDate: string;
  type?: string;
}

/** Thêm việc của người dùng (không gắn giai đoạn) qua hook. Trả các id theo thứ tự. */
export async function seedTasks(page: Page, plantId: string, tasks: SeedTask[]): Promise<string[]> {
  return page.evaluate(
    async ({ plantId, tasks }) => {
      const repos = (window as E2eWindow).__PLANT_CARE_E2E__!;
      const created = await repos.careTasks.createMany(
        tasks.map((task) => ({
          type: 'other',
          ...task,
          plantId,
          templateId: null,
          stageKey: null,
          status: 'pending',
          completedAt: null,
          origin: 'user',
        })),
      );
      return created.map((task) => task.id);
    },
    { plantId, tasks },
  );
}

export async function tasksOf(page: Page, plantId: string): Promise<TaskRecord[]> {
  return page.evaluate(
    async (id) => (window as E2eWindow).__PLANT_CARE_E2E__!.careTasks.listByPlant(id),
    plantId,
  ) as Promise<unknown> as Promise<TaskRecord[]>;
}

export const group = (page: Page, name: 'overdue' | 'today' | 'upcoming') =>
  page.locator(`[data-task-group="${name}"] > li`);
export const taskItem = (page: Page, title: string): Locator =>
  page.locator('li[data-task-id]').filter({ has: page.getByText(title, { exact: true }) });
/** Nút thao tác theo chữ hiển thị (tên dễ tiếp cận dài hơn, gồm tên việc và tên cây). */
export const action = (item: Locator, label: string): Locator =>
  item.locator('[data-task-actions]').getByText(label, { exact: true });
export const badge = (page: Page) => page.locator('[data-badge]');
export const notices = (page: Page) => page.locator('[data-notice]');
export const undoButtons = (page: Page) => page.getByRole('button', { name: 'Hoàn tác' });
export const upcomingToggle = (page: Page) => page.getByRole('button', { name: /^Sắp tới/ });
