import { Navigate, type RouteObject } from 'react-router';
import { LibraryPage } from '../pages/LibraryPage';
import { LibraryPlantPage } from '../pages/LibraryPlantPage';
import { MyPlantsPage } from '../pages/MyPlantsPage';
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
      // T6 sẽ đổi logic chọn trang mặc định.
      { index: true, element: <Navigate to="/today" replace /> },
      { path: 'today', element: <TodayPage /> },
      { path: 'my-plants', element: <MyPlantsPage /> },
      { path: 'my-plants/:plantId', element: <PlantDetailPage /> },
      { path: 'library', element: <LibraryPage /> },
      { path: 'library/:slug', element: <LibraryPlantPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
