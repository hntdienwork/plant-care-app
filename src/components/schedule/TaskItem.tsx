import { useId, useState } from 'react';
import type { Plant, Source } from '../../content/index.ts';
import type { CareTask, UserPlant } from '../../data';
import { isStageCheck, isStageSlow } from '../../domain/care-schedule';
import type { ScheduleStore } from '../../features/schedule/schedule-store';
import { GUIDE_MISSING_NOTE, STAGE_SLOW_NOTE, taskDueText } from '../../lib/my-plants-format';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '../my-plants/buttons';
import { TaskGuide } from './TaskGuide';
import { TaskTypeIcon } from './TaskTypeIcon';

export type TaskGroup = 'overdue' | 'today' | 'upcoming';

interface TaskItemProps {
  task: CareTask;
  plant: UserPlant;
  species: Plant | undefined;
  sourceMap: ReadonlyMap<string, Source>;
  group: TaskGroup;
  today: string;
  store: ScheduleStore;
  /** Bọc thao tác để trả focus về việc kế tiếp khi việc này rời danh sách. */
  onAction: (task: CareTask, action: (task: CareTask) => Promise<void>) => void;
  /** R4, nút [Đã có]: mở hộp thoại chuyển giai đoạn. */
  onStageReady: (task: CareTask, plant: UserPlant) => void;
}

/** FR-20, FR-21, FR-24, FR-27: một việc ở trang Hôm nay. */
export function TaskItem({
  task,
  plant,
  species,
  sourceMap,
  group,
  today,
  store,
  onAction,
  onStageReady,
}: TaskItemProps) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const due = taskDueText(task.dueDate, today);
  const name = (action: string) => `${action}: ${task.title}, ${plant.name}, ${due}`;

  const stages = species?.stages ?? [];
  const stageIndex = stages.findIndex((s) => s.key === plant.currentStageKey);
  const stageCheck = isStageCheck(task);
  const canTransition = stageIndex >= 0 && stageIndex < stages.length - 1;
  const slow = stageCheck && isStageSlow(stages, plant, today);

  const button = (label: string, className: string, onClick: () => void) => (
    <button type="button" className={className} aria-label={name(label)} onClick={onClick}>
      {label}
    </button>
  );
  const skipButton = button('Bỏ qua', SECONDARY_BUTTON, () => onAction(task, store.skip));

  return (
    <li
      data-task-id={task.id}
      data-task-type={task.type}
      className="rounded-xl border border-slate-200 bg-white p-3"
    >
      <button
        type="button"
        data-task-toggle={task.id}
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded((value) => !value)}
        className="flex min-h-11 w-full min-w-0 items-start gap-3 rounded-lg text-left hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
      >
        <TaskTypeIcon type={task.type} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold break-words text-slate-900" data-task-title>
            {task.title}
          </span>
          <span className="block text-sm break-words text-slate-700" data-task-plant>
            {plant.name}
          </span>
          <span
            data-task-due
            className={[
              'block text-sm font-medium',
              group === 'overdue' ? 'text-red-700' : 'text-slate-700',
            ].join(' ')}
          >
            {due}
          </span>
        </span>
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`mt-0.5 shrink-0 text-slate-600 ${expanded ? 'rotate-180' : ''}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {slow && (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950" data-stage-slow>
          {STAGE_SLOW_NOTE}
        </p>
      )}

      <div id={panelId} hidden={!expanded} className="mt-2">
        {expanded && <TaskGuide task={task} species={species} sourceMap={sourceMap} />}
      </div>

      {(!stageCheck || group !== 'upcoming') && (
        <div className="mt-3 flex flex-wrap gap-2" data-task-actions>
          {!stageCheck && (
            <>
              {button('Xong', PRIMARY_BUTTON, () => onAction(task, store.complete))}
              {skipButton}
              {group !== 'upcoming' &&
                button('Dời sang mai', SECONDARY_BUTTON, () => onAction(task, store.postpone))}
            </>
          )}
          {stageCheck && canTransition && (
            <>
              {button('Đã có', PRIMARY_BUTTON, () => onStageReady(task, plant))}
              {button('Chưa', SECONDARY_BUTTON, () => onAction(task, store.deferStageCheck))}
            </>
          )}
          {/* FR-30: cây mất nội dung thì không chuyển giai đoạn được, chỉ còn Bỏ qua. */}
          {stageCheck && !canTransition && skipButton}
        </div>
      )}
      {stageCheck && !stages[stageIndex] && !expanded && group !== 'upcoming' && (
        <p className="mt-2 text-sm text-slate-700" data-note>
          {GUIDE_MISSING_NOTE}
        </p>
      )}
    </li>
  );
}
