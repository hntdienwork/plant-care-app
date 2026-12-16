import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Plant, Source } from '../../content/index.ts';
import { collectPlantSourceIds } from '../../content/source-order';
import {
  formatAccessDate,
  formatDifficulty,
  GROUP_LABELS,
  LIGHT_LEVEL_LABELS,
} from '../../lib/library-format';
import { MeasureText } from './MeasureText';
import { PlantIllustration } from './PlantIllustration';
import { SourceRefs } from './SourceRefs';
import { StageItem } from './StageItem';
import {
  buildNumbering,
  sourceAnchorId,
  SourceNumberingContext,
  type SourceNumbering,
} from './source-numbering';

interface SectionProps {
  title: string;
  /** Tên khối (data-block) để kiểm thử mỗi khối có dấu tham chiếu. Bỏ trống với mục không phải khối. */
  block?: string;
  children: ReactNode;
}

function Section({ title, block, children }: SectionProps) {
  return (
    <section className="mt-8" {...(block ? { 'data-block': block } : {})}>
      <h2 className="text-xl font-bold text-slate-900">{title}</h2>
      <div className="mt-2 space-y-2 text-slate-700">{children}</div>
    </section>
  );
}

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p>
      <span className="font-semibold text-slate-900">{label}:</span> {children}
    </p>
  );
}

function SourceList({ numbering }: { numbering: SourceNumbering }) {
  return (
    <section className="mt-8" aria-labelledby="nguon-tham-khao">
      <h2 id="nguon-tham-khao" className="text-xl font-bold text-slate-900">
        Nguồn tham khảo
      </h2>
      <ol className="mt-2 space-y-3" data-source-list>
        {numbering.ordered.map((source, i) => {
          const n = i + 1;
          return (
            <li
              key={source.id}
              id={sourceAnchorId(n)}
              data-source-item={n}
              className="scroll-mt-4 rounded-lg border border-slate-200 bg-white p-3 break-words target:border-green-700 target:bg-green-50"
            >
              <p className="font-semibold text-slate-900">
                <span className="mr-1 text-green-800">[{n}]</span>
                {source.publisher}
              </p>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 min-w-11 items-center text-green-800 underline underline-offset-2 [overflow-wrap:anywhere] hover:text-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
              >
                {source.title}
              </a>
              <p className="text-sm text-slate-600">
                Truy cập ngày {formatAccessDate(source.accessedAt)}
                {source.language === 'en' && ' (tiếng Anh)'}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

interface PlantDetailProps {
  plant: Plant;
  /** Bảng Source theo id (từ accessor, hoặc fixture trong test). */
  sourceMap: ReadonlyMap<string, Source>;
}

/**
 * FR-23 đến FR-28: nội dung trang chi tiết cây. Mọi thông tin về cây lấy từ `plant`,
 * không tự tổng hợp số liệu (FR-29). Văn bản hiển thị dạng text thuần (FR-10).
 */
export function PlantDetail({ plant, sourceMap }: PlantDetailProps) {
  const numbering = useMemo(
    () => buildNumbering(collectPlantSourceIds(plant), sourceMap),
    [plant, sourceMap],
  );
  const stageNames = new Map(plant.stages.map((stage) => [stage.key, stage.name]));
  const lightLabel = LIGHT_LEVEL_LABELS[plant.light.level];

  return (
    <SourceNumberingContext.Provider value={numbering}>
      <article>
        <Link
          to="/library"
          className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold text-green-800 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-green-800"
        >
          <span aria-hidden="true">←</span> Thư viện cây
        </Link>

        <header className="mt-2 flex items-start gap-4">
          <PlantIllustration illustration={plant.illustration} size={80} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold text-slate-900">{plant.name}</h1>
            {plant.aliases.length > 0 && (
              <p className="text-slate-700">Tên khác: {plant.aliases.join(', ')}</p>
            )}
            <p className="mt-2 flex flex-wrap gap-1.5 text-sm">
              <span className="rounded-full bg-green-100 px-2 py-0.5 font-medium text-green-900">
                {GROUP_LABELS[plant.group]}
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-800">
                Độ khó: {formatDifficulty(plant.difficulty)}
              </span>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-900">
                {lightLabel}
              </span>
            </p>
          </div>
        </header>

        <Link
          to={`/my-plants/new?species=${encodeURIComponent(plant.slug)}`}
          className="mt-4 inline-flex min-h-11 min-w-11 items-center rounded-lg bg-green-800 px-4 font-semibold text-white hover:bg-green-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-800"
        >
          Trồng cây này
        </Link>

        <Section title="Tổng quan" block="overview">
          <p>
            {plant.overview.text}
            <SourceRefs ids={plant.overview.sources} />
          </p>
        </Section>

        <Section title="Ánh sáng" block="light">
          <p>
            {plant.light.text}
            <SourceRefs ids={plant.light.sources} />
          </p>
          <Labeled label="Nhu cầu nắng">{lightLabel}</Labeled>
          {plant.light.sunHours && (
            <Labeled label="Số giờ nắng">
              <MeasureText measure={plant.light.sunHours} />
            </Labeled>
          )}
        </Section>

        <Section title="Tưới nước" block="water">
          <p>
            {plant.water.text}
            <SourceRefs ids={plant.water.sources} />
          </p>
          {plant.water.frequency ? (
            <Labeled label="Số lần tưới">
              <MeasureText measure={plant.water.frequency} />
            </Labeled>
          ) : (
            <p className="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">
              Chưa có lịch tưới tự động cho cây này. Hãy tưới theo hướng dẫn ở trên.
            </p>
          )}
        </Section>

        {plant.soil && (
          <Section title="Đất trồng" block="soil">
            <p>
              {plant.soil.text}
              <SourceRefs ids={plant.soil.sources} />
            </p>
          </Section>
        )}

        {plant.fertilizer && (
          <Section title="Bón phân" block="fertilizer">
            <p>
              {plant.fertilizer.text}
              <SourceRefs ids={plant.fertilizer.sources} />
            </p>
          </Section>
        )}

        <Section title="Thời gian thu hoạch" block="harvest">
          {plant.harvestTime.text !== undefined && <p>{plant.harvestTime.text}</p>}
          <p>
            <span className="font-semibold text-slate-900">Thu hoạch sau:</span>{' '}
            <MeasureText measure={plant.harvestTime.daysToHarvest} />
            <SourceRefs ids={plant.harvestTime.sources} />
          </p>
        </Section>

        {plant.supplies && (
          <Section title="Cần chuẩn bị" block="supplies">
            <ul className="list-disc space-y-1 pl-5" data-supplies>
              {plant.supplies.items.map((item, i) => (
                <li key={i}>
                  <span className="font-medium text-slate-900">{item.name}</span>
                  {item.note !== undefined && (
                    <span className="block text-sm text-slate-600">{item.note}</span>
                  )}
                </li>
              ))}
            </ul>
            <p className="text-sm text-slate-600">
              Nguồn:
              <SourceRefs ids={plant.supplies.sources} />
            </p>
          </Section>
        )}

        <Section title="Cách trồng">
          <ul className="space-y-3">
            {plant.plantingMethods.map((method) => (
              <li
                key={method.key}
                data-block="planting-method"
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <h3 className="font-bold text-slate-900">{method.label}</h3>
                {method.description !== undefined && <p className="mt-1">{method.description}</p>}
                <p className="mt-1">
                  Bắt đầu từ giai đoạn:{' '}
                  {stageNames.get(method.startStageKey) ?? method.startStageKey}
                  <SourceRefs ids={method.sources} />
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Các giai đoạn">
          <ol className="space-y-3" data-stage-list>
            {plant.stages.map((stage, i) => (
              <StageItem key={stage.key} stage={stage} index={i + 1} />
            ))}
          </ol>
        </Section>

        <SourceList numbering={numbering} />
      </article>
    </SourceNumberingContext.Provider>
  );
}
