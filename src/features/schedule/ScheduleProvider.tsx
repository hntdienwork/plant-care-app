import { useEffect, useMemo, type ReactNode } from 'react';
import type { Plant, Source } from '../../content/index.ts';
import { getPlant, getSourceMap } from '../../content/library';
import { useRepositories } from '../../data';
import { ScheduleContext } from './schedule-context';
import { ScheduleStore } from './schedule-store';

interface ScheduleProviderProps {
  children: ReactNode;
  /** Mặc định là thư viện của app. Test tiêm nội dung fixture. */
  getSpecies?: (slug: string) => Plant | undefined;
  sourceMap?: ReadonlyMap<string, Source>;
}

/** Tạo lịch việc dùng chung, đồng bộ khi mở app và theo dõi ngày (FR-14, FR-17). */
export function ScheduleProvider({
  children,
  getSpecies = getPlant,
  sourceMap = getSourceMap(),
}: ScheduleProviderProps) {
  const repos = useRepositories();
  const store = useMemo(() => new ScheduleStore(repos, getSpecies), [repos, getSpecies]);
  useEffect(() => store.start(), [store]);
  const value = useMemo(() => ({ store, getSpecies, sourceMap }), [store, getSpecies, sourceMap]);
  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>;
}
