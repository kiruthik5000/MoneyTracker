import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LedgerProvider } from './context/LedgerContext';
import { LoadingScreen } from './components/LoadingScreen';
import { AppLayout } from './components/AppLayout';
import { AuthPage } from './pages/AuthPage';
import { OverviewPage } from './pages/OverviewPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AnalyticsGroupPage } from './pages/AnalyticsGroupPage';
import { CreditsPage } from './pages/CreditsPage';
import { CategoriesPeoplePage } from './pages/CategoriesPeoplePage';
import { SettingsPage } from './pages/SettingsPage';

function AppRoutes() {
  const { user, token, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen message="Loading your ledger..." />;
  }

  if (!token || !user) {
    return (
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="*" element={<Navigate to="/auth" replace />} />
      </Routes>
    );
  }

  return (
    <AppLayout>
      <Routes>
        <Route path="/auth" element={<Navigate to="/" replace />} />
        <Route path="/" element={<OverviewPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/analytics/group/:groupId" element={<AnalyticsGroupPage />} />
        <Route path="/credits" element={<CreditsPage />} />
        <Route path="/categories" element={<CategoriesPeoplePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <LedgerProvider>
          <AppRoutes />
        </LedgerProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
