/** Lỗi ngay dưới trường (FR-12). `id` được trường gắn vào `aria-describedby`. */
export function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm font-medium text-red-700" data-field-error>
      {message}
    </p>
  );
}
