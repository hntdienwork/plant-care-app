/**
 * FR-21: đánh số nguồn của một cây theo LẦN XUẤT HIỆN ĐẦU TIÊN.
 * Hàm thuần, chỉ `import type` (không kéo Zod vào bundle).
 *
 * Thứ tự duyệt:
 * 1. overview, light, water, soil, fertilizer, harvestTime, supplies;
 * 2. từng plantingMethods;
 * 3. từng stages: sources của giai đoạn, duration, figures, commonMistakes, từng steps, rồi tasks;
 * 4. cuối cùng `illustration.attributionSourceId` của cây (nếu có).
 * Trong một khối: mảng `sources` của khối, rồi id trong Measure/figures và `attributionSourceId` của ảnh.
 */
import type { Illustration, Measure, Plant } from './index.ts';

type Figures = ReadonlyArray<{ readonly measure: Measure }> | undefined;

export function collectPlantSourceIds(plant: Plant): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();
  const add = (ids: readonly string[] | undefined) => {
    for (const id of ids ?? []) {
      if (!seen.has(id)) {
        seen.add(id);
        ordered.push(id);
      }
    }
  };
  const addMeasure = (measure: Measure | undefined) => {
    for (const value of measure?.values ?? []) add(value.sources);
  };
  const addFigures = (figures: Figures) => {
    for (const figure of figures ?? []) addMeasure(figure.measure);
  };
  const addIllustration = (illustration: Illustration | undefined) => {
    if (illustration?.attributionSourceId) add([illustration.attributionSourceId]);
  };

  add(plant.overview.sources);
  addFigures(plant.overview.figures);

  add(plant.light.sources);
  addMeasure(plant.light.sunHours);
  addFigures(plant.light.figures);

  add(plant.water.sources);
  addMeasure(plant.water.frequency);
  addFigures(plant.water.figures);

  if (plant.soil) {
    add(plant.soil.sources);
    addFigures(plant.soil.figures);
  }
  if (plant.fertilizer) {
    add(plant.fertilizer.sources);
    addFigures(plant.fertilizer.figures);
  }

  add(plant.harvestTime.sources);
  addMeasure(plant.harvestTime.daysToHarvest);
  addFigures(plant.harvestTime.figures);

  if (plant.supplies) add(plant.supplies.sources);

  for (const method of plant.plantingMethods) add(method.sources);

  for (const stage of plant.stages) {
    add(stage.sources);
    addMeasure(stage.duration);
    addFigures(stage.figures);
    if (stage.commonMistakes) add(stage.commonMistakes.sources);
    for (const step of stage.steps) {
      add(step.sources);
      addFigures(step.figures);
      addIllustration(step.image);
    }
    for (const task of stage.tasks) {
      add(task.sources);
      if (task.schedule.type === 'once') {
        addMeasure(task.schedule.offsetDays);
      } else {
        addMeasure(task.schedule.interval);
        addMeasure(task.schedule.startOffsetDays);
      }
      addMeasure(task.dose);
    }
  }

  addIllustration(plant.illustration);
  return ordered;
}
