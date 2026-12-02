import { Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import ProtectedRoute from './ProtectedRoute';
import PublicRoute from './PublicRoute';
import EmpresaDesativadaRoute from './EmpresaDesativadaRoute';
import { PermissionRoute } from './PermissionRoute';
import PartnerRoute from './PartnerRoute';
import { MainLayout } from '../components/layout/MainLayout';
import { useAuthContext } from '../contexts/AuthContext';
import { BrandLoader } from '../components/ui/BrandLoader';

// Lazy loading das páginas públicas
const AuthPage = lazy(() => import('../pages/AuthPage'));
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../pages/ResetPasswordPage'));

// Lazy loading das páginas protegidas
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const LeadsPage = lazy(() => import('../pages/LeadsPage'));
const KanbanPage = lazy(() => import('../pages/KanbanPage'));
const TasksPage = lazy(() => import('../pages/TasksPage'));
const ProfilesPage = lazy(() => import('../pages/ProfilesPage'));
const EmpresaAdminPage = lazy(() => import('../pages/EmpresaAdminPage'));
const AgendaPage = lazy(() => import('../pages/AgendaPage'));
const ChatPage = lazy(() => import('../pages/ChatPage'));
const CampaignsPage = lazy(() => import('../pages/CampaignsPage'));
const AnalyticsPage = lazy(() => import('../pages/AnalyticsPage'));
const EstoquePage = lazy(() => import('../pages/EstoquePage'));
const ProdutosPage = lazy(() => import('../pages/ProdutosPage'));
const LeadPage = lazy(() => import('../pages/LeadPage'));
const LeadsSemContatoPage = lazy(() => import('../pages/LeadsSemContatoPage'));
const FiRoutes = lazy(() => import('../features/fi/FiRoutes'));

// Lazy loading do módulo Aucta Admin (parceiros) — chunk separado,
// não é baixado em sessões de tenant comum.
const PartnerRoutes = lazy(() => import('../features/partner/PartnerRoutes'));

// Lazy loading da página de agendamento público
const PublicBookingPage = lazy(() => import('../pages/PublicBookingPage'));

// Lazy loading da página pública de dashboard (TV)
const PublicDashboardPage = lazy(() => import('../pages/PublicDashboardPage'));
const EmpresaDesativadaPage = lazy(() => import('../pages/EmpresaDesativadaPage'));
const OAuthConsentPage = lazy(() => import('../pages/OAuthConsentPage'));

// Componente para redirecionamento da raiz baseado na autenticação
const RootRedirect = () => {
  const { isAuthenticated, loading, isEmpresaDesativada, empresaAtiva } = useAuthContext();
  
  if (loading) {
    return <BrandLoader text="Carregando..." />;
  }
  
  if (isAuthenticated) {
    if (empresaAtiva === null) {
      return <BrandLoader text="Carregando informações da empresa..." />;
    }
    if (isEmpresaDesativada) {
      return <Navigate to="/empresa-desativada" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }
  
  return <Navigate to="/auth" replace />;
};

// Componente para redirecionamento de rotas não encontradas
const NotFoundRedirect = () => {
  const { isAuthenticated, isEmpresaDesativada, empresaAtiva, loading } = useAuthContext();
  
  if (loading) {
    return <BrandLoader text="Carregando..." />;
  }

  if (isAuthenticated) {
    if (empresaAtiva === null) {
      return <BrandLoader text="Carregando informações da empresa..." />;
    }
    if (isEmpresaDesativada) {
      return <Navigate to="/empresa-desativada" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }
  
  return <Navigate to="/auth" replace />;
};

export default function AppRoutes() {
  return (
    <Suspense fallback={<BrandLoader text="Carregando..." />}>
      <Routes>
        {/* Rota raiz sempre redireciona para login */}
        <Route path="/" element={<RootRedirect />} />
        
        {/* Rotas públicas */}
        <Route path="/auth" element={<PublicRoute><AuthPage /></PublicRoute>} />
        <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
        <Route path="/auth/reset-password" element={<PublicRoute><ResetPasswordPage /></PublicRoute>} />

        {/* Consentimento OAuth dos assistentes de IA (MCP); a página trata o login */}
        <Route path="/oauth/consent" element={<OAuthConsentPage />} />

        <Route path="/empresa-desativada" element={
          <EmpresaDesativadaRoute>
            <EmpresaDesativadaPage />
          </EmpresaDesativadaRoute>
        } />
        
        {/* Rotas protegidas */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        } />
        
        <Route path="/leads/sem-contato" element={
          <ProtectedRoute>
            <LeadsSemContatoPage />
          </ProtectedRoute>
        } />

        <Route path="/leads/:leadId" element={
          <ProtectedRoute>
            <LeadPage />
          </ProtectedRoute>
        } />
        
        <Route path="/leads" element={
          <ProtectedRoute>
            <PermissionRoute permission="canCreateLead">
              <LeadsPage />
            </PermissionRoute>
          </ProtectedRoute>
        } />
        
        <Route path="/kanban" element={
          <ProtectedRoute>
            <KanbanPage />
          </ProtectedRoute>
        } />
        
        <Route path="/tasks" element={
          <ProtectedRoute>
            <PermissionRoute permission="canCreateTask">
              <TasksPage />
            </PermissionRoute>
          </ProtectedRoute>
        } />
        
        <Route path="/profiles" element={
          <ProtectedRoute>
            <ProfilesPage />
          </ProtectedRoute>
        } />
        
        <Route path="/admin" element={
          <ProtectedRoute>
            <PermissionRoute adminOnly={true}>
              <EmpresaAdminPage />
            </PermissionRoute>
          </ProtectedRoute>
        } />
        
        <Route path="/agenda" element={
          <ProtectedRoute>
            <PermissionRoute permission="canCreateEvent">
              <AgendaPage />
            </PermissionRoute>
          </ProtectedRoute>
        } />
        
        <Route path="/chat" element={
          <ProtectedRoute>
            <MainLayout>
              <ChatPage />
            </MainLayout>
          </ProtectedRoute>
        } />
        
        <Route path="/campanhas" element={
          <ProtectedRoute>
            <CampaignsPage />
          </ProtectedRoute>
        } />
        
        <Route path="/analytics" element={
          <ProtectedRoute>
            <AnalyticsPage />
          </ProtectedRoute>
        } />
        
        <Route path="/produtos" element={
          <ProtectedRoute>
            <PermissionRoute excludedNicho="loja_veiculo">
              <ProdutosPage />
            </PermissionRoute>
          </ProtectedRoute>
        } />
        
        <Route path="/estoque" element={
          <ProtectedRoute>
            <PermissionRoute requiredNicho="loja_veiculo">
              <EstoquePage />
            </PermissionRoute>
          </ProtectedRoute>
        } />

        <Route path="/fi/*" element={
          <ProtectedRoute>
            <PermissionRoute requiredNicho="loja_veiculo" requireModuloFi>
              <FiRoutes />
            </PermissionRoute>
          </ProtectedRoute>
        } />
        
        {/* Aucta Admin (parceiros) — cross-tenant, chunk lazy.
            O PartnerRoute é apenas UX; a segurança real é o require_partner no backend api_admin. */}
        <Route path="/partner/*" element={
          <ProtectedRoute>
            <PartnerRoute>
              <PartnerRoutes />
            </PartnerRoute>
          </ProtectedRoute>
        } />

        {/* Rotas públicas - NÃO requer autenticação */}
        <Route path="/agendar/:slug" element={<PublicBookingPage />} />
        <Route path="/tv/:token" element={<PublicDashboardPage />} />
        
        {/* Rota catch-all para redirecionar rotas não encontradas */}
        <Route path="*" element={<NotFoundRedirect />} />
      </Routes>
    </Suspense>
  );
} 