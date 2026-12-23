import { supabase } from '../../../services/supabaseClient'
import type { FiBanco, FiCredencial, FiSimulacao, Negociacao } from '../types'

const COLUNAS_SIMULACAO =
  'id, lote_id, lead_id, profile_id, banco, status, entrada, resultado, erro, erro_tipo, iniciado_em, concluido_em, created_at'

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

export async function enviarCodigo(simulacaoId: string, codigo: string): Promise<void> {
  const { error } = await supabase.rpc('fi_enviar_codigo_verificacao', { p_simulacao_id: simulacaoId, p_codigo: codigo })
  falhou(error)
}

export async function cancelarSimulacao(simulacaoId: string): Promise<void> {
  const { error } = await supabase.rpc('fi_cancelar_simulacao', { p_simulacao_id: simulacaoId })
  falhou(error)
}

const PAGINA_SIMULACOES = 1000

/** Sem lead, traz as simulações que o usuário pode ver (as dele; a empresa toda para admin). */
export async function listarSimulacoes(leadId?: string): Promise<FiSimulacao[]> {
  const todas: FiSimulacao[] = []
  for (let inicio = 0; ; inicio += PAGINA_SIMULACOES) {
    let query = supabase
      .from('fi_simulacoes')
      .select(`${COLUNAS_SIMULACAO}, leads(name, phone), profiles(full_name)`)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(inicio, inicio + PAGINA_SIMULACOES - 1)
    if (leadId) query = query.eq('lead_id', leadId)
    const { data, error } = await query
    falhou(error)
    const pagina = (data ?? []) as unknown as FiSimulacao[]
    todas.push(...pagina)
    if (pagina.length < PAGINA_SIMULACOES) return todas
  }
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

export interface LeadDaSimulacao {
  id: string
  name: string
  phone: string | null
  cpf: string | null
  data_nascimento: string | null
  email: string | null
}

// CPF e nascimento são gravados no lead pela fi_solicitar_simulacoes.
const COLUNAS_LEAD = 'id, name, phone, cpf, data_nascimento, email'

export async function obterLead(leadId: string): Promise<LeadDaSimulacao | null> {
  const { data, error } = await supabase.from('leads').select(COLUNAS_LEAD).eq('id', leadId).maybeSingle()
  falhou(error)
  return data
}

export async function buscarLeads(termo: string): Promise<LeadDaSimulacao[]> {
  const limpo = termo.replace(/[,()%]/g, ' ').trim()
  if (limpo.length < 2) return []
  // Telefones ficam gravados só com dígitos; "(47) 9999-8888" ou "8888" viram busca pelos números.
  const digitos = limpo.replace(/\D/g, '')
  const ehTelefone = digitos.length >= 2 && !/[a-zA-ZÀ-ú]/.test(limpo)
  const { data, error } = await supabase
    .from('leads')
    .select(COLUNAS_LEAD)
    .or(ehTelefone ? `phone.ilike.%${digitos}%` : `name.ilike.%${limpo}%,phone.ilike.%${limpo}%`)
    .order('created_at', { ascending: false })
    .limit(8)
  falhou(error)
  return data ?? []
}

/**
 * Avisa a cada simulação criada ou atualizada pelo robô. Devolve a função que encerra a escuta.
 * `aoConectar` roda a cada (re)conexão: o que mudou antes dela não chega como evento.
 */
export function escutarSimulacoes(
  leadId: string | undefined,
  aoMudar: (simulacao: FiSimulacao) => void,
  aoConectar?: () => void
): () => void {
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
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') aoConectar?.()
    })
  return () => {
    supabase.removeChannel(canal)
  }
}
