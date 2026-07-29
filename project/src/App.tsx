import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { CollectionPage } from '@/pages/CollectionPage';
import { AnalysisPage } from '@/pages/AnalysisPage';
import { DecisionsPage } from '@/pages/DecisionsPage';
import { TraceabilityPage } from '@/pages/TraceabilityPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { BatchDetailPage } from '@/pages/BatchDetailPage';
import { PageLoader } from '@/components/shared/Feedback';

function ProtectedRoutes() {
  const { session, loading } = useAuth();
  if (loading) return <PageLoader full />;
  if (!session) return <Navigate to="/login" replace />;
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/collection" element={<CollectionPage />} />
        <Route path="/analysis" element={<AnalysisPage />} />
        <Route path="/decisions" element={<DecisionsPage />} />
        <Route path="/traceability" element={<TraceabilityPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/batch/:code" element={<BatchDetailPage />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/*" element={<ProtectedRoutes />} />
      </Routes>
    </AuthProvider>
  );
}
