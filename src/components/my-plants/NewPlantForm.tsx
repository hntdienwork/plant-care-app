import { useId, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import type { Plant } from '../../content/index.ts';
import { useRepositories } from '../../data';
import { initialStageEnteredOn, planInitialStage } from '../../domain/plant-progress';
import {
  startDateBounds,
  validateLocation,
  validatePlantName,
  validateStartDate,
  type FieldResult,
} from '../../domain/plant-form';
import { createPlant, saveErrorMessage } from '../../features/my-plants/plant-service';
import { useOptionalScheduleStore } from '../../features/schedule/schedule-context';
import { processImageFile, type ProcessedImage } from '../../lib/image-resize';
import { todayLocalDate } from '../../lib/today';
import { PlantIllustration } from '../library/PlantIllustration';
import { PRIMARY_BUTTON, SECONDARY_BUTTON, inputClass } from './buttons';
import { CoverPhotoField, type ImageProcessor } from './CoverPhotoField';
import { FieldError } from './FieldError';

type Field = 'name' | 'startDate' | 'method' | 'location';
type Errors = { [K in Field]?: string | undefined };

const FIELD_ORDER: readonly Field[] = ['name', 'startDate', 'method', 'location'];

function errorOf<T>(result: FieldResult<T>): string | undefined {
  return result.ok ? undefined : result.error;
}

interface NewPlantFormProps {
  /** Loại cây đã chọn (đã phát hành trong thư viện). */
  plant: Plant;
  /** Xử lý ảnh (mặc định processImageFile). Test tiêm hàm giả. */
  processImage?: ImageProcessor;
  /** "Hôm nay" (mặc định theo múi giờ thiết bị lúc mở form). Test tiêm ngày cố định. */
  today?: string;
}

/**
 * F04 (FR-10 đến FR-16): form tạo "cây của tôi". Mọi lựa chọn (cách trồng, giai đoạn) lấy từ dữ liệu của cây.
 * Giai đoạn ban đầu theo R1 (Q4): đề xuất khi ngày bắt đầu ở quá khứ, người dùng chọn lại được.
 */
export function NewPlantForm({
  plant,
  processImage = processImageFile,
  today: todayProp,
}: NewPlantFormProps) {
  const repos = useRepositories();
  const navigate = useNavigate();
  const scheduleStore = useOptionalScheduleStore();
  const [today] = useState(() => todayProp ?? todayLocalDate());
  const ids = {
    name: useId(),
    startDate: useId(),
    method: useId(),
    stage: useId(),
    stageHint: useId(),
    location: useId(),
    saveError: useId(),
  };

  const [name, setName] = useState(`${plant.name} của tôi`);
  const [startDate, setStartDate] = useState(today);
  const [methodKey, setMethodKey] = useState(plant.plantingMethods[0]?.key ?? '');
  const [stageChoice, setStageChoice] = useState<{ forKey: string; key: string } | null>(null);
  const [location, setLocation] = useState('');
  const [photo, setPhoto] = useState<ProcessedImage | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const savingRef = useRef(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const methodRef = useRef<HTMLInputElement>(null);
  const locationRef = useRef<HTMLInputElement>(null);

  const bounds = startDateBounds(today);
  const method = plant.plantingMethods.find((m) => m.key === methodKey);
  const dateResult = validateStartDate(startDate, today);
  const plan =
    method && dateResult.ok
      ? planInitialStage(plant.stages, method.startStageKey, dateResult.value, today)
      : null;
  // Đổi ngày bắt đầu hoặc cách trồng thì lựa chọn cũ hết hiệu lực, ô chọn về giá trị đề xuất mới (FR-13).
  const planKey = `${methodKey}|${startDate}`;
  const stageKey =
    plan &&
    stageChoice &&
    stageChoice.forKey === planKey &&
    plan.options.some((o) => o.key === stageChoice.key)
      ? stageChoice.key
      : (plan?.suggestedKey ?? null);
  const stageName = (key: string) => plant.stages.find((s) => s.key === key)?.name ?? key;

  function validateField(field: Field): string | undefined {
    switch (field) {
      case 'name':
        return errorOf(validatePlantName(name));
      case 'startDate':
        return errorOf(validateStartDate(startDate, today));
      case 'method':
        return method ? undefined : 'Vui lòng chọn cách trồng.';
      case 'location':
        return errorOf(validateLocation(location));
    }
  }

  function revalidate(field: Field) {
    setErrors((current) => ({ ...current, [field]: validateField(field) }));
  }

  function focusField(field: Field) {
    const refs = { name: nameRef, startDate: dateRef, method: methodRef, location: locationRef };
    refs[field].current?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current || photoBusy) return;

    const next: Errors = {};
    for (const field of FIELD_ORDER) next[field] = validateField(field);
    setErrors(next);
    const firstInvalid = FIELD_ORDER.find((field) => next[field] !== undefined);
    if (firstInvalid) {
      focusField(firstInvalid);
      return;
    }

    const nameResult = validatePlantName(name);
    const locationResult = validateLocation(location);
    if (!nameResult.ok || !locationResult.ok || !dateResult.ok || !method || !plan || !stageKey) {
      return;
    }
    const enteredOn = initialStageEnteredOn(plan, stageKey, today);
    if (!enteredOn) return;

    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const created = await createPlant(
        repos,
        {
          speciesSlug: plant.slug,
          name: nameResult.value,
          startDate: dateResult.value,
          plantingMethod: method.key,
          location: locationResult.value,
          currentStageKey: stageKey,
          stageEnteredOn: enteredOn,
          photo,
        },
        scheduleStore ? { species: plant, today: todayProp ?? todayLocalDate() } : undefined,
      );
      void scheduleStore?.refresh();
      void navigate(`/my-plants/${created.id}`, { replace: true, state: { created: true } });
    } catch (error) {
      savingRef.current = false;
      setSaving(false);
      setSaveError(saveErrorMessage(error, 'Không lưu được cây. Vui lòng thử lại.'));
    }
  }

  const describedBy = (field: Field, extra?: string) =>
    [errors[field] ? `${ids[field]}-error` : null, extra ?? null].filter(Boolean).join(' ') ||
    undefined;

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      className="mt-4"
      data-new-plant-form
    >
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <PlantIllustration
          illustration={plant.illustration}
          size={48}
          decorative
          className="shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="text-slate-900">
            Cây đã chọn: <strong>{plant.name}</strong>
          </p>
          <Link
            to="/library"
            className="-ml-2 inline-flex min-h-11 items-center rounded-lg px-2 font-semibold text-green-800 underline underline-offset-2 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-green-800"
          >
            Đổi cây
          </Link>
        </div>
      </div>

      <div className="mt-5" data-field="name">
        <label htmlFor={ids.name} className="text-sm font-semibold text-slate-900">
          Tên cây
        </label>
        <input
          ref={nameRef}
          id={ids.name}
          type="text"
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onBlur={() => revalidate('name')}
          aria-invalid={errors.name ? 'true' : undefined}
          aria-describedby={describedBy('name')}
          className={inputClass(Boolean(errors.name))}
        />
        <FieldError id={`${ids.name}-error`} message={errors.name} />
      </div>

      <div className="mt-5" data-field="startDate">
        <label htmlFor={ids.startDate} className="text-sm font-semibold text-slate-900">
          Ngày bắt đầu
        </label>
        <input
          ref={dateRef}
          id={ids.startDate}
          type="date"
          value={startDate}
          min={bounds.min}
          max={bounds.max}
          onChange={(event) => setStartDate(event.target.value)}
          onBlur={() => revalidate('startDate')}
          aria-invalid={errors.startDate ? 'true' : undefined}
          aria-describedby={describedBy('startDate')}
          className={inputClass(Boolean(errors.startDate))}
        />
        <FieldError id={`${ids.startDate}-error`} message={errors.startDate} />
      </div>

      <fieldset
        className="mt-5 min-w-0"
        data-field="method"
        aria-invalid={errors.method ? 'true' : undefined}
        aria-describedby={describedBy('method')}
      >
        <legend className="text-sm font-semibold text-slate-900">Cách trồng</legend>
        <div className="mt-1 space-y-2">
          {plant.plantingMethods.map((m, index) => (
            <label
              key={m.key}
              data-planting-method={m.key}
              className={[
                'flex min-h-11 cursor-pointer gap-3 rounded-lg border bg-white p-3',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-green-800',
                m.key === methodKey ? 'border-green-800 bg-green-50' : 'border-slate-300',
              ].join(' ')}
            >
              <input
                ref={index === 0 ? methodRef : undefined}
                type="radio"
                name={ids.method}
                value={m.key}
                checked={m.key === methodKey}
                onChange={() => {
                  setMethodKey(m.key);
                  setErrors((current) => ({ ...current, method: undefined }));
                }}
                className="mt-1 h-5 w-5 shrink-0 accent-green-800"
              />
              <span className="min-w-0">
                <span className="block font-semibold text-slate-900">{m.label}</span>
                {m.description !== undefined && (
                  <span className="mt-0.5 block text-sm text-slate-700">{m.description}</span>
                )}
              </span>
            </label>
          ))}
        </div>
        <FieldError id={`${ids.method}-error`} message={errors.method} />
      </fieldset>

      {plan && stageKey && plan.mode === 'fixed' && (
        <p className="mt-5 text-slate-900" data-start-stage>
          Bắt đầu từ giai đoạn: <strong>{stageName(stageKey)}</strong>
        </p>
      )}
      {plan && stageKey && plan.mode === 'choose' && (
        <div className="mt-5" data-field="stage">
          <label htmlFor={ids.stage} className="text-sm font-semibold text-slate-900">
            Giai đoạn hiện tại của cây
          </label>
          <select
            id={ids.stage}
            value={stageKey}
            onChange={(event) => setStageChoice({ forKey: planKey, key: event.target.value })}
            aria-describedby={ids.stageHint}
            className={inputClass(false)}
          >
            {plan.options.map((option) => (
              <option key={option.key} value={option.key}>
                {stageName(option.key)}
              </option>
            ))}
          </select>
          <p id={ids.stageHint} className="mt-1 text-sm text-slate-600">
            App đề xuất theo ngày bắt đầu. Bạn có thể chọn lại nếu cây đang ở giai đoạn khác.
          </p>
        </div>
      )}

      <div className="mt-5" data-field="location">
        <label htmlFor={ids.location} className="text-sm font-semibold text-slate-900">
          Vị trí (tuỳ chọn)
        </label>
        <input
          ref={locationRef}
          id={ids.location}
          type="text"
          autoComplete="off"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          onBlur={() => revalidate('location')}
          aria-invalid={errors.location ? 'true' : undefined}
          aria-describedby={describedBy('location')}
          className={inputClass(Boolean(errors.location))}
        />
        <FieldError id={`${ids.location}-error`} message={errors.location} />
      </div>

      <CoverPhotoField
        preview={photo?.blob ?? null}
        plantName={validatePlantName(name).ok ? name.trim() : plant.name}
        processImage={processImage}
        onSelect={setPhoto}
        onRemove={() => setPhoto(null)}
        onBusyChange={setPhotoBusy}
        disabled={saving}
      />

      {saveError && (
        <p
          id={ids.saveError}
          role="alert"
          className="mt-5 rounded-lg bg-red-50 px-3 py-2 font-medium text-red-800"
        >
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
        <Link to={`/library/${plant.slug}`} className={SECONDARY_BUTTON}>
          Huỷ
        </Link>
      </div>
    </form>
  );
}
