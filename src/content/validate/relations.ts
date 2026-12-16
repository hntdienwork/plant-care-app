import type { Measure, Plant, Source } from '../schema/index.ts';
import {
  MEASURE_FIELD_RULES,
  UNIT_INFO,
  type MeasureFieldRule,
  type Unit,
} from '../schema/measure.ts';
import type { ContentBundle } from '../schema/index.ts';
import type { WhitelistEntry } from '../schema/whitelist.ts';
import { PLANT_LEVEL, splitPath, type ContentError, type ContentErrorCode } from './errors.ts';
import { checkSourceUrl } from './urls.ts';

interface Located {
  /** Đường dẫn đầy đủ tới Measure, vd `frequency` hoặc `figures[0].measure`. */
  field: string;
  measure: Measure;
  rule: MeasureFieldRule;
}

interface BlockInfo {
  blockPath: string;
  sources: readonly string[];
  measures: Located[];
}

const FIGURE = MEASURE_FIELD_RULES.figure;

function figuresOf(figures: { measure: Measure }[] | undefined, prefix = ''): Located[] {
  return (figures ?? []).map((figure, i) => ({
    field: `${prefix}figures[${i}].measure`,
    measure: figure.measure,
    rule: FIGURE,
  }));
}

/** Liệt kê mọi khối có `sources` của một cây (12 loại, mục 5.5) cùng các Measure nằm trong khối. */
export function collectBlocks(plant: Plant): BlockInfo[] {
  const blocks: BlockInfo[] = [];
  blocks.push({
    blockPath: 'overview',
    sources: plant.overview.sources,
    measures: figuresOf(plant.overview.figures),
  });
  blocks.push({
    blockPath: 'light',
    sources: plant.light.sources,
    measures: [
      ...(plant.light.sunHours
        ? [{ field: 'sunHours', measure: plant.light.sunHours, rule: MEASURE_FIELD_RULES.sunHours }]
        : []),
      ...figuresOf(plant.light.figures),
    ],
  });
  blocks.push({
    blockPath: 'water',
    sources: plant.water.sources,
    measures: [
      // T3b: frequency tuỳ chọn. Vắng thì khối tưới chỉ có figures (nếu có).
      ...(plant.water.frequency
        ? [
            {
              field: 'frequency',
              measure: plant.water.frequency,
              rule: MEASURE_FIELD_RULES.frequency,
            },
          ]
        : []),
      ...figuresOf(plant.water.figures),
    ],
  });
  if (plant.soil) {
    blocks.push({
      blockPath: 'soil',
      sources: plant.soil.sources,
      measures: figuresOf(plant.soil.figures),
    });
  }
  if (plant.fertilizer) {
    blocks.push({
      blockPath: 'fertilizer',
      sources: plant.fertilizer.sources,
      measures: figuresOf(plant.fertilizer.figures),
    });
  }
  blocks.push({
    blockPath: 'harvestTime',
    sources: plant.harvestTime.sources,
    measures: [
      {
        field: 'daysToHarvest',
        measure: plant.harvestTime.daysToHarvest,
        rule: MEASURE_FIELD_RULES.duration,
      },
      ...figuresOf(plant.harvestTime.figures),
    ],
  });
  if (plant.supplies) {
    blocks.push({ blockPath: 'supplies', sources: plant.supplies.sources, measures: [] });
  }
  for (const method of plant.plantingMethods) {
    blocks.push({
      blockPath: `plantingMethods[${method.key}]`,
      sources: method.sources,
      measures: [],
    });
  }
  plant.stages.forEach((stage) => {
    const stagePath = `stages[${stage.key}]`;
    blocks.push({
      blockPath: stagePath,
      sources: stage.sources,
      measures: [
        { field: 'duration', measure: stage.duration, rule: MEASURE_FIELD_RULES.duration },
        ...figuresOf(stage.figures),
      ],
    });
    if (stage.commonMistakes) {
      blocks.push({
        blockPath: `${stagePath}.commonMistakes`,
        sources: stage.commonMistakes.sources,
        measures: [],
      });
    }
    stage.steps.forEach((step, j) => {
      blocks.push({
        blockPath: `${stagePath}.steps[${j}]`,
        sources: step.sources,
        measures: figuresOf(step.figures),
      });
    });
    for (const task of stage.tasks) {
      const measures: Located[] =
        task.schedule.type === 'once'
          ? [
              {
                field: 'schedule.offsetDays',
                measure: task.schedule.offsetDays,
                rule: MEASURE_FIELD_RULES.offset,
              },
            ]
          : [
              {
                field: 'schedule.interval',
                measure: task.schedule.interval,
                rule: MEASURE_FIELD_RULES.frequency,
              },
              ...(task.schedule.startOffsetDays
                ? [
                    {
                      field: 'schedule.startOffsetDays',
                      measure: task.schedule.startOffsetDays,
                      rule: MEASURE_FIELD_RULES.offset,
                    },
                  ]
                : []),
            ];
      if (task.dose)
        measures.push({ field: 'dose', measure: task.dose, rule: MEASURE_FIELD_RULES.dose });
      blocks.push({ blockPath: `${stagePath}.tasks[${task.id}]`, sources: task.sources, measures });
    }
  });
  return blocks;
}

export function countBlocks(bundle: ContentBundle): number {
  return bundle.plants.reduce((sum, plant) => sum + collectBlocks(plant).length, 0);
}

/** Pha 2: kiểm chéo (mục 8, 9.2). Chỉ gọi khi pha 1 không có lỗi. */
export function checkRelations(
  bundle: ContentBundle,
  entries: readonly WhitelistEntry[],
  today: string,
): ContentError[] {
  const errors: ContentError[] = [];
  const used = new Set<string>();

  // ---- nguồn ----
  const catalog = new Map<string, Source>();
  const seenHref = new Map<string, string>();
  for (const source of bundle.sources) {
    const base = { sourceId: source.id, blockPath: `sources[${source.id}]` };
    const add = (code: ContentErrorCode, field: string, message: string): void => {
      errors.push({ code, ...base, path: ['sources', `[${source.id}]`, field], field, message });
    };
    if (catalog.has(source.id)) {
      add('SOURCE_DUPLICATE_ID', 'id', `id nguồn "${source.id}" bị khai báo hai lần`);
    } else {
      catalog.set(source.id, source);
    }
    const check = checkSourceUrl(source, entries);
    if (!check.ok) {
      add(
        check.code,
        check.code === 'TIER_MISMATCH'
          ? 'tier'
          : check.code === 'GOV_UNIT_MISSING'
            ? 'agricultureUnit'
            : 'url',
        check.message,
      );
    } else {
      const firstId = seenHref.get(check.href);
      if (firstId !== undefined) {
        add('SOURCE_DUPLICATE_URL', 'url', `URL trùng với nguồn "${firstId}"`);
      } else {
        seenHref.set(check.href, source.id);
      }
    }
    if (source.accessedAt > today) {
      add(
        'SOURCE_DATE_FUTURE',
        'accessedAt',
        `accessedAt ${source.accessedAt} ở tương lai (hôm nay ${today})`,
      );
    }
  }

  // ---- cây ----
  const slugs = new Set<string>();
  for (const plant of bundle.plants) {
    const make =
      (blockPath: string, field: string) =>
      (code: ContentErrorCode, message: string): void => {
        errors.push({
          code,
          plant: plant.slug,
          path: [...(blockPath === PLANT_LEVEL ? [] : splitPath(blockPath)), ...splitPath(field)],
          blockPath,
          field,
          message,
        });
      };
    const plantLevel = (field: string) => make(PLANT_LEVEL, field);

    if (slugs.has(plant.slug)) {
      plantLevel('slug')('KEY_DUPLICATE', `slug "${plant.slug}" bị trùng giữa các cây`);
    }
    slugs.add(plant.slug);

    const checkRefs = (ids: readonly string[], blockPath: string, fieldBase: string): void => {
      const local = new Set<string>();
      ids.forEach((id, i) => {
        const report = make(blockPath, `${fieldBase}[${i}]`);
        if (local.has(id)) {
          report('SOURCE_REF_DUPLICATE', `id nguồn "${id}" bị lặp trong cùng mảng`);
        }
        local.add(id);
        if (catalog.has(id)) used.add(id);
        else report('SOURCE_REF_MISSING', `id nguồn "${id}" không có trong sources.json`);
      });
    };

    // Khoá phải duy nhất trong cây.
    const keyScan = (label: string, keys: string[], blockOf: (k: string) => string): void => {
      const seen = new Set<string>();
      for (const key of keys) {
        if (seen.has(key)) {
          make(blockOf(key), label === 'task.id' ? 'id' : 'key')(
            'KEY_DUPLICATE',
            `${label} "${key}" bị trùng trong cây`,
          );
        }
        seen.add(key);
      }
    };
    keyScan(
      'stage.key',
      plant.stages.map((s) => s.key),
      (k) => `stages[${k}]`,
    );
    keyScan(
      'plantingMethod.key',
      plant.plantingMethods.map((m) => m.key),
      (k) => `plantingMethods[${k}]`,
    );
    const taskIds = plant.stages.flatMap((s) => s.tasks.map((t) => ({ stage: s.key, id: t.id })));
    keyScan(
      'task.id',
      taskIds.map((t) => t.id),
      (id) => `stages[${taskIds.find((t) => t.id === id)?.stage ?? ''}].tasks[${id}]`,
    );

    const stageKeys = new Set(plant.stages.map((s) => s.key));
    for (const method of plant.plantingMethods) {
      if (!stageKeys.has(method.startStageKey)) {
        make(`plantingMethods[${method.key}]`, 'startStageKey')(
          'PLANTING_START_STAGE_MISSING',
          `startStageKey "${method.startStageKey}" không phải key của giai đoạn nào trong cây`,
        );
      }
    }

    // Minh hoạ
    const checkIllustration = (
      illustration: Plant['illustration'],
      blockPath: string,
      field: string,
    ): void => {
      const report = make(blockPath, `${field}.attributionSourceId`);
      if (illustration.license !== 'self-made' && illustration.attributionSourceId === undefined) {
        report(
          'IMAGE_ATTRIBUTION_MISSING',
          `license "${illustration.license}" bắt buộc có attributionSourceId`,
        );
      }
      if (illustration.attributionSourceId !== undefined) {
        if (catalog.has(illustration.attributionSourceId))
          used.add(illustration.attributionSourceId);
        else
          report(
            'SOURCE_REF_MISSING',
            `id nguồn "${illustration.attributionSourceId}" không có trong sources.json`,
          );
      }
    };
    checkIllustration(plant.illustration, PLANT_LEVEL, 'illustration');

    // Khối
    const blocks = collectBlocks(plant);
    for (const block of blocks) {
      checkRefs(block.sources, block.blockPath, 'sources');
      for (const located of block.measures) {
        checkMeasure(located, block, make, checkRefs);
      }
    }
    plant.stages.forEach((stage) =>
      stage.steps.forEach((step, j) => {
        if (step.image) checkIllustration(step.image, `stages[${stage.key}].steps[${j}]`, 'image');
      }),
    );
  }

  for (const source of bundle.sources) {
    if (!used.has(source.id)) {
      errors.push({
        code: 'SOURCE_UNUSED',
        sourceId: source.id,
        path: ['id'],
        blockPath: `sources[${source.id}]`,
        field: 'id',
        message: 'nguồn được khai báo nhưng không khối nào dùng',
      });
    }
  }
  return errors;
}

type Reporter = (code: ContentErrorCode, message: string) => void;
type MakeReporter = (blockPath: string, field: string) => Reporter;

function checkMeasure(
  located: Located,
  block: BlockInfo,
  make: MakeReporter,
  checkRefs: (ids: readonly string[], blockPath: string, fieldBase: string) => void,
): void {
  const { field, measure, rule } = located;
  const at = (suffix: string): Reporter => make(block.blockPath, `${field}${suffix}`);
  const blockSources = new Set(block.sources);

  // Đơn vị / nhóm đơn vị
  const dimensions = new Set(measure.values.map((v) => UNIT_INFO[v.unit as Unit].dimension));
  let unitOk = true;
  if (dimensions.size > 1) {
    at('.values')(
      'MEASURE_UNIT_MISMATCH',
      `trộn nhiều dimension (${[...dimensions].join(', ')}) trong một Measure`,
    );
    unitOk = false;
  } else if (rule.dimensions !== 'any') {
    const allowed = rule.dimensions;
    measure.values.forEach((value, i) => {
      const dimension = UNIT_INFO[value.unit as Unit].dimension;
      if (!allowed.includes(dimension)) {
        at(`.values[${i}].unit`)(
          'MEASURE_UNIT_MISMATCH',
          `unit "${value.unit}" (${dimension}) không thuộc nhóm cho phép của trường này: ${allowed.join(', ')}`,
        );
        unitOk = false;
      }
    });
  }

  measure.values.forEach((value, i) => {
    const valuePath = `.values[${i}]`;
    if (value.min > value.max) {
      at(valuePath)('MEASURE_RANGE_INVALID', `min (${value.min}) lớn hơn max (${value.max})`);
    } else if (unitOk) {
      const info = UNIT_INFO[value.unit as Unit];
      const lowOk = info.loExclusive ? value.min > info.lo : value.min >= info.lo;
      const positiveOk = !rule.positiveMin || value.min > 0;
      if (!lowOk || !positiveOk || value.max > info.hi) {
        const lowText = info.loExclusive || rule.positiveMin ? `> ${info.lo}` : `>= ${info.lo}`;
        at(valuePath)(
          'MEASURE_OUT_OF_BOUNDS',
          `${value.min}-${value.max} ${value.unit} ngoài giới hạn hợp lý (min ${lowText}, max <= ${info.hi})`,
        );
      }
    }

    // Nguồn của giá trị
    checkRefs(value.sources, block.blockPath, `${field}${valuePath}.sources`);
    value.sources.forEach((id, k) => {
      if (!blockSources.has(id)) {
        at(`${valuePath}.sources[${k}]`)(
          'MEASURE_SOURCE_NOT_IN_BLOCK',
          `id "${id}" không nằm trong sources của khối ${block.blockPath}`,
        );
      }
    });
  });

  // Mâu thuẫn: toàn vẹn giữa các value (mục 5.4)
  const seenValue = new Map<string, number>();
  const seenSource = new Map<string, number>();
  measure.values.forEach((value, i) => {
    const signature = `${value.min}|${value.max}|${value.unit}`;
    const firstIndex = seenValue.get(signature);
    if (firstIndex !== undefined) {
      at(`.values[${i}]`)(
        'MEASURE_VALUE_DUPLICATE',
        `trùng min/max/unit với values[${firstIndex}]: hãy gộp nguồn vào một value`,
      );
    } else {
      seenValue.set(signature, i);
    }
    for (const id of new Set(value.sources)) {
      const other = seenSource.get(id);
      if (other !== undefined && other !== i) {
        at(`.values[${i}].sources`)(
          'MEASURE_SOURCE_REPEATED',
          `id "${id}" đã xuất hiện ở values[${other}]: một nguồn chỉ nói một giá trị cho một đại lượng`,
        );
      } else {
        seenSource.set(id, i);
      }
    }
  });
}
