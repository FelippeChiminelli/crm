import { SELO_CLIENTE, type SituacaoCliente } from '../utils/clientes'

interface FiltroSituacaoProps {
  contagem: Record<SituacaoCliente, number>
  total: number
  valor: SituacaoCliente | null
  onChange: (valor: SituacaoCliente | null) => void
}

const ORDEM: SituacaoCliente[] = ['aprovado', 'simulando', 'versao', 'reprovado', 'sem_resposta']

/** Botões "Todos", "Aprovado", ... com a quantidade de clientes em cada situação; as vazias somem. */
export function FiltroSituacao({ contagem, total, valor, onChange }: FiltroSituacaoProps) {
  const opcoes = [
    { chave: null, rotulo: 'Todos', quantidade: total },
    ...ORDEM.filter((s) => contagem[s] > 0).map((s) => ({ chave: s, rotulo: SELO_CLIENTE[s].rotulo, quantidade: contagem[s] }))
  ]

  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {opcoes.map(({ chave, rotulo, quantidade }) => (
        <button
          key={chave ?? 'todos'}
          onClick={() => onChange(chave)}
          className={`rounded-full border px-3 py-1 text-xs font-medium ${
            valor === chave ? 'border-primary-500 bg-primary-500 text-white' : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50'
          }`}
        >
          {rotulo} <span className={valor === chave ? 'text-white/80' : 'text-gray-400'}>{quantidade}</span>
        </button>
      ))}
    </div>
  )
}
