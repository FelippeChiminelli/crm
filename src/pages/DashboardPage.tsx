import { useDashboardLogic } from '../hooks/useDashboardLogic'
import { useIsLojaVeiculo } from '../hooks/useIsLojaVeiculo'
import { DashboardStats } from '../components'
import { FunilComercialCard } from '../components/dashboard/FunilComercialCard'
import { FunilMetaCard } from '../components/dashboard/FunilMetaCard'
import { LeadMetricsPanel } from '../components/dashboard/LeadMetricsPanel'
import { MainLayout } from '../components/layout/MainLayout'
import { BrandLoader } from '../components/ui/BrandLoader'
import { ds, statusColors } from '../utils/designSystem'
import { 
  ExclamationTriangleIcon,
  BellAlertIcon
} from '@heroicons/react/24/outline'

export default function DashboardPage() {
  const { centralData, allLeads, pipelines, loading, error } = useDashboardLogic()
  const isLojaVeiculo = useIsLojaVeiculo()

  if (error && !loading) {
    return (
      <MainLayout>
        <div className={ds.page()}>
          <div className="w-full max-w-full overflow-x-hidden">
            <div className="w-full p-1.5 sm:p-1.5 lg:p-1.5">
              <div className="h-full flex items-center justify-center">
                <div className="text-center px-4">
                  <div className={`${statusColors.error.bg} ${statusColors.error.border} border rounded-lg p-6`}>
                    <ExclamationTriangleIcon className={`w-12 h-12 ${statusColors.error.icon} mx-auto mb-4`} />
                    <p className={`${statusColors.error.text} mb-4 text-sm sm:text-base font-medium`}>
                      Erro ao carregar central: {error}
                    </p>
                    <button 
                      onClick={() => window.location.reload()}
                      className={ds.button('primary')}
                    >
                      Tentar novamente
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className={ds.page()}>
        <div className="w-full max-w-full overflow-x-hidden">
          <div className="w-full p-2 sm:p-3 lg:p-4">
            {/* Cabeçalho */}
            <div className={`${ds.card()} mb-2 sm:mb-3`}>
              <div className="p-2 sm:p-3 lg:p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <BellAlertIcon className="w-5 h-5 text-indigo-600" />
                    <h1 className="text-base sm:text-lg lg:text-xl font-bold text-gray-900">Central Geral</h1>
                  </div>
                  <p className="text-[10px] sm:text-xs lg:text-sm text-gray-600 hidden sm:block">Resumo da operação e leads por etapa</p>
                </div>
              </div>
            </div>

            {isLojaVeiculo && (
              <div className="mb-2 space-y-2 sm:mb-3 sm:space-y-3">
                <FunilComercialCard />
                <FunilMetaCard />
              </div>
            )}

            {/* Os funis acima têm carregamento próprio e não esperam os leads */}
            {loading ? (
              <div className="flex min-h-[50vh] items-center justify-center">
                <BrandLoader variant="inline" size="lg" text="Carregando dashboard..." />
              </div>
            ) : (
              <>
                <div className="mb-2 sm:mb-3">
                  <DashboardStats centralData={centralData} />
                </div>

                <LeadMetricsPanel leads={allLeads} pipelines={pipelines} />
              </>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  )
} 