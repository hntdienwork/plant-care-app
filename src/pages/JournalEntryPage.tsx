import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { JournalForm } from '../components/journal/JournalForm';
import type { JournalPhotoItem } from '../components/journal/JournalPhotosField';
import type { ImageProcessor } from '../components/my-plants/CoverPhotoField';
import { SECONDARY_BUTTON } from '../components/my-plants/buttons';
import { useRepositories, type JournalEntry, type UserPlant } from '../data';
import { PLANT_ENDED_MESSAGE } from '../features/journal/journal-service';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { NotFoundPage } from './NotFoundPage';

interface PageProps {
  /** Xử lý ảnh (mặc định processImageFile). Test tiêm hàm giả. */
  processImage?: ImageProcessor;
}

/** `/my-plants/:plantId/journal/new` (FR-2). */
export function NewJournalEntryPage(props: PageProps) {
  const { plantId = '' } = useParams();
  return <JournalEntryLoader key={plantId} plantId={plantId} entryId={null} {...props} />;
}

/** `/my-plants/:plantId/journal/:entryId/edit` (FR-2). */
export function EditJournalEntryPage(props: PageProps) {
  const { plantId = '', entryId = '' } = useParams();
  return (
    <JournalEntryLoader
      key={`${plantId}/${entryId}`}
      plantId={plantId}
      entryId={entryId}
      {...props}
    />
  );
}

interface JournalEntryData {
  plant: UserPlant;
  entry: JournalEntry | null;
  savedPhotos: JournalPhotoItem[];
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'error' }
  | ({ kind: 'ready' } & JournalEntryData);

interface LoaderProps extends PageProps {
  plantId: string;
  /** null khi ghi mục mới. */
  entryId: string | null;
}

function JournalEntryLoader({ plantId, entryId, processImage }: LoaderProps) {
  const repos = useRepositories();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const title = entryId === null ? 'Ghi nhật ký' : 'Sửa nhật ký';

  // Link "Sửa" nằm sâu trong trang chi tiết: mở form thì về đầu trang.
  useEffect(() => {
    if (window.scrollY > 0) window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async (): Promise<JournalEntryData | null> => {
      const plant = await repos.plants.getById(plantId);
      if (!plant) return null;
      if (entryId === null) return { plant, entry: null, savedPhotos: [] };
      const entry = await repos.journal.getById(entryId);
      if (!entry || entry.plantId !== plant.id) return null;
      const photos = new Map(
        (await repos.photos.getMany(entry.photoIds)).map((photo) => [photo.id, photo]),
      );
      const savedPhotos = entry.photoIds.map((id): JournalPhotoItem => {
        return { kind: 'saved', key: id, id, thumbnail: photos.get(id)?.thumbnail ?? null };
      });
      return { plant, entry, savedPhotos };
    })().then(
      (data) => {
        if (!cancelled) setState(data ? { kind: 'ready', ...data } : { kind: 'missing' });
      },
      () => {
        if (!cancelled) setState({ kind: 'error' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [repos, plantId, entryId]);

  switch (state.kind) {
    case 'loading':
      return (
        <p role="status" className="text-slate-700">
          Đang tải nhật ký...
        </p>
      );
    case 'missing':
      return <NotFoundPage />;
    case 'error':
      return (
        <Shell title={title}>
          <p role="alert" className="mt-2 text-slate-700">
            Không đọc được dữ liệu nhật ký. Hãy tải lại trang để thử lại.
          </p>
          <BackLink plantId={plantId} />
        </Shell>
      );
    case 'ready':
      return (
        <Shell title={title}>
          <p className="mt-1 break-words text-slate-700">
            Cây: <strong>{state.plant.name}</strong>
          </p>
          {state.plant.status === 'active' ? (
            <JournalForm
              plant={state.plant}
              entry={state.entry}
              savedPhotos={state.savedPhotos}
              {...(processImage ? { processImage } : {})}
            />
          ) : (
            <>
              <p className="mt-2 text-slate-700">{PLANT_ENDED_MESSAGE}</p>
              <BackLink plantId={plantId} />
            </>
          )}
        </Shell>
      );
  }
}

function Shell({ title, children }: { title: string; children: ReactNode }) {
  useDocumentTitle(title);
  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      {children}
    </section>
  );
}

function BackLink({ plantId }: { plantId: string }) {
  return (
    <Link to={`/my-plants/${plantId}`} className={`mt-4 ${SECONDARY_BUTTON}`}>
      Về trang chi tiết cây
    </Link>
  );
}
