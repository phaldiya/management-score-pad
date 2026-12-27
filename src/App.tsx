import { Route, Routes } from 'react-router';

import GamePage from './components/game/GamePage.tsx';
import ImportPage from './components/game/ImportPage.tsx';
import Header from './components/layout/Header.tsx';
import SetupPage from './components/setup/SetupPage.tsx';
import ErrorBoundary from './components/shared/ErrorBoundary.tsx';
import { AppProvider } from './context/AppContext.tsx';

function AppLayout() {
  return (
    <div className="flex h-dvh max-w-[100vw] flex-col overflow-x-hidden bg-gray-50">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded focus:bg-blue-600 focus:px-4 focus:py-2 focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>
      <Header />
      <main id="main-content" className="relative flex flex-1 flex-col overflow-y-auto">
        <ErrorBoundary>
          <Routes>
            <Route index element={<SetupPage />} />
            <Route path="/game" element={<GamePage />} />
            <Route path="/import" element={<ImportPage />} />
          </Routes>
        </ErrorBoundary>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppLayout />
    </AppProvider>
  );
}
