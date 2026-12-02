import type { OpcaoParcela } from '../types'
import { moeda } from '../utils/formatacao'

interface OpcoesParcelasProps {
  parcelas: OpcaoParcela[]
  prazoSelecionado: number | null
}

/** Prazos devolvidos pelo banco, do maior para o menor; o prazo que o banco destacou fica marcado. */
export function OpcoesParcelas({ parcelas, prazoSelecionado }: OpcoesParcelasProps) {
  if (parcelas.length === 0) return null
  const ordenadas = [...parcelas].sort((a, b) => b.prazo - a.prazo)

  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-gray-800">Opções de parcelas</p>
      <div className="grid grid-cols-2 gap-1.5">
        {ordenadas.map((p) => (
          <div
            key={p.prazo}
            className={`flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs ${
              p.prazo === prazoSelecionado ? 'bg-primary-50 ring-1 ring-primary-300' : 'bg-gray-100'
            }`}
          >
            <span className="font-semibold text-gray-800">{p.prazo}x</span>
            <span className="text-gray-700">
              {moeda(p.valor)}
              {p.situacao === 'avaliar' && <span className="ml-1 text-amber-600" title="Em avaliação pelo banco">•</span>}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
