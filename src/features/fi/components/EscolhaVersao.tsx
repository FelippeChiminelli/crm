import { useState } from 'react'
import { useToastContext } from '../../../contexts/ToastContext'
import { escolherVersao } from '../services/fiService'

interface EscolhaVersaoProps {
  simulacaoId: string
  opcoes: string[]
}

/** O banco achou mais de uma versão para a placa; a escolha devolve a simulação para a fila. */
export function EscolhaVersao({ simulacaoId, opcoes }: EscolhaVersaoProps) {
  const { showError } = useToastContext()
  const [enviando, setEnviando] = useState<string | null>(null)

  const escolher = async (versao: string) => {
    setEnviando(versao)
    try {
      await escolherVersao(simulacaoId, versao)
    } catch (err) {
      showError('Não foi possível escolher a versão', err instanceof Error ? err.message : '')
      setEnviando(null)
    }
  }

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
      <p className="text-amber-900 mb-2">O banco encontrou mais de uma versão para esta placa. Qual é a do veículo?</p>
      <div className="flex flex-col gap-1.5">
        {opcoes.map((versao) => (
          <button
            key={versao}
            disabled={enviando !== null}
            onClick={() => escolher(versao)}
            className="text-left px-3 py-1.5 rounded-md border border-amber-300 bg-white hover:bg-amber-100 disabled:opacity-60"
          >
            {enviando === versao ? 'Enviando...' : versao}
          </button>
        ))}
      </div>
    </div>
  )
}
