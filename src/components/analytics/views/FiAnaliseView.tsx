import { AnalyticsViewHeader } from '../layout/AnalyticsViewHeader'
import { PainelAnaliseFi } from '../../../features/fi/analise/componentes/PainelAnaliseFi'

/** O mesmo painel da página do F&I; o período fica dentro do painel, não no modal de filtros. */
export function FiAnaliseView({ onOpenMobileMenu }: { onOpenMobileMenu?: () => void }) {
  return (
    <div className="flex-1 overflow-y-auto bg-gray-50">
      <AnalyticsViewHeader
        title="F&I"
        subtitle="Simulações de financiamento por vendedor e por banco"
        onOpenMobileMenu={onOpenMobileMenu}
      />
      <div className="p-3 lg:p-6">
        <PainelAnaliseFi />
      </div>
    </div>
  )
}
