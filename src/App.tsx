import { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import ResetPasswordPage from './components/auth/ResetPasswordPage';
import Landing from './components/Landing';
import Preview from './components/builder/Preview';
import LegalPage from './components/LegalPage';
import ContentEditor from './components/content/ContentEditor';
import AdminLayout from './components/admin/AdminLayout';
import Dashboard from './components/admin/Dashboard';
import ToursManagement from './components/admin/ToursManagement';
import BookingsManagement from './components/admin/BookingsManagement';
import ShuttleManagement from './components/admin/ShuttleManagement';
import SettingsManagement from './components/admin/SettingsManagement';
import UsersManagement from './components/admin/UsersManagement';
import MaintenancePage from './components/MaintenancePage';
import { useMaintenanceMode } from './hooks/useMaintenanceMode';

// Le constructeur (et le glisser-déposer) ne se télécharge que pour les éditeurs
const Builder = lazy(() => import('./components/builder/Builder'));

function AppContent() {
  const { isMaintenanceMode, loading, maintenanceMessage } = useMaintenanceMode();
  const location = useLocation();

  // Afficher la page de maintenance si le mode est activé (sauf pour les routes admin)
  if (!loading && isMaintenanceMode && !location.pathname.startsWith('/admin')) {
    return <MaintenancePage message={maintenanceMessage} />;
  }

  return (
    <Routes>
      {/* Route publique */}
      <Route path="/" element={
        <Landing />
      } />

        <Route path="/conditions" element={<LegalPage name="page.terms" titleKey="footer.terms" />} />
        <Route path="/confidentialite" element={<LegalPage name="page.privacy" titleKey="footer.privacy" />} />

        {/* Route de réinitialisation de mot de passe */}
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Routes admin */}
        <Route path="/admin" element={
          <ProtectedRoute requireEditor>
            <AdminLayout>
              <Dashboard />
            </AdminLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/accueil" element={
          <ProtectedRoute requireEditor>
            <Suspense fallback={null}>
              <Builder />
            </Suspense>
          </ProtectedRoute>
        } />
        <Route path="/admin/apercu" element={
          <ProtectedRoute requireEditor>
            <Preview />
          </ProtectedRoute>
        } />
        <Route path="/admin/contenu" element={
          <ProtectedRoute requireEditor>
            <ContentEditor />
          </ProtectedRoute>
        } />

        <Route path="/admin/tours" element={
          <ProtectedRoute requireEditor>
            <AdminLayout>
              <ToursManagement />
            </AdminLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/bookings" element={
          <ProtectedRoute requireEditor>
            <AdminLayout>
              <BookingsManagement />
            </AdminLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/shuttles" element={
          <ProtectedRoute requireEditor>
            <AdminLayout>
              <ShuttleManagement />
            </AdminLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/users" element={
          <ProtectedRoute requireAdmin>
            <AdminLayout>
              <UsersManagement />
            </AdminLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/settings" element={
          <ProtectedRoute requireAdmin>
            <AdminLayout>
            <SettingsManagement />
            </AdminLayout>
          </ProtectedRoute>
        } />
      </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;