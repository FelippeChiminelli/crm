import { supabase } from './supabaseClient'
import { getUserEmpresaId } from './authService'
import { createTask, updateTask } from './taskService'
import { logTaskEvent } from './leadHistoryService'
import type { Task } from '../types'
import { dataDaVisita, hojeLocal, STATUS_VISITA_ABERTA, tituloVisita } from '../utils/visita'

type VisitaRef = Pick<Task, 'id' | 'title' | 'due_date' | 'lead_id'>

async function getTipoVisitaId(): Promise<string> {
  const empresaId = await getUserEmpresaId()
  if (!empresaId) throw new Error('Não foi possível identificar a empresa')

  const { data, error } = await supabase
    .from('task_types')
    .select('id')
    .eq('empresa_id', empresaId)
    .eq('sistema', 'visita')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('O tipo de tarefa de visita não está configurado para esta empresa')
  return data.id
}

/** Visita ainda sem desfecho do lead, se houver (a mais recente). */
export async function getVisitaAberta(leadId: string): Promise<Task | null> {
  const tipoId = await getTipoVisitaId()
  const { data, error } = await supabase
    .from('tasks')
    .select('*, task_type:task_types(*)')
    .eq('lead_id', leadId)
    .eq('task_type_id', tipoId)
    .in('status', [...STATUS_VISITA_ABERTA])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data as Task | null
}

/** Campos comuns da tarefa. Lead sem responsável: a visita fica com quem registrou. */
async function montarTarefa(leadId: string) {
  const [tipoId, { data: lead, error }, { data: { user } }] = await Promise.all([
    getTipoVisitaId(),
    supabase.from('leads').select('name, responsible_uuid, pipeline_id').eq('id', leadId).single(),
    supabase.auth.getUser()
  ])
  if (error) throw error
  return {
    title: tituloVisita(lead.name || ''),
    lead_id: leadId,
    pipeline_id: lead.pipeline_id || undefined,
    task_type_id: tipoId,
    assigned_to: lead.responsible_uuid || user?.id
  }
}

export async function agendarVisita(leadId: string, data: string, hora: string): Promise<Task> {
  if (await getVisitaAberta(leadId)) throw new Error('Este lead já tem uma visita em aberto')
  return createTask({ ...await montarTarefa(leadId), due_date: data, due_time: hora })
}

async function concluirVisita(visita: VisitaRef, data: string): Promise<void> {
  const mudouData = visita.due_date?.slice(0, 10) !== data
  const { error } = await supabase
    .from('tasks')
    .update({
      status: 'concluida',
      visita_resultado: 'veio',
      ...(mudouData ? { due_date: data, due_time: null } : {})
    })
    .eq('id', visita.id)
  if (error) throw error
  await registrarConclusao(visita)
}

async function registrarConclusao(visita: VisitaRef): Promise<void> {
  if (!visita.lead_id) return
  try {
    await logTaskEvent(visita.lead_id, 'task_completed', visita.title, visita.id)
  } catch (err) {
    console.error('Erro ao registrar a visita no histórico do lead:', err)
  }
}

/** Visita que já aconteceu. Se havia uma em aberto, conclui essa em vez de criar outra. */
export async function registrarVisitaRealizada(leadId: string, data: string): Promise<void> {
  const aberta = await getVisitaAberta(leadId)
  if (aberta) return concluirVisita(aberta, data)

  const criada = await createTask({
    ...await montarTarefa(leadId),
    due_date: data,
    status: 'concluida',
    // O gatilho do banco só preenche completed_at em UPDATE
    completed_at: new Date().toISOString(),
    visita_resultado: 'veio'
  })
  await registrarConclusao(criada)
}

/** Resposta à pergunta "o cliente veio?". */
export async function confirmarVisita(visita: VisitaRef, veio: boolean): Promise<void> {
  if (veio) return concluirVisita(visita, dataDaVisita(visita.due_date, hojeLocal()))
  await updateTask(visita.id, { status: 'cancelada', visita_resultado: 'nao_veio' })
}

/** O lead já visitou a loja, por tarefa concluída ou por etapa marcada como visita realizada? */
export async function leadTemVisitaRealizada(leadId: string): Promise<boolean> {
  const tipoId = await getTipoVisitaId()
  const { count, error } = await supabase
    .from('tasks')
    .select('id', { count: 'exact', head: true })
    .eq('lead_id', leadId)
    .eq('task_type_id', tipoId)
    .eq('status', 'concluida')
    .or('visita_resultado.is.null,visita_resultado.eq.veio')
  if (error) throw error
  if (count) return true

  const { data: etapas, error: erroEtapas } = await supabase
    .from('funil_marcacoes_etapa')
    .select('stage_id')
    .eq('marcacao', 'visita_realizada')
  if (erroEtapas) throw erroEtapas
  if (!etapas?.length) return false

  const { count: passagens, error: erroHistorico } = await supabase
    .from('lead_pipeline_history')
    .select('id', { count: 'exact', head: true })
    .eq('lead_id', leadId)
    .in('change_type', ['created', 'stage_changed', 'both_changed'])
    .in('stage_id', etapas.map(etapa => etapa.stage_id))
  if (erroHistorico) throw erroHistorico
  return !!passagens
}
