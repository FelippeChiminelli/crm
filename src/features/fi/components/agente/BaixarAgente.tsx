import { useState } from 'react'
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline'
import { useToastContext } from '../../../../contexts/ToastContext'
import { baixarPacoteAgente } from '../../services/pacoteAgente'
import { PLATAFORMAS_AGENTE, type SistemaAgente } from '../../utils/agente'

interface BaixarAgenteProps {
  sistema: SistemaAgente
  onSistemaChange: (sistema: SistemaAgente) => void
  // Já existe computador conectado: o novo pacote vai substituí-lo quando for instalado.
  substituiAtual: boolean
}

const SISTEMAS = Object.keys(PLATAFORMAS_AGENTE) as SistemaAgente[]

/** Baixa o pacote do Aucta Agente, para o sistema escolhido, já configurado para o vendedor logado. */
export function BaixarAgente({ sistema, onSistemaChange, substituiAtual }: BaixarAgenteProps) {
  const { showError } = useToastContext()
  const [baixando, setBaixando] = useState(false)

  const baixar = async () => {
    setBaixando(true)
    try {
      await baixarPacoteAgente(sistema)
    } catch (err) {
      showError('Não foi possível gerar o pacote', err instanceof Error ? err.message : '')
    } finally {
      setBaixando(false)
    }
  }

  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="Sistema do computador" className="grid gap-3 sm:grid-cols-2">
        {SISTEMAS.map((opcao) => (
          <OpcaoSistema key={opcao} sistema={opcao} selecionado={opcao === sistema} onSelecionar={() => onSistemaChange(opcao)} />
        ))}
      </div>
      <button
        onClick={baixar}
        disabled={baixando}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-60 sm:w-auto"
      >
        <ArrowDownTrayIcon className="h-4 w-4" />
        {baixando ? 'Gerando pacote...' : `Baixar Aucta Agente para ${PLATAFORMAS_AGENTE[sistema].nome}`}
      </button>
      {substituiAtual && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Você já tem um computador conectado. Ao instalar o novo pacote, ele passa a ser o seu computador e o anterior é desconectado.
        </p>
      )}
    </div>
  )
}

interface OpcaoSistemaProps {
  sistema: SistemaAgente
  selecionado: boolean
  onSelecionar: () => void
}

function OpcaoSistema({ sistema, selecionado, onSelecionar }: OpcaoSistemaProps) {
  const plataforma = PLATAFORMAS_AGENTE[sistema]
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selecionado}
      onClick={onSelecionar}
      className={`rounded-xl border p-4 text-left transition-colors ${
        selecionado ? 'border-primary-400 bg-primary-50/60 ring-1 ring-primary-400' : 'border-gray-200 bg-white hover:border-gray-300'
      }`}
    >
      <p className="text-sm font-semibold text-gray-900">{plataforma.nome}</p>
      <p className="text-xs text-gray-500">{plataforma.requisitos} O pacote já vem configurado para a sua conta.</p>
    </button>
  )
}
