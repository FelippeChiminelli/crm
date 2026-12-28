import { useEffect, useState } from 'react'
import { useIsLojaVeiculo } from '../../hooks/useIsLojaVeiculo'
import { leadTemVisitaRealizada } from '../../services/visitaService'
import { ds } from '../../utils/designSystem'

interface PerguntaVisitaVendaProps {
  leadId: string
  /** Dia da venda (YYYY-MM-DD): sugestão e limite para a data da visita. */
  dataVenda: string
  /** Data da visita, ou null se não houve ou não se sabe. */
  onChange: (dataVisita: string | null) => void
  disabled?: boolean
}

type Resposta = 'sim' | 'nao' | 'nao_sei'

const OPCOES: { id: Resposta; rotulo: string }[] = [
  { id: 'sim', rotulo: 'Sim' },
  { id: 'nao', rotulo: 'Não' },
  { id: 'nao_sei', rotulo: 'Não sei' }
]

/** Aparece na venda só quando o lead não tem visita registrada. Nunca bloqueia a venda. */
export function PerguntaVisitaVenda({ leadId, dataVenda, onChange, disabled }: PerguntaVisitaVendaProps) {
  const isLojaVeiculo = useIsLojaVeiculo()
  const [perguntar, setPerguntar] = useState(false)
  const [resposta, setResposta] = useState<Resposta | null>(null)
  const [dataEscolhida, setDataEscolhida] = useState<string | null>(null)

  useEffect(() => {
    if (!isLojaVeiculo) return
    let ativo = true
    leadTemVisitaRealizada(leadId)
      .then(tem => { if (ativo) setPerguntar(!tem) })
      .catch(err => console.error('Erro ao verificar visitas do lead:', err))
    return () => { ativo = false }
  }, [isLojaVeiculo, leadId])

  // Acompanha a data da venda até o usuário escolher outra
  const dataVisita = dataEscolhida || dataVenda
  useEffect(() => {
    onChange(resposta === 'sim' && dataVisita ? dataVisita : null)
  }, [resposta, dataVisita, onChange])

  if (!perguntar) return null

  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2 block text-sm font-medium text-gray-700">O cliente visitou a loja?</legend>
      <div className="flex gap-2">
        {OPCOES.map(({ id, rotulo }) => (
          <button
            key={id}
            type="button"
            aria-pressed={resposta === id}
            onClick={() => setResposta(id)}
            className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
              resposta === id ? 'border-green-600 bg-green-50 text-green-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {resposta === 'sim' && (
        <label className="mt-3 block text-sm text-gray-700">
          Data da visita
          <input
            type="date"
            value={dataVisita}
            max={dataVenda || undefined}
            onChange={e => setDataEscolhida(e.target.value)}
            className={`${ds.input()} mt-1`}
          />
        </label>
      )}
    </fieldset>
  )
}
