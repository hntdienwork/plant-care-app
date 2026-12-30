/** Đưa file do app tạo ra ngoài trình duyệt: tải xuống hoặc bảng chia sẻ của hệ điều hành (T8). */

/** Trình duyệt bắt đầu tải ngay khi bấm link, giữ URL thêm một lúc cho máy chậm. */
const URL_LIFETIME_MS = 60_000;

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), URL_LIFETIME_MS);
}

export function canShareFile(file: File): boolean {
  try {
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/** Người dùng đóng bảng chia sẻ (AbortError) thì không phải lỗi. */
export async function shareFile(file: File): Promise<void> {
  try {
    await navigator.share({ files: [file] });
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
  }
}
