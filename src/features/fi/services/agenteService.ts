import { supabase } from '../../../services/supabaseClient'
import type { FiDispositivo } from '../utils/agente'

function falhou(error: { message: string } | null): void {
  if (error) throw new Error(error.message)
}

/** Computador conectado do vendedor (só há um ativo por vendedor). */
export async function obterDispositivo(profileId: string): Promise<FiDispositivo | null> {
  const { data, error } = await supabase
    .from('fi_dispositivos')
    .select('id, nome, sistema, versao_agente, ultimo_sinal_em, created_at')
    .eq('profile_id', profileId)
    .eq('status', 'ativo')
    .maybeSingle()
  falhou(error)
  return data as FiDispositivo | null
}

/** Token de uso único que vai no pacote baixado; invalida os pacotes anteriores ainda não usados. */
export async function gerarAtivacao(): Promise<string> {
  const { data, error } = await supabase.rpc('fi_gerar_ativacao')
  falhou(error)
  return data as string
}

export async function desconectarDispositivo(dispositivoId: string): Promise<void> {
  const { error } = await supabase.rpc('fi_revogar_dispositivo', { p_dispositivo_id: dispositivoId })
  falhou(error)
}
