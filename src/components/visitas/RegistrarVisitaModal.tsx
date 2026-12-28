import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { XMarkIcon } from '@heroicons/react/24/outline'
import type { Task } from '../../types'
import { useToastContext } from '../../contexts/ToastContext'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { agendarVisita, getVisitaAberta, registrarVisitaRealizada } from '../../services/visitaService'
import { rescheduleTask } from '../../services/taskService'
import { formatDueDateTimePTBR } from '../../utils/date'
import { ds } from '../../utils/designSystem'
import { hojeLocal } from '../../utils/visita'
import { TaskRescheduleForm, type RescheduleFormData } from '../tasks/TaskRescheduleForm'
import { VisitaRespostas } from './VisitaRespostas'

interface RegistrarVisitaModalProps {
  leadId: string
  leadName: string
  onClose: () => void
  onRegistrada?: () => void | Promise<void>
}

type Modo = 'agendar' | 'realizada'

const mensagem = (err: unknown) => (err instanceof Error ? err.message : 'Tente novamente.')

export function RegistrarVisitaModal({ leadId, leadName, onClose, onRegistrada }: RegistrarVisitaModalProps) {
  const { showSuccess, showError } = useToastContext()
  const hoje = hojeLocal()
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [aberta, setAberta] = useState<Task | null>(null)
  const [remarcando, setRemarcando] = useState(false)
  const [modo, setModo] = useState<Modo>('agendar')
  const [data, setData] = useState(hoje)
  const [hora, setHora] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEscapeKey(true, onClose)

  useEffect(() => {
    let ativo = true
    getVisitaAberta(leadId)
      .then(visita => { if (ativo) setAberta(visita) })
      .catch(err => {
        console.error('Erro ao buscar visita em aberto:', err)
        if (ativo) setErro('Não foi possível carregar as visitas deste lead.')
      })
      .finally(() => { if (ativo) setCarregando(false) })
    return () => { ativo = false }
  }, [leadId])

  const concluir = async () => {
    await onRegistrada?.()
    onClose()
  }

  const trocarModo = (novo: Modo) => {
    setModo(novo)
    setData(hoje)
  }

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault()
    setSalvando(true)
    try {
      if (modo === 'agendar') await agendarVisita(leadId, data, hora)
      else await registrarVisitaRealizada(leadId, data)
      showSuccess(modo === 'agendar' ? 'Visita agendada' : 'Visita registrada')
      await concluir()
    } catch (err) {
      console.error('Erro ao registrar visita:', err)
      showError('Erro ao registrar visita', mensagem(err))
    } finally {
      setSalvando(false)
    }
  }

  const remarcar = async (dados: RescheduleFormData) => {
    if (!aberta) return
    setSalvando(true)
    try {
      await rescheduleTask(aberta.id, { ...dados, due_time: dados.due_time || undefined })
      showSuccess('Visita remarcada')
      await concluir()
    } catch (err) {
      console.error('Erro ao remarcar visita:', err)
      showError('Erro ao remarcar visita', mensagem(err))
    } finally {
      setSalvando(false)
    }
  }

  const conteudo = () => {
    if (carregando) return <p className="py-6 text-center text-sm text-gray-500">Carregando...</p>
    if (erro) return <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{erro}</p>

    if (aberta && remarcando) {
      return (
        <TaskRescheduleForm
          currentDueDate={aberta.due_date?.slice(0, 10)}
          currentDueTime={aberta.due_time?.slice(0, 5)}
          isSubmitting={salvando}
          onSubmit={remarcar}
          onCancel={() => setRemarcando(false)}
        />
      )
    }

    if (aberta) {
      return (
        <div className="space-y-3">
          <p className="text-sm text-gray-700">
            Este lead já tem uma visita em aberto: <strong>{formatDueDateTimePTBR(aberta.due_date, aberta.due_time?.slice(0, 5))}</strong>
          </p>
          <VisitaRespostas visita={aberta} onRespondida={concluir} onRemarcar={() => setRemarcando(true)} />
        </div>
      )
    }

    return (
      <form onSubmit={salvar} className="space-y-4">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1">
          {([['agendar', 'Vai visitar'], ['realizada', 'Já visitou']] as const).map(([id, rotulo]) => (
            <button
              key={id}
              type="button"
              aria-pressed={modo === id}
              onClick={() => trocarModo(id)}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${modo === id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
            >
              {rotulo}
            </button>
          ))}
        </div>

        <div className={modo === 'agendar' ? 'grid grid-cols-2 gap-3' : ''}>
          <label className="block text-sm font-medium text-gray-700">
            Data
            <input
              type="date"
              required
              value={data}
              min={modo === 'agendar' ? hoje : undefined}
              max={modo === 'realizada' ? hoje : undefined}
              onChange={e => setData(e.target.value)}
              className={`${ds.input()} mt-1`}
            />
          </label>
          {modo === 'agendar' && (
            <label className="block text-sm font-medium text-gray-700">
              Horário
              <input type="time" required value={hora} onChange={e => setHora(e.target.value)} className={`${ds.input()} mt-1`} />
            </label>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={salvando} className={ds.button('secondary')}>Cancelar</button>
          <button type="submit" disabled={salvando} className={ds.button('primary')}>{salvando ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </form>
    )
  }

  // Portal: o chat usa transform, que prenderia o "fixed" dentro da conversa
  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div role="dialog" aria-modal="true" aria-label="Registrar visita" className="max-h-full w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-gray-900">Registrar visita</h3>
            <p className="truncate text-sm text-gray-500">{leadName}</p>
          </div>
          <button type="button" onClick={onClose} title="Fechar" className="text-gray-400 hover:text-gray-600">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        {conteudo()}
      </div>
    </div>,
    document.body
  )
}
