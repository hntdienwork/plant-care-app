import { describe, expect, it } from 'vitest';
import { planEndPlant, planStageTransition, transitionRefusal } from './plant-lifecycle';

const STAGES = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
const D = '2026-12-16';

const plant = (
  over: Partial<{ status: string; currentStageKey: string; stageEnteredOn: string }> = {},
) => ({
  id: 'p1',
  status: 'active',
  currentStageKey: 'a',
  stageEnteredOn: '2026-12-01',
  ...over,
});

const TASKS = [
  { id: 't1', plantId: 'p1', stageKey: 'a', status: 'pending' },
  { id: 't2', plantId: 'p1', stageKey: 'a', status: 'pending' },
  { id: 't3', plantId: 'p1', stageKey: 'a', status: 'done' },
  { id: 't4', plantId: 'p1', stageKey: 'a', status: 'skipped' },
  { id: 't5', plantId: 'p1', stageKey: 'b', status: 'pending' },
  { id: 't6', plantId: 'p1', stageKey: null, status: 'pending' },
  { id: 't7', plantId: 'p2', stageKey: 'a', status: 'pending' },
];
const HISTORY = [
  { id: 'h0', plantId: 'p1', exitedOn: '2026-12-01' },
  { id: 'h1', plantId: 'p1', exitedOn: null },
  { id: 'h2', plantId: 'p2', exitedOn: null },
];

describe('R3: planStageTransition', () => {
  it('chuyển sang giai đoạn kế tiếp, huỷ đúng việc pending của giai đoạn cũ, đóng lịch sử đang mở', () => {
    const plan = planStageTransition({
      plant: plant(),
      stages: STAGES,
      tasks: TASKS,
      history: HISTORY,
      today: D,
    });
    expect(plan).toEqual({
      ok: true,
      fromStageKey: 'a',
      toStageKey: 'b',
      plantPatch: { currentStageKey: 'b', stageEnteredOn: D },
      closeHistoryIds: ['h1'],
      newHistory: { stageKey: 'b', enteredOn: D, exitedOn: null },
      cancelTaskIds: ['t1', 't2'],
    });
  });

  it('từ chối: giai đoạn cuối, đã kết thúc, chưa tới ngày, giai đoạn lạ', () => {
    const base = { stages: STAGES, tasks: TASKS, history: HISTORY, today: D };
    expect(planStageTransition({ ...base, plant: plant({ currentStageKey: 'c' }) })).toEqual({
      ok: false,
      reason: 'last-stage',
    });
    expect(planStageTransition({ ...base, plant: plant({ status: 'harvested' }) })).toEqual({
      ok: false,
      reason: 'not-active',
    });
    expect(
      planStageTransition({ ...base, plant: plant({ stageEnteredOn: '2026-12-17' }) }),
    ).toEqual({ ok: false, reason: 'not-started' });
    expect(planStageTransition({ ...base, plant: plant({ currentStageKey: 'x' }) })).toEqual({
      ok: false,
      reason: 'unknown-stage',
    });
    expect(transitionRefusal(plant({ stageEnteredOn: D }), STAGES, D)).toBeNull();
  });
});

describe('R7: planEndPlant', () => {
  it('"Khác" + ghi chú: bỏ khoảng trắng, huỷ MỌI việc pending của cây, đóng lịch sử đang mở', () => {
    const plan = planEndPlant({
      plant: plant(),
      reason: 'other',
      note: '  Chuyển nhà  ',
      tasks: TASKS,
      history: HISTORY,
      today: D,
    });
    expect(plan).toEqual({
      ok: true,
      plantPatch: { status: 'other', endedOn: D, endReason: 'Chuyển nhà' },
      closeHistoryIds: ['h1'],
      cancelTaskIds: ['t1', 't2', 't5', 't6'],
    });
  });

  it('"Đã thu hoạch"/"Cây chết" -> endReason null kể cả có ghi chú; "Khác" ghi chú rỗng -> null', () => {
    for (const reason of ['harvested', 'dead'] as const) {
      const plan = planEndPlant({
        plant: plant(),
        reason,
        note: 'x',
        tasks: [],
        history: [],
        today: D,
      });
      expect(plan.ok && plan.plantPatch).toEqual({ status: reason, endedOn: D, endReason: null });
    }
    const other = planEndPlant({
      plant: plant(),
      reason: 'other',
      note: '   ',
      tasks: [],
      history: [],
      today: D,
    });
    expect(other.ok && other.plantPatch.endReason).toBeNull();
  });

  it('cây đã kết thúc bị từ chối', () => {
    expect(
      planEndPlant({
        plant: plant({ status: 'dead' }),
        reason: 'harvested',
        note: null,
        tasks: TASKS,
        history: HISTORY,
        today: D,
      }),
    ).toEqual({ ok: false, reason: 'not-active' });
  });
});
