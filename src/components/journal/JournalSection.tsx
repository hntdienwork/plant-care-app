import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import type { GrowthStage } from '../../content/index.ts';
import { useRepositories, type JournalEntry, type Photo } from '../../data';
import { formatDisplayDate } from '../../domain/local-date';
import { useSchedule } from '../../features/schedule/schedule-context';
import { heightNumberText, journalPhotoAlt, UNKNOWN_STAGE } from '../../lib/journal-format';
import { SECONDARY_BUTTON } from '../my-plants/buttons';
import { JournalImage } from './JournalImage';
import { PhotoViewer } from './PhotoViewer';

const PAGE_SIZE = 20;

interface JournalSectionProps {
  plantId: string;
  /** Giai đoạn của loại cây, rỗng khi loại cây không còn trong thư viện. */
  stages: readonly GrowthStage[];
  /** Cây đang trồng. Cây đã kết thúc chỉ xem được (R7). */
  editable: boolean;
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | {
      kind: 'ready';
      /** Các mục đang hiện. */
      entries: JournalEntry[];
      hasMore: boolean;
      photos: ReadonlyMap<string, Photo>;
    };

/** FR-22, FR-23: dòng thời gian nhật ký ở trang chi tiết. Đọc dữ liệu riêng để lỗi không ảnh hưởng phần còn lại. */
export function JournalSection({ plantId, stages, editable }: JournalSectionProps) {
  const repos = useRepositories();
  const { version } = useSchedule().state;
  const navigate = useNavigate();
  const location = useLocation();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [viewer, setViewer] = useState<{ entry: JournalEntry; index: number } | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusEntryRef = useRef<number | null>(null);
  // Ảnh bất biến: giữ lại ảnh đã đọc để lần đọc lại không tạo object URL mới cho cùng một ảnh.
  const photoCache = useRef(new Map<string, Photo>());

  // FR-20: vừa lưu/xoá mục thì đưa phần này vào vùng nhìn thấy, chỉ một lần (tải lại trang thì không).
  const [reveal] = useState(
    () => (location.state as { showJournal?: unknown } | null)?.showJournal === true,
  );
  const revealedRef = useRef(false);
  useEffect(() => {
    if (reveal) void navigate('.', { replace: true, state: null });
    // Chỉ chạy khi vào trang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const all = await repos.journal.listByPlant(plantId);
      const entries = all.slice(0, limit);
      const cache = photoCache.current;
      const missing = new Set(entries.flatMap((e) => e.photoIds).filter((id) => !cache.has(id)));
      if (missing.size > 0) {
        for (const photo of await repos.photos.getMany([...missing])) cache.set(photo.id, photo);
      }
      return { entries, hasMore: all.length > limit, photos: new Map(cache) };
    })().then(
      (data) => {
        if (!cancelled) setState({ kind: 'ready', ...data });
      },
      () => {
        if (!cancelled) setState({ kind: 'error' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [repos, plantId, version, limit]);

  useEffect(() => {
    if (state.kind === 'loading') return;
    if (reveal && !revealedRef.current) {
      revealedRef.current = true;
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView?.();
    }
    // "Xem thêm" có thể biến mất sau khi bấm: đưa focus tới mục đầu tiên vừa thêm.
    if (focusEntryRef.current !== null) {
      const item = listRef.current?.children[focusEntryRef.current];
      focusEntryRef.current = null;
      if (item instanceof HTMLElement) item.focus();
    }
  }, [state, reveal]);

  return (
    <section className="mt-8" data-section="journal">
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="scroll-mt-4 text-xl font-bold text-slate-900 focus:outline-none"
      >
        Nhật ký
      </h2>
      <div className="mt-2 text-slate-700">
        {state.kind === 'loading' && <p>Đang tải nhật ký...</p>}
        {state.kind === 'error' && (
          <p role="alert">Không đọc được nhật ký. Hãy tải lại trang để thử lại.</p>
        )}
        {state.kind === 'ready' && state.entries.length === 0 && <p>Chưa có mục nhật ký nào.</p>}
        {state.kind === 'ready' && state.entries.length > 0 && (
          <ul ref={listRef} className="space-y-3" data-journal-entries>
            {state.entries.map((entry) => (
              <JournalItem
                key={entry.id}
                entry={entry}
                stageName={stages.find((s) => s.key === entry.stageKey)?.name ?? UNKNOWN_STAGE}
                photos={state.photos}
                editable={editable}
                onZoom={(index) => setViewer({ entry, index })}
              />
            ))}
          </ul>
        )}
        {state.kind === 'ready' && state.hasMore && (
          <button
            type="button"
            className={`mt-4 ${SECONDARY_BUTTON}`}
            onClick={() => {
              focusEntryRef.current = state.entries.length;
              setLimit(limit + PAGE_SIZE);
            }}
          >
            Xem thêm nhật ký
          </button>
        )}
      </div>
      {viewer && state.kind === 'ready' && (
        <PhotoViewer
          entry={viewer.entry}
          photos={state.photos}
          initialIndex={viewer.index}
          onClose={() => setViewer(null)}
        />
      )}
    </section>
  );
}

interface JournalItemProps {
  entry: JournalEntry;
  stageName: string;
  photos: ReadonlyMap<string, Photo>;
  editable: boolean;
  onZoom: (index: number) => void;
}

const THUMB = 'h-20 w-20 rounded-lg bg-slate-100';

function JournalItem({ entry, stageName, photos, editable, onZoom }: JournalItemProps) {
  const date = formatDisplayDate(entry.date);
  const total = entry.photoIds.length;
  const fallbackClassName = `flex ${THUMB} items-center p-1 text-xs text-slate-700`;
  return (
    <li
      tabIndex={-1}
      data-journal-entry={entry.id}
      className="rounded-xl border border-slate-200 bg-white p-3 focus-visible:outline-2 focus-visible:outline-green-800"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-slate-900" data-journal-date>
            {date}
          </p>
          <p className="text-sm break-words" data-journal-stage>
            {stageName}
          </p>
        </div>
        {editable && (
          <Link
            to={`/my-plants/${entry.plantId}/journal/${entry.id}/edit`}
            aria-label={`Sửa nhật ký ngày ${date}`}
            className="-my-1 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg px-2 font-semibold text-green-800 underline underline-offset-2 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-green-800"
          >
            Sửa
          </Link>
        )}
      </div>
      {entry.heightCm !== null && (
        <p className="mt-1" data-journal-height>
          Cao {heightNumberText(entry.heightCm)} cm
        </p>
      )}
      {entry.note !== '' && (
        <p className="mt-1 wrap-anywhere whitespace-pre-wrap text-slate-900" data-journal-note>
          {entry.note}
        </p>
      )}
      {total > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2" data-journal-photos>
          {entry.photoIds.map((id, index) => {
            const photo = photos.get(id);
            const alt = journalPhotoAlt(entry.date, index, total);
            if (!photo) {
              return (
                <li key={id}>
                  <JournalImage
                    blob={null}
                    alt={alt}
                    className=""
                    fallbackClassName={fallbackClassName}
                  />
                </li>
              );
            }
            return (
              <li key={id}>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => onZoom(index)}
                  className="block cursor-zoom-in rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
                >
                  <JournalImage
                    blob={photo.thumbnail}
                    alt={alt}
                    className={`${THUMB} object-cover`}
                    fallbackClassName={fallbackClassName}
                    width={80}
                    height={80}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}
