import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { CoverPhotoField, type ImageProcessor } from '../components/my-plants/CoverPhotoField';
import { FieldError } from '../components/my-plants/FieldError';
import { PRIMARY_BUTTON, SECONDARY_BUTTON, inputClass } from '../components/my-plants/buttons';
import { useRepositories, type UserPlant } from '../data';
import { validateLocation, validatePlantName } from '../domain/plant-form';
import { editPlant, saveErrorMessage, type CoverChange } from '../features/my-plants/plant-service';
import { processImageFile, type ProcessedImage } from '../lib/image-resize';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { NotFoundPage } from './NotFoundPage';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'error' }
  | { kind: 'ready'; plant: UserPlant; photo: Blob | null };

/** `/my-plants/:plantId/edit` (FR-44 đến FR-46, Q15): sửa tên, vị trí, ảnh đại diện của cây đang trồng. */
export function EditPlantPage() {
  const { plantId = '' } = useParams();
  return <EditPlantLoader key={plantId} plantId={plantId} />;
}

function EditPlantLoader({ plantId }: { plantId: string }) {
  const repos = useRepositories();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const plant = await repos.plants.getById(plantId);
      if (!plant) return null;
      const photo = plant.coverPhotoId ? await repos.photos.getById(plant.coverPhotoId) : null;
      return { plant, photo: photo?.thumbnail ?? null };
    })().then(
      (data) => {
        if (cancelled) return;
        setState(data ? { kind: 'ready', ...data } : { kind: 'missing' });
      },
      () => {
        if (!cancelled) setState({ kind: 'error' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [repos, plantId]);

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
      return (
        <EditShell plantId={plantId}>
          <p role="alert" className="mt-2 text-slate-700">
            Không đọc được thông tin cây. Hãy tải lại trang để thử lại.
          </p>
        </EditShell>
      );
    case 'ready':
      if (state.plant.status !== 'active') {
        return (
          <EditShell plantId={plantId}>
            <p className="mt-2 text-slate-700">Cây đã kết thúc, không sửa được.</p>
          </EditShell>
        );
      }
      return <EditPlantForm plant={state.plant} currentPhoto={state.photo} />;
  }
}

function EditShell({ plantId, children }: { plantId: string; children: ReactNode }) {
  useDocumentTitle('Sửa cây');
  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">Sửa cây</h1>
      {children}
      <Link to={`/my-plants/${plantId}`} className={`mt-4 ${SECONDARY_BUTTON}`}>
        Về trang chi tiết cây
      </Link>
    </section>
  );
}

type Field = 'name' | 'location';
type Errors = { [K in Field]?: string | undefined };

interface EditPlantFormProps {
  plant: UserPlant;
  /** Thumbnail ảnh đại diện hiện tại, nếu có. */
  currentPhoto: Blob | null;
  processImage?: ImageProcessor;
}

type PhotoState =
  { kind: 'keep' } | { kind: 'remove' } | { kind: 'replace'; image: ProcessedImage };

export function EditPlantForm({
  plant,
  currentPhoto,
  processImage = processImageFile,
}: EditPlantFormProps) {
  useDocumentTitle('Sửa cây');
  const repos = useRepositories();
  const navigate = useNavigate();
  const nameId = useId();
  const locationId = useId();
  const [name, setName] = useState(plant.name);
  const [location, setLocation] = useState(plant.location ?? '');
  const [photo, setPhoto] = useState<PhotoState>({ kind: 'keep' });
  const [photoBusy, setPhotoBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const savingRef = useRef(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const locationRef = useRef<HTMLInputElement>(null);

  const validate = (field: Field) => {
    const result = field === 'name' ? validatePlantName(name) : validateLocation(location);
    return result.ok ? undefined : result.error;
  };

  const preview =
    photo.kind === 'replace' ? photo.image.blob : photo.kind === 'keep' ? currentPhoto : null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current || photoBusy) return;
    const next: Errors = { name: validate('name'), location: validate('location') };
    setErrors(next);
    if (next.name) {
      nameRef.current?.focus();
      return;
    }
    if (next.location) {
      locationRef.current?.focus();
      return;
    }
    const nameResult = validatePlantName(name);
    const locationResult = validateLocation(location);
    if (!nameResult.ok || !locationResult.ok) return;
    const cover: CoverChange =
      photo.kind === 'replace' ? { kind: 'replace', photo: photo.image } : { kind: photo.kind };

    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      await editPlant(repos, plant.id, {
        name: nameResult.value,
        location: locationResult.value,
        cover,
      });
      void navigate(`/my-plants/${plant.id}`, { replace: true });
    } catch (error) {
      savingRef.current = false;
      setSaving(false);
      setSaveError(saveErrorMessage(error, 'Không lưu được thay đổi. Vui lòng thử lại.'));
    }
  }

  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">Sửa cây</h1>
      <form noValidate onSubmit={(event) => void handleSubmit(event)} className="mt-4">
        <div data-field="name">
          <label htmlFor={nameId} className="text-sm font-semibold text-slate-900">
            Tên cây
          </label>
          <input
            ref={nameRef}
            id={nameId}
            type="text"
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={() => setErrors((e) => ({ ...e, name: validate('name') }))}
            aria-invalid={errors.name ? 'true' : undefined}
            aria-describedby={errors.name ? `${nameId}-error` : undefined}
            className={inputClass(Boolean(errors.name))}
          />
          <FieldError id={`${nameId}-error`} message={errors.name} />
        </div>

        <div className="mt-5" data-field="location">
          <label htmlFor={locationId} className="text-sm font-semibold text-slate-900">
            Vị trí (tuỳ chọn)
          </label>
          <input
            ref={locationRef}
            id={locationId}
            type="text"
            autoComplete="off"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            onBlur={() => setErrors((e) => ({ ...e, location: validate('location') }))}
            aria-invalid={errors.location ? 'true' : undefined}
            aria-describedby={errors.location ? `${locationId}-error` : undefined}
            className={inputClass(Boolean(errors.location))}
          />
          <FieldError id={`${locationId}-error`} message={errors.location} />
        </div>

        <CoverPhotoField
          preview={preview}
          plantName={plant.name}
          processImage={processImage}
          onSelect={(image) => setPhoto({ kind: 'replace', image })}
          onRemove={() => setPhoto({ kind: 'remove' })}
          onBusyChange={setPhotoBusy}
          disabled={saving}
        />

        {saveError && (
          <p role="alert" className="mt-5 rounded-lg bg-red-50 px-3 py-2 font-medium text-red-800">
            {saveError}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="submit"
            className={PRIMARY_BUTTON}
            disabled={saving || photoBusy}
            // Giữ focus ở trường đang nhập khi nhấn nút: nếu trường mất focus trước, lỗi kiểm-khi-rời-trường
            // hiện ra làm nút dịch xuống và cú bấm trượt khỏi nút.
            onMouseDown={(event) => event.preventDefault()}
          >
            {saving ? 'Đang lưu...' : 'Lưu'}
          </button>
          <Link to={`/my-plants/${plant.id}`} className={SECONDARY_BUTTON}>
            Huỷ
          </Link>
        </div>
      </form>
    </section>
  );
}
