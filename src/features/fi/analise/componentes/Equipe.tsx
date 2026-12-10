import { UsersIcon } from '@heroicons/react/24/outline'
import { Bloco } from '../../components/layout/Pagina'
import { taxaAprovacao } from '../periodos'
import type { VendedorAnalise } from '../tipos'
import { AnelTaxa } from './AnelTaxa'

function iniciais(nome: string): string {
  return nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')
}

function BarraVendedor({ v }: { v: VendedorAnalise }) {
  const partes = [
    { valor: v.aprovadas, cor: 'bg-green-500' },
    { valor: v.reprovadas, cor: 'bg-red-500' },
    { valor: v.erros, cor: 'bg-gray-300' }
  ]
  return (
    <span className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-gray-100">
      {partes.map(({ valor, cor }, i) => (
        <span key={i} className={cor} style={{ width: `${v.simulacoes ? (valor / v.simulacoes) * 100 : 0}%` }} />
      ))}
    </span>
  )
}

/** Só para admin: um cartão por vendedor; o clique mostra o painel só dele. */
export function Equipe({ vendedores, onEscolher }: { vendedores: VendedorAnalise[]; onEscolher: (v: VendedorAnalise) => void }) {
  return (
    <Bloco icone={UsersIcon} titulo="Equipe" descricao="Toque num vendedor para abrir os números dele">
      {vendedores.length === 0 ? (
        <p className="text-sm text-gray-500">Nenhuma simulação no período.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {vendedores.map((v) => (
            <button
              key={v.profile_id}
              type="button"
              onClick={() => onEscolher(v)}
              className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 text-left transition hover:border-primary-200 hover:bg-primary-50/40"
            >
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gray-900 text-sm font-semibold text-white">
                {iniciais(v.nome)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-gray-900">
                  {v.nome}
                  {v.admin && <span className="ml-1.5 text-[10px] font-semibold uppercase text-primary-600">admin</span>}
                </span>
                <span className="block text-xs text-gray-500">{v.clientes} clientes · {v.simulacoes} simulações</span>
                <BarraVendedor v={v} />
              </span>
              <AnelTaxa taxa={taxaAprovacao(v.aprovadas, v.reprovadas)} tamanho={52} />
            </button>
          ))}
        </div>
      )}
    </Bloco>
  )
}
