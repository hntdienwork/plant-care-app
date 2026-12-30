import { useState } from 'react';
import { BackupSection } from '../components/settings/BackupSection';
import { ClearDataSection } from '../components/settings/ClearDataSection';
import { InstallGuide } from '../components/settings/InstallGuide';
import { RestoreSection } from '../components/settings/RestoreSection';
import { StorageInfo } from '../components/settings/StorageInfo';
import { useSchedule } from '../features/schedule/schedule-context';
import { useDocumentTitle } from '../lib/useDocumentTitle';

/** `/settings` (T8, F10): thông tin lưu trữ, sao lưu, khôi phục, cách cài app, xoá toàn bộ. */
export function SettingsPage() {
  useDocumentTitle('Cài đặt');
  const { version } = useSchedule().state;
  const [backups, setBackups] = useState(0);

  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">Cài đặt</h1>
      {/* `version`: đọc lại khi quay lại app, vì tab khác có thể vừa sao lưu. */}
      <StorageInfo version={`${version}-${backups}`} />
      <BackupSection onCreated={() => setBackups((count) => count + 1)} />
      <RestoreSection />
      <InstallGuide />
      <ClearDataSection />
    </section>
  );
}
