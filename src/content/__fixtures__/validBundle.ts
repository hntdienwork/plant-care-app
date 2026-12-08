/**
 * CHỈ DÙNG TRONG TEST (không phát hành, không import từ code của app).
 * Số liệu là số giả, nội dung không phải hướng dẫn trồng cây.
 */
import type { ContentBundle } from '../schema/index.ts';

/** Kiểu lỏng để fixture xoá/đổi key tuỳ ý. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Draft = any;

export const FIXTURE_TODAY = '2026-12-08';
export const FIXTURE_SLUG = 'cay-mau-kiem-thu';

export const S1 = 'fao-gieo-hat';
export const S2 = 'rhs-trong-rau';
export const S3 = 'vaas-quy-trinh';
export const S4 = 'sonnmt-hn-mau';

const NOTE = 'Nội dung mẫu cho kiểm thử, không phải hướng dẫn trồng cây.';

function value(min: number, max: number, unit: string, sources: string[]) {
  return { min, max, unit, sources };
}

/**
 * Bundle hợp lệ gốc: 1 cây, 3 giai đoạn, 2 phương pháp trồng, đủ 12 loại khối.
 * Mỗi nguồn được >= 2 khối dùng để fixture FAIL chỉ ra đúng 1 mã lỗi. Trả bản sao mới mỗi lần gọi.
 */
export function validBundle(): ContentBundle {
  const bundle = {
    contentVersion: 1,
    sources: [
      {
        id: S1,
        url: 'https://www.fao.org/fixture/test-1',
        publisher: 'FAO (mẫu)',
        title: 'Trang mẫu 1 cho kiểm thử',
        accessedAt: '2026-12-01',
        tier: 2,
        language: 'en',
      },
      {
        id: S2,
        url: 'https://www.rhs.org.uk/fixture/test-2',
        publisher: 'RHS (mẫu)',
        title: 'Trang mẫu 2 cho kiểm thử',
        accessedAt: '2026-12-02',
        tier: 2,
        language: 'en',
      },
      {
        id: S3,
        url: 'https://vaas.vn/fixture/test-3',
        publisher: 'VAAS (mẫu)',
        title: 'Trang mẫu 3 cho kiểm thử',
        accessedAt: '2026-12-03',
        tier: 1,
        language: 'vi',
      },
      {
        id: S4,
        url: 'https://sonnmt.hanoi.gov.vn/fixture/test-4',
        publisher: 'Sở NN&MT Hà Nội (mẫu)',
        title: 'Trang mẫu 4 cho kiểm thử',
        accessedAt: '2026-12-04',
        tier: 1,
        language: 'vi',
        agricultureUnit: 'Sở Nông nghiệp và Môi trường Hà Nội',
      },
    ],
    plants: [
      {
        slug: FIXTURE_SLUG,
        name: 'Cây mẫu (chỉ dùng cho kiểm thử)',
        aliases: ['Cây thử'],
        group: 'leafy',
        difficulty: 1,
        illustration: {
          kind: 'image',
          ref: 'fixture/cay-mau.webp',
          alt: 'Ảnh minh hoạ mẫu',
          license: 'CC-BY-4.0',
          attributionSourceId: S1,
        },
        overview: { text: `Tổng quan. ${NOTE}`, sources: [S1, S3] },
        light: {
          text: `Ánh sáng. ${NOTE}`,
          level: 'part-shade',
          sunHours: { values: [value(4, 6, 'hours-per-day', [S2])] },
          sources: [S2, S3],
        },
        water: {
          text: `Nước. ${NOTE}`,
          frequency: { values: [value(1, 2, 'times-per-day', [S1, S2])] },
          sources: [S1, S2],
        },
        soil: { text: `Đất. ${NOTE}`, sources: [S1, S4] },
        fertilizer: { text: `Phân. ${NOTE}`, sources: [S2, S4] },
        harvestTime: {
          text: `Thu hoạch. ${NOTE}`,
          daysToHarvest: { values: [value(30, 45, 'day', [S3])] },
          sources: [S3, S4],
        },
        supplies: { items: [{ name: 'Chậu mẫu', note: 'Ghi chú mẫu' }], sources: [S1, S3] },
        plantingMethods: [
          {
            key: 'gieo-truc-tiep',
            label: 'Gieo trực tiếp',
            description: NOTE,
            startStageKey: 'gieo-hat',
            sources: [S1, S2],
          },
          {
            key: 'trong-cay-con',
            label: 'Trồng cây con',
            startStageKey: 'cay-con',
            sources: [S1, S2],
          },
        ],
        stages: [
          {
            key: 'gieo-hat',
            name: 'Gieo hạt',
            description: `Mô tả giai đoạn 1. ${NOTE}`,
            completionSigns: ['Dấu hiệu mẫu 1'],
            duration: { values: [value(7, 14, 'day', [S1])] },
            commonMistakes: { items: ['Lỗi thường gặp mẫu'], sources: [S2, S3] },
            steps: [
              {
                title: 'Bước 1',
                whatToDo: `Làm gì. ${NOTE}`,
                why: 'Vì sao (mẫu).',
                successSign: 'Dấu hiệu làm đúng (mẫu).',
                image: { kind: 'icon', ref: 'seed', alt: 'Biểu tượng hạt', license: 'self-made' },
                figures: [
                  { label: 'Khoảng cách mẫu', measure: { values: [value(5, 10, 'cm', [S1])] } },
                ],
                sources: [S1, S3],
              },
              {
                title: 'Bước 2',
                whatToDo: `Làm gì. ${NOTE}`,
                why: 'Vì sao (mẫu).',
                successSign: 'Dấu hiệu làm đúng (mẫu).',
                sources: [S1, S3],
              },
            ],
            tasks: [
              {
                id: 'tuoi-nuoc',
                type: 'water',
                title: 'Tưới mẫu',
                instruction: NOTE,
                schedule: {
                  type: 'repeat',
                  interval: { values: [value(1, 2, 'days-between', [S1])] },
                },
                dose: { values: [value(100, 200, 'ml', [S1])] },
                sources: [S1, S4],
              },
              {
                id: 'bon-phan',
                type: 'fertilize',
                title: 'Bón mẫu',
                instruction: NOTE,
                schedule: { type: 'once', offsetDays: { values: [value(0, 0, 'day', [S1])] } },
                sources: [S1, S4],
              },
            ],
            sources: [S1, S3],
          },
          {
            key: 'cay-con',
            name: 'Cây con',
            description: `Mô tả giai đoạn 2. ${NOTE}`,
            completionSigns: ['Dấu hiệu mẫu 2'],
            duration: { values: [value(2, 3, 'week', [S1])] },
            steps: [
              {
                title: 'Bước 1',
                whatToDo: `Làm gì. ${NOTE}`,
                why: 'Vì sao (mẫu).',
                successSign: 'Dấu hiệu làm đúng (mẫu).',
                sources: [S1, S3],
              },
            ],
            tasks: [],
            sources: [S1, S3],
          },
          {
            key: 'thu-hoach',
            name: 'Thu hoạch',
            description: `Mô tả giai đoạn 3. ${NOTE}`,
            completionSigns: ['Dấu hiệu mẫu 3'],
            duration: { values: [value(7, 7, 'day', [S1])] },
            steps: [
              {
                title: 'Bước 1',
                whatToDo: `Làm gì. ${NOTE}`,
                why: 'Vì sao (mẫu).',
                successSign: 'Dấu hiệu làm đúng (mẫu).',
                sources: [S1, S3],
              },
            ],
            tasks: [],
            sources: [S1, S3],
          },
        ],
      },
    ],
  };
  return structuredClone(bundle) as ContentBundle;
}

/** Số khối có sources của `validBundle()` (kiểm bằng stats ở test). */
export const VALID_BUNDLE_BLOCKS = 19;

export function minimalBundle(): ContentBundle {
  const bundle: Draft = validBundle();
  const plant = bundle.plants[0];
  delete plant.soil;
  delete plant.fertilizer;
  delete plant.supplies;
  delete plant.light.sunHours;
  delete plant.stages[0].commonMistakes;
  delete plant.stages[0].tasks[0].dose;
  delete plant.stages[0].steps[0].figures;
  delete plant.stages[0].steps[0].image;
  return bundle;
}
