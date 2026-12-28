import React, { useState, useEffect, useRef } from 'react'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import {
  XMarkIcon,
  CalendarIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  CheckIcon,
  PencilIcon,
  UserIcon,
  TagIcon,
  ChatBubbleLeftEllipsisIcon,
  ArrowPathIcon,
  EyeIcon,
  TrashIcon
} from '@heroicons/react/24/outline'
import type { Task, TaskPriority, TaskStatus, Lead, Pipeline } from '../../types'
import { getAllProfiles } from '../../services/profileService'
import { getLeads, getLeadById } from '../../services/leadService'
import { getPipelines } from '../../services/pipelineService'
import { useTasksLogic } from '../../hooks/useTasksLogic'
import { StyledSelect } from '../ui/StyledSelect'
import { useAuthContext } from '../../contexts/AuthContext'
import { LeadDetailModal } from '../leads/LeadDetailModal'
import { useToastContext } from '../../contexts/ToastContext'
import { formatTaskTypeName } from '../../utils/taskTypeDisplay'
import { rescheduleTask } from '../../services/taskService'
import { VisitaConfirmacao } from '../visitas/VisitaConfirmacao'
import { TaskRescheduleForm } from './TaskRescheduleForm'
import type { RescheduleFormData } from './TaskRescheduleForm'
import { TaskRescheduleHistory } from './TaskRescheduleHistory'

interface EditTaskModalProps {
  isOpen: boolean
  task: Task | null
  onClose: () => void
  onSubmit: (taskData: Partial<Task>) => Promise<void>
  onDelete?: (taskId: string) => Promise<void>
  onRefresh?: () => void | Promise<void>
}

export default function EditTaskModal({
  isOpen,
  task,
  onClose,
  onSubmit,
  onDelete,
  onRefresh,
}: EditTaskModalProps) {
  const { taskTypes } = useTasksLogic()
  const { isAdmin, user } = useAuthContext()
  const [isEditing, setIsEditing] = useState(false)
  const [isRescheduling, setIsRescheduling] = useState(false)
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    assigned_to: '',
    priority: 'media' as TaskPriority,
    status: 'pendente' as TaskStatus,
    due_date: '',
    due_time: '',
    task_type_id: '',
    lead_id: '',
    pipeline_id: '',
    tags: [] as string[]
  })
  const [profiles, setProfiles] = useState<{ uuid: string; full_name: string; email: string }[]>([])
  const [leads, setLeads] = useState<Lead[]>([])
  const [pipelines, setPipelines] = useState<Pipeline[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [estimatedMinutes, setEstimatedMinutes] = useState<number | undefined>(undefined)
  const [tagInput, setTagInput] = useState('')
  
  // Estados para modal de detalhes do lead
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null)
  const [showLeadModal, setShowLeadModal] = useState(false)
  const [loadingLead, setLoadingLead] = useState(false)
  const { showError, showSuccess } = useToastContext()
  const leadLoadedRef = useRef<string | null>(null)
  const [taskLead, setTaskLead] = useState<Lead | null>(null) // Lead específico da tarefa

  // Carregar perfis quando o modal abrir
  useEffect(() => {
    const loadProfiles = async () => {
      if (isOpen) {
        try {
          const { data: profilesData, error } = await getAllProfiles()
          if (error) throw new Error(error.message)
          setProfiles(profilesData || [])
        } catch (err) {
          console.error('Erro ao carregar perfis:', err)
        }
      }
    }

    const loadRelated = async () => {
      if (isOpen) {
        try {
          const [leadsRes, pipelinesRes] = await Promise.all([
            getLeads(),
            getPipelines()
          ])
          setLeads(leadsRes.data || [])
          setPipelines(pipelinesRes.data || [])
        } catch (err) {
          console.error('Erro ao carregar leads/pipelines:', err)
          setLeads([])
          setPipelines([])
        }
      }
    }

    loadProfiles()
    loadRelated()
  }, [isOpen])

  // Preencher formulário quando task mudar
  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title || '',
        description: task.description || '',
        assigned_to: task.assigned_to || '',
        priority: task.priority || 'media',
        status: task.status || 'pendente',
        due_date: task.due_date ? task.due_date.split('T')[0] : '',
        due_time: task.due_time || '',
        task_type_id: task.task_type_id || '',
        lead_id: task.lead_id || '',
        pipeline_id: task.pipeline_id || '',
        tags: task.tags || []
      })
      setEstimatedMinutes(task.estimated_hours ? Math.round(task.estimated_hours * 60) : undefined)
      setErrors({})
      setIsEditing(false)
      setIsRescheduling(false)

      // Se a tarefa já vem com o lead populado, usar ele diretamente
      if (task.lead && task.lead.id) {
        setTaskLead(task.lead)
        // Também adicionar à lista para uso no select
        setLeads(prev => {
          const exists = prev.find(l => l.id === task.lead!.id)
          if (exists) return prev
          return [...prev, task.lead!]
        })
      } else if (task.lead_id) {
        // Se não veio populado mas tem lead_id, buscar
        setTaskLead(null) // Resetar enquanto busca
      } else {
        setTaskLead(null)
      }
    }
  }, [task])

  // Buscar o lead específico da tarefa se não estiver na lista carregada
  useEffect(() => {
    if (!task?.lead_id || !isOpen || taskLead) {
      // Se já temos o lead ou não há lead_id, não fazer nada
      return
    }

    const leadId = task.lead_id

    // Evitar buscar o mesmo lead múltiplas vezes
    if (leadLoadedRef.current === leadId) return

    const loadTaskLead = async () => {
      // Verificar primeiro se o lead já está na lista carregada
      setLeads(prev => {
        const leadExists = prev.find(l => l.id === leadId)
        if (leadExists) {
          setTaskLead(leadExists)
          leadLoadedRef.current = leadId
          return prev
        }
        return prev
      })

      // Aguardar um pouco para garantir que a lista inicial foi carregada
      await new Promise(resolve => setTimeout(resolve, 300))

      // Verificar novamente após o delay
      setLeads(prev => {
        const leadExists = prev.find(l => l.id === leadId)
        if (leadExists) {
          setTaskLead(leadExists)
          leadLoadedRef.current = leadId
          return prev
        }

        // Se ainda não estiver, buscar o lead específico
        leadLoadedRef.current = leadId
        getLeadById(leadId).then(({ data: lead, error }) => {
          if (!error && lead) {
            setTaskLead(lead)
            setLeads(currentLeads => {
              const exists = currentLeads.find(l => l.id === lead.id)
              if (exists) return currentLeads
              return [...currentLeads, lead]
            })
          } else {
            console.error('Erro ao buscar lead:', error)
            leadLoadedRef.current = null
          }
        }).catch(err => {
          console.error('Erro ao buscar lead da tarefa:', err)
          leadLoadedRef.current = null
        })

        return prev
      })
    }

    loadTaskLead()
  }, [task?.lead_id, isOpen, taskLead])

  // Sincronizar pipeline automaticamente ao trocar o Lead (em modo edição)
  useEffect(() => {
    if (!isEditing) return
    if (formData.lead_id) {
      const selected = leads.find(l => l.id === formData.lead_id)
      if (selected && selected.pipeline_id !== formData.pipeline_id) {
        setFormData(prev => ({ ...prev, pipeline_id: selected.pipeline_id || '' }))
      }
    } else if (formData.pipeline_id) {
      setFormData(prev => ({ ...prev, pipeline_id: '' }))
    }
  }, [isEditing, formData.lead_id, leads])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validação
    const newErrors: Record<string, string> = {}
    
    if (!formData.title.trim()) {
      newErrors.title = 'Título é obrigatório'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setIsSubmitting(true)
    
    try {
      const taskData: Partial<Task> = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        assigned_to: formData.assigned_to || undefined,
        priority: formData.priority,
        status: formData.status,
        due_date: formData.due_date || undefined,
        due_time: formData.due_time || undefined,
        task_type_id: formData.task_type_id || undefined,
        lead_id: formData.lead_id || undefined,
        pipeline_id: formData.pipeline_id || undefined,
        tags: (formData.tags && formData.tags.length > 0) ? formData.tags : undefined,
        estimated_hours: estimatedMinutes ? estimatedMinutes / 60 : undefined
      }

      await onSubmit(taskData)
      await onRefresh?.()
      onClose()
    } catch (error) {
      console.error('Erro ao editar tarefa:', error)
      setErrors({ submit: 'Erro ao salvar tarefa. Tente novamente.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    if (!isSubmitting) {
      onClose()
    }
  }
  
  useEscapeKey(isOpen, handleClose)

  const handleMarkCompleted = async () => {
    if (!task) return
    setIsSubmitting(true)
    try {
      await onSubmit({ status: 'concluida' })
      await onRefresh?.()
      onClose()
    } catch (error) {
      console.error('Erro ao concluir tarefa:', error)
      setErrors({ submit: 'Erro ao concluir tarefa. Tente novamente.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  const isActiveTask = task?.status !== 'concluida' && task?.status !== 'cancelada'
  const canReschedule = !!task && isActiveTask && (isAdmin || task.assigned_to === user?.id)

  const handleRescheduleSubmit = async (data: RescheduleFormData) => {
    if (!task) return
    setIsSubmitting(true)
    setErrors({})
    try {
      await rescheduleTask(task.id, {
        due_date: data.due_date,
        due_time: data.due_time || undefined,
        reason: data.reason,
      })
      setFormData(prev => ({
        ...prev,
        due_date: data.due_date,
        due_time: data.due_time,
      }))
      setHistoryRefreshKey(k => k + 1)
      setIsRescheduling(false)
      await onRefresh?.()
      showSuccess('Tarefa reagendada', 'O prazo foi atualizado com sucesso.')
    } catch (error) {
      console.error('Erro ao reagendar tarefa:', error)
      setErrors({
        submit: error instanceof Error ? error.message : 'Erro ao reagendar tarefa. Tente novamente.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetToTask = () => {
    if (!task) return
    setFormData({
      title: task.title || '',
      description: task.description || '',
      assigned_to: task.assigned_to || '',
      priority: task.priority || 'media',
      status: task.status || 'pendente',
      due_date: task.due_date ? task.due_date.split('T')[0] : '',
      due_time: task.due_time || '',
      task_type_id: task.task_type_id || '',
      lead_id: task.lead_id || '',
      pipeline_id: task.pipeline_id || '',
      tags: task.tags || []
    })
    setEstimatedMinutes(task.estimated_hours ? Math.round(task.estimated_hours * 60) : undefined)
  }

  const handleOpenLeadModal = async () => {
    if (!formData.lead_id) return
    
    // Se já temos o lead carregado, usar ele
    if (taskLead && taskLead.id === formData.lead_id) {
      setSelectedLead(taskLead)
      setShowLeadModal(true)
      return
    }
    
    setLoadingLead(true)
    try {
      const { data: lead, error } = await getLeadById(formData.lead_id)
      if (error || !lead) {
        showError('Erro ao carregar detalhes do lead')
        return
      }
      setSelectedLead(lead)
      setShowLeadModal(true)
      // Atualizar o taskLead também
      setTaskLead(lead)
    } catch (error) {
      console.error('Erro ao buscar lead:', error)
      showError('Erro ao carregar detalhes do lead')
    } finally {
      setLoadingLead(false)
    }
  }

  if (!isOpen || !task) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-end z-[9999]" style={{ margin: 0, padding: 0 }}>
      <div className="bg-white w-full sm:w-full md:w-[600px] lg:w-[700px] h-screen flex flex-col">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between p-3 lg:p-6 border-b border-gray-200 flex-shrink-0 gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 lg:gap-3">
              <div className="p-1.5 lg:p-2 bg-orange-100 rounded-lg">
                <PencilIcon className="w-5 h-5 lg:w-6 lg:h-6 text-orange-500" />
              </div>
              <div>
                <h3 className="text-base lg:text-lg font-semibold text-gray-900">Detalhes da Tarefa</h3>
                <p className="text-xs lg:text-sm text-gray-600 line-clamp-1">{task.title}</p>
              </div>
            </div>
            {/* Close button mobile */}
            <button 
              onClick={handleClose} 
              className="lg:hidden text-gray-400 hover:text-gray-600 transition-colors p-1"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
          <div className="flex flex-row items-center gap-1.5 sm:gap-2 w-full lg:w-auto">
            {!isEditing && !isRescheduling && (
              <>
                {isAdmin && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1 px-2 sm:px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 transition-colors min-w-0"
                  >
                    <PencilIcon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">Editar</span>
                  </button>
                )}
                {canReschedule && (
                  <button
                    onClick={() => setIsRescheduling(true)}
                    className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1 px-2 sm:px-3 py-2 text-xs font-medium text-blue-700 bg-white border border-blue-300 rounded-lg hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors min-w-0"
                  >
                    <CalendarIcon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">Reagendar</span>
                  </button>
                )}
                {isAdmin && onDelete && (
                  <button
                    onClick={() => onDelete(task.id)}
                    disabled={isSubmitting}
                    className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1 px-2 sm:px-3 py-2 text-xs font-medium text-red-600 bg-white border border-red-300 rounded-lg hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-w-0"
                    title="Excluir tarefa"
                  >
                    <TrashIcon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">Excluir</span>
                  </button>
                )}
                <button
                  onClick={handleMarkCompleted}
                  disabled={isSubmitting || task.status === 'concluida'}
                  className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1 px-2 sm:px-3 py-2 text-xs font-medium text-white bg-green-600 border border-transparent rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-w-0"
                >
                  <CheckIcon className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">Concluir</span>
                </button>
              </>
            )}
            {/* Close button desktop */}
            <button 
              onClick={handleClose} 
              className="hidden lg:inline-flex text-gray-400 hover:text-gray-600 transition-colors ml-1"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content - Scrollável */}
        <div className="flex-1 overflow-y-auto p-3 lg:p-6 min-h-0">
          {errors.submit && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg mb-6">
              <p className="text-red-600 text-sm">{errors.submit}</p>
            </div>
          )}

          {!isEditing && !isRescheduling ? (
            <div className="space-y-4 lg:space-y-6">
              <VisitaConfirmacao
                task={task}
                onRespondida={async () => {
                  await onRefresh?.()
                  onClose()
                }}
                onRemarcar={() => setIsRescheduling(true)}
              />
              {/* Seção: Informações Básicas */}
              <div className={`rounded-lg p-3 lg:p-4 ${isEditing ? 'bg-orange-50' : 'bg-gray-50'}`}>
                <h4 className="text-sm font-semibold text-gray-900 mb-3 lg:mb-4 flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-orange-600" />
                  Informações Básicas
                </h4>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Título</label>
                    <p className="text-sm text-gray-900 border border-gray-200 rounded px-3 py-2 bg-white">{formData.title || 'Não informado'}</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Responsável</label>
                    <p className="text-sm text-gray-900 border border-gray-200 rounded px-3 py-2 bg-white">{profiles.find(p => p.uuid === formData.assigned_to)?.full_name || 'Não informado'}</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Tipo</label>
                    <p className="text-sm text-gray-900 border border-gray-200 rounded px-3 py-2 bg-white">{formatTaskTypeName(taskTypes.find(t => t.id === formData.task_type_id)?.name) || 'Não informado'}</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Lead</label>
                    {formData.lead_id ? (
                      <div className="flex items-center gap-2">
                        <p className="flex-1 text-sm text-gray-900 border border-gray-200 rounded px-3 py-2 bg-white">
                          {taskLead?.name || leads.find(l => l.id === formData.lead_id)?.name || 'Carregando...'}
                        </p>
                        <button
                          onClick={handleOpenLeadModal}
                          disabled={loadingLead || !taskLead}
                          className="text-gray-400 hover:text-orange-600 transition-colors p-2 disabled:opacity-50 disabled:cursor-not-allowed rounded hover:bg-gray-100 min-h-[36px] min-w-[36px] flex items-center justify-center"
                          title="Ver detalhes do lead"
                        >
                          <EyeIcon className="w-5 h-5" />
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-900 border border-gray-200 rounded px-3 py-2 bg-white">Não informado</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Pipeline</label>
                    <p className="text-sm text-gray-900 border border-gray-200 rounded px-3 py-2 bg-white">{(pipelines.find(p => p.id === formData.pipeline_id)?.name) || 'Não informado'}</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
                    <p className="text-sm text-gray-900 border border-gray-200 rounded px-3 py-2 bg-white capitalize">{formData.status.replace('_',' ')}</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Prioridade</label>
                    <p className="text-sm text-gray-900 border border-gray-200 rounded px-3 py-2 bg-white capitalize">{formData.priority}</p>
                  </div>
                </div>
              </div>

              {/* Seção: Prazo e Estimativa */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                <div className="rounded-lg p-3 lg:p-4 bg-gray-50">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3 lg:mb-4 flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4 text-orange-600" />
                    Prazo
                  </h4>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Data de Vencimento</label>
                      <p className="text-sm text-gray-900 border border-gray-200 rounded px-3 py-2 bg-white">{formData.due_date ? new Date(formData.due_date + 'T00:00:00').toLocaleDateString('pt-BR') : 'Não informado'}</p>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Horário</label>
                      <p className="text-sm text-gray-900 border border-gray-200 rounded px-3 py-2 bg-white">{formData.due_time || 'Não informado'}</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-lg p-3 lg:p-4 bg-gray-50">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3 lg:mb-4 flex items-center gap-2">
                    <ClockIcon className="w-4 h-4 text-orange-600" />
                    Estimativa
                  </h4>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Estimativa (minutos)</label>
                    <p className="text-sm text-gray-900 border border-gray-200 rounded px-3 py-2 bg-white">{estimatedMinutes ?? 'Não informado'}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg p-3 lg:p-4 bg-gray-50">
                <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <ArrowPathIcon className="w-4 h-4 text-orange-600" />
                  Histórico de reagendamentos
                </h4>
                <TaskRescheduleHistory taskId={task.id} refreshKey={historyRefreshKey} />
              </div>

              {/* Seção: Descrição e Tags */}
              <div className="rounded-lg p-3 lg:p-4 bg-gray-50">
                <h4 className="text-sm font-semibold text-gray-900 mb-3 lg:mb-4 flex items-center gap-2">
                  <ChatBubbleLeftEllipsisIcon className="w-4 h-4 text-orange-600" />
                  Descrição
                </h4>
                <p className="text-sm text-gray-900 border border-gray-200 rounded px-3 py-2 bg-white whitespace-pre-wrap min-h-[60px]">{formData.description || 'Nenhuma descrição'}</p>
              </div>
              {formData.tags && formData.tags.length > 0 && (
                <div className="rounded-lg p-3 lg:p-4 bg-gray-50">
                  <h4 className="text-sm font-semibold text-gray-900 mb-3 lg:mb-4 flex items-center gap-2">
                    <TagIcon className="w-4 h-4 text-orange-600" />
                    Tags
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {formData.tags.map((tag, idx) => (
                      <span key={idx} className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">{tag}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : isRescheduling ? (
            <TaskRescheduleForm
              currentDueDate={formData.due_date}
              currentDueTime={formData.due_time}
              isSubmitting={isSubmitting}
              onSubmit={handleRescheduleSubmit}
              onCancel={() => {
                setIsRescheduling(false)
                setErrors({})
              }}
            />
          ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
            {/* Informações Básicas */}
            <div className="space-y-4 lg:col-span-2">
              <h3 className="text-base lg:text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                Informações Básicas
              </h3>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Título */}
                <div className="lg:col-span-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <UserIcon className="w-4 h-4 inline mr-1" />
                    Título da Tarefa *
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent ${
                      errors.title ? 'border-red-300' : ''
                    }`}
                    placeholder="Digite o título da tarefa..."
                    disabled={isSubmitting}
                  />
                  {errors.title && (
                    <p className="text-red-600 text-sm mt-1">{errors.title}</p>
                  )}
                </div>

                {/* Responsável */}
                <div className="lg:col-span-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <UserIcon className="w-4 h-4 inline mr-1" />
                    Responsável
                  </label>
                  <StyledSelect
                    options={[{ value: '', label: 'Selecionar responsável' }, ...profiles.map(p => ({ value: p.uuid, label: p.full_name || p.email }))]}
                    value={formData.assigned_to || ''}
                    onChange={(val) => setFormData(prev => ({ ...prev, assigned_to: val }))}
                  />
                </div>

                {/* Tipo de Tarefa */}
                <div className="lg:col-span-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tipo de Tarefa
                  </label>
                  <StyledSelect
                    options={[{ value: '', label: 'Selecionar tipo' }, ...(taskTypes || []).map(t => ({ value: t.id, label: formatTaskTypeName(t.name) }))]}
                    value={formData.task_type_id || ''}
                    onChange={(val) => setFormData(prev => ({ ...prev, task_type_id: val }))}
                  />
                </div>

                {/* Lead Relacionado */}
                <div className="lg:col-span-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Lead Relacionado
                  </label>
                  <StyledSelect
                    options={[{ value: '', label: 'Selecionar lead' }, ...leads.map(l => ({ value: l.id, label: `${l.name}${l.company ? ` (${l.company})` : ''}` }))]}
                    value={formData.lead_id || ''}
                    onChange={(val) => setFormData(prev => ({ ...prev, lead_id: val }))}
                  />
                </div>

                {/* Pipeline Relacionado (somente leitura, auto pelo Lead) */}
                <div className="lg:col-span-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Pipeline Relacionado
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={pipelines.find(p => p.id === formData.pipeline_id)?.name || (formData.lead_id ? 'Carregando...' : 'Selecione um lead')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 cursor-not-allowed"
                      disabled
                      readOnly
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                      <span className="text-xs text-gray-500 bg-orange-100 px-2 py-1 rounded">
                        Auto
                      </span>
                    </div>
                  </div>
                </div>

                {/* Descrição */}
                <div className="lg:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <ChatBubbleLeftEllipsisIcon className="w-4 h-4 inline mr-1" />
                    Descrição
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent min-h-[80px]"
                    placeholder="Descreva detalhes da tarefa..."
                    rows={3}
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            </div>

            {/* Status e Prioridade */}
            <div className="space-y-4 lg:col-span-1">
              <h3 className="text-base lg:text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                Status e Prioridade
              </h3>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <TagIcon className="w-4 h-4 inline mr-1" />
                    Status
                  </label>
                  <StyledSelect
                    options={[
                      { value: 'pendente', label: 'Pendente' },
                      { value: 'em_andamento', label: 'Em Andamento' },
                      { value: 'concluida', label: 'Concluída' },
                      { value: 'atrasada', label: 'Atrasada' },
                      { value: 'cancelada', label: 'Cancelada' }
                    ]}
                    value={formData.status}
                    onChange={(val) => setFormData(prev => ({ ...prev, status: val as TaskStatus }))}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <ExclamationTriangleIcon className="w-4 h-4 inline mr-1" />
                    Prioridade
                  </label>
                  <StyledSelect
                    options={[
                      { value: 'baixa', label: 'Baixa' },
                      { value: 'media', label: 'Média' },
                      { value: 'alta', label: 'Alta' },
                      { value: 'urgente', label: 'Urgente' }
                    ]}
                    value={formData.priority}
                    onChange={(val) => setFormData(prev => ({ ...prev, priority: val as TaskPriority }))}
                  />
                </div>
              </div>
            </div>

            {/* Prazo (Data e Hora) */}
            <div className="space-y-4 lg:col-span-1">
              <h3 className="text-base lg:text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                Prazo
              </h3>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <CalendarIcon className="w-4 h-4 inline mr-1" />
                    <span className="whitespace-nowrap">Data de Vencimento</span>
                  </label>
                  <input
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <ClockIcon className="w-4 h-4 inline mr-1" />
                    <span className="whitespace-nowrap">Horário</span>
                  </label>
                  <input
                    type="time"
                    value={formData.due_time}
                    onChange={(e) => setFormData(prev => ({ ...prev, due_time: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            </div>

            {/* Estimativa */}
            <div className="space-y-4 lg:col-span-1">
              <h3 className="text-base lg:text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2 ">
              <ClockIcon className="w-4 h-4 inline mr-1" />
                Estimativa (minutos)
              </h3>
              <input
                type="number"
                min="0"
                max="1440"
                step="10"
                value={estimatedMinutes || ''}
                onChange={(e) => setEstimatedMinutes(e.target.value ? parseInt(e.target.value) : undefined)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                placeholder="Ex: 30, 60, 120"
                disabled={isSubmitting}
              />
              {estimatedMinutes && estimatedMinutes > 0 && (
                <p className="mt-1 text-sm font-medium text-orange-600">
                  {Math.floor(estimatedMinutes / 60)}h {estimatedMinutes % 60}min
                </p>
              )}
            </div>

            {/* Tags */}
            <div className="space-y-2 lg:col-span-1">
              <h3 className="text-base lg:text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                Tags
              </h3>
              <div className="flex flex-col lg:flex-row gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), tagInput.trim() && setFormData(prev => ({ ...prev, tags: [...(prev.tags || []), tagInput.trim()] })), setTagInput(''))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  placeholder="Digite uma tag e pressione Enter"
                  disabled={isSubmitting}
                />
                <button
                  type="button"
                  onClick={() => { if (tagInput.trim()) { setFormData(prev => ({ ...prev, tags: [...(prev.tags || []), tagInput.trim()] })); setTagInput('') } }}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium"
                  disabled={isSubmitting}
                >
                  Adicionar
                </button>
              </div>
              {formData.tags && formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, tags: (prev.tags || []).filter(t => t !== tag) }))}
                        className="ml-1 text-orange-600 hover:text-orange-800"
                        disabled={isSubmitting}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Preview da Tarefa */}
            <div className="space-y-4 lg:col-span-2">
              <h3 className="text-base lg:text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                Preview da Tarefa
              </h3>

              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900">{formData.title || 'Título da tarefa'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 capitalize">{formData.status.replace('_', ' ')}</span>
                </div>
                {formData.assigned_to && (
                  <div className="flex items-center gap-2">
                    <UserIcon className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-600">
                      Responsável: {profiles.find(p => p.uuid === formData.assigned_to)?.full_name || 'N/A'}
                    </span>
                  </div>
                )}
                {formData.due_date && (
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-600">
                      Vence em: {new Date((formData.due_date || '') + 'T00:00:00').toLocaleDateString('pt-BR')} {formData.due_time && `às ${formData.due_time}`}
                    </span>
                  </div>
                )}
                {formData.description && (
                  <div className="pt-2 border-t border-gray-200">
                    <p className="text-sm text-gray-600">{formData.description}</p>
                  </div>
                )}
              </div>
            </div>
          </form>
          )}
        </div>

        {/* Footer - Sempre visível */}
        <div className="flex flex-row items-center justify-end gap-2 sm:gap-3 p-3 lg:p-6 border-t border-gray-200 bg-gray-50 flex-shrink-0">
          {!isEditing && !isRescheduling ? (
            <button
              onClick={handleClose}
              className="px-5 py-2.5 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors whitespace-nowrap"
            >
              Fechar
            </button>
          ) : (
            <>
              <button
                onClick={() => { resetToTask(); setIsEditing(false) }}
                className="px-5 py-2.5 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors whitespace-nowrap"
                disabled={isSubmitting}
              >
                Cancelar
              </button>
              <button
                onClick={handleSubmit}
                className="bg-orange-500 text-white px-4 py-2.5 text-sm rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <ArrowPathIcon className="w-4 h-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <CheckIcon className="w-4 h-4" />
                    Salvar Alterações
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Modal de detalhes do lead */}
      {selectedLead && (
        <LeadDetailModal
          lead={selectedLead}
          isOpen={showLeadModal}
          onClose={() => {
            setShowLeadModal(false)
            setSelectedLead(null)
          }}
          onLeadUpdate={(updatedLead) => {
            setSelectedLead(updatedLead)
            // Atualizar a lista de leads localmente se necessário
            setLeads(prev => prev.map(l => l.id === updatedLead.id ? updatedLead : l))
          }}
        />
      )}
    </div>
  )
} 