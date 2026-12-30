import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { AppRoot, type OpenRepositoriesHandlers } from './app/AppRoot';
import { installE2eHook } from './app/e2e-hook';
import { routes } from './app/routes';
import { WelcomeGate } from './app/WelcomeGate';
import { openIndexedDbRepositories, requestPersistentStorage, type DataRepositories } from './data';
import { DataRefreshProvider } from './features/backup/DataRefreshProvider';
import './styles/index.css';

const router = createBrowserRouter(routes);

/** App thật dùng IndexedDB (DB "vuon-nha"). */
function openRepositories({ onVersionChange }: OpenRepositoriesHandlers) {
  return openIndexedDbRepositories({ onVersionChange });
}

let persistenceRequested = false;

/** Sau khi mở dữ liệu thành công: xin persistent storage (một lần mỗi lần tải app, không chặn UI). */
function handleReady(repositories: DataRepositories) {
  if (!persistenceRequested) {
    persistenceRequested = true;
    void requestPersistentStorage();
  }
  installE2eHook(repositories);
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Không tìm thấy phần tử #root trong index.html');
}

createRoot(rootElement).render(
  <StrictMode>
    <AppRoot openRepositories={openRepositories} onReady={handleReady}>
      <DataRefreshProvider>
        <WelcomeGate>
          <RouterProvider router={router} />
        </WelcomeGate>
      </DataRefreshProvider>
    </AppRoot>
  </StrictMode>,
);
