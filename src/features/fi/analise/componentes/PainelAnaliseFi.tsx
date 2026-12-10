import { useState } from 'react'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { useAuthContext } from '../../../../contexts/AuthContext'
import { ATALHO_PADRAO, ATALHOS } from '../periodos'
import { useAnaliseFi } from '../useAnaliseFi'
import type { PeriodoAnalise, VendedorAnalise } from '../tipos'
import { Destaques } from './Destaques'
import { Equipe } from './Equipe'
import { EvolucaoDiaria } from './EvolucaoDiaria'
import { FiltroPeriodo } from './FiltroPeriodo'
import { FunilCredito } from './FunilCredito'
import { PlacarBancos } from './PlacarBancos'
import { ResultadoRosca } from './ResultadoRosca'

const periodoPadrao = () => ATALHOS.find((a) => a.chave === ATALHO_PADRAO)!.periodo()

/** Painel de análise do F&I, usado na página do F&I e na aba do Analytics.
 *  O escopo vem da RLS: vendedor vê só o dele; admin vê a loja e pode filtrar um vendedor. */
export function PainelAnaliseFi() {
  const { isAdmin } = useAuthContext()
  const [periodo, setPeriodo] = useState<PeriodoAnalise>(periodoPadrao)
  const [atalho, setAtalho] = useState<string | null>(ATALHO_PADRAO)
  const [vendedor, setVendedor] = useState<VendedorAnalise | null>(null)
  const { analise, carregando, atualizando, erro } = useAnaliseFi(periodo, vendedor?.profile_id ?? null)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FiltroPeriodo periodo={periodo} atalho={atalho} onChange={(p, a) => { setPeriodo(p); setAtalho(a) }} />
        {atualizando && !carregando && <span className="text-xs text-gray-400">Atualizando...</span>}
      </div>

      {vendedor && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary-100 bg-primary-50/60 px-4 py-2.5">
          <p className="text-sm text-gray-700">Mostrando só <strong>{vendedor.nome}</strong></p>
          <button type="button" onClick={() => setVendedor(null)} className="flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700">
            <ArrowLeftIcon className="h-4 w-4" /> Ver loja toda
          </button>
        </div>
      )}

      {erro ? (
        <p className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">Não foi possível carregar a análise. Tente de novo em instantes.</p>
      ) : carregando || !analise ? (
        <p className="text-sm text-gray-500">Carregando análise...</p>
      ) : (
        <>
          <FunilCredito analise={analise} />
          <Destaques analise={analise} />
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2"><EvolucaoDiaria dias={analise.por_dia} /></div>
            <ResultadoRosca totais={analise.totais} />
          </div>
          {isAdmin && !vendedor && <Equipe vendedores={analise.por_vendedor} onEscolher={setVendedor} />}
          <PlacarBancos bancos={analise.por_banco} titulo={vendedor ? `Placar dos bancos de ${vendedor.nome}` : undefined} />
        </>
      )}
    </div>
  )
}
