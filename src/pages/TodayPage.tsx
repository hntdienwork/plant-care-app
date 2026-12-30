import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '../components/my-plants/buttons';
import { StageTransitionDialog } from '../components/my-plants/StageTransitionDialog';
import { BackupReminderBanner } from '../components/settings/BackupReminderBanner';
import { AddTaskDialog } from '../components/schedule/AddTaskDialog';
import { TaskItem, type TaskGroup } from '../components/schedule/TaskItem';
import type { GrowthStage, Plant } from '../content/index.ts';
import { useRepositories, type CareTask, type UserPlant } from '../data';
import { groupTasks } from '../domain/care-schedule';
import { saveErrorMessage, transitionStage } from '../features/my-plants/plant-service';
import { useSchedule } from '../features/schedule/schedule-context';
import { SAVE_FALLBACK } from '../features/schedule/schedule-store';
import { useDocumentTitle } from '../lib/useDocumentTitle';

interface PendingTransition {
  task: CareTask;
  plant: UserPlant;
  species: Plant;
  current: GrowthStage;
  next: GrowthStage;
}

/** `/today` (F06, F07, FR-18 đến FR-32): việc quá hạn, hôm nay và sắp tới của các cây đang trồng. */
export function TodayPage() {
  useDocumentTitle('Hôm nay');
  const repos = useRepositories();
  const { state, store, getSpecies, sourceMap } = useSchedule();
  const { today, status, plants, tasks, syncFailed, version } = state;
  const [upcomingOpen, setUpcomingOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [transition, setTransition] = useState<PendingTransition | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ taskIds: string[] } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const upcomingId = useId();

  // FR-14: vào trang thì đồng bộ lại lịch.
  useEffect(() => {
    void store.sync();
  }, [store]);

  // NFR-3: việc vừa xử lý rời danh sách thì focus sang việc kế tiếp, không còn thì về tiêu đề trang.
  useEffect(() => {
    if (!focusRequest) return;
    const active = document.activeElement;
    if (active !== null && active !== document.body && active.isConnected) return;
    const target = focusRequest.taskIds
      .map((id) => document.querySelector<HTMLElement>(`[data-task-toggle="${id}"]`))
      .find((element) => element !== null);
    (target ?? headingRef.current)?.focus();
  }, [focusRequest]);

  const groups = groupTasks(tasks, today);
  const plantById = new Map(plants.map((plant) => [plant.id, plant]));

  /** Các việc để nhận focus sau khi `task` rời danh sách: việc đứng sau rồi tới việc đứng trước. */
  function focusAfter(task: CareTask): string[] {
    const order = [
      ...groups.overdue,
      ...groups.today,
      ...(upcomingOpen ? groups.upcoming : []),
    ].map((t) => t.id);
    const index = order.indexOf(task.id);
    return [...order.slice(index + 1), ...order.slice(0, Math.max(0, index)).reverse()];
  }

  function handleAction(task: CareTask, action: (task: CareTask) => Promise<void>) {
    const taskIds = focusAfter(task);
    void action(task).then(() => setFocusRequest({ taskIds }));
  }

  function handleStageReady(task: CareTask, plant: UserPlant) {
    const species = getSpecies(plant.speciesSlug);
    const index = species?.stages.findIndex((s) => s.key === plant.currentStageKey) ?? -1;
    const current = species?.stages[index];
    const next = species?.stages[index + 1];
    if (species && current && next) setTransition({ task, plant, species, current, next });
  }

  const renderGroup = (list: CareTask[], group: TaskGroup) => (
    <ul className="mt-2 space-y-3" data-task-group={group}>
      {list.map((task) => {
        const plant = plantById.get(task.plantId);
        if (!plant) return null;
        return (
          <TaskItem
            key={task.id}
            task={task}
            plant={plant}
            species={getSpecies(plant.speciesSlug)}
            sourceMap={sourceMap}
            group={group}
            today={today}
            store={store}
            onAction={handleAction}
            onStageReady={handleStageReady}
          />
        );
      })}
    </ul>
  );

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold text-slate-900 focus:outline-none"
        >
          Hôm nay
        </h1>
        {plants.length > 0 && (
          <button type="button" className={SECONDARY_BUTTON} onClick={() => setAdding(true)}>
            Thêm việc
          </button>
        )}
      </div>

      <BackupReminderBanner
        today={today}
        version={version}
        onDismissed={() => headingRef.current?.focus()}
      />

      {status === 'loading' && (
        <p role="status" className="mt-4 text-slate-700">
          Đang tải việc hôm nay...
        </p>
      )}
      {syncFailed && (
        <div role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-red-800">
          <p className="font-medium">Chưa cập nhật được lịch việc.</p>
          <button
            type="button"
            className={`mt-2 ${SECONDARY_BUTTON}`}
            onClick={() => void store.sync()}
          >
            Thử lại
          </button>
        </div>
      )}

      {status === 'ready' && plants.length === 0 && (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-4">
          <p className="text-slate-700">Bạn chưa có cây nào đang trồng.</p>
          <Link to="/library" className={`mt-3 ${PRIMARY_BUTTON}`}>
            Chọn cây trong thư viện
          </Link>
        </div>
      )}

      {status === 'ready' && plants.length > 0 && (
        <>
          {groups.overdue.length === 0 && groups.today.length === 0 && (
            <p
              className="mt-4 rounded-xl bg-green-50 px-4 py-4 font-medium text-green-900"
              data-nothing-due
            >
              Hôm nay cây không cần gì, nghỉ ngơi nhé
            </p>
          )}
          {groups.overdue.length > 0 && (
            <TaskSection title="Quá hạn">{renderGroup(groups.overdue, 'overdue')}</TaskSection>
          )}
          {groups.today.length > 0 && (
            <TaskSection title="Hôm nay">{renderGroup(groups.today, 'today')}</TaskSection>
          )}
          {groups.upcoming.length > 0 && (
            <section className="mt-6">
              <h2>
                <button
                  type="button"
                  aria-expanded={upcomingOpen}
                  aria-controls={upcomingId}
                  onClick={() => setUpcomingOpen((open) => !open)}
                  className="-ml-2 inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg px-2 text-xl font-bold text-slate-900 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-green-800"
                >
                  Sắp tới ({groups.upcoming.length})
                  <svg
                    aria-hidden="true"
                    focusable="false"
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className={upcomingOpen ? 'rotate-180' : ''}
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
              </h2>
              <div id={upcomingId} hidden={!upcomingOpen}>
                {upcomingOpen && renderGroup(groups.upcoming, 'upcoming')}
              </div>
            </section>
          )}
          <WaterNote plants={plants} getSpecies={getSpecies} />
        </>
      )}

      {adding && (
        <AddTaskDialog
          plants={plants}
          today={today}
          onClose={() => setAdding(false)}
          onSave={async (input) => {
            await store.addTask(input);
            setAdding(false);
          }}
        />
      )}
      {transition && (
        <StageTransitionDialog
          current={transition.current}
          next={transition.next}
          onClose={() => setTransition(null)}
          errorMessage={(error) => saveErrorMessage(error, SAVE_FALLBACK)}
          onConfirm={async () => {
            const { task, plant, species, current } = transition;
            const taskIds = focusAfter(task);
            try {
              await transitionStage(repos, plant.id, species.stages, today, {
                expectedStageKey: current.key,
                completeTaskId: task.id,
                species,
              });
            } finally {
              await store.refresh();
            }
            setTransition(null);
            setFocusRequest({ taskIds });
          }}
        />
      )}
    </section>
  );
}

function TaskSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="text-xl font-bold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}

interface WaterNoteProps {
  plants: readonly UserPlant[];
  getSpecies: (slug: string) => Plant | undefined;
}

/** FR-23 (Q15): nói rõ cây nào chưa có lịch tưới tự động, để "không cần gì" không bị hiểu là không cần tưới. */
function WaterNote({ plants, getSpecies }: WaterNoteProps) {
  const species = new Map<string, Plant>();
  const names: string[] = [];
  for (const plant of plants) {
    const found = getSpecies(plant.speciesSlug);
    if (!found || found.water.frequency) continue;
    species.set(found.slug, found);
    names.push(plant.name);
  }
  if (names.length === 0) return null;
  return (
    <div className="mt-6 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700" data-water-note>
      <p className="break-words">Chưa có lịch tưới tự động cho: {names.join(', ')}.</p>
      <ul className="flex flex-wrap gap-x-4">
        {[...species.values()].map((item) => (
          <li key={item.slug}>
            <Link
              to={`/library/${item.slug}`}
              className="inline-flex min-h-11 items-center font-semibold text-green-800 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-green-800"
            >
              Xem cách tưới {item.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
