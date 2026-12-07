import { supabase } from '../../../services/supabaseClient'
import type { FiBanco, FiCredencial, FiSimulacao, Negociacao } from '../types'

const COLUNAS_SIMULACAO =
  'id, lote_id, lead_id, banco, status, entrada, resultado, erro, erro_tipo, iniciado_em, concluido_em, created_at'

function falhou(error: { message: string } | null): void {
  if (error) throw new Error(error.message)
}

export async function listarBancos(): Promise<FiBanco[]> {
  const { data, error } = await supabase.from('fi_bancos').select('codigo, nome').eq('ativo', true).order('nome')
  falhou(error)
  return data ?? []
}

export async function listarCredenciais(profileId: string): Promise<FiCredencial[]> {
  const { data, error } = await supabase
    .from('fi_credenciais_bancarias')
    .select('id, banco, usuario, campos_extras, status, validada_em, updated_at')
    .eq('profile_id', profileId)
  falhou(error)
  return data ?? []
}

/** Senha vazia mantém a senha já guardada. */
export async function salvarCredencial(
  banco: string,
  usuario: string,
  senha: string,
  camposExtras: Record<string, string> = {}
): Promise<void> {
  const { error } = await supabase.rpc('fi_salvar_credencial', {
    p_banco: banco,
    p_usuario: usuario,
    p_senha: senha,
    p_campos_extras: camposExtras
  })
  falhou(error)
}

export async function removerCredencial(banco: string): Promise<void> {
  const { error } = await supabase.rpc('fi_remover_credencial', { p_banco: banco })
  falhou(error)
}

/** Cria uma simulação por banco, agrupadas no lote devolvido. */
export async function solicitarSimulacoes(leadId: string, bancos: string[], negociacao: Negociacao): Promise<string> {
  const { data, error } = await supabase.rpc('fi_solicitar_simulacoes', {
    p_lead_id: leadId,
    p_bancos: bancos,
    p_negociacao: negociacao
  })
  falhou(error)
  return data as string
}

export async function escolherVersao(simulacaoId: string, versao: string): Promise<void> {
  const { error } = await supabase.rpc('fi_escolher_versao', { p_simulacao_id: simulacaoId, p_versao: versao })
  falhou(error)
}

export async function cancelarSimulacao(simulacaoId: string): Promise<void> {
  const { error } = await supabase.rpc('fi_cancelar_simulacao', { p_simulacao_id: simulacaoId })
  falhou(error)
}

/** Sem lead, traz as simulações que o usuário pode ver (as dele; a empresa toda para admin). */
export async function listarSimulacoes(leadId?: string): Promise<FiSimulacao[]> {
  let query = supabase
    .from('fi_simulacoes')
    .select(`${COLUNAS_SIMULACAO}, leads(name)`)
    .order('created_at', { ascending: false })
    .limit(leadId ? 100 : 300)
  if (leadId) query = query.eq('lead_id', leadId)
  const { data, error } = await query
  falhou(error)
  return (data ?? []) as unknown as FiSimulacao[]
}

/** Situação de cada banco de um lote e o nome do lead, para o aviso de conclusão. */
export async function statusDoLote(
  loteId: string
): Promise<{ lead: string | null; simulacoes: { status: FiSimulacao['status']; resultado: { status?: string } | null }[] }> {
  const { data, error } = await supabase.from('fi_simulacoes').select('status, resultado, leads(name)').eq('lote_id', loteId)
  falhou(error)
  const linhas = (data ?? []) as unknown as { status: FiSimulacao['status']; resultado: { status?: string } | null; leads: { name: string } | null }[]
  return { lead: linhas[0]?.leads?.name ?? null, simulacoes: linhas }
}

export async function obterLead(leadId: string): Promise<{ id: string; name: string; phone: string | null } | null> {
  const { data, error } = await supabase.from('leads').select('id, name, phone').eq('id', leadId).maybeSingle()
  falhou(error)
  return data
}

export async function buscarLeads(termo: string): Promise<{ id: string; name: string; phone: string | null }[]> {
  const limpo = termo.replace(/[,()%]/g, ' ').trim()
  if (limpo.length < 2) return []
  const { data, error } = await supabase
    .from('leads')
    .select('id, name, phone')
    .or(`name.ilike.%${limpo}%,phone.ilike.%${limpo}%`)
    .order('created_at', { ascending: false })
    .limit(8)
  falhou(error)
  return data ?? []
}

/** Avisa a cada simulação criada ou atualizada pelo robô. Devolve a função que encerra a escuta. */
export function escutarSimulacoes(leadId: string | undefined, aoMudar: (simulacao: FiSimulacao) => void): () => void {
  const canal = supabase
    // Sufixo único: a mesma tela pode estar aberta em dois lugares (página do F&I e painel do lead).
    .channel(`fi-simulacoes-${leadId ?? 'todas'}-${crypto.randomUUID()}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'fi_simulacoes',
        ...(leadId ? { filter: `lead_id=eq.${leadId}` } : {})
      },
      (payload) => {
        if (payload.new && 'id' in payload.new) aoMudar(payload.new as FiSimulacao)
      }
    )
    .subscribe()
  return () => {
    supabase.removeChannel(canal)
  }
}
