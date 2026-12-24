import { createContext, useContext, useSyncExternalStore } from 'react';
import type { Plant, Source } from '../../content/index.ts';
import type { ScheduleState, ScheduleStore } from './schedule-store';

export interface ScheduleContextValue {
  store: ScheduleStore;
  /** Nội dung cây dùng cho lịch và hướng dẫn (app thật: thư viện; test: fixture). */
  getSpecies: (slug: string) => Plant | undefined;
  sourceMap: ReadonlyMap<string, Source>;
}

export const ScheduleContext = createContext<ScheduleContextValue | null>(null);

/** Lịch việc dùng chung của app, bên trong `<ScheduleProvider>`. */
export function useSchedule(): ScheduleContextValue & { state: ScheduleState } {
  const context = useContext(ScheduleContext);
  if (!context) throw new Error('useSchedule() phải được dùng bên trong <ScheduleProvider>.');
  const state = useSyncExternalStore(context.store.subscribe, context.store.getState);
  return { ...context, state };
}

/** Như trên nhưng trả null khi không có provider (form dùng riêng lẻ thì không tạo lịch). */
export function useOptionalScheduleStore(): ScheduleStore | null {
  return useContext(ScheduleContext)?.store ?? null;
}
