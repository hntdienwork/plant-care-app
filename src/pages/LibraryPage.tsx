import { useId, useMemo, useState } from 'react';
import { PlantCard } from '../components/library/PlantCard';
import { listPlants } from '../content/library';
import { DIFFICULTY_LABELS, GROUP_LABELS } from '../lib/library-format';
import {
  DEFAULT_FILTERS,
  filterPlants,
  sortPlants,
  type DifficultyFilter,
  type GroupFilter,
  type LibraryFilters,
} from '../lib/library-search';
import { useDocumentTitle } from '../lib/useDocumentTitle';

const DIFFICULTY_OPTIONS: ReadonlyArray<{ value: DifficultyFilter; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 1, label: DIFFICULTY_LABELS[1] },
  { value: 2, label: DIFFICULTY_LABELS[2] },
  { value: 3, label: DIFFICULTY_LABELS[3] },
];

const GROUP_OPTIONS: ReadonlyArray<{ value: GroupFilter; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'leafy', label: GROUP_LABELS.leafy },
  { value: 'herb', label: GROUP_LABELS.herb },
  { value: 'fruiting', label: GROUP_LABELS.fruiting },
];

interface FilterGroupProps<T extends string | number> {
  legend: string;
  name: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}

/** Một bộ lọc: nhóm radio dạng nút, luôn hiện đủ lựa chọn (FR-16). Vùng chạm >= 44px. */
function FilterGroup<T extends string | number>({
  legend,
  name,
  options,
  value,
  onChange,
}: FilterGroupProps<T>) {
  return (
    <fieldset className="mt-4 min-w-0">
      <legend className="text-sm font-semibold text-slate-900">{legend}</legend>
      <div className="mt-1 flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={String(option.value)}
              data-filter-option
              className={[
                'relative inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border px-4 text-sm font-medium',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-green-800',
                checked
                  ? 'border-green-800 bg-green-800 text-white'
                  : 'border-slate-300 bg-white text-slate-800 hover:border-green-700',
              ].join(' ')}
            >
              <input
                type="radio"
                name={name}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="absolute -inset-px m-0 cursor-pointer appearance-none rounded-full opacity-0"
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** `/library`: danh sách cây, tìm kiếm theo tên, lọc độ khó và nhóm (FR-11 đến FR-18). */
export function LibraryPage() {
  useDocumentTitle('Thư viện cây');
  const searchId = useId();
  const nameId = useId();
  const [filters, setFilters] = useState<LibraryFilters>(DEFAULT_FILTERS);

  const all = useMemo(() => sortPlants(listPlants()), []);
  const results = filterPlants(all, filters);

  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">Thư viện cây</h1>
      <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" data-beta-note>
        Bản beta: thư viện hiện có {all.length} cây. Sẽ bổ sung thêm cây khi tìm đủ nguồn chính
        thống.
      </p>

      <form role="search" className="mt-4" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor={searchId} className="text-sm font-semibold text-slate-900">
          Tìm cây theo tên
        </label>
        <input
          id={searchId}
          type="search"
          autoComplete="off"
          value={filters.query}
          onChange={(event) => setFilters((f) => ({ ...f, query: event.target.value }))}
          className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-green-800"
        />
        <FilterGroup
          legend="Độ khó"
          name={`${nameId}-difficulty`}
          options={DIFFICULTY_OPTIONS}
          value={filters.difficulty}
          onChange={(difficulty) => setFilters((f) => ({ ...f, difficulty }))}
        />
        <FilterGroup
          legend="Nhóm cây"
          name={`${nameId}-group`}
          options={GROUP_OPTIONS}
          value={filters.group}
          onChange={(group) => setFilters((f) => ({ ...f, group }))}
        />
      </form>

      <p className="mt-6 text-sm font-semibold text-slate-700" aria-live="polite" data-result-count>
        {results.length} cây
      </p>

      {results.length > 0 ? (
        <ul className="mt-2 grid gap-3 sm:grid-cols-2">
          {results.map((plant) => (
            <li key={plant.slug} className="min-w-0">
              <PlantCard plant={plant} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-2 rounded-xl border border-dashed border-slate-300 bg-white p-4">
          <p className="text-slate-700">
            Không tìm thấy cây phù hợp. Thử từ khoá khác hoặc bỏ bớt bộ lọc.
          </p>
          <button
            type="button"
            onClick={() => setFilters(DEFAULT_FILTERS)}
            className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-green-800 px-4 font-semibold text-white hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
          >
            Xoá tìm kiếm và bộ lọc
          </button>
        </div>
      )}
    </section>
  );
}
