import { useState } from 'react'
import { ArrowDownTrayIcon } from '@heroicons/react/24/outline'
import { useToastContext } from '../../../../contexts/ToastContext'
import { baixarPacoteAgente } from '../../services/pacoteAgente'

interface BaixarAgenteProps {
  // Já existe computador conectado: o novo pacote vai substituí-lo quando for instalado.
  substituiAtual: boolean
}

/** Baixa o pacote do Aucta Agente já configurado para o vendedor logado. */
export function BaixarAgente({ substituiAtual }: BaixarAgenteProps) {
  const { showError } = useToastContext()
  const [baixando, setBaixando] = useState(false)

  const baixar = async () => {
    setBaixando(true)
    try {
      await baixarPacoteAgente()
    } catch (err) {
      showError('Não foi possível gerar o pacote', err instanceof Error ? err.message : '')
    } finally {
      setBaixando(false)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 rounded-xl border border-primary-300 bg-primary-50/60 p-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <p className="text-sm font-semibold text-gray-900">Windows</p>
          <p className="text-xs text-gray-500">Windows 10 ou 11 (64 bits). O pacote já vem configurado para a sua conta.</p>
        </div>
        <button
          onClick={baixar}
          disabled={baixando}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-60"
        >
          <ArrowDownTrayIcon className="h-4 w-4" />
          {baixando ? 'Gerando pacote...' : 'Baixar Aucta Agente'}
        </button>
      </div>
      <p className="text-xs text-gray-500">macOS: em breve.</p>
      {substituiAtual && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Você já tem um computador conectado. Ao instalar o novo pacote, ele passa a ser o seu computador e o anterior é desconectado.
        </p>
      )}
    </div>
  )
}
