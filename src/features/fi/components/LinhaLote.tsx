import { Link } from 'react-router-dom'
import type { LoteSimulacao } from '../hooks/useSimulacoes'
import { moeda } from '../utils/formatacao'
import { nomeQuemSimulou, rotuloResponsavelLead } from '../utils/quemSimulou'
import { seloDe } from '../utils/situacao'

interface LinhaLoteProps {
  lote: LoteSimulacao
  nomeBanco: (codigo: string) => string
  onAbrir: () => void
  mostrarLead?: boolean
}

/** Resumo de um lote: quando, qual veículo e como cada banco respondeu. */
export function LinhaLote({ lote, nomeBanco, onAbrir, mostrarLead }: LinhaLoteProps) {
  const primeira = lote.simulacoes[0]
  const negociacao = primeira?.entrada.negociacao

  return (
    <li className="border border-gray-200 rounded-lg bg-white hover:bg-gray-50">
      <div className="flex items-center justify-between gap-2 px-3 pt-3 text-xs text-gray-500">
        <div className="flex items-center gap-2 min-w-0">
          <span>{new Date(lote.criadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span>
          {primeira && !mostrarLead && (
            <span className="truncate font-medium text-gray-700">{rotuloResponsavelLead(primeira, false)}</span>
          )}
          {mostrarLead && primeira && (
            <>
              <span className="truncate font-medium text-gray-700">responsável: {nomeQuemSimulou(primeira)}</span>
              <span>-</span>
              <Link to={`/leads/${primeira.lead_id}`} className="truncate font-medium text-gray-900 hover:text-primary-600">
                lead: {primeira.leads?.name ?? 'Lead'}
              </Link>
            </>
          )}
        </div>
        {negociacao && (
          <span className="flex-shrink-0">
            {negociacao.placa} · {moeda(negociacao.valor_veiculo)}
          </span>
        )}
      </div>
      <button onClick={onAbrir} className="w-full text-left px-3 pb-3 pt-1.5 flex flex-wrap gap-1.5">
        {lote.simulacoes.map((s) => {
          const selo = seloDe(s)
          return (
            <span key={s.id} className={`px-2 py-0.5 text-[11px] font-medium rounded ${selo.classe}`}>
              {nomeBanco(s.banco)}: {selo.rotulo}
            </span>
          )
        })}
        <span className="ml-auto text-xs font-medium text-primary-600">Ver resultados</span>
      </button>
    </li>
  )
}
