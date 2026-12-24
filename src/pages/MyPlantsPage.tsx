import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { MyPlantCard } from '../components/my-plants/MyPlantCard';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '../components/my-plants/buttons';
import { getPlant } from '../content/library';
import { useRepositories, type UserPlant } from '../data';
import { useSchedule } from '../features/schedule/schedule-context';
import { useDocumentTitle } from '../lib/useDocumentTitle';

type Tab = 'active' | 'history';

const TABS: ReadonlyArray<{ key: Tab; label: string }> = [
  { key: 'active', label: 'Đang trồng' },
  { key: 'history', label: 'Lịch sử' },
];

/** FR-18: `?tab=lich-su` là tab Lịch sử, mọi giá trị khác là Đang trồng. */
function tabFromParam(value: string | null): Tab {
  return value === 'lich-su' ? 'history' : 'active';
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; plants: UserPlant[]; thumbnails: ReadonlyMap<string, Blob> };

const compareDesc = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);

/** Đang trồng: ngày tạo mới nhất trước. Lịch sử: ngày kết thúc mới nhất trước (Q14). */
function splitPlants(plants: readonly UserPlant[]) {
  const active = plants
    .filter((p) => p.status === 'active')
    .sort((a, b) => compareDesc(a.createdAt, b.createdAt) || compareDesc(a.id, b.id));
  const history = plants
    .filter((p) => p.status !== 'active')
    .sort(
      (a, b) =>
        compareDesc(a.endedOn ?? '', b.endedOn ?? '') ||
        compareDesc(a.createdAt, b.createdAt) ||
        compareDesc(a.id, b.id),
    );
  return { active, history };
}

/** `/my-plants` (F05, FR-17 đến FR-22): danh sách cây theo 2 tab, trạng thái rỗng, lỗi đọc dữ liệu. */
export function MyPlantsPage() {
  useDocumentTitle('Cây của tôi');
  const repos = useRepositories();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const flash = (location.state as { flash?: unknown } | null)?.flash;
  const { today, version } = useSchedule().state;
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const tab = tabFromParam(searchParams.get('tab'));
  const baseId = useId();
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ active: null, history: null });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const plants = await repos.plants.list();
      const coverIds = plants.flatMap((p) => (p.coverPhotoId ? [p.coverPhotoId] : []));
      const photos = coverIds.length > 0 ? await repos.photos.getMany(coverIds) : [];
      const thumbnails = new Map(photos.map((photo) => [photo.id, photo.thumbnail]));
      return { plants, thumbnails };
    })().then(
      ({ plants, thumbnails }) => {
        if (!cancelled) setState({ kind: 'ready', plants, thumbnails });
      },
      () => {
        if (!cancelled) setState({ kind: 'error' });
      },
    );
    return () => {
      cancelled = true;
    };
    // `version`: đọc lại khi quay lại app hoặc lịch thay đổi (FR-17).
  }, [repos, version]);

  function selectTab(next: Tab, focus = false) {
    setSearchParams(next === 'history' ? { tab: 'lich-su' } : {}, { replace: true });
    if (focus) tabRefs.current[next]?.focus();
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      selectTab(tab === 'active' ? 'history' : 'active', true);
    }
  }

  const tabId = (key: Tab) => `${baseId}-tab-${key}`;
  const panelId = `${baseId}-panel`;

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Cây của tôi</h1>
        <Link to="/library" className={SECONDARY_BUTTON}>
          Thêm cây
        </Link>
      </div>

      {typeof flash === 'string' && (
        <p
          role="status"
          className="mt-3 rounded-lg bg-green-50 px-3 py-2 break-words text-green-900"
        >
          {flash}
        </p>
      )}

      <div
        role="tablist"
        aria-label="Danh sách cây"
        className="mt-4 flex gap-2 border-b border-slate-200"
      >
        {TABS.map(({ key, label }) => {
          const selected = key === tab;
          return (
            <button
              key={key}
              ref={(el) => {
                tabRefs.current[key] = el;
              }}
              type="button"
              role="tab"
              id={tabId(key)}
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(key)}
              onKeyDown={onTabKeyDown}
              className={[
                '-mb-px inline-flex min-h-11 min-w-11 items-center border-b-2 px-4 font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-green-800',
                selected
                  ? 'border-green-800 text-green-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900',
              ].join(' ')}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={panelId} aria-labelledby={tabId(tab)} className="mt-4">
        {state.kind === 'loading' && (
          <p role="status" className="text-slate-700">
            Đang tải danh sách cây...
          </p>
        )}
        {state.kind === 'error' && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 font-medium text-red-800">
            Không đọc được danh sách cây. Hãy tải lại trang để thử lại.
          </p>
        )}
        {state.kind === 'ready' && (
          <PlantList
            tab={tab}
            plants={splitPlants(state.plants)[tab]}
            thumbnails={state.thumbnails}
            today={today}
          />
        )}
      </div>
    </section>
  );
}

interface PlantListProps {
  tab: Tab;
  plants: UserPlant[];
  thumbnails: ReadonlyMap<string, Blob>;
  today: string;
}

function PlantList({ tab, plants, thumbnails, today }: PlantListProps) {
  if (plants.length === 0) {
    if (tab === 'history') {
      return <p className="text-slate-700">Chưa có cây nào đã kết thúc.</p>;
    }
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4">
        <p className="text-slate-700">Bạn chưa có cây nào.</p>
        <Link to="/library" className={`mt-3 ${PRIMARY_BUTTON}`}>
          Chọn cây trong thư viện
        </Link>
      </div>
    );
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2" data-plant-list={tab}>
      {plants.map((plant) => (
        <li key={plant.id} className="min-w-0">
          <MyPlantCard
            plant={plant}
            species={getPlant(plant.speciesSlug)}
            thumbnail={plant.coverPhotoId ? (thumbnails.get(plant.coverPhotoId) ?? null) : null}
            today={today}
          />
        </li>
      ))}
    </ul>
  );
}
