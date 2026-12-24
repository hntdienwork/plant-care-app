import { useId, useRef, useState, type FormEvent } from 'react';
import type { UserPlant } from '../../data';
import type { FieldResult } from '../../domain/plant-form';
import { taskDateBounds, validateTaskDate, validateTaskTitle } from '../../domain/task-form';
import { saveErrorMessage } from '../../features/my-plants/plant-service';
import type { AddTaskInput } from '../../features/schedule/schedule-service';
import { Dialog } from '../my-plants/Dialog';
import { FieldError } from '../my-plants/FieldError';
import { inputClass, PRIMARY_BUTTON, SECONDARY_BUTTON } from '../my-plants/buttons';

type Field = 'title' | 'date' | 'plant';
type Errors = { [K in Field]?: string | undefined };
const FIELD_ORDER: readonly Field[] = ['title', 'date', 'plant'];

interface AddTaskDialogProps {
  /** Cây đang trồng (ít nhất 1). */
  plants: readonly UserPlant[];
  today: string;
  /** Lưu việc. Ném lỗi thì hộp thoại hiện thông báo và giữ dữ liệu đã nhập. */
  onSave: (input: AddTaskInput) => Promise<void>;
  onClose: () => void;
}

/** FR-32: người dùng tự thêm một việc. Không gợi ý sẵn tên việc hay tần suất chăm sóc. */
export function AddTaskDialog({ plants, today, onSave, onClose }: AddTaskDialogProps) {
  const ids = { title: useId(), date: useId(), plant: useId() };
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today);
  const [plantId, setPlantId] = useState(plants.length === 1 ? plants[0]!.id : '');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const savingRef = useRef(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const plantRef = useRef<HTMLSelectElement>(null);
  const bounds = taskDateBounds(today);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    const results = {
      title: validateTaskTitle(title),
      date: validateTaskDate(date, today),
      plant: (plants.some((p) => p.id === plantId)
        ? { ok: true, value: plantId }
        : { ok: false, error: 'Vui lòng chọn cây.' }) as FieldResult<string>,
    };
    const next: Errors = {};
    for (const field of FIELD_ORDER) {
      const result = results[field];
      if (!result.ok) next[field] = result.error;
    }
    setErrors(next);
    const firstInvalid = FIELD_ORDER.find((field) => next[field] !== undefined);
    if (firstInvalid) {
      ({ title: titleRef, date: dateRef, plant: plantRef })[firstInvalid].current?.focus();
      return;
    }
    if (!results.title.ok || !results.date.ok || !results.plant.ok) return;

    savingRef.current = true;
    setBusy(true);
    setSaveError(null);
    try {
      await onSave({
        title: results.title.value,
        dueDate: results.date.value,
        plantId: results.plant.value,
      });
    } catch (error) {
      savingRef.current = false;
      setBusy(false);
      setSaveError(saveErrorMessage(error, 'Không lưu được việc. Vui lòng thử lại.'));
    }
  }

  const clearError = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }));
  const fieldProps = (field: Field) => ({
    id: ids[field],
    'aria-invalid': errors[field] ? ('true' as const) : undefined,
    'aria-describedby': errors[field] ? `${ids[field]}-error` : undefined,
    className: inputClass(Boolean(errors[field])),
  });
  const label = 'text-sm font-semibold text-slate-900';

  return (
    <Dialog title="Thêm việc" onClose={onClose} busy={busy}>
      <form noValidate onSubmit={(event) => void submit(event)} data-add-task-form>
        <div data-field="title">
          <label htmlFor={ids.title} className={label}>
            Tên việc
          </label>
          <input
            {...fieldProps('title')}
            ref={titleRef}
            type="text"
            autoComplete="off"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              clearError('title');
            }}
          />
          <FieldError id={`${ids.title}-error`} message={errors.title} />
        </div>
        <div className="mt-4" data-field="date">
          <label htmlFor={ids.date} className={label}>
            Ngày
          </label>
          <input
            {...fieldProps('date')}
            ref={dateRef}
            type="date"
            min={bounds.min}
            max={bounds.max}
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              clearError('date');
            }}
          />
          <FieldError id={`${ids.date}-error`} message={errors.date} />
        </div>
        <div className="mt-4" data-field="plant">
          <label htmlFor={ids.plant} className={label}>
            Cây
          </label>
          <select
            {...fieldProps('plant')}
            ref={plantRef}
            value={plantId}
            onChange={(event) => {
              setPlantId(event.target.value);
              clearError('plant');
            }}
          >
            {(plants.length !== 1 || plantId === '') && <option value="">Chọn cây</option>}
            {plants.map((plant) => (
              <option key={plant.id} value={plant.id}>
                {plant.name}
              </option>
            ))}
          </select>
          <FieldError id={`${ids.plant}-error`} message={errors.plant} />
        </div>
        {saveError && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 font-medium text-red-800">
            {saveError}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="submit" className={PRIMARY_BUTTON} disabled={busy}>
            {busy ? 'Đang lưu...' : 'Lưu'}
          </button>
          <button type="button" className={SECONDARY_BUTTON} disabled={busy} onClick={onClose}>
            Huỷ
          </button>
        </div>
      </form>
    </Dialog>
  );
}
