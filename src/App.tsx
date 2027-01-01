import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LanguageProvider, useLanguage } from './lib/useLanguage';
import { AuthFamilyProvider, useAuthFamily } from './lib/useAuthFamily';
import { SignInPage } from './pages/SignInPage';
import { ParentHomePage } from './pages/ParentHomePage';
import { ChildLivePage } from './pages/ChildLivePage';

function AppRoutes() {
  const { session, loading } = useAuthFamily();
  const { t } = useLanguage();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-kh-bg text-base text-kh-muted">
        {t.appName}
      </div>
    );
  }

  const defaultRoute =
    session?.role === 'child' ? '/family' : session ? '/parent' : '/';

  return (
    <Routes>
      <Route
        path="/"
        element={
          session ? <Navigate to={defaultRoute} replace /> : <SignInPage />
        }
      />
      <Route
        path="/parent"
        element={session ? <ParentHomePage /> : <Navigate to="/" replace />}
      />
      <Route
        path="/family"
        element={session ? <ChildLivePage /> : <Navigate to="/" replace />}
      />
      <Route path="*" element={<Navigate to={defaultRoute} replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <LanguageProvider>
      <AuthFamilyProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthFamilyProvider>
    </LanguageProvider>
  );
}

export default App;
