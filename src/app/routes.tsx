import { Navigate, type RouteObject } from 'react-router';
import { EditPlantPage } from '../pages/EditPlantPage';
import { EditJournalEntryPage, NewJournalEntryPage } from '../pages/JournalEntryPage';
import { LibraryPage } from '../pages/LibraryPage';
import { LibraryPlantPage } from '../pages/LibraryPlantPage';
import { MyPlantsPage } from '../pages/MyPlantsPage';
import { NewPlantPage } from '../pages/NewPlantPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { PlantDetailPage } from '../pages/PlantDetailPage';
import { SettingsPage } from '../pages/SettingsPage';
import { TodayPage } from '../pages/TodayPage';
import { AppLayout } from './AppLayout';

/**
 * Danh sách route của app. Dùng chung cho router thật (main.tsx) và unit test.
 * Mọi URL không khớp rơi vào "*" và hiện trang 404 của app, bên trong layout chung.
 */
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      // T6 (Q14): luôn mở trang Hôm nay, kể cả khi chưa có cây (trang có link tới thư viện).
      { index: true, element: <Navigate to="/today" replace /> },
      { path: 'today', element: <TodayPage /> },
      { path: 'my-plants', element: <MyPlantsPage /> },
      // `new` khai báo trước `:plantId` và là đoạn tĩnh nên luôn được ưu tiên (FR-32).
      { path: 'my-plants/new', element: <NewPlantPage /> },
      { path: 'my-plants/:plantId', element: <PlantDetailPage /> },
      // T5 (FR-47): trang sửa. `/my-plants/a/b` khác `edit` vẫn rơi vào 404.
      { path: 'my-plants/:plantId/edit', element: <EditPlantPage /> },
      // T7 (FR-2): ghi và sửa nhật ký là trang riêng.
      { path: 'my-plants/:plantId/journal/new', element: <NewJournalEntryPage /> },
      { path: 'my-plants/:plantId/journal/:entryId/edit', element: <EditJournalEntryPage /> },
      { path: 'library', element: <LibraryPage /> },
      { path: 'library/:slug', element: <LibraryPlantPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
