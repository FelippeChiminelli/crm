import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { ClockIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { useToastContext } from '../../../contexts/ToastContext'
import { useAgora } from '../hooks/useAgora'
import type { LoteSimulacao } from '../hooks/useSimulacoes'
import { cancelarSimulacao } from '../services/fiService'
import type { FiSimulacao } from '../types'
import { cronometro } from '../utils/formatacao'
import { marcarLoteAberto } from '../utils/lotesAbertos'
import { emAndamento } from '../utils/situacao'
import { CardBanco } from './CardBanco'
import { ResumoVeiculo } from './ResumoVeiculo'

interface SimulandoBancosModalProps {
  lote: LoteSimulacao
  nomeBanco: (codigo: string) => string
  onClose: () => void
}

const instante = (iso: string) => new Date(iso).getTime()

export function SimulandoBancosModal({ lote, nomeBanco, onClose }: SimulandoBancosModalProps) {
  const { showError } = useToastContext()
  const navigate = useNavigate()
  const leadId = lote.simulacoes[0]?.lead_id
  const [cancelando, setCancelando] = useState(false)
  useEffect(() => marcarLoteAberto(lote.id), [lote.id])
  const rodando = lote.simulacoes.some(emAndamento)
  const agora = useAgora(rodando)
  const fim = rodando ? agora : Math.max(...lote.simulacoes.map((s) => instante(s.concluido_em ?? s.created_at)))

  const cancelar = async () => {
    setCancelando(true)
    const naFila = lote.simulacoes.filter((s) => s.status === 'pendente')
    const falhas = (await Promise.allSettled(naFila.map((s) => cancelarSimulacao(s.id)))).filter((r) => r.status === 'rejected')
    if (falhas.length) showError('Alguns bancos já estavam respondendo e não foram cancelados')
    setCancelando(false)
  }

  return createPortal(
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[10000] p-4">
      <div className="bg-gray-50 rounded-xl shadow-xl max-w-6xl w-full max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between px-5 py-4 bg-white rounded-t-xl border-b border-gray-100">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Simulando bancos</h2>
            <p className="text-sm text-gray-500">{rodando ? 'Aguardando resultados...' : 'Simulação finalizada.'}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[11px] text-gray-500">Tempo total de execução</p>
              <p className="flex items-center gap-1 font-mono text-lg font-semibold text-gray-900">
                <ClockIcon className="w-4 h-4 text-gray-400" />
                {cronometro(fim - instante(lote.criadoEm))}
              </p>
            </div>
            <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600" aria-label="Fechar">
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-5 py-3 bg-white border-b border-gray-100">
          <ResumoVeiculo simulacoes={lote.simulacoes} />
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ordenarPorChegada(lote.simulacoes).map((s) => (
            <CardBanco key={s.id} simulacao={s} nomeBanco={nomeBanco(s.banco)} />
          ))}
        </div>

        <div className="flex justify-end gap-2 px-5 py-3 bg-white rounded-b-xl border-t border-gray-100">
          {rodando && (
            <button
              onClick={cancelar}
              disabled={cancelando}
              className="px-4 py-2 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-60"
            >
              {cancelando ? 'Cancelando...' : 'Cancelar simulação'}
            </button>
          )}
          {!rodando && leadId ? (
            <button
              onClick={() => {
                onClose()
                navigate(`/fi/clientes/${leadId}`)
              }}
              className="px-4 py-2 text-sm rounded-lg bg-primary-500 text-white font-medium hover:bg-primary-600"
            >
              Ver resultados detalhados
            </button>
          ) : (
            <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50">
              Fechar
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}

/** Bancos que já responderam primeiro, na ordem em que chegaram; os que ainda simulam vão para o fim. */
function ordenarPorChegada(simulacoes: FiSimulacao[]): FiSimulacao[] {
  const chegada = (s: FiSimulacao) => (emAndamento(s) || !s.concluido_em ? Infinity : instante(s.concluido_em))
  return [...simulacoes].sort((a, b) => chegada(a) - chegada(b) || a.banco.localeCompare(b.banco))
}
