import { useEffect, useId, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { GuideStep } from '../components/library/GuideStep';
import { DeletePlantDialog } from '../components/my-plants/DeletePlantDialog';
import { EndPlantDialog } from '../components/my-plants/EndPlantDialog';
import { PlantThumb } from '../components/my-plants/PlantThumb';
import { ProgressBar } from '../components/my-plants/ProgressBar';
import { StageTransitionDialog } from '../components/my-plants/StageTransitionDialog';
import {
  DANGER_OUTLINE_BUTTON,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from '../components/my-plants/buttons';
import type { GrowthStage, Plant } from '../content/index.ts';
import { getPlant } from '../content/library';
import { useRepositories, type CareTask, type UserPlant } from '../data';
import { groupTasks, isStageSlow } from '../domain/care-schedule';
import { compareLocalDates, formatDisplayDate } from '../domain/local-date';
import { transitionRefusal } from '../domain/plant-lifecycle';
import { expectedTransition, stageProgress } from '../domain/plant-progress';
import {
  deletePlant,
  endPlant,
  saveErrorMessage,
  transitionStage,
} from '../features/my-plants/plant-service';
import { useSchedule } from '../features/schedule/schedule-context';
import {
  dayCountText,
  dueDateText,
  expectedTransitionText,
  SPECIES_MISSING_NOTE,
  STAGE_MISSING_NOTE,
  STAGE_SLOW_NOTE,
  STATUS_LABELS,
} from '../lib/my-plants-format';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { NotFoundPage } from './NotFoundPage';

const UPCOMING_LIMIT = 5;
const SAVE_FALLBACK = 'Không lưu được thay đổi. Vui lòng thử lại.';

interface DetailData {
  plant: UserPlant;
  photo: Blob | null;
  /** Mọi việc pending của cây, sắp theo hạn. */
  pending: CareTask[];
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'error' }
  | { kind: 'ready'; data: DetailData };

/** `/my-plants/:plantId` (FR-26 đến FR-33). Đổi id thì dựng lại trang (key) để không lẫn dữ liệu cũ. */
export function PlantDetailPage() {
  const { plantId = '' } = useParams();
  return <PlantDetailLoader key={plantId} plantId={plantId} />;
}

function PlantDetailLoader({ plantId }: { plantId: string }) {
  const repos = useRepositories();
  const { today, version, status } = useSchedule().state;
  // Đợi lần đồng bộ đầu tiên để không thoáng hiện "chưa có việc" (đồng bộ lỗi vẫn hiện cây).
  const waiting = status === 'loading';
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  useEffect(() => {
    if (waiting) return;
    let cancelled = false;
    (async (): Promise<DetailData | null> => {
      const plant = await repos.plants.getById(plantId);
      if (!plant) return null;
      const [photo, pending] = await Promise.all([
        plant.coverPhotoId ? repos.photos.getById(plant.coverPhotoId) : Promise.resolve(null),
        repos.careTasks.listByPlant(plant.id, { status: ['pending'] }),
      ]);
      return { plant, photo: photo?.blob ?? null, pending };
    })().then(
      (data) => {
        if (cancelled) return;
        setState(data ? { kind: 'ready', data } : { kind: 'missing' });
      },
      () => {
        if (!cancelled) setState({ kind: 'error' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [repos, plantId, waiting, version]);

  switch (state.kind) {
    case 'loading':
      return (
        <p role="status" className="text-slate-700">
          Đang tải thông tin cây...
        </p>
      );
    case 'missing':
      return <NotFoundPage />;
    case 'error':
      return <LoadError />;
    case 'ready':
      return <PlantDetailView data={state.data} today={today} />;
  }
}

function LoadError() {
  useDocumentTitle('Không đọc được dữ liệu');
  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">Không đọc được dữ liệu</h1>
      <p role="alert" className="mt-2 text-slate-700">
        Không đọc được thông tin cây. Hãy tải lại trang để thử lại.
      </p>
      <Link to="/my-plants" className={`mt-4 ${SECONDARY_BUTTON}`}>
        Về Cây của tôi
      </Link>
    </section>
  );
}

function Section({ title, name, children }: { title: string; name: string; children: ReactNode }) {
  return (
    <section className="mt-8" data-section={name}>
      <h2 className="text-xl font-bold text-slate-900">{title}</h2>
      <div className="mt-2 space-y-2 text-slate-700">{children}</div>
    </section>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700" data-note>
      {children}
    </p>
  );
}

type OpenDialog = 'end' | 'delete' | null;

interface PlantDetailViewProps {
  data: DetailData;
  today: string;
}

function PlantDetailView({ data, today }: PlantDetailViewProps) {
  const { plant, photo, pending } = data;
  const { store } = useSchedule();
  // FR-31 (T5), FR-33: tối đa 5 việc từ hôm nay, việc quá hạn chỉ hiện số lượng.
  const upcoming = pending
    .filter((task) => compareLocalDates(task.dueDate, today) >= 0)
    .slice(0, UPCOMING_LIMIT);
  const overdueCount = groupTasks(pending, today).overdue.length;
  useDocumentTitle(plant.name);
  const repos = useRepositories();
  const navigate = useNavigate();
  const location = useLocation();
  const created = (location.state as { created?: unknown } | null)?.created === true;
  const [dialog, setDialog] = useState<OpenDialog>(null);
  // Giữ hai giai đoạn lúc mở hộp thoại: dữ liệu đọc lại không được đổi nội dung đang chờ xác nhận.
  const [transition, setTransition] = useState<{ current: GrowthStage; next: GrowthStage } | null>(
    null,
  );
  const reasonId = useId();
  const journalNoteId = useId();

  const species: Plant | undefined = getPlant(plant.speciesSlug);
  const stages = species?.stages ?? [];
  const stageIndex = stages.findIndex((s) => s.key === plant.currentStageKey);
  const stage = stageIndex >= 0 ? stages[stageIndex] : undefined;
  const nextStage = stageIndex >= 0 ? stages[stageIndex + 1] : undefined;
  const method = species?.plantingMethods.find((m) => m.key === plant.plantingMethod);
  const active = plant.status === 'active';
  const progress = stage ? stageProgress(stages, stage.key) : null;
  const expected = stage ? expectedTransition(stages, stage.key, plant.stageEnteredOn) : null;
  const isLastStage = stage !== undefined && nextStage === undefined;
  const refusal = active ? transitionRefusal(plant, stages, today) : 'not-active';
  const sourcesHref = species ? `/library/${species.slug}#nguon-tham-khao` : null;

  const refusalText =
    refusal === 'last-stage'
      ? 'Đây là giai đoạn cuối.'
      : refusal === 'not-started'
        ? 'Cây chưa tới ngày bắt đầu.'
        : refusal === 'unknown-stage'
          ? species
            ? STAGE_MISSING_NOTE
            : SPECIES_MISSING_NOTE
          : null;

  const sourcesLink = sourcesHref && (
    <Link
      to={sourcesHref}
      className="inline-flex min-h-11 items-center font-semibold text-green-800 underline underline-offset-2 hover:text-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
    >
      Xem nguồn tham khảo
    </Link>
  );

  return (
    <article data-plant-detail data-plant-status={plant.status}>
      <Link
        to="/my-plants"
        className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold text-green-800 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-green-800"
      >
        <span aria-hidden="true">←</span> Cây của tôi
      </Link>

      {created && (
        <div role="status" className="mt-2 rounded-lg bg-green-50 px-3 py-2 text-green-900">
          <p className="font-semibold">Đã thêm cây.</p>
          {stage?.steps[0] && <p>Bước tiếp theo: {stage.steps[0].title}</p>}
        </div>
      )}

      <header className="mt-2 flex items-start gap-4">
        <PlantThumb photo={photo} species={species} name={plant.name} size={96} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold break-words text-slate-900">{plant.name}</h1>
          {species ? (
            <p className="text-slate-700">
              Loại cây:{' '}
              <Link
                to={`/library/${species.slug}`}
                className="font-semibold text-green-800 underline underline-offset-2"
              >
                {species.name}
              </Link>
            </p>
          ) : (
            <p className="text-slate-700" data-species-missing>
              {SPECIES_MISSING_NOTE}
            </p>
          )}
          {method && <p className="text-slate-700">Cách trồng: {method.label}</p>}
          <p className="text-slate-700">Ngày bắt đầu: {formatDisplayDate(plant.startDate)}</p>
          {plant.location !== null && (
            <p className="break-words text-slate-700" data-location>
              Vị trí: {plant.location}
            </p>
          )}
        </div>
      </header>

      {active ? (
        <>
          <Section title="Tiến trình" name="progress">
            {stage ? (
              <>
                <p className="text-lg font-bold text-green-900" data-stage-name>
                  {stage.name}
                </p>
                {progress && <ProgressBar progress={progress} />}
                <p data-day-count>{dayCountText(plant.startDate, today)}</p>
                <p>Vào giai đoạn này ngày {formatDisplayDate(plant.stageEnteredOn)}</p>
                {expected && <p data-expected>{expectedTransitionText(expected)}</p>}
                {isStageSlow(stages, plant, today) && (
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-950" data-stage-slow>
                    {STAGE_SLOW_NOTE}
                  </p>
                )}
                {isLastStage && <p data-last-stage>Đây là giai đoạn cuối.</p>}
                <p>{stage.description}</p>
              </>
            ) : (
              <>
                <p data-day-count>{dayCountText(plant.startDate, today)}</p>
                <Note>{species ? STAGE_MISSING_NOTE : SPECIES_MISSING_NOTE}</Note>
              </>
            )}
          </Section>

          <div className="mt-6 flex flex-wrap gap-3" data-actions>
            <div className="flex flex-col">
              <button
                type="button"
                className={PRIMARY_BUTTON}
                disabled={refusal !== null}
                aria-describedby={refusalText ? reasonId : undefined}
                onClick={() => {
                  if (stage && nextStage) setTransition({ current: stage, next: nextStage });
                }}
              >
                Chuyển giai đoạn
              </button>
            </div>
            <Link to={`/my-plants/${plant.id}/edit`} className={SECONDARY_BUTTON}>
              Sửa
            </Link>
            <button type="button" className={SECONDARY_BUTTON} onClick={() => setDialog('end')}>
              Kết thúc
            </button>
            <button
              type="button"
              className={DANGER_OUTLINE_BUTTON}
              onClick={() => setDialog('delete')}
            >
              Xoá
            </button>
            <button
              type="button"
              className={SECONDARY_BUTTON}
              disabled
              aria-describedby={journalNoteId}
            >
              Ghi nhật ký
            </button>
          </div>
          <div className="mt-2 space-y-1 text-sm text-slate-600">
            {refusalText && (
              <p id={reasonId} data-transition-reason>
                {refusalText}
              </p>
            )}
            <p id={journalNoteId}>Tính năng nhật ký đang được xây dựng.</p>
          </div>

          {stage && (
            <Section title="Hướng dẫn giai đoạn hiện tại" name="guide">
              <h3 className="font-semibold text-slate-900">Dấu hiệu chuyển giai đoạn</h3>
              <ul className="list-disc pl-5" data-completion-signs>
                {stage.completionSigns.map((sign, i) => (
                  <li key={i}>{sign}</li>
                ))}
              </ul>
              <h3 className="pt-2 font-semibold text-slate-900">Các bước</h3>
              <ol className="space-y-2" data-stage-steps>
                {stage.steps.map((step, i) => (
                  <GuideStep key={i} step={step} index={i + 1} />
                ))}
              </ol>
              {stage.commonMistakes && (
                <div data-block="mistakes">
                  <h3 className="pt-2 font-semibold text-slate-900">Lỗi thường gặp</h3>
                  <ul className="list-disc pl-5">
                    {stage.commonMistakes.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {sourcesLink}
            </Section>
          )}

          {species && !species.water.frequency && (
            <Section title="Tưới nước" name="water">
              <Note>
                Chưa có lịch tưới tự động cho cây này.{' '}
                <Link
                  to={`/library/${species.slug}`}
                  className="font-semibold text-green-800 underline underline-offset-2"
                >
                  Xem cách tưới trong trang thư viện.
                </Link>
              </Note>
            </Section>
          )}

          <Section title="Việc sắp tới" name="upcoming">
            {overdueCount > 0 && (
              <p data-overdue-count>
                Có {overdueCount} việc quá hạn.{' '}
                <Link
                  to="/today"
                  className="inline-flex min-h-11 items-center font-semibold text-green-800 underline underline-offset-2"
                >
                  Xem việc hôm nay
                </Link>
              </p>
            )}
            {upcoming.length === 0 && overdueCount === 0 && (
              <p>Chưa có việc nào được lên lịch cho cây này.</p>
            )}
            {upcoming.length > 0 && (
              <ul className="space-y-2" data-upcoming-tasks>
                {upcoming.map((task) => (
                  <li
                    key={task.id}
                    data-task-id={task.id}
                    className="flex flex-wrap justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                  >
                    <span className="min-w-0 font-medium break-words text-slate-900">
                      {task.title}
                    </span>
                    <span className="text-slate-700" data-due>
                      {dueDateText(task.dueDate, today)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </>
      ) : (
        <>
          <Section title="Đã kết thúc" name="ended">
            <p>
              <span
                className="inline-block rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-800"
                data-status-label
              >
                {STATUS_LABELS[plant.status]}
              </span>
            </p>
            {plant.status === 'other' && plant.endReason !== null && (
              <p className="break-words" data-end-reason>
                Lý do: {plant.endReason}
              </p>
            )}
            {plant.endedOn && <p>Kết thúc ngày {formatDisplayDate(plant.endedOn)}</p>}
            <p>Giai đoạn lúc kết thúc: {stage ? stage.name : STAGE_MISSING_NOTE}</p>
          </Section>
          <div className="mt-6 flex flex-wrap items-center gap-3" data-actions>
            <button
              type="button"
              className={DANGER_OUTLINE_BUTTON}
              onClick={() => setDialog('delete')}
            >
              Xoá
            </button>
            {sourcesLink}
          </div>
        </>
      )}

      {transition && (
        <StageTransitionDialog
          current={transition.current}
          next={transition.next}
          onClose={() => setTransition(null)}
          errorMessage={(e) => saveErrorMessage(e, SAVE_FALLBACK)}
          onConfirm={async () => {
            try {
              await transitionStage(repos, plant.id, stages, today, {
                expectedStageKey: transition.current.key,
                ...(species ? { species } : {}),
              });
            } finally {
              // Bị từ chối thì trang đang hiện dữ liệu cũ (vd tab khác đã chuyển): cũng đọc lại.
              await store.refresh();
            }
            setTransition(null);
          }}
        />
      )}
      {dialog === 'end' && (
        <EndPlantDialog
          onClose={() => setDialog(null)}
          errorMessage={(e) => saveErrorMessage(e, SAVE_FALLBACK)}
          onConfirm={async (reason, note) => {
            await endPlant(repos, plant.id, reason, note, today);
            void store.refresh();
            void navigate('/my-plants?tab=lich-su');
          }}
        />
      )}
      {dialog === 'delete' && (
        <DeletePlantDialog
          plantName={plant.name}
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            await deletePlant(repos, plant.id);
            void navigate('/my-plants', {
              replace: true,
              state: { flash: `Đã xoá cây ${plant.name}.` },
            });
            void store.refresh();
          }}
        />
      )}
    </article>
  );
}
