import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useRepositories } from '../../data';
import { backupReminder } from '../../domain/backup-reminder';
import { dismissReminder, readReminderDismissedOn } from '../../features/backup/local-flags';
import { todayLocalDate } from '../../lib/today';
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from '../my-plants/buttons';

interface BackupReminderBannerProps {
  today: string;
  /** Đổi thì đọc lại dữ liệu. */
  version: number;
  onDismissed: () => void;
}

/** Ngày theo giờ thiết bị. Năm ngoài khoảng dùng được (file lạ) thì coi như không có. */
function dayOf(iso: string | null): string | null {
  if (iso === null) return null;
  try {
    return todayLocalDate(new Date(iso));
  } catch {
    return null;
  }
}

/** FR-21 đến FR-24: nhắc sao lưu. Không đọc được dữ liệu thì không nhắc. */
export function BackupReminderBanner({ today, version, onDismissed }: BackupReminderBannerProps) {
  const repos = useRepositories();
  const [data, setData] = useState<{ plantCount: number; lastBackupOn: string | null } | null>(
    null,
  );
  const [dismissedOn, setDismissedOn] = useState(readReminderDismissedOn);

  useEffect(() => {
    let cancelled = false;
    Promise.all([repos.plants.list(), repos.settings.get()]).then(
      ([plants, settings]) => {
        if (cancelled) return;
        setData({ plantCount: plants.length, lastBackupOn: dayOf(settings.lastBackupAt) });
        setDismissedOn(readReminderDismissedOn());
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [repos, version]);

  const reminder = data && backupReminder({ ...data, dismissedOn, today });
  if (!reminder) return null;
  return (
    <div
      className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950"
      data-backup-reminder
    >
      <p className="font-medium">
        {reminder.kind === 'never'
          ? 'Bạn chưa sao lưu dữ liệu lần nào.'
          : `Lần sao lưu gần nhất đã ${reminder.days} ngày trước.`}
      </p>
      <div className="mt-2 flex flex-wrap gap-3">
        <Link to="/settings" className={PRIMARY_BUTTON}>
          Sao lưu ngay
        </Link>
        <button
          type="button"
          className={SECONDARY_BUTTON}
          aria-label="Để sau, nhắc sao lưu"
          onClick={() => {
            dismissReminder(today);
            setDismissedOn(today);
            onDismissed();
          }}
        >
          Để sau
        </button>
      </div>
    </div>
  );
}
