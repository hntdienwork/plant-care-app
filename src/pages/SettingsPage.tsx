import { BackupSection } from '../components/settings/BackupSection';
import { ClearDataSection } from '../components/settings/ClearDataSection';
import { InstallGuide } from '../components/settings/InstallGuide';
import { RestoreSection } from '../components/settings/RestoreSection';
import { StorageInfo } from '../components/settings/StorageInfo';
import { useDataRefresh } from '../features/backup/data-refresh-context';
import { useSchedule } from '../features/schedule/schedule-context';
import { useDocumentTitle } from '../lib/useDocumentTitle';

/** `/settings` (T8, F10): thông tin lưu trữ, sao lưu, khôi phục, cách cài app, xoá toàn bộ. */
export function SettingsPage() {
  useDocumentTitle('Cài đặt');
  const { version } = useSchedule().state;
  const { operation } = useDataRefresh();

  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">Cài đặt</h1>
      {/* Đọc lại khi sao lưu xong, và khi quay lại app (`version`) vì tab khác có thể vừa sao lưu. */}
      <StorageInfo version={`${version}-${operation === 'backup'}`} />
      <BackupSection />
      <RestoreSection />
      <InstallGuide />
      <ClearDataSection />
    </section>
  );
}
