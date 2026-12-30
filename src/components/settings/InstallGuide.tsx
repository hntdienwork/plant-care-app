/** Đang chạy trong app đã cài. `navigator.standalone` là cách riêng của Safari trên iPhone. */
function isInstalled(): boolean {
  if ((navigator as { standalone?: boolean }).standalone === true) return true;
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches
  );
}

/** Hướng dẫn cài app lên màn hình chính (T8, mục 4.7). */
export function InstallGuide() {
  if (isInstalled()) return null;
  return (
    <section className="mt-6" data-section="install">
      <h2 className="text-xl font-bold text-slate-900">Cài app lên điện thoại</h2>
      <p className="mt-1 text-slate-700">
        App cài xong mở từ màn hình chính và dùng được khi mất mạng.
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
        <li>Android (Chrome): mở menu ba chấm, chọn "Thêm vào màn hình chính" hoặc "Cài đặt".</li>
        <li>iPhone (Safari): bấm nút Chia sẻ, chọn "Thêm vào MH chính".</li>
      </ul>
      <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-950">
        Trên iPhone, app cài ra có kho dữ liệu riêng với Safari. Hãy sao lưu trước, rồi khôi phục
        trong app vừa cài.
      </p>
    </section>
  );
}
