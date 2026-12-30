/** Lỗi của một thao tác trong Cài đặt. */
export function ErrorNote({ message }: { message: string | null }) {
  if (message === null) return null;
  return (
    <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 font-medium text-red-800">
      {message}
    </p>
  );
}
