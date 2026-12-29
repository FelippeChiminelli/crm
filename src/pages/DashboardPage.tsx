import { HomeIcon } from '@heroicons/react/24/outline'
import { FunilCard } from '../components/dashboard/FunilCard'
import { HojeCard } from '../components/dashboard/HojeCard'
import { NewLeadsChart } from '../components/dashboard/NewLeadsChart'
import { MainLayout } from '../components/layout/MainLayout'
import { useDashboardLogic } from '../hooks/useDashboardLogic'
import { useIsLojaVeiculo } from '../hooks/useIsLojaVeiculo'
import { ds } from '../utils/designSystem'

/** Cada bloco carrega sozinho: um lento ou com erro não segura os outros. */
export default function DashboardPage() {
  const { leads, carregandoLeads, erroLeads, recarregarLeads, tarefas, carregandoTarefas, erroTarefas } = useDashboardLogic()
  const isLojaVeiculo = useIsLojaVeiculo()

  return (
    <MainLayout>
      <div className={ds.page()}>
        <div className="w-full max-w-full overflow-x-hidden">
          <div className="w-full space-y-2 p-2 pb-24 sm:space-y-3 sm:p-3 sm:pb-24 lg:p-4">
            <div className={ds.card()}>
              <div className="flex items-center gap-2 p-2 sm:p-3 lg:px-4">
                <HomeIcon className="h-5 w-5 text-primary-600" />
                <h1 className="text-base font-bold text-gray-900 sm:text-lg lg:text-xl">Central Geral</h1>
              </div>
            </div>

            <HojeCard tarefas={tarefas} carregando={carregandoTarefas} erro={Boolean(erroTarefas)} />
            {isLojaVeiculo && <FunilCard />}
            <NewLeadsChart leads={leads} carregando={carregandoLeads} erro={Boolean(erroLeads)} aoTentar={recarregarLeads} />
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
