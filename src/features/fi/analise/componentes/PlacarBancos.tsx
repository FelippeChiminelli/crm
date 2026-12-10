import { BuildingLibraryIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import { Bloco } from '../../components/layout/Pagina'
import { LogoBanco } from '../../components/LogoBanco'
import { PROPORCAO_ERROS_ALERTA } from '../destaques'
import { taxaAprovacao } from '../periodos'
import type { BancoAnalise } from '../tipos'
import { AnelTaxa } from './AnelTaxa'

function CartaoBanco({ banco }: { banco: BancoAnalise }) {
  const taxa = taxaAprovacao(banco.aprovadas, banco.reprovadas)
  const muitosErros = banco.simulacoes > 0 && banco.erros / banco.simulacoes >= PROPORCAO_ERROS_ALERTA
  return (
    <div className="flex items-center gap-3 rounded-xl border border-gray-100 p-3">
      <AnelTaxa taxa={taxa} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <LogoBanco codigo={banco.banco} nome={banco.nome} tamanho="sm" />
          <p className="truncate font-semibold text-gray-900">{banco.nome}</p>
        </div>
        <p className="mt-1.5 text-xs text-gray-500">
          {banco.simulacoes} simulações · <span className="text-green-700">{banco.aprovadas} ✓</span> ·{' '}
          <span className="text-red-600">{banco.reprovadas} ✗</span>
        </p>
        {muitosErros && (
          <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
            <ExclamationTriangleIcon className="h-3 w-3" /> {banco.erros} sem resposta
          </p>
        )}
      </div>
    </div>
  )
}

/** Bancos do que mais aprova ao que menos aprova; sem respostas no período vão para o fim. */
export function PlacarBancos({ bancos, titulo = 'Placar dos bancos' }: { bancos: BancoAnalise[]; titulo?: string }) {
  const ordenados = [...bancos].sort(
    (a, b) => (taxaAprovacao(b.aprovadas, b.reprovadas) ?? -1) - (taxaAprovacao(a.aprovadas, a.reprovadas) ?? -1)
  )
  return (
    <Bloco icone={BuildingLibraryIcon} titulo={titulo} descricao="O anel é a taxa de aprovação sobre as respostas do banco">
      {ordenados.length === 0 ? (
        <p className="text-sm text-gray-500">Nenhuma simulação no período.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ordenados.map((b) => <CartaoBanco key={b.banco} banco={b} />)}
        </div>
      )}
    </Bloco>
  )
}
