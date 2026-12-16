import type { Plant } from '../../content/index.ts';
import { GenericPlantIcon, PlantIllustration } from '../library/PlantIllustration';
import { BlobImage } from './BlobImage';

interface PlantThumbProps {
  /** Ảnh (thumbnail hoặc bản thu nhỏ) của cây, nếu có. */
  photo: Blob | null;
  /** Loại cây trong thư viện, nếu còn. */
  species: Plant | undefined;
  /** Tên cây do người dùng đặt (dùng cho alt). */
  name: string;
  size: number;
}

/** FR-19/FR-27: ảnh đại diện; không có thì minh hoạ loại cây; không có cả hai thì icon chung. */
export function PlantThumb({ photo, species, name, size }: PlantThumbProps) {
  if (photo) {
    return (
      <BlobImage
        blob={photo}
        alt={`Ảnh của ${name}`}
        width={size}
        height={size}
        className="shrink-0 rounded-lg bg-slate-100 object-cover"
      />
    );
  }
  if (species) {
    return (
      <PlantIllustration
        illustration={species.illustration}
        size={size}
        decorative
        className="shrink-0"
      />
    );
  }
  return (
    <GenericPlantIcon
      width={size}
      height={size}
      aria-hidden="true"
      data-illustration-ref="generic"
      className="shrink-0"
    />
  );
}
