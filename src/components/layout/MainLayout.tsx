import { useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useRef } from 'react';
import {
  HomeIcon,
  UsersIcon,
  UserGroupIcon,
  ClipboardDocumentListIcon,
  UserIcon,
  Bars3Icon,
  XMarkIcon,
  ArrowRightOnRectangleIcon,
  BuildingOfficeIcon,
  CalendarIcon,
  ChatBubbleLeftRightIcon,
  ChartBarIcon,
  MegaphoneIcon,
  Squares2X2Icon,
  BanknotesIcon,
  CubeIcon
} from '@heroicons/react/24/outline';
import { useAuthContext } from '../../contexts/AuthContext';
import { ImpersonationBanner } from './ImpersonationBanner';
import { SupportWhatsAppButton } from './SupportWhatsAppButton';
import { AvisoSimulacoes } from '../../features/fi/components/AvisoSimulacoes';
import { NotificationBell } from '../notifications/NotificationBell';
import { useSidebar } from '../../hooks/useSidebar';
import { useProfile } from '../../hooks/useProfile';
import { usePermissionCheck } from '../../routes/PermissionRoute';
import { checkAnalyticsPermission } from '../../services/savedReportsService';
import type { UserPermissions } from '../../contexts/AuthContext';
import AuctaLogo from '../../assets/logo-aucta.svg';
import AuctaLogoText from '../../assets/logo-aucta-text.svg';

interface NavigationItem {
  name: string;
  href: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  description?: string;
  permission?: keyof UserPermissions;
  adminOnly?: boolean;
  allowedRoles?: ('ADMIN' | 'VENDEDOR')[];
  requiredNicho?: string;
  excludedNicho?: string;
  requiresAnalytics?: boolean;
  requiresModuloFi?: boolean;
}

interface MainLayoutProps {
  children: React.ReactNode;
}

const analyticsMenuAccess = new Map<string, boolean>()

function initialAnalyticsAccess(userId: string | undefined, isAdminUser: boolean) {
  if (isAdminUser) return true
  if (!userId) return false
  return analyticsMenuAccess.get(userId) ?? false
}

const navigation: NavigationItem[] = [
  { 
    name: 'Central', 
    href: '/dashboard', 
    icon: HomeIcon,
    description: 'Informações gerais e notificações'
    // Todos podem acessar dashboard
  },
  { 
    name: 'Kanban', 
    href: '/kanban', 
    icon: UserGroupIcon,
    description: 'Visualização em pipeline'
    // Todos podem acessar kanban (controle interno por pipeline)
  },
  { 
    name: 'Leads', 
    href: '/leads', 
    icon: UsersIcon,
    description: 'Gerenciar leads e prospects',
    permission: 'canCreateLead'
  },
  { 
    name: 'Tarefas', 
    href: '/tasks', 
    icon: ClipboardDocumentListIcon,
    description: 'Acompanhar atividades e lembretes',
    permission: 'canCreateTask'
  },
  { 
    name: 'Agenda', 
    href: '/agenda', 
    icon: CalendarIcon,
    description: 'Compromissos, tarefas e agendamentos',
    permission: 'canCreateEvent'
  },
  { 
    name: 'Chat', 
    href: '/chat', 
    icon: ChatBubbleLeftRightIcon,
    description: 'Conversas via WhatsApp'
    // Chat é acessível por todos (controle interno por instância)
  },
  { 
    name: 'Campanhas', 
    href: '/campanhas', 
    icon: MegaphoneIcon,
    description: 'Campanhas de disparo de mensagens WhatsApp'
    // Campanhas acessível por todos
  },
  { 
    name: 'Analytics', 
    href: '/analytics', 
    icon: ChartBarIcon,
    description: 'Análises e relatórios personalizados',
    requiresAnalytics: true
  },
  { 
    name: 'Produtos e Serviços', 
    href: '/produtos', 
    icon: CubeIcon,
    description: 'Gerenciar catálogo de produtos e serviços',
    excludedNicho: 'loja_veiculo'
  },
  { 
    name: 'Estoque', 
    href: '/estoque', 
    icon: Squares2X2Icon,
    description: 'Gerenciar estoque de veículos',
    requiredNicho: 'loja_veiculo'
  },
  { 
    name: 'F&I', 
    href: '/fi', 
    icon: BanknotesIcon,
    description: 'Simulações de financiamento nos bancos',
    requiredNicho: 'loja_veiculo',
    requiresModuloFi: true
  },
  { 
    name: 'Empresa', 
    href: '/admin', 
    icon: BuildingOfficeIcon,
    description: 'Administração da empresa',
    adminOnly: true
  }
];

export function MainLayout({ children }: MainLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, logout, userRole, loading, empresaNicho, moduloFi } = useAuthContext();
  const { sidebarOpen, setSidebarOpen, toggleMobileSidebar } = useSidebar();
  const { getUserName } = useProfile();
  const { checkPermission, checkAdminOnly, isAdmin } = usePermissionCheck();
  const [canViewAnalytics, setCanViewAnalytics] = useState(() =>
    initialAnalyticsAccess(profile?.uuid, isAdmin)
  );

  // Memo de estabilidade: persiste o último estado admin para sobreviver a reloads
  const lastAdminStored = (() => {
    try {
      return localStorage.getItem('last_is_admin') === 'true'
    } catch {
      return false
    }
  })()
  const lastAdminTrueRef = useRef<boolean>(lastAdminStored)

  // Estado para controle do collapse da sidebar - sempre inicia colapsado
  const [isCollapsed, setIsCollapsed] = useState(true);

  // Hook para detectar se é desktop
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    if (loading) return

    const userId = profile?.uuid

    if (isAdmin) {
      if (userId) analyticsMenuAccess.set(userId, true)
      setCanViewAnalytics(true)
      return
    }

    const cached = userId ? analyticsMenuAccess.get(userId) : undefined
    if (cached !== undefined) setCanViewAnalytics(cached)

    let cancelled = false
    checkAnalyticsPermission()
      .then((allowed) => {
        if (cancelled) return
        if (userId) analyticsMenuAccess.set(userId, allowed)
        setCanViewAnalytics(allowed)
      })
      .catch(() => {
        if (!cancelled && cached === undefined) setCanViewAnalytics(false)
      })

    return () => {
      cancelled = true
    }
  }, [loading, isAdmin, profile?.uuid])

  useEffect(() => {
    const checkScreenSize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);


  const handleSignOut = async () => {
    try {
      await logout();
      analyticsMenuAccess.clear()
      try { localStorage.removeItem('last_is_admin') } catch {}
      navigate('/auth');
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  const closeSidebar = () => {
    // Só fechar sidebar em telas mobile
    if (!isDesktop) {
      setSidebarOpen(false);
      // No mobile, ao fechar o sidebar, colapsar novamente
      setIsCollapsed(true);
    }
  };

  const toggleSidebar = () => {
    if (!isDesktop) {
      // No mobile, quando abrir o sidebar, expandir o menu
      if (!sidebarOpen) {
        setIsCollapsed(false);
      }
    }
    toggleMobileSidebar();
  };

  // Captura estado atual de admin e memoriza último true para evitar flicker em transições
  const isAdminNow = checkAdminOnly();
  if (isAdminNow && !lastAdminTrueRef.current) {
    lastAdminTrueRef.current = true;
    try { localStorage.setItem('last_is_admin', 'true') } catch {}
  }

  // Filtrar navegação baseado nas permissões do usuário
  const filteredNavigation = navigation.filter(item => {
    // Verificar se é apenas para admin (com fallback memoizado)
    if (item.adminOnly && !loading) {
      const allowAdminItem = isAdminNow || lastAdminTrueRef.current;
      if (!allowAdminItem) {
        return false;
      }
    }
    
    // Verificar permissão específica
    if (item.permission && !loading && !checkPermission(item.permission)) {
      return false;
    }
    
    // Verificar roles permitidas
    if (item.allowedRoles && !loading && userRole && !item.allowedRoles.includes(userRole)) {
      return false;
    }

    // Verificar nicho da empresa (inclusão)
    if (item.requiredNicho && !loading && empresaNicho !== item.requiredNicho) {
      return false;
    }

    // Verificar nicho da empresa (exclusão)
    if (item.excludedNicho && !loading && empresaNicho === item.excludedNicho) {
      return false;
    }

    if (item.requiresAnalytics && !canViewAnalytics) {
      return false;
    }

    if (item.requiresModuloFi && (loading || !moduloFi)) {
      return false;
    }
    
    return true;
  });

  return (
    <div className="flex h-screen overflow-hidden max-w-full">
      {/* Overlay mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar - Tema Escuro */}
      <div 
        className={`
          fixed
          inset-y-0 left-0 z-50
          ${isCollapsed && isDesktop ? 'w-[var(--sidebar-w-collapsed)]' : 'w-[var(--sidebar-w-expanded)]'} bg-gray-900
          shadow-2xl flex flex-col overflow-hidden
          
          transform
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          
          transition-all duration-300 ease-in-out
        `}
        onMouseEnter={() => isDesktop && setIsCollapsed(false)}
        onMouseLeave={() => isDesktop && setIsCollapsed(true)}
      >
        {/* Header da Sidebar */}
        <div className="px-4 py-4 bg-gray-800 border-b border-gray-700 transition-all duration-300 ease-in-out">
          <div className={`flex items-center mb-2 ${isDesktop ? 'justify-center' : 'justify-between'}`}>
            <div className={`flex items-center transition-all duration-300 ease-in-out ${isCollapsed && isDesktop ? 'justify-center' : 'gap-3'}`}>
              <img 
                src={AuctaLogo} 
                alt="Aucta" 
                className="h-12 w-12 object-contain flex-shrink-0"
              />
              {(!isCollapsed || !isDesktop) && (
                <img 
                  src={AuctaLogoText} 
                  alt="Aucta.crm" 
                  className="h-4 w-auto object-contain"
                />
              )}
            </div>
            
            {/* Botão de fechar apenas mobile */}
            {!isDesktop && (
              <button
                onClick={closeSidebar}
                className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-gray-800 transition-colors flex-shrink-0"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            )}
          </div>
        </div>

                {/* Navegação */}
        <nav className="sidebar-scroll flex-1 px-3 pt-4 pb-6 overflow-y-auto overflow-x-hidden transition-all duration-300 ease-in-out">
          <div className="space-y-1">
            {filteredNavigation.map((item) => {
              const isActive = location.pathname === item.href || location.pathname.startsWith(`${item.href}/`);
              return (
                <button
                  key={item.name}
                  onClick={() => {
                    navigate(item.href);
                    closeSidebar();
                  }}
                  className={`
                    w-full flex items-center text-xs font-medium rounded-lg
                    transition-all duration-300 group relative
                    ${isCollapsed ? 'justify-center px-2 py-3' : 'px-3 py-3'}
                    ${isActive
                      ? 'bg-primary-600 text-white shadow-lg border-l-4 border-primary-400'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                    }
                    overflow-hidden
                  `}
                  title={isCollapsed ? `${item.name} - ${item.description}` : item.description}
                >
                  <item.icon
                    className={`flex-shrink-0 h-5 w-5 transition-all duration-300 ease-in-out ${isCollapsed ? 'mx-auto' : 'mr-3'} ${
                      isActive ? 'text-white' : 'text-gray-400 group-hover:text-gray-300'
                    }`}
                  />
                  <span className={`truncate transition-all duration-300 ease-in-out ${isCollapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'}`}>
                    {item.name}
                  </span>
                  
                  {/* Tooltip para modo colapsado */}
                  {isCollapsed && (
                    <div className="absolute left-full ml-3 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50 max-w-xs">
                      {item.name}
                      <div className="absolute top-1/2 left-0 transform -translate-y-1/2 -translate-x-1 w-2 h-2 bg-gray-900 rotate-45"></div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* User Profile */}
        <div className="border-t border-gray-700 p-3 bg-gray-800 transition-all duration-300 ease-in-out">
          <div className={`flex items-center mb-3 transition-all duration-300 ease-in-out ${isCollapsed ? 'justify-center' : ''}`}>
            <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-full w-10 h-10 flex items-center justify-center shadow-lg group relative flex-shrink-0 transition-all duration-300 ease-in-out">
              <UserIcon className="text-white h-5 w-5 transition-all duration-300 ease-in-out" />
              
              {/* Tooltip do usuário para modo colapsado */}
              {isCollapsed && (
                <div className="absolute left-full ml-3 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50 max-w-xs">
                  {getUserName()}
                  <div className="absolute top-1/2 left-0 transform -translate-y-1/2 -translate-x-1 w-2 h-2 bg-gray-900 rotate-45"></div>
                </div>
              )}
            </div>
            
            {!isCollapsed && (
              <div className="ml-3 min-w-0 flex-1">
                <p className="text-xs font-medium text-white truncate">
                  {getUserName()}
                </p>
                <p className="text-[10px] text-gray-400 truncate">
                  {profile?.empresa_nome || 'Sistema'}
                </p>
              </div>
            )}
          </div>
          
          <div className="space-y-1">
            <button
              onClick={() => {
                navigate('/profiles');
                closeSidebar();
              }}
              className={`w-full flex items-center text-xs text-gray-300 rounded-lg hover:bg-gray-800 hover:text-white transition-all duration-300 group relative overflow-hidden ${isCollapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2'}`}
              title="Perfil"
            >
              <UserIcon className={`flex-shrink-0 h-5 w-5 transition-all duration-300 ease-in-out ${isCollapsed ? 'mx-auto' : 'mr-3'}`} />
              <span className={`transition-all duration-300 ease-in-out ${isCollapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'}`}>
                Perfil
              </span>
              
              {/* Tooltip para modo colapsado */}
              {isCollapsed && (
                <div className="absolute left-full ml-3 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50 max-w-xs">
                  Perfil
                  <div className="absolute top-1/2 left-0 transform -translate-y-1/2 -translate-x-1 w-2 h-2 bg-gray-900 rotate-45"></div>
                </div>
              )}
            </button>
            
            <button
              onClick={handleSignOut}
              className={`w-full flex items-center text-xs text-red-400 rounded-lg hover:bg-red-900 hover:bg-opacity-20 hover:text-red-300 transition-all duration-300 group relative overflow-hidden ${isCollapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2'}`}
              title="Sair"
            >
              <ArrowRightOnRectangleIcon className={`flex-shrink-0 h-5 w-5 transition-all duration-300 ease-in-out ${isCollapsed ? 'mx-auto' : 'mr-3'}`} />
              <span className={`transition-all duration-300 ease-in-out ${isCollapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'}`}>
                Sair
              </span>
              
              {/* Tooltip para modo colapsado */}
              {isCollapsed && (
                <div className="absolute left-full ml-3 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50 max-w-xs">
                  Sair
                  <div className="absolute top-1/2 left-0 transform -translate-y-1/2 -translate-x-1 w-2 h-2 bg-gray-900 rotate-45"></div>
                </div>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Conteúdo Principal */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden w-full max-w-full lg:pl-[var(--sidebar-w-collapsed)]">
        {/* Header Mobile */}
        <div className="lg:hidden bg-white border-b border-gray-200 px-4 py-3 shadow-sm flex-shrink-0">
          <div className="flex items-center justify-between w-full">
            <button
              onClick={toggleSidebar}
              className="p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors flex-shrink-0"
            >
              <Bars3Icon className="h-6 w-6" />
            </button>
            
            <div className="flex items-center gap-2 flex-1 justify-center min-w-0">
              <img 
                src={AuctaLogo} 
                alt="Aucta" 
                className="h-8 w-8 object-contain flex-shrink-0"
              />
              <img 
                src={AuctaLogoText} 
                alt="Aucta.crm" 
                className="h-3 w-auto object-contain max-w-full brightness-0"
                style={{ filter: 'brightness(0)' }}
              />
            </div>
            
            <NotificationBell />
          </div>
        </div>

        <div className="hidden lg:block fixed top-3 right-4 z-40">
          <NotificationBell className="bg-white shadow-md border border-gray-200" />
        </div>

        {/* Área de Conteúdo */}
        <main className="flex-1 min-h-0 overflow-hidden bg-gray-50 w-full max-w-full min-w-0">
          {children}
        </main>
      </div>

      {/* Faixa de impersonação (parceiro acessando empresa) — some quando inativa */}
      <ImpersonationBanner />

      <SupportWhatsAppButton />
      {moduloFi && <AvisoSimulacoes />}
    </div>
  );
} 