import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DashboardPage } from '@/pages/dashboard';
import '@/shared/styles/global.css';

// Страница одна, поэтому роутера нет: приложение сразу подключает её.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DashboardPage />
  </StrictMode>,
);
