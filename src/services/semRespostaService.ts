import { supabase } from './supabaseClient'
import { getAllowedInstanceIdsForCurrentUser } from './instancePermissionService'
import { resumirSemResposta, type SemResposta } from '../utils/semResposta'

const DIA = 24 * 60 * 60 * 1000

/** Clientes que escreveram por último nas últimas 24 horas, com a mesma visibilidade do chat. */
export async function buscarSemResposta(empresaId: string, userId: string, isAdmin: boolean): Promise<SemResposta> {
  let consulta = supabase
    .from('chat_conversations')
    .select('id, instance_id, lead_id, fone, chat_messages(direction, timestamp)')
    .eq('empresa_id', empresaId)
    .gte('updated_at', new Date(Date.now() - DIA).toISOString())

  if (!isAdmin) {
    const { data: instancias, error } = await getAllowedInstanceIdsForCurrentUser()
    if (error) throw error
    if (instancias.length === 0) return resumirSemResposta([])
    consulta = consulta.eq('assigned_user_id', userId).in('instance_id', instancias)
  }

  const { data, error } = await consulta
    .order('timestamp', { referencedTable: 'chat_messages', ascending: false })
    .limit(1, { referencedTable: 'chat_messages' })
    .order('updated_at', { ascending: false })
    .limit(1000)
  if (error) throw error

  return resumirSemResposta(
    (data ?? []).map(({ chat_messages, ...conversa }) => ({ ...conversa, ultima: chat_messages[0]?.direction ?? null }))
  )
}
